/*
 * What happens when the user clicks, types, or zooms.
 *
 * Building the rounds and saving the settings are done in Python, using the
 * functions of the PageApi class in memorization_app.py.
 */

// The theme used when the app opens
const DEFAULT_THEME = "light";

// The font used when the app opens for the first time, as named in style.css
const DEFAULT_FONT = "nunito";

// The sidebar's sizes. Sizes in "rem" grow with the zoom level, like in style.css.
//   - Smallest width: 13rem (250 pixels at 100% zoom), or 30% of a small window.
//   - Largest width: 700 pixels, but only if that leaves at least 31.25rem (600
//     pixels at 100% zoom) for the main window.
const MIN_SIDEBAR_REM = 13;
const MIN_SIDEBAR_SHARE = 0.3;
const MAX_SIDEBAR_WIDTH = 700;
const MIN_MAIN_REM = 31.25;

// The largest random seed, which is short enough to fit in the seed textbox
const MAX_RANDOM_SEED = 999999;

// The most past texts that can be kept
const MAX_PAST_TEXTS = 20;

// The most chunks that a text can be split into. This matches memorization_sets.py.
const MAX_CHUNKS = 50;

// How much of a text its card in the sidebar gets. This is more than can fit in the
// widest sidebar, and keeps very long texts from slowing down the page.
const CARD_TEXT_LENGTH = 1000;

// Goes before the names of installed fonts, to tell them apart from default ones
const INSTALLED_PREFIX = "installed:";

// Gives installed fonts the same line height and blanks as the default fonts. The
// top of style.css explains these.
const FONT_OPTIONS = {
  unicodeRange: "U+0-5E, U+60-10FFFF",
  ascentOverride: "101.1%",
  descentOverride: "35.3%",
  lineGapOverride: "0%",
};

// Whether the app is running on a Mac, where shortcuts use Cmd instead of Ctrl
const IS_MAC = navigator.platform.startsWith("Mac");

// Names of keys in keybinds, for symbols that would be unclear or that are used to
// separate the keys
const SYMBOL_NAMES = { "+": "Plus", "=": "Plus", "-": "Minus", "_": "Minus" };

// The symbols of keys that type something else while Shift is held
const PUNCTUATION_KEYS = {
  Comma: ",", Period: ".", Slash: "/", Semicolon: ";", Quote: "'", Backquote: "`",
  BracketLeft: "[", BracketRight: "]", Backslash: "\\",
};

// What the modifiers are called on a Mac
const MAC_NAMES = { Ctrl: "Cmd", Alt: "Option" };

// Keys that aren't a keybind on their own
const INCOMPLETE_KEYS = new Set([
  "Control", "Alt", "Shift", "Meta", "AltGraph", "CapsLock", "NumLock", "ScrollLock",
  "Dead", "Process", "Unidentified",
]);

// Keys that move or edit in a textbox, even with Ctrl or Alt
const EDITING_KEYS = new Set([
  "Backspace", "Delete", "Insert", "Home", "End",
  "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown",
]);

// Keybinds that can't be chosen: confirming, editing text, and ones that Windows uses.
// Esc and Tab can't be used in any keybind.
const RESERVED_KEYBINDS = new Set([
  "Enter", "Shift+Enter",
  "Ctrl+C", "Ctrl+V", "Ctrl+X", "Ctrl+Z", "Ctrl+Y", "Ctrl+A",
  "Ctrl+Shift+V", "Ctrl+Shift+Z", "Ctrl+Insert", "Shift+Insert", "Shift+Delete",
  "Alt+F4", "Alt+Space", "Ctrl+Alt+Delete",
]);

// The colors that error messages can have in a custom theme
const PROBLEM_COLORS = ["#b3261e", "#ff8a80"];

// What a valid color looks like: "#" and 6 characters from 0-9 or A-F
const COLOR_PATTERN = /^#[0-9a-f]{6}$/i;

// Zoom levels, in percent
const DEFAULT_ZOOM = 100;
const MIN_ZOOM = 50;
const MAX_ZOOM = 200;
const ZOOM_STEP = 10;

// Size of 1rem at 100% zoom, in pixels
const BASE_FONT_SIZE = 19.2;

// How far the mouse wheel reports moving for one notch
const WHEEL_NOTCH = 100;

// The text for every round, and the number of the round being shown
let rounds = [];
let currentRound = 0;

// The current theme's name, and the custom themes. Each custom theme has an "id",
// a "name", and its "background" and "main" colors.
let currentTheme = DEFAULT_THEME;
let customThemes = [];

// The current font's name
let currentFont = DEFAULT_FONT;

// The sidebar width that the user chose, in pixels, or 0 for the smallest width
let chosenSidebarWidth = 0;

// The loaded files of the current font, if it's an installed one
let currentFontFaces = [];

// The number of installed fonts loaded so far, including previews
let loadedFontCount = 0;

// Whether the list of installed fonts was requested, the cards on the screen whose
// fonts haven't been loaded yet, and whether they're being loaded
let wereFontsRequested = false;
const waitingFontCards = new Set();
let areFontPreviewsLoading = false;

// The id of the theme being edited, or null when creating a new one
let editedThemeId = null;

// The name that the Create or Edit Theme window started with, which is used if
// the user leaves the name blank
let startingName = "";

// What to do if the user continues from the blank name popup, and the textbox to
// return to when it closes
let continueWithBlankName = null;
let blankNameInput = null;

// The saved sessions, from newest to oldest, and the inputs that are being saved
// as a new one. The format is described in sessions.py.
let sessions = [];
let sessionInputs = null;

// The session that is open in the Edit Session window
let editedSession = null;

// What to do if the user continues from the overwrite popup, and the textbox to
// return to when it closes
let continueWithOverwrite = null;
let overwriteNameInput = null;

// The settings from the Settings window, which are described in settings.py. These
// are empty until the saved ones are loaded, when the app opens.
let mainSettings = {
  default_rounds: null,
  default_seed: null,
  random_seed: null,
  remember_zoom: null,
  max_past_texts: null,
  keybinds: {},
};

// The keybinds in the Settings window, which might not be applied yet, and the row that
// is waiting for the user to press keys
let editedKeybinds = {};
let recordingRow = null;

// Where the round's text was scrolled to before the full text was shown, or null if the
// full text isn't being shown
let peekScrollTop = null;

// Whether the number of rounds and seed on the home screen were filled in by the app
// instead of the user, and whether the rounds were already started with that seed
let areRoundsAutomatic = true;
let isSeedAutomatic = true;
let isSeedUsed = false;

// What to do if the user continues from the popup that confirms a change
let continueWithConfirm = null;

// What to do if the user confirms that they want to delete something
let continueWithDelete = null;

// Finishes when the latest save is done
let lastSave = Promise.resolve();

// The zoom level, and mouse wheel movement that hasn't been used for zooming yet
let zoom = DEFAULT_ZOOM;
let wheelMovement = 0;

// The parts of the page that are used below
const homeScreen = document.getElementById("home-screen");
const seedInput = document.getElementById("seed-input");
const textInput = document.getElementById("text-input");
const methodDropdown = document.getElementById("method-dropdown");
const modeDropdown = document.getElementById("mode-dropdown");
const chunkList = document.getElementById("chunk-list");
const chunkTemplate = document.getElementById("chunk-template");

// The inputs for chunking on the home screen, and in the Edit Session window
const homeChunkInputs = {
  countInput: document.getElementById("chunks-input"),
  modeDropdown,
  list: chunkList,
};
const editChunkInputs = {
  countInput: document.getElementById("edit-chunks-input"),
  modeDropdown: document.getElementById("edit-mode-dropdown"),
  list: document.getElementById("edit-chunk-list"),
};
const roundsInput = document.getElementById("rounds-input");
const problemsMessage = document.getElementById("problems");
const sendButton = document.getElementById("send-button");
const sendRow = document.querySelector(".send-row");
const exitRow = document.querySelector(".exit-row");
const saveSessionButton = document.getElementById("save-session-button");
const memorizationScreen = document.getElementById("memorization-screen");
const previousButton = document.getElementById("previous-button");
const roundInput = document.getElementById("round-input");
const roundTotal = document.getElementById("round-total");
const nextButton = document.getElementById("next-button");
const roundScroller = document.getElementById("round-scroller");
const roundText = document.getElementById("round-text");
const exitButton = document.getElementById("exit-button");
const menu = document.getElementById("menu");
const menuButton = document.getElementById("menu-button");
const uiSettingsButton = document.getElementById("ui-settings-button");
const mainSettingsButton = document.getElementById("main-settings-button");
const mainSettingsDialog = document.getElementById("main-settings-dialog");
const mainSettingsForm = document.getElementById("main-settings-form");
const mainSettingsCloseButton = document.getElementById("main-settings-close-button");
const defaultRoundsInput = document.getElementById("default-rounds-input");
const defaultSeedInput = document.getElementById("default-seed-input");
const randomSeedSwitch = document.getElementById("random-seed-switch");
const rememberZoomSwitch = document.getElementById("remember-zoom-switch");
const maxPastTextsInput = document.getElementById("max-past-texts-input");
const clearPastTextsButton = document.getElementById("clear-past-texts-button");
const mainSettingsProblems = document.getElementById("main-settings-problems");
const mainSettingsSubmitButton = document.getElementById("main-settings-submit-button");
const keybindRows = document.querySelectorAll("#keybinds-menu [data-action]");
const resetKeybindsButton = document.getElementById("reset-keybinds-button");
const confirmDialog = document.getElementById("confirm-dialog");
const confirmTitle = document.getElementById("confirm-title");
const confirmMessage = document.getElementById("confirm-message");
const confirmCancelButton = document.getElementById("confirm-cancel-button");
const confirmContinueButton = document.getElementById("confirm-continue-button");
const settingsDialog = document.getElementById("settings-dialog");
const settingsCloseButton = document.getElementById("settings-close-button");
const settingsTabs = document.querySelectorAll('.settings-tabs [role="tab"]');
const fontTab = document.getElementById("font-tab");
const fontCardList = document.querySelector(".font-cards");
const fontSearchInput = document.getElementById("font-search-input");
const fontMessage = document.getElementById("font-message");
const installedFontCards = document.getElementById("installed-font-cards");
const installedFontTemplate = document.getElementById("installed-font-template");
const settingsProblems = document.getElementById("settings-problems");
const customThemeTemplate = document.getElementById("custom-theme-template");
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
const blankNameDialog = document.getElementById("blank-name-dialog");
const blankNameTitle = document.getElementById("blank-name-title");
const blankNameCancelButton = document.getElementById("blank-name-cancel-button");
const blankNameContinueButton = document.getElementById("blank-name-continue-button");
const deleteDialog = document.getElementById("delete-dialog");
const deleteDialogTitle = document.getElementById("delete-dialog-title");
const deleteCancelButton = document.getElementById("delete-cancel-button");
const deleteConfirmButton = document.getElementById("delete-confirm-button");
const noPastTextsMessage = document.getElementById("no-past-texts-message");
const pastTextCards = document.getElementById("past-text-cards");
const pastTextTemplate = document.getElementById("past-text-template");
const noSessionsMessage = document.getElementById("no-sessions-message");
const sessionCards = document.getElementById("session-cards");
const sessionTemplate = document.getElementById("session-template");
const sessionDialog = document.getElementById("session-dialog");
const sessionForm = document.getElementById("session-form");
const sessionCloseButton = document.getElementById("session-close-button");
const sessionNameInput = document.getElementById("session-name-input");
const sessionProblems = document.getElementById("session-problems");
const sessionSubmitButton = document.getElementById("session-submit-button");
const editSessionDialog = document.getElementById("edit-session-dialog");
const editSessionForm = document.getElementById("edit-session-form");
const editSessionCloseButton = document.getElementById("edit-session-close-button");
const editNameInput = document.getElementById("edit-name-input");
const editRoundsInput = document.getElementById("edit-rounds-input");
const editSeedInput = document.getElementById("edit-seed-input");
const editTextInput = document.getElementById("edit-text-input");
const editSessionProblems = document.getElementById("edit-session-problems");
const editSessionSubmitButton = document.getElementById("edit-session-submit-button");
const deleteSessionButton = document.getElementById("delete-session-button");
const overwriteDialog = document.getElementById("overwrite-dialog");
const overwriteTitle = document.getElementById("overwrite-title");
const overwriteMessage = document.getElementById("overwrite-message");
const overwriteCancelButton = document.getElementById("overwrite-cancel-button");
const overwriteConfirmButton = document.getElementById("overwrite-confirm-button");
const sidebar = document.getElementById("sidebar");
const sectionButtons = document.querySelectorAll(".section-button");
const sidebarBorder = document.getElementById("sidebar-border");
const sidebarButton = document.getElementById("sidebar-button");
const zoomControl = document.getElementById("zoom-control");
const zoomOutButton = document.getElementById("zoom-out-button");
const zoomLabel = document.getElementById("zoom-label");
const zoomInButton = document.getElementById("zoom-in-button");

// What each keybind action does, using the names in settings.py:
//     "run": the function that does it.
//     "screen": the screen that it works on. If left out, it works on both.
//     "repeats": whether holding the keys down does it again.
//     "worksInWindows": whether it works while a window or popup is open.
const KEYBIND_ACTIONS = {
  start: { screen: homeScreen, run: () => sendButton.click() },
  save_session: { screen: homeScreen, run: () => saveSessionButton.click() },
  switch_method: {
    screen: homeScreen,
    run: () => setMethod(homeScreen.dataset.method === "words" ? "chunks" : "words"),
  },
  switch_mode: {
    screen: homeScreen,
    run: () => {
      if (homeScreen.dataset.method === "chunks") {
        selectOption(modeDropdown, modeDropdown.dataset.value === "hide" ? "show" : "hide");
      }
    },
  },
  previous_round: { screen: memorizationScreen, repeats: true, run: () => changeRound(-1) },
  next_round: { screen: memorizationScreen, repeats: true, run: () => changeRound(1) },
  first_round: { screen: memorizationScreen, run: () => goToRound(0) },
  last_round: { screen: memorizationScreen, run: () => goToRound(rounds.length - 1) },
  peek: { screen: memorizationScreen, run: startPeek },
  exit: { screen: memorizationScreen, run: () => exitButton.click() },
  zoom_in: { repeats: true, worksInWindows: true, run: () => setZoom(zoom + ZOOM_STEP) },
  zoom_out: { repeats: true, worksInWindows: true, run: () => setZoom(zoom - ZOOM_STEP) },
  zoom_reset: { worksInWindows: true, run: () => setZoom(DEFAULT_ZOOM) },
  sidebar: { run: () => setSidebarOpen(!isSidebarOpen()) },
  settings: { run: openMainSettings },
  ui_settings: { run: openUiSettings },
};


// Switches to one of the two screens. The user's inputs are kept.
// Input:  screen (element) - the screen to show.
// Outputs: none.
function showScreen(screen) {
  homeScreen.hidden = screen !== homeScreen;
  memorizationScreen.hidden = screen !== memorizationScreen;

  // Both screens share the zoom control, which is at the end of the bottom row
  screen.querySelector(".bottom-right").append(zoomControl);
  moveMenuWithScreen();
}

// Arranges the bottom row of the screen being shown. If its buttons don't all fit
// side by side, the Save Session button goes above the others. If that isn't enough,
// the zoom control gets its own row at the bottom. The layouts are in style.css.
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
  row.classList.remove("split", "stacked");
  if (row === sendRow && isTooWide()) {
    row.classList.add("split");
  }
  if (isTooWide()) {
    row.classList.add("stacked");
  }
  screen.scrollTop = scrollTop;
}

// Scrolls to the bottom of the home screen, so that the messages about its inputs
// can be seen in a small window.
// Inputs: none.
// Outputs: none.
function scrollToProblems() {
  // The messages can add a scrollbar, which leaves less space for the buttons
  arrangeBottomRow();
  homeScreen.scrollTop = homeScreen.scrollHeight;
}

// Moves the menu along with the home screen when it scrolls (a small window
// that is zoomed in far), so the menu doesn't cover the textboxes. While the
// sidebar is open, the menu is above the sidebar instead, so it stays in place.
// Inputs: none.
// Outputs: none.
function moveMenuWithScreen() {
  const distance = isSidebarOpen() ? 0 : homeScreen.scrollTop;
  menu.style.transform = `translateY(${-distance}px)`;
}

// Checks whether the sidebar is open.
// Inputs: none.
// Output: boolean - true if it's open.
function isSidebarOpen() {
  return document.body.classList.contains("sidebar-open");
}

// Opens or closes the sidebar. The animations are in style.css.
// Input:  open (boolean) - true to open the sidebar, false to close it.
// Outputs: none.
function setSidebarOpen(open) {
  document.body.classList.toggle("sidebar-open", open);
  sidebarButton.setAttribute("aria-expanded", String(open));
  moveMenuWithScreen();
}

// Shows or hides the list of one of the sidebar's sections. The animations are in
// style.css.
// Inputs: button (element) - the section's name, which has the arrow.
//         open (boolean) - true to show the list, false to hide it.
// Outputs: none.
function setSectionOpen(button, open) {
  button.setAttribute("aria-expanded", String(open));
}

// Finds which of the sidebar's sections have their lists hidden.
// Inputs: none.
// Output: array of strings - the names of the sections, as used in settings.py.
function getHiddenSections() {
  return [...sectionButtons]
    .filter((button) => button.getAttribute("aria-expanded") === "false")
    .map((button) => button.dataset.section);
}

// Calculates how narrow and wide the sidebar can be right now.
// Inputs: none.
// Output: object - the "min" and "max" widths, in pixels. They're the same if the
//             window doesn't have room for a wider sidebar.
function getSidebarLimits() {
  const rem = BASE_FONT_SIZE * zoom / 100;
  const min = Math.min(MIN_SIDEBAR_REM * rem, MIN_SIDEBAR_SHARE * window.innerWidth);
  const max = Math.min(MAX_SIDEBAR_WIDTH, window.innerWidth - MIN_MAIN_REM * rem);
  return { min, max: Math.max(min, max) };
}

// Sets the sidebar's width to the one that the user chose, or as close to it as the
// window and zoom level allow.
// Inputs: none.
// Outputs: none.
function updateSidebarWidth() {
  const { min, max } = getSidebarLimits();
  const width = Math.max(min, Math.min(max, chosenSidebarWidth));
  document.documentElement.style.setProperty("--sidebar-width", `${width}px`);
  sidebarBorder.classList.toggle("resizable", max > min);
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
  const originalWidth = chosenSidebarWidth;
  const drag = new AbortController();

  // Keep following the mouse, even if it leaves the border or the window
  event.preventDefault();
  sidebarBorder.setPointerCapture(event.pointerId);
  document.body.classList.add("sidebar-resizing");

  const endDrag = () => {
    drag.abort();
    document.body.classList.remove("sidebar-resizing");
    if (chosenSidebarWidth !== originalWidth) {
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
    const { min, max } = getSidebarLimits();
    const width = Math.round(Math.min(max, moveEvent.clientX + distance));
    chosenSidebarWidth = width > min ? width : 0;
    updateSidebarWidth();
  }, { signal: drag.signal });

  // The second one happens if something interrupts the drag
  sidebarBorder.addEventListener("pointerup", endDrag, { signal: drag.signal });
  sidebarBorder.addEventListener("lostpointercapture", endDrag, { signal: drag.signal });
}

// Returns the sidebar to its smallest width.
// Inputs: none.
// Outputs: none.
function resetSidebarWidth() {
  chosenSidebarWidth = 0;
  updateSidebarWidth();
  saveSettings();
}

// Closes the sidebar when the user presses Esc, unless the key is for something
// else: the menu, a window, or a textbox.
// Input:  event (KeyboardEvent) - the key press.
// Outputs: none.
function closeSidebarOnEscape(event) {
  if (
    event.key === "Escape" &&
    isSidebarOpen() &&
    !menu.classList.contains("open") &&
    !document.querySelector("dialog[open]") &&
    !event.target.matches("input, textarea")
  ) {
    setSidebarOpen(false);
  }
}

// Shows messages about what needs to be fixed, each on its own line. They start
// with a warning symbol, so that they stand out in every color theme.
// Inputs: problems (string[]) - the messages, or an empty list to show nothing.
//         element (element) - where to show them (the home screen by default).
// Outputs: none.
function showProblems(problems, element = problemsMessage) {
  // "\uFE0E" makes the symbol match the text instead of being a colored emoji
  element.textContent = problems
    .map((problem) => `\u26A0\uFE0E ${problem}`)
    .join("\n");
}

// Shows or hides a dropdown's options. Opening it selects the current option, so the
// keyboard can be used to choose another one.
// Inputs: dropdown (element) - the dropdown.
//         open (boolean) - true to show the options, false to hide them.
// Outputs: none.
function setDropdownOpen(dropdown, open) {
  dropdown.querySelector(".dropdown-button").setAttribute("aria-expanded", String(open));
  if (open) {
    dropdown.querySelector('[aria-selected="true"]').focus();
  }
}

// Changes which option of a dropdown is selected.
// Inputs: dropdown (element) - the dropdown.
//         value (string) - the option's "data-value".
// Outputs: none.
function selectOption(dropdown, value) {
  dropdown.dataset.value = value;
  for (const option of dropdown.querySelectorAll('[role="option"]')) {
    option.setAttribute("aria-selected", String(option.dataset.value === value));
  }
  const name = getOptionName(dropdown, value);
  dropdown.querySelector(".dropdown-name").textContent = name;
  dropdown.querySelector(".dropdown-button")
    .setAttribute("aria-label", `${dropdown.dataset.label}: ${name}`);
}

// Gets the name of one of a dropdown's options.
// Inputs: dropdown (element) - the dropdown.
//         value (string) - the option's "data-value".
// Output: string - the name.
function getOptionName(dropdown, value) {
  return dropdown.querySelector(`[role="option"][data-value="${value}"]`).textContent;
}

// Lets the user open a dropdown, choose an option, and close it.
// Inputs: dropdown (element) - the dropdown.
//         onChange (function) - what to do after the user chooses an option. It's
//             given the option's "data-value".
// Outputs: none.
function connectDropdown(dropdown, onChange) {
  const button = dropdown.querySelector(".dropdown-button");
  const options = [...dropdown.querySelectorAll('[role="option"]')];
  const isOpen = () => button.getAttribute("aria-expanded") === "true";

  button.addEventListener("click", () => setDropdownOpen(dropdown, !isOpen()));
  for (const option of options) {
    option.addEventListener("click", () => {
      selectOption(dropdown, option.dataset.value);
      button.focus();
      setDropdownOpen(dropdown, false);
      onChange(option.dataset.value);
    });
  }

  // Close it when the user clicks or selects something else
  dropdown.addEventListener("focusout", (event) => {
    if (!dropdown.contains(event.relatedTarget)) {
      setDropdownOpen(dropdown, false);
    }
  });

  // Esc closes it, and the up and down arrow keys move between the options
  dropdown.addEventListener("keydown", (event) => {
    if (!isOpen()) {
      return;
    }
    const position = options.indexOf(document.activeElement);
    if (event.key === "Escape") {
      button.focus();
      setDropdownOpen(dropdown, false);
    } else if (event.key === "ArrowDown") {
      options[Math.min(position + 1, options.length - 1)].focus();
    } else if (event.key === "ArrowUp") {
      options[Math.max(position - 1, 0)].focus();
    } else {
      return;
    }

    // Stop the same press from also closing the sidebar, menu, or window
    event.preventDefault();
    event.stopPropagation();
  });
}

// Changes the memorization method on the home screen. What the user entered for the
// other method is kept.
// Input:  method (string) - "words" for word removal, or "chunks" for chunking.
// Outputs: none.
function setMethod(method) {
  selectOption(methodDropdown, method);
  homeScreen.dataset.method = method;
  showProblems([]);
}

// Adds a textbox for a chunk below the others.
// Inputs: list (element) - the list to add it to.
//         text (string) - the chunk's text.
// Outputs: none.
function addChunkBox(list, text) {
  const chunk = chunkTemplate.content.cloneNode(true).firstElementChild;
  const number = list.children.length + 1;
  const label = chunk.querySelector("label");
  const textarea = chunk.querySelector("textarea");
  textarea.id = `${list.id}-${number}`;
  textarea.value = text;
  label.htmlFor = textarea.id;
  label.textContent = `Chunk ${number}:`;
  list.append(chunk);
}

// Shows as many textboxes as the number of chunks. Extra ones are hidden instead of
// removed, so their text comes back if the number is raised again. If the number isn't
// valid, like while the user is typing it, nothing changes.
// Input:  chunkInputs (object) - homeChunkInputs or editChunkInputs.
// Outputs: none.
function updateChunkBoxes({ countInput, list }) {
  const count = Number(countInput.value);
  if (!Number.isInteger(count) || count < 1 || count > MAX_CHUNKS) {
    return;
  }
  while (list.children.length < count) {
    addChunkBox(list, "");
  }
  [...list.children].forEach((chunk, index) => {
    chunk.hidden = index >= count;
  });
}

// Fills in the inputs for chunking.
// Inputs: chunkInputs (object) - homeChunkInputs or editChunkInputs.
//         chunks (array of strings) - the text of each chunk.
//         mode (string) - the chunking mode.
// Outputs: none.
function fillChunkInputs({ countInput, modeDropdown, list }, { chunks, mode }) {
  countInput.value = chunks.length;
  selectOption(modeDropdown, mode);
  list.replaceChildren();
  for (const chunk of chunks) {
    addChunkBox(list, chunk);
  }
}

// Gets what the user entered for chunking.
// Input:  chunkInputs (object) - homeChunkInputs or editChunkInputs.
// Output: object - the inputs, in the format described at PageApi in
//         memorization_app.py.
function getChunkInputs({ countInput, modeDropdown, list }) {
  return {
    num_chunks: countInput.value,
    chunks: [...list.children]
      .filter((chunk) => !chunk.hidden)
      .map((chunk) => chunk.querySelector("textarea").value),
    mode: modeDropdown.dataset.value,
  };
}

// Gets what the user entered on the home screen.
// Inputs: none.
// Output: object - the inputs, in the format described at PageApi in
//         memorization_app.py.
function getHomeInputs() {
  if (homeScreen.dataset.method === "chunks") {
    return getChunkInputs(homeChunkInputs);
  }
  return {
    text: textInput.value,
    num_rounds: roundsInput.value,
    seed: seedInput.value,
  };
}

// Sends the user's inputs to Python to build the rounds, then opens the
// memorization screen at Round 0. If any inputs aren't valid, stays on the home
// screen and shows what needs to be fixed.
// Inputs: none (reads from the textboxes).
// Outputs: none.
async function sendInputs() {
  // Use a new random seed if the one in the textbox was already used, or is blank.
  // Chunking doesn't use the seed.
  const usesSeed = homeScreen.dataset.method === "words";
  if (usesSeed && mainSettings.random_seed && (isSeedUsed || seedInput.value.trim() === "")) {
    fillStartingSeed();
  }

  const inputs = getHomeInputs();

  // Turn off the button so the inputs can't be sent twice
  sendButton.disabled = true;
  try {
    const result = await window.pywebview.api.create_rounds(inputs);
    showProblems(result.problems);

    scrollToProblems();

    if (result.problems.length === 0) {
      rounds = result.rounds;
      currentRound = 0;
      isSeedUsed = isSeedUsed || usesSeed;
      showScreen(memorizationScreen);
      showCurrentRound();
      await savePastText(
        usesSeed ? inputs.text : { chunks: inputs.chunks, mode: inputs.mode }
      );
    }
  } catch (error) {
    showProblems(["Something went wrong while creating the rounds."]);
    console.error(error);
  } finally {
    sendButton.disabled = false;
  }
}

// Opens the Save Session window, which asks for a name. If any inputs aren't
// valid, shows what needs to be fixed instead, like the Start button does.
// Inputs: none (reads from the textboxes).
// Outputs: none.
async function openSaveSession() {
  // Turn off the button so the window can't be opened twice
  saveSessionButton.disabled = true;
  try {
    // Remember what was checked, in case the user types something else meanwhile
    sessionInputs = getHomeInputs();
    const problems = await window.pywebview.api.check_inputs(sessionInputs);
    showProblems(problems);
    if (problems.length > 0) {
      scrollToProblems();
      return;
    }

    sessionNameInput.value = "";
    showProblems([], sessionProblems);
    sessionDialog.showModal();
  } catch (error) {
    showProblems(["Something went wrong while checking the session."]);
    console.error(error);
  } finally {
    saveSessionButton.disabled = false;
  }
}

// Finds the sessions with a name. Capital letters don't matter.
// Inputs: name (string) - the name.
//         ignored (object or null) - a session to leave out, such as the one that's
//             being edited.
// Output: array - the sessions.
function findSameNameSessions(name, ignored) {
  return sessions.filter(
    (session) => session !== ignored && session.name.toLowerCase() === name.toLowerCase()
  );
}

// Finds a name for a session that the user didn't name: "Session" and the lowest
// number that isn't used yet.
// Inputs: none.
// Output: string - the name.
function getAutomaticSessionName() {
  let number = 1;
  while (findSameNameSessions(`Session ${number}`, null).length > 0) {
    number += 1;
  }
  return `Session ${number}`;
}

// Continues saving the new session after the user has entered its name.
// Input:  event (SubmitEvent) - from the button or the Enter key.
// Outputs: none.
function submitSession(event) {
  // Stop the page from reloading, which is what forms normally do
  event.preventDefault();
  checkSessionName({
    inputs: sessionInputs,
    edited: null,
    blankName: getAutomaticSessionName(),
    dialog: sessionDialog,
    nameInput: sessionNameInput,
    problems: sessionProblems,
    submitButton: sessionSubmitButton,
  });
}

// Opens the Edit Session window.
// Input:  session (object) - the session to edit.
// Outputs: none.
function openEditSession(session) {
  editedSession = session;
  editNameInput.value = session.name;
  if ("chunks" in session) {
    editSessionForm.dataset.method = "chunks";
    fillChunkInputs(editChunkInputs, session);
  } else {
    editSessionForm.dataset.method = "words";
    editRoundsInput.value = session.num_rounds;
    editSeedInput.value = session.seed;
    editTextInput.value = session.text;
  }
  showProblems([], editSessionProblems);
  editSessionDialog.showModal();

  // Start at the top of the text, instead of where the last one was scrolled to
  editTextInput.scrollTop = 0;
}

// Checks what the user entered in the Edit Session window, and then continues
// saving the changes. If anything isn't valid, shows what needs to be fixed.
// Input:  event (SubmitEvent) - from the button or the Enter key.
// Outputs: none.
async function submitEditedSession(event) {
  event.preventDefault();
  const inputs = "chunks" in editedSession ? getChunkInputs(editChunkInputs) : {
    text: editTextInput.value,
    num_rounds: editRoundsInput.value,
    seed: editSeedInput.value,
  };
  let problems = ["Something went wrong while checking the session."];
  editSessionSubmitButton.disabled = true;
  try {
    problems = await window.pywebview.api.check_inputs(inputs);
  } catch (error) {
    console.error(error);
  }
  editSessionSubmitButton.disabled = false;

  showProblems(problems, editSessionProblems);
  if (problems.length > 0) {
    editSessionProblems.scrollIntoView({ block: "nearest" });
    return;
  }
  checkSessionName({
    inputs,
    edited: editedSession,
    blankName: editedSession.name,
    dialog: editSessionDialog,
    nameInput: editNameInput,
    problems: editSessionProblems,
    submitButton: editSessionSubmitButton,
  });
}

// Checks the name that the user entered for a session, and then saves the session.
// If the name is blank, a popup warns the user that another name will be used.
// Input:  save (object) - what is being saved:
//             "inputs": what the user entered, like in getHomeInputs.
//             "edited": the session that is being edited, or null for a new one.
//             "blankName": the name to use if the user left it blank.
//             "dialog", "nameInput", "problems", "submitButton": the window that
//             the user is saving from, and its parts.
// Outputs: none.
function checkSessionName(save) {
  const name = save.nameInput.value.trim();
  if (name === "") {
    openBlankNamePopup(save.blankName, save.nameInput, () => checkOverwrite(save, save.blankName));
  } else {
    checkOverwrite(save, name);
  }
}

// Saves a session, but first warns the user if this replaces other sessions that
// have the same name.
// Inputs: save (object) - what is being saved, as described in checkSessionName.
//         name (string) - the session's name.
// Outputs: none.
function checkOverwrite(save, name) {
  const replaced = findSameNameSessions(name, save.edited);
  if (replaced.length === 0) {
    saveSession(save, name, false);
    return;
  }

  overwriteTitle.textContent = `Overwrite "${replaced[0].name}"?`;
  overwriteMessage.textContent = replaced.length === 1
    ? "There's already a session with this name. It will be replaced."
    : `There are already ${replaced.length} sessions with this name. They will all be replaced.`;
  overwriteNameInput = save.nameInput;
  continueWithOverwrite = () => saveSession(save, name, true);
  overwriteDialog.showModal();
}

// Saves a session, updates the sidebar, and closes the window that the user saved
// from. If it can't be saved, the window stays open and shows a message.
// Inputs: save (object) - what is being saved, as described in checkSessionName.
//         name (string) - the session's name.
//         overwrite (boolean) - whether to replace other sessions with this name.
// Outputs: none.
async function saveSession(save, name, overwrite) {
  save.submitButton.disabled = true;
  let savedSessions = null;
  try {
    savedSessions = await window.pywebview.api.save_session(
      name, save.inputs, save.edited, overwrite
    );
  } catch (error) {
    console.error(error);
  }
  save.submitButton.disabled = false;

  if (savedSessions === null) {
    showProblems(["The session couldn't be saved."], save.problems);
    save.problems.scrollIntoView({ block: "nearest" });
    return;
  }
  sessions = savedSessions;
  showSessions();
  save.dialog.close();
}

// Deletes the session that is being edited, after the user confirms it. If it can't
// be deleted, the Edit Session window stays open and shows a message.
// Inputs: none.
// Outputs: none.
async function deleteSession() {
  let savedSessions = null;
  try {
    savedSessions = await window.pywebview.api.delete_session(editedSession);
  } catch (error) {
    console.error(error);
  }

  if (savedSessions === null) {
    showProblems(["The session couldn't be deleted."], editSessionProblems);
    editSessionProblems.scrollIntoView({ block: "nearest" });
    return;
  }
  sessions = savedSessions;
  showSessions();
  editSessionDialog.close();
}

// Saves the text that the user is starting to memorize, and shows it at the top of
// the past texts. If it can't be saved, the past texts stay the same.
// Input:  text (string or object) - the text, in the format described in
//             past_texts.py.
// Outputs: none.
async function savePastText(text) {
  try {
    const texts = await window.pywebview.api.add_past_text(text);
    if (texts !== null) {
      showPastTexts(texts);
    }
  } catch (error) {
    console.error(error);
  }
}

// Shows a card in the sidebar for each past text.
// Input:  texts (array) - the texts, in the order to show them. The format of each
//             one is described in past_texts.py.
// Outputs: none.
function showPastTexts(texts) {
  noPastTextsMessage.hidden = texts.length > 0;
  clearPastTextsButton.disabled = texts.length === 0;
  pastTextCards.replaceChildren(...texts.map((text) => {
    const card = pastTextTemplate.content.cloneNode(true).firstElementChild;
    const isChunked = typeof text !== "string";
    card.querySelector("span").textContent = isChunked
      ? `${getChunkCount(text.chunks)}: ${shortenText(text.chunks.join(" "))}`
      : shortenText(text);
    card.addEventListener("click", () => {
      if (isChunked) {
        openChunks(text);
      } else {
        openText(text);
      }
    });
    return card;
  }));
}

// Loads the past texts, and shows them in the sidebar.
// Inputs: none.
// Outputs: none.
async function loadPastTexts() {
  showPastTexts(await window.pywebview.api.get_past_texts());
}

// Puts a text in the input text box, and shows the home screen.
// Input:  text (string) - the text.
// Outputs: none.
function openText(text) {
  setMethod("words");
  textInput.value = text;
  showScreen(homeScreen);

  // Start at the top of the text, instead of where the last one was scrolled to
  textInput.scrollTop = 0;
}

// Fills in the inputs for chunking, and shows the home screen.
// Input:  chunked (object) - has the "chunks" and "mode", like a past text or session
//             that uses chunking.
// Outputs: none.
function openChunks(chunked) {
  setMethod("chunks");
  fillChunkInputs(homeChunkInputs, chunked);
  showScreen(homeScreen);

  // Start at the first chunk, instead of where the last ones were scrolled to
  chunkList.scrollTop = 0;
}

// Describes how many chunks there are.
// Input:  chunks (array of strings) - the chunks.
// Output: string - the description, like "3 chunks".
function getChunkCount(chunks) {
  return `${chunks.length} ${chunks.length === 1 ? "chunk" : "chunks"}`;
}

// Gets the start of a text, for its card in the sidebar.
// Input:  text (string) - the text.
// Output: string - the start of the text.
function shortenText(text) {
  return text.trim().slice(0, CARD_TEXT_LENGTH);
}

// Shows a card in the sidebar for each saved session.
// Inputs: none.
// Outputs: none.
function showSessions() {
  noSessionsMessage.hidden = sessions.length > 0;
  sessionCards.replaceChildren(...sessions.map((session) => {
    const element = sessionTemplate.content.cloneNode(true).firstElementChild;
    const card = element.querySelector(".session-card");
    const editButton = element.querySelector(".edit-session-button");
    card.querySelector(".session-name").textContent = session.name;

    // The details depend on the session's memorization method
    const isChunked = "chunks" in session;
    const text = isChunked ? session.chunks.join(" ") : session.text;
    card.querySelector(".session-size").textContent = isChunked
      ? `Chunks: ${session.chunks.length}`
      : `Rounds: ${session.num_rounds}`;
    card.querySelector(".session-detail").textContent = isChunked
      ? `Mode: ${getOptionName(modeDropdown, session.mode)}`
      : `Seed: ${session.seed}`;
    card.querySelector(".session-text").textContent = `Text: ${shortenText(text)}`;
    card.addEventListener("click", () => openSession(session));
    editButton.setAttribute("aria-label", `Edit ${session.name}`);
    editButton.addEventListener("click", () => openEditSession(session));
    return element;
  }));
}

// Opens a saved session: fills in its inputs on the home screen.
// Input:  session (object) - the session.
// Outputs: none.
function openSession(session) {
  if ("chunks" in session) {
    openChunks(session);
    return;
  }
  roundsInput.value = session.num_rounds;
  seedInput.value = session.seed;
  areRoundsAutomatic = false;
  isSeedAutomatic = false;
  isSeedUsed = false;
  openText(session.text);
}

// Loads the saved sessions, and shows them in the sidebar.
// Inputs: none.
// Outputs: none.
async function loadSessions() {
  sessions = await window.pywebview.api.get_sessions();
  showSessions();
}

// Updates the label, arrow buttons, and text to match the current round.
// Inputs: none.
// Outputs: none.
function showCurrentRound() {
  const lastRound = rounds.length - 1;
  roundInput.value = currentRound;
  roundTotal.textContent = `/${lastRound}`;

  // Only leave room for as many digits as the last round has
  const digits = String(lastRound).length;
  roundInput.maxLength = digits;
  roundInput.style.setProperty("--round-digits", digits);
  roundText.textContent = rounds[currentRound];
  roundScroller.scrollTop = 0;
  peekScrollTop = null;

  // Disable an arrow when there are no more rounds in its direction
  previousButton.disabled = currentRound === 0;
  nextButton.disabled = currentRound === lastRound;
}

// Measures the widest digit in the current font, so that the round number's
// textbox is wide enough for any number. Digits have different widths in some fonts.
// Inputs: none.
// Outputs: none.
function measureDigits() {
  // Measure at 100 pixels, then use "em" so that it's right at every zoom level
  const { fontFamily, fontWeight } = getComputedStyle(roundInput);
  const canvas = document.createElement("canvas").getContext("2d");
  canvas.font = `${fontWeight} 100px ${fontFamily}`;
  const widths = [..."0123456789"].map((digit) => canvas.measureText(digit).width);
  roundInput.style.setProperty("--digit-width", `${Math.max(...widths) / 100}em`);
}

// Moves forward or backward through the rounds.
// Input:  step (number) - how many rounds to move by (1 for the next round, -1
//             for the previous round).
// Outputs: none.
function changeRound(step) {
  const newRound = currentRound + step;
  if (newRound >= 0 && newRound < rounds.length) {
    currentRound = newRound;
    showCurrentRound();
  }
}

// Goes to the round that was typed in the round number's textbox. If it isn't
// valid, the current round's number replaces it.
// Inputs: none (reads from the textbox).
// Outputs: none.
function goToTypedRound() {
  const text = roundInput.value.trim();
  const round = Number(text);
  const isValid = /^[0-9]+$/.test(text) && round < rounds.length;
  if (isValid && round !== currentRound) {
    currentRound = round;
    showCurrentRound();
  } else {
    roundInput.value = currentRound;
  }
}

// Finishes typing a round number when the user presses Enter, or cancels it when
// they press Esc.
// Input:  event (KeyboardEvent) - the key press.
// Outputs: none.
function finishTypingRound(event) {
  if (event.key === "Escape") {
    roundInput.value = currentRound;
  } else if (event.key !== "Enter") {
    return;
  }

  // Leaving the textbox goes to the round, and lets the arrow keys work again
  roundInput.blur();
}

// Selects the whole round number when the user clicks it, so that they can type
// over it. Clicking it again moves the typing position, like in any textbox.
// Input:  event (MouseEvent) - the mouse press.
// Outputs: none.
function selectRoundNumber(event) {
  if (document.activeElement !== roundInput) {
    event.preventDefault();
    roundInput.focus();
    roundInput.select();
  }
}

// Opens or closes the menu. The animations are in style.css.
// Input:  open (boolean) - true to open the menu, false to close it.
// Outputs: none.
function setMenuOpen(open) {
  menu.classList.toggle("open", open);
  menuButton.setAttribute("aria-expanded", String(open));
}

// Opens the menu if it's closed, and closes it if it's open.
// Inputs: none.
// Outputs: none.
function toggleMenu() {
  setMenuOpen(!menu.classList.contains("open"));
}

// Closes the menu when the user clicks anywhere outside of it.
// Input:  event (MouseEvent) - the click.
// Outputs: none.
function closeMenuOnOutsideClick(event) {
  if (!menu.contains(event.target)) {
    setMenuOpen(false);
  }
}

// Closes the menu when the user presses Esc, and selects the menu button again
// so the user can continue from there with the keyboard.
// Input:  event (KeyboardEvent) - the key press.
// Outputs: none.
function closeMenuOnEscape(event) {
  if (event.key === "Escape" && menu.classList.contains("open")) {
    setMenuOpen(false);
    menuButton.focus();
  }
}

// Closes the menu before one of its windows opens. The menu button is selected first,
// because closing the window selects whatever was selected when it opened. If a keybind
// opened the window instead, that is whatever the user was using.
// Inputs: none.
// Outputs: none.
function closeMenuForWindow() {
  if (menu.classList.contains("open")) {
    setMenuOpen(false);
    menuButton.focus();
  }
}

// Opens the UI Settings window, and closes the menu. While the window is open,
// the page behind it can't be used, and Esc closes it.
// Inputs: none.
// Outputs: none.
function openUiSettings() {
  closeMenuForWindow();
  settingsDialog.showModal();
}

// Opens the Settings window, and fills in the current settings.
// Inputs: none.
// Outputs: none.
function openMainSettings() {
  closeMenuForWindow();
  defaultRoundsInput.value = mainSettings.default_rounds;
  defaultSeedInput.value = mainSettings.default_seed;
  randomSeedSwitch.checked = mainSettings.random_seed;
  rememberZoomSwitch.checked = mainSettings.remember_zoom;
  maxPastTextsInput.value = mainSettings.max_past_texts;
  updateDefaultSeedInput();
  editedKeybinds = { ...mainSettings.keybinds };
  setRecordingRow(null);
  mainSettingsDialog.showModal();
}

// Turns off the default seed's textbox while random seeds are on, because the
// default seed isn't used then.
// Inputs: none.
// Outputs: none.
function updateDefaultSeedInput() {
  defaultSeedInput.disabled = randomSeedSwitch.checked;
}

// Checks what the user entered in the Settings window, and then saves it. If this
// makes the app forget any past texts, a popup warns the user first.
// Input:  event (SubmitEvent) - from the button or the Enter key.
// Outputs: none.
function submitMainSettings(event) {
  // Stop the page from reloading, which is what forms normally do
  event.preventDefault();
  const defaultRounds = defaultRoundsInput.value.trim();
  const defaultSeed = defaultSeedInput.value.trim();
  const maxPastTexts = maxPastTextsInput.value.trim();

  // Check the numbers. The default seed can't be fixed while it's turned off, so the
  // saved one is kept instead if it isn't valid.
  const problems = [];
  const isSeedValid = /^-?[0-9]+$/.test(defaultSeed);
  if (defaultRounds !== "" && !/^0*[1-9][0-9]*$/.test(defaultRounds)) {
    problems.push("Default number of rounds must be blank, or a whole number of 1 or more.");
  }
  if (!isSeedValid && !randomSeedSwitch.checked) {
    problems.push("Default seed must be a whole number.");
  }
  if (!/^[0-9]+$/.test(maxPastTexts) || Number(maxPastTexts) > MAX_PAST_TEXTS) {
    problems.push(`Texts to keep must be a whole number from 0 to ${MAX_PAST_TEXTS}.`);
  }
  showProblems(problems, mainSettingsProblems);
  if (problems.length > 0) {
    return;
  }

  // BigInt removes extra zeros, like in "04", and keeps large numbers exact
  const newSettings = {
    default_rounds: defaultRounds === "" ? "" : String(BigInt(defaultRounds)),
    default_seed: isSeedValid ? String(BigInt(defaultSeed)) : mainSettings.default_seed,
    random_seed: randomSeedSwitch.checked,
    remember_zoom: rememberZoomSwitch.checked,
    max_past_texts: Number(maxPastTexts),
    keybinds: { ...editedKeybinds },
  };

  const limit = newSettings.max_past_texts;
  const forgotten = pastTextCards.children.length - limit;
  if (forgotten <= 0) {
    applyMainSettings(newSettings);
    return;
  }
  let title = `Keep only ${limit} ${limit === 1 ? "text" : "texts"}?`;
  let message = forgotten === 1
    ? "The oldest past text will be forgotten."
    : `The ${forgotten} oldest past texts will be forgotten.`;
  if (limit === 0) {
    title = "Keep no past texts?";
    message = "All of your past texts will be forgotten.";
  }
  openConfirmPopup(title, message, "Continue", () => applyMainSettings(newSettings));
}

// Saves the settings from the Settings window, starts using them, and closes the
// window. If they can't be saved, the window stays open and shows a message.
// Input:  newSettings (object) - the settings, with the same parts as mainSettings.
// Outputs: none.
async function applyMainSettings(newSettings) {
  const oldSettings = mainSettings;
  mainSettings = newSettings;
  mainSettingsSubmitButton.disabled = true;
  const saved = await saveSettings(mainSettingsProblems);
  mainSettingsSubmitButton.disabled = false;
  if (!saved) {
    mainSettings = oldSettings;
    return;
  }

  // Update the home screen, but keep anything that the user entered
  if (
    newSettings.default_rounds !== oldSettings.default_rounds &&
    (areRoundsAutomatic || roundsInput.value.trim() === "")
  ) {
    fillStartingRounds();
  }
  if (
    (newSettings.default_seed !== oldSettings.default_seed ||
      newSettings.random_seed !== oldSettings.random_seed) &&
    (isSeedAutomatic || seedInput.value.trim() === "")
  ) {
    fillStartingSeed();
  }

  if (pastTextCards.children.length > newSettings.max_past_texts) {
    if (!await limitPastTexts(newSettings.max_past_texts)) {
      return;
    }
  }
  mainSettingsDialog.close();
}

// Forgets the oldest past texts. If the change can't be saved, shows a message in
// the Settings window.
// Input:  limit (number) - how many texts to keep, or 0 to forget all of them.
// Output: Promise<boolean> - true if it worked.
async function limitPastTexts(limit) {
  let texts = null;
  try {
    texts = await window.pywebview.api.limit_past_texts(limit);
  } catch (error) {
    console.error(error);
  }

  if (texts === null) {
    showProblems(["The past texts couldn't be changed."], mainSettingsProblems);
    return false;
  }

  // Remove the message from an earlier try that didn't work
  showProblems([], mainSettingsProblems);
  showPastTexts(texts);
  return true;
}

// Opens a popup that asks the user to confirm a change from the Settings window.
// Inputs: title (string) - the question to ask.
//         message (string) - what will happen.
//         buttonText (string) - the name of the button that continues.
//         onConfirm (function) - what to do if the user continues.
// Outputs: none.
function openConfirmPopup(title, message, buttonText, onConfirm) {
  confirmTitle.textContent = title;
  confirmMessage.textContent = message;
  confirmContinueButton.textContent = buttonText;
  continueWithConfirm = onConfirm;
  confirmDialog.showModal();
}

// Makes a window close when the user clicks the dimmed area around it.
// Input:  dialog (element) - the window.
// Outputs: none.
function closeOnOutsideClick(dialog) {
  // Clicks inside of the window are on its contents, not on the dialog itself.
  // The press must also start outside, so that selecting text in a textbox and
  // letting go outside of the window doesn't close it.
  let pressedOutside = false;
  dialog.addEventListener("mousedown", (event) => {
    pressedOutside = event.target === dialog;
  });
  dialog.addEventListener("click", (event) => {
    if (pressedOutside && event.target === dialog) {
      dialog.close();
    }
  });
}

// Shows the menu of one of the tabs in the UI Settings window and the shortcuts
// to its sections, and hides the ones of the other tabs.
// Input:  selectedTab (element) - the tab's button.
// Outputs: none.
function showSettingsTab(selectedTab) {
  const dialog = selectedTab.closest("dialog");
  for (const tab of dialog.querySelectorAll('[role="tab"]')) {
    const isSelected = tab === selectedTab;
    tab.setAttribute("aria-selected", String(isSelected));
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !isSelected;
  }
  for (const shortcuts of dialog.querySelectorAll(".settings-shortcuts")) {
    shortcuts.hidden = shortcuts.dataset.tab !== selectedTab.id;
  }
  if (selectedTab === fontTab) {
    showInstalledFonts();
  }
}

// Scrolls to a section of the menu in the UI Settings window.
// Input:  shortcut (element) - the button that was clicked, whose
//             "data-section" is the section to go to.
// Outputs: none.
function goToSettingsSection(shortcut) {
  document.getElementById(shortcut.dataset.section).scrollIntoView({ behavior: "smooth" });
}

// Finds a custom theme.
// Input:  id (string) - the theme's id, like "custom-1".
// Output: object or undefined - the theme, or undefined if it's not a custom
//             theme.
function findCustomTheme(id) {
  return customThemes.find((theme) => theme.id === id);
}

// Calculates how bright a color looks.
// Input:  color (string) - the color, like "#e3f0fb".
// Output: number - the brightness, from 0 (black) to 1 (white).
function getBrightness(color) {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const value = parseInt(color.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

// Calculates how easy it is to tell two colors apart.
// Inputs: color1 (string) - the first color.
//         color2 (string) - the second color.
// Output: number - the contrast, from 1 (the same) to 21 (black and white).
function getContrast(color1, color2) {
  const [darker, lighter] = [getBrightness(color1), getBrightness(color2)].sort((a, b) => a - b);
  return (lighter + 0.05) / (darker + 0.05);
}

// Sets the colors used by an element and everything inside of it.
// Inputs: element (element) - the element to color.
//         theme (object or undefined) - the custom theme to use, or undefined to
//             go back to the colors in style.css.
// Outputs: none.
function applyThemeColors(element, theme) {
  if (!theme) {
    for (const property of ["--background-color", "--main-color", "--problem-color", "color-scheme"]) {
      element.style.removeProperty(property);
    }
    return;
  }

  // Use the error message color that's the easiest to read on the background
  const problemColor = PROBLEM_COLORS.reduce((best, color) =>
    getContrast(color, theme.background) > getContrast(best, theme.background) ? color : best
  );
  element.style.setProperty("--background-color", theme.background);
  element.style.setProperty("--main-color", theme.main);
  element.style.setProperty("--problem-color", problemColor);

  // Make scrollbars match a light or dark background
  const isDark = getBrightness(theme.background) < getBrightness(theme.main);
  element.style.setProperty("color-scheme", isDark ? "dark" : "light");
}

// Changes the color theme of the whole app, and marks its card as the current
// one. The colors of the default themes are in style.css.
// Input:  theme (string) - the theme's name, as written in "data-theme".
// Outputs: none.
function setTheme(theme) {
  currentTheme = theme;
  document.documentElement.dataset.theme = theme;
  applyThemeColors(document.documentElement, findCustomTheme(theme));
  for (const card of document.querySelectorAll(".theme-card")) {
    card.setAttribute("aria-pressed", String(card.dataset.theme === theme));
  }
}

// Changes the color theme, and saves it as the user's choice.
// Input:  theme (string) - the theme's name, as written in "data-theme".
// Outputs: none.
function selectTheme(theme) {
  setTheme(theme);
  saveSettings();
}

// Gets the cards of all of the fonts, including the installed ones.
// Inputs: none.
// Output: NodeList - the cards.
function getFontCards() {
  return document.querySelectorAll(".font-card");
}

// Loads an installed font into the page.
// Inputs: name (string) - the font's name.
//         isPreview (boolean) - whether to only load the characters needed for
//             the font's card, which is much faster.
// Output: object or null - the "family" to use in "font-family" and the loaded
//             "faces" (regular and bold), or null if it couldn't be loaded.
async function loadInstalledFont(name, isPreview) {
  // Large files take a few seconds to send, so first try to use them by name. The
  // whole file is only needed if the system doesn't allow that.
  for (const skipLarge of isPreview ? [false] : [true, false]) {
    try {
      const files = await window.pywebview.api.read_installed_font(name, isPreview, skipLarge);
      if (files.length === 0) {
        return null;
      }

      // Each font gets its own family name, so it can't be mixed up with others
      loadedFontCount += 1;
      const family = `Installed ${loadedFontCount}`;
      const faces = files.map((file) => createFontFace(family, file));
      await Promise.all(faces.map((face) => face.load()));
      faces.forEach((face) => document.fonts.add(face));
      return { family, faces };
    } catch (error) {
      console.error(error);
    }
  }
  return null;
}

// Creates one style of an installed font. It still has to be loaded.
// Inputs: family (string) - the name to use for it in "font-family".
//         file (object) - the style's "data", "names", and "weight", in the format
//             described in installed_fonts.py.
// Output: FontFace - the style.
function createFontFace(family, { data, names, weight }) {
  // Some fonts have small mistakes that stop their files from loading, but the
  // system might still be able to show them, so also ask for them by name
  const sources = names.map((systemName) => `local(${JSON.stringify(systemName)})`);
  if (data !== null) {
    sources.unshift(`url(data:font/ttf;base64,${data})`);
  }
  return new FontFace(family, sources.join(", "), { ...FONT_OPTIONS, weight });
}

// Changes the font of the whole app, and marks its card as the current one.
// Input:  font (string) - the name of a default font, as written in "data-font",
//             or INSTALLED_PREFIX and then the name of an installed font.
// Output: boolean - true, or false if the font couldn't be loaded and the default
//             one is used instead.
async function setFont(font) {
  currentFont = font;
  for (const card of getFontCards()) {
    card.setAttribute("aria-pressed", String(card.dataset.font === font));
  }

  // Load the font if it's an installed one
  let installedFont = null;
  if (font.startsWith(INSTALLED_PREFIX)) {
    installedFont = await loadInstalledFont(font.slice(INSTALLED_PREFIX.length), false);
    const wasReplaced = currentFont !== font;
    if (wasReplaced) {
      return true;
    }
    if (installedFont === null) {
      await setFont(DEFAULT_FONT);
      return false;
    }
  }

  // Use the font. The names of the default fonts are in style.css.
  const page = document.documentElement;
  page.dataset.font = font;
  if (installedFont) {
    page.style.setProperty("--font", `"${installedFont.family}"`);
  } else {
    page.style.removeProperty("--font");
  }

  // Unload the last installed font, since some of them are very large
  currentFontFaces.forEach((face) => document.fonts.delete(face));
  currentFontFaces = installedFont ? installedFont.faces : [];
  measureDigits();
  return true;
}

// Changes the font, and saves it as the user's choice.
// Input:  font (string) - the font's name, in the same format as in setFont.
// Outputs: none.
async function selectFont(font) {
  const wasLoaded = await setFont(font);
  saveSettings();
  if (!wasLoaded) {
    await lastSave;
    showProblems([`${font.slice(INSTALLED_PREFIX.length)} couldn't be loaded.`], settingsProblems);
  }
}

// Calculates the largest size that fits the alphabet on one line of each font's
// card. The alphabet only shrinks if it's too wide at its normal size.
// Input:  cards (iterable of elements) - the cards to fit (all of them by default).
// Outputs: none.
function fitFontSamples(cards = getFontCards()) {
  // Measure every card before changing any of them, which is much faster than
  // switching between the two
  const fits = [];
  for (const card of cards) {
    const sample = card.querySelector(".font-sample");
    const textWidth = sample.firstElementChild.offsetWidth;

    // Widths are 0 while a card is hidden
    if (textWidth > 0) {
      // Leave 1% of the space empty, since widths are rounded
      const widthPerPixel = textWidth / parseFloat(getComputedStyle(sample).fontSize);
      fits.push([sample, (0.99 * sample.clientWidth) / widthPerPixel]);
    }
  }
  for (const [sample, fitSize] of fits) {
    sample.style.setProperty("--fit-size", `${fitSize.toFixed(2)}px`);
  }
}

// Finds the installed fonts, and adds a card for each one. This only happens the
// first time that the Font menu is opened.
// Inputs: none.
// Outputs: none.
async function showInstalledFonts() {
  if (wereFontsRequested) {
    return;
  }
  wereFontsRequested = true;
  fontMessage.textContent = "Looking for your fonts...";
  let names = [];
  try {
    names = await window.pywebview.api.get_installed_fonts();
  } catch (error) {
    console.error(error);
  }

  // Leave out the fonts that are already in the Default Fonts section
  const defaultNames = [...document.querySelectorAll("#default-fonts .font-name")].map((element) =>
    element.textContent.trim()
  );
  for (const name of names) {
    if (defaultNames.includes(name)) {
      continue;
    }
    const card = installedFontTemplate.content.firstElementChild.cloneNode(true);
    const font = INSTALLED_PREFIX + name;
    card.querySelector(".font-name-text").textContent = name;
    card.dataset.font = font;
    card.setAttribute("aria-pressed", String(font === currentFont));
    card.addEventListener("click", () => selectFont(font));
    installedFontCards.append(card);
    fontCardObserver.observe(card);
  }
  searchInstalledFonts();
}

// Only shows the installed fonts whose names include the text in the search line.
// Inputs: none.
// Outputs: none.
function searchInstalledFonts() {
  const search = fontSearchInput.value.trim().toLowerCase();
  let matches = 0;
  for (const card of installedFontCards.children) {
    const name = card.querySelector(".font-name-text").textContent;
    card.hidden = !name.toLowerCase().includes(search);
    matches += card.hidden ? 0 : 1;
  }

  // Explain why there are no cards
  if (matches > 0) {
    fontMessage.textContent = "";
  } else {
    fontMessage.textContent = search ? "No fonts match your search." : "No fonts were found.";
  }

  // The cards that were hidden before haven't been fitted yet
  fitFontSamples();
}

// Keeps track of which installed fonts' cards are on the screen, so that only
// their fonts are loaded.
// Input:  entries (IntersectionObserverEntry[]) - the cards that appeared or
//             disappeared.
// Outputs: none.
function handleVisibleFontCards(entries) {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      waitingFontCards.add(entry.target);
    } else {
      waitingFontCards.delete(entry.target);
    }
  }
  loadFontPreviews();
}

// Loads the fonts of the cards that are on the screen. They're loaded together,
// because the page has to be redrawn each time that fonts are added.
// Inputs: none.
// Outputs: none.
async function loadFontPreviews() {
  if (areFontPreviewsLoading) {
    return;
  }
  areFontPreviewsLoading = true;

  // More cards can appear while these are loading, so keep going until none are left
  while (waitingFontCards.size > 0) {
    const cards = [...waitingFontCards];
    waitingFontCards.clear();
    const fonts = await Promise.all(
      cards.map((card) => {
        fontCardObserver.unobserve(card);
        return loadInstalledFont(card.dataset.font.slice(INSTALLED_PREFIX.length), true);
      })
    );

    // Show the alphabets, and remove the cards of fonts that can't be shown
    const loadedCards = cards.filter((card, index) => fonts[index] !== null);
    cards.forEach((card, index) => {
      if (fonts[index] === null) {
        card.remove();
      } else {
        card.style.setProperty("--font", `"${fonts[index].family}"`);
      }
    });
    fitFontSamples(loadedCards);
    loadedCards.forEach((card) => card.classList.remove("font-loading"));
  }
  areFontPreviewsLoading = false;
}

// Saves all of the settings, so that they are kept after the app closes. Each save
// waits for the one before it, so the latest settings are always saved last. If
// they can't be saved, shows a message.
// Input:  problems (element) - where to show the message. If left out, it's shown
//             in the UI Settings window.
// Output: Promise<boolean> - true if the settings were saved.
function saveSettings(problems = settingsProblems) {
  const settings = structuredClone({
    theme: currentTheme,
    font: currentFont,
    custom_themes: customThemes,
    sidebar_width: chosenSidebarWidth,
    hidden_sections: getHiddenSections(),
    zoom,
    ...mainSettings,
  });
  lastSave = lastSave.then(async () => {
    let saved = false;
    try {
      saved = await window.pywebview.api.save_settings(settings);
    } catch (error) {
      console.error(error);
    }
    showProblems(saved ? [] : ["Your settings couldn't be saved."], problems);
    return saved;
  });
  return lastSave;
}

// Loads the saved settings, and uses them.
// Inputs: none.
// Outputs: none.
async function loadSettings() {
  const settings = await window.pywebview.api.get_settings();
  customThemes = settings.custom_themes;
  chosenSidebarWidth = settings.sidebar_width;
  updateSidebarWidth();
  for (const button of sectionButtons) {
    setSectionOpen(button, !settings.hidden_sections.includes(button.dataset.section));
  }
  showCustomThemes();

  // Set the zoom level first, because changing it saves the settings if they're set
  // to remember it
  if (settings.remember_zoom) {
    setZoom(settings.zoom);
  }
  for (const key of Object.keys(mainSettings)) {
    mainSettings[key] = settings[key];
  }
  fillStartingRounds();
  fillStartingSeed();

  // Keep the default theme if the saved one doesn't exist anymore
  const cards = [...document.querySelectorAll(".theme-card")];
  if (cards.some((card) => card.dataset.theme === settings.theme)) {
    setTheme(settings.theme);
  }

  // Keep the default font if the saved one doesn't exist. For installed fonts,
  // setFont checks this.
  const isInstalled = settings.font.startsWith(INSTALLED_PREFIX);
  if (isInstalled || [...getFontCards()].some((card) => card.dataset.font === settings.font)) {
    await setFont(settings.font);
  }
}

// Creates the cards of the custom themes, replacing the ones already there.
// Inputs: none.
// Outputs: none.
function showCustomThemes() {
  document.querySelectorAll(".custom-theme").forEach((element) => element.remove());
  for (const theme of customThemes) {
    const element = customThemeTemplate.content.firstElementChild.cloneNode(true);
    applyThemeColors(element, theme);
    element.querySelector(".theme-name-text").textContent = theme.name;

    const card = element.querySelector(".theme-card");
    card.dataset.theme = theme.id;
    card.title = theme.name;
    card.setAttribute("aria-pressed", String(theme.id === currentTheme));
    card.addEventListener("click", () => selectTheme(theme.id));

    const editButton = element.querySelector(".edit-theme-button");
    editButton.setAttribute("aria-label", `Edit ${theme.name}`);
    editButton.addEventListener("click", () => openEditTheme(theme.id));

    addThemeButton.before(element);
  }
}

// Gets the colors of the current theme.
// Inputs: none.
// Output: object - the "background" and "main" colors, like "#e3f0fb".
function getCurrentColors() {
  // The colors are read from the theme's card, because the app's own colors
  // could be in the middle of fading. They're given as "rgb(227, 240, 251)".
  const style = getComputedStyle(document.querySelector('.theme-card[aria-pressed="true"]'));
  const [background, main] = ["--background-color", "--main-color"].map((property) => {
    const values = style.getPropertyValue(property).match(/\d+/g).slice(0, 3);
    return "#" + values.map((value) => Number(value).toString(16).padStart(2, "0")).join("");
  });
  return { background, main };
}

// Checks whether a theme already has a name. Capital letters don't matter.
// Inputs: name (string) - the name to check.
//         ignoredId (string or null) - the id of a theme to skip, or null.
// Output: bool - True if a default or custom theme has the name.
function isNameTaken(name, ignoredId) {
  const cards = [...document.querySelectorAll(".theme-card")];
  return cards.some(
    (card) =>
      card.dataset.theme !== ignoredId &&
      card.querySelector(".theme-name").textContent.trim().toLowerCase() === name.toLowerCase()
  );
}

// Creates a name for a new theme, using the lowest number that isn't taken.
// Inputs: none.
// Output: string - the name, like "Custom 1".
function getAutomaticName() {
  let number = 1;
  while (isNameTaken(`Custom ${number}`, null)) {
    number += 1;
  }
  return `Custom ${number}`;
}

// Opens the Create Theme window, starting with an automatic name and the current
// theme's colors.
// Inputs: none.
// Outputs: none.
function openCreateTheme() {
  editedThemeId = null;
  openThemeDialog("Create Theme", "Create Theme", { name: getAutomaticName(), ...getCurrentColors() });
}

// Opens the Edit Theme window for a custom theme.
// Input:  id (string) - the theme's id.
// Outputs: none.
function openEditTheme(id) {
  editedThemeId = id;
  openThemeDialog("Edit Theme", "Apply Changes", findCustomTheme(id));
}

// Opens the window used for both creating and editing a theme.
// Inputs: title (string) - the window's title.
//         submitText (string) - the text of the button in the bottom right.
//         theme (object) - the "name", "background", and "main" to start with.
// Outputs: none.
function openThemeDialog(title, submitText, theme) {
  themeDialogTitle.textContent = title;
  themeSubmitButton.textContent = submitText;
  deleteThemeButton.hidden = editedThemeId === null;
  startingName = theme.name;
  nameInput.value = theme.name;
  backgroundInput.value = theme.background;
  mainInput.value = theme.main;
  showColor(backgroundInput);
  showColor(mainInput);
  showProblems([], themeProblems);
  themeDialog.showModal();
}

// Shows a textbox's color in the circle next to it. If the color isn't valid,
// the circle keeps showing the last valid one.
// Input:  input (element) - the textbox.
// Outputs: none.
function showColor(input) {
  if (COLOR_PATTERN.test(input.value)) {
    input.nextElementSibling.style.backgroundColor = input.value;
  }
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

// Checks the name and colors in the Create or Edit Theme window. If they aren't
// valid, the window stays open and shows what needs to be fixed. If only the
// name is blank, a popup warns the user that the starting name will be used.
// Input:  event (SubmitEvent) - from the button or the Enter key.
// Outputs: none.
function submitTheme(event) {
  // Stop the page from reloading, which is what forms normally do
  event.preventDefault();
  const name = nameInput.value.trim();
  const theme = {
    name,
    background: backgroundInput.value,
    main: mainInput.value,
  };

  // Check the name
  const problems = [];
  if (isNameTaken(name, editedThemeId)) {
    problems.push(`There's already a theme named "${name}".`);
  }

  // Check the colors
  if (!COLOR_PATTERN.test(theme.background)) {
    problems.push("Background and Fills must be a color like #1a2b3c.");
  }
  if (!COLOR_PATTERN.test(theme.main)) {
    problems.push("Borders and Text must be a color like #1a2b3c.");
  }
  if (
    COLOR_PATTERN.test(theme.main) &&
    theme.background.toLowerCase() === theme.main.toLowerCase()
  ) {
    problems.push("The two colors can't be the same.");
  }
  showProblems(problems, themeProblems);
  if (problems.length > 0) {
    return;
  }

  if (name === "") {
    openBlankNamePopup(startingName, nameInput, useStartingName);
  } else {
    saveTheme(theme);
  }
}

// Saves the theme using the starting name, after the user continues from the
// blank name popup.
// Inputs: none.
// Outputs: none.
function useStartingName() {
  saveTheme({
    name: startingName,
    background: backgroundInput.value,
    main: mainInput.value,
  });
}

// Opens a popup that warns the user that a blank name will be replaced.
// Inputs: name (string) - the name that will be used instead.
//         input (element) - the blank textbox, to return to when the popup closes.
//         onContinue (function) - what to do if the user continues.
// Outputs: none.
function openBlankNamePopup(name, input, onContinue) {
  blankNameInput = input;
  continueWithBlankName = onContinue;
  blankNameTitle.textContent = `Use "${name}"?`;
  blankNameDialog.showModal();
}

// Closes the Create or Edit Theme window, and creates or changes the theme.
// Input:  theme (object) - the theme's "name", and its "background" and "main"
//             colors, which must already be valid.
// Outputs: none.
function saveTheme(theme) {
  themeDialog.close();
  if (editedThemeId === null) {
    addCustomTheme(theme);
  } else {
    Object.assign(findCustomTheme(editedThemeId), theme);
    showCustomThemes();
    selectTheme(currentTheme);
  }
}

// Adds a custom theme, and switches to it. Its id uses the lowest number that
// isn't being used.
// Input:  theme (object) - the theme's "name", and its "background" and "main"
//             colors.
// Outputs: none.
function addCustomTheme(theme) {
  let number = 1;
  while (findCustomTheme(`custom-${number}`)) {
    number += 1;
  }
  const id = `custom-${number}`;
  customThemes.push({ id, ...theme });
  showCustomThemes();
  selectTheme(id);

  // Scroll down to the new card, which is always at the end of the section
  document.getElementById("custom-themes").scrollIntoView({ behavior: "smooth", block: "end" });
}

// Opens a popup that asks the user to confirm that they want to delete something.
// Inputs: name (string) - the name of what will be deleted.
//         onConfirm (function) - deletes it.
// Outputs: none.
function openDeletePopup(name, onConfirm) {
  continueWithDelete = onConfirm;
  deleteDialogTitle.textContent = `Delete ${name}?`;
  deleteDialog.showModal();
}

// Asks the user to confirm that they want to delete the theme being edited.
// Inputs: none.
// Outputs: none.
function confirmDeleteTheme() {
  openDeletePopup(findCustomTheme(editedThemeId).name, deleteTheme);
}

// Deletes the theme being edited. If it's the current theme, switches to the
// default one.
// Inputs: none.
// Outputs: none.
function deleteTheme() {
  themeDialog.close();
  customThemes = customThemes.filter((theme) => theme.id !== editedThemeId);
  showCustomThemes();
  selectTheme(currentTheme === editedThemeId ? DEFAULT_THEME : currentTheme);
  addThemeButton.focus();
}

// Changes the zoom level. Everything sized in "rem" in style.css resizes.
// Input:  newZoom (number) - the new zoom level, in percent. Levels outside of
//             the allowed range are moved to the nearest allowed level.
// Outputs: none.
function setZoom(newZoom) {
  const oldZoom = zoom;
  zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, newZoom));
  document.documentElement.style.fontSize = `${BASE_FONT_SIZE * zoom / 100}px`;
  zoomLabel.textContent = `${zoom}%`;
  updateSidebarWidth();

  // Disable a zoom button at the end of the range
  zoomOutButton.disabled = zoom === MIN_ZOOM;
  zoomInButton.disabled = zoom === MAX_ZOOM;

  if (mainSettings.remember_zoom && zoom !== oldZoom) {
    saveSettings();
  }
}

// Checks whether the key for zooming is held: Ctrl, or either Ctrl or Cmd on a Mac.
// Input:  event (KeyboardEvent or WheelEvent) - the key press or wheel movement.
// Output: boolean - true if it's held.
function isZoomKeyHeld(event) {
  return event.ctrlKey || (IS_MAC && event.metaKey);
}

// Gets the keybind for the keys that are being pressed.
// Input:  event (KeyboardEvent) - the key press.
// Output: string or null - the keybind, in the format described in settings.py, or
//         null if the keys can't be one (like Ctrl on its own).
function getKeybind(event) {
  // AltGr types symbols on some keyboards, and the Windows key is used by Windows
  if (
    event.isComposing ||
    event.getModifierState("AltGraph") ||
    (event.metaKey && !IS_MAC) ||
    INCOMPLETE_KEYS.has(event.key)
  ) {
    return null;
  }

  let key = event.key;
  let hasShift = event.shiftKey;
  if (key in SYMBOL_NAMES) {
    // Shift doesn't matter for these, because "+" needs it on some keyboards
    key = SYMBOL_NAMES[key];
    hasShift = false;
  } else if (key === " ") {
    key = "Space";
  } else if (key.length === 1) {
    // Shift and Alt can change which symbol is typed, and some keyboards don't have
    // the letters A to Z. In those cases, use the key's position instead.
    const letter = /^Key([A-Z])$/.exec(event.code);
    const digit = /^Digit([0-9])$/.exec(event.code);
    if (letter && (event.altKey || key > "~")) {
      key = letter[1];
    } else if (digit && hasShift) {
      key = digit[1];
    } else if (hasShift && event.code in PUNCTUATION_KEYS) {
      key = PUNCTUATION_KEYS[event.code];
    }
    key = key.toUpperCase();
  }

  const modifiers = [
    [isZoomKeyHeld(event), "Ctrl+"],
    [event.altKey, "Alt+"],
    [hasShift, "Shift+"],
  ];
  return modifiers.map(([isHeld, name]) => (isHeld ? name : "")).join("") + key;
}

// Writes a keybind the way that it's shown to the user.
// Input:  keybind (string) - the keybind, in the format described in settings.py.
// Output: string - like "Ctrl + Left Arrow", or "None" if it's blank.
function formatKeybind(keybind) {
  if (keybind === "") {
    return "None";
  }
  return keybind.split("+").map((part) => {
    if (IS_MAC && part in MAC_NAMES) {
      return MAC_NAMES[part];
    }

    // Names like "ArrowLeft" and "PageUp" are made of two words
    const arrow = /^Arrow(.+)$/.exec(part);
    return arrow ? `${arrow[1]} Arrow` : part.replace(/([a-z])([A-Z])/g, "$1 $2");
  }).join(" + ");
}

// Checks whether the user is allowed to choose a keybind.
// Input:  keybind (string) - the keybind, in the format described in settings.py.
// Output: boolean - false if the keys are needed for something else.
function isKeybindAllowed(keybind) {
  const key = keybind.split("+").at(-1);
  if (key === "Escape" || key === "Tab") {
    return false;
  }
  return !RESERVED_KEYBINDS.has(keybind);
}

// Does the action whose keybind is being pressed, if there is one.
// Input:  event (KeyboardEvent) - the key press.
// Outputs: none.
function useKeybind(event) {
  const keybind = event.defaultPrevented ? null : getKeybind(event);
  if (keybind === null) {
    return;
  }

  // Never use the zoom that is built into the window
  if (["Ctrl+Plus", "Ctrl+Minus", "Ctrl+0"].includes(keybind)) {
    event.preventDefault();
  }

  // In textboxes, keys that type or edit text keep their normal job
  const key = keybind.split("+").at(-1);
  if (
    event.target.matches("input:not([type=checkbox]), textarea") &&
    (!/^(Ctrl|Alt)\+/.test(keybind) || EDITING_KEYS.has(key))
  ) {
    return;
  }

  // Find the action, and check that it can be used right now. Only zooming can be used
  // while a window is open.
  const name = Object.keys(mainSettings.keybinds)
    .find((other) => mainSettings.keybinds[other] === keybind);
  const action = KEYBIND_ACTIONS[name];
  if (
    !action ||
    (action.screen && action.screen.hidden) ||
    (!action.worksInWindows && document.querySelector("dialog[open]"))
  ) {
    return;
  }

  // Holding the keys down only repeats some of the actions
  event.preventDefault();
  if (!event.repeat || action.repeats) {
    action.run();
  }
}

// Goes to a round.
// Input:  round (number) - the round's number.
// Outputs: none.
function goToRound(round) {
  if (round !== currentRound) {
    currentRound = round;
    showCurrentRound();
  }
}

// Shows the full text until the user lets go of the keys.
// Inputs: none.
// Outputs: none.
function startPeek() {
  peekScrollTop = roundScroller.scrollTop;
  roundText.textContent = rounds[0];
}

// Goes back to the current round's text after showing the full text.
// Inputs: none.
// Outputs: none.
function endPeek() {
  if (peekScrollTop !== null) {
    roundText.textContent = rounds[currentRound];
    roundScroller.scrollTop = peekScrollTop;
    peekScrollTop = null;
  }
}

// Shows the keybinds that are being edited in the Settings window.
// Inputs: none.
// Outputs: none.
function showKeybinds() {
  for (const row of keybindRows) {
    const keybind = editedKeybinds[row.dataset.action];
    const button = row.querySelector(".keybind-button");
    const isRecording = row === recordingRow;
    const text = isRecording ? "Press keys\u2026" : formatKeybind(keybind);
    button.textContent = text;
    button.classList.toggle("recording", isRecording);
    button.setAttribute("aria-label", `${getActionName(row)}: ${text}`);
    row.querySelector(".clear-keybind-button").disabled = keybind === "";
  }
}

// Gets the name of the action in a row of the Keybinds menu.
// Input:  row (element) - the row.
// Output: string - the name.
function getActionName(row) {
  return row.querySelector("span").textContent;
}

// Starts or stops waiting for the user to press the keys for a keybind.
// Input:  row (element or null) - the row of the keybind, or null to stop.
// Outputs: none.
function setRecordingRow(row) {
  recordingRow = row;
  showProblems([], mainSettingsProblems);
  showKeybinds();
}

// Changes a keybind to the keys that the user presses in the Settings window. If
// they're already used, a popup asks the user first.
// Input:  event (KeyboardEvent) - the key press.
// Outputs: none.
function recordKeybind(event) {
  if (recordingRow === null) {
    return;
  }

  // Stop the keys from doing anything else, like closing the window
  event.preventDefault();
  event.stopPropagation();
  if (event.key === "Escape") {
    setRecordingRow(null);
    return;
  }
  const keybind = getKeybind(event);
  if (keybind === null) {
    return;
  }
  if (!isKeybindAllowed(keybind)) {
    showProblems(
      [`${formatKeybind(keybind)} is needed for something else. Please press other keys.`],
      mainSettingsProblems
    );
    return;
  }

  const row = recordingRow;
  const action = row.dataset.action;
  const other = [...keybindRows].find((otherRow) => (
    otherRow !== row && editedKeybinds[otherRow.dataset.action] === keybind
  ));
  setRecordingRow(null);
  if (!other) {
    editedKeybinds[action] = keybind;
    showKeybinds();
    return;
  }
  openConfirmPopup(
    `Use ${formatKeybind(keybind)} for ${getActionName(row)}?`,
    `It's already used for ${getActionName(other)}, which will be left without a keybind.`,
    "Continue",
    () => {
      editedKeybinds[other.dataset.action] = "";
      editedKeybinds[action] = keybind;
      showKeybinds();
    }
  );
}

// Puts the original keybinds back in the Settings window. Like the other changes,
// they're only saved once the user applies them.
// Inputs: none.
// Outputs: none.
async function resetKeybinds() {
  try {
    editedKeybinds = await window.pywebview.api.get_default_keybinds();
    setRecordingRow(null);
  } catch (error) {
    showProblems(["The keybinds couldn't be reset."], mainSettingsProblems);
    console.error(error);
  }
}

// Zooms by one step for each notch the mouse wheel moves while Ctrl is held.
// Touchpads report many small movements, so these are added up until they make
// a full notch.
// Input:  event (WheelEvent) - the mouse wheel movement.
// Outputs: none.
function zoomWithWheel(event) {
  if (!isZoomKeyHeld(event)) {
    return;
  }

  // Stop the text from scrolling and the built-in zoom from also reacting
  event.preventDefault();

  // Scrolling up is negative, and zooms in
  wheelMovement -= event.deltaY;
  const notches = Math.trunc(wheelMovement / WHEEL_NOTCH);
  if (notches !== 0) {
    wheelMovement -= notches * WHEEL_NOTCH;
    setZoom(zoom + notches * ZOOM_STEP);
  }
}

// Fills in the number of rounds that the home screen starts with.
// Inputs: none.
// Outputs: none.
function fillStartingRounds() {
  roundsInput.value = mainSettings.default_rounds;
  areRoundsAutomatic = true;
}

// Fills in the seed that the home screen starts with: a new random one, or the
// default seed.
// Inputs: none.
// Outputs: none.
function fillStartingSeed() {
  seedInput.value = mainSettings.random_seed
    ? Math.floor(Math.random() * MAX_RANDOM_SEED) + 1
    : mainSettings.default_seed;
  isSeedAutomatic = true;
  isSeedUsed = false;
}

// Connect the buttons to their functions
sendButton.addEventListener("click", sendInputs);
previousButton.addEventListener("click", () => changeRound(-1));
nextButton.addEventListener("click", () => changeRound(1));
roundInput.addEventListener("mousedown", selectRoundNumber);
roundInput.addEventListener("keydown", finishTypingRound);
roundInput.addEventListener("blur", goToTypedRound);
exitButton.addEventListener("click", () => showScreen(homeScreen));
zoomOutButton.addEventListener("click", () => setZoom(zoom - ZOOM_STEP));
zoomInButton.addEventListener("click", () => setZoom(zoom + ZOOM_STEP));

// Connect the memorization method, and the inputs for chunking
connectDropdown(methodDropdown, setMethod);
connectDropdown(modeDropdown, () => {});
connectDropdown(editChunkInputs.modeDropdown, () => {});
for (const chunkInputs of [homeChunkInputs, editChunkInputs]) {
  chunkInputs.countInput.addEventListener("input", () => updateChunkBoxes(chunkInputs));
}
updateChunkBoxes(homeChunkInputs);

// Connect the Save Session button and window
saveSessionButton.addEventListener("click", openSaveSession);
sessionCloseButton.addEventListener("click", () => sessionDialog.close());
closeOnOutsideClick(sessionDialog);
sessionNameInput.addEventListener("input", () => showProblems([], sessionProblems));
sessionForm.addEventListener("submit", submitSession);

// Connect the Edit Session window
editSessionCloseButton.addEventListener("click", () => editSessionDialog.close());
closeOnOutsideClick(editSessionDialog);
editSessionForm.addEventListener("input", () => showProblems([], editSessionProblems));
editSessionForm.addEventListener("submit", submitEditedSession);
deleteSessionButton.addEventListener("click", () => {
  openDeletePopup(editedSession.name, deleteSession);
});

// Connect the overwrite popup, which returns to the name when it closes
overwriteCancelButton.addEventListener("click", () => overwriteDialog.close());
overwriteConfirmButton.addEventListener("click", () => {
  overwriteDialog.close();
  continueWithOverwrite();
});
closeOnOutsideClick(overwriteDialog);
overwriteDialog.addEventListener("close", () => overwriteNameInput.focus());

// Arrange the bottom row again when its space or its buttons change size
const bottomRowObserver = new ResizeObserver(arrangeBottomRow);
for (const element of [
  sendRow, sendButton, saveSessionButton, exitRow, exitButton, zoomControl,
]) {
  bottomRowObserver.observe(element);
}

// Connect the sidebar. Its Esc key is checked before the menu's, so that one press
// doesn't close both.
sidebarButton.addEventListener("click", () => setSidebarOpen(!isSidebarOpen()));
document.addEventListener("keydown", closeSidebarOnEscape);
for (const button of sectionButtons) {
  button.addEventListener("click", () => {
    setSectionOpen(button, button.getAttribute("aria-expanded") === "false");
    saveSettings();
  });
}
sidebarBorder.addEventListener("pointerdown", startSidebarResize);
sidebarBorder.addEventListener("dblclick", resetSidebarWidth);
window.addEventListener("resize", updateSidebarWidth);

// Connect the menu, including the ways of closing it
menuButton.addEventListener("click", toggleMenu);
uiSettingsButton.addEventListener("click", openUiSettings);
document.addEventListener("click", closeMenuOnOutsideClick);
document.addEventListener("keydown", closeMenuOnEscape);
homeScreen.addEventListener("scroll", moveMenuWithScreen);

// Remember when the user changes the number of rounds or seed
roundsInput.addEventListener("input", () => {
  areRoundsAutomatic = false;
});
seedInput.addEventListener("input", () => {
  isSeedAutomatic = false;
  isSeedUsed = false;
});

// Connect the Settings window, and the popup that confirms its changes
mainSettingsButton.addEventListener("click", openMainSettings);
mainSettingsCloseButton.addEventListener("click", () => mainSettingsDialog.close());
closeOnOutsideClick(mainSettingsDialog);
mainSettingsForm.addEventListener("input", () => showProblems([], mainSettingsProblems));
mainSettingsForm.addEventListener("submit", submitMainSettings);
randomSeedSwitch.addEventListener("change", updateDefaultSeedInput);
clearPastTextsButton.addEventListener("click", () => {
  openConfirmPopup(
    "Clear all past texts?", "This can't be undone.", "Clear", () => limitPastTexts(0)
  );
});
confirmCancelButton.addEventListener("click", () => confirmDialog.close());
confirmContinueButton.addEventListener("click", () => {
  confirmDialog.close();
  continueWithConfirm();
});
closeOnOutsideClick(confirmDialog);

// Connect the Keybinds menu. Selecting anything else stops waiting for keys.
for (const row of keybindRows) {
  const button = row.querySelector(".keybind-button");
  button.addEventListener("click", () => {
    button.focus();
    setRecordingRow(row === recordingRow ? null : row);
  });
  button.addEventListener("keydown", recordKeybind);
  button.addEventListener("blur", () => {
    if (row === recordingRow) {
      setRecordingRow(null);
    }
  });
  row.querySelector(".clear-keybind-button").addEventListener("click", () => {
    editedKeybinds[row.dataset.action] = "";
    showKeybinds();
  });
}
resetKeybindsButton.addEventListener("click", resetKeybinds);

// Connect the keybinds. Letting go of any key, or leaving the app, ends peeking.
window.addEventListener("keydown", useKeybind);
window.addEventListener("keyup", endPeek);
window.addEventListener("blur", endPeek);

// Connect the UI Settings window
settingsCloseButton.addEventListener("click", () => settingsDialog.close());
closeOnOutsideClick(settingsDialog);
for (const tab of settingsTabs) {
  tab.addEventListener("click", () => showSettingsTab(tab));
}
for (const shortcut of document.querySelectorAll(".settings-shortcuts button")) {
  shortcut.addEventListener("click", () => goToSettingsSection(shortcut));
}
for (const card of document.querySelectorAll(".theme-card")) {
  card.addEventListener("click", () => selectTheme(card.dataset.theme));
}
for (const card of getFontCards()) {
  card.addEventListener("click", () => selectFont(card.dataset.font));
}
fontSearchInput.addEventListener("input", searchInstalledFonts);

// Load the fonts of installed fonts' cards when they appear on the screen
const fontCardObserver = new IntersectionObserver(handleVisibleFontCards);

// Fit the alphabets again when their cards change size or their fonts load
new ResizeObserver(() => fitFontSamples()).observe(fontCardList);
document.fonts.addEventListener("loadingdone", () => fitFontSamples());

// Measure the digits again when a default font loads
document.fonts.addEventListener("loadingdone", measureDigits);

// Connect the Create or Edit Theme window, and the delete confirmation
addThemeButton.addEventListener("click", openCreateTheme);
themeCloseButton.addEventListener("click", () => themeDialog.close());
closeOnOutsideClick(themeDialog);
nameInput.addEventListener("input", () => showProblems([], themeProblems));
backgroundInput.addEventListener("input", handleColorInput);
mainInput.addEventListener("input", handleColorInput);
themeForm.addEventListener("submit", submitTheme);
blankNameCancelButton.addEventListener("click", () => blankNameDialog.close());
blankNameContinueButton.addEventListener("click", () => {
  blankNameDialog.close();
  continueWithBlankName();
});
closeOnOutsideClick(blankNameDialog);
deleteThemeButton.addEventListener("click", confirmDeleteTheme);
deleteCancelButton.addEventListener("click", () => deleteDialog.close());
deleteConfirmButton.addEventListener("click", () => {
  deleteDialog.close();
  continueWithDelete();
});
closeOnOutsideClick(deleteDialog);

// Go to the name's textbox when the blank name popup closes, however it's closed
blankNameDialog.addEventListener("close", () => blankNameInput.focus());

// Connect zooming with the mouse wheel. "passive: false" allows the wheel's normal
// scrolling to be stopped.
window.addEventListener("wheel", zoomWithWheel, { passive: false });

// Set up the page. Python's functions can only be used once pywebview is ready.
setTheme(DEFAULT_THEME);
setFont(DEFAULT_FONT);
setZoom(DEFAULT_ZOOM);
window.addEventListener("pywebviewready", loadSettings);
window.addEventListener("pywebviewready", loadPastTexts);
window.addEventListener("pywebviewready", loadSessions);
