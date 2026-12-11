/* Future tab: chart, scrubber, danger band, big-payment pins, impact and KPIs. */
const SDEF = {
  nw: { label: 'Net worth', k: '--nw', ds: 'solid' },
  assets: { label: 'Assets', k: '--sky', ds: 'dashed' },
  debt: { label: 'Debt', k: '--amber', ds: 'dotted' },
  sav: { label: 'Savings', k: '--sky', ds: 'dashed' },
  inv: { label: 'Investments', k: '--violet', ds: 'dashed' },
  cash: { label: 'Wallet cash', k: '--tx3', ds: 'dotted' }
};
/** Chart state: CH.w is the measured width; min/max are the visible value range; scrub is the hovered month. */
const CH = {
  w: 0, h: 260, padL: 4, padR: 8, top: 22, bot: 26, hz: 60,
  min: 0, max: 1, ghost: null, active: null, drawn: false, scrub: -1, tipW: 160
};
const cx = (i) => CH.padL + (i / CH.hz) * (CH.w - CH.padL - CH.padR);
const cy = (v) => CH.top + ((CH.max - v) / (CH.max - CH.min)) * (CH.h - CH.top - CH.bot);

function buildFuture() {
  const keys = Object.keys(SDEF);
  const linePaths = keys.map((k) => '<path class="ln l-' + k + '" id="ln-' + k + '"></path>').join('');
  const dots = keys.map((k) =>
    '<circle class="dot" id="dot-' + k + '" r="5" visibility="hidden" fill="var(' + SDEF[k].k + ')"></circle>').join('');
  const tipRows = keys.map((k) =>
    '<div class="r" data-k="' + k + '" style="--k:var(' + SDEF[k].k + ')">' +
      '<span><i></i>' + SDEF[k].label + '</span><b class="num"></b></div>').join('');
  const toggles = keys.map((k) =>
    '<button type="button" class="tg" data-k="' + k + '" style="--k:var(' + SDEF[k].k + ');--ds:' + SDEF[k].ds + '">' +
      '<i></i>' + SDEF[k].label + '</button>').join('');

  const chart =
    '<div class="chart-wrap" id="chart">' +
      '<svg id="svg" role="img" aria-label="Projection chart">' +
        '<g id="danger"><path class="danger"></path></g>' +
        '<g id="lines"><path class="ln l-ghost" id="ghost"></path>' + linePaths + '</g>' +
        '<line class="cursor" id="cursor" visibility="hidden"></line>' +
        '<g id="dots">' + dots + '</g>' +
        '<text class="ax" id="ymax"></text><text class="ax" id="ymin"></text>' +
        '<text class="ax" id="xa" text-anchor="start"></text><text class="ax" id="xb" text-anchor="end"></text>' +
      '</svg>' +
      '<div class="tip" id="tip"><div class="d"></div>' + tipRows + '</div>' +
    '</div>';

  const footer =
    '<div class="chart-foot">' +
      '<span class="cap">Drag a pin to move it. Tap to edit.</span>' +
      '<button type="button" class="pill primary" id="planBtn">' + ico('pin') + '<span>Plan a big payment</span></button>' +
    '</div>';

  const side =
    '<div class="future-side">' +
      '<section class="card impact" id="impact">' +
        '<div class="micro" id="impHead">Big payment impact</div>' +
        '<p class="cap" id="impEmpty" style="margin:8px 0 0">' +
          'Plan a big payment to see how much interest you could save and how much sooner you are debt free.</p>' +
        '<div id="impBody">' +
          '<div class="kv"><span class="cap">Interest saved</span><b class="num pos" id="impSaved"></b></div>' +
          '<div class="kv"><span class="cap">Debt-free date</span><b class="num" id="impFree"></b></div>' +
          '<div class="kv"><span class="cap">Wallet low point</span><b class="num" id="impLow"></b></div>' +
        '</div>' +
      '</section>' +
      '<div class="kpis">' +
        '<div class="card kpi"><span class="micro">Left over / month</span><b class="num" id="kLeft"></b></div>' +
        '<div class="card kpi"><span class="micro">Debt-free</span><b class="num" id="kFree"></b></div>' +
        '<div class="card kpi"><span class="micro">Total interest</span><b class="num" id="kInt"></b></div>' +
      '</div>' +
      '<button type="button" class="link" id="detailsBtn">Details</button>' +
    '</div>';

  $('#v-future').innerHTML =
    '<div class="insight" id="insight"><span id="insightIco"></span><span id="insightTx"></span></div>' +
    '<div class="future-grid">' +
      '<div><section class="card chart-card">' + chart +
        '<div class="toggles" id="toggles" role="group" aria-label="Chart lines">' + toggles + '</div>' +
        '<div style="position:relative"><div class="rail" id="rail" aria-label="Big payment pins"></div></div>' +
        footer +
        '<p class="vh" id="chartSum"></p>' +
      '</section></div>' +
      side +
    '</div>';

  const svg = $('#svg');
  new ResizeObserver(() => { CH.w = $('#chart').clientWidth; if (S.ui.tab === 'future') changed(true); }).observe($('#chart'));
  $('#toggles').addEventListener('click', (e) => {
    const b = e.target.closest('.tg');
    if (!b) return;
    const k = b.dataset.k, s = S.ui.series;
    S.ui.series = s.includes(k) ? s.filter((x) => x !== k) : s.concat(k);
    changed(true);
  });
  $('#planBtn').addEventListener('click', planPayment);
  $('#detailsBtn').addEventListener('click', openDetails);
  bindScrub($('#chart'));
  bindPins($('#rail'));
  svg.setAttribute('focusable', 'false');
}

function allPins() {
  const out = [];
  for (const it of S.items) if (it.type === 'debt') it.extra.forEach((p, i) => out.push({ it, i, p }));
  return out;
}

function planPayment() {
  const debts = S.items.filter((x) => x.type === 'debt' && x.balance > 0.5);
  if (!debts.length) { toast('Add a loan in Flow first'); return; }
  const add = (d) => {
    d.extra.push({ m: Math.min(12, CH.hz), amt: Math.min(50000, Math.round(d.balance)) });
    CH.active = { id: d.id, i: d.extra.length - 1 };
    closeSheet();
    changed(true);
  };
  if (debts.length === 1) return add(debts[0]);
  const body = node('<div><div class="sh-h"><h2 class="title">Which debt?</h2></div><div class="tpl-grid"></div></div>');
  for (const d of debts) {
    const b = node('<button type="button" class="tpl" data-type="debt">' + ico('debt') + '<span></span></button>');
    $('span', b).textContent = d.name || 'Debt';
    b.addEventListener('click', () => add(d));
    $('.tpl-grid', body).append(b);
  }
  const c = node('<button type="button" class="pill primary">Cancel</button>');
  c.addEventListener('click', closeSheet);
  openSheet({ title: 'Choose debt', body, foot: c, level: 'half' });
}

function insightFor(m) {
  const debts = S.items.filter((x) => x.type === 'debt' && x.balance > 0.5);
  if (SIM.dry !== null) return { warn: true, text: 'Your wallet runs dry in ' + monthLabel(SIM.dry) + '.' };
  if (debts.length) {
    const biggest = debts.reduce((a, b) => (b.balance > a.balance ? b : a));
    // Re-run the plan with a trial ₹50,000 payment on the biggest debt to estimate the saving.
    const withPayment = S.items.map((x) =>
      (x === biggest ? Object.assign({}, x, { extra: x.extra.concat([{ m: 12, amt: 50000 }]) }) : x));
    const saved = SIM.interest - simulate({ wallet: S.wallet, items: withPayment }, MAX_MONTHS).interest;
    if (saved >= 1) return { text: 'A ₹50,000 payment in ' + monthLabel(12) + ' would save about ' + money(saved) + ' interest.' };
  }
  if (m.inc > 0) return { text: 'You keep ₹' + Math.max(0, Math.round((m.left / m.inc) * 100)) + ' of every ₹100 you earn.' };
  return { text: 'Add an income to see your money grow.' };
}

function renderFuture(m) {
  if (S.ui.tab !== 'future' || !CH.w) return;
  const hz = (CH.hz = S.ui.horizon);
  const vis = Object.keys(SDEF).filter((k) => S.ui.series.includes(k));
  const ins = insightFor(m);
  $('#insight').className = 'insight' + (ins.warn ? ' warn' : '');
  $('#insightIco').innerHTML = ico(ins.warn ? 'alert' : 'spark');
  setText($('#insightTx'), ins.text);

  let lo = Infinity, hi = -Infinity;
  const scan = (arr) => { for (let i = 0; i <= hz; i++) { const v = arr[i]; if (v < lo) lo = v; if (v > hi) hi = v; } };
  vis.forEach((k) => scan(SIM[k]));
  if (CH.ghost) scan(CH.ghost);
  if (!Number.isFinite(lo)) { lo = 0; hi = 1; }
  if (hi - lo < 1) { hi = lo + 1; }
  CH.min = lo; CH.max = hi;

  const svg = $('#svg');
  svg.setAttribute('viewBox', '0 0 ' + CH.w + ' ' + CH.h);
  const path = (arr) => {
    const p = new Array(hz + 1);
    for (let i = 0; i <= hz; i++) p[i] = (i ? 'L' : 'M') + cx(i).toFixed(1) + ' ' + cy(arr[i]).toFixed(1);
    return p.join('');
  };
  for (const k of Object.keys(SDEF)) {
    const on = vis.includes(k), p = $('#ln-' + k);
    p.setAttribute('d', on ? path(SIM[k]) : '');
  }
  $('#ghost').setAttribute('d', CH.ghost ? path(CH.ghost) : '');

  // Shade every stretch of months where wallet cash is negative.
  const dangerRuns = [];
  for (let i = 1, start = -1; i <= hz + 1; i++) {
    const negative = i <= hz && SIM.cash[i] < 0;
    if (negative && start < 0) start = i;
    if (!negative && start >= 0) {
      const x0 = cx(Math.max(0, start - 0.5)).toFixed(1);
      const x1 = cx(Math.min(hz, i - 0.5)).toFixed(1);
      dangerRuns.push('M' + x0 + ' ' + CH.top + 'H' + x1 + 'V' + (CH.h - CH.bot) + 'H' + x0 + 'Z');
      start = -1;
    }
  }
  $('#danger path').setAttribute('d', dangerRuns.join(''));

  const ymax = $('#ymax'), ymin = $('#ymin'), xa = $('#xa'), xb = $('#xb');
  ymax.setAttribute('x', CH.padL); ymax.setAttribute('y', CH.top - 8); setText(ymax, money(hi));
  ymin.setAttribute('x', CH.padL); ymin.setAttribute('y', CH.h - CH.bot - 6); setText(ymin, money(lo));
  xa.setAttribute('x', CH.padL); xa.setAttribute('y', CH.h - 6); setText(xa, 'Today');
  xb.setAttribute('x', CH.w - CH.padR); xb.setAttribute('y', CH.h - 6); setText(xb, monthLabel(hz));

  $$('#toggles .tg').forEach((b) => b.setAttribute('aria-pressed', String(vis.includes(b.dataset.k))));
  if (!CH.drawn) {
    CH.drawn = true;
    const g = $('#lines');
    g.classList.add('draw');
    g.addEventListener('animationend', () => g.classList.remove('draw'), { once: true });
  }
  const nw = SIM.nw;
  setText($('#chartSum'), 'Net worth goes from ' + full(nw[0]) + ' today to ' + full(nw[hz]) + ' in ' + monthLabel(hz) + '. ' +
    (SIM.dry !== null ? 'Wallet runs dry in ' + monthLabel(SIM.dry) + '.' : ''));

  renderPins();
  renderImpact();
  const hasDebt = S.items.some((x) => x.type === 'debt' && x.balance > 0.5);
  const left = $('#kLeft');
  setText(left, money(m.left));
  left.className = 'num ' + (m.left < 0 ? 'neg' : '');
  setText($('#kFree'), !hasDebt ? 'No debt' : SIM.debtFree === null ? 'Beyond 20 yrs' : monthLabel(SIM.debtFree));
  setText($('#kInt'), money(SIM.interest));
  if (CH.scrub >= 0) setScrub(Math.min(CH.scrub, hz));
}

function renderPins() {
  const rail = $('#rail'), pins = allPins(), seen = new Set();
  pins.forEach(({ it, i, p }) => {
    const key = it.id + ':' + i;
    seen.add(key);
    let el = rail.querySelector('[data-key="' + key + '"]');
    if (!el) {
      el = node('<button type="button" class="pin" data-key="' + key + '"></button>');
      rail.append(el);
    }
    el.dataset.id = it.id; el.dataset.i = i;
    const beyond = p.m > CH.hz;
    el.classList.toggle('dim', beyond);
    const x = cx(Math.min(p.m, CH.hz));
    el.style.transform = 'translateX(' + x.toFixed(1) + 'px)';
    setText(el, money(p.amt));
    const horizonNote = beyond ? ' (after this horizon)' : '';
    el.setAttribute('aria-label',
      (it.name || 'Debt') + ' big payment of ' + full(p.amt) + ' in ' + monthLabel(p.m) + horizonNote +
      '. Tap to edit, drag to move.');
  });
  $$('.pin', rail).forEach((el) => { if (!seen.has(el.dataset.key)) el.remove(); });
}

function renderImpact() {
  const pins = allPins();
  $('#impEmpty').hidden = pins.length > 0;
  $('#impBody').hidden = pins.length === 0;
  if (!pins.length) return;
  const a = CH.active && itemById(CH.active.id) && itemById(CH.active.id).extra[CH.active.i] ? CH.active : null;
  const imp = a ? pinImpact(S, SIM, a.id, a.i) : pinImpact(S, SIM, null, null);
  setText($('#impHead'), a ? 'Impact of this payment' : 'Impact of all big payments');
  setText($('#impSaved'), money(imp.saved));
  const earlier = imp.monthsEarlier > 0 ? ' · ' + imp.monthsEarlier + ' mo earlier' : '';
  const debtFreeText = SIM.debtFree === null ? 'Beyond 20 yrs' : monthLabel(SIM.debtFree) + earlier;
  setText($('#impFree'), debtFreeText);
  const low = $('#impLow');
  setText(low, money(SIM.low));
  low.className = 'num ' + (SIM.low < 0 ? 'neg' : '');
}

function bindScrub(chart) {
  let down = false;
  const idxAt = (e) => {
    const r = chart.getBoundingClientRect();
    return clamp(Math.round(((e.clientX - r.left - CH.padL) / (CH.w - CH.padL - CH.padR)) * CH.hz), 0, CH.hz);
  };
  chart.addEventListener('pointerdown', (e) => {
    down = true;
    if (e.pointerType !== 'mouse') chart.setPointerCapture(e.pointerId);
    CH.tipW = $('#tip').offsetWidth || 160;
    setScrub(idxAt(e));
  });
  chart.addEventListener('pointermove', (e) => { if (down || e.pointerType === 'mouse') setScrub(idxAt(e)); });
  const end = (e) => { down = false; if (e.pointerType !== 'mouse') hideScrub(); };
  chart.addEventListener('pointerup', end);
  chart.addEventListener('pointercancel', end);
  chart.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hideScrub(); });
}

function hideScrub() {
  CH.scrub = -1;
  $('#cursor').setAttribute('visibility', 'hidden');
  $('#tip').classList.remove('on');
  Object.keys(SDEF).forEach((k) => $('#dot-' + k).setAttribute('visibility', 'hidden'));
}

function setScrub(i) {
  CH.scrub = i;
  const x = cx(i), cur = $('#cursor');
  cur.setAttribute('x1', x); cur.setAttribute('x2', x); cur.setAttribute('y1', CH.top); cur.setAttribute('y2', CH.h - CH.bot);
  cur.setAttribute('visibility', 'visible');
  const tip = $('#tip');
  setText($('.d', tip), i === 0 ? 'Today' : monthLabel(i));
  const vis = S.ui.series;
  for (const k of Object.keys(SDEF)) {
    const on = vis.includes(k), row = $('.r[data-k="' + k + '"]', tip), dot = $('#dot-' + k);
    row.style.display = on ? '' : 'none';
    dot.setAttribute('visibility', on ? 'visible' : 'hidden');
    if (on) {
      const v = SIM[k][i];
      setText($('b', row), money(v));
      dot.setAttribute('cx', x); dot.setAttribute('cy', cy(v));
    }
  }
  const tw = CH.tipW, left = x + 14 + tw > CH.w ? x - 14 - tw : x + 14;
  tip.style.transform = 'translate3d(' + Math.max(0, left).toFixed(1) + 'px,8px,0)';
  tip.classList.add('on');
}

function bindPins(rail) {
  let d = null;
  rail.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.pin');
    if (!el) return;
    const it = itemById(el.dataset.id), p = it && it.extra[el.dataset.i];
    if (!p) return;
    closePop();
    el.setPointerCapture(e.pointerId);
    const r = rail.getBoundingClientRect();
    d = { el, it, p, i: Number(el.dataset.i), left: r.left, x0: e.clientX, moved: false, pid: e.pointerId };
    CH.active = { id: it.id, i: d.i };
    CH.ghost = SIM.nw.slice(0, CH.hz + 1);
  });
  rail.addEventListener('pointermove', (e) => {
    if (!d || e.pointerId !== d.pid) return;
    if (Math.abs(e.clientX - d.x0) > 4) d.moved = true;
    if (!d.moved) return;
    const m = clamp(Math.round(((e.clientX - d.left - CH.padL) / (CH.w - CH.padL - CH.padR)) * CH.hz), 1, CH.hz);
    if (m === d.p.m) return;
    d.p.m = m;
    if (m % 12 === 0) haptic(6);
    changed(true);
  });
  const end = (e) => {
    if (!d || e.pointerId !== d.pid) return;
    const cur = d;
    d = null;
    CH.ghost = null;
    changed(true);
    if (!cur.moved) openPop(cur);
  };
  rail.addEventListener('pointerup', end);
  rail.addEventListener('pointercancel', end);
  rail.addEventListener('keydown', (e) => {
    const el = e.target.closest('.pin');
    if (!el) return;
    const it = itemById(el.dataset.id), p = it && it.extra[el.dataset.i];
    if (!p) return;
    const index = Number(el.dataset.i);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      p.m = clamp(p.m + (e.key === 'ArrowLeft' ? -1 : 1), 1, CH.hz);
      CH.active = { id: it.id, i: index };
      changed(true);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openPop({ el, it, p, i: index });
    }
  });
}

function closePop() { const p = $('#pop'); if (p) p.remove(); }

function openPop(d) {
  closePop();
  const pop = node(
    '<div class="pop" id="pop">' +
      '<div class="input"><span class="pre">₹</span>' +
        '<input inputmode="decimal" aria-label="Payment amount" autocomplete="off"></div>' +
      '<button type="button" class="icon-btn" aria-label="Remove payment">' + ico('trash') + '</button>' +
    '</div>');
  const input = $('input', pop);
  input.value = d.p.amt ? String(d.p.amt) : '';
  input.addEventListener('input', () => {
    d.p.amt = Math.max(0, parseNum(input.value));
    changed(true);
  });
  $('.icon-btn', pop).addEventListener('click', () => {
    const i = d.it.extra.indexOf(d.p);
    if (i > -1) d.it.extra.splice(i, 1);
    closePop();
    changed(true);
  });
  const rail = $('#rail');
  rail.parentElement.append(pop);
  const x = cx(Math.min(d.p.m, CH.hz));
  pop.style.left = clamp(x - 90, 0, Math.max(0, CH.w - 210)) + 'px';
  pop.style.bottom = '52px';
  input.focus();
  input.select();
  const onOutsidePointer = (e) => {
    if (!pop.contains(e.target)) {
      closePop();
      document.removeEventListener('pointerdown', onOutsidePointer, true);
    }
  };
  document.addEventListener('pointerdown', onOutsidePointer, true);
  pop.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'Enter') { e.stopPropagation(); closePop(); }
  });
}

function openDetails() {
  const m = monthly(S), hz = S.ui.horizon;
  const at = (k) => SIM[k][hz];
  const label = monthLabel(hz);
  const rows = [
    ['Money in each month', m.inc],
    ['Spends', m.spend],
    ['Debt payments', m.debt],
    ['Investing', m.invest],
    ['Saving', m.save],
    ['PF from employer', m.pfEmployer],
    ['Buffer', m.buffer],
    ['Left over each month', m.left],
    ['Savings in ' + label, at('sav')],
    ['Investments in ' + label, at('inv')],
    ['Debt in ' + label, at('debt')],
    ['Wallet cash in ' + label, at('cash')]
  ];
  const body = node('<div><div class="sh-h"><h2 class="title">Details</h2></div></div>');
  for (const [k, v] of rows) {
    const r = node('<div class="kv"><span class="cap"></span><b class="num"></b></div>');
    $('.cap', r).textContent = k;
    $('b', r).textContent = full(v);
    if (v < 0) $('b', r).className = 'num neg';
    body.append(r);
  }
  const done = node('<button type="button" class="pill primary">Done</button>');
  done.addEventListener('click', closeSheet);
  openSheet({ title: 'Details', body, foot: done, level: 'full' });
}
