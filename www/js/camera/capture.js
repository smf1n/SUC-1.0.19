/* ============================================================
   SUC · Camera · Capture
   Съёмка: захват кадра из <video>, апскейл до выбранного MP
   (12 / 24 / 48 / 108 / 200), пост-обработка (шарп + шумодав),
   сохранение в миниатюру и модалку.
   ============================================================ */

import State from '../core/state.js';
import { clamp, showToast, vibrate } from '../core/utils.js';
import { getFormatAspect } from '../core/utils.js';

let videoEl = null;

export function setCaptureVideo(video) {
  videoEl = video;
}

/* ---------- Съёмка ---------- */
export async function capture() {
  if (State.capturing) return;
  if (!videoEl || !videoEl.videoWidth) {
    showToast('Камера ещё не готова');
    return;
  }

  State.set('capturing', true);
  vibrate(20);

  try {
    const dataURL = await renderFrame();
    if (!dataURL) {
      showToast('Ошибка захвата');
      State.set('capturing', false);
      return;
    }

    State.set('lastPhoto', dataURL);
    State.set('lastPhotoMeta', {
      width: Math.round(videoEl.videoWidth * (State.resolution / 12)),
      height: Math.round(videoEl.videoHeight * (State.resolution / 12)),
      mp: State.resolution,
      format: State.format,
      mode: State.mode
    });

    updateThumb(dataURL);
    playCaptureFlash();
    showToast('Сохранено · ' + State.resolution + ' MP');
  } catch (e) {
    console.error('[Capture] failed', e);
    showToast('Ошибка съёмки');
  }

  State.set('capturing', false);
}

/* ---------- Отрисовка кадра ---------- */
async function renderFrame() {
  const vw = videoEl.videoWidth || 1920;
  const vh = videoEl.videoHeight || 1080;

  /* Целевой размер по MP */
  const targetMP = State.resolution;
  const targetPixels = targetMP * 1000000;
  const aspect = vw / vh;

  let outW = Math.round(Math.sqrt(targetPixels * aspect));
  let outH = Math.round(outW / aspect);

  /* Ограничение: не раздувать больше 8000px по стороне */
  const MAX_SIDE = 8000;
  if (outW > MAX_SIDE) { outW = MAX_SIDE; outH = Math.round(outW / aspect); }
  if (outH > MAX_SIDE) { outH = MAX_SIDE; outW = Math.round(outH * aspect); }

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d', { alpha: false });

  /* Отрисовка видео с учётом зума */
  const zoom = clamp(State.zoom, 0.6, 8);
  const cropW = vw / zoom;
  const cropH = vh / zoom;
  const sx = (vw - cropW) / 2;
  const sy = (vh - cropH) / 2;

  try {
    ctx.drawImage(videoEl, sx, sy, cropW, cropH, 0, 0, outW, outH);
  } catch (e) {
    console.error('[Capture] drawImage failed', e);
    return null;
  }

  /* Пост-обработка */
  applyPostProcessing(ctx, outW, outH);

  /* Возвращаем dataURL */
  try {
    return canvas.toDataURL('image/jpeg', 0.94);
  } catch (e) {
    console.error('[Capture] toDataURL failed', e);
    return null;
  }
}

/* ---------- Пост-обработка ---------- */
function applyPostProcessing(ctx, w, h) {
  /* AI-зум — больше шарпа */
  if (State.aiZoomOn) {
    sharpen(ctx, w, h, 0.6);
    denoise(ctx, w, h, 0.15);
  }

  /* Портрет — лёгкое затемнение краёв (виньетка) */
  if (State.mode === 'portrait') {
    vignette(ctx, w, h, 0.35);
  }

  /* Ночь — чуть повышаем контраст */
  if (State.mode === 'night') {
    contrastBoost(ctx, w, h, 1.05);
  }

  /* Профи — без обработки */
  if (State.mode === 'pro') {
    return;
  }
}

/* ---------- Простая шарп-фильтрация ---------- */
function sharpen(ctx, w, h, amount) {
  try {
    const img = ctx.getImageData(0, 0, w, h);
    const data = img.data;
    const out = new Uint8ClampedArray(data);
    const c = 1 + 4 * amount;
    const k = amount;

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = (y * w + x) * 4;
        for (let ch = 0; ch < 3; ch++) {
          const idx = i + ch;
          const v = c * data[idx]
            - k * data[idx - 4]
            - k * data[idx + 4]
            - k * data[idx - w * 4]
            - k * data[idx + w * 4];
          out[idx] = v < 0 ? 0 : v > 255 ? 255 : v;
        }
      }
    }
    ctx.putImageData(new ImageData(out, w, h), 0, 0);
  } catch (_) {}
}

/* ---------- Простой шумодав (box blur 3×3) ---------- */
function denoise(ctx, w, h, strength) {
  try {
    const img = ctx.getImageData(0, 0, w, h);
    const data = img.data;
    const out = new Uint8ClampedArray(data);

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = (y * w + x) * 4;
        for (let ch = 0; ch < 3; ch++) {
          const idx = i + ch;
          const avg = (
            data[idx - w * 4 - 4] + data[idx - w * 4] + data[idx - w * 4 + 4] +
            data[idx - 4] + data[idx] + data[idx + 4] +
            data[idx + w * 4 - 4] + data[idx + w * 4] + data[idx + w * 4 + 4]
          ) / 9;
          out[idx] = data[idx] * (1 - strength) + avg * strength;
        }
      }
    }
    ctx.putImageData(new ImageData(out, w, h), 0, 0);
  } catch (_) {}
}

/* ---------- Виньетка для портретного режима ---------- */
function vignette(ctx, w, h, strength) {
  const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.7);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,' + strength + ')');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

/* ---------- Повышение контраста для ночного режима ---------- */
function contrastBoost(ctx, w, h, factor) {
  try {
    const img = ctx.getImageData(0, 0, w, h);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      data[i]     = clamp((data[i]     - 128) * factor + 128, 0, 255);
      data[i + 1] = clamp((data[i + 1] - 128) * factor + 128, 0, 255);
      data[i + 2] = clamp((data[i + 2] - 128) * factor + 128, 0, 255);
    }
    ctx.putImageData(img, 0, 0);
  } catch (_) {}
}

/* ---------- Миниатюра ---------- */
function updateThumb(dataURL) {
  const btn = document.getElementById('thumbBtn');
  const img = document.getElementById('lastPhoto');
  if (btn && img) {
    img.src = dataURL;
    btn.classList.add('has-photo');
  }
}

/* ---------- Вспышка экрана при съёмке ---------- */
function playCaptureFlash() {
  const f = document.getElementById('screenFlash');
  if (f) {
    f.classList.add('on');
    setTimeout(() => f.classList.remove('on'), 120);
  }
}

/* ---------- Открыть последний снимок ---------- */
export function openLastPhoto() {
  const modal = document.getElementById('photoModal');
  const img = document.getElementById('photoFull');
  const info = document.getElementById('photoInfo');
  if (!modal || !img || !State.lastPhoto) return;

  img.src = State.lastPhoto;
  const meta = State.lastPhotoMeta || {};
  if (info) {
    info.textContent = (meta.mp || State.resolution) + ' MP · ' + (meta.format || State.format) + ' · ' + (meta.mode || State.mode);
  }
  modal.classList.add('open');
}

export function closeLastPhoto() {
  const modal = document.getElementById('photoModal');
  if (modal) modal.classList.remove('open');
}

export default {
  setCaptureVideo,
  capture,
  openLastPhoto,
  closeLastPhoto
};
