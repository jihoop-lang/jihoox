# Jihoox

[한국어](README.ko.md) · [Website](https://jihoop-lang.github.io/jihoox/) · [Workspace](docs/workspace.md) · [Multicore](docs/smp.md) · [Boot](docs/boot.md) · [USB](docs/usb.md) · [Kernel](docs/kernel.md) · [Memory](docs/memory.md) · [Files](docs/files.md)

Jihoox is an experimental x86-64 operating system written in Jihoop.
Boot into a Jihoop prompt, inspect a [JX64 program](docs/jx.md) and
start a kernel rebuild with `let build = kernel.rebuild()`. You can edit
and run code while it builds. Use `build.wait()` to see whether every
byte matches the kernel you booted.

![Jihoox in QEMU running Jihoop expressions and inspecting a JX64 program](docs/boot.png)

Jihoox uses a [modular monolithic kernel](docs/kernel.md). After
`ExitBootServices`, its drivers, scheduler, memory manager and RAM filesystem
share one address space. The shell, [editor](docs/editor.md), compiler and
your programs run as separate ring 3 processes. User threads can run on up
to eight logical CPUs. Jihoop builds the entire system, including its
inline x86-64 assembly.

See the [Jihoop 0.30.0 upgrade notes](docs/jihoop-0.30.md) for guest proof
checking, source positions, incremental builds and measurements.

## Boot from the workspace

Use an x86-64 Linux host with adjacent `jihoop` and `jihoox` checkouts.
Build the compiler and library together from Jihoop 0.30.0 or newer.
The kernel uses narrow x86-64 memory operations. The media builder checks
and compiles [welcome.jihoop](root/examples/welcome.jihoop). The guest
checks the JX64 service mask before running it. Use `:hello` to rebuild
and run it inside Jihoox.
From the workspace root, run

```sh
./jihoop/bootstrap/stage1
export PATH="$PWD/jihoop/out:$PATH"
cd jihoox
jihoop build --offline -O3
```

The [media builder](docs/boot.md) targets `x86_64-uefi` for the kernel
and cross-compiles the guest compiler with `--target jihoox`. Guest programs
default to `x86_64-jihoox`. Keep `out/esp/EFI/BOOT/BOOTX64.EFI` and
`JIHOOX.FS` together. To run them, install QEMU for x86-64 and OVMF. The default
firmware files are `/usr/share/OVMF/OVMF_CODE_4M.fd` and
`/usr/share/OVMF/OVMF_VARS_4M.fd`. Set `OVMF_CODE`, `OVMF_VARS` or
`QEMU_SYSTEM_X86_64` to override those paths. The emulator uses a
temporary variable store and a read-only boot volume.

```sh
jihoop build boot --offline -O3
```

QEMU uses two virtual CPUs, 512 MiB and TCG by default. For a four-CPU
serial session, run `jihoop build boot --offline -O3 -- -smp 4 -display none`.
Add `-vga none` to boot without a framebuffer.
To create a standalone 32 MiB FAT disk with mtools, run
`jihoop build image --offline -O3`. This publishes `out/jihoox.img`.

## Save work between boots

Run `jihoop build nvme --offline -O3` for a 64 MiB [NVMe workspace](docs/nvme.md)
in QEMU. Try `:edit /work/main.jhp`, save to RAM with **Ctrl+S**, return
with **Esc** and enter **`:sync`**. Use `:disk` to check for unsaved changes.
After shutdown, `jihoop build resume --offline -- --nvme` restores the saved
tree. Back up `out/nvme.img` while QEMU is stopped before cleaning `out/`.

The default boot uses RAM only. To use an existing [studio](docs/studio.md)
disk at `out/work.img`, run `jihoop build studio --offline -O3`.

## Boot a PC from USB

Run `jihoop build hardware --offline -O3` to prepare an experimental
x86-64 UEFI boot. Copy the two files in `out/hardware/EFI/BOOT/` to
`EFI/BOOT/` on a USB drive's FAT32 EFI system partition. See the
[USB guide](docs/usb.md) for prerequisites and how to verify input.
This mode rebuilds the kernel automatically, even without a keyboard,
then leaves the console open. The build writes only to `out/`.

## Work at the prompt

Use a directly attached USB HID boot keyboard on xHCI, PS/2 or COM1.
Enter `:help ko` for help in Korean. **Ctrl+O** toggles two-set Korean input.

At `jihoox>`, type `p` and press **Tab** to get `print`. Add `(42)` and
press **Enter**. Then try these lines one at a time.

```jihoop
kernel.inspect("/hello").format
let build = kernel.rebuild()
build.status()
fn twice(n) = n + n
twice(21)
build.wait().code
```

The format is `JX64`. Press **Tab** after `kernel.` or `build.` for the
available names, or after `twice(` to see the signature. The last line
prints the comparison and returns `0` for a matching kernel. The
[workspace guide](docs/workspace.md) also shows how to test and build a
[project](root/examples/project) without leaving Jihoox.

| Try at the prompt | What to look for |
| --- | --- |
| `:fetch` | See the [system summary](docs/workspace.md#system-summary) beside the Jihoox logo. Use `:fetch plain` for a text-only copy. |
| `:checked` | Start a separate Jihoop proof session. Use `:quit` to return with your original declarations intact. |
| `:prove /examples/jxinfo/tests/main.jihoop -> grant` | [Replay both theorems](docs/workspace.md#replay-a-proof) with the standalone checker inside Jihoox. |
| `:debug /examples/arguments.jhp -> app` | Build with [source positions](docs/jx.md#find-a-source-position), then try `:where app -- main`. |
| `:test /examples/jxinfo` | Check two proofs about [JX64 service inheritance](root/examples/jxinfo/tests/main.jihoop). |
| `:run /examples/parallel.jhp` | Eight workers update 512 bytes. The CPU mask shows where they ran. |
| `:run /examples/processes.jhp` | A child receives input, another returns 42 and a timed child is stopped. |
| `let timer = kernel.run("/examples/counter.jhp")` | Read progress with `timer.output()` and stop it with `timer.cancel()`. |
| `:run /examples/keys.jhp` | Inspect raw navigation keys. Press **q** to restore line input. |

Open `:edit /examples/greet.jhp` and press **Ctrl+R**. Enter your name at
`Name>` and keep editing. **Ctrl+S** saves to RAM and **Esc** returns to
the prompt. `:run` runs the same example directly.

On a supported [RTL8125B](docs/kernel.md#ethernet-status), `:link` shows the
MAC address and current Ethernet link. With a cable attached, run `:link up`
to wake the PHY and negotiate speed and duplex. A live link stays up.
`:system` shows the latest reading and `:log` replays the boot reading.
Jihoox does not yet send or receive packets.

Use `:gpu` to see the display adapters and the current console driver.
On an [RX 9060 XT booted from USB](docs/gpu.md#try-the-experimental-rx-9060-xt-driver),
start with the read-only `:gpu probe`. If it reports ready, or in a
[VirGL guest](docs/gpu.md#virgl-on-a-linux-host), run `:gpu on` to
[accelerate console scrolling and fills](docs/gpu.md#accelerate-the-console).
`:gpu` shows completed operations. `:gpu off` returns to the CPU, the
default at boot. Use `:gpu test` for a fill and copy check or `:gpu sdma`
to test an [RX 9060 XT DRM context](docs/gpu.md#rx-9060-xt-in-qemu).

**To power off**, save `/work` with `:sync` first if you use a workspace
disk. Shutdown does not save changes automatically. Enter `:shutdown`,
then `y` and Enter to stop background jobs and power off. Enter alone or
Esc cancels. `:system` reports ACPI support. If [cleanup](docs/kernel.md#safe-shutdown)
cannot finish, Jihoox reports the problem and keeps the session open.

## Check a change

```sh
jihoop test --groups
jihoop test --offline -O3 elf/image regions/holes input/scancodes
jihoop test --offline -O3 workspace editor framebuffer acpi
jihoop test --offline -O3 pci rtl8125 xhci
jihoop test --offline -O3 pci/nvme nvme disk media/nvme interactive/nvme
jihoop test --offline -O3 guest/compiler guest/smp
jihoop test --offline -O0 guest/headless
jihoop test --offline -O3 interactive/isolation interactive/shell
jihoop test --offline -O3 interactive/checked interactive/frame_proof interactive/debug
jihoop test --offline -O3 interactive/jobs interactive/project interactive/disk interactive/usb interactive/usb_serial
```

The guest tests require QEMU and OVMF. They exercise page reuse, timer
preemption, threads, child processes, ring 3 fault recovery and the kernel
rebuild. They cover one CPU with 256 MiB, two CPUs with graphics and four
CPUs with the PIT disabled. The FAT disk tests also use mtools. For independent
proof replay, build `jproof` with `jihoop -C ../jihoop build jproof --offline`
and run `jihoop ci proofs --offline`. See the [proof scope](docs/memory.md)
and the [job list](ci.jhp).

## Website

`jihoop build site --offline` renders the English and Korean [website](site/)
in `out/site/`. Preview it with `folio serve out/site`. The
[Pages workflow](.github/workflows/pages.yml) runs `jihoop ci site --offline`
to check both editions and build the site without QEMU.

The screenshots come from [the guides](docs/). The lake illustration was
generated with ImageGen. [Jihoop Gori and Gori Mono](https://github.com/jihoop-lang/fonts)
are bundled under the [SIL Open Font License](site/assets/OFL.txt).

## Current limits

Jihoox is tested with QEMU and OVMF. The EFI image is unsigned. The
[scheduler](docs/smp.md) has 32 user thread slots across 16 process
slots. Kernel operations share one lock. The workspace keeps up to eight
background jobs and up to 16 KiB of detached output per job.

The [JX64 loader](docs/jx.md) starts a program with Jihoop strings and
slices. The [user ABI](docs/kernel.md) also accepts compatible static ELF
programs. Use `:inspect /hello` to see the image format and requested
services. Run `:run /examples/jobs.jihoop` to capture the greeting and
see how Jihoox enforces the parent grant. Use `std.thread`, `std.process` and
`std.task` for concurrency. Dynamic linking, `fork`, pipes and networking
are unavailable. The [NVMe driver](docs/nvme.md) targets a dedicated QEMU
namespace. Hardware boots use RAM for guest files. Use trusted guest
programs. A USB boot on a physical PC verified the
[RX 9060 XT fill and copy](docs/gpu.md#try-the-experimental-rx-9060-xt-driver).
Automated boot checks use QEMU. See the [hardware limits](docs/usb.md) before testing
a different keyboard or relying on ACPI shutdown.

[Apache License 2.0](LICENSE)
