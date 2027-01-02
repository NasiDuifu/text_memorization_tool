/*
 * Connects dropdowns, which are a button that shows a list of options. The value of the
 * selected option is in the dropdown's "data-value".
 */

// Shows or hides a dropdown's options. Opening it selects the current option, so the
// keyboard can be used to choose another one.
// Inputs: dropdown (element) - the dropdown.
//         open (boolean) - true to show the options, false to hide them.
// Outputs: none.
function setDropdownOpen(dropdown, open) {
  dropdown.querySelector(".dropdown-button").setAttribute("aria-expanded", String(open));
  if (open) {
    dropdown.querySelector('[aria-selected="true"]').focus();
  }
}

// Gets the name of one of a dropdown's options.
// Inputs: dropdown (element) - the dropdown.
//         value (string) - the option's "data-value".
// Output: string - the name.
export function getOptionName(dropdown, value) {
  return dropdown.querySelector(`[role="option"][data-value="${value}"]`).textContent;
}

// Changes which option of a dropdown is selected.
// Inputs: dropdown (element) - the dropdown.
//         value (string) - the option's "data-value".
// Outputs: none.
export function selectOption(dropdown, value) {
  dropdown.dataset.value = value;
  for (const option of dropdown.querySelectorAll('[role="option"]')) {
    option.setAttribute("aria-selected", String(option.dataset.value === value));
  }
  const name = getOptionName(dropdown, value);
  dropdown.querySelector(".dropdown-name").textContent = name;
  dropdown.querySelector(".dropdown-button")
    .setAttribute("aria-label", `${dropdown.dataset.label}: ${name}`);
}

// Lets the user open a dropdown, choose an option, and close it.
// Inputs: dropdown (element) - the dropdown.
//         onChange (function) - what to do after the user chooses an option. It's
//             given the option's "data-value". If left out, nothing else happens.
// Outputs: none.
export function connectDropdown(dropdown, onChange = () => {}) {
  const button = dropdown.querySelector(".dropdown-button");
  const options = [...dropdown.querySelectorAll('[role="option"]')];
  const isOpen = () => button.getAttribute("aria-expanded") === "true";

  button.addEventListener("click", () => setDropdownOpen(dropdown, !isOpen()));
  for (const option of options) {
    option.addEventListener("click", () => {
      selectOption(dropdown, option.dataset.value);
      button.focus();
      setDropdownOpen(dropdown, false);
      onChange(option.dataset.value);
    });
  }

  // Select the button that is being pressed. Macs don't do this on their own, which would
  // close the dropdown before the click is finished.
  dropdown.addEventListener("mousedown", (event) => {
    event.preventDefault();
    event.target.closest("button")?.focus();
  });

  // Close it when the user clicks or selects something else
  dropdown.addEventListener("focusout", (event) => {
    if (!dropdown.contains(event.relatedTarget)) {
      setDropdownOpen(dropdown, false);
    }
  });

  // Esc closes it, and the up and down arrow keys move between the options
  dropdown.addEventListener("keydown", (event) => {
    if (!isOpen()) {
      return;
    }
    const position = options.indexOf(document.activeElement);
    if (event.key === "Escape") {
      button.focus();
      setDropdownOpen(dropdown, false);
    } else if (event.key === "ArrowDown") {
      options[Math.min(position + 1, options.length - 1)].focus();
    } else if (event.key === "ArrowUp") {
      options[Math.max(position - 1, 0)].focus();
    } else {
      return;
    }

    // Stop the same press from also closing the sidebar, menu, or window
    event.preventDefault();
    event.stopPropagation();
  });
}
