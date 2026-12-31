/*
 * Connects windows that open on top of the page, which are <dialog> elements. The
 * browser already closes them when the user presses Esc.
 */

// Makes a window close when the user clicks the dimmed area around it.
// Input:  dialog (element) - the window.
// Outputs: none.
function closeOnOutsideClick(dialog) {
  // Clicks inside of the window are on its contents, not on the dialog itself.
  // The press must also start outside, so that selecting text in a textbox and
  // letting go outside of the window doesn't close it.
  let pressedOutside = false;
  dialog.addEventListener("mousedown", (event) => {
    pressedOutside = event.target === dialog;
  });
  dialog.addEventListener("click", (event) => {
    if (pressedOutside && event.target === dialog) {
      dialog.close();
    }
  });
}

// Connects the ways of closing a window.
// Inputs: dialog (element) - the window.
//         closeButton (element) - the button that closes it.
// Outputs: none.
export function connectWindow(dialog, closeButton) {
  closeButton.addEventListener("click", () => dialog.close());
  closeOnOutsideClick(dialog);
}

// Connects a popup, which is a small window that asks the user whether to continue.
// Inputs: dialog (element) - the popup.
//         cancelButton (element) - the button that only closes it.
//         continueButton (element) - the button that continues.
// Output: function - opens the popup. Its inputs are:
//             onContinue (function) - what to do if the user continues.
//             returnTo (element) - what to select when the popup closes, however it's
//                 closed. If left out, the browser selects what was selected before.
export function connectPopup(dialog, cancelButton, continueButton) {
  let continueAction = null;
  let returnElement = null;

  connectWindow(dialog, cancelButton);
  continueButton.addEventListener("click", () => {
    dialog.close();
    continueAction();
  });
  dialog.addEventListener("close", () => returnElement?.focus());

  return (onContinue, returnTo = null) => {
    continueAction = onContinue;
    returnElement = returnTo;
    dialog.showModal();
  };
}
