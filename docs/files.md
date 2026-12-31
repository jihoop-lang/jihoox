# Files in Jihoox

[Korean](ko/files.md)

The [media builder](../tools/media.jhp) puts the kernel and `JIHOOX.FS`
in `EFI/BOOT`. The [UEFI loader](../src/boot/uefi.jhp) reads the archive
from the same volume as the kernel before it exits boot services.
The [RAM filesystem](../src/fs/ramfs.jhp) then owns the guest's directory
tree. Files written by one program are visible to later programs in the
same boot. [NVMe](nvme.md) and [studio](studio.md) restore a saved
`/work` on reboot. In either mode, run `jihoox.sync()` to persist changes.

## Add a file

Place a regular file under [root](../root/) and run `jihoop build`.
For example, [root/examples/hello.jhp](../root/examples/hello.jhp)
appears as `/examples/hello.jhp`. The [packer](../tools/pack.jhp) reserves
`/bin/jihoop` for the `x86_64-jihoox` compiler, `/bin/shell` for the prompt,
`/bin/edit` for the editor, `/hello` for the checked greeting, `/lib` for the libraries,
`/src` for the [kernel sources](../src/) and `/boot` for boot metadata.
It visits regular files in byte order, skips symlinks and omits empty
directories. Changes to timestamps alone leave the archive unchanged.
The kernel prepares `/tmp` at mount time and sets `TMPDIR=/tmp`.
It keeps the [package version](../project.jhp) from `/boot/version`,
the mode and the optimization level for [`jihoox.fetch()`](workspace.md#system-summary)
even if you later edit the files in RAM.

Use `jihoox.run("/examples/memory.jhp")` to pass a source path as a single
argument to `jihoop run --offline`.
This example tests page reuse across a timer tick.
The [greeting](../root/examples/greet.jhp) uses standard input.
It reads one byte at a time, so the kernel retains the rest of each
submitted line until the program asks for more.

The [workspace](workspace.md) lists guest paths with `jihoox.list("/")`. `:save`
creates a new file containing the current declarations. The editor stages
a complete replacement in RAM before publishing a save. Open handles
still refer to the old inode. On failure the existing name is unchanged.

`jihoox.kernel_check()` uses `/boot/opt` to match the host optimization level.
It writes `/rebuilt.efi`. A background rebuild with `jihoox.rebuild()` writes
`/background.efi`. Each compares its result with the boot-time copy at
`/boot/original.efi`. The test volume sets `/boot/mode` to `verify`.
Interactive volumes use `interactive`. The [USB build](usb.md) selects
`hardware` to run the comparison at startup and keep accepting input.
The `nvme` and `studio` archives select an NVMe or virtio workspace
disk respectively. All five modes run the same kernel. These files
follow the ordinary RAM filesystem rules, so this is a reproducibility
check for trusted inputs.

The [file example](../root/examples/files.jhp) takes a fresh file path.
For instance, pass `/examples/sample.bin` as its only argument in Jihoox.
It writes 12 bytes, including a NUL, checks that a second exclusive create
fails, reads back the bytes and removes its file. It also checks that an
ordinary file cannot have children. A successful run prints
`Jihoox read back 12 bytes`.

Run `jihoox.run("/examples/directory.jhp")` to create, enumerate and remove
8,192 small files. The [directory example](../root/examples/directory.jhp)
checks each name exactly once regardless of listing order. It refuses
to reuse an existing directory. With no argument it uses
`/tmp/jihoox-directory`. A successful run prints
`Created, listed and removed 8192 files`.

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

## Save only if the file still matches

Run `jihoox.run("/examples/replace.jhp")`. The [example](../root/examples/replace.jhp)
tries two edits based on the same original text. A successful run prints
`First save kept, stale edits rejected` and removes its temporary files.

Use `import jihoox.file` with the JX64 `files` grant. The [SDK](../src/sdk/file.jhp)
accepts absolute paths shorter than `file.PATH_MAX` (4,096 bytes). Use
`read(path, dest)` to get the byte count or `-2` for a missing file.
Keep a copy of those bytes. Pass `save(path, exists, original, next)`
the existence flag and original bytes from that read. A missing file
uses `false` and `""`. An existing empty file uses `true` and `""`.
Each version can contain up to `file.LIMIT` (65,536 bytes) including embedded NULs.

A save returns 0 on success or `-11` if the file appeared, disappeared
or changed contents. Even a save with unchanged text checks the original.
The [kernel](../src/fs/replace.jhp) compares the bytes and publishes a
replacement under one lock. A file recreated with identical bytes still
matches. A changed file keeps its mode, and open readers retain the old
inode. An unchanged file keeps its inode. Use `current(path, exists, original)`
to check without writing. Another writer can act after that check.

The [request](../src/sdk/replace_abi.jhp) is a Jihoox extension to the JX64
`files` service. Call `0x4a580038` with the address of an eight-byte-aligned
`Request` in RDI. The three counted strings are followed by a flags word.
`EXISTS` (1) expects a regular file. `CHECK` (2) requires an empty `next` and
skips publication. The kernel validates the entire request and all ranges
before using their bytes. A directory returns `-21`, an oversized version
`-27`, an invalid mapping `-14` and insufficient heap space `-28`.
Failures leave the existing file intact.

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
and echo. A detached job waits for `jihoox.foreground(pid)` before taking console input.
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

## Large directories

Each directory has a [balanced name index](../src/fs/index.jhp) and
a sibling list. The kernel's `fs.list_prefix` returns the total number of
matches. It fills a page in byte order at a zero-based offset, skipping
subtrees using their entry counts. Names are borrowed until the next
mutation. In a directory of *n* entries, reading *k* matches takes
O(log *n* + *k*) node visits and no heap allocation.

Guest directory reads follow the sibling list in linear time. A seek or
a changed directory invalidates the cached next entry. The numeric
position still applies, even when another handle shares the cursor.
On x86-64, the index and links add 48 bytes per node. Path storage and
cursor state add 5.5 KiB per process. The [heap](memory.md) uses 128 KiB
to track allocations in 16 MiB, or 512 KiB in 64 MiB with an NVMe mount.

### Read a page from a JX64 program

The [catalog client](../src/client/catalog.jhp) takes a reusable
`catalog.Page` and a slice of at most 32 `catalog.Entry` values.
`catalog.list(&page, "examples", "gr", 0, entries[..])` finds names
starting with the bytes `gr` in `/examples`. Both `examples` and
`/examples` start from the volume root, even after `chdir`.
An empty prefix matches every entry.

The return value is the total number of matches or a negative error.
If the total exceeds the zero-based offset, read up to
`min(entries.len, total - offset)` slots and advance by that count.
An empty slice requests only the total. Names borrow the caller's page
until its next use. Copy any names you want to keep across calls.
Each call sees the directory at that instant. Changes between calls can
shift later entries.

The [JX64 request](../src/api/catalog.jhp) requires `files`. Call
`0x4a580039` with an eight-byte-aligned pointer to a `Query`, the
offset, the output address and the row capacity. The counted path and
prefix can contain at most 4,095 and 255 bytes respectively. Each row
has a length byte, a directory flag (0 or 1) and 255 bytes of name
storage with zero padding. A full page occupies 8,224 bytes. The
[kernel](../src/fs/catalog.jhp) validates the entire requested output
range before copying any rows. An invalid mapping returns `-14`.
A negative offset or capacity outside 0 through 32 returns `-22`.

### Measure the filesystem

The [host benchmark](../tools/bench_fs.jhp) creates 13-byte modules in
sorted or permuted order, looks up each name, scans all entries with
JX64 `next`, requests the first 128 names in byte order and unlinks every
file. It prints nanoseconds per directory for 16, 128, 1,024 and 8,192
files. An archive argument selects a separate real-image test. Both runs
call the RAM filesystem directly with simulated guest memory.

In a checkout containing `5d40547`, compare both versions with the
same benchmark source, compiler and boot archive.

```sh
jihoop build --offline -O3
dir=$(mktemp -d out/fs.XXXXXX)
git archive 5d40547 src/fs src/memory | tar -x -C "$dir"
mkdir "$dir/tools"
cp tools/bench_fs.jhp "$dir/tools/"
jihoop build --offline -O3 "$dir/tools/bench_fs.jhp" -o "$dir/before"
jihoop build --offline -O3 tools/bench_fs.jhp -o "$dir/after"
for bench in "$dir/before" "$dir/after"; do
    "$bench"
    "$bench" out/esp/EFI/BOOT/JIHOOX.FS
done
```

These times are in microseconds for one directory of 8,192 files.
Measurements used Jihoop 0.29.0 on one AMD EPYC 9V74 core under x86-64
Linux. Each number is the median of three paired runs. Each run discarded
one warmup and took the median of seven samples.

| Work (µs) | Sorted before | Sorted after | Permuted before | Permuted after |
| --- | ---: | ---: | ---: | ---: |
| Save all | 439,963 | 7,281 | 459,104 | 8,617 |
| Look up all | 450,726 | 5,214 | 452,158 | 4,313 |
| Scan all | 74,342 | 882 | 70,338 | 880 |
| List first 128 | 18,316 | 2.79 | 1,092 | 5.14 |
| Unlink all | 952,507 | 8,967 | 853,734 | 10,351 |

Index maintenance costs time on small directories. Saving 16 files in
order took 4.07 µs before and 6.31 µs after. Mounting a 3,127,613-byte
boot archive with 305 files went from 81.5 to 136.8 µs. Looking up all
305 files took 58.1 and 55.2 µs respectively. Calling JX64 `faccessat`
on every path, including copying each argument, took 165.6 and 100.9 µs.

### Measure a complete command

Running `:run /examples/directory.jhp` on COM1 took 11.13 s before and
1.36 s after, including compilation in the guest. A copy built with
`jihoop build --offline -O3 --target jihoox root/examples/directory.jhp -o out/directory`
and packaged as `/bin/directory` took 9.84 s and 0.65 s respectively.
Both images included the same example and binary. Start a headless
session with `jihoop build boot --offline -O3 -- -display none -vga none`.

QEMU 10.0.13 used q35, TCG, two virtual CPUs, 512 MiB and OVMF on one
host core. The timings run from sending the command to receiving the
next prompt. Two paired boots reversed the order of versions. After a
warmup per command in each boot, the median covers six requests per
version and command. Timings vary with the host and workload.

## Archive format

[Version 1](../src/fs/archive.jhp) starts with the four bytes `JXFS`, then
the version number and file count. Each record contains the path length,
file length, path bytes and file bytes, in that order. Every integer is an
unsigned 32-bit little-endian word. There is no padding or terminator.

The kernel and the host packer import the same
[checked word operations](../src/fs/words.jihoop). The kernel lends the mapped image
as `&Bytes` for unaligned reads. A short read becomes `-1`, outside the
range of all valid words. The packer lends four writable bytes and
rejects values that would lose bits. Two scalar proofs establish these
range properties. The host tests also check byte order and that a failed
write leaves all bytes unchanged.

Paths are absolute, with at most 4095 bytes and 255 bytes per component.
The mount rejects NUL, empty components, `.`, `..`, duplicate names, file
and directory conflicts, incomplete records and trailing bytes.

The archive reader, file writes and user address checks share
[`bounded_end`](../src/fs/bounds.jhp). Its checked contract proves that
accepted byte ranges fit their limit and have exactly the requested
length. The caller remains responsible for memory mappings and ownership.

Run the host checks from the repository root.
The proof case needs `jproof` on `PATH` or the path to the checker in `JPROOF`.

```sh
jihoop check --target uefi --lib --explain src/fs/bounds.jhp
jihoop check --offline --target uefi --lib --static-safety src/fs/archive.jhp
jihoop test --offline -O3 fs/words fs/count fs/archive fs/pack
jihoop test --offline memory_proof/archive_word
jihoop test fs/guest fs/compiler fs/exec fs/inherit fs/duplicate fs/poll
jihoop test --offline -O3 fs replace catalog
```
