# Framebuffer console

[한국어](ko/framebuffer.md) · [Workspace](workspace.md) · [Boot](boot.md)

At the prompt, enter `:cat /src/kernel/workspace.jhp`, then press **Page Up**.
On a display with a title strip, the bottom margin shows the distance from
the live screen and the number of older rows available. For example,
`Scrollback  29 / 256` means the view has moved back 29 rows. **Page Down**
moves toward the prompt and **Esc** goes straight back. The editor uses
the same grid. A search highlight covers spaces and leaves room for the
caret below it.

## How a write reaches the screen

The [console](../src/drivers/framebuffer.jhp) keeps a two-byte character
and style pair for each cell on screen. The live transcript and 256 older
rows share a second array. A scroll advances the top row in this ring
and clears only the newly exposed row. A single `write` can scroll many
times before the driver paints the final view. Separate calls still
publish their results immediately.

The [painter](../src/drivers/display.jhp) compares cells in RAM, then
compares the old and new glyphs. It writes changed dots to the display
without reading video memory. It decodes the 95 ASCII glyphs once into
760 bytes. If only the first grid fits, scrolling still works. Early
diagnostics can also draw without either array.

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
jihoop test --offline -O3 framebuffer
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
