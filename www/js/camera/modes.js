/* ============================================================
   SUC · Camera · Modes
   Режимы съёмки: Фото, Ночь, Портрет, Панорама, Профи.
   Управление режимом + побочные эффекты (CSS-фильтры, панели).
   ============================================================ */

import State from '../core/state.js';
import { showToast, vibrate } from '../core/utils.js';

const MODES = ['photo', 'night', 'portrait', 'panorama', 'pro'];

export function setMode(mode) {
  if (!MODES.includes(mode)) return;
  State.set('mode', mode);
  applyMode(mode);
  vibrate(8);
  showToast(modeLabel(mode));
}

function modeLabel(mode) {
  switch (mode) {
    case 'photo':    return 'Фото';
    case 'night':    return 'Ночь';
    case 'portrait': return 'Портрет';
    case 'panorama': return 'Панорама';
    case 'pro':      return 'Профи';
    default:         return 'Фото';
  }
}

function applyMode(mode) {
  const root = document.getElementById('app');
  if (!root) return;

  /* Убираем все mode-* классы */
  MODES.forEach(m => root.classList.remove('mode-' + m));
  root.classList.add('mode-' + mode);

  /* Панель Pro — открывается автоматически */
  if (mode === 'pro') {
    openPanel('pro');
  } else {
    closePanel('pro');
  }

  /* Панорама — показываем подсказку */
  if (mode === 'panorama') {
    showToast('Панорама: медленно ведите камерой в сторону');
  }
}

/* ---------- Панели ---------- */
export function openPanel(name) {
  const el = document.getElementById(name + 'Panel');
  if (el) el.classList.add('open');
  State.set('activePanel', name);
}

export function closePanel(name) {
  const el = document.getElementById(name + 'Panel');
  if (el) el.classList.remove('open');
  if (State.activePanel === name) State.set('activePanel', null);
}

export function togglePanel(name) {
  const el = document.getElementById(name + 'Panel');
  if (!el) return;
  if (el.classList.contains('open')) closePanel(name);
  else openPanel(name);
}

/* ---------- Инициализация ---------- */
export function initModes() {
  applyMode(State.mode);

  State.on('mode', (m) => {
    applyMode(m);
  });

  /* Кнопки закрытия панелей */
  document.querySelectorAll('[data-close-panel]').forEach(btn => {
    btn.addEventListener('pointerup', () => {
      closePanel(btn.dataset.closePanel);
    });
  });
}

export default {
  setMode,
  openPanel,
  closePanel,
  togglePanel,
  initModes
};
