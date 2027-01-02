/*
 * The color themes. The colors of the default ones are in css/themes.css. The format of a
 * custom theme is described in storage/settings.py.
 */

import { changeSettings, getSetting, saveSettings } from "./saved_settings.js";
import { convertRgbColor, getBrightness, pickReadableColor } from "./shared/colors.js";

// The theme used when the app opens, or when the current one is deleted. This matches
// storage/settings.py.
export const DEFAULT_THEME = "light";

// The colors that correct answers, and wrong answers and error messages, can have in a custom
// theme. The first one that is easy to read on the theme's background is used.
const CORRECT_COLORS = ["#147a34", "#7bd88f", "#0a3d1a", "#d3f7da"];
const PROBLEM_COLORS = ["#b3261e", "#ff8a80", "#5f0f0a", "#ffdcd8"];

const customThemesSection = document.getElementById("custom-themes");
const customThemeTemplate = document.getElementById("custom-theme-template");
const addThemeButton = document.getElementById("add-theme-button");

// Gets the cards of all of the themes, including the custom ones.
// Inputs: none.
// Output: array of elements - the cards.
function getThemeCards() {
  return [...document.querySelectorAll(".theme-card")];
}

// Finds a custom theme.
// Input:  id (string) - the theme's id, like "custom-1".
// Output: object or undefined - the theme, or undefined if it's not a custom
//             theme.
export function findCustomTheme(id) {
  return getSetting("custom_themes").find((theme) => theme.id === id);
}

// Sets the colors used by an element and everything inside of it.
// Inputs: element (element) - the element to color.
//         theme (object) - has the "background" and "main" colors.
// Outputs: none.
function applyThemeColors(element, { background, main }) {
  element.style.setProperty("--background-color", background);
  element.style.setProperty("--main-color", main);
  element.style.setProperty("--problem-color", pickReadableColor(PROBLEM_COLORS, background));
  element.style.setProperty("--correct-color", pickReadableColor(CORRECT_COLORS, background));

  // Make scrollbars match a light or dark background
  const isDark = getBrightness(background) < getBrightness(main);
  element.style.setProperty("color-scheme", isDark ? "dark" : "light");
}

// Goes back to the colors in css/themes.css after applyThemeColors was used.
// Input:  element (element) - the element that was colored.
// Outputs: none.
function removeThemeColors(element) {
  for (const property of [
    "--background-color", "--main-color", "--problem-color", "--correct-color", "color-scheme",
  ]) {
    element.style.removeProperty(property);
  }
}

// Changes the color theme of the whole app, and marks its card as the current one.
// Input:  name (string) - the theme's name, as written in "data-theme".
// Outputs: none.
export function setTheme(name) {
  changeSettings({ theme: name });
  const page = document.documentElement;
  page.dataset.theme = name;
  const customTheme = findCustomTheme(name);
  if (customTheme) {
    applyThemeColors(page, customTheme);
  } else {
    removeThemeColors(page);
  }
  for (const card of getThemeCards()) {
    card.setAttribute("aria-pressed", String(card.dataset.theme === name));
  }
}

// Changes the color theme, and saves it as the user's choice.
// Input:  name (string) - the theme's name, as written in "data-theme".
// Outputs: none.
function selectTheme(name) {
  setTheme(name);
  saveSettings();
}

// Checks whether there's a theme with a name.
// Input:  name (string) - the theme's name, as written in "data-theme".
// Output: boolean - true if there is.
export function doesThemeExist(name) {
  return getThemeCards().some((card) => card.dataset.theme === name);
}

// Creates the card of a custom theme, which includes its edit button.
// Input:  theme (object) - the theme.
// Output: element - the card.
function createThemeCard(theme) {
  const element = customThemeTemplate.content.firstElementChild.cloneNode(true);
  applyThemeColors(element, theme);
  element.querySelector(".theme-name-text").textContent = theme.name;

  const card = element.querySelector(".theme-card");
  card.dataset.theme = theme.id;
  card.title = theme.name;
  card.setAttribute("aria-pressed", String(theme.id === getSetting("theme")));

  const editButton = element.querySelector(".edit-theme-button");
  editButton.dataset.theme = theme.id;
  editButton.setAttribute("aria-label", `Edit ${theme.name}`);
  return element;
}

// Replaces the custom themes, and shows a card for each one.
// Input:  themes (array of objects) - the themes.
// Outputs: none.
export function setCustomThemes(themes) {
  changeSettings({ custom_themes: themes });
  document.querySelectorAll(".custom-theme").forEach((element) => element.remove());
  addThemeButton.before(...themes.map(createThemeCard));
}

// Adds a custom theme, and switches to it. Its id uses the lowest number that
// isn't being used.
// Input:  theme (object) - the theme's "name", and its "background" and "main"
//             colors.
// Outputs: none.
export function addCustomTheme(theme) {
  let number = 1;
  while (findCustomTheme(`custom-${number}`)) {
    number += 1;
  }
  const id = `custom-${number}`;
  setCustomThemes([...getSetting("custom_themes"), { id, ...theme }]);
  selectTheme(id);

  // Scroll down to the new card, which is always at the end of the section
  customThemesSection.scrollIntoView({ behavior: "smooth", block: "end" });
}

// Changes a custom theme.
// Inputs: id (string) - the theme's id.
//         changes (object) - the theme's new "name", and its "background" and "main"
//             colors.
// Outputs: none.
export function changeCustomTheme(id, changes) {
  setCustomThemes(getSetting("custom_themes").map((theme) =>
    theme.id === id ? { ...theme, ...changes } : theme
  ));
  selectTheme(getSetting("theme"));
}

// Deletes a custom theme. If it's the current theme, switches to the default one.
// Input:  id (string) - the theme's id.
// Outputs: none.
export function deleteCustomTheme(id) {
  setCustomThemes(getSetting("custom_themes").filter((theme) => theme.id !== id));
  selectTheme(getSetting("theme") === id ? DEFAULT_THEME : getSetting("theme"));
}

// Gets the colors of the current theme.
// Inputs: none.
// Output: object - the "background" and "main" colors, like "#e3f0fb".
export function getCurrentColors() {
  // The colors are read from the theme's card, because the app's own colors
  // could be in the middle of fading
  const style = getComputedStyle(document.querySelector('.theme-card[aria-pressed="true"]'));
  return {
    background: convertRgbColor(style.getPropertyValue("--background-color")),
    main: convertRgbColor(style.getPropertyValue("--main-color")),
  };
}

// Checks whether a theme already has a name. Capital letters don't matter.
// Inputs: name (string) - the name to check.
//         ignoredId (string or null) - the id of a theme to skip, or null.
// Output: boolean - true if a default or custom theme has the name.
export function isThemeNameTaken(name, ignoredId) {
  return getThemeCards().some(
    (card) =>
      card.dataset.theme !== ignoredId &&
      card.querySelector(".theme-name").textContent.trim().toLowerCase() === name.toLowerCase()
  );
}

// Creates a name for a new theme, using the lowest number that isn't taken.
// Inputs: none.
// Output: string - the name, like "Custom 1".
export function getAutomaticThemeName() {
  let number = 1;
  while (isThemeNameTaken(`Custom ${number}`, null)) {
    number += 1;
  }
  return `Custom ${number}`;
}

// Connects the cards. This works for every card, including ones that are added later.
// Input:  onEdit (function) - what to do when an edit button is clicked. It's given the
//             theme's id.
// Outputs: none.
export function connectThemeCards(onEdit) {
  document.getElementById("themes-menu").addEventListener("click", (event) => {
    const button = event.target.closest(".theme-card, .edit-theme-button");
    if (button?.matches(".theme-card")) {
      selectTheme(button.dataset.theme);
    } else if (button) {
      onEdit(button.dataset.theme);
    }
  });
}
