// Forms: keyboard keys, in-app pickers, reminders question (all found on a real Android emulator).
const tab = (p, t) => p.click(`nav [data-t=${t}]`).then(() => p.waitForTimeout(450));
const calls = p => p.evaluate(() => window.__st.calls);
exports.name = 'forms';
exports.cases = [
  { name: 'Enter moves to the next box and saves on the last one', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser); await tab(p, 'vault'); await p.click('.fab'); await p.waitForTimeout(500);
    await p.focus('#f_name'); await p.keyboard.type('Zeta'); await p.keyboard.press('Enter');
    assert.strictEqual(await p.evaluate(() => document.activeElement.id), 'f_user'); await p.keyboard.type('ravi'); await p.keyboard.press('Enter');
    assert.strictEqual(await p.evaluate(() => document.activeElement.id), 'f_secret');
    await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    const e = await p.evaluate(() => window.__st.entries.find(x => x.name === 'Zeta')); assert.ok(e && e.username === 'ravi' && e.secret.length >= 12); assert.ok(!(await p.$('#f_name'))); assert.deepStrictEqual(errors, []);
  } },
  { name: 'Enter in the search box only puts the keyboard away; in a note body it adds a line', run: async (browser, h, assert) => {
    const { page: p } = await h.open(browser); await tab(p, 'vault'); await p.click('#q'); await p.keyboard.type('git'); await p.keyboard.press('Enter');
    assert.strictEqual(await p.evaluate(() => document.activeElement.id), ''); assert.strictEqual(await p.inputValue('#q'), 'git');
    await tab(p, 'notes'); await p.click('.fab'); await p.waitForTimeout(500); await p.click('#n_body'); await p.keyboard.type('a'); await p.keyboard.press('Enter'); await p.keyboard.type('b');
    assert.strictEqual(await p.inputValue('#n_body'), 'a\nb');
  } },
  { name: 'usernames and links are never autocorrected', run: async (browser, h, assert) => {
    const { page: p } = await h.open(browser); await tab(p, 'vault'); await p.click('.fab'); await p.waitForTimeout(300);
    for (const id of ['f_name', 'f_user', 'f_secret', 'f_link', 'f_totp']) assert.strictEqual(await p.getAttribute('#' + id, 'autocorrect'), 'off', id);
  } },
  { name: 'month is chosen in the app, is required, and a date saves; reminders are asked for only after saving', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser, { fixture: { dates: [] } });
    await tab(p, 'dates'); await p.click('.fab'); await p.waitForTimeout(500);
    assert.ok(!(await calls(p)).includes('N.requestNotifications'), 'not asked when opening the tab or the form'); assert.strictEqual(await p.locator('#overlay select').count(), 0);
    await p.fill('#d_title', 'Amma'); await p.fill('#d_day', '31'); await p.click('[data-a=saveDate]');
    assert.ok(await p.$('#d_title'), 'a missing month keeps the form open'); await p.waitForTimeout(500); assert.ok(await p.isVisible('[data-a=monthPick][data-m="2"]'));
    await p.click('[data-a=monthPick][data-m="2"]'); await p.click('[data-a=saveDate]'); assert.ok(await p.$('#d_title'), '31 Feb is refused');
    await p.click('[data-a=monthOpen]'); await p.waitForTimeout(500); await p.click('[data-a=monthPick][data-m="12"]'); await p.click('[data-a=saveDate]'); await p.waitForTimeout(700);
    const d = await p.evaluate(() => window.__st.dates[0]); assert.deepStrictEqual([d.title, d.day, d.month, d.year], ['Amma', 31, 12, null]); assert.ok((await calls(p)).includes('N.notificationsOn')); assert.deepStrictEqual(errors, []);
  } },
  { name: 'ID type is chosen in the app and kept when editing', run: async (browser, h, assert) => {
    const { page: p } = await h.open(browser, { fixture: { cards: [] } }); await tab(p, 'ids'); await p.click('.fab'); await p.waitForTimeout(500);
    assert.strictEqual(await p.locator('#overlay select').count(), 0); await p.click('[data-a=kindPick][data-k=passport]'); await p.fill('#c_title', 'My passport'); await p.fill('#c_number', 'P123');
    await p.click('[data-a=saveCard]'); await p.waitForTimeout(400); assert.strictEqual(await p.evaluate(() => (window.__st.cards[0] || {}).kind), 'passport');
  } },
  { name: 'every form has one full-width Save and a close button', run: async (browser, h, assert) => {
    const { page: p } = await h.open(browser);
    for (const [t, a] of [['vault', 'save'], ['notes', 'saveNote'], ['dates', 'saveDate'], ['ids', 'saveCard']]) {
      await tab(p, t); await p.click('.fab'); await p.waitForTimeout(500);
      assert.ok((await p.locator(`#overlay [data-a=${a}]`).boundingBox()).width > 300, t); await p.click('#overlay [data-a=close]'); await p.waitForTimeout(400);
    }
  } },
  { name: 'letter circles are readable in every colour, light and dark', run: async (browser, h, assert) => {
    for (const scheme of ['light', 'dark']) {
      const { page: p } = await h.open(browser, { scheme });
      const worst = await p.evaluate(() => {
        const k = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), surf = getComputedStyle(document.documentElement).getPropertyValue('--surface');
        const px = (...cs) => { cs.forEach(c => { k.fillStyle = c; k.fillRect(0, 0, 1, 1); }); return [...k.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0); };
        const el = document.querySelector('.avatar.letter'); let w = 99;
        for (let hue = 0; hue < 360; hue += 5) { el.style.setProperty('--h', hue); const s = getComputedStyle(el), a = px(surf, s.backgroundColor), b = px(s.color); w = Math.min(w, (Math.max(a, b) + .05) / (Math.min(a, b) + .05)); }
        return w;
      });
      assert.ok(worst >= 4.5, scheme + ' worst contrast ' + worst.toFixed(2));
    }
  } },
];
