/* Acceptance tests A-H from the build prompt. Shared by `npm test` and window.__selfTest(). */
function runSelfTest() {
  const R = [];
  const check = (name, pass) => R.push({ name, pass: !!pass });
  const near = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 1 : tol);
  const st = (balance, buffer, items) => ({
    wallet: { balance, buffer },
    items: items.map((x) => cleanItem(Object.assign({ id: uid() }, x)))
  });
  const last = (a) => a[a.length - 1];
  const debtC = (extra) => ({ type: 'debt', name: 'Loan', balance: 100000, rate: 12, amount: 10000, extra: extra || [] });

  let r = simulate(st(0, 5000, [
    { type: 'income', amount: 80000 }, { type: 'spend', amount: 20000 }, { type: 'asset', balance: 0, rate: 0, sweep: true }
  ]), 12);
  check('A sweep: savings 660,000, wallet 0', near(last(r.sav), 660000) && near(last(r.cash), 0) && near(last(r.nw), 660000));

  r = simulate(st(0, 0, [{ type: 'income', amount: 50000, bonus: 30000, bevery: 3 }]), 12);
  check('B bonus: wallet 720,000', near(last(r.cash), 720000));

  r = simulate(st(200000, 0, [debtC()]), 60);
  check('C debt: free in month 11, interest 5,898.48', r.debtFree === 11 && near(r.interest, 5898.48));

  r = simulate(st(10000, 0, [
    { type: 'asset', balance: 100000, rate: 0 },
    { type: 'debt', balance: 100000, rate: 0, amount: 0, extra: [{ m: 5, amt: 40000 }] }
  ]), 5);
  check('D draw: wallet 0, savings 70,000, debt 60,000, nw 10,000',
    near(last(r.cash), 0) && near(last(r.sav), 70000) && near(last(r.debt), 60000) && near(last(r.nw), 10000));

  r = simulate(st(25000, 0, [{ type: 'spend', amount: 10000 }]), 12);
  check('E dry: first dry month 3', r.dry === 3);

  r = simulate(st(0, 0, [{ type: 'income', amount: 10000 }, { type: 'invest', amount: 10000, rate: 12 }]), 12);
  check('F SIP: investments 126,825, wallet 0', near(last(r.inv), 126825) && near(last(r.cash), 0));

  r = simulate(st(0, 0, [{ type: 'income', amount: 10000 }, { type: 'spend', amount: 12000, every: 3 }]), 12);
  check('G quarterly spend: wallet 72,000', near(last(r.cash), 72000));

  const S = st(200000, 0, [debtC([{ m: 1, amt: 50000 }])]);
  const base = simulate(S, MAX_MONTHS);
  const imp = pinImpact(S, base, S.items[0].id, 0);
  check('H big payment: free in month 6, interest 2,081.36', base.debtFree === 6 && near(base.interest, 2081.36));
  check('H impact: saved 3,817, 5 months earlier', near(imp.saved, 3817) && imp.monthsEarlier === 5);
  return R;
}
