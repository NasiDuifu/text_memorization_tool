/*
 * What happens when the user clicks, types, or zooms.
 *
 * Building the rounds is done in Python, using the functions of the PageApi
 * class in memorization_app.py.
 */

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
const roundLabel = document.getElementById("round-label");
const nextButton = document.getElementById("next-button");
const roundScroller = document.getElementById("round-scroller");
const roundText = document.getElementById("round-text");
const exitButton = document.getElementById("exit-button");
const zoomOutButton = document.getElementById("zoom-out-button");
const zoomLabel = document.getElementById("zoom-label");
const zoomInButton = document.getElementById("zoom-in-button");


// Switches to one of the two screens. The user's inputs are kept.
// Input:  screen (element) - the screen to show.
// Outputs: none.
function showScreen(screen) {
  homeScreen.hidden = screen !== homeScreen;
  memorizationScreen.hidden = screen !== memorizationScreen;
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
    problemsMessage.textContent = result.problems.join("\n");

    // Make sure the messages and Send button can be seen in a small window
    homeScreen.scrollTop = homeScreen.scrollHeight;

    if (result.problems.length === 0) {
      rounds = result.rounds;
      currentRound = 0;
      showScreen(memorizationScreen);
      showCurrentRound();
    }
  } catch (error) {
    problemsMessage.textContent = "Something went wrong while creating the rounds.";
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
  roundLabel.textContent = `Round ${currentRound}/${lastRound}`;
  roundText.textContent = rounds[currentRound];
  roundScroller.scrollTop = 0;

  // Disable an arrow when there are no more rounds in its direction
  previousButton.disabled = currentRound === 0;
  nextButton.disabled = currentRound === lastRound;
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

// Zooms when the user presses Ctrl and +, Ctrl and -, or Ctrl+0 (reset).
// Input:  event (KeyboardEvent) - the key press.
// Outputs: none.
function zoomWithKeyboard(event) {
  // AltGr counts as Ctrl+Alt on some keyboards, where it types symbols
  if (!event.ctrlKey || event.altKey) {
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
  if (!event.ctrlKey) {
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
exitButton.addEventListener("click", () => showScreen(homeScreen));
zoomOutButton.addEventListener("click", () => setZoom(zoom - ZOOM_STEP));
zoomInButton.addEventListener("click", () => setZoom(zoom + ZOOM_STEP));

// Connect the zoom shortcuts. "passive: false" allows the wheel's normal
// scrolling to be stopped.
window.addEventListener("keydown", zoomWithKeyboard);
window.addEventListener("wheel", zoomWithWheel, { passive: false });

// Set up the page. Python's functions can only be used once pywebview is ready.
setZoom(DEFAULT_ZOOM);
window.addEventListener("pywebviewready", fillDefaultSeed);
