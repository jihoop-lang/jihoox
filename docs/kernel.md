# How Jihoox runs Jihoop

[한국어](ko/kernel.md) · [Boot](boot.md) · [Multicore](smp.md) · [Memory](memory.md) · [Files](files.md)

Follow a call to `jihoox.kernel_check()`. The [init thread](../src/kernel/init.jhp)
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

Use `jihoox.rebuild()` for the same check in the background. Its output file
is `/background.efi`. Type `jihoox.jobs()` for the PID, then `jihoox.wait(pid)` to see
the comparison. The [job manager](../src/kernel/jobs.jhp) allows one
background rebuild at a time.

## From prompt to process

Jihoox has a modular monolithic kernel. Drivers, the scheduler, memory
management and the RAM filesystem share the kernel address space.
[Init](../src/kernel/workspace.jhp) starts `/bin/shell` in ring 3 with
only the console and files services. The [shell](../src/client/prompt.jhp)
owns the draft, history and saved declarations. Its [completion code](../src/client/commands.jhp)
reads imported source and pages through matching filenames without running
the compiler.

The [private channel](../src/kernel/shell_service.jhp) carries code checks,
evaluation, type queries and job snapshots for the original foreground
shell. A second copy started with `jihoox.run("/bin/shell")` cannot use it.

The [workspace API](sdk.md) passes an [operation number](../src/sdk/control_abi.jhp)
and counted values to `0x4a580056`. The boot shell and its current
single-threaded foreground evaluator can use it. Init starts that evaluator
for one expression and allows one executable replacement. The [request
handler](../src/kernel/channel.jhp) checks the argument count, lengths and
memory ranges, then copies the values before putting the caller to sleep.
`jihoox.launch` preserves paths with spaces and empty arguments.
[Shortcuts](../src/client/aliases.jhp) call the same functions in user space.

Applications can call [inventory](../src/sdk/inventory.jhp), [graphics](graphics.md),
[messaging](link.md) and [private console](session.md) services directly.
Clients and parents exchange [window](window.md) titles, sizes and
changed rectangles. JWC handles layout and focus. The same kernel can
boot with or without a desktop.

[Session preparation](../src/ui/session.jhp) uses `std.repl` to combine
declarations and the current input. The guest runs `jihoop repl --check`.
Exit 0 permits a commit, exit 3 selects `jihoop eval` and a diagnostic
leaves the session intact. The compiler reads to EOF from the buffer.
After an exec, reads return to the [terminal](../src/kernel/terminal.jhp).

The [editor](editor.md) runs separately as `/bin/edit`. If it faults,
the shell keeps its declarations. If the shell faults, init starts a fresh
session from the original boot image, even if the file has been replaced.
RAM files and background jobs survive. Two consecutive startup failures
lead to `recovery>`, where you can use `:jobs`, `:disk`, `:sync`, `:retry`
or `:shutdown`. To exercise both fault paths in QEMU, run
`jihoop test --offline -O3 interactive/isolation interactive/shell`.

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

## Ethernet status

Before starting the other CPUs, the [PCI scan](../src/arch/x86_64/pci_config.jhp)
collects xHCI controllers, Realtek Ethernet candidates and
[display adapters](gpu.md) in one pass, up to eight of each.
The [RTL8125B driver](../src/drivers/rtl8125.jhp) uses the
first supported adapter. It checks a type 0 Ethernet function with PCI ID
`10ec:8125`, revision `05`, and requires firmware to have enabled memory
decoding and assigned a non-prefetchable 64-bit BAR2. It maps the first two
pages uncached and checks the chip ID in TxConfig before reading the MAC.
The XID mask and the backup MAC at `0x19e0` follow
[Linux r8169](https://github.com/torvalds/linux/blob/master/drivers/net/ethernet/realtek/r8169_main.c).
If the backup is invalid, the driver tries the current address at offset zero.

Boot, `jihoox.network()` and `jihoox.system()` each read the 16-bit PHY status at `0x6c` once.
`jihoox.log()` replays the boot reading without accessing the device.
The [decoder](../src/drivers/rtl8125/registers.jhp) uses the
[OpenBSD rge flags](https://github.com/openbsd/src/blob/master/sys/dev/pci/if_rgereg.h).
Even if a speed bit remains set, a clear link bit means `link down`.

Connect a cable and run `jihoox.link_up()` from the boot shell. A live link needs no
writes. For an idle adapter with the link down, the [PHY code](../src/drivers/rtl8125/phy.jhp)
sets two PLL power bits with a byte access at `0x6f`. It uses the 32-bit
indirect port at `0xb8` to wake the PHY, wait up to 200 ms for state 3 and
restart auto-negotiation with the existing advertisements. See the
[OpenBSD power sequence](https://github.com/openbsd/src/blob/master/sys/dev/pci/if_rge.c)
and [Linux MII definitions](https://github.com/torvalds/linux/blob/master/include/uapi/linux/mii.h).
Init sleeps between polls for up to six seconds while the input worker
and user jobs run. Once carrier appears, the first MII status read clears
any latched loss. The second must confirm both link and completed negotiation.
If the command times out, check the cable and peer, then run `jihoox.network()` again.

| QEMU/KVM with an RTL8125BG passed through via VFIO | Observed result |
| --- | --- |
| Boot and `jihoox.network()` | `link down`, PHY `0x0008` |
| First `jihoox.link_up()` | 100 Mbps full duplex after about 3 seconds, PHY `0x00eb` |
| Second `jihoox.link_up()` | Link already up, no further register writes |

The link test leaves PCI configuration, MAC transmit and receive engines,
DMA and interrupts untouched. It does not exchange Ethernet frames or assign
an IP address. Run `jihoop test --offline -O3 rtl8125 scheduler/init_sleep workspace/link`
to exercise the protocol and timeouts without a physical adapter.

## Address spaces

[Paging](../src/memory/paging.jhp) uses four levels. Each process borrows
the kernel mappings and owns its user pages and page tables. The kernel
checks the PE section table to give code and data separate permissions.
CR0 write protection and the execute-disable bit remain enabled.

| Virtual range, upper bound exclusive | Use |
| --- | --- |
| 4 MiB to 16 MiB | User executable segments. The low 4 MiB remains unmapped. |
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
the host. The guest compiler defaults to `x86_64-jihoox`. See
[JX64](jx.md) for the format, allowed services and initial `Launch` record.
At the prompt, use `jihoox.describe("/hello")` to see which interface a program uses.

The [dispatcher](../src/kernel/syscalls.jhp) reads the operation from
RAX and arguments from RDI, RSI, RDX, R10, R8 and R9. Native operations
start at `0x4a580000`. The kernel checks the program's service set on
each attempt, including retries after a wait. A missing service returns
`-13`. An unknown operation returns `-38`.

| Interface | Native kernel behavior |
| --- | --- |
| `std.file`, `std.directory`, `std.terminal` | [RAM files, typed metadata, console modes and polling](files.md). |
| `std.time` | `clock` returns nanoseconds. CPU 0 advances time at 100 Hz. Realtime starts with a [UEFI sample](../src/boot/clock.jhp) or returns `-61` if unavailable. Positive waits round up to whole ticks. |
| `std.thread` | A worker supplies a stack and a thread ID word. Exit clears the word and wakes a waiter. The current CPU and CPU count are direct results. |
| `std.process`, `std.task` | `spawn(&Start)` borrows a path, typed arguments, working directory and streams. `wait(job, &Exit, ms)` returns 1 on collection or 0 while running. A negative timeout waits indefinitely. Cancellation takes a job and explicit force and group options. |
| [`jihoox.link`](link.md) | A parent opens a link by sending to its direct child. Each direction holds one packet of up to 64 KiB. |
| `std.arena` and thread stacks | `reserve(bytes)` creates private, non-executable memory. [Other CPUs leave the mapping](smp.md#sharing-work-and-memory) before permissions change or pages are freed. |

For compatibility the [ELF loader](../src/process/elf.jhp) also accepts
static little-endian x86-64 images. It requires separate readable
segments, matching page offsets, an executable file-backed entry and
a non-executable stack. It rejects writable code and interpreters.
Only this path builds the old `argc`, `argv`, `envp` and auxiliary
vector and [translates Linux calls](../src/process/compat.jhp). ELF
requires every service, including on replacement.

[Child creation](../src/process/user.jhp) validates the vectors, files,
image and initial stack before publishing a PID. Each child owns its
address space. Threads in one process share the address space and open
files. [Cleanup](../src/kernel/lifecycle.jhp) stops any remaining descendants
of an exiting parent and waits for active threads to leave their page
tables. A completed child retains its status until its parent collects it.

`jihoop run` and `jihoop eval` write an image into a memory file. The
[loader](../src/process/loader.jhp) prepares an inactive address space
using the old program's arguments. Only after validation succeeds does
the process take the new image via `replace(fd, &Arguments)`. A
process with multiple threads gets `-EBUSY` on this request. When a
foreground program started in isolation, init checks that the free
frame count returns to its original value. A fault outside a valid demand
mapping terminates the process with status `128 + vector`. A kernel
fault prints the vector and instruction pointer, then halts.

## Safe shutdown

The shell and `recovery>` use the same [shutdown path](../src/kernel/shutdown.jhp).
Save `/work` first with `jihoox.sync()` in the shell or `:sync` at `recovery>`.
If a job changes a previously clean tree
while the confirmation prompt is open, Jihoox cancels the request. An
empty reply, Esc or an ACPI preparation failure also leaves jobs running.

After confirmation, init stops the jobs and their descendants. Each CPU
must leave the process page tables before the kernel closes the last
handles and releases the pages. The calling shell stays asleep. Init
holds the kernel lock while it flushes prior disk writes, stops the disk
queues, halts USB controllers and releases GPU resources. A flush does
not publish RAM edits or repair a recovered generation.

The drivers check [NVMe shutdown status](https://nvmexpress.org/wp-content/uploads/NVM-Express-Base-Specification-2.0e-2024.07.29-Ratified.pdf#page=131),
[VirtIO reset acknowledgement](https://docs.oasis-open.org/virtio/virtio/v1.4/virtio-v1.4.pdf#page=28)
and [xHCI halt status](https://cdrdv2-public.intel.com/625472/625472_xHCI_Rev1_2b.pdf#page=360)
on the controllers they use. DMA buffers remain pinned across timeouts.

If a required step fails, init reports it and skips the ACPI S5 request.
A disk I/O failure disables further saves and power-off attempts for this
session. A late device stop can be checked again without sending more
requests to a closed queue. If S5 returns, init tries to restore USB input
and the workspace disk after resetting their controllers. RAM files and
shell declarations survive. Stopped jobs and their output are gone.
The secondary VirtIO GPU stays offline until reboot.

Run `jihoop test --offline -O3 interactive/shutdown interactive/recovery_shutdown`.
The first case checks concurrent writes, handle cleanup, a delayed NVMe
acknowledgement and recovery on four CPUs with both disk types. The second
checks cancellation and power off on one CPU after shell startup fails.

## Reproduce the checks

```sh
jihoop test --offline -O3 jx elf/reject regions/capacity input/round_robin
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

The `jihoox.kernel_check()` report counts system calls, pages populated on demand, peak
resident user data and code in KiB, and input polls during the build.
Demand pages accumulate across unmaps, so their total can exceed peak
residency. Use `jihoox.system()` to see the current physical memory counts.
