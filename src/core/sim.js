/* Month-by-month projection. Pure and deterministic; see docs/build-prompt-v3.md section 6. */
const MAX_MONTHS = 240;

const everyOf = (v) => clamp(Math.round(num(v, 1)) || 1, 1, 12);

/**
 * @param {object} S state {wallet:{balance,buffer}, items:[...]}
 * @param {number} H horizon in months (<= 240)
 * @param {object} [o] {skipPin: (item, pinIndex) => boolean}
 */
function simulate(S, H, o) {
  o = o || {};
  H = clamp(Math.floor(num(H)), 0, MAX_MONTHS);
  const buffer = num(S.wallet.buffer);
  const inc = [], spd = [], sav = [], inv = [], dbt = [];
  for (const it of S.items) {
    const w = { it, bal: num(it.balance), r: num(it.rate) / 1200, ev: everyOf(it.every), paid: 0 };
    if (it.type === 'income') inc.push(w);
    else if (it.type === 'spend') spd.push(w);
    else if (it.type === 'asset') sav.push(w);
    else if (it.type === 'invest') inv.push(w);
    else if (it.type === 'debt') {
      w.pins = (it.extra || []).filter((p, i) => !(o.skipPin && o.skipPin(it, i)));
      dbt.push(w);
    }
  }
  const sweepers = sav.filter((w) => w.it.sweep);
  let cash = num(S.wallet.balance);
  const sum = (a) => { let t = 0; for (const w of a) t += w.bal; return t; };

  const out = { nw: [], assets: [], debt: [], sav: [], inv: [], cash: [], dry: null, debtFree: null, interest: 0, low: cash, H, payoff: {} };
  const record = (m) => {
    const s = sum(sav), i = sum(inv), d = sum(dbt);
    out.nw.push(cash + s + i - d);
    out.assets.push(s + i);
    out.debt.push(d);
    out.sav.push(s);
    out.inv.push(i);
    out.cash.push(cash);
    if (cash < out.low) out.low = cash;
    if (dbt.length && out.debtFree === null && d <= 0.5) out.debtFree = m;
    for (const w of dbt) if (out.payoff[w.it.id] === undefined && w.bal <= 0.5) out.payoff[w.it.id] = m;
  };

  const draw = (x) => {
    const take = Math.min(x, Math.max(cash, 0));
    cash -= take;
    let rem = x - take;
    if (rem > 0) {
      const tot = sum(sav);
      if (tot > 0) {
        const use = Math.min(rem, tot);
        for (const w of sav) w.bal -= w.bal * use / tot;
        rem -= use;
      }
      cash -= rem;
    }
  };

  record(0);
  for (let m = 1; m <= H; m++) {
    for (const w of inc) {
      if (m % w.ev === 0) cash += num(w.it.amount);
      const b = num(w.it.bonus);
      if (b > 0 && m % everyOf(w.it.bevery || 3) === 0) cash += b;
    }
    for (const w of spd) if (m % w.ev === 0) cash -= num(w.it.amount);
    for (const w of sav) w.bal *= 1 + w.r;
    for (const w of inv) {
      w.bal *= 1 + w.r;
      if (m % w.ev === 0) { w.bal += num(w.it.amount); cash -= num(w.it.amount); }
    }
    for (const w of dbt) {
      const interest = w.bal * w.r;
      w.bal += interest;
      w.paid += interest;
      out.interest += interest;
      if (m % w.ev === 0) {
        const pay = Math.min(num(w.it.amount), w.bal);
        w.bal -= pay;
        cash -= pay;
      }
      for (const p of w.pins) {
        if (p.m === m) {
          const pay = Math.min(num(p.amt), w.bal);
          w.bal -= pay;
          draw(pay);
        }
      }
    }
    cash -= buffer;
    if (cash < 0 && out.dry === null) out.dry = m;
    for (const w of sav) {
      const amt = num(w.it.amount);
      if (amt > 0 && m % w.ev === 0) {
        const mv = Math.min(amt, Math.max(cash, 0));
        w.bal += mv;
        cash -= mv;
      }
    }
    if (sweepers.length && cash > 0) {
      const share = cash / sweepers.length;
      for (const w of sweepers) w.bal += share;
      cash = 0;
    }
    record(m);
  }
  return out;
}

/** Steady-state monthly money in and out, used for the wallet card and KPIs. */
function monthly(S) {
  const r = { inc: 0, spend: 0, invest: 0, debt: 0, save: 0, buffer: num(S.wallet.buffer) };
  for (const it of S.items) {
    const ev = everyOf(it.every), a = num(it.amount);
    if (it.type === 'income') r.inc += a / ev + num(it.bonus) / everyOf(it.bevery || 3);
    else if (it.type === 'spend') r.spend += a / ev;
    else if (it.type === 'invest') r.invest += a / ev;
    else if (it.type === 'debt' && num(it.balance) > 0.5) r.debt += a / ev;
    else if (it.type === 'asset') r.save += a / ev;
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
