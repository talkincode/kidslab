const BGM_URL = new URL('../../assets/audio/bgm/silicon-pulse.ogg', import.meta.url);
const BGM_LEVEL = 0.16;
const MASTER_LEVEL = 0.74;

// Semantic sound set for the CPU lab: clock tick per phase, packet send/land, ALU zap,
// screen beep, halt chime, error buzz, notebook and completion.
export function createAudio(storageKey = 'kidslab.cpu-lab') {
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
      comp.knee.value = 18;
      comp.ratio.value = 3.5;
      comp.attack.value = 0.008;
      comp.release.value = 0.22;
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
      gain.gain.exponentialRampToValueAtTime(level, at + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      osc.connect(gain).connect(sfxGain);
      osc.start(at);
      osc.stop(at + duration + 0.02);
    } catch { /* audio is optional */ }
  }

  let lastTick = 0;
  function guard(min = 0.05) {
    if (!ready()) return null;
    const now = ctx.currentTime;
    if (now - lastTick < min) return null;
    lastTick = now;
    return now;
  }

  function click() {
    if (!ready()) return;
    tone({ type: 'triangle', from: 640, to: 460, at: ctx.currentTime, duration: 0.05, level: 0.04 });
  }
  // clock tick: one per micro-step, pitch tells the phase (fetch low, decode mid, execute high)
  const PHASE_F = { fetch: 523.25, decode: 659.25, execute: 783.99 };
  function tick(phase = 'fetch') {
    const now = guard(0.04);
    if (now === null) return;
    const f = PHASE_F[phase] ?? 600;
    tone({ type: 'square', from: 2400, to: 1800, at: now, duration: 0.018, level: 0.012 });
    tone({ type: 'triangle', from: f, to: f * 1.01, at: now + 0.01, duration: 0.09, level: 0.035 });
  }
  function land() {
    if (!ready()) return;
    const now = ctx.currentTime;
    tone({ type: 'sine', from: 1046.5, to: 1174.7, at: now, duration: 0.07, level: 0.025 });
  }
  function alu() {
    if (!ready()) return;
    const now = ctx.currentTime;
    tone({ type: 'sawtooth', from: 220, to: 880, at: now, duration: 0.14, level: 0.022 });
    tone({ type: 'sine', from: 1318.5, to: 1318.5, at: now + 0.1, duration: 0.16, level: 0.035 });
  }
  function screen() {
    if (!ready()) return;
    const now = ctx.currentTime;
    tone({ type: 'square', from: 988, to: 988, at: now, duration: 0.07, level: 0.02 });
    tone({ type: 'square', from: 1319, to: 1319, at: now + 0.08, duration: 0.09, level: 0.02 });
  }
  function jump() {
    if (!ready()) return;
    const now = ctx.currentTime;
    tone({ type: 'triangle', from: 880, to: 440, at: now, duration: 0.16, level: 0.045 });
  }
  function halt() {
    if (!ready()) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((f, i) => tone({ type: 'sine', from: f, to: f, at: now + i * 0.08, duration: 0.4, level: 0.045 }));
  }
  function program() {
    if (!ready()) return;
    const now = ctx.currentTime;
    tone({ type: 'triangle', from: 300, to: 620, at: now, duration: 0.18, level: 0.05 });
    tone({ type: 'sine', from: 450, to: 930, at: now + 0.05, duration: 0.16, level: 0.03 });
  }
  let lastTune = 0;
  function tune(level = 0.5) {
    if (!ready()) return;
    const now = ctx.currentTime;
    if (now - lastTune < 0.07) return;
    lastTune = now;
    const f = 420 + Math.max(0, Math.min(1, level)) * 520;
    tone({ type: 'sine', from: f, to: f * 1.04, at: now, duration: 0.06, level: 0.03 });
  }
  function pick() {
    if (!ready()) return;
    tone({ type: 'sine', from: 880, to: 1320, at: ctx.currentTime, duration: 0.08, level: 0.035 });
  }
  function record() {
    if (!ready()) return;
    const now = ctx.currentTime;
    tone({ type: 'sine', from: 660, to: 880, at: now, duration: 0.12, level: 0.06 });
    tone({ type: 'sine', from: 880, to: 1180, at: now + 0.08, duration: 0.16, level: 0.05 });
  }
  function nope() {
    if (!ready()) return;
    tone({ type: 'square', from: 180, to: 150, at: ctx.currentTime, duration: 0.12, level: 0.03 });
  }
  function cheer() {
    if (!ready()) return;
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
    unlock, click, tick, land, alu, screen, jump, halt, program, tune, pick, record, nope, cheer, setMusic, setSfx,
    get musicOn() { return musicOn; },
    get sfxOn() { return sfxOn; },
  };
}
