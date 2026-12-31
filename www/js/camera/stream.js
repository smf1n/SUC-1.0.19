/* ============================================================
   SUC · Camera · Stream
   Поток с камеры: getUserMedia, привязка к <video>,
   переключение устройства / facing.
   ============================================================ */

import State from '../core/state.js';
import { showToast } from '../core/utils.js';

let videoEl = null;

export function setVideoElement(el) {
  videoEl = el;
}

/* ---------- Запуск потока ---------- */
export async function startStream() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showToast('Камера недоступна');
    return false;
  }

  stopStream();

  const constraints = buildConstraints();

  try {
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    State.set('stream', stream);
    const track = stream.getVideoTracks()[0] || null;
    State.set('track', track);

    if (videoEl) {
      videoEl.srcObject = stream;
      try { await videoEl.play(); } catch (_) {}
    }

    applyTrackCapabilities(track);
    return true;
  } catch (e) {
    console.error('[Stream] start failed', e);
    showToast('Не удалось запустить камеру');
    return false;
  }
}

/* ---------- Остановка потока ---------- */
export function stopStream() {
  const stream = State.stream;
  if (stream) {
    stream.getTracks().forEach(t => {
      try { t.stop(); } catch (_) {}
    });
    State.set('stream', null);
    State.set('track', null);
  }
  if (videoEl) {
    try { videoEl.srcObject = null; } catch (_) {}
  }
}

/* ---------- Ограничения ---------- */
function buildConstraints() {
  const video = {
    facingMode: { ideal: State.facing },
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    frameRate: { ideal: 30 }
  };

  if (State.activeDeviceId) {
    video.deviceId = { exact: State.activeDeviceId };
  }

  return { audio: false, video };
}

/* ---------- Применение возможностей трека ---------- */
function applyTrackCapabilities(track) {
  if (!track || !track.getCapabilities) return;

  let caps = {};
  try {
    caps = track.getCapabilities() || {};
  } catch (_) {
    return;
  }

  /* Максимальное реальное MP */
  if (caps.width && caps.height) {
    const maxW = typeof caps.width.max === 'number' ? caps.width.max : 0;
    const maxH = typeof caps.height.max === 'number' ? caps.height.max : 0;
    const mp = Math.round((maxW * maxH) / 1000000);
    if (mp > 0) State.set('realMaxMP', mp);
  }

  /* Torch / вспышка */
  if (caps.torch !== undefined) {
    State._torchSupported = true;
  } else {
    State._torchSupported = false;
  }
}

/* ---------- Переключение камеры ---------- */
export async function switchCamera() {
  const next = State.facing === 'environment' ? 'user' : 'environment';
  State.set('facing', next);
  State.set('activeDeviceId', null);
  const ok = await startStream();
  if (ok) showToast(next === 'user' ? 'Фронтальная камера' : 'Основная камера');
  return ok;
}

/* ---------- Применить активное устройство ---------- */
export async function applyDevice(deviceId) {
  if (!deviceId) return;
  State.set('activeDeviceId', deviceId);
  return await startStream();
}

export default {
  setVideoElement,
  startStream,
  stopStream,
  switchCamera,
  applyDevice
};
