"""
Finds the fonts that are installed on the computer, and reads their files so that
the page can use them. Works on Windows, Mac, and Linux.

A font family (like "Arial") usually has a separate file for each of its styles,
like regular, bold, and italic. Each style is described by a dict with:
    - "path": the file it's in.
    - "names": the names that the system knows it by, like "Arial Bold".
    - "index": its position in the file, since ".ttc" files hold several styles.
    - "italic": whether it's slanted.
    - "width": how wide it is, from 1 (narrow) to 9 (wide). 5 is normal.
    - "weight": how thick it is. 400 is regular and 700 is bold.
    - "weight_range": the thinnest and thickest weights, if the style can be any
      weight in between. Otherwise, None.
"""

import base64
import io
import logging
import os
import string
import sys
import threading
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTCollection, TTFont

# The types of font files that the page can show
FONT_FILE_TYPES = {".ttf", ".otf", ".ttc", ".otc"}

# The characters in a font card's alphabet
ALPHABET = string.ascii_letters

# Files with more bytes than this take a few seconds to send to the page
LARGE_FILE_SIZE = 5_000_000

# The parts of a font file that aren't needed to show the alphabet
PREVIEW_UNUSED_TABLES = [
    "GDEF", "GPOS", "GSUB", "MATH", "COLR", "CPAL", "SVG ", "sbix", "CBDT", "CBLC",
]

# The installed fonts, once they've been found: {family name: [style, ...]}. The
# lock makes sure that they're only searched for once.
_families = None
_families_lock = threading.Lock()

# fontTools logs messages about small problems in fonts, which can be ignored
logging.getLogger("fontTools").setLevel(logging.CRITICAL)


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


# Reads what a style's family is, and what it looks like.
# Inputs: font (TTFont) - the opened style.
#         path (Path) - the file it's in.
#         index (int) - its position in the file.
# Output: tuple[str, dict] or None - the family's name and the style, or None if
#         it's not meant to be chosen by the user.
def read_style(font, path, index):
    # Mac hides its own system fonts by starting their names with a dot
    family = font["name"].getBestFamilyName()
    if not family or family.startswith("."):
        return None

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
    if "OS/2" in font:
        style["italic"] = style["italic"] or bool(font["OS/2"].fsSelection & 1)
        style["width"] = font["OS/2"].usWidthClass
        style["weight"] = font["OS/2"].usWeightClass
    if "fvar" in font:
        for axis in font["fvar"].axes:
            if axis.axisTag == "wght":
                style["weight_range"] = (int(axis.minValue), int(axis.maxValue))
    return family, style


# Reads all of the styles in a font file.
# Input:  path (Path) - the file.
# Output: list[tuple[str, dict]] - the family's name and the style for each one
#         that can be used. Empty if the file is damaged.
def read_font_file(path):
    styles = []
    try:
        if path.suffix.lower() in (".ttc", ".otc"):
            fonts = TTCollection(path, lazy=True).fonts
        else:
            fonts = [TTFont(path, lazy=True)]
        for index, font in enumerate(fonts):
            style = read_style(font, path, index)
            if style is not None:
                styles.append(style)
            font.close()
    except Exception:
        # Damaged files can cause many kinds of errors, and one bad font
        # shouldn't stop the others from being listed
        pass
    return styles


# Finds all of the installed fonts. They're only searched for the first time.
# Inputs: none.
# Output: dict[str, list[dict]] - the styles of each font family.
def get_families():
    global _families
    with _families_lock:
        if _families is None:
            families = {}
            for path in find_font_files(get_font_folders()):
                for family, style in read_font_file(path):
                    families.setdefault(family, []).append(style)
            _families = families
        return _families


# Picks the styles of a font that the app needs: regular, and bold if there is one.
# Input:  styles (list[dict]) - all of the font's styles.
# Output: list[tuple[dict, str]] - each style, and the weights that the page should
#         use it for (like "400" or "100 900").
def pick_styles(styles):
    # Use the style that's closest to an upright, normal width, regular one
    regular = min(
        styles,
        key=lambda style: (
            style["italic"],
            abs(style["width"] - 5),
            abs(style["weight"] - 400),
            style["weight_range"] is None,
        ),
    )
    if regular["weight_range"]:
        return [(regular, "{} {}".format(*regular["weight_range"]))]

    # Fonts that are always thick don't need to be made thicker
    if regular["weight"] >= 600:
        return [(regular, "100 900")]

    bold_styles = [
        style
        for style in styles
        if style["italic"] == regular["italic"]
        and style["width"] == regular["width"]
        and 600 <= style["weight"] <= 800
        and not style["weight_range"]
    ]
    if not bold_styles:
        return [(regular, "400")]
    bold = min(bold_styles, key=lambda style: abs(style["weight"] - 700))
    return [(regular, "400"), (bold, "700")]


# Checks whether a style has every letter. Fonts made of symbols don't.
# Input:  style (dict) - the style.
# Output: bool - True if it has every letter, False if not or if it's damaged.
def has_letters(style):
    try:
        with TTFont(style["path"], fontNumber=style["index"], lazy=True) as font:
            characters = font.getBestCmap() or {}
        return all(ord(letter) in characters for letter in ALPHABET)
    except Exception:
        return False


# Gets the names of the installed fonts that can be used to write text.
# Inputs: none.
# Output: list[str] - the names, in alphabetical order.
def get_font_names():
    names = [
        name
        for name, styles in get_families().items()
        if has_letters(pick_styles(styles)[0][0])
    ]
    return sorted(names, key=str.casefold)


# Reads a style's file.
# Inputs: style (dict) - the style.
#         characters (str or None) - the only characters to include, which makes
#             the result much smaller, or None to include everything.
# Output: bytes - the contents of a font file that only has this style.
def read_style_file(style, characters=None):
    is_collection = style["path"].suffix.lower() in (".ttc", ".otc")
    if characters is None and not is_collection:
        return style["path"].read_bytes()

    font = TTFont(style["path"], fontNumber=style["index"], lazy=True)
    if characters is not None:
        # Leave out the parts that the alphabet doesn't need, like colors and
        # special letter combinations. They can be slow to process.
        options = subset.Options(hinting=False)
        options.drop_tables += PREVIEW_UNUSED_TABLES
        subsetter = subset.Subsetter(options)
        subsetter.populate(text=characters)
        subsetter.subset(font)

    output = io.BytesIO()
    font.save(output)
    font.close()
    return output.getvalue()


# Reads an installed font, so that the page can use it.
# Inputs: name (str) - the font's name.
#         preview (bool) - whether to only include the characters needed to show
#             the font's name and the alphabet.
#         skip_large (bool) - whether to leave out the "data" of large files, so
#             that the page can try to use them by name instead.
# Output: list[dict] - the font's regular and bold styles. Each one has its "data"
#         (the file, as base64 text, or None if skipped), its "names" (like "Arial Bold"), and its
#         "weight" (like "400"). Empty if the font isn't installed, or can't be
#         read.
def read_font(name, preview, skip_large=False):
    styles = get_families().get(name)
    if not styles:
        return []

    characters = ALPHABET + name + " " if preview else None
    files = []
    try:
        for style, weight in pick_styles(styles):
            data = None
            if not (skip_large and style["path"].stat().st_size > LARGE_FILE_SIZE):
                data = base64.b64encode(read_style_file(style, characters)).decode()
            files.append({"data": data, "names": style["names"], "weight": weight})
    except Exception:
        return []
    return files
