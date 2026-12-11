/* App shell: hero, tabs, settings, welcome, coach marks and boot. */
const HZ = [[12, '1Y'], [36, '3Y'], [60, '5Y'], [120, '10Y'], [240, '20Y']];
const horizonLabel = (hz) => 'In ' + (hz / 12) + (hz === 12 ? ' year' : ' years');

function applyTheme() {
  const t = S.ui.theme;
  const light = t === 'light' || (t === 'system' && matchMedia('(prefers-color-scheme: light)').matches);
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.content = light ? '#F4F4F1' : '#0A0A0D';
}

function drawHorizon() {
  for (const id of ['#horizon', '#horizon2']) {
    $(id).replaceChildren(...HZ.map(([v, l]) => {
      const b = node('<button type="button"></button>');
      b.textContent = l;
      b.setAttribute('aria-pressed', String(S.ui.horizon === v));
      b.setAttribute('aria-label', horizonLabel(v));
      b.addEventListener('click', () => { S.ui.horizon = v; drawHorizon(); changed(false); });
      return b;
    }));
  }
}

function renderHero(instant) {
  const hz = S.ui.horizon, nw = SIM.nw, v = nw[hz], d = v - nw[0];
  setText($('#heroLabel'), horizonLabel(hz));
  setText($('#barLabel'), horizonLabel(hz));
  for (const id of ['#heroVal', '#barVal']) {
    const el = $(id);
    countTo(el, v, money, instant);
    el.classList.toggle('neg', v < 0);
  }
  const chip = $('#heroDelta');
  chip.className = 'chip ' + (d >= 0 ? 'pos' : 'neg');
  setText(chip, (d >= 0 ? '▲ ' : '▼ ') + money(Math.abs(d)) + ' vs today');
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i <= hz; i++) { if (nw[i] < lo) lo = nw[i]; if (nw[i] > hi) hi = nw[i]; }
  const span = hi - lo || 1;
  const pts = [];
  for (let i = 0; i <= hz; i++) {
    const x = ((i / hz) * 100).toFixed(2);
    const y = (37 - ((nw[i] - lo) / span) * 34).toFixed(2);
    pts.push((i ? 'L' : 'M') + x + ' ' + y);
  }
  const line = pts.join('');
  $('#sparkL').setAttribute('d', line);
  $('#sparkA').setAttribute('d', line + 'L100 40L0 40Z');
}

function render(instant) {
  renderHero(instant);
  const m = monthly(S);
  if (S.ui.tab === 'flow') renderFlow(m, instant);
  else renderFuture(m);
}

function buildTabs() {
  const tabs = $('#tabs');
  const defs = [['flow', 'Flow', 'flow'], ['future', 'Future', 'chart']];
  const tabButton = ([key, label, iconName]) => node(
    '<button type="button" class="tab" role="tab" id="tab-' + key + '" aria-controls="v-' + key + '" data-tab="' + key + '">' +
      ico(iconName) + '<span>' + label + '</span>' +
    '</button>');
  tabs.replaceChildren(...defs.map(tabButton));
  tabs.addEventListener('click', (e) => { const b = e.target.closest('.tab'); if (b) setTab(b.dataset.tab); });
  tabs.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { setTab(S.ui.tab === 'flow' ? 'future' : 'flow'); $('#tab-' + S.ui.tab).focus(); }
  });
}

function setTab(tab) {
  S.ui.tab = tab;
  for (const k of ['flow', 'future']) {
    $('#v-' + k).classList.toggle('on', k === tab);
    const b = $('#tab-' + k);
    b.setAttribute('aria-selected', String(k === tab));
    b.tabIndex = k === tab ? 0 : -1;
  }
  closePop();
  hideScrubSafe();
  changed(true);
}

function hideScrubSafe() { if (CH.scrub >= 0) hideScrub(); }

/* Settings */
function openSettings() {
  const body = node('<div class="stack"><div class="sh-h"><h2 class="title">Settings</h2></div></div>');
  const group = (label, el) => {
    const field = node('<div class="field"><span class="micro"></span></div>');
    $('span', field).textContent = label;
    field.append(el);
    body.append(field);
  };
  group('Theme', segment([['system', 'System'], ['dark', 'Dark'], ['light', 'Light']],
    () => S.ui.theme, (v) => { S.ui.theme = v; applyTheme(); }, 'Theme'));
  group('Amount format', segment([['short', 'Short ₹85k'], ['full', 'Full ₹85,000']],
    () => S.ui.fmt, (v) => { S.ui.fmt = v; }, 'Amount format'));
  group('Default horizon', segment(HZ, () => S.ui.horizon, (v) => { S.ui.horizon = v; drawHorizon(); }, 'Default horizon'));

  const copy = node('<button type="button" class="pill block">' +
    icoSmall('copy') + '<span>Copy my data</span></button>');
  copy.addEventListener('click', copyData);
  const ta = node('<textarea placeholder="Paste exported data here" aria-label="Paste data to import" spellcheck="false"></textarea>');
  const imp = node('<button type="button" class="pill block">Paste to import</button>');
  imp.addEventListener('click', () => importData(ta.value));
  const backup = node('<div class="field"><span class="micro">Backup</span></div>');
  backup.append(copy, ta, imp);
  body.append(backup);

  const reset = node('<button type="button" class="pill block danger">Reset everything</button>');
  reset.addEventListener('click', resetAll);
  body.append(reset, node('<p class="cap" style="text-align:center;margin:0">Everything stays on this device. No accounts, no tracking.</p>'));
  const done = node('<button type="button" class="pill primary">Done</button>');
  done.addEventListener('click', closeSheet);
  openSheet({ title: 'Settings', body, foot: done, level: 'full' });
}

function copyData() {
  const text = JSON.stringify(S);
  const fallback = () => {
    const t = document.createElement('textarea');
    t.value = text;
    document.body.append(t);
    t.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { /* blocked */ }
    t.remove();
    toast(ok ? 'Copied to clipboard' : 'Copy blocked by this browser');
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => toast('Copied to clipboard'), fallback);
  } else {
    fallback();
  }
}

function importData(text) {
  let d = null;
  try { d = normalize(JSON.parse(text)); } catch (e) { d = null; }
  if (!d) return toast('That doesn’t look like FYITrack data');
  const snap = snapshot();
  S.wallet = d.wallet;
  S.items = d.items;
  closeSheet();
  changed(true);
  toast('Data imported', snap);
}

function resetAll() {
  const snap = snapshot();
  S.wallet = { balance: 0, buffer: 5000 };
  S.items = [];
  S.ui.seen.welcome = false;
  closeSheet();
  changed(true);
  showWelcome();
  toast('Everything was reset', snap);
}

function onUndo() {
  if (S.items.length && $('#welcome')) { S.ui.seen.welcome = true; hideWelcome(); }
}

/* First run */
function showWelcome() {
  if ($('#welcome')) return;
  const options = [
    ['salaried', 'Salaried', 'Monthly salary, rent, an emergency fund and a SIP.'],
    ['homeloan', 'Salaried + home loan', 'Salary with a bonus, a home loan and a prepayment planned.'],
    ['freelancer', 'Freelancer', 'Variable income with a lean set of spends.'],
    ['blank', 'Start blank', 'Build your own map from scratch.']
  ];
  const w = node(
    '<div class="welcome" id="welcome" role="dialog" aria-modal="true" aria-label="Welcome">' +
      '<div class="w-in">' +
        '<span class="brand" style="display:flex;gap:8px;align-items:center;color:var(--mint)">' +
          ico('flow') + '<span class="micro">FYITrack</span>' +
        '</span>' +
        '<h1>Where does your money go?</h1>' +
        '<p class="sentence" style="margin:0">Pick a starting point. You will see your next five years in under a minute.</p>' +
        '<div class="w-grid"></div>' +
        '<button type="button" class="link" data-sample>Try sample data</button>' +
      '</div>' +
    '</div>');
  const grid = $('.w-grid', w);
  for (const [key, title, desc] of options) {
    const card = node('<button type="button" class="w-card"><b></b><span class="cap"></span></button>');
    $('b', card).textContent = title;
    $('.cap', card).textContent = desc;
    card.addEventListener('click', () => choosePreset(key));
    grid.append(card);
  }
  $('[data-sample]', w).addEventListener('click', () => choosePreset('salaried'));
  $('#layer').append(w);
  $('#app').inert = true;
  requestAnimationFrame(() => w.classList.add('on'));
  $('.w-card', w).focus({ preventScroll: true });
}

function hideWelcome() {
  const w = $('#welcome');
  if (!w) return;
  w.classList.remove('on');
  $('#app').inert = SHEET.open;
  setTimeout(() => w.remove(), 260);
}

function choosePreset(key) {
  const p = presetState(key);
  S.wallet = p.wallet;
  S.items = p.items;
  S.ui.seen.welcome = true;
  hideWelcome();
  setTab('flow');
  flush();
  save();
  if (key !== 'blank') setTimeout(startCoach, 500);
}

/* Coach marks */
function startCoach() {
  if (S.ui.seen.coach || !S.items.length || SHEET.open) return;
  const steps = [
    [() => $('#v-flow .row'), 'Tap any row to edit'],
    [() => $('#heroVal'), 'Watch your future change here'],
    [() => $('#tab-future'), 'Plan a big payment']
  ];
  let i = 0, bubble = null;
  const finish = () => { if (bubble) bubble.remove(); S.ui.seen.coach = true; save(); };
  const show = () => {
    if (bubble) bubble.remove();
    const target = steps[i][0]();
    if (!target) return finish();
    const buttonLabel = i === steps.length - 1 ? 'Got it' : 'Next';
    bubble = node('<div class="coach" role="status"><div></div><button type="button">' + buttonLabel + '</button></div>');
    $('div', bubble).textContent = steps[i][1];
    $('button', bubble).addEventListener('click', () => { i++; i < steps.length ? show() : finish(); });
    $('#layer').append(bubble);
    target.scrollIntoView({ block: 'center', behavior: 'auto' });
    const r = target.getBoundingClientRect(), bw = bubble.offsetWidth, bh = bubble.offsetHeight;
    const below = r.bottom + bh + 16 < innerHeight;
    bubble.style.left = clamp(r.left + r.width / 2 - bw / 2, 12, innerWidth - bw - 12) + 'px';
    bubble.style.top = (below ? r.bottom + 10 : Math.max(12, r.top - bh - 10)) + 'px';
  };
  show();
}

function boot() {
  S = loadState();
  renderFn = render;
  applyTheme();
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', applyTheme);
  $('#brandIco').innerHTML = ico('flow');
  for (const id of ['#gear', '#gear2']) $(id).innerHTML = ico('gear');
  document.addEventListener('click', (e) => { if (e.target.closest('[data-act="settings"]')) openSettings(); });
  drawHorizon();
  buildTabs();
  buildFlow();
  buildFuture();
  initSheet();

  document.addEventListener('pointerdown', (e) => { if (e.target.closest('button, .row')) haptic(8); }, { passive: true });
  new IntersectionObserver(([en]) => {
    const on = !en.isIntersecting;
    $('#bar').classList.toggle('on', on);
    $('#bar').setAttribute('aria-hidden', String(!on));
    $('#gear2').tabIndex = on ? 0 : -1;
  }, { threshold: 0 }).observe($('#hero'));
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  window.__selfTest = runSelfTest;
  setTab(S.ui.tab);
  flush();
  if (!S.ui.seen.welcome) showWelcome();
  else setTimeout(startCoach, 700);

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

boot();
