# Physical memory and the kernel heap

[Korean](ko/memory.md) · [Kernel entry](../src/kernel/start.jhp) · [Frame proofs](../src/memory/frames.jhp)

After `ExitBootServices`, the kernel needs storage for its state, stacks
and page tables before it can run a program. A zeroed `physical.Allocator`
and the final [boot information](../src/boot/info.jhp) are enough to start.
The allocator keeps its own table in RAM. It needs no heap or firmware call.

## Follow one allocation

[physical.init](../src/memory/physical.jhp) reads the final [UEFI memory
map](https://uefi.org/specs/UEFI/2.10/07_Services_Boot_Services.html)
using the firmware's descriptor stride. It accepts conventional RAM without
the runtime attribute, clipped to the identity mapping from 16 MiB inclusive
to 4 GiB exclusive. The kernel can use each address directly as a pointer.
Holes, loader data, runtime services and the low 16 MiB stay reserved.
Overlapping or malformed descriptors fail initialization before the table
is written.

One signed 64-bit word records each 4 KiB frame between the lowest and
highest eligible addresses, including holes. A table page therefore covers
512 frames. The table occupies the end of the smallest eligible run that
can hold it. In the [16 MiB test](../tests/cases/physical.jhp), a single
run of 4,105 frames leaves 4,096 usable frames after nine table pages.

1. `physical.alloc(&pages, 4096)` reserves 4,096 contiguous frames, clears
   them and returns the base address. Zero means the request failed.
2. The kernel gives this span to the [RAM filesystem](../src/fs/ramfs.jhp).
   Its heap can serve smaller allocations until the volume is discarded.
3. The owner must retire any mappings and references before calling
   `physical.free(&pages, base, count)`. A subrange can be released on
   its own. Every frame in the request must be live or the whole call fails.

`pages.total` and `pages.available` count usable and currently free frames.
They exclude the table. A large request may fail even with enough free
frames if there is no single long enough run. Search starts at the previous
hint, then retries from the beginning so it can find a run spanning the hint.

## Allocate bytes

[heap.init(area, bytes)](../src/memory/heap.jhp) places the heap inside
its caller's exclusive span. It aligns the edges inward. Each successful
`heap.alloc(h, bytes)` gives a zeroed payload aligned to 16 bytes. An
empty request, an invalid size or exhaustion returns null.

Each 16-byte header links to its neighbors in address order. A separate
bitmap marks live headers, using one bit per 16-byte position. It takes
128 KiB of the RAM filesystem's default 16 MiB heap. A successful
[NVMe mount](nvme.md) replaces that heap with a 64 MiB heap and a
512 KiB bitmap inside it. `heap.free(h, p)` checks the
address, alignment and bit before reading a header. It can then merge
both adjacent holes in constant time. Allocation still searches for a
large enough hole starting from the previous hint.

The [heap tests](../tests/cases/heap.jhp) cover interior and foreign
pointers, repeated releases, fragmentation and reuse across bitmap words.
A stale pointer cannot be distinguished from a new allocation at the same
address. `h.available` counts free payload bytes, excluding headers and
the bitmap. Returning a block keeps its backing frames reserved for the heap.

Both allocators require serialized access and a single owner. Moving an
allocator into kernel storage retires the old handle. Keep its backing
storage live for the whole time it is used.

## Share pages between threads

Each process has one [top-level page table](../src/memory/paging.jhp)
per [online CPU](smp.md). The high supervisor mapping selects that CPU's
private entry page. The lower tables for the user image, anonymous
allocations and stack are shared by all threads of the process. A first
touch by two threads allocates one cleared frame. The second fault checks
the mapping installed by the first. On exit the kernel frees each extra
top-level table and walks the shared user tables once.

The [anonymous region map](../src/memory/regions.jhp) records up to 128
intervals. `mprotect` can deny access, permit reading or permit reading
and writing. It checks the entire range before publishing any split or
merge. These permissions also govern future demand faults. A guard page
retains any existing frame and data with the present bit clear. Restoring
access reveals those same bytes. `munmap` also frees protected frames.
Both operations skip empty subtrees of sparse mappings.

## Check the guarantees

Run from the Jihoox checkout with the matching Jihoop tools on `PATH`.

```sh
jihoop test physical heap
jihoop test -O3 physical heap regions
jihoop test memory_proof
```

The first two commands use real host mappings and synthetic firmware
descriptors, including an entry at the top of the address space.
`physical/search` tries all 64 patterns of holes across six frames.
The optional [replay tests](../tests/cases/memory_proof.jhp) need `jproof`
on `PATH` or its path in `JPROOF`. The `memory_proof/replay` case checks
verification conditions against exported UEFI Core and replays four
theorem proofs against the exported goals.

| Theorem | Guarantee |
| --- | --- |
| `protectedFrame` | A claim excludes every nonfree frame and leaves its state unchanged. |
| `disjointClaims` | Two successive claims cannot share a frame, even with different search hints. |
| `unchangedOnFailure` | If allocation returns zero, the entire frame table is unchanged. |
| `invalidRelease` | One nonlive frame makes a release fail without altering any entry. |

The checked address calculation returns exactly 4,096 times a positive
frame number. The proofs assume a valid, exclusive slice of frame states.
They cover the table operations in unoptimized Core. Firmware parsing,
physical backing, synchronization, heap operations, optimization and
machine code lie outside that proof.

`memory_proof/transfer` checks the [block device range](../src/drivers/block.jhp)
against a 512-byte sector offset plus a byte count, including inputs at
the signed 64-bit limit. `memory_proof/disk` checks the [NVMe filesystem's
allocation maps](../src/fs/disk/blocks.jhp). The two theorems exclude live
blocks from the free search and duplicate claims from the pending map.
See [NVMe recovery](nvme.md#capacity-and-recovery) for the I/O tests.

`memory_proof/window` checks the separate `physical.direct` predicate.
It accepts a resource only when the base is inside the identity window
and the entire byte range fits without wrapping. The bit-vector proof
checks agreement between the original and optimized Core for every pair
of unsigned 64-bit inputs.

`memory_proof/user` checks the [user buffer predicates](../src/memory/regions.jhp)
against their exported integer Core. The `fits` contract proves both
acceptance and rejection for any interval. The `window` contract proves
that adding the length cannot overflow on an accepted buffer. The three
allowed ranges are selected by the kernel. Page presence, permissions
and the full [address-space layout](kernel.md) are separate runtime checks.

## Replay inside Jihoox

A [source build](boot.md) includes `/bin/jproof`. In a fresh guest, check
the two [archive word theorems](files.md#archive-format) and the four
frame theorems, then export and compare the frame allocator's verification
conditions and unoptimized UEFI Core. Use fresh paths for all outputs.

```jihoop
jihoox.prove("/src/fs/words.jihoop", "/words")
jihoox.prove("/src/memory/frames.jhp", "/frames")
jihoox.launch("/bin/jihoop", ["check", "--offline", "--lib", "--target", "uefi", "-O0", "--vc-proof", "/frames.jvc", "/src/memory/frames.jhp"])
jihoox.launch("/bin/jihoop", ["check", "--offline", "--lib", "--target", "uefi", "-O0", "--vc-core", "/frames.jvir", "/src/memory/frames.jhp"])
jihoox.launch("/bin/jproof", ["/frames.jvc", "/frames.jvir"])
```

Look for `matched expected cubical goals` and `matched expected Core`.
The compiler exports both inputs to each comparison. To check against
a specific revision, supply a separately reviewed goal or Core file.
Run `jihoop test --offline -O3 interactive/frame_proof` to exercise this
sequence in QEMU.

## Where the proof starts

The allocator owns each newly claimed range. It constructs an aligned
writable slice and passes it to [clear](../src/memory/words.jhp).
`std.verified.update.fill` establishes that every element of the supplied
slice becomes zero. A physical address alone cannot establish that its
storage is live. Directly calling `fill(slice_from(addr as *i64, n), 0)`
on an integer address produces `verified access requires live storage`.
Keep ownership and alignment checks in the allocator.

Pass interval limits to `fits` as parameters. This also keeps the proof
independent of the current memory layout. In the current Jihoop compiler
an integer contract can refer to the parameters of the function. A
reference to a file constant such as `const LIMIT: i64 = 16` in
`ensures !result || n <= LIMIT` reports `unknown integer contract name`.
The constraint arises while parsing the signature in
`jihoop/compiler/symbolic/formula.jhp`. Support for named constants would
need to resolve local names first and evaluate the remaining constants
after declaration layout and dependency checks, before proof generation.
