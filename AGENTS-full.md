# Jihoox development guide

Run these commands from the Jihoox checkout. When the Jihoop compiler
changes, follow the [setup instructions](README.md#boot-from-the-workspace)
to rebuild stage 1 and put its `out/` first on `PATH`. Use matching host and
guest compilers and libraries so the guest can reproduce the booted kernel.

## Boot and media

Keep the x86-64 firmware adapter in [src/boot](src/boot/) and reusable UEFI
protocol definitions in Jihoop's `libjihoop.uefi`. After a successful
`ExitBootServices`, the kernel owns all state. Never call firmware or return
to it. Check the entry point with `jihoop check --offline --target uefi`.
Exercise the [handoff](docs/boot.md) and stale memory map retries with
`jihoop test --offline -O3 boot/handoff boot/retry_growth`.

Build the EFI image and pack the guest sources from the same snapshot.
Publish `BOOTX64.EFI` and `JIHOOX.FS` together. Keep the kernel byte-identical
for a given build across interactive, hardware, verification, studio and
NVMe modes. Select the mode through `/boot/mode` in the archive. Check
`media/modes`, `media/snapshot` and `media/publish` when changing staging.

Keep generated tools and disks under `out/`. Never install to a real volume
in a build or test. Use temporary images for tests. The [studio](docs/studio.md)
and [NVMe](docs/nvme.md) disks can contain user files. Before cleaning
`out/`, stop QEMU and back up `out/work.img` and `out/nvme.img` elsewhere.

## Kernel and memory

- Keep architecture-specific entry blocks in [src/arch/x86_64](src/arch/x86_64/).
  Use Jihoop inline assembly only at a hardware or ABI boundary. Review
  offsets against the saved frame, TSS and CPU-local page layouts together.
- Keep init and input on CPU 0. Any online CPU can claim an inactive user
  thread. With interrupts masked, publish kernel entry before waiting for
  the kernel lock. Hold it while changing the run queue, process table,
  page tables, heap or filesystem.
- Before restricting or removing a user mapping, wait for peer CPUs running
  that process to enter the kernel. Each affected CPU must reload its page
  table root before accessing user memory again. Reap the process only
  after its last active CPU has left the address space. See [SMP](docs/smp.md)
  and [memory](docs/memory.md).
- Validate the entire user buffer before touching it and again on every
  syscall retry. The [RAM filesystem](docs/files.md) owns a separate heap
  and borrows the boot archive. Keep the shell and editor in user space.
  See the [kernel guide](docs/kernel.md) for process and console ownership.

## Testing

Use `jihoop test --groups` for topics, `jihoop test --list` for IDs and
`jihoop test --show GROUP/CASE` to inspect a case. Run the smallest relevant
selection with `jihoop test --offline -O3 GROUP/CASE`. For example,
`jihoop test --offline -O3 regions/holes elf/image` runs two host cases.

| Change | Host checks | Guest checks |
| --- | --- | --- |
| Firmware and ACPI tables | `boot/handoff`, `acpi` with in-memory fixtures | `guest/compiler` |
| Scheduling and mappings | `smp/lock`, `physical/cpu_roots`, `physical/protection` | `guest/headless` (one CPU), `guest/smp` (four CPUs, PIT disabled) |
| [Workspace](docs/workspace.md) and jobs | `workspace`, `editor`, `framebuffer` | `interactive/jobs` for compilation, console ownership and cancellation |
| Keyboard and serial input | `input`, `hid`, `xhci` | `interactive/disk` (PS/2), `interactive/usb` (USB keyboard), `interactive/usb_serial` (no keyboard) |
| Persistent files | `disk`, `nvme`, `media/nvme` | `interactive/studio`, `interactive/nvme` |

For boot or syscall changes, run `jihoop test --offline -O3 guest/compiler`
to check the guest rebuild. Guest and interactive cases need QEMU and OVMF.
The host builds FAT16 disks with Jihoop. Shut down interactive guests through the
confirmed `:shutdown` command. For user buffer proofs, run
`jihoop test --offline memory_proof/user` with jproof.

### Adding a case

Keep one file per topic in `tests/cases/`. Use `pub import` to register
default groups in [tests/main.jhp](tests/main.jhp) and groups that need
extra tools in [tests/optional.jhp](tests/optional.jhp). Give each
`pub fn test_name` a stable ID, a short behavior description and an
observable expectation. Use `std.testing` and put shared helpers in
`testing/`. Do not add private runners. Run each new case by ID and include
its group when relevant. See `jihoop doc testing`.

## Shared tools

Look for shared problems even when the request only mentions Jihoox.
If you have to copy a helper, use a private API, pack typed values into
integers or reconstruct a command as text, reduce the problem to a small
example. State the expected behavior. Check the public API, the revision
in use and other callers. Weigh correctness and maintenance costs.

Prefer an existing API and improve its examples if hard to find. For a
shared gap, make the smallest useful change in the owning component and
use it in Jihoox. Keep boot policy here. In Jihoop, check `compiler/` for
language behavior, `lib/std/` for shared operations, `lib/libjihoop/` for
OS interfaces, `compiler/pkg/` for dependencies and `compiler/tools/` for
installation. Avoid speculative APIs.

Check Git status, the README and local instructions in every repository
you touch. Preserve existing work. Edit source checkouts and treat
`.jihoop/deps` as a cache. For a locked dependency, run `jihoop path NAME`
from the consumer and use `jihoop fetch --local NAME DIR` to fetch the pin.
Use `jihoop update NAME --local DIR` to select a new local commit when needed.
Verify the resolved revision.

Test the owner and the original workflow, including boundaries and failures.
Remove obsolete workarounds. If an upstream change is out of scope or the
source is unavailable, report the reproducer, impact, paths and proposed
fix. Keep any workaround small and explain when it can go.

## Project files and CI

- Keep the entry, dependencies and runtime resources in [project.jhp](project.jhp),
  targets in [build.jhp](build.jhp) and jobs in [ci.jhp](ci.jhp). Use the
  same arguments locally and in CI. Write scripts and helpers in Jihoop
  with separate arguments through `std.task`. See `jihoop doc tasks`.
- Write agent guides, default docs and examples in English. Put Korean
  translations in `*.ko.md` or `docs/ko/`. Test behavior independently of
  each edition's examples. Check changed links, examples and workflow commands.
- Exercise affected script modes and argument handling. For typing changes,
  check accepted and rejected programs. Keep Jihoop buildable from its seed.
- Reuse valid caches. Leave full suites, installation sweeps and unrelated
  optional checks to CI. Jihoop release CI handles stage 2/3 comparisons,
  seed reproduction, packaging and archive checks. Run these locally only
  on explicit request or to reproduce a specific failure.
- Push commits or tags only when authorized. Report the commit or tag,
  local checks and an Actions link. Distinguish local results from pending
  remote checks. Leave CI, deployments and releases running asynchronously
  unless the user asks you to monitor them.
