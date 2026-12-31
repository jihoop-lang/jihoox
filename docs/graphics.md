# Drawing and input on Jihoox

[한국어](ko/graphics.md) · [Console](framebuffer.md) · [JX64](jx.md) · [SDK](sdk.md) · [Windows](window.md) · [Desktop](desktop.md)

At the Jihoox prompt run `jihoox.run("/src/examples/graphics.jhp")`. The
[color picker](../src/examples/graphics.jhp) paints a palette once and
then updates only two small rectangles when the ring moves. Move the
mouse or use the arrows. Home and End move to the corners. Click, press
Enter or press Ctrl+S to sample a pixel. Esc returns to the terminal.
The RGB values remain in the transcript.

Use this API to own the display. For an application that runs directly
and in JWC, see [`jihoox.window` and Mosaic](window.md). JWC opens this
display to compose its children's pixels and the pointer.

## An application

Use `jihoox.graphics` from the guest library. On the host, run
`jihoop build sdk --offline` in Jihoox and point `JIHOOP_LIB` at the
absolute path of `out/sdk/lib`. This example needs only the console
service. Build with `jihoop build --offline --target jihoox --services console tile.jhp -o tile`.

```jihoop
import jihoox.graphics as gfx

fn main() -> i64 {
    var d = zeroed(gfx.Display)
    if gfx.open(&d) != 0 { println("No display available."); return 1 }
    defer gfx.release()
    var patch = zeroed([1024]u32)
    for i in 0..patch.len { patch[i] = 0xff32c8b8u32 }
    if gfx.blit(patch[..], 32, d.width / 2 - 16, d.height / 2 - 16, 32, 32) != 0 { return 2 }
    var e = zeroed(gfx.Event)
    while gfx.next(&e, -1) == 1 {
        if e.kind == gfx.KEY && e.key == gfx.ESCAPE { break }
    }
    0
}
```

Only the attached foreground process can open the display. The text
editor and pixel clients share one exclusive session. On open the screen
turns black. Output continues into the console transcript. `close()`
returns the screen to the terminal. `release()` is its void form for
`defer`. An exit, fault or successful executable replacement also
restores the terminal. Use **Ctrl+Alt+Esc** on a PS/2 or USB keyboard
to stop an unresponsive graphics owner. This discards unsaved work.

## Drawing

A pixel is a `u32` in `0x00RRGGBB` order. The high byte is ignored. The
origin is at the top left, X grows right and Y grows down. Positions,
sizes and stride are signed `i64` in pixels. Each call takes a borrowed
`[]u32` and returns zero on success. Reuse the buffer after return.

| Call | Source |
| --- | --- |
| `present(pixels, width, height)` | A packed frame at (0, 0) |
| `damage(pixels, stride, x, y, width, height)` | The same rectangle in a full backing frame |
| `blit(pixels, stride, x, y, width, height)` | A tile whose first word corresponds to (x, y) |

All three clip to the physical display. With `blit` at (-2, 0), visible
output starts at column 2 of the tile. With `damage`, it starts at
column 0 of the frame. Empty intersections succeed. The kernel checks the
request and the complete span of visible source rows before drawing.
No device address crosses the interface. Presentation is a CPU copy,
without page flipping or a vertical sync guarantee.

## Input

`next(&event, timeout_ms)` returns 1 for an event and 0 when the timeout
expires. Use 0 to poll or -1 to wait indefinitely. A positive timeout
also requires `clock` and rounds up to a 10 ms timer tick. Only read the
event after a return of 1. All event fields are `i64`.

* **KEY** carries a press or repeat. `text` is one Unicode scalar or zero
  for commands. `key` is the scalar, the lowercase ASCII letter for a
  Ctrl chord, or one of `BACKSPACE TAB ENTER ESCAPE LEFT RIGHT UP DOWN
  HOME END DELETE PAGE_UP PAGE_DOWN`. Test `mods` with `CTRL` and
  `SHIFT`. For Ctrl+S, `key == 's' as i64`, `text == 0` and
  `(mods & gfx.CTRL) != 0`. PS/2 and USB keyboards use the US layout.
* **POINTER** carries absolute `x` and `y` clamped to the display, the
  current `buttons` mask (left 1, right 2, middle 4) and signed `wheel`
  steps (negative up, positive down). Compare consecutive masks for
  transitions. The cursor starts at the center. The application draws
  it. The PS/2 auxiliary device supports three-byte packets and wheel
  IDs 3 and 4. Adjacent moves can coalesce. The bounded queue retains
  the newest state under overload. USB mice are not handled.

COM1 accepts UTF-8 including Hangul and supplementary characters. Invalid
sequences are dropped. Use ESC followed by `[A`, `[B`, `[C`, `[D`,
`[H` or `[F` for Up, Down, Right, Left, Home or End. The corresponding
`O` prefixes also work. `[3~`, `[5~` and `[6~` mean Delete, Page Up and
Page Down. `[1;2D` is Shift+Left. Modifier numbers 2, 5 and 6 mean Shift,
Ctrl and both. `[Z` is Shift+Tab. A lone Esc waits a few input ticks.
CRLF is one Enter. Send byte 19 for Ctrl+S. Serial bytes 8, 9, 10 and
13 are Backspace, Tab and Enter, so some Ctrl chords need a local keyboard.

## Errors and tests

The [SDK](../src/sdk/graphics.jhp) calls service `0x4a580054` with the
[operation, record and timeout](../src/sdk/gfx_types.jhp). Negative
returns include -13 for missing rights or ownership, -14 for inaccessible
or unaligned memory, -16 for a busy session, -19 for no usable display
and -22 for invalid geometry, source length, operation or timeout.

Run `jihoop test --offline graphics input hid`. With QEMU and OVMF,
`jihoop test --offline graphics_guest/display` reads back VGA pixels,
exercises keyboard, mouse and COM1 input, forces a guest fault and
replacement, and boots a second time without a graphics adapter.
