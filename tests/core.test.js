const { test } = require('node:test');
const assert = require('node:assert');
const { loadCore } = require('./load-core');

const core = loadCore();

test('acceptance tests A-H from the build prompt', () => {
  for (const r of core.runSelfTest()) assert.ok(r.pass, r.name);
});

test('inr formats with Indian grouping', () => {
  assert.strictEqual(core.inr(85000, true), '₹85k');
  assert.strictEqual(core.inr(5000, true), '₹5k');
  assert.strictEqual(core.inr(1250, true), '₹1.3k');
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

test('provident fund flag survives normalize and counts toward assets', () => {
  const s = core.normalize({ wallet: { balance: 0 }, items: [{ type: 'asset', name: 'PF', balance: 250000, rate: 8.25, pf: true }] });
  assert.strictEqual(s.items[0].pf, true);
  assert.strictEqual(s.items[0].balance, 250000);
  const r = core.simulate(s, 0);
  assert.strictEqual(r.assets[0], 250000);
});

test('PF from basic splits into employee, EPF, EPS and EDLI; EPS earns no interest', () => {
  const s = core.normalize({ items: [
    { type: 'income', name: 'Salary', amount: 60000, pfMode: 'basic', pfBasic: 50000 },
    { type: 'asset', name: 'PF', balance: 100000, rate: 12, pf: true, epsBalance: 100000 }
  ] });
  const p = core.pfParts(s.items[0]);
  assert.ok(Math.abs(p.employee - 6000) < 1e-6);
  assert.ok(Math.abs(p.epf - 1835) < 1e-6);
  assert.ok(Math.abs(p.eps - 4165) < 1e-6);
  assert.ok(Math.abs(p.edli - 250) < 1e-6);
  // EPF: 100000 grows 1% then gets 7835 of new money; EPS: 100000 plus 4165 with no growth.
  const r = core.simulate(s, 1);
  assert.ok(Math.abs(r.sav[1] - 213000) < 1e-6);
});

test('PF contributions only flow when a PF account exists', () => {
  const s = core.normalize({ items: [{ type: 'income', name: 'Salary', amount: 60000, pfMode: 'basic', pfBasic: 50000 }] });
  const r = core.simulate(s, 1);
  assert.strictEqual(r.cash[1], 60000);
  assert.strictEqual(r.assets[1], 0);
});

test('PF monthly totals: employee share leaves the wallet into Saving, employer EPF and EPS count as PF from employer', () => {
  const s = core.normalize({ items: [
    { type: 'income', name: 'Salary', amount: 60000, pfMode: 'basic', pfBasic: 50000 },
    { type: 'asset', name: 'PF', balance: 0, rate: 8.25, pf: true }
  ] });
  const m = core.monthly(s);
  assert.ok(Math.abs(m.save - 6000) < 1e-6);
  assert.ok(Math.abs(m.pfEmployer - 6000) < 1e-6);
  assert.ok(Math.abs(m.left - (60000 - 6000)) < 1e-6);
});

test('PF component balances: employer EPF earns interest, EPS does not', () => {
  const s = core.normalize({ items: [{ type: 'asset', name: 'PF', balance: 0, erBalance: 100000, epsBalance: 100000, rate: 12, pf: true }] });
  const r = core.simulate(s, 1);
  assert.ok(Math.abs(r.sav[0] - 200000) < 1e-6);
  assert.ok(Math.abs(r.sav[1] - 201000) < 1e-6);
});

test('presets simulate without error', () => {
  for (const k of ['salaried', 'homeloan', 'freelancer', 'blank']) {
    const r = core.simulate(core.presetState(k), 240);
    assert.strictEqual(r.nw.length, 241);
    assert.ok(r.nw.every(Number.isFinite));
  }
});
