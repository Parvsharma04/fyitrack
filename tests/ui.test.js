const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');

const html = path.join(__dirname, '..', 'dist', 'FyiTrack.html');

function boot(stored) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => errors.push(e.detail || e.message));
  const dom = new JSDOM(fs.readFileSync(html, 'utf8'), {
    runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc, url: 'http://localhost/',
    beforeParse(w) {
      if (stored) w.localStorage.setItem('mf3', stored);
      w.ResizeObserver = class { constructor(cb) { this.cb = cb; } observe() { Promise.resolve().then(() => this.cb()); } disconnect() {} };
      Object.defineProperty(w.Element.prototype, 'clientWidth', { get: () => 600 });
      w.IntersectionObserver = class { observe() {} disconnect() {} };
      w.matchMedia = (q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} });
      w.Element.prototype.scrollIntoView = () => {};
      w.HTMLElement.prototype.setPointerCapture = () => {};
    }
  });
  return { dom, errors, doc: dom.window.document };
}

const tick = (w) => new Promise((r) => w.requestAnimationFrame(() => w.requestAnimationFrame(r)));

test('first run shows welcome, preset fills the map, self tests pass', async () => {
  const { dom, errors, doc } = boot();
  const w = dom.window;
  await tick(w);
  assert.ok(doc.querySelector('#welcome'), 'welcome overlay');
  doc.querySelectorAll('.w-card')[1].click();
  await tick(w);
  assert.ok(doc.querySelectorAll('.rw').length >= 6, 'rows rendered');
  assert.match(doc.querySelector('#heroVal').textContent, /₹/);
  assert.ok(w.__selfTest().every((r) => r.pass));
  assert.deepStrictEqual(errors, []);
});

test('editing an amount updates state and persists', async () => {
  const { dom, errors, doc } = boot();
  const w = dom.window;
  await tick(w);
  doc.querySelectorAll('.w-card')[0].click();
  await tick(w);
  const before = doc.querySelector('#heroVal').textContent;
  doc.querySelector('.row').click();
  assert.ok(doc.querySelector('#sheet').classList.contains('open'));
  const input = doc.querySelector('#shBody .amt-field input');
  input.value = '200000';
  input.dispatchEvent(new w.Event('input', { bubbles: true }));
  await tick(w);
  await new Promise((r) => setTimeout(r, 450));
  assert.notStrictEqual(doc.querySelector('#heroVal').textContent, before);
  assert.strictEqual(JSON.parse(w.localStorage.getItem('mf3')).items[0].amount, 200000);
  assert.deepStrictEqual(errors, []);
});

test('delete shows undo and undo restores', async () => {
  const { dom, errors, doc } = boot();
  const w = dom.window;
  await tick(w);
  doc.querySelectorAll('.w-card')[0].click();
  await tick(w);
  const n = doc.querySelectorAll('.rw').length;
  doc.querySelector('.del').click();
  await tick(w);
  assert.strictEqual(doc.querySelectorAll('.rw').length, n - 1);
  doc.querySelector('.toast button').click();
  await tick(w);
  assert.strictEqual(doc.querySelectorAll('.rw').length, n);
  assert.deepStrictEqual(errors, []);
});

test('future tab renders chart, pins and impact for the home loan preset', async () => {
  const { dom, errors, doc } = boot();
  const w = dom.window;
  await tick(w);
  doc.querySelectorAll('.w-card')[1].click();
  await tick(w);
  doc.querySelector('#tab-future').click();
  await tick(w);
  assert.match(doc.querySelector('#ln-nw').getAttribute('d'), /^M/);
  assert.ok(doc.querySelectorAll('.pin').length >= 1, 'pin rendered');
  assert.match(doc.querySelector('#impSaved').textContent, /₹/);
  assert.ok(doc.querySelector('#insightTx').textContent.length > 5);
  assert.deepStrictEqual(errors, []);
});

test('corrupt storage falls back to sample data', async () => {
  const { dom, errors, doc } = boot('{not json');
  await tick(dom.window);
  assert.ok(doc.querySelectorAll('.rw').length > 0);
  assert.ok(!doc.querySelector('#welcome'));
  assert.deepStrictEqual(errors, []);
});
