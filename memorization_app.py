"""
Opens the text memorization tool.

The interface is a web page stored in the "ui" folder, which pywebview shows in
a normal desktop window:
    - ui/index.html: the contents of the home and memorization screens.
    - ui/style.css: the layout and colors.
    - ui/app.js: what happens when the user clicks, types, or zooms.

This file opens the window and does the work the page asks for, such as
checking the user's inputs, building the rounds, saving the settings,
sessions, and past texts, and reading fonts.
"""

from pathlib import Path

import webview

import installed_fonts
import past_texts
import sessions
import settings
from memorization_sets import DEFAULT_SEED, build_memorization_set, count_words

# The page shown in the window
PAGE_PATH = Path(__file__).resolve().parent / "ui" / "index.html"

# Window sizes, in pixels (width, height)
WINDOW_SIZE = (800, 600)
MIN_WINDOW_SIZE = (800, 600)


# Converts text entered by the user into a whole number.
# Input:  value (str) - the text to convert.
# Output: int or None - the number, or None if the text isn't a whole number.
def parse_whole_number(value):
    try:
        return int(value)
    except ValueError:
        return None


# Checks the user's inputs, and writes a message for each one that isn't valid.
# Inputs: text (str) - the text to memorize.
#         num_rounds (str) - what the user entered for the number of rounds.
#         seed (str) - what the user entered for the seed.
# Output: list[str] - messages saying what needs to be fixed. Empty if all of the
#         inputs are valid.
def find_input_problems(text, num_rounds, seed):
    num_words = count_words(text)
    num_rounds = parse_whole_number(num_rounds)

    problems = []
    if num_words == 0:
        problems.append("Please enter some text to memorize.")
    if num_rounds is None or num_rounds < 1:
        problems.append("Number of rounds must be a whole number of 1 or more.")
    elif num_words > 0 and num_rounds > num_words:
        problems.append(
            "Number of rounds can't be more than the number of words in the "
            f"text ({num_words})."
        )
    if parse_whole_number(seed) is None:
        problems.append("Seed must be a whole number.")
    return problems


# The functions that the page can call. In ui/app.js, these are available as
# window.pywebview.api.<function name>.
class PageApi:

    # Gets the seed that the seed textbox should start with.
    # Inputs: none.
    # Output: int - the default seed.
    def get_default_seed(self):
        return DEFAULT_SEED

    # Gets the settings that were saved the last time the app was used.
    # Inputs: none.
    # Output: dict - the settings, in the format described in settings.py.
    def get_settings(self):
        return settings.load_settings()

    # Saves the user's settings.
    # Input:  new_settings (dict) - the settings, in the format described in
    #             settings.py.
    # Output: bool - True if they were saved, False if they couldn't be.
    def save_settings(self, new_settings):
        return settings.save_settings(new_settings)

    # Gets the names of the fonts that are installed on the computer.
    # Inputs: none.
    # Output: list[str] - the names, in alphabetical order.
    def get_installed_fonts(self):
        return installed_fonts.get_font_names()

    # Reads an installed font, so that the page can use it.
    # Inputs: name (str) - the font's name.
    #         preview (bool) - whether to only include the characters needed for
    #             the font's card.
    #         skip_large (bool) - whether to leave out the contents of large files.
    # Output: list[dict] - the font's styles, in the format described in
    #             installed_fonts.read_font. Empty if it can't be used.
    def read_installed_font(self, name, preview, skip_large):
        return installed_fonts.read_font(name, preview, skip_large)

    # Checks the user's inputs, and builds the rounds if they are all valid.
    # Inputs: text (str) - the text to memorize.
    #         num_rounds (str) - what the user entered for the number of rounds.
    #         seed (str) - what the user entered for the seed.
    # Output: dict - "problems" is a list of messages saying what needs to be
    #         fixed, and "rounds" is a list with the text for each round. One
    #         of the two is always empty.
    def create_rounds(self, text, num_rounds, seed):
        problems = find_input_problems(text, num_rounds, seed)
        if problems:
            return {"problems": problems, "rounds": []}

        rounds = build_memorization_set(
            text, parse_whole_number(num_rounds), parse_whole_number(seed)
        )
        return {"problems": [], "rounds": rounds}

    # Checks the user's inputs without building the rounds.
    # Inputs: the same as create_rounds.
    # Output: list[str] - messages saying what needs to be fixed. Empty if all of
    #         the inputs are valid.
    def check_inputs(self, text, num_rounds, seed):
        return find_input_problems(text, num_rounds, seed)

    # Gets the texts that the user has used lately.
    # Inputs: none.
    # Output: list[str] - the texts, from the one used last to the oldest.
    def get_past_texts(self):
        return past_texts.load_past_texts()

    # Saves a text that the user is starting to memorize.
    # Input:  text (str) - the text.
    # Output: list[str] or None - all of the saved texts, or None if this one
    #         couldn't be saved.
    def add_past_text(self, text):
        return past_texts.add_past_text(text)

    # Gets the sessions that the user has saved.
    # Inputs: none.
    # Output: list[dict] - the sessions, in the format described in sessions.py.
    def get_sessions(self):
        return sessions.load_sessions()

    # Saves a new session, or the changes to one that was edited.
    # Inputs: name (str) - the session's name.
    #         text, num_rounds, seed (str) - the user's inputs, like in
    #             create_rounds.
    #         edited (dict or None) - what the session was before it was edited, or
    #             None if it's new.
    #         overwrite (bool) - whether to remove other sessions with the same
    #             name.
    # Output: list[dict] or None - all of the saved sessions, or None if this one
    #         couldn't be saved.
    def save_session(self, name, text, num_rounds, seed, edited, overwrite):
        if find_input_problems(text, num_rounds, seed):
            return None

        # Convert the numbers first, so that " 04 " is saved as "4"
        session = {
            "name": name,
            "text": text,
            "num_rounds": str(parse_whole_number(num_rounds)),
            "seed": str(parse_whole_number(seed)),
        }
        return sessions.save_session(session, edited, overwrite)

    # Deletes a session.
    # Input:  session (dict) - the session, in the format described in sessions.py.
    # Output: list[dict] or None - the sessions that are left, or None if it
    #         couldn't be deleted.
    def delete_session(self, session):
        return sessions.delete_session(session)


# Creates the app's window. It appears once webview.start() is called.
# Inputs: none.
# Output: webview.Window - the window.
def create_app_window():
    return webview.create_window(
        "Text Memorization Tool",
        str(PAGE_PATH),
        js_api=PageApi(),
        width=WINDOW_SIZE[0],
        height=WINDOW_SIZE[1],
        min_size=MIN_WINDOW_SIZE,
        text_select=True,
    )


# Opens the app, and waits until the user closes it.
# Inputs: none.
# Outputs: none.
def main():
    create_app_window()
    webview.start()


if __name__ == "__main__":
    main()
