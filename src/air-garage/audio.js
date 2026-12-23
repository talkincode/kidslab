// Procedural Web Audio soundscape for Air Garage (muted by default)

export function createAirAudio() {
  let ctx = null;
  let enabled = false;

  function ensureCtx() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function setEnabled(next) {
    enabled = Boolean(next);
    if (enabled) {
      const c = ensureCtx();
      if (c && c.state === 'suspended') c.resume().catch(() => {});
    }
  }

  function playNoiseBurst({ dur = 0.22, startFreq = 900, endFreq = 1800, peak = 0.11, q = 2.0 } = {}) {
    if (!enabled) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.35;
    }
    const src = c.createBufferSource();
    src.buffer = buf;

    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
    filter.Q.value = q;

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter).connect(gain).connect(c.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  function playPump() {
    playNoiseBurst({ dur: 0.24, startFreq: 680, endFreq: 1950, peak: 0.12, q: 2.4 });
  }

  function playVent() {
    playNoiseBurst({ dur: 0.42, startFreq: 2100, endFreq: 480, peak: 0.13, q: 1.5 });
  }

  function playRebound() {
    if (!enabled) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.26);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  function playAlert() {
    if (!enabled) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    [520, 400].forEach((freq, i) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      const t0 = now + i * 0.11;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.09, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.1);
      osc.connect(gain).connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + 0.12);
    });
  }

  function playWarmth(isHot) {
    if (!enabled) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isHot ? 360 : 620, now);
    osc.frequency.exponentialRampToValueAtTime(isHot ? 680 : 320, now + 0.22);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  return {
    get enabled() { return enabled; },
    setEnabled,
    playPump,
    playVent,
    playRebound,
    playAlert,
    playWarmth,
  };
}
