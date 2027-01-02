"""
Turns what the user entered into rounds and sessions. The format of the inputs is
described in __init__.py. They should be checked with input_checks.py first.
"""

from memorization.chunking import choose_removed_chunks
from memorization.word_removal import choose_removed_words
from memorization.words import split_punctuation


# Builds the rounds that the user asked for.
# Input:  inputs (dict) - the inputs, which must be valid.
# Output: dict - the rounds, in the format that the page uses:
#             "words" is a list with the parts of each word: the punctuation before it,
#                 its text, and the punctuation after it.
#             "rounds" is a list with the indices of the words that each round hides,
#                 starting with Round 0.
def build_rounds(inputs):
    if "chunks" in inputs:
        words, rounds = choose_removed_chunks(inputs["chunks"], inputs["mode"])
    else:
        words, rounds = choose_removed_words(
            inputs["text"], int(inputs["num_rounds"]), int(inputs["seed"])
        )
    return {
        "words": [split_punctuation(word) for word in words],
        "rounds": [sorted(removed_indices) for removed_indices in rounds],
    }


# Builds a session from what the user entered.
# Inputs: name (str) - the session's name.
#         inputs (dict) - the inputs, which must be valid.
# Output: dict - the session, in the format described in storage/sessions.py.
def build_session(name, inputs):
    if "chunks" in inputs:
        return {"name": name, "chunks": inputs["chunks"], "mode": inputs["mode"]}

    # Convert the numbers first, so that " 04 " is saved as "4"
    return {
        "name": name,
        "text": inputs["text"],
        "num_rounds": str(int(inputs["num_rounds"])),
        "seed": str(int(inputs["seed"])),
    }
