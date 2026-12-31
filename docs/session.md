# A private console for a child process

[한국어](ko/session.md) · [SDK](sdk.md) · [Messages](link.md) · [Sample](../root/examples/session.jhp)

Run `jihoox.run("/examples/session.jhp")` at the prompt. The example
starts a second Jihoop REPL, sends it `println(6 * 7)`, checks the reply
and exits. The parent retains the display and keyboard. This works on
COM1 alone.

## Ownership

A [session](../src/sdk/session.jhp) connects a direct parent to its
child's standard input and combined standard output and error.
`session.start(&child, path, args, columns, rows)` returns zero on
success and sets a `std.process.Child`. Use a zeroed handle, a literal
executable path, and dimensions in cells between 1 and 65535. The
parent's current directory is inherited. `start_with` also accepts an
environment vector immediately before the dimensions. The default
environment includes `PATH=/bin`, `HOME=/` and `TERM=xterm-256color`.

The start service needs `console,files,tasks`. The [child's grants](jx.md)
must be a subset of the parent's. Launching `/bin/jihoop` requires all
five services. A new session receives fresh standard streams even if
the parent redirected its own descriptors. Descendants inherit these
streams until redirected and can replace their executable. Only the
original direct parent can use the session handle. It grants no access
to the workspace or to physical input.

## Read, write and resize

Use the PID from `child.pid`. Check each return value before using it
as a length. The parent never blocks on a transfer.

| Call | Result |
| --- | --- |
| `session.read(pid, dest)` | Bytes received. With a nonempty buffer, zero means the child has exited and the output queue is empty. |
| `session.write(pid, bytes)` | Bytes accepted. Keep any unsent suffix and resume at that offset. |
| `session.finish(pid)` | End input after previously queued bytes. Output remains readable. |
| `session.resize(pid, columns, rows)` | Update the cell size returned by `std.terminal.size`. |
| `session.mode(pid)` | 1 for raw input or 0 for cooked input. |
| `session.waiting(pid)` | 1 while a process in the session is blocked reading the console, 0 otherwise. A poll alone does not count. |

A transfer can be short, including at a queue boundary. A nonempty
transfer returns `session.AGAIN` (`-11`) while the requested side is
empty or full. Keep partial UTF-8 and control sequences across reads.
In cooked mode, the child sees CR as LF. The terminal application owns
editing and echo. Raw mode preserves every byte. There is no implicit
newline expansion on output.

Drain output even while input is pending. Both directions are bounded
to 4 KiB. An ordinary child read or write can sleep until the parent
makes progress. A blocking wait before draining a long reply can leave
both sides waiting. After EOF, call `std.process.wait` to collect the
exit status. To cancel, use `std.process.terminate` and then wait.
Reusing a consumed PID returns `-10`. Writing to closed input returns
`-32`. All queued data belongs to this child until wait or teardown.

## Test the boundary

[The two queues](../src/process/port.jhp) are kernel-owned. The parent
uses `0x4a580058` for launch and `0x4a580059` for transfers, size and
mode. The child uses ordinary standard streams and descriptor polling.
A blocked call checks its user buffer again on resumption.

```sh
jihoop test --offline -O3 session fs/poll
jihoop test --offline -O3 --timeout-ms 600000 session_guest/console
```

The QEMU test exercises raw bytes including NUL, resize, cancellation,
insufficient grants and a 102,575-byte reply that crosses many queue
boundaries. It also runs the actual Jihoop REPL.
