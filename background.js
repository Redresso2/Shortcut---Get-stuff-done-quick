chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get({ shortcuts: [] }, (data) => {
    if (data.shortcuts.length === 0) {
      const defaultShortcuts = [
        { name: "Google Search", from: "g", to: "https://www.google.com/search?q=" },
        { name: "YouTube Search", from: "yt", to: "https://www.youtube.com/results?search_query=" }
      ];
      chrome.storage.sync.set({ shortcuts: defaultShortcuts }, () => {
        console.log("Default shortcuts set:", defaultShortcuts);
        updateRedirectRules(defaultShortcuts);
      });
    } else {
      console.log("Existing shortcuts found:", data.shortcuts);
      updateRedirectRules(data.shortcuts);
    }
  });
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === "updateRules" && msg.shortcuts) {
    console.log("Received shortcuts from popup:", msg.shortcuts);
    updateRedirectRules(msg.shortcuts);
    sendResponse({ status: "Rules updated" });
  }
  return true; // Keep message channel open for async
});

function updateRedirectRules(shortcuts) {
  console.log("Updating rules with shortcuts:", shortcuts);
  const rules = shortcuts.slice(0, 100).map((s, i) => {
    const regex = `^https?://${escapeRegex(s.from)}\\.com/?(.*)$`;
    console.log(`Creating rule ${i + 1}:`, { from: s.from, regex, to: s.to });
    return {
      id: i + 1,
      priority: 1,
      action: { type: "redirect", redirect: { regexSubstitution: s.to + "\\1" } },
      condition: { regexFilter: regex, resourceTypes: ["main_frame"] }
    };
  });

  const removeIds = Array.from({ length: 100 }, (_, i) => i + 1);

  chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: removeIds,
    addRules: rules
  }, () => {
    if (chrome.runtime.lastError) {
      console.error("Error updating rules:", chrome.runtime.lastError.message);
      sendResponse({ status: "error", message: chrome.runtime.lastError.message });
    } else {
      console.log("Rules updated successfully:", rules);
      sendResponse({ status: "success" });
    }
  });
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}