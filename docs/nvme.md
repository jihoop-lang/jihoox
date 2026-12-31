# Save a workspace on NVMe

[한국어](ko/nvme.md) · [Workspace](workspace.md) · [Files](files.md) · [Studio](studio.md)

Use the [QEMU and OVMF setup](../README.md#boot-from-the-workspace) with
the `nvme` and `nvme-ns` devices available. From the Jihoox checkout, run

```sh
jihoop build nvme --offline -O3 -- --inbox root/examples/project -display none
```

Omit `-display none` to use the graphical console. Omit `--inbox` and its
argument for a session without a host project. The first boot creates a
private 64 MiB image at `out/nvme.img`. Later builds reuse it and replace
only the read-only boot files in `out/nvme/`. Keep `root/work` free.
The [studio disk](studio.md) at `out/work.img` remains independent.

## Save, reboot and export

At `jihoox>`, copy the [example project](../root/examples/project) from
the boot archive and build it. The [inbox rules](studio.md#bring-a-host-project-into-jihoox)
also apply here. The original host project stays untouched.

```jihoop
jihoox.copy("/inbox", "/work/demo")
jihoox.test("/work/demo")
jihoox.build("/work/demo")
jihoox.run("/work/demo/out/bin/answer")
jihoox.disk()
jihoox.sync()
jihoox.shutdown()
```

The program prints `The answer is 42`. Wait for `Saved /work` and a
generation number. Confirm shutdown with **y** and Enter. To boot the
same kernel and archive again, run

```sh
jihoop build resume --offline -- --nvme -display none
```

Try `jihoox.run("/work/demo/out/bin/answer")` again. Use `jihoox.edit("/work/main.jhp")`
to create a file. **Ctrl+S** saves in RAM. Press **Esc**, then enter
**`jihoox.sync()`** to commit the entire tree under `/work`. Wait for any jobs
writing those files to finish first. **`jihoox.disk()`** checks changes and
capacity. Repeating `jihoox.sync()` on an unchanged, healthy tree keeps the
previous generation. **Shutdown does not save pending edits.**

**Back up `out/nvme.img` outside `out/` while QEMU is stopped.** Do this
before cleaning build outputs. To export the newest intact tree or its
predecessor while the guest is stopped, run the corresponding command.

```sh
jihoop build extract --offline -- --nvme
jihoop build extract --offline -- --nvme previous
```

Each export creates a fresh directory such as `out/nvme-2/`. Move an
existing export first. Host files have no execute bits. The tool checks
the entire tree before exporting and leaves the image unchanged.

## Capacity and recovery

The kernel loads the tree into a 64 MiB [filesystem heap](memory.md).
It preserves names, empty directories, file bytes and permissions.
Only `/work` persists. Its root stays in place. The namespace supports
8,192 entries below that root, 255 bytes per name, 4,095 bytes per
absolute path and 16 MiB per file. Files up to 64 bytes fit in the
catalog. Larger files share a budget of 7,424 blocks of 4 KiB (29 MiB),
rounding each file up separately. If a save exceeds a limit, remove
or move files out of `/work` and retry. The saved tree is unchanged.

The [filesystem](../src/fs/disk.jhp) checks the newest generation first.
If its header, catalog or data is damaged, an intact older tree can
still mount. After recovery, inspect the files and back up the image
before using `jihoox.sync()` to create an independent copy. Generations can
share unchanged blocks, so damage to a shared block can affect both.
The checksums detect corruption. Use trusted images.

If both roots fail verification, the controller fails or memory runs
short, Jihoox continues in RAM without mounting the disk. An I/O failure
during a session disables further saves until reboot. Preserve the
image and check it with `extract`. The guest never formats a device.

## Driver and disk format

Only the `nvme` archive selects the [polling driver](../src/drivers/nvme.jhp).
After firmware handoff it checks PCI slot `00:0a.0`, controller serial
`JIHOOX-DISK-V1`, namespace 1 and the exact capacity. It accepts 512-byte
or 4 KiB logical blocks. One command runs at a time through pinned DMA
buffers, with a transfer limit of 64 KiB or the controller's smaller
limit. Synchronous saves hold the kernel lock. Applications use the
regular file API. This configuration is tested on QEMU only and uses a
dedicated namespace with no partition table.

QEMU 8.2 advertises both NVM and admin-only operation. Jihoox accepts
that combination only for the [known PCI ID, NVMe version and capability
registers](../src/drivers/nvme/layout.jhp) of its emulated controller.
The disk checks above still apply. At boot, look for
`[ok] NVMe workspace mounted at /work` before editing persistent files.

| 4 KiB blocks | Contents |
| --- | --- |
| 0 | Fixed `JXDISK01` signature, geometry and CRC-32 |
| 1 and 2 | `JXROOT01` commits for odd and even generations |
| 3 | Reserved |
| 4–769 and 770–1,535 | Corresponding catalogs |
| 1,536–16,383 | Copy-on-write data blocks |

All integers are little-endian unsigned 32-bit words. A commit records
the generation, entry count, root mode, catalog length, data block count,
catalog CRC-32 and header CRC-32. The catalog lists parents before
children in depth-first byte order. Each record stores a parent number
(zero for `/work`), name length, mode, file size, name and either inline
bytes or pairs of block address and CRC-32. The last block is zero-padded.

A save protects every block in the current generation, writes changed
data and the alternate catalog, flushes, writes the new root and flushes
again. The free space can hold a complete replacement. The
[allocation proofs](../src/fs/disk/blocks.jhp) cover skipping live blocks
and refusing duplicate claims. Device behavior and recovery are exercised
separately by host tests and five QEMU boots.

```sh
jihoop test --offline -O3 pci/nvme nvme disk media/nvme media/nvme_extract
jihoop test --offline -O3 memory_proof/transfer memory_proof/disk
jihoop test --offline -O3 interactive/nvme
```
