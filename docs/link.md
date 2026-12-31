# Messages between a parent and its children

[한국어](ko/link.md) · [Kernel](kernel.md) · [JX64 grants](jx.md)

At the Jihoox prompt, run a small [image processor](../root/examples/link.jhp).

```text
jihoox.run("/examples/link.jhp")
Checked 132096 RGBA bytes in three packets
0
```

The parent builds a [worker](../root/examples/link_worker.jhp) with
`--services tasks`. The worker receives two 64 KiB packets and a final
1 KiB row, inverts the RGB channels and returns each packet with its
alpha bytes intact. The parent checks every byte. Run
`jihoox.launch("/examples/link.jhp", ["verify"])` for the isolation and lifecycle tests.

## Open a link

Use `import jihoox.link` in both JX64 programs. After `std.process.start`
succeeds, the parent uses the positive `child.pid`. The child uses
`link.PARENT` (zero). The kernel resolves these names on every call.
It accepts only direct children. A sibling, a grandchild or the parent's
numeric PID in a child cannot be used as the destination.

Both images need `tasks`. Starting a child also requires `files`, so a
worker granted only `tasks` can reply without opening files or starting
more processes. The first successful parent send authorizes replies.
Until then, the child can check for an invitation and cannot allocate a
packet for the parent. Every thread in a process shares its links.

## Exchange bytes

Each direction holds one message of 1 through `link.LIMIT` (65,536)
bytes. A send copies the entire input before returning. A receive
consumes exactly one message, leaving the destination tail untouched.
These three calls return an `i64` immediately.

| [SDK call](../src/sdk/link.jhp) | Positive result |
| --- | --- |
| `link.send(peer, data)` with `[]u8` | Bytes published. The caller may reuse the input immediately. |
| `link.pending(peer)` | Size of the next message. This check does not reserve it. |
| `link.receive(peer, dest)` with `[var]u8` | Bytes received. Use only `dest[..n]` after checking the result. |

| Result | Meaning |
| --- | --- |
| `link.AGAIN` (−11) | Send slot full or receive slot empty. Service other work before retrying. |
| `link.SIZE` (−90) | Buffer exceeds the limit, or the receiver supplied too little room. The message stays queued. |
| `link.DENIED` (−13) | Missing grant, incompatible peer or child send before invitation. |
| `link.GONE` (−3) | No matching child or parent, or the peer exited and no final reply is available. |
| −22 | Invalid operation, peer value or empty buffer. |
| −14 | The caller's view or payload lacks the required memory access. |
| −12 | No contiguous page run is available for a send. |

Split larger updates into packets. Include any coordinates, length and
sequence number in the packet budget. Validate those fields in the
receiver before indexing a surface. A successful send means the packet
entered the slot. Use a reply when the sender needs to know the data
was processed.

## Wait for a packet or space

`link.readable(peer, ms)` returns the next length and
`link.writable(peer, ms)` returns 1 when a send slot is free. Both
return zero on timeout or a negative error. Pass zero to poll, a negative
value to sleep until a change, or a positive timeout in milliseconds with
the `clock` grant. Check the subsequent send or receive too. A thread
sharing the link may have used the slot first.

The wait call uses RAX `0x4a580057`, RDI 1 for read or 2 for write,
RSI for the peer and RDX for milliseconds. On wake the kernel checks
the relationship, grants and readiness again with the original deadline.

## Close and reclaim

Read a child's final reply **before collecting its exit status**.
The kernel discards unread input on child exit and retains at most one
reply until the parent reads it or successfully waits. Either
program's successful image replacement clears both directions and
requires a fresh parent send. An unsuccessful replacement keeps the
current link. Parent exit stops its descendants and frees the links.

The [native call](../src/sdk/link_abi.jhp) uses RAX `0x4a580055`, RDI
for the operation, RSI for the peer and RDX for a pointer to the
two-word byte view (zero for `pending`). The kernel checks the entire
view and payload, requiring write access for a receive. The
[packet storage](../src/process/link.jhp) grows on demand in 4 KiB
pages, up to 16 pages per direction per child. It retains no user
pointer. Use `jihoop test --offline -O3 link` for host tests and
`jihoop test --offline -O3 guest/compiler` for the QEMU check.
