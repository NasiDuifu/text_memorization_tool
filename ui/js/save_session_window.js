/*
 * The Save Session button, and the window that asks for the session's name.
 */

import { getHomeInputs } from "./home_inputs.js";
import { scrollToProblems } from "./screens.js";
import { chooseSessionName } from "./session_names.js";
import { getAutomaticSessionName, updateSessions } from "./sessions.js";
import { showProblems } from "./shared/messages.js";
import { connectWindow } from "./shared/windows.js";

const saveSessionButton = document.getElementById("save-session-button");
const homeProblems = document.getElementById("problems");
const sessionDialog = document.getElementById("session-dialog");
const sessionForm = document.getElementById("session-form");
const sessionCloseButton = document.getElementById("session-close-button");
const sessionNameInput = document.getElementById("session-name-input");
const sessionProblems = document.getElementById("session-problems");
const sessionSubmitButton = document.getElementById("session-submit-button");

// What the user had entered on the home screen when the window opened
let sessionInputs = null;

// Opens the window. If any inputs on the home screen aren't valid, shows what needs to
// be fixed instead, like the Start button does.
// Inputs: none (reads from the home screen).
// Outputs: none.
async function openSaveSession() {
  // Turn off the button so the window can't be opened twice
  saveSessionButton.disabled = true;
  try {
    // Remember what was checked, in case the user types something else meanwhile
    sessionInputs = getHomeInputs();
    const problems = await window.pywebview.api.check_inputs(sessionInputs);
    showProblems(problems, homeProblems);
    if (problems.length > 0) {
      scrollToProblems();
      return;
    }

    sessionNameInput.value = "";
    showProblems([], sessionProblems);
    sessionDialog.showModal();
  } catch (error) {
    showProblems(["Something went wrong while checking the session."], homeProblems);
    console.error(error);
  } finally {
    saveSessionButton.disabled = false;
  }
}

// Saves the new session, and closes the window. If it can't be saved, the window stays
// open and shows a message.
// Inputs: name (string) - the session's name.
//         overwrite (boolean) - whether to replace other sessions with this name.
// Outputs: none.
async function saveNewSession(name, overwrite) {
  sessionSubmitButton.disabled = true;
  const wasSaved = await updateSessions(
    window.pywebview.api.add_session(name, sessionInputs, overwrite),
    "The session couldn't be saved.",
    sessionProblems
  );
  sessionSubmitButton.disabled = false;
  if (wasSaved) {
    sessionDialog.close();
  }
}

// Connects the Save Session button and the window.
// Inputs: none.
// Outputs: none.
export function connectSaveSessionWindow() {
  saveSessionButton.addEventListener("click", openSaveSession);
  connectWindow(sessionDialog, sessionCloseButton);
  sessionNameInput.addEventListener("input", () => showProblems([], sessionProblems));
  sessionForm.addEventListener("submit", (event) => {
    // Stop the page from reloading, which is what forms normally do
    event.preventDefault();
    chooseSessionName(sessionNameInput, getAutomaticSessionName(), null, saveNewSession);
  });
}
