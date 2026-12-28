// Procedural Web Audio SFX for ESP32 Principles Lab (BGM managed by window.cool.bgm)

const SFX_KEY = 'kidslab.esp32-lab.sfx';

export function createAudio() {
  let ctx = null;
  let enabled = true;
  try {
    const saved = localStorage.getItem(SFX_KEY);
    if (saved === '0') enabled = false;
  } catch { /* ignore */ }

  function ensure() {
    if (!enabled) return null;
    if (!ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      ctx = new Ctx();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur = 0.09, type = 'sine', gainVal = 0.08, endFreq = null) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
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
      enabled = Boolean(next);
      try { localStorage.setItem(SFX_KEY, enabled ? '1' : '0'); } catch { /* ignore */ }
    },
    click() { tone(680, 0.055, 'triangle', 0.06, 860); },
    shield(open) { tone(open ? 320 : 540, 0.14, 'sine', 0.07, open ? 620 : 280); },
    packet() {
      tone(880, 0.06, 'sine', 0.05, 1320);
      setTimeout(() => tone(1320, 0.07, 'triangle', 0.045, 1760), 45);
    },
    sleep(sleeping) {
      if (sleeping) tone(520, 0.22, 'sine', 0.07, 190);
      else {
        tone(340, 0.11, 'triangle', 0.06, 520);
        setTimeout(() => tone(660, 0.12, 'triangle', 0.06, 880), 85);
      }
    },
  };
}
