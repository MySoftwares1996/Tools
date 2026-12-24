exports.name = 'scan';
const pix = p => p.evaluate(() => { const c = document.querySelector('#edStage canvas'); const d = c.getContext('2d').getImageData(5, 5, 1, 1).data; return [d[0], d[1], d[2]].map(v => v > 128 ? 1 : 0).join(''); });
exports.cases = [
  { name: 'editor: reorder and remove pages, PDF gets the right pages in order', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser);
    await p.evaluate(() => window.onNative('scanPages', JSON.stringify({ count: 3 }))); await p.waitForTimeout(500);
    await p.click('[data-f=original]'); await p.waitForTimeout(250);
    assert.strictEqual(await pix(p), '100');                       // red first
    await p.click('[data-a=edMoveR]'); await p.waitForTimeout(250);
    assert.strictEqual(await p.textContent('#edPage'), '2 / 3');
    await p.click('[data-a=edPrev]'); await p.waitForTimeout(250);
    assert.strictEqual(await pix(p), '010');                       // green is now first
    await p.click('[data-a=edDelPage]'); await p.waitForTimeout(250);
    assert.strictEqual(await p.textContent('#edPage'), '1 / 2'); assert.strictEqual(await pix(p), '100');
    await p.click('[data-a=edDone]'); await p.waitForTimeout(1500);
    const st = await p.evaluate(() => ({ calls: window.__st.calls, keys: Object.keys(window.__st.put || {}) }));
    assert.ok(st.calls.includes('finishPdf:2')); assert.deepStrictEqual(st.keys, ['0', '1']);
    const cols = await p.evaluate(async () => { const r = []; for (const k of Object.keys(window.__st.put)) { const im = new Image(); im.src = window.__st.put[k]; await new Promise(x => im.onload = x); const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.drawImage(im, 0, 0, 4, 4); const d = g.getImageData(1, 1, 1, 1).data; r.push([d[0], d[1], d[2]].map(v => v > 128 ? 1 : 0).join('')); } return r; });
    assert.deepStrictEqual(cols, ['100', '001']);                   // red, blue
    assert.deepStrictEqual(errors, []); await p.close();
  } },
  { name: 'cannot remove the last page', run: async (browser, h, assert) => {
    const { page: p } = await h.open(browser);
    await p.evaluate(() => window.onNative('scanPages', JSON.stringify({ count: 1 }))); await p.waitForTimeout(400);
    assert.ok(!(await p.$('[data-a=edDelPage]')), 'single-page scans have no remove button'); await p.close();
  } },
  { name: 'text recognition sheet appears above the viewer and copies as sensitive', run: async (browser, h, assert) => {
    const { page: p, errors } = await h.open(browser);
    await p.evaluate(() => document.querySelector('[data-t=scan]').click()); await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelector('[data-a=viewScan],[data-a=openScan]').click()); await p.waitForTimeout(300);
    await p.click('[data-a=ocrScan]'); await p.waitForTimeout(300);
    assert.strictEqual(await p.inputValue('#ocrText'), 'Hello world\nInvoice 42');
    await p.click('[data-a=ocrCopy]');                                // would time out if the sheet were hidden under the viewer
    assert.ok((await p.evaluate(() => window.__st.calls)).includes('copy:22:true'));
    assert.deepStrictEqual(errors, []); await p.close();
  } }
];
