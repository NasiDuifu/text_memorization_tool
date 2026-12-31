/*
 * The inputs for chunking: the number of chunks, the mode, and a textbox for each chunk.
 * They're on the home screen and in the Edit Session window.
 *
 * Each function is given the inputs to use, as an object with:
 *     - "countInput": the textbox for the number of chunks.
 *     - "modeDropdown": the dropdown for the chunking mode.
 *     - "list": the element that holds the chunks' textboxes.
 */

import { connectDropdown, selectOption } from "./shared/dropdowns.js";

// The most chunks that a text can be split into. This matches memorization/chunking.py.
const MAX_CHUNKS = 50;

const chunkTemplate = document.getElementById("chunk-template");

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
// Input:  chunkInputs (object) - the inputs, as described at the top.
// Outputs: none.
export function updateChunkBoxes({ countInput, list }) {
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

// Fills in the inputs.
// Inputs: chunkInputs (object) - the inputs, as described at the top.
//         chunked (object) - has the "chunks" (an array with the text of each one) and
//             the "mode", like a session that uses chunking.
// Outputs: none.
export function fillChunkInputs({ countInput, modeDropdown, list }, { chunks, mode }) {
  countInput.value = chunks.length;
  selectOption(modeDropdown, mode);
  list.replaceChildren();
  for (const chunk of chunks) {
    addChunkBox(list, chunk);
  }
}

// Gets what the user entered.
// Input:  chunkInputs (object) - the inputs, as described at the top.
// Output: object - what they entered, in the format described in app/__init__.py.
export function getChunkInputs({ countInput, modeDropdown, list }) {
  return {
    num_chunks: countInput.value,
    chunks: [...list.children]
      .filter((chunk) => !chunk.hidden)
      .map((chunk) => chunk.querySelector("textarea").value),
    mode: modeDropdown.dataset.value,
  };
}

// Connects the inputs, so that changing the number of chunks changes the textboxes.
// Input:  chunkInputs (object) - the inputs, as described at the top.
// Outputs: none.
export function connectChunkInputs(chunkInputs) {
  connectDropdown(chunkInputs.modeDropdown);
  chunkInputs.countInput.addEventListener("input", () => updateChunkBoxes(chunkInputs));
}
