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
from memorization_sets import (
    MAX_CHUNKS,
    build_chunk_set,
    build_memorization_set,
    count_words,
)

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


# Checks the user's inputs for word removal, and writes a message for each one that
# isn't valid.
# Input:  inputs (dict) - the inputs, in the format described at PageApi.
# Output: list[str] - messages saying what needs to be fixed. Empty if all of the
#         inputs are valid.
def find_word_problems(inputs):
    num_words = count_words(inputs["text"])
    num_rounds = parse_whole_number(inputs["num_rounds"])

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
    if parse_whole_number(inputs["seed"]) is None:
        problems.append("Seed must be a whole number.")
    return problems


# Checks the user's inputs for chunking, and writes a message for each one that isn't
# valid.
# Input:  inputs (dict) - the inputs, in the format described at PageApi.
# Output: list[str] - messages saying what needs to be fixed. Empty if all of the
#         inputs are valid.
def find_chunk_problems(inputs):
    num_chunks = parse_whole_number(inputs["num_chunks"])
    if num_chunks is None or not 1 <= num_chunks <= MAX_CHUNKS:
        return [f"Number of chunks must be a whole number from 1 to {MAX_CHUNKS}."]

    # Name every chunk that is blank, like "chunks 2, 3, and 5"
    blank = [
        str(number)
        for number, chunk in enumerate(inputs["chunks"], start=1)
        if count_words(chunk) == 0
    ]
    if not blank:
        return []
    if len(blank) == 1:
        names = f"chunk {blank[0]}"
    elif len(blank) == 2:
        names = f"chunks {blank[0]} and {blank[1]}"
    else:
        names = f"chunks {', '.join(blank[:-1])}, and {blank[-1]}"
    return [f"Please enter some text for {names}."]


# Checks the user's inputs, and writes a message for each one that isn't valid.
# Input:  inputs (dict) - the inputs, in the format described at PageApi.
# Output: list[str] - messages saying what needs to be fixed. Empty if all of the
#         inputs are valid.
def find_input_problems(inputs):
    if "chunks" in inputs:
        return find_chunk_problems(inputs)
    return find_word_problems(inputs)


# The functions that the page can call. In ui/app.js, these are available as
# window.pywebview.api.<function name>.
#
# Some of them use the user's inputs. These are a dict with what the user entered,
# which depends on the memorization method:
#     - Word removal: "text", "num_rounds", and "seed". All of them are str.
#     - Chunking: "num_chunks" (str), "chunks" (a list with the text of each chunk),
#       and "mode" (which is described in memorization_sets.py).
class PageApi:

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

    # Gets the keybinds that the actions start with.
    # Inputs: none.
    # Output: dict - the keybinds, in the format described in settings.py.
    def get_default_keybinds(self):
        return settings.DEFAULT_KEYBINDS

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
    # Input:  inputs (dict) - the inputs, in the format described above.
    # Output: dict - "problems" is a list of messages saying what needs to be
    #         fixed, and "rounds" is a list with the text for each round. One
    #         of the two is always empty.
    def create_rounds(self, inputs):
        problems = find_input_problems(inputs)
        if problems:
            return {"problems": problems, "rounds": []}

        if "chunks" in inputs:
            rounds = build_chunk_set(inputs["chunks"], inputs["mode"])
        else:
            rounds = build_memorization_set(
                inputs["text"],
                parse_whole_number(inputs["num_rounds"]),
                parse_whole_number(inputs["seed"]),
            )
        return {"problems": [], "rounds": rounds}

    # Checks the user's inputs without building the rounds.
    # Input:  inputs (dict) - the inputs, in the format described above.
    # Output: list[str] - messages saying what needs to be fixed. Empty if all of
    #         the inputs are valid.
    def check_inputs(self, inputs):
        return find_input_problems(inputs)

    # Gets the texts that the user has used lately.
    # Inputs: none.
    # Output: list[str or dict] - the texts, from the one used last to the oldest,
    #         in the format described in past_texts.py.
    def get_past_texts(self):
        return past_texts.load_past_texts()

    # Saves a text that the user is starting to memorize.
    # Input:  text (str or dict) - the text, in the format described in
    #             past_texts.py.
    # Output: list[str or dict] or None - all of the saved texts, or None if this one
    #         couldn't be saved.
    def add_past_text(self, text):
        limit = settings.load_settings()["max_past_texts"]
        return past_texts.add_past_text(text, limit)

    # Forgets the oldest past texts if there are too many.
    # Input:  limit (int) - how many texts to keep, or 0 to forget all of them.
    # Output: list[str or dict] or None - the texts that are left, or None if the change
    #         couldn't be saved.
    def limit_past_texts(self, limit):
        return past_texts.limit_past_texts(limit)

    # Gets the sessions that the user has saved.
    # Inputs: none.
    # Output: list[dict] - the sessions, in the format described in sessions.py.
    def get_sessions(self):
        return sessions.load_sessions()

    # Saves a new session, or the changes to one that was edited.
    # Inputs: name (str) - the session's name.
    #         inputs (dict) - the user's inputs, in the format described above.
    #         edited (dict or None) - what the session was before it was edited, or
    #             None if it's new.
    #         overwrite (bool) - whether to remove other sessions with the same
    #             name.
    # Output: list[dict] or None - all of the saved sessions, or None if this one
    #         couldn't be saved.
    def save_session(self, name, inputs, edited, overwrite):
        if find_input_problems(inputs):
            return None

        if "chunks" in inputs:
            session = {
                "name": name, "chunks": inputs["chunks"], "mode": inputs["mode"]
            }
        else:
            # Convert the numbers first, so that " 04 " is saved as "4"
            session = {
                "name": name,
                "text": inputs["text"],
                "num_rounds": str(parse_whole_number(inputs["num_rounds"])),
                "seed": str(parse_whole_number(inputs["seed"])),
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
