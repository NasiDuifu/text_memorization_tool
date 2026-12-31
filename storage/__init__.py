"""
Saves and loads what the user wants to keep after the app closes. Each kind of data
has its own file here, which also describes the data's format:
    - settings.py: the user's settings. The keybinds are in keybinds.py.
    - sessions.py: the user's saved sessions.
    - past_texts.py: the texts that the user has memorized lately.

They use two smaller files that would work in any program:
    - json_files.py: reads and writes files.
    - validation.py: checks values that were loaded from files.

None of these choose where the files are. Whoever uses them gives the path.
"""
