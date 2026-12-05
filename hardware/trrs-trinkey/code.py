# TRRS Trinkey switch interface, changed for using Conversant beside Apple Switch Control.
#
# Based on code.py from https://github.com/loretod/TRRS-Configurator (CC0, commit 3012b80,
# November 13 2026). Three changes, all for an iPad running Switch Control:
#
# 1. THE MODE SWITCH SENDS ITS ACTION WHEN IT IS LET GO, AND ONLY AFTER A SHORT PRESS.
#    The original sent it the moment the switch went down, so a long hold to change mode
#    also pressed Select in the mode being left. Now a hold that changes mode sends nothing.
#    Cost: that one switch can no longer be held down as a key or button (the other
#    switches still can, which is what Conversant's "hold to race" needs).
#
# 2. A MODE CAN PARK THE POINTER. Give a mode a "pointer" entry in config.py and, on
#    entering that mode, the board pushes the pointer into the top-left corner and then
#    moves it right and down a set distance. A mouse click goes to whatever is under the
#    pointer, and the board cannot see the screen, so this is how its clicks land on
#    Conversant. The iPad puts the pointer in the top-left corner, over the status bar,
#    whenever the board is plugged in, and a click there opens Notification Center.
#    No button is pressed while the pointer moves.
#
# 3. THE ORIGINAL NEVER SUPPRESSED THE MODE SWITCH'S RELEASE: the "was cycled" flag was
#    cleared before the release was handled. Harmless there (nothing fired on release),
#    but change 1 depends on it, so the flag now lives until the release is handled.
#
# Use RIGHT_BUTTON and MIDDLE_BUTTON for Conversant, never LEFT_BUTTON. While Conversant's
# switch access is on, it stops every mouse click, so even a left click only moves or
# chooses in the scan. But if switch access is off, or the pointer is not over Conversant,
# a left click is an ordinary tap and can press whatever is under it. A right or middle
# click never presses a button.

import board
import digitalio
import neopixel
import time
import usb_hid
from adafruit_hid.keyboard import Keyboard
from adafruit_hid.keycode import Keycode
from adafruit_hid.consumer_control import ConsumerControl
from adafruit_hid.consumer_control_code import ConsumerControlCode
from adafruit_hid.mouse import Mouse

# === Load config ===
try:
    import config
    cfg = config.CONFIG
    raw_config = cfg.get("modes", {})
    active_pins = cfg.get("active_pins", ["sleeve", "ring_1", "ring_2"])
    mode_switch_pin = cfg.get("mode_switch_pin", active_pins[0])
    MODE_CYCLE_HOLD = cfg.get("mode_cycle_hold", 1.0)
    splitter_type = cfg.get("splitter_type", "trrs")
except (ImportError, AttributeError):
    raw_config = {
        "0": {
            "sleeve": {"type": "keyboard", "keys": ["ENTER"]},
            "ring_1": {"type": "keyboard", "keys": ["TAB"]},
            "ring_2": {"type": "keyboard", "keys": ["SPACE"]},
        },
        "1": {
            "sleeve": {"type": "consumer", "code": "PLAY_PAUSE"},
            "ring_1": {"type": "consumer", "code": "SCAN_NEXT_TRACK"},
            "ring_2": {"type": "consumer", "code": "SCAN_PREVIOUS_TRACK"},
        },
        "2": {
            "sleeve": {"type": "mouse", "button": "RIGHT_BUTTON"},
            "ring_1": {"type": "mouse", "button": "MIDDLE_BUTTON"},
            "ring_2": {"type": "none"},
        },
    }
    active_pins = ["sleeve", "ring_1", "ring_2"]
    mode_switch_pin = "sleeve"
    MODE_CYCLE_HOLD = 1.0
    splitter_type = "trrs"

# === Pin setup depends on splitter type ===
#
# trrs / headset: TIP = output low (ground), RING_1/RING_2/SLEEVE = inputs
# mono:           TIP = input (Switch 1), RING_1 = input (Switch 2),
#                 RING_2 and SLEEVE = output low (grounds)
#
tip = digitalio.DigitalInOut(board.TIP)

if splitter_type == "mono":
    # Mono (stereo -> 2x mono) Y-splitter that terminates in a 3-conductor
    # TRS (stereo) plug: Tip, Ring, Sleeve. The two switch jacks map to:
    #   white (or black) jack -> Tip   -> board.TIP    (Switch 1)
    #   red jack              -> Ring  -> board.RING_1 (Switch 2)
    #   both sleeves -> Sleeve -> ground
    # TIP is always the mode switch.
    active_pins = ["tip", "ring_1"]
    mode_switch_pin = "tip"
    tip.direction = digitalio.Direction.INPUT
    tip.pull = digitalio.Pull.UP
    _ring2_gnd = digitalio.DigitalInOut(board.RING_2)
    _ring2_gnd.direction = digitalio.Direction.OUTPUT
    _ring2_gnd.value = False
    _sleeve_gnd = digitalio.DigitalInOut(board.SLEEVE)
    _sleeve_gnd.direction = digitalio.Direction.OUTPUT
    _sleeve_gnd.value = False
else:
    # TIP is ground reference for all switches
    tip.direction = digitalio.Direction.OUTPUT
    tip.value = False

PIN_MAP = {
    "sleeve": board.SLEEVE,
    "ring_1": board.RING_1,
    "ring_2": board.RING_2,
}

# === LED colors per mode ===
MODE_COLORS = [
    (0, 0, 255),    # Blue
    (0, 255, 0),    # Green
    (255, 0, 255),  # Magenta
    (255, 200, 0),  # Yellow
]

# === HID Hardware init ===
pixel = neopixel.NeoPixel(board.NEOPIXEL, 1, brightness=0.1)
kbd = Keyboard(usb_hid.devices)
cc = ConsumerControl(usb_hid.devices)
mouse = Mouse(usb_hid.devices)

inputs = {}
for pin_name in active_pins:
    if pin_name == "tip":
        inputs["tip"] = tip
    elif pin_name in PIN_MAP:
        p = digitalio.DigitalInOut(PIN_MAP[pin_name])
        p.direction = digitalio.Direction.INPUT
        p.pull = digitalio.Pull.UP
        inputs[pin_name] = p

num_modes = len(raw_config)

# How long a short press of the mode switch holds its key or button down. Sent all at
# once on release, so the iPad sees an ordinary press.
TAP_HOLD = 0.05


def mode_entry(m):
    return raw_config.get(str(m), {})


# === HID actions ===
def press_action(action):
    t = action.get("type")
    if t == "keyboard":
        codes = [getattr(Keycode, k, None) for k in action.get("keys", [])]
        codes = [c for c in codes if c is not None]
        if codes:
            kbd.press(*codes)
    elif t == "consumer":
        code = getattr(ConsumerControlCode, action.get("code", ""), None)
        if code:
            cc.send(code)
    elif t == "mouse":
        btn_map = {
            "LEFT_BUTTON":   Mouse.LEFT_BUTTON,
            "RIGHT_BUTTON":  Mouse.RIGHT_BUTTON,
            "MIDDLE_BUTTON": Mouse.MIDDLE_BUTTON,
        }
        btn = btn_map.get(action.get("button", ""))
        if btn is not None:   # an unknown name presses nothing, never the left button
            mouse.press(btn)


def release_all():
    kbd.release_all()
    mouse.release_all()


def tap_action(action):
    """Press and let go at once: the mode switch's action, sent after a short press."""
    if not action or action.get("type") in (None, "none"):
        return
    press_action(action)
    time.sleep(TAP_HOLD)
    release_all()


# === Parking the pointer ===
# A mode's "pointer" entry in config.py, for example
#     "pointer": {"right": 600, "down": 420}
# The distances are in the board's own steps, not screen points; the iPad decides how far
# a step goes, so they are found by trying (see README.md). Small, evenly paced steps keep
# the iPad from speeding the pointer up, which would make the distance vary.
PUSH_TOTAL = 3000     # far enough to reach the corner from anywhere on an iPad screen
PUSH_STEP = 20
MOVE_STEP = 4
STEP_PAUSE = 0.008    # seconds between steps


def park_pointer(spec):
    release_all()     # no button is down while the pointer moves
    pushed = 0
    while pushed < PUSH_TOTAL:
        mouse.move(x=-PUSH_STEP, y=-PUSH_STEP)
        pushed += PUSH_STEP
        time.sleep(STEP_PAUSE)
    right = max(0, int(spec.get("right", 0)))
    down = max(0, int(spec.get("down", 0)))
    while right > 0 or down > 0:
        dx = min(MOVE_STEP, right)
        dy = min(MOVE_STEP, down)
        mouse.move(x=dx, y=dy)
        right -= dx
        down -= dy
        time.sleep(STEP_PAUSE)


def enter_mode(m):
    pixel.fill(MODE_COLORS[m % len(MODE_COLORS)])
    spec = mode_entry(m).get("pointer")
    if spec:
        park_pointer(spec)


# === Main State & Loop ===
mode = 0
pixel.fill(MODE_COLORS[mode % len(MODE_COLORS)])

mode_pin_held_since = None
mode_pin_was_cycled = False   # this press of the mode switch changed mode: send nothing

# === Startup settling ===
time.sleep(0.2)
if mode_switch_pin in inputs:
    while not inputs[mode_switch_pin].value:
        time.sleep(0.05)
pin_states = {name: not pin.value for name, pin in inputs.items()}

# The starting mode may park the pointer too.
enter_mode(mode)

while True:
    current_states = {name: not pin.value for name, pin in inputs.items()}

    # === Multi-pin suppression (unchanged) ===
    newly_pressed = [name for name, v in current_states.items()
                     if v and not pin_states[name]]
    if len(newly_pressed) > 1:
        for name in current_states:
            if name != mode_switch_pin:
                current_states[name] = False

    # === Mode switch hold ===
    if mode_switch_pin in current_states and current_states[mode_switch_pin]:
        if mode_pin_held_since is None:
            mode_pin_held_since = time.monotonic()
            mode_pin_was_cycled = False
        elif not mode_pin_was_cycled and (time.monotonic() - mode_pin_held_since >= MODE_CYCLE_HOLD):
            mode = (mode + 1) % num_modes
            mode_pin_was_cycled = True
            release_all()
            enter_mode(mode)

    # === Each switch ===
    for pin_name, is_pressed in current_states.items():
        if is_pressed == pin_states[pin_name]:
            continue
        pin_states[pin_name] = is_pressed
        action = mode_entry(mode).get(pin_name, {})

        if pin_name == mode_switch_pin:
            # Nothing on the way down; on the way up, the action only if no mode change.
            if not is_pressed:
                if not mode_pin_was_cycled:
                    tap_action(action)
                mode_pin_held_since = None
                mode_pin_was_cycled = False
            continue

        # Any other switch: held while the switch is held, as before.
        if is_pressed:
            if action and action.get("type") not in (None, "none"):
                press_action(action)
        else:
            release_all()

    time.sleep(0.01)
