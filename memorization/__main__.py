"""
Lets the word removal method be used in the terminal, without the app's window. To
start it, run "py -m memorization" in the project's folder.
"""

from .word_removal import build_memorization_set
from .words import count_words


# Asks the user for a text, until they enter one with at least one word.
# Inputs: none (reads from the terminal).
# Output: str - the text.
def ask_for_text():
    while True:
        text = input("Enter the text to memorize: ")
        if count_words(text) >= 1:
            return text
        print("Please enter some text to memorize.")


# Asks the user for a number of rounds, until they enter one that's allowed.
# Input:  max_rounds (int) - the largest number that's allowed.
# Output: int - the number of rounds.
def ask_for_rounds(max_rounds):
    while True:
        try:
            num_rounds = int(input("Enter the number of rounds: "))
            if 1 <= num_rounds <= max_rounds:
                return num_rounds
        except ValueError:
            pass
        print(
            "Please enter a whole number from 1 to the number of words in the "
            f"text ({max_rounds})."
        )


# Prints each round with a heading, starting from Round 0 (the full text).
# Input:  rounds (list[str]) - the text for each round.
# Outputs: none (prints to the terminal).
def print_rounds(rounds):
    for round_number, round_text in enumerate(rounds):
        print(f"\nRound {round_number}:")
        print(round_text)


# Asks the user for their inputs, and shows the rounds.
# Inputs: none.
# Outputs: none.
def main():
    text = ask_for_text()
    num_rounds = ask_for_rounds(count_words(text))
    print_rounds(build_memorization_set(text, num_rounds))


if __name__ == "__main__":
    main()
