/*
 * The inputs on the home screen: the memorization method, and what it uses. For word
 * removal, that's the text, number of rounds, and seed. The inputs for chunking are in
 * chunk_inputs.js.
 */

import {
  connectChunkInputs,
  fillChunkInputs,
  getChunkInputs,
  updateChunkBoxes,
} from "./chunk_inputs.js";
import { homeScreen, showScreen } from "./screens.js";
import { connectDropdown, selectOption } from "./shared/dropdowns.js";
import { showProblems } from "./shared/messages.js";

// The largest random seed, which is short enough to fit in the seed textbox
const MAX_RANDOM_SEED = 999999;

const methodDropdown = document.getElementById("method-dropdown");
const textInput = document.getElementById("text-input");
const roundsInput = document.getElementById("rounds-input");
const seedInput = document.getElementById("seed-input");
const homeProblems = document.getElementById("problems");
const homeChunkInputs = {
  countInput: document.getElementById("chunks-input"),
  modeDropdown: document.getElementById("mode-dropdown"),
  list: document.getElementById("chunk-list"),
};

// Whether the number of rounds and seed were filled in by the app instead of the user,
// and whether the rounds were already started with that seed
let areRoundsAutomatic = true;
let isSeedAutomatic = true;
let isSeedUsed = false;

// Checks whether the chosen memorization method is chunking.
// Inputs: none.
// Output: boolean - true for chunking, false for word removal.
function isChunking() {
  return homeScreen.dataset.method === "chunks";
}

// Changes the memorization method. What the user entered for the other method is kept.
// Input:  method (string) - "words" for word removal, or "chunks" for chunking.
// Outputs: none.
function setMethod(method) {
  selectOption(methodDropdown, method);
  homeScreen.dataset.method = method;
  showProblems([], homeProblems);
}

// Switches to the other memorization method.
// Inputs: none.
// Outputs: none.
export function switchMethod() {
  setMethod(isChunking() ? "words" : "chunks");
}

// Switches to the other chunking mode, if the method is chunking.
// Inputs: none.
// Outputs: none.
export function switchMode() {
  if (isChunking()) {
    const { modeDropdown } = homeChunkInputs;
    selectOption(modeDropdown, modeDropdown.dataset.value === "hide" ? "show" : "hide");
  }
}

// Gets what the user entered.
// Inputs: none.
// Output: object - what they entered, in the format described in app/__init__.py.
export function getHomeInputs() {
  if (isChunking()) {
    return getChunkInputs(homeChunkInputs);
  }
  return {
    text: textInput.value,
    num_rounds: roundsInput.value,
    seed: seedInput.value,
  };
}

// Fills in the inputs for word removal with a text, and shows the home screen.
// Input:  text (string) - the text.
// Outputs: none.
export function openText(text) {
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
export function openChunks(chunked) {
  setMethod("chunks");
  fillChunkInputs(homeChunkInputs, chunked);
  showScreen(homeScreen);

  // Start at the first chunk, instead of where the last ones were scrolled to
  homeChunkInputs.list.scrollTop = 0;
}

// Fills in the inputs with a saved session, and shows the home screen.
// Input:  session (object) - the session, in the format described in
//             storage/sessions.py.
// Outputs: none.
export function openSession(session) {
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

// Fills in the number of rounds that the home screen starts with.
// Input:  defaultRounds (string) - the default number of rounds.
// Outputs: none.
export function fillStartingRounds(defaultRounds) {
  roundsInput.value = defaultRounds;
  areRoundsAutomatic = true;
}

// Fills in a seed that the user didn't choose.
// Input:  seed (string or number) - the seed.
// Outputs: none.
function fillAutomaticSeed(seed) {
  seedInput.value = seed;
  isSeedAutomatic = true;
  isSeedUsed = false;
}

// Fills in a new random seed.
// Inputs: none.
// Outputs: none.
function fillRandomSeed() {
  fillAutomaticSeed(Math.floor(Math.random() * MAX_RANDOM_SEED) + 1);
}

// Fills in the seed that the home screen starts with.
// Input:  settings (object) - the "random_seed" and "default_seed" settings.
// Outputs: none.
export function fillStartingSeed({ random_seed: isRandom, default_seed: defaultSeed }) {
  if (isRandom) {
    fillRandomSeed();
  } else {
    fillAutomaticSeed(defaultSeed);
  }
}

// Fills in the starting number of rounds and seed again after their settings change, but
// keeps anything that the user entered.
// Inputs: oldSettings, newSettings (object) - the settings before and after the change.
// Outputs: none.
export function updateStartingInputs(oldSettings, newSettings) {
  const didRoundsChange = newSettings.default_rounds !== oldSettings.default_rounds;
  if (didRoundsChange && (areRoundsAutomatic || roundsInput.value.trim() === "")) {
    fillStartingRounds(newSettings.default_rounds);
  }

  const didSeedChange = newSettings.default_seed !== oldSettings.default_seed ||
    newSettings.random_seed !== oldSettings.random_seed;
  if (didSeedChange && (isSeedAutomatic || seedInput.value.trim() === "")) {
    fillStartingSeed(newSettings);
  }
}

// Fills in a new random seed if the one in the textbox was already used, or is blank.
// Chunking doesn't use the seed, so nothing changes for it.
// Inputs: none.
// Outputs: none.
export function replaceUsedSeed() {
  if (!isChunking() && (isSeedUsed || seedInput.value.trim() === "")) {
    fillRandomSeed();
  }
}

// Remembers that the rounds were started with the seed in the textbox.
// Inputs: none.
// Outputs: none.
export function markSeedAsUsed() {
  isSeedUsed = true;
}

// Connects the inputs, and shows the textboxes for the starting number of chunks.
// Inputs: none.
// Outputs: none.
export function connectHomeInputs() {
  connectDropdown(methodDropdown, setMethod);
  connectChunkInputs(homeChunkInputs);
  updateChunkBoxes(homeChunkInputs);

  // Remember when the user changes the number of rounds or seed
  roundsInput.addEventListener("input", () => {
    areRoundsAutomatic = false;
  });
  seedInput.addEventListener("input", () => {
    isSeedAutomatic = false;
    isSeedUsed = false;
  });
}
