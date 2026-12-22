/* Planetary Hours - Day Guide: the guide through the whole day (Now, Next up, My tasks, hour-by-hour timeline),
   the Guide bar on the planet screen, the tabs (Today / Plan ahead / Settings) and the in-app alerts.
   Uses engine.js for the hours and scoring, data.js for the guidance, app.js (PH_APP) for the location and clock,
   plan.js (PH_PLAN) for the Plan ahead tab. Everything is saved on the device only (localStorage). */
(function () {
  'use strict';
  var D = window.PH_DATA, PH = window.PH, APP = window.PH_APP;
  var $ = function (id) { return document.getElementById(id); };
  var KEYS = Object.keys(D.intents);

  /* ---- saved settings ---- */
  function get(k, def) { try { var v = localStorage.getItem(k); return v == null ? def : v; } catch (e) { return def; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var filter = get('ph-gfocus', 'all'); if (filter !== 'all' && !D.intents[filter]) filter = 'all';

  /* ---- helpers ---- */
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var key = function (o) { return o.y + '-' + pad(o.m) + '-' + pad(o.d); };
  function label(o, opt) { return new Intl.DateTimeFormat('en-US', Object.assign({ timeZone: 'UTC' }, opt)).format(new Date(Date.UTC(o.y, o.m - 1, o.d))); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function glyph(planet) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = D.glyphs[planet];
    return s;
  }
  function fmt(ms) { return PH.fmt12(ms, APP.getLoc().tz); }
  function dur(ms) {
    var m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60);
    return h ? h + ' h ' + pad(m % 60) + ' min' : m + ' min';
  }
  function good(planet, ruler) {
    var g = PH.goodFor(planet, ruler, 3).slice(0, 3);
    return g.map(function (x) { return D.intents[x.key].short + (x.score >= 5 ? ' (Peak)' : ''); }).join(', ');
  }
  function peaks(planet, ruler) { return PH.goodFor(planet, ruler, 5).map(function (x) { return D.intents[x.key].short; }); }

  /* The day (sunrise to sunrise) that contains now, and the index of the current hour in it. */
  function current() {
    var loc = APP.getLoc(), now = APP.nowMs();
    var o = PH.currentDayYMD(now, loc.lat, loc.lon, loc.tz), plan = PH.dayPlan(o, loc.lat, loc.lon, loc.tz), i = PH.hourIndex(plan, now);
    if (i < 0) { /* right on a sunrise boundary: use the neighbouring day */
      o = PH.shiftDay(o, now < plan.hours[0].start ? -1 : 1); plan = PH.dayPlan(o, loc.lat, loc.lon, loc.tz); i = PH.hourIndex(plan, now);
      if (i < 0) i = now < plan.hours[0].start ? 0 : 23;
    }
    return { o: o, plan: plan, i: i, now: now };
  }

  /* ---- My tasks: [{id, text, kind, date, done}] ---- */
  var tasks = [];
  try { tasks = JSON.parse(get('ph-tasks', '[]')) || []; } catch (e) { tasks = []; }
  function saveTasks() { put('ph-tasks', JSON.stringify(tasks)); }
  /* Unfinished tasks from earlier days carry over to today; finished ones from earlier days are cleared.
     Tasks are only ever made for today, so one dated later (an old fade preview, or a move to a time zone further west) comes back to today.
     Never while the fade preview runs: its clock races ahead of the real day. */
  function rollTasks(today) {
    if (APP.isDemo()) return;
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
  /* Best hour still ahead (or running now) for a task's kind, today; if none, the best of tomorrow. */
  function taskSlot(t, c) {
    var b = PH.bestWindows(c.plan, t.kind, 1, c.now)[0];
    if (b) return { hour: b.hour, score: b.score, today: true };
    var loc = APP.getLoc(), tm = PH.dayPlan(PH.shiftDay(c.o, 1), loc.lat, loc.lon, loc.tz), b2 = PH.bestWindows(tm, t.kind, 1)[0];
    return b2 ? { hour: b2.hour, score: b2.score, today: false } : null;
  }

  /* ---- rendering: the Today tab ---- */
  var lineKey = null, nowLine = null;

  function renderHead(c) {
    var p = c.plan, h = $('gHead'); h.innerHTML = '';
    h.className = 'ghead';
    var night = p.hours[c.i].night;
    h.appendChild(el('h2', '', label(c.o, { weekday: 'long', month: 'short', day: 'numeric' }) + (night ? ' night' : '') + ' · ' + p.ruler + '’s day'));
    h.appendChild(el('div', 'meta', 'Sunrise ' + fmt(p.rise) + '  ·  Sunset ' + fmt(p.set) + '  ·  Next sunrise ' + fmt(p.nextRise) + (p.polar ? '  ·  polar approximation' : '')));
    h.appendChild(el('div', 'theme', D.dayTheme[p.ruler]));
  }

  function renderNow(c) {
    var p = c.plan, h = p.hours[c.i], nx = c.i < 23 ? p.hours[c.i + 1] : null;
    var loc = APP.getLoc();
    if (!nx) { var tm = PH.dayPlan(PH.shiftDay(c.o, 1), loc.lat, loc.lon, loc.tz); nx = tm.hours[0]; nx.ruler = tm.ruler; }
    var nxRuler = nx.ruler || p.ruler;

    var n = $('gNow'); n.innerHTML = ''; n.className = 'gcard now'; n.style.setProperty('--pc', D.planets[h.planet].color);
    n.appendChild(el('div', 'k', 'Now · ' + (h.night ? 'night' : 'day') + ' hour ' + ((c.i % 12) + 1) + ' of 12'));
    var top = el('div', 'top'), tx = el('div');
    top.appendChild(glyph(h.planet)); tx.appendChild(el('div', 'pn', h.planet)); tx.appendChild(el('div', 'tm', fmt(h.start) + ' – ' + fmt(h.end)));
    top.appendChild(tx); n.appendChild(top);
    var bar = el('div', 'bar'), fill = el('i'); fill.id = 'gNowFill'; bar.appendChild(fill); n.appendChild(bar);
    var left = el('div', 'left'); left.id = 'gNowLeft'; n.appendChild(left);
    var p1 = el('p'); p1.appendChild(el('b', '', 'Good for: ')); p1.appendChild(document.createTextNode(good(h.planet, p.ruler))); n.appendChild(p1);
    var p2 = el('p'); p2.appendChild(el('b', '', 'Do: ')); p2.appendChild(document.createTextNode(D.guide[h.planet].doText)); n.appendChild(p2);
    var p3 = el('p'); p3.appendChild(el('b', '', 'Go easy: ')); p3.appendChild(document.createTextNode(D.guide[h.planet].avoid)); n.appendChild(p3);
    var pk = peaks(h.planet, p.ruler);
    if (pk.length) n.appendChild(el('div', 'peak', '★ Peak hour for ' + pk.join(' and ')));

    var x = $('gNext'); x.innerHTML = ''; x.className = 'gcard next'; x.style.setProperty('--pc', D.planets[nx.planet].color);
    var k = el('div', 'k'); k.id = 'gNextIn'; x.appendChild(k);
    var t2 = el('div', 'top'), tx2 = el('div');
    t2.appendChild(glyph(nx.planet)); tx2.appendChild(el('div', 'pn', nx.planet)); tx2.appendChild(el('div', 'tm', fmt(nx.start) + ' – ' + fmt(nx.end)));
    t2.appendChild(tx2); x.appendChild(t2);
    var q1 = el('p'); q1.appendChild(el('b', '', 'Good for: ')); q1.appendChild(document.createTextNode(good(nx.planet, nxRuler))); x.appendChild(q1);
    var q2 = el('p'); q2.appendChild(el('b', '', 'Get ready to: ')); q2.appendChild(document.createTextNode(D.guide[nx.planet].doText)); x.appendChild(q2);
    var pk2 = peaks(nx.planet, nxRuler);
    if (pk2.length) x.appendChild(el('div', 'peak', '★ Peak hour for ' + pk2.join(' and ')));
    x.setAttribute('data-start', nx.start);
  }

  function renderTasks(c) {
    var list = $('tList'); list.innerHTML = '';
    var mine = tasks.filter(function (t) { return t.date === key(c.o); });
    if (!mine.length) { list.appendChild(el('div', 'tempty', 'No tasks yet. Add one and the guide picks the best hour for it today.')); return; }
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
          var running = s.today && s.hour.start <= c.now && c.now < s.hour.end;
          w.appendChild(document.createTextNode(D.intents[t.kind].short + (t.carried ? ' · carried over' : '') + ' · '));
          w.appendChild(el('b', '', running ? 'Now is a good time (' + s.hour.planet + ', ' + PH.ratingOf(s.score) + ', until ' + fmt(s.hour.end) + ')'
            : (s.today ? '' : 'Tomorrow ') + fmt(s.hour.start) + ' – ' + fmt(s.hour.end) + ' · ' + s.hour.planet + ' · ' + PH.ratingOf(s.score)));
          if (!s.today) w.appendChild(document.createTextNode(' (no strong hour left today)'));
        }
      }
      r.appendChild(w);
      list.appendChild(r);
    });
  }

  function renderFilter() {
    var f = $('gFilter'); f.innerHTML = '';
    [['all', 'All']].concat(KEYS.map(function (k) { return [k, D.intents[k].short]; })).forEach(function (x) {
      var b = el('button', 'chip' + (filter === x[0] ? ' on' : ''), x[1]); b.setAttribute('data-f', x[0]); f.appendChild(b);
    });
  }

  function renderLine(c) {
    var p = c.plan, box = $('gLine'); box.innerHTML = ''; nowLine = null;
    var pins = {};
    tasks.forEach(function (t) {
      if (t.done || t.date !== key(c.o)) return;
      var s = taskSlot(t, c); if (!s || !s.today) return;
      var i = PH.hourIndex(p, s.hour.start + 1); (pins[i] = pins[i] || []).push(t.text);
    });
    box.appendChild(el('div', 'mark', '☀ Sunrise ' + fmt(p.rise)));
    p.hours.forEach(function (h, i) {
      if (i === 12) box.appendChild(el('div', 'mark', '☾ Sunset ' + fmt(p.set)));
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
      (pins[i] || []).forEach(function (t) { var pn = el('span', 'pin', '📌 ' + t); gf.appendChild(document.createElement('br')); gf.appendChild(pn); });
      if (isNow) { nowLine = el('div', 'nowline'); r.insertBefore(nowLine, r.firstChild); }
      box.appendChild(r);
    });
    box.appendChild(el('div', 'mark', '☀ Next sunrise ' + fmt(p.nextRise)));
  }

  /* Small updates every second; full re-render when the hour, the day, the tasks or the filter change. */
  function refresh(force) {
    var c = current();
    rollTasks(key(c.o));
    var k = [key(c.o), c.i, filter, APP.getLoc().lat, APP.getLoc().lon, APP.getLoc().tz, Math.floor(c.now / 300000)].join('|');
    if (force || k !== lineKey) {
      lineKey = k;
      renderHead(c); renderNow(c); renderTasks(c); renderFilter(); renderLine(c);
    }
    var h = c.plan.hours[c.i], pr = Math.min(1, Math.max(0, (c.now - h.start) / (h.end - h.start)));
    var f = $('gNowFill'); if (f) f.style.width = (pr * 100).toFixed(1) + '%';
    var l = $('gNowLeft'); if (l) l.textContent = dur(h.end - c.now) + ' left in this hour';
    var ni = $('gNextIn'); if (ni) ni.textContent = 'Next · in ' + dur(+$('gNext').getAttribute('data-start') - c.now);
    if (nowLine) nowLine.style.height = (pr * 100).toFixed(1) + '%';
    return c;
  }

  /* ---- the Guide bar on the planet screen ---- */
  var barKey = null;
  function renderBar() {
    var c = current(), h = c.plan.hours[c.i];
    var open = tasks.filter(function (t) { return !t.done && t.date === key(c.o); }).length;
    var k = [key(c.o), c.i, APP.getLoc().tz, open].join('|');
    if (k === barKey) return; barKey = k;
    var nx = c.i < 23 ? c.plan.hours[c.i + 1] : null;
    $('gbarIcon').innerHTML = ''; $('gbarIcon').appendChild(glyph(h.planet));
    $('hubBackIcon').innerHTML = ''; $('hubBackIcon').appendChild(glyph(h.planet));
    $('gbarLine').textContent = 'Good for: ' + good(h.planet, c.plan.ruler) + (nx ? '  ·  Next: ' + nx.planet + ' ' + fmt(nx.start) : '') + (open ? '  ·  ' + open + (open > 1 ? ' tasks' : ' task') : '');
  }

  /* ---- tabs and the panel ---- */
  var tab = 'today';
  function show(t) {
    tab = t;
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) { var on = b.getAttribute('data-tab') === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    $('paneToday').classList.toggle('on', t === 'today');
    $('paneAhead').classList.toggle('on', t === 'ahead');
    $('paneSettings').classList.toggle('on', t === 'settings');
    if (t === 'today') { refresh(true); /* stays at the top: the Now card comes first */ }
    if (t === 'ahead' && window.PH_PLAN) window.PH_PLAN.open();
    if (t === 'settings') { APP.syncFields(); $('msg').textContent = ''; syncSettings(); }
  }
  /* Opening the guide adds a history step, so the phone's Back button (or a browser Back) returns to the planet. */
  function isOpen() { return $('hub').classList.contains('open'); }
  function hideHub() { $('hub').classList.remove('open'); barKey = null; renderBar(); }
  function openHub(t) {
    if (APP.isDemo()) APP.stopDemo();
    /* after a reload with the guide open the history step is already there */
    if (!isOpen() && !(history.state && history.state.ph === 'hub')) { try { history.pushState({ ph: 'hub' }, ''); } catch (e) {} }
    $('hub').classList.add('open'); $('hub').scrollTop = 0; show(t || 'today');
  }
  function closeHub() {
    if (!isOpen()) return;
    if (history.state && history.state.ph === 'hub') { try { history.back(); return; } catch (e) {} }
    hideHub();
  }
  window.addEventListener('popstate', function () { if (isOpen()) hideHub(); });

  $('gbar').addEventListener('click', function () { openHub('today'); });
  $('gear').addEventListener('click', function () { openHub('settings'); });
  $('hubClose').addEventListener('click', closeHub);
  $('hubBack').addEventListener('click', closeHub);
  window.addEventListener('ph-close-hub', closeHub);
  document.querySelector('.tabs').addEventListener('click', function (e) { var t = e.target.getAttribute && e.target.getAttribute('data-tab'); if (t) { $('hub').scrollTop = 0; show(t); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('hub').classList.contains('open')) closeHub(); });
  window.addEventListener('ph-loc', function () { lineKey = null; barKey = null; lastHour = null; renderBar(); if ($('hub').classList.contains('open') && tab === 'today') refresh(true); });

  /* swipe up on the planet screen opens the guide */
  var y0 = null;
  /* and swipe down from the top of the guide (when it is scrolled to the top) closes it */
  var x0 = null, top0 = false;
  document.addEventListener('touchstart', function (e) {
    y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; top0 = isOpen() && $('hub').scrollTop <= 0;
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (y0 == null) return;
    var dy = e.changedTouches[0].clientY - y0, dx = Math.abs(e.changedTouches[0].clientX - x0);
    if (!isOpen() && dy < -70 && dx < 80) openHub('today');
    else if (isOpen() && top0 && dy > 90 && dx < 80) closeHub();
    y0 = null;
  }, { passive: true });

  $('gFilter').addEventListener('click', function (e) {
    var f = e.target.getAttribute && e.target.getAttribute('data-f'); if (!f) return;
    filter = f; put('ph-gfocus', f); refresh(true);
  });

  /* add a task */
  KEYS.forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = D.intents[k].short; $('tKind').appendChild(o); });
  $('tKind').value = get('ph-tkind', 'docs');
  function addTask() {
    var text = $('tText').value.trim(), m = $('tMsg');
    if (!text) { m.textContent = 'Type the task first, for example "Submit tender" or "Call the supplier".'; return; }
    var c = current();
    tasks.push({ id: Date.now().toString(36), text: text.slice(0, 80), kind: $('tKind').value, date: key(c.o), done: false });
    saveTasks(); put('ph-tkind', $('tKind').value);
    $('tText').value = ''; m.textContent = '';
    refresh(true); barKey = null; renderBar();
  }
  $('tAdd').addEventListener('click', addTask);
  $('tText').addEventListener('keydown', function (e) { if (e.key === 'Enter') addTask(); });

  /* ---- settings: start screen and alerts ---- */
  var af = $('alertFocus');
  [['any', 'Any focus (every Peak hour)']].concat(KEYS.map(function (k) { return [k, D.intents[k].label]; })).forEach(function (x) {
    var o = document.createElement('option'); o.value = x[0]; o.textContent = x[1]; af.appendChild(o);
  });
  function syncSettings() {
    $('homeSel').value = get('ph-home', 'planet');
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
  var audio = null, lastHour = null, toastTimer = null;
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
  $('toast').addEventListener('click', function () { $('toast').classList.remove('show'); openHub('today'); });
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
    if (APP.isDemo()) { lastHour = null; return; }
    var c = current(), h = c.plan.hours[c.i];
    if (lastHour === h.start) return;
    var first = lastHour === null; lastHour = h.start;
    if (first || get('ph-alerts', '0') !== '1') return;
    var focus = get('ph-alert-focus', 'any'), parts = [];
    var pk = focus === 'any' ? peaks(h.planet, c.plan.ruler) : (PH.hourScore(h.planet, c.plan.ruler, focus) >= 5 ? [D.intents[focus].short] : []);
    if (pk.length) parts.push('Peak hour for ' + pk.join(' and ') + '.');
    var due = tasks.filter(function (t) { if (t.done || t.date !== key(c.o)) return false; var s = taskSlot(t, c); return s && s.today && s.hour.start === h.start; });
    if (due.length) parts.push('Best hour for: ' + due.map(function (t) { return t.text; }).join(', ') + '.');
    if (parts.length) notify(h.planet + ' hour has started (until ' + fmt(h.end) + ')', ' ' + parts.join(' '));
  }

  /* ---- start ---- */
  function tick() {
    try {
      rollTasks(key(current().o)); checkAlerts(); renderBar();
      if ($('hub').classList.contains('open') && tab === 'today') refresh(false);
    } catch (e) {}
  }
  syncSettings();
  if (get('ph-home', 'planet') === 'guide') openHub('today');
  tick();
  setInterval(tick, 1000);
  window.PH_GUIDE = { open: openHub, close: closeHub };
})();
