/*
 * Turns key presses into keybinds. A keybind is text like "Ctrl+Shift+M", with the
 * modifiers in the order Ctrl, Alt, Shift, and then the key's name. It's "" if there
 * isn't one.
 */

// Whether the app is running on a Mac, where shortcuts use Cmd instead of Ctrl
const IS_MAC = navigator.platform.startsWith("Mac");

// What the modifiers are called on a Mac
const MAC_NAMES = { Ctrl: "Cmd", Alt: "Option" };

// Names of keys in keybinds, for symbols that would be unclear or that are used to
// separate the keys
const SYMBOL_NAMES = { "+": "Plus", "=": "Plus", "-": "Minus", "_": "Minus" };

// The symbols of keys that type something else while Shift is held
const PUNCTUATION_KEYS = {
  Comma: ",", Period: ".", Slash: "/", Semicolon: ";", Quote: "'", Backquote: "`",
  BracketLeft: "[", BracketRight: "]", Backslash: "\\",
};

// Keys that aren't a keybind on their own
const INCOMPLETE_KEYS = new Set([
  "Control", "Alt", "Shift", "Meta", "AltGraph", "CapsLock", "NumLock", "ScrollLock",
  "Dead", "Process", "Unidentified",
]);

// Keys that move or edit in a textbox, even with Ctrl or Alt
const EDITING_KEYS = new Set([
  "Backspace", "Delete", "Insert", "Home", "End",
  "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown",
]);

// Keybinds that can't be chosen: confirming, editing text, and ones that Windows uses.
// Esc and Tab can't be used in any keybind.
const RESERVED_KEYBINDS = new Set([
  "Enter", "Shift+Enter",
  "Ctrl+C", "Ctrl+V", "Ctrl+X", "Ctrl+Z", "Ctrl+Y", "Ctrl+A",
  "Ctrl+Shift+V", "Ctrl+Shift+Z", "Ctrl+Insert", "Shift+Insert", "Shift+Delete",
  "Alt+F4", "Alt+Space", "Ctrl+Alt+Delete",
]);

// Checks whether the main modifier is held: Ctrl, or either Ctrl or Cmd on a Mac.
// Input:  event (KeyboardEvent or WheelEvent) - the key press or wheel movement.
// Output: boolean - true if it's held.
export function isCtrlHeld(event) {
  return event.ctrlKey || (IS_MAC && event.metaKey);
}

// Gets the name of the key in a keybind, without its modifiers.
// Input:  keybind (string) - the keybind.
// Output: string - the key's name.
function getKeyName(keybind) {
  return keybind.split("+").at(-1);
}

// Names the key that types a character, so that the same key always has the same name.
// Input:  event (KeyboardEvent) - the key press, whose "key" is a single character.
// Output: string - the key's name, like "M" or ",".
function nameCharacterKey(event) {
  // Shift and Alt can change which symbol is typed, and some keyboards don't have
  // the letters A to Z. In those cases, use the key's position instead.
  const letter = /^Key([A-Z])$/.exec(event.code);
  const digit = /^Digit([0-9])$/.exec(event.code);
  let key = event.key;
  if (letter && (event.altKey || key > "~")) {
    key = letter[1];
  } else if (digit && event.shiftKey) {
    key = digit[1];
  } else if (event.shiftKey && event.code in PUNCTUATION_KEYS) {
    key = PUNCTUATION_KEYS[event.code];
  }
  return key.toUpperCase();
}

// Gets the keybind for the keys that are being pressed.
// Input:  event (KeyboardEvent) - the key press.
// Output: string or null - the keybind, or null if the keys can't be one (like Ctrl on
//         its own).
export function getKeybind(event) {
  // AltGr types symbols on some keyboards, and the Windows key is used by Windows
  if (
    event.isComposing ||
    event.getModifierState("AltGraph") ||
    (event.metaKey && !IS_MAC) ||
    INCOMPLETE_KEYS.has(event.key)
  ) {
    return null;
  }

  // Name the key
  let key = event.key;
  let hasShift = event.shiftKey;
  if (key in SYMBOL_NAMES) {
    // Shift doesn't matter for these, because "+" needs it on some keyboards
    key = SYMBOL_NAMES[key];
    hasShift = false;
  } else if (key === " ") {
    key = "Space";
  } else if (key.length === 1) {
    key = nameCharacterKey(event);
  }

  // Put the modifiers that are held in front of it
  const modifiers = [
    [isCtrlHeld(event), "Ctrl+"],
    [event.altKey, "Alt+"],
    [hasShift, "Shift+"],
  ];
  return modifiers.map(([isHeld, name]) => (isHeld ? name : "")).join("") + key;
}

// Writes a keybind the way that it's shown to the user.
// Input:  keybind (string) - the keybind.
// Output: string - like "Ctrl + Left Arrow", or "None" if it's blank.
export function formatKeybind(keybind) {
  if (keybind === "") {
    return "None";
  }
  return keybind.split("+").map((part) => {
    if (IS_MAC && part in MAC_NAMES) {
      return MAC_NAMES[part];
    }

    // Names like "ArrowLeft" and "PageUp" are made of two words
    const arrow = /^Arrow(.+)$/.exec(part);
    return arrow ? `${arrow[1]} Arrow` : part.replace(/([a-z])([A-Z])/g, "$1 $2");
  }).join(" + ");
}

// Checks whether the user is allowed to choose a keybind.
// Input:  keybind (string) - the keybind.
// Output: boolean - false if the keys are needed for something else.
export function isKeybindAllowed(keybind) {
  return !["Escape", "Tab"].includes(getKeyName(keybind)) && !RESERVED_KEYBINDS.has(keybind);
}

// Checks whether a textbox needs the keys that are being pressed, because they type or
// edit text.
// Inputs: keybind (string) - the keybind for the keys.
//         element (element) - what the user is pressing the keys in.
// Output: boolean - true if the keys should keep their normal job.
export function isNeededForTyping(keybind, element) {
  return element.matches("input:not([type=checkbox]), textarea") &&
    (!/^(Ctrl|Alt)\+/.test(keybind) || EDITING_KEYS.has(getKeyName(keybind)));
}
