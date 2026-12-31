# Running Jihoop on multiple CPUs

[한국어](ko/smp.md) · [Boot](boot.md) · [Kernel](kernel.md) · [Parallel example](../root/examples/parallel.jhp)

The [QEMU boot target](../tools/media.jhp) starts with two virtual CPUs.
To try four with the serial console, run this from the Jihoox checkout.

```sh
jihoop build boot --offline -O3 -- -smp 4 -display none
```

Look for `[ok] Online CPUs   4` at startup. At the prompt, run the example
while the guest compiler rebuilds the kernel in the background.

```jihoop
let build = kernel.rebuild()
jihoox.run("/examples/parallel.jhp")
jihoox.system()
jihoox.jobs()
build.wait().code
```

The last line waits for the kernel rebuild. A result of `0` means the new
kernel and the original EFI image match byte for byte. `jihoox.system()`
counts user task switches on each CPU. `jihoox.jobs()` shows the last CPU
to run each job.

One run of the [example](../root/examples/parallel.jhp) printed

```text
Clock advanced
Parallel OK on 4 CPUs, mask 15, count 512
```

Eight workers each write one byte in each of 64 shared pages. They wait
for a common start, record the CPU running each update, sleep periodically
and join before the main thread checks all 512 bytes. `std.thread.cpu_count()`
reports online logical CPUs. Bit *n* of the mask means a call to
`std.thread.current_cpu()` returned *n*. Scheduling can change the mask
between runs. The example expects at least two distinct CPUs on a
multiprocessor machine. With `-smp 1` it expects one CPU and exercises
timer preemption. If firmware provided no usable wall clock, the example
prints `No wall clock` and still checks monotonic time and sleep.

## Bringing processors online

1. The [loader](../src/boot/uefi.jhp) requests one 4 KiB page below
   640 KiB before leaving boot services. CPU 0 reads the
   [ACPI MADT](https://uefi.org/specs/ACPI/6.5/05_ACPI_Software_Programming_Model.html)
   while firmware mappings are still active. The [parser](../src/drivers/acpi.jhp)
   takes up to eight enabled local APIC or x2APIC IDs, including CPU 0.
   The kernel can run on CPU 0 alone if this setup is unavailable.
2. After mapping the devices, CPU 0 sends INIT and two startup IPIs to
   one processor at a time. The [startup code](../src/arch/x86_64/trampoline.jhp)
   enters protected mode and then long mode using temporary page tables.
   The low page is executable only in the temporary mapping. See the
   [Intel system programming guide](https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html)
   for the multiprocessor initialization protocol.
3. Each processor installs its own [interrupt and syscall state](../src/arch/x86_64/trap.jhp),
   including a GDT, IDT, TSS, kernel stack and double-fault stack. Each
   additional CPU must receive two interrupts from its own calibrated
   [local APIC timer](../src/arch/x86_64/pic.jhp) before joining the scheduler.
   CPU 0 advances the clock at 100 Hz and owns keyboard and serial input.
4. If a processor fails to respond in time, [startup](../src/arch/x86_64/smp.jhp)
   stops launching CPUs. The kernel keeps the pending processor's stack,
   bootstrap tables and startup data reserved in case it arrives late.
   Processors already online continue. The online set stays fixed until
   shutdown.

## Sharing work and memory

The [scheduler](../src/kernel/schedule.jhp) claims runnable user threads
from one round-robin queue. A thread can move between CPUs when it is
rescheduled. The init and input threads stay on CPU 0. User code runs in
parallel. Kernel work such as handling a system call or changing the run
queue is serialized by a [spin lock](../src/arch/x86_64/spin.jhp). This
limits throughput for workloads that spend most of their time in the kernel.

Each process shares its [user page tables](memory.md) between CPUs.
For `munmap` and `mprotect`, the [caller](../src/kernel/syscalls.jhp)
waits until other CPUs running the same process have entered the kernel.
They signal entry before acquiring the lock. Timer preemption reaches a
thread that makes no system calls. Each affected CPU reloads CR3 before
it can touch user memory again. A pending page fault is checked against
the updated permissions.

Run [`jihoox.run("/examples/remap.jhp")`](../root/examples/remap.jhp) to see this
in practice. Three readers check 16 pairs of values at the same two virtual
addresses. Between rounds the writer protects and replaces both pages
while the readers spin in user mode.

## Checking a change

```sh
jihoop test --offline -O3 smp boot/startup acpi/processors acpi/madt_bounds
jihoop test --offline -O3 physical/cpu_roots physical/startup_root physical/protection physical/sparse physical/supervisor
jihoop test --offline -O3 guest/smp
```

The first two commands run on the host. The [guest case](../tests/cases/guest.jhp)
uses QEMU and OVMF with four CPUs and the PIT disabled, so even CPU 0
uses its local APIC timer. `guest/headless` tests a single CPU.
