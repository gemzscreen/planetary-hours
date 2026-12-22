// Engine tests: node test/t_engine.js
global.window = {};
require('../data.js');
const D = window.PH_DATA;
const { sunEvents, planetaryHour, upcomingHours, dayPlan, hourScore, ratingOf, bestWindows, currentDayYMD, hourIndex, goodFor, shiftDay, weekday, fadeAmount, fmt12, localYMD } = require('../engine.js');
let fail = 0, n = 0;
const ok = (name, cond, detail) => { n++; if (!cond) { fail++; console.error(`FAIL ${name}${detail ? '\n   ' + detail : ''}`); } };
const eq = (name, got, want) => ok(name, got === want, `got: ${got}\n   want: ${want}`);
const near = (name, got, want, tol) => ok(name, Math.abs(got - want) <= tol, `got: ${got}\n   want: ${want} +/- ${tol}`);
const hms = (s) => { const [h, m, x] = s.split(':').map(Number); return h * 3600 + m * 60 + (x || 0); };
const secOfDay = (ms, tz) => hms(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(new Date(ms)));
const iso = (s) => Date.parse(s);

// 1. Sunrise / sunset on 2 Dec 2026 against an independent library (astral), tolerance 2 minutes
[['Iligan', 8.228, 124.2452, 'Asia/Manila', '05:42:05', '17:22:26'],
 ['Brunei', 4.9031, 114.9398, 'Asia/Brunei', '06:13:55', '18:05:05'],
 ['London', 51.5072, -0.1276, 'Europe/London', '07:45:28', '15:54:01'],
 ['New York', 40.7128, -74.006, 'America/New_York', '07:02:01', '16:28:45'],
 ['Sydney', -33.8688, 151.2093, 'Australia/Sydney', '05:37:27', '19:51:38']
].forEach(([nm, la, lo, tz, rise, set]) => {
  const e = sunEvents(2026, 12, 2, la, lo);
  near(nm + ' sunrise', secOfDay(e.rise, tz), hms(rise), 120);
  near(nm + ' sunset', secOfDay(e.set, tz), hms(set), 120);
});

// 2. Wednesday 2 Dec 2026, Iligan: first hour Mercury, then Moon, Saturn, Jupiter, Mars, Sun, Venus (Chaldean order)
const IL = [8.228, 124.2452, 'Asia/Manila'];
const hourAt = (s) => planetaryHour(iso(s), ...IL);
const wed = ['2026-12-02T06:00:00+08:00', '2026-12-02T07:10:00+08:00', '2026-12-02T08:05:00+08:00', '2026-12-02T09:05:00+08:00',
  '2026-12-02T10:05:00+08:00', '2026-12-02T11:00:00+08:00', '2026-12-02T12:00:00+08:00'].map(s => hourAt(s).planet);
eq('Wednesday day hours', wed.join(','), 'Mercury,Moon,Saturn,Jupiter,Mars,Sun,Venus');
eq('first night hour of Wednesday is Sun', hourAt('2026-12-02T17:40:00+08:00').planet, 'Sun');
eq('night flag', hourAt('2026-12-02T17:40:00+08:00').night, true);
eq('before sunrise belongs to Tuesday night', hourAt('2026-12-02T03:00:00+08:00').ruler, 'Mars');
eq('Sunday ruler is Sun', hourAt('2026-12-06T05:50:00+08:00').planet, 'Sun');

// 3. Over 10 days in four places: hours are contiguous, 24 per day-night, always the next planet in Chaldean order
[IL, [51.5072, -0.1276, 'Europe/London'], [-33.8688, 151.2093, 'Australia/Sydney'], [40.7128, -74.006, 'America/New_York']].forEach(([la, lo, tz]) => {
  let prev = null, count = 0;
  for (let t = iso('2026-12-01T00:00:00Z'); t < iso('2026-12-11T00:00:00Z'); t += 60000) {
    const h = planetaryHour(t, la, lo, tz);
    if (prev && h.start !== prev.start) {
      count++;
      const want = D.chaldean[(D.chaldean.indexOf(prev.planet) + 1) % 7];
      if (h.planet !== want) { ok(`${tz} order at ${new Date(t).toISOString()}`, false, `${prev.planet} -> ${h.planet}, want ${want}`); break; }
      if (Math.abs(h.start - prev.end) > 2000) { ok(`${tz} gap at ${new Date(t).toISOString()}`, false, `end ${prev.end} start ${h.start}`); break; }
    }
    prev = h;
  }
  ok(`${tz} hour count over 10 days is about 240`, count >= 236 && count <= 242, 'count ' + count);
});

// 4. Day hours are longer than night hours in summer in the north; equal-ish at the equator
const sum = planetaryHour(iso('2026-06-21T12:00:00+01:00'), 51.5072, -0.1276, 'Europe/London');
const win = planetaryHour(iso('2026-12-21T12:00:00+00:00'), 51.5072, -0.1276, 'Europe/London');
ok('London summer day hour > 70 min', (sum.end - sum.start) / 60000 > 70);
ok('London winter day hour < 45 min', (win.end - win.start) / 60000 < 45);

// 5. Polar night and polar day fall back to a usable 12 + 12 split and never throw
const polarN = planetaryHour(iso('2026-12-21T12:00:00Z'), 69.65, 18.96, 'Europe/Oslo');
ok('Tromso Dec flagged polar', polarN.polar === true);
ok('polar hour has a planet', D.chaldean.includes(polarN.planet));
ok('polar progress in range', polarN.progress >= 0 && polarN.progress <= 1);

// 6. Fade curve: ~dark at the edges, 1 in the middle, smooth
near('fade at 0', fadeAmount(0), 0.03, 1e-9);
near('fade at 0.5', fadeAmount(0.5), 1, 1e-9);
near('fade at 1', fadeAmount(1), 0.03, 1e-9);
ok('fade rises through the first 10 %', fadeAmount(0.02) < fadeAmount(0.05) && fadeAmount(0.05) < fadeAmount(0.1));
ok('fade holds in the middle', fadeAmount(0.2) === 1 && fadeAmount(0.8) === 1);
ok('fade falls through the last 15 %', fadeAmount(0.9) > fadeAmount(0.95) && fadeAmount(0.95) > fadeAmount(0.99));
let mono = true; for (let p = 0.85; p < 1; p += 0.01) if (fadeAmount(p + 0.01) > fadeAmount(p)) mono = false;
ok('fade-out never goes back up', mono);

// 7. 12-hour display, whatever the device language
eq('12h morning', fmt12(iso('2026-12-02T06:40:00+08:00'), 'Asia/Manila'), '6:40 AM');
eq('12h afternoon', fmt12(iso('2026-12-02T17:22:00+08:00'), 'Asia/Manila'), '5:22 PM');
eq('12h noon', fmt12(iso('2026-12-02T12:00:00+08:00'), 'Asia/Manila'), '12:00 PM');
eq('12h midnight', fmt12(iso('2026-12-02T00:05:00+08:00'), 'Asia/Manila'), '12:05 AM');
ok('no 24-hour leftovers', !/1[3-9]:|2[0-3]:/.test(fmt12(iso('2026-12-02T20:30:00+08:00'), 'Asia/Manila')));

// 8. Civil date follows the time zone
const d = localYMD(iso('2026-12-02T20:00:00Z'), 'Asia/Manila');
eq('Manila is already 3 Dec', `${d.y}-${d.m}-${d.d}`, '2026-12-3');

// 8b. Upcoming hours: start where the current hour ends, contiguous, next planet in Chaldean order, across sunset and midnight
[['2026-12-02T10:05:00+08:00', IL], ['2026-12-02T16:30:00+08:00', IL], ['2026-12-02T23:40:00+08:00', IL],
 ['2026-12-02T05:00:00+08:00', IL], ['2026-12-02T12:00:00Z', [51.5072, -0.1276, 'Europe/London']]].forEach(([s, loc]) => {
  const now = iso(s), cur = planetaryHour(now, ...loc), up = upcomingHours(now, ...loc, 5);
  eq(`upcoming count at ${s}`, up.length, 5);
  ok(`upcoming[0] starts when the current hour ends (${s})`, Math.abs(up[0].start - cur.end) < 2000, `${up[0].start} vs ${cur.end}`);
  let prev = cur, good = true;
  up.forEach(u => {
    if (u.planet !== D.chaldean[(D.chaldean.indexOf(prev.planet) + 1) % 7] || Math.abs(u.start - prev.end) > 2000) good = false;
    prev = u;
  });
  ok(`upcoming order and contiguity (${s})`, good);
});
eq('upcoming after Mercury hour 1 is Moon then Saturn', upcomingHours(iso('2026-12-02T06:00:00+08:00'), ...IL, 2).map(u => u.planet).join(','), 'Moon,Saturn');

// 8c. Day plan: 24 contiguous hours, Chaldean order, agrees with planetaryHour(), ends at the next sunrise
[[{ y: 2026, m: 12, d: 2 }, IL], [{ y: 2026, m: 12, d: 5 }, IL], [{ y: 2026, m: 6, d: 21 }, [51.5072, -0.1276, 'Europe/London']], [{ y: 2026, m: 12, d: 6 }, [-33.8688, 151.2093, 'Australia/Sydney']]].forEach(([o, loc]) => {
  const p = dayPlan(o, loc[0], loc[1]), tag = `${o.y}-${o.m}-${o.d} ${loc[2]}`;
  eq(`dayPlan 24 hours ${tag}`, p.hours.length, 24);
  eq(`dayPlan day ruler ${tag}`, p.ruler, D.dayRuler[weekday(o)]);
  eq(`dayPlan first hour is the ruler ${tag}`, p.hours[0].planet, p.ruler);
  let good = true;
  p.hours.forEach((h, i) => {
    if (i && (Math.abs(h.start - p.hours[i - 1].end) > 1 || h.planet !== D.chaldean[(D.chaldean.indexOf(p.hours[i - 1].planet) + 1) % 7])) good = false;
    const mid = (h.start + h.end) / 2, ph = planetaryHour(mid, loc[0], loc[1], loc[2]);
    if (ph.planet !== h.planet || ph.night !== h.night) good = false;
  });
  ok(`dayPlan contiguous, ordered and matches planetaryHour ${tag}`, good);
  near(`dayPlan first hour starts at sunrise ${tag}`, p.hours[0].start, p.rise, 1);
  near(`dayPlan 12th day hour ends at sunset ${tag}`, p.hours[11].end, p.set, 1);
  near(`dayPlan last hour ends at the next sunrise ${tag}`, p.hours[23].end, p.nextRise, 1);
});
const w2 = dayPlan({ y: 2026, m: 12, d: 2 }, IL[0], IL[1]);
eq('Wed 2 Dec hours 1-7', w2.hours.slice(0, 7).map(h => h.planet).join(','), 'Mercury,Moon,Saturn,Jupiter,Mars,Sun,Venus');
eq('Wed 2 Dec night starts with Sun', w2.hours[12].planet, 'Sun');
eq('shiftDay over month end', JSON.stringify(shiftDay({ y: 2026, m: 12, d: 31 }, 1)), JSON.stringify({ y: 2027, m: 1, d: 1 }));

// 8d. Scoring and best windows
eq('Mercury hour on Mercury day is Peak for documents', ratingOf(hourScore('Mercury', 'Mercury', 'docs')), 'Peak');
eq('Mercury hour on another day is Strong for documents', ratingOf(hourScore('Mercury', 'Sun', 'docs')), 'Strong');
eq('Moon hour on Moon day gets no bonus for leadership (base 0)', hourScore('Moon', 'Moon', 'work'), 0);
eq('Mars is Low for rest', ratingOf(hourScore('Mars', 'Sun', 'rest')), 'Low');
Object.keys(D.intents).forEach(k => ok('intent ' + k + ' scores all 7 planets', D.chaldean.every(pl => typeof D.intents[k].scores[pl] === 'number')));
D.chaldean.forEach(pl => ok('guide for ' + pl, D.guide[pl].doText && D.guide[pl].avoid && D.dayTheme[pl]));
const bw = bestWindows(w2, 'docs', 3);
ok('best windows: at most 3, all score >= 3, strongest first', bw.length <= 3 && bw.length > 0 && bw.every(x => x.score >= 3) && bw.every((x, i) => !i || bw[i - 1].score >= x.score));
eq('best window for documents on Wednesday is a Mercury hour', bw[0].hour.planet, 'Mercury');
const late = bestWindows(w2, 'docs', 10, w2.hours[11].end);
ok('best windows skip hours already ended', late.every(x => x.hour.end > w2.hours[11].end));

// 8e. Day Guide helpers
eq('before sunrise the guide day is yesterday', JSON.stringify(currentDayYMD(iso('2026-12-03T03:00:00+08:00'), ...IL)), JSON.stringify({ y: 2026, m: 12, d: 2 }));
eq('after sunrise the guide day is today', JSON.stringify(currentDayYMD(iso('2026-12-03T09:00:00+08:00'), ...IL)), JSON.stringify({ y: 2026, m: 12, d: 3 }));
eq('late evening is still today', JSON.stringify(currentDayYMD(iso('2026-12-03T23:30:00+08:00'), ...IL)), JSON.stringify({ y: 2026, m: 12, d: 3 }));
['2026-12-02T03:00:00+08:00', '2026-12-02T10:00:00+08:00', '2026-12-02T21:00:00+08:00', '2026-12-05T05:41:00+08:00'].forEach(s => {
  const t = iso(s), p = dayPlan(currentDayYMD(t, ...IL), IL[0], IL[1]), i = hourIndex(p, t), ph = planetaryHour(t, ...IL);
  ok('hourIndex finds the hour at ' + s, i >= 0 && p.hours[i].planet === ph.planet && Math.abs(p.hours[i].start - ph.start) < 2);
});
eq('hourIndex outside the plan', hourIndex(w2, w2.hours[0].start - 1), -1);
const gfM = goodFor('Mercury', 'Mercury');
eq('Mercury hour on Mercury day is good for documents then study, both Peak', gfM.slice(0, 2).map(x => x.key + x.score).join(','), 'docs5,study5');
eq('Mars hour is good for hard work only', goodFor('Mars', 'Sun').map(x => x.key).join(','), 'hard');
D.chaldean.forEach(pl => ok('every planet is good for something: ' + pl, goodFor(pl, 'Sun').length > 0));
eq('goodFor with min 5 on a non-ruler day is empty', goodFor('Venus', 'Sun', 5).length, 0);
Object.keys(D.intents).forEach(k => ok('intent ' + k + ' has a short label', !!D.intents[k].short));

// 8f. Places whose clock is a day away from their longitude: the right weekday, and now is inside the hour
[['Apia', -13.83, -171.77, 'Pacific/Apia', '2026-12-22T09:00:00+13:00'], ['Tongatapu', -21.14, -175.2, 'Pacific/Tongatapu', '2026-12-22T09:00:00+13:00'], ['Kiritimati', 1.87, -157.4, 'Pacific/Kiritimati', '2026-12-22T09:00:00+14:00']].forEach(([nm, la, lo, tz, s]) => {
  const h = planetaryHour(iso(s), la, lo, tz);
  eq(nm + ' on a Tuesday is ruled by Mars', h.ruler, 'Mars');
  ok(nm + ' now is inside the hour', h.progress >= 0 && h.progress <= 1 && !h.night, 'progress ' + h.progress);
});

// 8g. Far north in June the sun sets after midnight: the planet screen and the Day Guide agree, every 5 minutes for 8 weeks
{
  const RE = [64.15, -21.94, 'Atlantic/Reykjavik']; let bad = 0;
  for (let t = iso('2027-05-25T00:00:00Z'); t < iso('2027-07-20T00:00:00Z'); t += 300000) {
    const h = planetaryHour(t, ...RE);
    if (!(h.start <= t && t < h.end)) bad++;
  }
  eq('Reykjavik summer: now is always inside the hour shown', bad, 0);
}

// 9. Every planet has a colour, a trait line and a symbol
D.chaldean.forEach(p => ok('data for ' + p, D.planets[p] && D.planets[p].color && D.planets[p].trait && D.glyphs[p]));
eq('7 planets', D.chaldean.length, 7);

console.log(fail ? `${fail} of ${n} checks FAILED` : `All ${n} checks passed`);
process.exit(fail ? 1 : 0);
