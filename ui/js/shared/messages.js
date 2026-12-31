/*
 * Shows messages about what needs to be fixed.
 */

// Shows messages, each on its own line. They start with a warning symbol, so that they
// stand out in every color theme.
// Inputs: problems (array of strings) - the messages, or an empty list to show nothing.
//         element (element) - where to show them.
// Outputs: none.
export function showProblems(problems, element) {
  // "\uFE0E" makes the symbol match the text instead of being a colored emoji
  element.textContent = problems
    .map((problem) => `\u26A0\uFE0E ${problem}`)
    .join("\n");
}
