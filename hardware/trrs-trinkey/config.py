CONFIG = {
  "version": 1,
  "splitter_type": "mono",
  "active_pins": [
    "tip",
    "ring_1"
  ],
  "mode_switch_pin": "tip",
  "mode_cycle_hold": 2,
  "modes": {
    "0": {
      "tip": {
        "type": "keyboard",
        "keys": [
          "A"
        ]
      },
      "ring_1": {
        "type": "keyboard",
        "keys": [
          "B"
        ]
      }
    },
    "1": {
      "tip": {
        "type": "mouse",
        "button": "RIGHT_BUTTON"
      },
      "ring_1": {
        "type": "mouse",
        "button": "MIDDLE_BUTTON"
      },
      "pointer": {
        "right": 600,
        "down": 420
      }
    }
  }
}
