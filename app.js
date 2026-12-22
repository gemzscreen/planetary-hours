/* Planetary Hours - app shell: location, clock, refresh, keep awake, versions, install. The screens are in guide.js and plan.js. No inline scripts (content security policy). */
(function () {
  'use strict';
  var D = window.PH_DATA, PH = window.PH;
  var $ = function (id) { return document.getElementById(id); };

  function validTz(z) { try { if (!z) return false; new Intl.DateTimeFormat('en-US', { timeZone: z }); return true; } catch (e) { return false; } }
  function deviceTz() { var z = ''; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {} return validTz(z) ? z : DEFAULT.tz; }
  var DEFAULT = { name: 'Iligan City, PH', lat: 8.2280, lon: 124.2452, tz: 'Asia/Manila' };
  var loc = { name: DEFAULT.name, lat: DEFAULT.lat, lon: DEFAULT.lon, tz: DEFAULT.tz };
  try {
    var s = JSON.parse(localStorage.getItem('ph-loc') || 'null');
    if (s && isFinite(s.lat) && isFinite(s.lon)) loc = { name: String(s.name || 'My location'), lat: +s.lat, lon: +s.lon, tz: validTz(s.tz) ? s.tz : deviceTz() };
  } catch (e) {}
  var wake = null, deferredPrompt = null;

  /* Test hook for the Playwright check: #t=2026-12-02T14:30:00Z pins the clock. */
  function nowMs() {
    var q = (location.hash.match(/^#t=(.+)$/) || [])[1];
    if (q && !isNaN(Date.parse(q))) return Date.parse(q);
    return Date.now();
  }

  /* ---- refresh: fetch the newest app files, then reload ---- */
  function refreshApp() {
    $('refresh').classList.add('spin');
    var go = function () { location.reload(); };
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) { setTimeout(go, 350); return; }
    navigator.serviceWorker.getRegistration().then(function (reg) {
      if (!reg) return;
      return reg.update().then(function () {
        var w = reg.installing || reg.waiting;
        if (!w || w.state === 'activated') return;
        return new Promise(function (res) {
          var to = setTimeout(res, 4000);
          w.addEventListener('statechange', function () { if (w.state === 'activated') { clearTimeout(to); res(); } });
        });
      });
    }).catch(function () {}).then(function () { setTimeout(go, 250); });
  }
  $('refresh').addEventListener('click', refreshApp);

  /* ---- settings ---- */
  function fillSettings() {
    var city = $('city'); city.innerHTML = '';
    D.cities.forEach(function (c, i) { var o = document.createElement('option'); o.value = i; o.textContent = c[0]; city.appendChild(o); });
    var cu = document.createElement('option'); cu.value = 'custom'; cu.textContent = 'Custom coordinates'; city.appendChild(cu);
    var tzSel = $('tz'); tzSel.innerHTML = '';
    var zones = [];
    try { zones = Intl.supportedValuesOf('timeZone'); } catch (e) {}
    if (!zones.length) { var seen = {}; D.cities.forEach(function (c) { if (!seen[c[3]]) { seen[c[3]] = 1; zones.push(c[3]); } }); zones.push('UTC'); }
    /* browsers list different zone names; the presets, the saved zone and the device's own must always be there */
    D.cities.map(function (c) { return c[3]; }).concat(loc.tz, deviceTz()).forEach(function (z) { if (zones.indexOf(z) < 0) zones.push(z); });
    zones.forEach(function (z) { var o = document.createElement('option'); o.value = z; o.textContent = z.replace(/_/g, ' '); tzSel.appendChild(o); });
  }
  function syncFields() {
    $('lat').value = loc.lat; $('lon').value = loc.lon; $('tz').value = loc.tz;
    var i = -1; D.cities.forEach(function (c, k) { if (c[0] === loc.name) i = k; });
    $('city').value = i >= 0 ? i : 'custom';
  }
  $('city').addEventListener('change', function (e) {
    if (e.target.value === 'custom') return;
    var c = D.cities[+e.target.value];
    $('lat').value = c[1]; $('lon').value = c[2]; $('tz').value = c[3];
  });
  ['lat', 'lon'].forEach(function (id) { $(id).addEventListener('input', function () { $('city').value = 'custom'; }); });

  $('geo').addEventListener('click', function () {
    var msg = $('msg'); msg.textContent = 'Asking your device for its location…';
    if (!navigator.geolocation) { msg.textContent = 'Location is not available here — pick a city or type coordinates.'; return; }
    navigator.geolocation.getCurrentPosition(function (pos) {
      $('lat').value = pos.coords.latitude.toFixed(4);
      $('lon').value = pos.coords.longitude.toFixed(4);
      $('tz').value = deviceTz();
      $('city').value = 'custom';
      msg.textContent = 'Got it. Press Save.';
    }, function () { msg.textContent = 'Location was blocked — pick a city or type your coordinates instead.'; }, { timeout: 8000, maximumAge: 600000 });
  });
  /* "4.9031", "4,9031" and "−4.9" are all fine; anything else is refused instead of being cut short. */
  function coord(id) {
    var s = $(id).value.trim().replace(/^\u2212/, '-').replace(',', '.').replace(/\s*°$/, '');
    return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(s) ? +s : NaN;
  }
  $('save').addEventListener('click', function () {
    var lat = coord('lat'), lon = coord('lon');
    if (!(lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180)) {
      $('msg').textContent = 'Enter a latitude from −90 to 90 and a longitude from −180 to 180 (east is positive).'; return;
    }
    if (!validTz($('tz').value)) { $('msg').textContent = 'Choose a time zone.'; return; }
    var ci = $('city').value;
    loc = { name: ci === 'custom' ? lat.toFixed(2) + '°, ' + lon.toFixed(2) + '°' : D.cities[+ci][0], lat: lat, lon: lon, tz: $('tz').value };
    try { localStorage.setItem('ph-loc', JSON.stringify(loc)); } catch (e) {}
    $('msg').textContent = 'Saved: ' + loc.name + '.';
    try { window.dispatchEvent(new Event('ph-loc')); } catch (e) {}
  });
  /* ---- keep awake ---- */
  function setAwake(on) {
    try {
      if (on && 'wakeLock' in navigator) {
        navigator.wakeLock.request('screen').then(function (w) { wake = w; w.addEventListener('release', function () { wake = null; }); })
          .catch(function () { $('msg').textContent = 'Keeping the screen awake is not available here.'; $('awake').checked = false; });
      } else if (on) {
        $('msg').textContent = 'Keeping the screen awake is not available here.'; $('awake').checked = false;
      } else if (wake) { wake.release(); wake = null; }
    } catch (e) {}
  }
  try { $('awake').checked = localStorage.getItem('ph-awake') === '1'; if ($('awake').checked) setAwake(true); } catch (e) {}
  $('awake').addEventListener('change', function (e) {
    try { localStorage.setItem('ph-awake', e.target.checked ? '1' : '0'); } catch (_) {}
    setAwake(e.target.checked);
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { if ($('awake').checked && !wake) setAwake(true); }
  });

  /* ---- version, changelog, install ---- */
  function showVersions() {
    var n = $('news');
    if (n.classList.toggle('open') && !n.innerHTML) {
      n.innerHTML = CHANGELOG.map(function (e) {
        return '<h3>v' + e.v + ' · ' + e.date + '</h3><ul>' + e.items.map(function (t) { return '<li>' + t.replace(/</g, '&lt;') + '</li>'; }).join('') + '</ul>';
      }).join('');
    }
  }
  $('btnVer').addEventListener('click', showVersions);
  $('btnVer').textContent = 'v' + APP.version;

  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredPrompt = e; $('installBtn').style.display = 'inline-block'; });
  $('installBtn').addEventListener('click', function () {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function () { deferredPrompt = null; $('installBtn').style.display = 'none'; });
  });
  window.addEventListener('appinstalled', function () { $('installBtn').style.display = 'none'; });

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }

  window.PH_APP = { getLoc: function () { return loc; }, nowMs: nowMs, syncFields: syncFields };

  fillSettings(); syncFields();
})();
