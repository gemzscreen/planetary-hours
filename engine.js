/* Planetary Hours - engine: sunrise/sunset, planetary hour lookup, best windows, calendar events, 12-hour time.
   Pure functions, no DOM. Used by app.js in the browser and by test/t_engine.js in Node. */
(function (root) {
  'use strict';
  var RAD = Math.PI / 180, DAY = 86400000;
  var D = (root.PH_DATA) || {};

  /* Sunrise and sunset in UTC milliseconds for the civil date y-m-d at lat / lon (east positive).
     NOAA-style sunrise equation, zenith 90.833 degrees; about 1 minute accuracy.
     tz (optional) makes sure the events are those of that date on the local calendar: where the clock is a day away from
     the longitude (Samoa, Tonga, Kiribati) the plain equation gives the sunrise of the day after.
     In polar day / night it falls back to 12 equal hours around solar noon and sets polar: true. */
  function sunEvents(y, m, d, lat, lon, tz) {
    var jdNoon = Date.UTC(y, m - 1, d, 12) / DAY + 2440587.5;
    var n = Math.round(jdNoon - 2451545.0);
    var Js = n - lon / 360;
    if (tz) {
      var noonDay = localYMD((2451545.0 + Js - 2440587.5) * DAY, tz);
      Js += Math.round((Date.UTC(y, m - 1, d) - Date.UTC(noonDay.y, noonDay.m - 1, noonDay.d)) / DAY);
    }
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
     each split into 12 equal hours. The ruler of the first hour is the ruler of the weekday of that sunrise.
     Reads the same dayPlan() as the Day Guide, so the planet screen and the guide always agree. */
  function planetaryHour(now, lat, lon, tz) {
    var p = dayPlan(currentDayYMD(now, lat, lon, tz), lat, lon, tz), i = hourIndex(p, now);
    if (i < 0) i = now < p.rise ? 0 : 23;
    var h = p.hours[i];
    return { planet: h.planet, ruler: p.ruler, night: h.night, hourNo: i, start: h.start, end: h.end, progress: (now - h.start) / (h.end - h.start), polar: p.polar };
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
  function dayPlan(o, lat, lon, tz) {
    var e = sunEvents(o.y, o.m, o.d, lat, lon, tz), nx = shiftDay(o, 1), n = sunEvents(nx.y, nx.m, nx.d, lat, lon, tz);
    var wd = weekday(o), ruler = D.dayRuler[wd], base = D.chaldean.indexOf(ruler);
    var dl = (e.set - e.rise) / 12, nl = (n.rise - e.set) / 12, hours = [];
    for (var i = 0; i < 24; i++) {
      var night = i >= 12, k = night ? i - 12 : i;
      var st = night ? e.set + k * nl : e.rise + k * dl;
      hours.push({ n: i + 1, planet: D.chaldean[(base + i) % 7], night: night, start: st, end: 0 });
    }
    hours.forEach(function (h, i) { h.end = i < 23 ? hours[i + 1].start : n.rise; });
    return { y: o.y, m: o.m, d: o.d, weekday: wd, ruler: ruler, rise: e.rise, set: e.set, nextRise: n.rise, polar: e.polar || n.polar, hours: hours };
  }

  /* How well an hour of `planet` suits an intent (0..5). Same planet as the day's ruler adds 1 (only if it already helps). */
  function hourScore(planet, ruler, intentKey) {
    var s = D.intents[intentKey].scores[planet] || 0;
    return (planet === ruler && s > 0) ? Math.min(5, s + 1) : s;
  }
  function ratingOf(score) { return score >= 5 ? 'Peak' : score >= 4 ? 'Strong' : score >= 3 ? 'Good' : score >= 2 ? 'Fair' : 'Low'; }

  /* The best hours of a day plan for an intent (score 3 or more), strongest first, earliest first on ties.
     With fromMs, hours that have already ended are left out. With win = {from, to} (working hours), only the part of an hour
     inside the window counts and it must be at least 20 minutes. Each entry: hour, score, start, end (the usable part). */
  var MIN_PART = 20 * 60000;
  function bestWindows(plan, intentKey, count, fromMs, win) {
    return plan.hours
      .map(function (h) {
        return { hour: h, score: hourScore(h.planet, plan.ruler, intentKey), start: win ? Math.max(h.start, win.from) : h.start, end: win ? Math.min(h.end, win.to) : h.end };
      })
      .filter(function (x) { return x.score >= 3 && (!win || x.end - x.start >= MIN_PART) && (!fromMs || x.end > fromMs); })
      .sort(function (a, b) { return b.score - a.score || a.start - b.start; })
      .slice(0, count);
  }

  /* UTC ms of `minutes` after midnight on civil date o in a time zone. */
  function localMs(o, minutes, tz) {
    var want = Date.UTC(o.y, o.m - 1, o.d, 0, minutes), t = want;
    for (var i = 0; i < 2; i++) {
      var g = {};
      new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
        .formatToParts(new Date(t)).forEach(function (x) { g[x.type] = +x.value; });
      t += want - Date.UTC(g.year, g.month - 1, g.day, g.hour, g.minute);
    }
    return t;
  }

  /* ---- calendar events: ev = {title, details, start, end} ---- */
  function icsTime(ms) { return new Date(Math.round(ms / 60000) * 60000).toISOString().replace(/[-:]|\.\d{3}/g, ''); }
  function icsEscape(s) { return String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1'); }
  /* Lines longer than 75 bytes continue on the next line after a space (RFC 5545); never cut inside a character. */
  function icsFold(line) {
    var out = '', size = 0;
    Array.from(line).forEach(function (ch) {
      var c = ch.codePointAt(0), n = c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
      if (size + n > 74) { out += '\r\n '; size = 1; }
      out += ch; size += n;
    });
    return out;
  }
  /* A calendar file with one event or a list of them, each with a reminder 10 minutes before. */
  function icsText(events, stamp) {
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DarkwizLab//Planetary Hours//EN', 'METHOD:PUBLISH'];
    [].concat(events).forEach(function (ev, i) {
      lines.push('BEGIN:VEVENT',
        'UID:' + icsTime(ev.start) + '-' + stamp + '-' + i + '@planetary-hours', 'DTSTAMP:' + icsTime(stamp),
        'DTSTART:' + icsTime(ev.start), 'DTEND:' + icsTime(ev.end),
        'SUMMARY:' + icsEscape(ev.title), 'DESCRIPTION:' + icsEscape(ev.details),
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEscape(ev.title), 'TRIGGER:-PT10M', 'END:VALARM',
        'END:VEVENT');
    });
    return lines.concat('END:VCALENDAR').map(icsFold).join('\r\n') + '\r\n';
  }
  function googleCalendarUrl(ev) {
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(ev.title) +
      '&dates=' + icsTime(ev.start) + '/' + icsTime(ev.end) + '&details=' + encodeURIComponent(ev.details);
  }

  /* The civil date whose sunrise-to-sunrise plan contains `now`: before today's sunrise it is still yesterday's night. */
  function currentDayYMD(now, lat, lon, tz) {
    var t = localYMD(now, tz), nx = shiftDay(t, 1);
    if (now < sunEvents(t.y, t.m, t.d, lat, lon, tz).rise) return shiftDay(t, -1);
    return now >= sunEvents(nx.y, nx.m, nx.d, lat, lon, tz).rise ? nx : t; /* far north in summer the sun can rise before midnight */
  }

  /* Index (0-23) of the hour of a day plan that contains ms, or -1 if ms is outside the plan. */
  /* the 24 hours from now, by their place on the ring: hours that have passed are replaced by the same hour of the next day */
  function ringHours(plan, next, i) {
    return plan.hours.map(function (h, k) { return k < i ? { hour: next.hours[k], ruler: next.ruler, next: true } : { hour: h, ruler: plan.ruler, next: false }; });
  }
  function hourIndex(plan, ms) {
    for (var i = 0; i < plan.hours.length; i++) if (plan.hours[i].start <= ms && ms < plan.hours[i].end) return i;
    return -1;
  }

  /* What an hour of `planet` on a day ruled by `ruler` is good for: intents scoring `min` or more (default 3),
     strongest first; on ties the user's own focus areas, then data.js order. Each entry: key, score. */
  function goodFor(planet, ruler, min) {
    var keys = Object.keys(D.intents), lim = min == null ? 3 : min;
    return keys.map(function (k, i) { return { key: k, score: hourScore(planet, ruler, k), i: i }; })
      .filter(function (x) { return x.score >= lim; })
      .sort(function (a, b) { return b.score - a.score || !!D.intents[b.key].own - !!D.intents[a.key].own || a.i - b.i; })
      .map(function (x) { return { key: x.key, score: x.score }; });
  }

  /* ---- seals and Kabbalah ---- */
  /* The number square of a planet as Agrippa gives it: order 3 for Saturn up to 9 for the Moon. */
  function square(planet) {
    var n = D.chaldean.indexOf(planet) + 3, g = [], i, j, k;
    if (n === 6) return [[6, 32, 3, 34, 35, 1], [7, 11, 27, 28, 8, 30], [19, 14, 16, 15, 23, 24], [18, 20, 22, 21, 17, 13], [25, 29, 10, 9, 26, 12], [36, 5, 33, 4, 2, 31]];
    for (i = 0; i < n; i++) { g.push([]); for (j = 0; j < n; j++) { k = i * n + j + 1; g[i].push(n % 4 ? 0 : (i % 4 === j % 4 || i % 4 + j % 4 === 3 ? n * n + 1 - k : k)); } }
    if (n % 4 === 0) return g.reverse();
    i = (n + 1) / 2; j = (n - 1) / 2;
    for (k = 1; k <= n * n; k++) {
      g[i][j] = k;
      if (g[(i + 1) % n][(j + 1) % n]) i = (i + 2) % n; else { i = (i + 1) % n; j = (j + 1) % n; }
    }
    return g;
  }
  var HEB = 'אבגדהוזחטיכלמנסעפצקרשת', HEB_END = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  /* The numbers a word visits on a square of n x n. Hebrew letters keep their value (alef 1 .. tav 400), with zeros dropped until it fits;
     Latin letters count A=1 .. I=9, J=1 .. R=9, S=1 .. Z=8, accents ignored. The same number twice in a row counts once. */
  function wordNumbers(word, n) {
    var out = [];
    String(word || '').normalize('NFD').toUpperCase().split('').forEach(function (ch) {
      var i = HEB.indexOf(HEB_END[ch] || ch), v = 0;
      if (i >= 0) { v = i < 9 ? i + 1 : i < 18 ? (i - 8) * 10 : (i - 17) * 100; while (v > n * n) v /= 10; }
      else if (ch >= 'A' && ch <= 'Z') v = (ch.charCodeAt(0) - 65) % 9 + 1;
      if (v && v !== out[out.length - 1]) out.push(v);
    });
    return out;
  }
  /* The Sun's place in the zodiac in degrees (0 = first point of Aries), good to about 0.02 degrees. */
  function sunLongitude(ms) {
    var d = ms / 86400000 + 2440587.5 - 2451545, r = Math.PI / 180, g = (357.529 + 0.98560028 * d) * r;
    var l = 280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g);
    return (l % 360 + 360) % 360;
  }
  /* The next hour of a planet that has not ended; ownDay = only on the day the planet rules. */
  function nextPlanetHour(planet, now, lat, lon, tz, ownDay) {
    var o = currentDayYMD(now, lat, lon, tz);
    for (var k = 0; k < 9; k++) {
      var p = dayPlan(shiftDay(o, k), lat, lon, tz);
      if (ownDay && p.ruler !== planet) continue;
      for (var i = 0; i < 24; i++) if (p.hours[i].planet === planet && p.hours[i].end > now) return p.hours[i];
    }
    return null;
  }

  /* 12-hour clock, e.g. "6:40 AM", whatever the device's language settings are. */
  function fmt12(ms, tz) {
    return new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(ms)).replace(/ /g, ' ');
  }

  var api = { sunEvents: sunEvents, localYMD: localYMD, planetaryHour: planetaryHour, upcomingHours: upcomingHours, dayPlan: dayPlan, hourScore: hourScore, ratingOf: ratingOf, bestWindows: bestWindows, currentDayYMD: currentDayYMD, hourIndex: hourIndex, ringHours: ringHours, goodFor: goodFor, shiftDay: shiftDay, weekday: weekday, localMs: localMs, icsText: icsText, googleCalendarUrl: googleCalendarUrl, fmt12: fmt12,
    square: square, wordNumbers: wordNumbers, sunLongitude: sunLongitude, nextPlanetHour: nextPlanetHour };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PH = api;
})(typeof window !== 'undefined' ? window : globalThis);
