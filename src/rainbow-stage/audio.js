// Procedural Web Audio synthesizer for Rainbow Stage (muted by default)

export function createAudioEngine() {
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

  function playTone(freq, duration = 0.14, type = 'sine', gainVal = 0.08, delay = 0) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    isEnabled() {
      return enabled;
    },
    setEnabled(next) {
      enabled = Boolean(next);
      if (enabled) playTone(523.25, 0.12, 'triangle', 0.07);
    },
    playLightSwitch(channel = 'r') {
      const freq = channel === 'r' ? 440 : channel === 'g' ? 554.37 : 659.25;
      playTone(freq, 0.11, 'triangle', 0.06);
    },
    playPresetChord(mode = 'rgb') {
      const notes =
        mode === 'rgb'
          ? [523.25, 659.25, 783.99]
          : mode === 'cmy'
            ? [392.0, 493.88, 587.33]
            : [587.33, 739.99, 880.0, 1174.66];
      notes.forEach((f, i) => playTone(f, 0.22, 'sine', 0.055, i * 0.045));
    },
    playPigmentDrop() {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.09);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.07, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    },
    playPrismShimmer() {
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5];
      scale.forEach((f, i) => playTone(f, 0.18, 'triangle', 0.045, i * 0.032));
    },
  };
}
