"""
Builds memorization sets for the chunking method: the text is split into chunks, and
there's a round for each one. Depending on the mode, a round either blanks out only
its own chunk, or every chunk except its own.
"""

from .words import build_round, count_words, find_removable_indices, split_into_words

# The chunking modes: round n either hides only chunk n, or shows only chunk n
HIDE_MODE = "hide"
SHOW_MODE = "show"

# The most chunks that a text can be split into
MAX_CHUNKS = 50


# Checks whether chunks and a chunking mode can be used to build a memorization set.
# Inputs: chunks (any) - should be a list with the text of each chunk.
#         mode (any) - should be HIDE_MODE or SHOW_MODE.
# Output: bool - True if they can be used, which means that there's an allowed number
#         of chunks and all of them contain words.
def are_valid_chunks(chunks, mode):
    return (
        mode in (HIDE_MODE, SHOW_MODE)
        and isinstance(chunks, list)
        and 1 <= len(chunks) <= MAX_CHUNKS
        and all(isinstance(chunk, str) and count_words(chunk) > 0 for chunk in chunks)
    )


# Joins the words of all the chunks, and finds which ones are in each chunk.
# Input:  chunks (list[str]) - the chunks of the text, in order.
# Outputs: list[str] - the words of the whole text.
#          list[set[int]] - for each chunk, the indices of its words.
def join_chunks(chunks):
    words = []
    chunk_indices = []
    for chunk in chunks:
        start = len(words)
        words += split_into_words(chunk)
        chunk_indices.append(set(range(start, len(words))))
    return words, chunk_indices


# Chooses which words each round removes for chunking: one round for each chunk.
# Inputs: chunks (list[str]) - the chunks of the text, in order.
#         mode (str) - HIDE_MODE to blank out only the round's own chunk, or SHOW_MODE
#             to blank out every other chunk.
# Outputs: list[str] - the words of the whole text. The chunks are joined into one
#              paragraph.
#          list[set[int]] - for each round, the indices of the words that it removes,
#              with one more entry than there are chunks. Entry 0 is Round 0 (nothing
#              removed).
# Raises: ValueError if the chunks or mode can't be used.
def choose_removed_chunks(chunks, mode):
    if not are_valid_chunks(chunks, mode):
        raise ValueError("The chunks or mode can't be used.")

    words, chunk_indices = join_chunks(chunks)
    removable_indices = set(find_removable_indices(words))

    # Round 0 shows everything, and each of the others blanks out words based on its
    # own chunk
    rounds = [set()]
    for indices in chunk_indices:
        if mode == HIDE_MODE:
            rounds.append(removable_indices & indices)
        else:
            rounds.append(removable_indices - indices)
    return words, rounds


# Builds a memorization set for chunking: one round for each chunk.
# Inputs: chunks, mode - the same as for choose_removed_chunks.
# Output: list[str] - the text for each round, with one more entry than there are
#         chunks. Entry 0 is Round 0 (the full text).
# Raises: ValueError if the chunks or mode can't be used.
def build_chunk_set(chunks, mode):
    words, rounds = choose_removed_chunks(chunks, mode)
    return [build_round(words, removed_indices) for removed_indices in rounds]
