# A Jihoox window

[한국어](ko/window.md) · [SDK](sdk.md) · [Display](graphics.md) · [Desktop](desktop.md)

The [Mosaic example](../root/examples/mosaic.jhp) keeps a 16 × 12 drawing
in memory. Move with the arrows or a mouse. Press **Space** or the left
button to draw. Use **Backspace** or the right button to erase. **Esc**
closes the drawing and discards it.

On a base image with a display, run `jihoox.run("/examples/mosaic.jhp")`.
To try one program in both modes, boot the [desktop](desktop.md) and
enter each expression at `jihoox>`. The first line compiles the file once.

```jihoop
jihoox.launch("/bin/jihoop", ["build", "--offline", "--static-safety", "--services", "console,clock,tasks", "/examples/mosaic.jhp", "-o", "/tmp/mosaic"])
jihoox.run("/tmp/mosaic")
jihoox.launch("/bin/jwc", ["--", "/tmp/mosaic"])
```

Draw a few cells in JWC. Press **Ctrl+G**, then **M**. The drawing stays
in place on the resized grid. **Ctrl+G**, then **W** requests a close.
**Ctrl+G**, then **Q** leaves the empty desktop. To change the app in
Jihoox, open `jihoox.jem("/examples/mosaic.jhp")`, change `INK`, save and
build again. The example also works with just the base [host SDK](sdk.md).

## Event loop

Use `import jihoox.window as win`. Give one UI thread a zeroed `win.Window`.
On success `win.open(&w, "Mosaic")` sets `w.width` and `w.height` in
pixels. Arrange for `defer win.close(&w)`. Keep your pixels in a separate
buffer and draw the whole frame once with `win.present(&w, pixels)`.

`win.next(&w, &e, timeout_ms)` returns 1 for a valid event, 0 on timeout
and a negative error on failure. Use 0 to poll and -1 to wait indefinitely.

| Event | How to handle it |
| --- | --- |
| `win.KEY`, `win.POINTER` | Use [graphics input fields](graphics.md). A drag can leave the window. Check coordinates before indexing. |
| `win.RESIZE` | Width and height have already changed. Replace the old pixel buffer, lay out the view and present a full frame. Keep document state separately. |
| `win.FOCUS` | `e.key` is 1 for active and 0 for inactive. |
| `win.CLOSE` | Finish, cancel or prompt the user to save. The program owns the decision. |

For a small change call `win.damage(&w, pixels, stride, x, y, width, height)`
with the full backing buffer and stride in pixels. A windowed first
update after a resize sends the entire frame. `win.title(&w, value)`
updates a hosted title using a single line of at most 256 UTF-8 bytes.
Draw your own pointer only when `win.direct(&w)` is true.

## Who owns the screen

The [client](../src/sdk/window.jhp) first requests the foreground
[display](graphics.md). A direct owner draws into a single screen.
When ownership is denied, the client can accept an initial resize from
its parent within three seconds. The parent owns the display and routes
input. [Jway](https://github.com/jihoop-lang/jway/blob/main/docs/jihoox.md)
assembles rectangles from the children. JWC chooses their layout.
Window clients use `console,clock,tasks` for both paths.

The [wire format](../src/sdk/window_protocol.jhp) lives in user space.
A [link](link.md) holds one bounded packet per direction. Every resize
advances a serial. Input and updates belong to that serial. A pixel
packet carries a 64-byte header and at most 16,368 pixels in complete
rows. The parent must keep draining frames while sending input. A client
waits up to five seconds for a full outgoing slot to clear. Treat a
failed upload as a failed session. Never display a partial new frame.

Run `jihoop test --offline -O3 window` for the message checks. With the
desktop dependencies fetched, `jihoop test --offline -O3 --timeout-ms 600000 desktop/boot`
also compiles Mosaic inside Jihoox, checks the real VGA pixels after
a brush stroke through both paths and exercises a headless boot.
