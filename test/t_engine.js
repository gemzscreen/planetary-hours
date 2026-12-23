// Engine tests: node test/t_engine.js
global.window = {};
require('../data.js');
const D = window.PH_DATA;
const { sunEvents, planetaryHour, upcomingHours, dayPlan, hourScore, ratingOf, bestWindows, currentDayYMD, hourIndex, goodFor, shiftDay, weekday, localMs, icsText, googleCalendarUrl, fmt12, localYMD } = require('../engine.js');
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

// 8h. Working hours: local clock times, and best hours clipped to the window
eq('7 AM in Brunei', localMs({ y: 2026, m: 12, d: 22 }, 420, 'Asia/Brunei'), iso('2026-12-22T07:00:00+08:00'));
eq('7 AM in London in summer', localMs({ y: 2027, m: 6, d: 21 }, 420, 'Europe/London'), iso('2027-06-21T07:00:00+01:00'));
eq('7 AM in New York on the day the clocks change', localMs({ y: 2027, m: 3, d: 14 }, 420, 'America/New_York'), iso('2027-03-14T07:00:00-04:00'));
eq('midnight', localMs({ y: 2027, m: 1, d: 1 }, 0, 'Asia/Brunei'), iso('2027-01-01T00:00:00+08:00'));
{
  const BR = [4.9031, 114.9398, 'Asia/Brunei']; let bad = 0, none = 0;
  for (let d = 0; d < 28; d++) {
    const o = shiftDay({ y: 2026, m: 12, d: 22 }, d), p = dayPlan(o, ...BR), win = { from: localMs(o, 420, BR[2]), to: localMs(o, 1020, BR[2]) };
    Object.keys(D.intents).forEach(k => {
      const all = bestWindows(p, k, 24, 0, win);
      if (!all.length) none++;
      all.forEach(x => { if (x.start < win.from || x.end > win.to || x.end - x.start < 20 * 60000) bad++; });
    });
  }
  eq('working hours: every suggestion is inside 7 AM to 5 PM', bad, 0);
  eq('working hours: every focus has a good hour every day', none, 0);
}

// 8i. Calendar events
{
  const ev = { title: 'Submit tender, T29; final', details: 'Mercury hour (Peak)\nBandar Seri Begawan — ' + 'é'.repeat(80), start: iso('2026-12-22T16:15:20+08:00'), end: iso('2026-12-22T17:14:00+08:00') };
  const ics = icsText(ev, iso('2026-12-22T06:00:00Z')), lines = ics.split('\r\n');
  ok('ics start and end in UTC', ics.includes('DTSTART:20261222T081500Z') && ics.includes('DTEND:20261222T091400Z'));
  ok('ics escapes commas and semicolons', ics.includes('SUMMARY:Submit tender\\, T29\\; final'));
  ok('ics has a reminder', ics.includes('TRIGGER:-PT10M'));
  ok('ics lines are at most 75 bytes', lines.every(l => Buffer.byteLength(l) <= 75));
  ok('ics has no bare line breaks', !/[^\r]\n/.test(ics));
  ok('ics unfolds back to the full text', ics.replace(/\r\n /g, '').includes('é'.repeat(80)));
  const u = new URL(googleCalendarUrl(ev));
  eq('Google Calendar title', u.searchParams.get('text'), ev.title);
  eq('Google Calendar dates', u.searchParams.get('dates'), '20261222T081500Z/20261222T091400Z');
}

// 8i2. A whole plan in one calendar file
{
  const e = { title: 'Money', details: 'x', start: iso('2026-12-23T01:00:00Z'), end: iso('2026-12-23T02:00:00Z') };
  const many = icsText([e, e, { ...e, start: e.start + 864e5, end: e.end + 864e5 }], 0);
  eq('three events', (many.match(/BEGIN:VEVENT/g) || []).length, 3);
  eq('one calendar', (many.match(/BEGIN:VCALENDAR/g) || []).length, 1);
  eq('every event has its own id', new Set(many.match(/UID:.*/g)).size, 3);
}

// 8i3. Backup files
{
  const B = require('../backup.js');
  const store = { 'ph-tasks': JSON.stringify([{ id: 'a', text: 'Tuntutan 13 – é ✓', kind: 'docs', date: '2026-12-22', done: false }]), 'ph-loc': JSON.stringify({ name: 'Tutong, BN', lat: 4.8, lon: 114.65, tz: 'Asia/Brunei' }), 'ph-hours': 'all', other: 'private' };
  const text = B.make(k => k in store ? store[k] : null, '1.5.0', 0), r = B.read(text);
  ok('backup reads back', !r.error && r.tasks === 1 && r.place === 'Tutong, BN' && r.data['ph-tasks'] === store['ph-tasks'], JSON.stringify(r));
  ok('backup holds only the app\'s own values', !text.includes('private'));
  eq('move link keeps every character', B.unpack(B.pack(text)), text);
  ok('move link is URL-safe', /^[\w-]+$/.test(B.pack(text)));
  const change = d => B.read(JSON.stringify({ app: 'planetary-hours', format: 1, data: d }));
  ok('refused: other files', ['', 'x', '{}', '[]', 'null', '{"app":"other","format":1,"data":{}}'].every(s => B.read(s).error));
  ok('refused: damaged tasks', change({ 'ph-tasks': '{"a":1}' }).error && change({ 'ph-tasks': '[{"text":5}]' }).error);
  ok('refused: impossible location or zone', change({ 'ph-loc': '{"lat":95,"lon":1,"tz":"Asia/Brunei"}' }).error && change({ 'ph-loc': '{"lat":5,"lon":1,"tz":"Nowhere/X"}' }).error);
  ok('unknown keys are dropped', !('evil' in change({ evil: '1' }).data));
}

// 8j. The user's own focus areas come first on ties
D.intents['own-x'] = { label: 'Site inspection', short: 'Site inspection', own: true, scores: { Mars: 4, Saturn: 3, Sun: 1, Moon: 1, Mercury: 1, Jupiter: 1, Venus: 1 } };
eq('own focus leads its planet', goodFor('Mars', 'Sun').map(x => x.key).join(','), 'own-x,hard');
delete D.intents['own-x'];

// 8k. Seals and Kabbalah
{
  const PHX = require('../engine.js'); global.window = global.window || {}; require('../lore.js'); const L = global.window.PH_LORE;
  const known = { Saturn: '4 9 2 3 5 7 8 1 6', Jupiter: '4 14 15 1 9 7 6 12 5 11 10 8 16 2 3 13' };
  D.chaldean.forEach((p, i) => {
    const g = PHX.square(p), n = i + 3, sum = n * (n * n + 1) / 2, add = a => a.reduce((x, y) => x + y, 0), all = g.flat();
    ok(p + ' square is magic', g.length === n && new Set(all).size === n * n && Math.max(...all) === n * n && g.every(r => add(r) === sum) && g.every((_, j) => add(g.map(r => r[j])) === sum) && add(g.map((r, j) => r[j])) === sum && add(g.map((r, j) => r[n - 1 - j])) === sum);
    if (known[p]) eq(p + ' square as printed', all.join(' '), known[p]);
    ok(p + ' has a seal, names, a sphere and pentacles', L.seals[p] && L.names[p] && L.metals[p] && L.tree.some(t => t[4] === p) && L.pentacles[p].every(x => x[0] && x[2]));
    L.pentacles[p].forEach((x, k) => { const f = require('path').join(__dirname, '../seals', p.toLowerCase() + '-' + (k + 1) + '.webp'), key = p + '-' + (k + 1); if (require('fs').existsSync(f) === !!L.noPicture[key]) ok('picture for ' + key, false); });
    ['good', 'spirit'].forEach(k => ok(p + ' ' + k + ' can be traced', PHX.wordNumbers(L.names[p][k][1], n).every(v => Number.isInteger(v) && v >= 1 && v <= n * n)));
  });
  D.chaldean.forEach(p => (L.talismans[p] || []).forEach(x => ok('picture for ' + x[0], require('fs').existsSync(require('path').join(__dirname, '../seals', x[0] + '.webp')))));
  eq('44 pentacles', D.chaldean.reduce((a, p) => a + L.pentacles[p].length, 0), 44);
  eq('Agiel on the square of Saturn', PHX.wordNumbers('אגיאל', 3).join(' '), '1 3 1 3');
  eq('own word', PHX.wordNumbers('Éva 9 !', 3).join(' '), '5 4 1');
  // the 72 Names, from the letters of Exodus 14:19-21 (the middle verse is read backwards)
  const end = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' }, V = ['ויסע מלאך האלהים ההלך לפני מחנה ישראל וילך מאחריהם ויסע עמוד הענן מפניהם ויעמד מאחריהם', 'ויבא בין מחנה מצרים ובין מחנה ישראל ויהי הענן והחשך ויאר את הלילה ולא קרב זה אל זה כל הלילה', 'ויט משה את ידו על הים ויולך יהוה את הים ברוח קדים עזה כל הלילה וישם את הים לחרבה ויבקעו המים'].map(v => [...v.replace(/ /g, '')].map(x => end[x] || x));
  eq('72 letters in each verse', V.map(v => v.length).join(), '72,72,72');
  eq('72 Names match Exodus', L.names72.filter((x, i) => x[0] === V[0][i] + V[1][71 - i] + V[2][i]).length, 72);
  // equinoxes and solstice of 2026/27 (UTC)
  [['2026-03-20T14:46Z', 0], ['2026-06-21T08:25Z', 90], ['2026-12-21T20:50Z', 270], ['2027-03-20T20:25Z', 0]].forEach(([d, want]) => { const x = PHX.sunLongitude(Date.parse(d)), e = Math.abs((x - want + 540) % 360 - 180); ok('Sun at ' + want + ' on ' + d, e < 0.03, x); });
  const h = PHX.nextPlanetHour('Venus', Date.parse('2026-12-22T06:30:00Z'), 4.9031, 114.9398, 'Asia/Brunei', true);
  eq('next day and hour of Venus is Friday at sunrise', new Date(h.start + 8 * 36e5).getUTCDay() + ' ' + h.n, '5 1');
}

// The ring: after the last hour of Wednesday comes the first hour of Thursday (Jupiter), not Wednesday's own first hour (Mercury)
{
  const X = require('../engine.js'), at = [4.9031, 114.9398, 'Asia/Brunei'], wed = X.dayPlan({ y: 2026, m: 12, d: 23 }, ...at), thu = X.dayPlan({ y: 2026, m: 12, d: 24 }, ...at);
  const i = X.hourIndex(wed, Date.parse('2026-12-23T21:27:00Z')), r = X.ringHours(wed, thu, i);
  eq('5:27 am Thursday is still the last hour of Wednesday', i + ' ' + wed.hours[i].planet, '23 Saturn');
  eq('next on the ring', r[0].hour.planet + ' ' + X.fmt12(r[0].hour.start, at[2]).toLowerCase() + ' ' + r[0].ruler + ' ' + r[0].next, 'Jupiter 6:24 am Jupiter true');
  const noon = X.ringHours(wed, thu, 6).map((x, k) => ({ ...x, k })), order = noon.slice(6).concat(noon.slice(0, 6));
  ok('the ring runs on without a gap', order.every((x, k) => !k || Math.abs(x.hour.start - order[k - 1].hour.end) < 1000));
  ok('the ring keeps the order of the planets', order.every((x, k) => !k || D.chaldean.indexOf(x.hour.planet) === (D.chaldean.indexOf(order[k - 1].hour.planet) + 1) % 7));
}

// 9. Every planet has a colour, a trait line and a symbol
D.chaldean.forEach(p => ok('data for ' + p, D.planets[p] && D.planets[p].color && D.planets[p].trait && D.glyphs[p]));
eq('7 planets', D.chaldean.length, 7);

console.log(fail ? `${fail} of ${n} checks FAILED` : `All ${n} checks passed`);
process.exit(fail ? 1 : 0);
