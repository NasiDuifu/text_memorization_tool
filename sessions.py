"""
Saves and loads the user's sessions, so they are kept after the app closes.

The sessions are stored as a list, from newest to oldest. Each one is a dict with:
    - "name": the name that the user gave it.
    - "text": the text to memorize.
    - "num_rounds": the number of rounds.
    - "seed": the seed.

A session that uses chunking has these instead of the text, rounds, and seed:
    - "chunks": a list with the text of each chunk.
    - "mode": the chunking mode, which is described in memorization_sets.py.

Everything is stored as text, including the numbers. The page can't store very
large numbers exactly, so a large seed could change otherwise.
"""

import json
import re
import shutil
from pathlib import Path

from memorization_sets import are_valid_chunks

# Where the sessions are saved: the same folder as the settings
SESSIONS_PATH = Path.home() / ".text_memorization_tool" / "sessions.json"

# The parts of a session for each method, and what its numbers look like
SESSION_KEYS = ("name", "text", "num_rounds", "seed")
CHUNK_SESSION_KEYS = ("name", "chunks", "mode")
ROUNDS_PATTERN = re.compile(r"[1-9][0-9]*")
SEED_PATTERN = re.compile(r"-?[0-9]+")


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
        and ROUNDS_PATTERN.fullmatch(session["num_rounds"]) is not None
        and SEED_PATTERN.fullmatch(session["seed"]) is not None
    )


# Reads the sessions from the file, leaving out any that aren't valid.
# Inputs: none.
# Outputs: list[dict] - the sessions, in the format described at the top.
#          bool - True if part of the file couldn't be used.
# Raises:  OSError if the file exists but can't be opened.
def read_sessions():
    try:
        saved = json.loads(SESSIONS_PATH.read_text(encoding="utf-8"))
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


# Loads the saved sessions.
# Inputs: none.
# Output: list[dict] - the sessions, or an empty list if the file is missing or
#         can't be read.
def load_sessions():
    try:
        return read_sessions()[0]
    except OSError:
        return []


# Checks whether two sessions have the same name. Capital letters don't matter.
# Inputs: session, other (dict) - the sessions.
# Output: bool - True if the names are the same.
def has_same_name(session, other):
    return session["name"].lower() == other["name"].lower()


# Replaces the saved sessions.
# Inputs: sessions (list[dict]) - the sessions to save.
#         is_damaged (bool) - whether part of the current file couldn't be used.
# Outputs: none.
# Raises:  OSError if the file can't be written.
def write_sessions(sessions, is_damaged):
    # If part of the file can't be used, keep a copy of it, because saving leaves
    # that part out
    if is_damaged:
        shutil.copyfile(SESSIONS_PATH, SESSIONS_PATH.with_name("sessions-damaged.json"))

    # Write to a temporary file first, so that the saved sessions aren't damaged if
    # the app closes partway through
    temporary_path = SESSIONS_PATH.with_suffix(".tmp")
    SESSIONS_PATH.parent.mkdir(parents=True, exist_ok=True)
    temporary_path.write_text(json.dumps(sessions, indent=2), encoding="utf-8")
    temporary_path.replace(SESSIONS_PATH)


# Saves a new session, or the changes to one that was edited.
# Inputs: session (dict) - the session, in the format described at the top.
#         edited (dict or None) - what the session was before it was edited, or
#             None if it's new.
#         overwrite (bool) - whether to remove other sessions with the same name.
# Output: list[dict] or None - all of the saved sessions, or None if it couldn't
#         be saved.
def save_session(session, edited=None, overwrite=False):
    try:
        saved, is_damaged = read_sessions()

        # An edited session keeps its place, and a new one goes first
        position = 0
        if edited is not None:
            position = saved.index(edited)
            del saved[position]
        before, after = saved[:position], saved[position:]

        if overwrite:
            before = [other for other in before if not has_same_name(other, session)]
            after = [other for other in after if not has_same_name(other, session)]
        sessions = before + [session] + after
        write_sessions(sessions, is_damaged)
    except (OSError, ValueError):
        # There's a ValueError if the edited session isn't in the file anymore
        return None
    return sessions


# Deletes a session.
# Input:  session (dict) - the session, in the format described at the top.
# Output: list[dict] or None - the sessions that are left, or None if it couldn't
#         be deleted.
def delete_session(session):
    try:
        sessions, is_damaged = read_sessions()
        if session in sessions:
            sessions.remove(session)
            write_sessions(sessions, is_damaged)
    except OSError:
        return None
    return sessions
