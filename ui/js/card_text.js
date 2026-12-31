/*
 * Writes the text of the cards in the sidebar.
 */

// How much of a text its card gets. This is more than can fit in the widest sidebar,
// and keeps very long texts from slowing down the page.
const CARD_TEXT_LENGTH = 1000;

// Gets the start of a text.
// Input:  text (string) - the text.
// Output: string - the start of the text.
export function shortenText(text) {
  return text.trim().slice(0, CARD_TEXT_LENGTH);
}

// Joins chunks into one text, and gets the start of it.
// Input:  chunks (array of strings) - the chunks.
// Output: string - the start of the text.
export function shortenChunks(chunks) {
  return shortenText(chunks.join(" "));
}
