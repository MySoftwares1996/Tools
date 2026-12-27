exports.name = 'vault';
const names = p => p.$$eval('.card.entry .name', n => n.map(x => x.textContent));
exports.cases = [
  { name: 'sorting, counts and empty state', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser, { fixture: { entries: [
      { id: '1', type: 'WEB', name: 'Zeta', username: 'a', secret: 'Zz#9kQ!mP2xL7v', history: [], changed: 100 },
      { id: '2', type: 'WEB', name: 'Alpha', username: 'b', secret: 'Aa#9kQ!mP2xL7w', history: [], changed: 500 },
      { id: '3', type: 'BANK', name: 'HDFC', secret: '839201', history: [] }] } });
    assert.deepStrictEqual(await names(p), ['Alpha', 'HDFC', 'Zeta']);
    await p.click('[data-a=toggleSort]');
    assert.deepStrictEqual(await names(p), ['Alpha', 'Zeta', 'HDFC']);
    assert.ok((await p.$$eval('#chips .chip', n => n.map(x => x.textContent))).some(t => /Websites\s*2/.test(t)));
    await p.fill('#q', 'zzzz'); assert.strictEqual(await p.textContent('.empty p'), 'No matches');
    assert.deepStrictEqual(errors, []); await p.close();
  } },
  { name: 'unsaved-changes guard on the add form', run: async (browser, h, assert) => {
    const { page: p } = await h.open(browser);
    await p.click('[data-a=add]'); await p.waitForTimeout(450); await p.fill('#f_name', 'Typing');
    await p.evaluate(() => window.Tools.back()); await p.waitForTimeout(150);
    assert.ok(await p.isVisible('.sheet'), 'first back must keep the form open');
    await p.evaluate(() => window.Tools.back()); await p.waitForTimeout(300);
    assert.ok(!(await p.$('.sheet')), 'second back discards');
    await p.click('[data-a=add]'); await p.waitForTimeout(450); await p.evaluate(() => window.Tools.back()); await p.waitForTimeout(300);
    assert.ok(!(await p.$('.sheet')), 'an untouched form closes at once'); await p.close();
  } },
  { name: 'saving a login stores it and lists it', run: async (browser, h, assert) => {
    const { page: p } = await h.open(browser);
    await p.click('[data-a=add]'); await p.waitForTimeout(450);
    await p.fill('#f_name', 'NewSite'); await p.fill('#f_secret', 'Str0ng!Passw0rd#1'); await p.click('[data-a=save]'); await p.waitForTimeout(200);
    assert.ok((await names(p)).includes('NewSite'));
    assert.ok((await p.evaluate(() => window.__st.entries.map(e => e.name))).includes('NewSite')); await p.close();
  } },
  { name: 'new backup passwords must be strong, restore password is not checked', run: async (browser, h, assert) => {
    const { page: p } = await h.open(browser);
    const tryPw = async (pw, confirm) => {
      await p.evaluate(c => { document.querySelector('nav [data-t=settings]').click(); }, 0);
      await p.evaluate(() => document.querySelector('[data-a=goBackup]').click()); await p.waitForTimeout(150);
      await p.evaluate(c => document.querySelector(c ? '[data-a=backupNow]' : '[data-a=restorePick]').click(), confirm); await p.waitForTimeout(400);
      if (!confirm) await p.evaluate(() => window.onNative('restorePicked', '{}')), await p.waitForTimeout(400);
      await p.fill('#pw1', pw); if (confirm) await p.fill('#pw2', pw);
      await p.click('[data-a=pwOk]'); await p.waitForTimeout(150);
      const started = await p.evaluate(() => window.__st.calls.filter(c => c === 'N.backupNow' || c === 'N.restore').length);
      await p.evaluate(() => { window.__st.calls.length = 0; try { while (window.Tools.back()) { } } catch (e) { } }); await p.waitForTimeout(100);
      return started;
    };
    assert.strictEqual(await tryPw('abcdefghij', true), 0, 'ten lowercase letters are too easy to guess');
    assert.strictEqual(await tryPw('Short1!', true), 0, 'under 10 characters');
    assert.strictEqual(await tryPw('Tr1cky-Backup-Pass', true), 1, 'strong password is accepted');
    assert.strictEqual(await tryPw('oldpass8', false), 1, 'restoring an old 8-character backup still works'); await p.close();
  } },
  { name: 'TOTP code matches RFC 6238 test vector', run: async (browser, h, assert) => {
    const p = await browser.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { window.Native = new Proxy({ state: () => JSON.stringify({ unlocked: true, onboarded: true }), list: () => JSON.stringify([{ id: '1', type: 'WEB', name: 'G', secret: 'Xk#29!mPq7vL', history: [], totp: 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ' }]), notes: () => '[]', dates: () => '[]', cards: () => '[]', notificationsOn: () => true }, { get: (t, k) => k in t ? t[k] : () => '' }); });
    await p.clock.install({ time: 55000 });
    await p.goto(h.UI); await p.clock.runFor(2500); await p.waitForTimeout(300);
    assert.strictEqual((await p.$eval('.totp', e => e.textContent)).replace(/\s/g, ''), '287082');   // t=59s, SHA1, secret "12345678901234567890"
    assert.deepStrictEqual(errs, []); await p.close();
  } }
];
