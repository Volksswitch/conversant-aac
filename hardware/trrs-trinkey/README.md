# TRRS Trinkey: Switch Control and Conversant from the same two switches

These two files replace the ones on the board. With them, two switches work an iPad's
Switch Control in one mode and Conversant's own scanning in the other, with Switch Control
left on the whole time. A two-second hold of Select changes modes.

| Light | Mode | Select sends | Move sends |
|---|---|---|---|
| Blue | Switch Control | A | B |
| Green | Conversant | right click | middle click |

## What's different from the configurator's version

- **A hold that changes mode sends nothing.** Select now acts when you let go of it, and
  only after a short press. So the hold doesn't also choose something in the mode you're
  leaving.
- **The first time it turns green, the board moves the pointer.** The iPad puts the
  pointer in the top-left corner, where a click opens Notification Center. The board
  moves it from there to about the middle of the screen, so its clicks land on
  Conversant, and presses nothing while it moves. After that the pointer stays where it
  is, because nothing else moves it. If it ever ends up somewhere else, unplug the board
  and plug it back in.
- **Conversant mode never sends a left click.** A right or middle click can't press a
  button by accident, even if Conversant's switch access is off.

## Putting them on the board

1. Plug the board into your computer. A drive called CIRCUITPY appears.
2. Copy the `code.py` and `config.py` already on CIRCUITPY to a folder on your computer,
   so you can put them back.
3. Copy this folder's `code.py` and `config.py` onto CIRCUITPY, replacing the old ones.
   The board restarts and the light turns blue.
4. Don't make a new config.py in the web configurator after this. It doesn't know about
   the pointer lines and would leave them out. Make changes in this config.py with
   Notepad instead.

## Setting up the iPad

- **Switch Control:** the same as for the test plan. A is "Select Item", B is "Move to
  Next Item", manual scanning, Long Press off.
- **Conversant, Settings > Switch Access:** "Use switches" and "Mouse buttons also act as
  switches" checked, two switches. Switch 1 is the middle button (you already set this)
  and switch 2 the right button.

## Trying it

1. Plug the board into the iPad. The light is blue. Use Switch Control to open Conversant.
2. Hold Select for two seconds. The light turns green and the pointer moves for about two
   seconds. Don't press anything until it stops.
3. Look where the pointer stopped. It fades after a moment, so look right away.
4. Press Move: Conversant's highlight should move. Press Select: it should choose.
5. Hold Select for two seconds: the light turns blue and Switch Control has the switches
   again.

## If the pointer doesn't stop near the middle

In `config.py`, mode "1" has these lines:

```
"pointer": {
  "right": 600,
  "down": 420
}
```

They're the board's own steps, not screen points, so the right numbers have to be found
by trying. If the pointer stops short, make them bigger. If it ends up at the right or
bottom edge, make them smaller. Save the file on CIRCUITPY and the board restarts in blue.
It doesn't need to be exact. Anywhere over Conversant works.

`check.py` runs the board code on a computer, with stand-in hardware, and checks what it sends (`python check.py`).
