"""
Builds memorization sets from the text that someone wants to memorize. It doesn't
depend on the rest of the app, so this folder can be copied into other programs.

A memorization set is a list of rounds. Every round shows the same text, but with
words blanked out. Round 0 always shows the full text. There are two methods, and
each one has its own file:
    - word_removal.py: each round blanks out more words than the one before it.
    - chunking.py: the text is split into chunks, and there's a round for each one.

Each method has one function that builds the text of the rounds, and one that only
chooses which words they remove. The second one is for programs that show the blanks in
their own way.

Both of them use words.py, which splits text into words and blanks them out.
"""
