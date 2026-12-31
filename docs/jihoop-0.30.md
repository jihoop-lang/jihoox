# Jihoox with Jihoop 0.30.0

[한국어](ko/jihoop-0.30.md) · [Build and boot](boot.md) · [Workspace](workspace.md)

Use a matching Jihoop compiler, sources and library. Keep systems code in
`.jhp` files. Use `.jihoop` for checked programs. Existing JX64 images keep
the same version 1 header and service bits.

## Try the changes

Run the [offline build](../README.md#boot-from-the-workspace), boot Jihoox,
then enter these commands at `jihoox>`.

```text
:run /examples/jobs.jihoop
:test /examples/jxinfo
:prove /examples/jxinfo/tests/main.jihoop -> grant
:prove /src/fs/words.jihoop -> words
:debug /examples/welcome.jihoop -> welcome
:where welcome
```

- The builder checks the proof in [the greeting](../root/examples/welcome.jihoop)
  when preparing the media. Use `:hello` to rebuild it inside Jihoox.
  [The jobs example](../root/examples/jobs.jihoop) reads its actual grant,
  checks a child image, captures its output and exit status, and verifies
  that the monotonic clock advances.
  The kernel denies a second child that requests the missing threads service.
- The [boot archive](files.md#archive-format) uses checked little-endian
  operations from both the host packer and the UEFI kernel. A read-only
  borrow lets the kernel inspect the original bytes without a copy.
- Use `std.checked.jihoox` to inspect requested and live grants as optional
  values. `canLaunch` requires files and tasks in the parent and checks that
  the child requests a subset. The kernel checks the grant again at launch.
- `:checked ko` or `:checked` starts a separate proof session. `:quit` returns
  to your declarations. In `:edit`, use **Tab**, **Ctrl+K** and **Ctrl+R**
  to complete, check and run either file type.
- [`:prove`](workspace.md#replay-a-proof) exports a certificate and goals,
  then runs `/bin/jproof` with only console and file access. Review and
  retain independent goals when the expected statement matters. Try
  [the frame allocator](memory.md#replay-inside-jihoox) for a kernel example.
- [`:where`](jx.md#find-a-source-position) gives a copyable `:edit` command
  for the original file, line and column. Use a function name or a fault RIP.
  Keep the image and source from the same build.

## Build and runtime measurements

These are local medians on an x86-64 Linux host with an AMD EPYC 9V74 and
a four-CPU quota. The measurements use Jihoop
[0.29.0](https://github.com/jihoop-lang/jihoop/commit/1c7da88b01e88317ff0238e063b45fcc54102411)
and [0.30.0](https://github.com/jihoop-lang/jihoop/commit/64edf6d6a84fe61f022870d0f7e4638437fed457)
with their own libraries. Shared CPU time and emulation affect wall times.

### Same kernel source

Jihoop 0.29.0 cannot assemble the narrow `movzx` MMIO load in the newer
kernel. Both compilers built [Jihoox f8932c1](https://github.com/jihoop-lang/jihoox/commit/f8932c15376ed7033781a57efbd8710e889af43c).
Run each command five times, alternating compiler order.

```sh
jihoop check --offline --target uefi -O3 src/main.jhp
jihoop build --offline --target uefi -O3 src/main.jhp -o out/benchmark.efi
```

| Jihoop | Check | Build | Peak build RSS | EFI size |
| --- | ---: | ---: | ---: | ---: |
| 0.29.0 | 1.519 s | 1.442 s | 62,304 KiB | 238,080 B |
| 0.30.0 | 1.133 s | 1.333 s | 67,016 KiB | 239,616 B |

### Complete boot image

Use [Jihoox 8456cfd](https://github.com/jihoop-lang/jihoox/commit/8456cfd51083acc212404c91d437eec7aa3708f3)
and Jihoop 0.30.0. Populate the [local cache](boot.md#rebuild-after-an-edit)
once with `jihoop build --offline -O3`. Alternate three runs of each command.
The current kernel alone took 1.423 s to build over five runs.

| Command | Wall time | Peak RSS |
| --- | ---: | ---: |
| `JIHOOX_NO_CACHE=1 jihoop build --offline -O3` | 12.343 s | 314,980 KiB |
| `jihoop build --offline -O3` | 1.723 s | 36,932 KiB |

All six runs produced identical SHA-256 digests for both files. The EFI
image was 328,704 bytes and `JIHOOX.FS` was 4,460,442 bytes. Reusing five
executables saves compilation time when editing the files under `root/`.
Every build still stages the sources and packs a fresh archive.

### Boot and first expression

Rotate the images over three boots each in QEMU 10.0.13, q35 TCG, two
vCPUs, 512 MiB, OVMF and COM1 with `-display none -vga none`. Time the
first serial message after `ExitBootServices` to `jihoox>`, then send
`6 * 7` and wait for `42` and the next prompt.

| Jihoox | Jihoop | Handoff to prompt | First expression |
| --- | --- | ---: | ---: |
| f8932c1 | 0.29.0 | 0.953 s | 0.481 s |
| f8932c1 | 0.30.0 | 0.744 s | 0.868 s |
| 8456cfd | 0.30.0 | 0.993 s | 0.298 s |

This earlier port checked the greeting at boot. Its shell sends a
single expression directly to `jihoop eval` for checking and execution.
Only a check-only compiler invocation can add declarations to the session.
The older shell launches the compiler twice for an expression.
