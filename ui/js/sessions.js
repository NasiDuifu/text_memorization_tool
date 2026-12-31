/*
 * The Sessions section of the sidebar, and the list of saved sessions. The format of a
 * session is described in storage/sessions.py.
 */

import { shortenChunks, shortenText } from "./card_text.js";
import { getOptionName } from "./shared/dropdowns.js";
import { showProblems } from "./shared/messages.js";

const noSessionsMessage = document.getElementById("no-sessions-message");
const sessionCards = document.getElementById("session-cards");
const sessionTemplate = document.getElementById("session-template");
const modeDropdown = document.getElementById("mode-dropdown");

// The saved sessions, from newest to oldest. Their cards are in the same order.
let sessions = [];

// Describes a session, for its card. The details depend on its memorization method.
// Input:  session (object) - the session.
// Output: object - the "size", "detail", and "text" to show.
function describeSession(session) {
  if ("chunks" in session) {
    return {
      size: `Chunks: ${session.chunks.length}`,
      detail: `Mode: ${getOptionName(modeDropdown, session.mode)}`,
      text: `Text: ${shortenChunks(session.chunks)}`,
    };
  }
  return {
    size: `Rounds: ${session.num_rounds}`,
    detail: `Seed: ${session.seed}`,
    text: `Text: ${shortenText(session.text)}`,
  };
}

// Creates the card of a session, which includes its edit button.
// Input:  session (object) - the session.
// Output: element - the card.
function createSessionCard(session) {
  const element = sessionTemplate.content.cloneNode(true).firstElementChild;
  const { size, detail, text } = describeSession(session);
  element.querySelector(".session-name").textContent = session.name;
  element.querySelector(".session-size").textContent = size;
  element.querySelector(".session-detail").textContent = detail;
  element.querySelector(".session-text").textContent = text;
  element.querySelector(".edit-session-button")
    .setAttribute("aria-label", `Edit ${session.name}`);
  return element;
}

// Replaces the list of sessions, and shows a card in the sidebar for each one.
// Input:  newSessions (array of objects) - the sessions.
// Outputs: none.
function setSessions(newSessions) {
  sessions = newSessions;
  noSessionsMessage.hidden = sessions.length > 0;
  sessionCards.replaceChildren(...sessions.map(createSessionCard));
}

// Loads the saved sessions, and shows them in the sidebar.
// Inputs: none.
// Outputs: none.
export async function loadSessions() {
  setSessions(await window.pywebview.api.get_sessions());
}

// Waits for Python to change the saved sessions, and then shows the new list. If they
// can't be changed, shows a message instead.
// Inputs: request (Promise) - the call to Python. It gives the new list of sessions, or
//             null if they couldn't be changed.
//         failureMessage (string) - the message to show if it doesn't work.
//         problems (element) - where to show the message.
// Output: Promise<boolean> - true if it worked.
export async function updateSessions(request, failureMessage, problems) {
  let newSessions = null;
  try {
    newSessions = await request;
  } catch (error) {
    console.error(error);
  }

  if (newSessions === null) {
    showProblems([failureMessage], problems);
    problems.scrollIntoView({ block: "nearest" });
    return false;
  }
  setSessions(newSessions);
  return true;
}

// Finds the sessions with a name. Capital letters don't matter.
// Inputs: name (string) - the name.
//         ignored (object or null) - a session to leave out, such as the one that's
//             being edited.
// Output: array of objects - the sessions.
export function findSameNameSessions(name, ignored) {
  return sessions.filter(
    (session) => session !== ignored && session.name.toLowerCase() === name.toLowerCase()
  );
}

// Finds a name for a session that the user didn't name: "Session" and the lowest
// number that isn't used yet.
// Inputs: none.
// Output: string - the name.
export function getAutomaticSessionName() {
  let number = 1;
  while (findSameNameSessions(`Session ${number}`, null).length > 0) {
    number += 1;
  }
  return `Session ${number}`;
}

// Connects the cards. This works for every card, including ones that are added later.
// Inputs: onOpen (function) - what to do when a card is clicked. It's given the session.
//         onEdit (function) - what to do when an edit button is clicked. It's given the
//             session.
// Outputs: none.
export function connectSessionCards(onOpen, onEdit) {
  sessionCards.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    const position = [...sessionCards.children].indexOf(button?.parentElement);
    if (position === -1) {
      return;
    }
    if (button.classList.contains("edit-session-button")) {
      onEdit(sessions[position]);
    } else {
      onOpen(sessions[position]);
    }
  });
}
