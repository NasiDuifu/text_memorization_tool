/*
 * Resizes the sidebar.
 */

import { changeSettings, getSetting, saveSettings } from "./saved_settings.js";
import { getRemSize } from "./shared/sizes.js";

// The sidebar's sizes. Sizes in "rem" grow with the zoom level, like in the CSS files.
//   - Smallest width: 13rem (250 pixels at 100% zoom), or 30% of a small window.
//   - Largest width: 700 pixels, but only if that leaves at least 31.25rem (600
//     pixels at 100% zoom) for the main window.
const MIN_SIDEBAR_REM = 13;
const MIN_SIDEBAR_SHARE = 0.3;
const MAX_SIDEBAR_WIDTH = 700;
const MIN_MAIN_REM = 31.25;

const sidebar = document.getElementById("sidebar");
const sidebarBorder = document.getElementById("sidebar-border");

// Calculates how narrow and wide the sidebar can be.
// Inputs: windowWidth (number) - the width of the app's window, in pixels.
//         rem (number) - the size of 1rem, in pixels.
// Output: object - the "min" and "max" widths, in pixels. They're the same if the
//             window doesn't have room for a wider sidebar.
function getSidebarLimits(windowWidth, rem) {
  const min = Math.min(MIN_SIDEBAR_REM * rem, MIN_SIDEBAR_SHARE * windowWidth);
  const max = Math.min(MAX_SIDEBAR_WIDTH, windowWidth - MIN_MAIN_REM * rem);
  return { min, max: Math.max(min, max) };
}

// Sets the sidebar's width to the one that the user chose, or as close to it as the
// window and zoom level allow.
// Inputs: none.
// Outputs: none.
export function updateSidebarWidth() {
  const { min, max } = getSidebarLimits(window.innerWidth, getRemSize());
  const width = Math.max(min, Math.min(max, getSetting("sidebar_width")));
  document.documentElement.style.setProperty("--sidebar-width", `${width}px`);
  sidebarBorder.classList.toggle("resizable", max > min);
}

// Changes the width that the user chose, without saving it yet.
// Input:  width (number) - the width in pixels, or 0 for the smallest width.
// Outputs: none.
export function setSidebarWidth(width) {
  changeSettings({ sidebar_width: width });
  updateSidebarWidth();
}

// Resizes the sidebar while the user drags its border, and saves the new width when
// they let go.
// Input:  event (PointerEvent) - the press that starts the drag.
// Outputs: none.
function startSidebarResize(event) {
  if (event.button !== 0) {
    return;
  }

  // Keep the mouse at the same distance from the border during the whole drag
  const distance = sidebar.offsetWidth - event.clientX;
  const originalWidth = getSetting("sidebar_width");
  const drag = new AbortController();

  // Keep following the mouse, even if it leaves the border or the window
  event.preventDefault();
  sidebarBorder.setPointerCapture(event.pointerId);
  document.body.classList.add("sidebar-resizing");

  const endDrag = () => {
    drag.abort();
    document.body.classList.remove("sidebar-resizing");
    if (getSetting("sidebar_width") !== originalWidth) {
      saveSettings();
    }
  };

  sidebarBorder.addEventListener("pointermove", (moveEvent) => {
    // Stop if the button was released without the page being told
    if (moveEvent.buttons === 0) {
      endDrag();
      return;
    }

    // At the smallest width, use 0 so that it keeps matching the window and zoom
    const { min, max } = getSidebarLimits(window.innerWidth, getRemSize());
    const width = Math.round(Math.min(max, moveEvent.clientX + distance));
    setSidebarWidth(width > min ? width : 0);
  }, { signal: drag.signal });

  // The second one happens if something interrupts the drag
  sidebarBorder.addEventListener("pointerup", endDrag, { signal: drag.signal });
  sidebarBorder.addEventListener("lostpointercapture", endDrag, { signal: drag.signal });
}

// Connects the sidebar's border: dragging it resizes the sidebar, and double-clicking it
// goes back to the smallest width.
// Inputs: none.
// Outputs: none.
export function connectSidebarWidth() {
  sidebarBorder.addEventListener("pointerdown", startSidebarResize);
  sidebarBorder.addEventListener("dblclick", () => {
    setSidebarWidth(0);
    saveSettings();
  });
  window.addEventListener("resize", updateSidebarWidth);
}
