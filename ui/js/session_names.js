/*
 * Checks the names of sessions before they're saved.
 */

import { openBlankNamePopup, openOverwritePopup } from "./popups.js";
import { findSameNameSessions } from "./sessions.js";

// Checks whether other sessions have a name. If there are any, a popup warns the user
// that they will be replaced.
// Inputs: name (string) - the name.
//         edited (object or null) - the session that's being edited, or null for a new
//             one.
//         nameInput (element) - the name's textbox.
//         onChosen (function) - what to do once the user has decided. It's given the
//             name, and whether to replace the other sessions that have it.
// Outputs: none.
function checkSameNames(name, edited, nameInput, onChosen) {
  const replaced = findSameNameSessions(name, edited);
  if (replaced.length === 0) {
    onChosen(name, false);
  } else {
    openOverwritePopup(replaced[0].name, replaced.length, nameInput, () =>
      onChosen(name, true)
    );
  }
}

// Checks the name that the user entered for a session. If it's blank, a popup warns
// the user that another name will be used.
// Inputs: nameInput (element) - the name's textbox.
//         blankName (string) - the name to use if it's blank.
//         edited (object or null) - the session that's being edited, or null for a new
//             one.
//         onChosen (function) - what to do once the user has decided. It's given the
//             name, and whether to replace the other sessions that have it.
// Outputs: none.
export function chooseSessionName(nameInput, blankName, edited, onChosen) {
  const name = nameInput.value.trim();
  if (name === "") {
    openBlankNamePopup(blankName, nameInput, () =>
      checkSameNames(blankName, edited, nameInput, onChosen)
    );
  } else {
    checkSameNames(name, edited, nameInput, onChosen);
  }
}
