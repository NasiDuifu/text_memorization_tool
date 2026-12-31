"""
Splits text into words, and blanks out some of them.

Words keep the punctuation that they're attached to, so "God," is one word. When a
word is blanked out, only its letters and numbers are replaced.
"""

# The string that replaces the text portion of a removed word
BLANK = "_____"


# Splits a text into words on whitespace.
# Input:  text (str) - the text to split.
# Output: list[str] - the words of the text, with punctuation still attached
#         (e.g. "God," is one word).
def split_into_words(text):
    return text.split()


# Splits a word into its leading punctuation, its text, and its trailing
# punctuation. Letters and numbers count as text.
# Input:  word (str) - a single word, possibly with punctuation attached.
# Output: tuple[str, str, str] - (leading punctuation, text, trailing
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


# Counts the words in a text. Numbers count as words, but punctuation on its own
# (like "—") doesn't. For example, "I have 23 apples" has 4 words.
# Input:  text (str) - the text to count the words of.
# Output: int - the number of words.
def count_words(text):
    return len(find_removable_indices(split_into_words(text)))


# Builds the text for a single round, replacing the text of each removed word with
# a blank while keeping its punctuation.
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
