/* Month-by-month projection. Pure and deterministic; see docs/build-prompt-v3.md section 6. */
const MAX_MONTHS = 240;

const everyOf = (v) => clamp(Math.round(num(v, 1)) || 1, 1, 12);

/** Provident fund split, % of Basic + DA: employee share (from pay), employer EPF and EPS, and EDLI cover. */
const PF_SHARE = { employee: 12, epf: 3.67, eps: 8.33, edli: 0.5 };

/** Monthly PF amounts for a salary item, or null when PF is off for it. */
function pfParts(it) {
  if (!it.pfMode) return null;
  if (it.pfMode === 'manual') return { employee: num(it.pfEmp), epf: num(it.pfEpf), eps: num(it.pfEps), edli: num(it.pfEdli) };
  const basic = num(it.pfBasic);
  const of = (pct) => basic * pct / 100;
  return { employee: of(PF_SHARE.employee), epf: of(PF_SHARE.epf), eps: of(PF_SHARE.eps), edli: of(PF_SHARE.edli) };
}

const hasPfAccount = (S) => S.items.some((it) => it.type === 'asset' && it.pf);

/** Monthly PF money from salaries. Zero when there is no PF account to receive it. */
function pfFlows(S) {
  const flows = { employee: 0, toEpf: 0, toEps: 0 };
  if (!hasPfAccount(S)) return flows;
  for (const it of S.items) {
    const p = it.type === 'income' && pfParts(it);
    if (!p) continue;
    flows.employee += p.employee;
    flows.toEpf += p.employee + p.epf;
    flows.toEps += p.eps;
  }
  return flows;
}

/**
 * Projects the plan month by month.
 * @param {object} state {wallet: {balance, buffer}, items: [...]}
 * @param {number} horizonMonths months to project, capped at MAX_MONTHS
 * @param {object} [options] {skipPin: (item, pinIndex) => boolean} hides chosen big payments
 */
function simulate(state, horizonMonths, options) {
  const opts = options || {};
  const horizon = clamp(Math.floor(num(horizonMonths)), 0, MAX_MONTHS);
  const monthlyBuffer = num(state.wallet.buffer);

  // Each row tracks one item's running balance. `rate` is the yearly % as a monthly fraction.
  const incomes = [], spends = [], savings = [], investments = [], debts = [];
  for (const item of state.items) {
    const row = { item, bal: num(item.balance), rate: num(item.rate) / 1200, every: everyOf(item.every) };
    if (item.type === 'income') {
      row.pay = pfParts(item);
      incomes.push(row);
    } else if (item.type === 'spend') spends.push(row);
    else if (item.type === 'asset') {
      savings.push(row);
      if (item.pf) {
        row.pf = true;
        savings.push({ item, bal: num(item.erBalance), rate: row.rate, every: 1, er: true });
        savings.push({ item, bal: num(item.epsBalance), rate: 0, every: 1, eps: true });
      }
    } else if (item.type === 'invest') investments.push(row);
    else if (item.type === 'debt') {
      row.pins = (item.extra || []).filter((pin, i) => !(opts.skipPin && opts.skipPin(item, i)));
      debts.push(row);
    }
  }
  const sweepers = savings.filter((row) => row.item.sweep && !row.item.pf);
  const pfEpf = savings.find((row) => row.pf), pfEr = savings.find((row) => row.er), pfEps = savings.find((row) => row.eps);
  // Locked accounts (PF) are never drawn on for big payments or swept into.
  const liquid = () => savings.filter((row) => !row.item.pf);
  let cash = num(state.wallet.balance);

  const sumBal = (rows) => rows.reduce((total, row) => total + row.bal, 0);

  const out = {
    nw: [], assets: [], debt: [], sav: [], inv: [], cash: [],
    dry: null, debtFree: null, interest: 0, low: cash, H: horizon, payoff: {},
    // Per-item balance by month; PF items hold {own, er, eps}.
    bal: {}, pf: {}
  };
  for (const row of [...savings, ...investments, ...debts]) {
    if (row.er || row.eps) continue;
    if (row.pf) out.pf[row.item.id] = { own: [], er: [], eps: [] };
    else out.bal[row.item.id] = [];
  }

  const record = (month) => {
    const sav = sumBal(savings), inv = sumBal(investments), debt = sumBal(debts);
    out.nw.push(cash + sav + inv - debt);
    out.assets.push(sav + inv);
    out.debt.push(debt);
    out.sav.push(sav);
    out.inv.push(inv);
    out.cash.push(cash);
    for (const row of [...savings, ...investments, ...debts]) {
      if (row.er || row.eps) continue;
      if (row.pf) {
        const t = out.pf[row.item.id];
        t.own.push(row.bal); t.er.push(pfEr.bal); t.eps.push(pfEps.bal);
      } else out.bal[row.item.id].push(row.bal);
    }
    if (cash < out.low) out.low = cash;
    if (debts.length && out.debtFree === null && debt <= 0.5) out.debtFree = month;
    for (const row of debts) {
      if (out.payoff[row.item.id] === undefined && row.bal <= 0.5) out.payoff[row.item.id] = month;
    }
  };

  // Pays `amount` from wallet cash first, then from savings pro rata, and lets the wallet go negative last.
  const drawFromCashAndSavings = (amount) => {
    const fromCash = Math.min(amount, Math.max(cash, 0));
    cash -= fromCash;
    let remaining = amount - fromCash;
    if (remaining > 0) {
      const totalSavings = sumBal(liquid());
      if (totalSavings > 0) {
        const used = Math.min(remaining, totalSavings);
        for (const row of liquid()) row.bal -= row.bal * used / totalSavings;
        remaining -= used;
      }
      cash -= remaining;
    }
  };

  record(0);
  for (let month = 1; month <= horizon; month++) {
    for (const row of incomes) {
      if (month % row.every === 0) cash += num(row.item.amount);
      const bonus = num(row.item.bonus);
      if (bonus > 0 && month % everyOf(row.item.bevery || 3) === 0) cash += bonus;
    }
    for (const row of spends) {
      if (month % row.every === 0) cash -= num(row.item.amount);
    }
    for (const row of savings) row.bal *= 1 + row.rate;
    // PF credits land after growth, so new money earns interest from the next month.
    if (pfEpf) {
      for (const row of incomes) {
        if (!row.pay) continue;
        cash -= row.pay.employee;
        pfEpf.bal += row.pay.employee;
        pfEr.bal += row.pay.epf;
        pfEps.bal += row.pay.eps;
      }
    }
    for (const row of investments) {
      row.bal *= 1 + row.rate;
      if (month % row.every === 0) {
        row.bal += num(row.item.amount);
        cash -= num(row.item.amount);
      }
    }
    for (const row of debts) {
      const interest = row.bal * row.rate;
      row.bal += interest;
      out.interest += interest;
      if (month % row.every === 0) {
        const pay = Math.min(num(row.item.amount), row.bal);
        row.bal -= pay;
        cash -= pay;
      }
      for (const pin of row.pins) {
        if (pin.m === month) {
          const pay = Math.min(num(pin.amt), row.bal);
          row.bal -= pay;
          drawFromCashAndSavings(pay);
        }
      }
    }
    cash -= monthlyBuffer;
    if (cash < 0 && out.dry === null) out.dry = month;
    for (const row of savings) {
      if (row.item.pf) continue;
      const amount = num(row.item.amount);
      if (amount > 0 && month % row.every === 0) {
        const moved = Math.min(amount, Math.max(cash, 0));
        row.bal += moved;
        cash -= moved;
      }
    }
    if (sweepers.length && cash > 0) {
      const share = cash / sweepers.length;
      for (const row of sweepers) row.bal += share;
      cash = 0;
    }
    record(month);
  }
  return out;
}

/** Steady-state monthly money in and out, used for the wallet card and KPIs. */
function monthly(S) {
  const r = { inc: 0, spend: 0, invest: 0, debt: 0, save: 0, pfEmployer: 0, buffer: num(S.wallet.buffer) };
  const pf = pfFlows(S);
  r.save += pf.employee;
  r.pfEmployer = pf.toEpf - pf.employee + pf.toEps;
  for (const it of S.items) {
    const ev = everyOf(it.every), a = num(it.amount);
    if (it.type === 'income') r.inc += a / ev + num(it.bonus) / everyOf(it.bevery || 3);
    else if (it.type === 'spend') r.spend += a / ev;
    else if (it.type === 'invest') r.invest += a / ev;
    else if (it.type === 'debt' && num(it.balance) > 0.5) r.debt += a / ev;
    else if (it.type === 'asset' && !it.pf) r.save += a / ev;
  }
  r.out = r.spend + r.invest + r.debt + r.save + r.buffer;
  r.left = r.inc - r.out;
  return r;
}

/** Effect of removing one pin (or all pins when idx is null) from the plan. */
function pinImpact(S, base, itemId, idx) {
  const without = simulate(S, MAX_MONTHS, { skipPin: (it, i) => idx === null ? true : (it.id === itemId && i === idx) });
  return {
    without,
    saved: Math.max(0, without.interest - base.interest),
    monthsEarlier: without.debtFree !== null && base.debtFree !== null ? without.debtFree - base.debtFree : 0,
    low: base.low
  };
}
