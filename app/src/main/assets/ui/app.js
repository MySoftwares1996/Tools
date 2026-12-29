(function () {
  'use strict';
  var N = window.Native;
  var root = document.getElementById('app');
  var overlay = document.getElementById('overlay');
  var toastEl = document.getElementById('toast');

  var S = { sort: 'az', screen: 'lock', tab: 'vault', cards: [], notes: [], dates: [], qr: null, entries: [], filter: 'all', q: '', info: {}, banner: null, checked: false };

  var IC = {
    vault: '<path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z"/><path d="M9.5 12l2 2 3.5-4"/>',
    notes: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
    dates: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>',
    ids: '<rect x="3" y="6" width="18" height="13" rx="3"/><circle cx="9" cy="12" r="2"/><path d="M6.5 16.5c.6-1.6 4.4-1.6 5 0M14 11h4M14 14.5h3"/>',
    scan: '<path d="M4 8V6a2 2 0 012-2h2M16 4h2a2 2 0 012 2v2M20 16v2a2 2 0 01-2 2h-2M8 20H6a2 2 0 01-2-2v-2"/><path d="M4 12h16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', dots: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/>',
    pin: '<path d="M9 4h6l-1 5 3 3v1.5H7V12l3-3z"/><path d="M12 13.5V20"/>',
    trash: '<path d="M4.5 7h15M9.5 7V5.2c0-.7.5-1.2 1.2-1.2h2.6c.7 0 1.2.5 1.2 1.2V7M6.5 7l.8 11.3c.1 1 .9 1.7 1.9 1.7h5.6c1 0 1.8-.7 1.9-1.7L17.5 7"/>',
    share: '<path d="M12 15V4M8 7.5L12 3.5l4 4"/><path d="M6.5 11H6a2 2 0 00-2 2v5a2 2 0 002 2h12a2 2 0 002-2v-5a2 2 0 00-2-2h-.5"/>',
    qr: '<path d="M4 8V6a2 2 0 012-2h2M16 4h2a2 2 0 012 2v2M20 16v2a2 2 0 01-2 2h-2M8 20H6a2 2 0 01-2-2v-2"/><path d="M8 11h8M8 14h5"/>',
    star: '<path d="M12 3.6l2.5 5.2 5.6.8-4.1 4 1 5.6-5-2.7-5 2.7 1-5.6-4.1-4 5.6-.8z"/>', starfill: '<path d="M12 3.6l2.5 5.2 5.6.8-4.1 4 1 5.6-5-2.7-5 2.7 1-5.6-4.1-4 5.6-.8z"/>',
    pencil: '<path d="M4 20l1-4L16.5 4.5a2 2 0 012.8 0l.2.2a2 2 0 010 2.8L8 19z"/><path d="M14.5 6.5l3 3"/>',
    more: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
    tune: '<path d="M4 8h9M18 8h2M4 16h2M11 16h9"/><circle cx="15.5" cy="8" r="2.4"/><circle cx="8.5" cy="16" r="2.4"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="3"/><path d="M15.5 8.5V7a3 3 0 00-3-3H7a3 3 0 00-3 3v5.5a3 3 0 003 3h1.5"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    upright: '<path d="M7 17L17 7M9 7h8v8"/>', chevron: '<path d="M9 5l7 7-7 7"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/><circle cx="12" cy="15.5" r="1.2"/>'
  };
  function svg(k, size) { return '<svg class="ic" width="' + (size || 24) + '" height="' + (size || 24) + '" viewBox="0 0 24 24" fill="' + (/fill$/.test(k) ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; }
  /* gentle haptic tick (needs the newer app; silently ignored otherwise) */
  function tick(kind) { try { if (S.info.haptics !== false && S.info.haptics !== 0 && N.haptic) N.haptic(kind || 0); } catch (e) { } }
  var TICKS = { tab: 0, filter: 0, toggleSort: 0, fav: 0, copyUser: 1, copySecret: 1, copyNum: 1, copyTotp: 1, tune: 0, pick: 0, moreOpt: 0, gen: 0, pinNote: 0, reveal: 0, setS: 0, gopt: 0, del: 2, delNote: 2, delDate: 2 };
  function oops(msg) { tick(2); toast(msg); }   // something is missing: a firmer buzz than a normal tap
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(msg, action) {
    toastEl.textContent = msg; toastEl.classList.add('on');
    toastEl.classList.toggle('act', !!action);
    if (action) {
      var b = document.createElement('button'); b.textContent = action.label;
      b.onclick = function () { clearTimeout(toast.t); toastEl.classList.remove('on'); action.fn(); };
      toastEl.appendChild(b);
    }
    clearTimeout(toast.t); toast.t = setTimeout(function () { toastEl.classList.remove('on'); }, action ? 6000 : 2600);
  }
  var LABELS = { edit: 'Edit', open: 'Open and fill', copyUser: 'Copy username', copySecret: 'Copy secret', reveal: 'Show or hide',
    menu: 'Menu', tune: 'Filter and sort', scanMore: 'More options', fav: 'Favourite', pin: 'Pin note', toggleSecret: 'Show or hide', shareScan: 'Share', delScan: 'Delete scan', copyNum: 'Copy number', revealNum: 'Show or hide', clearQ: 'Clear search' };
  function a11y(root) {
    [].forEach.call((root || document).querySelectorAll('button[data-a]'), function (b) {
      if (!b.getAttribute('aria-label') && LABELS[b.dataset.a] && !/[A-Za-z]{3}/.test(b.textContent)) b.setAttribute('aria-label', LABELS[b.dataset.a]);
    });
  }
  function focusField(id) { var el = document.getElementById(id); if (el) setTimeout(function () { el.focus(); }, 350); }
  function updateBadge() {
    var n = S.dates.filter(function (d) { return nextOcc(d).days <= 7; }).length;
    var b = document.querySelector('[data-t=dates]'); if (!b) return;
    var i = b.querySelector('.badge'); if (i) i.remove();
    if (n) { i = document.createElement('i'); i.className = 'badge'; i.textContent = n; b.querySelector('span').appendChild(i); }
  }
  function tiles(scope) {
    [].forEach.call((scope || document).querySelectorAll('.card h3, .big h3'), function (h) {
      if (h.querySelector('.tile')) return;
      var n = h.firstChild; if (!n || n.nodeType !== 3) return;
      var m = n.nodeValue.match(/^(\p{Extended_Pictographic}\uFE0F?)[\s\u00a0]*/u); if (!m) return;
      var t = document.createElement('span'); t.className = 'tile'; t.textContent = m[1]; t.style.setProperty('--h', (m[1].codePointAt(0) * 37) % 360);
      n.nodeValue = n.nodeValue.slice(m[0].length); h.insertBefore(t, n);
    });
  }
  function miniBar() {
    var mb = document.getElementById('minibar'), h = document.querySelector('#app h1');
    if (!mb) return; mb.firstChild.textContent = h ? h.textContent : ''; mb.classList.remove('on');
  }
  /* keyboard open: the tab bar and + make room for what you are typing or searching */
  var fullH = window.innerHeight, fullW = window.innerWidth;
  function keyboard() {
    if (window.innerWidth !== fullW) { fullW = window.innerWidth; fullH = window.innerHeight; } else fullH = Math.max(fullH, window.innerHeight);
    document.documentElement.classList.toggle('kb', window.innerHeight < fullH - 140);
  }
  window.addEventListener('resize', keyboard);
  var lastY = 0;
  window.addEventListener('scroll', function () {
    var fab = document.querySelector('.fab'), y = window.scrollY;
    if (fab && Math.abs(y - lastY) > 6) fab.classList.toggle('away', y > lastY && y > 40 && y + window.innerHeight < document.documentElement.scrollHeight - 30);
    lastY = y;
    var mb = document.getElementById('minibar'); if (!mb) return;
    mb.classList.toggle('on', window.scrollY > 56 && !!mb.firstChild.textContent);
  }, { passive: true });
  function loadAll() { loadEntries(); loadNotes(); loadDates(); loadCards(); }
  var AUD = null;
  function loadEntries() { AUD = null; try { S.entries = JSON.parse(N.list()); } catch (e) { S.entries = []; } }
  function refreshInfo() { try { S.info = JSON.parse(N.state()); } catch (e) { S.info = {}; } applyTheme(); }
  function loadCards() { try { S.cards = JSON.parse(N.cards()); } catch (e) { S.cards = []; } }
  var KINDS = { aadhaar: ['🪪', 'Aadhaar'], pan: ['💳', 'PAN card'], licence: ['🚗', 'Driving licence'], passport: ['🛂', 'Passport'],
    voter: ['🗳️', 'Voter ID'], photo: ['🖼️', 'Photo'], other: ['📄', 'Other'] };
  var draft = null;   // card being edited: new photos are deleted again if you cancel
  function loadNotes() { try { S.notes = JSON.parse(N.notes()); } catch (e) { S.notes = []; } }
  function loadDates() { try { S.dates = JSON.parse(N.dates()); } catch (e) { S.dates = []; } }
  var MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function uid() { return window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random(); }
  function nextOcc(d) {
    var t = new Date(); t.setHours(0, 0, 0, 0);
    function mk(y) { return new Date(y, d.month - 1, Math.min(d.day, new Date(y, d.month, 0).getDate())); }
    var o = mk(t.getFullYear()); if (o < t) o = mk(t.getFullYear() + 1);
    return { date: o, days: Math.round((o - t) / 864e5) };
  }
  /* ---------- generator (secure random, rejection sampling: no modulo bias) ---------- */
  var G = { upper: true, lower: true, digits: true, symbols: true, pinLen: 6 };
  var CLS = { upper: 'ABCDEFGHJKLMNPQRSTUVWXYZ', lower: 'abcdefghijkmnopqrstuvwxyz', digits: '23456789', symbols: '!@#$%^&*-_=+?' };
  function rnd(n) {
    var a = new Uint32Array(1), max = Math.floor(4294967296 / n) * n;
    do { crypto.getRandomValues(a); } while (a[0] >= max);
    return a[0] % n;
  }
  function genPassword(len) {
    var sets = Object.keys(CLS).filter(function (k) { return G[k]; }).map(function (k) { return CLS[k]; });
    if (!sets.length) return '';
    var pool = sets.join(''), out = sets.map(function (s) { return s[rnd(s.length)]; });
    while (out.length < len) out.push(pool[rnd(pool.length)]);
    for (var i = out.length - 1; i > 0; i--) { var j = rnd(i + 1), t = out[i]; out[i] = out[j]; out[j] = t; }   // shuffle
    return out.join('');
  }
  function weakPin(p) {
    if (/^(\d)\1+$/.test(p)) return true;
    var up = true, down = true;
    for (var i = 1; i < p.length; i++) { var d = +p[i] - +p[i - 1]; if (d !== 1) up = false; if (d !== -1) down = false; }
    return up || down;
  }
  function genPin(len) {
    var p;
    do { p = ''; for (var i = 0; i < len; i++) p += rnd(10); } while (weakPin(p));
    return p;
  }
  function strengthText(v, type) {
    if (!v) return '';
    if (type === 'BANK') return /^\d+$/.test(v) && !weakPin(v) && v.length >= 4 ? '✓ Looks good' : 'Easy to guess';
    var pool = (/[a-z]/.test(v) ? 26 : 0) + (/[A-Z]/.test(v) ? 26 : 0) + (/\d/.test(v) ? 10 : 0) + (/[^A-Za-z0-9]/.test(v) ? 20 : 0);
    var bits = v.length * Math.log(pool || 1) / Math.LN2;
    return bits < 50 ? 'Weak' : bits < 80 ? 'Good' : 'Strong';
  }
  /* ---------- photo editor: filters + rotate, for scans (many pages -> PDF) and ID photos ---------- */
  var E = null;
  var FILTERS = [['original', 'Original'], ['auto', 'Auto'], ['gray', 'Gray'], ['bw', 'B&W'], ['vivid', 'Vivid']];
  function clamp(v) { return v < 0 ? 0 : v > 255 ? 255 : v; }
  function applyFilter(c, f) {
    if (f === 'original') return;
    var ctx = c.getContext('2d'), w = c.width, h = c.height, im = ctx.getImageData(0, 0, w, h), d = im.data, i, n = d.length;
    if (f === 'gray') { for (i = 0; i < n; i += 4) { var g = .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]; d[i] = d[i + 1] = d[i + 2] = g; } }
    else if (f === 'auto' || f === 'vivid') {
      // stretch each colour channel on its own: removes the colour cast of paper and lamp light
      var H = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)], tot = w * h, lo = [0, 0, 0], hi = [255, 255, 255], k;
      for (i = 0; i < n; i += 4) { H[0][d[i]]++; H[1][d[i + 1]]++; H[2][d[i + 2]]++; }
      for (k = 0; k < 3; k++) {
        var acc = 0, v; for (v = 0; v < 255; v++) { acc += H[k][v]; if (acc > tot * .01) break; } lo[k] = v;
        acc = 0; for (v = 255; v > 0; v--) { acc += H[k][v]; if (acc > tot * .01) break; } hi[k] = Math.max(v, lo[k] + 40);
      }
      var sat = f === 'vivid' ? 1.3 : 1.0;
      for (i = 0; i < n; i += 4) {
        var r = (d[i] - lo[0]) * 255 / (hi[0] - lo[0]), gg = (d[i + 1] - lo[1]) * 255 / (hi[1] - lo[1]), b = (d[i + 2] - lo[2]) * 255 / (hi[2] - lo[2]);
        var y = .299 * r + .587 * gg + .114 * b;
        d[i] = clamp(y + (r - y) * sat); d[i + 1] = clamp(y + (gg - y) * sat); d[i + 2] = clamp(y + (b - y) * sat);
      }
    } else if (f === 'bw') {
      // estimate the paper brightness from a blurred, shrunken copy, then make text black and paper white
      var sm = document.createElement('canvas'); sm.width = Math.max(8, w >> 4); sm.height = Math.max(8, h >> 4);
      var sx = sm.getContext('2d'); sx.imageSmoothingQuality = 'high'; sx.drawImage(c, 0, 0, sm.width, sm.height);
      var bgc = document.createElement('canvas'); bgc.width = w; bgc.height = h;
      var bx = bgc.getContext('2d'); bx.imageSmoothingQuality = 'high'; bx.drawImage(sm, 0, 0, w, h);
      var bg = bx.getImageData(0, 0, w, h).data;
      for (i = 0; i < n; i += 4) {
        var gy = .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2], bgy = .299 * bg[i] + .587 * bg[i + 1] + .114 * bg[i + 2] + 1;
        var norm = Math.min(255, gy * 255 / bgy), o = clamp((norm - 140) * 255 / 90);
        d[i] = d[i + 1] = d[i + 2] = o;
      }
    }
    ctx.putImageData(im, 0, 0);
  }
  function renderTo(img, rot, filter, maxDim, crop) {
    var w = img.naturalWidth, h = img.naturalHeight, s = Math.min(1, maxDim / Math.max(w, h)), cw = Math.round(w * s), ch = Math.round(h * s);
    var c = document.createElement('canvas'), swap = rot % 180 !== 0; c.width = swap ? ch : cw; c.height = swap ? cw : ch;
    var x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    x.translate(c.width / 2, c.height / 2); x.rotate(rot * Math.PI / 180); x.drawImage(img, -cw / 2, -ch / 2, cw, ch);
    if (crop) {
      var sx = Math.round(crop.l * c.width), sy = Math.round(crop.t * c.height), sw = Math.max(8, Math.round((crop.r - crop.l) * c.width)), sh = Math.max(8, Math.round((crop.b - crop.t) * c.height));
      var c2 = document.createElement('canvas'); c2.width = sw; c2.height = sh;
      c2.getContext('2d').drawImage(c, sx, sy, sw, sh, 0, 0, sw, sh); c = c2;
    }
    applyFilter(c, filter); return c;
  }
  function edImg(i) {
    if (!E.imgs[i]) E.imgs[i] = new Promise(function (ok, no) {
      var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { no(new Error('image')); };
      im.src = E.load(E.src[i]);
    });
    return E.imgs[i];
  }
  function cropPlace() {
    var bx = document.getElementById('cropbox'); if (!bx || !E.box) return;
    bx.style.left = E.box.l * 100 + '%'; bx.style.top = E.box.t * 100 + '%';
    bx.style.width = (E.box.r - E.box.l) * 100 + '%'; bx.style.height = (E.box.b - E.box.t) * 100 + '%';
  }
  function edPreview() {
    var stage = document.getElementById('edStage'); if (!stage) return;
    var cropping = E.cropMode, myIdx = E.idx;
    edImg(E.idx).then(function (img) {
      if (!E || E.idx !== myIdx) return;
      var c = renderTo(img, E.rots[E.idx] || 0, E.filter, 900, cropping ? null : E.crops[E.idx]);
      stage.innerHTML = '';
      if (cropping) {
        var wrap = document.createElement('div'); wrap.className = 'cropwrap'; wrap.id = 'cropwrap'; wrap.appendChild(c);
        wrap.insertAdjacentHTML('beforeend', '<div class="cropbox" id="cropbox" data-h="move"><i data-h="tl"></i><i data-h="tr"></i><i data-h="bl"></i><i data-h="br"></i></div>');
        stage.appendChild(wrap); cropPlace();
      } else stage.appendChild(c);
    }, function () { toast('Could not load the image'); });
    document.getElementById('edPage').textContent = (E.idx + 1) + ' / ' + E.count;
    [].forEach.call(document.querySelectorAll('#edFilters .chip'), function (b) { b.classList.toggle('on', b.dataset.f === E.filter); });
    var cb = document.getElementById('edCropBtn'); if (cb) cb.textContent = cropping ? '✓ Apply crop' : (E.crops[E.idx] ? '✂ Crop (set)' : '✂ Crop');
    var rs = document.getElementById('edCropReset'); if (rs) rs.classList.toggle('hidden', !cropping);
  }
  function openEditor(cfg) {
    closeEditor();
    E = { count: cfg.count || 1, src: [], idx: 0, filter: cfg.filter || 'original', rots: [], crops: [], imgs: [], load: cfg.load, done: cfg.done, cancel: cfg.cancel, busy: false, cropMode: false, box: null };
    for (var s = 0; s < E.count; s++) E.src[s] = s;
    if (cfg.defaultCrop) for (var k = 0; k < E.count; k++) E.crops[k] = Object.assign({}, cfg.defaultCrop);
    var d = document.createElement('div'); d.id = 'editor';
    d.innerHTML = '<div class="ed-top"><button class="btn ghost" data-a="edCancel">✕ Cancel</button><b>' + esc(cfg.title) + '</b><button class="btn" data-a="edDone">' + esc(cfg.doneLabel || 'Save') + '</button></div>' +
      '<div class="ed-stage" id="edStage"></div>' +
      '<div class="ed-bar"><div class="chips" id="edFilters">' + FILTERS.map(function (f) { return '<button class="chip" data-a="edFilter" data-f="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div>' +
      '<div class="ed-row"><button class="btn ghost" data-a="edRot">↻ Rotate</button><button class="btn ghost" id="edCropBtn" data-a="edCrop">✂ Crop</button><button class="btn ghost hidden" id="edCropReset" data-a="edCropReset">Reset</button>' +
      (E.count > 1 ? '<div class="ed-row pgrow"><button class="btn ghost" data-a="edMoveL">⇠ Earlier</button><button class="btn ghost" data-a="edMoveR">Later ⇢</button><button class="btn ghost" data-a="edDelPage">🗑 Remove page</button></div>' : '') +
      (E.count > 1 ? '<div class="ed-pager"><button class="icon" data-a="edPrev" aria-label="Previous page">‹</button><span id="edPage"></span><button class="icon" data-a="edNext" aria-label="Next page">›</button></div>' : '<span id="edPage" class="hidden"></span>') + '</div></div>';
    document.body.appendChild(d); edPreview();
  }
  function edMove(d) {
    var j = E.idx + d; if (j < 0 || j >= E.count) return toast(d < 0 ? 'Already the first page' : 'Already the last page');
    if (E.cropMode) A.edCrop();
    [E.src, E.rots, E.crops, E.imgs].forEach(function (a) { var t = a[E.idx]; a[E.idx] = a[j]; a[j] = t; });
    E.idx = j; edPreview();
  }
  function closeEditor() { var d = document.getElementById('editor'); if (d) d.remove(); E = null; }
  function edFinish() {
    if (!E || E.busy) return; if (E.cropMode) A.edCrop();
    E.busy = true; toast('Applying…');
    var cfg = E, pages = [], p = Promise.resolve();
    for (var i = 0; i < cfg.count; i++) (function (i) {
      p = p.then(function () { return edImg(i); }).then(function (img) {
        pages.push(renderTo(img, cfg.rots[i] || 0, cfg.filter, 1800, cfg.crops[i]).toDataURL('image/jpeg', 0.88));
      });
    })(i);
    p.then(function () { closeEditor(); cfg.done(pages); }, function () { cfg.busy = false; toast('Something went wrong'); });
  }
  /* drag the crop box: corners resize, the inside moves it */
  document.addEventListener('pointerdown', function (ev) {
    var h = ev.target.closest && ev.target.closest('[data-h]'), wrap = document.getElementById('cropwrap');
    if (!h || !wrap || !E || !E.box) return;
    ev.preventDefault();
    var mode = h.dataset.h, rc = wrap.getBoundingClientRect(), x0 = ev.clientX, y0 = ev.clientY, b0 = Object.assign({}, E.box), MIN = 0.12;
    function mv(e) {
      var dx = (e.clientX - x0) / rc.width, dy = (e.clientY - y0) / rc.height, n = Object.assign({}, b0);
      if (mode === 'move') {
        var w = b0.r - b0.l, hh = b0.b - b0.t;
        n.l = Math.min(Math.max(0, b0.l + dx), 1 - w); n.t = Math.min(Math.max(0, b0.t + dy), 1 - hh); n.r = n.l + w; n.b = n.t + hh;
      } else {
        if (mode.indexOf('l') >= 0) n.l = Math.min(Math.max(0, b0.l + dx), b0.r - MIN);
        if (mode.indexOf('r') >= 0) n.r = Math.max(Math.min(1, b0.r + dx), b0.l + MIN);
        if (mode.indexOf('t') >= 0) n.t = Math.min(Math.max(0, b0.t + dy), b0.b - MIN);
        if (mode.indexOf('b') >= 0) n.b = Math.max(Math.min(1, b0.b + dy), b0.t + MIN);
      }
      E.box = n; cropPlace();
    }
    function up() { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); }
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  });

  /* ---------- theme ---------- */
  var ACCENTS = ['#524dc9', '#087f8c', '#d6204f', '#b85c00', '#1f8a3d'];
  function applyTheme() {
    var t = S.info.theme || 0, h = document.documentElement;
    var dark = t === 2 || (t === 0 && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    h.setAttribute('data-mode', dark ? 'dark' : 'light');
    h.classList.toggle('bigtext', (S.info.textZoom || 100) > 100);
    if (S.info.accent) h.setAttribute('data-accent', S.info.accent); else h.removeAttribute('data-accent');
  }
  /* ---------- settings ---------- */
  /* every choice in one place: key, value now, title, explanation, options */
  function choices(k) {
    var i = S.info, d = function (v, x) { return v == null ? x : v; };
    return {
      text_zoom: { now: i.textZoom || 100, t: 'Text size', why: 'Make everything in Tools smaller or bigger.', o: [[90, 'Small'], [100, 'Normal'], [115, 'Large'], [130, 'Extra large']] },
      theme: { now: i.theme || 0, t: 'Appearance', why: 'Auto follows your phone.', o: [[0, 'Auto'], [1, 'Light'], [2, 'Dark']] },
      auto_lock_s: { now: d(i.autoLockSec, 30), t: 'Lock after leaving the app', why: 'How long Tools can stay in the background before it asks for your fingerprint or PIN again.', o: [[15, '15 s'], [30, '30 s'], [60, '1 min'], [300, '5 min'], [0, 'Never']] },
      clip_s: { now: d(i.clipSec, 60), t: 'Clear copied passwords', why: 'Passwords and PINs you copy are wiped from the clipboard after this time.', o: [[15, '15 s'], [30, '30 s'], [60, '1 min'], [120, '2 min'], [0, 'Never']] },
      remind_hour: { now: d(i.remindHour, 9), t: 'Reminder time', why: 'When birthdays, dates and ID expiries are announced. Android may deliver a little late when battery saving is on. If a day is skipped (phone off), Tools shows what you missed the next time it runs.', o: [[7, '7 am'], [8, '8 am'], [9, '9 am'], [10, '10 am'], [12, '12 pm'], [18, '6 pm'], [20, '8 pm']] }
    }[k];
  }
  function choiceText(k) { var c = choices(k), m = c.o.filter(function (o) { return o[0] === c.now; })[0]; return m ? m[1] : ''; }
  function ago(t) {
    var d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t || Date.now()).setHours(0, 0, 0, 0)) / 86400000);
    return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : d < 7 ? d + ' days ago' : new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  }
  function parseCsv(t) {
    var rows = [], row = [], f = '', q = false, i, c;
    if (t.charCodeAt(0) === 0xFEFF) t = t.slice(1);
    for (i = 0; i < t.length; i++) {
      c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); f = ''; if (row.length > 1 || row[0] !== '') rows.push(row); row = []; }
      else f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return rows;
  }
  function importCsv(text) {
    var rows = parseCsv(text); if (rows.length < 2) return toast('That file has no rows');
    var h = rows[0].map(function (x) { return x.trim().toLowerCase(); });
    function col(names) { for (var k = 0; k < names.length; k++) { var ix = h.indexOf(names[k]); if (ix >= 0) return ix; } return -1; }
    var cn = col(['name', 'title', 'login_name']), cu = col(['url', 'login_uri', 'website', 'web site']), cl = col(['username', 'login_username', 'user', 'login']), cp = col(['password', 'login_password', 'pass']);
    if (cp < 0 || (cn < 0 && cu < 0)) return toast('Could not find the password columns in this file');
    var have = {}; S.entries.forEach(function (e) { have[(e.name + '|' + (e.username || '')).toLowerCase()] = 1; });
    var fresh = [], skipped = 0;
    rows.slice(1, 2001).forEach(function (r) {
      var pw = r[cp] || ''; if (!pw) return;
      var url = (cu >= 0 ? r[cu] : '') || '', name = ((cn >= 0 ? r[cn] : '') || url.replace(/^https?:\/\//i, '').split('/')[0]).trim();
      if (!name) return;
      var user = cl >= 0 ? (r[cl] || '').trim() : '', key = (name + '|' + user).toLowerCase();
      if (have[key]) { skipped++; return; } have[key] = 1;
      fresh.push({ id: uid(), type: 'WEB', name: name.slice(0, 200), link: url.slice(0, 500), username: user.slice(0, 300), secret: pw.slice(0, 500), history: [], fav: false, totp: '', changed: Date.now() });
    });
    S.importRows = fresh;
    sheet('<h2>Import logins</h2><p>Found <b>' + fresh.length + '</b> new login' + (fresh.length === 1 ? '' : 's') + (skipped ? ' (' + skipped + ' already saved, skipped)' : '') + '.</p>' +
      '<p class="muted">⚠ That file holds your passwords as plain text. Delete it from your phone and from the cloud after importing.</p>' +
      '<div class="actions"><button class="btn ghost" data-a="close">Cancel</button>' + (fresh.length ? '<button class="btn" data-a="importGo">Import ' + fresh.length + '</button>' : '') + '</div>');
  }
  /* ---------- security check (runs only on this phone; passwords are never shown) ---------- */
  var COMMON = ['password', '123456', '12345678', '123456789', '12345', '1234567', '1234567890', 'qwerty', 'qwerty123', 'abc123', '111111', '000000',
    '123123', 'letmein', 'welcome', 'admin', 'admin123', 'iloveyou', 'monkey', 'dragon', 'passw0rd', 'password1', '1q2w3e4r', 'sunshine', 'princess',
    'football', 'login', 'india123', 'welcome1', 'test123', 'changeme', 'secret', 'master', 'hello123'];
  var COMMON_WORDS = ['password', 'qwerty', 'welcome', 'admin', 'letmein', 'iloveyou', 'india', 'login', 'passw'];
  var COMMON_PINS = ['0000', '1234', '1111', '2222', '4321', '1212', '2580', '123456', '000000', '111111', '654321', '121212', '112233'];
  function weakReason(e) {
    var v = e.secret || '';
    if (e.type === 'BANK') {
      if (!/^\d+$/.test(v) || v.length < 4) return 'Too short';
      if (COMMON_PINS.indexOf(v) >= 0 || weakPin(v)) return 'Easy to guess';
      return '';
    }
    var low = v.toLowerCase(), letters = low.replace(/[^a-z]/g, '');
    if (v.length < 8) return 'Too short';
    if (COMMON.indexOf(low) >= 0 || COMMON_WORDS.some(function (w) { return letters.indexOf(w) === 0 || letters === w; })) return 'Very common';
    if (e.username && low === e.username.toLowerCase()) return 'Same as username';
    if (strengthText(v, 'WEB') === 'Weak') return 'Easy to guess';
    return '';
  }
  /* ---------- 2FA codes (TOTP, RFC 6238), computed on this phone ---------- */
  function b32(s) {
    var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', bits = '', out = [], i;
    s = String(s || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
    for (i = 0; i < s.length; i++) bits += ('00000' + A.indexOf(s[i]).toString(2)).slice(-5);
    for (i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.substr(i, 8), 2));
    return new Uint8Array(out);
  }
  function totpSecret(v) {
    v = String(v || '').trim(); var m = /[?&]secret=([^&]+)/i.exec(v);
    return (m ? decodeURIComponent(m[1]) : v).replace(/[\s-]+/g, '').toUpperCase();
  }
  function totp(secret, now, digits) {
    digits = digits || 6; var key = b32(secret);
    if (!key.length || !(window.crypto && crypto.subtle)) return Promise.reject(new Error('no key'));
    var c = Math.floor((now || Date.now()) / 30000), buf = new ArrayBuffer(8), dv = new DataView(buf);
    dv.setUint32(0, Math.floor(c / 4294967296)); dv.setUint32(4, c >>> 0);
    return crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign'])
      .then(function (k) { return crypto.subtle.sign('HMAC', k, buf); })
      .then(function (sig) {
        var h = new Uint8Array(sig), o = h[h.length - 1] & 15;
        var n = (((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % Math.pow(10, digits);
        return ('0000000000' + n).slice(-digits);
      });
  }
  function tickTotp() {
    var els = document.querySelectorAll('.totp[data-id]'); if (!els.length) return;
    var left = 30 - (Math.floor(Date.now() / 1000) % 30);
    [].forEach.call(els, function (el) {
      var e = find(el.dataset.id); if (!e || !e.totp) return;
      totp(e.totp).then(function (c) { el.textContent = c.slice(0, 3) + ' ' + c.slice(3); el.dataset.code = c; }, function () { el.textContent = 'Invalid secret'; });
      var t = el.parentNode.querySelector('.tleft'); if (t) t.textContent = left + 's';
    });
  }
  setInterval(tickTotp, 1000);

  /* ---------- breach check: only the first 5 characters of a SHA-1 hash leave the phone ---------- */
  function sha1hex(str) {
    return crypto.subtle.digest('SHA-1', new TextEncoder().encode(str)).then(function (b) {
      return [].map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('').toUpperCase();
    });
  }
  function pwned(pw) {
    return sha1hex(pw).then(function (h) {
      return fetch('https://api.pwnedpasswords.com/range/' + h.slice(0, 5)).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.text(); })
        .then(function (t) { var rest = h.slice(5), n = 0; t.split(/\r?\n/).forEach(function (l) { var p = l.split(':'); if (p[0] === rest) n = parseInt(p[1], 10) || 0; }); return n; });
    });
  }
  function runBreach() {
    if (S.breach && S.breach.running) return;
    var web = S.entries.filter(function (e) { return e.type === 'WEB' && e.secret; }), seen = {}, counts = {};
    S.breach = { running: true, done: 0, total: 0, hits: null };
    var secrets = []; web.forEach(function (e) { if (!seen[e.secret]) { seen[e.secret] = 1; secrets.push(e.secret); } });
    S.breach.total = secrets.length; go('security');
    var p = Promise.resolve();
    secrets.forEach(function (s) {
      p = p.then(function () { return pwned(s); }).then(function (n) { counts[s] = n; S.breach.done++; var el = document.getElementById('bprog'); if (el) el.textContent = S.breach.done + ' / ' + S.breach.total; });
    });
    p.then(function () {
      S.breach = { running: false, hits: web.filter(function (e) { return counts[e.secret] > 0; }).map(function (e) { return { e: e, n: counts[e.secret] }; }) };
      if (S.screen === 'security') go('security');
    }, function () { S.breach = null; toast('Could not reach the breach service. Check your internet.'); if (S.screen === 'security') go('security'); });
  }

  /* ---------- recently deleted (kept 30 days, encrypted) ---------- */
  function trashLoad() { try { var t = JSON.parse(N.trash()), cut = Date.now() - 30 * 86400000; return t.filter(function (x) { return x.at > cut; }); } catch (e) { return []; } }
  function trashAdd(kind, obj) {
    var t = trashLoad(), at = Date.now(); t.unshift({ k: kind, at: at, d: obj }); N.saveTrash(JSON.stringify(t.slice(0, 200))); return at;
  }
  function trashDrop(at) { N.saveTrash(JSON.stringify(trashLoad().filter(function (x) { return x.at !== at; }))); }
  function trashHTML() {
    var t = trashLoad(), KL = { entry: '🔐 Login', note: '📝 Note', date: '🎂 Date' };
    return '<div style="margin-bottom:8px"><button class="btn ghost" data-a="back" style="padding:10px 18px">‹ Back</button></div>' +
      '<h1 class="ptitle">Recently deleted</h1><p class="muted">Kept for 30 days, then removed for good.</p>' +
      (t.length ? t.map(function (x) {
        var name = x.k === 'entry' ? x.d.name : x.k === 'note' ? (x.d.title || 'Untitled') : x.d.title, days = Math.floor((Date.now() - x.at) / 86400000);
        return '<div class="card scanrow"><div class="head"><div class="grow"><div class="name" style="font-size:16px">' + esc(name) + '</div><div class="sub">' + KL[x.k] + ' · deleted ' + (days ? days + ' days ago' : 'today') + '</div></div></div>' +
          '<div class="btnrow" style="margin-top:12px"><button class="btn" data-a="trashRestore" data-at="' + x.at + '">↩ Restore</button><button class="btn ghost" data-a="trashPurge" data-at="' + x.at + '" style="color:var(--danger)">Delete for good</button></div></div>';
      }).join('') : empty('🗑️', 'Nothing here', 'Deleted logins, notes and dates wait here for 30 days.'));
  }
  /* ---------- error log ---------- */
  function logHTML() {
    var t = N.logText();
    return '<div style="margin-bottom:8px"><button class="btn ghost" data-a="back" style="padding:10px 18px">‹ Back</button></div>' +
      '<h1 class="ptitle">Error log</h1><p class="muted">Technical messages only, never passwords. Share it if something keeps going wrong.</p>' +
      (t ? '<pre class="logbox">' + esc(t) + '</pre><div class="btnrow"><button class="btn ghost" data-a="logShare">⤴ Share</button><button class="btn ghost" data-a="logClear" style="color:var(--danger)">Clear</button></div>' :
        empty('🎉', 'No errors recorded', 'Everything has been running fine.'));
  }
  /* ---------- emergency sheet ---------- */
  function emergencyHTML() {
    return '<div style="margin-bottom:8px"><button class="btn ghost" data-a="back" style="padding:10px 18px">‹ Back</button></div>' +
      '<h1 class="ptitle">Emergency sheet</h1><p class="muted">Make a short summary for a trusted family member. Choose what to include, then share it.</p>' +
      '<textarea class="in" id="em_note" rows="4" placeholder="Contacts and instructions, e.g. who to call, where documents are kept"></textarea>' +
      '<div class="gh">Accounts to list</div><div class="chips wrap" id="em_list">' +
      S.entries.slice().sort(function (a, b) { return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1; }).map(function (e) {
        return '<button class="chip" data-a="emToggle" data-id="' + esc(e.id) + '">' + esc(e.name) + '</button>'; }).join('') + '</div>' +
      '<div class="card" style="margin-top:12px"><div class="chips"><button class="chip on" id="em_nopw" data-a="emPw" data-v="0">Names only</button><button class="chip" data-a="emPw" data-v="1">Include passwords</button></div>' +
      '<p class="sub" style="white-space:normal;margin:8px 0 0">Passwords in a shared message are plain text. Only include them if you trust where it goes.</p></div>' +
      '<div class="btnrow" style="margin-top:12px"><button class="btn ghost" data-a="emSelAll">Select all</button><button class="btn" data-a="emShare">⤴ Share</button></div>';
  }
  function audit() { return AUD || (AUD = auditNow()); }   // kept until the logins change (loadEntries) or the app locks
  function auditNow() {
    var groups = {}, weak = [], flagged = {};
    S.entries.forEach(function (e) {
      (groups[e.secret] = groups[e.secret] || []).push(e);
      var r = weakReason(e); if (r) { weak.push({ e: e, why: r }); flagged[e.id] = 1; }
    });
    var old = S.entries.filter(function (e) { return e.type === 'WEB' && e.changed && Date.now() - e.changed > 365 * 86400000; });
    old.forEach(function (e) { flagged[e.id] = 1; });
    var reused = Object.keys(groups).map(function (k) { return groups[k]; }).filter(function (g) { return g.length > 1; });
    reused.forEach(function (g) { g.forEach(function (e) { flagged[e.id] = 1; }); });
    var bad = Object.keys(flagged).length, total = S.entries.length;
    return { reused: reused, weak: weak, old: old, bad: bad, total: total, score: total ? Math.round(100 * (total - bad) / total) : 100 };
  }
  function securityHTML() {
    var a = audit(), ok = a.bad === 0;
    function row(e, note) {
      return '<div class="card entry sec" data-a="fixEntry" data-id="' + esc(e.id) + '"><div class="head">' + avatarHTML(e) +
        '<div class="grow"><div class="name">' + esc(e.name) + '</div><div class="sub">' + esc(note) + '</div></div><div class="muted">›</div></div></div>';
    }
    var h = '<div style="margin-bottom:8px"><button class="btn ghost" data-a="back" style="padding:10px 18px">‹ Back</button></div>' +
      '<h1 class="ptitle">Security check</h1>' +
      '<div class="card scorecard"><div class="score ' + (ok ? 'good' : a.score >= 60 ? 'mid' : 'low') + '">' + a.score + '%</div>' +
      '<div><div class="name">' + (ok ? 'All good' : a.bad + ' of ' + a.total + ' need attention') + '</div>' +
      '<div class="sub" style="white-space:normal">' + (a.total ? 'Checked on this phone only. Nothing is sent anywhere.' : 'Add some logins and PINs first.') + '</div></div></div>';
    if (a.reused.length) {
      h += '<div class="gh">Reused (' + a.reused.length + ')</div>';
      a.reused.forEach(function (g) {
        g.forEach(function (e) { h += row(e, 'Same secret as ' + g.filter(function (x) { return x.id !== e.id; }).map(function (x) { return x.name; }).join(', ')); });
      });
    }
    if (a.weak.length) {
      h += '<div class="gh">Weak (' + a.weak.length + ')</div>';
      a.weak.forEach(function (w) { h += row(w.e, w.why); });
    }
    if (a.old.length) {
      h += '<div class="gh">Not changed in over a year (' + a.old.length + ')</div>';
      a.old.forEach(function (e) { h += row(e, 'Changed ' + Math.floor((Date.now() - e.changed) / 86400000 / 30) + ' months ago'); });
    }
    var B = S.breach;
    h += '<div class="gh">Data breaches</div>';
    if (B && B.running) h += '<div class="card"><div class="name">Checking…</div><div class="sub" id="bprog">' + B.done + ' / ' + B.total + '</div></div>';
    else if (B && B.hits) {
      h += B.hits.length ? B.hits.map(function (x) { return row(x.e, 'Seen in leaks ' + x.n.toLocaleString() + ' times. Change it now.'); }).join('') :
        '<div class="card"><div class="name">✅ None of your passwords were found in known leaks</div></div>';
    } else h += '<div class="card"><div class="sub" style="white-space:normal;margin-bottom:10px">Check your website passwords against a list of leaked passwords. Only the first 5 characters of a scrambled (hashed) copy are sent, so the password itself never leaves your phone.</div><button class="btn" data-a="breachCheck">🔎 Check now</button></div>';
    var keep = S.info.historyKeep == null ? 5 : S.info.historyKeep;
    h += '<div class="gh">Password history</div><div class="card"><div class="sub" style="white-space:normal;margin-bottom:10px">When you change a password or PIN, the old one is kept (encrypted) so you can find it if the change goes wrong. Keep the last:</div><div class="chips">' +
      [[0, 'Off'], [3, '3'], [5, '5'], [10, '10']].map(function (o) {
        return '<button class="chip' + (keep === o[0] ? ' on' : '') + '" data-a="histKeep" data-n="' + o[0] + '">' + o[1] + '</button>'; }).join('') +
      '</div><div class="sub" style="white-space:normal;margin-top:8px">Lowering this trims older ones the next time you save that login.</div></div>';
    if (!ok) h += '<p class="muted" style="margin:14px 6px">Tap an item, then use 🎲 to generate a strong, unique password. Remember to change it on the website too.</p>';
    return h;
  }
  function genPanelHTML(type) {
    if (type === 'BANK') {
      return '<div class="gen"><small class="muted">PIN length</small><div class="chips">' + [4, 6, 8].map(function (n) {
        return '<button class="chip' + (G.pinLen === n ? ' on' : '') + '" data-a="pinlen" data-l="' + n + '">' + n + ' digits</button>';
      }).join('') + '</div></div>';
    }
    var len = G.len || 16;
    return '<div class="gen"><small class="muted">Length: <b id="g_len_v">' + len + '</b></small>' +
      '<input type="range" id="g_len" aria-label="Password length" min="8" max="32" value="' + len + '"><div class="chips wrap">' +
      [['upper', 'A-Z'], ['lower', 'a-z'], ['digits', '0-9'], ['symbols', '#$%']].map(function (o) {
        return '<button class="chip' + (G[o[0]] ? ' on' : '') + '" data-a="gopt" data-o="' + o[0] + '" aria-pressed="' + (G[o[0]] ? 'true' : 'false') + '" aria-label="' + ({ upper: 'Capital letters', lower: 'Small letters', digits: 'Numbers', symbols: 'Symbols' }[o[0]] || o[1]) + '">' + o[1] + '</button>';
      }).join('') + '</div></div>';
  }
  function showStrength() {
    var el = document.getElementById('strength'), f = document.getElementById('f_secret'); if (!el || !f) return;
    var t = strengthText(f.value, overlay.dataset.type); el.textContent = t;
    var m = document.getElementById('meterfill'); if (!m) return;
    var lvl = { 'Weak': [33, 'var(--danger)'], 'Easy to guess': [25, 'var(--danger)'], 'Good': [66, '#e0a23a'], 'Strong': [100, '#4cae7a'], '✓ Looks good': [100, '#4cae7a'] }[t] || [0, 'transparent'];
    m.style.width = lvl[0] + '%'; m.style.background = lvl[1];
  }
  function entryActions(e) {
    var id = ' data-id="' + esc(e.id) + '"', web = e.type === 'WEB';
    sheet('<div class="asgroup"><div class="ashead">' + esc(e.name) + '</div>' +
      (web && e.username ? '<button data-a="copyUser"' + id + '>Copy username</button>' : '') +
      '<button data-a="copySecret"' + id + '>Copy ' + (web ? 'password' : 'PIN') + '</button>' +
      (web && e.link ? '<button data-a="open"' + id + '>Open &amp; fill</button>' : '') +
      '<button data-a="fav"' + id + '>' + (e.fav ? 'Remove from favourites' : 'Add to favourites') + '</button>' +
      '<button data-a="edit"' + id + '>Edit…</button>' +
      '<button class="destructive" data-a="del"' + id + '>Delete</button></div>' +
      '<div class="asgroup"><button data-a="close"><b>Cancel</b></button></div>');
    overlay.querySelector('.sheet').classList.add('actionsheet');
  }
  function ticked(b) {   // the tapped copy icon turns into a tick for a moment
    if (b.classList.contains('fv')) {
      var w = b.querySelector('small'); if (b.classList.contains('done')) return;
      b.classList.add('done'); w.innerHTML = svg('check', 14) + '<span>Copied</span>';
      setTimeout(function () { b.classList.remove('done'); w.innerHTML = svg('copy', 14) + '<span>Copy</span>'; }, 1300); return;
    }
    if (!b.classList.contains('icon') || b.classList.contains('done')) return;
    b.classList.add('done'); b.innerHTML = svg('check', 20);
    setTimeout(function () { b.classList.remove('done'); b.innerHTML = svg('copy', 20); }, 1300);
  }
  function find(id) { return S.entries.filter(function (e) { return e.id === id; })[0]; }

  /* ---------- screens ---------- */
  var CALM = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  var LAST_TAB = '';
  function placePill() {
    var nav = document.querySelector('.nav'); if (!nav) return;
    var on = nav.querySelector('button.on'), was = LAST_TAB && LAST_TAB !== S.tab ? nav.querySelector('[data-t=' + LAST_TAB + ']') : null;
    LAST_TAB = S.tab; if (!on || !was || CALM) return;
    nav.classList.add('still'); on.classList.remove('on'); was.classList.add('on'); void nav.offsetWidth;
    nav.classList.remove('still'); was.classList.remove('on'); on.classList.add('on');
  }
  function go(screen) {
    var sameTabs = S.screen === 'vault' && screen === 'vault' && !!document.querySelector('#app .nav');
    var was = S.screen, same = was === screen && screen !== 'vault', keepY = same ? window.scrollY : 0;
    if (was === 'vault' && screen !== 'vault') S.backY = window.scrollY; else if (screen === 'vault' && was === 'vault') S.backY = 0;
    S.screen = screen; dropOverlay();
    var mb = document.getElementById('menuBox'); if (mb) mb.remove();
    var html = { lock: lockHTML, welcome: welcomeHTML, vault: vaultHTML, backup: backupHTML, security: securityHTML, trash: trashHTML, log: logHTML, emergency: emergencyHTML }[screen]();
    root.innerHTML = '<div class="screen' + (sameTabs ? ' tabswitch' : same ? ' same' : was === 'vault' && screen !== 'lock' ? ' push' : screen === 'vault' && was && was !== 'lock' && was !== 'welcome' ? ' pop' : screen === 'vault' && was === 'lock' ? ' hello' : '') + '">' + html + '</div>';
    a11y(root); tiles(root); window.scrollTo(0, keepY); miniBar();
    if (screen === 'vault') { if (!sameTabs) LAST_TAB = S.tab; placePill(); }
    if (screen === 'vault') {
      var le = document.getElementById('list'); le.classList.add('stagger'); setTimeout(function () { le.classList.remove('stagger'); }, 700);
      renderList(); updateBadge();
      if (!S.checked) { S.checked = true; N.checkUpdates(false); }
    }
  }

  function lockHTML() {
    return '<div class="lock"><div class="disc">' + svg('lock', 54) + '</div><h1>Welcome back</h1><p class="muted">Everything is safe and locked</p>' +
      '<button class="btn big-btn" data-a="unlock">Unlock</button><small class="muted lockhint">Fingerprint, face or screen lock</small></div>';
  }
  function bigCard(emoji, title, text, action) {
    return '<div class="card big" data-a="' + action + '"><h3>' + emoji + '&nbsp; ' + title + '</h3><p>' + text + '</p></div>';
  }
  function welcomeHTML() {
    return '<div style="height:40px"></div><h1 style="font-size:42px">Welcome 👋</h1>' +
      '<p class="muted" style="font-size:20px;line-height:1.5;margin:20px 0 32px">Your passwords and PINs, encrypted on this phone. How would you like to begin?</p>' +
      bigCard('✨', 'Start fresh', 'New vault: add your website logins and banking PINs.', 'startFresh') +
      bigCard('♻️', 'Restore from backup', 'Pick your backup file (e.g. Tools-Backup_2026-12-22_07-55-25.tlb on Google Drive) and enter its backup password. Every saved login and PIN comes back.', 'restorePick') +
      '<p class="muted" style="margin-top:20px">Backups are encrypted with the password you set when you made them.</p>';
  }
  function vaultHTML() {
    var titles = { vault: 'Tools', notes: 'Notes', dates: 'Dates', ids: 'IDs & photos', scan: 'Scan', settings: 'Settings' };
    var searchable = S.tab !== 'scan' && S.tab !== 'settings';
    var navs = [['vault', svg('vault'), 'Vault'], ['notes', svg('notes'), 'Notes'], ['dates', svg('dates'), 'Dates'], ['ids', svg('ids'), 'IDs'], ['scan', svg('scan'), 'Scan'], ['settings', svg('gear'), 'Settings']];
    return '<div class="top"><div class="grow"><h1>' + titles[S.tab] + '</h1><div class="muted" id="count"></div></div>' +
      '</div><div id="bannerBox"></div>' +
      (searchable ? '<div class="sw"><div class="swin"><input class="search" id="q" placeholder="Search" autocomplete="off" value="' + esc(S.q) + '">' +
        '<button class="clr' + (S.q ? '' : ' hidden') + '" id="clr" data-a="clearQ">✕</button></div><button class="cancelq" data-a="cancelQ">Cancel</button>' + (S.tab === 'vault' ? '<button class="tunebtn" data-a="tune">' + svg('tune', 22) + '</button>' : '') + '</div>' : '') +
      (S.tab === 'vault' ? '<div class="tunebox" id="tunebox"><div class="chips" id="chips"></div></div><div id="favs"></div>' : '') + '<div id="list"></div>' +
      (S.tab !== 'scan' && S.tab !== 'settings' ? '<button class="fab" data-a="add" aria-label="Add">' + svg('plus', 26) + '</button>' : '') +
      '<nav class="nav"><i class="navpill"></i>' + navs.map(function (n) {
        return '<button class="' + (S.tab === n[0] ? 'on' : '') + '" data-a="tab" data-t="' + n[0] + '" aria-label="' + n[2] + '"' + (S.tab === n[0] ? ' aria-current="page"' : '') + '><span>' + n[1] + '</span><em>' + n[2] + '</em></button>';
      }).join('') + '</nav>';
  }
  function backupCounts() {
    var c = [[S.entries.length, 'login'], [S.notes.length, 'note'], [S.dates.length, 'date'], [S.cards.length, 'ID']];
    return c.filter(function (x) { return x[0]; }).map(function (x) { return x[0] + ' ' + x[1] + (x[0] === 1 ? '' : 's'); }).join(' · ') || 'Nothing saved yet';
  }
  function backupHTML() {
    var i = S.info, last = i.lastBackup ? '\nLast backup: ' + new Date(i.lastBackup).toLocaleString() : '';
    return '<div style="margin-bottom:8px"><button class="btn ghost" data-a="back" style="padding:10px 18px">‹ Back</button></div>' +
      '<h1 class="ptitle">Backup &amp; restore</h1>' +
      '<p class="muted psub">' + backupCounts() + '</p>' +
      bigCard('📁', 'Backup folder', (i.folderName ? 'Saving to: ' + esc(i.folderName) : 'No folder chosen yet.') +
        (i.folderName ? '\nTap to use another folder.' : '\nTap to choose. In the picker open the ☰ menu, select Google Drive, then pick or create a folder.'), 'chooseFolder') +
      (typeof N.setBackupPassword === 'function' ? bigCard('🔑', i.backupPw ? 'Backup password' : 'Set backup password', i.backupPw ? 'Saved on this phone and used for every backup, including the automatic one.\nTap to change it. Backups you already made keep the password they were made with.' : 'Choose one password for all your backups. It is saved on this phone, so you are not asked each time.', 'changePw') : '') +
      bigCard('☁️', 'Back up now', (i.folderName ? 'Saves an encrypted file named Tools-Backup_date_time.tlb into that folder (the newest 10 are kept).' : 'Choose a folder first.') + esc(last), 'backupNow') +
      autoCard(i) +
      bigCard('♻️', 'Restore from backup', 'Pick a backup file. Items are merged into your vault; nothing is deleted.', 'restorePick');
  }
  function autoCard(i) {
    var last = i.lastAuto ? '\nLast auto-backup: ' + new Date(i.lastAuto).toLocaleString() : '';
    var fail = i.lastAutoMsg && i.lastAutoMsg !== 'OK' ? '\n⚠ Last problem: ' + i.lastAutoMsg : '';
    if (!i.folderName) return '<div class="card big"><h3>🕑 Auto-backup</h3><p>Choose a backup folder first, then you can schedule backups.</p></div>';
    if (!i.autoOn) return bigCard('🕑', 'Auto-backup', 'Back up by itself on a schedule, to the folder above. It uses your backup password.', 'autoOn');
    var d = i.autoDays || 1;
    return '<div class="card big"><h3>🕑 Auto-backup is on</h3><p>Runs about 2:30 at night when on Wi-Fi or data. Needs the phone to be on.' + esc(last) + esc(fail) + '</p>' +
      '<div class="chips" style="margin-top:12px"><button class="chip' + (d === 1 ? ' on' : '') + '" data-a="autoDays" data-d="1">Every night</button>' +
      '<button class="chip' + (d === 7 ? ' on' : '') + '" data-a="autoDays" data-d="7">Every week</button></div>' +
      '<div class="actions" style="justify-content:flex-start"><button class="btn danger" data-a="autoOff">Turn off</button></div></div>';
  }

  /* ---------- vault list ---------- */
  function rowsOnScreen(L) {
    var out = {}, h = window.innerHeight, c = L.children;
    for (var i = 0; i < c.length; i++) {
      var id = c[i].dataset.id; if (!id || out[id]) continue;
      var r = c[i].getBoundingClientRect(); if (r.top > h) break;
      if (r.bottom > 0) out[id] = { el: c[i], y: r.top };
    }
    return out;
  }
  function renderList() {
    var L0 = document.getElementById('list'), before = !CALM && L0.firstChild && L0.animate ? rowsOnScreen(L0) : null;
    drawList();
    if (!before) return;
    var after = rowsOnScreen(L0), ease = 'cubic-bezier(.22,1,.36,1)';
    Object.keys(after).forEach(function (id) {
      var a = after[id], b = before[id];
      if (!b) a.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: ease });
      else if (Math.abs(b.y - a.y) > 1) a.el.animate([{ transform: 'translateY(' + (b.y - a.y) + 'px)' }, { transform: 'none' }], { duration: 380, easing: ease });
    });
  }
  function drawList() {
    ({ vault: renderVault, notes: renderNotes, dates: renderDates, ids: renderIds, scan: renderScan, settings: renderHub })[S.tab]();
    if (S.q && S.tab !== 'scan' && S.tab !== 'settings') addAlso();
    var L = document.getElementById('list'), none = !!L.querySelector(':scope>.empty');
    L.classList.toggle('grp', S.tab === 'vault' && !none); L.classList.toggle('sep', S.tab !== 'vault' && !none); L.classList.toggle('two', S.tab === 'notes' && !none);
    a11y(L);   // the list is redrawn often: keep icon-only buttons labelled for screen readers
  }
  function addAlso() {
    var q = S.q.toLowerCase(), has = function (s) { return String(s || '').toLowerCase().indexOf(q) >= 0; };
    var c = {
      vault: S.entries.filter(function (e) { return has(e.name) || has(e.username); }).length,
      notes: S.notes.filter(function (n) { return has(n.title) || has(n.body); }).length,
      dates: S.dates.filter(function (d) { return has(d.title); }).length,
      ids: S.cards.filter(function (x) { return has(x.title) || has(x.note) || has((KINDS[x.kind] || [])[1]); }).length
    }, L = { vault: '🔐 Vault', notes: '📝 Notes', dates: '🎂 Dates', ids: '🪪 IDs' };
    var chips = Object.keys(L).filter(function (k) { return k !== S.tab && c[k] > 0; }).map(function (k) {
      return '<button class="chip" data-a="alsoGo" data-t="' + k + '">' + L[k] + ' (' + c[k] + ')</button>'; }).join('');
    if (chips) document.getElementById('list').insertAdjacentHTML('beforeend', '<div class="also" style="grid-column:1/-1"><div class="gh">Also found in</div><div class="chips wrap">' + chips + '</div></div>');
  }
  //   // security count is only recomputed when not searching (it cannot change while typing)
  var FIRST_ROWS = 14, REST = 0;
  function addRows(rows, more) {
    var L = document.getElementById('list'); if (!L || S.screen !== 'vault' || S.tab !== 'vault') return;
    var part = document.createElement('div'); part.innerHTML = rows.slice(0, 8).map(cardHTML).join('') + (rows.length > 8 ? '' : more); a11y(part);
    while (part.firstChild) L.appendChild(part.firstChild);
    if (rows.length > 8) REST = setTimeout(addRows, 32, rows.slice(8), more);
  }
  function showTune() {   // filters stay visible while one is in use
    var b = document.getElementById('tunebox'), t = document.querySelector('.tunebtn'); if (!b || !t) return;
    var used = S.filter !== 'all' || S.sort === 'new', on = !!S.tune || used;
    b.classList.toggle('open', on); t.classList.toggle('on', used); t.setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  function hello() { var h = new Date().getHours(); return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
  function favsHTML() {   // starred logins, one tap to copy
    if (S.q || S.filter !== 'all') return '';
    var f = S.entries.filter(function (e) { return e.fav; }).sort(function (a, b) { return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1; });
    if (!f.length) return '';
    return '<div class="gh">Quick copy</div><div class="favs">' + f.slice(0, 12).map(function (e) {
      return '<button class="fv" data-a="copySecret" data-id="' + esc(e.id) + '" aria-label="Copy ' + (e.type === 'WEB' ? 'password' : 'PIN') + ' of ' + esc(e.name) + '">' + avatarHTML(e) + '<b>' + esc(e.name) + '</b><small>' + svg('copy', 14) + '<span>Copy</span></small></button>'; }).join('') + '</div><div class="gh">All logins</div>';
  }
  var OPEN = {};   // rows that were open stay open when the list is redrawn (for example after tapping Star)
  function renderVault() {
    OPEN = {}; [].forEach.call(document.querySelectorAll('#list .entry.open'), function (r) { OPEN[r.dataset.id] = 1; });
    var q = S.q.toLowerCase();
    var shown = S.entries.filter(function (e) {
      return (S.filter === 'all' || (S.filter === 'FAV' ? e.fav : e.type === S.filter)) &&
        (!q || e.name.toLowerCase().indexOf(q) >= 0 || (e.username || '').toLowerCase().indexOf(q) >= 0);
    }).map(function (e) { return { e: e, n: e.name.toLowerCase() }; }).sort(function (x, y) {
      var a = x.e, b = y.e, byName = x.n < y.n ? -1 : x.n > y.n ? 1 : 0;
      return (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || (S.sort === 'new' ? ((b.changed || 0) - (a.changed || 0)) || byName : byName);
    }).map(function (x) { return x.e; });
    var bad = audit().bad;
    document.getElementById('count').innerHTML = hello() + ' · ' + (bad ? '<a class="fixpill" data-a="goSecurity">' + bad + ' to fix</a>' : S.entries.length + ' saved');
    var cnt = { all: S.entries.length, FAV: S.entries.filter(function (e) { return e.fav; }).length,
      WEB: S.entries.filter(function (e) { return e.type === 'WEB'; }).length, BANK: S.entries.filter(function (e) { return e.type === 'BANK'; }).length };
    document.getElementById('chips').innerHTML = [['all', 'All'], ['FAV', '★ Saved'], ['WEB', 'Websites'], ['BANK', 'Banking']].map(function (c) {
      return '<button class="chip' + (S.filter === c[0] ? ' on' : '') + '" data-a="filter" data-f="' + c[0] + '">' + c[1] + (cnt[c[0]] ? ' <small>' + cnt[c[0]] + '</small>' : '') + '</button>';
    }).join('') + '<button class="chip sortchip" data-a="toggleSort">↕ ' + (S.sort === 'new' ? 'Newest' : 'A–Z') + '</button>';
    showTune(); document.getElementById('favs').innerHTML = favsHTML();
    var CAP = 150 * (S.pages || 1);
    var more = shown.length > CAP ? '<button class="more-rows" data-a="moreRows">Show more (' + (shown.length - CAP) + ' left)</button>' : '';
    var first = Math.max(FIRST_ROWS, CAP - 150);   // draw one screenful now, the rest in small batches once the motion has finished
    clearTimeout(REST); if (shown.length > first) REST = setTimeout(addRows, 420, shown.slice(first, CAP), more);
    document.getElementById('list').innerHTML = shown.length ? shown.slice(0, first).map(cardHTML).join('') + (shown.length > first ? '' : more) :
      (S.info.broken ? empty('🛟', 'Your logins could not be read', 'The file on this phone is damaged. Nothing was overwritten. Restore your latest backup to get everything back.') + '<div class="center"><button class="btn" data-a="restorePick">Restore from backup</button></div>' :
      (S.q || S.filter !== 'all') && S.entries.length ? empty('🔍', 'No matches', 'Try a different word or filter') : empty('🔐', 'Nothing here yet', 'Tap + to save a login or PIN'));
  }
  function empty(emoji, t1, t2) {
    return '<div class="empty"><div class="big-emoji">' + emoji + '</div><p style="font-size:20px;margin:12px 0 4px">' + t1 + '</p><p class="muted" style="margin:0">' + t2 + '</p></div>';
  }
  function capRows(items) { var cap = 150 * (S.pages || 1); return { rows: items.slice(0, cap), more: items.length > cap ? '<button class="more-rows" data-a="moreRows">Show more (' + (items.length - cap) + ' left)</button>' : '' }; }
  function renderHub() {
    var n = audit().bad, i = S.info, last = Math.max(i.lastBackup || 0, i.lastAuto || 0);
    function body(hue, emoji, name, sub) { return '<span class="tile" style="--h:' + hue + '">' + emoji + '</span><div class="grow"><div class="name">' + name + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>'; }
    function row(a, hue, emoji, name, value, k) {
      return '<div class="setrow" data-a="' + a + '"' + (k ? ' data-k="' + k + '"' : '') + ' role="button" tabindex="0">' + body(hue, emoji, name) + (value ? '<em>' + value + '</em>' : '') + svg('chevron', 16) + '</div>';
    }
    function pick(k, hue, emoji, name) { return row('pick', hue, emoji, name, choiceText(k), k); }
    function sw(k, on, hue, emoji, name, sub) {
      return '<div class="setrow">' + body(hue, emoji, name, sub) + '<button class="switch' + (on ? ' on' : '') + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" aria-label="' + name + '" data-a="setS" data-k="' + k + '" data-v="' + (on ? 0 : 1) + '"><i></i></button></div>';
    }
    function group(title, rows) { return (title ? '<div class="gh">' + title + '</div>' : '') + '<div class="card setgrp">' + rows + '</div>'; }
    document.getElementById('count').textContent = 'Security, backup and preferences';
    document.getElementById('list').innerHTML =
      group('', row('goSecurity', n ? 350 : 140, '🛡️', 'Security check', n ? n + ' to fix' : 'All good') +
        row('goBackup', 190, '☁️', 'Backup &amp; restore', last ? ago(last) : 'Not yet') +
        row('lockNow', 20, '🔒', 'Lock now')) +
      group('Comfort', pick('text_zoom', 215, '🔤', 'Text size') + pick('theme', 300, '🎨', 'Appearance') +
        pick('remind_hour', 260, '⏰', 'Reminder time') + sw('haptics', !(i.haptics === false || i.haptics === 0), 45, '📳', 'Gentle vibration')) +
      group('Privacy', pick('auto_lock_s', 10, '⏱️', 'Lock after') + pick('clip_s', 170, '📋', 'Clear copied') +
        sw('secure', !!i.secure, 240, '🙈', 'Block screenshots', 'Also hides Tools in recent apps') +
        sw('widget_names', i.widgetNames !== false, 120, '🧩', 'Names on the widget', 'For the “Tools dates” home-screen widget')) +
      group('More', row('importPick', 200, '📥', 'Import logins (CSV)') + row('goTrash', 0, '🗑️', 'Recently deleted') + row('goEmergency', 340, '🆘', 'Emergency sheet') +
        row('goLog', 80, '🐞', 'Error log') + row('checkUpd', 270, '⬇️', 'Check for updates', 'v' + esc(i.uiVersion)));
  }
  var HUES = [45, 145, 210, 335, 265, 20, 180];   // a note keeps its colour
  function noteHue(id) { var h = 0; id = String(id); for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 9973; return HUES[h % HUES.length]; }
  function renderNotes() {
    var q = S.q.toLowerCase();
    var shown = S.notes.filter(function (n) { return !q || (n.title + ' ' + n.body).toLowerCase().indexOf(q) >= 0; })
      .sort(function (a, b) { return (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || (b.updated || 0) - (a.updated || 0); });
    document.getElementById('count').textContent = S.notes.length + ' note' + (S.notes.length === 1 ? '' : 's');
    var cp = capRows(shown); shown = cp.rows;
    document.getElementById('list').innerHTML = shown.length ? shown.map(function (n) {
      return '<div class="card note" style="--h:' + noteHue(n.id) + '" data-a="editNote" data-id="' + esc(n.id) + '"><button class="icon pin' + (n.pin ? ' on' : '') + '" data-a="pinNote" data-id="' + esc(n.id) + '" aria-label="' + (n.pin ? 'Unpin' : 'Pin') + '">' + svg('pin', 18) + '</button>' +
        '<div class="name">' + esc(n.title || 'Untitled') + '</div>' +
        '<div class="sub clamp">' + esc((n.body || '').slice(0, 160)) + '</div>' +
        '<div class="nmeta">' + ago(n.updated) + '</div></div>';
    }).join('') + cp.more : S.q ? empty('🔍', 'No matches', 'Try a different word') : empty('📝', 'No notes yet', 'Tap + to write one. Notes are encrypted.');
  }
  function renderDates() {
    var items = S.dates.map(function (d) { var o = nextOcc(d); return { d: d, o: o }; })
      .sort(function (a, b) { return a.o.days - b.o.days; });
    document.getElementById('count').textContent = S.dates.length + ' saved';
    if (S.q) items = items.filter(function (x) { return (x.d.title || '').toLowerCase().indexOf(S.q.toLowerCase()) >= 0; });
    function icon(d) { return d.kind === 'birthday' ? '🎂' : '⭐'; }
    function about(x, long) { return x.d.day + ' ' + MONTHS[x.d.month - 1] + (x.d.kind === 'birthday' ? (long ? ' · birthday' : '') + (x.d.year ? ' · turns ' + (x.o.date.getFullYear() - x.d.year) : '') : ''); }
    var any = items.length, hero = '', lastGroup = '';
    if (!S.q && any) {   // the next date gets the ring, and is not repeated in the list
      var f = items.shift(), n = f.o.days, part = Math.max(4, Math.round(100 * (1 - Math.min(n, 30) / 30)));
      hero = '<div class="card hero" data-a="editDate" data-id="' + esc(f.d.id) + '"><div class="ring" style="--p:' + part + '%"><div>' + (n === 0 ? '<span>Today</span>' : n + '<small>day' + (n > 1 ? 's' : '') + '</small>') + '</div></div>' +
        '<div class="grow"><small>Next up</small><div class="hname">' + icon(f.d) + ' ' + esc(f.d.title) + '</div><div class="sub">' + about(f, true) + '</div></div></div>';
    }
    function group(days) { return days === 0 ? 'Today' : days <= 7 ? 'Next 7 days' : days <= 30 ? 'This month' : 'Coming later'; }
    var cpd = capRows(items);
    document.getElementById('list').innerHTML = any ? hero + cpd.rows.map(function (x) {
      var d = x.d, days = x.o.days, g = group(days), head = g !== lastGroup ? '<div class="gh">' + g + '</div>' : ''; lastGroup = g;
      return head + '<div class="card line" data-a="editDate" data-id="' + esc(d.id) + '"><div class="avatar">' + icon(d) + '</div><div class="grow"><div class="name">' + esc(d.title) + '</div>' +
        '<div class="sub">' + about(x) + '</div></div><em' + (days <= 1 ? ' class="hot"' : '') + '>' + (days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : days + ' days') + '</em></div>';
    }).join('') + cpd.more : S.q ? empty('🔍', 'No matches', 'Try a different word') : empty('🎂', 'No dates yet', 'Add birthdays and important dates to get reminders.');
  }
  function expDays(c) {
    if (!c.expiry) return null; var p = c.expiry.split('-'); if (p.length !== 3) return null;
    var t = new Date(); t.setHours(0, 0, 0, 0);
    return Math.round((new Date(+p[0], +p[1] - 1, +p[2]) - t) / 86400000);
  }
  var CARDS = { aadhaar: ['#4a47b8', '#6a55c4'], pan: ['#1f5f9e', '#2f74b0'], licence: ['#9a4524', '#ad5a30'], passport: ['#1f6660', '#2b7a70'], voter: ['#7a3a86', '#8f4d98'], photo: ['#96395c', '#ab4c6c'], other: ['#47506a', '#5a6480'] };
  function niceDate(iso) { var p = iso.split('-'); return p.length === 3 ? (+p[2]) + ' ' + MONTHS[+p[1] - 1] + ' ' + p[0] : iso; }
  function renderIds() {
    document.getElementById('count').textContent = S.cards.length + ' saved · encrypted';
    var qq = S.q.toLowerCase(), cards = S.cards.filter(function (x) { return !qq || (x.title || '').toLowerCase().indexOf(qq) >= 0 || (x.note || '').toLowerCase().indexOf(qq) >= 0 || ((KINDS[x.kind] || [])[1] || '').toLowerCase().indexOf(qq) >= 0; });
    var rows = cards.map(function (c) { var d = expDays(c); return { c: c, d: d, soon: d !== null && d <= 30 ? d : 1e9, n: (c.title || '').toLowerCase() }; })
      .sort(function (a, b) { return a.soon - b.soon || (a.n < b.n ? -1 : a.n > b.n ? 1 : 0); });   // needs renewing first, then by name
    var cpi = capRows(rows);
    document.getElementById('list').innerHTML = rows.length ? cpi.rows.map(function (x) {
      var c = x.c, d = x.d, k = KINDS[c.kind] || KINDS.other, col = CARDS[c.kind] || CARDS.other;
      var has = c.front && c.back ? 'Front and back saved' : c.front || c.back ? '1 photo saved' : 'Number only';
      var line = d === null ? has : d < 0 ? 'Expired on ' + niceDate(c.expiry) : d === 0 ? 'Expires today' : d <= 90 ? 'Expires in ' + d + ' day' + (d > 1 ? 's' : '') : 'Valid until ' + niceDate(c.expiry);
      return '<div class="card wal" data-a="viewCard" data-id="' + esc(c.id) + '" style="--a:' + col[0] + ';--b:' + col[1] + '"><div class="wr"><div class="grow"><div class="name">' + esc(c.title) + '</div>' + (c.title === k[1] ? '' : '<div class="wk">' + k[1] + '</div>') + '</div><span class="wi">' + k[0] + '</span></div>' +
        '<div class="wr"><div class="grow">' + line + '</div><span class="tag' + (d !== null && d <= 30 ? ' hot' : '') + '">' + (d !== null && d < 0 ? 'Expired' : d !== null && d <= 30 ? 'Renew soon' : 'Show') + '</span></div></div>';
    }).join('') + cpi.more : S.q ? empty('🔍', 'No matches', 'Try a different word') : empty('🪪', 'No IDs or photos yet', 'Tap + to keep an ID card or photo, encrypted on this phone.');
  }
  var scanNames = {};
  function scanLabel(name) { return scanNames[name] || scanTitle(name); }
  function scanTitle(name) {   // scan-20261221-234601.pdf -> Scan · 21 Dec 2026, 23:46
    var m = /^scan-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})/.exec(name);
    return m ? 'Scan · ' + (+m[3]) + ' ' + MONTHS[+m[2] - 1] + ' ' + m[1] + ', ' + m[4] + ':' + m[5] : name;
  }
  function renderScan() {
    var scans = []; try { scans = JSON.parse(N.listScans()); scanNames = JSON.parse(N.scanTitles()); } catch (e) {}
    document.getElementById('count').textContent = scans.length + ' saved scan' + (scans.length === 1 ? '' : 's');
    var qr = '';
    if (S.qr != null) {
      var isUrl = /^https?:\/\//i.test(S.qr);
      qr = '<div class="card"><small class="muted">Scanned code</small><div class="qrval">' + esc(S.qr) + '</div><div class="actions" style="justify-content:flex-start">' +
        '<button class="btn" data-a="qrCopy">Copy</button>' + (isUrl ? '<button class="btn ghost" data-a="qrOpen">Open</button>' : '') +
        '<button class="btn danger" data-a="qrClear">Clear</button></div></div>';
    }
    document.getElementById('list').innerHTML =
      '<button class="bigscan" data-a="scanDoc"><span>' + svg('scan', 36) + '</span><b>Scan a document</b><small>Point at the paper. It is saved as a PDF.</small></button>' +
      '<div class="card line" data-a="scanQr" role="button" tabindex="0"><span class="sico" style="--h:150">' + svg('qr', 22) + '</span><div class="grow"><div class="name">Scan a QR or barcode</div></div>' + svg('chevron', 18) + '</div>' + qr +
      (scans.length ? '<div class="gh">Saved scans</div>' + scans.map(function (f) {
        return '<div class="card line" data-a="openScan" data-n="' + esc(f.name) + '"><div class="avatar idtile">📄</div><div class="grow"><div class="name">' + esc(scanLabel(f.name)) + '</div>' +
          '<div class="sub">' + (f.size >= 1048576 ? (f.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(f.size / 1024)) + ' KB') + ' · PDF</div></div>' +
          '<button class="icon" data-a="scanMore" data-n="' + esc(f.name) + '">' + svg('more', 22) + '</button></div>';
      }).join('') : '');
  }
  function field(label, value, btns) {
    return '<div class="field"><div class="v"><small>' + label + '</small><div class="val">' + value + '</div></div>' + btns + '</div>';
  }
  function avatarHTML(e) {
    if (e.type !== 'WEB') return '<div class="avatar">🏦</div>';
    var h = 0, n = e.name || '?'; for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) % 360;
    var ch = (n.replace(/[^A-Za-z0-9\u0900-\u0DFF]/g, '')[0] || '🌐').toUpperCase();
    return '<div class="avatar letter" style="--h:' + h + '">' + esc(ch) + '</div>';
  }
  function cardHTML(e) {
    var web = e.type === 'WEB', id = ' data-id="' + esc(e.id) + '"';
    var f = '';
    if (web && e.link) f += field('Portal', esc(e.link), '<button class="btn open-btn" data-a="open"' + id + '>Open &amp; fill</button>');
    if (web) f += field('Username', esc(e.username), '<button class="icon" data-a="copyUser"' + id + '>' + svg('copy', 20) + '</button>');
    if (e.totp) f += field('2FA code', '<span class="totp" data-id="' + esc(e.id) + '" style="font-size:20px;letter-spacing:1px">••• •••</span> <small class="tleft muted"></small>', '<button class="icon" data-a="copyTotp" data-id="' + esc(e.id) + '" aria-label="Copy code">' + svg('copy', 20) + '</button>');
    f += field(web ? 'Password' : 'PIN', '••••••••', '<button class="icon" data-a="reveal"' + id + '>' + svg('eye', 20) + '</button><button class="icon" data-a="copySecret"' + id + '>' + svg('copy', 20) + '</button>');
    return '<div class="card entry' + (OPEN[e.id] ? ' open' : '') + '" data-id="' + esc(e.id) + '"><div class="head" data-a="toggle"' + id + '>' +
      avatarHTML(e) + '<div class="grow"><div class="name">' + esc(e.name) + (e.fav ? ' ' + svg('starfill', 13) : '') + '</div>' +
      '<div class="sub">' + (web ? esc(e.username || 'Website') : 'Login PIN') + '</div></div>' +
      '<button class="icon quick" data-a="copySecret"' + id + ' aria-label="Copy ' + (web ? 'password' : 'PIN') + '">' + svg('copy', 20) + '</button></div>' +
      '<div class="swa" aria-hidden="true"><button tabindex="-1" class="sw-fav" data-a="fav"' + id + '>' + (e.fav ? 'Unstar' : 'Star') + '</button><button tabindex="-1" class="sw-del" data-a="del"' + id + '>Delete</button></div>' +
      '<div class="more"><div><div class="fields">' + f + '<div class="rowacts"><button class="btn ghost" data-a="fav"' + id + '>' + svg(e.fav ? 'starfill' : 'star', 17) + (e.fav ? ' Starred' : ' Star') + '</button><button class="btn ghost" data-a="edit"' + id + '>' + svg('pencil', 17) + ' Edit</button></div></div></div></div></div>';
  }

  /* ---------- sheets ---------- */
  function dropOverlay() {   // at once, with nothing left on screen (used when changing screens and when locking)
    [].forEach.call(document.querySelectorAll('.leaving'), function (g) { g.remove(); });
    if (draft) { draft.added.forEach(function (id) { N.deleteImage(id); }); draft = null; }
    overlay.innerHTML = '';
  }
  function slideAway(real) {   // animates a lifeless copy, so the real buttons and fields stay untouched for whoever is still using them
    var rs = real.querySelector('.sheet'); if (!rs || !rs.animate || CALM) return;
    var from = getComputedStyle(rs).transform; if (from === 'none') from = 'translateY(0)';
    var scrim = real.cloneNode(true), sh = scrim.querySelector('.sheet'), typed = real.querySelectorAll('input,textarea,select');
    [].forEach.call(scrim.querySelectorAll('input,textarea,select'), function (el, k) { el.value = typed[k].value; el.disabled = true; });
    [].forEach.call(scrim.querySelectorAll('[id],[data-a]'), function (el) { el.removeAttribute('id'); el.removeAttribute('data-a'); });
    scrim.removeAttribute('data-a'); scrim.setAttribute('aria-hidden', 'true'); scrim.classList.add('leaving');
    document.body.appendChild(scrim); sh.scrollTop = rs.scrollTop;
    sh.style.animation = 'none'; sh.style.transform = '';
    sh.animate([{ transform: from }, { transform: 'translateY(100%)' }], { duration: 260, easing: 'cubic-bezier(.4,0,.7,.6)', fill: 'forwards' });
    scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
    setTimeout(function () { scrim.remove(); }, 270);
  }
  function closeOverlay() {
    if (draft) { draft.added.forEach(function (id) { N.deleteImage(id); }); draft = null; }   // cancelled: drop new photos
    if (overlay.firstChild) slideAway(overlay.firstChild);
    overlay.innerHTML = '';
  }
  function formState() { return [].map.call(overlay.querySelectorAll('input.in, textarea.in, select.in, #f_secret'), function (el) { return el.id === 'f_secret' && el.value === overlay.dataset.idea ? '' : el.value; }).join('\u0001'); }
  function attemptClose() {
    if (overlay.innerHTML && overlay.dataset.snap !== undefined && overlay.dataset.snap !== formState() && overlay.dataset.warned !== '1') {
      overlay.dataset.warned = '1'; toast('Unsaved changes. Go back again to discard them.');
      setTimeout(function () { overlay.dataset.warned = ''; }, 4000); return;
    }
    closeOverlay();
  }
  function sheet(html) {
    overlay.innerHTML = '<div class="scrim" data-a="scrim"><div class="sheet"><div class="grab"></div>' + html + '</div></div>';
    a11y(overlay); overlay.dataset.snap = formState(); overlay.dataset.warned = '';
  }
  /* pull a sheet down to close it: from the handle, or from anywhere when it is scrolled to the top */
  var drag = null;
  document.addEventListener('touchstart', function (e) {
    var sh = e.target.closest && e.target.closest('.sheet'); if (!sh || !overlay.contains(sh) || e.touches.length > 1) return;
    var handle = e.target.closest('.grab');
    if (!handle && (sh.scrollTop > 0 || e.target.closest('input,textarea,select,.chips'))) return;
    drag = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), el: sh, dy: 0, live: !!handle };
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!drag) return;
    var dy = e.touches[0].clientY - drag.y, dx = Math.abs(e.touches[0].clientX - drag.x);
    if (!drag.live) { if (dy < -4 || dx > 10) { drag = null; return; } if (dy < 8) return; drag.live = true; drag.y += 8; dy -= 8; }
    drag.dy = Math.max(0, dy); drag.el.style.transition = 'none'; drag.el.style.transform = 'translateY(' + drag.dy + 'px)';
  }, { passive: true });
  function dragEnd(e) {
    if (!drag) return; var d = drag; drag = null; if (!d.dy) return;
    var fast = d.dy > 40 && d.dy / Math.max(1, Date.now() - d.t) > .6;
    if (e.type === 'touchend' && (d.dy > 110 || fast)) attemptClose();   // keeps the unsaved-changes warning
    if (overlay.contains(d.el)) { d.el.style.transition = 'transform .45s var(--ease)'; d.el.style.transform = ''; }
  }
  document.addEventListener('touchend', dragEnd); document.addEventListener('touchcancel', dragEnd);
  document.addEventListener('input', function (e) { if (e.target.id === 'c_expiry') e.target.parentNode.classList.toggle('has', !!e.target.value); });
  document.addEventListener('focusin', function (e) {
    if (e.target.id === 'f_secret' && isIdea()) e.target.select();   // typing replaces the suggestion
    if (e.target.matches && e.target.matches('input,textarea,select')) setTimeout(function () { e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 300);
  });
  function shead(t) { return '<div class="shead"><h2>' + t + '</h2><button class="closex" data-a="close" aria-label="Close">✕</button></div>'; }
  function endRow(act, id, label) { return '<button class="endrow" data-a="' + act + '" data-id="' + esc(id) + '">' + label + '</button>'; }
  /* the one main button of a form */
  function mainBtn() { return [].filter.call(overlay.querySelectorAll('.actions .btn'), function (b) { return !b.classList.contains('ghost') && !b.classList.contains('danger'); }).pop(); }
  /* the keyboard's Enter / Next / Go key: next box, and on the last one it saves */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.isComposing || !e.target.matches || !e.target.matches('input')) return;
    if (e.target.id === 'q') { e.target.blur(); return; }   // searching happens as you type: Enter just puts the keyboard away
    if (!overlay.contains(e.target)) return;
    e.preventDefault();
    var boxes = [].filter.call(overlay.querySelectorAll('input,textarea'), function (x) { return x.type !== 'hidden' && x.type !== 'range' && x.type !== 'date' && !x.disabled && !x.readOnly && x.offsetParent && !x.closest('.gen') && (!x.closest('.morebox') || x.closest('.morebox.open')); });
    var next = boxes[boxes.indexOf(e.target) + 1], m = mainBtn();
    if (next) next.focus(); else if (m) m.click();
  });
  function entrySheet(e) {
    var t = e ? e.type : S.filter === 'BANK' ? 'BANK' : 'WEB', web = t === 'WEB', idea = !e && web ? genPassword(G.len || 16) : '';
    function lab(id, text) { return '<label class="lbl" for="' + id + '">' + text + '</label>'; }
    sheet(shead(e ? 'Edit' : web ? 'New login' : 'New PIN') +
      '<label class="lbl" for="f_name" id="l_name">' + (web ? 'Website or app' : 'Bank name') + '</label><input class="in" id="f_name" autocorrect="off" value="' + esc(e && e.name) + '">' +
      '<div class="webonly' + (web ? '' : ' hidden') + '">' + lab('f_user', 'Username or email') + '<input class="in" id="f_user" value="' + esc(e && e.username) + '" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false"></div>' +
      '<label class="lbl" for="f_secret" id="l_secret">' + (web ? 'Password' : 'Login PIN') + '</label>' +
      '<div class="pwbox"><input id="f_secret" type="' + (idea ? 'text' : 'password') + '" value="' + esc(e ? e.secret : idea) + '" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false"' + (web ? '' : ' inputmode="numeric"') + '>' +
      '<button class="icon" data-a="toggleSecret">' + svg('eye', 20) + '</button><button class="btn" data-a="gen">New one</button></div>' +
      '<div class="meter"><i id="meterfill"></i></div><div class="pwhint"><span id="strength"></span><span id="ideaHint" class="' + (idea ? '' : 'hidden') + '"> · made for you. Already have one? Tap it and type yours.</span></div>' +
      '<button class="moreopt' + (e ? ' on' : '') + '" data-a="moreOpt" aria-expanded="' + !!e + '">' + svg('chevron', 16) + (e ? ' More details' : ' More options') + '</button>' +
      '<div class="morebox' + (e ? ' open' : '') + '" id="moreBox"><div>' +
      '<div class="seg"><button class="chip' + (web ? ' on' : '') + '" data-a="type" data-t="WEB">Website</button>' +
      '<button class="chip' + (web ? '' : ' on') + '" data-a="type" data-t="BANK">Mobile banking</button></div>' +
      '<div class="webonly' + (web ? '' : ' hidden') + '">' + lab('f_link', 'Portal link') + '<input class="in" id="f_link" placeholder="https://…" value="' + esc(e && e.link) + '" inputmode="url" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false"></div>' +
      lab('f_totp', '2FA code (optional)') + '<input class="in" id="f_totp" placeholder="Secret or otpauth:// link" value="' + esc(e && e.totp) + '" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false">' +
      '<div id="genBox">' + genPanelHTML(t) + '</div>' + histHTML(e) + '</div></div>' +
      (e ? endRow('del', e.id, 'Delete') : '') +
      '<div class="actions tall"><button class="btn" data-a="save" data-id="' + esc(e ? e.id : '') + '" data-t="' + t + '">Save</button></div>');
    [['f_name', 200], ['f_link', 500], ['f_user', 300], ['f_secret', 500], ['f_totp', 300]].forEach(function (x) { var el = document.getElementById(x[0]); if (el) el.maxLength = x[1]; });   // same limits the app enforces when saving
    overlay.dataset.type = t; overlay.dataset.idea = idea; overlay.dataset.snap = formState(); showStrength(); if (!e) focusField('f_name');
  }
  /* a suggested password: shown in the open, replaced as soon as you type your own */
  function setIdea(v) {
    var f = document.getElementById('f_secret'); f.value = v; f.type = v ? 'text' : 'password'; overlay.dataset.idea = v;
    document.getElementById('ideaHint').classList.toggle('hidden', !v || overlay.dataset.type !== 'WEB'); showStrength();
  }
  function isIdea() { var f = document.getElementById('f_secret'); return !!f && !!f.value && f.value === overlay.dataset.idea; }
  function refreshIdea() { if (isIdea()) A.gen(); }
  function noteSheet(n) {
    sheet(shead(n ? 'Edit note' : 'New note') + '<input class="in" id="n_title" placeholder="Title" value="' + esc(n && n.title) + '">' +
      '<textarea class="in" id="n_body" rows="10" placeholder="Write something…">' + esc(n && n.body) + '</textarea>' +
      (n ? '<div class="btnrow"><button class="btn ghost" data-a="copyNote" data-id="' + esc(n.id) + '">Copy</button><button class="btn danger" data-a="delNote" data-id="' + esc(n.id) + '">Delete</button></div>' : '') +
      '<div class="actions tall"><button class="btn" data-a="saveNote" data-id="' + esc(n ? n.id : '') + '">Save</button></div>');
    if (!n) focusField('n_title');
  }
  function dateSheet(d) {
    var kind = d ? d.kind : 'birthday', rem = d ? d.remind : [0, 1];
    var opts = [[0, 'On the day'], [1, '1 day before'], [3, '3 days before'], [7, '1 week before']];
    sheet(shead(d ? 'Edit date' : 'New date') +
      '<div class="seg"><button class="chip' + (kind === 'birthday' ? ' on' : '') + '" data-a="dkind" data-k="birthday">🎂 Birthday</button>' +
      '<button class="chip' + (kind === 'important' ? ' on' : '') + '" data-a="dkind" data-k="important">⭐ Important date</button></div>' +
      '<input class="in" id="d_title" placeholder="Name or occasion" value="' + esc(d && d.title) + '">' +
      '<div class="dmy"><input class="in" id="d_day" type="number" inputmode="numeric" min="1" max="31" placeholder="Day" value="' + esc(d && d.day) + '">' +
      '<button class="in pickbtn' + (d ? '' : ' empty') + '" data-a="monthOpen" aria-expanded="false"><span>' + (d ? MONTHS[d.month - 1] : 'Month') + '</span>' + svg('chevron', 15) + '</button><input type="hidden" class="in" id="d_month" value="' + esc(d && d.month) + '">' +
      '<input class="in" id="d_year" type="number" inputmode="numeric" placeholder="Year" aria-label="Year (optional)" value="' + esc(d && d.year) + '"></div>' +
      '<div class="morebox" id="monthBox"><div><div class="mgrid">' + MONTHS.map(function (m, i) { return '<button class="chip' + (d && d.month === i + 1 ? ' on' : '') + '" data-a="monthPick" data-m="' + (i + 1) + '">' + m + '</button>'; }).join('') + '</div></div></div>' +
      '<p class="muted dhint">The year is optional. Add it to see the age.</p><small class="muted">Remind me</small><div class="chips wrap" id="d_rem">' + opts.map(function (o) {
        return '<button class="chip' + (rem.indexOf(o[0]) >= 0 ? ' on' : '') + '" data-a="remToggle" data-r="' + o[0] + '">' + o[1] + '</button>';
      }).join('') + '</div>' + (d ? endRow('delDate', d.id, 'Delete') : '') +
      '<div class="actions tall"><button class="btn" data-a="saveDate" data-id="' + esc(d ? d.id : '') + '" data-k="' + kind + '">Save</button></div>');
    overlay.dataset.kind = kind; if (!d) focusField('d_title');
  }
  function loadImgs(box) {
    [].forEach.call(box.querySelectorAll('img[data-img]'), function (im, i) {
      setTimeout(function () { im.src = N.getImage(im.dataset.img) || ''; }, 40 * i);
    });
  }
  function slotsHTML() {
    return [['front', 'Front'], ['back', 'Back (optional)']].map(function (s) {
      var id = draft[s[0]];
      return '<div class="slot"><small class="muted">' + s[1] + '</small>' + (id ?
        '<img data-img="' + esc(id) + '" alt=""><div class="genrow" style="justify-content:flex-start"><button class="btn ghost" data-a="filterImg" data-s="' + s[0] + '">✂ Crop / filter</button>' +
        '<button class="btn ghost" data-a="rmImg" data-s="' + s[0] + '">Remove</button></div>' :
        '<div class="srcs"><button class="btn" data-a="scanId" data-s="' + s[0] + '">📄 Scan (auto-crop)</button>' +
        '<button class="btn ghost" data-a="pickImg" data-s="' + s[0] + '" data-src="camera">📷 Camera</button>' +
        '<button class="btn ghost" data-a="pickImg" data-s="' + s[0] + '" data-src="gallery">🖼 Gallery</button></div>') + '</div>';
    }).join('');
  }
  function refreshSlots() { var b = document.getElementById('slots'); b.innerHTML = slotsHTML(); loadImgs(b); }
  function cardSheet(c) {
    draft = { id: c ? c.id : '', front: c ? c.front || '' : '', back: c ? c.back || '' : '', orig: { front: c ? c.front || '' : '', back: c ? c.back || '' : '' }, added: [] };
    var kind = c && KINDS[c.kind] ? c.kind : 'aadhaar';
    sheet(shead(c ? 'Edit' : 'New ID or photo') + '<input type="hidden" class="in" id="c_kind" value="' + kind + '"><div class="chips wrap" id="c_kinds">' + Object.keys(KINDS).map(function (k) {
      return '<button class="chip' + (kind === k ? ' on' : '') + '" data-a="kindPick" data-k="' + k + '">' + KINDS[k][0] + ' ' + KINDS[k][1] + '</button>'; }).join('') + '</div>' +
      '<input class="in" id="c_title" placeholder="Name (e.g. My Aadhaar)" value="' + esc(c && c.title) + '">' +
      '<input class="in" id="c_number" placeholder="ID number (optional)" value="' + esc(c && c.number) + '" autocapitalize="characters" autocorrect="off" autocomplete="off" spellcheck="false">' +
      '<label class="lbl" for="c_expiry">Expiry date (optional, you get reminders)</label><div class="datein' + (c && c.expiry ? ' has' : '') + '"><input class="in" id="c_expiry" type="date" value="' + esc(c && c.expiry) + '"><span>Choose a date</span>' + svg('dates', 20) + '</div>' +
      '<div id="slots"></div>' +
      '<input class="in" id="c_note" placeholder="Note (optional)" value="' + esc(c && c.note) + '">' +
      (c ? endRow('delCard', c.id, 'Delete') : '') + '<div class="actions tall"><button class="btn" data-a="saveCard">Save</button></div>');
    refreshSlots();
  }
  function viewSheet(c) {
    var k = KINDS[c.kind] || KINDS.other;
    sheet('<h2>' + k[0] + ' ' + esc(c.title) + '</h2><p class="muted" style="margin-top:-8px">' + k[1] + '</p>' +
      (c.number ? field('Number', '<span id="numv" data-n="0">••••••••</span>',
        '<button class="icon" data-a="revealNum" data-id="' + esc(c.id) + '" aria-label="Show number">' + svg('eye', 20) + '</button><button class="icon" data-a="copyNum" data-id="' + esc(c.id) + '" aria-label="Copy number">' + svg('copy', 20) + '</button>') : '') +
      (c.note ? '<p class="muted">' + esc(c.note) + '</p>' : '') +
      (c.expiry ? '<p class="muted">Expiry: ' + esc(c.expiry) + '</p>' : '') +
      ['front', 'back'].filter(function (s) { return c[s]; }).map(function (s) {
        return '<div class="slot"><small class="muted">' + (s === 'front' ? 'Front' : 'Back') + '</small>' +
          '<img data-img="' + esc(c[s]) + '" alt="" data-a="viewImg" data-f="' + esc(c[s]) + '" style="cursor:zoom-in">' +
          '<div class="btnrow"><button class="btn ghost" data-a="viewImg" data-f="' + esc(c[s]) + '">Open full size</button>' +
          '<button class="btn ghost" data-a="shareImg" data-f="' + esc(c[s]) + '">' + svg('share', 16) + ' Share</button></div></div>'; }).join('') +
      '<div class="actions"><button class="btn ghost" data-a="close">Close</button><button class="btn" data-a="editCard" data-id="' + esc(c.id) + '">Edit</button></div>');
    loadImgs(overlay);
  }
  /* ---------- viewers: scans (PDF pages) and full-size ID photos ---------- */
  function openViewer(title, bodyHTML, actionsHTML) {
    closeViewer();
    var d = document.createElement('div'); d.id = 'viewer';
    d.innerHTML = '<div class="ed-top"><button class="btn ghost" data-a="viewClose">‹ Back</button><b>' + esc(title) + '</b><span></span></div>' +
      '<div class="vw-body" id="vwBody">' + bodyHTML + '</div>' + (actionsHTML ? '<div class="ed-bar"><div class="ed-row">' + actionsHTML + '</div></div>' : '');
    document.body.appendChild(d); return d;
  }
  function closeViewer() { var d = document.getElementById('viewer'); if (d) d.remove(); }
  function showScan(name) {
    var n = N.scanPageCount(name);
    var d = openViewer(scanLabel(name), n ? '<div class="skel"></div><div class="skel"></div>' : '<p class="muted" style="text-align:center;padding:30px">Could not read this PDF.</p>',
      '<button class="btn ghost" data-a="shareScan" data-n="' + esc(name) + '">⤴ Share</button><button class="btn ghost" data-a="ocrScan" data-n="' + esc(name) + '">Aa Text</button><button class="btn" data-a="openScanExt" data-n="' + esc(name) + '">Open in another app</button>');
    if (!n) return;
    var body = document.getElementById('vwBody'), i = 0; body.innerHTML = '';
    (function next() {
      if (i >= n || !document.getElementById('viewer')) return;
      var im = new Image(); im.className = 'vw-page'; im.alt = 'Page ' + (i + 1); im.src = N.scanPreview(name, i); body.appendChild(im); i++;
      setTimeout(next, 30);
    })();
  }
  function showPhoto(id) {
    var src = N.getImage(id);
    openViewer('Photo', src ? '<img class="vw-photo" src="' + src + '" alt="Photo" data-a="vwZoom">' : '<p class="muted" style="text-align:center;padding:30px">Could not open this photo.</p>',
      '<span class="muted">Tap the photo to zoom</span><button class="btn ghost" data-a="shareImg" data-f="' + esc(id) + '">⤴ Share</button>');
  }
  var curEntry = null;
  function histHTML(e) {
    curEntry = e;
    if (!e || !e.history || !e.history.length) return '';
    return '<button class="btn ghost" data-a="histToggle" style="margin-bottom:10px">🕘 Previous ' + (e.type === 'WEB' ? 'passwords' : 'PINs') + ' (' + e.history.length + ')</button>' +
      '<div id="hist" class="hidden">' + e.history.map(function (h, i) {
        return field(new Date(h.t).toLocaleString(), '<span data-n="0" id="hv' + i + '">••••••••</span>',
          '<button class="icon" data-a="histShow" data-i="' + i + '" aria-label="Show or hide">👁</button><button class="icon" data-a="histCopy" data-i="' + i + '" aria-label="Copy">⧉</button>' +
          '<button class="btn ghost" data-a="histUse" data-i="' + i + '" style="padding:7px 12px;font-size:13px">Use</button>');
      }).join('') + '</div>';
  }
  /* a new backup password protects every password you own, so it must be hard to guess (restoring older backups still accepts any password) */
  function backupPwOk(pw) { return pw.length >= 8; }   // 8+ characters; the meter below only advises
  function pwSheet(confirm, action) {
    sheet(shead(action === 'setpw' && S.info.backupPw ? 'Change backup password' : confirm ? 'Set backup password' : 'Backup password') +
      (confirm ? '<p class="muted">You need this password to restore. If you forget it, the backup cannot be opened.' + (action === 'setpw' && S.info.backupPw ? ' Backups you already made keep the password they were made with.' : ' It is saved on this phone (encrypted) and used for every backup, so you are not asked again.') + '</p>' : '') +
      '<input class="in" id="pw1" type="password" placeholder="' + (confirm ? 'Password (8+ characters)' : 'Password') + '">' +
      (confirm ? '<div class="meter"><i id="pwMeter"></i></div><p class="muted" id="pwHint" style="margin:4px 4px 10px;font-size:13px">Use 8 or more characters. Longer is safer.</p>' : '') +
      (confirm ? '<input class="in" id="pw2" type="password" placeholder="Repeat password">' : '') +
      '<div class="actions tall"><button class="btn" data-a="pwOk" data-do="' + action + '" data-confirm="' + (confirm ? 1 : 0) + '">' + (action === 'setpw' ? 'Save' : action === 'backup' ? 'Back up' : action === 'restore' ? 'Restore' : 'Continue') + '</button></div>');
  }
  function banner(text, label, action) {
    var b = document.getElementById('bannerBox'); if (!b) return;
    b.innerHTML = '<div class="banner"><span>' + text + '</span><button class="btn" data-a="' + action + '">' + label + '</button></div>';
  }

  function setMonths(on) {
    if (on && document.activeElement && document.activeElement.blur) document.activeElement.blur();   // the keyboard makes room for the months
    document.getElementById('monthBox').classList.toggle('open', on); overlay.querySelector('.pickbtn').setAttribute('aria-expanded', on);
  }
  function askReminders() { if (S.dates.length && !N.notificationsOn()) N.requestNotifications(); }
  /* ---------- actions ---------- */
  var A = {
    unlock: function () { N.unlock(); },
    startFresh: function () { N.finishOnboarding(); refreshInfo(); S.tab = 'vault'; go('vault'); },
    restorePick: function () { N.pickRestoreFile(); },
    toggle: function (t) {
      var c = t.closest('.entry'); c.classList.toggle('open');
      if (!c.classList.contains('open')) resetReveal(c);
      var fab = document.querySelector('.fab'); if (fab) fab.classList.toggle('away', c.classList.contains('open'));   // never on top of an opened row's buttons
    },
    edit: function (t) { entrySheet(find(t.dataset.id)); },
    add: function () {
      if (S.info.broken) return toast('Restore a backup first, then you can add new things');
      if (S.tab === 'ids') cardSheet(null); else if (S.tab === 'notes') noteSheet(null); else if (S.tab === 'dates') dateSheet(null); else entrySheet(null); },
    tab: function (t) { S.tab = t.dataset.t; S.q = ''; S.pages = 1; go('vault'); },
    editNote: function (t) { noteSheet(S.notes.filter(function (n) { return n.id === t.dataset.id; })[0]); },
    saveNote: function (t) {
      var title = val('n_title').trim(), body = val('n_body');
      if (!title && !body.trim()) return oops('Write something first');
      var id = t.dataset.id || uid(), prev = S.notes.filter(function (x) { return x.id === id; })[0], n = { id: id, title: title, body: body, updated: Date.now(), pin: !!(prev && prev.pin) };
      var i = S.notes.findIndex(function (x) { return x.id === id; }); if (i >= 0) S.notes[i] = n; else S.notes.push(n);
      N.saveNotes(JSON.stringify(S.notes)); tick(1); closeOverlay(); renderList();
    },
    delNote: function (t) {
      var before = S.notes.slice(), gone = S.notes.filter(function (n) { return n.id === t.dataset.id; })[0];
      S.notes = S.notes.filter(function (n) { return n.id !== t.dataset.id; });
      N.saveNotes(JSON.stringify(S.notes)); closeOverlay(); renderList();
      var at = gone ? trashAdd('note', gone) : 0;
      toast('Note deleted', { label: 'Undo', fn: function () { if (at) trashDrop(at); S.notes = before; N.saveNotes(JSON.stringify(S.notes)); renderList(); } });
    },
    editDate: function (t) { dateSheet(S.dates.filter(function (d) { return d.id === t.dataset.id; })[0]); },
    dkind: function (t) {
      overlay.dataset.kind = t.dataset.k; overlay.querySelectorAll('.seg .chip').forEach(function (c) { c.classList.toggle('on', c === t); });
      overlay.querySelector('[data-a=saveDate]').dataset.k = t.dataset.k;
    },
    monthOpen: function () { setMonths(!document.getElementById('monthBox').classList.contains('open')); },
    monthPick: function (t) {
      document.getElementById('d_month').value = t.dataset.m; overlay.querySelectorAll('.mgrid .chip').forEach(function (c) { c.classList.toggle('on', c === t); });
      var b = overlay.querySelector('.pickbtn'); b.classList.remove('empty'); b.firstChild.textContent = MONTHS[t.dataset.m - 1]; setMonths(false);
    },
    kindPick: function (t) { document.getElementById('c_kind').value = t.dataset.k; overlay.querySelectorAll('#c_kinds .chip').forEach(function (c) { c.classList.toggle('on', c === t); }); },
    remToggle: function (t) { t.classList.toggle('on'); },
    saveDate: function (t) {
      var title = val('d_title').trim(), day = parseInt(val('d_day'), 10), month = parseInt(val('d_month'), 10), yr = parseInt(val('d_year'), 10);
      if (!title) return oops('Enter a name');
      if (!month) { setMonths(true); return oops('Choose a month'); }
      if (!(day >= 1 && day <= 31) || day > new Date(2024, month, 0).getDate()) return oops('Enter a valid day');
      var remind = [].map.call(overlay.querySelectorAll('#d_rem .chip.on'), function (c) { return parseInt(c.dataset.r, 10); });
      var id = t.dataset.id || uid(), d = { id: id, kind: t.dataset.k, title: title, day: day, month: month, year: yr > 0 ? yr : null, remind: remind };
      var i = S.dates.findIndex(function (x) { return x.id === id; }); if (i >= 0) S.dates[i] = d; else S.dates.push(d);
      N.saveDates(JSON.stringify(S.dates)); tick(1); closeOverlay(); renderList(); updateBadge();
      if (remind.length) setTimeout(askReminders, 500);   // asked once there is something to remind you of
    },
    delDate: function (t) {
      var before = S.dates.slice(), gone = S.dates.filter(function (d) { return d.id === t.dataset.id; })[0];
      S.dates = S.dates.filter(function (d) { return d.id !== t.dataset.id; });
      N.saveDates(JSON.stringify(S.dates)); closeOverlay(); renderList(); updateBadge();
      var at = gone ? trashAdd('date', gone) : 0;
      toast('Date deleted', { label: 'Undo', fn: function () { if (at) trashDrop(at); S.dates = before; N.saveDates(JSON.stringify(S.dates)); renderList(); updateBadge(); } });
    },
    goSecurity: function () { var m = document.getElementById('menuBox'); if (m) m.remove(); go('security'); },
    fixEntry: function (t) { S.tab = 'vault'; go('vault'); var e = find(t.dataset.id); if (e) entrySheet(e); },
    edFilter: function (t) { E.filter = t.dataset.f; edPreview(); },
    edRot: function () { E.rots[E.idx] = ((E.rots[E.idx] || 0) + 90) % 360; E.crops[E.idx] = null; if (E.cropMode) E.box = { l: 0, t: 0, r: 1, b: 1 }; edPreview(); },
    edCrop: function () {
      if (E.cropMode) { var b = E.box; E.crops[E.idx] = (b && (b.l > .005 || b.t > .005 || b.r < .995 || b.b < .995)) ? b : null; E.cropMode = false; E.box = null; }
      else { E.cropMode = true; E.box = Object.assign({ l: 0, t: 0, r: 1, b: 1 }, E.crops[E.idx] || {}); }
      edPreview();
    },
    edCropReset: function () { E.box = { l: 0, t: 0, r: 1, b: 1 }; cropPlace(); },
    ocrScan: function (t) {
      if (!N.ocrScan) return toast('Update the app to read text from scans');
      toast('Reading text… the first time it may download a small model'); N.ocrScan(t.dataset.n);
    },
    edMoveL: function () { edMove(-1); },
    edMoveR: function () { edMove(1); },
    edDelPage: function () {
      if (E.count < 2) return toast('A scan needs at least one page');
      if (E.cropMode) A.edCrop();
      [E.src, E.rots, E.crops, E.imgs].forEach(function (a) { a.splice(E.idx, 1); });
      E.count--; E.idx = Math.min(E.idx, E.count - 1); toast('Page removed'); edPreview();
    },
    edPrev: function () { if (E.cropMode) A.edCrop(); E.idx = (E.idx + E.count - 1) % E.count; edPreview(); },
    edNext: function () { if (E.cropMode) A.edCrop(); E.idx = (E.idx + 1) % E.count; edPreview(); },
    edCancel: function () { var c = E && E.cancel; closeEditor(); if (c) c(); },
    edDone: edFinish,
    scanId: function (t) { N.scanIdPhoto(t.dataset.s); },
    filterImg: function (t) {
      var s = t.dataset.s, id = draft[s];
      openEditor({ title: 'Edit photo', count: 1, filter: 'original', load: function () { return N.getImage(id); },
        done: function (pages) { if (N.replaceImage(id, pages[0])) { toast('Photo updated'); refreshSlots(); } } });
    },
    pick: function (t) {   // one choice, shown as a list with a tick on the current one
      var k = t.dataset.k, c = choices(k);
      sheet('<div class="asgroup"><div class="ashead why"><b>' + c.t + '</b>' + c.why + '</div>' + c.o.map(function (o) {
        var on = o[0] === c.now; return '<button class="opt' + (on ? ' on' : '') + '" data-a="setS" data-k="' + k + '" data-v="' + o[0] + '" aria-pressed="' + on + '">' + o[1] + (on ? svg('check', 20) : '') + '</button>'; }).join('') +
        (k === 'theme' ? '<div class="swrow">' + ACCENTS.map(function (c, j) { return '<button class="swatch' + ((S.info.accent || 0) === j ? ' on' : '') + '" style="background:' + c + '" data-a="setS" data-k="accent" data-v="' + j + '" aria-label="Accent colour ' + (j + 1) + '"></button>'; }).join('') + '</div>' : '') +
        '</div><div class="asgroup"><button data-a="close"><b>Cancel</b></button></div>');
      overlay.querySelector('.sheet').classList.add('actionsheet');
    },
    tune: function () { S.tune = !S.tune; showTune(); },
    moreOpt: function (t) { var on = document.getElementById('moreBox').classList.toggle('open'); t.setAttribute('aria-expanded', on); t.classList.toggle('on', on); },
    scanMore: function (t) {
      var n = ' data-n="' + esc(t.dataset.n) + '"';
      sheet('<div class="asgroup"><div class="ashead">' + esc(scanLabel(t.dataset.n)) + '</div><button data-a="renameScan"' + n + '>Rename…</button><button data-a="shareScan"' + n + '>Share</button>' +
        '<button class="destructive" data-a="askDelScan"' + n + '>Delete…</button></div><div class="asgroup"><button data-a="close"><b>Cancel</b></button></div>');
      overlay.querySelector('.sheet').classList.add('actionsheet');
    },
    askDelScan: function (t) {   // scans do not go to Recently deleted, so always ask
      sheet('<div class="asgroup"><div class="ashead why"><b>Delete this scan?</b>' + esc(scanLabel(t.dataset.n)) + ' will be removed from this phone. This cannot be undone.</div>' +
        '<button class="destructive" data-a="delScan" data-n="' + esc(t.dataset.n) + '">Delete scan</button></div><div class="asgroup"><button data-a="close"><b>Keep it</b></button></div>');
      overlay.querySelector('.sheet').classList.add('actionsheet');
    },
    setS: function (t) { N.setSetting(t.dataset.k, parseInt(t.dataset.v, 10)); var sv = parseInt(t.dataset.v, 10), sk = { auto_lock_s: 'autoLockSec', clip_s: 'clipSec', theme: 'theme', accent: 'accent', secure: 'secure', widget_names: 'widgetNames', text_zoom: 'textZoom', remind_hour: 'remindHour', haptics: 'haptics' }[t.dataset.k];
      S.info[sk] = (sk === 'secure' || sk === 'widgetNames' || sk === 'haptics') ? sv === 1 : sv; applyTheme(); if (sk === 'haptics' && sv === 1) tick(1);   // feel it straight away
      if (t.classList.contains('switch')) { t.classList.toggle('on', sv === 1); t.setAttribute('aria-checked', sv === 1 ? 'true' : 'false'); t.dataset.v = sv === 1 ? 0 : 1; }
      else if (S.screen === 'vault' && S.tab === 'settings') renderList();   // shows the new value; the page stays where it is
    },
    lockNow: function () { N.lockNow(); },
    importPick: function () { N.pickImportFile(); },
    importGo: function () {
      var rows = S.importRows || []; rows.forEach(function (e) { N.upsert(JSON.stringify(e)); });
      S.importRows = null; loadEntries(); closeOverlay(); toast('Imported ' + rows.length + ' logins'); S.tab = 'settings'; go('vault');
    },
    goTrash: function () { go('trash'); },
    goLog: function () { go('log'); },
    goEmergency: function () { go('emergency'); },
    trashRestore: function (t) {
      var at = parseInt(t.dataset.at, 10), x = trashLoad().filter(function (y) { return y.at === at; })[0]; if (!x) return;
      if (x.k === 'entry') { N.upsert(JSON.stringify(x.d)); loadEntries(); }
      else if (x.k === 'note') { S.notes = S.notes.filter(function (n) { return n.id !== x.d.id; }).concat([x.d]); N.saveNotes(JSON.stringify(S.notes)); }
      else { S.dates = S.dates.filter(function (d) { return d.id !== x.d.id; }).concat([x.d]); N.saveDates(JSON.stringify(S.dates)); updateBadge(); }
      trashDrop(at); go('trash'); toast('Restored');
    },
    trashPurge: function (t) {
      if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Sure?'; return; }
      trashDrop(parseInt(t.dataset.at, 10)); go('trash');
    },
    logShare: function () { N.shareText('Tools error log', N.logText()); },
    logClear: function () { N.clearLog(); go('log'); },
    breachCheck: function () { runBreach(); },
    copyTotp: function (t) { var e = find(t.dataset.id); if (e && e.totp) totp(e.totp).then(function (c) { N.copy('2FA code', c, true); }, function () { toast('Invalid 2FA secret'); }); },
    emToggle: function (t) { t.classList.toggle('on'); },
    emSelAll: function () { var all = document.querySelectorAll('#em_list .chip'), on = [].every.call(all, function (c) { return c.classList.contains('on'); }); [].forEach.call(all, function (c) { c.classList.toggle('on', !on); }); },
    emPw: function (t) { [].forEach.call(t.parentNode.children, function (c) { c.classList.toggle('on', c === t); }); },
    emShare: function () {
      var ids = [].filter.call(document.querySelectorAll('#em_list .chip.on'), function (c) { return true; }).map(function (c) { return c.dataset.id; });
      var pw = !!document.querySelector('[data-a=emPw][data-v="1"].on'), note = val('em_note').trim();
      if (!ids.length && !note) return toast('Choose some accounts or write a note first');
      var lines = ['Emergency sheet · ' + new Date().toLocaleDateString(), ''];
      if (note) lines.push(note, '');
      if (ids.length) lines.push('Accounts:');
      ids.forEach(function (id) {
        var e = find(id); if (!e) return;
        lines.push('• ' + e.name + (e.username ? ' · user: ' + e.username : '') + (e.link ? ' · ' + e.link : '') + (pw ? ' · ' + (e.type === 'WEB' ? 'password: ' : 'PIN: ') + e.secret : ''));
      });
      N.shareText('Emergency sheet', lines.join('\n'));
    },
    alsoGo: function (t) { S.tab = t.dataset.t; go('vault'); },
    histToggle: function () { document.getElementById('hist').classList.toggle('hidden'); },
    histShow: function (t) { var el = document.getElementById('hv' + t.dataset.i), on = el.dataset.n === '1'; el.textContent = on ? '••••••••' : curEntry.history[t.dataset.i].s; el.dataset.n = on ? '0' : '1'; },
    histCopy: function (t) { N.copy('Old password', curEntry.history[t.dataset.i].s, true); },
    histUse: function (t) { var f = document.getElementById('f_secret'); f.value = curEntry.history[t.dataset.i].s; f.type = 'text'; showStrength(); toast('Old password filled in. Save to keep it.'); },
    histKeep: function (t) { var n = parseInt(t.dataset.n, 10); N.setHistoryKeep(n); S.info.historyKeep = n; go('security'); toast(n ? 'Keeping the last ' + n + ' passwords' : 'Password history is off'); },
    renameScan: function (t) {
      var n = t.dataset.n;
      sheet('<h2>Rename scan</h2><input class="in" id="rn_t" maxlength="80" placeholder="e.g. Rent agreement" value="' + esc(scanNames[n] || '') + '">' +
        '<div class="actions"><button class="btn ghost" data-a="close">Cancel</button><button class="btn" data-a="renameOk" data-n="' + esc(n) + '">Save</button></div>');
      focusField('rn_t');
    },
    renameOk: function (t) { N.renameScan(t.dataset.n, val('rn_t')); closeOverlay(); renderList(); },
    openScan: function (t) { showScan(t.dataset.n); },
    openScanExt: function (t) { N.openScan(t.dataset.n); },
    viewClose: closeViewer,
    vwZoom: function (t) { t.classList.toggle('zoom'); },
    viewImg: function (t) { showPhoto(t.dataset.f); },
    pinNote: function (t) { var n = S.notes.filter(function (x) { return x.id === t.dataset.id; })[0]; if (!n) return; n.pin = !n.pin; N.saveNotes(JSON.stringify(S.notes)); renderList(); },
    copyNote: function (t) { var n = S.notes.filter(function (x) { return x.id === t.dataset.id; })[0]; if (n) N.copy('Note', (n.title ? n.title + '\n\n' : '') + n.body, false); },
    fav: function (t) { var e = find(t.dataset.id); if (!e) return; e.fav = !e.fav; N.upsert(JSON.stringify(e)); renderList(); toast(e.fav ? 'Added to favourites' : 'Removed from favourites'); },
    clearQ: function () { S.q = ''; var q = document.getElementById('q'); q.value = ''; document.getElementById('clr').classList.add('hidden'); renderList(); q.focus(); },
    toggleSecret: function () { var f = document.getElementById('f_secret'); f.type = f.type === 'password' ? 'text' : 'password'; },
    gopt: function (t) {
      var o = t.dataset.o, on = Object.keys(CLS).filter(function (k) { return G[k]; });
      if (G[o] && on.length === 1) return toast('Keep at least one character type');
      G[o] = !G[o]; t.classList.toggle('on', G[o]); t.setAttribute('aria-pressed', G[o] ? 'true' : 'false'); refreshIdea();
    },
    pinlen: function (t) {
      G.pinLen = parseInt(t.dataset.l, 10);
      overlay.querySelectorAll('[data-a=pinlen]').forEach(function (c) { c.classList.toggle('on', c === t); }); refreshIdea();
    },
    gen: function () {
      var type = overlay.dataset.type;
      setIdea(type === 'BANK' ? genPin(G.pinLen) : genPassword(parseInt(val('g_len'), 10) || 16));   // shown, so you can see what was generated
    },
    viewCard: function (t) { viewSheet(S.cards.filter(function (c) { return c.id === t.dataset.id; })[0]); },
    editCard: function (t) { var c = S.cards.filter(function (x) { return x.id === t.dataset.id; })[0]; closeOverlay(); cardSheet(c); },
    revealNum: function (t) {
      var c = S.cards.filter(function (x) { return x.id === t.dataset.id; })[0], el = document.getElementById('numv');
      var on = el.dataset.n === '1'; el.textContent = on ? '••••••••' : c.number; el.dataset.n = on ? '0' : '1';
    },
    copyNum: function (t) { N.copy('ID number', S.cards.filter(function (x) { return x.id === t.dataset.id; })[0].number, true); },
    shareImg: function (t) { N.shareImage(t.dataset.f); },
    pickImg: function (t) { N.pickImage(t.dataset.s, t.dataset.src); },
    rmImg: function (t) {
      var s = t.dataset.s, id = draft[s];
      if (draft.added.indexOf(id) >= 0) { N.deleteImage(id); draft.added.splice(draft.added.indexOf(id), 1); }
      draft[s] = ''; refreshSlots();
    },
    saveCard: function () {
      var title = val('c_title').trim();
      if (!title) return oops('Enter a name');
      if (!draft.front && !draft.back && !val('c_number').trim()) return oops('Add a photo or an ID number');
      var c = { id: draft.id || uid(), kind: val('c_kind'), title: title, number: val('c_number').trim(), note: val('c_note').trim(), front: draft.front, back: draft.back, expiry: val('c_expiry') };
      ['front', 'back'].forEach(function (s) { if (draft.orig[s] && draft.orig[s] !== draft[s]) N.deleteImage(draft.orig[s]); });   // replaced or removed photos
      var i = S.cards.findIndex(function (x) { return x.id === c.id; }); if (i >= 0) S.cards[i] = c; else S.cards.push(c);
      N.saveCards(JSON.stringify(S.cards)); draft.added = []; draft = null; tick(1); closeOverlay(); renderList();
    },
    delCard: function (t) {
      if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Tap again to delete'; return; }
      var c = S.cards.filter(function (x) { return x.id === t.dataset.id; })[0];
      if (c) { if (c.front) N.deleteImage(c.front); if (c.back) N.deleteImage(c.back); }
      S.cards = S.cards.filter(function (x) { return x.id !== t.dataset.id; });
      N.saveCards(JSON.stringify(S.cards)); draft && (draft.added = []); closeOverlay(); renderList();
    },
    autoOn: function () { if (S.info.backupPw) { N.setAutoBackup(true, 1, ''); toast('Turning on…'); } else pwSheet(true, 'auto'); },
    autoOff: function () { N.setAutoBackup(false, 1, ''); },
    autoDays: function (t) { N.setAutoBackup(true, parseInt(t.dataset.d, 10), ''); toast('Updating schedule…'); },
    scanQr: function () { N.scanQr(); },
    scanDoc: function () { N.scanDocument(); },
    qrCopy: function () { N.copy('Scanned code', S.qr, false); },
    qrOpen: function () { N.openUrl(S.qr); },
    qrClear: function () { S.qr = null; renderList(); },
    shareScan: function (t) { N.shareScan(t.dataset.n); },
    delScan: function (t) {
      tick(2); N.deleteScan(t.dataset.n); renderList(); toast('Scan deleted');
    },
    copyUser: function (t) { var e = find(t.dataset.id); if (!e) return; N.copy('Username', e.username || '', false); ticked(t); },
    copySecret: function (t) { var e = find(t.dataset.id); if (!e) return; N.copy(e.type === 'WEB' ? 'Password' : 'PIN', e.secret, true); ticked(t); },
    open: function (t) { var e = find(t.dataset.id); if (!e) return; if (N.openLogin) N.openLogin(e.id); else N.openUrl(e.link); },
    reveal: function (t) {
      var e = find(t.dataset.id), val = t.closest('.field').querySelector('.val');
      var shown = val.dataset.shown === '1';
      val.textContent = shown ? '••••••••' : e.secret; val.dataset.shown = shown ? '0' : '1';
    },
    cancelQ: function () { var q = document.getElementById('q'); if (q) { q.value = ''; q.blur(); } S.q = ''; var c = document.getElementById('clr'); if (c) c.classList.add('hidden'); renderList(); },
    moreRows: function () { S.pages = (S.pages || 1) + 1; renderList(); },
    toggleSort: function () { S.sort = S.sort === 'new' ? 'az' : 'new'; renderList(); },
    filter: function (t) { S.filter = t.dataset.f; S.pages = 1; renderList(); },
    goBackup: function () { var m = document.getElementById('menuBox'); if (m) m.remove(); go('backup'); },
    checkUpd: function () { var m = document.getElementById('menuBox'); if (m) m.remove(); N.checkUpdates(true); },
    back: function () { refreshInfo(); go('vault'); if (S.backY) window.scrollTo(0, S.backY); S.backY = 0; },   // return to the same place on the page
    chooseFolder: function () { N.chooseFolder(); },
    backupNow: function () { if (!S.info.folderName) return toast('Choose a backup folder first'); if (S.info.backupPw) { toast('Encrypting backup…'); N.backupNow(''); } else pwSheet(true, 'backup'); },
    changePw: function () { pwSheet(true, 'setpw'); },
    type: function (t) {
      var type = t.dataset.t; overlay.dataset.type = type;
      overlay.querySelectorAll('.seg .chip').forEach(function (c) { c.classList.toggle('on', c === t); });
      [].forEach.call(overlay.querySelectorAll('.webonly'), function (w) { w.classList.toggle('hidden', type !== 'WEB'); });
      document.getElementById('l_name').textContent = type === 'WEB' ? 'Website or app' : 'Bank name'; document.getElementById('l_secret').textContent = type === 'WEB' ? 'Password' : 'Login PIN';
      var s = document.getElementById('f_secret'), fresh = !overlay.querySelector('[data-a=save]').dataset.id;
      if (fresh) { overlay.querySelector('h2').textContent = type === 'WEB' ? 'New login' : 'New PIN'; if (!s.value || isIdea()) setIdea(type === 'WEB' ? genPassword(G.len || 16) : ''); }   // your bank gives you the PIN, so none is suggested
      s.inputMode = type === 'BANK' ? 'numeric' : 'text';
      document.getElementById('genBox').innerHTML = genPanelHTML(type); showStrength();
      var save = overlay.querySelector('[data-a=save]'); if (save) save.dataset.t = type;
    },
    save: function (t) {
      var type = t.dataset.t, name = val('f_name').trim(), secret = val('f_secret');
      if (!name || !secret) return oops('Name and ' + (type === 'WEB' ? 'password' : 'PIN') + ' are required');
      var tsec = totpSecret(val('f_totp'));
      if (tsec && !b32(tsec).length) return oops('That 2FA secret does not look right');
      var old = t.dataset.id ? find(t.dataset.id) : null, keep = S.info.historyKeep == null ? 5 : S.info.historyKeep;
      var hist = old && old.history ? old.history.slice() : [];
      if (old && old.secret !== secret) hist.unshift({ s: old.secret, t: Date.now() });   // remember the password being replaced
      hist = keep > 0 ? hist.slice(0, keep) : [];
      var e = {
        id: t.dataset.id || (window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()),
        type: type, name: name, secret: secret, history: hist, fav: !!(old && old.fav), totp: tsec,
        changed: (old && old.secret === secret && old.changed) ? old.changed : Date.now(),
        link: type === 'WEB' ? val('f_link').trim() : '', username: type === 'WEB' ? val('f_user').trim() : ''
      };
      N.upsert(JSON.stringify(e)); loadEntries(); tick(1); closeOverlay(); renderList();
    },
    del: function (t) {
      var gone = find(t.dataset.id); if (!gone) return closeOverlay();
      N.remove(t.dataset.id); loadEntries(); closeOverlay(); renderList();
      var at = trashAdd('entry', gone);
      toast('Deleted ' + gone.name, { label: 'Undo', fn: function () { N.upsert(JSON.stringify(gone)); trashDrop(at); loadEntries(); renderList(); } });
    },
    ocrCopy: function () { N.copy('Scan text', val('ocrText'), true); },
    ocrShare: function () { N.shareText('Scan text', val('ocrText')); },
    close: closeOverlay,
    scrim: function (t, ev) { if (ev.target === t) attemptClose(); },
    pwOk: function (t) {
      var pw = val('pw1');
      if (pw.length < 8) return toast('Password must be at least 8 characters');
      if (t.dataset.confirm === '1' && !backupPwOk(pw)) return toast('Use at least 8 characters for the backup password');
      if (t.dataset.confirm === '1' && pw !== val('pw2')) return toast('Passwords do not match');
      closeOverlay(); toast(t.dataset.do === 'restore' ? 'Restoring…' : t.dataset.do === 'setpw' ? 'Saving…' : 'Encrypting backup…');
      if (t.dataset.do === 'setpw') N.setBackupPassword(pw); else if (t.dataset.do === 'backup') N.backupNow(pw); else if (t.dataset.do === 'auto') N.setAutoBackup(true, 1, pw); else N.restore(pw);
    },
    installApk: function () { N.installApk(); },
    reloadUi: function () { N.reload(); }
  };
  function val(id) { var el = document.getElementById(id); return el ? el.value : ''; }
  function resetReveal(card) {
    card.querySelectorAll('.val[data-shown="1"]').forEach(function (v) { v.textContent = '••••••••'; v.dataset.shown = '0'; });
  }

  /* long-press a vault row for quick actions; swipe a row left for Star / Delete */
  var LP = null, SW = { row: null, open: null };
  function swClose(except) { if (SW.open && SW.open !== except) { var r = SW.open; r.style.transform = ''; r.classList.remove('swiped'); SW.open = null; setTimeout(function () { r.classList.remove('swiping'); }, 560); } }
  document.addEventListener('pointerdown', function (ev) {
    var row = ev.target.closest && ev.target.closest('#list .entry');
    if (!row || ev.target.closest('input,a,.swa')) { if (!ev.target.closest('.swa')) swClose(null); return; }
    var onBtn = !!ev.target.closest('button');
    swClose(row);
    var x0 = ev.clientX, y0 = ev.clientY, base = row.classList.contains('swiped') ? -150 : 0, locked = false, moved = false;
    clearTimeout(LP); if (!onBtn) LP = setTimeout(function () {
      LP = null; if (moved) return; window.__lp = Date.now(); tick(0);
      var e = find(row.dataset.id); if (e) entryActions(e);
    }, 480);
    function mv(e) {
      var dx = e.clientX - x0, dy = e.clientY - y0;
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) { moved = true; clearTimeout(LP); LP = null; }
      if (!locked && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.4 && !row.classList.contains('open')) { locked = true; row.classList.add('swiping'); row.style.transition = 'none'; try { row.setPointerCapture(ev.pointerId); } catch (x) { } }
      if (locked) { var t = base + dx; if (t > 0) t = t / 4; if (t < -170) t = -170 + (t + 170) / 4; row.style.transform = 'translateX(' + t + 'px)'; }
    }
    function up(e) {
      document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
      clearTimeout(LP); LP = null;
      if (!locked) return;
      window.__lp = Date.now();   // swallow the click that follows a swipe
      var t = base + (e.clientX - x0), open = t < -70;
      row.style.transition = ''; row.style.transform = open ? 'translateX(-150px)' : '';
      row.classList.toggle('swiped', open); if (open) { SW.open = row; tick(0); } else { if (SW.open === row) SW.open = null; setTimeout(function () { row.classList.remove('swiping'); }, 560); }
    }
    document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  });
  document.addEventListener('click', function (ev) {
    if (window.__lp && Date.now() - window.__lp < 450 && ev.target.closest('#list .entry') && !ev.target.closest('.swa')) { ev.stopPropagation(); ev.preventDefault(); return; }
    var inSheet = ev.target.closest('.actionsheet button[data-a]');
    if (inSheet && inSheet.dataset.a !== 'close') closeOverlay();
    var m = document.getElementById('menuBox');
    if (m && !ev.target.closest('.menu') && !ev.target.closest('[data-a=menu]')) m.remove();
    var t = ev.target.closest('[data-a]');
    if (t && A[t.dataset.a]) { if (TICKS[t.dataset.a] != null) tick(TICKS[t.dataset.a]); A[t.dataset.a](t, ev); }
  });
  var QT = 0;
  document.addEventListener('input', function (ev) {
    if (ev.target.id === 'q') { S.q = ev.target.value; S.pages = 1; document.getElementById('clr').classList.toggle('hidden', !S.q); clearTimeout(QT); if (S.entries.length > 2000) QT = setTimeout(renderList, 160); else renderList(); }
    if (ev.target.id === 'g_len') { G.len = parseInt(ev.target.value, 10); document.getElementById('g_len_v').textContent = ev.target.value; refreshIdea(); }
    if (ev.target.id === 'f_secret') { document.getElementById('ideaHint').classList.add('hidden'); showStrength(); }
    if (ev.target.id === 'pw1' && document.getElementById('pwMeter')) {
      var pv = ev.target.value, ok = backupPwOk(pv), mt = document.getElementById('pwMeter'), ht = document.getElementById('pwHint');
      var weak = ok && strengthText(pv, 'WEB') === 'Weak';
      mt.style.width = Math.min(100, pv.length * 8) + '%'; mt.style.background = !ok ? 'var(--danger)' : weak ? '#d99a1f' : '#4cae7a';
      ht.textContent = !pv ? 'Use 8 or more characters. Longer is safer.' : !ok ? 'Too short: ' + pv.length + ' of 8 characters' : weak ? 'OK, but easy to guess. Longer with numbers or symbols is safer.' : '✓ Good';
    }
  });

  /* ---------- native -> web ---------- */
  window.onNative = function (event, payload) {
    var d = {}; try { d = JSON.parse(payload || '{}'); } catch (e) {}
    switch (event) {
      case 'unlocked':
        S.info = d; applyTheme(); loadAll(); N.cleanMedia();
        go(!d.onboarded && S.entries.length === 0 && !d.broken ? 'welcome' : 'vault');
        if (d.broken) setTimeout(function () { banner('Saved data could not be read. Restore from a backup; nothing was overwritten.', 'Restore', 'restorePick'); }, 50);
        break;
      case 'locked': try { if (E && E.cancel) E.cancel(); } catch (x) {} closeEditor(); closeViewer(); draft = null; clearTimeout(REST); S.entries = []; AUD = null; S.cards = []; S.notes = []; S.dates = []; S.qr = null; refreshInfo(); S.checked = false; go('lock'); break;
      case 'folder': S.info.folderName = d.name; if (S.screen === 'backup') go('backup'); break;
      case 'backup': S.info.lastBackup = d.lastBackup || S.info.lastBackup; toast(d.message); if (S.screen === 'backup') go('backup'); break;
      case 'backuppw': toast(d.message); refreshInfo(); if (S.screen === 'backup') go('backup'); break;
      case 'autobackup': toast(d.message); refreshInfo(); if (S.screen === 'backup') go('backup'); break;
      case 'importFile': importCsv(d.text); break;
      case 'restorePicked': pwSheet(false, 'restore'); break;
      case 'restore':
        toast(d.message);
        if (d.ok) { refreshInfo(); loadAll(); go('vault'); }
        break;
      case 'apk': banner('New app version ' + esc(d.versionName) + ' is available', 'Install', 'installApk'); break;
      case 'ui': banner('Interface updated to v' + esc(d.version), 'Reload', 'reloadUi'); break;
      case 'toast': toast(d.message); break;
      case 'image':
        if (!draft) { N.deleteImage(d.id); break; }   // form was closed while picking
        if (draft[d.slot] && draft.added.indexOf(draft[d.slot]) >= 0) { N.deleteImage(draft[d.slot]); draft.added.splice(draft.added.indexOf(draft[d.slot]), 1); }
        draft[d.slot] = d.id; draft.added.push(d.id); refreshSlots(); break;
      case 'scanPages':
        openEditor({ title: 'Scan · ' + d.count + (d.count === 1 ? ' page' : ' pages'), count: d.count, filter: 'auto', doneLabel: 'Save PDF',
          load: function (i) { return N.scanPage(i); }, cancel: function () { N.discardScan(); },
          done: function (pages) { pages.forEach(function (u, i) { N.putPage(i, u); }); toast('Creating PDF…'); N.finishPdf(pages.length); } });
        break;
      case 'qr': S.qr = d.value; S.tab = 'scan'; go('vault'); break;
      case 'ocr':
        if (!document.getElementById('viewer')) break;
        if (d.error) { toast('Could not read text: ' + d.error); break; }
        if (!d.text) { toast('No text found on this scan'); break; }
        sheet('<h2>Text in this scan</h2><textarea class="in" id="ocrText" rows="12" readonly>' + esc(d.text) + '</textarea>' +
          '<div class="actions"><button class="btn ghost" data-a="close">Close</button><button class="btn ghost" data-a="ocrShare">Share</button><button class="btn" data-a="ocrCopy">Copy all</button></div>');
        break;
      case 'scans': toast(d.message); if (S.screen === 'vault' && S.tab === 'scan') renderList(); break;
    }
  };
  window.Tools = {
    back: function () {
      if (document.getElementById('viewer')) { closeViewer(); return true; }
      if (E) { A.edCancel(); return true; }
      if (overlay.innerHTML) { attemptClose(); return true; }
      var m = document.getElementById('menuBox'); if (m) { m.remove(); return true; }
      if (S.screen === 'backup' || S.screen === 'security' || S.screen === 'trash' || S.screen === 'log' || S.screen === 'emergency') { A.back(); return true; }
      if (S.screen === 'vault') {
        // step out one level at a time: search -> filter -> other tab -> Vault tab -> (press again to exit)
        if (S.q) { S.q = ''; renderList(); var si = document.getElementById('q'); if (si) si.value = ''; var cl = document.getElementById('clr'); if (cl) cl.classList.add('hidden'); return true; }
        if (S.tab === 'vault' && S.filter !== 'all') { S.filter = 'all'; renderList(); return true; }
        if (S.tab !== 'vault') { S.tab = 'vault'; S.q = ''; go('vault'); return true; }
        var now = Date.now();
        if (now - (window.__lastBack || 0) > 2000) { window.__lastBack = now; toast('Press back again to exit'); return true; }
      }
      return false;
    }
  };

  /* ---------- start ---------- */
  refreshInfo();
  if (S.info.unlocked) { loadAll(); go(!S.info.onboarded && S.entries.length === 0 ? 'welcome' : 'vault'); }
  else go('lock');
})();
