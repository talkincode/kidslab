const BGM_URL = new URL('../../assets/audio/bgm/cosmic-voyage.ogg', import.meta.url);
const BGM_LEVEL = 0.14;
const MASTER_LEVEL = 0.72;

// Sound set for the orrery: soft clicks, a "whoosh" when the camera flies to a planet,
// a pitch-tuned tick for the time slider, notebook chime and a completion arpeggio.
export function createAudio(storageKey = 'kidslab.solar-explorer') {
  const store = {
    get(key, fallback) {
      try {
        const value = localStorage.getItem(storageKey + '.' + key);
        return value === null ? fallback : value === '1';
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try { localStorage.setItem(storageKey + '.' + key, value ? '1' : '0'); } catch { /* private mode */ }
    },
  };
  let ctx = null;
  let master = null;
  let musicGain = null;
  let sfxGain = null;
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
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.ratio.value = 3.5;
      comp.connect(ctx.destination);
      master = ctx.createGain();
      master.gain.value = MASTER_LEVEL;
      master.connect(comp);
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
      .then((r) => { if (!r.ok) throw new Error('bgm missing'); return r.arrayBuffer(); })
      .then((buf) => ctx.decodeAudioData(buf))
      .then((decoded) => { bgmBuffer = decoded; return true; })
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
    ramp(musicGain, BGM_LEVEL, 1.4);
  }
  async function unlock() {
    if (!ensureContext()) return false;
    unlocked = true;
    try { if (ctx.state === 'suspended') await ctx.resume(); } catch { return false; }
    if (await loadBgm()) startBgm();
    return true;
  }
  const ready = () => Boolean(ctx && unlocked && sfxOn && ctx.state === 'running');
  function tone({ type = 'sine', from, to = from, at, duration, level }) {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(30, from), at);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), at + duration);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(level, at + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      osc.connect(gain).connect(sfxGain);
      osc.start(at);
      osc.stop(at + duration + 0.02);
    } catch { /* audio is optional */ }
  }
  function click() {
    if (!ready()) return;
    tone({ type: 'triangle', from: 640, to: 470, at: ctx.currentTime, duration: 0.05, level: 0.04 });
  }
  function whoosh() {
    if (!ready()) return;
    const now = ctx.currentTime;
    tone({ type: 'sine', from: 220, to: 660, at: now, duration: 0.55, level: 0.035 });
    tone({ type: 'triangle', from: 880, to: 1320, at: now + 0.35, duration: 0.3, level: 0.025 });
  }
  let lastTune = 0;
  function tune(level = 0.5) {
    if (!ready()) return;
    const now = ctx.currentTime;
    if (now - lastTune < 0.07) return;
    lastTune = now;
    const f = 380 + Math.max(0, Math.min(1, level)) * 560;
    tone({ type: 'sine', from: f, to: f * 1.05, at: now, duration: 0.08, level: 0.035 });
  }
  function record() {
    if (!ready()) return;
    const now = ctx.currentTime;
    tone({ type: 'sine', from: 660, to: 880, at: now, duration: 0.12, level: 0.055 });
    tone({ type: 'sine', from: 990, to: 1320, at: now + 0.09, duration: 0.18, level: 0.045 });
  }
  function cheer() {
    if (!ready()) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      tone({ type: 'sine', from: f, to: f, at: now + i * 0.08, duration: 0.7 - i * 0.08, level: 0.05 });
      tone({ type: 'triangle', from: f * 2, to: f * 2, at: now + i * 0.08, duration: 0.25, level: 0.012 });
    });
  }
  function setMusic(value) {
    musicOn = Boolean(value);
    store.set('music', musicOn);
    if (!ctx) return;
    if (musicOn) { startBgm(); ramp(musicGain, BGM_LEVEL, 0.6); } else ramp(musicGain, 0.0001, 0.28);
  }
  function setSfx(value) {
    sfxOn = Boolean(value);
    store.set('sfx', sfxOn);
    if (sfxGain) ramp(sfxGain, sfxOn ? 0.9 : 0.0001, 0.12);
  }
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden && ctx.state === 'running') ctx.suspend().catch(() => {});
    else if (!document.hidden && unlocked && (musicOn || sfxOn)) ctx.resume().then(startBgm).catch(() => {});
  });
  return {
    unlock, click, whoosh, tune, record, cheer, setMusic, setSfx,
    get musicOn() { return musicOn; },
    get sfxOn() { return sfxOn; },
  };
}
