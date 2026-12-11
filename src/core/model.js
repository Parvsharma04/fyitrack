/* Data model: item factory, validation, migration, templates and presets. Pure. */
const TYPES = ['income', 'spend', 'asset', 'invest', 'debt'];
const STORE_KEY = 'mf3';
const OLD_KEY = 'mf2';
const SERIES = ['nw', 'assets', 'debt', 'sav', 'inv', 'cash'];

let _seq = 0;
const uid = () => Date.now().toString(36) + (_seq++).toString(36) + Math.random().toString(36).slice(2, 5);
const pos = (v) => Math.max(0, num(v));

function cleanPin(p) {
  return { m: clamp(Math.round(num(p && p.m, 1)), 1, MAX_MONTHS), amt: pos(p && p.amt) };
}

function cleanItem(r) {
  if (!r || typeof r !== 'object' || !TYPES.includes(r.type)) return null;
  return {
    id: String(r.id || uid()),
    type: r.type,
    name: String(r.name == null ? '' : r.name).slice(0, 40),
    amount: pos(r.amount),
    every: everyOf(r.every),
    bonus: pos(r.bonus),
    bevery: everyOf(r.bevery || 3),
    balance: pos(r.balance),
    rate: clamp(num(r.rate), -50, 100),
    sweep: !!r.sweep,
    pf: !!r.pf,
    epsBalance: pos(r.epsBalance),
    erBalance: pos(r.erBalance),
    pfMode: r.pfMode === 'basic' || r.pfMode === 'manual' ? r.pfMode : null,
    pfBasic: pos(r.pfBasic),
    pfEmp: pos(r.pfEmp),
    pfEpf: pos(r.pfEpf),
    pfEps: pos(r.pfEps),
    pfEdli: pos(r.pfEdli),
    extra: (Array.isArray(r.extra) ? r.extra : []).map(cleanPin)
  };
}

function defaultUI() {
  return { tab: 'flow', horizon: 60, theme: 'system', fmt: 'short', series: ['nw', 'assets', 'debt'], seen: { welcome: false, coach: false } };
}

function cleanUI(u) {
  const d = defaultUI();
  u = u && typeof u === 'object' ? u : {};
  const seen = u.seen && typeof u.seen === 'object' ? u.seen : {};
  return {
    tab: u.tab === 'future' ? 'future' : 'flow',
    horizon: [12, 36, 60, 120, 240].includes(u.horizon) ? u.horizon : d.horizon,
    theme: ['system', 'dark', 'light'].includes(u.theme) ? u.theme : d.theme,
    fmt: u.fmt === 'full' ? 'full' : 'short',
    series: Array.isArray(u.series) ? u.series.filter((s) => SERIES.includes(s)) : d.series,
    seen: { welcome: !!seen.welcome, coach: !!seen.coach }
  };
}

/** Accepts v4 (mf3) or v2 (mf2) shaped data and returns clean state, or null if unusable. */
function normalize(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (Array.isArray(raw.nodes)) return migrateV2(raw);
  if (!Array.isArray(raw.items) && !raw.wallet) return null;
  const w = raw.wallet || {};
  return {
    v: 4,
    wallet: { balance: pos(w.balance), buffer: pos(w.buffer) },
    items: (raw.items || []).map(cleanItem).filter(Boolean),
    ui: cleanUI(raw.ui)
  };
}

function migrateV2(old) {
  const nodes = old.nodes.filter((n) => n && typeof n === 'object');
  const hub = nodes.find((n) => n.type === 'hub') || {};
  const items = nodes
    .filter((n) => n.type !== 'hub')
    .sort((a, b) => num(a.y) - num(b.y) || num(a.x) - num(b.x))
    .map(cleanItem)
    .filter(Boolean);
  const ui = defaultUI();
  ui.seen.welcome = true;
  ui.seen.coach = true;
  return { v: 4, wallet: { balance: pos(hub.balance), buffer: pos(hub.buffer) }, items, ui };
}

const ZONES = {
  income: { label: 'Income', types: ['income'] },
  spend: { label: 'Spends', types: ['spend'] },
  debt: { label: 'Debt', types: ['debt'] },
  assets: { label: 'Assets', types: ['asset', 'invest'] }
};

const TYPE_META = {
  income: { label: 'Income', cssv: 'mint' },
  spend: { label: 'Spend', cssv: 'coral' },
  asset: { label: 'Savings', cssv: 'sky' },
  invest: { label: 'Investment', cssv: 'violet' },
  debt: { label: 'Debt', cssv: 'amber' }
};

const t = (type, name, p) => Object.assign({ type, name }, p);
const TEMPLATES = {
  income: [
    t('income', 'Salary', { amount: 80000 }),
    t('income', 'Freelance', { amount: 30000 }),
    t('income', 'Rent received', { amount: 15000 }),
    t('income', 'Bonus', { amount: 100000, every: 12 })
  ],
  spend: [
    t('spend', 'Rent', { amount: 22000 }),
    t('spend', 'Groceries', { amount: 8000 }),
    t('spend', 'Utilities', { amount: 3500 }),
    t('spend', 'Subscriptions', { amount: 1200 }),
    t('spend', 'Insurance', { amount: 12000, every: 12 }),
    t('spend', 'Travel', { amount: 40000, every: 6 }),
    t('spend', 'Custom', { amount: 5000 })
  ],
  debt: [
    t('debt', 'Home loan', { balance: 3000000, rate: 8.5, amount: 28000 }),
    t('debt', 'Car loan', { balance: 600000, rate: 9.5, amount: 14000 }),
    t('debt', 'Personal loan', { balance: 200000, rate: 12, amount: 10000 }),
    t('debt', 'Credit card', { balance: 50000, rate: 36, amount: 5000 }),
    t('debt', 'Education loan', { balance: 800000, rate: 9, amount: 9000 })
  ],
  savings: [
    t('asset', 'Emergency fund', { balance: 100000, rate: 6, sweep: true }),
    t('asset', 'FD', { balance: 200000, rate: 7 }),
    t('asset', 'RD', { balance: 0, rate: 6.5, amount: 5000 }),
    t('asset', 'Gold', { balance: 100000, rate: 8 })
  ],
  pf: [
    t('asset', 'Provident fund (EPF)', { balance: 0, rate: 8.25, pf: true })
  ],
  invest: [
    t('invest', 'SIP (equity)', { amount: 10000, rate: 12 }),
    t('invest', 'SIP (index fund)', { amount: 10000, rate: 11 }),
    t('invest', 'PPF', { amount: 5000, rate: 7.1, balance: 100000 }),
    t('invest', 'NPS', { amount: 5000, rate: 10 }),
    t('invest', 'Stocks', { amount: 5000, rate: 12 })
  ]
};

function makeItem(tpl) {
  return cleanItem(Object.assign({ id: uid() }, tpl));
}

const find = (zone, name) => TEMPLATES[zone].find((x) => x.name === name);
const withAmt = (tpl, p) => Object.assign({}, tpl, p);

const PRESETS = {
  salaried() {
    return [
      withAmt(find('income', 'Salary'), { amount: 85000 }),
      find('spend', 'Rent'), find('spend', 'Groceries'), find('spend', 'Utilities'), find('spend', 'Subscriptions'),
      withAmt(find('savings', 'Emergency fund'), { balance: 150000, rate: 7 }),
      withAmt(find('invest', 'SIP (index fund)'), { amount: 15000, balance: 200000 })
    ];
  },
  homeloan() {
    return [
      withAmt(find('income', 'Salary'), { amount: 120000, bonus: 60000 }),
      withAmt(find('spend', 'Groceries'), { amount: 12000 }), find('spend', 'Utilities'), find('spend', 'Insurance'),
      withAmt(find('debt', 'Home loan'), { balance: 4500000, amount: 42000, extra: [{ m: 24, amt: 200000 }] }),
      withAmt(find('savings', 'Emergency fund'), { balance: 200000 }),
      withAmt(find('invest', 'SIP (equity)'), { amount: 15000, balance: 100000 })
    ];
  },
  freelancer() {
    return [
      withAmt(find('income', 'Freelance'), { amount: 70000 }),
      withAmt(find('spend', 'Rent'), { amount: 18000 }), find('spend', 'Groceries'), find('spend', 'Subscriptions'),
      withAmt(find('savings', 'Emergency fund'), { balance: 80000 }),
      withAmt(find('invest', 'SIP (index fund)'), { amount: 8000 })
    ];
  },
  blank() { return []; }
};

const PRESET_WALLET = { salaried: [45000, 5000], homeloan: [60000, 8000], freelancer: [30000, 5000], blank: [0, 5000] };

function presetState(key) {
  key = PRESETS[key] ? key : 'salaried';
  const s = defaultState();
  s.wallet = { balance: PRESET_WALLET[key][0], buffer: PRESET_WALLET[key][1] };
  s.items = PRESETS[key]().map(makeItem);
  return s;
}

function defaultState() {
  return { v: 4, wallet: { balance: 0, buffer: 5000 }, items: [], ui: defaultUI() };
}
