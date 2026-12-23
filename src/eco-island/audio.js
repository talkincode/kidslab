/* ============================================================
   eco-island · 程序化自然氛围音效（纯 Web Audio，默认静音）
   ============================================================ */

export function createEcoAudio() {
  let ctx = null;
  let master = null;
  let breezeGain = null;
  let rainGain = null;
  let enabled = false;

  function ensureContext() {
    if (ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = 0.0;
      master.connect(ctx.destination);

      // 柔和白噪用于海风与雨声
      const bufSize = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }

      const breezeSrc = ctx.createBufferSource();
      breezeSrc.buffer = buf;
      breezeSrc.loop = true;
      const breezeFilter = ctx.createBiquadFilter();
      breezeFilter.type = 'lowpass';
      breezeFilter.frequency.value = 340;
      breezeGain = ctx.createGain();
      breezeGain.gain.value = 0.07;
      breezeSrc.connect(breezeFilter).connect(breezeGain).connect(master);
      breezeSrc.start();

      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = buf;
      rainSrc.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 1350;
      rainFilter.Q.value = 0.7;
      rainGain = ctx.createGain();
      rainGain.gain.value = 0.0;
      rainSrc.connect(rainFilter).connect(rainGain).connect(master);
      rainSrc.start();
      return true;
    } catch {
      return false;
    }
  }

  function setEnabled(next) {
    enabled = Boolean(next);
    if (!enabled) {
      if (master && ctx) {
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      }
      return false;
    }
    if (!ensureContext()) {
      enabled = false;
      return false;
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    master.gain.setTargetAtTime(0.45, ctx.currentTime, 0.15);
    return true;
  }

  function updateAtmosphere(state) {
    if (!enabled || !ctx || !rainGain || !breezeGain) return;
    const rainLevel = state.rainfall > 1.05 ? Math.min(0.18, (state.rainfall - 1.05) * 0.35) : 0;
    rainGain.gain.setTargetAtTime(rainLevel, ctx.currentTime, 0.2);
    breezeGain.gain.setTargetAtTime(state.rainfall < 0.45 ? 0.05 : 0.09, ctx.currentTime, 0.2);
  }

  function playChime(freq = 520) {
    if (!enabled || !ctx || !master) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.14);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);
      osc.connect(gain).connect(master);
      osc.start(now);
      osc.stop(now + 0.24);
    } catch { /* ignore */ }
  }

  function isEnabled() {
    return enabled;
  }

  return { setEnabled, updateAtmosphere, playChime, isEnabled };
}
