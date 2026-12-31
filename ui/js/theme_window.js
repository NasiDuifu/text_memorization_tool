/*
 * The window for creating or editing a custom theme.
 */

import { openBlankNamePopup, openDeletePopup } from "./popups.js";
import { isColor } from "./shared/colors.js";
import { showProblems } from "./shared/messages.js";
import { connectWindow } from "./shared/windows.js";
import {
  addCustomTheme,
  changeCustomTheme,
  deleteCustomTheme,
  findCustomTheme,
  getAutomaticThemeName,
  getCurrentColors,
  isThemeNameTaken,
} from "./themes.js";

const addThemeButton = document.getElementById("add-theme-button");
const themeDialog = document.getElementById("theme-dialog");
const themeDialogTitle = document.getElementById("theme-dialog-title");
const themeForm = document.getElementById("theme-form");
const themeCloseButton = document.getElementById("theme-close-button");
const nameInput = document.getElementById("name-input");
const backgroundInput = document.getElementById("background-input");
const mainInput = document.getElementById("main-input");
const themeProblems = document.getElementById("theme-problems");
const deleteThemeButton = document.getElementById("delete-theme-button");
const themeSubmitButton = document.getElementById("theme-submit-button");

// The id of the theme being edited, or null when creating a new one
let editedThemeId = null;

// The name that the window started with, which is used if the user leaves it blank
let startingName = "";

// Shows a textbox's color in the circle next to it. If the color isn't valid,
// the circle keeps showing the last valid one.
// Input:  input (element) - the textbox.
// Outputs: none.
function showColor(input) {
  if (isColor(input.value)) {
    input.nextElementSibling.style.backgroundColor = input.value;
  }
}

// Fills in the name and colors, and opens the window.
// Input:  theme (object) - the "name", "background", and "main" to start with.
// Outputs: none.
function openThemeDialog(theme) {
  startingName = theme.name;
  nameInput.value = theme.name;
  backgroundInput.value = theme.background;
  mainInput.value = theme.main;
  showColor(backgroundInput);
  showColor(mainInput);
  showProblems([], themeProblems);
  themeDialog.showModal();
}

// Opens the window for creating a theme, starting with an automatic name and the
// current theme's colors.
// Inputs: none.
// Outputs: none.
function openCreateTheme() {
  editedThemeId = null;
  themeDialogTitle.textContent = "Create Theme";
  themeSubmitButton.textContent = "Create Theme";
  deleteThemeButton.hidden = true;
  openThemeDialog({ name: getAutomaticThemeName(), ...getCurrentColors() });
}

// Opens the window for editing a custom theme.
// Input:  id (string) - the theme's id.
// Outputs: none.
export function openEditTheme(id) {
  editedThemeId = id;
  themeDialogTitle.textContent = "Edit Theme";
  themeSubmitButton.textContent = "Apply Changes";
  deleteThemeButton.hidden = false;
  openThemeDialog(findCustomTheme(id));
}

// Keeps a "#" at the start of a color while the user types, pastes, or deletes,
// and updates the circle next to it. A blank textbox stays blank.
// Input:  event (InputEvent) - the change to the textbox.
// Outputs: none.
function handleColorInput(event) {
  const input = event.target;
  const removeExtras = (text) => text.replace(/[#\s]/g, "");
  const isBlank = input.value.trim() === "";
  const color = isBlank ? "" : "#" + removeExtras(input.value);

  // Changing the text moves the typing position to the end, so put it back to
  // where it was. It's never before the "#".
  if (color !== input.value) {
    const charactersAfter = removeExtras(input.value.slice(input.selectionStart)).length;
    input.value = color;
    const position = Math.max(Math.min(1, color.length), color.length - charactersAfter);
    input.setSelectionRange(position, position);
  }

  showColor(input);
  showProblems([], themeProblems);
}

// Checks a theme before it's saved. A blank name is allowed.
// Inputs: theme (object) - the theme's "name", and its "background" and "main" colors.
//         ignoredId (string or null) - the id of a theme that can have the same name, or
//             null.
// Output: array of strings - messages saying what needs to be fixed. Empty if everything
//         is valid.
function findThemeProblems({ name, background, main }, ignoredId) {
  const problems = [];
  if (isThemeNameTaken(name, ignoredId)) {
    problems.push(`There's already a theme named "${name}".`);
  }
  if (!isColor(background)) {
    problems.push("Background and Fills must be a color like #1a2b3c.");
  }
  if (!isColor(main)) {
    problems.push("Borders and Text must be a color like #1a2b3c.");
  }
  if (isColor(main) && background.toLowerCase() === main.toLowerCase()) {
    problems.push("The two colors can't be the same.");
  }
  return problems;
}

// Closes the window, and creates or changes the theme.
// Input:  theme (object) - the theme's "name", and its "background" and "main"
//             colors, which must already be valid.
// Outputs: none.
function saveTheme(theme) {
  themeDialog.close();
  if (editedThemeId === null) {
    addCustomTheme(theme);
  } else {
    changeCustomTheme(editedThemeId, theme);
  }
}

// Checks the name and colors. If they aren't valid, the window stays open and shows
// what needs to be fixed. If only the name is blank, a popup warns the user that the
// starting name will be used.
// Input:  event (SubmitEvent) - from the button or the Enter key.
// Outputs: none.
function submitTheme(event) {
  // Stop the page from reloading, which is what forms normally do
  event.preventDefault();
  const theme = {
    name: nameInput.value.trim(),
    background: backgroundInput.value,
    main: mainInput.value,
  };

  const problems = findThemeProblems(theme, editedThemeId);
  showProblems(problems, themeProblems);
  if (problems.length > 0) {
    return;
  }
  if (theme.name === "") {
    openBlankNamePopup(startingName, nameInput, () =>
      saveTheme({ ...theme, name: startingName })
    );
  } else {
    saveTheme(theme);
  }
}

// Closes the window, and deletes the theme being edited.
// Inputs: none.
// Outputs: none.
function deleteTheme() {
  themeDialog.close();
  deleteCustomTheme(editedThemeId);
  addThemeButton.focus();
}

// Connects the window, and the button for adding a theme.
// Inputs: none.
// Outputs: none.
export function connectThemeWindow() {
  addThemeButton.addEventListener("click", openCreateTheme);
  connectWindow(themeDialog, themeCloseButton);
  nameInput.addEventListener("input", () => showProblems([], themeProblems));
  backgroundInput.addEventListener("input", handleColorInput);
  mainInput.addEventListener("input", handleColorInput);
  themeForm.addEventListener("submit", submitTheme);
  deleteThemeButton.addEventListener("click", () => {
    openDeletePopup(findCustomTheme(editedThemeId).name, deleteTheme);
  });
}
