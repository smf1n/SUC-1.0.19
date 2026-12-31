/* ============================================================
   SUC · Core · State
   Единое состояние приложения.
   ============================================================ */

export const State = {
  /* ---------- Camera ---------- */
  facing: 'environment',        // 'environment' | 'user'
  devices: [],                  // список камер (заполняется modules.js)
  activeDeviceId: null,
  stream: null,
  track: null,

  /* ---------- Zoom ---------- */
  zoom: 1,
  zoomModules: [],              // массив модулей { label, value, deviceId }
  aiZoomOn: false,
  aiZoomLevel: 100,             // 100..200

  /* ---------- Resolution ---------- */
  resolution: 12,               // 12 | 24 | 48 | 108 | 200 (MP)
  realMaxMP: 12,                // что реально отдаёт устройство

  /* ---------- Flash ---------- */
  flash: 'auto',                // 'auto' | 'on' | 'off' | 'torch'

  /* ---------- Format ---------- */
  format: '4:3',                // '4:3' | '9:16' | '1:1' | 'full'

  /* ---------- Mode ---------- */
  mode: 'photo',                // 'photo' | 'night' | 'portrait' | 'panorama' | 'pro'

  /* ---------- Pro ---------- */
  pro: {
    iso: 100,
    shutter: 4,
    wb: 0
  },

  /* ---------- UI ---------- */
  gridVisible: true,
  levelVisible: true,
  aiHintsVisible: true,
  modeStripOpen: false,
  activePanel: null,            // 'pro' | 'more' | null

  /* ---------- Capture ---------- */
  lastPhoto: null,              // dataURL
  lastPhotoMeta: null,          // { width, height, mp, format, mode }
  capturing: false,

  /* ---------- Слушатели ---------- */
  _listeners: {},

  on(key, fn) {
    if (!this._listeners[key]) this._listeners[key] = [];
    this._listeners[key].push(fn);
    return () => {
      this._listeners[key] = this._listeners[key].filter(f => f !== fn);
    };
  },

  emit(key, value) {
    const list = this._listeners[key];
    if (list) list.forEach(fn => {
      try { fn(value, key); } catch (e) { console.error('[State]', e); }
    });
    const all = this._listeners['*'];
    if (all) all.forEach(fn => {
      try { fn(key, value); } catch (e) { console.error('[State]', e); }
    });
  },

  set(key, value) {
    if (this[key] === value) return value;
    this[key] = value;
    this.emit(key, value);
    return value;
  },

  setNested(path, value) {
    const parts = path.split('.');
    const last = parts.pop();
    let obj = this;
    for (const p of parts) obj = obj[p];
    if (obj[last] === value) return value;
    obj[last] = value;
    this.emit(path, value);
    return value;
  },

  toggle(key) {
    return this.set(key, !this[key]);
  }
};

export default State;
