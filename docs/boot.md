# From firmware to the Jihoox console

[Korean](ko/boot.md) · [Entry point](../src/main.jhp) · [Memory](memory.md) · [Files](files.md)

The [build](../build.jhp) writes two files into `out/esp/EFI/BOOT`.
`BOOTX64.EFI` contains both the UEFI loader and the kernel. `JIHOOX.FS`
supplies the guest compiler, its library and the files under [root](../root/).
It also carries the [kernel sources](../src/) and a copy of the EFI image
for a byte-for-byte rebuild check inside Jihoox. Keep both files on the
same FAT volume. The firmware loads the EFI image. Jihoox loads the
compiler later as a user process.

The [staging step](../tools/stage.jhp) builds in a fresh directory.
It replaces the managed `out/esp` tree only after both files are ready.
Put guest additions in `root/` so they survive a rebuild. The image
target also prepares a 32 MiB FAT disk there before publication.

By default the guest receives the compiler running the build and its
adjacent library, or the library selected by `JIHOOP_LIB`. Override
the guest pair with `JIHOOX_COMPILER` and `JIHOOX_LIB` when testing a
different toolchain. Use matching versions for a byte-identical rebuild.

## Try a boot

Run from this checkout with a matching Jihoop compiler and library on the
host. The emulator needs `qemu-system-x86_64` and a matching pair of OVMF
code and variable files. Set `QEMU_SYSTEM_X86_64`, `OVMF_CODE` and
`OVMF_VARS` if the [defaults](../tools/media.jhp) differ on your machine.

```sh
jihoop build --offline -O3
jihoop build boot --offline -O3 -- -display none
```

The second command prepares the files and boots a single x86-64 CPU in
QEMU. The boot volume is read-only. The emulator uses a temporary copy of
the variable store. Omit `-- -display none` to see the framebuffer in a
window. Add `-vga none` after `--` to exercise the serial-only path.
See the [QEMU options](https://www.qemu.org/docs/master/system/invocation.html)
for display and console backends.

Look for these two lines on the serial console.

```text
Jihoox entered after ExitBootServices
[ok] Boot services terminated
```

The first comes from the kernel's COM1 driver. The second runs on a fresh
kernel stack and also appears on supported displays. The kernel then
installs its own page tables and interrupt handlers before starting user
programs. The supported boot environment is QEMU with OVMF and an unsigned
EFI image. The kernel assumes x86-64 long mode, four-level paging, SSE2
and execute-disable support.

## What crosses the firmware boundary

1. [The loader](../src/boot/uefi.jhp) follows the
   [loaded image](https://uefi.org/specs/UEFI/2.10/09_Protocols_EFI_Loaded_Image.html)
   to its device handle. It opens the filesystem on that device, reads
   `\EFI\BOOT\JIHOOX.FS` into contiguous loader data and closes both the
   file and the volume root. An empty archive, premature EOF or a size
   above 16 MiB fails the boot. The [mount](files.md#archive-format)
   checks the archive contents after handoff.
2. The loader copies the active graphics mode and records the ACPI root
   pointer when present. It prefers the ACPI 2.0 or newer table and falls
   back to ACPI 1.0. Discovering the pointer does not parse the tables.
3. It obtains the [memory map and current key](https://uefi.org/specs/UEFI/2.10/07_Services_Boot_Services.html).
   The map and archive use `AllocateMaxAddress` with a ceiling of
   `0xffffffff`. Both must fit the kernel's identity mapping from
   16 MiB through the byte below 4 GiB. The image must fit there too.
4. The final map call and `ExitBootServices` are consecutive firmware calls.
   A stale key triggers a fresh map read. Growing the buffer can itself
   change the map. The loader allows 16 map attempts in total. It reserves
   an extra page before the first exit attempt. On firmware reporting a
   version below [UEFI 2.9](https://uefi.org/specs/UEFI/2.9_A/07_Services_Boot_Services.html),
   it reuses that space without allocating on a retry for compatibility
   with [earlier firmware](https://uefi.org/sites/default/files/resources/UEFI_Spec_2_8_final.pdf#page=291).
5. [BootInfo](../src/boot/info.jhp) carries the image extent, archive,
   optional graphics and ACPI data, and the final version-one map. Its
   descriptor stride includes firmware padding. The kernel keeps the
   backing allocations reserved and retains no firmware service pointers.

## Read the display

The [framebuffer console](../src/drivers/framebuffer.jhp) writes directly
to 32-bit RGB or BGR pixels. It uses the
[graphics protocol's scanline stride](https://uefi.org/specs/UEFI/2.10/12_Protocols_Console_Support.html)
so row padding stays untouched. Missing graphics, unsupported pixel formats
and framebuffers outside the identity mapping leave the serial console
available. The built-in font covers printable ASCII. For other text, read
the original bytes from COM1.

The top bar shows the firmware's layout up to the last conventional or
loader page below 4 GiB. Mint marks conventional RAM, violet marks loader
pages and gray marks holes and other reservations. The lower line reports
the allocator's free and used 4 KiB pages. The [allocator](memory.md)
also excludes the low 16 MiB and its own metadata, so those counters
cover a smaller range than the bar. When space permits, the keyboard
shortcuts stay on the right side of that line as the log scrolls.

## Diagnose a failed handoff

* If the firmware reports `Jihoox could not load`, check for both files
  on the same boot volume and rebuild the archive.
* A malformed map before the first exit attempt returns an error to the
  firmware. Once shutdown has started, the firmware may be only partially
  available. On an unrecoverable error the loader prints the status to
  COM1 and halts without returning or calling firmware console protocols.
* After the serial entry message, use the last kernel line to locate the
  failing stage. A blank window alone does not indicate a stalled boot.

The [loader tests](../tests/cases/boot.jhp) simulate short reads, map
growth and a stale key. The [display tests](../tests/cases/framebuffer.jhp)
check pixel order, padding, scrolling, counters and shortcuts on the host.

```sh
jihoop test boot/handoff boot/map_error
jihoop test --offline -O3 boot framebuffer
```
