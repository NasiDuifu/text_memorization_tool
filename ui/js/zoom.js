/*
 * Zooms in and out.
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

// Changes the zoom level. Everything sized in "rem" in the CSS files resizes.
// Input:  newZoom (number) - the new zoom level, in percent. Levels outside of
//             the allowed range are moved to the nearest allowed level.
// Outputs: none.
export function setZoom(newZoom) {
  const oldZoom = getSetting("zoom");
  const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, newZoom));
  changeSettings({ zoom });
  document.documentElement.style.fontSize = `${BASE_FONT_SIZE * zoom / 100}px`;
  zoomLabel.textContent = `${zoom}%`;
  updateSidebarWidth();

  // Disable a zoom button at the end of the range
  zoomOutButton.disabled = zoom === MIN_ZOOM;
  zoomInButton.disabled = zoom === MAX_ZOOM;

  if (getSetting("remember_zoom") && zoom !== oldZoom) {
    saveSettings();
  }
}

// Zooms in or out from the current level.
// Input:  steps (number) - how many steps to zoom in by, or a negative number to zoom
//             out.
// Outputs: none.
export function zoomBy(steps) {
  setZoom(getSetting("zoom") + steps * ZOOM_STEP);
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
