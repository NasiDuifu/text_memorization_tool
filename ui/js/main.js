/*
 * Starts the page: connects every part of it, and loads the user's saved data. This is
 * the only file that index.html opens. Each file starts with a list of what it uses from
 * the others.
 *
 * The "shared" folder has parts that don't depend on this app, so they can be used in
 * other pages.
 *
 * Building the rounds and saving the user's data are done in Python, using the functions
 * of the PageApi class in app/page_api.py. They're called with
 * window.pywebview.api.<function name>.
 */

import { connectEditSessionWindow, openEditSession } from "./edit_session_window.js";
import { canFontExist, DEFAULT_FONT, setFont } from "./fonts.js";
import {
  connectHomeInputs,
  fillStartingRounds,
  fillStartingSeed,
  openSession,
} from "./home_inputs.js";
import { connectKeybinds } from "./keybind_actions.js";
import { connectMenu } from "./menu.js";
import { loadPastTexts } from "./past_texts.js";
import { connectRounds } from "./rounds.js";
import { connectSaveSessionWindow } from "./save_session_window.js";
import { changeSettings } from "./saved_settings.js";
import { connectScreens } from "./screens.js";
import { connectSessionCards, loadSessions } from "./sessions.js";
import { connectSettingsWindow } from "./settings_window.js";
import { connectSidebar, setHiddenSections } from "./sidebar.js";
import { connectSidebarWidth, setSidebarWidth } from "./sidebar_width.js";
import { connectStartButton } from "./start_button.js";
import { connectThemeWindow } from "./theme_window.js";
import { DEFAULT_THEME, doesThemeExist, setCustomThemes, setTheme } from "./themes.js";
import { connectUiSettingsWindow } from "./ui_settings_window.js";
import { connectZoom, resetZoom, setZoom } from "./zoom.js";

// Connects every part of the page, so that it reacts to the user.
// Inputs: none.
// Outputs: none.
function connectPage() {
  // The sidebar must be connected before the menu, as explained in sidebar.js
  connectSidebar();
  connectSidebarWidth();
  connectMenu();

  // The home and memorization screens
  connectScreens();
  connectHomeInputs();
  connectStartButton();
  connectRounds();
  connectZoom();
  connectKeybinds();

  // Sessions
  connectSessionCards(openSession, openEditSession);
  connectSaveSessionWindow();
  connectEditSessionWindow();

  // Settings
  connectUiSettingsWindow();
  connectThemeWindow();
  connectSettingsWindow();
}

// Loads the saved settings, and uses them.
// Inputs: none.
// Outputs: none.
async function loadSettings() {
  const settings = await window.pywebview.api.get_settings();
  setSidebarWidth(settings.sidebar_width);
  setHiddenSections(settings.hidden_sections);
  setCustomThemes(settings.custom_themes);

  // Set the zoom level first, because changing it saves the settings if they're set
  // to remember it
  if (settings.remember_zoom) {
    setZoom(settings.zoom);
  }
  changeSettings({
    default_rounds: settings.default_rounds,
    default_seed: settings.default_seed,
    random_seed: settings.random_seed,
    remember_zoom: settings.remember_zoom,
    max_past_texts: settings.max_past_texts,
    keybinds: settings.keybinds,
  });
  fillStartingRounds(settings.default_rounds);
  fillStartingSeed(settings);

  // Keep the default theme and font if the saved ones don't exist anymore
  if (doesThemeExist(settings.theme)) {
    setTheme(settings.theme);
  }
  if (canFontExist(settings.font)) {
    await setFont(settings.font);
  }
}

// Set up the page, starting with the default look
connectPage();
setTheme(DEFAULT_THEME);
setFont(DEFAULT_FONT);
resetZoom();

// Load the user's data. Python's functions can only be used once pywebview is ready.
window.addEventListener("pywebviewready", loadSettings);
window.addEventListener("pywebviewready", loadPastTexts);
window.addEventListener("pywebviewready", loadSessions);
