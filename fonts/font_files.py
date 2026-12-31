"""
Finds the font files on the computer, and reads which styles are in them. The format
of a style is described in __init__.py.
"""

import os
import sys
from pathlib import Path

from fontTools.ttLib import TTCollection, TTFont

# The types of font files that can be read. Collections hold several styles in one
# file.
COLLECTION_TYPES = {".ttc", ".otc"}
FONT_FILE_TYPES = {".ttf", ".otf"} | COLLECTION_TYPES


# Gets the folders where fonts are installed.
# Input:  platform (str) - the operating system, as named by sys.platform.
# Output: list[Path] - the folders. Some of them might not exist.
def get_font_folders(platform=sys.platform):
    home = Path.home()

    if platform == "win32":
        windows = Path(os.environ.get("WINDIR", "C:/Windows"))
        local = Path(os.environ.get("LOCALAPPDATA", home / "AppData/Local"))
        return [windows / "Fonts", local / "Microsoft/Windows/Fonts"]

    if platform == "darwin":
        return [
            Path("/System/Library/Fonts"),
            Path("/Library/Fonts"),
            home / "Library/Fonts",
        ]

    # Linux, and other systems like it
    return [
        Path("/usr/share/fonts"),
        Path("/usr/local/share/fonts"),
        Path(os.environ.get("XDG_DATA_HOME") or home / ".local/share") / "fonts",
        home / ".fonts",
    ]


# Finds the font files in some folders, and in the folders inside of them.
# Input:  folders (list[Path]) - the folders to search.
# Output: list[Path] - the font files.
def find_font_files(folders):
    files = []
    for folder in folders:
        # Folders that don't exist or can't be opened are skipped by os.walk
        for parent, _, names in os.walk(folder):
            files += [
                Path(parent, name)
                for name in sorted(names)
                if Path(name).suffix.lower() in FONT_FILE_TYPES
            ]
    return files


# Checks whether a font file is a collection, which can hold several styles.
# Input:  path (Path) - the file.
# Output: bool - True if it's a collection.
def is_collection(path):
    return path.suffix.lower() in COLLECTION_TYPES


# Reads the name of the family that a style belongs to.
# Input:  font (TTFont) - the opened style.
# Output: str or None - the name, or None if the style isn't meant to be chosen by
#         the user.
def read_family_name(font):
    # Mac hides its own system fonts by starting their names with a dot
    family = font["name"].getBestFamilyName()
    if not family or family.startswith("."):
        return None
    return family


# Reads what a style looks like.
# Inputs: font (TTFont) - the opened style.
#         path (Path) - the file it's in.
#         index (int) - its position in the file.
# Output: dict - the style, in the format described in __init__.py.
def read_style(font, path, index):
    # Start with the information that every font has. Numbers 4 and 6 are the
    # style's full name and its name without spaces.
    full_names = [font["name"].getDebugName(name_id) for name_id in (4, 6)]
    style = {
        "path": path,
        "names": [name for name in full_names if name],
        "index": index,
        "italic": bool(font["head"].macStyle & 2),
        "width": 5,
        "weight": 700 if font["head"].macStyle & 1 else 400,
        "weight_range": None,
    }

    # Most fonts also have a table with more details
    if "OS/2" in font:
        style["italic"] = style["italic"] or bool(font["OS/2"].fsSelection & 1)
        style["width"] = font["OS/2"].usWidthClass
        style["weight"] = font["OS/2"].usWeightClass

    # Some fonts can be any weight in a range
    if "fvar" in font:
        for axis in font["fvar"].axes:
            if axis.axisTag == "wght":
                style["weight_range"] = (int(axis.minValue), int(axis.maxValue))
    return style


# Reads all of the styles in a font file.
# Input:  path (Path) - the file.
# Output: list[tuple[str, dict]] - the family's name and the style for each one
#         that can be used. If the file is damaged, this only has the styles that
#         come before the damage.
def read_font_file(path):
    styles = []
    try:
        if is_collection(path):
            fonts = TTCollection(path, lazy=True).fonts
        else:
            fonts = [TTFont(path, lazy=True)]
        for index, font in enumerate(fonts):
            family = read_family_name(font)
            if family is not None:
                styles.append((family, read_style(font, path, index)))
            font.close()
    except Exception:
        # Damaged files can cause many kinds of errors, and one bad font
        # shouldn't stop the others from being listed
        pass
    return styles


# Groups the styles in some font files by their family.
# Input:  paths (list[Path]) - the font files.
# Output: dict[str, list[dict]] - the styles of each font family.
def read_families(paths):
    families = {}
    for path in paths:
        for family, style in read_font_file(path):
            families.setdefault(family, []).append(style)
    return families
