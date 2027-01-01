# HEXRPG Navigator

A Chrome extension for opening HEXRPG pages, saving shortcuts, and configuring optional timed browsing actions.

## Features

- Open built-in HEXRPG destinations and save up to 12 custom shortcuts.
- Optionally switch the active HEXRPG tab between destinations.
- Optionally scroll to a random position or click a random link or button on a timer.
- Configure intervals in seconds and enable or disable each action in the popup.
- Count detected random event item awards and see a breakdown by item name.
- View and reset the accumulated time with automation enabled.

## Install locally

1. Download and extract the release archive, or clone this repository.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Select **Load unpacked** and choose the folder containing `manifest.json`.
4. Open HEXRPG, select the extension, and save your preferred settings.

## Timing and site rules

Chrome may delay alarms and generally limits repeating alarms to once every 30 seconds. Timed actions operate on the active HEXRPG tab. Check [HEXRPG's rules](https://www.hexrpg.com/rules.php?view=cheating) before enabling automation.

Settings and shortcuts are stored locally in the browser.

## Counters

The RE tracker looks for the HEXRPG event table, its help marker, and the item award message linking to inventory. Each matching award is counted separately. Events with different markup may be missed, and a page that displays the same award again may be counted again. The popup provides separate reset buttons for RE statistics and uptime.

Uptime measures elapsed time while at least one automation option is enabled and Chrome is running. It includes time spent on other tabs. Chrome can delay checkpoints, so a browser shutdown may lose the time since the last checkpoint.

**Coded using 6 LUNA.**
