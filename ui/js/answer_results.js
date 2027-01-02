/*
 * The results below the round's text, after the user checks their answers.
 */

const answerResults = document.getElementById("answer-results");
const wrongAnswerTemplate = document.getElementById("wrong-answer-template");

// Shows a message instead of results.
// Input:  message (string) - the message, or "" to show nothing.
// Outputs: none.
export function showResultMessage(message) {
  answerResults.textContent = message;
}

// Shows how many of the checked answers are correct, and a list of the wrong ones with
// the correct words. If none of the answers are checked, nothing is shown.
// Inputs: answers (Map) - the round's answers, in the format described in blanks.js.
//         words (array) - the words of the text.
// Outputs: none.
export function showResults(answers, words) {
  const checked = [...answers]
    .filter(([, answer]) => answer.isCorrect !== null)
    .sort(([index1], [index2]) => index1 - index2);
  if (checked.length === 0) {
    showResultMessage("");
    return;
  }

  const wrong = checked.filter(([, answer]) => !answer.isCorrect);
  const summary = document.createElement("p");
  summary.textContent = `${checked.length - wrong.length} of ${checked.length} correct`;
  const rows = wrong.map(([index, answer]) => {
    const row = wrongAnswerTemplate.content.firstElementChild.cloneNode(true);
    row.querySelector(".wrong").textContent = answer.text.trim();
    row.querySelector(".correct").textContent = words[index][1];
    return row;
  });
  answerResults.replaceChildren(summary, ...rows);
  answerResults.scrollTop = 0;
}
