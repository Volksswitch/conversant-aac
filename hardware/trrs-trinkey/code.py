# TRRS Trinkey switch interface, changed for using Conversant beside Apple Switch Control.
# Based on code.py from https://github.com/loretod/TRRS-Configurator (CC0, commit 3012b80).
#
# Changes, for an iPad running Switch Control:
# 1. The mode switch acts when let go, and only after a short press, so a long hold that
#    changes mode sends nothing. (The original sent it the moment the switch went down.)
# 2. A mode with a "pointer" entry in config.py moves the pointer right and down the
#    first time it is entered after power-on. The iPad puts the pointer in the top-left
#    corner, where a click opens Notification Center; the board cannot see the screen.
#    No button is down while it moves.
# 3. An unknown mouse button name presses nothing (the original fell back to LEFT).
# 4. Media-key ("consumer") actions are left out, to save memory.
# Use RIGHT_BUTTON and MIDDLE_BUTTON for Conversant: a right or middle click never presses
# a button by accident, even with Conversant's switch access off.
#
# KEEP THIS FILE SMALL. The board (SAMD21) has about 32 KB of memory and compiles this file
# when it starts; the first version, 270 lines with a built-in fallback config, failed
# with "MemoryError: memory allocation failed" (December 5 2026). There is no fallback:
# config.py must be on the board. check.py runs this file on a computer.

import board
import digitalio
import neopixel
import time
import usb_hid
from adafruit_hid.keyboard import Keyboard
from adafruit_hid.keycode import Keycode
from adafruit_hid.mouse import Mouse
import config

cfg = config.CONFIG
modes = cfg["modes"]
pins = cfg.get("active_pins", ["sleeve", "ring_1", "ring_2"])
ms_pin = cfg.get("mode_switch_pin", pins[0])
HOLD = cfg.get("mode_cycle_hold", 1.0)

tip = digitalio.DigitalInOut(board.TIP)
if cfg.get("splitter_type", "trrs") == "mono":
    # Two-jack splitter: tip jack = Switch 1 and the mode switch, red jack = Switch 2.
    pins = ["tip", "ring_1"]
    ms_pin = "tip"
    tip.direction = digitalio.Direction.INPUT
    tip.pull = digitalio.Pull.UP
    for g in (board.RING_2, board.SLEEVE):
        o = digitalio.DigitalInOut(g)
        o.direction = digitalio.Direction.OUTPUT
        o.value = False
else:
    tip.direction = digitalio.Direction.OUTPUT
    tip.value = False

BOARD_PINS = {"sleeve": board.SLEEVE, "ring_1": board.RING_1, "ring_2": board.RING_2}
COLORS = ((0, 0, 255), (0, 255, 0), (255, 0, 255), (255, 200, 0))

pixel = neopixel.NeoPixel(board.NEOPIXEL, 1, brightness=0.1)
kbd = Keyboard(usb_hid.devices)
mouse = Mouse(usb_hid.devices)

inputs = {}
for name in pins:
    if name == "tip":
        inputs[name] = tip
    elif name in BOARD_PINS:
        p = digitalio.DigitalInOut(BOARD_PINS[name])
        p.direction = digitalio.Direction.INPUT
        p.pull = digitalio.Pull.UP
        inputs[name] = p


def release():
    kbd.release_all()
    mouse.release_all()


def press(a):
    t = a.get("type")
    if t == "keyboard":
        codes = [getattr(Keycode, k) for k in a.get("keys", []) if hasattr(Keycode, k)]
        if codes:
            kbd.press(*codes)
    elif t == "mouse":
        b = a.get("button", "")
        if b in ("LEFT_BUTTON", "RIGHT_BUTTON", "MIDDLE_BUTTON"):
            mouse.press(getattr(Mouse, b))


moved = False


def enter(m):
    global moved
    pixel.fill(COLORS[m % 4])
    spec = modes.get(str(m), {}).get("pointer")
    if not spec or moved:
        return
    # Moved once per power-on. The iPad starts the pointer in the top-left corner, and
    # nothing else moves it, so after that it stays where it was put. No push into the
    # corner: pushing the pointer up there opened Notification Center (December 5 2026).
    moved = True
    release()
    r = int(spec.get("right", 0))
    d = int(spec.get("down", 0))
    while r > 0 or d > 0:               # small, even steps, so the iPad doesn't speed it up
        x = min(4, max(r, 0))
        y = min(4, max(d, 0))
        mouse.move(x=x, y=y)
        r -= x
        d -= y
        time.sleep(0.008)


mode = 0
pixel.fill(COLORS[0])
time.sleep(0.2)
while ms_pin in inputs and not inputs[ms_pin].value:
    time.sleep(0.05)
state = {n: not p.value for n, p in inputs.items()}
enter(mode)
held_since = None
cycled = False

while True:
    now = {n: not p.value for n, p in inputs.items()}
    if len([n for n in now if now[n] and not state[n]]) > 1:
        for n in now:
            if n != ms_pin:
                now[n] = False

    if now.get(ms_pin):
        if held_since is None:
            held_since = time.monotonic()
            cycled = False
        elif not cycled and time.monotonic() - held_since >= HOLD:
            mode = (mode + 1) % len(modes)
            cycled = True
            release()
            enter(mode)

    for n in now:
        if now[n] == state[n]:
            continue
        state[n] = now[n]
        a = modes.get(str(mode), {}).get(n, {})
        if n == ms_pin:
            if not now[n]:
                if not cycled and a.get("type", "none") != "none":
                    press(a)
                    time.sleep(0.05)
                    release()
                held_since = None
                cycled = False
        elif now[n]:
            press(a)
        else:
            release()

    time.sleep(0.01)
