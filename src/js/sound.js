(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.LuckySound = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  let ctx = null;

  function ensureCtx() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type, volume, delay) {
    const c = ensureCtx();
    if (!c) return;
    try {
      const start = c.currentTime + (delay || 0);
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(volume || 0.08, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(start);
      osc.stop(start + duration + 0.01);
    } catch (_) {}
  }

  function tick(enabled) {
    if (!enabled) return;
    playTone(880, 0.035, 'triangle', 0.05, 0);
  }

  function flip(enabled) {
    if (!enabled) return;
    playTone(420, 0.06, 'sine', 0.06, 0);
    playTone(660, 0.08, 'sine', 0.05, 0.04);
  }

  function slotBlip(enabled, step) {
    if (!enabled) return;
    const base = 360 + ((step || 0) % 6) * 65;
    playTone(base, 0.045, 'square', 0.035, 0);
  }

  function fanfare(enabled) {
    if (!enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      playTone(n, 0.22, 'triangle', 0.09, idx * 0.08);
    });
  }

  function leverPull(enabled) {
    if (!enabled) return;
    playTone(220, 0.07, 'sawtooth', 0.06, 0);
    playTone(310, 0.09, 'triangle', 0.07, 0.06);
  }

  function reelLock(enabled, reelIdx) {
    if (!enabled) return;
    const freqs = [587.33, 783.99, 1046.5];
    playTone(freqs[reelIdx % freqs.length], 0.16, 'triangle', 0.085, 0);
  }

  return { tick, flip, slotBlip, fanfare, leverPull, reelLock };
});
