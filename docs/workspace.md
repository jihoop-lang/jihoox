# Work in Jihoox

[한국어](ko/workspace.md) · [Build](../README.md) · [USB](usb.md) · [Kernel](kernel.md) · [Files](files.md) · [Editor](editor.md) · [Framebuffer](framebuffer.md)

Enter Jihoop expressions at `jihoox>`, one per line. Call the
[Jihoox API](sdk.md) directly. `jihoox.fetch()` shows system information,
`jihoox.info().online` returns the CPU count and `jihoox.gui()` opens JWC
on the optional [desktop](desktop.md). Use `:help api` for examples.

```text
jihoox> :type jihoox.inspect("/hello")
Program
jihoox> jihoox.inspect("/hello").format
JX64
jihoox> jihoox.inspect("/hello").entry
main(args: []str)
```

The boot archive includes `/hello`. Inspect it without running it. Try
`jihoox.inspect("/hello").services` to see which services the program
requests, or `jihoox.services()` to see the current grants. The compiler
answers `:type` without executing the expression.

The prompt supplies `import jihoox` and `import libjihoop.kernel` as needed.
Your own declarations take precedence. In a program, write the import explicitly
as in [services.jhp](../root/examples/services.jhp). Inspection needs
the `files` service. Check `info.error == 0` before using other fields.

## Keep declarations

```text
jihoox> let x = 6
Defined.
jihoox> x * 7
42
jihoox> fn twice(n) = n + n
Defined.
jihoox> twice(x)
12
jihoox> :type x
i64
```

A standalone `let` usually becomes a constant. The [job bindings](#run-jobs-in-the-background)
below live in the job table. Functions, imports and other
checked declarations stay available in this session. Each expression
runs in a fresh process. For local changes use a block such as
`{ var n = 1; n += 1; n }`. Failed submissions leave earlier definitions
intact. Press Up to recall a line and correct it.

## Prove a declaration

Start a separate Jihoop session with `jihoox.checked()` or `jihoox.checked_ko()`. The
workspace pauses while the guest compiler runs the checked prompt.
Use `:quit` to return. Existing workspace declarations and jobs survive.

```text
jihoox> let score = 21
jihoox> jihoox.checked()
jihoop> def score : u64 = 6u64 * 7u64
jihoop> score
42u64
jihoop> pub def proof : Path(u64, score, 42u64) by refl
jihoop> :save score.jihoop
jihoop> :quit
jihoox> score
21
jihoox> jihoox.check("score.jihoop")
```

Open `jihoox.edit("score.jihoop")` to change the expression. **Ctrl+K** checks
the saved proof against the new value. To continue a proof session
later, enter `jihoox.checked()` and then `:load score.jihoop`.

## Replay a proof

Try the two launch-policy theorems from the checked example.

```text
jihoox> jihoox.prove("/examples/jxinfo/tests/main.jihoop", "/grant")
checked cubical theorems: 2
matched expected cubical goals
jihoox> jihoox.launch("/bin/jproof", ["/grant.jcube", "/grant.jgoals"])
```

`jihoox.prove` writes the certificate and expected goals to two new files and
runs the standalone checker with console and file access. It never runs
the example. The checker can also show the statement with
`jihoox.launch("/bin/jproof", ["/grant.jcube", "--show"])`.

Both files come from the same source. To verify a particular claim, review
the goals first and retain a trusted copy. Replaying a new certificate
against that copy detects a changed statement. Use a fresh name each
time. If a later step fails, an earlier output may remain on disk.

## Complete code

At a fresh prompt, type `p` and press **Tab** to get `print`. If you
define another name starting with `p`, such as `path`, Tab offers the
matches so you can choose. Try `kernel.` and **Tab** to list the module's
public names. Inside `kernel.inspect("/he` or `kernel.run("/exa`, Tab
completes the path in the string. This also works in `jihoox.jem_ko("/exa`.
For a destination, type `jihoox.copy("/hello", "/tm` and press **Tab**.
The second path becomes `/tmp/`. Add a new filename before closing the string.

With `twice` still defined, type `twi` and press **Tab** to fill in
`twice`. Add `(` and press **Tab** again to see `twice(n)`. Finish with
`21)` and Enter to get `42`. Press Tab after `import std.ti` to complete
`time`. Finish the line with ` as clock`, then type `clock.` on the next
line and press **Tab** to explore the module.

Tab looks for keywords, built-ins, saved declarations and names in your
current block, including unfinished lines. It can also suggest fields for
simple bindings such as `var p = zeroed(Point)`. The scanner follows
public imports up to six levels and 16 modules. The compiler checks your code
when you submit it. Completing a name never runs the code.

## Edit a program

Open `jihoox.edit("/examples/greet.jhp")`. Change the greeting inside the quotes
and press **Ctrl+R** to save and run. Type a name when prompted. On the
framebuffer, the output appears under the source and the cursor stays in
the editor. On COM1 the next edit returns to the ANSI editor. **Esc**
returns to the full transcript. A dirty buffer asks before discarding.

Place the cursor just after `read_line_into(` and press **Tab** to see
the parameter and return types. The framebuffer and COM1 share the caret
and scroll independently to fit their own screens.

![Signature help for read_line_into above the source and output from greet.jhp](editor.png)

To create a file, enter `jihoox.edit("main.jhp")`. Type this program. Enter
continues indentation, and typing a closing brace on an indented blank
line moves it back one level.

```jihoop
fn main() {
    println(6 * 7)
}
```

Try typing `printl` followed by **Tab** for `println`. The editor searches
the open file and its imports. Press Tab again to page through a list of
choices. At the start of a blank line Tab indents. **Ctrl+Z** undoes a
completion in one step. **Ctrl+S** saves and **Ctrl+R** runs the file.
Press **Ctrl+K** to save and check. If the compiler suggests a fix,
press **Ctrl+T** to preview it and **Y** to apply it.
When `Ctrl+T note` appears, **Ctrl+T** moves between the error and a
[related location](editor.md#edit-checked-jihoop) without changing the file.
The editor accepts printable ASCII, Hangul, tabs and LF, up to 64 KiB.
It keeps 256 undo steps. If the program changes the file on disk, the
editor refuses to overwrite that version. The parent directory must exist
before you open a new file.

In [NVMe](nvme.md) or [studio](studio.md) mode, use `jihoox.sync()` to keep `/work` across boots.
Other files and declarations live only in RAM.
To start every boot with your program, put it at `root/main.jhp` in the
host checkout and [rebuild the volume](../README.md#boot-from-the-workspace).

## Search across files

Enter `:find greet.jhp` to find a file by part of its path. Use
`:grep /examples -> match read_line_into` to search for a literal in
one directory tree. Each result gives the path, line and byte column of
the first match on that line. Enter `:open 1` to jump to the first
result in the [editor](editor.md). Press **Ctrl+F** there to find and
replace text or **Ctrl+G** to jump to another line.

Both searches are case-sensitive. Omit the directory and arrow to search
from the root. The prompt can open paths of up to 512 bytes. Searches
skip longer paths and unprintable names. `:grep` searches the editor's
text format, up to 64 KiB per file. `:more` repeats the search on the
current tree, skipping the previous pages. Each page has its own numbers.
Run the search again if a program moves or replaces a file.

## Organize project files

Try a program under a new name. Press **Tab** inside a path to complete it. The destination is a new name, including the
file name when copying into a directory.

```jihoop
jihoox.mkdir("my project")
jihoox.copy("/examples/hello.jhp", "my project/main.jhp")
jihoox.move("my project", "demo")
jihoox.stat("demo/main.jhp")
jihoox.run("demo/main.jhp")
```

Each argument is a separate string. Spaces within names are preserved.
Neither command overwrites a destination. A copy keeps the execute bits.
To clean up, enter `jihoox.remove("demo/main.jhp")` and then `jihoox.remove("demo")`. Confirm each
with `y` and Enter. Enter alone cancels. Removal never descends into a
directory.

## Test, build and pass arguments

Copy an entire project to an unused directory. The copy appears only
after every file and empty directory has been staged in RAM. With a workspace
disk, use `/work/demo` in place of `demo` below and run `jihoox.sync()` to keep it.

```jihoop
jihoox.copy("/examples/project", "demo")
jihoox.check("demo/main.jhp")
jihoox.test("demo")
jihoox.build("demo")
jihoox.run("demo/out/bin/answer")
```

The test reports `PASS  cleanup/tree` and the program prints
`The answer is 42`. Use `jihoox.check("demo")` to check the project's entry point.
All three compiler commands run offline and wait for completion.

The [jxinfo project](../root/examples/jxinfo) compares service masks
without running either image. Its checked manifest builds the utility
directly. Its [tests](../root/examples/jxinfo/tests/main.jihoop) prove
that service inheritance is transitive and that a launcher without
threads cannot grant them to a child.

```jihoop
jihoox.test("/examples/jxinfo")
jihoox.build("/examples/jxinfo")
jihoox.run("/examples/jxinfo/out/jxinfo")
jihoox.launch("/examples/jxinfo/out/jxinfo", ["/bin/jihoop", "/hello"])
```

The default comparison reports `JX64 3 -> 31 denied`. Reversing the
images reports `JX64 31 -> 3 allowed`. The `std.checked.jihoox.canLaunch`
predicate checks both the service subset and the parent's file and task
grants. Even `3 -> 3` is denied because the parent lacks tasks. Jihoox
checks the file and available resources again at launch.

```jihoop
jihoox.launch("/hello", ["Ada Lovelace"])
jihoox.launch("/examples/arguments.jhp", ["two words", "", "42"])
```

Each item in the array is one argument. An empty string stays empty.
The optional `:run` and `:bg` shortcuts use ` -- ` to separate the program
from its arguments.
A filename that matches the entire input takes precedence. Only arguments
use double quotes and backslash escapes. An empty pair of quotes is one
empty argument. A backslash makes the next byte literal. There is no shell
expansion. Executables accept up to 63 arguments and source programs
accept 59, including empty ones, within the 512-byte prompt limit.

## Run jobs in the background

Start a kernel rebuild, then use the same prompt while it runs.

```text
jihoox> :type kernel.rebuild()
Job
jihoox> let build = kernel.rebuild()
Bound build.
jihoox> :type build.status()
JobState
```

Press **Tab** after `build.` to explore the handle. Run `build.status()`
to check progress, `build.output()` to read captured output, then
`build.wait()` to collect the result. Its `JobExit` contains `code`,
`signal` and the byte count `compared` for a matching kernel image.
You can also compose calls in a block such as
`{ let state = build.status(); state == kernel.Done }` before collecting.

For a program that reads input, try
`let demo = kernel.run("/examples/greet.jhp")`. At `Input`, use
`demo.foreground()` and enter your name. A background job waits for its
turn at the keyboard. Calling `demo.wait()` while it needs input returns
code `-11` and keeps the job available. Use `demo.cancel()` to stop and
collect it. All three operations release the name when they collect a job.
After collection `kernel.named("demo").status()` reports `Missing`.

Try the [sample project](../root/examples/project). Enter each line
at the prompt. The test and build each return `0`, the program format
is `JX64`, and the last line prints `The answer is 42` followed by `0`.

```jihoop
let checks = kernel.test("/examples/project")
checks.wait().code
let app = kernel.build("/examples/project")
app.wait().code
kernel.inspect("/examples/project/out/bin/answer").format
kernel.run("/examples/project/out/bin/answer").wait().code
```

`kernel.test` and `kernel.build` run the guest compiler offline in the
project directory. To pass arguments to a program, try
`kernel.launch("/hello", ["Ada"]).wait().code`. The greeting names Ada
and the exit code is `42`. Each item stays one argument, even an empty
string or a name containing spaces.

A standalone `let` binding for a job starts it once. Choose an unused ASCII
identifier of up to 64 bytes. The prompt looks up the handle again in
each fresh process. `:show` and `:save` contain only your declarations.
`:undo` and `:reset` leave jobs running. Workspace job control is available
to interactive expressions. Separate programs can use `std.process` for
their own children.

Use `kernel.jobs()` to see names and states. Entering just `build` or
starting a job without a binding also shows the table. Use the displayed
`kernel.job(…)` expression for an unnamed job. For example, if the table
shows `kernel.job(23)`, enter `let work = kernel.job(23)` to give it a
name. The commands below operate on the same jobs by process ID (PID).

After `jihoox.wait(`, press **Tab** to complete a live PID. If several
match, Tab fills in their common prefix. Press it again to list the
candidates. This works with `kernel.job(` and each call that takes a PID
in the table below. For a shortcut, press Tab after the space.

**Ctrl+C** during `jihoox.wait` returns to the prompt and leaves the job
running. In a foreground program with normal line input, **Ctrl+C** stops
the program. A raw reader receives the byte 3.

| Jihoop expression | Shortcut | Result |
| --- | --- | --- |
| `jihoox.background("/hello", ["Ada"])` | `:bg /hello -- Ada` | Start a program and return its PID. |
| `jihoox.rebuild()` | `:bg :kernel` | Rebuild and compare the kernel while you work. |
| `jihoox.jobs()` | `:jobs` | Show each job's PID, state, last CPU and program. |
| `jihoox.output(pid)` | `:output PID` | Read captured output without removing the job. |
| `jihoox.foreground(pid)` | `:fg PID` | Show captured output and give the job the console until it exits. |
| `jihoox.wait(pid)` | `:wait PID` | Wait for completion and collect output and exit status. If the job needs input, use `jihoox.foreground(pid)`. |
| `jihoox.cancel(pid)` | `:kill PID` | Stop the job and collect its exit status. |

Each of the eight job slots keeps up to 16 KiB of output while detached.
A finished job keeps its slot until you collect it by name or PID.
Use `jihoox.system()` to see how many CPUs are online and how often
each has switched tasks.

## System summary

Run `jihoox.fetch()` at `jihoox>` to see the running build, uptime, hardware and
workspace storage. Use `jihoox.fetch_plain()` to copy the same data without the
logo or colors. Both forms work over COM1. On screens narrower than
72 columns the logo disappears and long values wrap under their labels.

![Jihoox reporting two online CPUs, QEMU VGA and a 1280 × 800 display](fetch.png)

- **CPU** counts online logical CPUs. The model and the computer or board
  name appear when [SMBIOS](boot.md#what-crosses-the-firmware-boundary)
  supplies usable names.
- **GPU** lists PCI display adapters visible to Jihoox. **Console** shows
  which driver handles scrolling and fills. Try `jihoox.fetch()` before and after
  [`jihoox.gpu_scroll(true)`](gpu.md#accelerate-the-console) to see the change.
- **Memory** shows used and total [kernel-managed memory](memory.md) in
  MiB. **Installed** shows the capacity of the system memory modules
  when the firmware reports a complete inventory.
- **Storage** identifies a mounted workspace disk. Use `jihoox.sync()` to save
  changes to `/work`. A RAM-only session loses changes at shutdown.

## Commands

This table lists session commands and optional shortcuts. For system
operations use the corresponding [Jihoox functions](sdk.md). The `:gui`
shortcut calls `jihoox.gui()` and `:jem path` calls `jihoox.jem("path")`.

| Input | Result |
| --- | --- |
| `:help [topic]` | Show a quick reference. Try `api`, `code`, `editor`, `files`, `jobs` or `projects`. |
| `:checked [en or ko]` | Open a Jihoop proof session. Return with `:quit`. |
| `:type expression` | Inspect the type without running the expression. |
| `:show` | Print the retained source. |
| `:undo` | Remove the last accepted declaration or group. |
| `:reset` | Clear declarations. RAM files remain. |
| `:begin`, `:end`, `:cancel` | Start, submit or discard a group of lines. |
| `:save path` | Write retained declarations to a new RAM file. An existing file is left intact. |
| `:load path` | Check and add declarations from a file. Use `:run` for programs with `main`. |
| `:ls [directory]`, `:cat path` | List 128 entries at a time or read a text file up to 64 KiB. Paths start at the guest root. Spaces inside a name need no quotes. |
| `:mkdir path`, `:stat path` | Create one directory or show type, size, inode and mode. |
| `:cp old -> new`, `:mv old -> new` | Copy or move a file or directory to an unused name. |
| `:rm path` | Ask before removing a file or an empty directory. |
| `:find name`, `:grep text` | Search paths or file contents. Use `directory -> query` to narrow the scope. |
| `:open N`, `:more` | Edit a numbered result or continue a search or directory listing. |
| `:edit path` | Open or create a file. Append `:line:column` to jump to a location in an existing file. |
| `:prove source.jihoop -> name` | Write `.jcube` and `.jgoals` files and [replay the proof](#replay-a-proof). |
| `:debug source -> program` | Build `.jhp` or `.jihoop` with source positions at a new path. |
| `:where program [-- name or address]` | Find a [function or RIP](jx.md#find-a-source-position) and its editor location. Defaults to `main`. |
| `:inspect path` | Show an executable's format and requested services. |
| `:check path`, `:test dir`, `:build dir` | Check source or a project, run tests or build a project. |
| `:run [path] [-- args]` | Launch a source file or executable. The default is `/examples/greet.jhp`. |
| `:fetch`, `:fetch plain` | Print a [system summary](#system-summary) with or without the logo. |
| `:clear`, `:log`, `:system` | Clear the display, replay boot output, or inspect the keyboard, memory, ACPI and [Ethernet link](kernel.md#ethernet-status). |
| `:link`, `:link up` | Read the RTL8125B MAC and link, or wake the PHY and negotiate if the link is down. |
| `:gpu`, `:gpu test` | Show adapters, console driver and counters or [verify a GPU fill and copy](gpu.md). |
| `:gpu on`, `:gpu off` | [Accelerate console scrolling and fills](gpu.md#accelerate-the-console) or return to the CPU. |
| `:gpu probe` | Check the [native RX 9060 XT](gpu.md#try-the-experimental-rx-9060-xt-driver) display and idle state without sending GPU commands. |
| `:gpu sdma` | Submit AMD SDMA packets to an [RX 9060 XT in QEMU](gpu.md#rx-9060-xt-in-qemu) and verify 128 pixels. |
| `:version`, `:hello`, `:files` | Print the compiler version, build the hello example, or exercise binary file I/O. |
| `:kernel` | Rebuild from the guest's current source and compare with the original EFI image. |
| `:disk`, `:sync` | Compare or save `/work` in [NVMe](nvme.md) or [studio](studio.md) mode. |
| `:shutdown` | Save `/work` first with `:sync` if needed. Type `y` and press Enter to [stop jobs and power off](kernel.md#safe-shutdown). Enter alone or Esc cancels. |

Open delimiters, block comments and raw strings automatically continue
at `... `. A colon in a continued comment or raw string remains text.
The prompt keeps up to 256 accepted groups and 64 KiB of declarations.
To switch projects, use `:save math.jhp`, `:reset` and later `:load math.jhp`.

## Keys

- **Up / Down** recall up to 32 input lines and restore the current draft.
  **Left / Right**, **Home / End**, **Backspace** and **Delete** edit a
  line of up to 512 UTF-8 bytes of printable ASCII and Hangul.
- **Ctrl+O** switches between English and two-set Korean. Try `gksrmf`
  for `한글`, or send UTF-8 Hangul over COM1. Use `:help ko` or
  `:help 한글` for a Korean quick reference.
- **Tab** completes Jihoop code at the cursor and commands or paths at
  the end of a line. It extends the shared prefix or displays the choices.
- Type part of a previous line and press **Ctrl+R** to search for it.
  Repeat to find older matches. **Right** or **Ctrl+F** at the end of a
  line accepts a matching history suffix. The framebuffer shows syntax
  colors and a dim preview. The COM1 prompt echoes only the actual input.
- **Page Up / Page Down** review up to 256 earlier rows on a buffered
  framebuffer. **Esc** returns to live input. **Ctrl+L** clears the screen.
- **Ctrl+U**, **Ctrl+K** and **Ctrl+W** erase to the start, to the end or
  back one word. **Esc** or **Ctrl+C** cancels input or interrupts a
  foreground program. **Ctrl+D** on an empty program input sends EOF.

The first boot checks also go to COM1. See [USB and power](usb.md) for
keyboard support and the limits of ACPI shutdown.
