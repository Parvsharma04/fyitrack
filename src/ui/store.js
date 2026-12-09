/* The single state object, autosave, undo history and the one-render-per-frame scheduler. */
let S = null;
let SIM = null;
let renderFn = () => {};
let rafId = 0, instantNext = false, saveTimer = 0;
const HISTORY = [];
const MAX_HISTORY = 30;

const money = (n) => inr(n, S.ui.fmt === 'short');
const full = (n) => inr(n, false);

function loadState() {
  const sample = () => { const c = presetState('salaried'); c.ui.seen.welcome = true; return c; };
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw != null) return normalize(JSON.parse(raw)) || sample();
    const old = localStorage.getItem(OLD_KEY);
    if (old) return normalize(JSON.parse(old)) || defaultState();
  } catch (e) { return sample(); }
  return defaultState();
}

function save() {
  clearTimeout(saveTimer);
  saveTimer = 0;
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ }
}
function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); }

function frame() {
  rafId = 0;
  SIM = simulate(S, MAX_MONTHS);
  const inst = instantNext;
  instantNext = false;
  renderFn(inst);
}

/** Schedule a single simulate-and-render for the next frame; `instant` skips count-up tweens. */
function changed(instant) {
  if (instant) instantNext = true;
  if (!rafId) rafId = requestAnimationFrame(frame);
  saveSoon();
}

function flush() { cancelAnimationFrame(rafId); frame(); }

function snapshot() {
  const snap = JSON.stringify({ wallet: S.wallet, items: S.items });
  HISTORY.push(snap);
  if (HISTORY.length > MAX_HISTORY) HISTORY.shift();
  return snap;
}

function restore(snap) {
  const i = HISTORY.lastIndexOf(snap);
  if (i > -1) HISTORY.splice(i, 1);
  const d = normalize(JSON.parse(snap));
  if (!d) return;
  S.wallet = d.wallet;
  S.items = d.items;
  changed(true);
}

const itemById = (id) => S.items.find((x) => x.id === id);
const itemsOf = (types) => S.items.filter((x) => types.includes(x.type));
