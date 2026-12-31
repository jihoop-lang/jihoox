# From firmware to the Jihoox console

[Korean](ko/boot.md) · [Entry point](../src/main.jhp) · [Memory](memory.md) · [Files](files.md)

The default [build](../build.jhp) writes two files into `out/esp/EFI/BOOT`.
The [hardware target](usb.md) uses `out/hardware/EFI/BOOT`.
`BOOTX64.EFI` contains both the UEFI loader and the kernel. `JIHOOX.FS`
supplies the shell, editor, guest compiler, proof checker, library and files
under [root](../root/).
It also carries the [kernel sources](../src/) and a copy of the EFI image
for a byte-for-byte rebuild check inside Jihoox. Keep both files on the
same FAT volume. The firmware loads the EFI image. Jihoox loads the
shell, editor, compiler and checker as [JX64](jx.md) user programs. The media
builder checks each format before publishing the boot files.

The [staging step](../tools/stage.jhp) builds in a fresh directory.
It copies `root/`, the kernel source and host library there before compiling
the EFI image. By default the [packer](../tools/pack.jhp) reads those
same copies, so an edit after compilation cannot change the source
used by `jihoox.kernel_check()`. The build replaces `out/esp` only after both boot files are ready.
Put guest additions in `root/` so they survive a rebuild. The image
target uses the [Jihoop FAT16 writer](../tools/fat.jhp) to create a 32 MiB
UEFI disk and a SHA-256 checksum in the same staging directory. Fixed
timestamps and allocation order make identical boot files produce the
same disk on every rebuild. This step needs no external formatting tools.
Run `(cd out && sha256sum -c jihoox.img.sha256)` to verify the result.
The [desktop image](desktop.md) uses the same layout and kernel.

By default the [build tools](../tools/media.jhp) cross-compile
`compiler/main.jhp` and `proof/main.jhp` for `x86_64-jihoox` with `-O3`.
They find the source
next to the host compiler's library, selected with `JIHOOP_LIB` if set.
The guest gets the same library. If the host toolchain has no source,
set `JIHOOX_COMPILER` to a compiler built for Jihoox. To use
[`jihoox.prove`](workspace.md#replay-a-proof) with this override, set
`JIHOOX_JPROOF` to a matching JX64 checker built with
`--services console,files`. Otherwise the image omits the checker.
The builder rejects any other grant. Use `JIHOOX_LIB`
to override the guest library. Keep both toolchains at the same revision
for a byte-identical kernel rebuild.

Each build compiles the staged [greeting](../root/examples/welcome.jihoop)
at `-O3`, checking its proof and requesting only console and files.
The builder reserves `/hello` and rejects an invalid service mask.
A normal boot runs the greeting directly. Use `jihoox.hello()` to compile it
again in the guest or `jihoox.files()` to run the file example. Verification
and hardware boots perform both checks and require the freshly built
greeting to match the archived one byte for byte.

The [SDK](sdk.md) installs the same [sources](../src/sdk/) as
`/lib/jihoox` on the guest and `out/sdk/lib/jihoox` on the host. Fetch
optional apps once with `jihoop -C desktop fetch --locked`. Build the
desktop disk with `jihoop build desktop_image --offline -O3` or boot it
with `jihoop build gui --offline -O3`. This uses the same EFI kernel as
the base image. The extra applications and fonts live in JIHOOX.FS.

## Build a Jihoox app on the host

From the Jihoox checkout, use a Jihoop 0.30.0 compiler and its matching
library. The SDK target needs no kernel image, compiler sources or emulator.
Keep your program outside `out/sdk` because each successful SDK build
replaces that directory.

```sh
jihoop build sdk --offline
cat > out/sdk-demo.jhp <<'JHP'
import jihoox.version { ABI }

fn main() { println("Jihoox SDK ABI", ABI) }
JHP
JIHOOP_LIB="$PWD/out/sdk/lib" jihoop build --offline --target jihoox \
    --services console out/sdk-demo.jhp -o out/sdk-demo
```

`out/sdk-demo` is a [JX64](jx.md) application requesting only console
access. The command sets `JIHOOP_LIB` for that one build. The host library
installation stays unchanged. In Jihoox, try `import jihoox.version as sdk`
at the prompt followed by `sdk.ABI`. Both use the [same module](../src/sdk/version.jhp).

The SDK stages `std`, `libjihoop` and the modules in `src/sdk/` under
`out/sdk/lib`. The boot builder installs those modules in `/lib/jihoox/`
from the same source snapshot as `/src/sdk/`. Both targets honor a
`JIHOOX_LIB` override for the guest library. If that library already
contains `jihoox/`, the file names and contents must match the SDK exactly.
A conflict leaves the previous build intact.

## Rebuild after an edit

The [builder](../tools/compiler.jhp) keeps five separate executable
outputs. Editing examples under `root/`, changing boot modes or choosing a
different inbox can reuse all five. Each build packs a fresh archive.

| Stored file | Rebuild when these change |
| --- | --- |
| `out/.guest-compiler` | Host compiler, `compiler/`, `proof/` or `lib/` |
| `out/.guest-jproof` | Host compiler, `proof/` or `lib/` |
| `out/.guest-kernel`, `out/.guest-editor`, `out/.guest-shell` | Host compiler, `src/`, `lib/` or optimization level |

SHA-256 keys cover the host executable, target, entry, build flags and
the sorted relative names and contents of the staged files. Reuse requires
a matching key, an intact image digest and a valid image layout. The
builder checks JX64 grants as well. The shell and checker get only console and files.

The cache is a private local build output. Keep it in a trusted workspace.
A missing, damaged or unwritable cache cannot block a fresh build. The
builder ignores symbolic links at the cache filename and uses a single
atomic rename to publish an update. `JIHOOX_COMPILER` bypasses the cache.

To compile from source without reading or updating the cache, run

```sh
JIHOOX_NO_CACHE=1 jihoop build --offline -O3
```

To refresh a cached artifact, remove just its file from the table.
Other files under `out/` can contain your saved workspace.
`jihoop test --offline -O3 media/cache media/cache_recovery media/checker_cache media/checker_image media/system_cache media/greeting`
checks source and flag changes, grants, recovery and the bypass.

## Try a boot

Run from this checkout with a matching Jihoop compiler and library on the
host. The emulator needs `qemu-system-x86_64` and a matching pair of OVMF
code and variable files. Set `QEMU_SYSTEM_X86_64`, `OVMF_CODE` and
`OVMF_VARS` if the [defaults](../tools/media.jhp) differ on your machine.

```sh
jihoop build --offline -O3
jihoop build boot --offline -O3 -- -display none
```

The second command prepares the files and boots two x86-64 CPUs in QEMU.
Add `-smp 1` or `-smp 4` after `--` to change the
[processor count](smp.md). The boot volume is read-only. The emulator uses
a temporary copy of the variable store. Omit `-- -display none` to see the
framebuffer in a window. Add `-vga none` after `--` to exercise the
serial-only path.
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
programs. QEMU with OVMF is the test environment. The unsigned EFI
image assumes x86-64 long mode, four-level paging, SSE2 and execute-disable
support.

## What crosses the firmware boundary

1. [The loader](../src/boot/uefi.jhp) follows the
   [loaded image](https://uefi.org/specs/UEFI/2.10/09_Protocols_EFI_Loaded_Image.html)
   to its device handle. It opens the filesystem on that device, reads
   `\EFI\BOOT\JIHOOX.FS` into contiguous loader data and closes both the
   file and the volume root. An empty archive, premature EOF or a size
   above 16 MiB fails the boot. The [mount](files.md#archive-format)
   checks the archive contents after handoff.
2. The loader prefers the console's graphics protocol, then tries a
   system-wide lookup. It samples the time-stamp counter around a 10 ms
   firmware delay for [timer calibration](kernel.md). It records the ACPI
   root pointer if present, preferring ACPI 2.0 or newer over ACPI 1.0.
   If ACPI is available, it requests a page below 640 KiB for
   [starting other CPUs](smp.md). The kernel inspects processor IDs and
   the [ACPI shutdown tables](usb.md#power-off) before switching page tables.
3. It obtains the [memory map and current key](https://uefi.org/specs/UEFI/2.10/07_Services_Boot_Services.html).
   The map and archive use `AllocateMaxAddress` with a ceiling of
   `0xffffffff`. Both must fit the kernel's identity mapping from
   16 MiB through the byte below 4 GiB. The page-aligned EFI image can
   be anywhere between 16 MiB and 64 GiB. Above 4 GiB the kernel maps
   just the PE sections with their individual permissions.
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

Before handoff, Jihoox also looks up both
[SMBIOS entry points](https://www.dmtf.org/sites/default/files/standards/documents/DSP0134_3.9.0.pdf#page=22).
After validating the final memory map and before switching page tables,
the [reader](../src/boot/smbios.jhp) checks the entry checksums and bounds
each read to a reserved data range. It keeps display names and a total
for system memory from types 1, 2, 4, 16 and 17. Missing or invalid tables
leave those fields out of [`jihoox.fetch()`](workspace.md#system-summary). The
command reads the saved values without calling firmware.

## Read the display

The [framebuffer console](../src/drivers/framebuffer.jhp) writes directly
to 32-bit RGB or BGR pixels. It uses the
[graphics protocol's scanline stride](https://uefi.org/specs/UEFI/2.10/12_Protocols_Console_Support.html)
so row padding stays untouched. The [video window](../src/memory/video.jhp)
maps the scan lines even for a GPU above 4 GiB. Scrolling starts in CPU
mode and compares text cells in RAM. After boot, use `jihoox.gpu_scroll(true)` to
[accelerate scrolling and fills](gpu.md#accelerate-the-console). COM1 remains
available if graphics are missing or unsupported. The built-in font covers
printable ASCII, all 11,172 modern Hangul syllables and 51 compatibility
jamo. A Hangul character occupies two columns. Press **Ctrl+O** for a
two-set keyboard, or use UTF-8 over COM1. Enter `:help ko` for an
introduction in Korean. Other glyphs appear as `?` on the framebuffer.
COM1 preserves the original bytes. See the [display guide](framebuffer.md).

The title shows the active [workspace](workspace.md) or file and the
input device. Use `jihoox.log()` to inspect the boot transcript. Page Up and Page Down
review up to 256 rows without losing the draft. On `jihoox.system()`, the title
becomes a firmware map through the last conventional or loader page below
4 GiB. Mint marks conventional RAM, violet marks loader pages and gray
marks gaps and reservations. The [allocator](memory.md) also excludes
the low 16 MiB and its metadata. Its current counts appear in the text.

## Diagnose a failed handoff

* If the firmware reports `Jihoox could not load`, check for both files
  on the same boot volume and rebuild the archive.
* A malformed map before the first exit attempt returns an error to the
  firmware. Once shutdown has started, the firmware may be only partially
  available. On an unrecoverable error the loader prints the status to
  COM1 and the available framebuffer. It halts without returning or calling
  firmware console protocols.
* After the serial entry message, use the last kernel line to locate the
  failing stage. A blank window alone does not indicate a stalled boot.

The [loader tests](../tests/cases/boot.jhp) simulate short reads, map
growth and a stale key. The [display tests](../tests/cases/framebuffer.jhp)
check pixel order, padding, scrollback, cursor movement and editor overlays on the host.

```sh
jihoop test boot/handoff boot/map_error
jihoop test --offline -O3 boot framebuffer media/snapshot
```
