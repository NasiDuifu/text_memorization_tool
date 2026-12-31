"""
Connects the page to the rest of the code:
    - page_api.py: the functions that the page can call.
    - input_checks.py: checks what the user entered.
    - input_conversion.py: turns what the user entered into rounds and sessions.

What the user entered is called the "inputs". It's a dict that depends on the
memorization method:
    - Word removal: "text", "num_rounds", and "seed". All of them are str.
    - Chunking: "num_chunks" (str), "chunks" (a list with the text of each chunk),
      and "mode" (which is described in memorization/chunking.py).
"""
