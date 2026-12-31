"""
Checks values that were loaded from a file, since the file could be damaged or
edited. The functions that start with "clean" replace a bad value with a default.
"""


# Checks whether a value is text that fully matches a pattern.
# Inputs: value (any) - the value to check.
#         pattern (re.Pattern) - the pattern it should match.
# Output: bool - True if the value is text that matches.
def matches(value, pattern):
    return isinstance(value, str) and pattern.fullmatch(value) is not None


# Checks whether a value is a whole number in a range. True and False also count as
# whole numbers in Python, so this checks the exact type.
# Inputs: value (any) - the value to check.
#         allowed (range) - the numbers that are allowed.
# Output: bool - True if the value is one of the numbers.
def is_number_in(value, allowed):
    return type(value) is int and value in allowed


# Makes sure a value is text.
# Inputs: value (any) - the value to check.
#         default (str) - what to use if it isn't text.
# Output: str - the value, or the default.
def clean_text(value, default):
    return value if isinstance(value, str) else default


# Makes sure a value is text that fully matches a pattern.
# Inputs: value (any) - the value to check.
#         pattern (re.Pattern) - the pattern it should match.
#         default (str) - what to use if it doesn't match.
# Output: str - the value, or the default.
def clean_matching_text(value, pattern, default):
    return value if matches(value, pattern) else default


# Makes sure a value is a whole number in a range.
# Inputs: value (any) - the value to check.
#         allowed (range) - the numbers that are allowed.
#         default (int) - what to use if it isn't one of the numbers.
# Output: int - the value, or the default.
def clean_number(value, allowed, default):
    return value if is_number_in(value, allowed) else default
