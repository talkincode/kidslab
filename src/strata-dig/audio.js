/**
 * Procedural Web Audio synthesizer for Strata Dig Team.
 * Muted by default; zero external audio assets.
 */

export function createAudioEngine() {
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

  function setEnabled(next) {
    enabled = Boolean(next);
    if (enabled) ensureContext();
  }

  function isEnabled() {
    return enabled;
  }

  function playDig(layerIndex = 0) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;

    // Short filtered noise burst for earth/rock crunch
    const duration = 0.14;
    const buffer = audio.createBuffer(1, Math.floor(audio.sampleRate * duration), audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.35));
    }
    const noise = audio.createBufferSource();
    noise.buffer = buffer;

    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520 - layerIndex * 65, now);
    filter.Q.setValueAtTime(1.8, now);

    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    noise.start(now);

    // Subtle discovery tap
    const osc = audio.createOscillator();
    const og = audio.createGain();
    osc.type = 'triangle';
    const baseFreq = 260 + layerIndex * 48;
    osc.frequency.setValueAtTime(baseFreq, now + 0.04);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.16);
    og.gain.setValueAtTime(0.08, now + 0.04);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(og);
    og.connect(audio.destination);
    osc.start(now + 0.04);
    osc.stop(now + 0.24);
  }

  function playFossilChime() {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(0.07, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.28);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.3);
    });
  }

  function playFaultSlide(aligned) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;
    if (aligned) {
      const chord = [392.0, 493.88, 587.33, 783.99];
      chord.forEach((freq, idx) => {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.05);
        gain.gain.setValueAtTime(0.08, now + idx * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.42);
        osc.connect(gain);
        gain.connect(audio.destination);
        osc.start(now + idx * 0.05);
        osc.stop(now + idx * 0.05 + 0.45);
      });
      return;
    }
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(86, now + 0.07);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  function playVerify(success) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;
    const seq = success ? [440, 554.37, 659.25, 880] : [260, 220];
    seq.forEach((freq, idx) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = success ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.08, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.25);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.27);
    });
  }

  return {
    setEnabled,
    isEnabled,
    playDig,
    playFossilChime,
    playFaultSlide,
    playVerify,
  };
}
