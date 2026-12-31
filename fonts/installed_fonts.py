"""
Lists the installed fonts that can be used to write text, and picks which of their
styles to use. The format of a style is described in __init__.py.
"""

import string
import threading

from fontTools.ttLib import TTFont

from .font_files import find_font_files, get_font_folders, read_families

# The installed fonts, once they've been found: {family name: [style, ...]}. They're
# remembered because searching takes a while. The lock makes sure that they're only
# searched for once, even if two parts of the app need them at the same time.
_families = None
_families_lock = threading.Lock()


# Finds all of the installed fonts. They're only searched for the first time.
# Inputs: none.
# Output: dict[str, list[dict]] - the styles of each font family.
def get_families():
    global _families
    with _families_lock:
        if _families is None:
            _families = read_families(find_font_files(get_font_folders()))
        return _families


# Picks the style of a font that's closest to an upright, normal width, regular one.
# Input:  styles (list[dict]) - all of the font's styles.
# Output: dict - the style.
def pick_regular_style(styles):
    return min(
        styles,
        key=lambda style: (
            style["italic"],
            abs(style["width"] - 5),
            abs(style["weight"] - 400),
            style["weight_range"] is None,
        ),
    )


# Picks the style of a font that's the bold version of its regular style.
# Inputs: styles (list[dict]) - all of the font's styles.
#         regular (dict) - the font's regular style.
# Output: dict or None - the style, or None if there isn't one.
def pick_bold_style(styles, regular):
    bold_styles = [
        style
        for style in styles
        if style["italic"] == regular["italic"]
        and style["width"] == regular["width"]
        and 600 <= style["weight"] <= 800
        and not style["weight_range"]
    ]
    return min(
        bold_styles, key=lambda style: abs(style["weight"] - 700), default=None
    )


# Picks the styles needed to write regular and bold text in a font.
# Input:  styles (list[dict]) - all of the font's styles.
# Output: list[tuple[dict, str]] - each style, and the weights that it should be used
#         for (like "400" or "100 900").
def pick_styles(styles):
    regular = pick_regular_style(styles)
    if regular["weight_range"]:
        return [(regular, "{} {}".format(*regular["weight_range"]))]

    # Fonts that are always thick don't need to be made thicker
    if regular["weight"] >= 600:
        return [(regular, "100 900")]

    bold = pick_bold_style(styles, regular)
    if bold is None:
        return [(regular, "400")]
    return [(regular, "400"), (bold, "700")]


# Finds the styles needed to write text in an installed font.
# Inputs: families (dict[str, list[dict]]) - the styles of each font family.
#         name (str) - the font's name.
# Output: list[tuple[dict, str]] - the styles and weights from pick_styles, or an empty
#         list if the font isn't installed.
def find_styles(families, name):
    return pick_styles(families[name]) if name in families else []


# Checks whether a style has every letter. Fonts made of symbols don't.
# Input:  style (dict) - the style.
# Output: bool - True if it has every letter, False if not or if it's damaged.
def has_letters(style):
    try:
        with TTFont(style["path"], fontNumber=style["index"], lazy=True) as font:
            characters = font.getBestCmap() or {}
        return all(ord(letter) in characters for letter in string.ascii_letters)
    except Exception:
        return False


# Gets the names of the fonts that can be used to write text.
# Input:  families (dict[str, list[dict]]) - the styles of each font family.
# Output: list[str] - the names, in alphabetical order.
def get_font_names(families):
    names = [
        name
        for name, styles in families.items()
        if has_letters(pick_regular_style(styles))
    ]
    return sorted(names, key=str.casefold)
