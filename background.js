const SWITCH_ALARM = "hex-auto-switch";
const SCROLL_ALARM = "hex-auto-scroll";
const CLICK_ALARM = "hex-auto-click";
const UPTIME_ALARM = "hex-uptime-checkpoint";
let stateQueue = Promise.resolve();
function enqueueState(action) {
  const result = stateQueue.then(action);
  stateQueue = result.catch(() => {});
  return result;
}

function automationEnabled(settings) {
  return Boolean(settings?.autoSwitch || settings?.autoScroll || settings?.autoClick);
}

// Session storage survives worker suspension but clears when Chrome closes.
async function updateUptime(enabled, reset = false) {
  const { automationUptimeMs = 0 } = await chrome.storage.local.get("automationUptimeMs");
  const { uptimeStartedAt } = await chrome.storage.session.get("uptimeStartedAt");
  const now = Date.now();
  const elapsed = uptimeStartedAt ? Math.max(0, now - uptimeStartedAt) : 0;
  await chrome.storage.local.set({ automationUptimeMs: reset ? 0 : automationUptimeMs + elapsed });
  if (enabled) await chrome.storage.session.set({ uptimeStartedAt: now });
  else await chrome.storage.session.remove("uptimeStartedAt");
}

// Restore the current session after the service worker wakes.
enqueueState(async () => {
  const { automation } = await chrome.storage.local.get("automation");
  const { uptimeStartedAt } = await chrome.storage.session.get("uptimeStartedAt");
  if (automationEnabled(automation)) {
    if (!uptimeStartedAt) await chrome.storage.session.set({ uptimeStartedAt: Date.now() });
    if (!await chrome.alarms.get(UPTIME_ALARM)) chrome.alarms.create(UPTIME_ALARM, { periodInMinutes: 0.5 });
  }
});

// Wake the worker at browser startup so the enabled-time clock resumes.
chrome.runtime.onStartup.addListener(() => {});
const DEFAULT_PAGES = [
  "https://www.hexrpg.com/", "https://www.hexrpg.com/f/30", "https://www.hexrpg.com/f/1999",
  "https://www.hexrpg.com/f/1969", "https://www.hexrpg.com/f/520", "https://www.hexrpg.com/f/125",
  "https://www.hexrpg.com/f/20", "https://www.hexrpg.com/f/35", "https://www.hexrpg.com/f/136",
  "https://www.hexrpg.com/item_search.php", "https://www.hexrpg.com/store/donations.php"
];

function validHexUrl(value) {
  try { const url = new URL(value); return url.protocol === "https:" && ["hexrpg.com", "www.hexrpg.com"].includes(url.hostname); }
  catch { return false; }
}

async function applySettings(settings) {
  await chrome.alarms.clearAll();
  if (automationEnabled(settings)) chrome.alarms.create(UPTIME_ALARM, { periodInMinutes: 0.5 });
  if (settings.autoSwitch) {
    const seconds = settings.switchSeconds || (settings.switchMinutes || 5) * 60;
    chrome.alarms.create(SWITCH_ALARM, { periodInMinutes: seconds / 60 });
  }
  if (settings.autoScroll) {
    const seconds = settings.scrollSeconds || (settings.scrollMinutes || 2) * 60;
    chrome.alarms.create(SCROLL_ALARM, { periodInMinutes: seconds / 60 });
  }
  if (settings.autoClick) {
    const seconds = settings.clickSeconds || 120;
    chrome.alarms.create(CLICK_ALARM, { periodInMinutes: seconds / 60 });
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const { automation } = await chrome.storage.local.get("automation");
  if (automation) await applySettings(automation);
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!["save-automation", "record-re", "reset-re-stats", "reset-uptime"].includes(message?.type)) return;
  if (message.type === "record-re" && (!validHexUrl(sender.tab?.url) || typeof message.item !== "string")) return;
  enqueueState(async () => {
    if (message.type === "record-re") {
      const name = message.item.trim().replace(/\s+/g, " ").slice(0, 200);
      if (!name) return;
      const { reStats = [] } = await chrome.storage.local.get("reStats");
      const entry = reStats.find(item => item.name.toLowerCase() === name.toLowerCase());
      if (entry) entry.count += 1;
      else reStats.push({ name, count: 1 });
      await chrome.storage.local.set({ reStats });
    } else if (message.type === "reset-re-stats") {
      await chrome.storage.local.set({ reStats: [] });
    } else if (message.type === "reset-uptime") {
      const { automation } = await chrome.storage.local.get("automation");
      await updateUptime(automationEnabled(automation), true);
    } else {
      const settings = message.settings;
      await updateUptime(automationEnabled(settings));
      await chrome.storage.local.set({ automation: settings });
      await applySettings(settings);
    }
  }).then(() => sendResponse({ ok: true }), () => sendResponse({ ok: false }));
  return true;
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === UPTIME_ALARM) {
    await enqueueState(async () => {
      const { automation } = await chrome.storage.local.get("automation");
      await updateUptime(automationEnabled(automation));
    });
    return;
  }
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab?.id || !validHexUrl(tab.url)) return;
  if (alarm.name === SWITCH_ALARM) {
    const { automation } = await chrome.storage.local.get("automation");
    if (!automation?.autoSwitch) return;
    const extra = Array.isArray(automation.customUrls) ? automation.customUrls.filter(validHexUrl) : [];
    const urls = [...new Set([...DEFAULT_PAGES, ...extra])];
    const current = urls.indexOf(tab.url);
    const next = current < 0 ? 0 : (current + 1) % urls.length;
    await chrome.tabs.update(tab.id, { url: urls[next] });
  } else if (alarm.name === SCROLL_ALARM) {
    const { automation } = await chrome.storage.local.get("automation");
    if (!automation?.autoScroll) return;
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => {
        const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        window.scrollTo({ top: Math.floor(Math.random() * (max + 1)), behavior: "smooth" });
      }});
    } catch { /* The tab may have navigated while the alarm was handled. */ }
  } else if (alarm.name === CLICK_ALARM) {
    const { automation } = await chrome.storage.local.get("automation");
    if (!automation?.autoClick) return;
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => {
        const candidates = [...new Set(document.querySelectorAll('a[href], button:not([disabled]), [role="button"]'))]
          .filter((element) => {
            if (element.matches(":disabled") || element.getAttribute("aria-disabled") === "true") return false;
            const target = (element.getAttribute("target") || element.closest("form")?.getAttribute("target") || "").toLowerCase();
            if (target && !["_self", "_top", "_parent"].includes(target)) return false;
            const style = getComputedStyle(element);
            const rect = element.getBoundingClientRect();
            return style.display !== "none" && style.visibility !== "hidden" && style.pointerEvents !== "none" && rect.width > 0 && rect.height > 0;
          });
        if (!candidates.length) return "No visible links or enabled buttons found.";
        const choice = candidates[Math.floor(Math.random() * candidates.length)];
        const label = (choice.innerText || choice.getAttribute("aria-label") || choice.title || choice.href || "page control").replace(/\s+/g, " ").trim().slice(0, 80);
        const originalOpen = window.open;
        try {
          window.open = () => null;
          choice.click();
        } finally {
          window.open = originalOpen;
        }
        return `Clicked: ${label}`;
      }});
    } catch { /* The tab may have navigated while the alarm was handled. */ }
  }
});
