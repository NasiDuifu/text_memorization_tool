"""
Tells PyInstaller how to make the app folder. The folder contains the app, its page, the
libraries that it uses, and Python itself, so it works on computers without Python.

build.py runs this file. PyInstaller provides Analysis, PYZ, EXE, COLLECT, and SPECPATH
(the folder that this file is in), which is why they aren't imported.
"""

import re
import sys
from importlib.metadata import distribution
from pathlib import Path

from PyInstaller.utils.win32.versioninfo import (
    FixedFileInfo,
    StringFileInfo,
    StringStruct,
    StringTable,
    VarFileInfo,
    VarStruct,
    VSVersionInfo,
)

# What Windows shows about the app. Change the version here before making a new installer.
APP_NAME = "Text Memorization Tool"
VERSION = "1.0.0"
PUBLISHER = "NasiDuifu"

INSTALLER_FOLDER = Path(SPECPATH)
PROJECT_FOLDER = INSTALLER_FOLDER.parent

# The libraries that are included with the app. Their licenses ask for a copy of the
# license to be included too. The libraries that don't come with a copy of theirs, which
# are proxy_tools and WebView2, have one in the "licenses" folder instead.
LIBRARIES = [
    "bottle",
    "cffi",
    "clr_loader",
    "fonttools",
    "pycparser",
    "pyinstaller",
    "pythonnet",
    "pywebview",
    "typing_extensions",
]


# Finds the license files of a library.
# Input:  library (str) - the library's name.
# Output: list[str] - the paths of the files.
# Raises: FileNotFoundError if the library doesn't have any.
def find_license_files(library):
    files = [
        str(file.locate())
        for file in distribution(library).files
        if re.match("LICENSE|COPYING|AUTHORS", file.name)
    ]
    if not files:
        raise FileNotFoundError(f"No license was found for {library}.")
    return files


# Lists all of the license files to include with the app.
# Inputs: none.
# Output: list[tuple[str, str]] - where each file is, and which folder of the app it
#         should be copied to.
def list_licenses():
    licenses = [(str(INSTALLER_FOLDER / "licenses"), "licenses")]
    licenses.append((str(Path(sys.base_prefix) / "LICENSE.txt"), "licenses/python"))
    for library in LIBRARIES:
        for file in find_license_files(library):
            licenses.append((file, f"licenses/{library}"))
    return licenses


# Writes the details that Windows shows in the app's Properties window and in the Task
# Manager.
# Inputs: name (str) - the app's name.
#         version (str) - the app's version, like "1.0.0".
#         publisher (str) - who made the app.
# Output: VSVersionInfo - the details, in the format that PyInstaller uses.
def build_version_info(name, version, publisher):
    # Windows needs four numbers, so 1.0.0 becomes 1.0.0.0
    numbers = tuple(int(number) for number in version.split(".")) + (0,)

    # "040904B0" and [1033, 1200] both mean that the details are in English
    details = {
        "CompanyName": publisher,
        "FileDescription": name,
        "FileVersion": version,
        "ProductName": name,
        "ProductVersion": version,
    }
    strings = [StringStruct(key, value) for key, value in details.items()]
    return VSVersionInfo(
        ffi=FixedFileInfo(filevers=numbers, prodvers=numbers),
        kids=[
            StringFileInfo([StringTable("040904B0", strings)]),
            VarFileInfo([VarStruct("Translation", [1033, 1200])]),
        ],
    )


# Find all of the code that the app uses, and add the page and the licenses. setuptools is
# left out because one of the libraries mentions it, but the app never uses it.
analysis = Analysis(
    [str(PROJECT_FOLDER / "memorization_app.py")],
    pathex=[str(PROJECT_FOLDER)],
    datas=[(str(PROJECT_FOLDER / "ui"), "ui"), *list_licenses()],
    excludes=["setuptools"],
)

# Make the file that opens the app. console=False stops a black text window from opening
# along with it.
exe = EXE(
    PYZ(analysis.pure),
    analysis.scripts,
    exclude_binaries=True,
    name=APP_NAME,
    icon=str(INSTALLER_FOLDER / "icon.ico"),
    version=build_version_info(APP_NAME, VERSION, PUBLISHER),
    console=False,
)

# Put everything in one folder
COLLECT(exe, analysis.binaries, analysis.datas, name=APP_NAME)
