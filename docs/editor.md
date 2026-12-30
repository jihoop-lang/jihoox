# Edit files in Jihoox

[한국어](ko/editor.md) · [Workspace](workspace.md) · [Files](files.md)

Open `:edit /examples/greet.jhp` at the `jihoox>` prompt. To try renaming
the local variable without changing the `Name>` prompt, follow these steps.

1. Press **Ctrl+F** and type `name`. The editor highlights the first of
   four matches. **Down** and **Up** move between them, wrapping at the ends.
2. Press **Tab** and type `guest`. Press **Ctrl+T**, then **Y**, to replace
   all four. **Ctrl+Z** undoes the entire change. **Ctrl+Y** redoes it.
3. Press **Ctrl+R** to save and run. Enter `Ada` at `Name>` to see
   `Welcome to Jihoox, Ada`. On COM1, the next edit brings the source back.
4. **Esc** closes the editor. If there are unsaved changes, only **Y**
   discards them.

## Find and replace

**Ctrl+F** opens a search field above the text. Matches are literal and
case-sensitive. The count and Replace All use disjoint matches from left
to right, so `aa` occurs once in `aaa`. Inserted text is never searched
again during a replacement. Each field takes up to 512 printable ASCII
characters on one line. Use **Home**, **End**, **Left**, **Right**,
**Delete** and **Backspace** to edit the field. **Ctrl+U** erases to
the start of the field.

| While searching | Result |
| --- | --- |
| **Enter** | Jump to the highlighted match. An empty field reuses the last accepted search. |
| **Up** / **Down** | Preview the previous or next match. |
| **Tab** | Switch between the search text and replacement. |
| **Enter** in the replacement field | Replace the highlighted match. Leave the replacement empty to delete it. |
| **Ctrl+T** in the replacement field | Ask to replace every match. **Y** applies, **N** or **Enter** returns to the field. |
| **Esc** / **Ctrl+C** | Cancel and return to the original cursor without editing the file. |

After accepting a search, press **Ctrl+N** or **Ctrl+P** in the editor
to jump to the next or previous match. Each search stays with the open file.

## Open a location

For an existing file, copy a location from a compiler diagnostic into
`:edit`. For example, `:edit /examples/greet.jhp:7:11` lands on
`read_line_into`. Inside the editor press **Ctrl+G**, type `7:11` and
press **Enter**. Entering only `7` goes to the first column. Look for
`Ln 7:11` in the serial title or beside the hints on a wide framebuffer.
Both numbers start at one. A tab counts as one source byte and advances to the next
four-column stop on screen. An invalid position leaves the cursor in place.

Spaces in a path do not need quotes. If a filename ends in digits after
a colon, the longest existing filename wins. For example, `:edit part:3`
opens a file named `part:3` if it exists. If only `part` exists, the editor
opens it at line 3.

## Save and recover edits

**Ctrl+S** saves to the [RAM filesystem](files.md). If a running program
has changed the file, saving stops to avoid overwriting those changes.
The editor keeps up to 256 undo steps and 128 KiB of history, counting
both versions of the edited range. Large replacements may evict older
steps. Moving the cursor and saving preserve redo. A new edit clears redo.
An oversized replacement leaves both the source and history intact.

Use `:edit notes.txt` to create a plain text file. **Tab** inserts a literal
tab. **Enter** inserts a single line break. Completion, automatic indentation,
syntax colors and **Ctrl+R** are available for `.jhp` files. The parent
directory must exist. Both modes accept up to 64 KiB of printable ASCII,
tabs and LF line breaks.

## Measure navigation

Run [the host benchmark](../tools/bench_editor.jhp) from the Jihoox checkout.

```sh
jihoop run --offline -O3 tools/bench_editor.jhp
```

Each row times 2,048 cursor moves near the end of 65,508 bytes of Jihoop
source. The timer includes viewport placement and checking whether the
title needs a modified marker. It excludes compilation, setup, drawing
and terminal I/O. To compare versions, copy the same benchmark file into
`tools/` in both checkouts and use the same compiler. Compare median times
over several runs after checking the checksums, `268347392` for left/right
and `268294091` for up/down. The QEMU test `jihoop test --offline -O3
interactive/editor` exercises the actual display and serial input paths.
