"""
Saves and loads the texts that the user has memorized lately.

The texts are stored as a list, from the one used last to the oldest. The user
chooses how many are kept, which is stored in the settings.

Each one is stored as a piece of text. If it was used for chunking, it's a dict
instead, with:
    - "chunks": a list with the text of each chunk.
    - "mode": the chunking mode, which is described in memorization/chunking.py.
"""

from memorization.chunking import are_valid_chunks

from .json_files import read_json_or_default, write_json


# Gets the words of a text, to compare it with others.
# Input:  text (str or dict) - the text, in the format described at the top.
# Output: list - the words, or a list with the words of each chunk.
def get_words(text):
    if isinstance(text, dict):
        return [chunk.split() for chunk in text["chunks"]]
    return text.split()


# Checks whether two texts are the same. Spaces and line breaks don't matter,
# because the rounds are the same without them. Chunks are only the same if they're
# split in the same places, but their mode doesn't matter.
# Inputs: text, other (str or dict) - the texts.
# Output: bool - True if they are the same.
def is_same_text(text, other):
    return get_words(text) == get_words(other)


# Checks whether a saved text can be used, since the file could be damaged or edited.
# Input:  text (any) - the text to check.
# Output: bool - True if it can be used.
def is_valid_text(text):
    if isinstance(text, dict):
        return are_valid_chunks(text.get("chunks"), text.get("mode"))
    return isinstance(text, str) and text.strip() != ""


# Puts a text at the top of a list of texts. If it's already in the list, it's moved
# instead of being added again.
# Inputs: texts (list[str or dict]) - the texts, which aren't changed.
#         text (str or dict) - the text to put at the top.
# Output: list[str or dict] - the new list.
def put_text_first(texts, text):
    return [text] + [other for other in texts if not is_same_text(other, text)]


# Loads the saved texts, leaving out any that aren't valid.
# Input:  path (Path) - the file they're saved in.
# Output: list[str or dict] - the texts, or an empty list if the file is missing or
#         can't be read.
def load_past_texts(path):
    saved = read_json_or_default(path, [])
    if not isinstance(saved, list):
        return []
    return [text for text in saved if is_valid_text(text)]


# Saves the texts, replacing the ones saved before.
# Inputs: path (Path) - the file to save them in.
#         texts (list[str or dict]) - the texts to save.
# Outputs: none.
# Raises:  OSError if the file can't be written.
def save_past_texts(path, texts):
    write_json(path, texts)
