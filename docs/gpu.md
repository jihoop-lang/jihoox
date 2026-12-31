# GPU console acceleration and diagnostics

[한국어](ko/gpu.md) · [Workspace](workspace.md) · [Framebuffer](framebuffer.md) · [USB boot](usb.md)

Jihoox boots with a CPU console. Run `jihoox.gpu()` or `jihoox.system()` to see the
current driver, PCI display adapters and verified test passes. The
kernel chooses all GPU commands, addresses, dimensions and colors.

## Accelerate the console

Use [QEMU with VirGL](#virgl-on-a-linux-host) or the experimental
[native RX 9060 XT driver](#try-the-experimental-rx-9060-xt-driver).
On physical hardware, start with `jihoox.gpu_probe()` and check for
`LSDMA probe ready`. Save your work before trying the driver.

```text
jihoox.gpu_scroll(true)
jihoox.clear()
:help ko
:help
jihoox.gpu()
jihoox.gpu_scroll(false)
```

`jihoox.gpu_scroll(true)` requires a verified fill and copy. It runs the check on each
native activation and the first time VirGL needs it. Look for
`Console   LSDMA 7.0` or `Console   VirGL`. The GPU fills the title
background, clears the text area and scrolls live output. The CPU still
draws glyphs, the caret and editor fields. Page Up keeps its own view.

`GPU fills` counts completed fills, including the newly exposed part of
each scroll. `scrolls` counts operations that also copied existing rows.
Multiple lines can move together. A whole page of new output only needs
a fill. Counts accumulate until reboot. `jihoox.gpu_scroll(false)` keeps the current
screen and scrollback. With no framebuffer, only the tests are available.
An unsupported layout or failed initial check leaves acceleration off.

## Verify a fill and copy

Run `jihoox.gpu_test()` for VirGL or the experimental standalone driver. Use
`jihoox.gpu_sdma()` for [AMD commands in QEMU](#rx-9060-xt-in-qemu).

The recorded sessions below use the short aliases for the same API calls.

```text
jihoox> :gpu test
[ok] VirGL fill + copy   1024 pixels verified   #80baff #58e4c4
jihoox> :gpu test
[ok] VirGL fill + copy   1024 pixels verified   #58e4c4 #80baff
```

The GPU fills two different regions and copies the first into the middle
half of the second. Colors swap on each pass. Jihoox checks the returned
pixels before enlarging one row in the title strip. Submit another
command to restore the title. The result also goes to COM1.

![Two GPU tests at the Jihoox prompt, with a blue stripe between mint edges](gpu.png)

## VirGL on a Linux host

Follow the [workspace setup](../README.md#boot-from-the-workspace).
Use a [QEMU VirGL build](https://www.qemu.org/docs/master/system/devices/virtio/virtio-gpu.html)
with EGL, virglrenderer and access to the selected DRM render node.
Replace the PCI address below with your GPU's address.

```sh
export JIHOOX_RENDER_NODE=/dev/dri/by-path/pci-0000:03:00.0-render
jihoop test --offline -O3 virgl/fill_copy virgl/console
jihoop build gpu --offline -O3 -- virgl
```

The tests check both patterns, console scrolling, switching back to the
CPU, reactivation, expression evaluation and a clean shutdown. The build
command starts an interactive **serial** session. Try the commands above,
then type `jihoox.shutdown()` and confirm with `y`. Append `-vga none` to the boot
command to run `jihoox.gpu_test()` without a framebuffer.

Jihoox uses a secondary, modern [VirtIO GPU](https://docs.oasis-open.org/virtio/virtio/v1.2/virtio-v1.2.html)
at `00:0b.0` with QEMU's default BAR4 layout. For the self-test, the
[renderer](../src/drivers/virtio_gpu/virgl.jhp) creates two 64 × 16 BGRA8 textures and submits
[VirGL commands](https://android.googlesource.com/platform/external/virglrenderer/+/e2d45bd07834e5a4a8e93cedb863f8eb4cf7c39c/src/virgl_protocol.h).
It checks the completion fences, reads back one page and retires the
resources before returning to the prompt. A failed submission disables
the test for the rest of the boot. The default VGA device and a 2D-only
VirtIO device both report `No supported GPU command engine.` on `jihoox.gpu_test()`.

The [console](../src/drivers/virtio_gpu/scanout.jhp) uses its own context
and two screen-sized textures. It accepts packed BGRA with each dimension
at most 4096 pixels and a total of at most 32 MiB. It uploads changed
source rows, clears a temporary texture and copies the retained rows.
After a fenced readback and pixel checks, the CPU copies the result to
the original VGA display. This transfer can make small scrolls slower
than CPU drawing. `jihoox.gpu_scroll(false)` retires the textures and context before
returning the screen-sized RAM buffer to the allocator. After a failed
transfer, Jihoox keeps the buffer pinned and disables VirGL until reboot.
A late device write can only reach dedicated RAM, so the CPU can repaint
the console.

The guest can verify the pixels even with a software renderer. To identify
the physical GPU, compare the QEMU process's [DRM client statistics](https://docs.kernel.org/gpu/drm-usage-stats.html)
in `/proc/<pid>/fdinfo/` before and after each command. Match `drm-pdev`
and `drm-client-id` and count each client once. On an RX 9060 XT with
`-vga none`, `drm-engine-gfx` stayed flat across `:gpu` and advanced on
each of two `:gpu test` commands. The host's Linux driver owns the GPU
throughout this run. With VGA enabled, compare `jihoox.clear()` and several
pages of output with acceleration off and on. Do not include the
activation check in the measurement.

## RX 9060 XT in QEMU

With a [DRM native context](https://www.qemu.org/docs/master/system/devices/virtio/virtio-gpu.html),
Jihoox builds the [SDMA 7.0 packets](../src/drivers/amdgpu/sdma.jhp)
itself. Linux `amdgpu` manages memory and schedules the work on the card.
The host keeps its display. Use a trusted guest and save your work first.
This experimental path can affect other users of the same GPU.

Use the [workspace setup](../README.md#boot-from-the-workspace) and select
your Radeon render node. The tested host used QEMU 11.1.4 and
virglrenderer 1.3.0 built with `-Dplatforms=egl -Ddrm-renderers=amdgpu-experimental`.
A VirGL build alone may omit the AMD renderer. For a local build, check
the Meson summary for `drm-amdgpu` and make sure QEMU loads that library.

```sh
export JIHOOX_RENDER_NODE=/dev/dri/by-path/pci-0000:03:00.0-render
jihoop test --offline -O3 drm/sdma
jihoop build gpu --offline -O3 -- sdma
```

The test runs SDMA, verifies VirGL, then runs SDMA again with the
VirGL console active. The [boot target](../tools/media.jhp)
attaches `virtio-gpu-gl-pci,addr=0xb,blob=on,hostmem=64M,drm_native_context=on`
to the same interactive image and opens a serial prompt. Check `jihoox.gpu()`
for `AMDGPU DRM   RX 9060 XT   1002:7590 rev c0`.
If that line is missing, `jihoox.gpu_sdma()` stops without submitting a job.
Finish with `jihoox.shutdown()` and `y` to release the context and power off.

```text
jihoox> :gpu sdma
[ok] AMD SDMA 7.0 fill + copy   128 pixels verified   #80baff #58e4c4
jihoox> :gpu sdma
[ok] AMD SDMA 7.0 fill + copy   128 pixels verified   #58e4c4 #80baff
```

![Three AMD SDMA passes with a VirGL pass in the same Jihoox session](sdma.png)

- QEMU moves the control registers to BAR2. Jihoox maps three 4 KiB
  pages from the 64 MiB BAR4 window. The first holds
  [AMDGPU protocol](https://gitlab.freedesktop.org/virgl/virglrenderer/-/blob/1.3.0/src/drm/amdgpu/amdgpu_virtio_proto.h)
  replies. Only the pixel and command pages get GPU virtual addresses.
- The [driver](../src/drivers/virtio_gpu/amd.jhp) checks the device twice,
  first in the DRM capset and again in the new context. It requires SDMA
  7.0 on ring 0. It encodes two 256-byte fills and one 128-byte copy as
  [SDMA packets](https://gitlab.freedesktop.org/mesa/mesa/-/blob/main/src/amd/common/ac_cmdbuf_sdma.c#L194-260).
  After the VirtIO and AMD fences complete, Jihoox verifies 128 pixels
  and checks that the other 896 words in the pixel page and all 32 command
  words are unchanged. A failed job leaves its resources pinned and
  disables further SDMA jobs until reboot.
- Compare the DRM client counters described above. With console
  acceleration off on the RX 9060 XT,
  only `drm-engine-dma` advanced on `:gpu sdma`, only `drm-engine-gfx`
  advanced on `:gpu test` and neither advanced on `:gpu`. The two
  engines use separate DRM clients. SDMA also works with `-vga none`.

## Try the experimental RX 9060 XT driver

After [booting from USB](usb.md), **Jihoox verified a fill and copy on
a physical RX 9060 XT** (`1002:7590 rev c0` at `03:00.0`). The first
attempt stopped at the display check. With the updated check, HUBP0
matched the firmware framebuffer and the native LSDMA 7.0 test passed.

```text
jihoox> :gpu probe
LSDMA probe ready   commands 0   status 0x90000000
GOP   GPU 0x008000000000   pitch 2560 px
HUBP0   match
jihoox> :gpu test
[ok] LSDMA 7.0 fill + copy   128 pixels verified   #80baff #58e4c4
```

`commands 0` belongs to the read-only probe. The test then sent two fills
and one copy, verified the result and restored the saved pixels. The blue
and mint strip shows an enlarged preview of the result.
This physical run covers the diagnostic on one card and one display
configuration. The console path has been tested against a model of
that 2560 × 1440 display.

To repeat the test, connect the monitor to the Radeon.

1. Run `jihoox.gpu()` and look for `1002:7590 rev c0` and `LSDMA 7.0 candidate`.
   Boot and device listing leave AMD control registers untouched.
2. Run `jihoox.gpu_probe()`. This reads the display configuration and, only on
   a match, the LSDMA status. It submits no commands. If it skips, save
   the full output, including the GOP and HUBP lines.
3. After `LSDMA probe ready`, run `jihoox.gpu_test()` to request a fill and copy.
   It checks the hardware again. A successful run prints
   `[ok] LSDMA 7.0 fill + copy` and verifies 128 pixels.
4. To try [console acceleration](#accelerate-the-console), use `jihoox.gpu_scroll(true)`.
   To repeat the read-only checks without even the prompt scrolling on
   the GPU, run `jihoox.gpu_scroll(false)` first.

For example, this simulated pipe has a pitch of 2048 pixels while the
firmware framebuffer needs 2560. The pitch register stores pixels minus one.

```text
GOP   GPU 0x008000000000   pitch 2560 px
HUBP0   pitch   @eb1c   raw 000007ff   mask 0000ffff   want 000009ff
```

Each rejected display pipe shows the first failing field, BAR5 byte offset,
register value, mask and expected masked value in hex. An inaccessible
register can read as `ffffffff`. A missing `status` means the engine was
never sampled. The same details appear on a skipped test.

- [Navi 44 checks](../src/drivers/amdgpu/navi44.jhp) require the complete
  firmware framebuffer in the first 256 MiB of BAR0 and an assigned BAR5.
  The memory controller, host aperture and active display pipe must agree
  on a linear, uncompressed 32-bit surface in
  [GPU VMID 0](https://docs.kernel.org/gpu/amdgpu/driver-core.html#amdgpu-virtual-memory).
  Following [DCN401](https://github.com/torvalds/linux/blob/master/drivers/gpu/drm/amd/display/dc/hubp/dcn401/dcn401_hubp.c)
  and its [flip check](https://github.com/torvalds/linux/blob/master/drivers/gpu/drm/amd/display/dc/hubp/dcn20/dcn20_hubp.c),
  Jihoox compares the programmed address and `EARLIEST_INUSE` with the
  firmware surface and rejects a pending flip.
- The [LSDMA driver](../src/drivers/amdgpu/lsdma.jhp) uses the
  [AMD programmed-I/O sequence](https://github.com/torvalds/linux/blob/master/drivers/gpu/drm/amd/amdgpu/lsdma_v7_0.c).
  Two 256-byte fills and one 128-byte copy touch pixels 64–191 of the
  first row. Jihoox checks each step and both adjacent pixels. Once the
  engine is idle and its FIFO empty, it restores and verifies the saved
  pixels. A stalled device can leave that strip changed. A failure after
  submission disables further tests until reboot. Record the command
  count and status from the prompt.
- The console requires the original surface with no row padding. It
  checks the display again before each operation. Upward copies run
  from top to bottom in non-overlapping chunks. Each operation covers
  at most 32 MiB and 128 commands, with a bounded wait for completion.
  A failed operation detaches the driver. The CPU can restore a partial
  scroll from the transcript once the engine is idle. If a write might
  still be pending, Jihoox stops writing pixels and keeps COM1 available.

For host checks without a GPU, run
`jihoop test --offline -O3 amdgpu sdma renderer pci framebuffer workspace/gpu`.
Use `jihoop test --offline -O3 interactive/gpu` for the 2D-only QEMU case.
