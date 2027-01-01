(() => {
  // The RE table contains an inventory link and a question mark help link.
  // Track each award link separately, even when two awards have the same name.
  const seen = new WeakMap();
  let scheduled = false;

  function isVisible(element) {
    if (!element.isConnected || !element.getClientRects().length) return false;
    for (let node = element; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (node.hidden || style.display === 'none' || style.visibility === 'hidden') return false;
    }
    return true;
  }

  function scan() {
    scheduled = false;
    for (const table of document.querySelectorAll('table.mainTable:has(.re-question-mark)')) {
      for (const link of table.querySelectorAll('a[href*="/inventory/inventory.php"]')) {
        if (link.closest('table') !== table) continue;
        const url = new URL(link.getAttribute('href'), location.href);
        if (url.origin !== location.origin || url.pathname !== '/inventory/inventory.php' || link.textContent.trim().toLowerCase() !== 'inventory') continue;
        const name = link.previousElementSibling;
        if (!name || name.tagName !== 'SPAN') continue;
        const range = document.createRange();
        range.setStartAfter(name);
        range.setEndBefore(link);
        if (!/^\s*has been added to your\s*$/i.test(range.toString())) continue;
        if (!isVisible(link)) { seen.delete(link); continue; }
        const item = name.textContent.trim().replace(/\s+/g, ' ');
        if (!item || item.length > 200 || seen.get(link) === item) continue;
        seen.set(link, item);
        chrome.runtime.sendMessage({ type: 'record-re', item }).catch(() => {});
      }
    }
  }

  function schedule() {
    if (!scheduled) { scheduled = true; setTimeout(scan, 100); }
  }
  new MutationObserver(schedule).observe(document.documentElement, {
    childList: true, subtree: true, characterData: true,
    attributes: true, attributeFilter: ['class', 'style', 'hidden', 'href']
  });
  schedule();
})();
