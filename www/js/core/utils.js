/* ============================================================
   SUC · Core · Utils
   Утилиты: DOM, форматирование, геометрия, canvas, RAF.
   ============================================================ */

/* ---------- DOM ---------- */
export const $  = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export function on(el, event, handler, opts) {
  if (!el) return () => {};
  el.addEventListener(event, handler, opts);
  return () => el.removeEventListener(event, handler, opts);
}

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/* ---------- Форматирование ---------- */
export function pad2(n) {
  return n < 10 ? '0' + n : '' + n;
}

export function formatDuration(ms) {
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return pad2(m) + ':' + pad2(s);
}

export function formatMP(mp) {
  return mp + ' MP';
}

/* ---------- Геометрия ---------- */
export function aspectRatio(w, h) {
  const g = gcd(w, h);
  return (w / g) + ':' + (h / g);
}

function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

export function getFormatAspect(format) {
  switch (format) {
    case '3:4':  return 3 / 4;
    case '9:16': return 9 / 16;
    case '1:1':  return 1;
    case 'full': return 16 / 9;
    default:     return 3 / 4;
  }
}

/* ---------- Canvas ---------- */
export function createCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function canvasToDataURL(canvas, type = 'image/jpeg', quality = 0.94) {
  try {
    return canvas.toDataURL(type, quality);
  } catch (e) {
    console.error('[Utils] canvasToDataURL failed', e);
    return null;
  }
}

/* ---------- RAIN / RAF ---------- */
export function rafLoop(fn) {
  let running = true;
  let lastTime = 0;

  function tick(now) {
    if (!running) return;
    const delta = lastTime ? now - lastTime : 16.67;
    lastTime = now;
    try { fn(now, delta); } catch (e) { console.error('[RAF]', e); }
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);

  return () => { running = false; };
}

/* ---------- Тосты ---------- */
let toastTimer = null;
export function showToast(text, duration = 1800) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = text;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('show');
    toastTimer = null;
  }, duration);
}

/* ---------- Вспышка экрана (для скриншота/съёмки) ---------- */
export function screenFlash() {
  const el = document.getElementById('screenFlash');
  if (!el) return;
  el.classList.add('on');
  setTimeout(() => el.classList.remove('on'), 120);
}

/* ---------- Вибро ---------- */
export function vibrate(ms = 10) {
  if (navigator.vibrate) {
    try { navigator.vibrate(ms); } catch (_) {}
  }
}

/* ---------- Безопасная локалка ---------- */
export function saveLocal(key, value) {
  try {
    localStorage.setItem('suc:' + key, JSON.stringify(value));
  } catch (_) {}
}

export function loadLocal(key, fallback = null) {
  try {
    const raw = localStorage.getItem('suc:' + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}
