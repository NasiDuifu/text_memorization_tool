"""
Checks what the user entered, and writes messages about what needs to be fixed. The
format of the inputs is described in __init__.py.
"""

from memorization.chunking import MAX_CHUNKS
from memorization.words import count_words


# Converts text entered by the user into a whole number.
# Input:  value (str) - the text to convert.
# Output: int or None - the number, or None if the text isn't a whole number.
def parse_whole_number(value):
    try:
        return int(value)
    except ValueError:
        return None


# Writes a list of chunk numbers as part of a sentence.
# Input:  numbers (list[int]) - the numbers. There must be at least one.
# Output: str - the text, like "chunk 2", "chunks 2 and 3", or "chunks 2, 3, and 5".
def name_chunks(numbers):
    names = [str(number) for number in numbers]
    if len(names) == 1:
        return f"chunk {names[0]}"
    if len(names) == 2:
        return f"chunks {names[0]} and {names[1]}"
    return f"chunks {', '.join(names[:-1])}, and {names[-1]}"


# Checks the inputs for word removal.
# Inputs: text (str) - the text to memorize.
#         num_rounds (str) - the number of rounds.
#         seed (str) - the seed.
# Output: list[str] - messages saying what needs to be fixed. Empty if all of the
#         inputs are valid.
def find_word_problems(text, num_rounds, seed):
    num_words = count_words(text)
    rounds = parse_whole_number(num_rounds)

    problems = []
    if num_words == 0:
        problems.append("Please enter some text to memorize.")
    if rounds is None or rounds < 1:
        problems.append("Number of rounds must be a whole number of 1 or more.")
    elif num_words > 0 and rounds > num_words:
        problems.append(
            "Number of rounds can't be more than the number of words in the "
            f"text ({num_words})."
        )
    if parse_whole_number(seed) is None:
        problems.append("Seed must be a whole number.")
    return problems


# Checks the inputs for chunking.
# Inputs: num_chunks (str) - the number of chunks.
#         chunks (list[str]) - the text of each chunk.
# Output: list[str] - messages saying what needs to be fixed. Empty if all of the
#         inputs are valid.
def find_chunk_problems(num_chunks, chunks):
    number = parse_whole_number(num_chunks)
    if number is None or not 1 <= number <= MAX_CHUNKS:
        return [f"Number of chunks must be a whole number from 1 to {MAX_CHUNKS}."]

    blank = [
        position
        for position, chunk in enumerate(chunks, start=1)
        if count_words(chunk) == 0
    ]
    if blank:
        return [f"Please enter some text for {name_chunks(blank)}."]
    return []


# Checks the inputs for whichever method they're for.
# Input:  inputs (dict) - the inputs.
# Output: list[str] - messages saying what needs to be fixed. Empty if all of the
#         inputs are valid.
def find_input_problems(inputs):
    if "chunks" in inputs:
        return find_chunk_problems(inputs["num_chunks"], inputs["chunks"])
    return find_word_problems(inputs["text"], inputs["num_rounds"], inputs["seed"])
