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
    await p.evaluate(() => document.querySelector('[data-a=menu]').click());
    await p.evaluate(() => document.querySelector('[data-a=goSettings]').click()); await p.waitForTimeout(500);
    assert.ok(!(await p.evaluate(() => document.getElementById('minibar').classList.contains('on'))));
    await p.evaluate(() => window.scrollTo({ top: 400, behavior: 'instant' })); await p.waitForTimeout(300);
    assert.ok(await p.evaluate(() => document.getElementById('minibar').classList.contains('on')));
    assert.strictEqual(await p.evaluate(() => document.querySelector('#minibar b').textContent), 'Settings');
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(300);
    assert.ok(!(await p.evaluate(() => document.getElementById('minibar').classList.contains('on')))); await p.close();
  } },
  { name: 'vibration setting is offered and applied', run: async (browser, h, assert) => {
    const { page: p } = await h.open(browser);
    await p.evaluate(() => document.querySelector('[data-a=menu]').click());
    await p.evaluate(() => document.querySelector('[data-a=goSettings]').click()); await p.waitForTimeout(400);
    assert.deepStrictEqual(await p.$$eval('[data-k=haptics]', n => n.map(x => x.textContent)), ['On', 'Off']);
    await p.click('[data-k=haptics][data-v="0"]'); await p.waitForTimeout(200);
    assert.strictEqual(await p.evaluate(() => document.querySelector('[data-k=haptics].on').textContent), 'Off');
    await p.evaluate(() => { window.__st.calls.length = 0; });
    await p.evaluate(() => document.querySelector('[data-a=back]').click()); await p.waitForTimeout(300);
    await p.click('nav [data-t=notes]'); await p.waitForTimeout(200);
    assert.ok(!(await p.evaluate(() => window.__st.calls)).includes('N.haptic'), 'no tick when vibration is off'); await p.close();
  } }
];
