# Text Memorization Tool

This is a desktop app for helping people memorize sentences or large chunks of text, like Bible verses.

## Features
- Two memorization modes: Word Removal and Chunking
    - Word Removal randomly removes words from the input text based on a seed (default value 1) and number of rounds. The amount of words removed is based on the number of rounds specified.
    - Chunking allows the user to split the text into desired chunks. In this mode, for the nth round, the nth chunk can be hidden (Hide One) or shown alone (Show One).
- Autosaving of text used in previous sessions (default 5 unique texts).
- Save the sessions you create for use in the future.
- Zoom ability to resize the UI.
- Ability to change the color theme of the program, with 10 default themes and the ability to make a custom theme.
- Ability to change the font used by the program, with 10 default fonts and the ability to use fonts saved on your computer.
- Various keybinds for various actions, which can be changed to the user's liking.

## Installation
Download the installation file that corresponds with your device, and run it (currently Windows only). Alternatively, if the code is downloaded/cloned, the program can be run using the following commands:

<ins>Windows</ins>
```
py -m pip install -r requirements.txt

py memorization_app.py
```
<ins>Linux</ins>
```
python3 -m venv .venv

source .venv/bin/activate

pip install -r requirements.txt "pywebview[qt]"

python memorization_app.py
```

<ins>macOS</ins>
```
python3 -m venv .venv

source .venv/bin/activate

pip install -r requirements.txt

python memorization_app.py
```

### Requirements
<ins>Windows</ins>
- 64-bit Windows 10 or newer
- Microsoft WebView2, which most computers already have. The installer adds it if it's missing, which needs an internet connection.

## Basic Usage
1. Choose **Word Removal** or **Chunking**.
2. Enter your text. For Word Removal, also enter the number of rounds.
3. Click **Start**. Round 0 shows the full text.
4. Read or say the text, then go to the next round with the arrow buttons or keys.
5. If you get stuck, hold **P** to peek at the full text.

| Action | Keybind |
|---|---|
| Start | `Ctrl+Enter` |
| Previous / next round | `←` / `→` |
| First / last round | `Home` / `End` |
| Peek at the full text | Hold `P` |
| Exit to the home screen | `Ctrl+Backspace` |
| Save session | `Ctrl+S` |
| Open or close the sidebar | `Ctrl+B` |
| Zoom in / out / reset | `Ctrl+Plus` / `Ctrl+Minus` / `Ctrl+0` |

The rest are in **Menu > Settings > Keybinds**.

## AI Disclaimer
This application was developed using Claude. Claude performed code creation and some testing, and I reviewed the code and comments and performed my own tests to confirm the program functions and looks the way I intend.
