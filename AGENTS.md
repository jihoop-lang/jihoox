# Working on Jihoox

Read the [README](README.md), check `git status` and preserve local edits.
Use the [matching Jihoop stage 1 compiler](README.md#boot-from-the-workspace).

- After `ExitBootServices` succeeds, never call firmware or return to it.
- Keep one kernel image across boot modes. Select the mode in the archive.
- Keep generated disks and tools in `out/`. Never install to a real volume
  during a build or test. Preserve `out/work.img` and `out/nvme.img`.

Choose focused cases with `jihoop test --list`. For firmware changes, start
with `jihoop test --offline -O3 boot/handoff`. Leave full suites to CI.
Push only when authorized. Wait for CI only on request.

Use the relevant section of [AGENTS-full.md](AGENTS-full.md) for
[boot](AGENTS-full.md#boot-and-media), [kernel work](AGENTS-full.md#kernel-and-memory),
[tests](AGENTS-full.md#testing), [shared tools](AGENTS-full.md#shared-tools)
or [project files and CI](AGENTS-full.md#project-files-and-ci).
