/* ============================================================
   SUC · Main
   Точка входа: инициализация всех модулей,
   касания видоискателя (фокус), свайпы, блокировка ориентации.
   ============================================================ */

import State from './core/state.js';
import { $, on, clamp, vibrate } from './core/utils.js';
import { initModules } from './camera/modules.js';
import { setVideoElement, startStream, stopStream } from './camera/stream.js';
import { setZoomElements, initZoom, applyZoom } from './camera/zoom.js';
import { setCaptureVideo, closeLastPhoto } from './camera/capture.js';
import { initModes } from './camera/modes.js';
import { initPanels } from './ui/panels.js';
import { initControls } from './ui/controls.js';
import { initStorage, bindAutoSave } from './core/storage.js';

/* ---------- Видоискатель: фокус по тапу ---------- */
function initViewfinder() {
  const vf = $('#viewfinder');
  const focus = $('#focusRing');
  if (!vf || !focus) return;

  on(vf, 'pointerdown', (e) => {
    if (e.target.closest('button')) return;
    const r = vf.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;

    focus.style.left = x + '%';
    focus.style.top = y + '%';
    focus.classList.add('active');
    focus.classList.remove('pulse');
    void focus.offsetWidth;
    focus.classList.add('pulse');
    vibrate(8);

    /* Автоскрытие через 2 секунды */
    clearTimeout(focus._t);
    focus._t = setTimeout(() => {
      focus.classList.remove('active');
    }, 2000);
  });
}

/* ---------- Свайп по видоискателю: смена камеры ---------- */
function initViewfinderSwipe() {
  const vf = $('#viewfinder');
  if (!vf) return;

  let startX = 0, startY = 0, startTime = 0;

  on(vf, 'pointerdown', (e) => {
    if (e.target.closest('button')) return;
    startX = e.clientX;
    startY = e.clientY;
    startTime = performance.now();
  }, { passive: true });

  on(vf, 'pointerup', (e) => {
    if (e.target.closest('button')) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const dt = performance.now() - startTime;

    /* Быстрый свайп: dx > 80px и dt < 400ms */
    if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) && dt < 400) {
      const btn = $('#switchCameraBtn');
      if (btn) btn.click();
    }

    /* Свайп вверх — открыть шторку режимов */
    if (dy < -80 && Math.abs(dy) > Math.abs(dx) && dt < 400) {
      const strip = $('#modeStrip');
      if (strip && !strip.classList.contains('open')) {
        const toggle = $('#modeToggle');
        if (toggle) toggle.click();
      }
    }

    /* Свайп вниз — закрыть шторку */
    if (dy > 80 && Math.abs(dy) > Math.abs(dx) && dt < 400) {
      const strip = $('#modeStrip');
      if (strip && strip.classList.contains('open')) {
        const toggle = $('#modeToggle');
        if (toggle) toggle.click();
      }
    }
  }, { passive: true });
}

/* ---------- Закрытие модалки фото ---------- */
function initPhotoModal() {
  const modal = $('#photoModal');
  const close = $('#photoClose');

  if (close) on(close, 'pointerup', closeLastPhoto);

  if (modal) {
    on(modal, 'pointerup', (e) => {
      if (e.target === modal) closeLastPhoto();
    });
  }
}

/* ---------- Блокировка контекстного меню и выделения ---------- */
function initGuards() {
  document.addEventListener('contextmenu', (e) => {
    if (e.target.closest('input')) return;
    e.preventDefault();
  });

  document.addEventListener('gesturestart', (e) => {
    e.preventDefault();
  });

  document.addEventListener('dblclick', (e) => {
    e.preventDefault();
  }, { passive: false });
}

/* ---------- Старт ---------- */
async function bootstrap() {
  /* Загружаем сохранённые настройки */
  initStorage();
  bindAutoSave();

  /* Привязываем видеоэлемент */
  const video = $('#cameraVideo');
  setVideoElement(video);
  setZoomElements(video, $('#videoOverlay'));
  setCaptureVideo(video);

  /* Инициализация UI */
  initPanels();
  initControls();
  initModes();
  initZoom();
  initViewfinder();
  initViewfinderSwipe();
  initPhotoModal();
  initGuards();

  /* Определяем модули камеры */
  const { modules } = await initModules();

  /* Запускаем поток */
  const ok = await startStream();

  if (!ok) {
    /* Показываем ошибку */
    const toast = $('#toast');
    if (toast) {
      toast.textContent = 'Нет доступа к камере. Разрешите доступ в настройках.';
      toast.classList.add('show');
    }
  }

  /* Применяем зум */
  applyZoom();

  /* Обработка сворачивания / разворачивания */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopStream();
    } else if (State.screen === 'camera') {
      startStream();
    }
  });

  /* Экспорт для отладки */
  window.SUC = {
    state: State,
    start: startStream,
    stop: stopStream,
    modules,
    toast: (msg) => {
      const toast = $('#toast');
      if (toast) {
        toast.textContent = msg;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 2000);
      }
    }
  };

  console.log(
    '%c SUC · Samsung Update Camera v1.0.19 ',
    'background:#4A9EFF;color:#fff;padding:4px 8px;border-radius:4px;font-weight:bold;',
    '\nПриложение запущено.'
  );
}

/* ---------- Старт при загрузке DOM ---------- */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
