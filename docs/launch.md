# Program arguments on Jihoox

[한국어](ko/launch.md) · [JX64](jx.md) · [Workspace](workspace.md)

Use `fn main(args: []str)` to read a program's arguments. The first word
after the program name is `args[0]`. A word with spaces stays together
and an empty word has length zero.

```jihoop
fn main(args: []str) {
    for i, word in args {
        println(i, word.len, word)
    }
}
```

At the Jihoox prompt, pass three words directly to the
[example](../root/examples/arguments.jhp). Press Enter after each line.

```jihoop
jihoox.launch("/examples/arguments.jhp", ["two words", "", "42"])
```

This [workspace call](sdk.md) waits for the program and returns its exit
status. To start it as a background job with a handle, use

```jihoop
let demo = kernel.launch("/examples/arguments.jhp", ["two words", "", "42"])
demo.wait().code
```

The last line prints the program’s message and returns `0`. For an empty
argument list use `kernel.run("/examples/arguments.jhp").wait()`.

To do the same from a separate program, save the following as `caller.jhp`
and enter `jihoox.run("caller.jhp")`. The `--` ends the compiler's options.

```jihoop
import std.arena { release }
import std.task as task

fn main(argc: i64, argv: **u8) {
    let ctx = task.context(argc, argv)
    defer release(ctx.mem)
    task.run(ctx, ["jihoop", "run", "--offline", "/examples/arguments.jhp",
            "--", "two words", "", "42"])
}
```

The example prints `Three Jihoox arguments, including an empty one`.
The lengths in bytes are 9, 0 and 2. The caller uses the `argc, argv`
adapter for `task.context`. That adapter counts the program name in
`argc`, places it at `argv[0]` and follows the null pointer at `argv[argc]`
with a second null-terminated vector of environment strings.

## Read the full launch record

Use a custom entry point to inspect the program name, environment or
granted services. The compiler passes the initial stack pointer to
`_start`. A custom entry has no caller to return to, so exit explicitly.

```jihoop
import libjihoop.jihoox { Launch, LAUNCH_MAGIC, LAUNCH_VERSION }
import std.io { exit }

fn _start(p: *Launch) {
    if p.magic != LAUNCH_MAGIC || p.version != LAUNCH_VERSION { exit(126) }
    println(p.program, p.args.len, p.environment.len, p.services)
    exit(0)
}
```

The [JX64 launch record](jx.md#read-the-launch-record) describes the
initial page. It holds at most 63 arguments after the program name and
64 environment strings. The record, all descriptors, strings and their
trailing zero bytes must fit in 4096 bytes.

## Start or replace a program

The `libjihoop.jihoox` module defines the two requests used by the runtime.

| Call | Input | Result |
| --- | --- | --- |
| `NR_SPAWN` | `*Start` | Child process ID or a negative error |
| `NR_REPLACE` | Open executable descriptor and `*Arguments` | Start the new image in the same process or return a negative error |

`Arguments` contains `program: str`, `args: []str` and `environment: []str`.
`Start.words` holds those values. `Start.path` names the executable and may
differ from `words.program`. A relative path starts in the child's working
directory. An empty `cwd` inherits the parent's directory. `streams` gives
the three descriptors for standard input, output and error. Set `group`
to start a new process group.

Keep the request and all referenced data live through the call. The
[kernel](../src/process/request.jhp) checks the ranges and copies counted
strings before publishing a child or replacing the old image. Embedded
zero bytes are invalid. Both calls need the `files` and `tasks` services.
The new image can only request services already held by its caller.
