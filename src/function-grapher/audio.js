const BGM_URL = new URL('../../assets/audio/bgm/silicon-pulse.ogg', import.meta.url);
const BGM_LEVEL = 0.18;
const MASTER_LEVEL = 0.74;

export function createAudio(storageKey = 'kidslab.function-grapher') {
  const store = {
    get(key, fallback) {
      try {
        const value = localStorage.getItem(`${storageKey}.${key}`);
        return value === null ? fallback : value === '1';
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try { localStorage.setItem(`${storageKey}.${key}`, value ? '1' : '0'); } catch { /* private mode */ }
    },
  };

  let ctx = null;
  let master = null;
  let musicGain = null;
  let sfxGain = null;
  let compressor = null;
  let bgmBuffer = null;
  let bgmSource = null;
  let loading = null;
  let unlocked = false;
  let musicOn = store.get('music', true);
  let sfxOn = store.get('sfx', true);

  function ensureContext() {
    if (ctx) return true;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return false;
    try {
      ctx = new Ctor();
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.knee.value = 18;
      compressor.ratio.value = 3.5;
      compressor.attack.value = 0.008;
      compressor.release.value = 0.22;
      compressor.connect(ctx.destination);

      master = ctx.createGain();
      master.gain.value = MASTER_LEVEL;
      master.connect(compressor);

      musicGain = ctx.createGain();
      musicGain.gain.value = 0.0001;
      musicGain.connect(master);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = sfxOn ? 0.9 : 0.0001;
      sfxGain.connect(master);
      return true;
    } catch {
      ctx = null;
      return false;
    }
  }

  function loadBgm() {
    if (!ctx) return Promise.resolve(false);
    if (loading) return loading;
    loading = fetch(BGM_URL)
      .then((response) => {
        if (!response.ok) throw new Error('bgm missing');
        return response.arrayBuffer();
      })
      .then((buffer) => ctx.decodeAudioData(buffer))
      .then((decoded) => {
        bgmBuffer = decoded;
        return true;
      })
      .catch(() => false);
    return loading;
  }

  function ramp(node, value, seconds = 0.18) {
    if (!ctx || !node) return;
    const now = ctx.currentTime;
    node.gain.cancelScheduledValues(now);
    node.gain.setValueAtTime(Math.max(0.0001, node.gain.value), now);
    node.gain.exponentialRampToValueAtTime(Math.max(0.0001, value), now + seconds);
  }

  function startBgm() {
    if (!ctx || !bgmBuffer || bgmSource || !musicOn || !unlocked) return;
    const source = ctx.createBufferSource();
    source.buffer = bgmBuffer;
    source.loop = true;
    source.connect(musicGain);
    source.start(ctx.currentTime + 0.03);
    bgmSource = source;
    ramp(musicGain, BGM_LEVEL, 1.2);
  }

  async function unlock() {
    if (!ensureContext()) return false;
    unlocked = true;
    try {
      if (ctx.state === 'suspended') await ctx.resume();
    } catch {
      return false;
    }
    const loaded = await loadBgm();
    if (loaded) startBgm();
    return true;
  }

  function readyForSfx() {
    return Boolean(ctx && unlocked && sfxOn && ctx.state === 'running');
  }

  function tone({ type = 'sine', from, to = from, at, duration, level }) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, from), at);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), at + duration);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(level, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(gain).connect(sfxGain);
    osc.start(at);
    osc.stop(at + duration + 0.02);
  }

  function click() {
    if (!readyForSfx()) return;
    const now = ctx.currentTime;
    tone({ type: 'triangle', from: 640, to: 460, at: now, duration: 0.05, level: 0.04 });
  }

  let lastTune = 0;
  // Turning a knob: a soft glint whose pitch follows the slider position (throttled, never per pointermove burst).
  function tune(level = 0.5) {
    if (!readyForSfx()) return;
    const now = ctx.currentTime;
    if (now - lastTune < 0.07) return;
    lastTune = now;
    const f = 420 + Math.max(0, Math.min(1, level)) * 520;
    tone({ type: 'sine', from: f, to: f * 1.04, at: now, duration: 0.06, level: 0.03 });
  }

  function family() {
    if (!readyForSfx()) return;
    const now = ctx.currentTime;
    tone({ type: 'triangle', from: 300, to: 620, at: now, duration: 0.18, level: 0.05 });
    tone({ type: 'sine', from: 450, to: 930, at: now + 0.05, duration: 0.16, level: 0.03 });
  }

  // Locking a ghost track: a hollow two-note shimmer; releasing it slides down.
  function ghost(on = true) {
    if (!readyForSfx()) return;
    const now = ctx.currentTime;
    const notes = on ? [392, 587] : [587, 392];
    notes.forEach((f, i) => tone({ type: 'sine', from: f, to: f * 1.005, at: now + i * 0.08, duration: 0.3, level: 0.045 }));
    if (on) tone({ type: 'triangle', from: 1174, to: 1174, at: now + 0.08, duration: 0.2, level: 0.012 });
  }

  // The probe bead passes a key point: zeros ping low and wooden, crests/vertices ring high and glassy.
  function landmark(kind = 'zero') {
    if (!readyForSfx()) return;
    const now = ctx.currentTime;
    if (kind === 'vertex') {
      tone({ type: 'sine', from: 1046, to: 1046, at: now, duration: 0.22, level: 0.05 });
      tone({ type: 'sine', from: 1568, to: 1568, at: now + 0.02, duration: 0.14, level: 0.02 });
    } else if (kind === 'yint') {
      tone({ type: 'triangle', from: 784, to: 740, at: now, duration: 0.16, level: 0.045 });
    } else {
      tone({ type: 'triangle', from: 523, to: 494, at: now, duration: 0.14, level: 0.05 });
    }
  }

  function glide(on = true) {
    if (!readyForSfx()) return;
    const now = ctx.currentTime;
    tone({ type: 'sine', from: on ? 392 : 587, to: on ? 587 : 392, at: now, duration: 0.18, level: 0.045 });
  }

  function record() {
    if (!readyForSfx()) return;
    const now = ctx.currentTime;
    tone({ type: 'sine', from: 660, to: 880, at: now, duration: 0.12, level: 0.06 });
    tone({ type: 'sine', from: 880, to: 1180, at: now + 0.08, duration: 0.16, level: 0.05 });
  }

  function nope() {
    if (!readyForSfx()) return;
    const now = ctx.currentTime;
    tone({ type: 'square', from: 180, to: 150, at: now, duration: 0.12, level: 0.03 });
  }

  // Notebook loop closed: a bright major chord that blooms upward.
  function cheer() {
    if (!readyForSfx()) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      tone({ type: 'sine', from: f, to: f, at: now + i * 0.07, duration: 0.7 - i * 0.08, level: 0.05 });
      tone({ type: 'triangle', from: f * 2, to: f * 2, at: now + i * 0.07, duration: 0.25, level: 0.012 });
    });
  }

  function setMusic(value) {
    musicOn = Boolean(value);
    store.set('music', musicOn);
    if (!ctx) return;
    if (musicOn) {
      startBgm();
      ramp(musicGain, BGM_LEVEL, 0.6);
    } else {
      ramp(musicGain, 0.0001, 0.28);
    }
  }

  function setSfx(value) {
    sfxOn = Boolean(value);
    store.set('sfx', sfxOn);
    if (sfxGain) ramp(sfxGain, sfxOn ? 0.9 : 0.0001, 0.12);
  }

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden && ctx.state === 'running') {
      ctx.suspend().catch(() => {});
    } else if (!document.hidden && unlocked && (musicOn || sfxOn)) {
      ctx.resume().then(startBgm).catch(() => {});
    }
  });

  return {
    unlock,
    click,
    tune,
    family,
    ghost,
    landmark,
    glide,
    record,
    nope,
    cheer,
    setMusic,
    setSfx,
    get musicOn() { return musicOn; },
    get sfxOn() { return sfxOn; },
  };
}
