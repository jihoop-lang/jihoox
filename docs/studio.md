# Keep a project across QEMU boots

[한국어](ko/studio.md) · [Workspace](workspace.md) · [Boot](boot.md)

Run `jihoop build studio --offline -O3` in the Jihoox checkout. Add
`-- -display none` to work over COM1. The first launch creates a private
8 MiB file at `out/work.img`. Later launches reuse it. The EFI files in
`out/studio` are rebuilt separately and attached read-only.

Studio uses virtio and stores two full snapshots. For a larger workspace
with block-level updates, see the separate [NVMe disk](nvme.md).

For another boot with the same kernel and starting files, use
`jihoop build resume --offline -- -display none`. It checks that the EFI
image matches the studio archive and reuses the existing disk. It skips
the cross-build. Run `studio` again after editing sources on the host.
Each boot starts a new session with the last saved version of `/work`.

At the prompt, copy a program, save a declaration and commit both.

```text
jihoox.mkdir("/work/demo")
jihoox.copy("/examples/hello.jhp", "/work/demo/main.jhp")
let scale = 7
:save /work/demo/vars.jhp
jihoox.disk()
jihoox.sync()
jihoox.shutdown()
```

Confirm with `y` and Enter. Run the same build command again, then try

```text
jihoox.list("/work/demo")
jihoox.run("/work/demo/main.jhp")
:load /work/demo/vars.jhp
6 * scale
```

The expression prints `42`. `:load` checks the source before adding it to
the session. Nothing in the saved tree runs automatically.

## Bring a host project into Jihoox

Point `--inbox` at a directory you want to share. Place it before the
QEMU options. This example uses the project's own small test application.

```sh
jihoop build studio --offline -O3 -- --inbox root/examples/project -display none
```

The files arrive in `/inbox` on the boot volume. Copy them to an unused
name in `/work` and run the complete project in the guest.

```jihoop
jihoox.copy("/inbox", "/work/answer")
jihoox.check("/work/answer")
jihoox.test("/work/answer")
jihoox.build("/work/answer")
jihoox.run("/work/answer/out/bin/answer")
jihoox.sync()
```

The program prints `The answer is 42`. Run `resume` after shutting down
and try the same `jihoox.run` call. [Extract the result](#export-to-the-host)
to get the source files and build output back.

Only regular files are packed. Names beginning with a dot, directories
named `out`, links and empty directories are skipped. Dependencies from
`.jihoop` are therefore absent. Choose a self-contained, trusted project.
Allow up to 4,096 visible entries and 128 directory levels. The entire
boot archive, including the toolchain and project, must fit in 16 MiB.
Keep `root/inbox` free for the import. Files are copied at build time,
so guest changes cannot modify the host project.

## What gets saved

- **Ctrl+S** in the editor writes to RAM. Return to the prompt with Esc
  and enter **`jihoox.sync()`** to save the entire `/work` directory to disk.
  Wait for the saved generation number before powering off. Closing QEMU
  or confirming `jihoox.shutdown()` does not run `jihoox.sync()`.
- **`jihoox.disk()`** compares each path, permission and file byte against the
  saved copy in memory. Repeating **`jihoox.sync()`** without changes keeps both
  generations. After recovery, an explicit sync writes a fresh second copy.
- The usage report includes record headers and paths, even when the
  tree is too large. One snapshot holds 4,096 entries and 4,190,208 bytes.
  Empty directories, binary files and execute permissions survive.
  If the tree is too large or `/work` is missing, saving stops before I/O.
- Wait for jobs writing project files to finish. A snapshot captures the
  tree at one instant, which can be midway through a multi-file build.
  The OS serializes access during the copy and synchronous disk I/O.
- Files elsewhere, input history, jobs and unsaved declarations remain
  temporary. The ordinary boot, image, test and hardware targets never
  request a writable disk. Keep `root/work` free for studio mode.

**Back up `out/work.img` while QEMU is stopped**, especially before
cleaning `out/`. Use a trusted local image. The checksums detect damaged
records and interrupted saves. They do not authenticate the contents.

## Export to the host

With QEMU stopped, run `jihoop build extract --offline` from the checkout.
The newest intact snapshot appears in a fresh directory such as
`out/work-3/`. To recover the preceding generation, run
`jihoop build extract --offline -- previous`. Move a previous export first
if its name already exists. The tool leaves the image unchanged and writes
files without execute permissions. Copy important files outside `out/`.

## Recovery and format

Only the studio boot archive asks for the
[virtio block device](../src/drivers/virtio_blk.jhp) in PCI slot 00:0a.0.
The driver checks its ID, capacity, write and flush support, and serial
`JIHOOX-WORK-V1`. It uses a legacy split queue and a pinned 64 KiB transfer
buffer. It never formats a disk. No raw disk handle is exposed to applications.

The [snapshot format](../src/fs/snapshot.jhp) divides the image into two
4 MiB banks. Sector 0 identifies the image with `JXWORK01`. In each bank,
sector 1 holds `JXSAVE01`, generation, byte length, record count, payload
CRC-32 and header CRC-32. Records begin at sector 8 and contain path length,
data length, mode, path and data. Numbers use unsigned little-endian 32-bit
words. Paths start with a slash relative to `/work`. Parents precede children.

A save writes the inactive payload, flushes, writes its commit sector,
then flushes again. Boot tries the newest intact generation first. If a
checksum fails, the previous intact copy can be recovered. The restored
tree becomes visible only after every record has been accepted.
With no valid copy or a device error, Jihoox continues in RAM and refuses
to save. Preserve the image before trying another boot.

Run `jihoop test --offline -O3 snapshot pci/workspace interactive/studio`
for the host checks and four QEMU boots, including damaged images.
