// Procedural Web Audio micro-SFX for Raspberry Pi Principles Lab
const STORAGE_KEY = 'kidslab.raspberry-pi-lab.sfx';

export function createAudio() {
  let ctx = null;
  let enabled = true;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === '0') enabled = false;
  } catch { /* ignore */ }

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur = 0.08, type = 'sine', gainVal = 0.07, endFreq = null) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq != null) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gainVal, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  return {
    isEnabled: () => enabled,
    setEnabled(next) {
      enabled = !!next;
      try { localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0'); } catch { /* ignore */ }
    },
    click() { tone(620, 0.055, 'triangle', 0.05, 480); },
    xray(open) { tone(open ? 320 : 540, 0.14, 'sine', 0.06, open ? 720 : 280); },
    bootStep(stage) {
      const notes = [280, 392, 523.25, 659.25, 783.99];
      const f = notes[Math.max(0, Math.min(4, stage))] || 440;
      tone(f, 0.14, 'triangle', 0.065, f * 1.04);
    },
    desktopReady() {
      tone(523.25, 0.12, 'sine', 0.06);
      setTimeout(() => tone(659.25, 0.12, 'sine', 0.06), 95);
      setTimeout(() => tone(783.99, 0.2, 'triangle', 0.07), 190);
    },
    toggle(on) { tone(on ? 520 : 340, 0.07, 'sine', 0.05, on ? 680 : 260); },
  };
}
