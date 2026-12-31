# The Jihoox desktop

[한국어](ko/desktop.md) · [Jihoox API](sdk.md) · [Graphics](graphics.md) · [Windows](window.md) · [Private consoles](session.md)

At the Jihoox prompt enter **`jihoox.gui()`**. JWC places Jem and System
info side by side. Press and release **Ctrl+G**, then press **Enter** to
open Jterm in the lower right. Each window belongs to a separate JX64
process. Use `jihoox.gui_ko()` for the Korean desktop.

![JWC in QEMU with Jem, System info and a Jihoop REPL in Jterm](desktop.png)

## Boot the disk

[Download the desktop disk · 32 MiB](https://jihoop-lang.github.io/jihoox/download/jihoox-desktop.img) ·
[SHA-256](https://jihoop-lang.github.io/jihoox/download/jihoox-desktop.img.sha256) ·
[Source revision](https://jihoop-lang.github.io/jihoox/download/source.txt)

Install QEMU and OVMF on x86-64 Linux. The Ubuntu packages are
`qemu-system-x86` and `ovmf`. Save both the disk and checksum in a fresh
directory. Check for `OK` before booting. Adjust the two firmware paths
if your distribution installs them elsewhere.

```sh
sha256sum -c jihoox-desktop.img.sha256
qemu-system-x86_64 -machine q35,accel=tcg -cpu qemu64 -m 512M -smp 2 -nic none \
  -drive if=pflash,format=raw,readonly=on,file=/usr/share/OVMF/OVMF_CODE_4M.fd \
  -drive if=pflash,format=raw,snapshot=on,file=/usr/share/OVMF/OVMF_VARS_4M.fd \
  -drive if=virtio,format=raw,readonly=on,file=jihoox-desktop.img \
  -no-reboot -serial stdio -monitor none
```

QEMU opens the boot volume read-only. **The default session stores
changes only in RAM.** For files that survive shutdown, use a separate
workspace disk as described below. The first screen is `jihoox>`, a
prompt that accepts Jihoop expressions.

## A first session

1. Check the machine with `jihoox.fetch()`. Enter `jihoox.gui()`. If
   `jihoox.has_desktop()` returns `false`, boot the desktop image.
2. In Jem press **Ctrl+B**. The guest compiler at `/bin/jihoop` checks
   your current buffer. **Ctrl+P** opens the command palette, **Ctrl+K**
   toggles Korean input and **Ctrl+S** saves. If the file has changed
   underneath the editor, it stops before overwriting it.
3. Press **Ctrl+G**, then **Tab** to focus System info. **Tab** switches
   between Overview and Devices. **Space** pauses live updates. Drag
   window titles with the mouse to change the arrangement.
4. Press **Ctrl+G**, then **Enter** to start Jterm. Enter the three lines
   below at `jihoop>`. The second line gives `42`. Press **Ctrl+G**, then
   **M** to maximize the terminal. Its variables and output survive
   the resize. **Ctrl+Shift+K** toggles Korean input in Jterm.
   Use `:quit` to exit this REPL.

   ```jihoop
   let six = 6
   six * six + six
   println("Hello, Jihoox!")
   ```

5. Request a close for each window with **Ctrl+G**, then **W**.
   **Ctrl+G**, then **Q** leaves the empty desktop. With windows open,
   a second **Q** at the confirmation discards unsaved edits. **Esc**
   cancels. Use `jihoox.shutdown()` and confirm with `y` to power off.

## Open applications directly

Enter one line at a time at `jihoox>`. The prompt displays the exit
status after each application finishes.

```jihoop
jihoox.jem("/tmp/my file.jhp")
jihoox.jterm()
jihoox.jsh()
jihoox.launch("/bin/jterm", ["--no-hold", "--", "/bin/jsh"])
jihoox.run("/bin/gallery")
jihoox.run("/bin/compass")
jihoox.launch("/bin/jwc", ["--studio", "/tmp/my file.jhp"])
```

- Exit [Jem](https://github.com/jihoop-lang/jem/blob/main/docs/jihoox.md) with **Ctrl+Q**. [Jterm](https://github.com/jihoop-lang/jterm/blob/main/docs/jihoox.md) also runs directly on the display.
- In [Jsh](https://github.com/jihoop-lang/jsh/blob/main/docs/jihoox.md) enter `n=6; echo $((n * 7))` and return with `exit 0`. This foreground shell rejects pipelines, redirection and background jobs.
- In [Glyph Lab](https://github.com/jihoop-lang/tui/blob/main/docs/jihoox.md) press **Tab** to change the sample. Use the arrows to inspect Unicode values. **Q** closes it. It also works on COM1.
- Move [Compass](https://github.com/jihoop-lang/canvas/blob/main/README.md) with the mouse or arrow keys and exit with **Esc**.
- See the [JWC guide](https://github.com/jihoop-lang/jwc/blob/main/docs/jihoox.md) for workspaces, tiling and resizing.

## Build from source

Follow the [host setup](../README.md#boot-from-the-workspace), then run
these commands in the Jihoox checkout. Only the initial application
fetch needs Git and the network. The base kernel, compiler image and SDK
can be built independently of the desktop packages.

```sh
jihoop -C desktop fetch --locked
jihoop build gui --offline -O3
```

For a wide view like the screenshot, append
`-- -vga none -device VGA,xres=1680,yres=1050` to the second command.

| Command | Result |
| --- | --- |
| `jihoop build desktop_sdk --offline -O3` | `out/desktop_sdk/lib` for cross-compiling native apps |
| `jihoop build desktop --offline -O3` | The EFI and JIHOOX.FS files in `out/desktop/EFI/BOOT` |
| `jihoop build desktop_image --offline -O3` | `out/jihoox-desktop.img` and its `.sha256` file |
| `jihoop ci desktop --offline -O3` | Build the disk, boot with and without graphics, rebuild the apps, save and reboot |

Run `jihoox.run("/examples/desktop/rebuild.jhp")` inside Jihoox to
compile all seven [entry points](../desktop/) to temporary files and
compare them byte for byte with the installed programs in `/bin`.
The originals stay in place. The [lockfile](../desktop/jihoop.lock)
pins Git commits. The [builder](../tools/desktop.jhp) selects the
native modules, fonts and licenses. Host and guest build the apps
against the same library.

## Keep work between boots

Start a [studio disk](studio.md) with
`jihoop build studio --offline -O3 -- --desktop`. To import a project,
append `--inbox DIR` after `--desktop` and use
`jihoox.copy("/inbox", "/work/demo")` in the guest.

1. Run `jihoox.jem("/work/my app.jhp")` and enter the program below.
2. Save with **Ctrl+S**, exit with **Ctrl+Q**, check that `jihoox.sync()`
   returns `true` and power off with `jihoox.shutdown()`.
3. Run `jihoop build resume --offline` on the host. In the fresh
   workspace enter `jihoox.run("/work/my app.jhp")`.

```jihoop
fn main() { println("Hello from disk") }
```

For a separate [virtual NVMe disk](nvme.md), boot with
`jihoop build nvme --offline -O3 -- --desktop` and resume with
`jihoop build resume --offline -- --nvme`. Shut QEMU down and back up
`out/work.img` or `out/nvme.img` before cleaning `out/`.

## Display and input

[Jihoox graphics](graphics.md) supplies pixels and input. The
[window API](window.md) connects a client to its parent.
[Jway](https://github.com/jihoop-lang/jway/blob/main/docs/jihoox.md)
assembles the clients' frames. [GUI](https://github.com/jihoop-lang/gui/blob/main/docs/jihoox.md)
and Canvas draw on the CPU. This guest path needs neither Wayland nor
Vulkan. Jterm connects its child to a [private console](session.md).

Tests cover one framebuffer in QEMU, a PS/2 mouse, PS/2 or USB keyboard
and COM1. USB mice are unsupported. Desktop hardware testing is
outstanding. Without a framebuffer JWC returns to the prompt.
**Ctrl+Alt+Esc** on an attached keyboard stops a stuck graphics owner.
Use it only as a last resort, since unsaved work is lost.
