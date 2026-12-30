# Jihoox

[한국어](README.ko.md) · [Boot](docs/boot.md) · [Kernel](docs/kernel.md) · [Memory](docs/memory.md) · [Files](docs/files.md)

Jihoox is an experimental x86-64 kernel written in Jihoop. Boot it in
QEMU, press **K** and watch the guest compile its own kernel. Jihoox
compares every byte of the result with the EFI image used for this boot.

![Jihoox running the Jihoop compiler and rebuilding the kernel in QEMU](docs/boot.png)

The firmware starts a single EFI application. After `ExitBootServices`,
Jihoox owns the processor, page tables, console and RAM filesystem. It
loads the ordinary static x86-64 Linux build of Jihoop as a ring 3
process and implements the subset of system calls that the compiler uses.
All kernel code, including the small inline assembly blocks for x86-64,
builds with the Jihoop toolchain.

## Boot from the workspace

Use an x86-64 Linux host with adjacent `jihoop` and `jihoox` checkouts.
The compiler must support `asm entry`, nonreturning native callbacks
and the extended `libjihoop.uefi` bindings in this workspace. Build the
matching compiler once from the workspace root.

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

## Try the compiler

On boot the compiler prints its version, builds [hello.jhp](root/examples/hello.jhp)
and runs the new ELF. Watch for `6 * 6 + 6 = 42` followed by exit status
42. The [file demo](root/examples/files.jhp) uses `jihoop run` to write,
read and remove a file containing a zero byte.

Use the QEMU keyboard or COM1. Each shortcut runs one operation.

| Key | Action |
| --- | --- |
| **E** | Type a Jihoop expression such as `let n = 9; n * n + 2`. Press Enter to see `83`. |
| **R** | Enter an absolute source path. An empty line runs [greet.jhp](root/examples/greet.jhp) and asks for a name. |
| **K** | Rebuild `/src/main.jhp` for `x86_64-uefi` as `/rebuilt.efi` and compare it with `/boot/original.efi`. |
| **Enter** | Build and run the hello program again. |
| **V** | Print the guest compiler version. |
| **F** | Repeat the binary file demo. |

For your own program, place a source file at `root/demo.jhp`, rebuild
the boot volume, press **R** and type `/demo.jhp`. The editor accepts
72 printable ASCII characters, Backspace, Enter and Esc. Ctrl+D sends
end of input on an empty line. Esc can also interrupt a running program.

## Check a change

```sh
jihoop test --groups
jihoop test --offline -O3 elf/image regions/holes input/scancodes
jihoop test --offline -O3 guest/compiler
jihoop test --offline -O0 guest/headless
jihoop test --offline -O3 interactive/disk
```

The two guest tests require QEMU and OVMF. They exercise page reuse,
timer preemption, recovery from a ring 3 exception and the kernel rebuild.
The headless machine uses 256 MiB. The disk test also uses mtools and
sends PS/2 keystrokes to an ordinary interactive boot. For independent
proof replay, build `jproof` with `jihoop -C ../jihoop build jproof --offline`
and run `jihoop ci proofs --offline`. See the [proof scope](docs/memory.md)
and the [job list](ci.jhp).

## Current limits

Jihoox targets QEMU with OVMF and unsigned media. There is one foreground
user process. The ELF loader and syscall interface support the static
Jihoop toolchain and compatible programs. Dynamic linking, process
creation from user space, networking and persistent disk writes are
outside this release. Rebooting restores the original files. Use trusted
guest programs. Physical hardware and multi-user isolation are untested.

[Apache License 2.0](LICENSE)
