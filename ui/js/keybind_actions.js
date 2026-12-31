/*
 * Does the actions that have keybinds when the user presses their keys.
 */

import { switchMethod, switchMode } from "./home_inputs.js";
import { changeRound, goToFirstRound, goToLastRound, startPeek } from "./rounds.js";
import { getSetting } from "./saved_settings.js";
import { homeScreen, memorizationScreen } from "./screens.js";
import { openMainSettings } from "./settings_window.js";
import { getKeybind, isNeededForTyping } from "./shared/keys.js";
import { toggleSidebar } from "./sidebar.js";
import { openUiSettings } from "./ui_settings_window.js";
import { resetZoom, zoomBy } from "./zoom.js";

// The keybinds of the zoom that is built into the window, which is never used
const BUILT_IN_ZOOM_KEYBINDS = ["Ctrl+Plus", "Ctrl+Minus", "Ctrl+0"];

const sendButton = document.getElementById("send-button");
const saveSessionButton = document.getElementById("save-session-button");
const exitButton = document.getElementById("exit-button");

// What each keybind action does, using the names in storage/keybinds.py:
//     "run": the function that does it.
//     "screen": the screen that it works on. If left out, it works on both.
//     "repeats": whether holding the keys down does it again.
//     "worksInWindows": whether it works while a window or popup is open.
const KEYBIND_ACTIONS = {
  start: { screen: homeScreen, run: () => sendButton.click() },
  save_session: { screen: homeScreen, run: () => saveSessionButton.click() },
  switch_method: { screen: homeScreen, run: switchMethod },
  switch_mode: { screen: homeScreen, run: switchMode },
  previous_round: { screen: memorizationScreen, repeats: true, run: () => changeRound(-1) },
  next_round: { screen: memorizationScreen, repeats: true, run: () => changeRound(1) },
  first_round: { screen: memorizationScreen, run: goToFirstRound },
  last_round: { screen: memorizationScreen, run: goToLastRound },
  peek: { screen: memorizationScreen, run: startPeek },
  exit: { screen: memorizationScreen, run: () => exitButton.click() },
  zoom_in: { repeats: true, worksInWindows: true, run: () => zoomBy(1) },
  zoom_out: { repeats: true, worksInWindows: true, run: () => zoomBy(-1) },
  zoom_reset: { worksInWindows: true, run: resetZoom },
  sidebar: { run: toggleSidebar },
  settings: { run: openMainSettings },
  ui_settings: { run: openUiSettings },
};

// Finds the action that has a keybind.
// Input:  keybind (string) - the keybind.
// Output: object or undefined - the action from KEYBIND_ACTIONS, or undefined if no action
//         has the keybind.
function findAction(keybind) {
  const keybinds = getSetting("keybinds");
  const name = Object.keys(keybinds).find((action) => keybinds[action] === keybind);
  return KEYBIND_ACTIONS[name];
}

// Checks whether an action can be used right now, based on what's being shown.
// Input:  action (object) - the action from KEYBIND_ACTIONS.
// Output: boolean - true if it can be used.
function isActionAvailable(action) {
  const isOnOtherScreen = action.screen !== undefined && action.screen.hidden;
  const isWindowOpen = document.querySelector("dialog[open]") !== null;
  return !isOnOtherScreen && (action.worksInWindows || !isWindowOpen);
}

// Does the action whose keybind is being pressed, if there is one.
// Input:  event (KeyboardEvent) - the key press.
// Outputs: none.
function useKeybind(event) {
  const keybind = event.defaultPrevented ? null : getKeybind(event);
  if (keybind === null) {
    return;
  }
  if (BUILT_IN_ZOOM_KEYBINDS.includes(keybind)) {
    event.preventDefault();
  }
  if (isNeededForTyping(keybind, event.target)) {
    return;
  }

  const action = findAction(keybind);
  if (!action || !isActionAvailable(action)) {
    return;
  }

  // Holding the keys down only repeats some of the actions
  event.preventDefault();
  if (!event.repeat || action.repeats) {
    action.run();
  }
}

// Connects the keybinds.
// Inputs: none.
// Outputs: none.
export function connectKeybinds() {
  window.addEventListener("keydown", useKeybind);
}
