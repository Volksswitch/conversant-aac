"""Run the board's code.py on this computer with stand-in hardware and a fake clock.

Each scenario lists switch presses as (pin, down_at, up_at) in seconds and checks what
the board sends.
"""
import sys, types

import os
HERE = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.abspath(__file__))


class Stop(Exception):
    pass


def run(presses, until, config_src=None):
    clock = {'t': 0.0}
    log = []

    def now():
        return clock['t']

    def sleep(s):
        clock['t'] += s
        if clock['t'] > until:
            raise Stop()

    # --- fake modules ---
    board = types.ModuleType('board')
    for n in ('TIP', 'RING_1', 'RING_2', 'SLEEVE', 'NEOPIXEL'):
        setattr(board, n, n)

    digitalio = types.ModuleType('digitalio')

    class Direction:
        INPUT = 'in'
        OUTPUT = 'out'

    class Pull:
        UP = 'up'

    pinname = {'TIP': 'tip', 'RING_1': 'ring_1', 'RING_2': 'ring_2', 'SLEEVE': 'sleeve'}

    class DigitalInOut:
        def __init__(self, pin):
            self.name = pinname[pin]
            self.direction = None
            self.pull = None
            self._out = None

        @property
        def value(self):
            if self.direction == 'out':
                return self._out
            t = now()
            for pin, down, up in presses:
                if pin == self.name and down <= t < up:
                    return False   # pressed pulls low
            return True

        @value.setter
        def value(self, v):
            self._out = v

    digitalio.DigitalInOut = DigitalInOut
    digitalio.Direction = Direction
    digitalio.Pull = Pull

    neopixel = types.ModuleType('neopixel')

    class NeoPixel:
        def __init__(self, *a, **k):
            pass

        def fill(self, c):
            log.append((round(now(), 2), 'light', c))

    neopixel.NeoPixel = NeoPixel

    usb_hid = types.ModuleType('usb_hid')
    usb_hid.devices = []

    hid = types.ModuleType('adafruit_hid')
    kb = types.ModuleType('adafruit_hid.keyboard')
    kc = types.ModuleType('adafruit_hid.keycode')
    ccm = types.ModuleType('adafruit_hid.consumer_control')
    ccc = types.ModuleType('adafruit_hid.consumer_control_code')
    ms = types.ModuleType('adafruit_hid.mouse')

    class Keycode:
        A = 'A'
        B = 'B'
        ONE = 'ONE'
        TWO = 'TWO'

    class Keyboard:
        def __init__(self, d):
            self.down = set()

        def press(self, *c):
            for x in c:
                self.down.add(x)
            log.append((round(now(), 2), 'key down', c))

        def release_all(self):
            if self.down:
                log.append((round(now(), 2), 'key up', tuple(sorted(self.down))))
            self.down.clear()

    class ConsumerControl:
        def __init__(self, d):
            pass

        def send(self, c):
            log.append((round(now(), 2), 'consumer', c))

    class ConsumerControlCode:
        PLAY_PAUSE = 'PLAY_PAUSE'

    class Mouse:
        LEFT_BUTTON = 'LEFT'
        RIGHT_BUTTON = 'RIGHT'
        MIDDLE_BUTTON = 'MIDDLE'

        def __init__(self, d):
            self.down = set()
            self.x = 0
            self.y = 0
            self.moves = 0
            self.biggest = 0

        def press(self, b):
            self.down.add(b)
            log.append((round(now(), 2), 'mouse down', b))

        def release_all(self):
            if self.down:
                log.append((round(now(), 2), 'mouse up', tuple(sorted(self.down))))
            self.down.clear()

        def move(self, x=0, y=0, wheel=0):
            assert -127 <= x <= 127 and -127 <= y <= 127
            if self.down:
                log.append((round(now(), 2), 'MOVED WITH A BUTTON DOWN', tuple(self.down)))
            self.x += x
            self.y += y
            self.moves += 1
            self.biggest = max(self.biggest, abs(x), abs(y))

    kb.Keyboard = Keyboard
    kc.Keycode = Keycode
    ccm.ConsumerControl = ConsumerControl
    ccc.ConsumerControlCode = ConsumerControlCode
    ms.Mouse = Mouse

    fake_time = types.ModuleType('time')
    fake_time.monotonic = now
    fake_time.sleep = sleep

    mods = {'board': board, 'digitalio': digitalio, 'neopixel': neopixel, 'usb_hid': usb_hid,
            'adafruit_hid': hid, 'adafruit_hid.keyboard': kb, 'adafruit_hid.keycode': kc,
            'adafruit_hid.consumer_control': ccm,
            'adafruit_hid.consumer_control_code': ccc, 'adafruit_hid.mouse': ms,
            'time': fake_time}
    if config_src is None:
        config_src = open(HERE + '/config.py', encoding='utf-8').read()
    cfg = types.ModuleType('config')
    exec(config_src, cfg.__dict__)
    mods['config'] = cfg

    saved = {k: sys.modules.get(k) for k in mods}
    sys.modules.update(mods)
    g = {'__name__': '__main__'}
    try:
        exec(compile(open(HERE + '/code.py', encoding='utf-8').read(), 'code.py', 'exec'), g)
    except Stop:
        pass
    finally:
        for k, v in saved.items():
            if v is None:
                sys.modules.pop(k, None)
            else:
                sys.modules[k] = v
    return log, g.get('mouse')


fails = 0


def check(ok, what):
    global fails
    print(('PASS ' if ok else 'FAIL ') + what)
    if not ok:
        fails += 1


def kinds(log):
    return [(e[1], e[2]) for e in log if e[1] != 'light']


# 1. Short press of Select in Switch Control mode: A, sent on release.
log, m = run([('tip', 1.0, 1.15)], 2.0)
k = kinds(log)
check(k == [('key down', ('A',)), ('key up', ('A',))], 'short Select sends A once')
down_at = [e[0] for e in log if e[1] == 'key down']
check(down_at and down_at[0] >= 1.15, 'A is sent when Select is let go, not when pressed')

# 2. Move held in Switch Control mode: B held for as long as the switch.
log, m = run([('ring_1', 1.0, 1.8)], 2.5)
k = kinds(log)
check(k == [('key down', ('B',)), ('key up', ('B',))], 'Move sends B')
t = [e[0] for e in log if e[1].startswith('key')]
check(t[0] < 1.05 and t[1] >= 1.8, 'B goes down with the switch and up with it')

# 3. Long hold of Select: changes mode, sends no key and no click, parks the pointer.
log, m = run([('tip', 1.0, 3.5)], 8.0)
k = kinds(log)
check(not any(x[0] in ('key down', 'mouse down', 'consumer') for x in k), 'a long hold sends nothing')
lights = [e[2] for e in log if e[1] == 'light']
check(lights[-1] == (0, 255, 0), 'a long hold turns the light green (Conversant mode)')
check(not any(e[1] == 'MOVED WITH A BUTTON DOWN' for e in log), 'no button is down while the pointer moves')
check(m.x == 600 and m.y == 420, 'pointer moved 600 right and 420 down, and never pushed up or left')
check(m.biggest <= 4, 'the pointer moves in small steps')

# 4. In Conversant mode: Select gives a right click, Move holds the middle button.
log, m = run([('tip', 1.0, 3.5), ('tip', 9.0, 9.1), ('ring_1', 10.0, 11.0)], 12.0)
k = kinds(log)
check(('mouse down', 'RIGHT') in k and ('mouse up', ('RIGHT',)) in k, 'Select gives a right click')
check(('mouse down', 'MIDDLE') in k, 'Move gives a middle click')
mid = [e[0] for e in log if e[1] == 'mouse down' and e[2] == 'MIDDLE']
up = [e[0] for e in log if e[1] == 'mouse up' and e[2] == ('MIDDLE',)]
check(mid and up and mid[0] < 10.05 and up[0] >= 11.0, 'the middle button stays down while Move is held (for racing)')
check(not any(x == ('mouse down', 'LEFT') for x in k), 'never a left click')

# 5. A second long hold goes back to Switch Control mode, still sending nothing.
log, m = run([('tip', 1.0, 3.5), ('tip', 9.0, 11.5), ('tip', 13.0, 13.1)], 14.0)
k = kinds(log)
lights = [e[2] for e in log if e[1] == 'light']
check(lights[-1] == (0, 0, 255), 'a second long hold turns the light blue again')
check(k == [('key down', ('A',)), ('key up', ('A',))], 'only the final short press sends anything (A)')

# 5b. Entering Conversant mode a second time leaves the pointer where it is.
log, m = run([('tip', 1.0, 3.5), ('tip', 9.0, 11.5), ('tip', 13.0, 15.5)], 20.0)
lights = [e[2] for e in log if e[1] == 'light']
check(lights[-1] == (0, 255, 0) and m.x == 600 and m.y == 420, 'the pointer moves only the first time Conversant mode is entered')

# 6. A press released just before the hold time is an ordinary press.
log, m = run([('tip', 1.0, 2.9)], 4.0)
k = kinds(log)
check(k == [('key down', ('A',)), ('key up', ('A',))], 'a 1.9-second press still sends A and changes nothing')

# 7. An unknown or missing button name presses nothing.
src = open(HERE + '/config.py', encoding='utf-8').read().replace('"MIDDLE_BUTTON"', '"WHEEL"')
log, m = run([('tip', 1.0, 3.5), ('ring_1', 9.0, 9.2)], 10.0, src)
check(not any(e[1] == 'mouse down' for e in log), 'a misspelled button name sends no click at all')

print('failures:', fails)
sys.exit(1 if fails else 0)
