// Presses every button on every screen with realistic data and fails on any script error.
exports.name = 'smoke';
exports.cases = [
  { name: 'Settings is one page with every option on it; no menu button remains', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser);
    assert.ok(!(await p.$('[data-a=menu]')), 'old three-dot menu is gone');
    await p.click('nav [data-t=settings]'); await p.waitForTimeout(400);
    const acts = await p.$$eval('#list .setrow', n => n.map(x => x.dataset.k || x.dataset.a || x.querySelector('.switch').dataset.k));
    assert.deepStrictEqual(acts, ['goSecurity', 'goBackup', 'lockNow', 'text_zoom', 'theme', 'remind_hour', 'haptics', 'auto_lock_s', 'clip_s', 'secure', 'widget_names', 'importPick', 'goTrash', 'goEmergency', 'goLog', 'checkUpd']);
    assert.ok(!(await p.$('.fab')), 'no Add button on Settings');
    await p.click('#list [data-a=goLog]'); await p.waitForTimeout(500); const y = await p.evaluate(() => scrollY); assert.strictEqual(y, 0, 'a new screen starts at the top');
    await p.evaluate(() => window.Tools.back()); await p.waitForTimeout(500);
    assert.ok(await p.$('#list .setrow'), 'back returns to the Settings tab'); assert.ok(await p.evaluate(() => scrollY) > 100, 'and to the same place on it');
    await p.click('#list [data-a=lockNow]'); await p.click('#list [data-a=checkUpd]');
    const calls = await p.evaluate(() => window.__st.calls);
    assert.ok(calls.includes('N.lockNow') && calls.includes('N.checkUpdates'), 'lock and update check reach the app');
    assert.deepStrictEqual(errors, []); await p.close();
  } },{ name: 'clicking every control raises no errors', run: async (browser, h, assert) => {
  const { page: p, errors } = await h.open(browser);
  const sweep = async () => {
    const n = await p.$$eval('[data-a]', els => els.length);
    for (let i = 0; i < n; i++) {
      await p.evaluate(i => { const el = [...document.querySelectorAll('[data-a]')][i]; if (el && !['installApk', 'lockNow', 'reload', 'back'].includes(el.dataset.a)) el.click(); }, i);
      await p.waitForTimeout(20);
      await p.evaluate(() => { try { while (window.Tools.back()) { } } catch (e) { } });
    }
  };
  for (const t of ['vault', 'notes', 'dates', 'ids', 'scan', 'settings']) {
    await p.evaluate(t => [...document.querySelectorAll('nav [data-a]')].find(x => x.dataset.t === t).click(), t); await p.waitForTimeout(250); await sweep();
  }
  for (const s of ['goSecurity', 'goBackup', 'goTrash', 'goLog', 'goEmergency']) {
    await p.evaluate(() => { try { while (window.Tools.back()) { } } catch (e) { } });
    await p.evaluate(() => document.querySelector('nav [data-a]').click()); await p.waitForTimeout(120);
    await p.evaluate(() => document.querySelector('nav [data-t=settings]').click());
    await p.evaluate(s => { const x = document.querySelector('[data-a=' + s + ']'); x && x.click(); }, s); await p.waitForTimeout(200);
    await sweep();
  }
  assert.deepStrictEqual([...new Set(errors)], []);
  await p.close();
} }];
