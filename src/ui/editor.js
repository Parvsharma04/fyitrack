/* Editor sheet: one pattern for every item. One big number, a frequency, a live sentence. */
const FREQS = [[1, 'Monthly'], [3, 'Quarterly'], [6, '6 months'], [12, 'Yearly']];

function stepsFor(v) { return v < 100000 ? [-1000, 1000, 5000] : [-10000, 10000, 50000]; }
const shortStep = (s) => (s < 0 ? '−' : '+') + (Math.abs(s) >= 1000 ? Math.abs(s) / 1000 + 'k' : Math.abs(s));

/** Big numeric field with quick chips. Returns {el, sync}. */
function amountField(label, get, set, onChange, small) {
  const wrap = node('<div class="field"><label class="micro"></label><div class="amt-field' + (small ? ' sm' : '') + '"><span class="pre">₹</span><input inputmode="decimal" autocomplete="off"></div><div class="qrow"></div></div>');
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
    const st = stepsFor(get());
    btns.forEach((b, i) => { b.dataset.step = st[i]; b.textContent = shortStep(st[i]); b.setAttribute('aria-label', (st[i] < 0 ? 'Subtract ' : 'Add ') + full(Math.abs(st[i]))); });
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
  const wrap = node('<div class="field"><label class="micro"></label><div class="input">' + (opts.pre ? '<span class="pre">' + opts.pre + '</span>' : '') + '<input inputmode="decimal" autocomplete="off">' + (opts.suf ? '<span class="suf">' + opts.suf + '</span>' : '') + '</div></div>');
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
  const a = full(it.amount), f = freqPhrase(it.every);
  switch (it.type) {
    case 'income': return 'Adds ' + a + ' to your wallet ' + f + '.' + (it.bonus > 0 ? ' Plus a ' + full(it.bonus) + ' bonus ' + freqPhrase(it.bevery) + '.' : '');
    case 'spend': return 'Takes ' + a + ' out of your wallet ' + f + '.';
    case 'asset': return 'Worth ' + full(it.balance) + ' today, growing about ' + it.rate + '% a year.' + (it.amount > 0 ? ' ' + a + ' moves in ' + f + '.' : '');
    case 'invest': return 'Moves ' + a + ' from your wallet into this ' + f + '.';
    default: return 'Pays ' + a + ' toward this loan ' + f + '.';
  }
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

  const head = node('<div class="sh-h" data-type="' + it.type + '"><span class="chipi">' + ico(it.type) + '</span><input class="name" maxlength="40" aria-label="Name" autocomplete="off"><button type="button" class="icon-btn" aria-label="More actions" aria-expanded="false">' + ico('more', 'thick') + '</button></div>');
  const name = $('.name', head);
  name.value = it.name;
  name.placeholder = TYPE_META[it.type].label;
  name.addEventListener('input', () => { it.name = name.value.slice(0, 40); changed(true); });
  const menu = node('<div class="menu" hidden></div>');
  const act = (label, icon, fn, cls) => {
    const b = node('<button type="button" class="pill ' + (cls || '') + '">' + ico(icon).replace('class="ico"', 'class="ico" width="18" height="18"') + '<span>' + label + '</span></button>');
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
  const heroLabel = T === 'asset' ? 'Worth today' : T === 'debt' ? 'EMI amount' : T === 'invest' ? 'Amount to invest' : 'Amount';
  const hero = T === 'asset'
    ? amountField(heroLabel, () => it.balance, (v) => { it.balance = v; }, refresh)
    : amountField(heroLabel, () => it.amount, (v) => { it.amount = v; }, refresh);
  if (fresh) hero.input.setAttribute('data-autofocus', '');
  body.append(hero.el);
  if (T !== 'asset') body.append(segment(freqOptions(it.every), () => it.every, (v) => { it.every = v; refresh(); }, 'Frequency'));
  body.append(sent);

  const more = node('<details class="more"><summary>' + ico('chev') + '<span>More options</span></summary><div class="stack"></div></details>');
  const mb = $('.stack', more);
  const refreshed = refresh;
  if (T === 'income') {
    mb.append(numField('Bonus', () => it.bonus, (v) => { it.bonus = v; }, refreshed, { pre: '₹' }));
    mb.append(segment(freqOptions(it.bevery), () => it.bevery, (v) => { it.bevery = v; refresh(); }, 'Bonus frequency'));
  }
  if (T === 'asset') {
    body.append(switchRow('Move spare cash here', () => it.sweep, (v) => { it.sweep = v; }));
    mb.append(numField('Growth per year', () => it.rate, (v) => { it.rate = v; }, refreshed, { suf: '%', min: -50, max: 100 }));
    mb.append(numField('Fixed transfer from wallet', () => it.amount, (v) => { it.amount = v; }, refreshed, { pre: '₹' }));
    mb.append(segment(freqOptions(it.every), () => it.every, (v) => { it.every = v; refresh(); }, 'Transfer frequency'));
  }
  if (T === 'invest') {
    mb.append(numField('Already invested', () => it.balance, (v) => { it.balance = v; }, refreshed, { pre: '₹' }));
    mb.append(numField('Return per year', () => it.rate, (v) => { it.rate = v; }, refreshed, { suf: '%', min: -50, max: 100 }));
  }
  if (T === 'debt') {
    body.append(note);
    body.append(numField('Still owe', () => it.balance, (v) => { it.balance = v; }, refreshed, { pre: '₹' }));
    mb.append(numField('Interest per year', () => it.rate, (v) => { it.rate = v; }, refreshed, { suf: '%', min: -50, max: 100 }));
    body.append(bigPayments(it));
  }
  if (mb.children.length) body.append(more);
  refresh();

  const done = node('<button type="button" class="pill primary">Done</button>');
  done.addEventListener('click', closeSheet);
  openSheet({ title: 'Edit ' + (it.name || TYPE_META[T].label), body, foot: done, level: fresh || T === 'debt' ? 'full' : 'half', onClose: () => { if (!it.name.trim()) { it.name = TYPE_META[T].label; changed(true); } } });
  more.addEventListener('toggle', () => { if (more.open) setLevel('full'); });
}

function bigPayments(it) {
  const box = node('<div class="stack"><div class="sec">Big payments</div><div class="stack" data-list style="gap:12px"></div></div>');
  const list = $('[data-list]', box);
  const draw = () => {
    list.replaceChildren(...it.extra.map((p, i) => {
      const row = node('<div class="bp"><div class="step"><button type="button" aria-label="Earlier month">−</button><span></span><button type="button" aria-label="Later month">+</button></div><div class="input"><span class="pre">₹</span><input inputmode="decimal" aria-label="Payment amount" autocomplete="off"></div><button type="button" class="icon-btn" aria-label="Remove payment">' + ico('close') + '</button></div>');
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
  const add = node('<button type="button" class="pill block">' + ico('plus').replace('class="ico"', 'class="ico" width="18" height="18"') + '<span>Add big payment</span></button>');
  add.addEventListener('click', () => { it.extra.push({ m: 12, amt: Math.min(50000, Math.max(it.balance, 0)) }); draw(); changed(true); });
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
