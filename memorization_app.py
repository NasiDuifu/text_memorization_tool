"""
Opens the text memorization tool. Run this file to start the app.

The interface is a web page stored in the "ui" folder, which pywebview shows in
a normal desktop window:
    - ui/index.html: the contents of the home and memorization screens.
    - ui/css: the layout and colors. It starts in main.css.
    - ui/js: what happens when the user clicks, types, or zooms. It starts in main.js.

The rest of the Python code is in these folders, and the __init__.py file in each one
describes what's inside:
    - app: the functions that the page can call, like for building the rounds.
    - memorization: builds the rounds.
    - storage: saves and loads the settings, sessions, and past texts.
    - fonts: finds and reads the fonts that are installed on the computer.
"""

import mimetypes
from pathlib import Path

import webview

from app.page_api import PageApi

# The page shown in the window
PAGE_PATH = Path(__file__).resolve().parent / "ui" / "index.html"

# Where the user's data is saved: a folder inside of the user's own folder
DATA_FOLDER = Path.home() / ".text_memorization_tool"

# Window sizes, in pixels (width, height)
WINDOW_SIZE = (800, 600)
MIN_WINDOW_SIZE = (800, 600)


# Creates the app's window. It appears once webview.start() is called.
# Input:  data_folder (Path) - the folder where the user's data is saved.
# Output: webview.Window - the window.
def create_app_window(data_folder):
    # The page's code only runs if it's labeled as JavaScript. Windows can have the
    # wrong label for ".js" files, because other programs are able to change it.
    mimetypes.add_type("text/javascript", ".js")

    return webview.create_window(
        "Text Memorization Tool",
        str(PAGE_PATH),
        js_api=PageApi(data_folder),
        width=WINDOW_SIZE[0],
        height=WINDOW_SIZE[1],
        min_size=MIN_WINDOW_SIZE,
        text_select=True,
    )


# Opens the app, and waits until the user closes it.
# Inputs: none.
# Outputs: none.
def main():
    create_app_window(DATA_FOLDER)
    webview.start()


if __name__ == "__main__":
    main()
