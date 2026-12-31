# JX64 programs

[한국어](ko/jx.md) · [Program startup](launch.md) · [Kernel](kernel.md) · [Memory](memory.md)

JX64 is the native executable format for x86-64 Jihoox. The first 40
bytes describe the image, its entry point and the services it needs.
The [loader](../src/process/loader.jhp) checks the file and service
request before allocating an address space. At entry, the program finds
a `Launch` record on its stack.

## Read a v1 file

All offsets and sizes are in bytes. Multi-byte fields use little-endian
order. A file may start at any byte in the boot archive.

| Offset | Type | Meaning |
| --- | --- | --- |
| 0 | 4 bytes | ASCII `JX64` (`4a 58 36 34`) |
| 4 | u8 | File format version, 1 |
| 5 | u8 | Launch ABI version, 1 |
| 6 | u8 | Entry kind, 0 through 4 |
| 7 | u8 | Flags, zero |
| 8 | u32 | Entry offset from the start of the code |
| 12 | u32 | Initialized data size in the file |
| 16 | u32 | Total writable data size in memory, including zero-filled storage |
| 20 | u32 | Read-only literal size |
| 24 | u32 | Code size |
| 28 | u32 | Debug data size |
| 32 | u32 | Required service mask |
| 36 | u32 | Reserved, zero |

The header is followed by initialized data, literals, code and optional
debug data in that order, with no padding. The declared sizes must account
for the entire file. Initialized data must fit its memory allocation.
The entry offset must be smaller than the code size, so code cannot be
empty. The loader rejects unknown versions, kinds and service bits.

The kind describes the entry adapter in the program. Every kind receives
the same initial stack.

| Kind | Program interface |
| --- | --- |
| 0 | `main()` |
| 1 | `main(argc: i64)` |
| 2 | `main(argc: i64, argv: **u8)` |
| 3 | Custom startup code, `_start` |
| 4 | `main(args: []str)` |

## Map the image

The loader assigns addresses from `0x00400000` up to, and excluding,
`0x01000000`. Each nonempty segment starts on a 4096-byte page and
occupies as many whole pages as its memory size requires. Empty segments
take no pages. The header and debug bytes stay outside the mappings.

| Order | Segment | Access | Contents |
| --- | --- | --- | --- |
| 1 | Data | Read, write | Initialized bytes followed by zeros |
| 2 | Literals | Read | Constants and strings |
| 3 | Code | Read, execute | Instructions starting at the code base |

For example, the [48-byte test image](../tests/cases/jx.jhp) has one
initialized byte and 4096 zero-filled bytes. Its data occupies two pages.
Two literal bytes at file offset 41 map to `0x00402000`. Three code bytes
at offset 43 map to `0x00403000`. An entry offset of 2 starts execution at
`0x00403002`. The final two bytes are debug data.

## Find a source position

Build a `.jhp` or `.jihoop` program in the guest with `-O0 -g`, find a function
and open the source in the editor. Choose a new output path for
`jihoox.debug`. Both paths can contain spaces.

```jihoop
jihoox.debug("/examples/arguments.jhp", "/test app")
jihoox.locate("/test app", "main").line
jihoox.edit("/examples/arguments.jhp:3:4")
jihoox.debug("/examples/welcome.jihoop", "/welcome")
jihoox.locate("/welcome", "main").line
jihoox.edit("/examples/welcome.jihoop:5:5")
```

For checked programs the location points into the original source.
The two output statements in `welcome.jihoop` have distinct addresses.
The proof has no runtime instructions.

An application can read the same location with `jihoox.locate("/welcome", "main")`.
The query can be a function name or the hexadecimal `RIP` string.
The [SDK](sdk.md) result owns the debug names after the file closes.
The interactive shortcuts also remain available.

`:where test app` looks up `main` by default. After an exception,
copy the hex address following `RIP` and query the same program.
For example, for `0x000000000040000d` enter
`:where test app -- 0x000000000040000d`. The result includes the
function name, byte offset and, when available, an `:edit` command.
Lines and UTF-8 byte columns start at one. A program counter can locate
the expression even when a name is ambiguous or a function was inlined.

The [shell](../src/client/debug.jhp) reads up to 16 MiB of JX64 data in a
user process. Looking up an address never runs the program. The kernel
leaves debug records unmapped. The path comes from the build, so host
paths may need adjusting. Query the original binary before changing it or
its source. Run `jihoop test --offline -O3 interactive/debug` to trigger a
test exception in QEMU and open its real RIP at the matching source
line and column.

## Check jobs before launch

The media builder compiles [welcome.jihoop](../root/examples/welcome.jihoop)
to `/hello`. Its proof checks the arithmetic. Its `IO` effect requests a
console by default. The build adds files so a job can redirect output.

```jihoop
jihoox.inspect("/hello")
jihoox.launch("/hello", ["Ada Lovelace"])
jihoox.run("/examples/jobs.jihoop")
```

[jobs.jihoop](../root/examples/jobs.jihoop) uses `std.checked.jihoox` to read the
live grant with `current()` and the images' requests with `requested(name)`.
Both return `Option(Services)`. It checks `canLaunch` and uses `captureTask`
to collect both streams and check the exit code. Its `IO`, `Files`, `Clock` and `Tasks` effects
request mask 23. It can start `/hello` (3). Trying to start
`/bin/jihoop` (31) returns `taskError(-13)` because the launcher has
no thread grant. Jihoox checks the actual image again at launch.

The host test `jihoop test --offline jx/checked` checks these masks.
`jihoop test --offline -O3 guest/compiler` also executes the jobs in QEMU.

## Request services

Each bit gates a group of kernel operations. Combine the bits for the
services a program needs. For example, `console,clock` gives `0x05`.
`none` is zero and `all` is `0x1f`. A comma-separated list uses each
lowercase name at most once, without spaces or empty entries.

| Bit value | Name | Operations |
| --- | --- | --- |
| `0x01` | `console` | Console input/output, system snapshot and foreground [graphics](graphics.md) |
| `0x02` | `files` | File and directory access |
| `0x04` | `clock` | Clock queries and timed waits |
| `0x08` | `threads` | Worker threads and synchronization |
| `0x10` | `tasks` | Starting, waiting for and stopping child processes, [direct parent and child messages](link.md) |

The [service checks](../src/process/services.jhp) use the actual stream.
Writing to standard output needs `console` when it goes to the terminal
and `files` when redirected to a file. A timed child wait needs both
`tasks` and `clock`. A process with `none` can still manage its own
memory, query its ID and exit.

Starting a child or replacing the program needs `files` and `tasks`.
The new image may request a subset of the caller's services. If any
requested bit is unavailable, the loader rejects the whole request with
`-13`. The ELF compatibility path requires all five services. These checks
control access to kernel operations. Run only trusted programs.

The [workspace job operations](../src/kernel/job_service.jhp) require all
five services and a single-threaded foreground evaluation. A regular
program can use `std.process` to manage its own children. It cannot take
over a job from the prompt.

Both ends of a [link](link.md) require `tasks`. Starting a [private console](session.md)
requires `console,files,tasks` plus the child's grants. The [desktop](desktop.md)
gives all five grants to JWC and the apps that launch the compiler.
These grants still do not confer workspace control.

## Read the launch record

The [stack builder](../src/process/stack.jhp) puts a 64-byte `Launch` at
the initial 16-byte-aligned RSP. All pointers are user virtual addresses.

| Offset | Type | Value |
| --- | --- | --- |
| 0 | u32 | ASCII `JXLA` (`4a 58 4c 41`) |
| 4 | u32 | Launch ABI version, 1 |
| 8 | i64 | Granted services |
| 16 | str | Program name |
| 32 | `[]str` | Arguments after the program name |
| 48 | `[]str` | Environment strings |

A string holds a pointer and a length in bytes. A slice holds a pointer
and an element count. Each field occupies eight bytes. Argument
descriptors follow the record, then environment descriptors, then the
strings in program, argument and environment order. Each string has a
trailing NUL outside its length. Embedded NULs are invalid.

The program name and arguments together allow up to 64 strings. The
environment allows another 64. The record, descriptors and terminated
strings must fit in the top 4096-byte stack page. For `run a b`,
`program` is `"run"` and `args` contains `"a"` and `"b"`. The `argc`
and `argv` adapters count the program name, giving `argc == 3`.

Run the host checks with `jihoop test --offline -O3 jx`.
