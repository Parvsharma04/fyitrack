/* Bottom sheet (right drawer on desktop) with detents, drag, focus return; plus toasts. */
const SHEET = { open: false, level: 'full', onClose: null, from: null };

function openSheet(opts) {
  const sheet = $('#sheet'), body = $('#shBody'), foot = $('#shFoot');
  if (!SHEET.open) SHEET.from = document.activeElement;
  else if (SHEET.onClose) SHEET.onClose();
  SHEET.onClose = opts.onClose || null;
  sheet.setAttribute('aria-label', opts.title || 'Details');
  body.replaceChildren(...[].concat(opts.body));
  foot.replaceChildren(...[].concat(opts.foot || []));
  body.scrollTop = 0;
  setLevel(opts.level || 'full');
  sheet.style.removeProperty('--y');
  sheet.classList.add('open');
  $('#scrim').classList.add('open');
  $('#app').inert = true;
  SHEET.open = true;
  const target = $('[data-autofocus]', sheet) || $('.sh-foot button', sheet);
  setTimeout(() => { if (target) { target.focus({ preventScroll: true }); if (target.select) target.select(); } }, 60);
}

function setLevel(level) {
  SHEET.level = level;
  $('#sheet').classList.toggle('half', level === 'half');
}

function closeSheet() {
  if (!SHEET.open) return;
  SHEET.open = false;
  $('#sheet').classList.remove('open');
  $('#sheet').style.removeProperty('--y');
  $('#scrim').classList.remove('open');
  $('#app').inert = false;
  const cb = SHEET.onClose;
  SHEET.onClose = null;
  if (cb) cb();
  const from = SHEET.from;
  SHEET.from = null;
  if (from && from.isConnected) from.focus({ preventScroll: true });
}

function initSheet() {
  const sheet = $('#sheet'), grab = $('#grab');
  $('#scrim').addEventListener('click', closeSheet);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && SHEET.open) closeSheet(); });

  let d = null;
  grab.addEventListener('pointerdown', (e) => {
    grab.setPointerCapture(e.pointerId);
    d = { y: e.clientY, t: performance.now(), dy: 0 };
    sheet.classList.add('drag');
  });
  grab.addEventListener('pointermove', (e) => {
    if (!d) return;
    let dy = e.clientY - d.y;
    if (dy < 0) dy *= 0.2;
    d.dy = e.clientY - d.y;
    sheet.style.setProperty('--y', dy + 'px');
  });
  const end = () => {
    if (!d) return;
    const { dy } = d, v = dy / Math.max(1, performance.now() - d.t);
    d = null;
    sheet.classList.remove('drag');
    sheet.style.setProperty('--y', '0px');
    if (SHEET.level === 'full') {
      if (dy > sheet.offsetHeight * 0.5 || v > 1.2) closeSheet();
      else if (dy > 80) setLevel('half');
    } else if (dy > 80 || v > 0.8) closeSheet();
    else if (dy < -50) setLevel('full');
  };
  grab.addEventListener('pointerup', end);
  grab.addEventListener('pointercancel', end);
}

function toast(msg, undoSnap) {
  const box = $('#toasts');
  box.replaceChildren();
  const el = node('<div class="toast"><span class="ell"></span></div>');
  el.firstChild.textContent = msg;
  const kill = () => { el.classList.add('out'); setTimeout(() => el.remove(), 220); };
  if (undoSnap) {
    const b = node('<button type="button">Undo</button>');
    b.addEventListener('click', () => { restore(undoSnap); kill(); if (typeof onUndo === 'function') onUndo(); });
    el.append(b);
  }
  box.append(el);
  setTimeout(kill, undoSnap ? 5000 : 2600);
}
