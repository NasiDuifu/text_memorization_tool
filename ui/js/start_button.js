/*
 * The Start button, which builds the rounds from what the user entered.
 */

import { getHomeInputs, markSeedAsUsed, replaceUsedSeed } from "./home_inputs.js";
import { savePastText } from "./past_texts.js";
import { openRounds } from "./rounds.js";
import { getSetting } from "./saved_settings.js";
import { memorizationScreen, scrollToProblems, showScreen } from "./screens.js";
import { showProblems } from "./shared/messages.js";

const sendButton = document.getElementById("send-button");
const homeProblems = document.getElementById("problems");

// Sends the user's inputs to Python to build the rounds, then opens the
// memorization screen at Round 0. If any inputs aren't valid, stays on the home
// screen and shows what needs to be fixed.
// Inputs: none (reads from the home screen).
// Outputs: none.
async function startMemorizing() {
  if (getSetting("random_seed")) {
    replaceUsedSeed();
  }
  const inputs = getHomeInputs();

  // Turn off the button so the inputs can't be sent twice
  sendButton.disabled = true;
  try {
    const { problems, words, rounds } = await window.pywebview.api.create_rounds(inputs);
    showProblems(problems, homeProblems);
    scrollToProblems();
    if (problems.length > 0) {
      return;
    }

    showScreen(memorizationScreen);

    // The blanks can be typed in, except when chunking only shows one chunk
    openRounds(words, rounds, inputs.mode !== "show");
    if ("chunks" in inputs) {
      await savePastText({ chunks: inputs.chunks, mode: inputs.mode });
    } else {
      markSeedAsUsed();
      await savePastText(inputs.text);
    }
  } catch (error) {
    showProblems(["Something went wrong while creating the rounds."], homeProblems);
    console.error(error);
  } finally {
    sendButton.disabled = false;
  }
}

// Connects the Start button.
// Inputs: none.
// Outputs: none.
export function connectStartButton() {
  sendButton.addEventListener("click", startMemorizing);
}
