// Nothing may poke out of the screen on narrow phones. 300 px stands in for "Extra large" text, which has the same effect on a 390 px phone.
const { SCREENS, reset } = require('./screens');
exports.name = 'layout';
const widths = [300, 320, 390];
exports.cases = widths.map(w => ({ name: `no horizontal overflow at ${w}px on every screen`, run: async (browser, h, assert) => {
  const { page: p, errors } = await h.open(browser, { width: w });
  const bad = [];
  for (const [name, open] of SCREENS) {
    await reset(p); await open(p); await p.waitForTimeout(450);
    const r = await p.evaluate(() => {
      const W = window.innerWidth, out = [];
      const scrollable = el => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const o = getComputedStyle(e).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return true; } return false; };
      for (const el of document.querySelectorAll('body *')) {
        const b = el.getBoundingClientRect(); if (!b.width || getComputedStyle(el).position === 'fixed' && el.closest('#toast')) continue;
        if ((b.right > W + 1 || b.left < -1) && !scrollable(el)) out.push((el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : '')) + ' ' + Math.round(b.left) + '..' + Math.round(b.right));
      }
      return { sw: document.documentElement.scrollWidth, W, out: out.slice(0, 4) };
    });
    if (r.sw > r.W + 1 || r.out.length) bad.push(name + ': page ' + r.sw + ' of ' + r.W + ' ' + r.out.join(', '));
  }
  assert.deepStrictEqual(bad, [], bad.join('\n'));
  assert.deepStrictEqual(errors, []); await p.close();
} }));
