/* ============================================================
   SUC · Camera · Modules
   Автоопределение модулей камеры и построение зум-линейки.
   В браузере / WebView список устройств ограничен, поэтому
   реальные модули определяем по label + capabilities,
   а недостающие добавляем как «AI-модули».
   ============================================================ */

import State from '../core/state.js';

/* ---------- Проверка поддержки ---------- */
export function isSupported() {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}

/* ---------- Определение задних камер ---------- */
export async function enumerateCameras() {
  if (!isSupported()) return [];

  try {
    /* Сначала нужно получить разрешение, иначе label пустой */
    const probe = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' }
    });
    probe.getTracks().forEach(t => t.stop());
  } catch (_) {
    /* Не удалось — продолжаем, возможно, уже есть разрешение */
  }

  let devices = [];
  try {
    devices = await navigator.mediaDevices.enumerateDevices();
  } catch (_) {
    return [];
  }

  const videos = devices.filter(d => d.kind === 'videoinput');
  return videos.map((d, idx) => {
    const label = (d.label || '').toLowerCase();
    return {
      id: d.deviceId,
      label: d.label || ('Camera ' + (idx + 1)),
      facing: detectFacing(label),
      idx
    };
  });
}

/* ---------- Определение направления по label ---------- */
function detectFacing(label) {
  if (/front|user|selfie/.test(label)) return 'user';
  if (/back|rear|environment|world/.test(label)) return 'environment';
  /* По умолчанию — задняя */
  return 'environment';
}

/* ---------- Построение зум-линейки ---------- */
export function buildZoomModules(devices, facing) {
  const filtered = devices.filter(d => d.facing === facing);

  if (filtered.length === 0) {
    /* Нет данных — базовые значения */
    return [
      { label: '1x', value: 1, deviceId: null, ai: false }
    ];
  }

  /* Сортируем по «индексу» (обычно: 0.6x → 1x → 3x → 5x) */
  const sorted = [...filtered].sort((a, b) => a.idx - b.idx);

  /* Формируем линейку */
  const values = [];
  sorted.forEach((dev, i) => {
    if (i === 0) values.push({ label: '0.6x', value: 0.6, deviceId: dev.id, ai: false });
    else if (i === 1) values.push({ label: '1x', value: 1, deviceId: dev.id, ai: false });
    else if (i === 2) values.push({ label: '3x', value: 3, deviceId: dev.id, ai: false });
    else if (i === 3) values.push({ label: '5x', value: 5, deviceId: dev.id, ai: false });
  });

  /* Добавляем AI-зум как отдельную кнопку (100x–200x) */
  return values;
}

/* ---------- Инициализация ---------- */
export async function initModules() {
  const all = await enumerateCameras();
  State.set('devices', all);
  const modules = buildZoomModules(all, State.facing);
  State.set('zoomModules', modules);

  if (modules.length > 0 && !State.activeDeviceId) {
    State.set('activeDeviceId', modules[0].deviceId);
  }

  return { all, modules };
}

/* ---------- Сменить камеру (facing) ---------- */
export function setFacing(facing) {
  State.set('facing', facing);
  const modules = buildZoomModules(State.devices, facing);
  State.set('zoomModules', modules);
  if (modules.length > 0) {
    State.set('activeDeviceId', modules[0].deviceId);
    State.set('zoom', 1);
  }
  return modules;
}

export default {
  isSupported,
  enumerateCameras,
  buildZoomModules,
  initModules,
  setFacing
};
