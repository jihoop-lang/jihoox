# How Jihoox runs Jihoop

[한국어](ko/kernel.md) · [Boot](boot.md) · [Memory](memory.md) · [Files](files.md)

Follow a single press of **K**. The [init thread](../src/kernel/init.jhp)
starts the guest compiler with these arguments when the host build used
`-O3`.

```text
/bin/jihoop build --offline -O3 --target x86_64-uefi /src/main.jhp -o /rebuilt.efi
```

The kernel loads the compiler from its own RAM filesystem, supplies its
arguments and environment, and schedules it in user mode. The guest reads
the same sources and library as the host. It emits a new EFI file into
RAM. Init compares that file with the reference after the process exits.
The running kernel stays in memory until the VM stops.

## From EFI to the scheduler

The [entry point](../src/main.jhp) and [UEFI adapter](../src/boot/uefi.jhp)
share one executable with the kernel. The last successful
[firmware call](https://uefi.org/specs/UEFI/2.10/07_Services_Boot_Services.html)
hands off the memory map, boot archive and display information.
[Startup](../src/kernel/start.jhp) masks interrupts, starts COM1, creates
the frame table and moves to an allocated stack. The kernel then installs
its own page tables, GDT, TSS and IDT. A software interrupt exercises the
return path before external interrupts are enabled.

The [PC interrupt controllers](../src/arch/x86_64/pic.jhp) deliver the
100 Hz timer at vector 32 and the keyboard at 33. A [round-robin
queue](../src/kernel/schedule.jhp) chooses among init, the input worker
and one foreground program. Init sleeps until the foreground program
finishes. Each timer tick makes the worker runnable. It polls COM1 on
its own stack and yields. PS/2 interrupts add translated characters to
the same queue. A blocked terminal read can suspend in the kernel while
the input worker runs. Changes to the queue happen with interrupts masked.

[Entry blocks](../src/arch/x86_64/trap.jhp) save the general registers,
x87 state and SSE state before calling Jihoop. Hardware interrupts from
ring 3 use the TSS stack. The syscall entry saves the user stack pointer
on a supervisor page and switches stacks before making a return frame.
All three paths, including a voluntary yield, restore the selected frame
with `iretq`. The double-fault gate uses a separate stack. See the
[Intel architecture manuals](https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html)
for the instruction and descriptor formats.

## Address spaces

[Paging](../src/memory/paging.jhp) uses four levels. Each process borrows
the kernel mappings and owns its user pages and page tables. The kernel
checks the PE section table to give code and data separate permissions.
CR0 write protection and the execute-disable bit remain enabled.

| Virtual range, upper bound exclusive | Use |
| --- | --- |
| 4 MiB to 16 MiB | User ELF segments. The low 4 MiB remains unmapped. |
| 16 MiB to 4 GiB | Supervisor identity map with 2 MiB pages and 4 KiB pages around the kernel image. |
| 64 GiB to 80 GiB | Private anonymous user mappings. Up to 128 disjoint intervals. |
| 16 MiB below `0x7fffff000000` | User stack. The top page contains strings and the initial stack. |
| Last 4 KiB of the address space | Supervisor entry pointers and stack state for this CPU. |

The [region allocator](../src/memory/regions.jhp) chooses the lowest
available hole and merges adjacent ranges. Accessing a reserved, absent
page below the stack top or within an anonymous mapping allocates a
cleared frame on demand. The same rule applies to a first access by a
system call. Before copying a user buffer, the kernel checks the entire
interval, walks each page and checks write permission for a destination.
The [proofs](memory.md) cover the interval arithmetic. Page-table
contents and hardware permissions are checked at runtime.

## User ABI

The [ELF loader](../src/process/elf.jhp) accepts the compiler's static
little-endian x86-64 executables. It checks [program headers](https://gabi.xinuos.com/elf/07-pheader.html)
and requires separate readable segments, matching page offsets, a
file-backed executable entry point and a non-executable stack. Writable
executable segments and interpreters are rejected. Uninitialized storage
starts at zero. The [initial stack](../src/process/stack.jhp) is aligned
to 16 bytes. It carries `argc`, `argv`, `envp`, `AT_PAGESZ` and `AT_NULL`.
Each vector allows 64 strings. The combined layout must fit one 4 KiB page.

The [syscall dispatcher](../src/process/user.jhp) reads the Linux x86-64
number from RAX and arguments from RDI, RSI, RDX, R10, R8 and R9. It
supports the [file operations](files.md), exit, process IDs, the monotonic
clock, private writable anonymous `mmap`, `munmap` and `execveat` on a
file descriptor with `AT_EMPTY_PATH`. Unsupported calls return `-ENOSYS`.

`jihoop run` and `jihoop eval` write an ELF into a memory file. The
[loader](../src/process/loader.jhp) prepares an inactive address space
using the old program's arguments. Only after validation succeeds does
the process take the new image. The kernel switches to its own page
tables before reaping an exited program. Init checks the free frame
count against its value before launch. A fault outside a valid demand
mapping terminates the user task with status `128 + vector`. A kernel
fault prints the vector and instruction pointer, then halts.

## Reproduce the checks

```sh
jihoop test --offline -O3 elf/reject regions/capacity input/round_robin
jihoop test --offline -O3 guest/compiler
jihoop test --offline -O0 guest/headless
jihoop test --offline -O3 interactive/disk
```

The [guest cases](../tests/cases/guest.jhp) boot with the same executable
as the interactive volume. Test mode runs [a paging example](../root/examples/memory.jhp),
executes an intentional invalid instruction in ring 3, evaluates an
expression after that exception, and compares the rebuilt EFI bytes.
A successful test writes 16 to QEMU's debug exit device and the host
observes 33. The [interactive case](../tests/cases/interactive.jhp)
boots the standalone FAT disk, sends PS/2 keys and reads COM1. It also
checks editing, recovery from a compiler diagnostic and standard input.

The **K** report counts system calls, pages populated on demand, peak
resident user data and code in KiB, and input polls during the build.
Demand pages accumulate across unmaps, so their total can exceed peak
residency. The footer reports the physical allocator's current counts.
