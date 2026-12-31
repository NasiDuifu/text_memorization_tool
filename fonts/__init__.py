"""
Finds the fonts that are installed on the computer, and reads their files. Works on
Windows, Mac, and Linux. It doesn't depend on the rest of the app, so this folder can
be copied into other programs that have the fontTools library.

    - font_files.py: finds the font files, and reads which styles are in them.
    - installed_fonts.py: lists the installed fonts, and picks their styles.
    - font_data.py: reads the contents of a font, so that a web page can use it.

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

import logging

# fontTools logs messages about small problems in fonts, which can be ignored
logging.getLogger("fontTools").setLevel(logging.CRITICAL)
