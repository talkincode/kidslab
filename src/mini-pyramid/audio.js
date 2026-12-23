// Procedural Web Audio sound effects for Mini Pyramid (default muted)

export function createPyramidAudio() {
  let ctx = null;
  let enabled = false;

  function ensureContext() {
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

  function playTone({ freq = 440, endFreq = freq, duration = 0.14, type = 'triangle', gain = 0.09, delay = 0 }) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    isEnabled() {
      return enabled;
    },
    setEnabled(next) {
      enabled = Boolean(next);
      if (enabled) ensureContext();
    },
    toggle() {
      enabled = !enabled;
      if (enabled) {
        ensureContext();
        playTone({ freq: 523.25, endFreq: 659.25, duration: 0.12, gain: 0.07 });
      }
      return enabled;
    },
    playClick() {
      playTone({ freq: 420, endFreq: 520, duration: 0.07, type: 'sine', gain: 0.05 });
    },
    playLiftStart(machine) {
      if (machine === 'ramp') {
        playTone({ freq: 140, endFreq: 195, duration: 0.28, type: 'triangle', gain: 0.08 });
        playTone({ freq: 210, endFreq: 250, duration: 0.24, type: 'sine', gain: 0.05, delay: 0.18 });
      } else if (machine === 'lever') {
        playTone({ freq: 170, endFreq: 120, duration: 0.22, type: 'sawtooth', gain: 0.05 });
        playTone({ freq: 260, endFreq: 310, duration: 0.2, type: 'triangle', gain: 0.07, delay: 0.14 });
      } else {
        playTone({ freq: 310, endFreq: 380, duration: 0.14, type: 'triangle', gain: 0.06 });
        playTone({ freq: 380, endFreq: 460, duration: 0.14, type: 'triangle', gain: 0.06, delay: 0.14 });
      }
    },
    playStrain() {
      playTone({ freq: 155, endFreq: 110, duration: 0.24, type: 'sawtooth', gain: 0.07 });
      playTone({ freq: 130, endFreq: 95, duration: 0.24, type: 'sawtooth', gain: 0.06, delay: 0.16 });
    },
    playSuccess() {
      const notes = [392, 493.88, 587.33, 783.99];
      notes.forEach((n, idx) => {
        playTone({ freq: n, duration: 0.24, type: 'triangle', gain: 0.08, delay: idx * 0.09 });
      });
    },
  };
}
