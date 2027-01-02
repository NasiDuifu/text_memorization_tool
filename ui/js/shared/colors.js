/*
 * Checks, converts, and compares colors. Colors are text like "#e3f0fb".
 */

// The lowest contrast that large or bold text should have, according to the web's
// accessibility guidelines
const READABLE_CONTRAST = 3;

// What a valid color looks like: "#" and 6 characters from 0-9 or A-F
const COLOR_PATTERN = /^#[0-9a-f]{6}$/i;

// Checks whether text is a valid color.
// Input:  text (string) - the text.
// Output: boolean - true if it's a color.
export function isColor(text) {
  return COLOR_PATTERN.test(text);
}

// Converts a color that the browser gives as "rgb(227, 240, 251)".
// Input:  text (string) - the color from the browser.
// Output: string - the color, like "#e3f0fb".
export function convertRgbColor(text) {
  const values = text.match(/\d+/g).slice(0, 3);
  return "#" + values.map((value) => Number(value).toString(16).padStart(2, "0")).join("");
}

// Calculates how bright a color looks.
// Input:  color (string) - the color.
// Output: number - the brightness, from 0 (black) to 1 (white).
export function getBrightness(color) {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const value = parseInt(color.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

// Calculates how easy it is to tell two colors apart.
// Inputs: color1, color2 (string) - the colors.
// Output: number - the contrast, from 1 (the same) to 21 (black and white).
function getContrast(color1, color2) {
  const [darker, lighter] = [getBrightness(color1), getBrightness(color2)]
    .sort((a, b) => a - b);
  return (lighter + 0.05) / (darker + 0.05);
}

// Picks a color for text on a background: the first one that's easy to read. If none of them
// are, picks the one that's the easiest.
// Inputs: colors (array of strings) - the colors to pick from, starting with the best one.
//         background (string) - the background's color.
// Output: string - the color.
export function pickReadableColor(colors, background) {
  const readable = colors.find((color) => getContrast(color, background) >= READABLE_CONTRAST);
  return readable ?? colors.reduce((best, color) =>
    getContrast(color, background) > getContrast(best, background) ? color : best
  );
}
