// Shared helpers: opens the real UI files in headless Chromium with a fake `window.Native` bridge.
const path = require('path');
const { chromium } = require('playwright');
const UI = 'file://' + path.resolve(__dirname, '../../app/src/main/assets/ui/index.html');

const FIXTURE = function (opts) {
  const img = (c, w, h) => { const k = document.createElement('canvas'); k.width = w || 300; k.height = h || 200; const g = k.getContext('2d'); g.fillStyle = c || '#8ab'; g.fillRect(0, 0, k.width, k.height); return k.toDataURL('image/jpeg', 1); };
  const st = {
    entries: opts.entries || [
      { id: '1', type: 'WEB', name: 'GitHub', link: 'https://github.com', username: 'me', secret: 'Xk#29!mPq7vL', history: [{ s: 'old1', t: 1 }], totp: 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', changed: Date.now(), fav: true },
      { id: '2', type: 'BANK', name: 'HDFC', link: '', username: '', secret: '1234', history: [] },
      { id: '3', type: 'WEB', name: 'Dup', link: '', username: 'me', secret: 'Xk#29!mPq7vL', history: [] }],
    notes: opts.notes || [{ id: 'n1', title: 'Wifi', body: 'abc', updated: 1, pin: true }],
    dates: opts.dates || [{ id: 'd1', kind: 'birthday', title: 'Amma', month: 12, day: 25, year: 1960, remind: [0, 1] }],
    cards: opts.cards || [{ id: 'c1', kind: 'pan', title: 'PAN', number: 'ABCDE1234F', note: 'n', front: 'm1', back: 'm2', expiry: '2027-01-05' }],
    trash: [], calls: [], settings: {}, pages: opts.pages || ['#ff0000', '#00ff00', '#0000ff']
  };
  window.__st = st;
  const rec = (k, v) => st.calls.push(k + (v === undefined ? '' : ':' + v));
  const base = {
    state: () => JSON.stringify(Object.assign({ unlocked: true, onboarded: true, versionName: 'test', versionCode: 99, uiVersion: 99, folderName: 'Drive', autoOn: true, autoDays: 1, theme: 0, accent: 0, historyKeep: 5, autoLockSec: 30, clipSec: 60, textZoom: 100 }, st.settings)),
    setSetting: (k, v) => { const m = { haptics: 'haptics', remind_hour: 'remindHour', theme: 'theme', accent: 'accent', text_zoom: 'textZoom', auto_lock_s: 'autoLockSec', clip_s: 'clipSec' }; if (m[k]) st.settings[m[k]] = k === 'haptics' ? v === 1 : v; },
    list: () => JSON.stringify(st.entries),
    upsert: j => { const x = JSON.parse(j); const i = st.entries.findIndex(y => y.id === x.id); i >= 0 ? st.entries[i] = x : st.entries.push(x); },
    remove: id => { st.entries = st.entries.filter(x => x.id !== id); },
    notes: () => JSON.stringify(st.notes), saveNotes: j => { st.notes = JSON.parse(j); },
    dates: () => JSON.stringify(st.dates), saveDates: j => { st.dates = JSON.parse(j); },
    cards: () => JSON.stringify(st.cards), saveCards: j => { st.cards = JSON.parse(j); },
    trash: () => JSON.stringify(st.trash), saveTrash: j => { st.trash = JSON.parse(j); },
    getImage: () => img(), scanPage: i => img(st.pages[i], 200, 280), scanPreview: () => img('#ccc', 200, 280), scanPageCount: () => 2,
    putPage: (i, u) => { (st.put = st.put || {})[i] = u; }, finishPdf: n => rec('finishPdf', n), discardScan: () => rec('discardScan'),
    listScans: () => JSON.stringify([{ name: 'scan-1.pdf', size: 5000, time: 1 }]), scanTitles: () => '{}',
    logText: () => 'log', notificationsOn: () => true, replaceImage: () => true,
    ocrScan: n => { rec('ocr', n); setTimeout(() => window.onNative('ocr', JSON.stringify({ name: n, text: 'Hello world\nInvoice 42' })), 30); },
    backupNow: pw => rec('backupNow', pw.length), setBackupPassword: pw => rec('setBackupPassword', pw.length), setAutoBackup: (on, d, pw) => rec('setAutoBackup', on + ':' + pw.length),
    copy: (l, v, s) => rec('copy', v.length + ':' + s)
  };
  window.Native = new Proxy(base, { get: (t, k) => (k in t) ? (...a) => { st.calls.push('N.' + String(k)); return t[k](...a); } : (...a) => { st.calls.push('N.' + String(k)); return ''; } });
  window.confirm = () => true;
  window.fetch = () => Promise.resolve({ ok: true, text: () => Promise.resolve('') });
};

async function open(browser, opts) {
  opts = opts || {};
  const page = await browser.newPage({ viewport: { width: opts.width || 390, height: 800 }, colorScheme: opts.scheme || 'light' });
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
  page.on('console', m => m.type() === 'error' && errors.push('CONSOLE ' + m.text()));
  page.on('dialog', d => d.dismiss());
  await page.addInitScript(FIXTURE, opts.fixture || {});
  await page.goto(UI);
  await page.waitForTimeout(500);
  return { page, errors };
}
const launch = () => chromium.launch();

module.exports = { open, launch, UI };
