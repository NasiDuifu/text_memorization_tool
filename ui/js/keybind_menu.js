/*
 * The Keybinds menu in the Settings window, where the user changes the keybinds. The
 * changes are only used once settings_window.js saves them.
 */

import { openConfirmPopup } from "./popups.js";
import { formatKeybind, getKeybind, isKeybindAllowed } from "./shared/keys.js";
import { showProblems } from "./shared/messages.js";

const keybindRows = document.querySelectorAll("#keybinds-menu [data-action]");
const resetKeybindsButton = document.getElementById("reset-keybinds-button");
const mainSettingsProblems = document.getElementById("main-settings-problems");

// The keybinds in the menu, which might not be saved yet, and the row that is waiting for
// the user to press keys
let editedKeybinds = {};
let recordingRow = null;

// Gets the name of the action in a row of the menu.
// Input:  row (element) - the row.
// Output: string - the name.
function getActionName(row) {
  return row.querySelector("span").textContent;
}

// Shows the keybinds that are being edited.
// Inputs: none.
// Outputs: none.
function showKeybinds() {
  for (const row of keybindRows) {
    const keybind = editedKeybinds[row.dataset.action];
    const button = row.querySelector(".keybind-button");
    const isRecording = row === recordingRow;
    const text = isRecording ? "Press keys\u2026" : formatKeybind(keybind);
    button.textContent = text;
    button.classList.toggle("recording", isRecording);
    button.setAttribute("aria-label", `${getActionName(row)}: ${text}`);
    row.querySelector(".clear-keybind-button").disabled = keybind === "";
  }
}

// Changes some of the keybinds in the menu.
// Input:  changes (object) - the new keybinds, using the names of their actions.
// Outputs: none.
function changeKeybinds(changes) {
  editedKeybinds = { ...editedKeybinds, ...changes };
  showKeybinds();
}

// Starts or stops waiting for the user to press the keys for a keybind.
// Input:  row (element or null) - the row of the keybind, or null to stop.
// Outputs: none.
function setRecordingRow(row) {
  recordingRow = row;
  showProblems([], mainSettingsProblems);
  showKeybinds();
}

// Starts editing keybinds.
// Input:  keybinds (object) - the keybind of each action. It isn't changed.
// Outputs: none.
export function editKeybinds(keybinds) {
  editedKeybinds = { ...keybinds };
  setRecordingRow(null);
}

// Gets the keybinds that are in the menu.
// Inputs: none.
// Output: object - the keybind of each action.
export function getEditedKeybinds() {
  return { ...editedKeybinds };
}

// Changes the keybind of a row. If another row already uses it, a popup asks the user
// first, and the other row is left without one.
// Inputs: row (element) - the row.
//         keybind (string) - the new keybind.
// Outputs: none.
function chooseKeybind(row, keybind) {
  const { action } = row.dataset;
  const other = [...keybindRows].find((otherRow) => (
    otherRow !== row && editedKeybinds[otherRow.dataset.action] === keybind
  ));
  if (!other) {
    changeKeybinds({ [action]: keybind });
    return;
  }
  openConfirmPopup(
    `Use ${formatKeybind(keybind)} for ${getActionName(row)}?`,
    `It's already used for ${getActionName(other)}, which will be left without a keybind.`,
    "Continue",
    () => changeKeybinds({ [other.dataset.action]: "", [action]: keybind })
  );
}

// Changes a keybind to the keys that the user presses, if a row is waiting for them.
// Input:  event (KeyboardEvent) - the key press.
// Outputs: none.
function recordKeybind(event) {
  if (recordingRow === null) {
    return;
  }

  // Stop the keys from doing anything else, like closing the window
  event.preventDefault();
  event.stopPropagation();
  if (event.key === "Escape") {
    setRecordingRow(null);
    return;
  }

  // Keep waiting if the keys can't be used
  const keybind = getKeybind(event);
  if (keybind === null) {
    return;
  }
  if (!isKeybindAllowed(keybind)) {
    showProblems(
      [`${formatKeybind(keybind)} is needed for something else. Please press other keys.`],
      mainSettingsProblems
    );
    return;
  }

  const row = recordingRow;
  setRecordingRow(null);
  chooseKeybind(row, keybind);
}

// Puts the original keybinds back in the menu.
// Inputs: none.
// Outputs: none.
async function resetKeybinds() {
  try {
    editKeybinds(await window.pywebview.api.get_default_keybinds());
  } catch (error) {
    showProblems(["The keybinds couldn't be reset."], mainSettingsProblems);
    console.error(error);
  }
}

// Connects the menu's buttons. Selecting anything else stops waiting for keys.
// Inputs: none.
// Outputs: none.
export function connectKeybindMenu() {
  for (const row of keybindRows) {
    const button = row.querySelector(".keybind-button");

    // Keep the button selected while it's being pressed. Macs don't do this on their own,
    // so clicking it again would start waiting for keys again instead of canceling.
    button.addEventListener("mousedown", (event) => {
      event.preventDefault();
      button.focus();
    });

    button.addEventListener("click", () => {
      button.focus();
      setRecordingRow(row === recordingRow ? null : row);
    });
    button.addEventListener("keydown", recordKeybind);
    button.addEventListener("blur", () => {
      if (row === recordingRow) {
        setRecordingRow(null);
      }
    });
    row.querySelector(".clear-keybind-button").addEventListener("click", () => {
      changeKeybinds({ [row.dataset.action]: "" });
    });
  }
  resetKeybindsButton.addEventListener("click", resetKeybinds);
}
