/* ============================================================
   SUC · Core · RAF
   Единый requestAnimationFrame-цикл для всей системы.
   ============================================================ */

const listeners = new Set();
let running = false;
let rafId = null;
let lastTime = 0;
let startTime = 0;

const metrics = {
  fps: 0,
  frameCount: 0,
  lastFpsUpdate: 0,
  avgDelta: 16.67
};

function tick(now) {
  if (!running) return;

  const delta = lastTime ? now - lastTime : 16.67;
  lastTime = now;
  if (!startTime) startTime = now;

  metrics.frameCount++;
  if (now - metrics.lastFpsUpdate >= 1000) {
    metrics.fps = Math.round(metrics.frameCount * 1000 / (now - metrics.lastFpsUpdate));
    metrics.frameCount = 0;
    metrics.lastFpsUpdate = now;
  }
  metrics.avgDelta = metrics.avgDelta * 0.9 + delta * 0.1;

  const snapshot = Array.from(listeners);
  for (let i = 0; i < snapshot.length; i++) {
    const fn = snapshot[i];
    if (!listeners.has(fn)) continue;
    try {
      fn(now, delta, now - startTime);
    } catch (e) {
      console.error('[RAF listener]', e);
    }
  }

  rafId = requestAnimationFrame(tick);
}

export function onFrame(fn) {
  listeners.add(fn);
  if (!running) start();
  return () => listeners.delete(fn);
}

export function onceFrame(fn) {
  let active = true;
  const off = onFrame((now, delta, elapsed) => {
    if (!active) return;
    active = false;
    off();
    try { fn(now, delta, elapsed); } catch (e) { console.error(e); }
  });
  return off;
}

export function start() {
  if (running) return;
  running = true;
  lastTime = 0;
  startTime = 0;
  rafId = requestAnimationFrame(tick);
}

export function stop() {
  running = false;
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  lastTime = 0;
  startTime = 0;
}

export function getMetrics() {
  return {
    fps: metrics.fps,
    avgDelta: metrics.avgDelta,
    listeners: listeners.size,
    running
  };
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    lastTime = 0;
  });
}

export default {
  onFrame,
  onceFrame,
  start,
  stop,
  getMetrics
};
