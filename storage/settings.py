"""
Saves and loads the user's settings.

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
    - "remember_zoom": whether the app opens at the zoom levels used last.
    - "zoom": the zoom level used last for the whole window, as a percentage.
    - "text_zoom": the zoom level used last for only the memorization text, as a
      percentage.
    - "max_past_texts": how many past texts are kept.
    - "keybinds": the keybind of each action, in the format described in keybinds.py.

The default seed is stored as text because the page can't store very large numbers
exactly.
"""

import re

from memorization.word_removal import DEFAULT_SEED

from .json_files import read_json_or_default, write_json
from .keybinds import clean_keybinds
from .validation import clean_matching_text, clean_number, clean_text, matches

# The theme and font used when no valid settings have been saved
DEFAULT_THEME = "light"
DEFAULT_FONT = "nunito"

# The sidebar's largest width, in pixels
MAX_SIDEBAR_WIDTH = 700

# The sidebar's sections that can be hidden
SIDEBAR_SECTIONS = ("sessions", "past-texts")

# The zoom levels, as percentages. These match the ones in ui/js/zoom.js.
DEFAULT_ZOOM = 100
ZOOM_LEVELS = range(50, 201, 10)

# How many past texts are kept by default, and the most that can be kept
DEFAULT_PAST_TEXTS = 5
MAX_PAST_TEXTS = 20

# What a valid default number of rounds and seed look like
ROUNDS_PATTERN = re.compile(r"([1-9][0-9]*)?")
SEED_PATTERN = re.compile(r"-?[0-9]+")

# What a valid color and a valid custom theme id look like
COLOR_PATTERN = re.compile(r"#[0-9a-fA-F]{6}")
CUSTOM_ID_PATTERN = re.compile(r"custom-[0-9]+")

# The parts of a custom theme
THEME_KEYS = ("id", "name", "background", "main")


# Checks whether a saved custom theme is complete.
# Input:  theme (any) - the theme to check.
# Output: bool - True if it can be used.
def is_valid_theme(theme):
    return (
        isinstance(theme, dict)
        and matches(theme.get("id"), CUSTOM_ID_PATTERN)
        and isinstance(theme.get("name"), str)
        and matches(theme.get("background"), COLOR_PATTERN)
        and matches(theme.get("main"), COLOR_PATTERN)
    )


# Keeps the custom themes that are complete, and that don't repeat an id.
# Input:  saved (any) - should be a list of custom themes.
# Output: list[dict] - the themes that can be used.
def clean_custom_themes(saved):
    if not isinstance(saved, list):
        return []

    themes = []
    used_ids = set()
    for theme in saved:
        if is_valid_theme(theme) and theme["id"] not in used_ids:
            used_ids.add(theme["id"])
            themes.append({key: theme[key] for key in THEME_KEYS})
    return themes


# Keeps the names of the hidden sections that exist.
# Input:  saved (any) - should be a list with the names of the hidden sections.
# Output: list[str] - the names that can be used.
def clean_hidden_sections(saved):
    if not isinstance(saved, list):
        return []
    return [section for section in SIDEBAR_SECTIONS if section in saved]


# Makes sure settings are valid. Anything that isn't valid is left out or replaced
# with its default.
# Input:  saved (any) - the settings to check.
# Output: dict - valid settings, in the format described at the top.
def clean_settings(saved):
    if not isinstance(saved, dict):
        saved = {}

    return {
        "theme": clean_text(saved.get("theme"), DEFAULT_THEME),
        "font": clean_text(saved.get("font"), DEFAULT_FONT),
        "custom_themes": clean_custom_themes(saved.get("custom_themes")),
        "sidebar_width": clean_number(
            saved.get("sidebar_width"), range(MAX_SIDEBAR_WIDTH + 1), 0
        ),
        "hidden_sections": clean_hidden_sections(saved.get("hidden_sections")),
        "default_rounds": clean_matching_text(
            saved.get("default_rounds"), ROUNDS_PATTERN, ""
        ),
        "default_seed": clean_matching_text(
            saved.get("default_seed"), SEED_PATTERN, str(DEFAULT_SEED)
        ),
        "random_seed": saved.get("random_seed") is True,
        "remember_zoom": saved.get("remember_zoom") is True,
        "zoom": clean_number(saved.get("zoom"), ZOOM_LEVELS, DEFAULT_ZOOM),
        "text_zoom": clean_number(
            saved.get("text_zoom"), ZOOM_LEVELS, DEFAULT_ZOOM
        ),
        "max_past_texts": clean_number(
            saved.get("max_past_texts"), range(MAX_PAST_TEXTS + 1), DEFAULT_PAST_TEXTS
        ),
        "keybinds": clean_keybinds(saved.get("keybinds")),
    }


# Loads the saved settings.
# Input:  path (Path) - the file they're saved in.
# Output: dict - the settings, or the defaults if the file is missing or can't
#         be read.
def load_settings(path):
    return clean_settings(read_json_or_default(path, {}))


# Saves the settings, replacing the ones saved before.
# Inputs: path (Path) - the file to save them in.
#         settings (dict) - the settings to save.
# Outputs: none.
# Raises:  OSError if the file can't be written.
def save_settings(path, settings):
    write_json(path, clean_settings(settings))
