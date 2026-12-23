/* Planetary Hours - the screens: Now (24-hour ring and cards), Today (tasks and timeline), Settings, the tab bar and the in-app alerts.
   Uses engine.js for the hours and scoring, data.js for the guidance, app.js (PH_APP) for the location and clock,
   prefs.js (PH_PREFS) for working hours, focus areas and calendar, plan.js (PH_PLAN) for the Plan tab, seals.js (PH_SEALS) for the Seals tab.
   Everything is saved on the device only (localStorage). */
(function () {
  'use strict';
  var D = window.PH_DATA, PH = window.PH, APP = window.PH_APP, PREFS = window.PH_PREFS;
  var $ = function (id) { return document.getElementById(id); };
  var get = PREFS.get, put = PREFS.put;

  var filter = get('ph-gfocus', 'all'); if (filter !== 'all' && !D.intents[filter]) filter = 'all';

  /* ---- helpers ---- */
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var key = function (o) { return o.y + '-' + pad(o.m) + '-' + pad(o.d); };
  function label(o, opt) { return new Intl.DateTimeFormat('en-US', Object.assign({ timeZone: 'UTC' }, opt)).format(new Date(Date.UTC(o.y, o.m - 1, o.d))); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function svg(tag, attrs, text) {
    var e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }
  function glyph(planet, cls) {
    var s = svg('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' });
    if (cls) { s.setAttribute('class', cls); s.style.color = D.planets[planet].color; }
    s.innerHTML = D.glyphs[planet];
    return s;
  }
  function fmt(ms) { return PH.fmt12(ms, APP.getLoc().tz); }
  function span(a, b) { return fmt(a) + ' to ' + fmt(b); }
  function dur(ms) {
    var m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60);
    return h ? h + ' h ' + pad(m % 60) + ' min' : m + ' min';
  }
  function setText(e, t) { if (e && e.textContent !== t) e.textContent = t; }
  function goodNames(planet, ruler) { return PH.goodFor(planet, ruler, 3).slice(0, 3).map(function (x) { return D.intents[x.key].short; }); }
  function good(planet, ruler) {
    return PH.goodFor(planet, ruler, 3).slice(0, 3).map(function (x) { return D.intents[x.key].short + (x.score >= 5 ? ' (Peak)' : ''); }).join(', ');
  }
  function peaks(planet, ruler) { return PH.goodFor(planet, ruler, 5).map(function (x) { return D.intents[x.key].short; }); }

  /* The day (sunrise to sunrise) that contains now, and the index of the current hour in it. */
  function current() {
    var loc = APP.getLoc(), now = APP.nowMs();
    var o = PH.currentDayYMD(now, loc.lat, loc.lon, loc.tz), plan = PH.dayPlan(o, loc.lat, loc.lon, loc.tz), i = PH.hourIndex(plan, now);
    return { o: o, plan: plan, i: i < 0 ? (now < plan.rise ? 0 : 23) : i, now: now };
  }
  function tomorrow(c) { var loc = APP.getLoc(); return PH.dayPlan(PH.shiftDay(c.o, 1), loc.lat, loc.lon, loc.tz); }

  /* ---- My tasks: [{id, text, kind, date, done}] ---- */
  var tasks = [];
  try { tasks = JSON.parse(get('ph-tasks', '[]')); } catch (e) {}
  tasks = Array.isArray(tasks) ? tasks.filter(function (t) { return t && t.text && t.date; }) : [];
  tasks.forEach(function (t) { if (!D.intents[t.kind]) t.kind = 'docs'; });
  function saveTasks() { put('ph-tasks', JSON.stringify(tasks)); }
  function openTasks(c) { return tasks.filter(function (t) { return !t.done && t.date === key(c.o); }); }
  /* Unfinished tasks from earlier days carry over to today; finished ones from earlier days are cleared.
     Tasks are only ever made for today, so one dated later (the old fade preview, or a move to a time zone further west) comes back to today. */
  function rollTasks(today) {
    var changed = false;
    tasks = tasks.filter(function (t) {
      if (t.date === today) return true;
      changed = true;
      if (t.date > today) { t.date = today; delete t.carried; return true; }
      if (t.done) return false;
      t.date = today; t.carried = true; return true;
    });
    if (changed) saveTasks();
  }
  /* Best time still ahead (or running now) for a task's kind today, inside working hours when those are chosen; if none, the best of tomorrow. */
  function taskSlot(t, c) {
    var b = PH.bestWindows(c.plan, t.kind, 1, c.now, PREFS.windowFor(c.o, t.kind))[0];
    if (b) return { hour: b.hour, score: b.score, start: b.start, end: b.end, today: true };
    var b2 = PH.bestWindows(tomorrow(c), t.kind, 1, 0, PREFS.windowFor(PH.shiftDay(c.o, 1), t.kind))[0];
    return b2 ? { hour: b2.hour, score: b2.score, start: b2.start, end: b2.end, today: false } : null;
  }
  function running(s, c) { return s.start <= c.now && c.now < s.end; }

  /* ---- Now: the ring. Sunrise on the left, the day over the top, the night underneath. ---- */
  var CX = 195, CY = 188, R = 150, sel = -1, selTimer = null, ringEls = {};
  function angle(p, ms) { return Math.PI + (ms - p.rise) / (p.nextRise - p.rise) * 2 * Math.PI; }
  function point(r, a) { return (CX + r * Math.cos(a)).toFixed(2) + ' ' + (CY + r * Math.sin(a)).toFixed(2); }
  function arc(p, h, gap) {
    var a = angle(p, h.start) + gap, b = angle(p, h.end) - gap;
    return 'M' + point(R, a) + 'A' + R + ' ' + R + ' 0 0 1 ' + point(R, b);
  }
  function renderRing(c) {
    var p = c.plan, s = $('ring'), ring = PH.ringHours(p, tomorrow(c), c.i), pick = ring[sel < 0 ? c.i : sel], h = pick.hour; s.innerHTML = '';
    s.setAttribute('aria-label', 'The next 24 planetary hours. Now: ' + p.hours[c.i].planet + ', until ' + fmt(p.hours[c.i].end) + '. The Today tab lists every hour.');
    /* each hour is drawn at its place in today's circle; the next day's hours are fainter */
    p.hours.forEach(function (x, i) {
      var r = ring[i], big = r === pick;
      s.appendChild(svg('path', { d: arc(p, x, 0.016), fill: 'none', stroke: D.planets[r.hour.planet].color, 'stroke-width': big ? 20 : 11, opacity: big ? 1 : r.next ? 0.45 : 0.85 }));
      if (peaks(r.hour.planet, r.ruler).length) {
        var m = point(R + 19, angle(p, (x.start + x.end) / 2)).split(' ');
        s.appendChild(svg('circle', { cx: m[0], cy: m[1], r: 3.5, fill: '#ffb627', opacity: r.next ? 0.6 : 1 }));
      }
    });
    ringEls.hand = svg('path', { stroke: '#fff', 'stroke-width': 2.5, 'stroke-linecap': 'round' }); s.appendChild(ringEls.hand);
    var sym = glyph(h.planet, 'sym');
    [['x', 152], ['y', 100], ['width', 86], ['height', 86]].forEach(function (a) { sym.setAttribute(a[0], a[1]); });
    s.appendChild(sym);
    s.appendChild(svg('text', { x: CX, y: 232, 'class': 'rn' }, h.planet));
    ringEls.left = svg('text', { x: CX, y: 258, 'class': 'rl' }, sel < 0 ? '' : span(h.start, h.end)); s.appendChild(ringEls.left);
    s.appendChild(svg('text', { x: CX, y: 279, 'class': 'rs' }, sel < 0 ? (h.night ? 'Night' : 'Day') + ' hour ' + (c.i % 12 + 1) + ' of 12' : (pick.next ? new Date(Date.UTC(c.o.y, c.o.m - 1, c.o.d + 1)).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }) + ': ' : '') + goodNames(h.planet, pick.ruler)[0]));
    p.hours.forEach(function (x, i) { s.appendChild(svg('path', { d: arc(p, x, 0), 'class': 'hit', 'data-i': i })); });
  }
  $('ring').addEventListener('click', function (e) {
    var i = e.target.getAttribute('data-i'); clearTimeout(selTimer);
    sel = i == null || +i === sel || +i === current().i ? -1 : +i;
    if (sel >= 0) selTimer = setTimeout(function () { sel = -1; refresh(true); }, 8000);
    refresh(true);
  });

  /* ---- Now: the cards ---- */
  function renderCards(c) {
    var p = c.plan, h = p.hours[c.i], box = $('nowCards'); box.innerHTML = '';
    var nx = c.i < 23 ? p.hours[c.i + 1] : null, nxRuler = p.ruler;
    if (!nx) { var tm = tomorrow(c); nx = tm.hours[0]; nxRuler = tm.ruler; }

    var a = el('div', 'box');
    a.appendChild(el('div', 't', span(h.start, h.end)));
    a.appendChild(el('div', 'h', 'Good for ' + goodNames(h.planet, p.ruler).join(', ')));
    a.appendChild(el('div', 't', D.guide[h.planet].doText + '.'));
    a.appendChild(el('div', 't', 'Go easy: ' + D.guide[h.planet].avoid.toLowerCase() + '.'));
    var pk = peaks(h.planet, p.ruler);
    if (pk.length) a.appendChild(el('div', 'peakb', 'Peak hour for ' + pk.join(', ')));
    box.appendChild(a);

    var b = el('div', 'box line'), bt = el('div');
    b.appendChild(glyph(nx.planet, 'ic'));
    bt.appendChild(el('div', 'h2', 'Next: ' + nx.planet + ' at ' + fmt(nx.start)));
    bt.appendChild(el('div', 't', good(nx.planet, nxRuler)));
    b.appendChild(bt); box.appendChild(b);

    var list = openTasks(c).map(function (t) { return { t: t, s: taskSlot(t, c) }; }).filter(function (x) { return x.s; })
      .sort(function (x, y) { return x.s.start - y.s.start; });
    var k = el('button', 'box line'), kt = el('div');
    if (list.length) {
      var f = list[0];
      kt.appendChild(el('div', 'h2', f.t.text));
      kt.appendChild(el('div', 't', (running(f.s, c) ? 'Now is a good time, until ' + fmt(f.s.end) : 'Best ' + (f.s.today ? 'at ' : 'tomorrow at ') + fmt(f.s.start) + ', ' + f.s.hour.planet + ' hour') + (list.length > 1 ? '. ' + (list.length - 1) + ' more in Today' : '')));
      k.appendChild(kt); k.appendChild(glyph(f.s.hour.planet, 'ic'));
    } else {
      kt.appendChild(el('div', 'h2', 'Add a task'));
      kt.appendChild(el('div', 't', 'The app finds its best hour.'));
      k.appendChild(kt);
    }
    k.addEventListener('click', function () { go('today'); if (!list.length) $('tText').focus(); });
    box.appendChild(k);

    var my = window.PH_SEALS.today();
    if (my) {
      var m = el('button', 'box line'), mt = el('div');
      mt.appendChild(el('div', 't', 'My seal today')); mt.appendChild(el('div', 'h2', my.title)); mt.appendChild(el('div', 't', my.use));
      m.appendChild(mt); m.appendChild(window.PH_SEALS.picture(my, 'pent nowpent'));
      m.addEventListener('click', function () { sealsOn = 'mine'; go('seals'); });
      box.appendChild(m);
    }

    var s = el('button', 'box line'), st = el('div');
    st.appendChild(el('div', 'h2', 'Seal of this hour'));
    st.appendChild(el('div', 't', h.planet + ': seals, squares and Kabbalah'));
    s.appendChild(st); s.appendChild(window.PH_SEALS.hourSeal(h.planet));
    s.addEventListener('click', function () { sealsOn = 'planet'; go('seals'); });
    box.appendChild(s);
  }

  /* ---- Today ---- */
  var nowLine = null;
  function renderHead(c) {
    var p = c.plan, h = $('gHead'); h.innerHTML = '';
    h.className = 'ghead';
    h.appendChild(el('h2', '', label(c.o, { weekday: 'long', month: 'short', day: 'numeric' }) + (p.hours[c.i].night ? ' night' : '')));
    h.appendChild(el('div', 'theme', p.ruler + '’s ' + D.dayTheme[p.ruler].replace(/^Day/, 'day')));
    h.appendChild(el('div', 'meta', 'Sunrise ' + fmt(p.rise) + '  ·  Sunset ' + fmt(p.set) + (p.polar ? '  ·  polar approximation' : '')));
  }
  function renderHours() {
    Array.prototype.forEach.call(document.querySelectorAll('.chips.hours'), function (box) {
      box.innerHTML = '';
      [['work', 'Working hours'], ['all', 'All 24 hours']].forEach(function (x) {
        var on = PREFS.mode() === x[0], b = el('button', 'chip' + (on ? ' on' : ''), x[1]);
        b.setAttribute('aria-pressed', on); b.addEventListener('click', function () { PREFS.setMode(x[0]); }); box.appendChild(b);
      });
    });
  }

  function renderTasks(c) {
    var list = $('tList'); list.innerHTML = '';
    var mine = tasks.filter(function (t) { return t.date === key(c.o); });
    if (!mine.length) { list.appendChild(el('div', 'tempty', 'No tasks yet. Add one and the app picks its best hour.')); return; }
    mine.sort(function (a, b) { return (a.done - b.done); });
    mine.forEach(function (t) {
      var r = el('div', 'task' + (t.done ? ' done' : '')), cb = el('input');
      cb.type = 'checkbox'; cb.checked = !!t.done; cb.setAttribute('aria-label', 'Done: ' + t.text);
      cb.addEventListener('change', function () { t.done = cb.checked; saveTasks(); refresh(true); });
      r.appendChild(cb);
      r.appendChild(el('div', 'tx', t.text));
      var del = el('button', 'del', '×'); del.setAttribute('aria-label', 'Remove ' + t.text);
      del.addEventListener('click', function () { tasks = tasks.filter(function (x) { return x !== t; }); saveTasks(); refresh(true); });
      r.appendChild(del);
      var w = el('div', 'when');
      if (t.done) w.textContent = D.intents[t.kind].short + ' · done';
      else {
        var s = taskSlot(t, c);
        if (!s) w.textContent = D.intents[t.kind].short + ' · no strong hour today or tomorrow';
        else {
          var on = running(s, c);
          w.appendChild(document.createTextNode(D.intents[t.kind].short + (t.carried ? ' · carried over' : '') + ' · '));
          w.appendChild(el('b', '', on ? 'Now is a good time (' + s.hour.planet + ', ' + PH.ratingOf(s.score) + ', until ' + fmt(s.end) + ')'
            : (s.today ? '' : 'Tomorrow ') + span(s.start, s.end) + ' · ' + s.hour.planet + ' · ' + PH.ratingOf(s.score)));
          if (!s.today) w.appendChild(document.createTextNode(PREFS.windowFor(c.o, t.kind) ? ' (none left in today’s working hours)' : ' (no strong hour left today)'));
          if (!on) {
            var cal = el('button', 'cal', 'Add to calendar');
            cal.addEventListener('click', function () {
              PREFS.addToCalendar({ title: t.text, start: s.start, end: s.end, details: s.hour.planet + ' hour, ' + PH.ratingOf(s.score) + ' for ' + D.intents[t.kind].short + '.' });
            });
            w.appendChild(el('br')); w.appendChild(cal);
          }
        }
      }
      r.appendChild(w);
      list.appendChild(r);
    });
  }

  function renderFilter() {
    var f = $('gFilter'); f.innerHTML = '';
    [['all', 'All']].concat(Object.keys(D.intents).map(function (k) { return [k, D.intents[k].short]; })).forEach(function (x) {
      var b = el('button', 'chip' + (filter === x[0] ? ' on' : ''), x[1]); b.setAttribute('data-f', x[0]); f.appendChild(b);
    });
  }

  function renderLine(c) {
    var p = c.plan, box = $('gLine'); box.innerHTML = ''; nowLine = null;
    var pins = {};
    tasks.forEach(function (t) {
      if (t.done || t.date !== key(c.o)) return;
      var s = taskSlot(t, c); if (!s || !s.today) return;
      var i = p.hours.indexOf(s.hour); (pins[i] = pins[i] || []).push(t.text);
    });
    var win = PREFS.windowFor(c.o);
    $('lineCap').textContent = win ? PREFS.workText() : 'Hour by hour';
    if (win && c.now >= win.to) box.appendChild(el('p', 'note', 'Working hours are over for today. Choose All 24 hours to see the evening and night.'));
    if (!win) box.appendChild(el('div', 'mark', 'Sunrise ' + fmt(p.rise)));
    p.hours.forEach(function (h, i) {
      if (win && Math.min(h.end, win.to) - Math.max(h.start, win.from) < 20 * 60000) return;
      if (i === 12) box.appendChild(el('div', 'mark', 'Sunset ' + fmt(p.set)));
      var r = el('div', 'tlr'); r.style.setProperty('--pc', D.planets[h.planet].color);
      if (h.end <= c.now) r.className += ' past';
      var isNow = i === c.i;
      if (isNow) { r.className += ' now'; }
      r.appendChild(el('div', 'tt', fmt(h.start)));
      r.appendChild(glyph(h.planet));
      var pl = el('div', 'pl', h.planet);
      if (isNow) pl.appendChild(el('span', 'nowtag', 'NOW'));
      var gf = el('div', 'gf');
      if (filter === 'all') {
        if (peaks(h.planet, p.ruler).length) r.className += ' peak';
        gf.textContent = 'Good for: ' + good(h.planet, p.ruler);
      } else {
        var s = PH.hourScore(h.planet, p.ruler, filter);
        pl.appendChild(el('span', 'rt r' + s, PH.ratingOf(s)));
        if (s >= 5) r.className += ' peak';
        if (s <= 1) r.className += ' dim';
        gf.textContent = s >= 3 ? 'Do: ' + D.guide[h.planet].doText : (s <= 1 ? 'Go easy: ' + D.guide[h.planet].avoid : 'Fair: usable for ' + D.intents[filter].short.toLowerCase() + ' if needed');
      }
      r.appendChild(pl); r.appendChild(gf);
      (pins[i] || []).forEach(function (t) { var pn = el('span', 'pin', t); gf.appendChild(document.createElement('br')); gf.appendChild(pn); });
      if (isNow) { nowLine = el('div', 'nowline'); r.insertBefore(nowLine, r.firstChild); }
      box.appendChild(r);
    });
    if (!win) box.appendChild(el('div', 'mark', 'Next sunrise ' + fmt(p.nextRise)));
  }

  /* Small updates every second; a full redraw of the open screen when the hour, the day, the tasks or the settings change. */
  var drawn = null;
  function refresh(force) {
    var c = current(), h = c.plan.hours[c.i], loc = APP.getLoc();
    rollTasks(key(c.o));
    if (sel >= 0 && drawn && drawn.i !== c.i) sel = -1;
    var k = [tab, key(c.o), c.i, loc.lat, loc.lon, loc.tz, Math.floor(c.now / 300000)].join('|');
    if (force || !drawn || k !== drawn.k) {
      var hourChanged = !!drawn && drawn.i !== c.i;
      drawn = { k: k, i: c.i };
      document.documentElement.style.setProperty('--accent', D.planets[h.planet].color);
      document.title = h.planet + ' · Planetary Hours';
      $('place').textContent = loc.name + (c.plan.polar ? ' · polar approximation' : '');
      if (tab === 'now') { renderRing(c); renderCards(c); }
      if (tab === 'seals' && hourChanged) window.PH_SEALS.open();
      if (tab === 'today') { renderHead(c); renderTasks(c); renderFilter(); renderLine(c); }
    }
    if (tab === 'now') {
      var a = angle(c.plan, c.now);
      ringEls.hand.setAttribute('d', 'M' + point(R - 16, a) + 'L' + point(R + 16, a));
      if (sel < 0) setText(ringEls.left, dur(h.end - c.now) + ' left');
    }
    if (tab === 'today' && nowLine) nowLine.style.height = (Math.min(1, Math.max(0, (c.now - h.start) / (h.end - h.start))) * 100).toFixed(1) + '%';
  }

  /* ---- tabs. Leaving Now adds one history step, so the phone's Back button returns to it. ---- */
  var sealsOn = ''; /* set by the cards on Now: the part of Seals to open */
  var tab = 'now', PANES = { now: 'paneNow', today: 'paneToday', ahead: 'paneAhead', seals: 'paneSeals', settings: 'paneSettings' };
  function inStep() { return !!(history.state && history.state.ph === 'tab'); }
  function show(t) {
    tab = t; sel = -1; clearTimeout(selTimer);
    Array.prototype.forEach.call(document.querySelectorAll('.navb'), function (b) {
      var on = b.getAttribute('data-tab') === t; b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    Object.keys(PANES).forEach(function (k) { $(PANES[k]).classList.toggle('on', k === t); });
    $('view').scrollTop = 0;
    refresh(true);
    if (t === 'ahead') window.PH_PLAN.open();
    if (t === 'seals') window.PH_SEALS.open(sealsOn);
    sealsOn = '';
    if (t === 'settings') { APP.syncFields(); $('msg').textContent = ''; syncSettings(); }
  }
  function go(t) {
    if (t === 'now' && tab !== 'now' && inStep()) { history.back(); return; }
    if (t !== 'now' && !inStep()) { try { history.pushState({ ph: 'tab' }, ''); } catch (e) {} }
    show(t);
  }
  window.addEventListener('popstate', function () { if (tab !== 'now' && !inStep()) show('now'); });
  document.querySelector('.nav').addEventListener('click', function (e) { var b = e.target.closest('.navb'); if (b) go(b.getAttribute('data-tab')); });
  $('place').addEventListener('click', function () { go('settings'); $('locSec').scrollIntoView(); });
  window.addEventListener('ph-loc', function () { lastHour = lastCheck = null; refresh(true); });

  $('gFilter').addEventListener('click', function (e) {
    var f = e.target.getAttribute && e.target.getAttribute('data-f'); if (!f) return;
    filter = f; put('ph-gfocus', f); refresh(true);
  });

  /* add a task */
  PREFS.fillFocus($('tKind'), 'short');
  $('tKind').value = get('ph-tkind', 'docs'); if (!$('tKind').value) $('tKind').value = 'docs';
  function addTask() {
    var text = $('tText').value.trim(), m = $('tMsg');
    if (!text) { m.textContent = 'Type the task first, for example "Submit tender" or "Call the supplier".'; return; }
    tasks.push({ id: Date.now().toString(36), text: text.slice(0, 80), kind: $('tKind').value, date: key(current().o), done: false });
    saveTasks(); put('ph-tkind', $('tKind').value);
    $('tText').value = ''; m.textContent = '';
    refresh(true);
  }
  $('tAdd').addEventListener('click', addTask);
  $('tText').addEventListener('keydown', function (e) { if (e.key === 'Enter') addTask(); });

  /* ---- settings ---- */
  var af = $('alertFocus'), ANY = [['any', 'Any focus (every Peak hour)']];
  PREFS.fillFocus(af, 'label', ANY);
  D.chaldean.forEach(function (p) {
    [$('fP1'), $('fP2')].forEach(function (s) { var o = el('option', '', p + ': ' + D.intents[PREFS.builtInFor(p)].short); o.value = p; s.appendChild(o); });
  });
  var none = el('option', '', 'None'); none.value = ''; $('fP2').insertBefore(none, $('fP2').firstChild); $('fP2').value = '';
  $('fP1').value = 'Mars';
  function renderOwn() {
    var box = $('ownList'); box.innerHTML = '';
    PREFS.ownFocuses().forEach(function (f) {
      var r = el('div', 'own'), n = el('div', '', f.name), b = el('button', '', 'Remove');
      n.appendChild(el('small', '', f.p1 + (f.p2 ? ', then ' + f.p2 : '') + (f.any ? ' · any time' : '')));
      b.setAttribute('aria-label', 'Remove ' + f.name);
      b.addEventListener('click', function () {
        /* its tasks move to the built-in focus of the same planet */
        tasks.forEach(function (t) { if (t.kind === f.id) t.kind = PREFS.builtInFor(f.p1); }); saveTasks();
        PREFS.removeFocus(f.id); $('fMsg').textContent = 'Removed ' + f.name + '.';
      });
      r.appendChild(n); r.appendChild(b); box.appendChild(r);
    });
  }
  $('fAdd').addEventListener('click', function () {
    var name = $('fName').value.trim(), err = PREFS.addFocus(name, $('fP1').value, $('fP2').value, $('fAny').checked);
    $('fMsg').textContent = err || 'Added ' + name + '.';
    if (!err) { $('fName').value = ''; $('fAny').checked = false; }
  });
  function saveWork() { $('wMsg').textContent = PREFS.setWork($('wFrom').value, $('wTo').value) || 'Saved: ' + PREFS.workText() + '.'; }
  $('wFrom').addEventListener('change', saveWork); $('wTo').addEventListener('change', saveWork);
  $('calSel').addEventListener('change', function () { PREFS.setCalendar($('calSel').value); });
  window.addEventListener('ph-prefs', function () {
    if (filter !== 'all' && !D.intents[filter]) { filter = 'all'; put('ph-gfocus', 'all'); }
    PREFS.fillFocus($('tKind'), 'short'); PREFS.fillFocus(af, 'label', ANY); put('ph-alert-focus', af.value);
    renderOwn(); renderHours(); refresh(true);
  });
  function syncSettings() {
    $('homeSel').value = get('ph-home', 'planet');
    $('wFrom').value = PREFS.workFrom(); $('wTo').value = PREFS.workTo(); $('wMsg').textContent = ''; $('fMsg').textContent = '';
    $('calSel').value = PREFS.calendar(); renderOwn();
    $('alertsOn').checked = get('ph-alerts', '0') === '1';
    af.value = get('ph-alert-focus', 'any'); if (!af.value) af.value = 'any';
    $('chimeOn').checked = get('ph-chime', '1') === '1';
    af.disabled = $('chimeOn').disabled = !$('alertsOn').checked;
  }
  $('homeSel').addEventListener('change', function () { put('ph-home', $('homeSel').value); $('aMsg').textContent = ''; });
  $('alertsOn').addEventListener('change', function () {
    var on = $('alertsOn').checked; put('ph-alerts', on ? '1' : '0'); syncSettings();
    var m = $('aMsg'); m.textContent = on ? 'Alerts are on.' : 'Alerts are off.';
    if (on) {
      unlockAudio();
      if ('Notification' in window && Notification.permission === 'default') {
        try {
          Notification.requestPermission().then(function (p) {
            m.textContent = p === 'granted' ? 'Alerts are on, also as system notifications while the app is open.' : 'Alerts are on, shown inside the app.';
          });
        } catch (e) {}
      }
    }
  });
  af.addEventListener('change', function () { put('ph-alert-focus', af.value); });
  $('chimeOn').addEventListener('change', function () { put('ph-chime', $('chimeOn').checked ? '1' : '0'); if ($('chimeOn').checked) { unlockAudio(); chime(); } });

  /* ---- alerts ---- */
  var audio = null, lastHour = null, lastCheck = null, toastTimer = null;
  function unlockAudio() {
    try { if (!audio) { var A = window.AudioContext || window.webkitAudioContext; if (A) audio = new A(); } if (audio && audio.state === 'suspended') audio.resume(); } catch (e) {}
  }
  document.addEventListener('pointerdown', function () { if (get('ph-alerts', '0') === '1' && get('ph-chime', '1') === '1') unlockAudio(); }, { once: true });
  function chime() {
    if (!audio) return;
    try {
      var t = audio.currentTime;
      [[660, 0], [990, 0.18]].forEach(function (x) {
        var o = audio.createOscillator(), g = audio.createGain();
        o.type = 'sine'; o.frequency.value = x[0];
        g.gain.setValueAtTime(0.0001, t + x[1]); g.gain.exponentialRampToValueAtTime(0.18, t + x[1] + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + x[1] + 1.6);
        o.connect(g); g.connect(audio.destination); o.start(t + x[1]); o.stop(t + x[1] + 1.7);
      });
    } catch (e) {}
  }
  function toast(title, body) {
    var t = $('toast'); t.innerHTML = ''; t.appendChild(el('b', '', title)); t.appendChild(document.createTextNode(body));
    t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 15000);
  }
  $('toast').addEventListener('click', function () { $('toast').classList.remove('show'); go('today'); });
  function notify(title, body) {
    toast(title, body);
    if (get('ph-chime', '1') === '1') chime();
    if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
      var opt = { body: body, icon: 'icons/icon-192.png', tag: 'ph-alert' };
      var fallback = function () { try { new Notification(title, opt); } catch (e) {} };
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
        navigator.serviceWorker.getRegistration().then(function (r) { if (r && r.showNotification) r.showNotification(title, opt); else fallback(); }, fallback);
      } else fallback();
    }
  }
  function checkAlerts() {
    var c = current(), h = c.plan.hours[c.i], since = lastCheck, newHour = lastHour !== h.start, first = since === null;
    lastCheck = c.now; lastHour = h.start;
    if (first || get('ph-alerts', '0') !== '1') return;
    var focus = get('ph-alert-focus', 'any'), parts = [];
    if (newHour) {
      var pk = focus === 'any' ? peaks(h.planet, c.plan.ruler) : (D.intents[focus] && PH.hourScore(h.planet, c.plan.ruler, focus) >= 5 ? [D.intents[focus].short] : []);
      if (pk.length) parts.push('Peak hour for ' + pk.join(', ') + '.');
    }
    /* a task's best time can start inside an hour, when working hours begin */
    var due = openTasks(c).filter(function (t) { var s = taskSlot(t, c); return s && s.start > since && s.start <= c.now; });
    if (due.length) parts.push('Best time for: ' + due.map(function (t) { return t.text; }).join(', ') + '.');
    if (parts.length) notify(h.planet + ' hour, until ' + fmt(h.end), parts.join(' '));
  }

  /* ---- start ---- */
  function tick() { try { checkAlerts(); refresh(false); } catch (e) { console.error(e); } }
  renderHours(); syncSettings();
  if (get('ph-home', 'planet') === 'guide') go('today'); else show('now');
  tick();
  setInterval(tick, 1000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
})();
