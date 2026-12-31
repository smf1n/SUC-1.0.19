/* ============================================================
   SUC · UI · Controls
   Зум-линейка по модулям, шторка режимов,
   AI-зум слайдер (100x–200x).
   ============================================================ */

import State from '../core/state.js';
import { $, $$, on, showToast, vibrate } from '../core/utils.js';
import { setZoom, setModule, setAiZoomLevel, closeAiOverlay } from '../camera/zoom.js';
import { setMode } from '../camera/modes.js';

/* ---------- Зум-линейка ---------- */
export function renderZoomRail() {
  const rail = $('#zoomRail');
  if (!rail) return;

  rail.innerHTML = '';

  const modules = State.zoomModules || [];

  modules.forEach(mod => {
    const btn = document.createElement('button');
    btn.className = 'suc-zoom-btn';
    btn.textContent = mod.label;
    btn.dataset.zoom = mod.value;
    btn.dataset.device = mod.deviceId || '';
    if (mod.value === State.zoom) btn.classList.add('active');
    btn.addEventListener('pointerup', () => {
      $$('.suc-zoom-btn', rail).forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      setModule(mod);
    });
    rail.appendChild(btn);
  });

  /* Кнопка AI (100x–200x) */
  const aiBtn = document.createElement('button');
  aiBtn.className = 'suc-zoom-btn ai';
  aiBtn.textContent = 'AI';
  aiBtn.addEventListener('pointerup', () => {
    openAiOverlayFromControls();
  });
  rail.appendChild(aiBtn);
}

function openAiOverlayFromControls() {
  const el = $('#aiZoomOverlay');
  if (!el) return;
  el.classList.add('open');
  State.set('aiZoomOn', true);
  setAiZoomLevel(State.aiZoomLevel || 100);
}

/* ---------- Шторка режимов ---------- */
function toggleModeStrip() {
  const strip = $('#modeStrip');
  const toggle = $('#modeToggle');
  if (!strip || !toggle) return;
  const open = strip.classList.toggle('open');
  toggle.classList.toggle('open', open);
  State.set('modeStripOpen', open);
}

export function initModeStrip() {
  const strip = $('#modeStrip');
  const toggle = $('#modeToggle');

  if (toggle) {
    on(toggle, 'pointerup', toggleModeStrip);
  }

  if (strip) {
    strip.querySelectorAll('.suc-mode-btn').forEach(btn => {
      btn.addEventListener('pointerup', () => {
        const mode = btn.dataset.mode;
        strip.querySelectorAll('.suc-mode-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        setMode(mode);
        const label = $('#modeToggleLabel');
        if (label) label.textContent = btn.textContent;
        toggleModeStrip();
      });
    });
  }

  /* Стартовая активная кнопка */
  if (strip) {
    strip.querySelectorAll('.suc-mode-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === State.mode);
    });
  }
}

/* ---------- AI-зум слайдер ---------- */
function initAiZoomSlider() {
  const slider = $('#aiZoomSlider');
  const readout = $('#aiZoomReadout');
  const close = $('#aiZoomClose');

  if (slider) {
    slider.addEventListener('input', () => {
      const v = parseFloat(slider.value);
      State.set('aiZoomLevel', v);
      setAiZoomLevel(v);
      if (readout) readout.textContent = Math.round(v) + 'x';
    });
  }

  if (close) {
    on(close, 'pointerup', () => {
      closeAiOverlay();
    });
  }
}

/* ---------- Инициализация ---------- */
export function initControls() {
  renderZoomRail();
  initModeStrip();
  initAiZoomSlider();

  /* Перерисовка зум-линейки при смене модулей */
  State.on('zoomModules', () => renderZoomRail());
  State.on('zoom', (z) => {
    if (z < 100) {
      $$('.suc-zoom-btn').forEach(b => {
        const v = parseFloat(b.dataset.zoom);
        b.classList.toggle('active', v === z);
      });
    }
  });
}

export default {
  initControls,
  renderZoomRail,
  initModeStrip
};
