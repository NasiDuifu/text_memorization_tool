/*
 * Shows a round's text, and the blanks that the user can type in.
 *
 * The format of the words is described at build_rounds in app/input_conversion.py. The
 * answers of a round are a Map. Its keys are the indices of the words whose blanks were
 * typed in, and each value is an object with:
 *     - "text": what the user typed.
 *     - "isCorrect": true or false once it's checked, or null before then.
 */

// What a blank looks like when it can't be typed in. This matches memorization/words.py.
const BLANK = "_____";

const blankTemplate = document.getElementById("blank-template");

// Shows whether a blank's answer is correct, using the colors in css/blanks.css.
// Inputs: input (element) - the blank's textbox.
//         isCorrect (boolean or null) - null removes the color.
// Outputs: none.
function showResult(input, isCorrect) {
  input.classList.toggle("correct", isCorrect === true);
  input.classList.toggle("wrong", isCorrect === false);
  input.setAttribute("aria-invalid", String(isCorrect === false));
}

// Makes a blank wide enough for what's typed in it. The CSS measures a copy of the text.
// Input:  input (element) - the blank's textbox.
// Outputs: none.
function fitBlank(input) {
  input.parentElement.dataset.text = input.value;
}

// Creates a word with a blank that can be typed in. Its punctuation is always shown.
// Inputs: word (array of strings) - the word.
//         index (number) - the word's index.
//         number (number) - the blank's number, which is read by screen readers.
//         answer (object or undefined) - the blank's answer, if it has one.
// Output: element - the word.
function createBlank([before, , after], index, number, answer) {
  const element = blankTemplate.content.firstElementChild.cloneNode(true);
  const input = element.querySelector("input");
  element.prepend(before);
  element.append(after);
  input.dataset.index = index;
  input.setAttribute("aria-label", `Blank ${number}`);
  if (answer) {
    input.value = answer.text;
    fitBlank(input);
    showResult(input, answer.isCorrect);
  }
  return element;
}

// Shows a text with some of its words hidden.
// Inputs: element (element) - where to show it.
//         words (array) - the words of the text.
//         hidden (array of numbers) - the indices of the words to hide.
//         answers (Map or null) - the round's answers, or null if the user can't type in
//             the blanks.
// Outputs: none.
export function showText(element, words, hidden, answers) {
  const hiddenIndices = new Set(hidden);
  const parts = [];

  // Put the words that are next to each other in one string, which is much faster than
  // adding each of them to the page
  let text = "";
  let number = 0;
  words.forEach((word, index) => {
    text += index > 0 ? " " : "";
    if (!hiddenIndices.has(index)) {
      text += word.join("");
    } else if (answers === null) {
      text += word[0] + BLANK + word[2];
    } else {
      number += 1;
      parts.push(text, createBlank(word, index, number, answers.get(index)));
      text = "";
    }
  });
  element.replaceChildren(...parts, text);
}

// Shows whether the answers that were checked are correct.
// Inputs: element (element) - the element that was given to showText.
//         answers (Map) - the round's answers.
// Outputs: none.
export function showAnswerColors(element, answers) {
  for (const input of element.querySelectorAll("input")) {
    showResult(input, answers.get(Number(input.dataset.index))?.isCorrect ?? null);
  }
}

// Selects the blank after another one. If there isn't one, nothing happens.
// Inputs: element (element) - the element that was given to showText.
//         input (element) - the current blank's textbox.
// Outputs: none.
function selectNextBlank(element, input) {
  const inputs = [...element.querySelectorAll("input")];
  const next = inputs[inputs.indexOf(input) + 1];
  next?.focus();
  next?.select();
}

// Connects the blanks of a text, including ones that are shown later. Tab already moves
// between them.
// Inputs: element (element) - the element that is given to showText.
//         onType (function) - what to do when the user types in a blank. It's given the
//             index of the word, and the blank's text.
//         onEnter (function) - what to do when the user presses Enter in a blank.
// Outputs: none.
export function connectBlanks(element, onType, onEnter) {
  element.addEventListener("input", (event) => {
    const input = event.target;
    fitBlank(input);
    showResult(input, null);
    onType(Number(input.dataset.index), input.value);
  });

  element.addEventListener("keydown", (event) => {
    // Some languages use these keys to finish typing a word
    if (event.isComposing) {
      return;
    }
    if (event.key === " ") {
      selectNextBlank(element, event.target);
    } else if (event.key === "Enter") {
      onEnter();
    } else if (event.key === "Escape") {
      event.target.blur();
    } else {
      return;
    }
    event.preventDefault();
  });
}
