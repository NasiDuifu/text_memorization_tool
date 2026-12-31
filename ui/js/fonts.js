/*
 * The app's font. A font's name is either the name of a default font, as written in
 * "data-font" in fonts.css, or "installed:" and then the name of an installed font.
 */

import { loadInstalledFont, unloadFont } from "./font_loading.js";
import { measureDigits } from "./rounds.js";
import { changeSettings, getSetting, saveSettings } from "./saved_settings.js";
import { showProblems } from "./shared/messages.js";

// The font used when the app opens for the first time, or when the user's font can't be
// loaded. This matches storage/settings.py.
export const DEFAULT_FONT = "nunito";

// Goes before the names of installed fonts, to tell them apart from default ones
export const INSTALLED_PREFIX = "installed:";

const uiSettingsProblems = document.getElementById("settings-problems");

// The loaded styles of the current font, if it's an installed one
let currentFontFaces = [];

// Gets the cards of all of the fonts, including the installed ones.
// Inputs: none.
// Output: array of elements - the cards.
export function getFontCards() {
  return [...document.querySelectorAll(".font-card")];
}

// Checks whether a font is an installed one.
// Input:  font (string) - the font's name.
// Output: boolean - true if it's installed, false if it's a default font.
function isInstalledFont(font) {
  return font.startsWith(INSTALLED_PREFIX);
}

// Gets the name that the system uses for an installed font.
// Input:  font (string) - the font's name, like "installed:Arial".
// Output: string - the name, like "Arial".
export function getSystemName(font) {
  return font.slice(INSTALLED_PREFIX.length);
}

// Checks whether a font might be available. Installed fonts are only checked when
// they're loaded.
// Input:  font (string) - the font's name.
// Output: boolean - false if it's a default font that doesn't exist.
export function canFontExist(font) {
  return isInstalledFont(font) || getFontCards().some((card) => card.dataset.font === font);
}

// Changes the font of the whole app, and marks its card as the current one.
// Input:  font (string) - the font's name.
// Output: Promise<boolean> - true, or false if the font couldn't be loaded and the
//         default one is used instead.
export async function setFont(font) {
  changeSettings({ font });
  for (const card of getFontCards()) {
    card.setAttribute("aria-pressed", String(card.dataset.font === font));
  }

  // Load the font if it's an installed one
  let installedFont = null;
  if (isInstalledFont(font)) {
    installedFont = await loadInstalledFont(getSystemName(font));
    const wasReplaced = getSetting("font") !== font;
    if (wasReplaced) {
      return true;
    }
    if (installedFont === null) {
      await setFont(DEFAULT_FONT);
      return false;
    }
  }

  // Use the font. The names of the default fonts are in fonts.css.
  const page = document.documentElement;
  page.dataset.font = font;
  if (installedFont) {
    page.style.setProperty("--font", `"${installedFont.family}"`);
  } else {
    page.style.removeProperty("--font");
  }

  // Unload the last installed font
  unloadFont(currentFontFaces);
  currentFontFaces = installedFont ? installedFont.faces : [];
  measureDigits();
  return true;
}

// Changes the font, and saves it as the user's choice.
// Input:  font (string) - the font's name.
// Outputs: none.
export async function selectFont(font) {
  const wasLoaded = await setFont(font);
  await saveSettings();
  if (!wasLoaded) {
    showProblems([`${getSystemName(font)} couldn't be loaded.`], uiSettingsProblems);
  }
}
