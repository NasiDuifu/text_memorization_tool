/*
 * Connects the tabs of a window. Each tab has a menu, which is named in the tab's
 * "aria-controls". It can also have shortcuts, whose "data-tab" is the tab's id.
 */

// Shows the menu and shortcuts of one tab, and hides the ones of the other tabs.
// Inputs: dialog (element) - the window that the tabs are in.
//         selectedTab (element) - the tab's button.
// Outputs: none.
function showTab(dialog, selectedTab) {
  for (const tab of dialog.querySelectorAll('[role="tab"]')) {
    const isSelected = tab === selectedTab;
    tab.setAttribute("aria-selected", String(isSelected));
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !isSelected;
  }
  for (const shortcuts of dialog.querySelectorAll(".settings-shortcuts")) {
    shortcuts.hidden = shortcuts.dataset.tab !== selectedTab.id;
  }
}

// Shows a tab's menu when the user clicks the tab.
// Input:  dialog (element) - the window that the tabs are in.
// Outputs: none.
export function connectTabs(dialog) {
  for (const tab of dialog.querySelectorAll('[role="tab"]')) {
    tab.addEventListener("click", () => showTab(dialog, tab));
  }
}
