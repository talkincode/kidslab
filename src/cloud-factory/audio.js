/**
 * Cloud Factory — Gentle Procedural Web Audio Weather Soundscape
 * Soft filtered wind/rain bed + occasional thunder rumble on lightning flash.
 * Always unlocked only after user gesture; cleanly mutable.
 */

export function createWeatherAudio() {
  let ctx = null;
  let noiseBuf = null;
  let rainGain = null;
  let rainFilter = null;
  let windGain = null;
  let windFilter = null;
  let enabled = false;
  let started = false;

  function ensureContext() {
    if (ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      ctx = new AudioCtx();
      const length = ctx.sampleRate * 2;
      noiseBuf = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        // Soft pink/brownish noise
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
        data[i] *= 2.4;
      }

      // Rain bed
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuf;
      rainSrc.loop = true;
      rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 1400;
      rainFilter.Q.value = 0.7;
      rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      rainSrc.connect(rainFilter).connect(rainGain).connect(ctx.destination);
      rainSrc.start();

      // Wind bed
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuf;
      windSrc.loop = true;
      windFilter = ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.value = 320;
      windGain = ctx.createGain();
      windGain.gain.value = 0;
      windSrc.connect(windFilter).connect(windGain).connect(ctx.destination);
      windSrc.start();

      started = true;
      return true;
    } catch {
      return false;
    }
  }

  function setEnabled(next) {
    enabled = Boolean(next);
    if (enabled) {
      if (ensureContext() && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    } else if (ctx && started) {
      const now = ctx.currentTime;
      rainGain?.gain.setTargetAtTime(0, now, 0.12);
      windGain?.gain.setTargetAtTime(0, now, 0.12);
    }
    return enabled;
  }

  function updateWeather(atm) {
    if (!enabled || !ctx || !started || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const windLevel = (atm.params.wind / 100) * 0.045;
    windFilter.frequency.setTargetAtTime(220 + atm.params.wind * 3.2, now, 0.25);
    windGain.gain.setTargetAtTime(windLevel, now, 0.25);

    const rainTarget = atm.precipType === 'none'
      ? 0
      : atm.precipType === 'snow'
        ? atm.precipIntensity * 0.018
        : atm.precipIntensity * 0.065;
    rainFilter.frequency.setTargetAtTime(
      atm.precipType === 'hail' ? 2100 : atm.precipType === 'snow' ? 680 : 1350,
      now,
      0.2,
    );
    rainGain.gain.setTargetAtTime(rainTarget, now, 0.2);
  }

  function playThunder() {
    if (!enabled || !ctx || !started || ctx.state !== 'running') return;
    try {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(160, now);
      filter.frequency.exponentialRampToValueAtTime(48, now + 1.4);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start(now);
      src.stop(now + 1.55);
    } catch { /* ignore */ }
  }

  function dispose() {
    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
      started = false;
    }
  }

  return {
    get enabled() { return enabled; },
    setEnabled,
    updateWeather,
    playThunder,
    dispose,
  };
}
