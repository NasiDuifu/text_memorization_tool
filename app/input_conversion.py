"""
Turns what the user entered into rounds and sessions. The format of the inputs is
described in __init__.py. They should be checked with input_checks.py first.
"""

from memorization.chunking import build_chunk_set
from memorization.word_removal import build_memorization_set


# Builds the rounds that the user asked for.
# Input:  inputs (dict) - the inputs, which must be valid.
# Output: list[str] - the text for each round, starting with Round 0.
def build_rounds(inputs):
    if "chunks" in inputs:
        return build_chunk_set(inputs["chunks"], inputs["mode"])
    return build_memorization_set(
        inputs["text"], int(inputs["num_rounds"]), int(inputs["seed"])
    )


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
