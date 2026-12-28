// Opens each screen of the app in turn (shared by the layout and accessibility tests).
exports.SCREENS = [
  ['vault', p => p.evaluate(() => document.querySelector('nav [data-t=vault]').click())],
  ['notes', p => p.evaluate(() => document.querySelector('nav [data-t=notes]').click())],
  ['dates', p => p.evaluate(() => document.querySelector('nav [data-t=dates]').click())],
  ['ids', p => p.evaluate(() => document.querySelector('nav [data-t=ids]').click())],
  ['scan', p => p.evaluate(() => document.querySelector('nav [data-t=scan]').click())],
  ['add sheet', async p => { await p.evaluate(() => document.querySelector('nav [data-t=vault]').click()); await p.evaluate(() => document.querySelector('[data-a=add]').click()); }],
  ['settings tab', async p => { await p.evaluate(() => document.querySelector('nav [data-t=vault]').click()); await p.evaluate(() => document.querySelector('nav [data-t=settings]').click()); }],
  ['choice sheet', async p => { await p.evaluate(() => document.querySelector('nav [data-t=settings]').click()); await p.evaluate(() => document.querySelector('[data-a=pick][data-k=theme]').click()); }],
  ['add sheet, more options', async p => { await p.evaluate(() => document.querySelector('nav [data-t=vault]').click()); await p.evaluate(() => document.querySelector('[data-a=add]').click()); await p.evaluate(() => document.querySelector('[data-a=moreOpt]').click()); }],
  ['open row and filters', async p => { await p.evaluate(() => document.querySelector('nav [data-t=vault]').click()); await p.evaluate(() => { document.querySelector('.tunebtn').click(); document.querySelector('.entry .head').click(); }); }],
  ['scan menu', async p => { await p.evaluate(() => document.querySelector('nav [data-t=scan]').click()); await p.evaluate(() => document.querySelector('[data-a=scanMore]').click()); }],
  ['security', async p => { await p.evaluate(() => document.querySelector('nav [data-t=settings]').click()); await p.evaluate(() => document.querySelector('[data-a=goSecurity]').click()); }],
  ['backup', async p => { await p.evaluate(() => document.querySelector('nav [data-t=settings]').click()); await p.evaluate(() => document.querySelector('[data-a=goBackup]').click()); }],
  ['trash', async p => { await p.evaluate(() => document.querySelector('nav [data-t=settings]').click()); await p.evaluate(() => document.querySelector('[data-a=goTrash]').click()); }],
  ['log', async p => { await p.evaluate(() => document.querySelector('nav [data-t=settings]').click()); await p.evaluate(() => document.querySelector('[data-a=goLog]').click()); }],
  ['emergency', async p => { await p.evaluate(() => document.querySelector('nav [data-t=settings]').click()); await p.evaluate(() => document.querySelector('[data-a=goEmergency]').click()); }],
  ['scan editor', async p => { await p.evaluate(() => window.onNative('scanPages', JSON.stringify({ count: 3 }))); }],
];
exports.reset = async p => { await p.evaluate(() => { try { while (window.Tools.back()) { } } catch (e) { } }); await p.evaluate(() => document.querySelector('nav [data-t=vault]') ? 0 : window.onNative('unlocked', window.Native.state())); await p.waitForTimeout(80); };
