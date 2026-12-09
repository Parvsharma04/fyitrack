const { test } = require('node:test');
const assert = require('node:assert');
const { loadCore } = require('./load-core');

const core = loadCore();

test('acceptance tests A-H from the build prompt', () => {
  for (const r of core.runSelfTest()) assert.ok(r.pass, r.name);
});

test('inr formats with Indian grouping', () => {
  assert.strictEqual(core.inr(85000), '₹85,000');
  assert.strictEqual(core.inr(120000, true), '₹1.2L');
  assert.strictEqual(core.inr(12500000, true), '₹1.3Cr');
  assert.strictEqual(core.inr(120000), '₹1,20,000');
  assert.strictEqual(core.inr(-5000), '−₹5,000');
});

test('normalize survives garbage and clamps values', () => {
  assert.strictEqual(core.normalize(null), null);
  assert.strictEqual(core.normalize('x'), null);
  const s = core.normalize({ wallet: { balance: 'abc' }, items: [{ type: 'debt', amount: -5, every: 99, rate: 500 }, { type: 'nope' }, null] });
  assert.strictEqual(s.wallet.balance, 0);
  assert.strictEqual(s.items.length, 1);
  assert.strictEqual(s.items[0].amount, 0);
  assert.strictEqual(s.items[0].every, 12);
  assert.strictEqual(s.items[0].rate, 100);
});

test('v2 data migrates: hub becomes wallet, items sorted by y then x', () => {
  const s = core.normalize({
    nodes: [
      { type: 'spend', name: 'B', amount: 1, x: 5, y: 200 },
      { type: 'hub', balance: 1000, buffer: 50, x: 0, y: 0 },
      { type: 'income', name: 'A', amount: 2, x: 9, y: 10 }
    ]
  });
  assert.deepStrictEqual(s.wallet, { balance: 1000, buffer: 50 });
  assert.deepStrictEqual(s.items.map((i) => i.name), ['A', 'B']);
  assert.strictEqual(s.ui.seen.welcome, true);
});

test('presets simulate without error', () => {
  for (const k of ['salaried', 'homeloan', 'freelancer', 'blank']) {
    const r = core.simulate(core.presetState(k), 240);
    assert.strictEqual(r.nw.length, 241);
    assert.ok(r.nw.every(Number.isFinite));
  }
});
