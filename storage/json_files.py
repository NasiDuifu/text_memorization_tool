"""
Reads and writes JSON files. JSON is a way of writing lists, dicts, text, and numbers
as plain text.
"""

import json


# Reads a JSON file.
# Input:  path (Path) - the file.
# Output: any - the data in the file.
# Raises: OSError if the file is missing or can't be opened (it's a FileNotFoundError
#         if it's missing), or ValueError if its contents are damaged.
def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


# Reads a JSON file, or uses a default if that isn't possible.
# Inputs: path (Path) - the file.
#         default (any) - what to use if the file is missing or can't be read.
# Output: any - the data in the file, or the default.
def read_json_or_default(path, default):
    try:
        return read_json(path)
    except (OSError, ValueError):
        return default


# Writes data to a JSON file, replacing the file if there already is one. The file's
# folder is made if it doesn't exist.
# Inputs: path (Path) - the file.
#         data (any) - the data, made of lists, dicts, text, numbers, and so on.
# Outputs: none.
# Raises:  OSError if the file can't be written.
def write_json(path, data):
    text = json.dumps(data, indent=2)

    # Write to a temporary file first, so that the saved data isn't damaged if the
    # app closes partway through
    temporary_path = path.with_suffix(".tmp")
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary_path.write_text(text, encoding="utf-8")
    temporary_path.replace(path)
