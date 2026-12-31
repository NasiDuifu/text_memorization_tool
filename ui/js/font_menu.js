/*
 * The Font menu in the UI Settings window: the cards of the fonts, and the search line.
 */

import { loadFontPreview } from "./font_loading.js";
import { getFontCards, getSystemName, INSTALLED_PREFIX, selectFont } from "./fonts.js";
import { getSetting } from "./saved_settings.js";

const fontMenu = document.getElementById("font-menu");
const defaultFontCards = document.querySelector(".font-cards");
const fontSearchInput = document.getElementById("font-search-input");
const fontMessage = document.getElementById("font-message");
const installedFontCards = document.getElementById("installed-font-cards");
const installedFontTemplate = document.getElementById("installed-font-template");

// Whether the list of installed fonts was requested
let wereFontsRequested = false;

// The cards on the screen whose fonts haven't been loaded yet, and whether they're being
// loaded. The observer keeps track of which cards are on the screen.
const waitingFontCards = new Set();
let areFontPreviewsLoading = false;
const fontCardObserver = new IntersectionObserver(handleVisibleFontCards);

// Calculates the largest size that fits the alphabet on one line of each font's
// card. The alphabet only shrinks if it's too wide at its normal size.
// Input:  cards (array of elements) - the cards to fit.
// Outputs: none.
function fitFontSamples(cards) {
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

// Creates the card of an installed font. The alphabet is hidden until its font loads.
// Input:  name (string) - the name that the system uses for the font.
// Output: element - the card.
function createFontCard(name) {
  const card = installedFontTemplate.content.firstElementChild.cloneNode(true);
  const font = INSTALLED_PREFIX + name;
  card.querySelector(".font-name-text").textContent = name;
  card.dataset.font = font;
  card.setAttribute("aria-pressed", String(font === getSetting("font")));
  return card;
}

// Gets the names of the installed fonts, except for ones that are also default fonts.
// Inputs: none.
// Output: Promise<array of strings> - the names. Empty if they can't be found.
async function getInstalledNames() {
  const defaultNames = [...document.querySelectorAll("#default-fonts .font-name")]
    .map((element) => element.textContent.trim());
  try {
    const names = await window.pywebview.api.get_installed_fonts();
    return names.filter((name) => !defaultNames.includes(name));
  } catch (error) {
    console.error(error);
    return [];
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
  for (const name of await getInstalledNames()) {
    const card = createFontCard(name);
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
  fitFontSamples(getFontCards());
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

// Loads the fonts of some cards and shows their alphabets. The cards of fonts that can't
// be shown are removed.
// Input:  cards (array of elements) - the cards.
// Outputs: none.
async function loadCardFonts(cards) {
  const fonts = await Promise.all(
    cards.map((card) => {
      fontCardObserver.unobserve(card);
      return loadFontPreview(getSystemName(card.dataset.font));
    })
  );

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
    await loadCardFonts(cards);
  }
  areFontPreviewsLoading = false;
}

// Connects the menu.
// Inputs: none.
// Outputs: none.
export function connectFontMenu() {
  document.getElementById("font-tab").addEventListener("click", showInstalledFonts);
  fontSearchInput.addEventListener("input", searchInstalledFonts);

  // This works for every card, including ones that are added later
  fontMenu.addEventListener("click", (event) => {
    const card = event.target.closest(".font-card");
    if (card) {
      selectFont(card.dataset.font);
    }
  });

  // Fit the alphabets again when their cards change size or their fonts load
  const fitAllSamples = () => fitFontSamples(getFontCards());
  new ResizeObserver(fitAllSamples).observe(defaultFontCards);
  document.fonts.addEventListener("loadingdone", fitAllSamples);
}
