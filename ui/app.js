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

// Finishes when the latest save is done
let lastSave = Promise.resolve();

// The zoom level, and mouse wheel movement that hasn't been used for zooming yet
let zoom = DEFAULT_ZOOM;
let wheelMovement = 0;

// The parts of the page that are used below
const homeScreen = document.getElementById("home-screen");
const seedInput = document.getElementById("seed-input");
const textInput = document.getElementById("text-input");
const roundsInput = document.getElementById("rounds-input");
const problemsMessage = document.getElementById("problems");
const sendButton = document.getElementById("send-button");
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
const settingsDialog = document.getElementById("settings-dialog");
const settingsCloseButton = document.getElementById("settings-close-button");
const settingsTabs = document.querySelectorAll('.settings-tabs [role="tab"]');
const settingsShortcuts = document.querySelectorAll(".settings-shortcuts");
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
const zoomOutButton = document.getElementById("zoom-out-button");
const zoomLabel = document.getElementById("zoom-label");
const zoomInButton = document.getElementById("zoom-in-button");


// Switches to one of the two screens. The user's inputs are kept.
// Input:  screen (element) - the screen to show.
// Outputs: none.
function showScreen(screen) {
  homeScreen.hidden = screen !== homeScreen;
  memorizationScreen.hidden = screen !== memorizationScreen;
  moveMenuWithScreen();
}

// Moves the menu along with the home screen when it scrolls (a small window
// that is zoomed in far), so the menu doesn't cover the textboxes.
// Inputs: none.
// Outputs: none.
function moveMenuWithScreen() {
  menu.style.transform = `translateY(${-homeScreen.scrollTop}px)`;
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

// Sends the user's inputs to Python to build the rounds, then opens the
// memorization screen at Round 0. If any inputs aren't valid, stays on the home
// screen and shows what needs to be fixed.
// Inputs: none (reads from the textboxes).
// Outputs: none.
async function sendInputs() {
  // Turn off the button so the inputs can't be sent twice
  sendButton.disabled = true;
  try {
    const result = await window.pywebview.api.create_rounds(
      textInput.value, roundsInput.value, seedInput.value
    );
    showProblems(result.problems);

    // Make sure the messages and Send button can be seen in a small window
    homeScreen.scrollTop = homeScreen.scrollHeight;

    if (result.problems.length === 0) {
      rounds = result.rounds;
      currentRound = 0;
      showScreen(memorizationScreen);
      showCurrentRound();
    }
  } catch (error) {
    showProblems(["Something went wrong while creating the rounds."]);
    console.error(error);
  } finally {
    sendButton.disabled = false;
  }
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

// Changes rounds when the user presses the left or right arrow key.
// Input:  event (KeyboardEvent) - the key press.
// Outputs: none.
function changeRoundWithKeyboard(event) {
  // Ignore the keys on the home screen, while a window is open, and in textboxes,
  // where they move the typing position. Shortcuts like Alt+Left are also ignored.
  if (
    memorizationScreen.hidden ||
    document.querySelector("dialog[open]") ||
    event.target.matches("input, textarea") ||
    event.ctrlKey || event.altKey || event.shiftKey || event.metaKey
  ) {
    return;
  }

  if (event.key === "ArrowLeft") {
    changeRound(-1);
  } else if (event.key === "ArrowRight") {
    changeRound(1);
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

// Opens the UI Settings window, and closes the menu. While the window is open,
// the page behind it can't be used, and Esc closes it.
// Inputs: none.
// Outputs: none.
function openUiSettings() {
  setMenuOpen(false);

  // The menu button is selected first, because closing the window selects
  // whatever was selected when it opened
  menuButton.focus();
  settingsDialog.showModal();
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
  for (const tab of settingsTabs) {
    const isSelected = tab === selectedTab;
    tab.setAttribute("aria-selected", String(isSelected));
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !isSelected;
  }
  for (const shortcuts of settingsShortcuts) {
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

// Saves the selected theme and font, and the custom themes, and shows a message if they
// couldn't be saved. Saves are done one at a time, so the latest is kept.
// Inputs: none.
// Outputs: none.
function saveSettings() {
  const settings = structuredClone({
    theme: currentTheme,
    font: currentFont,
    custom_themes: customThemes,
  });
  lastSave = lastSave.then(async () => {
    let saved = false;
    try {
      saved = await window.pywebview.api.save_settings(settings);
    } catch (error) {
      console.error(error);
    }
    showProblems(saved ? [] : ["Your settings couldn't be saved."], settingsProblems);
  });
}

// Loads the saved settings, and uses them.
// Inputs: none.
// Outputs: none.
async function loadSettings() {
  const settings = await window.pywebview.api.get_settings();
  customThemes = settings.custom_themes;
  showCustomThemes();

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
    blankNameTitle.textContent = `Use "${startingName}"?`;
    blankNameDialog.showModal();
  } else {
    saveTheme(theme);
  }
}

// Saves the theme using the starting name, after the user continues from the
// blank name popup.
// Inputs: none.
// Outputs: none.
function useStartingName() {
  blankNameDialog.close();
  saveTheme({
    name: startingName,
    background: backgroundInput.value,
    main: mainInput.value,
  });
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

// Asks the user to confirm that they want to delete the theme being edited.
// Inputs: none.
// Outputs: none.
function confirmDeleteTheme() {
  deleteDialogTitle.textContent = `Delete ${findCustomTheme(editedThemeId).name}?`;
  deleteDialog.showModal();
}

// Deletes the theme being edited. If it's the current theme, switches to the
// default one.
// Inputs: none.
// Outputs: none.
function deleteTheme() {
  deleteDialog.close();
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
  zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, newZoom));
  document.documentElement.style.fontSize = `${BASE_FONT_SIZE * zoom / 100}px`;
  zoomLabel.textContent = `${zoom}%`;

  // Disable a zoom button at the end of the range
  zoomOutButton.disabled = zoom === MIN_ZOOM;
  zoomInButton.disabled = zoom === MAX_ZOOM;
}

// Checks whether the key for zooming is held: Ctrl, or either Ctrl or Cmd on a Mac.
// Input:  event (KeyboardEvent or WheelEvent) - the key press or wheel movement.
// Output: boolean - true if it's held.
function isZoomKeyHeld(event) {
  return event.ctrlKey || (IS_MAC && event.metaKey);
}

// Zooms when the user presses Ctrl and +, Ctrl and -, or Ctrl+0 (reset). On a Mac,
// Cmd also works.
// Input:  event (KeyboardEvent) - the key press.
// Outputs: none.
function zoomWithKeyboard(event) {
  // AltGr counts as Ctrl+Alt on some keyboards, where it types symbols
  if (!isZoomKeyHeld(event) || event.altKey) {
    return;
  }

  // "=" is the + key without Shift
  if (event.key === "+" || event.key === "=") {
    setZoom(zoom + ZOOM_STEP);
  } else if (event.key === "-" || event.key === "_") {
    setZoom(zoom - ZOOM_STEP);
  } else if (event.key === "0") {
    setZoom(DEFAULT_ZOOM);
  } else {
    return;
  }

  // Stop the window's built-in zoom from also reacting
  event.preventDefault();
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

// Fills in the seed textbox with the default seed.
// Inputs: none.
// Outputs: none.
async function fillDefaultSeed() {
  seedInput.value = await window.pywebview.api.get_default_seed();
}


// Connect the buttons to their functions
sendButton.addEventListener("click", sendInputs);
previousButton.addEventListener("click", () => changeRound(-1));
nextButton.addEventListener("click", () => changeRound(1));
document.addEventListener("keydown", changeRoundWithKeyboard);
roundInput.addEventListener("mousedown", selectRoundNumber);
roundInput.addEventListener("keydown", finishTypingRound);
roundInput.addEventListener("blur", goToTypedRound);
exitButton.addEventListener("click", () => showScreen(homeScreen));
zoomOutButton.addEventListener("click", () => setZoom(zoom - ZOOM_STEP));
zoomInButton.addEventListener("click", () => setZoom(zoom + ZOOM_STEP));

// Connect the menu, including the ways of closing it
menuButton.addEventListener("click", toggleMenu);
uiSettingsButton.addEventListener("click", openUiSettings);
document.addEventListener("click", closeMenuOnOutsideClick);
document.addEventListener("keydown", closeMenuOnEscape);
homeScreen.addEventListener("scroll", moveMenuWithScreen);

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
blankNameContinueButton.addEventListener("click", useStartingName);
closeOnOutsideClick(blankNameDialog);
deleteThemeButton.addEventListener("click", confirmDeleteTheme);
deleteCancelButton.addEventListener("click", () => deleteDialog.close());
deleteConfirmButton.addEventListener("click", deleteTheme);
closeOnOutsideClick(deleteDialog);

// Go to the name's textbox when the blank name popup closes, however it's closed
blankNameDialog.addEventListener("close", () => nameInput.focus());

// Connect the zoom shortcuts. "passive: false" allows the wheel's normal
// scrolling to be stopped.
window.addEventListener("keydown", zoomWithKeyboard);
window.addEventListener("wheel", zoomWithWheel, { passive: false });

// Set up the page. Python's functions can only be used once pywebview is ready.
setTheme(DEFAULT_THEME);
setFont(DEFAULT_FONT);
setZoom(DEFAULT_ZOOM);
window.addEventListener("pywebviewready", fillDefaultSeed);
window.addEventListener("pywebviewready", loadSettings);
