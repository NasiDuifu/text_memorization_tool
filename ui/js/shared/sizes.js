/*
 * Measures sizes that are used for layouts.
 */

// Gets the size of 1rem, which grows with the zoom level.
// Inputs: none.
// Output: number - the size, in pixels.
export function getRemSize() {
  return parseFloat(getComputedStyle(document.documentElement).fontSize);
}
