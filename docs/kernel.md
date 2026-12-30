# How Jihoox runs Jihoop

[한국어](ko/kernel.md) · [Boot](boot.md) · [Multicore](smp.md) · [Memory](memory.md) · [Files](files.md)

Follow a `:kernel` command. The [init thread](../src/kernel/init.jhp)
starts the guest compiler with these arguments when the host build used
`-O3`.

```text
/bin/jihoop build --offline -O3 --target x86_64-uefi /src/main.jhp -o /rebuilt.efi
```

The kernel loads the compiler from its own RAM filesystem, supplies its
arguments and environment, and schedules it in user mode. The guest reads
the same sources and library as the host. It emits a new EFI file into
RAM. Init compares that file with the reference after the process exits.
The running kernel stays in memory until shutdown.

Use `:bg :kernel` for the same check in the background. Its output file
is `/background.efi`. Type `:jobs` for the PID, then `:wait PID` to see
the comparison. The [job manager](../src/kernel/jobs.jhp) allows one
background rebuild at a time.

## From prompt to process

The [workspace](../src/kernel/workspace.jhp) keeps source and input history
in kernel-owned pages. [Session preparation](../src/kernel/session.jhp)
uses `std.repl` to join declarations and the current input. The guest
runs `jihoop repl --check` on that buffer. Exit 0 permits a commit, exit 3
selects `jihoop eval` and a diagnostic leaves the session intact. The
compiler reads to EOF from the buffer. After an exec, reads go back to
the [terminal](../src/kernel/terminal.jhp). A running program cannot
consume the stored declarations as keyboard input.

Tab completion reads the current draft, saved declarations and directly
imported source through [the command handler](../src/kernel/commands.jhp).
It uses the same `std.repl` scanner as the host REPL. Completing a name
does not run the compiler or change the stored declarations.

## From EFI to the scheduler

The [entry point](../src/main.jhp) and [UEFI adapter](../src/boot/uefi.jhp)
share one executable with the kernel. The last successful
[firmware call](https://uefi.org/specs/UEFI/2.10/07_Services_Boot_Services.html)
hands off the memory map, boot archive and display information.
[Startup](../src/kernel/start.jhp) masks interrupts, starts COM1, creates
the frame table and moves to an allocated stack. The kernel then installs
its own page tables, GDT, TSS and IDT. A software interrupt exercises the
return path before external interrupts are enabled.

The [interrupt setup](../src/arch/x86_64/pic.jhp) assigns vector 32 to
the 100 Hz timer and 33 to the PS/2 keyboard. The kernel waits for two
timer interrupts within a bounded loop before using `hlt`. It tries the
PIT on IRQ0 first. If that fails, the kernel masks IRQ0, keeps IRQ1
available for the keyboard and tries the boot CPU's local APIC timer.

Before exiting boot services, the loader samples the time-stamp counter
across a 10 ms firmware delay. The kernel uses that sample to
[calibrate the APIC countdown](../src/arch/x86_64/timer.jhp). It uses the xAPIC
register page at `0xfee00000` or x2APIC registers, according to the
mode enabled by firmware. To exercise the fallback, append
`-- -machine pit=off` to `jihoop build boot --offline -O3`. Look for
`[ok] Local APIC timer`. If neither source delivers ticks, startup
reports `No timer interrupt` and stops.

The [multicore startup path](smp.md) brings up additional CPUs with their
own timers. All CPUs draw user threads from one [round-robin queue](../src/kernel/schedule.jhp).
The [dispatcher](../src/kernel/dispatch.jhp) saves a thread's registers
before another CPU can claim it. It releases the kernel lock before
returning to user code or entering the idle loop. Init and the input
worker stay on CPU 0. Each tick on CPU 0 advances time and wakes the worker,
which polls the [xHCI event rings](usb.md) and COM1. The PS/2 handler
adds translated characters to the same input queue.

The system has room for 32 user threads across 16 processes. A suspended
read, poll or child wait keeps a register frame, a wait condition and an
optional deadline. The kernel checks the caller's mappings again on
resumption. No other CPU needs to resume a partially executed kernel call.
Only the foreground job can read the keyboard. Detached jobs share a
16 KiB [output buffer](../src/process/output.jhp) with their descendants,
one buffer per job. More output is discarded and marked as truncated.
See [job control](workspace.md#run-jobs-in-the-background).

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
| 4 GiB to 64 GiB | Supervisor identity mappings for loaded PE sections only. |
| 64 GiB to 80 GiB | Private anonymous user mappings. Up to 128 disjoint intervals. |
| 16 MiB below `0x7fffff000000` | User stack. The top page contains strings and the initial stack. |
| 3 GiB to 2 GiB below the address space limit | Supervisor PCI register mappings. |
| 2 GiB to 1 GiB below the address space limit | Supervisor framebuffer mapping. |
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

Use `jihoop build --offline --target jihoox program.jhp -o program` on
the host. The guest compiler defaults to `x86_64-jihoox`. The
[ELF loader](../src/process/elf.jhp) accepts static little-endian x86-64
executables, including compatible Linux images. It checks [program headers](https://gabi.xinuos.com/elf/07-pheader.html)
and requires separate readable segments, matching page offsets, a
file-backed executable entry point and a non-executable stack. Writable
executable segments and interpreters are rejected. Uninitialized storage
starts at zero. The [initial stack](../src/process/stack.jhp) is aligned
to 16 bytes. It carries `argc`, `argv`, `envp`, `AT_PAGESZ` and `AT_NULL`.
Each vector allows 64 strings. The combined layout must fit one 4 KiB page.

The [syscall dispatcher](../src/kernel/syscalls.jhp) reads the call number
from RAX and arguments from RDI, RSI, RDX, R10, R8 and R9. Jihoox uses the
Linux x86-64 numbers for shared calls. Unsupported calls return `-ENOSYS`.

| Interface | Kernel behavior |
| --- | --- |
| `std.file`, `std.directory`, `std.terminal` | [RAM files, console modes and descriptor polling](files.md). |
| `std.time` | CPU 0 advances the monotonic clock at 100 Hz. Realtime starts with a [UEFI sample](../src/boot/clock.jhp) taken before handoff. If unavailable, `unix_ns()` returns `-61`. Positive waits round up to a whole tick. |
| `std.thread` | `clone` accepts the library's shared thread flags. A worker has its own stack and TID. `exit` clears the TID word and wakes a futex waiter. `exit_group` stops the process. `getcpu` and `sched_getaffinity` report the current CPU and online set. |
| `std.process`, `std.task` | The Jihoox call `spawn` (`0x4a580001`) takes an executable path, argv, envp, working directory, three descriptors and flags. `wait4` accepts a child PID and optional `WNOHANG`. `kill` supports probing or stopping a child. |
| `std.arena` and thread stacks | Private anonymous `mmap`, `mprotect` for no access, read or read/write, and `munmap`. [Other CPUs leave the mapping](smp.md#sharing-work-and-memory) before permissions change or pages are freed. |

[Child creation](../src/process/user.jhp) validates the vectors, files,
image and initial stack before publishing a PID. Each child owns its
address space. Threads in one process share the address space and open
files. [Cleanup](../src/kernel/lifecycle.jhp) stops any remaining descendants
of an exiting parent and waits for active threads to leave their page
tables. A completed child retains its status until its parent collects it.

`jihoop run` and `jihoop eval` write an ELF into a memory file. The
[loader](../src/process/loader.jhp) prepares an inactive address space
using the old program's arguments. Only after validation succeeds does
the process take the new image via `execveat` with `AT_EMPTY_PATH`. A
process with multiple threads gets `-EBUSY` on this request. When a
foreground program started in isolation, init checks that the free
frame count returns to its original value. A fault outside a valid demand
mapping terminates the process with status `128 + vector`. A kernel
fault prints the vector and instruction pointer, then halts.

## Reproduce the checks

```sh
jihoop test --offline -O3 elf/reject regions/capacity input/round_robin
jihoop test --offline -O3 scheduler terminal guest/compiler guest/smp
jihoop test --offline -O0 guest/headless
jihoop test --offline -O3 interactive/jobs interactive/disk interactive/usb interactive/usb_serial
```

The [guest cases](../tests/cases/guest.jhp) boot with the same executable
as the interactive volume. Test mode exercises [demand paging](../root/examples/memory.jhp),
[workers](../root/examples/parallel.jhp), [shared page reuse](../root/examples/remap.jhp)
and [child processes](../root/examples/processes.jhp). It executes an
intentional invalid instruction in ring 3, evaluates an
expression after that exception, and compares the rebuilt EFI bytes.
A successful test writes 16 to QEMU's debug exit device and the host
observes 33. The [interactive tests](../tests/cases/interactive.jhp)
read COM1. The FAT disk tests check editing, recovery from a
compiler diagnostic and standard input through PS/2 or USB. A separate
USB boot exercises serial input, a persistent session and the editor
without a keyboard. The jobs test completes a function during a rebuild,
attaches a blocked reader, cancels a wait, checks raw key bytes and
interrupts a CPU-bound program. Each interactive test confirms `:shutdown` and waits
for QEMU to exit through ACPI.

The `:kernel` report counts system calls, pages populated on demand, peak
resident user data and code in KiB, and input polls during the build.
Demand pages accumulate across unmaps, so their total can exceed peak
residency. Use `:system` to see the current physical memory counts.
