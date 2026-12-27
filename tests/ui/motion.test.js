exports.name = 'motion';
exports.cases = [
  { name: 'tab bar highlight follows the selected tab and taps send a haptic tick', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser);
    const pos = () => p.evaluate(() => { const n = document.querySelector('.nav'), on = n.querySelector('button.on'), pl = n.querySelector('.navpill'); return { want: on.offsetLeft, got: new DOMMatrix(getComputedStyle(pl).transform).m41, w: pl.offsetWidth, ow: on.offsetWidth, label: on.textContent.trim() }; });
    await p.waitForTimeout(700);
    let a = await pos(); assert.ok(Math.abs(a.got - a.want) < 2 && Math.abs(a.w - a.ow) < 2, JSON.stringify(a));
    await p.click('nav [data-t=ids]'); await p.waitForTimeout(900);
    a = await pos(); assert.strictEqual(a.label, 'IDs'); assert.ok(Math.abs(a.got - a.want) < 2, JSON.stringify(a));
    assert.ok((await p.evaluate(() => window.__st.calls)).includes('N.haptic'));
    assert.deepStrictEqual(errors, []); await p.close();
  } },
  { name: 'tab switches keep the bar steady (no re-fade of the whole screen)', run: async (browser, h, assert) => {
    const { page: p } = await h.open(browser);
    await p.click('nav [data-t=notes]'); await p.waitForTimeout(50);
    assert.ok(await p.evaluate(() => document.querySelector('.screen').classList.contains('tabswitch'))); await p.close();
  } },
  { name: 'large title collapses into a glass title bar when scrolling', run: async (browser, h, assert) => {
    const { page: p } = await h.open(browser);
    await p.evaluate(() => document.querySelector('nav [data-t=settings]').click());
    await p.evaluate(() => document.querySelector('[data-a=goSettings]').click()); await p.waitForTimeout(500);
    assert.ok(!(await p.evaluate(() => document.getElementById('minibar').classList.contains('on'))));
    await p.evaluate(() => window.scrollTo({ top: 400, behavior: 'instant' })); await p.waitForTimeout(300);
    assert.ok(await p.evaluate(() => document.getElementById('minibar').classList.contains('on')));
    assert.strictEqual(await p.evaluate(() => document.querySelector('#minibar b').textContent), 'Settings');
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(300);
    assert.ok(!(await p.evaluate(() => document.getElementById('minibar').classList.contains('on')))); await p.close();
  } },
  { name: 'vibration switch is offered and applied', run: async (browser, h, assert) => {
    const { page: p } = await h.open(browser);
    await p.evaluate(() => document.querySelector('nav [data-t=settings]').click());
    await p.evaluate(() => document.querySelector('[data-a=goSettings]').click()); await p.waitForTimeout(400);
    assert.strictEqual(await p.getAttribute('[data-k=haptics]', 'aria-checked'), 'true');
    await p.click('[data-k=haptics]'); await p.waitForTimeout(200);
    assert.strictEqual(await p.getAttribute('[data-k=haptics]', 'aria-checked'), 'false');
    await p.evaluate(() => { window.__st.calls.length = 0; });
    await p.evaluate(() => document.querySelector('[data-a=back]').click()); await p.waitForTimeout(300);
    await p.click('nav [data-t=notes]'); await p.waitForTimeout(200);
    assert.ok(!(await p.evaluate(() => window.__st.calls)).includes('N.haptic'), 'no tick when vibration is off'); await p.close();
  } },
  { name: 'settings headings get tinted icon tiles and 3-way choices become segmented controls', run: async (browser, h, assert) => {
    const { page: p } = await h.open(browser);
    await p.evaluate(() => document.querySelector('nav [data-t=settings]').click());
    await p.evaluate(() => document.querySelector('[data-a=goSettings]').click()); await p.waitForTimeout(400);
    assert.ok((await p.$$('.card h3 .tile')).length >= 5);
    assert.ok(await p.$('.chips.segc [data-k=theme]'), 'theme is a segmented control'); await p.close();
  } },
  { name: 'search shows Cancel while focused and Cancel clears it', run: async (browser, h, assert) => {
    const { page: p } = await h.open(browser);
    const w = () => p.evaluate(() => document.querySelector('.cancelq').getBoundingClientRect().width);
    assert.ok((await w()) < 2);
    await p.click('#q'); await p.fill('#q', 'git'); await p.waitForTimeout(600); assert.ok((await w()) > 40);
    await p.click('.cancelq'); await p.waitForTimeout(200);
    assert.strictEqual(await p.inputValue('#q'), ''); assert.strictEqual((await p.$$('.card.entry')).length, 3); await p.close();
  } },
  { name: 'long-press on a row opens quick actions; swiping reveals Star and Delete', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser);
    const box = await (await p.$('.card.entry .head')).boundingBox();
    await p.mouse.move(box.x + 120, box.y + box.height / 2); await p.mouse.down(); await p.waitForTimeout(650); await p.mouse.up(); await p.waitForTimeout(500);
    assert.ok(await p.$('.actionsheet'), 'quick actions sheet');
    assert.ok((await p.$$eval('.actionsheet button', n => n.map(x => x.textContent))).some(t => /Delete/.test(t)));
    assert.ok(!(await p.evaluate(() => document.querySelector('.card.entry').classList.contains('open'))), 'row must not expand after a long press');
    await p.click('.actionsheet [data-a=copySecret]'); await p.waitForTimeout(300);
    assert.ok(!(await p.$('.actionsheet')), 'sheet closes after choosing');
    assert.ok((await p.evaluate(() => window.__st.calls)).some(c => c.startsWith('copy:')));
    const b2 = await (await p.$('.card.entry .head')).boundingBox();
    await p.mouse.move(b2.x + 250, b2.y + b2.height / 2); await p.mouse.down();
    await p.mouse.move(b2.x + 120, b2.y + b2.height / 2, { steps: 6 }); await p.mouse.move(b2.x + 60, b2.y + b2.height / 2, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(700);
    assert.ok(await p.evaluate(() => document.querySelector('.card.entry').classList.contains('swiped')), 'row swiped open');
    const before = await p.evaluate(() => window.__st.entries.length);
    await p.click('.card.entry.swiped .sw-del', { force: true }); await p.waitForTimeout(300);
    assert.strictEqual(await p.evaluate(() => window.__st.entries.length), before - 1, 'swipe-delete removed one entry');
    assert.deepStrictEqual(errors, []); await p.close();
  } }
];
