# Files in Jihoox

[Korean](ko/files.md)

The [media builder](../tools/media.jhp) puts the kernel and `JIHOOX.FS`
in `EFI/BOOT`. The [UEFI loader](../src/boot/uefi.jhp) reads the archive
from the same volume as the kernel before it exits boot services.
The [RAM filesystem](../src/fs/ramfs.jhp) then owns the guest's directory
tree. Files written by one program are visible to later programs in the
same boot. Rebooting discards all changes.

## Add a file

Place a regular file under [root](../root/) and run `jihoop build`.
For example, [root/examples/hello.jhp](../root/examples/hello.jhp)
appears as `/examples/hello.jhp`. The [packer](../tools/pack.jhp) reserves
`/bin/jihoop` for the x86-64 Linux compiler, `/lib` for its libraries,
`/src` for the [kernel sources](../src/) and `/boot` for boot metadata.
It visits regular files in byte order, skips symlinks and omits empty
directories. Changes to timestamps alone leave the archive unchanged.

Use `:run path` to pass a guest path as one argument to `jihoop run --offline`.
For example, `/examples/memory.jhp` tests page reuse across a timer tick.
The default [greeting](../root/examples/greet.jhp) uses standard input.
It reads one byte at a time, so the kernel retains the rest of each
submitted line until the program asks for more.

The [workspace](workspace.md) lists guest paths with `:ls`. `:save`
creates a new file containing the current declarations. The editor stages
a complete replacement in RAM before publishing a save. Open handles
still refer to the old inode. On failure the existing name is unchanged.

`:kernel` uses `/boot/opt` to match the host optimization level.
It writes a separate `/rebuilt.efi` and compares it with the boot-time copy
at `/boot/original.efi`. The test volume sets `/boot/mode` to `verify`.
Interactive volumes use `interactive`. The [USB build](usb.md) selects
`hardware` to run the comparison at startup and keep accepting input.
All three modes run the same kernel. These files
follow the ordinary RAM filesystem rules, so this is a reproducibility
check for trusted inputs.

The [file example](../root/examples/files.jhp) takes a fresh file path.
For instance, pass `/examples/sample.bin` as its only argument in Jihoox.
It writes 12 bytes, including a NUL, checks that a second exclusive create
fails, reads back the bytes and removes its file. It also checks that an
ordinary file cannot have children. A successful run prints
`Jihoox read back 12 bytes`.

## How the compiler uses the filesystem

* The compiler reads `/proc/self/exe` to locate its library. Opening a
  directory with `O_PATH` and reading `/proc/self/fd/N` gives the compiler
  a canonical path for finding a project.
* `jihoop build` writes a temporary file relative to an open directory.
  A successful `renameat` publishes the finished ELF under its final name.
  A reader with the old file open can finish reading it.
* `jihoop run` creates a memory file with `memfd_create`, writes the ELF
  and calls `execveat` with an empty path and `AT_EMPTY_PATH`. The loader
  can validate the bytes before `exec_fd` changes the executable reference
  and releases descriptors marked `CLOEXEC`. A failed validation preserves
  those descriptors. The program keeps the current directory and console.

## Guest file calls

The kernel accepts a subset of the Linux x86-64 ABI. Calls return negative
errno values on failure. The file dispatcher returns `-ENOSYS` for unknown
calls and `-ENOTTY` for `ioctl` on a valid I/O descriptor.

| Calls | Behavior |
| --- | --- |
| `openat`, `close`, `read`, `pread64`, `write`, `lseek` | Separate positions for each open. Reads at an explicit offset leave the position unchanged. Writes after a seek fill any gap with zeros. |
| `mkdirat`, `chdir`, `getcwd`, `getdents64`, `unlinkat` | Resolve relative paths from the working directory or a directory descriptor. Only empty, unused directories can be removed. |
| `renameat`, `renameat2` | Move regular files. The only optional flag is `RENAME_NOREPLACE`. |
| `fstat`, `newfstatat`, `fchmod`, `faccessat` | Report mode, inode and size. Timestamps are zero. Executable checks use the execute bits. |
| `readlinkat` | Only the two absolute process paths described above. |
| `memfd_create` | Anonymous files, optionally with `MFD_CLOEXEC`. No sealing or shared file mappings. |

A process starts with three console descriptors and can hold 64 descriptors
in total. File access uses one identity. There is no multi-user permission
model, hard linking or general symlink support. User buffers must be mapped
for the requested direction. A bad destination produces `-EFAULT` before
that transfer advances the file position.

The archive and each individual file have a 16 MiB limit. File contents
initially refer to the archive. Metadata and private file contents share a
separate kernel heap. Writing an archived file copies its contents into that
heap. A write can fail with `-ENOSPC` below the file limit when there is
insufficient space for growth.

## Archive format

[Version 1](../src/fs/archive.jhp) starts with the four bytes `JXFS`, then
the version number and file count. Each record contains the path length,
file length, path bytes and file bytes, in that order. Every integer is an
unsigned 32-bit little-endian word. There is no padding or terminator.

Paths are absolute, with at most 4095 bytes and 255 bytes per component.
The mount rejects NUL, empty components, `.`, `..`, duplicate names, file
and directory conflicts, incomplete records and trailing bytes.

The archive reader, file writes and user address checks share
[`bounded_end`](../src/fs/bounds.jhp). Its checked contract proves that
accepted byte ranges fit their limit and have exactly the requested
length. The caller remains responsible for memory mappings and ownership.

Run the host checks from the repository root.

```sh
jihoop check --target uefi --lib --explain src/fs/bounds.jhp
jihoop test fs/guest fs/compiler fs/exec
jihoop test --offline -O3 fs
```
