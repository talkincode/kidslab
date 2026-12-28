// Procedural Web Audio SFX for Sensor Principles Lab (zero external assets)

export function createAudio() {
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur = 0.09, type = 'sine', gainVal = 0.06, slideTo = null) {
    const ac = ensure();
    if (!ac) return;
    try {
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch { /* ignore audio errors */ }
  }

  return {
    setEnabled(val) { enabled = Boolean(val); },
    isEnabled() { return enabled; },
    click() { tone(560, 0.055, 'triangle', 0.045, 720); },
    sensorSwitch() { tone(440, 0.08, 'sine', 0.05, 660); },
    xray(open) { tone(open ? 360 : 620, 0.14, 'sine', 0.055, open ? 760 : 340); },
    adcStep() { tone(820, 0.06, 'square', 0.025, 980); },
    triggerOn() {
      tone(660, 0.11, 'triangle', 0.055, 880);
      setTimeout(() => tone(990, 0.13, 'sine', 0.05), 85);
    },
    triggerOff() { tone(480, 0.09, 'sine', 0.04, 340); },
  };
}
