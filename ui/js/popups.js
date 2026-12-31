/*
 * The popups that ask the user whether to continue. Each function opens one of them, and
 * is given what to do if the user continues.
 */

import { connectPopup } from "./shared/windows.js";

const confirmTitle = document.getElementById("confirm-title");
const confirmMessage = document.getElementById("confirm-message");
const confirmContinueButton = document.getElementById("confirm-continue-button");
const overwriteTitle = document.getElementById("overwrite-title");
const overwriteMessage = document.getElementById("overwrite-message");
const blankNameTitle = document.getElementById("blank-name-title");
const deleteTitle = document.getElementById("delete-dialog-title");

// Connect each popup to its buttons. These are the functions that open them.
const showConfirmPopup = connectPopup(
  document.getElementById("confirm-dialog"),
  document.getElementById("confirm-cancel-button"),
  confirmContinueButton
);
const showOverwritePopup = connectPopup(
  document.getElementById("overwrite-dialog"),
  document.getElementById("overwrite-cancel-button"),
  document.getElementById("overwrite-confirm-button")
);
const showBlankNamePopup = connectPopup(
  document.getElementById("blank-name-dialog"),
  document.getElementById("blank-name-cancel-button"),
  document.getElementById("blank-name-continue-button")
);
const showDeletePopup = connectPopup(
  document.getElementById("delete-dialog"),
  document.getElementById("delete-cancel-button"),
  document.getElementById("delete-confirm-button")
);

// Asks the user to confirm a change from the Settings window.
// Inputs: title (string) - the question to ask.
//         message (string) - what will happen.
//         buttonText (string) - the name of the button that continues.
//         onContinue (function) - what to do if the user continues.
// Outputs: none.
export function openConfirmPopup(title, message, buttonText, onContinue) {
  confirmTitle.textContent = title;
  confirmMessage.textContent = message;
  confirmContinueButton.textContent = buttonText;
  showConfirmPopup(onContinue);
}

// Warns the user that saving a session replaces others with the same name.
// Inputs: name (string) - the name of the session that will be replaced.
//         count (number) - how many sessions have the name.
//         nameInput (element) - the name's textbox, to return to when the popup closes.
//         onContinue (function) - what to do if the user continues.
// Outputs: none.
export function openOverwritePopup(name, count, nameInput, onContinue) {
  overwriteTitle.textContent = `Overwrite "${name}"?`;
  overwriteMessage.textContent = count === 1
    ? "There's already a session with this name. It will be replaced."
    : `There are already ${count} sessions with this name. They will all be replaced.`;
  showOverwritePopup(onContinue, nameInput);
}

// Warns the user that a blank name will be replaced.
// Inputs: name (string) - the name that will be used instead.
//         nameInput (element) - the blank textbox, to return to when the popup closes.
//         onContinue (function) - what to do if the user continues.
// Outputs: none.
export function openBlankNamePopup(name, nameInput, onContinue) {
  blankNameTitle.textContent = `Use "${name}"?`;
  showBlankNamePopup(onContinue, nameInput);
}

// Asks the user to confirm that they want to delete something.
// Inputs: name (string) - the name of what will be deleted.
//         onContinue (function) - deletes it.
// Outputs: none.
export function openDeletePopup(name, onContinue) {
  deleteTitle.textContent = `Delete ${name}?`;
  showDeletePopup(onContinue);
}
