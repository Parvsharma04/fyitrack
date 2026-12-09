/* Flow tab: zone cards, keyed rows, swipe-to-delete, drag reorder, SVG links. */
const ROWS = new Map();
const FLOW = { booted: false, noClick: false, openRow: null, links: [] };

const FREQ_WORD = { 1: 'Monthly', 3: 'Quarterly', 12: 'Yearly' };
const freqText = (n) => FREQ_WORD[n] || 'Every ' + n + ' months';
const freqPhrase = (n) => n === 1 ? 'every month' : n === 12 ? 'every year' : 'every ' + n + ' months';

const ZONE_ICON = { income: 'income', spend: 'spend', debt: 'debt', assets: 'asset' };
const ADD_LABEL = { income: 'Add your first income', spend: 'Add your first spend', debt: 'Add a loan or card', assets: 'Add savings or an investment' };

function zoneCard(z) {
  const meta = ZONES[z];
  const groups = z === 'assets'
    ? '<div class="sub micro" data-sub="asset" hidden>Savings</div><div class="rows" data-group="asset"></div>' +
      '<div class="sub micro" data-sub="invest" hidden>Investments</div><div class="rows" data-group="invest"></div>'
    : '<div class="rows" data-group="' + meta.types[0] + '"></div>';
  return '<section class="card" data-zone="' + z + '" id="z-' + z + '" aria-label="' + meta.label + '">' +
    '<div class="card-h"><span class="zone-chip">' + ico(ZONE_ICON[z]) + '</span>' +
    '<div class="grow"><div class="micro">' + meta.label + '</div><div class="tot num"><span data-tot></span> <span class="cap">/mo</span></div></div>' +
    '<button type="button" class="icon-btn" data-add="' + z + '" aria-label="Add to ' + meta.label + '">' + ico('plus') + '</button></div>' +
    groups +
    '<button type="button" class="add-empty" data-add="' + z + '" data-empty hidden>' + ico('plus') + '<span>' + ADD_LABEL[z] + '</span></button></section>';
}

const CONN = '<svg class="conn" viewBox="0 0 24 40" aria-hidden="true"><path class="base" d="M12 0V40"/><path class="dots" d="M12 0V40"/></svg>';

function buildFlow() {
  $('#v-flow').innerHTML =
    '<div class="flow" id="flow"><svg id="links" aria-hidden="true"></svg>' +
    '<div class="col c1">' + zoneCard('income') + '</div>' + CONN.replace('class="conn"', 'class="conn" style="--c:var(--mint)"') +
    '<div class="col c2"><section class="card wallet" id="wallet" aria-label="Wallet">' +
      '<div class="micro">Wallet</div>' +
      '<button type="button" class="cash num" data-cash aria-label="Cash in wallet today. Tap to edit"></button>' +
      '<div class="left"><span class="cap">Left over each month</span><b class="num" data-left></b></div>' +
      '<div class="buf"><div><div class="sec">Buffer</div><div class="cap">For miscellaneous spends <span class="num" data-buf></span></div></div>' +
      '<div class="step"><button type="button" data-buf-step="-500" aria-label="Decrease buffer by 500">−</button><button type="button" data-buf-step="500" aria-label="Increase buffer by 500">+</button></div></div>' +
      '<div class="spare">' + ico('flow') + '<span data-spare></span></div></section></div>' +
    CONN.replace('class="conn"', 'class="conn" style="--c:var(--tx2)"') +
    '<div class="col c3">' + zoneCard('spend') + zoneCard('debt') + zoneCard('assets') + '</div></div>';

  const links = $('#links');
  const mk = (c) => '<g style="--c:' + c + '"><path class="base"/><path class="dots"/></g>';
  links.innerHTML = mk('var(--mint)') + mk('var(--coral)') + mk('var(--amber)') + mk('var(--sky)');
  FLOW.links = $$('g', links);

  const layout = frameOnce(layoutLinks);
  const ro = new ResizeObserver(layout);
  ro.observe($('#flow'));
  $$('#flow .card').forEach((c) => ro.observe(c));
  matchMedia('(min-width: 960px)').addEventListener('change', layout);
  bindFlow();
}

function rowCaption(it) {
  if (it.type === 'income') {
    const b = it.bonus > 0 ? ' · +' + money(it.bonus) + ' bonus' + (it.bevery !== it.every ? ' every ' + it.bevery + ' mo' : '') : '';
    return freqText(it.every) + b;
  }
  if (it.type === 'spend') return freqText(it.every);
  if (it.type === 'asset') return 'Worth today · ' + it.rate + '% a year' + (it.sweep ? ' · takes spare cash' : '');
  if (it.type === 'invest') return freqText(it.every) + ' · ' + it.rate + '% a year' + (it.balance > 0 ? ' · ' + money(it.balance) + ' in' : '');
  if (it.balance <= 0.5) return 'Paid off';
  const p = SIM && SIM.payoff[it.id];
  return money(it.balance) + ' left · ' + (p === undefined ? it.rate + '% a year' : 'Paid off ' + monthLabel(p));
}

function rowAmount(it) {
  return money(it.type === 'asset' ? it.balance : it.amount);
}

function makeRow(it) {
  const rw = node('<div class="rw" data-id="' + esc(it.id) + '"><button type="button" class="del" tabindex="-1" aria-label="Delete">' + ico('trash') + '</button>' +
    '<div class="row" role="button" tabindex="0" data-type="' + it.type + '"><span class="chipi">' + ico(it.type) + '</span>' +
    '<span class="rt"><b class="nm ell"></b><span class="cap ell"></span></span><span class="amt num"></span>' +
    '<button type="button" class="handle" aria-label="Reorder" tabindex="-1">' + ico('grip') + '</button></div></div>');
  rw._nm = rw.querySelector('.nm'); rw._cap = rw.querySelector('.cap'); rw._amt = rw.querySelector('.amt');
  if (FLOW.booted) rw.classList.add('enter');
  return rw;
}

function syncGroup(box, list) {
  const keep = new Set(list.map((x) => x.id));
  for (const c of Array.from(box.children)) if (!keep.has(c.dataset.id)) { ROWS.delete(c.dataset.id); c.remove(); }
  list.forEach((it, i) => {
    let rw = ROWS.get(it.id);
    if (!rw) { rw = makeRow(it); ROWS.set(it.id, rw); }
    setText(rw._nm, it.name || 'Untitled');
    setText(rw._cap, rowCaption(it));
    setText(rw._amt, rowAmount(it));
    rw.querySelector('.del').setAttribute('aria-label', 'Delete ' + (it.name || 'item'));
    const at = box.children[i];
    if (at !== rw) box.insertBefore(rw, at || null);
  });
}

function renderFlow(m, instant) {
  for (const z of Object.keys(ZONES)) {
    const card = $('#z-' + z);
    let count = 0;
    for (const t of ZONES[z].types) {
      const list = itemsOf([t]);
      count += list.length;
      syncGroup($('[data-group="' + t + '"]', card), list);
      const sub = $('[data-sub="' + t + '"]', card);
      if (sub) sub.hidden = !list.length;
    }
    $('[data-empty]', card).hidden = count > 0;
    const tot = z === 'income' ? m.inc : z === 'spend' ? m.spend : z === 'debt' ? m.debt : m.invest + m.save;
    setText($('[data-tot]', card), money(tot));
  }
  const w = $('#wallet');
  countTo($('[data-cash]', w), S.wallet.balance, money, instant);
  const left = $('[data-left]', w);
  countTo(left, m.left, money, instant);
  left.className = 'num ' + (m.left < 0 ? 'neg' : 'pos');
  setText($('[data-buf]', w), money(S.wallet.buffer));
  const sweepers = S.items.filter((x) => x.type === 'asset' && x.sweep);
  setText($('[data-spare]', w), sweepers.length ? 'Spare cash moves to ' + sweepers.map((x) => x.name || 'Savings').join(', ') : 'Spare cash stays in wallet');
  FLOW.share = { income: 1, spend: m.spend, debt: m.debt, assets: m.invest + m.save, total: Math.max(m.inc, m.spend + m.debt + m.invest + m.save, 1) };
  layoutLinks();
  FLOW.booted = true;
}

function layoutLinks() {
  if (!isDesktop() || !FLOW.share) return;
  const flow = $('#flow'), fr = flow.getBoundingClientRect();
  const pt = (el, side) => {
    const r = el.getBoundingClientRect();
    return [(side === 'r' ? r.right : r.left) - fr.left, r.top + r.height / 2 - fr.top];
  };
  const wallet = $('#wallet');
  const sh = FLOW.share;
  ['income', 'spend', 'debt', 'assets'].forEach((z, i) => {
    const income = i === 0;
    const from = income ? pt($('#z-income'), 'r') : pt(wallet, 'r');
    const to = income ? pt(wallet, 'l') : pt($('#z-' + z), 'l');
    const dx = (to[0] - from[0]) / 2;
    const d = 'M' + from[0] + ' ' + from[1] + 'C' + (from[0] + dx) + ' ' + from[1] + ' ' + (to[0] - dx) + ' ' + to[1] + ' ' + to[0] + ' ' + to[1];
    const share = income ? 1 : sh[z] / sh.total;
    const wdt = clamp(1.5 + share * 5, 1.5, 4);
    FLOW.links[i].querySelectorAll('path').forEach((p) => { p.setAttribute('d', d); p.style.strokeWidth = wdt; });
  });
}

function addItem(tpl) {
  const it = makeItem(tpl);
  S.items.push(it);
  flush();
  openEditor(it.id, true);
}

function openQuickAdd(zone) {
  const sections = zone === 'assets' ? [['Savings', 'savings'], ['Investments', 'invest']] : [[ZONES[zone].label, zone]];
  const body = node('<div></div>');
  body.append(node('<div class="sh-h"><h2 class="title" style="flex:1">Add to ' + ZONES[zone].label.toLowerCase() + '</h2></div>'));
  for (const [label, key] of sections) {
    if (sections.length > 1) body.append(node('<div class="micro" style="margin:8px 0 10px">' + label + '</div>'));
    const grid = node('<div class="tpl-grid"></div>');
    for (const tpl of TEMPLATES[key]) {
      const b = node('<button type="button" class="tpl" data-type="' + tpl.type + '">' + ico(tpl.type) + '<span>' + esc(tpl.name) + '</span></button>');
      b.addEventListener('click', () => addItem(tpl));
      grid.append(b);
    }
    body.append(grid);
  }
  const done = node('<button type="button" class="pill primary">Cancel</button>');
  done.addEventListener('click', closeSheet);
  openSheet({ title: 'Add item', body, foot: done, level: 'half' });
}

function deleteItem(id) {
  const it = itemById(id);
  if (!it) return;
  const snap = snapshot();
  S.items = S.items.filter((x) => x.id !== id);
  changed(true);
  toast('Deleted ' + (it.name || 'item'), snap);
}

function moveItem(id, dir) {
  const i = S.items.findIndex((x) => x.id === id);
  if (i < 0) return;
  const type = S.items[i].type;
  for (let j = i + dir; j >= 0 && j < S.items.length; j += dir) {
    if (S.items[j].type === type) {
      [S.items[i], S.items[j]] = [S.items[j], S.items[i]];
      changed(true);
      return;
    }
  }
}

function closeSwipe() {
  if (FLOW.openRow) { FLOW.openRow.firstElementChild.nextElementSibling.style.transform = ''; FLOW.openRow = null; }
}

function bindFlow() {
  const v = $('#v-flow');
  v.addEventListener('click', (e) => {
    const t = e.target;
    const add = t.closest('[data-add]');
    if (add) return openQuickAdd(add.dataset.add);
    if (t.closest('[data-cash]')) return openWalletEditor();
    const bs = t.closest('[data-buf-step]');
    if (bs) { S.wallet.buffer = Math.max(0, S.wallet.buffer + Number(bs.dataset.bufStep)); return changed(true); }
    const del = t.closest('.del');
    if (del) { closeSwipe(); return deleteItem(del.parentElement.dataset.id); }
    const rw = t.closest('.rw');
    if (rw && !t.closest('.handle')) {
      if (FLOW.noClick) return;
      if (FLOW.openRow) return closeSwipe();
      openEditor(rw.dataset.id);
    }
  });
  v.addEventListener('keydown', (e) => {
    const row = e.target.closest('.row');
    if (row && row === e.target && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openEditor(row.parentElement.dataset.id); }
  });

  let g = null;
  const block = (e) => e.preventDefault();

  const startDrag = () => {
    const box = g.rw.parentElement, sibs = Array.from(box.children);
    g.mode = 'drag';
    g.sibs = sibs;
    g.rects = sibs.map((c) => { const r = c.getBoundingClientRect(); return { top: r.top, h: r.height }; });
    g.idx = sibs.indexOf(g.rw);
    g.to = g.idx;
    g.rw.classList.add('lift');
    sibs.forEach((c) => c !== g.rw && c.classList.add('moving'));
    document.addEventListener('touchmove', block, { passive: false });
    g.rw.setPointerCapture(g.pid);
    haptic(12);
  };

  const dragMove = (e) => {
    const dy = e.clientY - g.y, h = g.rects[g.idx].h;
    g.rw.style.transform = 'translateY(' + dy + 'px)';
    const center = g.rects[g.idx].top + h / 2 + dy;
    let to = 0;
    g.rects.forEach((r, i) => { if (i !== g.idx && r.top + r.h / 2 < center) to++; });
    if (to === g.to) return;
    g.to = to;
    g.sibs.forEach((c, i) => {
      if (c === g.rw) return;
      const shift = g.idx < to && i > g.idx && i <= to ? -h : g.idx > to && i >= to && i < g.idx ? h : 0;
      c.style.transform = shift ? 'translateY(' + shift + 'px)' : '';
    });
  };

  const endDrag = () => {
    document.removeEventListener('touchmove', block);
    const { rw, idx, to, sibs, rects } = g;
    const dy = g.lastY - g.y, h = rects[idx].h;
    sibs.forEach((c) => { c.style.transform = ''; c.classList.remove('moving'); });
    rw.classList.remove('lift');
    if (to !== idx) {
      const type = itemById(rw.dataset.id).type;
      const slots = [], list = [];
      S.items.forEach((x, i) => { if (x.type === type) { slots.push(i); list.push(x); } });
      list.splice(to, 0, list.splice(idx, 1)[0]);
      slots.forEach((s, i) => { S.items[s] = list[i]; });
      flush();
    }
    const off = dy - (to - idx) * h;
    if (!reduceMotion() && rw.animate) rw.animate([{ transform: 'translateY(' + off + 'px)' }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.34,1.4,.64,1)' });
    haptic(6);
  };

  v.addEventListener('pointerdown', (e) => {
    const rw = e.target.closest('.rw');
    if (!rw || e.target.closest('.del')) return;
    if (FLOW.openRow && FLOW.openRow !== rw) closeSwipe();
    const touch = e.pointerType !== 'mouse';
    g = { rw, pid: e.pointerId, x: e.clientX, y: e.clientY, lastY: e.clientY, mode: null, touch, moved: false };
    if (e.target.closest('.handle')) { e.preventDefault(); startDrag(); }
    else if (touch) g.lp = setTimeout(() => { if (g && !g.mode) startDrag(); }, 380);
  });

  v.addEventListener('pointermove', (e) => {
    if (!g || e.pointerId !== g.pid) return;
    g.lastY = e.clientY;
    if (g.mode === 'drag') return dragMove(e);
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.mode && Math.hypot(dx, dy) > 8) {
      clearTimeout(g.lp);
      g.moved = true;
      if (g.touch && Math.abs(dx) > Math.abs(dy)) { g.mode = 'swipe'; g.rw.setPointerCapture(g.pid); g.base = FLOW.openRow === g.rw ? -80 : 0; }
      else g.mode = 'scroll';
    }
    if (g.mode === 'swipe') g.rw.querySelector('.row').style.transform = 'translateX(' + clamp(g.base + dx, -96, 0) + 'px)';
  });

  const up = (e) => {
    if (!g || e.pointerId !== g.pid) return;
    clearTimeout(g.lp);
    if (g.mode === 'drag') endDrag();
    else if (g.mode === 'swipe') {
      const row = g.rw.querySelector('.row');
      const x = (parseFloat(row.style.transform.replace(/[^\d.\-]/g, '')) || 0);
      row.style.transform = x < -40 ? 'translateX(-80px)' : '';
      FLOW.openRow = x < -40 ? g.rw : null;
    }
    if (g.moved || g.mode === 'drag') { FLOW.noClick = true; setTimeout(() => { FLOW.noClick = false; }, 0); }
    g = null;
  };
  v.addEventListener('pointerup', up);
  v.addEventListener('pointercancel', up);
  document.addEventListener('contextmenu', (e) => { if (g && g.mode === 'drag') e.preventDefault(); });
}
