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

  /* The whole 24-hour plan that starts at sunrise on civil date o = {y,m,d}: 12 day hours, then 12 night hours
     up to the next sunrise. Each hour: n (1-24), planet, night, start, end. */
  function dayPlan(o, lat, lon) {
    var e = sunEvents(o.y, o.m, o.d, lat, lon), nx = shiftDay(o, 1), n = sunEvents(nx.y, nx.m, nx.d, lat, lon);
    var wd = weekday(o), ruler = D.dayRuler[wd], base = D.chaldean.indexOf(ruler);
    var dl = (e.set - e.rise) / 12, nl = (n.rise - e.set) / 12, hours = [];
    for (var i = 0; i < 24; i++) {
      var night = i >= 12, k = night ? i - 12 : i;
      var st = night ? e.set + k * nl : e.rise + k * dl, len = night ? nl : dl;
      hours.push({ n: i + 1, planet: D.chaldean[(base + i) % 7], night: night, start: st, end: st + len });
    }
    return { y: o.y, m: o.m, d: o.d, weekday: wd, ruler: ruler, rise: e.rise, set: e.set, nextRise: n.rise, polar: e.polar || n.polar, hours: hours };
  }

  /* How well an hour of `planet` suits an intent (0..5). Same planet as the day's ruler adds 1 (only if it already helps). */
  function hourScore(planet, ruler, intentKey) {
    var s = D.intents[intentKey].scores[planet] || 0;
    return (planet === ruler && s > 0) ? Math.min(5, s + 1) : s;
  }
  function ratingOf(score) { return score >= 5 ? 'Peak' : score >= 4 ? 'Strong' : score >= 3 ? 'Good' : score >= 2 ? 'Fair' : 'Low'; }

  /* The best hours of a day plan for an intent (score 3 or more), strongest first, earliest first on ties.
     With fromMs, hours that have already ended are left out. */
  function bestWindows(plan, intentKey, count, fromMs) {
    return plan.hours
      .filter(function (h) { return !fromMs || h.end > fromMs; })
      .map(function (h) { return { hour: h, score: hourScore(h.planet, plan.ruler, intentKey) }; })
      .filter(function (x) { return x.score >= 3; })
      .sort(function (a, b) { return b.score - a.score || a.hour.start - b.hour.start; })
      .slice(0, count);
  }

  /* The civil date whose sunrise-to-sunrise plan contains `now`: before today's sunrise it is still yesterday's night. */
  function currentDayYMD(now, lat, lon, tz) {
    var t = localYMD(now, tz), e = sunEvents(t.y, t.m, t.d, lat, lon);
    return now < e.rise ? shiftDay(t, -1) : t;
  }

  /* Index (0-23) of the hour of a day plan that contains ms, or -1 if ms is outside the plan. */
  function hourIndex(plan, ms) {
    for (var i = 0; i < plan.hours.length; i++) if (plan.hours[i].start <= ms && ms < plan.hours[i].end) return i;
    return -1;
  }

  /* What an hour of `planet` on a day ruled by `ruler` is good for: intents scoring `min` or more (default 3),
     strongest first, in data.js order on ties. Each entry: key, score. */
  function goodFor(planet, ruler, min) {
    var keys = Object.keys(D.intents), lim = min == null ? 3 : min;
    return keys.map(function (k, i) { return { key: k, score: hourScore(planet, ruler, k), i: i }; })
      .filter(function (x) { return x.score >= lim; })
      .sort(function (a, b) { return b.score - a.score || a.i - b.i; })
      .map(function (x) { return { key: x.key, score: x.score }; });
  }

  /* Fade: ease in over the first 10 % of the hour, hold, ease out over the last 15 %. Returns 0.03 .. 1. */
  function smooth(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function fadeAmount(p) { return 0.03 + 0.97 * smooth(0, 0.10, p) * (1 - smooth(0.85, 1, p)); }

  /* 12-hour clock, e.g. "6:40 AM", whatever the device's language settings are. */
  function fmt12(ms, tz) {
    return new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(ms)).replace(/ /g, ' ');
  }

  var api = { sunEvents: sunEvents, localYMD: localYMD, planetaryHour: planetaryHour, upcomingHours: upcomingHours, dayPlan: dayPlan, hourScore: hourScore, ratingOf: ratingOf, bestWindows: bestWindows, currentDayYMD: currentDayYMD, hourIndex: hourIndex, goodFor: goodFor, shiftDay: shiftDay, weekday: weekday, fadeAmount: fadeAmount, fmt12: fmt12 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PH = api;
})(typeof window !== 'undefined' ? window : globalThis);
