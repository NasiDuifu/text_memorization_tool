/*
 * Holds the user's settings, and saves them. The format is described in
 * storage/settings.py.
 *
 * This only remembers the values. The files that use a setting (like zoom.js) also change
 * how the page looks.
 */

import { showProblems } from "./shared/messages.js";

// Messages about saving are shown here, unless another place is chosen
const settingsProblems = document.getElementById("settings-problems");

// The current settings. Most of them are empty until main.js loads the saved ones.
const settings = {
  theme: null,
  font: null,
  custom_themes: [],
  sidebar_width: 0,
  hidden_sections: [],
  zoom: null,
  text_zoom: null,
  default_rounds: null,
  default_seed: null,
  random_seed: null,
  remember_zoom: null,
  max_past_texts: null,
  keybinds: {},
};

// Finishes when the latest save is done
let lastSave = Promise.resolve();

// Gets one of the settings.
// Input:  name (string) - the setting's name.
// Output: any - its value. Lists and objects shouldn't be changed directly.
export function getSetting(name) {
  return settings[name];
}

// Changes some of the settings, without saving them yet.
// Input:  changes (object) - the new values, using the settings' names.
// Outputs: none.
export function changeSettings(changes) {
  Object.assign(settings, changes);
}

// Saves all of the settings, so that they are kept after the app closes. Each save
// waits for the one before it, so the latest settings are always saved last. If
// they can't be saved, shows a message.
// Input:  problems (element) - where to show the message. If left out, it's shown
//             at the top of the Settings window.
// Output: Promise<boolean> - true if the settings were saved.
export function saveSettings(problems = settingsProblems) {
  // Copy the settings, in case they change before it's this save's turn
  const copy = structuredClone(settings);
  lastSave = lastSave.then(async () => {
    let saved = false;
    try {
      saved = await window.pywebview.api.save_settings(copy);
    } catch (error) {
      console.error(error);
    }
    showProblems(saved ? [] : ["Your settings couldn't be saved."], problems);
    return saved;
  });
  return lastSave;
}
