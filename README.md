# Planetary Hours

Powered by [DarkwizLab.com](https://darkwizlab.com) · current version in `VERSION` (tap the version in Settings for *What's new*).

An installable app that shows the current **planetary hour** for your location: one planet on screen at a time, fading in when its hour starts and fading out as it closes. Works offline. No login, no server, nothing leaves your device.

- Hours are measured from your own **sunrise and sunset** (12 day hours + 12 night hours), so they change with place and season.
- The first hour of each day belongs to the weekday's ruler, then the planets follow the Chaldean order: Saturn, Jupiter, Mars, Sun, Venus, Mercury, Moon.
- Times are shown in **12-hour** format (AM / PM).
- Pick a city or type your coordinates and time zone. **Preview the fade** plays through the hours at 20 seconds each.
- The sides show the **six hours ahead** (the other six planets): the next three on the left, the three after them on the right.
- **Day Guide** (the Guide bar at the bottom, or swipe up): the **Today** tab shows the current hour (time left, what it is good for, Do / Go easy), **Next up** with a countdown, **My tasks** (each task gets the best hour of the day for its kind and is pinned on the timeline; unfinished tasks carry over) and a timeline of all 24 hours with what each is good for, or the rating for one focus. Optional **alerts** (Settings) when a Peak hour or a task's hour starts, while the app is open.
- **Settings** (gear button, top right): start screen (planet or Day Guide), alerts, location, keep awake, install.
- **Plan ahead** (Foresee, a tab of the Day Guide): a strategic plan for tomorrow, today, the next 3 or 7 days, or any date range up to 14 days. Pick what you want to do (leadership, tenders and documents, money, negotiation, hard work, study, rest) and it lists the best windows of each day, a 24-hour strip, a *Do / Go easy* hint for every hour and a theme for the day. An hour of the same planet as the day's ruler scores highest (*Peak*). **Copy this plan** puts it on the clipboard. The planet associations are traditional, a planning aid and not a prediction; they live in `data.js` (`intents`, `guide`, `dayTheme`) if you want to tune them.
- **Refresh** button (top right) fetches the newest version of the app, then reloads.
- Optional **keep the screen awake** for use as a desk display.

## 1. Put it online (free, one time)

The app needs a secure (https) web address before it can be installed. GitHub Pages hosts it for free, the same way as BM Translator.

1. On **github.com** click **+**, then **New repository**. Name: `planetary-hours`. **Public**. Create.
2. Tell Claude the repo exists and Claude pushes the files (or upload everything inside this folder with **uploading an existing file**, including the `fonts` and `icons` folders and the hidden `.github` folder).
3. **Settings → Pages**: Source **Deploy from a branch**, branch **main**, folder **/ (root)**, **Save**.
4. After 1-2 minutes the address is `https://gemzscreen.github.io/planetary-hours/`.

Optional custom address, like QS CRM: `hours.darkwizlab.com` (a `CNAME` file plus a DNS record).

## 2. Install it

- **Windows / Mac (Chrome or Edge):** open the address, click the install icon in the address bar (or the **Install app** button in Settings). Then right-click its taskbar icon → **Pin to taskbar**.
- **Android (Chrome):** menu ⋮ → **Install app**.
- **iPhone / iPad (Safari):** Share → **Add to Home Screen**.

Open it once, tap the pin icon at the top right and choose your city. It remembers the choice.

## 3. Versions and updates (same system as BM Translator and QS CRM)

- `VERSION` is the single source of truth. `node scripts/version.mjs bump x.y.z`, add the entry at the top of `CHANGELOG` in `version.js`, then `node scripts/version.mjs changelog`, `node scripts/version.mjs check` and `node test/t_engine.js`.
- `check` also verifies the `sw.js` cache version, the content security policy and that there are no inline scripts.
- GitHub Actions: **Check** runs on every pull request; **Release** tags `vX.Y.Z` on main.
- Update flow: Claude pushes a branch and opens a pull request; you merge; Pages republishes.

## 4. Files

`index.html` (UI + security policy) · `app.js` (interface) · `plan.js` (Plan ahead / Foresee planner) · `guide.js` (Day Guide, Settings tab, alerts) · `engine.js` (sunrise/sunset, hour lookup, fade, 12-hour time) · `data.js` (planets, symbols, cities) · `version.js` · `sw.js` (offline cache `ph-X.Y.Z`) · `fonts/` (self-hosted, SIL Open Font License) · `icons/` · `test/t_engine.js` · `scripts/version.mjs`.

**Accuracy:** sunrise and sunset use the NOAA solar equations (about 1 minute), checked against an independent library for five cities. Near the poles in midwinter or midsummer, where the sun does not rise or set, the app falls back to 12 + 12 equal hours around solar noon and says so on screen.

**Test hook:** open the app with `#t=2026-12-02T01:30:00Z` to pin the clock to that moment (used by the browser tests).
