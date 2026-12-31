/*
 * Opens and closes the sidebar, and the lists of its sections. Its width is in
 * sidebar_width.js, and its cards are in sessions.js and past_texts.js.
 */

import { isMenuOpen, moveMenuUp } from "./menu.js";
import { changeSettings, saveSettings } from "./saved_settings.js";

const homeScreen = document.getElementById("home-screen");
const sidebarButton = document.getElementById("sidebar-button");
const sectionButtons = document.querySelectorAll(".section-button");

// Checks whether the sidebar is open.
// Inputs: none.
// Output: boolean - true if it's open.
function isSidebarOpen() {
  return document.body.classList.contains("sidebar-open");
}

// Moves the menu along with the home screen when it scrolls (a small window
// that is zoomed in far), so the menu doesn't cover the textboxes. While the
// sidebar is open, the menu is above the sidebar instead, so it stays in place.
// Inputs: none.
// Outputs: none.
export function moveMenuWithScreen() {
  moveMenuUp(isSidebarOpen() ? 0 : homeScreen.scrollTop);
}

// Opens or closes the sidebar. The animations are in css/sidebar.css.
// Input:  open (boolean) - true to open the sidebar, false to close it.
// Outputs: none.
function setSidebarOpen(open) {
  document.body.classList.toggle("sidebar-open", open);
  sidebarButton.setAttribute("aria-expanded", String(open));
  moveMenuWithScreen();
}

// Opens the sidebar if it's closed, and closes it if it's open.
// Inputs: none.
// Outputs: none.
export function toggleSidebar() {
  setSidebarOpen(!isSidebarOpen());
}

// Closes the sidebar when the user presses Esc, unless the key is for something
// else: the menu, a window, or a textbox.
// Input:  event (KeyboardEvent) - the key press.
// Outputs: none.
function closeSidebarOnEscape(event) {
  if (
    event.key === "Escape" &&
    isSidebarOpen() &&
    !isMenuOpen() &&
    !document.querySelector("dialog[open]") &&
    !event.target.matches("input, textarea")
  ) {
    setSidebarOpen(false);
  }
}

// Shows or hides the lists of the sidebar's sections. The animations are in
// css/sidebar.css.
// Input:  hiddenSections (array of strings) - the names of the sections whose lists
//             should be hidden, as used in storage/settings.py.
// Outputs: none.
export function setHiddenSections(hiddenSections) {
  for (const button of sectionButtons) {
    const isHidden = hiddenSections.includes(button.dataset.section);
    button.setAttribute("aria-expanded", String(!isHidden));
  }
  changeSettings({ hidden_sections: hiddenSections });
}

// Finds which of the sidebar's sections have their lists hidden.
// Inputs: none.
// Output: array of strings - the names of the sections, as used in storage/settings.py.
function getHiddenSections() {
  return [...sectionButtons]
    .filter((button) => button.getAttribute("aria-expanded") === "false")
    .map((button) => button.dataset.section);
}

// Shows a section's list if it's hidden, and hides it if it's shown.
// Input:  section (string) - the section's name.
// Outputs: none.
function toggleSection(section) {
  const hidden = getHiddenSections();
  setHiddenSections(
    hidden.includes(section) ? hidden.filter((name) => name !== section) : [...hidden, section]
  );
  saveSettings();
}

// Connects the sidebar button, the Esc key, and the names of the sections. This must
// happen before the menu is connected, so that one press of Esc doesn't close both.
// Inputs: none.
// Outputs: none.
export function connectSidebar() {
  sidebarButton.addEventListener("click", toggleSidebar);
  document.addEventListener("keydown", closeSidebarOnEscape);
  for (const button of sectionButtons) {
    button.addEventListener("click", () => toggleSection(button.dataset.section));
  }
}
