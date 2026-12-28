exports.name = 'vault';
const names = p => p.$$eval('.card.entry .name', n => n.map(x => x.textContent));
exports.cases = [
  { name: 'each row copies its own password with one tap, shows a tick, and Edit is inside the opened row', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser); await p.waitForTimeout(500);
    await p.evaluate(() => { window.__st.calls.length = 0; });
    const rows = await p.$$eval('.entry', n => n.map(x => [x.dataset.id, x.querySelector('.head [data-a=copySecret]').getAttribute('aria-label')]));
    const lens = await p.evaluate(() => Object.fromEntries(window.__st.entries.map(e => [e.id, [e.secret.length, e.type]])));
    for (const [id, label] of rows) {
      const b = `.entry[data-id="${id}"] .head [data-a=copySecret]`;
      await p.evaluate(() => { window.__st.calls.length = 0; }); await p.click(b);
      assert.ok((await p.evaluate(() => window.__st.calls)).includes('copy:' + lens[id][0] + ':true'), 'copies as sensitive');
      assert.strictEqual(label, lens[id][1] === 'WEB' ? 'Copy password' : 'Copy PIN');
      assert.ok(await p.$(b + '.done'), 'tick shown'); assert.ok(!(await p.$('.entry.open')), 'row stays closed');
    }
    await p.waitForTimeout(1500); assert.ok(!(await p.$('.icon.done')), 'tick goes away');
    assert.ok(!(await p.$('.head [data-a=edit]')));
    await p.click('.entry .head .name'); await p.waitForTimeout(600); await p.click('.entry.open [data-a=edit]'); await p.waitForTimeout(500);
    assert.strictEqual(await p.inputValue('#f_name'), 'GitHub'); assert.deepStrictEqual(errors, []); await p.close();
  } },
  { name: 'one saved backup password: no prompt for backup-now or auto-backup, and it can be changed', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser);
    await p.evaluate(() => { window.__st.settings.backupPw = true; window.onNative('backuppw', JSON.stringify({ ok: true, message: 'x' })); });
    await p.click('nav [data-t=settings]'); await p.click('[data-a=goBackup]'); await p.waitForTimeout(300);
    assert.ok(await p.$('[data-a=changePw]'), 'Backup password card is shown');
    await p.click('[data-a=backupNow]'); await p.waitForTimeout(300);
    assert.ok(!(await p.$('#pw1')), 'no password prompt for Back up now');
    assert.ok((await p.evaluate(() => window.__st.calls)).includes('backupNow:0'), 'saved password is used (empty = saved)');
    await p.click('[data-a=changePw]'); await p.waitForTimeout(300);
    assert.ok(await p.$('#pw2'), 'change sheet asks twice');
    await p.fill('#pw1', 'short1'); await p.fill('#pw2', 'short1'); await p.click('[data-a=pwOk]'); await p.waitForTimeout(200);
    assert.ok(await p.$('#pw1'), 'weak password is refused');
    await p.fill('#pw1', 'Tools#Safe2027'); await p.fill('#pw2', 'Tools#Safe2027'); await p.click('[data-a=pwOk]'); await p.waitForTimeout(300);
    assert.ok((await p.evaluate(() => window.__st.calls)).includes('setBackupPassword:14'), 'new password sent to the app');
    await p.evaluate(() => { window.__st.settings.autoOn = false; }); await p.evaluate(() => window.onNative('backuppw', JSON.stringify({ ok: true, message: 'Backup password saved' }))); await p.waitForTimeout(400);
    await p.click('[data-a=autoOn]'); await p.waitForTimeout(300);
    assert.ok(!(await p.$('#pw1')), 'no prompt to turn on auto-backup');
    assert.ok((await p.evaluate(() => window.__st.calls)).includes('setAutoBackup:true:0'));
    assert.deepStrictEqual(errors, []); await p.close();
  } },
  { name: 'sorting, counts and empty state', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser, { fixture: { entries: [
      { id: '1', type: 'WEB', name: 'Zeta', username: 'a', secret: 'Zz#9kQ!mP2xL7v', history: [], changed: 100 },
      { id: '2', type: 'WEB', name: 'Alpha', username: 'b', secret: 'Aa#9kQ!mP2xL7w', history: [], changed: 500 },
      { id: '3', type: 'BANK', name: 'HDFC', secret: '839201', history: [] }] } });
    assert.deepStrictEqual(await names(p), ['Alpha', 'HDFC', 'Zeta']);
    assert.ok(!(await p.isVisible('#chips')), 'filters are tucked away'); await p.click('.tunebtn'); await p.waitForTimeout(500); await p.click('[data-a=toggleSort]');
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
  { name: 'new backup passwords need 8+ characters, restore password is not checked', run: async (browser, h, assert) => {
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
    assert.strictEqual(await tryPw('Short1!', true), 0, 'under 8 characters is refused');
    assert.strictEqual(await tryPw('abcdefgh', true), 1, 'exactly 8 characters is accepted');
    assert.strictEqual(await tryPw('Tr1cky-Backup-Pass', true), 1, 'longer password is accepted');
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
