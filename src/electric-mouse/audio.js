// Soft Web Audio sound effects (muted by default)
export function createSoundEngine() {
  let ctx = null;
  let enabled = false;

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type = 'sine', gainPeak = 0.08, delay = 0) {
    const audio = ensureCtx();
    if (!audio) return;
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    setEnabled(next) {
      enabled = Boolean(next);
    },
    isEnabled() {
      return enabled;
    },
    playSwitch(closed) {
      playTone(closed ? 520 : 320, 0.07, 'triangle', 0.07);
      playTone(closed ? 780 : 220, 0.06, 'sine', 0.05, 0.04);
    },
    playConduct() {
      playTone(587.3, 0.11, 'sine', 0.06);
      playTone(880, 0.16, 'sine', 0.06, 0.07);
    },
    playInsulator() {
      playTone(210, 0.12, 'triangle', 0.05);
    },
    playFuseBlow() {
      playTone(860, 0.08, 'sawtooth', 0.08);
      playTone(420, 0.14, 'sawtooth', 0.07, 0.06);
      playTone(180, 0.22, 'square', 0.05, 0.14);
    },
    playReplaceFuse() {
      playTone(440, 0.08, 'sine', 0.06);
      playTone(660, 0.12, 'sine', 0.06, 0.06);
    },
  };
}
