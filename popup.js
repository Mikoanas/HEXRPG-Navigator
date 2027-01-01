const pages = [
  { title: "HEXRPG home", note: "Main site", url: "https://www.hexrpg.com/" },
  { title: "Diagon Alley", note: "Shopping forum", url: "https://www.hexrpg.com/f/30" },
  { title: "Clubs Forum", note: "Club posts can trigger spell-part REs", url: "https://www.hexrpg.com/f/1999" },
  { title: "Dumbledore's Office", note: "Forum activities can award spell parts", url: "https://www.hexrpg.com/f/1969" },
  { title: "Fanfiction", note: "Forum activities can award spell parts", url: "https://www.hexrpg.com/f/520" },
  { title: "Social Media Forum", note: "Forum activities can award spell parts", url: "https://www.hexrpg.com/f/125" },
  { title: "Entrance Hall", note: "Public forum", url: "https://www.hexrpg.com/f/20" },
  { title: "Role Play Central", note: "Roleplay forum", url: "https://www.hexrpg.com/f/35" },
  { title: "The Lounge", note: "Public forum", url: "https://www.hexrpg.com/f/136" },
  { title: "Owl Search", note: "Find items in user shops", url: "https://www.hexrpg.com/item_search.php" },
  { title: "Donations", note: "Community item donations", url: "https://www.hexrpg.com/store/donations.php" }
];

const pagesElement = document.getElementById("pages");
const savedKey = "hexrpg-shortcuts-v1";
let savedPages = readSavedPages();

function readSavedPages() {
  try {
    const data = JSON.parse(localStorage.getItem(savedKey) || "[]");
    return Array.isArray(data) ? data.filter((x) => x && typeof x.title === "string" && isHexUrl(x.url)) : [];
  } catch {
    return [];
  }
}

function isHexUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && ["hexrpg.com", "www.hexrpg.com"].includes(url.hostname);
  } catch {
    return false;
  }
}

function makePageLink(page, savedIndex = -1) {
  const row = document.createElement("div");
  row.className = "page";
  const link = document.createElement("a");
  link.className = "page-link";
  link.href = page.url;
  link.addEventListener("click", (event) => {
    event.preventDefault();
    navigateCurrentTab(page.url);
  });
  const title = document.createElement("span");
  title.textContent = page.title;
  const note = document.createElement("small");
  note.textContent = page.note || "Saved shortcut";
  link.append(title, note);
  row.append(link);
  if (savedIndex >= 0) {
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove";
    remove.textContent = "×";
    remove.title = `Remove ${page.title}`;
    remove.setAttribute("aria-label", `Remove ${page.title}`);
    remove.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      savedPages.splice(savedIndex, 1);
      localStorage.setItem(savedKey, JSON.stringify(savedPages));
      renderPages();
    });
    row.append(remove);
  }
  return row;
}

async function navigateCurrentTab(url) {
  if (!isHexUrl(url)) return;
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (tab?.id) await chrome.tabs.update(tab.id, { url });
  } catch {
    // Keep the popup open if Chrome cannot update the active tab.
  }
}

function renderPages() {
  pagesElement.replaceChildren();
  for (const page of pages) pagesElement.append(makePageLink(page));
  if (savedPages.length) {
    const heading = document.createElement("h2");
    heading.textContent = "Your shortcuts";
    heading.style.marginTop = "9px";
    pagesElement.append(heading);
    savedPages.forEach((page, index) => pagesElement.append(makePageLink(page, index)));
  }
}

renderPages();

let uptimeBase = 0;
let uptimeStart = 0;

function renderUptime() {
  const ms = uptimeBase + (uptimeStart ? Math.max(0, Date.now() - uptimeStart) : 0);
  const seconds = Math.floor(ms / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const remainder = seconds % 60;
  document.getElementById("uptime").textContent = [hours, minutes, remainder].map(n => String(n).padStart(2, "0")).join(":");
  document.getElementById("uptime-status").textContent = uptimeStart
    ? "Automation enabled. Time accumulates while Chrome is running."
    : "Automation is off. Total enabled time is saved.";
}

async function refreshStats() {
  const { reStats = [], automationUptimeMs = 0 } = await chrome.storage.local.get(["reStats", "automationUptimeMs"]);
  const { uptimeStartedAt } = await chrome.storage.session.get("uptimeStartedAt");
  uptimeBase = automationUptimeMs;
  uptimeStart = uptimeStartedAt || 0;
  renderUptime();
  document.getElementById("re-total").textContent = String(reStats.reduce((sum, item) => sum + item.count, 0));
  const list = document.getElementById("re-items");
  list.replaceChildren();
  for (const item of [...reStats].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))) {
    const row = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = item.name;
    const count = document.createElement("strong");
    count.textContent = String(item.count);
    row.append(name, count);
    list.append(row);
  }
  document.getElementById("re-empty").hidden = reStats.length > 0;
}

refreshStats();
setInterval(renderUptime, 1000);
chrome.storage.onChanged.addListener((changes, area) => {
  if ((area === "local" && (changes.reStats || changes.automationUptimeMs)) || (area === "session" && changes.uptimeStartedAt)) refreshStats();
});
for (const [id, type] of [["reset-re", "reset-re-stats"], ["reset-uptime", "reset-uptime"]]) {
  document.getElementById(id).addEventListener("click", async () => {
    await chrome.runtime.sendMessage({ type });
    refreshStats();
  });
}

const automationFields = {
  autoSwitch: document.getElementById("auto-switch"),
  switchSeconds: document.getElementById("switch-seconds"),
  autoScroll: document.getElementById("auto-scroll"),
  scrollSeconds: document.getElementById("scroll-seconds"),
  autoClick: document.getElementById("auto-click"),
  clickSeconds: document.getElementById("click-seconds")
};

chrome.storage.local.get("automation").then(({ automation }) => {
  if (!automation) return;
  automationFields.autoSwitch.checked = Boolean(automation.autoSwitch);
  automationFields.autoScroll.checked = Boolean(automation.autoScroll);
  automationFields.autoClick.checked = Boolean(automation.autoClick);
  automationFields.switchSeconds.value = automation.switchSeconds || (automation.switchMinutes ? automation.switchMinutes * 60 : 300);
  automationFields.scrollSeconds.value = automation.scrollSeconds || (automation.scrollMinutes ? automation.scrollMinutes * 60 : 120);
  automationFields.clickSeconds.value = automation.clickSeconds || 120;
  updateAutomationStatus();
});

function updateAutomationStatus() {
  const active = automationFields.autoSwitch.checked || automationFields.autoScroll.checked || automationFields.autoClick.checked;
  document.getElementById("automation-status").textContent = active
    ? "Automation is on for the active HEXRPG tab."
    : "Automation is off.";
}

document.getElementById("save-settings").addEventListener("click", async () => {
  const status = document.getElementById("automation-status");
  const switchSeconds = Math.min(86400, Math.max(1, Number(automationFields.switchSeconds.value) || 300));
  const scrollSeconds = Math.min(86400, Math.max(1, Number(automationFields.scrollSeconds.value) || 120));
  const clickSeconds = Math.min(86400, Math.max(1, Number(automationFields.clickSeconds.value) || 120));
  automationFields.switchSeconds.value = switchSeconds;
  automationFields.scrollSeconds.value = scrollSeconds;
  automationFields.clickSeconds.value = clickSeconds;
  const settings = {
    autoSwitch: automationFields.autoSwitch.checked,
    switchSeconds,
    autoScroll: automationFields.autoScroll.checked,
    scrollSeconds,
    autoClick: automationFields.autoClick.checked,
    clickSeconds,
    customUrls: savedPages.map((page) => page.url)
  };
  try {
    await chrome.runtime.sendMessage({ type: "save-automation", settings });
    updateAutomationStatus();
    status.textContent += " Settings saved.";
  } catch {
    status.textContent = "Could not save automation settings.";
  }
});

for (const field of [automationFields.autoSwitch, automationFields.autoScroll, automationFields.autoClick]) {
  field.addEventListener("change", updateAutomationStatus);
}

document.getElementById("save-custom").addEventListener("click", () => {
  const titleField = document.getElementById("shortcut-name");
  const urlField = document.getElementById("url");
  const error = document.getElementById("error");
  const title = titleField.value.trim();
  const url = urlField.value.trim();
  if (!title || !isHexUrl(url)) {
    error.hidden = false;
    return;
  }
  savedPages.unshift({ title, note: "Saved shortcut", url });
  savedPages = savedPages.slice(0, 12);
  localStorage.setItem(savedKey, JSON.stringify(savedPages));
  titleField.value = "";
  urlField.value = "";
  error.hidden = true;
  renderPages();
});

for (const id of ["shortcut-name", "url"]) {
  document.getElementById(id).addEventListener("input", () => {
    document.getElementById("error").hidden = true;
  });
}
