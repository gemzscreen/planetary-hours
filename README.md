# Planetary Hours

Powered by [DarkwizLab.com](https://darkwizlab.com) · current version in `VERSION` (tap the version in Settings for *What's new*).

An installable app that shows the current **planetary hour** for your location and guides you through the day. Works offline. No login, no server; nothing leaves your device unless you add an event to Google Calendar or search for a city by name.

- Hours are measured from your own **sunrise and sunset** (12 day hours + 12 night hours), so they change with place and season.
- The first hour of each day belongs to the weekday's ruler, then the planets follow the Chaldean order: Saturn, Jupiter, Mars, Sun, Venus, Mercury, Moon.
- Times are shown in **12-hour** format (AM / PM).
- **Now**: the 24 hours of the day as a ring around the current planet (sunrise on the left, day on top, night below, gold dots for Peak hours; tap to look ahead), what the hour is good for, what comes next and your next task.
- **Today**: tasks, each with the best hour for its kind (unfinished ones carry over), and the hour-by-hour timeline, for all focuses or one.
- **Plan**: the best hours for one focus, for one day or up to 14 days, with **Copy this plan** and **Add all to calendar** (one `.ics` file).
- **Working hours / All 24 hours** (in Today and Plan): keeps suggestions inside your working day. Rest and home is not limited.
- **Add to calendar**: opens Google Calendar with the event filled in, or saves an `.ics` file with a reminder 10 minutes before.
- **Backup** (Settings): saves tasks and settings to a JSON file and restores them.
- **Settings**: working hours, own focus areas, calendar, start screen, alerts (while the app is open), location, keep awake, install.
- The planet associations are traditional, a planning aid and not a prediction; they live in `data.js` (`intents`, `guide`, `dayTheme`). An hour of the same planet as the day's ruler scores highest (*Peak*).

## 1. Put it online (free, one time)

The app needs a secure (https) web address before it can be installed. GitHub Pages hosts it for free, the same way as BM Translator.

1. On **github.com** click **+**, then **New repository**. Name: `planetary-hours`. **Public**. Create.
2. Tell Claude the repo exists and Claude pushes the files (or upload everything inside this folder with **uploading an existing file**, including the `fonts` and `icons` folders and the hidden `.github` folder).
3. **Settings → Pages**: Source **Deploy from a branch**, branch **main**, folder **/ (root)**, **Save**.
4. After 1-2 minutes the address is `https://gemzscreen.github.io/planetary-hours/`.

Own address, like QS CRM: `hours.darkwizlab.com` (a `CNAME` file plus a DNS record). Saved tasks belong to one web address, so the old address offers **Move to the new address** once GitHub forwards it (`APP.home` in `version.js`, `backup.js`, `sw.js`).

## 2. Install it

- **Windows / Mac (Chrome or Edge):** open the address, click the install icon in the address bar (or the **Install app** button in Settings). Then right-click its taskbar icon → **Pin to taskbar**.
- **Android (Chrome):** menu ⋮ → **Install app**.
- **iPhone / iPad (Safari):** Share → **Add to Home Screen**.

Open it once, tap the place name at the top left and choose your city. It remembers the choice.

## 3. Versions and updates (same system as BM Translator and QS CRM)

- `VERSION` is the single source of truth. `node scripts/version.mjs bump x.y.z`, add the entry at the top of `CHANGELOG` in `version.js`, then `node scripts/version.mjs changelog`, `node scripts/version.mjs check` and `node test/t_engine.js`.
- `check` also verifies the `sw.js` cache version, the content security policy and that there are no inline scripts.
- GitHub Actions: **Check** runs on every pull request; **Release** tags `vX.Y.Z` on main.
- Update flow: Claude pushes a branch and opens a pull request; you merge; Pages republishes.

## 4. Files

`index.html` (UI + security policy) · `app.js` (location, clock, refresh, install) · `prefs.js` (working hours, focus areas, calendar) · `guide.js` (Now, Today, Settings, tab bar, alerts) · `plan.js` (Plan) · `seals.js` + `lore.js` + `seals/` (Seals tab: planet seals, Solomonic seals, Tree of Life, 72 Names) · `backup.js` (backup, restore, move to a new address) · `engine.js` (sunrise/sunset, hours, best windows, calendar events, 12-hour time) · `data.js` (planets, symbols, cities) · `version.js` · `sw.js` (offline cache `ph-X.Y.Z`) · `fonts/` (self-hosted, SIL Open Font License) · `icons/` · `test/t_engine.js` · `scripts/version.mjs`.

**Accuracy:** sunrise and sunset use the NOAA solar equations (about 1 minute), checked against an independent library for five cities. Near the poles in midwinter or midsummer, where the sun does not rise or set, the app falls back to 12 + 12 equal hours around solar noon and says so on screen.

**Seals sources:** planet seals and squares: Agrippa, *De occulta philosophia* II.22 (1533), seal geometry after the measurements in [magick-components](https://github.com/gadicc/magickly) (MIT, licence in `seals/`). Solomonic seals: Mathers, *The Key of Solomon the King* (1889), public-domain plates, cleaned and enlarged; the 5th seal of the Sun has no picture because the scan repeats the 4th. The seven Jupiter seals and the Talisman of Jupiter (pentacle of Thursday, names as in the *Heptameron*) come from clearer photographs. When a picture changes, raise the number of `SEAL_CACHE` in `sw.js`. 72 Names: computed from Exodus 14:19-21; angel names, meanings and psalms after Lenain from magick-data (Gadi Cohen, CC BY 4.0, shortened).

**Test hook:** open the app with `#t=2026-12-02T01:30:00Z` to pin the clock to that moment (used by the browser tests).
