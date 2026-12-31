# Call Jihoox from Jihoop

[한국어](ko/sdk.md) · [Workspace](workspace.md) · [Desktop](desktop.md) · [SDK source](../src/sdk/)

At `jihoox>`, enter one line at a time. The prompt adds `import jihoox`
when the name is needed. Press **Tab** after `jihoox.` to see members.
Use `:help api` for a short reference.

```jihoop
jihoox.fetch()
jihoox.info().online
jihoox.inspect("/hello").entry
jihoox.launch("/hello", ["Ada Lovelace"])
jihoox.run("/examples/system.jhp")
```

The fourth expression passes a single argument containing a space.
The greeting prints the name and returns `42`. The last program reads
the inventory and checks that it has no authority over the prompt.

## Write an application

In a file, import the SDK explicitly. The [system example](../root/examples/system.jhp)
also runs on a machine with no framebuffer.

```jihoop
import jihoox

fn main() -> i64 {
    var machine = jihoox.info()
    if machine.error != 0 { return 1 }
    println("Jihoox", jihoox.text(&machine.version))
    println("Online CPUs", machine.online)
    println("Display", machine.width, machine.height)
    0
}
```

Save it as `demo.jhp` outside `out/`. In a Jihoox checkout, run

```sh
jihoop build sdk --offline
JIHOOP_LIB="$PWD/out/sdk/lib" jihoop build --target jihoox --offline \
    --static-safety --services console demo.jhp -o out/demo
```

Copy `out/demo` to `root/bin/demo` **before** building the boot volume.
At the prompt, enter `jihoox.run("/bin/demo")`. To edit and compile the
source in the guest, put `demo.jhp` under `root/examples/` and use
`jihoox.run("/examples/demo.jhp")`. See [host setup](boot.md) for SDK
overrides and [JX64](jx.md) for how service grants follow a process.

## Choose a module

| Import | Use | Services |
| --- | --- | --- |
| `jihoox` | `info()` returns an owned snapshot. `fetch()` prints it. `fetch_plain()` omits the logo and colors. | `console` for the snapshot, `clock` for uptime |
| `jihoox` | `inspect(path)` reads program metadata. `services()` returns the caller's grants. | `files` for inspection |
| `jihoox` | `locate(path, query)` resolves a [source location](jx.md#find-a-source-position) from a debug build. | `files` |
| `jihoox.file` | Read or [save a file conditionally](files.md) without silently replacing someone else's edit. | `files` |
| `jihoox.screen` | Draw [text rows](framebuffer.md) and batch serial writes in a foreground program. | `console` |
| `jihoox.graphics` | Open the foreground [display](graphics.md), upload pixels, receive keys and pointer events. | `console`, plus `clock` for positive timeouts |
| `jihoox.window` | [Build a window](window.md) · Draw on the display or inside a parent window using the same application loop. | `console`, `clock`, `tasks` for both paths |
| `jihoox.link` | Exchange bounded [messages](link.md) with a direct child. | `tasks` on both sides, `clock` for timed waits |
| `jihoox.session` | Run a child on a [private console](session.md) with its own terminal size and byte streams. | `console,files,tasks` plus the child's grants |
| `jihoox.dubeol` | Compose Hangul from two-set keyboard input. | No system calls |

Check `info.error` before reading the snapshot. A missing console grant
returns `-13`. Uptime without `clock` is `-1`. A headless machine has
zero display dimensions. The returned `Info` owns the text fields, so
views returned by `jihoox.text` must stay within its lifetime. Only use
the first `count` entries of `cards`. No firmware pointer, serial number
or display address is exposed.

## Map a program counter to source

```jihoop
jihoox.debug("/examples/welcome.jihoop", "/app")
jihoox.locate("/app", "main").line
```

This example returns `5`. The query can also be the hexadecimal `RIP` value.
In an app use `var site = jihoox.locate(path, query)` and check `site.error`
for zero. `site.line` and `site.column` are one-based, or zero if unavailable.
Columns count UTF-8 bytes. `jihoox.source_path(&site)` and
`jihoox.symbol_name(&site)` borrow the names stored in the result, each
up to 512 bytes long. Missing debug data returns `-61`. A missing or
ambiguous match gives `-2`. Filter control characters before displaying
raw names from files.

## Control the workspace

The following calls belong to the foreground [workspace](workspace.md).
Prefix each name with `jihoox.`. Short spellings such as `:fetch` and
`:gui` are optional prompt aliases. Session editing, `:type`, `:help`,
and the minimal recovery prompt remain local to the shell.

| Task | Calls |
| --- | --- |
| Inspect the system | `system()`, `log()`, `version()`, `disk()`, `network()`, `gpu()` |
| Control devices | `link_up()`, `gpu_probe()`, `gpu_scroll(enabled)`, `gpu_test()`, `gpu_sdma()` |
| Browse and search | `list(dir)`, `cat(path)`, `stat(path)`, `describe(path)`, `find(dir, name)`, `grep(dir, text)`, `more()`, `open_result(number)` |
| Edit files | `edit(path)`, `mkdir(dir)`, `copy(src, dst)`, `move(src, dst)`, `remove(path)` |
| Work on a project | `check(path)`, `build(path)`, `test(path)`, `debug(src, dst)`, `prove(src, dst)`, `checked()`, `checked_ko()` |
| Start a program | `run(path)`, `launch(path, args)`, `background(path, args)` |
| Manage jobs | `jobs()`, `output(pid)`, `wait(pid)`, `foreground(pid)`, `cancel(pid)`, `rebuild()` |
| Check the boot image | `hello()`, `files()`, `kernel_check()` |
| Open the [optional desktop](desktop.md) | `has_desktop()`, `gui()`, `gui_ko()`, `jem(path)`, `jem_ko(path)`, `jterm()`, `jterm_ko()`, `jsh()`, `jsh_ko()` |
| Save and shut down | `sync()`, `shutdown()` |

`run` and `launch` wait and return the exit status or a negative error.
`background` returns a PID or a negative error. Use `kernel.run` or
`kernel.rebuild` for a job handle. `sync()` returns whether the mounted
`/work` volume is current. A shutdown request takes effect only after
the expression succeeds and you confirm at the prompt.

[Init](../src/kernel/workspace.jhp) accepts [numbered operations](../src/sdk/control_abi.jhp)
and copies counted arguments while the caller's pages are active.
The original shell and its current single-threaded foreground evaluator
can request these operations. A command started from the prompt, another
shell, a window or a background job gets `-13` from the control service,
even with all five grants. Use `std.process` or `jihoox.session` to start
your own child from an application.
