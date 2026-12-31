/* ============================================================
   SUC · Core · Storage
   Сохранение настроек камеры в localStorage.
   ============================================================ */

import State from './state.js';

const KEY = 'suc:state';

const PERSIST = [
  'facing',
  'zoom',
  'resolution',
  'flash',
  'format',
  'mode',
  'gridVisible',
  'levelVisible',
  'aiHintsVisible',
  'aiZoomLevel'
];

export function save() {
  const data = {};
  PERSIST.forEach(k => {
    if (State[k] !== undefined) data[k] = State[k];
  });
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (_) {}
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    PERSIST.forEach(k => {
      if (data[k] !== undefined) {
        State[k] = data[k];
      }
    });
    return true;
  } catch (_) {
    return false;
  }
}

export function clear() {
  try {
    localStorage.removeItem(KEY);
  } catch (_) {}
}

let saveTimer = null;
export function saveDebounced(delay = 250) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    save();
  }, delay);
}

export function bindAutoSave() {
  State.on('*', (key) => {
    if (PERSIST.includes(key)) saveDebounced();
  });
}

export default { save, load, clear, saveDebounced, bindAutoSave };
