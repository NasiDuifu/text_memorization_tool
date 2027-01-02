/*
 * Zooms in and out. The home screen and the memorization screen have their own zoom levels:
 * one is for the whole window, and the other is only for the memorization text.
 */

import { changeSettings, getSetting, saveSettings } from "./saved_settings.js";
import { isCtrlHeld } from "./shared/keys.js";
import { updateSidebarWidth } from "./sidebar_width.js";

// Zoom levels, in percent. These match the ones in storage/settings.py.
const DEFAULT_ZOOM = 100;
const MIN_ZOOM = 50;
const MAX_ZOOM = 200;
const ZOOM_STEP = 10;

// Size of 1rem at 100% zoom, in pixels
const BASE_FONT_SIZE = 19.2;

// How far the mouse wheel reports moving for one notch
const WHEEL_NOTCH = 100;

const zoomOutButton = document.getElementById("zoom-out-button");
const zoomLabel = document.getElementById("zoom-label");
const zoomInButton = document.getElementById("zoom-in-button");

// Mouse wheel movement that hasn't been used for zooming yet
let wheelMovement = 0;

// The zoom level that the zoom control changes, as the name of its setting: "zoom" for the
// whole window, or "text_zoom" for only the memorization text
let currentLevel = "zoom";

// Shows the current zoom level in the zoom control.
// Inputs: none.
// Outputs: none.
function updateZoomControl() {
  const zoom = getSetting(currentLevel);
  zoomLabel.textContent = `${zoom}%`;

  // Disable a zoom button at the end of the range
  zoomOutButton.disabled = zoom === MIN_ZOOM;
  zoomInButton.disabled = zoom === MAX_ZOOM;
}

// Chooses which zoom level the zoom control changes.
// Input:  level (string) - "zoom" for the whole window, or "text_zoom" for only the
//             memorization text.
// Outputs: none.
export function setCurrentLevel(level) {
  currentLevel = level;
  updateZoomControl();
}

// Changes both zoom levels. Everything sized in "rem" in the CSS files resizes with the
// window's level. The memorization text also resizes with its own, using "--text-zoom".
// Input:  levels (object) - the "zoom" and "text_zoom", in percent. If one is left out, it
//             goes back to the normal level.
// Outputs: none.
export function setZoomLevels({ zoom = DEFAULT_ZOOM, text_zoom: textZoom = DEFAULT_ZOOM }) {
  changeSettings({ zoom, text_zoom: textZoom });
  const { style } = document.documentElement;
  style.fontSize = `${BASE_FONT_SIZE * zoom / 100}px`;
  style.setProperty("--text-zoom", textZoom / 100);
  updateSidebarWidth();
  updateZoomControl();
}

// Changes the current zoom level, and saves it if the user wants it to be remembered.
// Input:  newZoom (number) - the new zoom level, in percent. Levels outside of
//             the allowed range are moved to the nearest allowed level.
// Outputs: none.
function setZoom(newZoom) {
  const oldZoom = getSetting(currentLevel);
  const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, newZoom));
  setZoomLevels({
    zoom: getSetting("zoom"),
    text_zoom: getSetting("text_zoom"),
    [currentLevel]: zoom,
  });
  if (getSetting("remember_zoom") && zoom !== oldZoom) {
    saveSettings();
  }
}

// Zooms in or out from the current level.
// Input:  steps (number) - how many steps to zoom in by, or a negative number to zoom
//             out.
// Outputs: none.
export function zoomBy(steps) {
  setZoom(getSetting(currentLevel) + steps * ZOOM_STEP);
}

// Goes back to the normal zoom level.
// Inputs: none.
// Outputs: none.
export function resetZoom() {
  setZoom(DEFAULT_ZOOM);
}

// Zooms by one step for each notch the mouse wheel moves while Ctrl is held.
// Touchpads report many small movements, so these are added up until they make
// a full notch.
// Input:  event (WheelEvent) - the mouse wheel movement.
// Outputs: none.
function zoomWithWheel(event) {
  if (!isCtrlHeld(event)) {
    return;
  }

  // Stop the text from scrolling and the built-in zoom from also reacting
  event.preventDefault();

  // Scrolling up is negative, and zooms in
  wheelMovement -= event.deltaY;
  const notches = Math.trunc(wheelMovement / WHEEL_NOTCH);
  if (notches !== 0) {
    wheelMovement -= notches * WHEEL_NOTCH;
    zoomBy(notches);
  }
}

// Connects the zoom buttons and the mouse wheel.
// Inputs: none.
// Outputs: none.
export function connectZoom() {
  zoomOutButton.addEventListener("click", () => zoomBy(-1));
  zoomInButton.addEventListener("click", () => zoomBy(1));

  // "passive: false" allows the wheel's normal scrolling to be stopped
  window.addEventListener("wheel", zoomWithWheel, { passive: false });
}
