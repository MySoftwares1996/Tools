// Cross-checks between the web UI and the Kotlin bridge, and basic hygiene of the shipped files.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const js = read('app/src/main/assets/ui/app.js'), kt = read('app/src/main/java/com/mysoftwares/tools/MainActivity.kt');
const uniq = a => [...new Set(a)];
exports.name = 'static';
exports.cases = [
  { name: 'every data-a action has a handler', run: async (b, h, assert) => {
    const used = uniq([...js.matchAll(/data-a="([A-Za-z]+)"/g)].map(m => m[1]));
    const handlers = new Set([...js.matchAll(/^\s{4}([A-Za-z]+):\s*(?:function|[A-Za-z]+\s*[,}])/gm)].map(m => m[1]));
    const missing = used.filter(a => !handlers.has(a));
    assert.deepStrictEqual(missing, [], 'actions without handler: ' + missing);
  } },
  { name: 'every N.* call exists as a @JavascriptInterface method', run: async (b, h, assert) => {
    const calls = uniq([...js.matchAll(/\bN\.([A-Za-z]+)\(/g)].map(m => m[1]));
    const defs = new Set([...kt.matchAll(/@JavascriptInterface fun ([A-Za-z]+)\(/g)].map(m => m[1]));
    const missing = calls.filter(c => !defs.has(c));
    assert.deepStrictEqual(missing, [], 'bridge methods missing in Kotlin: ' + missing);
  } },
  { name: 'every native emit() event is handled in the UI', run: async (b, h, assert) => {
    const dir = path.join(ROOT, 'app/src/main/java/com/mysoftwares/tools');
    const all = fs.readdirSync(dir).map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
    const events = uniq([...all.matchAll(/emit\("([A-Za-z]+)"/g)].map(m => m[1]));
    const missing = events.filter(e => !js.includes("case '" + e + "'"));
    assert.deepStrictEqual(missing, [], 'events not handled: ' + missing);
  } },
  { name: 'manifest lists existing files and sane versions', run: async (b, h, assert) => {
    const m = JSON.parse(read('app/src/main/assets/ui/manifest.json'));
    assert.ok(Number.isInteger(m.version) && m.version > 0 && Number.isInteger(m.minAppVersion));
    for (const f of m.files) assert.ok(fs.existsSync(path.join(ROOT, 'app/src/main/assets/ui', f)), 'missing ' + f);
    assert.ok(!m.files.some(f => /^ui\.(sum|sig)$/.test(f)), 'ui.sum/ui.sig must not be listed in the manifest');
  } },
  { name: 'content security policy stays strict, no inline script, no remote assets', run: async (b, h, assert) => {
    const html = read('app/src/main/assets/ui/index.html');
    assert.ok(/script-src 'self'/.test(html) && /default-src 'none'/.test(html));
    assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), 'inline script found');
    const hosts = uniq([...(html + js + read('app/src/main/assets/ui/style.css')).matchAll(/https?:\/\/([a-z0-9.-]+)/gi)].map(m => m[1].toLowerCase()));
    const ok = new Set(['api.pwnedpasswords.com', 'www.w3.org', 'github.com']);   // w3.org = svg namespace
    const bad = hosts.filter(x => !ok.has(x) && !/^(example|www\.example)\./.test(x));
    assert.deepStrictEqual(bad, [], 'unexpected hosts in the UI: ' + bad);
  } },
  { name: 'secure update path: UiUpdater verifies signatures before installing', run: async (b, h, assert) => {
    const u = read('app/src/main/java/com/mysoftwares/tools/UiUpdater.kt');
    assert.ok(u.includes('UiVerify.verifySignature') && u.includes('UiVerify.fileMatches'));
    assert.ok(u.indexOf('UiVerify.verifySignature') < u.indexOf('renameTo'), 'signature must be checked before the files are installed');
  } }
];
