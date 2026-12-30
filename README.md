# Jihoox

[한국어](README.ko.md) · [Workspace](docs/workspace.md) · [Boot](docs/boot.md) · [USB](docs/usb.md) · [Kernel](docs/kernel.md) · [Memory](docs/memory.md) · [Files](docs/files.md)

Jihoox is an experimental x86-64 kernel written in Jihoop. Boot into a
Jihoop prompt, define functions and edit programs on the RAM disk. Run
`:kernel` to rebuild the running kernel and compare every byte with the
original EFI image.

![A Jihoox session with declarations, a directory listing and an interactive program](docs/boot.png)

The firmware starts a single EFI application. After `ExitBootServices`,
Jihoox owns the processor, page tables, console and RAM filesystem. It
loads the ordinary static x86-64 Linux build of Jihoop as a ring 3
process and implements the subset of system calls that the compiler uses.
All kernel code, including the small inline assembly blocks for x86-64,
builds with the Jihoop toolchain.

## Boot from the workspace

Use an x86-64 Linux host with adjacent `jihoop` and `jihoox` checkouts.
The kernel uses Jihoop’s x86-64 I/O instructions, `std.repl` and the
UEFI `Stall` binding. Build the matching compiler from the workspace root.

```sh
./jihoop/bootstrap/stage1
export PATH="$PWD/jihoop/out:$PATH"
cd jihoox
jihoop build --offline -O3
```

This creates `out/esp/EFI/BOOT/BOOTX64.EFI` and `JIHOOX.FS`. Keep the
two together. To run them, install QEMU for x86-64 and OVMF. The default
firmware files are `/usr/share/OVMF/OVMF_CODE_4M.fd` and
`/usr/share/OVMF/OVMF_VARS_4M.fd`. Set `OVMF_CODE`, `OVMF_VARS` or
`QEMU_SYSTEM_X86_64` to override those paths. The emulator uses a
temporary variable store and a read-only boot volume.

```sh
jihoop build boot --offline -O3
```

For a terminal-only host, append `-- -display none`. Add `-vga none` to
boot without a framebuffer. QEMU uses one virtual CPU, 512 MiB and TCG.
To create a standalone 32 MiB FAT disk with mtools, run
`jihoop build image --offline -O3`. This publishes `out/jihoox.img`.

## Boot a PC from USB

Run `jihoop build hardware --offline -O3` to prepare an experimental
x86-64 UEFI boot. Copy the two files in `out/hardware/EFI/BOOT/` to
`EFI/BOOT/` on a USB drive's FAT32 EFI system partition. See the
[USB guide](docs/usb.md) for prerequisites and how to verify input.
This mode rebuilds the kernel automatically, even without a keyboard,
then leaves the console open. The build writes only to `out/`.

## Work at the prompt

Use a directly attached USB HID boot keyboard on xHCI, PS/2 or COM1.
Type these lines at `jihoox>`, pressing Enter after each one.

```text
let x = 6
x * 7
fn twice(n) = n + n
twice(x)
```

The two expressions print `42` and `12`. Up and Down recall earlier input.
Tab completes commands and paths. Run `:help` for the [command guide](docs/workspace.md)
and `:log` for the startup checks.

Open `:edit /examples/greet.jhp` and press **Ctrl+R**. Enter your name at
`Name>` and keep editing. **Ctrl+S** saves to RAM and **Esc** returns to
the prompt. `:run` runs the same example directly.

**To power off**, enter `:shutdown`, then `y` and Enter. An empty answer
cancels. `:system` reports ACPI support. All edits are lost on shutdown.

## Check a change

```sh
jihoop test --groups
jihoop test --offline -O3 elf/image regions/holes input/scancodes
jihoop test --offline -O3 workspace editor framebuffer acpi
jihoop test --offline -O3 guest/compiler
jihoop test --offline -O0 guest/headless
jihoop test --offline -O3 interactive/disk interactive/usb interactive/usb_serial
```

The two guest tests require QEMU and OVMF. They exercise page reuse,
timer preemption, recovery from a ring 3 exception and the kernel rebuild.
The headless machine uses 256 MiB. The interactive tests also use mtools
and exercise PS/2, USB keyboards and serial input. For independent
proof replay, build `jproof` with `jihoop -C ../jihoop build jproof --offline`
and run `jihoop ci proofs --offline`. See the [proof scope](docs/memory.md)
and the [job list](ci.jhp).

## Current limits

Jihoox is tested with QEMU and OVMF. The EFI image is unsigned.
There is one foreground user process. The ELF loader and syscall interface
support the static Jihoop toolchain and compatible programs. Dynamic linking, process
creation from user space, networking and persistent disk writes are
outside this release. Rebooting restores the original files. Use trusted
guest programs. An earlier USB build booted on a physical PC. Automatic
checks cover QEMU. See the [hardware limits](docs/usb.md) before testing
a different keyboard or relying on ACPI shutdown.

[Apache License 2.0](LICENSE)
