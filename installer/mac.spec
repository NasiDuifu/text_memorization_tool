"""
Tells PyInstaller how to make the Mac app, "Text Memorization Tool.app". It contains the
app, its page, the libraries that it uses, and Python itself, so it works on Macs without
Python.

This only works on a Mac. GitHub runs it, as described in .github/workflows/build-mac.yml.
PyInstaller provides Analysis, PYZ, EXE, COLLECT, BUNDLE, and SPECPATH (the folder that
this file is in), which is why they aren't imported.
"""

import re
import sysconfig
from importlib.metadata import distribution
from pathlib import Path

INSTALLER_FOLDER = Path(SPECPATH)
PROJECT_FOLDER = INSTALLER_FOLDER.parent

# The name that macOS uses to recognize the app. Keep it the same in every version.
BUNDLE_ID = "io.github.nasiduifu.text-memorization-tool"

# The libraries that are included with the Mac app. Their licenses are included too. The
# license of proxy_tools is in the "licenses" folder instead, since it doesn't come with a
# copy.
LIBRARIES = [
    "bottle",
    "fonttools",
    "pyinstaller",
    "pyobjc-core",
    "pyobjc-framework-Cocoa",
    "pyobjc-framework-Quartz",
    "pyobjc-framework-Security",
    "pyobjc-framework-UniformTypeIdentifiers",
    "pyobjc-framework-WebKit",
    "pywebview",
    "typing_extensions",
]


# Reads a value from the top of app.spec, so that the Windows and Mac versions always have
# the same name and version.
# Inputs: text (str) - the contents of app.spec.
#         name (str) - the value's name, like "VERSION".
# Output: str - the value.
# Raises: ValueError if it isn't there.
def read_value(text, name):
    match = re.search(rf'^{name} = "(.+)"$', text, re.MULTILINE)
    if match is None:
        raise ValueError(f"{name} wasn't found in app.spec.")
    return match[1]


# Finds the license files of a library.
# Input:  library (str) - the library's name.
# Output: list[str] - the paths of the files. Empty if the library doesn't have any.
def find_license_files(library):
    return [
        str(file.locate())
        for file in distribution(library).files
        if re.match("LICENSE|COPYING|AUTHORS", file.name, re.IGNORECASE)
    ]


# Lists all of the license files to include with the app. If a library doesn't have one,
# this shows a warning instead of stopping, so that the app can still be tested.
# Inputs: none.
# Output: list[tuple[str, str]] - where each file is, and which folder of the app it
#         should be copied to.
def list_licenses():
    python_license = Path(sysconfig.get_path("stdlib")) / "LICENSE.txt"
    licenses = [
        (str(INSTALLER_FOLDER / "licenses" / "proxy_tools.txt"), "licenses"),
        (str(python_license), "licenses/python"),
    ]
    for library in LIBRARIES:
        files = find_license_files(library)
        if not files:
            print(f"::warning::No license was found for {library}.")
        for file in files:
            licenses.append((file, f"licenses/{library}"))
    return licenses


# Get the app's name and version
app_spec = (INSTALLER_FOLDER / "app.spec").read_text(encoding="utf-8")
APP_NAME = read_value(app_spec, "APP_NAME")
VERSION = read_value(app_spec, "VERSION")

# Find all of the code that the app uses, and add the page and the licenses. setuptools is
# left out because the app never uses it.
analysis = Analysis(
    [str(PROJECT_FOLDER / "memorization_app.py")],
    pathex=[str(PROJECT_FOLDER)],
    datas=[(str(PROJECT_FOLDER / "ui"), "ui"), *list_licenses()],
    excludes=["setuptools"],
)

# Make the file that opens the app. console=False makes it a normal app with a window.
exe = EXE(
    PYZ(analysis.pure),
    analysis.scripts,
    exclude_binaries=True,
    name=APP_NAME,
    console=False,
)

# Put everything in one folder, and turn it into a Mac app. The oldest macOS that it can
# run on is the oldest one that the included Python supports.
BUNDLE(
    COLLECT(exe, analysis.binaries, analysis.datas, name=APP_NAME),
    name=f"{APP_NAME}.app",
    icon=str(INSTALLER_FOLDER / "icon.icns"),
    bundle_identifier=BUNDLE_ID,
    version=VERSION,
    info_plist={
        "CFBundleVersion": VERSION,
        "LSMinimumSystemVersion": sysconfig.get_config_var("MACOSX_DEPLOYMENT_TARGET"),
        # The page comes from the app itself, which macOS sees as a local website
        "NSAppTransportSecurity": {"NSAllowsLocalNetworking": True},
    },
)
