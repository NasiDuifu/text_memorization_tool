"""
Saves and loads the texts that the user has memorized lately, so they are kept
after the app closes.

The texts are stored as a list, from the one used last to the oldest. Only a few of
them are kept.
"""

import json
from pathlib import Path

# Where the texts are saved: the same folder as the settings
PAST_TEXTS_PATH = Path.home() / ".text_memorization_tool" / "past_texts.json"

# How many texts are kept
MAX_PAST_TEXTS = 5


# Checks whether two texts are the same. Spaces and line breaks don't matter,
# because the rounds are the same without them.
# Inputs: text, other (str) - the texts.
# Output: bool - True if they are the same.
def is_same_text(text, other):
    return text.split() == other.split()


# Loads the saved texts.
# Inputs: none.
# Output: list[str] - the texts, or an empty list if the file is missing or can't
#         be read.
def load_past_texts():
    try:
        saved = json.loads(PAST_TEXTS_PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []

    # Leave out anything that isn't valid, since the file could be damaged or edited
    if not isinstance(saved, list):
        return []
    return [text for text in saved if isinstance(text, str) and text.strip()][:MAX_PAST_TEXTS]


# Puts a text at the top of the list. If it's already in the list, it's moved
# instead of being added again. The oldest text is forgotten if there are too many.
# Input:  text (str) - the text.
# Output: list[str] or None - all of the saved texts, or None if the text couldn't
#         be saved.
def add_past_text(text):
    others = [other for other in load_past_texts() if not is_same_text(other, text)]
    texts = ([text] + others)[:MAX_PAST_TEXTS]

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
