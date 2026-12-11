/* Number, money and date helpers. Pure: no DOM access. */
const num = (v, d = 0) => { v = +v; return Number.isFinite(v) ? v : d; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function groupIN(n) {
  const s = String(Math.round(Math.abs(n)));
  if (s.length <= 3) return s;
  return s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + s.slice(-3);
}

function trimDec(x) { return x.toFixed(1).replace(/\.0$/, ''); }

/** Indian grouping. short: ₹85k / ₹1.2L / ₹1.2Cr, otherwise full digits. Negatives use a true minus. */
function inr(n, short) {
  n = num(n);
  const a = Math.abs(n);
  let s;
  if (short && a >= 1e7) s = '₹' + trimDec(a / 1e7) + 'Cr';
  else if (short && a >= 1e5) s = '₹' + trimDec(a / 1e5) + 'L';
  else if (short && a >= 1e3) s = '₹' + trimDec(a / 1e3) + 'k';
  else s = '₹' + groupIN(a);
  return n <= -0.5 ? '−' + s : s;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const NOW = new Date();

/** Month 0 is the current month; month 1 is next month. */
function monthLabel(m) {
  const d = new Date(NOW.getFullYear(), NOW.getMonth() + m, 1);
  return MONTHS[d.getMonth()] + ' ' + d.getFullYear();
}

function yearsLabel(months) {
  if (months < 12) return months + (months === 1 ? ' month' : ' months');
  const y = Math.floor(months / 12), r = months % 12;
  return y + (y === 1 ? ' yr' : ' yrs') + (r ? ' ' + r + ' mo' : '');
}
