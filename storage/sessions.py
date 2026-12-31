"""
Saves and loads the user's sessions.

The sessions are stored as a list, from newest to oldest. Each one is a dict with:
    - "name": the name that the user gave it.
    - "text": the text to memorize.
    - "num_rounds": the number of rounds.
    - "seed": the seed.

A session that uses chunking has these instead of the text, rounds, and seed:
    - "chunks": a list with the text of each chunk.
    - "mode": the chunking mode, which is described in memorization/chunking.py.

Everything is stored as text, including the numbers. The page can't store very
large numbers exactly, so a large seed could change otherwise.

To change the saved sessions, read them, change the list with the functions in the
middle of this file, and then save the new list.
"""

import re
import shutil

from memorization.chunking import are_valid_chunks

from .json_files import read_json, write_json
from .validation import matches

# The parts of a session for each method, and what its numbers look like
SESSION_KEYS = ("name", "text", "num_rounds", "seed")
CHUNK_SESSION_KEYS = ("name", "chunks", "mode")
ROUNDS_PATTERN = re.compile(r"[1-9][0-9]*")
SEED_PATTERN = re.compile(r"-?[0-9]+")

# The name of the copy that's kept of a damaged file
DAMAGED_FILE_NAME = "sessions-damaged.json"


# Gets the names of the parts that a session has, which depend on its method.
# Input:  session (dict) - the session.
# Output: tuple[str] - the names of its parts.
def get_session_keys(session):
    return CHUNK_SESSION_KEYS if "chunks" in session else SESSION_KEYS


# Checks whether a saved session is complete, since the file could be damaged or
# edited.
# Input:  session (any) - the session to check.
# Output: bool - True if it can be used.
def is_valid_session(session):
    if not isinstance(session, dict):
        return False
    if "chunks" in session:
        return isinstance(session.get("name"), str) and are_valid_chunks(
            session["chunks"], session.get("mode")
        )
    return (
        all(isinstance(session.get(key), str) for key in SESSION_KEYS)
        and matches(session["num_rounds"], ROUNDS_PATTERN)
        and matches(session["seed"], SEED_PATTERN)
    )


# Checks whether two sessions have the same name. Capital letters don't matter.
# Inputs: session, other (dict) - the sessions.
# Output: bool - True if the names are the same.
def has_same_name(session, other):
    return session["name"].lower() == other["name"].lower()


# Adds a new session to the top of a list of sessions.
# Inputs: sessions (list[dict]) - the sessions, which aren't changed.
#         session (dict) - the new session.
# Output: list[dict] - the new list.
def add_session(sessions, session):
    return [session] + sessions


# Replaces a session with an edited version of it, which keeps its place in the list.
# Inputs: sessions (list[dict]) - the sessions, which aren't changed.
#         original (dict) - what the session was before it was edited.
#         session (dict) - what the session is now.
# Output: list[dict] - the new list.
# Raises: ValueError if the original session isn't in the list.
def replace_session(sessions, original, session):
    position = sessions.index(original)
    return sessions[:position] + [session] + sessions[position + 1 :]


# Removes a session from a list of sessions.
# Inputs: sessions (list[dict]) - the sessions, which aren't changed.
#         session (dict) - the session to remove.
# Output: list[dict] - the new list.
# Raises: ValueError if the session isn't in the list.
def remove_session(sessions, session):
    position = sessions.index(session)
    return sessions[:position] + sessions[position + 1 :]


# Removes the other sessions that have the same name as one of the sessions in a list.
# Inputs: sessions (list[dict]) - the sessions, which aren't changed.
#         kept (dict) - the session in the list that should be kept.
# Output: list[dict] - the new list.
def remove_same_names(sessions, kept):
    # "is" checks for this exact session, so that identical copies of it are removed
    return [
        session
        for session in sessions
        if session is kept or not has_same_name(session, kept)
    ]


# Reads the sessions from their file, leaving out any that aren't valid.
# Input:   path (Path) - the file they're saved in.
# Outputs: list[dict] - the sessions, in the format described at the top.
#          bool - True if part of the file couldn't be used.
# Raises:  OSError if the file exists but can't be opened.
def read_sessions(path):
    try:
        saved = read_json(path)
    except FileNotFoundError:
        return [], False
    except ValueError:
        return [], True

    if not isinstance(saved, list):
        return [], True
    sessions = [
        {key: session[key] for key in get_session_keys(session)}
        for session in saved
        if is_valid_session(session)
    ]
    return sessions, len(sessions) < len(saved)


# Loads the saved sessions, for when it doesn't matter whether the file is damaged.
# Input:  path (Path) - the file they're saved in.
# Output: list[dict] - the sessions, or an empty list if the file is missing or
#         can't be read.
def load_sessions(path):
    try:
        return read_sessions(path)[0]
    except OSError:
        return []


# Keeps a copy of a file that's partly damaged, in the same folder. Saving the
# sessions leaves out the part that can't be used, so it would be lost otherwise.
# Input:  path (Path) - the damaged file.
# Outputs: none.
# Raises:  OSError if the file can't be copied.
def copy_damaged_file(path):
    shutil.copyfile(path, path.with_name(DAMAGED_FILE_NAME))


# Saves the sessions, replacing the ones saved before.
# Inputs: path (Path) - the file to save them in.
#         sessions (list[dict]) - the sessions to save.
# Outputs: none.
# Raises:  OSError if the file can't be written.
def save_sessions(path, sessions):
    write_json(path, sessions)
