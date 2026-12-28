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
"""

import json
import re
from pathlib import Path

# Where the settings are saved: a folder inside of the user's own folder
SETTINGS_PATH = Path.home() / ".text_memorization_tool" / "settings.json"

# The theme and font used when no valid settings have been saved
DEFAULT_THEME = "light"
DEFAULT_FONT = "nunito"

# The sidebar's largest width, in pixels
MAX_SIDEBAR_WIDTH = 700

# The sidebar's sections that can be hidden
SIDEBAR_SECTIONS = ("sessions", "past-texts")

# What a valid color and a valid custom theme id look like
COLOR_PATTERN = re.compile(r"#[0-9a-fA-F]{6}")
CUSTOM_ID_PATTERN = re.compile(r"custom-[0-9]+")


# Checks whether a value is text that fully matches a pattern.
# Inputs: value (any) - the value to check.
#         pattern (re.Pattern) - the pattern it should match.
# Output: bool - True if the value is text that matches.
def matches(value, pattern):
    return isinstance(value, str) and pattern.fullmatch(value) is not None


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

    # True and False also count as whole numbers in Python, so check the exact type
    sidebar_width = settings.get("sidebar_width")
    if type(sidebar_width) is not int or not 0 <= sidebar_width <= MAX_SIDEBAR_WIDTH:
        sidebar_width = 0

    # Keep the hidden sections that exist
    hidden = settings.get("hidden_sections")
    if not isinstance(hidden, list):
        hidden = []
    hidden_sections = [section for section in SIDEBAR_SECTIONS if section in hidden]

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
