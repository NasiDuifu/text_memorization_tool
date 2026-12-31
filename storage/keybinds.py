"""
The keybinds that the app starts with, and what a valid keybind looks like.

Keybinds are stored as a dict with the keybind of each action in DEFAULT_KEYBINDS. A
keybind is text like "Ctrl+Shift+M", with the modifiers in the order Ctrl, Alt, Shift,
and then the key's name. It's "" if the action doesn't have one.
"""

import re

from .validation import matches

# The actions that have keybinds, and the keybinds that they start with
DEFAULT_KEYBINDS = {
    "start": "Ctrl+Enter",
    "save_session": "Ctrl+S",
    "switch_method": "Ctrl+M",
    "switch_mode": "Ctrl+Shift+M",
    "previous_round": "ArrowLeft",
    "next_round": "ArrowRight",
    "first_round": "Home",
    "last_round": "End",
    "peek": "P",
    "exit": "Ctrl+Backspace",
    "zoom_in": "Ctrl+Plus",
    "zoom_out": "Ctrl+Minus",
    "zoom_reset": "Ctrl+0",
    "sidebar": "Ctrl+B",
    "settings": "Ctrl+,",
    "ui_settings": "Ctrl+Shift+,",
}

# What a valid keybind looks like
KEYBIND_PATTERN = re.compile(r"(Ctrl\+)?(Alt\+)?(Shift\+)?[^\s+]{1,20}")


# Makes sure keybinds are valid, and that no two actions have the same one.
# Input:  saved (any) - the keybinds to check.
# Output: dict - valid keybinds for all of the actions, in the format described at the
#         top.
def clean_keybinds(saved):
    if not isinstance(saved, dict):
        saved = {}

    # Keep the ones that are valid, or that the user left blank
    keybinds = {}
    for action in DEFAULT_KEYBINDS:
        keybind = saved.get(action)
        if keybind == "":
            keybinds[action] = ""
        elif matches(keybind, KEYBIND_PATTERN) and keybind not in keybinds.values():
            keybinds[action] = keybind

    # Use the default for the rest, unless it's already used
    for action, default in DEFAULT_KEYBINDS.items():
        if action not in keybinds:
            keybinds[action] = "" if default in keybinds.values() else default
    return {action: keybinds[action] for action in DEFAULT_KEYBINDS}
