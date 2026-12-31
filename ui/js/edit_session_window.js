/*
 * The Edit Session window, which changes or deletes a saved session.
 */

import { connectChunkInputs, fillChunkInputs, getChunkInputs } from "./chunk_inputs.js";
import { openDeletePopup } from "./popups.js";
import { chooseSessionName } from "./session_names.js";
import { updateSessions } from "./sessions.js";
import { showProblems } from "./shared/messages.js";
import { connectWindow } from "./shared/windows.js";

const editSessionDialog = document.getElementById("edit-session-dialog");
const editSessionForm = document.getElementById("edit-session-form");
const editSessionCloseButton = document.getElementById("edit-session-close-button");
const editNameInput = document.getElementById("edit-name-input");
const editRoundsInput = document.getElementById("edit-rounds-input");
const editSeedInput = document.getElementById("edit-seed-input");
const editTextInput = document.getElementById("edit-text-input");
const editChunkInputs = {
  countInput: document.getElementById("edit-chunks-input"),
  modeDropdown: document.getElementById("edit-mode-dropdown"),
  list: document.getElementById("edit-chunk-list"),
};
const editSessionProblems = document.getElementById("edit-session-problems");
const editSessionSubmitButton = document.getElementById("edit-session-submit-button");
const deleteSessionButton = document.getElementById("delete-session-button");

// The session that is open in the window
let editedSession = null;

// Opens the window.
// Input:  session (object) - the session to edit.
// Outputs: none.
export function openEditSession(session) {
  editedSession = session;
  editNameInput.value = session.name;
  if ("chunks" in session) {
    editSessionForm.dataset.method = "chunks";
    fillChunkInputs(editChunkInputs, session);
  } else {
    editSessionForm.dataset.method = "words";
    editRoundsInput.value = session.num_rounds;
    editSeedInput.value = session.seed;
    editTextInput.value = session.text;
  }
  showProblems([], editSessionProblems);
  editSessionDialog.showModal();

  // Start at the top of the text, instead of where the last one was scrolled to
  editTextInput.scrollTop = 0;
}

// Gets what the user entered, except for the name.
// Inputs: none.
// Output: object - what they entered, in the format described in app/__init__.py.
function getEditInputs() {
  if ("chunks" in editedSession) {
    return getChunkInputs(editChunkInputs);
  }
  return {
    text: editTextInput.value,
    num_rounds: editRoundsInput.value,
    seed: editSeedInput.value,
  };
}

// Checks what the user entered.
// Input:  inputs (object) - what they entered, except for the name.
// Output: Promise<array of strings> - messages saying what needs to be fixed. Empty if
//         everything is valid.
async function findEditProblems(inputs) {
  try {
    return await window.pywebview.api.check_inputs(inputs);
  } catch (error) {
    console.error(error);
    return ["Something went wrong while checking the session."];
  }
}

// Saves the changes to the session, and closes the window. If they can't be saved, the
// window stays open and shows a message.
// Inputs: inputs (object) - what the user entered, except for the name.
//         name (string) - the session's name.
//         overwrite (boolean) - whether to replace other sessions with this name.
// Outputs: none.
async function saveEditedSession(inputs, name, overwrite) {
  editSessionSubmitButton.disabled = true;
  const wasSaved = await updateSessions(
    window.pywebview.api.edit_session(editedSession, name, inputs, overwrite),
    "The session couldn't be saved.",
    editSessionProblems
  );
  editSessionSubmitButton.disabled = false;
  if (wasSaved) {
    editSessionDialog.close();
  }
}

// Checks what the user entered, and then continues saving the changes. If anything
// isn't valid, shows what needs to be fixed.
// Input:  event (SubmitEvent) - from the button or the Enter key.
// Outputs: none.
async function submitEditedSession(event) {
  // Stop the page from reloading, which is what forms normally do
  event.preventDefault();
  const inputs = getEditInputs();
  editSessionSubmitButton.disabled = true;
  const problems = await findEditProblems(inputs);
  editSessionSubmitButton.disabled = false;

  showProblems(problems, editSessionProblems);
  if (problems.length > 0) {
    editSessionProblems.scrollIntoView({ block: "nearest" });
    return;
  }
  chooseSessionName(editNameInput, editedSession.name, editedSession, (name, overwrite) =>
    saveEditedSession(inputs, name, overwrite)
  );
}

// Deletes the session, and closes the window. If it can't be deleted, the window stays
// open and shows a message.
// Inputs: none.
// Outputs: none.
async function deleteSession() {
  const wasDeleted = await updateSessions(
    window.pywebview.api.delete_session(editedSession),
    "The session couldn't be deleted.",
    editSessionProblems
  );
  if (wasDeleted) {
    editSessionDialog.close();
  }
}

// Connects the window.
// Inputs: none.
// Outputs: none.
export function connectEditSessionWindow() {
  connectWindow(editSessionDialog, editSessionCloseButton);
  connectChunkInputs(editChunkInputs);
  editSessionForm.addEventListener("input", () => showProblems([], editSessionProblems));
  editSessionForm.addEventListener("submit", submitEditedSession);
  deleteSessionButton.addEventListener("click", () => {
    openDeletePopup(editedSession.name, deleteSession);
  });
}
