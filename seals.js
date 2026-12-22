/* Planetary Hours - the Seals screen: planet seals and number squares, the pentacles of Solomon, the Tree of Life and the 72 Names.
   Data in lore.js, hours and number work in engine.js. It opens on the planet of the current hour and follows it until another planet is chosen.
   Nothing is sent anywhere; the pictures are in seals/ and are kept for offline use by sw.js. */
(function () {
  'use strict';
  var D = window.PH_DATA, L = window.PH_LORE, PH = window.PH, APP = window.PH_APP, PREFS = window.PH_PREFS;
  var $ = function (id) { return document.getElementById(id); };
  var VIEWS = [['planet', 'Planet'], ['solomon', 'Solomon'], ['tree', 'Kabbalah'], ['names', '72 Names']];
  var ORDINAL = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th'];
  var view = 'planet', chosen = null, seal = 0, trace = 'none', word = '', sphere = -1, name = -1;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function add(parent) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]); return parent; }
  function button(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function heb(text, cls) { var e = el('span', 'heb' + (cls ? ' ' + cls : ''), text); e.lang = 'he'; e.dir = 'rtl'; return e; }
  function drawing(inner, cls, label) {
    var h = el('div'); h.innerHTML = '<svg viewBox="-45 -45 90 90" class="' + cls + '"' + (label ? ' role="img" aria-label="' + label + '"' : ' aria-hidden="true"') + '>' + inner + '</svg>';
    return h.firstChild;
  }
  function glyph(p) { var h = el('div'); h.innerHTML = '<svg viewBox="0 0 100 100" class="ic" aria-hidden="true">' + D.glyphs[p] + '</svg>'; return h.firstChild; }
  function the(p) { return p === 'Sun' || p === 'Moon' ? 'the ' + p : p; }
  function hourPlanet() { var l = APP.getLoc(); return PH.planetaryHour(APP.nowMs(), l.lat, l.lon, l.tz).planet; }
  function planet() { return chosen || hourPlanet(); }
  function dayText(ms) {
    var tz = APP.getLoc().tz, a = PH.localYMD(ms, tz), b = PH.localYMD(APP.nowMs(), tz), d = Math.round((Date.UTC(a.y, a.m - 1, a.d) - Date.UTC(b.y, b.m - 1, b.d)) / 864e5);
    return d === 0 ? 'today' : d === 1 ? 'tomorrow' : new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'long', month: 'short', day: 'numeric' }).format(new Date(ms));
  }
  function when(h) { var tz = APP.getLoc().tz; return dayText(h.start) + ', ' + PH.fmt12(h.start, tz) + ' to ' + PH.fmt12(h.end, tz); }

  /* ---- save a picture: colour on dark, or black on white for printing ---- */
  function save(source, file, p, print) {
    var S = 1200, c = document.createElement('canvas'), x = c.getContext('2d'), img = new Image();
    var ink = print ? '#000000' : D.planets[p].color, paper = print ? '#ffffff' : '#0d0f17';
    c.width = c.height = S;
    img.onload = function () {
      var k = (S - 140) / Math.max(img.width, img.height), w = img.width * k, h = img.height * k;
      x.drawImage(img, (S - w) / 2, (S - h) / 2, w, h);
      if (typeof source === 'string') { x.globalCompositeOperation = 'source-in'; x.fillStyle = ink; x.fillRect(0, 0, S, S); }
      x.globalCompositeOperation = 'destination-over'; x.fillStyle = paper; x.fillRect(0, 0, S, S);
      c.toBlob(function (b) {
        var a = el('a'), u = URL.createObjectURL(b); a.href = u; a.download = file + (print ? '-print' : '') + '.png';
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
      }, 'image/png');
    };
    img.onerror = function () { $('sMsg').textContent = 'The picture could not be made. Connect to the internet once so the seals can be saved on this device.'; };
    if (typeof source === 'string') { img.src = source; return; }
    /* an SVG on the page: copy it with its styles written out, because a picture has no style sheet */
    var s = source.cloneNode(true), from = source.querySelectorAll('*'), to = s.querySelectorAll('*');
    s.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); s.setAttribute('width', S); s.setAttribute('height', S);
    Array.prototype.forEach.call(from, function (e, i) {
      var q = getComputedStyle(e), t = e.tagName === 'text' || e.tagName === 'tspan', ring = e.closest('.ring');
      var main = e.closest('.cells') ? (print ? '#777777' : '#8a8d99') : ink;
      to[i].setAttribute('style', t ? 'fill:' + (print ? '#555555' : '#f4efe6') + ';font:' + q.fontSize + ' sans-serif;text-anchor:middle;stroke:none'
        : 'fill:' + (ring ? paper : e.closest('.dot') ? ink : 'none') + ';stroke:' + main + ';stroke-width:' + q.strokeWidth + ';stroke-linecap:round;stroke-linejoin:round');
    });
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(s));
  }
  function saveRow(source, file, p) {
    var get = function () { return typeof source === 'function' ? source() : source; };
    return add(el('div', 'btns'), button('b', 'Save picture', function () { save(get(), file, p, false); }), button('b', 'Save for printing', function () { save(get(), file, p, true); }));
  }

  /* ---- when to use it ---- */
  function timeBox(p, title) {
    var l = APP.getLoc(), now = APP.nowMs(), best = PH.nextPlanetHour(p, now, l.lat, l.lon, l.tz, true), next = PH.nextPlanetHour(p, now, l.lat, l.lon, l.tz, false);
    var b = el('div', 'box'), on = function (h) { return h.start <= now; };
    add(b, el('div', 't', 'Traditional time: the day and hour of ' + the(p)), el('div', 'h2', on(best) ? 'Now, until ' + PH.fmt12(best.end, l.tz) : when(best).replace(/^./, function (c) { return c.toUpperCase(); })));
    if (next.start !== best.start) add(b, el('div', 't', on(next) ? 'It is also a ' + p + ' hour now, until ' + PH.fmt12(next.end, l.tz) + '.' : 'Next ' + p + ' hour: ' + when(next) + '.'));
    add(b, button('cal', 'Add to calendar', function () {
      PREFS.addToCalendar({ title: title, start: best.start, end: best.end, details: 'Day and hour of ' + the(p) + '. ' + D.planets[p].trait.replace(/ · /g, ', ') + '.' });
    }));
    return b;
  }

  /* ---- planet seal and number square ---- */
  function squareSvg(p) {
    var g = PH.square(p), n = g.length, c = 90 / n, at = {}, s = '<g class="cells">', i, j;
    for (i = 0; i <= n; i++) s += '<path d="M-45 ' + (i * c - 45).toFixed(2) + 'H45M' + (i * c - 45).toFixed(2) + '-45V45"/>';
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
      var x = (j + .5) * c - 45, y = (i + .5) * c - 45; at[g[i][j]] = [x, y];
      s += '<text x="' + x.toFixed(2) + '" y="' + (y + c * .14).toFixed(2) + '" style="font-size:' + (c * .4).toFixed(2) + 'px">' + g[i][j] + '</text>';
    }
    s += '</g>';
    var w = trace === 'good' || trace === 'spirit' ? L.names[p][trace][1] : trace === 'word' ? word : '', nums = PH.wordNumbers(w, n);
    if (nums.length) {
      var pts = nums.map(function (v) { return at[v].map(function (z) { return z.toFixed(2); }).join(' '); }), a = at[nums[0]], r = Math.min(3, c * .2);
      if (nums.length > 1) s += '<path class="trace" d="M' + pts.join('L') + '"/>';
      var b = at[nums[nums.length - 1]];
      s += '<circle class="trace ring" cx="' + a[0] + '" cy="' + a[1] + '" r="' + r + '"/>';
      if (nums.length > 1) { var q = at[nums[nums.length - 2]], len = Math.hypot(b[0] - q[0], b[1] - q[1]), ux = -(b[1] - q[1]) / len * r * 1.3, uy = (b[0] - q[0]) / len * r * 1.3;
        s += '<path class="trace" d="M' + (b[0] - ux).toFixed(2) + ' ' + (b[1] - uy).toFixed(2) + 'L' + (b[0] + ux).toFixed(2) + ' ' + (b[1] + uy).toFixed(2) + '"/>'; }
    }
    return { svg: drawing(s, 'square', 'Number square of ' + the(p)), nums: nums, n: n };
  }
  function planetView(p, out) {
    var a = el('div', 'box center'), pic = drawing(L.seals[p], 'pseal', 'Seal of ' + the(p));
    add(a, pic, el('div', 'sname', 'Seal of ' + the(p)), el('div', 't', D.planets[p].trait), el('div', 't', 'Metal: ' + L.metals[p].toLowerCase() + '. After Agrippa, 1533.'), saveRow(pic, 'seal-of-' + p.toLowerCase(), p));
    var b = el('div', 'box'), hold = el('div'), note = el('div', 't'), n = PH.square(p).length, sum = n * (n * n + 1) / 2;
    add(b, el('div', 'h', 'Number square of ' + the(p)), el('div', 't', 'Every row, every column and both diagonals add up to ' + sum + '.'));
    var chips = el('div', 'chips'), input = el('input'); input.type = 'text'; input.maxLength = 30; input.value = word; input.placeholder = 'Type a name or a word'; input.setAttribute('aria-label', 'Name or word to trace');
    function draw() {
      var q = squareSvg(p); hold.innerHTML = ''; hold.appendChild(q.svg); note.innerHTML = '';
      input.hidden = trace !== 'word';
      if (trace === 'good' || trace === 'spirit') add(note, el('span', '', (trace === 'good' ? 'Intelligence of ' : 'Spirit of ') + the(p) + ': ' + L.names[p][trace][0] + ' '), heb(L.names[p][trace][1]), el('span', '', '. The line joins the numbers of its Hebrew letters.'));
      else if (trace === 'word') note.textContent = q.nums.length ? 'Numbers: ' + q.nums.join(', ') + '. Letters count A = 1 to I = 9, then start again at J. The circle is the first letter.' : 'Your word becomes a line across the square, your own sigil.';
      Array.prototype.forEach.call(chips.children, function (c) { var on = c.dataset.t === trace; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
    }
    [['none', 'Numbers only'], ['good', 'Intelligence'], ['spirit', 'Spirit'], ['word', 'My own word']].forEach(function (t) {
      var c = button('chip', t[1], function () { trace = t[0]; draw(); if (trace === 'word') input.focus(); }); c.dataset.t = t[0]; chips.appendChild(c);
    });
    input.addEventListener('input', function () { word = input.value; draw(); });
    add(b, chips, input, hold, note, saveRow(function () { return hold.firstChild; }, 'square-of-' + p.toLowerCase(), p)); draw();
    add(out, add(el('div', 'two'), add(el('div'), a, timeBox(p, 'Seal of ' + the(p))), b));
  }

  /* ---- the pentacles of Solomon ---- */
  function file(p, n) { return 'seals/' + p.toLowerCase() + '-' + n + '.webp'; }
  function picture(p, n, cls) {
    if (L.noPicture[p + '-' + n]) return el('div', cls + ' missing', 'No picture');
    var i = el('span', cls); i.setAttribute('role', 'img'); i.setAttribute('aria-label', ORDINAL[n - 1] + ' seal of ' + the(p));
    i.style.webkitMaskImage = i.style.maskImage = 'url("' + file(p, n) + '")'; return i;
  }
  function solomonView(p, out) {
    var all = L.pentacles[p];
    if (seal > all.length) seal = 0;
    if (!seal) {
      add(out, el('p', 'sub', 'The ' + all.length + ' seals, or pentacles, of ' + the(p) + ' in the Key of Solomon. Tap one to read what it was used for.'));
      var g = el('div', 'tiles');
      all.forEach(function (x, i) { g.appendChild(add(button('tile', '', function () { seal = i + 1; render(true); }), picture(p, i + 1, 'pent'), el('span', 'tn', ORDINAL[i] + ' seal'), el('span', 'tu', x[0]))); });
      add(out, g); return;
    }
    var x = all[seal - 1], miss = L.noPicture[p + '-' + seal], a = el('div', 'box center'), b = el('div', 'box'), title = ORDINAL[seal - 1] + ' seal of ' + the(p);
    add(a, picture(p, seal, 'pent big'), el('div', 'sname', title), miss ? el('div', 't', miss) : saveRow(file(p, seal), 'solomon-' + p.toLowerCase() + '-' + seal, p));
    add(b, el('div', 't', 'Traditional use'), el('div', 'h2', x[0]));
    if (x[1]) add(b, el('div', 't gap', 'Verse around it'), el('div', 'h2', x[1]));
    add(b, el('div', 't gap', 'What it shows'), el('div', 'h2', x[2]));
    var move = function (d) { return function () { seal = (seal - 1 + d + all.length) % all.length + 1; render(true); }; };
    add(out, add(el('div', 'chips'), button('chip', 'All seals of ' + the(p), function () { seal = 0; render(true); }), button('chip', 'Previous', move(-1)), button('chip', 'Next', move(1))),
      add(el('div', 'two gaptop'), a, add(el('div'), b, timeBox(p, title))));
  }

  /* ---- Tree of Life ---- */
  function treeView(p, out) {
    var T = L.tree, on = sphere >= 0 ? sphere : T.findIndex(function (t) { return t[4] === p; }), i;
    var s = '<svg viewBox="0 0 300 500" class="tree" role="group" aria-label="Tree of Life">';
    L.paths.forEach(function (q) { var a = T[q[0] - 1], b = T[q[1] - 1]; s += '<path class="tpath' + (q[0] - 1 === on || q[1] - 1 === on ? ' lit' : '') + '" d="M' + a[9] + ' ' + a[10] + 'L' + b[9] + ' ' + b[10] + '"/>'; });
    for (i = 0; i < 10; i++) { var t = T[i], col = t[4] ? D.planets[t[4]].color : '#f4efe6';
      s += '<g class="sph' + (i === on ? ' on' : '') + '" data-s="' + i + '" tabindex="0" role="button" aria-pressed="' + (i === on) + '" aria-label="' + t[0] + ', ' + t[1] + '" style="color:' + col + '"><circle cx="' + t[9] + '" cy="' + t[10] + '" r="33"/>' +
        '<text x="' + t[9] + '" y="' + (t[10] - 1) + '">' + t[0] + '</text><text class="th" x="' + t[9] + '" y="' + (t[10] + 16) + '">' + t[2] + '</text></g>'; }
    var hold = el('div', 'box'); hold.innerHTML = s + '</svg>';
    function pick(e) { var g = e.target.closest('.sph'); if (!g) return; e.preventDefault(); sphere = +g.dataset.s; if (T[sphere][4]) chosen = T[sphere][4]; render(); var f = document.querySelector('.sph.on'); if (f && e.type === 'keydown') f.focus(); }
    hold.addEventListener('click', pick);
    hold.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') pick(e); });
    var x = T[on], b = el('div', 'box');
    add(b, add(el('div', 'sname'), el('span', '', x[0] + ' '), heb(x[2])), el('div', 't', x[1]));
    [['Heaven', x[3]], ['Name of God', x[5], x[6]], ['Archangel', x[7]], ['Order of angels', x[8]]].forEach(function (r) {
      var v = el('div', 'h2', r[1] + ' '); if (r[2]) v.appendChild(heb(r[2])); add(b, el('div', 't gap', r[0]), v);
    });
    add(out, el('p', 'sub', 'The ten sephirot and the 22 paths. Tap a sphere. Seven of them belong to the planets.'), add(el('div', 'two'), hold, add(el('div'), b, x[4] ? timeBox(x[4], x[0] + ', ' + x[1]) : null)));
  }

  /* ---- the 72 Names ---- */
  var SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
  function namesView(p, out) {
    var today = Math.floor(PH.sunLongitude(APP.nowMs()) / 5), n = name < 0 ? today : name, x = L.names72[n], from = n % 6 * 5;
    var b = el('div', 'box center');
    add(b, el('div', 't', n === today ? 'Name of these days, by the place of the Sun' : 'Name ' + (n + 1) + ' of 72'), heb(x[0], 'bigheb'), el('div', 'sname', x[1]), el('div', 'h2', x[2]),
      el('div', 't', (x[3] ? 'Psalm ' + x[3] : 'Genesis 1') + ':' + x[4] + (x[3] ? ', in the Latin numbering' : '')), el('div', 't', 'Sun in ' + SIGNS[Math.floor(n / 6)] + ', ' + from + '° to ' + (from + 5) + '°'));
    if (n !== today) add(b, button('cal', 'Back to today’s name', function () { name = -1; render(true); }));
    var g = el('div', 'n72');
    L.names72.forEach(function (y, i) { var c = add(button(i === n ? 'on' : '', '', function () { name = i; render(true); }), heb(y[0]), el('small', '', i + 1)); c.setAttribute('aria-label', (i + 1) + ', ' + y[1]); g.appendChild(c); });
    add(out, el('p', 'sub', 'Three verses of Exodus (14:19 to 21) have 72 letters each. Read together they give 72 names of three letters, one for each 5 degrees of the Sun’s year.'), add(el('div', 'two'), b, g));
  }

  /* ---- the screen ---- */
  function render(top) {
    var p = planet(), here = hourPlanet(), row = $('sPlanets'), tabs = $('sViews'), out = $('sOut');
    $('paneSeals').style.setProperty('--pc', D.planets[p].color);
    row.innerHTML = ''; tabs.innerHTML = ''; out.innerHTML = ''; $('sMsg').textContent = '';
    row.hidden = view === 'names';
    D.chaldean.forEach(function (q) {
      var b = button('pl' + (q === p ? ' on' : ''), '', function () { chosen = q === here ? null : q; sphere = -1; seal = 0; render(); });
      b.style.color = D.planets[q].color; b.setAttribute('aria-pressed', q === p); add(b, glyph(q), el('span', '', q)); if (q === here) add(b, el('i', '', 'now')); row.appendChild(b);
    });
    VIEWS.forEach(function (v) { var b = button('chip' + (v[0] === view ? ' on' : ''), v[1], function () { view = v[0]; seal = 0; sphere = -1; name = -1; render(); }); b.setAttribute('aria-pressed', v[0] === view); tabs.appendChild(b); });
    ({ planet: planetView, solomon: solomonView, tree: treeView, names: namesView })[view](p, out);
    if (top) $('view').scrollTop = 0;
  }
  /* open(): from the tab bar. open(true): from the Now screen, always on the seal of the hour. */
  function open(fresh) { if (fresh) { view = 'planet'; chosen = null; seal = 0; } render(); }

  /* Keep all pictures for offline use: one at a time, once the app is running, unless the phone saves data. */
  function keep() {
    if (!navigator.serviceWorker || !navigator.serviceWorker.controller || (navigator.connection && navigator.connection.saveData)) return;
    var list = []; D.chaldean.forEach(function (p) { L.pentacles[p].forEach(function (x, i) { if (!L.noPicture[p + '-' + (i + 1)]) list.push(file(p, i + 1)); }); });
    (function next() { var f = list.shift(); if (f) fetch(f).then(function (r) { return r.blob(); }).then(next, function () {}); })();
  }
  setTimeout(keep, 6000);

  window.PH_SEALS = { open: open, hourSeal: function (p) { return drawing(L.seals[p], 'pseal mini'); } };
})();
