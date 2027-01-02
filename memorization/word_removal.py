"""
Builds memorization sets for the word removal method: each round blanks out all the
words that the previous round did, plus more, until the final round has every word
blanked out.
"""

import random

from .words import build_round, count_words, find_removable_indices, split_into_words

# The seed used to randomize which words get removed, if no other one is chosen
DEFAULT_SEED = 1


# Creates a random order in which words will be removed, using a seed so the
# same seed always gives the same order.
# Inputs: removable_indices (list[int]) - the indices of the words that can be
#             removed.
#         seed (int) - the seed for the random number generator.
# Output: list[int] - the same indices, shuffled into removal order.
def generate_removal_order(removable_indices, seed=DEFAULT_SEED):
    removal_order = list(removable_indices)
    random.Random(seed).shuffle(removal_order)
    return removal_order


# Chooses which words each round removes: more words each round, until the final round
# has none left.
# Inputs: text (str) - the text to memorize.
#         num_rounds (int) - the number of rounds that remove words. Must be at
#             least 1, and at most the number of words in the text, so that
#             every round has a new word to remove. Round 0 is added on top of
#             these.
#         seed (int) - the seed used to randomize which words are removed.
# Outputs: list[str] - the words of the text.
#          list[set[int]] - for each round, the indices of the words that it removes,
#              with num_rounds + 1 entries. Entry 0 is Round 0 (nothing removed) and the
#              last entry has every word.
# Raises: ValueError if the number of rounds isn't allowed.
def choose_removed_words(text, num_rounds, seed=DEFAULT_SEED):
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
        rounds.append(set(removal_order[:num_removed]))
    return words, rounds


# Builds a full memorization set: one version of the text per round, with
# more words removed each round until the final round has none left.
# Inputs: text, num_rounds, seed - the same as for choose_removed_words.
# Output: list[str] - the text for each round, in order, with num_rounds + 1
#         entries. Entry 0 is Round 0 (the full text, nothing removed) and the
#         last entry has every word removed.
# Raises: ValueError if the number of rounds isn't allowed.
def build_memorization_set(text, num_rounds, seed=DEFAULT_SEED):
    words, rounds = choose_removed_words(text, num_rounds, seed)
    return [build_round(words, removed_indices) for removed_indices in rounds]
