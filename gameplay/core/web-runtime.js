/**
 * gameplay/core/web-runtime.js — Standalone WebGL2 / Canvas2D & Procedural Audio Runtime
 * Molten Stars: 1600°C Iron Fireworks (Chroma Awards Season 2 Standalone Edition)
 *
 * Pure browser runtime with zero third-party platform SDKs, zero external network calls,
 * safe localStorage persistence (with in-memory fallback under restricted file:// sandboxes),
 * polyphonic 44.1kHz acoustic playback + Web Audio API real-time crucible thermal harmonics,
 * and automatic WebGL2 (#version 300 es) / WebGL1 / Direct-2D taint-safe 60 FPS presentation.
 */

(function () {
  var AIGCUtils = (window.AIGCUtils = window.AIGCUtils || {});

  AIGCUtils.Layout = {
    safeTop: 0,
    usableH: window.innerHeight || 844,
    w: window.innerWidth || 390,
    h: window.innerHeight || 844,
  };

  AIGCUtils._now = function () {
    return typeof performance !== "undefined" && performance.now
      ? performance.now()
      : Date.now();
  };

  // ─── Safe Local Storage (works across https://, localhost, and restricted file://) ───
  var _memStore = Object.create(null);

  var MoltenStorage = {
    setSync: function (key, data) {
      var serialized = typeof data === "string" ? data : JSON.stringify(data);
      _memStore[key] = serialized;
      try {
        if (typeof window.localStorage !== "undefined") {
          window.localStorage.setItem(key, serialized);
        }
      } catch (e) {}
    },
    getSync: function (key) {
      var raw = null;
      try {
        if (typeof window.localStorage !== "undefined") {
          raw = window.localStorage.getItem(key);
        }
      } catch (e) {}
      if (raw === null || raw === undefined) {
        raw = Object.prototype.hasOwnProperty.call(_memStore, key) ? _memStore[key] : null;
      }
      if (raw === null || raw === undefined) return undefined;
      try {
        return JSON.parse(raw);
      } catch (e) {
        return raw;
      }
    },
    removeSync: function (key) {
      delete _memStore[key];
      try {
        if (typeof window.localStorage !== "undefined") {
          window.localStorage.removeItem(key);
        }
      } catch (e) {}
    },
  };

  // ─── Offscreen Canvas & Local Asset Image Loader ───
  var MoltenRenderBridge = {
    createOffscreenCanvas: function (width, height) {
      var el = document.createElement("canvas");
      el.width = width || 512;
      el.height = height || 512;
      return el;
    },
    loadImage: function (options) {
      options = options || {};
      var onSuccess = options.onSuccess || function () {};
      var onFail = options.onFail || function () {};
      var img = new Image();
      img.decoding = "async";
      img.onload = function () {
        onSuccess(img);
      };
      img.onerror = function (err) {
        onFail(err);
      };
      img.src = options.src;
      return img;
    },
    setPreferredFramesPerSecond: function () {},
  };

  // ─── Polyphonic 44.1kHz Heritage Audio + Real-Time Web Audio Thermal Synthesizer ───
  var _bgmEl = null;
  var _bgmSrc = "";
  var _sfxPools = Object.create(null);
  var _audioCfg = {
    bgmEnabled: true,
    sfxEnabled: true,
    bgmVolume: 0.5,
    sfxVolume: 0.92,
  };

  var _webAudioCtx = null;
  var _thermalNodes = null;

  function safePlayMedia(mediaEl) {
    if (!mediaEl) return;
    try {
      var p = mediaEl.play();
      if (p && typeof p.catch === "function") {
        p.catch(function () {});
      }
    } catch (e) {}
  }

  function unlockWebAudio() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!_webAudioCtx) {
      try {
        _webAudioCtx = new Ctx();
      } catch (e) {
        return null;
      }
    }
    if (_webAudioCtx && _webAudioCtx.state === "suspended") {
      try {
        _webAudioCtx.resume().catch(function () {});
      } catch (e) {}
    }
    return _webAudioCtx;
  }

  function ensureThermalSynth() {
    var ctx = unlockWebAudio();
    if (!ctx) return null;
    if (_thermalNodes) return _thermalNodes;
    try {
      var osc = ctx.createOscillator();
      var subOsc = ctx.createOscillator();
      var gain = ctx.createGain();
      var filter = ctx.createBiquadFilter();

      osc.type = "triangle";
      osc.frequency.value = 112;
      subOsc.type = "sine";
      subOsc.frequency.value = 56;

      filter.type = "lowpass";
      filter.frequency.value = 340;
      filter.Q.value = 1.8;

      gain.gain.value = 0.0;

      osc.connect(filter);
      subOsc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      subOsc.start();

      _thermalNodes = { ctx: ctx, osc: osc, subOsc: subOsc, filter: filter, gain: gain };
      return _thermalNodes;
    } catch (e) {
      return null;
    }
  }

  function setChargeThermalTone(chargeRatio, isCharging) {
    if (!_audioCfg.sfxEnabled) {
      if (_thermalNodes) {
        try {
          _thermalNodes.gain.gain.setTargetAtTime(0.0, _thermalNodes.ctx.currentTime, 0.03);
        } catch (e) {}
      }
      return;
    }
    if (!isCharging && !_thermalNodes) return;
    var nodes = isCharging ? ensureThermalSynth() : _thermalNodes;
    if (!nodes) return;
    try {
      var now = nodes.ctx.currentTime;
      if (!isCharging) {
        nodes.gain.gain.setTargetAtTime(0.0, now, 0.04);
        return;
      }
      var c = Math.max(0, Math.min(1, chargeRatio || 0));
      var baseFreq = 86 + c * 108;
      nodes.osc.frequency.setTargetAtTime(baseFreq, now, 0.035);
      nodes.subOsc.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.035);
      nodes.filter.frequency.setTargetAtTime(240 + c * 620, now, 0.035);
      nodes.gain.gain.setTargetAtTime(0.016 + c * 0.034, now, 0.035);
    } catch (e) {}
  }

  function playSparkCrackleChime(panNorm, intensity) {
    if (!_audioCfg.sfxEnabled || !_webAudioCtx || _webAudioCtx.state !== "running") return;
    try {
      var ctx = _webAudioCtx;
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "sine";
      var f0 = 1950 + Math.random() * 1650;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f0 * 0.58, now + 0.055);

      var amp = Math.min(0.045, 0.018 * (intensity || 1));
      gain.gain.setValueAtTime(amp, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

      if (typeof ctx.createStereoPanner === "function") {
        var panner = ctx.createStereoPanner();
        panner.pan.value = Math.max(-0.85, Math.min(0.85, panNorm || 0));
        osc.connect(gain);
        gain.connect(panner);
        panner.connect(ctx.destination);
      } else {
        osc.connect(gain);
        gain.connect(ctx.destination);
      }
      osc.start(now);
      osc.stop(now + 0.065);
    } catch (e) {}
  }

  var MoltenAudio = {
    unlock: unlockWebAudio,
    setChargeThermalTone: setChargeThermalTone,
    playSparkCrackleChime: playSparkCrackleChime,
    playBgm: function (src) {
      if (!src && !_bgmEl) return;
      if (!_bgmEl) {
        _bgmEl = new Audio();
        _bgmEl.loop = true;
        _bgmEl.preload = "auto";
        _bgmEl.volume = _audioCfg.bgmVolume;
      }
      if (src && _bgmSrc !== src) {
        _bgmSrc = src;
        _bgmEl.src = src;
      }
      if (_audioCfg.bgmEnabled) {
        safePlayMedia(_bgmEl);
      }
    },
    pauseBgm: function () {
      if (_bgmEl) {
        try {
          _bgmEl.pause();
        } catch (e) {}
      }
    },
    resumeBgm: function () {
      if (_bgmEl && _audioCfg.bgmEnabled) {
        safePlayMedia(_bgmEl);
      }
    },
    stopBgm: function () {
      if (_bgmEl) {
        try {
          _bgmEl.pause();
          _bgmEl.currentTime = 0;
        } catch (e) {}
      }
    },
    playSfx: function (src) {
      if (!_audioCfg.sfxEnabled || !src) return;
      unlockWebAudio();
      var pool = _sfxPools[src];
      if (!pool) {
        pool = { voices: [], cursor: 0, maxVoices: 3 };
        _sfxPools[src] = pool;
      }
      var voice = null;
      for (var i = 0; i < pool.voices.length; i++) {
        if (pool.voices[i].paused || pool.voices[i].ended) {
          voice = pool.voices[i];
          break;
        }
      }
      if (!voice && pool.voices.length < pool.maxVoices) {
        voice = new Audio(src);
        voice.preload = "auto";
        pool.voices.push(voice);
      }
      if (!voice) {
        voice = pool.voices[pool.cursor % pool.voices.length];
        pool.cursor++;
      }
      voice.volume = _audioCfg.sfxVolume;
      try {
        voice.currentTime = 0;
      } catch (e) {}
      safePlayMedia(voice);
    },
    setBgmVolume: function (v) {
      _audioCfg.bgmVolume = v;
      if (_bgmEl) _bgmEl.volume = Math.max(0, Math.min(1, v));
    },
    setSfxVolume: function (v) {
      _audioCfg.sfxVolume = Math.max(0, Math.min(1, v));
    },
    setBgmEnabled: function (enabled) {
      _audioCfg.bgmEnabled = Boolean(enabled);
      if (_audioCfg.bgmEnabled) this.resumeBgm();
      else this.pauseBgm();
    },
    setSfxEnabled: function (enabled) {
      _audioCfg.sfxEnabled = Boolean(enabled);
      if (!_audioCfg.sfxEnabled) setChargeThermalTone(0, false);
    },
  };

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        MoltenAudio.pauseBgm();
        setChargeThermalTone(0, false);
      } else if (
        window.IronFlower &&
        window.IronFlower.app &&
        !window.IronFlower.app.profile.muted &&
        window.IronFlower.app.modal !== "PAUSE"
      ) {
        MoltenAudio.resumeBgm();
      }
    });
  }

  window.MoltenPlatform = {
    Storage: MoltenStorage,
    Render: MoltenRenderBridge,
    Audio: MoltenAudio,
  };

  // Compatibility aliases without any external SDK coupling
  window.KwaiStorage = MoltenStorage;
  window.KwaiRender = MoltenRenderBridge;
  window.KwaiMedia = { Audio: MoltenAudio };

  // ─── Responsive Full-Viewport Sizing & 60 FPS Main Frame Loop ───
  function startStandaloneLoop() {
    var canvas = window.canvas || document.getElementById("game");
    if (!canvas) return;
    window.canvas = canvas;

    var gl = null;
    var glAttrs = {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: "high-performance",
    };
    try {
      gl = canvas.getContext("webgl2", glAttrs);
    } catch (e) {}
    if (!gl) {
      try {
        gl = canvas.getContext("webgl", glAttrs) || canvas.getContext("experimental-webgl", glAttrs);
      } catch (e) {}
    }
    window.__moltenGL = gl;

    var lastW = 0;
    var lastH = 0;
    var lastDpr = 0;

    function syncViewport() {
      var cssW = Math.max(320, Math.floor(window.innerWidth || 390));
      var cssH = Math.max(320, Math.floor(window.innerHeight || 844));
      var dpr = Math.min(window.devicePixelRatio || 1, 2.0);

      if (cssW === lastW && cssH === lastH && dpr === lastDpr) return;
      lastW = cssW;
      lastH = cssH;
      lastDpr = dpr;

      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      if (gl) {
        gl.viewport(0, 0, canvas.width, canvas.height);
      }

      AIGCUtils.Layout.w = cssW;
      AIGCUtils.Layout.h = cssH;
      AIGCUtils.Layout.safeTop = 0;
      AIGCUtils.Layout.usableH = cssH;
    }

    syncViewport();
    window.addEventListener("resize", syncViewport);
    window.addEventListener("orientationchange", syncViewport);

    function frame() {
      syncViewport();
      var renderer = window.IronFlower && window.IronFlower.renderer;
      if (renderer && typeof renderer.renderFrame === "function") {
        renderer.renderFrame(gl);
      } else if (gl) {
        gl.clearColor(0.02, 0.035, 0.09, 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startStandaloneLoop);
  } else {
    setTimeout(startStandaloneLoop, 0);
  }
})();
