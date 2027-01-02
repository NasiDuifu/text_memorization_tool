/*
 * The Settings window. Its Keybinds menu is in keybind_menu.js, and the menus of its UI
 * Settings tab are in themes.js and font_menu.js.
 */

import { updateStartingInputs } from "./home_inputs.js";
import { connectKeybindMenu, editKeybinds, getEditedKeybinds } from "./keybind_menu.js";
import { closeMenu } from "./menu.js";
import { countPastTexts, limitPastTexts } from "./past_texts.js";
import { openConfirmPopup } from "./popups.js";
import { changeSettings, getSetting, saveSettings } from "./saved_settings.js";
import { showProblems } from "./shared/messages.js";
import { connectTabs } from "./shared/tabs.js";
import { connectWindow } from "./shared/windows.js";

// The most past texts that can be kept. This matches storage/settings.py.
const MAX_PAST_TEXTS = 20;

const mainSettingsButton = document.getElementById("main-settings-button");
const mainSettingsDialog = document.getElementById("main-settings-dialog");
const mainSettingsForm = document.getElementById("main-settings-form");
const mainSettingsCloseButton = document.getElementById("main-settings-close-button");
const settingsTabs = document.getElementById("settings-tabs");
const uiTab = document.getElementById("ui-tab");
const uiTabs = document.getElementById("ui-tabs");
const settingsFooter = document.getElementById("settings-footer");
const defaultRoundsInput = document.getElementById("default-rounds-input");
const defaultSeedInput = document.getElementById("default-seed-input");
const randomSeedSwitch = document.getElementById("random-seed-switch");
const rememberZoomSwitch = document.getElementById("remember-zoom-switch");
const maxPastTextsInput = document.getElementById("max-past-texts-input");
const clearPastTextsButton = document.getElementById("clear-past-texts-button");
const mainSettingsProblems = document.getElementById("main-settings-problems");
const mainSettingsSubmitButton = document.getElementById("main-settings-submit-button");

// Shows one of the window's tabs. This is the function that connectTabs returns.
let showSettingsTab = null;

// Shows the parts of the window that only some of the tabs use: the tabs inside of UI
// Settings, and the Apply Changes button for the others.
// Input:  tab (element) - the tab that is being shown.
// Outputs: none.
function updateTabParts(tab) {
  const isUi = tab === uiTab;
  uiTabs.hidden = !isUi;
  settingsFooter.hidden = isUi;
}

// Turns off the default seed's textbox while random seeds are on, because the
// default seed isn't used then.
// Inputs: none.
// Outputs: none.
function updateDefaultSeedInput() {
  defaultSeedInput.disabled = randomSeedSwitch.checked;
}

// Opens the window at the tab that was used last, and fills in the current settings.
// Inputs: none.
// Outputs: none.
export function openMainSettings() {
  closeMenu();
  defaultRoundsInput.value = getSetting("default_rounds");
  defaultSeedInput.value = getSetting("default_seed");
  randomSeedSwitch.checked = getSetting("random_seed");
  rememberZoomSwitch.checked = getSetting("remember_zoom");
  maxPastTextsInput.value = getSetting("max_past_texts");
  updateDefaultSeedInput();
  editKeybinds(getSetting("keybinds"));
  mainSettingsDialog.showModal();
}

// Opens the window at the UI Settings tab.
// Inputs: none.
// Outputs: none.
export function openUiSettings() {
  openMainSettings();
  showSettingsTab(uiTab);
}

// Gets what the user entered in the window. The settings have the same names as in
// storage/settings.py, but the ones from textboxes are still text.
// Inputs: none.
// Output: object - the settings.
function getEnteredSettings() {
  return {
    default_rounds: defaultRoundsInput.value.trim(),
    default_seed: defaultSeedInput.value.trim(),
    random_seed: randomSeedSwitch.checked,
    remember_zoom: rememberZoomSwitch.checked,
    max_past_texts: maxPastTextsInput.value.trim(),
    keybinds: getEditedKeybinds(),
  };
}

// Checks whether text is a whole number, which can be negative.
// Input:  text (string) - the text.
// Output: boolean - true if it's a whole number.
function isWholeNumber(text) {
  return /^-?[0-9]+$/.test(text);
}

// Checks what the user entered.
// Input:  entered (object) - the settings from getEnteredSettings.
// Output: array of strings - messages saying what needs to be fixed. Empty if everything
//         is valid.
function findSettingProblems(entered) {
  const problems = [];
  if (entered.default_rounds !== "" && !/^0*[1-9][0-9]*$/.test(entered.default_rounds)) {
    problems.push("Default number of rounds must be blank, or a whole number of 1 or more.");
  }

  // The default seed can't be fixed while it's turned off, so it isn't checked then
  if (!isWholeNumber(entered.default_seed) && !entered.random_seed) {
    problems.push("Default seed must be a whole number.");
  }
  if (
    !/^[0-9]+$/.test(entered.max_past_texts) ||
    Number(entered.max_past_texts) > MAX_PAST_TEXTS
  ) {
    problems.push(`Texts to keep must be a whole number from 0 to ${MAX_PAST_TEXTS}.`);
  }
  return problems;
}

// Converts what the user entered into the format that settings are saved in.
// Inputs: entered (object) - the settings from getEnteredSettings, which must be valid.
//         savedSeed (string) - the default seed to keep if the one that was entered isn't
//             valid, which can happen while it's turned off.
// Output: object - the settings, in the format described in storage/settings.py.
function convertSettings(entered, savedSeed) {
  // BigInt removes extra zeros, like in "04", and keeps large numbers exact
  return {
    ...entered,
    default_rounds: entered.default_rounds && String(BigInt(entered.default_rounds)),
    default_seed: isWholeNumber(entered.default_seed)
      ? String(BigInt(entered.default_seed))
      : savedSeed,
    max_past_texts: Number(entered.max_past_texts),
  };
}

// Forgets the oldest past texts. If the change can't be saved, shows a message.
// Input:  limit (number) - how many texts to keep, or 0 to forget all of them.
// Output: Promise<boolean> - true if it worked.
async function forgetPastTexts(limit) {
  const wasSaved = await limitPastTexts(limit);
  showProblems(wasSaved ? [] : ["The past texts couldn't be changed."], mainSettingsProblems);
  return wasSaved;
}

// Saves the settings, starts using them, and closes the window. If they can't be saved,
// the window stays open and shows a message.
// Input:  newSettings (object) - the settings from convertSettings.
// Outputs: none.
async function applyMainSettings(newSettings) {
  // Remember the old settings, to compare them or go back to them
  const oldSettings = {};
  for (const name of Object.keys(newSettings)) {
    oldSettings[name] = getSetting(name);
  }

  changeSettings(newSettings);
  mainSettingsSubmitButton.disabled = true;
  const wasSaved = await saveSettings(mainSettingsProblems);
  mainSettingsSubmitButton.disabled = false;
  if (!wasSaved) {
    changeSettings(oldSettings);
    return;
  }

  updateStartingInputs(oldSettings, newSettings);
  const limit = newSettings.max_past_texts;
  if (countPastTexts() <= limit || await forgetPastTexts(limit)) {
    mainSettingsDialog.close();
  }
}

// Warns the user that some of the past texts will be forgotten.
// Inputs: limit (number) - how many texts will be kept.
//         forgotten (number) - how many texts will be forgotten.
//         onContinue (function) - what to do if the user continues.
// Outputs: none.
function openForgetPopup(limit, forgotten, onContinue) {
  let title = `Keep only ${limit} ${limit === 1 ? "text" : "texts"}?`;
  let message = forgotten === 1
    ? "The oldest past text will be forgotten."
    : `The ${forgotten} oldest past texts will be forgotten.`;
  if (limit === 0) {
    title = "Keep no past texts?";
    message = "All of your past texts will be forgotten.";
  }
  openConfirmPopup(title, message, "Continue", onContinue);
}

// Checks what the user entered, and then saves it. If this makes the app forget any
// past texts, a popup warns the user first.
// Input:  event (SubmitEvent) - from the button or the Enter key.
// Outputs: none.
function submitMainSettings(event) {
  // Stop the page from reloading, which is what forms normally do
  event.preventDefault();

  // Pressing Enter in the Font menu's search line shouldn't apply the other tabs' changes
  if (settingsFooter.hidden) {
    return;
  }

  const entered = getEnteredSettings();
  const problems = findSettingProblems(entered);
  showProblems(problems, mainSettingsProblems);
  if (problems.length > 0) {
    return;
  }

  const newSettings = convertSettings(entered, getSetting("default_seed"));
  const limit = newSettings.max_past_texts;
  const forgotten = countPastTexts() - limit;
  if (forgotten > 0) {
    openForgetPopup(limit, forgotten, () => applyMainSettings(newSettings));
  } else {
    applyMainSettings(newSettings);
  }
}

// Connects the window.
// Inputs: none.
// Outputs: none.
export function connectSettingsWindow() {
  mainSettingsButton.addEventListener("click", openMainSettings);
  connectWindow(mainSettingsDialog, mainSettingsCloseButton);
  showSettingsTab = connectTabs(settingsTabs, updateTabParts);
  connectTabs(uiTabs);
  connectKeybindMenu();
  mainSettingsForm.addEventListener("input", () => showProblems([], mainSettingsProblems));
  mainSettingsForm.addEventListener("submit", submitMainSettings);
  randomSeedSwitch.addEventListener("change", updateDefaultSeedInput);
  clearPastTextsButton.addEventListener("click", () => {
    openConfirmPopup(
      "Clear all past texts?", "This can't be undone.", "Clear", () => forgetPastTexts(0)
    );
  });
}
