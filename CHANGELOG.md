# Planetary Hours — changelog

Generated from the CHANGELOG in `version.js` by `node scripts/version.mjs changelog`. Do not edit by hand.

## v1.1.0 — 2 Dec 2026

- Refresh button (top right, next to the location button): fetches the newest version of the app, then reloads.
- Upcoming hours on the sides, kept quiet: the next planet on the left and the two after it on the right, each with its start time. The next one glows a little brighter as the current hour closes.

## v1.0.0 — 2 Dec 2026

- First release: planetary hours for your location, one planet on screen at a time.
- Each hour fades in when it starts and fades out as it closes; the next planet then fades up.
- Hours are measured from your own sunrise and sunset (12 day hours and 12 night hours), so they change with place and season.
- Times are shown in 12-hour format (AM / PM).
- Pick a city or type your coordinates and time zone; the choice is saved on the device.
- Installable on Windows (taskbar), Mac, Android and iPhone; works offline.
- Optional keep-screen-awake setting for use as a desk display. Powered by DarkwizLab.com.
