/* ============================================================
   SUC · Camera · Zoom
   Зум: цифровое приближение через CSS transform на <video>,
   переключение модулей (0.6x / 1x / 3x / 5x),
   AI-зум 100x–200x (отдельный оверлей).
   ============================================================ */

import State from '../core/state.js';
import { clamp, showToast, vibrate } from '../core/utils.js';

let videoEl = null;
let videoOverlayEl = null;

export function setZoomElements(video, overlay) {
  videoEl = video;
  videoOverlayEl = overlay;
}

/* ---------- Применение зума к видео ---------- */
export function applyZoom() {
  if (!videoEl) return;
  const z = State.zoom;
  /* Ограничиваем CSS-зум до 8x, чтобы не мылило */
  const cssZoom = clamp(z, 1, 8);
  videoEl.style.transform = `scale(${cssZoom})`;
  videoEl.style.transformOrigin = 'center center';

  if (videoOverlayEl) {
    videoOverlayEl.style.opacity = z > 5 ? '0.85' : '0';
  }
}

/* ---------- Установка зума ---------- */
export function setZoom(value) {
  const v = clamp(value, 0.6, 200);
  State.set('zoom', v);
  applyZoom();

  if (v >= 100) {
    State.set('aiZoomOn', true);
    State.set('aiZoomLevel', v);
    showToast('AI Zoom ' + Math.round(v) + 'x');
  } else {
    State.set('aiZoomOn', false);
  }

  vibrate(8);
}

/* ---------- Переключение модуля ---------- */
export function setModule(module) {
  if (!module) return;
  State.set('activeDeviceId', module.deviceId || State.activeDeviceId);
  setZoom(module.value);

  /* Перезапуск потока с новым устройством, если есть */
  if (module.deviceId && window.__stream) {
    try { window.__stream.applyDevice(module.deviceId); } catch (_) {}
  }
}

/* ---------- AI-зум ---------- */
export function setAiZoomLevel(level) {
  const v = clamp(level, 100, 200);
  State.set('aiZoomLevel', v);
  if (State.aiZoomOn) {
    /* Показываем превью */
    updateAiPreview(v);
  }
}

function updateAiPreview(level) {
  const el = document.getElementById('aiZoomPreview');
  if (!el) return;
  /* Берём кадр из video и увеличиваем через CSS */
  if (videoEl) {
    const scale = level / 100;
    el.style.backgroundImage = captureFrameAsDataURL();
    el.style.backgroundSize = (scale * 100) + '%';
    el.style.backgroundPosition = 'center';
  }
}

function captureFrameAsDataURL() {
  if (!videoEl || !videoEl.videoWidth) return '';
  const c = document.createElement('canvas');
  c.width = 480;
  c.height = 480;
  const ctx = c.getContext('2d');
  try {
    ctx.drawImage(videoEl, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.7);
  } catch (_) {
    return '';
  }
}

/* ---------- Открыть / закрыть AI-оверлей ---------- */
export function openAiOverlay() {
  const el = document.getElementById('aiZoomOverlay');
  if (!el) return;
  el.classList.add('open');
  State.set('aiZoomOn', true);
  setAiZoomLevel(State.aiZoomLevel || 100);
}

export function closeAiOverlay() {
  const el = document.getElementById('aiZoomOverlay');
  if (!el) return;
  el.classList.remove('open');
  State.set('aiZoomOn', false);
  setZoom(1);
}

/* ---------- Инициализация ---------- */
export function initZoom() {
  State.on('zoom', applyZoom);
}

export default {
  setZoomElements,
  applyZoom,
  setZoom,
  setModule,
  setAiZoomLevel,
  openAiOverlay,
  closeAiOverlay,
  initZoom
};
