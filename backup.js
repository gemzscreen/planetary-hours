/* Planetary Hours - backup, restore and the move to a new web address.
   Everything the app saves lives in localStorage, which belongs to one web address on one device. A backup is a small JSON file
   with those values. The same data, carried in the part of a link after #, takes them to a new address (that part is never sent
   to a server). Nothing is replaced before the user confirms. The reading and checking has no DOM, for test/t_engine.js. */
(function (root) {
  'use strict';
  var KEYS = ['ph-loc', 'ph-tasks', 'ph-focuses', 'ph-focus', 'ph-gfocus', 'ph-tkind', 'ph-home', 'ph-alerts', 'ph-alert-focus', 'ph-chime',
    'ph-work-from', 'ph-work-to', 'ph-hours', 'ph-cal', 'ph-awake', 'ph-myseals'];
  var MAX = 300000;

  function make(read, version, now) {
    var data = {};
    KEYS.forEach(function (k) { var v = read(k); if (v != null) data[k] = v; });
    return JSON.stringify({ app: 'planetary-hours', format: 1, version: version, saved: new Date(now).toISOString(), data: data });
  }
  function list(s) { try { var a = JSON.parse(s); return Array.isArray(a) ? a : null; } catch (e) { return null; } }
  /* Checks a backup. Returns {error} or {data, saved, tasks, focuses, place}. Unknown keys are dropped. */
  function read(text) {
    var bad = { error: 'This is not a Planetary Hours backup.' }, b, data = {};
    if (typeof text !== 'string' || text.length > MAX) return bad;
    try { b = JSON.parse(text); } catch (e) { return bad; }
    if (!b || b.app !== 'planetary-hours' || !b.data || typeof b.data !== 'object') return bad;
    if (b.format !== 1) return { error: 'This backup is from a newer version. Refresh the app first.' };
    KEYS.forEach(function (k) { if (typeof b.data[k] === 'string') data[k] = b.data[k]; });
    var broken = { error: 'This backup is damaged, so nothing was changed.' }, tasks = [], focuses = [], place = '';
    if (data['ph-tasks'] != null) {
      tasks = list(data['ph-tasks']);
      if (!tasks || !tasks.every(function (t) { return t && typeof t.text === 'string' && typeof t.kind === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.date); })) return broken;
    }
    if (data['ph-focuses'] != null) {
      focuses = list(data['ph-focuses']);
      if (!focuses || !focuses.every(function (f) { return f && typeof f.name === 'string' && typeof f.p1 === 'string'; })) return broken;
    }
    if (data['ph-loc'] != null) {
      try {
        var l = JSON.parse(data['ph-loc']);
        if (!(l.lat >= -90 && l.lat <= 90 && l.lon >= -180 && l.lon <= 180)) return broken;
        new Intl.DateTimeFormat('en-US', { timeZone: l.tz }); place = String(l.name || '');
      } catch (e) { return broken; }
    }
    return { data: data, saved: isNaN(Date.parse(b.saved)) ? null : Date.parse(b.saved), tasks: tasks.length, focuses: focuses.length, place: place };
  }
  /* Text to and from the URL-safe form used in the move link. */
  function pack(text) {
    var bin = ''; new TextEncoder().encode(text).forEach(function (c) { bin += String.fromCharCode(c); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unpack(s) {
    try { return new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), function (c) { return c.charCodeAt(0); })); } catch (e) { return ''; }
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = { make: make, read: read, pack: pack, unpack: unpack }; return; }

  /* ---- interface ---- */
  var $ = function (id) { return document.getElementById(id); };
  var AT = 'ph-backup-at';
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function current() { return make(get, root.APP.version, Date.now()); }
  function day(ms) { return new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(ms)); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function say(t) { $('bMsg').textContent = t; }
  function showLast() { var t = +get(AT); $('bLast').textContent = t ? 'Last backup: ' + day(t) + '.' : 'No backup made on this device yet.'; }

  function saved() { try { localStorage.setItem(AT, String(Date.now())); } catch (e) {} showLast(); say('Backup saved. Keep the file somewhere safe, such as your cloud drive.'); }
  function download(file) {
    var a = document.createElement('a'), url = URL.createObjectURL(file);
    a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    saved();
  }
  $('bSave').addEventListener('click', function () {
    var file = new File([current()], 'planetary-hours-backup-' + new Date().toISOString().slice(0, 10) + '.json', { type: 'application/json' });
    /* an installed iPhone or iPad app cannot download reliably; its share sheet has Save to Files */
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    if (ios && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file] }).then(saved, function (e) { if (e && e.name !== 'AbortError') download(file); });
    } else download(file);
  });

  /* Ask first, then replace what is saved here and start again. */
  function offer(b, title) {
    var parts = [plural(b.tasks, 'task'), plural(b.focuses, 'focus area')]; if (b.place) parts.push('location ' + b.place);
    $('dTitle').textContent = title;
    $('dText').textContent = 'It has ' + parts.join(', ') + ' and your settings' + (b.saved ? ', saved ' + day(b.saved) : '') + '. This replaces the tasks and settings in this app now.';
    $('dYes').onclick = function () {
      try {
        KEYS.forEach(function (k) { if (b.data[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, b.data[k]); });
      } catch (e) { $('ask').close(); say('This browser does not allow saving, so nothing could be restored.'); return; }
      location.reload();
    };
    $('ask').showModal();
  }
  $('dNo').addEventListener('click', function () { $('ask').close(); });
  $('bOpen').addEventListener('click', function () { $('bFile').value = ''; $('bFile').click(); });
  $('bFile').addEventListener('change', function () {
    var f = $('bFile').files[0]; if (!f) return;
    if (f.size > MAX) { say('This is not a Planetary Hours backup.'); return; }
    f.text().then(function (t) { var b = read(t); if (b.error) say(b.error); else { say(''); offer(b, 'Restore this backup?'); } }, function () { say('The file could not be read.'); });
  });
  showLast();

  /* ---- arriving from the old address with #move=... ---- */
  var m = /^#move=([\w-]+)$/.exec(location.hash);
  if (m) {
    try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {}
    var b = read(unpack(m[1]));
    if (!b.error) offer(b, 'Bring in your tasks and settings from the old address?');
  }

  /* ---- at the old address, once it forwards to the new one: offer the move. sw.js keeps this app opening here until then.
     HEAD goes past the service worker to the server. The new address must answer too before the offer shows. ---- */
  function checkMove() {
    var home = root.APP.home;
    if (!home || location.origin === new URL(home).origin || !/\.github\.io$/.test(location.hostname)) return;
    fetch('VERSION', { method: 'HEAD', redirect: 'manual', cache: 'no-store' }).then(function (r) {
      if (r.type !== 'opaqueredirect') return;
      return fetch(home + 'VERSION', { mode: 'no-cors', cache: 'no-store' }).then(function () { $('moved').hidden = false; });
    }).catch(function () {});
  }
  $('moveGo').addEventListener('click', function () { location.href = root.APP.home + '#move=' + pack(current()); });
  checkMove();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) checkMove(); });
})(typeof window !== 'undefined' ? window : globalThis);
