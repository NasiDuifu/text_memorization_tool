"""
Builds the installer. This only works on Windows. It makes two things in "dist":
    - "Text Memorization Tool": the app folder, which lets the app run on computers that
      don't have Python. It's described in app.spec.
    - "TextMemorizationTool-Setup-<version>.exe": the installer, which is the only file
      that other people need. It's described in setup.iss.

To set up the build tools, which only has to be done once, install Inno Setup 6 from
https://jrsoftware.org/isdl.php, and run these in the project's folder:
    py -m venv .venv
    .venv\\Scripts\\python -m pip install -r installer\\requirements.txt

To build (if the app was opened from "dist", close it first):
    .venv\\Scripts\\python installer\\build.py
"""

import os
import subprocess
import sys
import urllib.request
from pathlib import Path

INSTALLER_FOLDER = Path(__file__).resolve().parent
PROJECT_FOLDER = INSTALLER_FOLDER.parent

# Where the finished files go, and where the temporary files go
OUTPUT_FOLDER = PROJECT_FOLDER / "dist"
WORK_FOLDER = PROJECT_FOLDER / "build"

# Microsoft's setup for WebView2. The installer uses it on computers without WebView2.
WEBVIEW2_URL = "https://go.microsoft.com/fwlink/p/?LinkId=2124703"
WEBVIEW2_PATH = WORK_FOLDER / "MicrosoftEdgeWebview2Setup.exe"

# The folders that Inno Setup can be installed in: for one user, or for all of them
INNO_SETUP_FOLDERS = [
    Path(os.environ["LOCALAPPDATA"]) / "Programs" / "Inno Setup 6",
    Path(os.environ["ProgramFiles(x86)"]) / "Inno Setup 6",
]


# Builds the app folder with PyInstaller, replacing the last one.
# Inputs: spec_path (Path) - the file that describes the app folder.
#         output_folder (Path) - where to put the app folder.
#         work_folder (Path) - where to put temporary files.
# Outputs: none.
# Raises:  subprocess.CalledProcessError if it couldn't be built.
def build_app_folder(spec_path, output_folder, work_folder):
    command = [sys.executable, "-m", "PyInstaller", str(spec_path)]
    command += ["--distpath", str(output_folder), "--workpath", str(work_folder)]
    command += ["--noconfirm", "--clean", "--log-level", "WARN"]
    subprocess.run(command, check=True)


# Checks that a program was really made by Microsoft and hasn't been changed.
# Input:  path (Path) - the program.
# Output: bool - True if Windows trusts its signature and it's Microsoft's.
def is_signed_by_microsoft(path):
    # The path is passed separately, so that PowerShell can't mistake it for a command
    command = (
        "$signature = Get-AuthenticodeSignature -LiteralPath $env:FILE_TO_CHECK; "
        "$signature.Status; $signature.SignerCertificate.Subject"
    )
    result = subprocess.run(
        ["powershell", "-NoProfile", "-Command", command],
        env={**os.environ, "FILE_TO_CHECK": str(path)},
        capture_output=True,
        text=True,
    )
    status, _, signer = result.stdout.partition("\n")
    return status.strip() == "Valid" and "O=Microsoft Corporation" in signer


# Downloads a program made by Microsoft, unless it was already downloaded.
# Inputs: url (str) - where to download it from.
#         path (Path) - where to save it.
# Outputs: none.
# Raises:  OSError if it couldn't be downloaded, or ValueError if it isn't Microsoft's.
def download_microsoft_program(url, path):
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(url, path)
    if not is_signed_by_microsoft(path):
        path.unlink()
        raise ValueError(f"{path.name} isn't signed by Microsoft, so it was deleted.")


# Finds the part of Inno Setup that builds installers.
# Input:  folders (list[Path]) - the folders to look in.
# Output: Path - the program.
# Raises: FileNotFoundError if it isn't in any of them.
def find_inno_setup(folders):
    for folder in folders:
        program = folder / "ISCC.exe"
        if program.exists():
            return program
    raise FileNotFoundError(
        "Inno Setup 6 wasn't found. It can be installed from "
        "https://jrsoftware.org/isdl.php"
    )


# Builds the installer with Inno Setup.
# Inputs: inno_setup (Path) - the program from find_inno_setup.
#         script_path (Path) - the file that describes the installer.
# Outputs: none.
# Raises:  subprocess.CalledProcessError if it couldn't be built.
def build_installer(inno_setup, script_path):
    # /Qp only shows warnings and errors
    subprocess.run([str(inno_setup), "/Qp", str(script_path)], check=True)


# Builds everything.
# Inputs: none.
# Outputs: none.
def main():
    # Look for Inno Setup first, so that a missing one is noticed right away
    inno_setup = find_inno_setup(INNO_SETUP_FOLDERS)

    print("Building the app folder...", flush=True)
    build_app_folder(INSTALLER_FOLDER / "app.spec", OUTPUT_FOLDER, WORK_FOLDER)

    print("Building the installer...", flush=True)
    download_microsoft_program(WEBVIEW2_URL, WEBVIEW2_PATH)
    build_installer(inno_setup, INSTALLER_FOLDER / "setup.iss")

    print(f"Done. Everything is in {OUTPUT_FOLDER}")


if __name__ == "__main__":
    main()
