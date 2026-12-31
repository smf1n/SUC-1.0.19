/* ============================================================
   SUC · UI · Toast
   Всплывающие уведомления, экранная вспышка, вибро-отклик.
   ============================================================ */

import { showToast, screenFlash, vibrate } from '../core/utils.js';

export { showToast, screenFlash, vibrate };

/* ---------- Тост с иконкой ---------- */
export function toastWithIcon(text, icon = '✓') {
  showToast(icon + ' ' + text);
}

/* ---------- Быстрые пресеты ---------- */
export function toastSaved() {
  showToast('Сохранено');
}

export function toastError(msg = 'Ошибка') {
  showToast('✕ ' + msg);
}

export function toastMode(name) {
  showToast(name);
}

export function toastZoom(level) {
  showToast('Zoom ' + level);
}

export default {
  showToast,
  screenFlash,
  vibrate,
  toastWithIcon,
  toastSaved,
  toastError,
  toastMode,
  toastZoom
};
