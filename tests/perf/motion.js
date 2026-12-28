// Smoothness measurements on a slowed-down CPU (6x), with 2,000 logins. Prints numbers; run before and after a change.
// frame gap = longest time without a new frame in the 700 ms after a tap. Lower is smoother.
const { open, launch } = require('../ui/harness');
(async () => {
  const entries = []; for (let i = 0; i < 2000; i++) entries.push({ id: 'e' + i, type: i % 5 ? 'WEB' : 'BANK', name: 'Site ' + i, link: 'https://x.in', username: 'user' + i, secret: i % 5 ? 'Qw!' + i + 'zXcV9#' : '48' + i, history: [], changed: Date.now(), fav: false });
  const b = await launch(); const { page: p } = await open(b, { fixture: { entries } });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 }); await p.waitForTimeout(1500);
  const run = sel => p.evaluate(sel => new Promise(res => {
    const el = document.querySelector(sel); let last = performance.now(), t0 = last, max = 0, first = 0, n = 0, slow = 0;
    el.click();
    const f = () => { const t = performance.now(), g = t - last; if (!first) first = t - t0; else { if (g > max) max = g; if (g > 34) slow++; } n++; last = t; t - t0 < 700 ? requestAnimationFrame(f) : res({ first, max, slow, n }); }; requestAnimationFrame(f);
  }), sel);
  const med = a => a.sort((x, y) => x - y)[a.length >> 1];
  const steps = [['switch to Notes', 'nav [data-t=notes]'], ['switch to Vault (2,000 logins)', 'nav [data-t=vault]'], ['open Add sheet', '[data-a=add]'], ['close sheet', '#overlay [data-a=close]'], ['filter Banking', '[data-f=BANK]'], ['filter All', '[data-f=all]'], ['switch to Settings', 'nav [data-t=settings]'], ['open Backup screen', '[data-a=goBackup]'], ['go back', '[data-a=back]']];
  const r = {}; for (let k = 0; k < 5; k++) for (const [n, s] of steps) { const x = await run(s); (r[n] = r[n] || []).push(x); await p.waitForTimeout(250); }
  console.log('action'.padEnd(34) + 'response ms  longest gap ms  slow frames');
  for (const n in r) console.log(n.padEnd(34) + String(Math.round(med(r[n].map(x => x.first)))).padStart(8) + String(Math.round(med(r[n].map(x => x.max)))).padStart(15) + String(med(r[n].map(x => x.slow))).padStart(13));
  await b.close();
})();
