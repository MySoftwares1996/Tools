// Runs every *.test.js in this folder. Each exports { name, run(browser, h) } and throws on failure.
const fs = require('fs'), path = require('path');
const h = require('./harness');
const assert = require('assert');
(async () => {
  const only = process.argv.slice(2);   // optional: node ui/run.js vault scan
  const files = fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js') && (!only.length || only.includes(f.replace('.test.js', '')))).sort();
  const browser = await h.launch();
  let failed = 0, passed = 0;
  for (const f of files) {
    const t = require(path.join(__dirname, f));
    for (const c of t.cases) {
      try { await c.run(browser, h, assert); passed++; console.log('  ok   ' + t.name + ' · ' + c.name); }
      catch (e) { failed++; console.log('  FAIL ' + t.name + ' · ' + c.name + '\n       ' + String(e.message).split('\n').join('\n       ')); }
    }
  }
  await browser.close();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
