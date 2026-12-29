"""
Saves and loads the user's settings, so they are kept after the app closes.

The settings are stored as a dict with:
    - "theme": the name of the selected theme, as used in the page (a default
      theme like "blue", or a custom theme's "id").
    - "font": the name of the selected font, as used in the page: a default
      font like "lora", or an installed one like "installed:Arial".
    - "custom_themes": a list of the user's themes. Each one is a dict with an
      "id" (like "custom-1"), a "name" (like "Custom 1"), and its "background"
      and "main" colors (like "#e3f0fb").
    - "sidebar_width": the sidebar's width in pixels, or 0 for its smallest width.
    - "hidden_sections": a list with the names of the sidebar's sections that are
      hidden ("sessions" or "past-texts").
    - "default_rounds": the number of rounds that the home screen starts with, as
      text, or "" to start with none.
    - "default_seed": the seed that the home screen starts with, as text.
    - "random_seed": whether to use a new random seed each time.
    - "remember_zoom": whether the app opens at the zoom level used last.
    - "zoom": the zoom level used last, as a percentage.
    - "max_past_texts": how many past texts are kept.
    - "keybinds": a dict with the keybind of each action in DEFAULT_KEYBINDS. A
      keybind is text like "Ctrl+Shift+M", with the modifiers in the order Ctrl, Alt,
      Shift, and then the key's name. It's "" if the action doesn't have one.

The default seed is stored as text because the page can't store very large numbers
exactly.
"""

import json
import re
from pathlib import Path

from memorization_sets import DEFAULT_SEED

# Where the settings are saved: a folder inside of the user's own folder
SETTINGS_PATH = Path.home() / ".text_memorization_tool" / "settings.json"

# The theme and font used when no valid settings have been saved
DEFAULT_THEME = "light"
DEFAULT_FONT = "nunito"

# The sidebar's largest width, in pixels
MAX_SIDEBAR_WIDTH = 700

# The sidebar's sections that can be hidden
SIDEBAR_SECTIONS = ("sessions", "past-texts")

# The zoom levels, as percentages. These match the ones in ui/app.js.
DEFAULT_ZOOM = 100
ZOOM_LEVELS = range(50, 201, 10)

# How many past texts are kept by default, and the most that can be kept
DEFAULT_PAST_TEXTS = 5
MAX_PAST_TEXTS = 20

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

# What a valid default number of rounds and seed look like
ROUNDS_PATTERN = re.compile(r"([1-9][0-9]*)?")
SEED_PATTERN = re.compile(r"-?[0-9]+")

# What a valid color and a valid custom theme id look like
COLOR_PATTERN = re.compile(r"#[0-9a-fA-F]{6}")
CUSTOM_ID_PATTERN = re.compile(r"custom-[0-9]+")


# Checks whether a value is text that fully matches a pattern.
# Inputs: value (any) - the value to check.
#         pattern (re.Pattern) - the pattern it should match.
# Output: bool - True if the value is text that matches.
def matches(value, pattern):
    return isinstance(value, str) and pattern.fullmatch(value) is not None


# Checks whether a value is a whole number in a range. True and False also count as
# whole numbers in Python, so this checks the exact type.
# Inputs: value (any) - the value to check.
#         allowed (range) - the numbers that are allowed.
# Output: bool - True if the value is one of the numbers.
def is_number_in(value, allowed):
    return type(value) is int and value in allowed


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


# Makes sure settings are valid, since the file could be damaged or edited.
# Anything that isn't valid is left out or replaced with its default.
# Input:  settings (any) - the settings to check.
# Output: dict - valid settings, in the format described at the top.
def clean_settings(settings):
    if not isinstance(settings, dict):
        settings = {}

    theme = settings.get("theme")
    if not isinstance(theme, str):
        theme = DEFAULT_THEME

    font = settings.get("font")
    if not isinstance(font, str):
        font = DEFAULT_FONT

    sidebar_width = settings.get("sidebar_width")
    if not is_number_in(sidebar_width, range(MAX_SIDEBAR_WIDTH + 1)):
        sidebar_width = 0

    # Keep the hidden sections that exist
    hidden = settings.get("hidden_sections")
    if not isinstance(hidden, list):
        hidden = []
    hidden_sections = [section for section in SIDEBAR_SECTIONS if section in hidden]

    default_rounds = settings.get("default_rounds")
    if not matches(default_rounds, ROUNDS_PATTERN):
        default_rounds = ""

    default_seed = settings.get("default_seed")
    if not matches(default_seed, SEED_PATTERN):
        default_seed = str(DEFAULT_SEED)

    zoom = settings.get("zoom")
    if not is_number_in(zoom, ZOOM_LEVELS):
        zoom = DEFAULT_ZOOM

    max_past_texts = settings.get("max_past_texts")
    if not is_number_in(max_past_texts, range(MAX_PAST_TEXTS + 1)):
        max_past_texts = DEFAULT_PAST_TEXTS

    # Keep the custom themes that are complete, and that don't repeat an id
    saved_themes = settings.get("custom_themes")
    custom_themes = []
    used_ids = set()
    for saved in saved_themes if isinstance(saved_themes, list) else []:
        if (
            isinstance(saved, dict)
            and matches(saved.get("id"), CUSTOM_ID_PATTERN)
            and saved["id"] not in used_ids
            and isinstance(saved.get("name"), str)
            and matches(saved.get("background"), COLOR_PATTERN)
            and matches(saved.get("main"), COLOR_PATTERN)
        ):
            used_ids.add(saved["id"])
            custom_themes.append(
                {key: saved[key] for key in ("id", "name", "background", "main")}
            )

    return {
        "theme": theme,
        "font": font,
        "custom_themes": custom_themes,
        "sidebar_width": sidebar_width,
        "hidden_sections": hidden_sections,
        "default_rounds": default_rounds,
        "default_seed": default_seed,
        "random_seed": settings.get("random_seed") is True,
        "remember_zoom": settings.get("remember_zoom") is True,
        "zoom": zoom,
        "max_past_texts": max_past_texts,
        "keybinds": clean_keybinds(settings.get("keybinds")),
    }


# Loads the saved settings.
# Inputs: none.
# Output: dict - the settings, or the defaults if the file is missing or can't
#         be read.
def load_settings():
    try:
        settings = json.loads(SETTINGS_PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        settings = {}
    return clean_settings(settings)


# Saves the settings, replacing the ones saved before.
# Input:  settings (dict) - the settings to save.
# Output: bool - True if they were saved, False if the file couldn't be written.
def save_settings(settings):
    text = json.dumps(clean_settings(settings), indent=2)

    # Write to a temporary file first, so that the saved settings aren't damaged
    # if the app closes partway through
    temporary_path = SETTINGS_PATH.with_suffix(".tmp")
    try:
        SETTINGS_PATH.parent.mkdir(parents=True, exist_ok=True)
        temporary_path.write_text(text, encoding="utf-8")
        temporary_path.replace(SETTINGS_PATH)
    except OSError:
        return False
    return True
