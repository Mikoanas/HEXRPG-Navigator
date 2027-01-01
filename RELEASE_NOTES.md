# HEXRPG Navigator v1.1.0

## What's new

- Track random event item awards using the HEXRPG event table markup.
- See the total number of detected awards and a count for each item.
- Track accumulated automation uptime with a separate reset button.

## Notes

The tracker counts matching award rows individually. Events with different markup may be missed, and repeated displays of the same award may be counted again. Uptime measures time with automation enabled while Chrome is running, including time on other tabs.

**Coded using 6 LUNA.**

---

# HEXRPG Navigator v1.0.0

Meet HEXRPG Navigator, a Chrome extension for opening HEXRPG destinations, saving shortcuts, and configuring optional browsing actions.

## Features

- Open built-in HEXRPG destinations or save up to 12 custom shortcuts.
- Switch between destinations automatically at a configurable interval.
- Enable timed scrolling to a random position on the active page.
- Enable timed clicks on a random link or button.
- Save settings locally and turn each timed action on or off from the popup.

## Installation

1. Download and extract the extension archive.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Select **Load unpacked** and choose the folder containing `manifest.json`.
4. Open HEXRPG and use the extension popup to configure your settings.

## Notes

Chrome may delay alarms and generally limits repeating alarms to once every 30 seconds. Timed actions operate on the active HEXRPG tab. Check HEXRPG's site rules before enabling automation.

**Coded using 6 LUNA.**
