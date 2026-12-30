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

## Edit a program

Open `:edit /examples/greet.jhp`. Change the greeting inside the quotes
and press **Ctrl+R** to save and run. Type a name when prompted. On the
framebuffer, the output appears under the source and the cursor stays in
the editor. On COM1 the next edit returns to the ANSI editor. **Esc**
returns to the full transcript. A dirty buffer asks before discarding.

![The built-in editor and output from greet.jhp](editor.png)

To create a file, enter `:edit main.jhp`. Type this program. Enter
continues indentation, and typing a closing brace on an indented blank
line moves it back one level.

```jihoop
fn main() {
    println(6 * 7)
}
```

**Ctrl+S** saves, **Ctrl+Z** undoes the latest edit and **Ctrl+R** runs
the file. The editor accepts printable ASCII, tabs and LF, up to 64 KiB.
It keeps 256 undo steps. If the program changes the file on disk, the
editor refuses to overwrite that version. The parent directory must exist
before you open a new file.

**Everything lives in RAM.** A reboot discards files and declarations.
To start every boot with your program, put it at `root/main.jhp` in the
host checkout and [rebuild the volume](../README.md#boot-from-the-workspace).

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
- **Tab** completes a command or path at the end of a prompt. If several
  names match it extends their shared prefix or displays the choices.
- **Page Up / Page Down** review up to 256 earlier rows on a buffered
  framebuffer. **Esc** returns to live input. **Ctrl+L** clears the screen.
- **Ctrl+U**, **Ctrl+K** and **Ctrl+W** erase to the start, to the end or
  back one word. **Esc** or **Ctrl+C** cancels input or interrupts a
  foreground program. **Ctrl+D** on an empty program input sends EOF.

The first boot checks also go to COM1. See [USB and power](usb.md) for
keyboard support and the limits of ACPI shutdown.
