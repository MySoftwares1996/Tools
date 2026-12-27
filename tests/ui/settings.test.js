exports.name = 'settings';
exports.cases = [{ name: 'reminder time is selectable and sent to the app', run: async (browser, h, assert) => {
  const { page: p, errors } = await h.open(browser);
  await p.evaluate(() => document.querySelector('nav [data-t=settings]').click());
  await p.evaluate(() => document.querySelector('[data-a=goSettings]').click()); await p.waitForTimeout(300);
  const chips = await p.$$eval('[data-k=remind_hour]', n => n.map(x => x.textContent));
  assert.deepStrictEqual(chips, ['7 am', '8 am', '9 am', '10 am', '12 pm', '6 pm', '8 pm']);
  await p.evaluate(() => { window.__st.sent = []; const o = window.Native.setSetting; });
  await p.click('[data-k=remind_hour][data-v="18"]');
  assert.ok((await p.evaluate(() => window.__st.calls)).includes('N.setSetting'));
  assert.deepStrictEqual(errors, []); await p.close();
} }];
