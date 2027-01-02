/*
 * Connects a list of tabs. Each tab has a menu, which is named in the tab's
 * "aria-controls".
 */

// Shows the menu of one tab, and hides the ones of the other tabs in its list.
// Inputs: tabs (array of elements) - the buttons of all of the tabs in the list.
//         selectedTab (element) - the button of the tab to show.
// Outputs: none.
function showMenu(tabs, selectedTab) {
  for (const tab of tabs) {
    const isSelected = tab === selectedTab;
    tab.setAttribute("aria-selected", String(isSelected));
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !isSelected;
  }
}

// Shows a tab's menu when the user clicks the tab.
// Inputs: list (element) - the list that the tabs are directly inside of.
//         onShow (function) - what else to do when a tab is shown. It's given the tab's
//             button. If left out, nothing else happens.
// Output: function - shows a tab without the user clicking it. Its input is the tab's
//             button.
export function connectTabs(list, onShow = () => {}) {
  const tabs = [...list.querySelectorAll(':scope > [role="tab"]')];
  const showTab = (tab) => {
    showMenu(tabs, tab);
    onShow(tab);
  };
  for (const tab of tabs) {
    tab.addEventListener("click", () => showTab(tab));
  }
  return showTab;
}
