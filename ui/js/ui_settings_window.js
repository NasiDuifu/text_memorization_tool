/*
 * The UI Settings window. Its menus are in themes.js and font_menu.js.
 */

import { connectFontMenu } from "./font_menu.js";
import { closeMenu } from "./menu.js";
import { connectTabs } from "./shared/tabs.js";
import { connectWindow } from "./shared/windows.js";
import { openEditTheme } from "./theme_window.js";
import { connectThemeCards } from "./themes.js";

const uiSettingsButton = document.getElementById("ui-settings-button");
const settingsDialog = document.getElementById("settings-dialog");
const settingsCloseButton = document.getElementById("settings-close-button");

// Opens the window, and closes the menu. While the window is open, the page behind it
// can't be used, and Esc closes it.
// Inputs: none.
// Outputs: none.
export function openUiSettings() {
  closeMenu();
  settingsDialog.showModal();
}

// Connects the window.
// Inputs: none.
// Outputs: none.
export function connectUiSettingsWindow() {
  uiSettingsButton.addEventListener("click", openUiSettings);
  connectWindow(settingsDialog, settingsCloseButton);
  connectTabs(settingsDialog);
  connectThemeCards(openEditTheme);
  connectFontMenu();

  // Each shortcut scrolls to the section that's named in its "data-section"
  for (const shortcut of settingsDialog.querySelectorAll(".settings-shortcuts button")) {
    shortcut.addEventListener("click", () => {
      document.getElementById(shortcut.dataset.section).scrollIntoView({ behavior: "smooth" });
    });
  }
}
