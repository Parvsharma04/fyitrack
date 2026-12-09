/* DOM and interaction helpers. */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function node(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

function haptic(ms) { try { navigator.vibrate && navigator.vibrate(ms || 8); } catch (e) { /* unsupported */ } }

const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const isDesktop = () => matchMedia('(min-width: 960px)').matches;

/** Run fn at most once per animation frame. */
function frameOnce(fn) {
  let id = 0;
  return () => { if (!id) id = requestAnimationFrame(() => { id = 0; fn(); }); };
}

/** Parse free-typed numbers; blank or junk becomes 0. */
function parseNum(str) {
  const v = parseFloat(String(str).replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(v) ? v : 0;
}

/** Tween a number into an element's text over `ms` (transform-free, rAF only). */
function countTo(el, to, format, instant) {
  cancelAnimationFrame(el._raf);
  const from = el._val == null ? to : el._val;
  el._val = to;
  if (instant || reduceMotion() || from === to) { el.textContent = format(to); return; }
  const t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / 400);
    const e = 1 - Math.pow(1 - k, 3);
    el.textContent = format(from + (to - from) * e);
    if (k < 1) el._raf = requestAnimationFrame(step);
  };
  el._raf = requestAnimationFrame(step);
}

function setText(el, text) { if (el._t !== text) { el._t = text; el.textContent = text; } }
