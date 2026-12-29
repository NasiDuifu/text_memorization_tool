"""
Builds memorization sets from the text that the user wants to memorize.

A memorization set is a list of rounds. Every round shows the same text, but
with words blanked out. Round 0 always shows the full text. There are two methods:
    - Word removal: each round blanks out all the words the previous round did,
      plus more, until the final round has every word blanked out.
    - Chunking: the user splits the text into chunks, and there's a round for each
      one. Depending on the mode, a round either blanks out only its own chunk, or
      every chunk except its own.
"""

import random

# The string that replaces the text portion of a removed word.
BLANK = "_____"

# The seed used to randomize which words get removed. This will eventually be
# chosen by the user.
DEFAULT_SEED = 1

# The chunking modes: round n either hides only chunk n, or shows only chunk n
HIDE_MODE = "hide"
SHOW_MODE = "show"

# The most chunks that a text can be split into
MAX_CHUNKS = 50


# Splits a chunk of text into words on whitespace.
# Input:  text (str) - the chunk of text to split.
# Output: list[str] - the words of the text, with punctuation still attached
#         (e.g. "God," is one word).
def split_into_words(text):
    return text.split()


# Splits a word into its leading punctuation, its text, and its trailing
# punctuation. Letters and numbers count as text.
# Input:  word (str) - a single word, possibly with punctuation attached.
# Output: tuple(str, str, str) - (leading punctuation, text, trailing
#         punctuation). For "(God," this is ("(", "God", ","). If the word
#         contains no letters or numbers, the text part is an empty string.
def split_punctuation(word):
    # Find the first and last characters that are letters or numbers
    start = 0
    while start < len(word) and not word[start].isalnum():
        start += 1
    end = len(word)
    while end > start and not word[end - 1].isalnum():
        end -= 1

    return word[:start], word[start:end], word[end:]


# Finds which words can be removed, i.e. words that contain text (letters or
# numbers). Words made only of punctuation (like "—") are always shown.
# Input:  words (list[str]) - the words of the text.
# Output: list[int] - the indices of the words that contain text.
def find_removable_indices(words):
    return [i for i, word in enumerate(words) if split_punctuation(word)[1]]


# Counts the words in a chunk of text. Numbers count as words, but punctuation
# on its own (like "—") doesn't. For example, "I have 23 apples" has 4 words.
# Input:  text (str) - the text to count the words of.
# Output: int - the number of words.
def count_words(text):
    return len(find_removable_indices(split_into_words(text)))


# Creates a random order in which words will be removed, using a seed so the
# same seed always gives the same order.
# Inputs: removable_indices (list[int]) - the indices of the words that can be
#             removed (0 to n, skipping punctuation-only words).
#         seed (int) - the seed for the random number generator.
# Output: list[int] - the same indices, shuffled into removal order.
def generate_removal_order(removable_indices, seed=DEFAULT_SEED):
    removal_order = list(removable_indices)
    random.Random(seed).shuffle(removal_order)
    return removal_order


# Rebuilds the text for a single round, replacing the text of each removed
# word with a blank while keeping its punctuation.
# Inputs: words (list[str]) - the words of the original text.
#         removed_indices (set[int]) - the indices of the words to blank out.
#         blank (str) - the string that replaces the text of a removed word.
# Output: str - the text for this round, with words joined by single spaces.
def build_round(words, removed_indices, blank=BLANK):
    round_words = []
    for i, word in enumerate(words):
        if i in removed_indices:
            # Keep the punctuation around the word, blank out only the text
            leading, _, trailing = split_punctuation(word)
            round_words.append(leading + blank + trailing)
        else:
            round_words.append(word)
    return " ".join(round_words)


# Builds a full memorization set: one version of the text per round, with
# more words removed each round until the final round has none left.
# Inputs: text (str) - the chunk of text to memorize.
#         num_rounds (int) - the number of rounds that remove words. Must be at
#             least 1, and at most the number of words in the text, so that
#             every round has a new word to remove. Round 0 is added on top of
#             these.
#         seed (int) - the seed used to randomize which words are removed.
# Output: list[str] - the text for each round, in order, with num_rounds + 1
#         entries. Entry 0 is Round 0 (the full text, nothing removed) and the
#         last entry has every word removed.
def build_memorization_set(text, num_rounds, seed=DEFAULT_SEED):
    if num_rounds < 1:
        raise ValueError("The number of rounds must be at least 1.")
    if num_rounds > count_words(text):
        raise ValueError(
            "The number of rounds can't be more than the number of words."
        )

    words = split_into_words(text)
    removal_order = generate_removal_order(find_removable_indices(words), seed)
    total_removable = len(removal_order)

    # For each round, remove the first k words of the removal order, where k
    # grows linearly (about total/num_rounds more words per round), starts at
    # 0 on Round 0 (the full text) and reaches every word on the final round.
    # Because every round takes words from the front of the same order, each
    # round keeps the previous round's blanks.
    rounds = []
    for round_number in range(0, num_rounds + 1):
        num_removed = round(round_number * total_removable / num_rounds)
        removed_indices = set(removal_order[:num_removed])
        rounds.append(build_round(words, removed_indices))
    return rounds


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


# Builds a memorization set for chunking: one round for each chunk.
# Inputs: chunks (list[str]) - the chunks of the text, in order.
#         mode (str) - HIDE_MODE to blank out only the round's own chunk, or SHOW_MODE
#             to blank out every other chunk.
# Output: list[str] - the text for each round, with one more entry than there are
#         chunks. Entry 0 is Round 0 (the full text). The chunks are joined into one
#         paragraph.
def build_chunk_set(chunks, mode):
    if not are_valid_chunks(chunks, mode):
        raise ValueError("The chunks or mode can't be used.")

    # Join the words of all the chunks, and remember which words are in each chunk
    words = []
    chunk_indices = []
    for chunk in chunks:
        start = len(words)
        words += split_into_words(chunk)
        chunk_indices.append(set(range(start, len(words))))
    removable_indices = set(find_removable_indices(words))

    # Round 0 shows everything, and each of the others blanks out words based on its
    # own chunk
    rounds = [build_round(words, set())]
    for indices in chunk_indices:
        if mode == HIDE_MODE:
            removed_indices = removable_indices & indices
        else:
            removed_indices = removable_indices - indices
        rounds.append(build_round(words, removed_indices))
    return rounds


# Asks the user for a chunk of text and a number of rounds, then prints the
# text for every round of the resulting memorization set.
# Inputs: none (reads from the terminal).
# Outputs: none (prints to the terminal).
def main():
    # Keep asking until the user gives text with at least one word
    while True:
        text = input("Enter the text to memorize: ")
        num_words = count_words(text)
        if num_words >= 1:
            break
        print("Please enter some text to memorize.")

    # Keep asking until the user gives a valid whole number of rounds
    while True:
        try:
            num_rounds = int(input("Enter the number of rounds: "))
            if 1 <= num_rounds <= num_words:
                break
        except ValueError:
            pass
        print(
            "Please enter a whole number from 1 to the number of words in the "
            f"text ({num_words})."
        )

    # Print each round with a heading, starting from Round 0 (the full text)
    for round_number, round_text in enumerate(
        build_memorization_set(text, num_rounds), start=0
    ):
        print(f"\nRound {round_number}:")
        print(round_text)


if __name__ == "__main__":
    main()
