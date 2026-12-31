"""
Reads the contents of a font, so that a web page can use it. The styles come from
find_styles in installed_fonts.py.

Each function that starts with "read_font" returns a list with a dict for each style:
    - "data": the contents of a font file, as base64 text. Base64 is a way of writing
      any file as plain text, which is needed to send it to a page. It's None if the
      file was left out.
    - "names": the names that the system knows the style by, like "Arial Bold".
    - "weight": the weights that the style should be used for, like "400".
The list is empty if the font can't be read.
"""

import base64
import io

from fontTools import subset
from fontTools.ttLib import TTFont

from .font_files import is_collection

# Files with more bytes than this take a few seconds to send to a page
LARGE_FILE_SIZE = 5_000_000

# The parts of a font file that aren't needed to show plain letters, like colors and
# special letter combinations. They can be slow to process.
UNUSED_TABLES = [
    "GDEF", "GPOS", "GSUB", "MATH", "COLR", "CPAL", "SVG ", "sbix", "CBDT", "CBLC",
]


# Converts an opened font into the contents of a font file, and closes it.
# Input:  font (TTFont) - the opened font.
# Output: bytes - the contents of the file.
def save_to_bytes(font):
    output = io.BytesIO()
    font.save(output)
    font.close()
    return output.getvalue()


# Reads everything in a style.
# Input:  style (dict) - the style.
# Output: bytes - the contents of a font file that only has this style.
def read_whole_style(style):
    if not is_collection(style["path"]):
        return style["path"].read_bytes()
    return save_to_bytes(TTFont(style["path"], fontNumber=style["index"], lazy=True))


# Reads only some of a style's characters, which makes the result much smaller.
# Inputs: style (dict) - the style.
#         characters (str) - the characters to include.
# Output: bytes - the contents of a font file that only has these characters.
def read_style_characters(style, characters):
    options = subset.Options(hinting=False)
    options.drop_tables += UNUSED_TABLES
    subsetter = subset.Subsetter(options)
    subsetter.populate(text=characters)

    font = TTFont(style["path"], fontNumber=style["index"], lazy=True)
    subsetter.subset(font)
    return save_to_bytes(font)


# Checks whether a style's file is too large to send to a page quickly.
# Input:  style (dict) - the style.
# Output: bool - True if it's large.
def is_large(style):
    return style["path"].stat().st_size > LARGE_FILE_SIZE


# Describes a style in the format that's described at the top.
# Inputs: style (dict) - the style.
#         weight (str) - the weights that it should be used for.
#         contents (bytes or None) - the contents of its file, or None to leave them
#             out.
# Output: dict - the description.
def describe_style(style, weight, contents):
    data = None if contents is None else base64.b64encode(contents).decode()
    return {"data": data, "names": style["names"], "weight": weight}


# Reads everything in a font.
# Input:  picked_styles (list[tuple[dict, str]]) - the font's styles and weights.
# Output: list[dict] - the styles, in the format described at the top.
def read_font(picked_styles):
    try:
        return [
            describe_style(style, weight, read_whole_style(style))
            for style, weight in picked_styles
        ]
    except Exception:
        # Damaged files can cause many kinds of errors
        return []


# Reads a font, but leaves out the contents of large files. A page can try to use
# those by their names instead, which is faster.
# Input:  picked_styles (list[tuple[dict, str]]) - the font's styles and weights.
# Output: list[dict] - the styles, in the format described at the top.
def read_font_without_large_files(picked_styles):
    try:
        return [
            describe_style(
                style, weight, None if is_large(style) else read_whole_style(style)
            )
            for style, weight in picked_styles
        ]
    except Exception:
        return []


# Reads only some of a font's characters, like for showing a short sample of it.
# Inputs: picked_styles (list[tuple[dict, str]]) - the font's styles and weights.
#         characters (str) - the characters to include.
# Output: list[dict] - the styles, in the format described at the top.
def read_font_characters(picked_styles, characters):
    try:
        return [
            describe_style(style, weight, read_style_characters(style, characters))
            for style, weight in picked_styles
        ]
    except Exception:
        return []
