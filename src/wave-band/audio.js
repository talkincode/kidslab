// Safe Web Audio synthesizer for KidsLab Wave Band
// Keeps volume gentle, auto-silences in vacuum or zero amplitude, and never throws under autoplay limits.

const MAX_SAFE_GAIN = 0.13;

export function createWaveAudio() {
  let ctx = null;
  let continuousNodes = null;
  let continuousActive = false;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  }

  function targetGainFor(state) {
    if (!state || state.muted || state.vacuum || state.amplitude <= 0) return 0;
    const norm = Math.min(1, Math.max(0, state.amplitude / 100));
    // Square/sawtooth have higher perceived energy than sine; attenuate slightly for comfort
    const shapeScale = state.waveform === 'square' ? 0.62
      : state.waveform === 'sawtooth' ? 0.68
      : state.waveform === 'triangle' ? 0.88
      : 1.0;
    return MAX_SAFE_GAIN * Math.pow(norm, 0.85) * shapeScale;
  }

  function filterCutoffFor(state) {
    if (state.source === 'fork') return 2600;
    if (state.source === 'string') return 1900;
    return 1500;
  }

  function playPulse(state, durationMs = 520) {
    const gainVal = targetGainFor(state);
    if (gainVal <= 0.0005) return false;
    const ac = ensureContext();
    if (!ac) return false;
    try {
      const now = ac.currentTime;
      const dur = Math.max(0.16, durationMs / 1000);
      const osc = ac.createOscillator();
      const filter = ac.createBiquadFilter();
      const gain = ac.createGain();

      osc.type = state.waveform || 'sine';
      osc.frequency.setValueAtTime(state.frequencyHz, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterCutoffFor(state), now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);

      osc.start(now);
      osc.stop(now + dur + 0.03);
      return true;
    } catch {
      return false;
    }
  }

  function startContinuous(state) {
    const ac = ensureContext();
    if (!ac) return false;
    stopContinuous();
    try {
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const filter = ac.createBiquadFilter();
      const gain = ac.createGain();

      osc.type = state.waveform || 'sine';
      osc.frequency.setValueAtTime(state.frequencyHz, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterCutoffFor(state), now);

      const target = targetGainFor(state);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.setTargetAtTime(Math.max(0.0001, target), now, 0.035);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);

      continuousNodes = { osc, filter, gain };
      continuousActive = true;
      return true;
    } catch {
      continuousNodes = null;
      continuousActive = false;
      return false;
    }
  }

  function updateContinuous(state) {
    if (!continuousActive || !continuousNodes || !ctx) return;
    try {
      const now = ctx.currentTime;
      const { osc, filter, gain } = continuousNodes;
      if (osc.type !== state.waveform) osc.type = state.waveform;
      osc.frequency.setTargetAtTime(state.frequencyHz, now, 0.03);
      filter.frequency.setTargetAtTime(filterCutoffFor(state), now, 0.04);
      const target = targetGainFor(state);
      gain.gain.setTargetAtTime(target <= 0.0005 ? 0.0001 : target, now, 0.04);
    } catch {
      /* ignore audio node race */
    }
  }

  function stopContinuous() {
    continuousActive = false;
    if (!continuousNodes || !ctx) {
      continuousNodes = null;
      return;
    }
    try {
      const now = ctx.currentTime;
      const { osc, gain } = continuousNodes;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0.0001, now, 0.025);
      osc.stop(now + 0.09);
    } catch {
      /* ignore */
    }
    continuousNodes = null;
  }

  return {
    playPulse,
    startContinuous,
    updateContinuous,
    stopContinuous,
    isContinuous: () => continuousActive,
  };
}
