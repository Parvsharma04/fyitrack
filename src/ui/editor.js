/* Editor sheet: one pattern for every item. One big number, a frequency, a live sentence. */
const FREQS = [[1, 'Monthly'], [3, 'Quarterly'], [6, '6 months'], [12, 'Yearly']];

function stepsFor(v) { return v < 100000 ? [-1000, 1000, 5000] : [-10000, 10000, 50000]; }
const shortStep = (s) => (s < 0 ? '−' : '+') + (Math.abs(s) >= 1000 ? Math.abs(s) / 1000 + 'k' : Math.abs(s));

/** Big numeric field with quick chips. Returns {el, sync}. */
function amountField(label, get, set, onChange, small) {
  const wrap = node(
    '<div class="field">' +
      '<label class="micro"></label>' +
      '<div class="amt-field' + (small ? ' sm' : '') + '"><span class="pre">₹</span><input inputmode="decimal" autocomplete="off"></div>' +
      '<div class="qrow"></div>' +
    '</div>');
  const input = $('input', wrap), chips = $('.qrow', wrap);
  const id = 'f' + uid();
  input.id = id;
  $('label', wrap).htmlFor = id;
  $('label', wrap).textContent = label;
  input.value = get() ? String(get()) : '';
  const btns = [0, 1, 2].map(() => {
    const b = node('<button type="button" class="pill"></button>');
    chips.append(b);
    return b;
  });
  const labels = () => {
    const steps = stepsFor(get());
    btns.forEach((b, i) => {
      const step = steps[i];
      b.dataset.step = step;
      b.textContent = shortStep(step);
      b.setAttribute('aria-label', (step < 0 ? 'Subtract ' : 'Add ') + full(Math.abs(step)));
    });
  };
  labels();
  input.addEventListener('input', () => { set(Math.max(0, parseNum(input.value))); labels(); changed(true); onChange(); });
  chips.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const v = Math.max(0, get() + Number(b.dataset.step));
    set(v);
    input.value = v ? String(v) : '0';
    labels();
    changed(true);
    onChange();
  });
  return { el: wrap, input };
}

function numField(label, get, set, onChange, opts) {
  opts = opts || {};
  const prefix = opts.pre ? '<span class="pre">' + opts.pre + '</span>' : '';
  const suffix = opts.suf ? '<span class="suf">' + opts.suf + '</span>' : '';
  const wrap = node(
    '<div class="field">' +
      '<label class="micro"></label>' +
      '<div class="input">' + prefix + '<input inputmode="decimal" autocomplete="off">' + suffix + '</div>' +
    '</div>');
  const input = $('input', wrap), id = 'f' + uid();
  input.id = id;
  $('label', wrap).htmlFor = id;
  $('label', wrap).textContent = label;
  input.value = get() ? String(get()) : '';
  input.addEventListener('input', () => {
    const v = parseNum(input.value);
    set(opts.min != null ? clamp(v, opts.min, opts.max) : Math.max(0, v));
    changed(true);
    onChange();
  });
  return wrap;
}

function segment(options, get, set, label) {
  const seg = node('<div class="seg fill" role="group"></div>');
  seg.setAttribute('aria-label', label);
  const draw = () => {
    seg.replaceChildren(...options.map(([val, text]) => {
      const b = node('<button type="button"></button>');
      b.textContent = text;
      b.setAttribute('aria-pressed', String(get() === val));
      b.addEventListener('click', () => { set(val); draw(); changed(true); });
      return b;
    }));
  };
  draw();
  return seg;
}

function freqOptions(cur) {
  return FREQS.some((f) => f[0] === cur) ? FREQS : FREQS.concat([[cur, 'Every ' + cur + ' mo']]);
}

function switchRow(label, get, set) {
  const row = node('<div class="tgl"><span class="sec"></span><button type="button" role="switch" class="switch"></button></div>');
  $('.sec', row).textContent = label;
  const b = $('button', row);
  b.setAttribute('aria-label', label);
  b.setAttribute('aria-checked', String(get()));
  b.addEventListener('click', () => { set(!get()); b.setAttribute('aria-checked', String(get())); changed(true); });
  return row;
}

function sentence(it) {
  const amount = full(it.amount), freq = freqPhrase(it.every);
  switch (it.type) {
    case 'income': {
      const bonus = it.bonus > 0 ? ' Plus a ' + full(it.bonus) + ' bonus ' + freqPhrase(it.bevery) + '.' : '';
      const pay = pfParts(it);
      let pfText = '';
      if (pay) {
        pfText = hasPfAccount(S)
          ? ' ' + full(pay.employee) + ' goes to PF from your pay. ' + full(pay.employee + pay.epf + pay.eps) + ' a month lands in your PF under Assets.'
          : ' Add a Provident fund account under Assets to track this PF.';
      }
      return 'Adds ' + amount + ' to your wallet ' + freq + '.' + pfText + bonus;
    }
    case 'spend': return 'Takes ' + amount + ' out of your wallet ' + freq + '.';
    case 'asset': {
      const transfer = it.amount > 0 && !it.pf ? ' ' + amount + ' moves in ' + freq + '.' : '';
      if (it.pf) {
        const flows = pfFlows(S);
        const salary = flows.toEpf > 0 ? ' Gets ' + full(flows.toEpf) + ' a month from salary.' : '';
        return 'Passbook total ' + full(pfTotal(it)) + ': your share ' + full(it.balance) + ', employer EPF ' + full(it.erBalance) +
          ' (both earn ' + it.rate + '% a year), pension EPS ' + full(it.epsBalance) + ' (no interest).' + salary;
      }
      return 'Worth ' + full(it.balance) + ' today, growing about ' + it.rate + '% a year.' + transfer;
    }
    case 'invest': return 'Moves ' + amount + ' from your wallet into this ' + freq + '.';
    default: return 'Pays ' + amount + ' toward this loan ' + freq + '.';
  }
}

function pfHint(it) {
  const p = pfParts(it);
  if (!p) return 'Turn on to track the PF cut from your pay and the employer share.';
  return 'Your share ' + full(p.employee) + ' a month. Employer: EPF ' + full(p.epf) + ', EPS ' + full(p.eps) + ', EDLI cover ' + full(p.edli) + '.';
}

/** Salary PF: none, or derived from Basic + DA, or each monthly part typed in. */
function pfIncomeBlock(it, refresh) {
  const box = node('<div class="stack"><div class="sec">Provident fund</div></div>');
  const fields = node('<div class="stack"></div>');
  const hint = node('<p class="cap" style="margin:0"></p>');
  const onChange = () => { hint.textContent = pfHint(it); refresh(); };
  const redraw = () => {
    fields.replaceChildren();
    if (it.pfMode === 'basic') {
      fields.append(numField('Basic + DA a month', () => it.pfBasic, (v) => { it.pfBasic = v; }, onChange, { pre: '₹' }));
    } else if (it.pfMode === 'manual') {
      fields.append(
        numField('Your share (12%)', () => it.pfEmp, (v) => { it.pfEmp = v; }, onChange, { pre: '₹' }),
        numField('Employer EPF (3.67%)', () => it.pfEpf, (v) => { it.pfEpf = v; }, onChange, { pre: '₹' }),
        numField('Employer pension EPS (8.33%)', () => it.pfEps, (v) => { it.pfEps = v; }, onChange, { pre: '₹' }),
        numField('Employer life cover EDLI (0.5%)', () => it.pfEdli, (v) => { it.pfEdli = v; }, onChange, { pre: '₹' }));
    }
    hint.textContent = pfHint(it);
  };
  const modes = [[null, 'None'], ['basic', 'From basic'], ['manual', 'Each part']];
  box.append(segment(modes, () => it.pfMode, (v) => {
    it.pfMode = v;
    if (v && !hasPfAccount(S)) {
      S.items.push(makeItem(TEMPLATES.pf[0]));
      toast('Provident fund added to Assets');
    }
    redraw();
    refresh();
  }, 'Provident fund contribution'), fields, hint);
  redraw();
  return box;
}

function openEditor(id, fresh) {
  const it = itemById(id);
  if (!it) return;
  const body = node('<div class="stack"></div>');
  const sent = node('<p class="sentence" style="margin:0"></p>');
  const note = node('<div class="note" hidden>EMI doesn’t cover interest, so this debt will grow.</div>');
  const refresh = () => {
    sent.textContent = sentence(it);
    note.hidden = !(it.type === 'debt' && it.balance > 0 && it.amount / it.every < it.balance * it.rate / 1200 - 0.005);
  };

  const head = node(
    '<div class="sh-h" data-type="' + it.type + '">' +
      '<span class="chipi">' + ico(it.type) + '</span>' +
      '<input class="name" maxlength="40" aria-label="Name" autocomplete="off">' +
      ico('pencil', 'pencil') +
      '<button type="button" class="icon-btn" aria-label="More actions" aria-expanded="false">' + ico('more', 'thick') + '</button>' +
    '</div>');
  const name = $('.name', head);
  name.value = it.name;
  name.placeholder = TYPE_META[it.type].label;
  name.addEventListener('input', () => { it.name = name.value.slice(0, 40); changed(true); });
  const menu = node('<div class="menu" hidden></div>');
  const act = (label, icon, fn, cls) => {
    const b = node('<button type="button" class="pill ' + (cls || '') + '">' + icoSmall(icon) + '<span>' + label + '</span></button>');
    b.addEventListener('click', fn);
    menu.append(b);
  };
  act('Duplicate', 'copy', () => {
    const c = cleanItem(Object.assign({}, it, { id: uid(), name: (it.name + ' copy').slice(0, 40) }));
    S.items.splice(S.items.indexOf(it) + 1, 0, c);
    changed(true);
    toast('Duplicated');
    closeSheet();
  });
  act('Move up', 'up', () => moveItem(it.id, -1));
  act('Move down', 'down', () => moveItem(it.id, 1));
  act('Delete', 'trash', () => { closeSheet(); deleteItem(it.id); }, 'danger');
  const menuBtn = $('.icon-btn', head);
  menuBtn.addEventListener('click', () => { menu.hidden = !menu.hidden; menuBtn.setAttribute('aria-expanded', String(!menu.hidden)); });
  body.append(head, menu);

  const T = it.type;
  const heroLabel = T === 'asset' ? (it.pf ? 'Your share balance (12%)' : 'Worth today') : T === 'debt' ? 'EMI amount' : T === 'invest' ? 'Amount to invest' : 'Amount';
  const heroKey = T === 'asset' ? 'balance' : 'amount';
  const hero = amountField(heroLabel, () => it[heroKey], (v) => { it[heroKey] = v; }, refresh);
  if (fresh) hero.input.setAttribute('data-autofocus', '');
  body.append(hero.el);
  if (T !== 'asset') body.append(segment(freqOptions(it.every), () => it.every, (v) => { it.every = v; refresh(); }, 'Frequency'));
  body.append(sent);

  const more = node(
    '<details class="more"><summary>' + ico('chev') + '<span>More options</span></summary>' +
    '<div class="stack"></div></details>');
  const mb = $('.stack', more);
  if (T === 'income') {
    mb.append(numField('Bonus', () => it.bonus, (v) => { it.bonus = v; }, refresh, { pre: '₹' }));
    mb.append(segment(freqOptions(it.bevery), () => it.bevery, (v) => { it.bevery = v; refresh(); }, 'Bonus frequency'));
    body.append(pfIncomeBlock(it, refresh));
  }
  if (T === 'asset') {
    if (!it.pf) body.append(switchRow('Move spare cash here', () => it.sweep, (v) => { it.sweep = v; }));
    if (it.pf) {
      body.append(
        numField('Employer EPF balance (3.67%)', () => it.erBalance, (v) => { it.erBalance = v; }, refresh, { pre: '₹' }),
        numField('Pension EPS balance, no interest (8.33%)', () => it.epsBalance, (v) => { it.epsBalance = v; }, refresh, { pre: '₹' }));
    }
    mb.append(numField(it.pf ? 'Interest per year' : 'Growth per year', () => it.rate, (v) => { it.rate = v; }, refresh, { suf: '%', min: -50, max: 100 }));
    if (!it.pf) {
      mb.append(numField('Fixed transfer from wallet', () => it.amount, (v) => { it.amount = v; }, refresh, { pre: '₹' }));
      mb.append(segment(freqOptions(it.every), () => it.every, (v) => { it.every = v; refresh(); }, 'Transfer frequency'));
    }
  }
  if (T === 'invest') {
    mb.append(numField('Already invested', () => it.balance, (v) => { it.balance = v; }, refresh, { pre: '₹' }));
    mb.append(numField('Return per year', () => it.rate, (v) => { it.rate = v; }, refresh, { suf: '%', min: -50, max: 100 }));
  }
  if (T === 'debt') {
    body.append(note);
    body.append(numField('Still owe', () => it.balance, (v) => { it.balance = v; }, refresh, { pre: '₹' }));
    mb.append(numField('Interest per year', () => it.rate, (v) => { it.rate = v; }, refresh, { suf: '%', min: -50, max: 100 }));
    body.append(bigPayments(it));
  }
  if (mb.children.length) body.append(more);
  refresh();

  const done = node('<button type="button" class="pill primary">Done</button>');
  done.addEventListener('click', closeSheet);
  const restoreName = () => {
    if (!it.name.trim()) { it.name = TYPE_META[T].label; changed(true); }
  };
  const level = fresh || T === 'debt' ? 'full' : 'half';
  openSheet({ title: 'Edit ' + (it.name || TYPE_META[T].label), body, foot: done, level, onClose: restoreName });
  more.addEventListener('toggle', () => { if (more.open) setLevel('full'); });
}

function bigPayments(it) {
  const box = node('<div class="stack"><div class="sec">Big payments</div><div class="stack" data-list style="gap:12px"></div></div>');
  const list = $('[data-list]', box);
  const draw = () => {
    list.replaceChildren(...it.extra.map((p, i) => {
      const row = node(
        '<div class="bp">' +
          '<div class="step">' +
            '<button type="button" aria-label="Earlier month">−</button>' +
            '<span></span>' +
            '<button type="button" aria-label="Later month">+</button>' +
          '</div>' +
          '<div class="input"><span class="pre">₹</span>' +
            '<input inputmode="decimal" aria-label="Payment amount" autocomplete="off"></div>' +
          '<button type="button" class="icon-btn" aria-label="Remove payment">' + ico('close') + '</button>' +
        '</div>');
      const label = $('span', row), input = $('input', row), [minus, plus] = $$('.step button', row);
      const show = () => { label.textContent = monthLabel(p.m); };
      show();
      input.value = p.amt ? String(p.amt) : '';
      minus.addEventListener('click', () => { p.m = clamp(p.m - 1, 1, MAX_MONTHS); show(); changed(true); });
      plus.addEventListener('click', () => { p.m = clamp(p.m + 1, 1, MAX_MONTHS); show(); changed(true); });
      input.addEventListener('input', () => { p.amt = Math.max(0, parseNum(input.value)); changed(true); });
      $('.icon-btn', row).addEventListener('click', () => { it.extra.splice(i, 1); draw(); changed(true); });
      return row;
    }));
  };
  draw();
  const add = node('<button type="button" class="pill block">' + icoSmall('plus') + '<span>Add big payment</span></button>');
  add.addEventListener('click', () => {
    it.extra.push({ m: 12, amt: Math.min(50000, Math.max(it.balance, 0)) });
    draw();
    changed(true);
  });
  box.append(add);
  return box;
}

function openWalletEditor() {
  const body = node('<div class="stack"></div>');
  body.append(node('<div class="sh-h"><h2 class="title">Cash in wallet today</h2></div>'));
  const f = amountField('Cash today', () => S.wallet.balance, (v) => { S.wallet.balance = v; }, () => {});
  f.input.setAttribute('data-autofocus', '');
  body.append(f.el, node('<p class="sentence" style="margin:0">Your projection starts from this number.</p>'));
  const done = node('<button type="button" class="pill primary">Done</button>');
  done.addEventListener('click', closeSheet);
  openSheet({ title: 'Wallet', body, foot: done, level: 'half' });
}
