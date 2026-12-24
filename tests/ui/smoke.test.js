// Presses every button on every screen with realistic data and fails on any script error.
exports.name = 'smoke';
exports.cases = [{ name: 'clicking every control raises no errors', run: async (browser, h, assert) => {
  const { page: p, errors } = await h.open(browser);
  const sweep = async () => {
    const n = await p.$$eval('[data-a]', els => els.length);
    for (let i = 0; i < n; i++) {
      await p.evaluate(i => { const el = [...document.querySelectorAll('[data-a]')][i]; if (el && !['installApk', 'lockNow', 'reload', 'back'].includes(el.dataset.a)) el.click(); }, i);
      await p.waitForTimeout(20);
      await p.evaluate(() => { try { while (window.Tools.back()) { } } catch (e) { } });
    }
  };
  for (const t of ['vault', 'notes', 'dates', 'ids', 'scan']) {
    await p.evaluate(t => [...document.querySelectorAll('nav [data-a]')].find(x => x.dataset.t === t).click(), t); await p.waitForTimeout(250); await sweep();
  }
  for (const s of ['goSettings', 'goSecurity', 'goBackup', 'goTrash', 'goLog', 'goEmergency']) {
    await p.evaluate(() => { try { while (window.Tools.back()) { } } catch (e) { } });
    await p.evaluate(() => document.querySelector('nav [data-a]').click()); await p.waitForTimeout(120);
    await p.evaluate(() => document.querySelector('[data-a=menu]').click());
    await p.evaluate(s => { const x = document.querySelector('[data-a=' + s + ']'); x && x.click(); }, s); await p.waitForTimeout(200);
    await sweep();
  }
  assert.deepStrictEqual([...new Set(errors)], []);
  await p.close();
} }];
