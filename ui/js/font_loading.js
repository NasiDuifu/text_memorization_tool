/*
 * Loads fonts that are installed on the computer into the page. Python reads their files,
 * and the format is described in fonts/font_data.py.
 */

// Gives installed fonts the same line height and blanks as the default fonts. The
// top of css/fonts.css explains these.
const FONT_OPTIONS = {
  unicodeRange: "U+0-5E, U+60-10FFFF",
  ascentOverride: "101.1%",
  descentOverride: "35.3%",
  lineGapOverride: "0%",
};

// The number of fonts loaded so far
let loadedFontCount = 0;

// Creates one style of a font. It still has to be loaded.
// Inputs: family (string) - the name to use for it in "font-family".
//         file (object) - the style's "data", "names", and "weight".
// Output: FontFace - the style.
function createFontFace(family, { data, names, weight }) {
  // Some fonts have small mistakes that stop their files from loading, but the
  // system might still be able to show them, so also ask for them by name
  const sources = names.map((systemName) => `local(${JSON.stringify(systemName)})`);
  if (data !== null) {
    sources.unshift(`url(data:font/ttf;base64,${data})`);
  }
  return new FontFace(family, sources.join(", "), { ...FONT_OPTIONS, weight });
}

// Loads the styles of a font into the page.
// Input:  files (array of objects) - the styles.
// Output: Promise<object> - the "family" to use in "font-family", and the loaded "faces"
//         (regular and bold). It fails if a style can't be loaded.
async function loadFontFiles(files) {
  // Each font gets its own family name, so it can't be mixed up with others
  loadedFontCount += 1;
  const family = `Installed ${loadedFontCount}`;
  const faces = files.map((file) => createFontFace(family, file));
  await Promise.all(faces.map((face) => face.load()));
  faces.forEach((face) => document.fonts.add(face));
  return { family, faces };
}

// Reads a font's files with one of Python's functions, and loads them.
// Input:  request (Promise) - the call to Python.
// Output: Promise<object or null> - the "family" and "faces" of the font, or null if it
//         isn't installed. It fails if a style can't be loaded.
async function loadRequestedFont(request) {
  const files = await request;
  return files.length === 0 ? null : loadFontFiles(files);
}

// Loads a whole font.
// Input:  name (string) - the font's name.
// Output: Promise<object or null> - the "family" to use in "font-family" and the loaded
//         "faces", or null if it couldn't be loaded.
export async function loadInstalledFont(name) {
  // Large files take a few seconds to send, so first try to use them by name. The
  // whole file is only needed if the system doesn't allow that.
  const { api } = window.pywebview;
  for (const readFont of [api.read_font_without_large_files, api.read_font]) {
    try {
      return await loadRequestedFont(readFont(name));
    } catch (error) {
      console.error(error);
    }
  }
  return null;
}

// Loads only the characters needed for a font's card, which is much faster.
// Input:  name (string) - the font's name.
// Output: Promise<object or null> - the same as for loadInstalledFont.
export async function loadFontPreview(name) {
  try {
    return await loadRequestedFont(window.pywebview.api.read_font_preview(name));
  } catch (error) {
    console.error(error);
    return null;
  }
}

// Removes a font from the page, since some of them are very large.
// Input:  faces (array of FontFace) - the font's styles.
// Outputs: none.
export function unloadFont(faces) {
  faces.forEach((face) => document.fonts.delete(face));
}
