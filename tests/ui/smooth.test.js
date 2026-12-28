// Behaviour behind the "smooth and soft" feel: nothing jumps, nothing vanishes, sheets follow the finger.
exports.name = 'smooth';
const touch = (p, type, sel, x, y) => p.evaluate(([type, sel, x, y]) => {
  const el = document.querySelector(sel), t = new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
  el.dispatchEvent(new TouchEvent(type, { bubbles: true, touches: type === 'touchend' ? [] : [t], changedTouches: [t] }));
}, [type, sel, x, y]);
const many = n => Array.from({ length: n }, (_, i) => ({ id: 'e' + i, type: 'WEB', name: 'Site ' + String(i).padStart(4, '0'), link: '', username: 'u' + i, secret: 'Qw!' + i + 'zXcV9#', history: [], changed: Date.now() }));
exports.cases = [
  { name: 'changing a setting keeps the scroll position and updates in place', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser);
    await p.click('nav [data-t=settings]'); await p.click('[data-a=goSettings]'); await p.waitForTimeout(500);
    await p.evaluate(() => { document.querySelector('[data-k=remind_hour]').scrollIntoView({ block: 'center' }); document.querySelector('.screen').dataset.mark = '1'; });
    const y = await p.evaluate(() => scrollY); assert.ok(y > 100, 'scrolled down');
    await p.click('[data-k=remind_hour][data-v="7"]'); await p.waitForTimeout(200);
    assert.ok(Math.abs(await p.evaluate(() => scrollY) - y) < 3, 'page must not jump'); assert.ok(await p.$('.screen[data-mark]'), 'screen is not rebuilt');
    assert.deepStrictEqual(await p.$$eval('[data-k=remind_hour].on', n => n.map(x => x.dataset.v)), ['7']);
    await p.evaluate(() => { document.querySelector('[data-a=back]').click(); }); assert.strictEqual(await p.evaluate(() => scrollY), 0, 'a new screen starts at the top at once, without a visible glide');
    await p.click('[data-a=goSettings]'); await p.waitForTimeout(500);
    const sw = '[data-k=secure]'; const seen = [];
    for (let i = 0; i < 2; i++) { await p.click(sw); seen.push(await p.getAttribute(sw, 'aria-checked')); }
    assert.deepStrictEqual(seen, ['true', 'false'], 'switch goes on and off again'); assert.deepStrictEqual(errors, []); await p.close();
  } },
  { name: 'the tab pill grows from the old tab to the new one', run: async (browser, h, assert) => {
    const { page: p } = await h.open(browser); await p.waitForTimeout(500);
    const w = () => p.evaluate(() => document.querySelector('nav [data-t=ids]').getBoundingClientRect().width);
    await p.evaluate(() => document.querySelector('nav [data-t=ids]').click());
    const start = await w(); await p.waitForTimeout(800); const end = await w();
    assert.ok(start < end * .8, 'starts narrow and grows: ' + start + ' -> ' + end); await p.close();
  } },
  { name: 'a closed sheet slides away as a lifeless copy, and leaves nothing behind when the app locks', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser);
    await p.evaluate(() => document.querySelector('[data-a=add]').click()); await p.waitForTimeout(600);
    let r = await p.evaluate(() => { document.querySelector('#overlay [data-a=close]').click(); return { gone: !document.getElementById('f_name'), copy: document.querySelectorAll('.leaving').length, live: document.querySelectorAll('.leaving [id], .leaving [data-a]').length }; });
    assert.deepStrictEqual(r, { gone: true, copy: 1, live: 0 }); await p.waitForTimeout(400); assert.ok(!(await p.$('.leaving')));
    await p.evaluate(() => document.querySelector('[data-a=add]').click());
    r = await p.evaluate(() => { document.querySelector('#overlay [data-a=close]').click(); window.onNative('locked', '{}'); return document.querySelectorAll('.leaving, .sheet, .entry').length; });
    assert.strictEqual(r, 0, 'nothing may stay visible after locking'); assert.deepStrictEqual(errors, []); await p.close();
  } },
  { name: 'pulling a sheet follows the finger, springs back, closes, and still warns about unsaved changes', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser); const top = () => p.evaluate(() => document.querySelector('#overlay .sheet').getBoundingClientRect().top);
    const add = async () => { await p.evaluate(() => document.querySelector('[data-a=add]').click()); await p.waitForTimeout(650); };
    const pull = async (dy, wait) => { await touch(p, 'touchstart', '#overlay h2', 100, 300); await touch(p, 'touchmove', '#overlay h2', 100, 320); await touch(p, 'touchmove', '#overlay h2', 100, 300 + dy); if (wait) await p.waitForTimeout(wait); };
    await add(); const t0 = await top(); await pull(60, 200); assert.ok(Math.abs(await top() - t0 - 52) < 3, 'moves with the finger: ' + (await top() - t0));
    await touch(p, 'touchend', '#overlay h2', 100, 360); await p.waitForTimeout(600); assert.ok(Math.abs(await top() - t0) < 2, 'springs back');
    await pull(200); await touch(p, 'touchend', '#overlay h2', 100, 500); await p.waitForTimeout(400); assert.ok(!(await p.$('#overlay .sheet')), 'closes');
    await add(); await p.fill('#f_name', 'Unsaved'); await pull(200); await touch(p, 'touchend', '#overlay h2', 100, 500); await p.waitForTimeout(600);
    assert.strictEqual(await p.inputValue('#f_name'), 'Unsaved', 'typed text is not lost by a pull'); assert.deepStrictEqual(errors, []); await p.close();
  } },
  { name: 'big vault: first rows at once, the rest follow in order without gaps, and a search cancels them', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser, { fixture: { entries: many(200) } }); await p.waitForTimeout(1500);
    const names = () => p.$$eval('#list .entry .name', n => n.map(x => x.textContent));
    let n = await names(); assert.strictEqual(n.length, 150); assert.deepStrictEqual(n, n.slice().sort()); assert.strictEqual(new Set(n).size, 150);
    assert.ok(/50 left/.test(await p.textContent('.more-rows')));
    await p.click('.more-rows'); await p.waitForTimeout(1200); n = await names(); assert.strictEqual(n.length, 200); assert.strictEqual(new Set(n).size, 200);
    await p.click('[data-a=toggleSort]'); await p.fill('#q', 'Site 0199'); await p.waitForTimeout(1200); assert.deepStrictEqual(await names(), ['Site 0199'], 'old rows must not be added to search results');
    assert.deepStrictEqual(errors, []); await p.close();
  } },
  { name: 'rows glide to their new place after a delete; the security count stays right', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser); await p.waitForTimeout(900);
    const r = await p.evaluate(() => { document.querySelector('.entry .sw-del').click(); return document.querySelector('#list').getAnimations({ subtree: true }).length; });
    assert.ok(r > 0, 'remaining rows are animated'); await p.waitForTimeout(500);
    const before = await p.textContent('#count'); await p.click('#toast button'); await p.waitForTimeout(300);
    assert.notStrictEqual(await p.textContent('#count'), before, 'undo brings the login and its warning back'); assert.deepStrictEqual(errors, []); await p.close();
  } }
];
