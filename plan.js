/* Planetary Hours - Plan ahead (the Foresee planner, the Plan tab): a strategic plan for one day or a date range.
   Uses engine.js for the hours and scoring, data.js for the guidance, app.js (PH_APP) for the saved location. */
(function () {
  'use strict';
  var D = window.PH_DATA, PH = window.PH, APP = window.PH_APP, PREFS = window.PH_PREFS;
  var $ = function (id) { return document.getElementById(id); };
  var MAX_DAYS = 14, inited = false, lastText = '', lastBest = [], picked = null;

  /* ---- dates (civil dates as {y,m,d}, shown as YYYY-MM-DD in the date boxes) ---- */
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var toStr = function (o) { return o.y + '-' + pad(o.m) + '-' + pad(o.d); };
  function fromStr(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? { y: +m[1], m: +m[2], d: +m[3] } : null; }
  var utc = function (o) { return Date.UTC(o.y, o.m - 1, o.d); };
  function label(o) { return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(utc(o))); }
  function shortLabel(o) { return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' }).format(new Date(utc(o))); }
  function today() { var l = APP.getLoc(); return PH.localYMD(APP.nowMs(), l.tz); }

  /* ---- small DOM helpers ---- */
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function glyph(planet) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = D.glyphs[planet];
    s.style.color = D.planets[planet].color;
    return s;
  }
  var range = function (a, b) { return PH.fmt12(a, APP.getLoc().tz) + ' – ' + PH.fmt12(b, APP.getLoc().tz); };

  function eventFor(b, focus) {
    return { title: D.intents[focus].label, start: b.start, end: b.end,
      details: b.hour.planet + ' hour, ' + PH.ratingOf(b.score) + '. ' + D.guide[b.hour.planet].doText + '.\nGo easy: ' + D.guide[b.hour.planet].avoid + '.' };
  }
  function calButton(b, focus) {
    var c = el('button', 'cal'); c.setAttribute('aria-label', 'Add ' + range(b.start, b.end) + ' to calendar'); c.title = 'Add to calendar';
    c.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M12 10v7M8.5 13.5h7"/></svg>';
    c.addEventListener('click', function () {
      PREFS.addToCalendar(eventFor(b, focus));
    });
    return c;
  }

  /* ---- one day ---- */
  function dayCard(o, focus, now) {
    var loc = APP.getLoc(), plan = PH.dayPlan(o, loc.lat, loc.lon, loc.tz), t = today();
    /* before sunrise the hours running now still belong to yesterday's plan */
    var isToday = toStr(o) === toStr(t) || (plan.rise <= now && now < plan.nextRise), from = isToday ? now : 0, win = PREFS.windowFor(o, focus), fmt = function (ms) { return PH.fmt12(ms, loc.tz); };
    var card = el('section', 'day');
    card.appendChild(el('h3', '', label(o) + ' · ' + plan.ruler + '’s day'));
    card.appendChild(el('div', 'meta', 'Sunrise ' + fmt(plan.rise) + '  ·  Sunset ' + fmt(plan.set) + (plan.polar ? '  ·  polar approximation' : '')));
    card.appendChild(el('div', 'theme', D.dayTheme[plan.ruler]));

    card.appendChild(el('div', 'cap2', 'Best for ' + D.intents[focus].label + (win ? ', ' + PREFS.workText() : '')));
    var best = PH.bestWindows(plan, focus, 4, from, win), bestBox = el('div', 'best');
    best.forEach(function (b) {
      var w = el('div', 'win'), txt = el('div');
      w.appendChild(glyph(b.hour.planet));
      var strong = el('b', '', range(b.start, b.end));
      var sm = el('small', 'r' + b.score, b.hour.planet + ' · ' + PH.ratingOf(b.score) + (b.hour.night ? ' · night' : ''));
      txt.appendChild(strong); txt.appendChild(sm); w.appendChild(txt); w.appendChild(calButton(b, focus)); bestBox.appendChild(w);
    });
    if (!best.length) bestBox.appendChild(el('div', 'none', isToday ? 'No strong windows left today for this focus. Try tomorrow.' : 'No strong windows on this day for this focus. Try All 24 hours, or another day.'));
    card.appendChild(bestBox);

    var strip = el('div', 'strip'); strip.setAttribute('role', 'img'); strip.setAttribute('aria-label', '24 planetary hours, brighter means a better fit');
    plan.hours.forEach(function (h) {
      var s = PH.hourScore(h.planet, plan.ruler, focus), i = document.createElement('i');
      i.style.background = D.planets[h.planet].color;
      i.style.opacity = (0.2 + 0.16 * s).toFixed(2);
      i.title = fmt(h.start) + ' ' + h.planet + ' · ' + PH.ratingOf(s);
      strip.appendChild(i);
    });
    card.appendChild(strip);
    var axis = el('div', 'axis'); ['Sunrise', 'Sunset', 'Sunrise'].forEach(function (x) { axis.appendChild(el('span', '', x)); });
    card.appendChild(axis);

    var tog = el('button', 'tog', 'Show all 24 hours'), rows = el('div', 'rows');
    plan.hours.forEach(function (h, i) {
      var s = PH.hourScore(h.planet, plan.ruler, focus), r = el('div', 'rowx');
      if (isToday && h.end <= now) r.className += ' past';
      if (isToday && h.start <= now && now < h.end) r.className += ' nowrow';
      if (i === 12) r.className += ' nightstart';
      var g = glyph(h.planet);
      var tm = el('div', 'tm', range(h.start, h.end) + '  ·  ' + h.planet + (isToday && h.start <= now && now < h.end ? '  ·  NOW' : ''));
      var rt = el('div', 'rt r' + s, PH.ratingOf(s));
      var hint = s >= 3 ? 'Do: ' + D.guide[h.planet].doText : (s <= 1 ? 'Go easy: ' + D.guide[h.planet].avoid : '');
      r.appendChild(g); r.appendChild(tm); r.appendChild(rt);
      if (hint) r.appendChild(el('div', 'hint', hint)); else g.style.gridRow = 'auto';
      rows.appendChild(r);
    });
    tog.addEventListener('click', function () {
      var open = rows.classList.toggle('open'); tog.textContent = open ? 'Hide the 24 hours' : 'Show all 24 hours';
    });
    card.appendChild(tog); card.appendChild(rows);

    var line = shortLabel(o) + ' (' + plan.ruler + '’s day): ';
    line += best.length ? best.map(function (b) { return range(b.start, b.end) + ' ' + b.hour.planet + ' (' + PH.ratingOf(b.score) + ')'; }).join('; ') : 'no strong windows';
    return { node: card, text: line, best: best };
  }

  /* ---- the whole range ---- */
  function render() {
    var out = $('pOut'), msg = $('pMsg'); out.innerHTML = ''; msg.textContent = $('pMsg2').textContent = ''; lastText = ''; lastBest = [];
    var a = fromStr($('pFrom').value), b = fromStr($('pTo').value);
    if (!a || !b) { msg.textContent = 'Pick a start and an end date.'; return; }
    if (utc(b) < utc(a)) { msg.textContent = 'The end date is before the start date.'; return; }
    var n = Math.round((utc(b) - utc(a)) / 86400000) + 1;
    if (n > MAX_DAYS) { msg.textContent = 'Please keep it to ' + MAX_DAYS + ' days or fewer (that range is ' + n + ').'; return; }
    var focus = $('pFocus').value, now = APP.nowMs(), loc = APP.getLoc(), lines = [];
    var cur = a;
    for (var i = 0; i < n; i++) {
      var d = dayCard(cur, focus, now); out.appendChild(d.node); lines.push(d.text); lastBest.push(d.best);
      cur = PH.shiftDay(cur, 1);
    }
    lastText = 'Planetary hours plan — ' + loc.name + '\nFocus: ' + D.intents[focus].label + '\n\n' + lines.join('\n') + '\n\n(Traditional planetary hours, sunrise to sunset for ' + loc.name + '.)';
  }

  function setRange(a, b, quick) {
    picked = quick;
    $('pFrom').value = toStr(a); $('pTo').value = toStr(b);
    Array.prototype.forEach.call(document.querySelectorAll('#pQuick .chip'), function (c) { c.classList.toggle('on', c.getAttribute('data-q') === quick); });
    render();
  }
  function quick(q) {
    var t = today();
    if (q === 'today') setRange(t, t, q);
    else if (q === 'tomorrow') { var tm = PH.shiftDay(t, 1); setRange(tm, tm, q); }
    else { var k = +q; setRange(t, PH.shiftDay(t, k - 1), q); }
  }

  function open() {
    if (!inited) {
      inited = true;
      var f = $('pFocus');
      PREFS.fillFocus(f, 'label');
      try { var sv = localStorage.getItem('ph-focus'); if (sv && D.intents[sv]) f.value = sv; } catch (e) {}
      quick('tomorrow');
    } else if (picked) quick(picked); /* the app may have stayed open past midnight: Tomorrow must mean tomorrow */
    else render();
  }

  window.PH_PLAN = { open: open };
  window.addEventListener('ph-prefs', function () { if (!inited) return; PREFS.fillFocus($('pFocus'), 'label'); if ($('paneAhead').classList.contains('on')) render(); });
  $('pQuick').addEventListener('click', function (e) { var q = e.target.getAttribute && e.target.getAttribute('data-q'); if (q) quick(q); });
  ['pFrom', 'pTo'].forEach(function (id) {
    $(id).addEventListener('change', function () {
      picked = null;
      Array.prototype.forEach.call(document.querySelectorAll('#pQuick .chip'), function (c) { c.classList.remove('on'); });
      if (id === 'pFrom' && fromStr($('pFrom').value) && fromStr($('pTo').value) && utc(fromStr($('pTo').value)) < utc(fromStr($('pFrom').value))) $('pTo').value = $('pFrom').value;
      render();
    });
  });
  $('pFocus').addEventListener('change', function () { try { localStorage.setItem('ph-focus', $('pFocus').value); } catch (e) {} render(); });
  /* The whole plan as one calendar file: every best hour shown, or only the strongest of each day. Hours that have begun are left out. */
  function planToCalendar(perDay) {
    var now = APP.nowMs(), focus = $('pFocus').value, events = [];
    lastBest.forEach(function (day) {
      day.filter(function (b) { return b.start > now; }).slice(0, perDay).forEach(function (b) { events.push(eventFor(b, focus)); });
    });
    if (!events.length) { $('pMsg2').textContent = 'There are no best hours still ahead in this plan.'; return; }
    events.sort(function (a, b) { return a.start - b.start; });
    PREFS.saveCalendarFile(events, 'planetary-hours-plan.ics');
    $('pMsg2').textContent = 'Saved a calendar file with ' + events.length + (events.length > 1 ? ' events' : ' event') + '. Open it to add them to your calendar. For Google Calendar on a computer: Settings, then Import & export.';
  }
  $('pCalAll').addEventListener('click', function () { planToCalendar(99); });
  $('pCalTop').addEventListener('click', function () { planToCalendar(1); });
  $('pCopy').addEventListener('click', function () {
    var m = $('pMsg2');
    if (!lastText) { m.textContent = 'Nothing to copy yet.'; return; }
    var done = function () { m.textContent = 'Plan copied. Paste it into a message or note.'; };
    var fallback = function () {
      try {
        var ta = document.createElement('textarea'); ta.value = lastText; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); document.body.removeChild(ta);
        m.textContent = ok ? 'Plan copied. Paste it into a message or note.' : 'Copy is not available here.';
      } catch (e) { m.textContent = 'Copy is not available here.'; }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(lastText).then(done, fallback); else fallback();
  });
})();
