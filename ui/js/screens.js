/*
 * Switches between the home and memorization screens, and arranges the row of buttons at
 * the bottom of them.
 */

import { moveMenuWithScreen } from "./sidebar.js";
import { setCurrentLevel } from "./zoom.js";

export const homeScreen = document.getElementById("home-screen");
export const memorizationScreen = document.getElementById("memorization-screen");
const sendRow = document.querySelector(".send-row");
const exitRow = document.querySelector(".exit-row");
const sendButton = document.getElementById("send-button");
const saveSessionButton = document.getElementById("save-session-button");
const clearButton = document.getElementById("clear-button");
const checkButton = document.getElementById("check-button");
const exitButton = document.getElementById("exit-button");
const zoomControl = document.getElementById("zoom-control");

// Switches to one of the two screens. The user's inputs are kept.
// Input:  screen (element) - the screen to show.
// Outputs: none.
export function showScreen(screen) {
  homeScreen.hidden = screen !== homeScreen;
  memorizationScreen.hidden = screen !== memorizationScreen;

  // Both screens share the zoom control, which is at the end of the bottom row. On the
  // memorization screen, it only changes the size of the text.
  screen.querySelector(".bottom-right").append(zoomControl);
  setCurrentLevel(screen === memorizationScreen ? "text_zoom" : "zoom");
  moveMenuWithScreen();
}

// Arranges the bottom row of the screen being shown. If its buttons don't all fit
// side by side, the Save Session button goes above the others. If that isn't enough,
// the zoom control gets its own row at the bottom. On the memorization screen, the Exit
// button also gets its own row if it still doesn't fit. The layouts are in
// css/bottom_row.css.
// Inputs: none.
// Outputs: none.
function arrangeBottomRow() {
  const screen = homeScreen.hidden ? memorizationScreen : homeScreen;
  const row = homeScreen.hidden ? exitRow : sendRow;

  // Checks whether the zoom control goes past the end of the row
  const isTooWide = () => {
    const rowEnd = row.getBoundingClientRect().right -
      parseFloat(getComputedStyle(row).paddingRight);
    return zoomControl.getBoundingClientRect().right > rowEnd + 0.5;
  };

  // Try the layouts in order, until one fits. This can briefly make the screen
  // shorter, so keep the place it's scrolled to.
  const scrollTop = screen.scrollTop;
  row.classList.remove("split", "stacked", "packed");
  if (row === sendRow && isTooWide()) {
    row.classList.add("split");
  }
  if (isTooWide()) {
    row.classList.add("stacked");
  }
  if (row === exitRow && isTooWide()) {
    row.classList.add("packed");
  }
  screen.scrollTop = scrollTop;
}

// Scrolls to the bottom of the home screen, so that the messages about its inputs
// can be seen in a small window.
// Inputs: none.
// Outputs: none.
export function scrollToProblems() {
  // The messages can add a scrollbar, which leaves less space for the buttons
  arrangeBottomRow();
  homeScreen.scrollTop = homeScreen.scrollHeight;
}

// Connects the Exit button, and keeps the menu and bottom row in the right places.
// Inputs: none.
// Outputs: none.
export function connectScreens() {
  exitButton.addEventListener("click", () => showScreen(homeScreen));
  homeScreen.addEventListener("scroll", moveMenuWithScreen);

  // Arrange the bottom row again when its space or its buttons change size
  const observer = new ResizeObserver(arrangeBottomRow);
  for (const element of [
    sendRow, sendButton, saveSessionButton, exitRow, clearButton, checkButton, exitButton,
    zoomControl,
  ]) {
    observer.observe(element);
  }
}
