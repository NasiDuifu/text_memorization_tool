/*
 * Shows the rounds on the memorization screen, and moves between them.
 */

const previousButton = document.getElementById("previous-button");
const roundInput = document.getElementById("round-input");
const roundTotal = document.getElementById("round-total");
const nextButton = document.getElementById("next-button");
const roundScroller = document.getElementById("round-scroller");
const roundText = document.getElementById("round-text");

// The text for every round, and the number of the round being shown
let rounds = [];
let currentRound = 0;

// Where the round's text was scrolled to before the full text was shown, or null if the
// full text isn't being shown
let peekScrollTop = null;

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

// Starts showing a new set of rounds, from Round 0.
// Input:  newRounds (array of strings) - the text for each round.
// Outputs: none.
export function openRounds(newRounds) {
  rounds = newRounds;
  currentRound = 0;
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

// Connects the arrow buttons and the round number.
// Inputs: none.
// Outputs: none.
export function connectRounds() {
  previousButton.addEventListener("click", () => changeRound(-1));
  nextButton.addEventListener("click", () => changeRound(1));
  roundInput.addEventListener("mousedown", selectRoundNumber);
  roundInput.addEventListener("keydown", finishTypingRound);
  roundInput.addEventListener("blur", goToTypedRound);

  // Letting go of any key, or leaving the app, ends peeking
  window.addEventListener("keyup", endPeek);
  window.addEventListener("blur", endPeek);

  // Measure the digits again when a default font loads
  document.fonts.addEventListener("loadingdone", measureDigits);
}
