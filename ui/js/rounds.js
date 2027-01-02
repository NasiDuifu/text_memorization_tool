/*
 * Shows the rounds on the memorization screen, moves between them, and checks the answers
 * that the user types in their blanks.
 */

import { showResultMessage, showResults } from "./answer_results.js";
import { isAnswerCorrect } from "./answers.js";
import { connectBlanks, showAnswerColors, showText } from "./blanks.js";

const previousButton = document.getElementById("previous-button");
const roundInput = document.getElementById("round-input");
const roundTotal = document.getElementById("round-total");
const nextButton = document.getElementById("next-button");
const roundScroller = document.getElementById("round-scroller");
const roundText = document.getElementById("round-text");
const fullText = document.getElementById("full-text");
const clearButton = document.getElementById("clear-button");
const checkButton = document.getElementById("check-button");

// The words of the text, and the indices of the words that each round hides. The format is
// described at build_rounds in app/input_conversion.py.
let words = [];
let rounds = [];

// The answers of each round, in the format described in blanks.js, or null if the user
// can't type in the blanks
let roundAnswers = null;

// The number of the round being shown
let currentRound = 0;

// Where the round's text was scrolled to before the full text was shown, or null if the
// full text isn't being shown
let peekScrollTop = null;

// Gets the answers of the current round.
// Inputs: none.
// Output: Map or null - the answers, or null if the user can't type in the blanks.
function getCurrentAnswers() {
  return roundAnswers && roundAnswers[currentRound];
}

// Checks whether the button should uncheck the answers, instead of checking them. It should
// when some are checked, and there's nothing new to check.
// Input:  answers (Map) - the round's answers.
// Output: boolean - whether the button should uncheck them.
function canUncheck(answers) {
  const typed = [...answers.values()].filter((answer) => answer.text.trim() !== "");
  return typed.length > 0 && typed.every((answer) => answer.isCorrect !== null);
}

// Updates the Clear and Check buttons to match the answers of the current round.
// Inputs: none.
// Outputs: none.
function updateAnswerButtons() {
  const answers = getCurrentAnswers() ?? new Map();
  clearButton.disabled = [...answers.values()].every((answer) => answer.text === "");
  checkButton.textContent = canUncheck(answers) ? "Uncheck" : "Check";
}

// Updates the results, and the Clear and Check buttons, to match the answers of the current round.
// Inputs: none.
// Outputs: none.
function updateResults() {
  showResults(getCurrentAnswers() ?? new Map(), words);
  updateAnswerButtons();
}

// Updates the label, arrow buttons, text, and results to match the current round.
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

  // Show the text, and the results if its answers were already checked
  endPeek();
  const answers = getCurrentAnswers();
  showText(roundText, words, rounds[currentRound], answers);
  updateResults();
  checkButton.hidden = answers === null || rounds[currentRound].length === 0;
  clearButton.hidden = checkButton.hidden;
  roundScroller.scrollTop = 0;

  // Disable an arrow when there are no more rounds in its direction
  previousButton.disabled = currentRound === 0;
  nextButton.disabled = currentRound === lastRound;
}

// Starts showing a new set of rounds, from Round 0. The answers of the last one are
// forgotten.
// Inputs: newWords (array) - the words of the text.
//         newRounds (array) - the indices of the words that each round hides.
//         canType (boolean) - whether the user can type in the blanks.
// Outputs: none.
export function openRounds(newWords, newRounds, canType) {
  words = newWords;
  rounds = newRounds;
  roundAnswers = canType ? rounds.map(() => new Map()) : null;
  currentRound = 0;
  showText(fullText, words, [], null);
  showCurrentRound();
}

// Goes to a round. If there's no round with that number, or it's already being shown,
// nothing happens.
// Input:  round (number) - the round's number.
// Outputs: none.
function goToRound(round) {
  if (round !== currentRound && round >= 0 && round < rounds.length) {
    currentRound = round;
    showCurrentRound();
  }
}

// Moves forward or backward through the rounds.
// Input:  step (number) - how many rounds to move by (1 for the next round, -1
//             for the previous round).
// Outputs: none.
export function changeRound(step) {
  goToRound(currentRound + step);
}

// Goes to Round 0.
// Inputs: none.
// Outputs: none.
export function goToFirstRound() {
  goToRound(0);
}

// Goes to the last round.
// Inputs: none.
// Outputs: none.
export function goToLastRound() {
  goToRound(rounds.length - 1);
}

// Goes to the round that was typed in the round number's textbox. If it isn't
// valid, the current round's number replaces it.
// Inputs: none (reads from the textbox).
// Outputs: none.
function goToTypedRound() {
  const text = roundInput.value.trim();
  if (/^[0-9]+$/.test(text)) {
    goToRound(Number(text));
  }
  roundInput.value = currentRound;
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

// Measures the widest digit in the current font, so that the round number's
// textbox is wide enough for any number. Digits have different widths in some fonts.
// Inputs: none.
// Outputs: none.
export function measureDigits() {
  // Measure at 100 pixels, then use "em" so that it's right at every zoom level
  const { fontFamily, fontWeight } = getComputedStyle(roundInput);
  const canvas = document.createElement("canvas").getContext("2d");
  canvas.font = `${fontWeight} 100px ${fontFamily}`;
  const widths = [..."0123456789"].map((digit) => canvas.measureText(digit).width);
  roundInput.style.setProperty("--digit-width", `${Math.max(...widths) / 100}em`);
}

// Shows the full text until endPeek is called.
// Inputs: none.
// Outputs: none.
export function startPeek() {
  peekScrollTop = roundScroller.scrollTop;
  roundText.hidden = true;
  fullText.hidden = false;
}

// Goes back to the current round's text after showing the full text.
// Inputs: none.
// Outputs: none.
function endPeek() {
  if (peekScrollTop !== null) {
    roundText.hidden = false;
    fullText.hidden = true;
    roundScroller.scrollTop = peekScrollTop;
    peekScrollTop = null;
  }
}

// Remembers what the user typed in a blank. It isn't checked anymore, so if it was, it's
// also removed from the results.
// Inputs: index (number) - the index of the word that the blank hides.
//         text (string) - the blank's text.
// Outputs: none.
function saveAnswer(index, text) {
  const answers = getCurrentAnswers();
  const wasChecked = (answers.get(index)?.isCorrect ?? null) !== null;
  answers.set(index, { text, isCorrect: null });

  // Only update the results if they changed, since that scrolls them back to the top
  if (wasChecked) {
    updateResults();
  } else {
    updateAnswerButtons();
  }
}

// Checks the answers of the current round, and shows the results. Blanks that are still
// empty are skipped.
// Inputs: none.
// Outputs: none.
function checkAnswers() {
  const answers = getCurrentAnswers();
  for (const [index, answer] of answers) {
    const isEmpty = answer.text.trim() === "";
    answer.isCorrect = isEmpty ? null : isAnswerCorrect(answer.text, words[index][1]);
  }
  showAnswerColors(roundText, answers);
  updateResults();
  if ([...answers.values()].every((answer) => answer.isCorrect === null)) {
    showResultMessage("Type a word in a blank first.");
  }
}

// Removes the colors and results of the current round. What the user typed stays.
// Inputs: none.
// Outputs: none.
function uncheckAnswers() {
  const answers = getCurrentAnswers();
  for (const answer of answers.values()) {
    answer.isCorrect = null;
  }
  showAnswerColors(roundText, answers);
  updateResults();
}

// Checks or unchecks the answers, depending on what the button says.
// Inputs: none.
// Outputs: none.
function pressCheckButton() {
  if (canUncheck(getCurrentAnswers())) {
    uncheckAnswers();
  } else {
    checkAnswers();
  }
}

// Empties the blanks of the current round, and removes its results.
// Inputs: none.
// Outputs: none.
function clearAnswers() {
  getCurrentAnswers().clear();
  showCurrentRound();
}

// Connects the arrow buttons, the round number, the blanks, and the Clear and Check
// buttons.
// Inputs: none.
// Outputs: none.
export function connectRounds() {
  previousButton.addEventListener("click", () => changeRound(-1));
  nextButton.addEventListener("click", () => changeRound(1));
  roundInput.addEventListener("mousedown", selectRoundNumber);
  roundInput.addEventListener("keydown", finishTypingRound);
  roundInput.addEventListener("blur", goToTypedRound);
  connectBlanks(roundText, saveAnswer, checkAnswers);
  clearButton.addEventListener("click", clearAnswers);
  checkButton.addEventListener("click", pressCheckButton);

  // Letting go of any key, or leaving the app, ends peeking
  window.addEventListener("keyup", endPeek);
  window.addEventListener("blur", endPeek);

  // Measure the digits again when a default font loads
  document.fonts.addEventListener("loadingdone", measureDigits);
}
