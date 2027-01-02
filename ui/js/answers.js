/*
 * Checks the answers that the user types in the blanks.
 */

// Punctuation at the start or end of an answer, which is anything except letters and
// numbers
const OUTER_PUNCTUATION = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;

// Simplifies a word, so that differences that don't matter are ignored: capital letters,
// punctuation around the word, and the styles of apostrophes and dashes.
// Input:  word (string) - the word.
// Output: string - the simplified word.
function simplifyWord(word) {
  return word
    .normalize("NFC")
    .replace(OUTER_PUNCTUATION, "")
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .replace(/[\u2010-\u2015]/g, "-")
    .toLowerCase();
}

// Checks whether an answer is correct.
// Inputs: answer (string) - what the user typed.
//         word (string) - the word that the blank hides.
// Output: boolean - true if it's correct.
export function isAnswerCorrect(answer, word) {
  return simplifyWord(answer) === simplifyWord(word);
}
