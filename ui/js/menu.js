/*
 * The menu in the top left corner.
 */

const menu = document.getElementById("menu");
const menuButton = document.getElementById("menu-button");

// Checks whether the menu is open.
// Inputs: none.
// Output: boolean - true if it's open.
export function isMenuOpen() {
  return menu.classList.contains("open");
}

// Opens or closes the menu. The animations are in css/menu.css.
// Input:  open (boolean) - true to open the menu, false to close it.
// Outputs: none.
function setMenuOpen(open) {
  menu.classList.toggle("open", open);
  menuButton.setAttribute("aria-expanded", String(open));
}

// Closes the menu if it's open, and selects the menu button. This is used when the
// user presses Esc, and before one of the menu's windows opens. Closing a window
// selects whatever was selected when it opened, so the user can continue from the menu
// button. If a keybind opened the window instead, the menu isn't open, and the user
// continues from whatever they were using.
// Inputs: none.
// Outputs: none.
export function closeMenu() {
  if (isMenuOpen()) {
    setMenuOpen(false);
    menuButton.focus();
  }
}

// Moves the menu up from its normal place.
// Input:  distance (number) - how far to move it, in pixels.
// Outputs: none.
export function moveMenuUp(distance) {
  menu.style.transform = `translateY(${-distance}px)`;
}

// Connects the menu button, and the ways of closing the menu.
// Inputs: none.
// Outputs: none.
export function connectMenu() {
  menuButton.addEventListener("click", () => setMenuOpen(!isMenuOpen()));

  // Clicking anywhere outside of the menu closes it
  document.addEventListener("click", (event) => {
    if (!menu.contains(event.target)) {
      setMenuOpen(false);
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMenu();
    }
  });
}
