/*
 * The Past Texts section of the sidebar. The format of a past text is described in
 * storage/past_texts.py.
 */

import { shortenChunks, shortenText } from "./card_text.js";
import { openChunks, openText } from "./home_inputs.js";

const noPastTextsMessage = document.getElementById("no-past-texts-message");
const pastTextCards = document.getElementById("past-text-cards");
const pastTextTemplate = document.getElementById("past-text-template");
const clearPastTextsButton = document.getElementById("clear-past-texts-button");

// Describes a past text, for its card.
// Input:  text (string or object) - the past text.
// Output: string - the start of the text. If it's split into chunks, this begins with how
//         many there are, like "3 chunks: ".
function describePastText(text) {
  if (typeof text === "string") {
    return shortenText(text);
  }
  const count = text.chunks.length;
  return `${count} ${count === 1 ? "chunk" : "chunks"}: ${shortenChunks(text.chunks)}`;
}

// Creates the card of a past text. Clicking it fills in the inputs on the home screen.
// Input:  text (string or object) - the past text.
// Output: element - the card.
function createPastTextCard(text) {
  const card = pastTextTemplate.content.cloneNode(true).firstElementChild;
  card.querySelector("span").textContent = describePastText(text);
  card.addEventListener("click", () => {
    if (typeof text === "string") {
      openText(text);
    } else {
      openChunks(text);
    }
  });
  return card;
}

// Shows a card in the sidebar for each past text. If there are none, a message is shown
// instead, and the button in the Settings window that clears them is turned off.
// Input:  texts (array) - the past texts, in the order to show them.
// Outputs: none.
function showPastTexts(texts) {
  noPastTextsMessage.hidden = texts.length > 0;
  clearPastTextsButton.disabled = texts.length === 0;
  pastTextCards.replaceChildren(...texts.map(createPastTextCard));
}

// Counts the past texts.
// Inputs: none.
// Output: number - how many there are.
export function countPastTexts() {
  return pastTextCards.children.length;
}

// Loads the past texts, and shows them in the sidebar.
// Inputs: none.
// Outputs: none.
export async function loadPastTexts() {
  showPastTexts(await window.pywebview.api.get_past_texts());
}

// Saves the text that the user is starting to memorize, and shows it at the top of
// the past texts. If it can't be saved, the past texts stay the same.
// Input:  text (string or object) - the text.
// Outputs: none.
export async function savePastText(text) {
  try {
    const texts = await window.pywebview.api.add_past_text(text);
    if (texts !== null) {
      showPastTexts(texts);
    }
  } catch (error) {
    console.error(error);
  }
}

// Forgets the oldest past texts if there are too many.
// Input:  limit (number) - how many texts to keep, or 0 to forget all of them.
// Output: Promise<boolean> - true if it worked, or false if the change couldn't be
//         saved.
export async function limitPastTexts(limit) {
  try {
    const texts = await window.pywebview.api.limit_past_texts(limit);
    if (texts !== null) {
      showPastTexts(texts);
      return true;
    }
  } catch (error) {
    console.error(error);
  }
  return false;
}
