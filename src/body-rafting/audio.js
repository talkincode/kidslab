// Gentle, muted-by-default Web Audio soundscapes for Digestive Rafting 3D Lab

export function createAudio() {
  let ctx = null;
  let enabled = false;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration = 0.12, type = 'sine', volume = 0.045, slideTo = null) {
    const c = ensureContext();
    if (!c) return;
    try {
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio errors on restricted environments
    }
  }

  return {
    isEnabled() {
      return enabled;
    },
    setEnabled(next) {
      enabled = Boolean(next);
      if (enabled) ensureContext();
    },
    playClick() {
      playTone(540, 0.07, 'sine', 0.035, 660);
    },
    playBubble() {
      playTone(320 + Math.random() * 140, 0.11, 'sine', 0.03, 620 + Math.random() * 120);
    },
    playStation(index = 0) {
      const notes = [392, 440, 494, 523.25, 587.33, 659.25];
      const base = notes[index % notes.length];
      playTone(base, 0.14, 'triangle', 0.04, base * 1.12);
    },
  };
}
