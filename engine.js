/* Planetary Hours - engine: sunrise/sunset, planetary hour lookup, fade curve, 12-hour time.
   Pure functions, no DOM. Used by app.js in the browser and by test/t_engine.js in Node. */
(function (root) {
  'use strict';
  var RAD = Math.PI / 180, DAY = 86400000;
  var D = (root.PH_DATA) || {};

  /* Sunrise and sunset in UTC milliseconds for the civil date y-m-d at lat / lon (east positive).
     NOAA-style sunrise equation, zenith 90.833 degrees; about 1 minute accuracy.
     In polar day / night it falls back to 12 equal hours around solar noon and sets polar: true. */
  function sunEvents(y, m, d, lat, lon) {
    var jdNoon = Date.UTC(y, m - 1, d, 12) / DAY + 2440587.5;
    var n = Math.round(jdNoon - 2451545.0);
    var Js = n - lon / 360;
    var M = (357.5291 + 0.98560028 * Js) % 360;
    var C = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 0.0003 * Math.sin(3 * M * RAD);
    var L = (M + C + 180 + 102.9372) % 360;
    var Jt = 2451545.0 + Js + 0.0053 * Math.sin(M * RAD) - 0.0069 * Math.sin(2 * L * RAD);
    var sinD = Math.sin(L * RAD) * Math.sin(23.4397 * RAD);
    var cosD = Math.cos(Math.asin(sinD));
    var cosW = (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * sinD) / (Math.cos(lat * RAD) * cosD);
    var toMs = function (J) { return (J - 2440587.5) * DAY; };
    if (cosW < -1 || cosW > 1) {
      var noon = toMs(Jt);
      return { rise: noon - 6 * 3600000, set: noon + 6 * 3600000, polar: true };
    }
    var w = Math.acos(cosW) / RAD;
    return { rise: toMs(Jt - w / 360), set: toMs(Jt + w / 360), polar: false };
  }

  /* Civil date {y,m,d} of a UTC instant in a time zone. */
  function localYMD(ms, tz) {
    var p = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ms));
    var g = function (t) { return +p.filter(function (x) { return x.type === t; })[0].value; };
    return { y: g('year'), m: g('month'), d: g('day') };
  }
  function shiftDay(o, k) { var t = new Date(Date.UTC(o.y, o.m - 1, o.d + k)); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; }
  function weekday(o) { return new Date(Date.UTC(o.y, o.m - 1, o.d)).getUTCDay(); }

  /* Which planetary hour is `now` (UTC ms) in? The day runs sunrise to sunset, the night sunset to the next sunrise,
     each split into 12 equal hours. The ruler of the first hour is the ruler of the weekday of that sunrise. */
  function planetaryHour(now, lat, lon, tz) {
    var today = localYMD(now, tz);
    var ev = function (o) { return sunEvents(o.y, o.m, o.d, lat, lon); };
    var e0 = ev(today), start, end, dayYMD, night;
    if (now < e0.rise) { dayYMD = shiftDay(today, -1); start = ev(dayYMD).set; end = e0.rise; night = true; }
    else if (now < e0.set) { dayYMD = today; start = e0.rise; end = e0.set; night = false; }
    else { dayYMD = today; start = e0.set; end = ev(shiftDay(today, 1)).rise; night = true; }
    var len = (end - start) / 12;
    var idx = Math.max(0, Math.min(11, Math.floor((now - start) / len)));
    var hourNo = (night ? 12 : 0) + idx;
    var ruler = D.dayRuler[weekday(dayYMD)];
    var planet = D.chaldean[(D.chaldean.indexOf(ruler) + hourNo) % 7];
    var hs = start + idx * len;
    return { planet: planet, ruler: ruler, night: night, hourNo: hourNo, start: hs, end: hs + len, progress: (now - hs) / len, polar: e0.polar };
  }

  /* The next `count` hours after the one containing `now`, in order. Each entry: planet, night, start, end. */
  function upcomingHours(now, lat, lon, tz, count) {
    var out = [], t = now, h = planetaryHour(t, lat, lon, tz);
    for (var i = 0; i < count; i++) {
      h = planetaryHour(h.end + 1000, lat, lon, tz);
      out.push({ planet: h.planet, night: h.night, start: h.start, end: h.end });
    }
    return out;
  }

  /* Fade: ease in over the first 10 % of the hour, hold, ease out over the last 15 %. Returns 0.03 .. 1. */
  function smooth(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function fadeAmount(p) { return 0.03 + 0.97 * smooth(0, 0.10, p) * (1 - smooth(0.85, 1, p)); }

  /* 12-hour clock, e.g. "6:40 AM", whatever the device's language settings are. */
  function fmt12(ms, tz) {
    return new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(ms)).replace(/ /g, ' ');
  }

  var api = { sunEvents: sunEvents, localYMD: localYMD, planetaryHour: planetaryHour, upcomingHours: upcomingHours, fadeAmount: fadeAmount, fmt12: fmt12 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PH = api;
})(typeof window !== 'undefined' ? window : globalThis);
