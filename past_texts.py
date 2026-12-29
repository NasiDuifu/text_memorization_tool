"""
Saves and loads the texts that the user has memorized lately, so they are kept
after the app closes.

The texts are stored as a list, from the one used last to the oldest. The user
chooses how many are kept, which is stored in the settings.

Each one is stored as a piece of text. If it was used for chunking, it's a dict
instead, with:
    - "chunks": a list with the text of each chunk.
    - "mode": the chunking mode, which is described in memorization_sets.py.
"""

import json
from pathlib import Path

from memorization_sets import are_valid_chunks

# Where the texts are saved: the same folder as the settings
PAST_TEXTS_PATH = Path.home() / ".text_memorization_tool" / "past_texts.json"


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


# Loads the saved texts.
# Inputs: none.
# Output: list[str or dict] - the texts, or an empty list if the file is missing or can't
#         be read.
def load_past_texts():
    try:
        saved = json.loads(PAST_TEXTS_PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []

    # Leave out anything that isn't valid
    if not isinstance(saved, list):
        return []
    return [text for text in saved if is_valid_text(text)]


# Replaces the saved texts.
# Input:  texts (list[str or dict]) - the texts to save.
# Output: list[str or dict] or None - the texts, or None if they couldn't be saved.
def write_past_texts(texts):
    # Write to a temporary file first, so that the saved texts aren't damaged if the
    # app closes partway through
    temporary_path = PAST_TEXTS_PATH.with_suffix(".tmp")
    try:
        PAST_TEXTS_PATH.parent.mkdir(parents=True, exist_ok=True)
        temporary_path.write_text(json.dumps(texts, indent=2), encoding="utf-8")
        temporary_path.replace(PAST_TEXTS_PATH)
    except OSError:
        return None
    return texts


# Puts a text at the top of the list. If it's already in the list, it's moved
# instead of being added again. The oldest texts are forgotten if there are too many.
# Inputs: text (str or dict) - the text, in the format described at the top.
#         limit (int) - how many texts to keep.
# Output: list[str or dict] or None - all of the saved texts, or None if the text couldn't
#         be saved.
def add_past_text(text, limit):
    others = [other for other in load_past_texts() if not is_same_text(other, text)]
    return write_past_texts(([text] + others)[:limit])


# Forgets the oldest texts if there are too many.
# Input:  limit (int) - how many texts to keep, or 0 to forget all of them.
# Output: list[str or dict] or None - the texts that are left, or None if the change couldn't
#         be saved.
def limit_past_texts(limit):
    return write_past_texts(load_past_texts()[:limit])
