// Stress test: 100,000+ realistic Indian-style records (plus deliberately bad data) through the real UI files.
// Run: cd tests && NODE_PATH=... node stress/stress.js [count]
const { open, launch } = require('../ui/harness');
const N = +process.argv[2] || 100000;
let seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296; const pick = a => a[Math.floor(rnd() * a.length)];
const FIRST = ['Aarav', 'Vivaan', 'Lakshmi', 'Priya', 'Ravi', 'Sai', 'Anitha', 'Kiran', 'Suresh', 'Meena', 'Venkat', 'Divya', 'Arjun', 'Neha', 'Rahul', 'Pooja', 'Srinivas', 'Kavya'];
const LAST = ['Reddy', 'Sharma', 'Naidu', 'Iyer', 'Patel', 'Gupta', 'Rao', 'Nair', 'Singh', 'Kumar', 'Mukkapati', 'Das', 'Joshi'];
const SITES = ['amazon.in', 'flipkart.com', 'irctc.co.in', 'sbi.co.in', 'hdfcbank.com', 'icicibank.com', 'paytm.com', 'phonepe.com', 'swiggy.com', 'zomato.com', 'incometax.gov.in', 'uidai.gov.in', 'github.com', 'gmail.com'];
const BANKS = ['SBI YONO', 'HDFC NetBanking', 'ICICI iMobile', 'Axis Mobile', 'Kotak 811', 'PNB One', 'Canara ai1', 'BoB World'];
const NASTY = ['', ' ', '<script>alert(1)</script>', '"quoted" & \'single\'', 'ధన్యవాదాలు 🙏 ₹5,00,000', 'a'.repeat(3000), '\u202Ertl', 'null', '0', '-1', '😀😀😀'];
const entries = [];
for (let i = 0; i < N; i++) {
  const web = rnd() < 0.8, site = pick(SITES), person = pick(FIRST) + '.' + pick(LAST).toLowerCase();
  let name = web ? site.split('.')[0] + ' ' + (i % 5000) : pick(BANKS) + ' ' + (i % 3000);
  let secret = web ? (rnd() < 0.05 ? 'Password@123' : rnd() < 0.05 ? 'Reuse#Pass9!' : Math.random().toString(36).slice(2, 14) + 'A#9') : (rnd() < 0.1 ? '1234' : String(1000 + Math.floor(rnd() * 9000)));
  const e = { id: 'e' + i, type: web ? 'WEB' : 'BANK', name, link: web ? 'https://www.' + site + '/login' : '', username: web ? person + '@gmail.com' : '', secret, history: [], totp: '', changed: Date.now() - Math.floor(rnd() * 900) * 86400000, fav: rnd() < 0.02 };
  if (i % 997 === 0) { e.name = pick(NASTY) || 'blank-name'; e.username = pick(NASTY); }   // bad data
  if (i % 1499 === 0) e.name = entries.length ? entries[entries.length - 1].name : e.name;     // duplicate names
  entries.push(e);
}
const notes = [], dates = [], cards = [];
for (let i = 0; i < 20000; i++) notes.push({ id: 'n' + i, title: i % 50 === 0 ? pick(NASTY) : 'EMI ' + i + ' ₹' + (Math.floor(rnd() * 9e6)).toLocaleString('en-IN'), body: i % 400 === 0 ? 'x'.repeat(20000) : 'Paid ₹' + Math.floor(rnd() * 1e5) + ' to ' + pick(FIRST), updated: Date.now() - Math.floor(rnd() * 1e10), pin: rnd() < 0.01 });
for (let i = 0; i < 20000; i++) dates.push({ id: 'd' + i, kind: rnd() < .6 ? 'birthday' : 'important', title: pick(FIRST) + ' ' + pick(LAST), month: i % 301 === 0 ? 2 : 1 + Math.floor(rnd() * 12), day: i % 301 === 0 ? 29 : 1 + Math.floor(rnd() * 28), year: rnd() < .5 ? 1940 + Math.floor(rnd() * 70) : undefined, remind: [0, 1] });
dates.push({ id: 'bad1', kind: 'birthday', title: 'Feb 31', month: 2, day: 31 }, { id: 'bad2', kind: 'birthday', title: 'No month', day: 5 });
for (let i = 0; i < 20000; i++) cards.push({ id: 'c' + i, kind: pick(['aadhaar', 'pan', 'licence', 'passport', 'other']), title: pick(FIRST) + ' ' + pick(LAST) + ' ' + i, number: String(Math.floor(rnd() * 1e12)), note: '', expiry: i % 7 === 0 ? 'garbage' : (2024 + Math.floor(rnd() * 8)) + '-0' + (1 + Math.floor(rnd() * 9)) + '-15' });

// waits first, so rows still being added in the background after the last action are not mistaken for this one
const settle = async (p, act, arg) => { await p.waitForTimeout(1200); return measure(p, act, arg); };
const measure = (p, act, arg) => p.evaluate(([src, arg]) => new Promise(res => {
  const L = document.getElementById('list'), t = performance.now(); let done = false;
  const fin = () => { if (done) return; done = true; mo.disconnect(); void document.body.offsetHeight; res(Math.round(performance.now() - t)); };
  const mo = new MutationObserver(() => requestAnimationFrame(() => requestAnimationFrame(fin))); mo.observe(document.body, { childList: true, subtree: true });
  (new Function('arg', src))(arg); setTimeout(fin, 3000);
}), [act, arg]);
const ms = (p, fn, arg) => p.evaluate(([src, arg]) => { const t = performance.now(); (new Function('arg', src))(arg); return Math.round(performance.now() - t); }, [fn, arg]);
(async () => {
  const b = await launch(); const res = [], fail = [];
  const rec = (name, v, limit) => { res.push([name, v, limit]); if (limit && v > limit) fail.push(name + ' ' + v + 'ms > ' + limit + 'ms'); };
  const t0 = Date.now();
  const { page: p, errors } = await open(b, { fixture: { entries, notes, dates, cards } });
  const load = Date.now() - t0; rec('open app with ' + N + ' logins (incl. page load)', load, 8000);
  const dom = () => p.evaluate(() => document.querySelectorAll('#list .card').length);
  await p.waitForTimeout(1500); rec('DOM cards once the list has filled in', await dom(), 2000);
  const type = q => settle(p, "const el = document.getElementById('q'); el.value = arg; el.dispatchEvent(new Event('input', { bubbles: true }));", q);
  for (const q of ['a', 'amazon', 'amazon 12', 'zzzzzz', 'ధన్య']) rec('search "' + q + '"', await type(q), 1000);
  await type('');
  rec('filter Banking', await settle(p, "document.querySelector('[data-f=BANK]').click()"), 1000);
  rec('filter Saved', await settle(p, "document.querySelector('[data-f=FAV]').click()"), 1000);
  await p.evaluate(() => document.querySelector('[data-f=all]').click()); await p.waitForTimeout(300);
  rec('sort toggle', await settle(p, "document.querySelector('[data-a=toggleSort]').click()"), 1000);
  for (const tab of ['notes', 'dates', 'ids']) { rec('open tab ' + tab + ' (20,000 records)', await settle(p, "document.querySelector('nav [data-t=' + arg + ']').click()", tab), 1500); await p.waitForTimeout(600); const nn = await dom(); rec('  DOM cards on ' + tab + ' (shows first 150 + Show more)', nn, 2000); if (nn < 100) fail.push(tab + ' tab showed only ' + nn + ' cards'); }
  rec('search notes "EMI 1"', await type('EMI 1'), 1000); await type('');
  rec('search IDs "reddy"', await type('reddy'), 1000); await type('');
  await p.evaluate(() => document.querySelector('nav [data-t=vault]').click()); await p.waitForTimeout(300);
  // independent totals
  const shown = await p.evaluate(() => document.querySelector('#chips [data-f=all] small').textContent);   // the header shows a greeting; the total is on the All filter
  const wantTotal = String(N);
  const chips = await p.evaluate(() => [...document.querySelectorAll('#chips .chip small')].map(x => +x.textContent));
  const exp = [N, entries.filter(e => e.fav).length, entries.filter(e => e.type === 'WEB').length, entries.filter(e => e.type === 'BANK').length];
  const ok1 = shown === wantTotal, ok2 = JSON.stringify(chips.slice(0, 4)) === JSON.stringify(exp.filter(x => x)).replace(/^\[|\]$/g, '') || JSON.stringify(chips.slice(0, 4)) === JSON.stringify(exp);
  if (!ok1) fail.push('total mismatch: ' + shown); if (!ok2) fail.push('chip counts ' + chips + ' vs ' + exp);
  // search correctness against an independent filter
  await type('amazon 12'); await p.waitForTimeout(1500); const got = await p.evaluate(() => +(document.querySelector('#list .card.entry') ? document.querySelectorAll('#list .card.entry').length : 0));
  const want = entries.filter(e => (e.name.toLowerCase().indexOf('amazon 12') >= 0 || (e.username || '').toLowerCase().indexOf('amazon 12') >= 0)).length;
  console.log('search "amazon 12": page shows ' + got + ' cards, independent filter finds ' + want);
  if (want <= 200 && got !== want) fail.push('search result count differs: ' + got + ' vs ' + want);
  await type('');
  // user journeys
  rec('add + save an entry via the bridge (upsert + re-render)', await p.evaluate(() => { const t = performance.now(); window.Native.upsert(JSON.stringify({ id: 'new1', type: 'WEB', name: 'NewSite', link: '', username: 'u', secret: 'Zq!8vL#2mWp9', history: [] })); return Math.round(performance.now() - t); }), 1000);
  const heap = await p.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1);
  console.log('\nRESULTS (' + N + ' logins + 20,000 notes + 20,000 dates + 20,000 IDs)');
  res.forEach(r => console.log((r[2] && r[1] > r[2] ? 'FAIL ' : 'ok   ') + r[0].padEnd(60) + String(r[1]).padStart(7) + ' ms' + (r[2] ? '  (limit ' + r[2] + ')' : '')));
  console.log('JS heap: ' + heap + ' MB; page errors: ' + errors.length); errors.slice(0, 5).forEach(e => console.log('  ' + e.slice(0, 200)));
  if (errors.length) fail.push(errors.length + ' page errors');
  console.log(fail.length ? '\nFAILED:\n - ' + fail.join('\n - ') : '\nALL STRESS CHECKS PASSED'); await b.close(); process.exit(fail.length ? 1 : 0);
})();
