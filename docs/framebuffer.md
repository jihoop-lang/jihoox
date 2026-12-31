# Framebuffer console

[한국어](ko/framebuffer.md) · [Workspace](workspace.md) · [Boot](boot.md) · [Graphics API](graphics.md)

At the prompt, enter `jihoox.cat("/src/kernel/workspace.jhp")`, then press **Page Up**.
On a display with a title strip, the bottom margin shows the distance from
the live screen and the number of older rows available. For example,
`Scrollback  29 / 256` means the view has moved back 29 rows. **Page Down**
moves toward the prompt and **Esc** goes straight back. The editor uses
the same grid. A search highlight covers spaces and leaves room for the
caret below it.

## Korean text

Try `jihoox.run("/examples/korean.jhp")`. At the name prompt, press **Ctrl+O**,
type `gksrmf`, press **Ctrl+O** again and press **Enter**. The greeting
reads `안녕하세요, 한글`.
See the [editor guide](editor.md) for composing and replacing text.

Each Hangul syllable or compatibility jamo takes two columns. At the end
of a row the whole character wraps together. **Backspace** erases both
columns. A clipped field leaves a blank at a cut edge. In `A한B` the
letter `B` starts at byte offset 4 and display column 3, counting from
zero. Pass byte offsets to the draft caret and one color per display
column to the field and draft functions.

The [stroke font](../src/drivers/hangul.jhp) draws the 11,172 modern
syllables and 51 compatibility jamo from ㄱ through ㅣ. It composes the
consonants and vowel directly at 12 × 8 pixels on small displays or
24 × 16 pixels at scale two. Higher scales enlarge the latter mask.
No external font file is needed. The console accepts UTF-8 split across
`put` and `write` calls. Other non-ASCII characters display as `?`.

## Full-screen JX64 programs

Run `jihoox.run("/src/examples/panel.jhp")` and press **q** to return. The
[palette example](../src/examples/panel.jhp) uses the same
[screen client](../src/sdk/screen.jhp) as other foreground programs.
The process needs the `CONSOLE` service. A background job or a child
sharing the terminal cannot take over its parent's screen.

Start with `var c = zeroed(fb.Console)`. When `fb.open(&c)` succeeds,
use `defer fb.close(&c)` to restore the workspace. Opening again refreshes
the dimensions. `field` and `colored_field` take a zero-based row, column
and width. They fill the unused part of the field with spaces. The caret
takes a column first, then a row. Close before giving a child the terminal.
Use `lines` before and after the child runs and `tail` after reopening
to show the latest complete output rows. The kernel also restores the
transcript and title on exit, cancellation, a fault or successful exec.

With no graphics adapter, the grid has zero rows and COM1 stays available.
On a graphical system, `serial_active` indicates whether COM1 has received
input. `serial_write` sends bytes only to COM1. Use `begin` and `flush` to
combine short writes before waiting for a key. The kernel enters the
alternate terminal screen on the first nonempty transmission and leaves it
on release. Applications choose their own input mode.

The [protocol](../src/sdk/screen_abi.jhp) uses native call `0x4a580050`.
`TITLE` and `FIELD` take a header and up to 4,096 bytes in one request.
The header gives the byte length of the name or text. The rest holds
the status or one style byte per colored column. Use printable ASCII
and supported Hangul. The [kernel](../src/kernel/screen.jhp) validates
the whole user range, copies it and checks the text, coordinates and
styles before drawing. It retains no user pointer.

## Prompts and styled output

The [console client](../src/client/console.jhp) writes to the live
transcript. Call `styled` for colored text and `partial` to check whether
the last write left the line open. `clear` resets both the grid and COM1.
Use `std.terminal.raw` before `edit` and restore the saved mode afterwards.
Pass a `line.History` for the shell's recall, search and suggestions, or
`null` for an ordinary confirmation.

Tab and Ctrl+L return the unfinished shell line. After a completion,
`changed` echoes the difference on COM1. Call `finish` before listing
choices or giving another process the terminal. The [protocol](../src/api/console.jhp)
uses `0x4a580051` with the same foreground and `CONSOLE` checks as the
full-screen view. Each edit sends the new text, styles, suggestion and
old text in a single call. Each part can hold up to 512 bytes. COM1
redraws only the changed tail and moves by display columns. An interrupted
draft loses its suggestion and caret before the next prompt appears.

## How a write reaches the screen

The [console](../src/drivers/framebuffer.jhp) keeps two bytes per cell.
A wide character spans a pair of cells, each with its own color.
The live transcript and 256 older rows share a second array.
A scroll advances the top row in this ring and clears only the newly
exposed row. A single `write` can scroll many
times before the driver paints the final view. Separate calls normally
publish immediately. Kernel directory listings, search results and
`jihoox.system()` use `begin_batch` and `end_batch` to present a page together.

The [CPU painter](../src/drivers/display.jhp) compares cells in RAM and
writes to video memory. It decodes the 95 ASCII glyphs once into
760 bytes and writes only changed dots for ordinary ASCII cells.
It repaints both cells of a changed Hangul glyph together. If only the
first grid fits, scrolling still works. Early diagnostics can also draw
without either array.

With [GPU acceleration](gpu.md#accelerate-the-console) enabled, the
console moves whole [scan lines](../src/drivers/scanlines.jhp) before
comparing the remaining edits. The RAM grid moves only after successful
completion. The driver hides the caret during a copy and leaves the
title, history indicator and row padding in place. VirGL reads changed
source rows for upload. Native LSDMA copies directly in video memory.
Both paths sample pixels to check the result.

`suspend` hides the caret and leaves the transcript in the ring. Draw
temporary fields on the visible grid or collect several writes before
showing them together. On success, call `resume` before waiting for a
reply or launching a foreground program. It restores the live screen,
including output received during the pause. A second suspension fails
and leaves the first one in effect.

## Measure a change

From the repository root, use the same compiler and input for both
revisions. The [host tool](../tools/framebuffer.jhp) accepts a file up
to 64 KiB and defaults to `src/kernel/workspace.jhp`.

```sh
jihoop test --offline -O3 framebuffer screen console
jihoop run --offline -O3 tools/framebuffer.jhp
jihoop run --offline -O3 tools/framebuffer.jhp -- root/examples/greet.jhp
```

The tool uses a 1280 × 800 RAM surface. It compares the final pixels and
line count after one write and after a separate write for each line.
The panel measurement averages 1,000 redraws of a fixed editor view
with a moving caret and active line number. It excludes syntax scanning,
file I/O, serial output and VM overhead.

To repeat the comparison with the source at `5d40547`, use a checkout
that has that commit. The following commands copy the same tool into
the old source tree and give both versions the same 16,186-byte input.

```sh
mkdir -p out
dir=$(mktemp -d out/fb.XXXXXX)
git archive 5d40547 src | tar -x -C "$dir"
mkdir "$dir/tools"
cp tools/framebuffer.jhp "$dir/tools/"
input="$dir/src/kernel/workspace.jhp"
jihoop run --offline -O3 "$dir/tools/framebuffer.jhp" -- "$input"
jihoop run --offline -O3 tools/framebuffer.jhp -- "$input"
```

These measurements predate Hangul support.
On one x86-64 Linux host with an AMD EPYC 9V74 and Jihoop 0.29.0,
six paired runs alternated which version went first. These are the
medians of 30 samples per version, isolating the renderer changes.

| Work | Original | Updated |
| --- | ---: | ---: |
| One write of the source file | 120.44 ms | 0.36 ms |
| Same file, one write per line | 119.79 ms | 49.40 ms |
| One panel redraw | 34.62 µs | 8.31 µs |

In a separate end-to-end check, `:cat /src/kernel/workspace.jhp` took
1,921 ms before and 72 ms after the renderer changes. These are the
medians of ten requests per version, timed from sending the command on
COM1 to receiving the next prompt. QEMU 10.0.13 used q35, TCG, two
virtual CPUs, 512 MiB and OVMF. The full command includes serial I/O.
Timings vary with the host, display size and number of rows scrolled.
