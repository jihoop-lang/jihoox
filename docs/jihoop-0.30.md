# Jihoox with Jihoop 0.30.0

[한국어](ko/jihoop-0.30.md) · [Build and boot](boot.md) · [Workspace](workspace.md)

Use a matching Jihoop compiler, sources and library. Keep systems code in
`.jhp` files. Use `.jihoop` for checked programs. Existing JX64 images keep
the same version 1 header and service bits.

## Try the changes

Run the [offline build](../README.md#boot-from-the-workspace), boot Jihoox,
then enter these commands at `jihoox>`.

```jihoop
jihoox.run("/examples/jobs.jihoop")
jihoox.test("/examples/jxinfo")
jihoox.prove("/examples/jxinfo/tests/main.jihoop", "/grant")
jihoox.prove("/src/fs/words.jihoop", "/words")
jihoox.debug("/examples/welcome.jihoop", "/welcome")
jihoox.locate("/welcome", "main").line
```

- The builder checks the proof in [the greeting](../root/examples/welcome.jihoop)
  when preparing the media. Use `jihoox.hello()` to rebuild it inside Jihoox.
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
- `jihoox.checked_ko()` or `jihoox.checked()` starts a separate proof session. `:quit` returns
  to your declarations. In `jihoox.edit`, use **Tab**, **Ctrl+K** and **Ctrl+R**
  to complete, check and run either file type.
- [`jihoox.prove`](workspace.md#replay-a-proof) exports a certificate and goals,
  then runs `/bin/jproof` with only console and file access. Review and
  retain independent goals when the expected statement matters. Try
  [the frame allocator](memory.md#replay-inside-jihoox) for a kernel example.
- [`jihoox.locate`](jx.md#find-a-source-position) returns the source path,
  line and column for a function name or a fault RIP. The last expression
  above returns `5`. Open that line with `jihoox.edit("/examples/welcome.jihoop:5:5")`.
  Keep the image and source from the same build.

## Build and runtime measurements

These are local medians on an x86-64 Linux host with an AMD EPYC 9V74 and
a four-CPU quota. The measurements use Jihoop
[0.29.0](https://github.com/jihoop-lang/jihoop/commit/1c7da88b01e88317ff0238e063b45fcc54102411)
and [0.30.0](https://github.com/jihoop-lang/jihoop/commit/9b08cdcd74abe0e99cdd5ce4e2e584d19945d576)
with each compiler built at `-O3` and using its own library. All builds
and QEMU runs used the same logical CPU via `taskset -c 1`. CPU time sums
user and system time from `wait4`. Host load and emulation affect wall time.

### Same kernel source

Jihoop 0.29.0 cannot assemble the narrow `movzx` MMIO load in the newer
kernel or import its `.jihoop` modules. Both compilers built [Jihoox f8932c1](https://github.com/jihoop-lang/jihoox/commit/f8932c15376ed7033781a57efbd8710e889af43c).
Run each command five times, alternating compiler order.

```sh
jihoop check --offline --target uefi -O3 src/main.jhp
jihoop build --offline --target uefi -O3 src/main.jhp -o out/benchmark.efi
```

| Jihoop | Operation | Wall | CPU | Peak RSS | EFI size |
| --- | --- | ---: | ---: | ---: | ---: |
| 0.29.0 | Check | 1.100 s | 1.098 s | 62,088 KiB | – |
| 0.29.0 | Build | 0.987 s | 0.986 s | 62,088 KiB | 238,080 B |
| 0.30.0 | Check | 0.629 s | 0.629 s | 57,120 KiB | – |
| 0.30.0 | Build | 0.680 s | 0.679 s | 57,120 KiB | 239,616 B |

On this source the new compiler used less CPU time and memory.
The resulting EFI image grew by 1,536 bytes.

### Complete boot image

Use [Jihoox f1635b8](https://github.com/jihoop-lang/jihoox/commit/f1635b8ee4738193dfd90c9ce0e5a21cef3a57ea)
and Jihoop 0.30.0. Populate the [local cache](boot.md#rebuild-after-an-edit)
once with `jihoop build --offline -O3`. Alternate three runs of each command.
Over five runs the current kernel alone took 1.315 s of wall time and
1.047 s of CPU time. `JIHOOX_NO_CACHE` bypasses the Jihoox build cache.
The operating system can still cache files.

| Command | Wall | CPU | Peak RSS |
| --- | ---: | ---: | ---: |
| `JIHOOX_NO_CACHE=1 jihoop build --offline -O3` | 9.054 s | 7.356 s | 252,756 KiB |
| `jihoop build --offline -O3` | 2.471 s | 1.946 s | 33,824 KiB |

All six runs produced identical SHA-256 digests for both files. The EFI
image was 329,216 bytes and `JIHOOX.FS` was 4,489,653 bytes. Reusing five
executables saves compilation time when editing the files under `root/`.
Every build still stages the sources, compiles the greeting and packs a fresh archive.

### Boot and first expression

Rotate the images over three boots each in QEMU 10.0.13, q35 TCG, two
vCPUs, 512 MiB, OVMF and COM1 with `-display none -vga none`. Time the
first serial message after `ExitBootServices` to `jihoox>`, then send
`6 * 7` and wait for `42` and the next prompt.

| Jihoox | Jihoop | Handoff to prompt | First expression |
| --- | --- | ---: | ---: |
| f8932c1 | 0.29.0 | 1.212 s | 0.722 s |
| f8932c1 | 0.30.0 | 1.178 s | 1.267 s |
| f1635b8 | 0.30.0 | 0.224 s | 0.538 s |

The port checks the service grant of the staged greeting and runs it
directly. Use `:hello` and `:files` to compile the examples inside Jihoox.
Verification and hardware boots compile both examples and compare the
greeting byte for byte with the host build.

The older shell launches the compiler twice for an expression. The new
shell sends a single expression directly to `jihoop eval` for checking and
execution. Only declarations that pass a separate check enter the session.
