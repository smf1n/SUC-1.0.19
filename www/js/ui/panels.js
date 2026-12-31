/* ============================================================
   SUC · UI · Panels
   Верхняя панель (вспышка, разрешение, формат, AI, настройки),
   нижняя (миниатюра, затвор, переключение камеры),
   биндинг всех кнопок и синхронизация с State.
   ============================================================ */

import State from '../core/state.js';
import { $, on, showToast, vibrate } from '../core/utils.js';
import { switchCamera } from '../camera/stream.js';
import { capture, openLastPhoto } from '../camera/capture.js';
import { openAiOverlay } from '../camera/zoom.js';
import { setMode, openPanel, togglePanel } from '../camera/modes.js';

/* ---------- Вспышка ---------- */
const FLASH_ORDER = ['auto', 'on', 'off', 'torch'];
const FLASH_LABELS = { auto: 'Авто', on: 'Вкл', off: 'Выкл', torch: 'Фонарь' };

export function cycleFlash() {
  const idx = FLASH_ORDER.indexOf(State.flash);
  const next = FLASH_ORDER[(idx + 1) % FLASH_ORDER.length];
  State.set('flash', next);
  updateFlashUI();

  const track = State.track;
  if (track && track.applyConstraints && State._torchSupported) {
    const torch = next === 'torch';
    track.applyConstraints({ advanced: [{ torch }] }).catch(() => {});
  }

  vibrate(8);
  showToast('Вспышка: ' + FLASH_LABELS[next]);
}

function updateFlashUI() {
  const btn = $('#flashBtn');
  const label = $('#flashLabel');
  if (!btn || !label) return;
  label.textContent = FLASH_LABELS[State.flash] || 'Авто';
  btn.classList.toggle('active', State.flash !== 'off');
}

/* ---------- Разрешение ---------- */
const RES_ORDER = [12, 24, 48, 108, 200];

export function cycleResolution() {
  const idx = RES_ORDER.indexOf(State.resolution);
  const next = RES_ORDER[(idx + 1) % RES_ORDER.length];
  State.set('resolution', next);
  updateResolutionUI();
  vibrate(8);

  const ai = next > State.realMaxMP;
  showToast((ai ? 'AI ' : '') + next + ' MP');
}

function updateResolutionUI() {
  const label = $('#resolutionLabel');
  if (label) label.textContent = State.resolution + ' MP';

  const badge = $('#aiBadgeText');
  if (badge) badge.textContent = 'AI · ' + State.resolution + ' MP';
}

/* ---------- Формат ---------- */
const FORMAT_ORDER = ['4:3', '9:16', '1:1', 'full'];

export function cycleFormat() {
  const idx = FORMAT_ORDER.indexOf(State.format);
  const next = FORMAT_ORDER[(idx + 1) % FORMAT_ORDER.length];
  State.set('format', next);
  updateFormatUI();
  vibrate(8);
  showToast('Формат: ' + next.toUpperCase());
}

function updateFormatUI() {
  const label = $('#formatLabel');
  if (label) label.textContent = State.format === 'full' ? 'FULL' : State.format;
}

/* ---------- AI-зум ---------- */
function onAiZoom() {
  openAiOverlay();
}

/* ---------- Настройки (панель «Ещё») ---------- */
function onMore() {
  togglePanel('more');
}

/* ---------- Затвор ---------- */
function onShutter() {
  capture();
}

/* ---------- Миниатюра ---------- */
function onThumb() {
  openLastPhoto();
}

/* ---------- Переключение камеры ---------- */
async function onSwitchCamera() {
  const btn = $('#switchCameraBtn');
  if (btn) btn.classList.add('spinning');
  await switchCamera();
  setTimeout(() => {
    if (btn) btn.classList.remove('spinning');
  }, 500);
}

/* ---------- Панель «Ещё» — переключатели ---------- */
function bindToggles() {
  const grid = $('#gridToggle');
  const level = $('#levelToggle');
  const aiHint = $('#aiHintToggle');

  if (grid) {
    on(grid, 'pointerup', () => {
      const v = !State.gridVisible;
      State.set('gridVisible', v);
      grid.classList.toggle('on', v);
      const g = $('#compositionGrid');
      if (g) g.classList.toggle('hidden', !v);
    });
  }

  if (level) {
    on(level, 'pointerup', () => {
      const v = !State.levelVisible;
      State.set('levelVisible', v);
      level.classList.toggle('on', v);
    });
  }

  if (aiHint) {
    on(aiHint, 'pointerup', () => {
      const v = !State.aiHintsVisible;
      State.set('aiHintsVisible', v);
      aiHint.classList.toggle('on', v);
      const badge = $('#aiBadge');
      if (badge) badge.classList.toggle('hidden', !v);
    });
  }
}

/* ---------- Инициализация ---------- */
export function initPanels() {
  on($('#flashBtn'), 'pointerup', cycleFlash);
  on($('#resolutionBtn'), 'pointerup', cycleResolution);
  on($('#formatBtn'), 'pointerup', cycleFormat);
  on($('#aiZoomBtn'), 'pointerup', onAiZoom);
  on($('#moreBtn'), 'pointerup', onMore);
  on($('#shutterBtn'), 'pointerup', onShutter);
  on($('#thumbBtn'), 'pointerup', onThumb);
  on($('#switchCameraBtn'), 'pointerup', onSwitchCamera);

  bindToggles();

  updateFlashUI();
  updateResolutionUI();
  updateFormatUI();

  /* Реакция на изменение State из других модулей */
  State.on('flash', updateFlashUI);
  State.on('resolution', updateResolutionUI);
  State.on('format', updateFormatUI);
}

export default {
  initPanels,
  cycleFlash,
  cycleResolution,
  cycleFormat
};
