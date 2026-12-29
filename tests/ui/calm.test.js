// The simplified screens (v7): fewer buttons on show, and nothing lost behind them.
exports.name = 'calm';
const tab = async (p, t) => { await p.evaluate(t => document.querySelector(`nav [data-t=${t}]`).click(), t); await p.waitForTimeout(500); };
const day = n => new Date(Date.now() + n * 864e5), iso = n => { const d = day(n); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
exports.cases = [
  { name: 'quick copy shows starred logins, copies the right one, and hides while searching or filtering', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser); await p.waitForTimeout(500);
    assert.deepStrictEqual(await p.$$eval('.fv', n => n.map(x => x.dataset.id)), ['1']);
    await p.click('.fv'); assert.ok((await p.evaluate(() => window.__st.calls)).includes('copy:12:true')); assert.strictEqual(await p.textContent('.fv small'), 'Copied');
    await p.fill('#q', 'g'); assert.ok(!(await p.$('.fv'))); await p.fill('#q', ''); assert.ok(await p.$('.fv'));
    await p.evaluate(() => document.querySelector('[data-f=BANK]').click()); assert.ok(!(await p.$('.fv'))); await p.waitForTimeout(500); assert.ok(await p.isVisible('#chips'), 'a filter in use stays visible');
    await p.evaluate(() => window.Tools.back()); assert.ok(await p.$('.fv')); await p.waitForTimeout(600); assert.ok(!(await p.isVisible('#chips')));
    assert.deepStrictEqual(errors, []); await p.close();
  } },
  { name: 'star and open live in the opened row, and the row stays open after starring', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser); await p.waitForTimeout(500);
    assert.strictEqual((await p.$$('.head button')).length, 3, 'one button per row');
    await p.click('.entry[data-id="1"] .head .name'); await p.waitForTimeout(600); assert.ok(await p.$('.fab.away'), '+ steps aside');
    await p.click('.entry[data-id="1"] .rowacts [data-a=fav]'); await p.waitForTimeout(500);
    assert.ok(await p.$('.entry.open[data-id="1"]')); assert.strictEqual(await p.evaluate(() => window.__st.entries.find(e => e.id === '1').fav), false); assert.ok(!(await p.$('.fv')));
    await p.click('.entry.open [data-a=open]'); assert.ok((await p.evaluate(() => window.__st.calls)).includes('N.openLogin')); assert.deepStrictEqual(errors, []); await p.close();
  } },
  { name: 'new login suggests a strong password; typing replaces it; a bank PIN is never invented', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser); const v = () => p.inputValue('#f_secret');
    await p.click('[data-a=add]'); await p.waitForTimeout(500); const a = await v(); assert.ok(a.length === 16); await p.click('.pwbox [data-a=gen]'); const b = await v(); assert.ok(b !== a && b.length === 16);
    await p.click('#f_secret'); await p.keyboard.type('MyOwn#Pass12'); assert.strictEqual(await v(), 'MyOwn#Pass12', 'the suggestion is replaced, not added to'); assert.ok(!(await p.isVisible('#ideaHint')));
    await p.click('[data-a=moreOpt]'); await p.waitForTimeout(500); await p.evaluate(() => { const r = document.getElementById('g_len'); r.value = 24; r.dispatchEvent(new Event('input', { bubbles: true })); });
    assert.strictEqual(await v(), 'MyOwn#Pass12', 'moving the slider must not change your own password');
    await p.click('[data-t=BANK][data-a=type]'); assert.strictEqual(await v(), 'MyOwn#Pass12');
    await p.click('[data-a=close]'); await p.waitForTimeout(300); await p.click('[data-a=add]'); await p.waitForTimeout(500);
    assert.strictEqual((await v()).length, 24, 'your length is remembered'); await p.click('[data-a=moreOpt]'); await p.waitForTimeout(500); await p.click('[data-t=BANK][data-a=type]');
    assert.strictEqual(await v(), ''); assert.strictEqual(await p.textContent('#l_secret'), 'Login PIN'); await p.fill('#f_name', 'SBI'); await p.fill('#f_secret', '7391'); await p.click('[data-a=save]');
    const e = await p.evaluate(() => window.__st.entries.find(x => x.name === 'SBI')); assert.strictEqual(e.type, 'BANK'); assert.strictEqual(e.secret, '7391'); assert.deepStrictEqual(errors, []); await p.close();
  } },
  { name: 'editing shows every field, keeps the password hidden and loses nothing on save', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser); await p.click('.entry[data-id="1"] .head .name'); await p.waitForTimeout(500); await p.click('.entry.open [data-a=edit]'); await p.waitForTimeout(600);
    assert.ok(await p.isVisible('#f_link') && await p.isVisible('#f_totp')); assert.strictEqual(await p.getAttribute('#f_secret', 'type'), 'password');
    const before = await p.evaluate(() => JSON.stringify(window.__st.entries.find(e => e.id === '1'))); await p.click('[data-a=save]'); await p.waitForTimeout(300);
    const b = JSON.parse(before), a = await p.evaluate(() => window.__st.entries.find(e => e.id === '1')); for (const k of ['type', 'name', 'link', 'username', 'secret', 'totp', 'fav', 'changed', 'history']) assert.deepStrictEqual(a[k], b[k], k);
    assert.deepStrictEqual(errors, []); await p.close();
  } },
  { name: 'dates: the next one is shown once, in the ring; IDs: the one to renew comes first', run: async (browser, h, assert) => {
    const D = (id, n, x) => ({ id, kind: 'birthday', title: 'P' + id, day: day(n).getDate(), month: day(n).getMonth() + 1, remind: [0], ...x });
    const { page: p, errors } = await h.open(browser, { fixture: { dates: [D('b', 20), D('a', 5), D('c', 0)], cards: [{ id: 'x', kind: 'aadhaar', title: 'Aadhaar', number: '1' }, { id: 'y', kind: 'passport', title: 'Passport', number: '1', expiry: iso(12) }, { id: 'z', kind: 'pan', title: 'Zed', number: '1', expiry: iso(-3) }] } });
    await tab(p, 'dates'); assert.deepStrictEqual(await p.$$eval('#list .card', n => n.map(x => x.dataset.id)), ['c', 'a', 'b']); assert.strictEqual(await p.textContent('.ring'), 'Today');
    await p.fill('#q', 'Pc'); assert.deepStrictEqual(await p.$$eval('#list .card', n => n.map(x => x.dataset.id)), ['c'], 'search finds the next date too');
    await tab(p, 'ids'); assert.deepStrictEqual(await p.$$eval('#list .card', n => n.map(x => x.dataset.id)), ['z', 'y', 'x']); assert.deepStrictEqual(await p.$$eval('.tag', n => n.map(x => x.textContent)), ['Expired', 'Renew soon', 'Show']);
    await p.click('.wal'); await p.waitForTimeout(400); assert.ok(await p.$('#overlay [data-a=editCard]')); assert.deepStrictEqual(errors, []); await p.close();
  } },
  { name: 'scan menu: rename and share work, delete always asks first', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser); await tab(p, 'scan'); const calls = () => p.evaluate(() => window.__st.calls); const menu = async a => { await p.click('[data-a=scanMore]'); await p.waitForTimeout(500); await p.click(`#overlay [data-a=${a}]`); await p.waitForTimeout(500); };
    await menu('renameScan'); assert.ok(await p.isVisible('#rn_t')); await p.click('[data-a=close]'); await p.waitForTimeout(300); await menu('shareScan'); assert.ok((await calls()).includes('N.shareScan'));
    assert.ok(!(await p.$('#viewer')), 'the menu button must not open the scan'); await menu('askDelScan'); assert.ok(!(await calls()).includes('N.deleteScan')); await p.click('#overlay [data-a=close]'); await p.waitForTimeout(300); assert.ok(!(await calls()).includes('N.deleteScan'));
    await menu('askDelScan'); await p.click('#overlay [data-a=delScan]'); assert.ok((await calls()).includes('N.deleteScan')); assert.deepStrictEqual(errors, []); await p.close();
  } },
  { name: 'keyboard open: bar and + make room, and the field and Save stay visible', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser); const size = height => p.setViewportSize({ width: 390, height });
    await p.click('#q'); await size(440); await p.waitForTimeout(300); assert.ok(!(await p.isVisible('.nav')) && !(await p.isVisible('.fab')));
    await size(800); await p.waitForTimeout(300); assert.ok(await p.isVisible('.nav') && await p.isVisible('.fab'), 'they return when it closes');
    await p.click('.cancelq'); await p.waitForTimeout(400); await p.click('[data-a=add]'); await p.waitForTimeout(500); await size(400);
    for (const f of ['#f_name', '#f_user', '#f_secret']) { await p.click(f); await p.waitForTimeout(900); const r = await p.evaluate(f => { const a = document.querySelector(f).getBoundingClientRect(), s = document.querySelector('.actions .btn').getBoundingClientRect(); return { top: a.top, bottom: a.bottom, save: s.top, end: s.bottom, H: innerHeight }; }, f); assert.ok(r.top >= 0 && r.bottom <= r.save && r.end <= r.H, f + ' ' + JSON.stringify(r)); }
    await p.setViewportSize({ width: 800, height: 390 }); await p.waitForTimeout(300); assert.ok(!(await p.evaluate(() => document.documentElement.classList.contains('kb'))), 'turning the phone is not a keyboard'); assert.deepStrictEqual(errors, []); await p.close();
  } },
  { name: 'every tab name fits with extra large text, and messages are not squeezed', run: async (browser, h, assert) => {
    for (const width of [340, 390]) {
      const { page: p } = await h.open(browser, { width }); await p.evaluate(() => { window.__st.settings.textZoom = 130; window.onNative('unlocked', window.Native.state()); });
      for (const t of ['vault', 'notes', 'dates', 'ids', 'scan', 'settings']) { await tab(p, t); await p.evaluate(() => document.querySelectorAll('.nav em').forEach(e => e.style.fontSize = parseFloat(getComputedStyle(e).fontSize) * 1.3 + 'px')); await p.waitForTimeout(700);
        const r = await p.evaluate(() => { const b = document.querySelector('.nav button.on'), e = b.querySelector('em'); return { need: e.scrollWidth, got: e.clientWidth, right: e.getBoundingClientRect().right, edge: b.getBoundingClientRect().right }; }); assert.ok(r.need <= r.got + 1 && r.right <= r.edge, width + ' ' + t + ' ' + JSON.stringify(r)); }
      await tab(p, 'vault'); await p.evaluate(() => { window.__lastBack = 0; window.Tools.back(); }); await p.waitForTimeout(400); assert.ok(await p.evaluate(() => document.getElementById('toast').getBoundingClientRect().height) < 60, 'one line'); await p.close();
    }
  } }
];
