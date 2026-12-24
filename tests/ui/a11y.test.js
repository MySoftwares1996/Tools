// Accessibility basics: every control has a name, images have alt text, and text has enough contrast in both themes.
const { SCREENS, reset } = require('./screens');
exports.name = 'a11y';
exports.cases = [
  { name: 'page language is declared', run: async (browser, h, assert) => {
    const { page: p } = await h.open(browser); assert.ok(await p.evaluate(() => document.documentElement.lang)); await p.close();
  } },
  { name: 'every button, input and image has an accessible name', run: async (browser, h, assert) => {
    const { page: p } = await h.open(browser); const bad = [];
    for (const [name, open] of SCREENS) {
      await reset(p); await open(p); await p.waitForTimeout(400);
      const r = await p.evaluate(() => {
        const out = [];
        const nm = el => (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '').replace(/\s+/g, ' ').trim();
        document.querySelectorAll('button, [role=button], a[href]').forEach(el => { if (!/[A-Za-z0-9]/.test(nm(el))) out.push('button ' + (el.dataset.a || el.className || el.outerHTML.slice(0, 40)) + ' "' + nm(el) + '"'); });
        document.querySelectorAll('input:not([type=hidden]), textarea, select').forEach(el => { if (!(el.getAttribute('aria-label') || el.placeholder || (el.id && document.querySelector('label[for="' + el.id + '"]')) || el.closest('label'))) out.push('field ' + (el.id || el.type)); });
        document.querySelectorAll('img').forEach(el => { if (el.getAttribute('alt') === null) out.push('img without alt'); });
        return out;
      });
      r.forEach(x => bad.push(name + ': ' + x));
    }
    assert.deepStrictEqual([...new Set(bad)], [], [...new Set(bad)].join('\n')); await p.close();
  } },
  ...['light', 'dark'].map(scheme => ({ name: `text contrast meets WCAG AA in the ${scheme} theme`, run: async (browser, h, assert) => {
    const { page: p } = await h.open(browser, { scheme });
    const rows = await p.evaluate(() => {
      const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,/]+/).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
      const lum = ({ r, g, b }) => { const f = x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
      const bgOf = el => { let acc = null; for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { if (c.a >= .99) return acc ? mix(acc, c) : c; acc = acc ? acc : c; } } return acc ? mix(acc, parse(getComputedStyle(document.body).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 }) : { r: 255, g: 255, b: 255, a: 1 }; };
      const mix = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
      const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05); };
      const checks = ['h1', '.name', '.sub', '#count', '.chip:not(.on)', '.chip.on', '.btn', '.nav button:not(.on)', '.nav button.on', '.search', '.fixpill'];
      const out = [];
      for (const sel of checks) {
        const el = document.querySelector(sel); if (!el) continue;
        const fg = parse(getComputedStyle(el).color), bg = bgOf(el); if (!fg || !bg) continue;
        const size = parseFloat(getComputedStyle(el).fontSize), bold = parseInt(getComputedStyle(el).fontWeight, 10) >= 700;
        const need = (size >= 24 || (size >= 18.66 && bold)) ? 3 : 4.5;
        out.push({ sel, ratio: Math.round(ratio(fg, bg) * 100) / 100, need });
      }
      return out;
    });
    const bad = rows.filter(r => r.ratio < r.need).map(r => `${r.sel} ${r.ratio} < ${r.need}`);
    assert.ok(rows.length >= 8, 'too few elements checked: ' + rows.length);
    assert.deepStrictEqual(bad, [], bad.join('\n')); await p.close();
  } }))
];
