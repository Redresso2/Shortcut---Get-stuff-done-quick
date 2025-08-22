// DOM elements
const addBtn = document.getElementById("addShortcutBtn");
const shortcutListDiv = document.getElementById("shortcutList");
const shortcutModal = document.getElementById("shortcutModal");
const saveBtn = document.getElementById("saveShortcutBtn");
const cancelBtn = document.getElementById("cancelShortcutBtn");
const editBtn = document.getElementById("editShortcutBtn");
const deleteBtn = document.getElementById("deleteShortcutBtn");
const clearAllBtn = document.getElementById("clearAllBtn");
const actionsDiv = document.getElementById("actions");
const errorDiv = document.getElementById("error");

let shortcuts = [];
let selectedIndex = null;

// Load saved shortcuts
chrome.storage.sync.get({ shortcuts: [] }, (data) => {
  shortcuts = data.shortcuts;
  console.log("Loaded shortcuts:", shortcuts);
  renderShortcuts();
});

// Render shortcut list
function renderShortcuts() {
  shortcutListDiv.innerHTML = "";
  errorDiv.style.display = "none";
  if (shortcuts.length === 0) {
    shortcutListDiv.innerHTML = "<p>No shortcuts yet.</p>";
    actionsDiv.style.display = "none";
    return;
  }

  shortcuts.forEach((s, index) => {
    const div = document.createElement("div");
    div.className = `shortcut${index === selectedIndex ? " selected" : ""}`;
    div.textContent = `${s.name} (${s.from}.com) -> ${s.to}`;
    div.onclick = () => selectShortcut(index);
    shortcutListDiv.appendChild(div);
  });
}

// Handle shortcut selection
function selectShortcut(index) {
  selectedIndex = index;
  actionsDiv.style.display = "flex";
  renderShortcuts();
}

// Show modal for adding/editing
addBtn.onclick = () => {
  selectedIndex = null;
  clearModalInputs();
  shortcutModal.style.display = "block";
};

editBtn.onclick = () => {
  if (selectedIndex === null) return;
  const s = shortcuts[selectedIndex];
  document.getElementById("shortcutName").value = s.name;
  document.getElementById("shortcutFrom").value = s.from;
  document.getElementById("shortcutTo").value = s.to;
  shortcutModal.style.display = "block";
};

// Cancel adding/editing
cancelBtn.onclick = () => {
  shortcutModal.style.display = "none";
  clearModalInputs();
  errorDiv.style.display = "none";
};

// Save new or edited shortcut
saveBtn.onclick = () => {
  const name = document.getElementById("shortcutName").value.trim();
  const from = document.getElementById("shortcutFrom").value.trim();
  const to = document.getElementById("shortcutTo").value.trim();

  if (!name || !from || !to) {
    errorDiv.textContent = "All fields are required!";
    errorDiv.style.display = "block";
    return;
  }

  if (!to.match(/^https?:\/\//)) {
    errorDiv.textContent = "'To' must start with http:// or https://";
    errorDiv.style.display = "block";
    return;
  }

  if (!from.match(/^[a-zA-Z0-9]+$/)) {
    errorDiv.textContent = "'From' must contain only letters and numbers";
    errorDiv.style.display = "block";
    return;
  }

  // Check for duplicate 'from'
  const existingIndex = shortcuts.findIndex(s => s.from === from && selectedIndex !== shortcuts.indexOf(s));
  if (existingIndex !== -1) {
    errorDiv.textContent = `A shortcut with 'From: ${from}' already exists!`;
    errorDiv.style.display = "block";
    return;
  }

  const shortcut = { name, from, to };
  if (selectedIndex !== null) {
    shortcuts[selectedIndex] = shortcut;
  } else {
    shortcuts.push(shortcut);
  }

  chrome.storage.sync.set({ shortcuts }, () => {
    console.log("Saved shortcuts:", shortcuts);
    renderShortcuts();
    shortcutModal.style.display = "none";
    clearModalInputs();
    actionsDiv.style.display = "none";
    selectedIndex = null;
    updateBackgroundRules();
  });
};

// Delete selected shortcut
deleteBtn.onclick = () => {
  if (selectedIndex === null) return;
  const confirmed = confirm(`Delete "${shortcuts[selectedIndex].name}"?`);
  if (!confirmed) return;

  shortcuts.splice(selectedIndex, 1);
  chrome.storage.sync.set({ shortcuts }, () => {
    console.log("Deleted shortcut, new shortcuts:", shortcuts);
    renderShortcuts();
    selectedIndex = null;
    actionsDiv.style.display = "none";
    updateBackgroundRules();
  });
};

// Clear all shortcuts
clearAllBtn.onclick = () => {
  if (!confirm("Clear all shortcuts?")) return;
  shortcuts = [];
  chrome.storage.sync.set({ shortcuts }, () => {
    console.log("Cleared all shortcuts");
    renderShortcuts();
    updateBackgroundRules();
  });
};

// Clear modal inputs
function clearModalInputs() {
  document.getElementById("shortcutName").value = "";
  document.getElementById("shortcutFrom").value = "";
  document.getElementById("shortcutTo").value = "";
  errorDiv.style.display = "none";
}

// Update background rules
function updateBackgroundRules() {
  chrome.runtime.sendMessage({ action: "updateRules", shortcuts }, (response) => {
    console.log("Background response:", response);
    if (response && response.status === "error") {
      errorDiv.textContent = `Error: ${response.message}`;
      errorDiv.style.display = "block";
    }
  });
}