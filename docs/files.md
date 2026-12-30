# Files in Jihoox

[Korean](ko/files.md)

The [media builder](../tools/media.jhp) puts the kernel and `JIHOOX.FS`
in `EFI/BOOT`. The [UEFI loader](../src/boot/uefi.jhp) reads the archive
from the same volume as the kernel before it exits boot services.
The [RAM filesystem](../src/fs/ramfs.jhp) then owns the guest's directory
tree. Files written by one program are visible to later programs in the
same boot. Only [studio mode](studio.md) restores a saved `/work` on reboot.

## Add a file

Place a regular file under [root](../root/) and run `jihoop build`.
For example, [root/examples/hello.jhp](../root/examples/hello.jhp)
appears as `/examples/hello.jhp`. The [packer](../tools/pack.jhp) reserves
`/bin/jihoop` for the `x86_64-jihoox` compiler, `/lib` for its libraries,
`/src` for the [kernel sources](../src/) and `/boot` for boot metadata.
It visits regular files in byte order, skips symlinks and omits empty
directories. Changes to timestamps alone leave the archive unchanged.
The kernel prepares `/tmp` at mount time and sets `TMPDIR=/tmp`.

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
It writes `/rebuilt.efi`. A background rebuild with `:bg :kernel` writes
`/background.efi`. Each compares its result with the boot-time copy at
`/boot/original.efi`. The test volume sets `/boot/mode` to `verify`.
Interactive volumes use `interactive`. The [USB build](usb.md) selects
`hardware` to run the comparison at startup and keep accepting input.
The `studio` archive enables a separate workspace disk. All four modes run the same kernel. These files
follow the ordinary RAM filesystem rules, so this is a reproducibility
check for trusted inputs.

The [file example](../root/examples/files.jhp) takes a fresh file path.
For instance, pass `/examples/sample.bin` as its only argument in Jihoox.
It writes 12 bytes, including a NUL, checks that a second exclusive create
fails, reads back the bytes and removes its file. It also checks that an
ordinary file cannot have children. A successful run prints
`Jihoox read back 12 bytes`.

## How the compiler uses the filesystem

* A [JX64](jx.md) program uses `path` on an open file to ask for its
  canonical name. Passing `-1` selects the running image. Anonymous
  files and unlinked files have no name. Only the ELF compatibility
  path recognizes `/proc/self/exe` and `/proc/self/fd/N`.
* `jihoop build` writes a temporary file relative to an open directory
  and renames it when complete. An existing reader can finish its copy.
* `jihoop run` writes an anonymous memory file and replaces the running
  compiler with its contents. The loader checks the image, arguments
  and service set before releasing any close-on-exec descriptors.
  The program keeps its current directory and console.

## Guest file calls

The native interface returns a `FileInfo` for metadata. Each `next` call
writes one `DirectoryEntry` and returns 1, or 0 at the end. Names have
a byte length and exclude `.` and `..`. The ELF adapter can read the same
directory through `getdents64`, including dot entries. Both interfaces
share the cursor of an inherited handle.

Unknown operations return `-38`. Unsupported requests and terminal
operations on regular files return `-25`.

| Calls | Behavior |
| --- | --- |
| `openat`, `close`, `read`, `pread64`, `write`, `lseek` | Separate positions for each open. Reads at an explicit offset leave the position unchanged. Writes after a seek fill any gap with zeros. |
| `mkdirat`, `chdir`, `getcwd`, `next`, `unlinkat` | Resolve relative paths from the working directory or a directory descriptor. Only empty, unused directories can be removed. |
| `renameat`, `renameat2` | Move regular files. `RENAME_NOREPLACE` (1) installs a file or directory at an unused name. `RENAME_EXCHANGE` (2) swaps two existing files or two existing directories. |
| `fstat`, `newfstatat`, `fchmod`, `faccessat` | Report mode, inode and size. Timestamps are zero. Executable checks use the execute bits. |
| `path`, `inspect` | Get the canonical name or a copy of executable metadata from an open file. |
| `memfd_create` | Anonymous files, optionally with `MFD_CLOEXEC`. No sealing or shared file mappings. |
| `fcntl` | Duplicate with `F_DUPFD` or `F_DUPFD_CLOEXEC`, read and change the close-on-exec bit, or read status flags. |
| `poll` | Check up to 64 descriptors for input and output or sleep with a timeout. A negative slot is ignored. |
| `ioctl` | The console accepts `TCGETS`, `TCSETS` and `TIOCGWINSZ`. Without a framebuffer the reported size is 80 columns by 24 rows. |

[Publication](../tests/cases/fs.jhp) can exchange a staged directory with
the live one, then repeat the exchange to roll back. JX and ELF use the
same operation. The kernel rejects moves into a directory's own subtree
and exchanges between ancestors and descendants. Open handles and the
working directory follow their original nodes. An exchange preserves
directory listing positions. After removing entries, rewind before
listing again because a saved position can skip a remaining name.
Cleanup can remove a directory only after its children and open references
are gone. An open file stays readable after its name is removed.

Init gives a new program three console descriptors. A child started by
`std.process` receives the requested stdin, stdout and stderr. Duplicates
and inherited streams share the file position with the original handle,
including when a capture redirects output to a memory file. A separate
open has its own position. The [process example](../root/examples/processes.jhp)
passes input and collects both output streams.

The [terminal](../src/kernel/tty.jhp) keeps settings per process. Use
`std.terminal.raw` for a one-byte read or normal line input for editing
and echo. A detached job waits for `:fg` before taking console input.
The [key example](../root/examples/keys.jhp) prints the bytes of an arrow key.

A process can hold 64 descriptors. File access uses one identity. There is no multi-user permission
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
jihoop test fs/guest fs/compiler fs/exec fs/inherit fs/duplicate fs/poll
jihoop test --offline -O3 fs
```
