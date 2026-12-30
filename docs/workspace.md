# Work in Jihoox

[한국어](ko/workspace.md) · [Build](../README.md) · [USB](usb.md) · [Kernel](kernel.md) · [Files](files.md)

The `jihoox>` prompt accepts Jihoop source. Type each line and press
Enter. A colon starts a workspace command.

```text
jihoox> let x = 6
Defined.
jihoox> x * 7
42
jihoox> fn twice(n) = n + n
Defined.
jihoox> twice(x)
12
jihoox> :type x
i64
```

A standalone `let` is saved as a constant. Functions, imports and other
checked declarations stay available in this session. Each expression
runs in a fresh process. For local changes use a block such as
`{ var n = 1; n += 1; n }`. Failed submissions leave earlier definitions
intact. Press Up to recall a line and correct it.

## Complete code

With `twice` still defined, type `twi` and press **Tab** to fill in
`twice`. Add `(` and press **Tab** again to see `twice(n)`. Finish with
`21)` and Enter to get `42`. Press Tab after `import std.ti` to complete
`time`. Finish the line with ` as clock`, then type `clock.` on the next
line and press **Tab** to explore the module.

Tab looks for keywords, built-ins, saved declarations and names in your
current block, including unfinished lines. It can also suggest fields for
simple bindings such as `var p = zeroed(Point)`. The scanner follows
public imports up to six levels and 16 modules. The compiler checks your code
when you submit it. Completing a name never runs the code.

## Edit a program

Open `:edit /examples/greet.jhp`. Change the greeting inside the quotes
and press **Ctrl+R** to save and run. Type a name when prompted. On the
framebuffer, the output appears under the source and the cursor stays in
the editor. On COM1 the next edit returns to the ANSI editor. **Esc**
returns to the full transcript. A dirty buffer asks before discarding.

Place the cursor just after `read_line_into(` and press **Tab** to see
the parameter and return types. The framebuffer and COM1 share the caret
and scroll independently to fit their own screens.

![Signature help for read_line_into above the source and output from greet.jhp](editor.png)

To create a file, enter `:edit main.jhp`. Type this program. Enter
continues indentation, and typing a closing brace on an indented blank
line moves it back one level.

```jihoop
fn main() {
    println(6 * 7)
}
```

Try typing `printl` followed by **Tab** for `println`. The editor searches
the open file and its imports. Press Tab again to page through a list of
choices. At the start of a blank line Tab indents. **Ctrl+Z** undoes a
completion in one step. **Ctrl+S** saves and **Ctrl+R** runs the file.
The editor accepts printable ASCII, tabs and LF, up to 64 KiB.
It keeps 256 undo steps. If the program changes the file on disk, the
editor refuses to overwrite that version. The parent directory must exist
before you open a new file.

**Everything lives in RAM.** A reboot discards files and declarations.
To start every boot with your program, put it at `root/main.jhp` in the
host checkout and [rebuild the volume](../README.md#boot-from-the-workspace).

## Run jobs in the background

Enter `:bg /examples/greet.jhp` and keep using the prompt. Run `:jobs`
to find the process ID. When its state is `Input`, use `:fg PID` with
that number and type your name. A background job waits for its own turn
at the keyboard. It cannot consume the command you are typing.

After `:wait `, `:fg `, `:output ` or `:kill `, press **Tab** to complete
a PID from the job list. **Ctrl+C** during `:wait` returns to the prompt
and leaves the job running. In a foreground program with normal line
input, **Ctrl+C** stops the program. A raw reader receives the byte 3.

| Input | Result |
| --- | --- |
| `:bg file.jhp` | Start a program and print its PID. |
| `:bg :kernel` | Rebuild and compare the kernel while you work. |
| `:jobs` | Show each job's PID, state, last CPU and program. |
| `:output PID` | Read captured output without removing the job. |
| `:fg PID` | Show captured output and give the job the console until it exits. |
| `:wait PID` | Wait for completion and collect output and exit status. If the job needs input, use `:fg PID`. |
| `:kill PID` | Stop the job and collect its exit status. |

Each of the eight job slots keeps up to 16 KiB of output while detached.
A finished job keeps its slot until you collect it with `:wait`, `:fg`
or `:kill`. Use `:system` to see how many CPUs are online and how often
each has switched tasks.

## Commands

| Input | Result |
| --- | --- |
| `:help` | Show examples and the command list. |
| `:type expression` | Inspect the type without running the expression. |
| `:show` | Print the retained source. |
| `:undo` | Remove the last accepted declaration or group. |
| `:reset` | Clear declarations. RAM files remain. |
| `:begin`, `:end`, `:cancel` | Start, submit or discard a group of lines. |
| `:save path` | Write retained declarations to a new RAM file. An existing file is left intact. |
| `:load path` | Check and add declarations from a file. Use `:run` for programs with `main`. |
| `:ls [directory]`, `:cat path` | List up to 128 entries or read a text file up to 64 KiB. Paths start at the guest root. Spaces inside a name need no quotes. |
| `:edit path.jhp` | Open or create a source file. |
| `:run [path]` | Run the file as a separate program. The default is `/examples/greet.jhp`. |
| `:clear`, `:log`, `:system` | Clear the display, replay boot output, or inspect keyboard, memory and ACPI status. |
| `:version`, `:hello`, `:files` | Print the compiler version, build the hello example, or exercise binary file I/O. |
| `:kernel` | Rebuild from the guest's current source and compare with the original EFI image. |
| `:shutdown` | Ask to power off. Enter `y` and press Enter to confirm. Enter alone or Esc cancels. |

Open delimiters, block comments and raw strings automatically continue
at `... `. A colon in a continued comment or raw string remains text.
The prompt keeps up to 256 accepted groups and 64 KiB of declarations.
To switch projects, use `:save math.jhp`, `:reset` and later `:load math.jhp`.

## Keys

- **Up / Down** recall up to 32 input lines and restore the current draft.
  **Left / Right**, **Home / End**, **Backspace** and **Delete** edit a
  line of up to 512 printable ASCII characters.
- **Tab** completes Jihoop code at the cursor and commands or paths at
  the end of a line. It extends the shared prefix or displays the choices.
- Type part of a previous line and press **Ctrl+R** to search for it.
  Repeat to find older matches. **Right** or **Ctrl+F** at the end of a
  line accepts a matching history suffix. The framebuffer shows syntax
  colors and a dim preview. The COM1 prompt echoes only the actual input.
- **Page Up / Page Down** review up to 256 earlier rows on a buffered
  framebuffer. **Esc** returns to live input. **Ctrl+L** clears the screen.
- **Ctrl+U**, **Ctrl+K** and **Ctrl+W** erase to the start, to the end or
  back one word. **Esc** or **Ctrl+C** cancels input or interrupts a
  foreground program. **Ctrl+D** on an empty program input sends EOF.

The first boot checks also go to COM1. See [USB and power](usb.md) for
keyboard support and the limits of ACPI shutdown.
