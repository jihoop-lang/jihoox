# Edit files in Jihoox

[한국어](ko/editor.md) · [Workspace](workspace.md) · [Files](files.md)

Open `jihoox.edit("/examples/greet.jhp")` at the `jihoox>` prompt. To try renaming
the local variable without changing the `Name>` prompt, follow these steps.

1. Press **Ctrl+F** and type `name`. The editor highlights the first of
   four matches. **Down** and **Up** move between them, wrapping at the ends.
2. Press **Tab** and type `guest`. Press **Ctrl+T**, then **Y**, to replace
   all four. **Ctrl+Z** undoes the entire change. **Ctrl+Y** redoes it.
3. Press **Ctrl+R** to save and run. Enter `Ada` at `Name>` to see
   `Welcome to Jihoox, Ada`. On COM1, the next edit brings the source back.
4. **Esc** closes the editor. If there are unsaved changes, only **Y**
   discards them.

## Check a file and apply a fix

Open `jihoox.edit("score.jhp")` and enter the following code, including the typo.

```jihoop
fn main() {
    let score = 42
    println(scroe)
}
```

Press **Ctrl+K** to save the file in RAM and check it without running it.
The editor jumps to `scroe`. Press **Ctrl+T** to preview `score` and **Y** to
apply the change. **Ctrl+Z** undoes it. Press **Ctrl+K** again to save and
check, then **Ctrl+R** to run and print `42`.

Only the first diagnostic in the current file can offer a fix. The editor
shows the location of the proposed change, which can differ from the error.
Editing, undoing or redoing invalidates the suggestion. If the error is in
another file, press **Esc** to read the compiler output. A suggested fix
stays in the buffer until you save.

## Edit checked Jihoop

Open `jihoox.edit("delay.jihoop")` and type this program. After `sleepMill` press
**Tab** to complete `sleepMillis`. Press **Tab** after the opening
parenthesis to see the argument type, result and required effect.

```jihoop
def main() : Unit ! {IO, Clock} {
    let ok = sleepMillis(2)
    println(ok)
}
```

**Ctrl+K** checks the program. **Ctrl+R** runs it and prints `true`.
Try changing `! {IO, Clock}` to `! IO` and press **Ctrl+K**. Error
`JH1047` points to `sleepMillis`. When the editor shows `Ctrl+T note`,
press **Ctrl+T** to jump to the `!` in the definition and see the
required effects. Press it again to return to the call. Navigation
leaves the source unchanged. Add `Clock` only if you want to request
the clock service. Edits invalidate the note until the next check.

Open `jihoox.edit("/examples/jobs.jihoop")` to try [child jobs](jx.md).
Completions include the checked prelude and public declarations from
imported files. An import of `stats.jihoop` prefers `stats.jihoox.jihoop`
if it exists.

## Type Hangul

Press **Ctrl+O** to switch a US keyboard to two-set Korean. Type
`gksrmf` to enter `한글`. **Backspace** removes the last component of a
syllable while you are composing it. Move the cursor or press **Ctrl+O**
again to finish the syllable. The arrow keys, **Backspace** and **Delete**
then work on whole characters. You can also send UTF-8 Hangul over COM1.

Try `jihoox.edit("/examples/korean.jhp")`. Press **Ctrl+F** and enter `안녕하세요`.
Both greetings match. Press **Tab**, enter `반갑습니다`, then press
**Ctrl+T** and **Y**. Run with **Ctrl+R** and enter `지후` at `이름>`
to see `반갑습니다, 지후`.

## Find and replace

**Ctrl+F** opens a search field above the text. Matches are literal and
case-sensitive. The count and Replace All use disjoint matches from left
to right, so `aa` occurs once in `aaa`. Inserted text is never searched
again during a replacement. Each field takes up to 512 UTF-8 bytes of
printable ASCII and Hangul on one line. Use **Home**, **End**, **Left**, **Right**,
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

Pass a location from a compiler diagnostic to `jihoox.edit`. For example, `jihoox.edit("/examples/greet.jhp:7:11")` lands on
`read_line_into`. Inside the editor press **Ctrl+G**, type `7:11` and
press **Enter**. Entering only `7` goes to the first column. Look for
`Ln 7:11` in the serial title or beside the hints on a wide framebuffer.
Both numbers start at one. Columns count UTF-8 bytes, as in compiler
diagnostics. In `한글`, `글` starts at byte column 4 and screen column 3.
A tab takes one byte and advances to the next four-column stop. A position
inside a character or outside the file leaves the cursor in place.

Spaces in a path do not need quotes. If a filename ends in digits after
a colon, the longest existing filename wins. For example, `jihoox.edit("part:3")`
opens a file named `part:3` if it exists. If only `part` exists, the editor
opens it at line 3.

## Save and recover edits

**Ctrl+S** saves to the [RAM filesystem](files.md). If a running program
has changed the file, saving stops to avoid overwriting those changes.
For a file under `/work` on [NVMe](nvme.md) or [studio](studio.md), press
**Esc** after saving and enter `jihoox.sync()` at the prompt to keep it across boots.

The editor keeps up to 256 undo steps and 128 KiB of history, counting
both versions of the edited range. Large replacements may evict older
steps. Moving the cursor and saving preserve redo. A new edit clears redo.
An oversized replacement leaves both the source and history intact.

Use `jihoox.edit("notes.txt")` to create a plain text file. **Tab** inserts a literal
tab. **Enter** inserts a single line break. Completion, automatic indentation,
syntax colors, **Ctrl+K** and **Ctrl+R** work in `.jhp` and `.jihoop` files.
The parent
directory must exist. Both modes accept up to 64 KiB of printable ASCII,
tabs, LF line breaks and UTF-8 Hangul. Supported Hangul includes modern
syllables (`가`–`힣`) and compatibility jamo (`ㄱ`–`ㅣ`). Each takes three
bytes and two display columns.

## Measure navigation

Run [the host benchmark](../tools/bench_editor.jhp) from the Jihoox checkout.

```sh
jihoop run --offline -O3 tools/bench_editor.jhp
```

Each row times 2,048 cursor moves near the end of 65,508 bytes of Jihoop
source. The timer includes viewport placement and checking whether the
title needs a modified marker. It excludes compilation, setup, drawing
and terminal I/O. To compare versions, copy the same benchmark file into
`tools/` in both checkouts and use the same compiler. In versions before
the editor moved to user space, change its import from `src/ui/editor.jhp`
to `src/kernel/editor.jhp` in the benchmark. Compare median times
over several runs after checking the checksums, `268347392` for left/right
and `268294091` for up/down. The QEMU test `jihoop test --offline -O3
interactive/editor` exercises the actual display and serial input paths.
