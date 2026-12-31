# Boot from USB and test the keyboard

[한국어](ko/usb.md) · [Build](../README.md) · [Firmware handoff](boot.md) · [Kernel](kernel.md)

Use an x86-64 UEFI test machine that accepts unsigned EFI applications.
Connect a wired USB keyboard directly to a motherboard port before
powering on. Jihoox can complete its boot checks without input.

## Prepare the drive

Build the [matching Jihoop compiler](../README.md#boot-from-the-workspace)
first. From the Jihoox checkout, run

```sh
jihoop build hardware --offline -O3
```

1. Identify the removable drive by model and capacity. Mount its FAT32
   EFI system partition. Leave the computer's own EFI partition alone.
2. Save any existing `EFI/BOOT/BOOTX64.EFI` and `EFI/BOOT/JIHOOX.FS`.
   Copy both files from `out/hardware/EFI/BOOT/` to `EFI/BOOT/` on the
   removable volume. The build itself only stages the files.
3. Flush writes and unmount. Remount read-only to compare the copies
   with the originals, then unmount again.
4. Use the firmware's one-time boot menu to select the USB drive in
   UEFI mode. Keep the normal boot order.

The firmware reads the EFI program. Before leaving boot services the
program reads the archive from the same volume. From then on files live
in RAM. Rebooting discards changes made in Jihoox.

## Check the result

At `jihoox>`, run `jihoox.log()` to replay startup. COM1 also receives these lines
as they happen. Use Page Up on a buffered display for earlier output.

| In the log | What it confirms |
| --- | --- |
| `[ok] Boot services terminated` | Jihoox is executing on its own stack. |
| `[ok] Online CPUs` | The number of logical CPUs that joined the scheduler, including the boot CPU. |
| `[ok] Identical kernel image` | The guest compiler reproduced every byte of the original EFI file. |
| `[ok] Hardware boot complete` | The startup programs and automatic kernel rebuild passed. |
| `[ok] USB keyboard online` | The driver configured a boot keyboard interface. The line includes the vendor and product IDs, PCI address and controller port. |

**Test a keystroke separately.** At the [prompt](workspace.md), type
`let x = 6`, press Enter, type `x * 7` and press Enter again. Expect
`42`. Run `jihoox.kernel_check()` to repeat the kernel comparison. A mouse or receiver
can also advertise a keyboard interface. Check the device ID if a
keyboard appears online but keystrokes are missing.

**Check code completion.** On a fresh prompt, type `p` and press Tab.
Expect `print`. Finish with `(42)` and Enter. If you defined another
name such as `path`, use `pr` and Tab. If a Tab after `p` adds
only spaces, run `jihoox.version()` to check the compiler. Look for `Jihoox / JX64`
on the startup screen and compare **both** boot files with the same build.
An older kernel may indent every line of code even when `:ru` completes.

**Check parallel execution.** Run `jihoox.run("/examples/parallel.jhp")` and then
`jihoox.system()`. Look for `count 512` and the task switch counts for each CPU.
The [CPU mask](smp.md) shows which CPUs the workers observed. On a
single CPU, the same example exercises timer preemption.

If the screen says `No local keyboard detected`, try a direct port on another
controller and reboot. Avoid hubs and docks. A connected COM1 console
at 115200 8N1 can also supply input. If boot stops early, capture the
last line and any PCI address, `[skip]` or `[panic]` messages.

## Power off

Type `jihoox.shutdown()`, press Enter, then type `y` and press Enter again.
An empty reply or Esc cancels. Files and definitions live only in RAM.
Use `jihoox.system()` to check whether Jihoox recognized a power-off interface.

Before switching page tables, the [ACPI reader](../src/drivers/acpi.jhp)
validates checksums and address ranges, then looks for a static root
`_S5` package in the DSDT or an SSDT. The [x86 driver](../src/arch/x86_64/power.jhp)
supports fixed PM1 System I/O registers. It cannot evaluate AML methods
such as `_PTS` or power off hardware-reduced ACPI systems. If discovery
fails, Jihoox reports that power-off is unavailable. During
[shutdown](kernel.md#safe-shutdown), Jihoox stops background jobs and
waits for the USB controllers to halt. If S5 returns, it tries to reconnect
the keyboards. The session stays open, but stopped jobs are gone. Use
COM1 if the keyboard does not respond. See the
[ACPI sleep transition specification](https://uefi.org/specs/ACPI/6.5/16_Waking_and_Sleeping.html).

## How input works

After `ExitBootServices`, the [PCI scan](../src/arch/x86_64/pci_config.jhp)
finds up to eight xHCI controllers in segment zero. The
[driver](../src/drivers/xhci.jhp) requests control from firmware, resets
each controller and installs command and event rings in pinned memory
below 4 GiB. It assumes coherent DMA with physical addresses visible
to the controller. Jihoox does not program an IOMMU.

At startup it enumerates directly attached low-, full- and high-speed
devices on USB 2 root ports. It selects up to four keyboards per
controller. The [device code](../src/drivers/xhci/device.jhp) reads the
first configuration (up to 4096 bytes), looks for a HID boot keyboard
at alternate setting zero and requests boot protocol. Each keyboard
has an interrupt IN endpoint with four reports queued. The timer wakes
the input worker to poll completions. The [HID decoder](../src/drivers/hid.jhp)
translates new key presses using a US layout and shares a character
queue with PS/2 and serial input. Held arrows, Backspace and Delete repeat
after a delay. Enter and control chords submit only on a fresh press.

The kernel currently has no hub, hot-plug, USB storage or mouse driver.
The firmware handles the initial USB file reads. See the
[xHCI specification](https://cdrdv2-public.intel.com/625472/625472_xHCI_Rev1_2b.pdf)
and [HID 1.11, Appendix B](https://www.usb.org/sites/default/files/documents/hid1_11.pdf).

## Reproduce in QEMU

```sh
jihoop test --offline -O3 pci hid xhci
jihoop test --offline -O3 interactive/usb interactive/usb_serial
```

The second command requires QEMU and OVMF. Both tests boot a
read-only USB disk without i8042 or PIT. The first drives the keyboard
through a ring wrap. The second uses COM1 with only a USB mouse and
storage device connected.
