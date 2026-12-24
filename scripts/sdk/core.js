/**
 * KidsLab platform SDK — always injected into built courseware.
 * Preferences, i18n, progress, and shared BGM stay local; analytics extends this object only when configured.
 */
(() => {
  'use strict';

  const w = window;
  const cool = w.cool || {};
  if (cool.sdkVersion) return;

  /* 触控延时优化：取消双击缩放的手势仲裁等待，点按即时响应。
     只收紧浏览器手势，不影响课件内 touch-action:none 的拖拽画布。 */
  try { document.documentElement.style.touchAction = 'manipulation'; } catch { /* noop */ }

  const configuredCourseId = '__COURSE_ID__';
  const pathParts = location.pathname.split('/').filter(Boolean);
  const pathTail = pathParts.at(-1) || '';
  const inferredCourseId = pathTail.includes('.') ? pathParts.at(-2) : pathTail;
  const courseId = configuredCourseId.startsWith('__') ? inferredCourseId : configuredCourseId;

  const injectedBgm = '__BGM_CONFIG__';
  const bgmConfig = injectedBgm && typeof injectedBgm === 'object' && injectedBgm.url ? injectedBgm : null;

  const storage = {
    get(key, fallback = null) {
      try {
        const value = localStorage.getItem(key);
        return value === null ? fallback : value;
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, value);
        return true;
      } catch {
        return false;
      }
    },
    remove(key) {
      try {
        localStorage.removeItem(key);
        return true;
      } catch {
        return false;
      }
    },
  };

  const listeners = new Set();
  const validLangs = new Set(['zh', 'en']);
  const validThemes = new Set(['light', 'dark']);
  const systemLang = (navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en';
  let systemTheme = 'light';
  try {
    systemTheme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    // Browsers without matchMedia use the light theme.
  }

  let lang = storage.get('kidslab.lang', systemLang);
  let theme = storage.get('kidslab.theme', systemTheme);
  if (!validLangs.has(lang)) lang = systemLang;
  if (!validThemes.has(theme)) theme = systemTheme;

  function applyDocument() {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.documentElement.dataset.theme = theme;
  }

  function notify(kind, value) {
    const change = { kind, value };
    for (const listener of [...listeners]) listener(change);
    w.dispatchEvent(new CustomEvent(`${kind}change`, { detail: { [kind]: value } }));
  }

  const preferences = {
    get lang() {
      return lang;
    },
    get theme() {
      return theme;
    },
    setLang(value) {
      if (!validLangs.has(value)) throw new RangeError(`Unsupported language: ${value}`);
      if (value === lang) return;
      lang = value;
      storage.set('kidslab.lang', value);
      applyDocument();
      notify('lang', value);
    },
    setTheme(value) {
      if (!validThemes.has(value)) throw new RangeError(`Unsupported theme: ${value}`);
      if (value === theme) return;
      theme = value;
      storage.set('kidslab.theme', value);
      applyDocument();
      notify('theme', value);
    },
    toggleLang() {
      this.setLang(lang === 'zh' ? 'en' : 'zh');
    },
    toggleTheme() {
      this.setTheme(theme === 'light' ? 'dark' : 'light');
    },
    subscribe(listener) {
      if (typeof listener !== 'function') throw new TypeError('Preference listener must be a function');
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };

  function bindI18n(messages, options = {}) {
    if (!messages || typeof messages !== 'object') throw new TypeError('Messages must be an object');
    const root = options.root || document;
    if (!root.querySelectorAll && !root.matches) throw new TypeError('i18n root must be a Document or Element');

    function t(key, ...args) {
      const value = messages[lang]?.[key] ?? messages.zh?.[key] ?? messages.en?.[key];
      if (typeof value === 'function') return value(...args);
      return value ?? key;
    }

    function render(kind = 'lang') {
      const nodes = [];
      if (root.matches?.('[data-t]')) nodes.push(root);
      if (root.querySelectorAll) nodes.push(...root.querySelectorAll('[data-t]'));
      for (const node of nodes) {
        const value = t(node.dataset.t);
        if (typeof value === 'string') node.textContent = value;
      }
      options.onChange?.({ kind, lang, theme, t });
    }

    const unsubscribe = preferences.subscribe(({ kind }) => {
      if (kind === 'lang') render('lang');
      else options.onChange?.({ kind, lang, theme, t });
    });
    render('init');

    return {
      t,
      render,
      destroy: unsubscribe,
    };
  }

  const progressKey = courseId ? `kidslab.progress.${courseId}` : '';
  function readProgress() {
    if (!progressKey) return null;
    try {
      const value = JSON.parse(storage.get(progressKey, 'null'));
      if (!value || !['played', 'completed'].includes(value.status)) return null;
      return value;
    } catch {
      return null;
    }
  }

  function writeProgress(status, stage) {
    if (!progressKey) return null;
    const current = readProgress() || {};
    const next = {
      status: current.status === 'completed' ? 'completed' : status,
      stage: stage || current.stage || '',
      updatedAt: Date.now(),
    };
    /* 同一 stage 再访也刷新 updatedAt，供主站「最近探索的」排序 */
    storage.set(progressKey, JSON.stringify(next));
    return next;
  }

  const progress = {
    get: readProgress,
    clear() {
      if (!progressKey) return false;
      return storage.remove(progressKey);
    },
  };

  /* ---------- Shared BGM Controller ---------- */
  const SOUND_MUTE_KEY = 'kidslab.sound.muted';
  function readMuted() {
    const v = storage.get(SOUND_MUTE_KEY, '0');
    return v === '1' || v === 'true';
  }

  function createSharedBgm(cfg) {
    let muted = readMuted();
    let unlocked = false;
    let audioEl = null;
    let rampRaf = 0;
    let btnEl = null;
    const targetVol = typeof cfg?.volume === 'number' ? Math.max(0.02, Math.min(0.4, cfg.volume)) : 0.17;

    function cancelRamp() {
      if (rampRaf) {
        try { cancelAnimationFrame(rampRaf); } catch { /* noop */ }
        rampRaf = 0;
      }
    }

    function fadeVolume(to, ms = 850) {
      if (!audioEl) return;
      cancelRamp();
      const from = Number.isFinite(audioEl.volume) ? audioEl.volume : 0;
      const start = performance.now();
      const step = (now) => {
        if (!audioEl) return;
        const p = ms <= 0 ? 1 : Math.min(1, (now - start) / ms);
        audioEl.volume = Math.max(0, Math.min(1, from + (to - from) * p));
        if (p < 1) rampRaf = requestAnimationFrame(step);
        else rampRaf = 0;
      };
      rampRaf = requestAnimationFrame(step);
    }

    function ensureAudio() {
      if (audioEl || !cfg?.url) return audioEl;
      try {
        const el = new Audio();
        el.loop = true;
        el.preload = 'none';
        el.volume = 0;
        el.src = cfg.url;
        audioEl = el;
      } catch {
        audioEl = null;
      }
      return audioEl;
    }

    function stopAudio() {
      cancelRamp();
      if (!audioEl) return;
      try {
        audioEl.pause();
        audioEl.volume = 0;
      } catch { /* noop */ }
    }

    function startAudio() {
      if (!cfg?.url || muted || document.hidden) return;
      const el = ensureAudio();
      if (!el) return;
      try {
        el.volume = 0;
        const p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (!muted && !document.hidden) fadeVolume(targetVol, 900);
            else stopAudio();
          }).catch((err) => {
            if (err && err.name === 'NotAllowedError') {
              unlocked = false;
              armUnlock();
            }
          });
        } else {
          fadeVolume(targetVol, 900);
        }
      } catch { /* audio is optional */ }
    }

    function onFirstGesture() {
      unlocked = true;
      disarmUnlock();
      if (!muted && !document.hidden) startAudio();
    }

    function armUnlock() {
      if (!cfg?.url) return;
      w.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
      w.addEventListener('keydown', onFirstGesture, { capture: true, passive: true });
      w.addEventListener('touchstart', onFirstGesture, { capture: true, passive: true });
    }

    function disarmUnlock() {
      w.removeEventListener('pointerdown', onFirstGesture, { capture: true });
      w.removeEventListener('keydown', onFirstGesture, { capture: true });
      w.removeEventListener('touchstart', onFirstGesture, { capture: true });
    }

    function styleButton() {
      if (!btnEl) return;
      const dark = theme === 'dark';
      const zh = lang === 'zh';
      const label = muted
        ? (zh ? '开启背景音乐' : 'Play background music')
        : (zh ? '关闭背景音乐' : 'Mute background music');
      btnEl.textContent = muted ? '♪' : '♫';
      btnEl.title = label;
      btnEl.setAttribute('aria-label', label);
      btnEl.setAttribute('aria-pressed', String(!muted));
      const hasStarmapBack = Boolean(document.querySelector('.kidslab-starmap-back'));
      btnEl.style.bottom = hasStarmapBack ? '64px' : '14px';
      btnEl.style.color = muted
        ? (dark ? 'rgba(226,232,240,.52)' : 'rgba(51,65,85,.52)')
        : (dark ? '#e2e8f0' : '#1e293b');
      btnEl.style.background = dark ? 'rgba(15,23,42,.74)' : 'rgba(255,255,255,.78)';
      btnEl.style.borderColor = dark ? 'rgba(148,163,184,.32)' : 'rgba(15,23,42,.16)';
    }

    function mountButton() {
      if (!cfg?.url || btnEl) return;
      if (document.getElementById('musicBtn') || document.getElementById('kidslabBgmBtn')) return;
      const btn = document.createElement('button');
      btn.id = 'kidslabBgmBtn';
      btn.type = 'button';
      btn.className = 'kidslab-bgm-toggle';
      btn.style.cssText = [
        'position:fixed',
        'right:14px',
        'bottom:14px',
        'z-index:2147482900',
        'width:36px',
        'height:36px',
        'padding:0',
        'display:flex',
        'align-items:center',
        'justify-content:center',
        'font-size:16px',
        'line-height:1',
        'border-radius:50%',
        'border:1px solid rgba(15,23,42,.16)',
        'box-shadow:0 3px 12px rgba(0,0,0,.18)',
        'backdrop-filter:blur(8px)',
        '-webkit-backdrop-filter:blur(8px)',
        'cursor:pointer',
        'transition:transform .16s ease,opacity .16s ease',
      ].join(';');
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        unlocked = true;
        disarmUnlock();
        api.toggle();
      });
      document.body.appendChild(btn);
      btnEl = btn;
      styleButton();
      // Re-check starmap back button after DOM settles
      setTimeout(styleButton, 0);
    }

    function setMuted(next) {
      const m = Boolean(next);
      muted = m;
      storage.set(SOUND_MUTE_KEY, m ? '1' : '0');
      styleButton();
      if (m) stopAudio();
      else if (unlocked && !document.hidden) startAudio();
    }

    if (cfg?.url) {
      armUnlock();
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopAudio();
        else if (unlocked && !muted) startAudio();
      });
      w.addEventListener('storage', (e) => {
        if (e.key !== SOUND_MUTE_KEY) return;
        const next = readMuted();
        if (next === muted) return;
        muted = next;
        styleButton();
        if (muted) stopAudio();
        else if (unlocked && !document.hidden) startAudio();
      });
      preferences.subscribe(styleButton);
      if (document.body) mountButton();
      else document.addEventListener('DOMContentLoaded', mountButton);
    }

    const api = {
      managed: Boolean(cfg?.url),
      theme: cfg?.theme || null,
      url: cfg?.url || null,
      isMuted: () => muted,
      setMuted,
      toggle: () => setMuted(!muted),
      play: () => {
        unlocked = true;
        disarmUnlock();
        if (muted) setMuted(false);
        else startAudio();
      },
      pause: stopAudio,
    };
    return api;
  }

  cool.sdkVersion = 2;
  cool.courseId = courseId;
  cool.storage = storage;
  cool.preferences = preferences;
  cool.bindI18n = bindI18n;
  cool.progress = progress;
  cool.bgm = createSharedBgm(bgmConfig);
  if (typeof cool.track !== 'function') cool.track = () => {};
  cool.stage = (name) => {
    if (typeof name !== 'string' || !name) return;
    writeProgress('played', name.slice(0, 48));
  };
  cool.complete = () => writeProgress('completed');
  w.cool = cool;
  applyDocument();
})();
