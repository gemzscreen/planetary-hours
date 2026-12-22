/* Planetary Hours - the user's own choices that change the guidance: focus areas, working hours and calendar.
   Loaded after data.js, engine.js and app.js, before plan.js and guide.js. Saved on the device only (localStorage).
   Fires a "ph-prefs" event on window after every change so the open screen can redraw. */
(function () {
  'use strict';
  var D = window.PH_DATA, PH = window.PH, APP = window.PH_APP;
  var MAX_FOCUS = 8;
  function get(k, def) { try { var v = localStorage.getItem(k); return v == null ? def : v; } catch (e) { return def; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function changed() { window.dispatchEvent(new Event('ph-prefs')); }

  /* ---- own focus areas: [{id, name, p1, p2, any}] become extra entries of D.intents ---- */
  var own = [];
  function known(p) { return D.chaldean.indexOf(p) >= 0; }
  try {
    var raw = JSON.parse(get('ph-focuses', '[]'));
    if (Array.isArray(raw)) own = raw.filter(function (f) { return f && /^own-/.test(f.id) && f.name && known(f.p1) && (!f.p2 || known(f.p2)); }).slice(0, MAX_FOCUS);
  } catch (e) {}
  function install(f) {
    var scores = {};
    D.chaldean.forEach(function (p) { scores[p] = p === f.p1 ? 4 : p === f.p2 ? 3 : 1; });
    D.intents[f.id] = { label: f.name, short: f.name, scores: scores, anytime: !!f.any, own: true };
  }
  own.forEach(install);
  function saveOwn() { put('ph-focuses', JSON.stringify(own)); changed(); }
  /* Returns an error message, or '' when added. */
  function addFocus(name, p1, p2, any) {
    name = String(name || '').trim().slice(0, 28);
    if (!name) return 'Type a name first, for example "Site inspection".';
    if (own.length >= MAX_FOCUS) return 'You have ' + MAX_FOCUS + ' focus areas. Remove one to add another.';
    var low = name.toLowerCase();
    if (Object.keys(D.intents).some(function (k) { return D.intents[k].short.toLowerCase() === low; })) return 'There is already a focus area with that name.';
    var f = { id: 'own-' + Date.now().toString(36), name: name, p1: p1, p2: p2 === p1 ? '' : p2, any: !!any };
    own.push(f); install(f); saveOwn();
    return '';
  }
  function removeFocus(id) { own = own.filter(function (f) { return f.id !== id; }); delete D.intents[id]; saveOwn(); }
  /* The built-in focus a planet suits best; tasks keep working when their focus area is removed. */
  function builtInFor(planet) {
    var best = 'docs', top = -1;
    Object.keys(D.intents).forEach(function (k) { var i = D.intents[k]; if (!i.own && i.scores[planet] > top) { top = i.scores[planet]; best = k; } });
    return best;
  }
  /* Fill a <select> with every focus. `extra` = [[value, text]] goes first. Keeps the choice when it still exists. */
  function fillFocus(sel, prop, extra) {
    var was = sel.value; sel.innerHTML = '';
    (extra || []).concat(Object.keys(D.intents).map(function (k) { return [k, D.intents[k][prop]]; })).forEach(function (x) {
      var o = document.createElement('option'); o.value = x[0]; o.textContent = x[1]; sel.appendChild(o);
    });
    if (was) sel.value = was;
    if (!sel.value) sel.selectedIndex = 0;
  }

  /* ---- working hours ---- */
  function mins(s) { var m = /^(\d{2}):(\d{2})$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : NaN; }
  function work() {
    var a = mins(get('ph-work-from', '07:00')), b = mins(get('ph-work-to', '17:00'));
    return b - a >= 60 ? { from: a, to: b } : { from: 420, to: 1020 };
  }
  function setWork(a, b) {
    if (!(mins(b) - mins(a) >= 60)) return 'The end must be at least an hour after the start.';
    put('ph-work-from', a); put('ph-work-to', b); changed(); return '';
  }
  function mode() { return get('ph-hours', 'work') === 'all' ? 'all' : 'work'; }
  function setMode(m) { put('ph-hours', m); changed(); }
  /* The working window of civil date o as {from, to} in UTC ms, or null when all 24 hours count (also for focuses such as rest). */
  function windowFor(o, focus) {
    if (mode() === 'all' || (focus && D.intents[focus].anytime)) return null;
    var w = work(), tz = APP.getLoc().tz;
    return { from: PH.localMs(o, w.from, tz), to: PH.localMs(o, w.to, tz) };
  }
  function workText() {
    var w = work(), t = function (m) { return PH.fmt12(Date.UTC(2026, 0, 1, 0, m), 'UTC'); };
    return t(w.from) + ' to ' + t(w.to);
  }

  /* ---- add to calendar: Google Calendar in the browser, or an .ics file for Apple, Outlook and others ---- */
  function calendar() { var c = get('ph-cal', ''); return c === 'google' || c === 'file' ? c : (/Android/i.test(navigator.userAgent) ? 'google' : 'file'); }
  function clickLink(a) { document.body.appendChild(a); a.click(); document.body.removeChild(a); }
  function saveCalendarFile(events, name) {
    var a = document.createElement('a'), url = URL.createObjectURL(new Blob([PH.icsText(events, Date.now())], { type: 'text/calendar;charset=utf-8' }));
    a.href = url; a.download = name; clickLink(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }
  function addToCalendar(ev) {
    if (calendar() !== 'google') { saveCalendarFile(ev, 'planetary-hour.ics'); return; }
    var a = document.createElement('a'); a.href = PH.googleCalendarUrl(ev); a.target = '_blank'; a.rel = 'noopener noreferrer'; clickLink(a);
  }

  window.PH_PREFS = {
    get: get, put: put, ownFocuses: function () { return own.slice(); }, addFocus: addFocus, removeFocus: removeFocus, builtInFor: builtInFor, fillFocus: fillFocus,
    workFrom: function () { return get('ph-work-from', '07:00'); }, workTo: function () { return get('ph-work-to', '17:00'); }, setWork: setWork, workText: workText,
    mode: mode, setMode: setMode, windowFor: windowFor,
    calendar: calendar, setCalendar: function (c) { put('ph-cal', c); }, addToCalendar: addToCalendar, saveCalendarFile: saveCalendarFile
  };
})();
