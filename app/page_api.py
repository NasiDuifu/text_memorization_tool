"""
The functions that the page can call. In the page's code, these are available as
window.pywebview.api.<function name>.

They don't do much work themselves. Each one passes what the page sent to the part of
the code that does the work, and sends back the result. Errors while saving are turned
into results like None, so that the page can show a message about them.
"""

import string

from fonts import font_data
from fonts.installed_fonts import find_styles, get_families, get_font_names
from storage import past_texts, sessions, settings
from storage.keybinds import DEFAULT_KEYBINDS

from .input_checks import find_input_problems
from .input_conversion import build_rounds, build_session


# The page can use every function in this class. It can't use names that start with an
# underscore, which is why the locations of the files and _save_sessions do. The format
# of the "inputs" is described in __init__.py.
class PageApi:

    # Sets where the user's data is saved.
    # Input:  data_folder (Path) - the folder. It's made once something is saved.
    # Outputs: none.
    def __init__(self, data_folder):
        self._settings_path = data_folder / "settings.json"
        self._sessions_path = data_folder / "sessions.json"
        self._past_texts_path = data_folder / "past_texts.json"

    # Gets the settings that were saved the last time the app was used.
    # Inputs: none.
    # Output: dict - the settings, in the format described in storage/settings.py.
    def get_settings(self):
        return settings.load_settings(self._settings_path)

    # Saves the user's settings.
    # Input:  new_settings (dict) - the settings, in the format described in
    #             storage/settings.py.
    # Output: bool - True if they were saved, False if they couldn't be.
    def save_settings(self, new_settings):
        try:
            settings.save_settings(self._settings_path, new_settings)
        except OSError:
            return False
        return True

    # Gets the keybinds that the actions start with.
    # Inputs: none.
    # Output: dict - the keybinds, in the format described in storage/keybinds.py.
    def get_default_keybinds(self):
        return DEFAULT_KEYBINDS

    # Gets the names of the fonts that are installed on the computer.
    # Inputs: none.
    # Output: list[str] - the names, in alphabetical order.
    def get_installed_fonts(self):
        return get_font_names(get_families())

    # Reads everything in an installed font, so that the page can use it.
    # Input:  name (str) - the font's name.
    # Output: list[dict] - the font's styles, in the format described in
    #         fonts/font_data.py. Empty if it can't be used.
    def read_font(self, name):
        return font_data.read_font(find_styles(get_families(), name))

    # Reads an installed font, but leaves out the contents of large files.
    # Input:  name (str) - the font's name.
    # Output: list[dict] - the same as for read_font.
    def read_font_without_large_files(self, name):
        return font_data.read_font_without_large_files(
            find_styles(get_families(), name)
        )

    # Reads only the characters of an installed font that its card needs, which shows
    # its name and the alphabet.
    # Input:  name (str) - the font's name.
    # Output: list[dict] - the same as for read_font.
    def read_font_preview(self, name):
        characters = string.ascii_letters + name + " "
        return font_data.read_font_characters(
            find_styles(get_families(), name), characters
        )

    # Checks the user's inputs without building the rounds.
    # Input:  inputs (dict) - the inputs.
    # Output: list[str] - messages saying what needs to be fixed. Empty if all of
    #         the inputs are valid.
    def check_inputs(self, inputs):
        return find_input_problems(inputs)

    # Checks the user's inputs, and builds the rounds if they are all valid.
    # Input:  inputs (dict) - the inputs.
    # Output: dict - "problems" is a list of messages saying what needs to be
    #         fixed. If there aren't any, there's also "words" and "rounds", in the
    #         format described at build_rounds in input_conversion.py.
    def create_rounds(self, inputs):
        problems = find_input_problems(inputs)
        if problems:
            return {"problems": problems}
        return {"problems": [], **build_rounds(inputs)}

    # Gets the texts that the user has used lately.
    # Inputs: none.
    # Output: list[str or dict] - the texts, from the one used last to the oldest,
    #         in the format described in storage/past_texts.py.
    def get_past_texts(self):
        return past_texts.load_past_texts(self._past_texts_path)

    # Saves a text that the user is starting to memorize. The oldest texts are
    # forgotten if there are more than the user chose to keep.
    # Input:  text (str or dict) - the text, in the format described in
    #             storage/past_texts.py.
    # Output: list[str or dict] or None - all of the saved texts, or None if this one
    #         couldn't be saved.
    def add_past_text(self, text):
        limit = self.get_settings()["max_past_texts"]
        texts = past_texts.put_text_first(self.get_past_texts(), text)[:limit]
        try:
            past_texts.save_past_texts(self._past_texts_path, texts)
        except OSError:
            return None
        return texts

    # Forgets the oldest past texts if there are too many.
    # Input:  limit (int) - how many texts to keep, or 0 to forget all of them.
    # Output: list[str or dict] or None - the texts that are left, or None if the
    #         change couldn't be saved.
    def limit_past_texts(self, limit):
        texts = self.get_past_texts()[:limit]
        try:
            past_texts.save_past_texts(self._past_texts_path, texts)
        except OSError:
            return None
        return texts

    # Gets the sessions that the user has saved.
    # Inputs: none.
    # Output: list[dict] - the sessions, in the format described in
    #         storage/sessions.py.
    def get_sessions(self):
        return sessions.load_sessions(self._sessions_path)

    # Saves a new session.
    # Inputs: name (str) - the session's name.
    #         inputs (dict) - the user's inputs.
    #         overwrite (bool) - whether the user chose to replace the other sessions
    #             with the same name.
    # Output: list[dict] or None - all of the saved sessions, or None if this one
    #         couldn't be saved.
    def add_session(self, name, inputs, overwrite):
        if find_input_problems(inputs):
            return None
        session = build_session(name, inputs)

        try:
            saved, is_damaged = sessions.read_sessions(self._sessions_path)
            updated = sessions.add_session(saved, session)
            if overwrite:
                updated = sessions.remove_same_names(updated, session)
            self._save_sessions(updated, is_damaged)
        except OSError:
            return None
        return updated

    # Saves the changes to a session that was edited.
    # Inputs: original (dict) - what the session was before it was edited.
    #         name (str) - the session's name.
    #         inputs (dict) - the user's inputs.
    #         overwrite (bool) - whether the user chose to replace the other sessions
    #             with the same name.
    # Output: list[dict] or None - all of the saved sessions, or None if the changes
    #         couldn't be saved.
    def edit_session(self, original, name, inputs, overwrite):
        if find_input_problems(inputs):
            return None
        session = build_session(name, inputs)

        try:
            saved, is_damaged = sessions.read_sessions(self._sessions_path)
            updated = sessions.replace_session(saved, original, session)
            if overwrite:
                updated = sessions.remove_same_names(updated, session)
            self._save_sessions(updated, is_damaged)
        except (OSError, ValueError):
            # There's a ValueError if the original session isn't in the file anymore
            return None
        return updated

    # Deletes a session.
    # Input:  session (dict) - the session, in the format described in
    #             storage/sessions.py.
    # Output: list[dict] or None - the sessions that are left, or None if it
    #         couldn't be deleted.
    def delete_session(self, session):
        try:
            saved, is_damaged = sessions.read_sessions(self._sessions_path)
            if session not in saved:
                return saved

            updated = sessions.remove_session(saved, session)
            self._save_sessions(updated, is_damaged)
        except OSError:
            return None
        return updated

    # Saves a new list of sessions. The page can't use this function. If part of the
    # file is damaged, a copy of it is kept first.
    # Inputs: updated (list[dict]) - the new list.
    #         is_damaged (bool) - whether part of the file couldn't be read.
    # Outputs: none.
    # Raises:  OSError if the file can't be written.
    def _save_sessions(self, updated, is_damaged):
        if is_damaged:
            sessions.copy_damaged_file(self._sessions_path)
        sessions.save_sessions(self._sessions_path, updated)
