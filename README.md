# Calorie Tracker — PWA

Simple calorie counter. Add what you ate, see today's total, view past days, convert kJ to cal. Dark theme, offline-capable.

## What it does

- **Big total** at the top of today's calories (and kJ)
- **Quick add form** — name (optional), amount, choose `cal` or `kJ` input
- **Multiple entries per day** — log every snack, meal, drink
- **Time-stamped** — each entry shows when you added it
- **Delete** any entry by tapping the trash icon
- **Day navigation** — left/right arrows let you view/log to previous days
- **History** screen groups every day with totals; tap a day to expand and see entries
- **Built-in kJ ↔ Calorie converter** (top-left button) — type in either box, the other updates live
- Works offline, all data stays on your phone

## Files

```
index.html       Main HTML
styles.css       Dark theme styling
app.js           App logic
manifest.json    PWA manifest
sw.js            Service worker (offline support)
icon-192.png     App icon (small)
icon-512.png     App icon (large)
README.md        This file
```

---

## Deploying to GitHub Pages

This is the same flow as the workout app. If you already have a GitHub account, it's about 3 minutes.

**1. Create a new repository:**
   - On [github.com](https://github.com), click **+** (top right) → **New repository**
   - Name it something like `calorie-tracker`
   - Make sure it's **Public** (free GitHub Pages requires this)
   - Check **"Add a README file"**
   - Click **Create repository**

**2. Upload all the files:**
   - Click **Add file → Upload files**
   - Drag every file from this folder (`index.html`, `styles.css`, `app.js`, `manifest.json`, `sw.js`, `icon-192.png`, `icon-512.png`) into the upload area
   - Scroll down, click **Commit changes**

**3. Turn on GitHub Pages:**
   - Click **Settings** at the top of the repo
   - Click **Pages** in the left sidebar
   - Under "Branch", select **main** and **/ (root)**, click **Save**
   - Wait ~1 minute, refresh — you'll see a URL like:
     `https://yourusername.github.io/calorie-tracker/`

**4. Add to iPhone home screen:**
   - Open the URL in **Safari** (must be Safari, not Chrome — and not Private Mode!)
   - Tap the **Share** button at the bottom (square with arrow up)
   - Scroll down, tap **Add to Home Screen** → **Add**
   - Done. Tap the new icon to launch full-screen.

---

## Important — about saving data

Same as the workout app: **don't open the URL in Safari Private Browsing**, because that wipes localStorage every time the tab closes.

Always open it in regular Safari for the "Add to Home Screen" step. Once added, the app icon launches its own storage bucket which persists.

---

## How to use it

**Adding an entry**
1. Type what you ate (optional — can be left blank for "Unnamed")
2. Type the amount
3. Tap `cal` or `kJ` to pick which unit you're entering
4. Tap the **+** button
5. Entry appears in the list, total at the top updates

**Quick repeat:** the amount field stays focused after adding, so you can fire off multiple entries fast.

**Deleting:** trash icon on the right of any entry. Quick fade-out animation, then it's gone.

**Logging an entry to a previous day:** tap the **‹** arrow next to "Today" at the top to step back through days. Add an entry while viewing that day and it'll be saved to that date.

**Converter:** tap **kJ → cal** in the top-left. Modal pops up with two boxes — type in either, the other updates live.

---

## Storage notes

All entries live in the browser's localStorage on that one device. They don't sync between devices. They'll persist as long as you keep the home-screen icon installed and don't clear Safari website data.

If you want to change/edit stored entries later, you can — but the app only supports add and delete (no edit). To "edit" an entry: delete the wrong one and add a new one.
