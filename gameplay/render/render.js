/**
 * gameplay/render/render.js — Molten Stars: 1600°C Iron Fireworks
 * Standalone WebGL2 (#version 300 es) / WebGL1 / Taint-Safe Direct-2D Renderer
 *
 * Features:
 * 1. Seamless 16:9 Desktop Widescreen (with flanked Heritage Lore & Live Metallurgy Wings)
 *    and 9:16 Mobile Portrait layout — raytraced 3-arch bridge locked 1:1 to river reflections.
 * 2. 2200K -> 1600K -> 1250K -> 900K blackbody cooling iron-flower canopies + 2nd-order carbon-star fractal splits.
 * 3. Real-time sine-sheared canal reflections, 3 hollow arch water highlights, 4-zone architectural bounce lighting,
 *    and sizzling river-surface quench ripples.
 * 4. 3D Kongming & Gilded Dragon-Boat Palace Lanterns on +-24 deg forced damped pendulums +
 *    5-node Verlet flexible crimson-gold silk tassels + 24K spinning gold-foil shards.
 * 5. Four-stage 15-Night atmospheric progression (Dusk Indigo -> Deep Midnight -> Moonlit Mist -> Lantern Dawn).
 */

(function () {
  var IronFlower = (window.IronFlower = window.IronFlower || {});
  var DESIGN_W = 390;
  var DESIGN_H = 710;
  var BG_DESIGN_Y = -117;
  var BG_DESIGN_H = 845;
  var WATERLINE_Y = 410;
  var FONT_SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  var FONT_SERIF = '"Palatino Linotype", "Book Antiqua", Palatino, "Hoefler Text", Georgia, serif';

  var GLOW_PALETTE = {
    whiteGold: { core: "#FFFDF4", mid: "#FEF08A", deep: "rgba(250, 204, 21, 0.38)", outer: "rgba(180, 83, 9, 0)", rgb: [255, 249, 195] },
    gold: { core: "#FEF08A", mid: "#F59E0B", deep: "rgba(217, 119, 6, 0.36)", outer: "rgba(180, 83, 9, 0)", rgb: [251, 191, 36] },
    amber: { core: "#FDE68A", mid: "#EA580C", deep: "rgba(194, 65, 12, 0.35)", outer: "rgba(154, 52, 18, 0)", rgb: [249, 115, 22] },
    crimson: { core: "#FDBA74", mid: "#DC2626", deep: "rgba(185, 28, 28, 0.34)", outer: "rgba(127, 29, 29, 0)", rgb: [239, 68, 68] },
    ember900: { core: "#FCA5A5", mid: "#991B1B", deep: "rgba(127, 29, 29, 0.32)", outer: "rgba(69, 10, 10, 0)", rgb: [185, 28, 28] },
    emerald: { core: "#A7F3D0", mid: "#10B981", deep: "rgba(5, 150, 105, 0.32)", outer: "rgba(4, 120, 87, 0)", rgb: [52, 211, 153] },
    cyan: { core: "#BAE6FD", mid: "#0EA5E9", deep: "rgba(2, 132, 199, 0.32)", outer: "rgba(3, 105, 161, 0)", rgb: [56, 189, 248] },
    rose: { core: "#FECDD3", mid: "#E11D48", deep: "rgba(190, 18, 60, 0.34)", outer: "rgba(159, 18, 57, 0)", rgb: [244, 63, 94] },
  };

  var RIVER_WAVE_BANDS = [
    { v: 0.06, w: 0.32, h: 2.6 },
    { v: 0.13, w: 0.38, h: 3.0 },
    { v: 0.21, w: 0.44, h: 3.4 },
    { v: 0.3, w: 0.5, h: 3.8 },
    { v: 0.39, w: 0.56, h: 4.2 },
    { v: 0.49, w: 0.62, h: 4.6 },
    { v: 0.6, w: 0.68, h: 5.2 },
    { v: 0.71, w: 0.74, h: 5.6 },
    { v: 0.83, w: 0.78, h: 6.0 },
    { v: 0.93, w: 0.72, h: 5.4 },
  ];

  var NIGHT_ATMOS_ANCHORS = [
    { lv: 1, name: "Phase I · Dusk Indigo", skyTop: [14, 28, 72, 0.18], horizon: [132, 54, 26, 0.16], waterTint: [36, 74, 146, 0.12], mistRgb: [146, 182, 238], mistAlpha: 0.12 },
    { lv: 5, name: "Phase II · Deep Midnight", skyTop: [3, 8, 28, 0.22], horizon: [24, 44, 96, 0.14], waterTint: [16, 38, 92, 0.14], mistRgb: [118, 160, 228], mistAlpha: 0.15 },
    { lv: 10, name: "Phase III · Moonlit Mist", skyTop: [18, 46, 88, 0.22], horizon: [88, 138, 192, 0.22], waterTint: [76, 136, 196, 0.18], mistRgb: [196, 226, 252], mistAlpha: 0.24 },
    { lv: 15, name: "Phase IV · Lantern Dawn", skyTop: [46, 24, 78, 0.25], horizon: [234, 102, 44, 0.3], waterTint: [245, 146, 38, 0.22], mistRgb: [254, 212, 142], mistAlpha: 0.22 },
  ];

  function lerpNum(a, b, t) {
    return a + (b - a) * t;
  }

  function clampVal(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function evalNightAtmosphere(levelId) {
    var lv = clampVal(Number(levelId) || 1, 1, 15);
    var a0 = NIGHT_ATMOS_ANCHORS[0];
    var a1 = NIGHT_ATMOS_ANCHORS[NIGHT_ATMOS_ANCHORS.length - 1];
    for (var i = 0; i < NIGHT_ATMOS_ANCHORS.length - 1; i++) {
      if (lv >= NIGHT_ATMOS_ANCHORS[i].lv && lv <= NIGHT_ATMOS_ANCHORS[i + 1].lv) {
        a0 = NIGHT_ATMOS_ANCHORS[i];
        a1 = NIGHT_ATMOS_ANCHORS[i + 1];
        break;
      }
    }
    var span = Math.max(1, a1.lv - a0.lv);
    var u = clampVal((lv - a0.lv) / span, 0, 1);
    return {
      phaseLabel: u < 0.5 ? a0.name : a1.name,
      skyTop: [
        Math.round(lerpNum(a0.skyTop[0], a1.skyTop[0], u)),
        Math.round(lerpNum(a0.skyTop[1], a1.skyTop[1], u)),
        Math.round(lerpNum(a0.skyTop[2], a1.skyTop[2], u)),
        lerpNum(a0.skyTop[3], a1.skyTop[3], u),
      ],
      horizon: [
        Math.round(lerpNum(a0.horizon[0], a1.horizon[0], u)),
        Math.round(lerpNum(a0.horizon[1], a1.horizon[1], u)),
        Math.round(lerpNum(a0.horizon[2], a1.horizon[2], u)),
        lerpNum(a0.horizon[3], a1.horizon[3], u),
      ],
      waterTint: [
        Math.round(lerpNum(a0.waterTint[0], a1.waterTint[0], u)),
        Math.round(lerpNum(a0.waterTint[1], a1.waterTint[1], u)),
        Math.round(lerpNum(a0.waterTint[2], a1.waterTint[2], u)),
        lerpNum(a0.waterTint[3], a1.waterTint[3], u),
      ],
      mistRgb: [
        Math.round(lerpNum(a0.mistRgb[0], a1.mistRgb[0], u)),
        Math.round(lerpNum(a0.mistRgb[1], a1.mistRgb[1], u)),
        Math.round(lerpNum(a0.mistRgb[2], a1.mistRgb[2], u)),
      ],
      mistAlpha: lerpNum(a0.mistAlpha, a1.mistAlpha, u),
    };
  }

  function nowMs() {
    if (window.AIGCUtils && typeof window.AIGCUtils._now === "function") {
      return window.AIGCUtils._now();
    }
    return Date.now();
  }

  function sampleSphere3D(idx, total, phaseJitter) {
    var invN = 1 / Math.max(1, total);
    var rawZ = (idx + 0.5) * invN * 2 - 1 + (Math.random() - 0.5) * (1.75 * invN);
    var uz = clampVal(rawZ, -0.985, 0.985);
    var rProj = Math.sqrt(Math.max(0.015, 1 - uz * uz));
    var theta = idx * 2.39996323 + (phaseJitter || 0) + (Math.random() - 0.5) * 0.34;
    return {
      dx: Math.cos(theta) * rProj,
      dy: Math.sin(theta) * rProj,
      dz: uz,
      rProj: rProj,
      theta: theta,
    };
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function chamferOctagonPath(ctx, x, y, w, h, cut) {
    var c = Math.min(cut, w * 0.32, h * 0.38);
    ctx.beginPath();
    ctx.moveTo(x + c, y);
    ctx.lineTo(x + w - c, y);
    ctx.lineTo(x + w, y + c);
    ctx.lineTo(x + w, y + h - c);
    ctx.lineTo(x + w - c, y + h);
    ctx.lineTo(x + c, y + h);
    ctx.lineTo(x, y + h - c);
    ctx.lineTo(x, y + c);
    ctx.closePath();
  }

  function fillRoundRect(ctx, x, y, w, h, r, fillStyle) {
    roundRectPath(ctx, x, y, w, h, r);
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }

  function strokeRoundRect(ctx, x, y, w, h, r, strokeStyle, lineWidth) {
    roundRectPath(ctx, x, y, w, h, r);
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth || 1.5;
    ctx.stroke();
  }

  function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    var words = String(text || "").split(/\s+/);
    var line = "";
    var lineIdx = 0;
    var cap = maxLines || 6;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, y + lineIdx * lineHeight, maxWidth);
        line = words[i];
        lineIdx++;
        if (lineIdx >= cap - 1) {
          var rest = words.slice(i).join(" ");
          ctx.fillText(rest, x, y + lineIdx * lineHeight, maxWidth);
          return lineIdx + 1;
        }
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, x, y + lineIdx * lineHeight, maxWidth);
      lineIdx++;
    }
    return lineIdx;
  }

  function createLocalCanvas(w, h) {
    if (window.MoltenPlatform && window.MoltenPlatform.Render) {
      return window.MoltenPlatform.Render.createOffscreenCanvas(w, h);
    }
    var c = document.createElement("canvas");
    c.width = w || 64;
    c.height = h || 64;
    return c;
  }

  function evalIronCoolingKey(sp, lifeRatio) {
    if (sp.customPalette) return lifeRatio < 0.16 ? "ember900" : sp.glowKey;
    if (lifeRatio > 0.78) return "whiteGold";
    if (lifeRatio > 0.46) return "gold";
    if (lifeRatio > 0.24) return "amber";
    if (lifeRatio > 0.11) return "crimson";
    return "ember900";
  }

  var renderer = {
    images: {
      bg: null,
      furnace: null,
      strikerAtlas: null,
      dragonStriker: null,
      icons: null,
      lanterns: null,
    },
    glowSprites: {},
    bokehEmberSprite: null,
    heatSmokeSprite: null,
    canalMistSprite: null,
    offCanvas: null,
    offCtx: null,
    useDirect2D: false,
    glResources: null,
    lastFrameMs: 0,
    fpsSmooth: 60,

    view: {
      cssW: 390,
      cssH: 844,
      dpr: 1,
      renderDpr: 1,
      safeTop: 0,
      scale: 1,
      offsetX: 0,
      offsetY: 105,
      isWidescreen: false,
    },

    hitZones: [],
    moltenGlobs: [],
    sparks: [],
    heatClouds: [],
    shockwaves: [],
    skyFlashes: [],
    envLights: [],
    waterQuenchRipples: [],
    riverQuenchSparks: [],
    moltenFilaments: [],
    strikeSplashes: [],
    targetHitRings: [],
    goldFoilShards: [],
    canalMistBands: [],
    flyingPackets: [],
    floatingTexts: [],

    farRiverEmbers: [],
    midThermalEmbers: [],
    fgBokehEmbers: [],

    shakeAmp: 0,
    shakeAngle: 0,
    shakePhase: 0,
    shakeX: 0,
    shakeY: 0,

    seamlessBannerText: "",
    seamlessBannerAccent: "#FDE047",
    seamlessBannerTimer: 0,
    seamlessBannerMax: 2.8,
    hudPulse: 0,

    toastMsg: "",
    toastTimer: 0,
    homeDemoTimer: 0.22,
    homeDemoSeq: 0,
    perfTier: 1,
    perfLowFrames: 0,
    perfHighFrames: 0,
    _gradCache: {},

    init: function () {
      var self = this;
      this.bakeOffscreenSprites();

      for (var i = 0; i < 40; i++) {
        this.farRiverEmbers.push({
          rx: ((i * 41 + 13) % 100) / 100,
          ry: 0.08 + ((i * 61 + 17) % 72) / 100,
          r: 0.9 + (i % 3) * 0.42,
          vy: -(9 + (i % 4) * 3.8),
          vxDrift: ((i % 3) - 1) * 4.2,
          sway: i * 0.92,
          glowKey: i % 3 === 0 ? "gold" : "amber",
        });
      }

      var midKeys = ["gold", "amber", "crimson", "whiteGold"];
      for (var m = 0; m < 34; m++) {
        this.midThermalEmbers.push({
          rx: 0.04 + ((m * 37 + 9) % 92) / 100,
          ry: 0.14 + ((m * 53 + 21) % 78) / 100,
          r: 1.5 + (m % 3) * 0.65,
          vy: -(22 + (m % 5) * 7.2),
          swirl: m * 1.18,
          glowKey: midKeys[m % midKeys.length],
          alphaBase: 0.36 + (m % 4) * 0.11,
        });
      }

      for (var b = 0; b < 18; b++) {
        this.fgBokehEmbers.push({
          rx: ((b * 59 + 19) % 100) / 100,
          ry: ((b * 71 + 29) % 100) / 100,
          r: 5.8 + (b % 4) * 1.85,
          vy: -(34 + (b % 4) * 8.5),
          sway: b * 1.35,
          alpha: 0.085 + (b % 3) * 0.038,
        });
      }

      for (var cm = 0; cm < 7; cm++) {
        this.canalMistBands.push({
          x: ((cm * 74) % 440) - 25,
          y: 374 + (cm % 4) * 23,
          rx: 88 + (cm % 3) * 26,
          ry: 15 + (cm % 3) * 4.5,
          vx: (cm % 2 === 0 ? 1 : -1) * (6.5 + (cm % 3) * 2.4),
          phase: cm * 1.17,
          weight: 0.72 + (cm % 3) * 0.16,
        });
      }

      var loader = (window.MoltenPlatform && window.MoltenPlatform.Render) || window.KwaiRender;
      if (loader && typeof loader.loadImage === "function") {
        var assetMap = [
          ["bg", "res/Image/river-bridge-bg.png"],
          ["furnace", "res/Image/furnace-base.png"],
          ["strikerAtlas", "res/Image/striker-action-atlas.png"],
          ["dragonStriker", "res/Image/dragon-bellows-striker.png"],
          ["icons", "res/Image/prop-icons-atlas.png"],
          ["lanterns", "res/Image/lantern-targets-atlas.png"],
        ];
        for (var a = 0; a < assetMap.length; a++) {
          (function (slot, src) {
            loader.loadImage({
              src: src,
              onSuccess: function (img) {
                self.images[slot] = img;
              },
            });
          })(assetMap[a][0], assetMap[a][1]);
        }
      }

      var app = IronFlower.app;
      if (app) {
        app.initPlatformCapabilities();

        app.onLaunchMoltenGlob = function (cfg) {
          self.spawnMoltenGlob(cfg);
        };
        app.onForgeStrikeBurst = function (ev) {
          self.spawnForgeStrikeBurst(ev);
        };
        app.onTargetHitSpectacle = function (ev) {
          self.spawnTargetHitSpectacle(ev);
        };
        app.onSpawnBountyPacket = function (cfg) {
          self.flyingPackets.push({
            x0: cfg.x0,
            y0: cfg.y0,
            x1: 64,
            y1: 576,
            t: 0,
            dur: 0.68,
            big: Boolean(cfg.big),
            amount: cfg.amount || 10,
          });
        };
        app.onFloatingText = function (ev) {
          var curT = app.elapsedTime || 0;
          if (self.lastFloatTime && curT - self.lastFloatTime < 0.34 && !ev.force) return;
          self.lastFloatTime = curT;
          if (self.floatingTexts.length >= 2) self.floatingTexts.shift();
          var ny = Math.max(92, ev.y);
          for (var fk = 0; fk < self.floatingTexts.length; fk++) {
            if (Math.abs(ny - self.floatingTexts[fk].y) < 25) {
              ny = Math.min(350, self.floatingTexts[fk].y + 26);
            }
          }
          self.floatingTexts.push({
            x: ev.x,
            y: ny,
            text: ev.text,
            color: ev.color || "#FDE047",
            big: Boolean(ev.big),
            life: 1.05,
            maxLife: 1.05,
            vy: -24,
          });
        };
        app.onSeamlessBanner = function (info) {
          self.seamlessBannerText = (info && info.title) || "";
          self.seamlessBannerAccent = (info && info.accent) || "#FDE047";
          self.seamlessBannerTimer = 2.8;
          self.seamlessBannerMax = 2.8;
          self.hudPulse = 1.0;
        };
        app.onToast = function (msg) {
          self.toastMsg = msg;
          self.toastTimer = 2.3;
        };
        app.onCameraShake = function (amp, angleRad) {
          self.shakeAmp = Math.min(3.0, Math.max(self.shakeAmp, amp || 1.2));
          if (angleRad !== undefined) self.shakeAngle = angleRad;
        };

        this.bloomMoltenGlob({
          techId: "weeping_willow",
          tx: 132,
          ty: 134,
          charge: 1.0,
          radiusScale: 0.96,
          ambientOnly: true,
        });
        this.bloomMoltenGlob({
          techId: "pear_canopy",
          tx: 258,
          ty: 124,
          charge: 0.95,
          radiusScale: 0.92,
          ambientOnly: true,
        });
      }
    },

    bakeOffscreenSprites: function () {
      for (var k in GLOW_PALETTE) {
        if (!Object.prototype.hasOwnProperty.call(GLOW_PALETTE, k)) continue;
        var pal = GLOW_PALETTE[k];
        var c = createLocalCanvas(64, 64);
        var gctx = c.getContext("2d");
        if (!gctx) continue;
        var grad = gctx.createRadialGradient(32, 32, 1.0, 32, 32, 31);
        grad.addColorStop(0.0, pal.core);
        grad.addColorStop(0.18, pal.mid);
        grad.addColorStop(0.48, pal.deep);
        grad.addColorStop(1.0, pal.outer);
        gctx.fillStyle = grad;
        gctx.fillRect(0, 0, 64, 64);
        this.glowSprites[k] = c;
      }

      var bc = createLocalCanvas(64, 64);
      var bctx = bc.getContext("2d");
      if (bctx) {
        var bgrad = bctx.createRadialGradient(32, 32, 2.0, 32, 32, 30);
        bgrad.addColorStop(0.0, "rgba(254, 240, 138, 0.92)");
        bgrad.addColorStop(0.42, "rgba(245, 158, 11, 0.58)");
        bgrad.addColorStop(0.76, "rgba(217, 119, 6, 0.22)");
        bgrad.addColorStop(1.0, "rgba(180, 83, 9, 0)");
        bctx.fillStyle = bgrad;
        bctx.fillRect(0, 0, 64, 64);
        this.bokehEmberSprite = bc;
      }

      var sc = createLocalCanvas(64, 64);
      var sctx = sc.getContext("2d");
      if (sctx) {
        var lobes = [
          [30, 31, 25, 0.36],
          [38, 27, 20, 0.28],
          [24, 36, 20, 0.26],
        ];
        for (var lb = 0; lb < lobes.length; lb++) {
          var lx = lobes[lb][0];
          var ly = lobes[lb][1];
          var lr = lobes[lb][2];
          var la = lobes[lb][3];
          var sgrad = sctx.createRadialGradient(lx, ly, 1.2, lx, ly, lr);
          sgrad.addColorStop(0.0, "rgba(180, 125, 92, " + la + ")");
          sgrad.addColorStop(0.55, "rgba(110, 74, 68, " + (la * 0.48).toFixed(3) + ")");
          sgrad.addColorStop(1.0, "rgba(42, 28, 38, 0)");
          sctx.fillStyle = sgrad;
          sctx.fillRect(0, 0, 64, 64);
        }
        this.heatSmokeSprite = sc;
      }

      var mc = createLocalCanvas(128, 64);
      var mctx = mc.getContext("2d");
      if (mctx) {
        mctx.save();
        mctx.scale(2.0, 1.0);
        var mgrad = mctx.createRadialGradient(32, 32, 2.0, 32, 32, 31);
        mgrad.addColorStop(0.0, "rgba(255, 255, 255, 0.75)");
        mgrad.addColorStop(0.45, "rgba(255, 255, 255, 0.36)");
        mgrad.addColorStop(0.78, "rgba(255, 255, 255, 0.10)");
        mgrad.addColorStop(1.0, "rgba(255, 255, 255, 0)");
        mctx.fillStyle = mgrad;
        mctx.fillRect(0, 0, 64, 64);
        mctx.restore();
        this.canalMistSprite = mc;
      }
    },

    drawGlowDot: function (ctx, key, x, y, radius, alpha) {
      var sp = this.glowSprites[key] || this.glowSprites.gold;
      if (!sp || alpha <= 0.008) return;
      ctx.globalAlpha = alpha > 1 ? 1 : alpha;
      var d = radius * 2;
      ctx.drawImage(sp, x - radius, y - radius, d, d);
    },

    drawStretchedGlow: function (ctx, key, x, y, rx, ry, alpha, rotRad) {
      var sp = this.glowSprites[key] || this.glowSprites.gold;
      if (!sp || alpha <= 0.012 || rx <= 0.5 || ry <= 0.5) return;
      ctx.globalAlpha = alpha > 1 ? 1 : alpha;
      if (!rotRad) {
        ctx.drawImage(sp, x - rx, y - ry, rx * 2, ry * 2);
        return;
      }
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotRad);
      ctx.drawImage(sp, -rx, -ry, rx * 2, ry * 2);
      ctx.restore();
    },

    drawPropIcon: function (ctx, cellIndex, dx, dy, size) {
      var img = this.images.icons;
      if (!img) {
        fillRoundRect(ctx, dx, dy, size, size, size * 0.25, "rgba(245, 158, 11, 0.45)");
        return;
      }
      var col = cellIndex % 4;
      var row = Math.floor(cellIndex / 4);
      var cw = (img.width || 1024) / 4;
      var ch = (img.height || 512) / 2;
      var pad = cw * 0.04;
      ctx.drawImage(img, col * cw + pad, row * ch + pad, cw - pad * 2, ch - pad * 2, dx, dy, size, size);
    },

    drawLanternTargetSprite: function (ctx, isRiver, isJackpot, dx, dy, size) {
      var img = this.images.lanterns;
      if (!img || !img.width || !img.height) {
        this.drawPropIcon(ctx, 4, dx, dy, size);
        return;
      }
      var cols = Math.max(2, Math.round(img.width / img.height));
      var col;
      if (cols >= 4) {
        col = !isRiver ? (isJackpot ? 1 : 0) : isJackpot ? 3 : 2;
      } else {
        col = !isRiver ? 0 : isJackpot && cols >= 3 ? 2 : 1;
      }
      var cell = Math.floor(img.height);
      var pad = 2;
      ctx.drawImage(img, col * cell + pad, pad, cell - pad * 2, cell - pad * 2, dx, dy, size, size);
    },

    spawnForgeStrikeBurst: function (ev) {
      var ang = ev.angle || 0;
      var ux = Math.sin(ang);
      var uy = -Math.cos(ang);
      var nx = Math.cos(ang);
      var ny = Math.sin(ang);
      var c = ev.charge || 0.75;
      var count = ev.fury ? 24 : 18;

      for (var i = 0; i < count; i++) {
        if (this.strikeSplashes.length >= 140) this.strikeSplashes.shift();
        var side = i % 2 === 0 ? -1 : 1;
        var fan = ang + side * (0.24 + Math.random() * 0.92);
        var spd = (128 + Math.random() * 165) * (0.82 + 0.36 * c);
        var sx0 = ev.x + nx * side * (4 + Math.random() * 9) + ux * 3;
        var sy0 = ev.y + ny * side * (4 + Math.random() * 9) + uy * 3;
        this.strikeSplashes.push({
          x: sx0,
          y: sy0,
          prevX: sx0,
          prevY: sy0,
          vx: Math.sin(fan) * spd,
          vy: -Math.cos(fan) * spd,
          gravity: 320,
          drag: 0.92,
          life: 0.24 + Math.random() * 0.2,
          maxLife: 0.44,
          size: 3.6 + Math.random() * 2.4,
          glowKey: i % 3 === 0 ? "whiteGold" : i % 3 === 1 ? "gold" : "amber",
        });
      }

      var filCount = ev.fury ? 11 : 8;
      for (var f = 0; f < filCount; f++) {
        if (this.moltenFilaments.length >= 36) this.moltenFilaments.shift();
        var fSide = f % 2 === 0 ? -1 : 1;
        var fAng = ang + (f / Math.max(1, filCount - 1) - 0.5) * 1.38 + (Math.random() - 0.5) * 0.14;
        var reach = (34 + Math.random() * 44) * (0.8 + 0.38 * c);
        this.moltenFilaments.push({
          x0: ev.x + nx * fSide * (2 + Math.random() * 5),
          y0: ev.y + ny * fSide * (2 + Math.random() * 5),
          dirX: Math.sin(fAng),
          dirY: -Math.cos(fAng),
          bendX: nx * fSide * (10 + Math.random() * 14),
          bendY: 12 + Math.random() * 14,
          reach: reach,
          width: 1.5 + Math.random() * 1.2,
          whiteHot: c >= 0.72 || Boolean(ev.fury),
          life: 0.19 + Math.random() * 0.1,
          maxLife: 0.28,
        });
      }
    },

    spawnTargetHitSpectacle: function (ev) {
      while (this.targetHitRings.length >= 10) this.targetHitRings.shift();
      var isJack = Boolean(ev.jackpot);
      this.targetHitRings.push({
        x: ev.x,
        y: ev.y,
        isRiver: ev.kind === "RIVER",
        jackpot: isJack,
        r0: 8,
        r1: isJack ? 88 : 68,
        innerR1: isJack ? 54 : 42,
        life: 0.5,
        maxLife: 0.5,
      });
      var foilN = isJack ? 24 : 16;
      for (var i = 0; i < foilN; i++) {
        if (this.goldFoilShards.length >= 160) this.goldFoilShards.shift();
        var ang = (i / foilN) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        var spd = (58 + Math.random() * 96) * (isJack ? 1.18 : 1.0);
        this.goldFoilShards.push({
          x: ev.x + Math.cos(ang) * 5,
          y: ev.y + Math.sin(ang) * 5,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (18 + Math.random() * 24),
          gravity: 112 + Math.random() * 34,
          drag: 0.938,
          w: (isJack ? 4.8 : 4.0) + Math.random() * 2.2,
          h: (isJack ? 3.2 : 2.6) + Math.random() * 1.5,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 11.5,
          flip: Math.random() * Math.PI * 2,
          vFlip: 9.0 + Math.random() * 10.0,
          crimsonBack: isJack && i % 3 === 0,
          life: 0.72 + Math.random() * 0.36,
          maxLife: 1.05,
        });
      }
      if (ev.kind === "RIVER") {
        this.spawnRiverQuenchSplash(ev.x, ev.y + 6, "gold", true);
      }
    },

    spawnWaterQuenchRipple: function (rx, ry, maxRadius, glowKey) {
      if (this.waterQuenchRipples.length >= 44) this.waterQuenchRipples.shift();
      this.waterQuenchRipples.push({
        x: clampVal(rx, 22, 368),
        y: clampVal(ry, WATERLINE_Y + 2, 544),
        r0: 3.0,
        r1: maxRadius || 18 + Math.random() * 18,
        glowKey: glowKey || "gold",
        life: 0.56 + Math.random() * 0.24,
        maxLife: 0.78,
      });
    },

    spawnRiverQuenchSplash: function (rx, ry, glowKey, heavy) {
      var cx = clampVal(rx, 22, 368);
      var cy = clampVal(ry, WATERLINE_Y + 4, 542);
      this.spawnWaterQuenchRipple(cx, cy, heavy ? 38 : 16 + Math.random() * 16, glowKey || "gold");
      var splashN = heavy ? 6 : 3 + (Math.random() < 0.45 ? 1 : 0);
      for (var s = 0; s < splashN; s++) {
        if (this.riverQuenchSparks.length >= 130) this.riverQuenchSparks.shift();
        var spreadA = (Math.random() - 0.5) * 1.45;
        var spd = (42 + Math.random() * 54) * (heavy ? 1.25 : 1.0);
        this.riverQuenchSparks.push({
          x: cx + (Math.random() - 0.5) * 4,
          y: cy,
          waterY: cy,
          prevX: cx,
          prevY: cy,
          vx: Math.sin(spreadA) * spd,
          vy: -Math.cos(spreadA) * spd,
          gravity: 235,
          life: 0.24 + Math.random() * 0.16,
          maxLife: 0.38,
          size: 2.6 + Math.random() * 1.6,
          glowKey: s === 0 ? "whiteGold" : glowKey || "amber",
        });
      }
    },

    spawnMoltenGlob: function (cfg) {
      var techId = cfg.techId || "iron_shower";
      var dur =
        techId === "fire_dragon"
          ? 0.74
          : techId === "iron_shower"
            ? 0.34 + Math.random() * 0.09
            : 0.5 + Math.random() * 0.11;
      var cx = cfg.ctrlX !== undefined ? cfg.ctrlX : (cfg.x0 + cfg.tx) * 0.5;
      var cy = cfg.ctrlY !== undefined ? cfg.ctrlY : Math.min(cfg.y0 - 80, (cfg.y0 + cfg.ty) * 0.5 - 30);

      this.moltenGlobs.push({
        techId: techId,
        x0: cfg.x0,
        y0: cfg.y0,
        ctrlX: cx,
        ctrlY: cy,
        tx: cfg.tx,
        ty: cfg.ty,
        x: cfg.x0,
        y: cfg.y0,
        prevX: cfg.x0,
        prevY: cfg.y0,
        t: 0,
        dur: dur,
        charge: cfg.charge !== undefined ? cfg.charge : 0.75,
        fury: Boolean(cfg.fury),
        radiusScale: cfg.radiusScale || 1.0,
        ambientOnly: Boolean(cfg.ambientOnly),
        trail: [[cfg.x0, cfg.y0]],
        dragonSpine: [],
        dragonAura: [],
        hitMap: {},
      });
    },

    pushSpark: function (sp) {
      var maxSparks = this.perfTier === 0 ? 280 : 480;
      if (sp.age === undefined) sp.age = 0;
      if (this.sparks.length >= maxSparks) {
        var idx = this._sparkReplaceCursor || 0;
        this._sparkReplaceCursor = (idx + 1) % maxSparks;
        this.sparks[idx] = sp;
        return;
      }
      this.sparks.push(sp);
    },

    pushEnvLight: function (bx, by, glowKey, techId) {
      var peak =
        techId === "fire_dragon"
          ? 1.05
          : techId === "weeping_willow"
            ? 0.86
            : techId === "iron_shower"
              ? 0.3
              : 0.74;
      var dur =
        techId === "fire_dragon"
          ? 1.32
          : techId === "weeping_willow"
            ? 1.24
            : techId === "iron_shower"
              ? 0.48
              : 0.96;
      var safeKey = GLOW_PALETTE[glowKey] ? glowKey : "gold";

      if (this.envLights.length >= 6) {
        var weakestIdx = 0;
        var weakestVal = Infinity;
        for (var i = 0; i < this.envLights.length; i++) {
          var cur = this.envLights[i];
          var score = cur.peak * (cur.life / cur.maxLife);
          if (score < weakestVal) {
            weakestVal = score;
            weakestIdx = i;
          }
        }
        this.envLights.splice(weakestIdx, 1);
      }

      this.envLights.push({
        x: bx,
        y: by,
        glowKey: safeKey,
        peak: peak,
        life: dur,
        maxLife: dur,
      });
    },

    evalEnvLightEnvelope: function (lt) {
      var u = 1 - lt.life / lt.maxLife;
      if (u < 0 || u >= 1) return 0;
      var curve = u < 0.06 ? u / 0.06 : Math.pow(1 - (u - 0.06) / 0.94, 1.48);
      return lt.peak * curve;
    },

    triggerCarbonStarSplit: function (sp) {
      var count = sp.splitCount || 6;
      var basePhase = Math.random() * Math.PI * 2;
      for (var i = 0; i < count; i++) {
        var ang = basePhase + (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.48;
        var v = 38 + Math.random() * 58;
        this.pushSpark({
          x: sp.x,
          y: sp.y,
          prevX: sp.x,
          prevY: sp.y,
          vx: sp.vx * 0.32 + Math.cos(ang) * v,
          vy: sp.vy * 0.3 + Math.sin(ang) * v - 10,
          gravity: 162 + Math.random() * 26,
          drag: 0.942,
          life: 0.48 + Math.random() * 0.28,
          maxLife: 0.74,
          size: 4.8 + Math.random() * 1.6,
          glowKey: sp.splitKey || "gold",
          customPalette: Boolean(sp.customPalette),
          strobe: true,
          starSpike: i % 2 === 0,
          willow: true,
          trail: [[sp.x, sp.y]],
          maxTrail: 6,
          canQuench: true,
        });
      }
    },

    bloomMoltenGlob: function (glob) {
      var bx = glob.tx;
      var by = glob.ty;
      var rs = glob.radiusScale || 1.0;
      var id = glob.techId;
      var envKey = id === "copper_pavilion" ? "emerald" : id === "fire_dragon" ? "amber" : "gold";

      this.pushEnvLight(bx, by, envKey, id);

      if (this.skyFlashes.length >= 3) this.skyFlashes.shift();
      this.skyFlashes.push({
        x: bx,
        y: by,
        r: (id === "fire_dragon" ? 120 : id === "iron_shower" ? 46 : 92) * rs,
        glowKey: envKey,
        life: id === "fire_dragon" ? 0.26 : 0.17,
        maxLife: id === "fire_dragon" ? 0.26 : 0.17,
      });

      this.shockwaves.push({
        x: bx,
        y: by,
        r0: 6,
        r1: (id === "fire_dragon" ? 128 : id === "iron_shower" ? 38 : 82) * rs,
        color: id === "copper_pavilion" ? "#6EE7B7" : "#FDE047",
        life: 0.28,
        maxLife: 0.28,
      });

      if (id !== "iron_shower") {
        for (var hc = 0; hc < 2; hc++) {
          if (this.heatClouds.length >= 24) this.heatClouds.shift();
          var hAng = hc * Math.PI + Math.random() * 1.4;
          this.heatClouds.push({
            x: bx + Math.cos(hAng) * 16 * rs,
            y: by + Math.sin(hAng) * 9 * rs,
            vx: Math.cos(hAng) * 8 + 4,
            vy: -9,
            r0: 22 * rs,
            r1: 58 * rs,
            aspect: 1.85 + Math.random() * 0.35,
            rot: (Math.random() - 0.5) * 0.4,
            glowKey: envKey,
            life: 1.15,
            maxLife: 1.15,
          });
        }
      }

      var phaseSeed = Math.random() * Math.PI * 2;

      if (id === "iron_shower") {
        var n1 = glob.fury ? 22 : 16;
        for (var i = 0; i < n1; i++) {
          var d1 = sampleSphere3D(i, n1, phaseSeed);
          var spd1 = (64 + Math.random() * 108) * rs;
          this.pushSpark({
            x: bx,
            y: by,
            prevX: bx,
            prevY: by,
            vx: d1.dx * spd1,
            vy: d1.dy * spd1 - 14,
            gravity: 165 + Math.random() * 35,
            drag: 0.942 + Math.random() * 0.02,
            life: 0.52 + Math.random() * 0.28,
            maxLife: 0.8,
            size: (glob.fury ? 6.2 : 5.4) * (0.86 + 0.24 * Math.max(0, d1.dz)),
            glowKey: "gold",
            strobe: i % 2 === 0,
            trail: [[bx, by]],
            maxTrail: 6 + (i % 3),
            willow: true,
            canQuench: true,
          });
        }
      } else if (id === "pear_canopy") {
        for (var q = 0; q < 18; q++) {
          var dq = sampleSphere3D(q, 18, phaseSeed + 0.8);
          var spdq = (24 + Math.random() * 56) * rs;
          this.pushSpark({
            x: bx,
            y: by,
            prevX: bx,
            prevY: by,
            vx: dq.dx * spdq,
            vy: dq.dy * spdq - 8,
            gravity: 115,
            drag: 0.945,
            life: 0.62 + Math.random() * 0.24,
            maxLife: 0.86,
            size: 5.8 + Math.random() * 1.4,
            glowKey: "whiteGold",
            strobe: true,
            trail: [[bx, by]],
            maxTrail: 5,
          });
        }

        for (var p = 0; p < 50; p++) {
          var dp = sampleSphere3D(p, 50, phaseSeed);
          var spdp = (108 + Math.random() * 94) * rs;
          this.pushSpark({
            x: bx,
            y: by,
            prevX: bx,
            prevY: by,
            vx: dp.dx * spdp,
            vy: dp.dy * spdp - 18,
            gravity: 172 + Math.random() * 30,
            drag: 0.953 + Math.random() * 0.014,
            life: 1.22 + Math.random() * 0.42,
            maxLife: 1.62,
            size: 6.5 + 1.8 * Math.max(0, dp.dz),
            glowKey: "gold",
            strobe: p % 2 === 0,
            starSpike: p % 4 === 0,
            trail: [[bx, by]],
            maxTrail: 11 + (p % 4),
            willow: true,
            canQuench: true,
            splitTimer: p % 2 === 0 ? 0.26 + Math.random() * 0.18 : 0,
            splitCount: 6,
          });
        }
      } else if (id === "weeping_willow") {
        for (var wc = 0; wc < 16; wc++) {
          var dwc = sampleSphere3D(wc, 16, phaseSeed + 1.2);
          var vc = (28 + Math.random() * 52) * rs;
          this.pushSpark({
            x: bx,
            y: by,
            prevX: bx,
            prevY: by,
            vx: dwc.dx * vc,
            vy: dwc.dy * vc - 14,
            gravity: 185,
            drag: 0.958,
            life: 1.24 + Math.random() * 0.3,
            maxLife: 1.54,
            size: 6.0,
            glowKey: "gold",
            strobe: true,
            trail: [[bx, by]],
            maxTrail: 13,
            willow: true,
            canQuench: true,
          });
        }

        for (var w = 0; w < 56; w++) {
          var dw = sampleSphere3D(w, 56, phaseSeed);
          var spdw = (96 + Math.random() * 98) * rs;
          this.pushSpark({
            x: bx,
            y: by,
            prevX: bx,
            prevY: by,
            vx: dw.dx * spdw,
            vy: dw.dy * spdw - (22 + Math.random() * 18),
            gravity: 228 + Math.random() * 40,
            drag: 0.962 + Math.random() * 0.011,
            life: 1.72 + Math.random() * 0.52,
            maxLife: 2.24,
            size: 6.8 + 1.6 * Math.max(0, dw.dz),
            glowKey: "gold",
            strobe: true,
            trail: [[bx, by]],
            maxTrail: 20,
            willow: true,
            shedDust: w % 2 === 0,
            canQuench: true,
            splitTimer: w % 3 === 0 ? 0.34 + Math.random() * 0.2 : 0,
            splitCount: 5,
          });
        }
      } else if (id === "copper_pavilion") {
        this.pushEnvLight(clampVal(bx + 42, 34, 356), by + 10, "gold", "pear_canopy");
        var copperKeys = ["gold", "emerald", "cyan", "rose"];
        for (var r = 0; r < 50; r++) {
          var dr = sampleSphere3D(r, 50, phaseSeed);
          var vr = (102 + Math.random() * 88) * rs;
          var cKey = copperKeys[r % copperKeys.length];
          this.pushSpark({
            x: bx,
            y: by,
            prevX: bx,
            prevY: by,
            vx: dr.dx * vr,
            vy: dr.dy * vr - 18,
            gravity: 184 + Math.random() * 32,
            drag: 0.958 + Math.random() * 0.012,
            life: 1.44 + Math.random() * 0.4,
            maxLife: 1.82,
            size: 6.6 + 1.4 * Math.max(0, dr.dz),
            glowKey: cKey,
            customPalette: cKey !== "gold",
            strobe: true,
            starSpike: r % 3 === 0,
            trail: [[bx, by]],
            maxTrail: 15,
            willow: true,
            canQuench: true,
            splitTimer: r % 3 === 0 ? 0.28 + Math.random() * 0.16 : 0,
            splitCount: 5,
            splitKey: cKey,
          });
        }
      } else if (id === "fire_dragon") {
        this.pushEnvLight(clampVal(bx - 56, 36, 354), by + 14, "crimson", "pear_canopy");
        this.shockwaves.push({
          x: bx,
          y: by,
          r0: 14,
          r1: 158 * rs,
          color: "#F59E0B",
          life: 0.44,
          maxLife: 0.44,
        });

        for (var d = 0; d < 58; d++) {
          var dd = sampleSphere3D(d, 58, phaseSeed);
          var spdd = (108 + Math.random() * 106) * rs;
          this.pushSpark({
            x: bx,
            y: by,
            prevX: bx,
            prevY: by,
            vx: dd.dx * spdd,
            vy: dd.dy * spdd - (24 + Math.random() * 18),
            gravity: 192 + Math.random() * 36,
            drag: 0.961 + Math.random() * 0.011,
            life: 1.56 + Math.random() * 0.44,
            maxLife: 2.0,
            size: 7.4 + 1.8 * Math.max(0, dd.dz),
            glowKey: d % 4 === 0 ? "rose" : "gold",
            customPalette: d % 4 === 0,
            strobe: true,
            trail: [[bx, by]],
            maxTrail: 16,
            willow: true,
            shedDust: d % 2 === 0,
            canQuench: true,
            splitTimer: d % 5 === 0 ? 0.34 : 0,
            splitCount: 3,
            splitKey: "gold",
          });
        }
      }

      if (!glob.ambientOnly && IronFlower.app) {
        IronFlower.app.onMoltenGlobBloomed(id, bx, by, glob.charge);
      } else if (glob.ambientOnly && IronFlower.app && IronFlower.app.applyBlastToPrayerTargets) {
        IronFlower.app.applyBlastToPrayerTargets(bx, by, id, IronFlower.app.homeTargets);
      }
    },

    registerHit: function (id, x, y, w, h, payload) {
      this.hitZones.push({ id: id, x: x, y: y, w: w, h: h, payload: payload });
    },

    registerScreenHit: function (id, sx, sy, sw, sh, payload) {
      var v = this.view;
      var invS = 1 / Math.max(0.01, v.scale);
      this.hitZones.push({
        id: id,
        x: (sx - v.offsetX) * invS,
        y: (sy - v.offsetY) * invS,
        w: sw * invS,
        h: sh * invS,
        payload: payload,
      });
    },

    screenToDesign: function (sx, sy) {
      var v = this.view;
      return {
        x: (sx - v.offsetX) / v.scale,
        y: (sy - v.offsetY) / v.scale,
      };
    },

    updateLayout: function (mainCanvas) {
      var layout = (window.AIGCUtils && window.AIGCUtils.Layout) || {};
      var dpr = Math.min(window.devicePixelRatio || 1, 2.0);
      var cssW = layout.w || window.innerWidth || 390;
      var cssH = layout.h || window.innerHeight || 844;
      var safeTop = layout.safeTop || 0;

      var isWidescreen = cssW / Math.max(1, cssH) >= 0.82;
      var scale, offsetX, offsetY;

      if (isWidescreen) {
        var spanWidescreen = 818;
        scale = Math.min((cssW * 0.52) / DESIGN_W, cssH / spanWidescreen);
        offsetX = (cssW - DESIGN_W * scale) * 0.5;
        offsetY = 106 * scale + (cssH - spanWidescreen * scale) * 0.5;
      } else {
        var minSpanH = 762;
        scale = Math.min(cssW / DESIGN_W, (cssH - safeTop) / minSpanH);
        offsetX = (cssW - DESIGN_W * scale) * 0.5;
        var extraH = Math.max(0, cssH - safeTop - 716 * scale);
        offsetY = safeTop + Math.min(117 * scale, Math.max(46 * scale, extraH * 0.82));
      }

      this.view.cssW = cssW;
      this.view.cssH = cssH;
      this.view.dpr = dpr;
      this.view.safeTop = safeTop;
      this.view.scale = scale;
      this.view.offsetX = offsetX;
      this.view.offsetY = offsetY;
      this.view.isWidescreen = isWidescreen;

      var maxRenderDpr = this.perfTier === 0 ? 1.35 : 1.75;
      var renderDpr = Math.min(dpr, maxRenderDpr);
      this.view.renderDpr = renderDpr;
      var targetW = Math.max(2, Math.round(cssW * renderDpr));
      var targetH = Math.max(2, Math.round(cssH * renderDpr));

      if (!this.offCanvas) {
        this.offCanvas = window.fallbackCanvas2D || createLocalCanvas(targetW, targetH);
        this.offCtx = this.offCanvas.getContext("2d");
      }
      if (this.offCanvas && (this.offCanvas.width !== targetW || this.offCanvas.height !== targetH)) {
        this.offCanvas.width = targetW;
        this.offCanvas.height = targetH;
      }
    },

    stepEffects: function (dt) {
      if (this.toastTimer > 0) this.toastTimer = Math.max(0, this.toastTimer - dt);
      if (this.seamlessBannerTimer > 0) this.seamlessBannerTimer = Math.max(0, this.seamlessBannerTimer - dt);
      if (this.hudPulse > 0) this.hudPulse = Math.max(0, this.hudPulse - dt * 1.6);

      var app = IronFlower.app;
      var frozen = app && app.modal === "PAUSE";
      if (frozen) return;

      if (app && app.scene === "HOME" && !app.modal) {
        this.homeDemoTimer -= dt;
        if (this.homeDemoTimer <= 0) {
          this.homeDemoTimer = 0.85;
          this.homeDemoSeq++;
          var demoTechs = ["weeping_willow", "pear_canopy", "copper_pavilion", "fire_dragon"];
          var pick = demoTechs[this.homeDemoSeq % demoTechs.length];
          var homePivotY = 516;
          var sweet = app.getStrikeSweetSpot(104, app.aimAngle, homePivotY);
          app.strikeOffset = 8.5;
          app.strikeVel = -165;
          app.strikeFlash = 0.9;
          this.spawnForgeStrikeBurst({
            x: sweet.x,
            y: sweet.y,
            pivotX: app.forgePivotX,
            pivotY: homePivotY,
            angle: app.aimAngle,
            charge: 0.95,
            fury: false,
            strikeCounter: this.homeDemoSeq,
          });
          var txs = [98, 256, 182, 294];
          var tys = [142, 128, 124, 138];
          var tx = clampVal(txs[this.homeDemoSeq % 4] + (Math.random() - 0.5) * 28, 60, 330);
          var ty = tys[this.homeDemoSeq % 4] + (Math.random() - 0.5) * 18;
          this.spawnMoltenGlob({
            techId: pick,
            x0: sweet.x,
            y0: sweet.y,
            ctrlX: (sweet.x + tx) * 0.5 + (tx - 195) * 0.16,
            ctrlY: 255,
            tx: tx,
            ty: ty,
            charge: 0.96,
            radiusScale: 0.94,
            ambientOnly: true,
          });
        }
      }

      if (this.shakeAmp > 0.04) {
        this.shakePhase += dt * 46.0;
        var axial = Math.sin(this.shakePhase) * this.shakeAmp * 0.72;
        var micro = (Math.random() - 0.5) * this.shakeAmp * 0.5;
        this.shakeX = clampVal(-Math.sin(this.shakeAngle) * axial + micro, -3.0, 3.0);
        this.shakeY = clampVal(Math.cos(this.shakeAngle) * axial + micro * 0.8, -3.0, 3.0);
        this.shakeAmp = Math.max(0, this.shakeAmp - dt * 11.5);
      } else {
        this.shakeAmp = 0;
        this.shakeX = 0;
        this.shakeY = 0;
      }

      for (var f = 0; f < this.farRiverEmbers.length; f++) {
        var fe = this.farRiverEmbers[f];
        fe.ry += (fe.vy * dt) / 844;
        fe.rx = (fe.rx + (fe.vxDrift * dt) / 390 + 1.0) % 1.0;
        if (fe.ry < 0.04) {
          fe.ry = 0.78;
          fe.rx = (fe.rx + 0.31) % 1.0;
        }
      }

      for (var m = 0; m < this.midThermalEmbers.length; m++) {
        var me = this.midThermalEmbers[m];
        me.ry += (me.vy * dt) / 844;
        if (me.ry < 0.08) {
          me.ry = 0.9 + ((m * 17) % 10) / 100;
          me.rx = 0.04 + ((me.rx * 100 + 37) % 92) / 100;
        }
      }

      for (var b = 0; b < this.fgBokehEmbers.length; b++) {
        var be = this.fgBokehEmbers[b];
        be.ry += (be.vy * dt) / 844;
        if (be.ry < -0.06) {
          be.ry = 1.05;
          be.rx = (be.rx + 0.39) % 1.0;
        }
      }

      for (var g = this.moltenGlobs.length - 1; g >= 0; g--) {
        var glob = this.moltenGlobs[g];
        glob.prevX = glob.x;
        glob.prevY = glob.y;
        glob.t += dt / glob.dur;
        var u = Math.min(1, glob.t);
        var inv = 1 - u;

        glob.x = inv * inv * glob.x0 + 2 * inv * u * glob.ctrlX + u * u * glob.tx;
        glob.y = inv * inv * glob.y0 + 2 * inv * u * glob.ctrlY + u * u * glob.ty;

        glob.trail.push([glob.x, glob.y]);
        if (glob.trail.length > 6) glob.trail.shift();

        if (glob.techId === "fire_dragon") {
          var dx = glob.tx - glob.x0;
          var dy = glob.ty - glob.y0;
          var len = Math.max(1, Math.hypot(dx, dy));
          var nx = -dy / len;
          var ny = dx / len;
          var phase = u * Math.PI * 4.6;
          var amp = 26 * (0.34 + 0.66 * Math.sin(Math.min(1, u * 1.1) * Math.PI * 0.85));
          var wave = Math.sin(phase) * amp;
          var hx = glob.x + nx * wave;
          var hy = glob.y + ny * wave;
          var ax = glob.x - nx * wave * 0.6;
          var ay = glob.y - ny * wave * 0.6;

          glob.dragonSpine.push({ x: hx, y: hy });
          glob.dragonAura.push({ x: ax, y: ay });
          if (glob.dragonSpine.length > 30) glob.dragonSpine.shift();
          if (glob.dragonAura.length > 24) glob.dragonAura.shift();

          for (var ds = 0; ds < 3; ds++) {
            this.pushSpark({
              x: hx + (Math.random() - 0.5) * 8,
              y: hy + (Math.random() - 0.5) * 8,
              prevX: hx,
              prevY: hy,
              vx: (Math.random() - 0.5) * 56,
              vy: 14 + Math.random() * 32,
              gravity: 145,
              drag: 0.935,
              life: 0.36 + Math.random() * 0.24,
              maxLife: 0.6,
              size: ds === 0 ? 5.8 : 4.6,
              glowKey: "gold",
              strobe: true,
              trail: [[hx, hy]],
              maxTrail: 5,
              willow: true,
              canQuench: true,
            });
          }
        } else if (Math.random() < 0.65) {
          this.pushSpark({
            x: glob.x + (Math.random() - 0.5) * 4,
            y: glob.y + (Math.random() - 0.5) * 4,
            prevX: glob.x,
            prevY: glob.y,
            vx: (Math.random() - 0.5) * 24,
            vy: 18 + Math.random() * 26,
            gravity: 120,
            drag: 0.91,
            life: 0.18 + Math.random() * 0.12,
            maxLife: 0.3,
            size: 3.2,
            glowKey: "amber",
            trail: null,
          });
        }

        var hitMidAir = false;
        if (!glob.ambientOnly && app && app.prayerTargets) {
          for (var ti = 0; ti < app.prayerTargets.length; ti++) {
            var tgt = app.prayerTargets[ti];
            if (tgt.kind !== "SKY") continue;
            var pos = app.getTargetPos(tgt, app.elapsedTime);
            if (Math.hypot(pos.x - glob.x, pos.y - glob.y) <= tgt.radius + 16) {
              if (glob.techId === "fire_dragon") {
                if (!glob.hitMap[ti]) {
                  glob.hitMap[ti] = true;
                  app.onMoltenGlobBloomed("iron_shower", pos.x, pos.y, 1.0);
                }
              } else {
                glob.tx = glob.x;
                glob.ty = glob.y;
                hitMidAir = true;
                break;
              }
            }
          }
        }

        if (hitMidAir || glob.t >= 1) {
          this.bloomMoltenGlob(glob);
          this.moltenGlobs.splice(g, 1);
        }
      }

      var dragBase = Math.pow(0.958, dt * 60);
      for (var p = this.sparks.length - 1; p >= 0; p--) {
        var sp = this.sparks[p];
        sp.prevX = sp.x;
        sp.prevY = sp.y;
        sp.age = (sp.age || 0) + dt;
        var df = sp.drag ? Math.pow(sp.drag, dt * 60) : dragBase;
        sp.vx *= df;
        sp.vy = sp.vy * df + (sp.gravity || 155) * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;

        if (sp.trail) {
          var maxTr = this.perfTier === 0 ? Math.min(sp.maxTrail || 5, 5) : Math.min(sp.maxTrail || 6, 6);
          if (sp.trail.length < maxTr) {
            sp.trail.push([sp.x, sp.y]);
          } else {
            var reused = sp.trail.shift();
            reused[0] = sp.x;
            reused[1] = sp.y;
            sp.trail.push(reused);
          }
        }

        var dustCap = this.perfTier === 0 ? 240 : 420;
        if (sp.shedDust && sp.age > 0.22 && sp.life > 0.28 && this.sparks.length < dustCap && Math.random() < dt * 5.2) {
          this.pushSpark({
            x: sp.x + (Math.random() - 0.5) * 2.5,
            y: sp.y,
            prevX: sp.x,
            prevY: sp.y,
            vx: sp.vx * 0.15 + (Math.random() - 0.5) * 16,
            vy: sp.vy * 0.2 + 10,
            gravity: 135,
            drag: 0.91,
            life: 0.26 + Math.random() * 0.18,
            maxLife: 0.44,
            size: 2.8 + Math.random() * 1.1,
            glowKey: "gold",
            strobe: true,
            trail: null,
          });
        }

        if (sp.splitTimer && !sp.hasSplit && sp.age >= sp.splitTimer) {
          sp.hasSplit = true;
          this.triggerCarbonStarSplit(sp);
        }

        var targetWaterY = sp.quenchY || (sp.quenchY = WATERLINE_Y + 12 + (Math.abs(Math.round(sp.x * 17)) % 116));
        if (sp.canQuench && !sp.quenched && sp.vy > 16 && sp.x >= 8 && sp.x <= 382 && sp.y >= targetWaterY && sp.y <= 544) {
          sp.quenched = true;
          if (Math.random() < 0.62) {
            this.spawnRiverQuenchSplash(sp.x, sp.y, sp.customPalette ? sp.glowKey : "amber", false);
          }
          sp.life = Math.min(sp.life, 0.06);
        }

        sp.life -= dt;
        if (sp.life <= 0) {
          var lastSp = this.sparks.length - 1;
          if (p !== lastSp) this.sparks[p] = this.sparks[lastSp];
          this.sparks.pop();
        }
      }

      for (var q = this.waterQuenchRipples.length - 1; q >= 0; q--) {
        this.waterQuenchRipples[q].life -= dt;
        if (this.waterQuenchRipples[q].life <= 0) {
          var lastQ = this.waterQuenchRipples.length - 1;
          if (q !== lastQ) this.waterQuenchRipples[q] = this.waterQuenchRipples[lastQ];
          this.waterQuenchRipples.pop();
        }
      }

      for (var rqs = this.riverQuenchSparks.length - 1; rqs >= 0; rqs--) {
        var qs = this.riverQuenchSparks[rqs];
        qs.prevX = qs.x;
        qs.prevY = qs.y;
        qs.vy += qs.gravity * dt;
        qs.x += qs.vx * dt;
        qs.y += qs.vy * dt;
        qs.life -= dt;
        if (qs.life <= 0) {
          var lastRqs = this.riverQuenchSparks.length - 1;
          if (rqs !== lastRqs) this.riverQuenchSparks[rqs] = this.riverQuenchSparks[lastRqs];
          this.riverQuenchSparks.pop();
        }
      }

      for (var mf = this.moltenFilaments.length - 1; mf >= 0; mf--) {
        this.moltenFilaments[mf].life -= dt;
        if (this.moltenFilaments[mf].life <= 0) this.moltenFilaments.splice(mf, 1);
      }

      for (var hcIdx = this.heatClouds.length - 1; hcIdx >= 0; hcIdx--) {
        var hcl = this.heatClouds[hcIdx];
        hcl.x += hcl.vx * dt;
        hcl.y += hcl.vy * dt;
        hcl.life -= dt;
        if (hcl.life <= 0) this.heatClouds.splice(hcIdx, 1);
      }

      for (var el = this.envLights.length - 1; el >= 0; el--) {
        this.envLights[el].life -= dt;
        if (this.envLights[el].life <= 0) this.envLights.splice(el, 1);
      }

      for (var w = this.shockwaves.length - 1; w >= 0; w--) {
        this.shockwaves[w].life -= dt;
        if (this.shockwaves[w].life <= 0) this.shockwaves.splice(w, 1);
      }

      for (var fl = this.skyFlashes.length - 1; fl >= 0; fl--) {
        this.skyFlashes[fl].life -= dt;
        if (this.skyFlashes[fl].life <= 0) this.skyFlashes.splice(fl, 1);
      }

      for (var ss = this.strikeSplashes.length - 1; ss >= 0; ss--) {
        var ssp = this.strikeSplashes[ss];
        ssp.prevX = ssp.x;
        ssp.prevY = ssp.y;
        var sd = Math.pow(ssp.drag, dt * 60);
        ssp.vx *= sd;
        ssp.vy = ssp.vy * sd + ssp.gravity * dt;
        ssp.x += ssp.vx * dt;
        ssp.y += ssp.vy * dt;
        ssp.life -= dt;
        if (ssp.life <= 0) this.strikeSplashes.splice(ss, 1);
      }

      for (var tr = this.targetHitRings.length - 1; tr >= 0; tr--) {
        this.targetHitRings[tr].life -= dt;
        if (this.targetHitRings[tr].life <= 0) this.targetHitRings.splice(tr, 1);
      }

      for (var gf = this.goldFoilShards.length - 1; gf >= 0; gf--) {
        var sh = this.goldFoilShards[gf];
        var gfd = Math.pow(sh.drag, dt * 60);
        sh.vx = sh.vx * gfd + Math.sin(sh.flip * 0.7) * 14 * dt;
        sh.vy = sh.vy * gfd + sh.gravity * dt;
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        sh.rot += sh.vRot * dt;
        sh.flip += sh.vFlip * dt;
        sh.life -= dt;
        if (sh.life <= 0) this.goldFoilShards.splice(gf, 1);
      }

      for (var cmIdx = 0; cmIdx < this.canalMistBands.length; cmIdx++) {
        var mb = this.canalMistBands[cmIdx];
        mb.x += mb.vx * dt;
        if (mb.x > DESIGN_W + mb.rx) mb.x = -mb.rx;
        else if (mb.x < -mb.rx) mb.x = DESIGN_W + mb.rx;
      }

      for (var pk = this.flyingPackets.length - 1; pk >= 0; pk--) {
        this.flyingPackets[pk].t += dt / this.flyingPackets[pk].dur;
        if (this.flyingPackets[pk].t >= 1) this.flyingPackets.splice(pk, 1);
      }

      for (var ft = this.floatingTexts.length - 1; ft >= 0; ft--) {
        this.floatingTexts[ft].y += this.floatingTexts[ft].vy * dt;
        this.floatingTexts[ft].life -= dt;
        if (this.floatingTexts[ft].life <= 0) this.floatingTexts.splice(ft, 1);
      }
    },

    // ─── Full-Viewport Widescreen Atmosphere + Design-Locked Raytraced River Bridge Backdrop ───
    drawFullScreenAtmosphere: function (ctx) {
      var w = this.view.cssW;
      var h = this.view.cssH;
      var app = IronFlower.app;
      var t = app ? app.elapsedTime : 0;
      var aimParallax = app ? -app.aimAngle * 8.5 : 0;
      var activeLvId = app ? (app.scene === "HOME" ? app.profile.highestUnlockedLevel : app.currentLevelId) : 1;
      var atmos = evalNightAtmosphere(activeLvId);

      // Base nocturnal Jiangnan sky-to-river gradient across the entire 16:9 / 9:16 viewport
      var baseGrad = ctx.createLinearGradient(0, 0, 0, h);
      baseGrad.addColorStop(0.0, "#040816");
      baseGrad.addColorStop(0.46, "#091632");
      baseGrad.addColorStop(0.66, "#101b36");
      baseGrad.addColorStop(1.0, "#12090f");
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, w, h);

      // On 16:9 Widescreen, draw a soft, darkened ambient wide echo of the night sky & canal horizon behind the wings
      var bgImg = this.images.bg;
      if (this.view.isWidescreen && bgImg && bgImg.width > 0 && bgImg.height > 0) {
        ctx.save();
        ctx.globalAlpha = 0.22;
        var ws = Math.max(w / bgImg.width, h / bgImg.height);
        var wdw = bgImg.width * ws;
        var wdh = bgImg.height * ws;
        ctx.drawImage(bgImg, (w - wdw) * 0.5, (h - wdh) * 0.56, wdw, wdh);
        ctx.restore();

        var vig = ctx.createRadialGradient(w * 0.5, h * 0.5, DESIGN_W * this.view.scale * 0.35, w * 0.5, h * 0.5, w * 0.62);
        vig.addColorStop(0.0, "rgba(4, 8, 20, 0)");
        vig.addColorStop(1.0, "rgba(4, 8, 18, 0.82)");
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);
      }

      // 15-Night atmospheric sky wash across full viewport
      var skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.66);
      skyGrad.addColorStop(
        0.0,
        "rgba(" + atmos.skyTop[0] + "," + atmos.skyTop[1] + "," + atmos.skyTop[2] + "," + atmos.skyTop[3].toFixed(3) + ")"
      );
      skyGrad.addColorStop(
        0.68,
        "rgba(" + atmos.horizon[0] + "," + atmos.horizon[1] + "," + atmos.horizon[2] + "," + atmos.horizon[3].toFixed(3) + ")"
      );
      skyGrad.addColorStop(1.0, "rgba(" + atmos.horizon[0] + "," + atmos.horizon[1] + "," + atmos.horizon[2] + ",0)");
      ctx.save();
      ctx.globalCompositeOperation = activeLvId >= 11 ? "screen" : "source-over";
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h * 0.68);
      ctx.restore();

      if (app && app.furyRemaining > 0) {
        var pulse = 0.13 + 0.05 * Math.sin(t * 7.2);
        var furyGlow = ctx.createRadialGradient(w * 0.5, h * 0.76, 25, w * 0.5, h * 0.76, Math.max(w, h) * 0.72);
        furyGlow.addColorStop(0, "rgba(251, 191, 36, " + pulse.toFixed(3) + ")");
        furyGlow.addColorStop(1, "rgba(251, 191, 36, 0)");
        ctx.fillStyle = furyGlow;
        ctx.fillRect(0, 0, w, h);
      }

      // Far & mid thermal embers drifting across the entire widescreen / portrait viewport
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (var f = 0; f < this.farRiverEmbers.length; f++) {
        var fe = this.farRiverEmbers[f];
        var fx = (fe.rx * w + Math.sin(t * 1.4 + fe.sway) * 9 + aimParallax * 0.65 + w) % w;
        var fy = fe.ry * h;
        var fTwinkle = 0.5 + 0.5 * Math.sin(t * 6.5 + fe.sway);
        this.drawGlowDot(ctx, fe.glowKey, fx, fy, fe.r * 2.1, 0.28 * fTwinkle);
      }
      for (var m = 0; m < this.midThermalEmbers.length; m++) {
        var me = this.midThermalEmbers[m];
        var mx = (me.rx * w + Math.sin(t * 2.4 + me.swirl) * 15 + aimParallax * 1.25 + w) % w;
        var my = me.ry * h;
        var flick = 0.55 + 0.45 * Math.sin(t * 11.2 + me.swirl * 2.7);
        var topFade = clampVal((me.ry - 0.08) / 0.2, 0, 1);
        this.drawGlowDot(ctx, me.glowKey, mx, my, me.r * 2.5, me.alphaBase * flick * topFade);
      }
      ctx.restore();
    },

    drawDesignStageBackdrop: function (ctx) {
      var bgImg = this.images.bg;
      var app = IronFlower.app;
      var activeLvId = app ? (app.scene === "HOME" ? app.profile.highestUnlockedLevel : app.currentLevelId) : 1;
      var atmos = evalNightAtmosphere(activeLvId);

      if (bgImg && bgImg.width > 0 && bgImg.height > 0) {
        ctx.save();
        if (this.view.isWidescreen) {
          roundRectPath(ctx, 0, BG_DESIGN_Y, DESIGN_W, BG_DESIGN_H, 14);
          ctx.clip();
        }
        ctx.drawImage(bgImg, 0, BG_DESIGN_Y, DESIGN_W, BG_DESIGN_H);

        // Apply subtle 15-Night atmospheric tint directly over the raytraced stage painting
        var sg = ctx.createLinearGradient(0, BG_DESIGN_Y, 0, WATERLINE_Y);
        sg.addColorStop(
          0.0,
          "rgba(" + atmos.skyTop[0] + "," + atmos.skyTop[1] + "," + atmos.skyTop[2] + "," + (atmos.skyTop[3] * 0.85).toFixed(3) + ")"
        );
        sg.addColorStop(
          0.82,
          "rgba(" + atmos.horizon[0] + "," + atmos.horizon[1] + "," + atmos.horizon[2] + "," + (atmos.horizon[3] * 0.85).toFixed(3) + ")"
        );
        sg.addColorStop(1.0, "rgba(" + atmos.horizon[0] + "," + atmos.horizon[1] + "," + atmos.horizon[2] + ",0)");
        ctx.globalCompositeOperation = activeLvId >= 11 ? "screen" : "source-over";
        ctx.fillStyle = sg;
        ctx.fillRect(0, BG_DESIGN_Y, DESIGN_W, WATERLINE_Y - BG_DESIGN_Y);
        ctx.restore();

        if (this.view.isWidescreen) {
          // Soft dark edge feather + hairline imperial bronze border framing the central river bay
          var leftEdge = ctx.createLinearGradient(0, 0, 22, 0);
          leftEdge.addColorStop(0, "rgba(5, 9, 20, 0.55)");
          leftEdge.addColorStop(1, "rgba(5, 9, 20, 0)");
          ctx.fillStyle = leftEdge;
          ctx.fillRect(0, BG_DESIGN_Y, 22, BG_DESIGN_H);

          var rightEdge = ctx.createLinearGradient(DESIGN_W - 22, 0, DESIGN_W, 0);
          rightEdge.addColorStop(0, "rgba(5, 9, 20, 0)");
          rightEdge.addColorStop(1, "rgba(5, 9, 20, 0.55)");
          ctx.fillStyle = rightEdge;
          ctx.fillRect(DESIGN_W - 22, BG_DESIGN_Y, 22, BG_DESIGN_H);

          strokeRoundRect(ctx, 0.5, BG_DESIGN_Y + 0.5, DESIGN_W - 1, BG_DESIGN_H - 1, 14, "rgba(245, 158, 11, 0.28)", 1.1);
        }
      }
    },

    drawRealtimeRiverReflections: function (ctx) {
      var curT = IronFlower.app ? IronFlower.app.elapsedTime : 0;

      var active = [];
      var rawSum = 0;
      for (var i = 0; i < this.envLights.length; i++) {
        var lt = this.envLights[i];
        var e = this.evalEnvLightEnvelope(lt);
        if (e > 0.012) {
          active.push({ lt: lt, e: e });
          rawSum += e;
        }
      }
      var softTotal = rawSum > 0 ? rawSum / (1 + rawSum * 0.65) : 0;
      var knee = rawSum > 0 ? softTotal / rawSum : 1;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      for (var a = 0; a < active.length; a++) {
        var item = active[a];
        var light = item.lt;
        var eff = item.e * knee;
        var key = light.glowKey;
        var bx = light.x;
        var normX = clampVal((bx - 195) / 168, -0.95, 0.95);

        var bridgeShift = normX * 42;
        this.drawStretchedGlow(ctx, key, 195 + bridgeShift * 0.85, 304, 118, 12, eff * 0.36, -normX * 0.05);
        this.drawStretchedGlow(ctx, key, 195 + bridgeShift * 0.55, 326, 94, 10, eff * 0.26, 0);

        var archCenters = [
          { x: 90, y: 404, rx: 24, ry: 12 },
          { x: 195, y: 400, rx: 38, ry: 15 },
          { x: 300, y: 404, rx: 24, ry: 12 },
        ];
        for (var ac = 0; ac < archCenters.length; ac++) {
          var arch = archCenters[ac];
          var archProx = clampVal(1.22 - Math.abs(bx - arch.x) / 190, 0.36, 1.22);
          var rippleDx = Math.sin(curT * 7.2 + ac * 2.1) * 3.0;
          this.drawStretchedGlow(ctx, key, arch.x + rippleDx, arch.y, arch.rx, arch.ry, eff * archProx * 0.56, 0);
        }

        var rightW = clampVal(0.95 + normX * 0.66, 0.28, 1.42);
        this.drawStretchedGlow(ctx, key, 324, 212, 64, 15, eff * rightW * 0.4, -0.32);
        this.drawStretchedGlow(ctx, key, 320, 302, 74, 18, eff * rightW * 0.42, -0.26);
        this.drawStretchedGlow(ctx, key, 336, 368, 56, 14, eff * rightW * 0.32, -0.18);

        var leftW = clampVal(0.95 - normX * 0.66, 0.28, 1.42);
        this.drawStretchedGlow(ctx, key, 56, 258, 66, 16, eff * leftW * 0.36, 0.28);
        this.drawStretchedGlow(ctx, key, 62, 326, 62, 15, eff * leftW * 0.34, 0.22);
        this.drawStretchedGlow(ctx, key, 74, 428, 50, 13, eff * leftW * 0.38, 0.14);
      }

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(16, WATERLINE_Y - 4);
      ctx.lineTo(374, WATERLINE_Y - 4);
      ctx.lineTo(386, 552);
      ctx.lineTo(4, 552);
      ctx.closePath();
      ctx.clip();

      var riverLv = IronFlower.app ? (IronFlower.app.scene === "HOME" ? IronFlower.app.profile.highestUnlockedLevel : IronFlower.app.currentLevelId) : 1;
      var riverAtmos = evalNightAtmosphere(riverLv);
      if (riverAtmos.waterTint[3] > 0.02) {
        var wCacheKey = "water|" + riverLv;
        var wGrad = this._gradCache[wCacheKey];
        if (!wGrad) {
          var wt = riverAtmos.waterTint;
          wGrad = ctx.createLinearGradient(0, WATERLINE_Y - 4, 0, 548);
          wGrad.addColorStop(0.0, "rgba(" + wt[0] + "," + wt[1] + "," + wt[2] + ",0)");
          wGrad.addColorStop(0.28, "rgba(" + wt[0] + "," + wt[1] + "," + wt[2] + "," + wt[3].toFixed(3) + ")");
          wGrad.addColorStop(1.0, "rgba(" + wt[0] + "," + wt[1] + "," + wt[2] + ",0.02)");
          this._gradCache[wCacheKey] = wGrad;
        }
        ctx.fillStyle = wGrad;
        ctx.fillRect(4, WATERLINE_Y - 4, 382, 156);
      }

      for (var b = 0; b < active.length; b++) {
        var bLt = active[b].lt;
        var bEff = active[b].e * knee;
        var bKey = bLt.glowKey;
        var skyH = Math.max(24, WATERLINE_Y - bLt.y);
        var refCenterY = clampVal(WATERLINE_Y + skyH * 0.38, WATERLINE_Y + 14, 534);

        this.drawStretchedGlow(ctx, bKey, bLt.x, refCenterY, 54, 68, bEff * 0.48, 0);

        for (var wb = 0; wb < RIVER_WAVE_BANDS.length; wb++) {
          var band = RIVER_WAVE_BANDS[wb];
          var ry = WATERLINE_Y + 4 + band.v * 136;
          var waveShift = Math.sin(curT * 7.8 + wb * 1.65 + bLt.x * 0.03) * (3.8 + band.v * 6.4);
          var rx = clampVal(bLt.x + (195 - bLt.x) * band.v * 0.12 + waveShift, 22, 368);
          var vDist = Math.abs(ry - refCenterY) / 104;
          var bandAlpha = bEff * Math.max(0, 1 - vDist * 0.72) * 0.64;
          if (bandAlpha > 0.014) {
            var bw = 64 * band.w;
            this.drawStretchedGlow(ctx, bKey, rx, ry, bw, band.h * 1.32, bandAlpha, 0);
            this.drawStretchedGlow(ctx, "whiteGold", rx, ry, bw * 0.58, 1.6 + band.v * 0.95, bandAlpha * 0.82, 0);
          }
        }
      }

      var spLen = this.sparks.length;
      var stepN = this.perfTier === 0 ? (spLen > 160 ? 5 : 3) : spLen > 240 ? 4 : spLen > 120 ? 3 : 2;
      for (var sIdx = 0; sIdx < spLen; sIdx += stepN) {
        var sp = this.sparks[sIdx];
        if (sp.y >= WATERLINE_Y + 6 || sp.y < 52) continue;
        var lr = clampVal(sp.life / sp.maxLife, 0, 1);
        var mirY = WATERLINE_Y + (WATERLINE_Y - sp.y) * 0.42;
        if (mirY > 548) continue;
        var shearX = Math.sin(curT * 8.6 + mirY * 0.38) * 5.2;
        var cKey = evalIronCoolingKey(sp, lr);
        this.drawStretchedGlow(ctx, cKey, sp.x + shearX, mirY, sp.size * 2.35, sp.size * 0.64, lr * 0.5, 0);
      }

      for (var qr = 0; qr < this.waterQuenchRipples.length; qr++) {
        var rip = this.waterQuenchRipples[qr];
        var qu = 1 - clampVal(rip.life / rip.maxLife, 0, 1);
        var radX = rip.r0 + (rip.r1 - rip.r0) * Math.pow(qu, 0.6);
        var radY = radX * 0.31;
        var qFade = Math.pow(1 - qu, 1.25);

        ctx.save();
        ctx.translate(rip.x, rip.y);
        ctx.scale(1.0, 0.32);
        ctx.globalAlpha = qFade * 0.78;
        ctx.strokeStyle = "#FEF08A";
        ctx.lineWidth = 1.7 * (1 - qu * 0.42);
        ctx.beginPath();
        ctx.arc(0, 0, radX, 0, Math.PI * 2);
        ctx.stroke();
        if (radX > 8) {
          ctx.globalAlpha = qFade * 0.45;
          ctx.strokeStyle = "#FB923C";
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(0, 0, radX * 0.56, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        this.drawStretchedGlow(ctx, rip.glowKey, rip.x, rip.y, radX * 0.92, Math.max(2.4, radY), qFade * 0.42, 0);
      }

      ctx.lineCap = "round";
      for (var qsIdx = 0; qsIdx < this.riverQuenchSparks.length; qsIdx++) {
        var qsp = this.riverQuenchSparks[qsIdx];
        var qlr = clampVal(qsp.life / qsp.maxLife, 0, 1);
        var qPal = GLOW_PALETTE[qsp.glowKey] || GLOW_PALETTE.gold;

        ctx.globalAlpha = qlr * 0.95;
        ctx.strokeStyle = qPal.core;
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.moveTo(qsp.prevX, qsp.prevY);
        ctx.lineTo(qsp.x, qsp.y);
        ctx.stroke();
        this.drawGlowDot(ctx, qsp.glowKey, qsp.x, qsp.y, qsp.size * (0.55 + 0.45 * qlr), qlr * 0.88);

        var mirQy = qsp.waterY + Math.abs(qsp.waterY - qsp.y) * 0.72;
        var qShear = Math.sin(curT * 10.5 + mirQy * 0.4) * 2.2;
        this.drawStretchedGlow(ctx, qsp.glowKey, qsp.x + qShear, mirQy, qsp.size * 1.4, qsp.size * 0.65, qlr * 0.46, 0);
      }

      ctx.restore();
      ctx.restore();

      this.drawCanalMistLayer(ctx, riverAtmos, active, knee, curT);
    },

    drawCanalMistLayer: function (ctx, atmos, activeLights, knee, curT) {
      if (!this.canalMistSprite || !atmos || atmos.mistAlpha <= 0.01) return;

      ctx.save();
      var mistSp = this.canalMistSprite;
      for (var i = 0; i < this.canalMistBands.length; i++) {
        var band = this.canalMistBands[i];
        var breathe = 0.78 + 0.22 * Math.sin(curT * 1.15 + band.phase);
        var a = atmos.mistAlpha * band.weight * breathe * 0.72;
        if (a <= 0.012) continue;
        var yBob = band.y + Math.sin(curT * 0.85 + band.phase) * 3.2;
        ctx.globalAlpha = a;
        ctx.drawImage(mistSp, band.x - band.rx, yBob - band.ry, band.rx * 2, band.ry * 2);
      }

      if (activeLights && activeLights.length > 0) {
        ctx.globalCompositeOperation = "lighter";
        for (var j = 0; j < this.canalMistBands.length; j++) {
          var b2 = this.canalMistBands[j];
          var y2 = b2.y + Math.sin(curT * 0.85 + b2.phase) * 3.2;
          for (var li = 0; li < activeLights.length; li++) {
            var lt = activeLights[li].lt;
            var eff = activeLights[li].e * knee;
            var dx = Math.abs(lt.x - b2.x);
            if (dx < 150 && eff > 0.08) {
              this.drawStretchedGlow(ctx, lt.glowKey, b2.x + (lt.x - b2.x) * 0.25, y2, b2.rx * 0.62, b2.ry * 0.78, eff * 0.14 * (1 - dx / 160), 0);
            }
          }
        }
      }
      ctx.restore();
    },

    drawPrayerTargetsLayer: function (ctx, app, customList, isScenicHome) {
      var list = customList || app.prayerTargets;
      if (!list || list.length === 0) return;
      var t = app.elapsedTime || 0;

      for (var i = 0; i < list.length; i++) {
        var tgt = list[i];
        var pos = app.getTargetPos(tgt, t);
        var isRiver = tgt.kind === "RIVER";
        var isJack = Boolean(tgt.jackpot);
        var sz = tgt.drawSize || (isRiver ? (isJack ? 52 : 50) : isJack ? 58 : 50);
        var tilt = tgt.tiltAngle || 0;

        if (isRiver) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          var ripShift = Math.sin(t * 6.4 + tgt.phase) * 2.8;
          this.drawStretchedGlow(ctx, isJack ? "amber" : "rose", pos.x + ripShift, pos.y + 16, 26, 8.5, 0.36 + tgt.hitFlash * 0.34, 0);
          var waveU = (t * 0.75 + i * 0.43) % 1.0;
          var waveRx = 20 + waveU * 14;
          ctx.translate(pos.x, pos.y + 8);
          ctx.scale(1.0, 0.34);
          ctx.globalAlpha = (1 - waveU) * 0.52;
          ctx.strokeStyle = isJack ? "#FDE047" : "#FDA4AF";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(0, 0, waveRx, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          ctx.save();
          ctx.translate(pos.x, pos.y);
          ctx.rotate(tilt);
          this.drawLanternTargetSprite(ctx, true, isJack, -sz * 0.5, -sz * 0.5, sz);
          ctx.globalCompositeOperation = "lighter";
          var wickFlicker = 0.34 + 0.14 * Math.sin(t * 11.5 + tgt.phase * 2.3);
          this.drawGlowDot(ctx, "gold", 0, -3.5, 6.2 + tgt.hitFlash * 6, wickFlicker + tgt.hitFlash * 0.35);
          ctx.restore();

          if (!isScenicHome) {
            this.drawMiniJadeTag(ctx, pos.x, pos.y + sz * 0.48, isJack, isJack ? "GOLD ×3" : "LOTUS ×2", 0);
          }
        } else {
          var hangerX = pos.x;
          var hangerY = pos.y - sz * 0.38;
          var bodyOffset = sz * 0.38;
          var bodyCx = hangerX - Math.sin(tilt) * bodyOffset;
          var bodyCy = hangerY + Math.cos(tilt) * bodyOffset;

          if (tgt.ribbonNodes && tgt.ribbonNodes.length >= 4) {
            this.drawFlexibleSilkRibbonTassels(ctx, tgt, isJack, t);
          }

          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          var breath = 0.24 + 0.07 * Math.sin(t * 4.4 + tgt.phase);
          this.drawGlowDot(ctx, isJack ? "gold" : "amber", bodyCx, bodyCy, sz * 0.84, breath + tgt.hitFlash * 0.48);
          ctx.restore();

          ctx.save();
          ctx.translate(hangerX, hangerY);
          ctx.rotate(tilt);
          ctx.strokeStyle = "rgba(253, 224, 71, 0.62)";
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(0, -5);
          ctx.lineTo(0, 2);
          ctx.stroke();
          this.drawLanternTargetSprite(ctx, false, isJack, -sz * 0.5, bodyOffset - sz * 0.5, sz);
          ctx.restore();

          if (!isScenicHome) {
            var tagX = bodyCx - Math.sin(tilt) * (sz * 0.42);
            var tagY = bodyCy + Math.cos(tilt) * (sz * 0.42) + 1.5;
            var tagRot = clampVal(tilt * 0.62, -0.32, 0.32);
            if (tgt.ribbonNodes && tgt.ribbonNodes.length >= 2) {
              var n0 = tgt.ribbonNodes[0];
              var n1 = tgt.ribbonNodes[1];
              tagX = n0.x;
              tagY = n0.y + 1.5;
              tagRot = clampVal(Math.atan2(n1.x - n0.x, Math.max(4, n1.y - n0.y)) * 0.58, -0.34, 0.34);
            }
            this.drawMiniJadeTag(ctx, tagX, tagY, isJack, isJack ? "CROWN ×3" : "SKY ×2", tagRot);
          }
        }
      }

      if (this.targetHitRings.length > 0 || this.goldFoilShards.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (var r = 0; r < this.targetHitRings.length; r++) {
          var hr = this.targetHitRings[r];
          var u = 1 - clampVal(hr.life / hr.maxLife, 0, 1);
          var rad = hr.r0 + (hr.r1 - hr.r0) * Math.pow(u, 0.56);
          var fade = Math.pow(1 - u, 1.25);
          this.drawGlowDot(ctx, "gold", hr.x, hr.y, rad * 0.92, fade * 0.28);
          ctx.globalAlpha = fade * 0.85;
          ctx.strokeStyle = "#FEF08A";
          ctx.lineWidth = (hr.jackpot ? 2.6 : 1.9) * (1 - u * 0.5);
          ctx.beginPath();
          ctx.arc(hr.x, hr.y, rad, 0, Math.PI * 2);
          ctx.stroke();

          var inRad = hr.r0 * 0.6 + ((hr.innerR1 || hr.r1 * 0.62) - hr.r0 * 0.6) * Math.pow(u, 0.72);
          ctx.globalAlpha = fade * 0.58;
          ctx.strokeStyle = hr.jackpot ? "#F59E0B" : "#FB923C";
          ctx.lineWidth = 1.35 * (1 - u * 0.4);
          ctx.beginPath();
          ctx.arc(hr.x, hr.y, inRad, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        for (var gf = 0; gf < this.goldFoilShards.length; gf++) {
          var sh = this.goldFoilShards[gf];
          var glr = clampVal(sh.life / sh.maxLife, 0, 1);
          var cosF = Math.cos(sh.flip);
          var scaleY = Math.max(0.16, Math.abs(cosF));
          var glint = Math.abs(cosF) > 0.82;
          ctx.save();
          ctx.globalAlpha = Math.min(1, glr * 1.25) * 0.94;
          ctx.translate(sh.x, sh.y);
          ctx.rotate(sh.rot);
          ctx.scale(1.0, scaleY);
          ctx.fillStyle = glint ? "#FFFDF4" : cosF < 0 && sh.crimsonBack ? "#EF4444" : "#FACC15";
          ctx.beginPath();
          ctx.moveTo(0, -sh.h);
          ctx.lineTo(sh.w, 0);
          ctx.lineTo(0, sh.h);
          ctx.lineTo(-sh.w, 0);
          ctx.closePath();
          ctx.fill();
          if (glint) {
            ctx.globalCompositeOperation = "lighter";
            this.drawGlowDot(ctx, "whiteGold", 0, 0, sh.w * 1.8, glr * 0.55);
          }
          ctx.restore();
        }
      }
    },

    drawFlexibleSilkRibbonTassels: function (ctx, tgt, isJackpot, t) {
      var nodes = tgt.ribbonNodes;
      if (!nodes || nodes.length < 4) return;
      var last = nodes.length - 1;

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      var wingSpan = isJackpot ? 8.5 : 6.0;
      for (var side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.moveTo(nodes[0].x + side * 2.5, nodes[0].y + 2);
        for (var k = 1; k < nodes.length; k++) {
          var frac = k / last;
          var flutter = Math.sin(t * 7.4 + tgt.phase + k * 0.9 + side) * (2.2 * frac);
          var wx = nodes[k].x + side * (2.5 + wingSpan * Math.pow(frac, 0.82)) + flutter;
          var wy = nodes[k].y - 1.2 * frac;
          var prev = nodes[k - 1];
          var pFrac = (k - 1) / last;
          var pWx = prev.x + side * (2.5 + wingSpan * Math.pow(pFrac, 0.82));
          var pWy = prev.y - 1.2 * pFrac;
          ctx.quadraticCurveTo(pWx, pWy, (pWx + wx) * 0.5, (pWy + wy) * 0.5);
          if (k === last) ctx.lineTo(wx, wy);
        }
        ctx.strokeStyle = isJackpot ? "rgba(220, 38, 38, 0.95)" : "rgba(234, 88, 12, 0.90)";
        ctx.lineWidth = isJackpot ? 2.6 : 2.1;
        ctx.stroke();

        ctx.strokeStyle = "rgba(254, 240, 138, 0.78)";
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.moveTo(nodes[0].x, nodes[0].y + 2);
      for (var m = 1; m < last; m++) {
        var xc = (nodes[m].x + nodes[m + 1].x) * 0.5;
        var yc = (nodes[m].y + nodes[m + 1].y) * 0.5;
        ctx.quadraticCurveTo(nodes[m].x, nodes[m].y, xc, yc);
      }
      ctx.lineTo(nodes[last].x, nodes[last].y);
      ctx.strokeStyle = "#FDE047";
      ctx.lineWidth = isJackpot ? 2.1 : 1.7;
      ctx.stroke();

      var nBase = nodes[last - 1];
      var nTip = nodes[last];
      var dx = nTip.x - nBase.x;
      var dy = Math.max(4, nTip.y - nBase.y);
      for (var f = -2; f <= 2; f++) {
        ctx.beginPath();
        ctx.moveTo(nBase.x, nBase.y);
        ctx.quadraticCurveTo(
          nBase.x + dx * 0.55 + f * 1.4,
          nBase.y + dy * 0.65,
          nTip.x + dx * 0.35 + f * (isJackpot ? 2.6 : 2.0),
          nTip.y + 5.5 + (2 - Math.abs(f)) * 1.8
        );
        ctx.strokeStyle = f % 2 === 0 ? "rgba(254, 240, 138, 0.94)" : "rgba(239, 68, 68, 0.90)";
        ctx.lineWidth = 1.15;
        ctx.stroke();
      }

      ctx.fillStyle = "#FEF08A";
      ctx.beginPath();
      ctx.arc(nodes[0].x, nodes[0].y + 1.2, isJackpot ? 2.5 : 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },

    drawMiniJadeTag: function (ctx, x, y, isJackpot, text, rotRad) {
      var pw = 50;
      var ph = 15;
      ctx.save();
      ctx.translate(x, y);
      if (rotRad) ctx.rotate(rotRad);
      chamferOctagonPath(ctx, -pw * 0.5, -ph * 0.5, pw, ph, 3.4);
      ctx.fillStyle = isJackpot ? "rgba(146, 22, 20, 0.92)" : "rgba(13, 68, 60, 0.90)";
      ctx.fill();
      ctx.strokeStyle = isJackpot ? "#FEF08A" : "rgba(253, 224, 71, 0.82)";
      ctx.lineWidth = 1.15;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = isJackpot ? "#FEF08A" : "#ECFDF5";
      ctx.font = "bold 8.2px " + FONT_SANS;
      ctx.fillText(text, 0, 2.9, pw - 6);
      ctx.restore();
    },

    drawIronFlowerCanopies: function (ctx) {
      var sparkCount = this.sparks.length;
      var densityKnee = 1 / (1 + Math.max(0, sparkCount - 260) / 840);

      if (this.heatClouds.length > 0 && this.heatSmokeSprite) {
        ctx.save();
        for (var hc = 0; hc < this.heatClouds.length; hc++) {
          var hcl = this.heatClouds[hc];
          var uh = 1 - clampVal(hcl.life / hcl.maxLife, 0, 1);
          var cr = hcl.r0 + (hcl.r1 - hcl.r0) * Math.pow(uh, 0.6);
          var ma = Math.sin(Math.min(1, uh) * Math.PI) * 0.11;
          if (ma > 0.01) {
            ctx.save();
            ctx.globalAlpha = ma;
            ctx.translate(hcl.x, hcl.y);
            ctx.rotate(hcl.rot);
            ctx.scale((cr * hcl.aspect) / 32, cr / 32);
            ctx.drawImage(this.heatSmokeSprite, -32, -32, 64, 64);
            ctx.restore();
          }
        }
        ctx.restore();
      }

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      for (var f = 0; f < this.skyFlashes.length; f++) {
        var fl = this.skyFlashes[f];
        this.drawGlowDot(ctx, fl.glowKey, fl.x, fl.y, fl.r, (fl.life / fl.maxLife) * 0.11 * densityKnee);
      }

      for (var w = 0; w < this.shockwaves.length; w++) {
        var sw = this.shockwaves[w];
        var wu = 1 - sw.life / sw.maxLife;
        var wr = sw.r0 + (sw.r1 - sw.r0) * Math.pow(wu, 0.65);
        ctx.globalAlpha = (1 - wu) * 0.18 * Math.max(0.65, densityKnee);
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 1.2 * (1 - wu * 0.55);
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, wr, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (var g = 0; g < this.moltenGlobs.length; g++) {
        var glob = this.moltenGlobs[g];
        if (glob.techId === "fire_dragon") {
          this.drawFireDragonSpiral(ctx, glob);
        } else {
          var tr = glob.trail;
          var tx0 = tr && tr.length >= 2 ? tr[0][0] : glob.prevX;
          var ty0 = tr && tr.length >= 2 ? tr[0][1] : glob.prevY;
          var mx = 0.5 * (tx0 + glob.x);
          var my = 0.5 * (ty0 + glob.y);
          var isSmall = glob.techId === "iron_shower";

          ctx.lineCap = "round";
          ctx.globalAlpha = 0.44;
          ctx.strokeStyle = "#EA580C";
          ctx.lineWidth = isSmall ? 3.2 : 4.8;
          ctx.beginPath();
          ctx.moveTo(tx0, ty0);
          ctx.lineTo(glob.x, glob.y);
          ctx.stroke();

          ctx.globalAlpha = 0.9;
          ctx.strokeStyle = "#FFFBEB";
          ctx.lineWidth = isSmall ? 1.6 : 2.6;
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(glob.x, glob.y);
          ctx.stroke();

          this.drawGlowDot(ctx, "whiteGold", glob.x, glob.y, isSmall ? 10 : 15.5, 0.86);
          this.drawGlowDot(ctx, "amber", mx, my, isSmall ? 6.5 : 10, 0.38);
        }
      }

      var t = IronFlower.app ? IronFlower.app.elapsedTime : 0;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (var p = 0; p < sparkCount; p++) {
        var sp = this.sparks[p];
        var lifeRatio = Math.max(0, sp.life / sp.maxLife);
        var ageRatio = 1 - lifeRatio;
        var coreKnee = ageRatio < 0.18 ? 0.28 + 0.72 * (ageRatio / 0.18) : 1.0;
        var twinkle = sp.strobe && lifeRatio < 0.58 ? 0.44 + 0.56 * Math.abs(Math.sin(t * 48 + p * 3.13)) : 1.0;
        var baseAlpha = Math.min(1, lifeRatio * 1.32) * twinkle;
        var glowAlpha = baseAlpha * 0.86 * coreKnee * densityKnee;
        var trailAlpha = baseAlpha * (sp.willow ? 0.9 : 0.8) * Math.max(0.72, densityKnee) * (0.48 + 0.52 * coreKnee);

        var coolKey = evalIronCoolingKey(sp, lifeRatio);
        var pal = GLOW_PALETTE[coolKey] || GLOW_PALETTE.gold;

        if (sp.trail && sp.trail.length >= 2) {
          var tLen = sp.trail.length;
          ctx.globalAlpha = trailAlpha * 0.8;
          ctx.strokeStyle = pal.mid;
          ctx.lineWidth = (sp.willow ? 2.4 : 2.0) * (0.35 + 0.65 * lifeRatio);
          ctx.beginPath();
          ctx.moveTo(sp.trail[0][0], sp.trail[0][1]);
          for (var k = 1; k < tLen; k++) {
            ctx.lineTo(sp.trail[k][0], sp.trail[k][1]);
          }
          ctx.stroke();

          if (sp.willow || (sparkCount < 190 && this.perfTier > 0)) {
            var headStart = Math.max(0, Math.floor(tLen * 0.48));
            ctx.globalAlpha = Math.min(1, trailAlpha * 0.96);
            ctx.strokeStyle = pal.core;
            ctx.lineWidth = (sp.willow ? 1.25 : 1.1) * (0.4 + 0.6 * lifeRatio);
            ctx.beginPath();
            ctx.moveTo(sp.trail[headStart][0], sp.trail[headStart][1]);
            for (var k2 = headStart + 1; k2 < tLen; k2++) {
              ctx.lineTo(sp.trail[k2][0], sp.trail[k2][1]);
            }
            ctx.stroke();
          }
        } else {
          ctx.globalAlpha = trailAlpha * 0.88;
          ctx.strokeStyle = pal.mid;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(sp.prevX, sp.prevY);
          ctx.lineTo(sp.x, sp.y);
          ctx.stroke();
        }

        this.drawGlowDot(ctx, coolKey, sp.x, sp.y, sp.size * (0.44 + 0.56 * lifeRatio), glowAlpha);

        if (sp.starSpike && lifeRatio > 0.42) {
          var spkLen = sp.size * (0.85 + 0.65 * lifeRatio);
          ctx.globalAlpha = glowAlpha * 0.72;
          ctx.strokeStyle = pal.core;
          ctx.lineWidth = 0.95;
          ctx.beginPath();
          ctx.moveTo(sp.x - spkLen, sp.y);
          ctx.lineTo(sp.x + spkLen, sp.y);
          ctx.moveTo(sp.x, sp.y - spkLen);
          ctx.lineTo(sp.x, sp.y + spkLen);
          ctx.stroke();
        }
      }

      ctx.restore();
    },

    drawFireDragonSpiral: function (ctx, glob) {
      var spine = glob.dragonSpine;
      var aura = glob.dragonAura;
      if (!spine || spine.length < 2) return;

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      if (aura && aura.length >= 2) {
        for (var a = 0; a < aura.length; a++) {
          var af = (a + 1) / aura.length;
          this.drawGlowDot(ctx, "crimson", aura[a].x, aura[a].y, 6 + af * 11.5, 0.3 * af);
        }
      }

      var n = spine.length;
      for (var i = 0; i < n; i++) {
        var frac = (i + 1) / n;
        var pt = spine[i];
        this.drawGlowDot(ctx, "amber", pt.x, pt.y, 7.5 + frac * 19, 0.35 * Math.pow(frac, 0.8));
        this.drawGlowDot(ctx, "whiteGold", pt.x, pt.y, 4.5 + frac * 11.5, 0.46 * Math.pow(frac, 0.85));
      }

      for (var s = 1; s < n; s++) {
        var sf = s / n;
        ctx.globalAlpha = 0.24 + 0.6 * sf;
        ctx.strokeStyle = sf > 0.72 ? "#FFFBEB" : "#F59E0B";
        ctx.lineWidth = 2.0 + sf * 5.6;
        ctx.beginPath();
        ctx.moveTo(spine[s - 1].x, spine[s - 1].y);
        ctx.lineTo(spine[s].x, spine[s].y);
        ctx.stroke();
      }

      var head = spine[n - 1];
      this.drawGlowDot(ctx, "amber", head.x, head.y, 28, 0.66);
      this.drawGlowDot(ctx, "whiteGold", head.x, head.y, 15, 0.92);
      ctx.restore();
    },

    drawSpectatorsAndPackets: function (ctx, app) {
      var t = app.elapsedTime;
      for (var i = 0; i < app.bankSpectators.length; i++) {
        var sp = app.bankSpectators[i];
        if (sp.cheer > 0.08) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          this.drawGlowDot(ctx, "gold", sp.x, sp.y, 16 + Math.sin(t * 15 + i) * 3.5, sp.cheer * 0.42);
          ctx.restore();
        }
      }

      for (var k = 0; k < this.flyingPackets.length; k++) {
        var fp = this.flyingPackets[k];
        var u = Math.min(1, fp.t);
        var arc = Math.sin(u * Math.PI) * 54;
        var px = fp.x0 + (fp.x1 - fp.x0) * u;
        var py = fp.y0 + (fp.y1 - fp.y0) * u - arc;
        var sz = fp.big ? 34 : 26;
        this.drawPropIcon(ctx, fp.big ? 2 : 3, px - sz * 0.5, py - sz * 0.5, sz);
      }
    },

    drawForegroundForgeRig: function (ctx, app, customPivotY, customScale) {
      var rigScale = customScale || 1.0;
      var basePivotY = customPivotY !== undefined ? customPivotY : app.forgePivotY;
      var px = app.forgePivotX;
      var py = basePivotY + (app.furnaceSink || 0);

      var sumEnergy = 0;
      var domLight = null;
      var domE = 0;
      for (var li = 0; li < this.envLights.length; li++) {
        var ev = this.evalEnvLightEnvelope(this.envLights[li]);
        sumEnergy += ev;
        if (ev > domE) {
          domE = ev;
          domLight = this.envLights[li];
        }
      }
      var forgeSpecE = sumEnergy > 0 ? sumEnergy / (1 + sumEnergy * 0.85) : 0;
      var specKey = domLight ? domLight.glowKey : "gold";
      var specNormX = domLight ? clampVal((domLight.x - px) / 165, -1, 1) : 0;

      if (app.scene === "PLAYING" && app.modal === null) {
        this.drawParabolicChargeGuide(ctx, app);
      }

      var heat = app.furnaceHeat || 0.4;
      var charge = app.isCharging ? app.chargeRatio : 0;
      var is2200K = app.isWhiteHot2200K ? app.isWhiteHot2200K() : charge >= 0.74 || app.furyRemaining > 0;
      var phaseCol = app.getStrikerActionPhase ? app.getStrikerActionPhase() : 1;
      var heatRow = is2200K ? 1 : 0;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      this.drawGlowDot(ctx, is2200K ? "whiteGold" : "amber", px, py - 10 * rigScale, (80 + charge * 28) * rigScale, 0.24 + heat * 0.16 + charge * 0.24);
      if (forgeSpecE > 0.03) {
        this.drawStretchedGlow(ctx, specKey, px + specNormX * 68, py - 6 * rigScale, 106 * rigScale, 13 * rigScale, forgeSpecE * 0.25, 0);
      }
      ctx.restore();

      var useDragon =
        app.scene === "PLAYING" &&
        this.images.dragonStriker &&
        (app.dragonWaveLeft > 0 || app.profile.fireDragonUnlocked);
      var netDisplacement = app.strikeOffset - app.windupPull;

      if (app.scene === "PLAYING" && (app.furyRemaining > 0 || app.dragonWaveLeft > 0) && this.images.strikerAtlas) {
        this.drawStrikerActionCell(ctx, phaseCol, heatRow, px - 45 * rigScale, py + 8 * rigScale, app.aimAngle - 0.14, netDisplacement * 0.85, 74 * rigScale, charge);
        this.drawStrikerActionCell(ctx, phaseCol, heatRow, px + 45 * rigScale, py + 8 * rigScale, app.aimAngle + 0.14, netDisplacement * 0.85, 74 * rigScale, charge);
      }

      if (useDragon && app.dragonWaveLeft > 0 && this.images.dragonStriker) {
        this.drawStrikerSprite(ctx, this.images.dragonStriker, px, py, app.aimAngle, netDisplacement, 96 * rigScale, charge);
      } else if (this.images.strikerAtlas) {
        this.drawStrikerActionCell(ctx, phaseCol, heatRow, px, py, app.aimAngle, netDisplacement, 98 * rigScale, charge);
      }

      this.drawStrikeSplashes(ctx, app);

      if (this.images.furnace) {
        var furS = 128 * rigScale;
        var sinkY = (app.furnaceSink || 0) * 0.65;
        ctx.drawImage(this.images.furnace, px - furS * 0.5, basePivotY + sinkY - furS * 0.34, furS, furS);
        if (is2200K || forgeSpecE > 0.03) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          this.drawStretchedGlow(ctx, is2200K ? "whiteGold" : specKey, px + specNormX * 18, basePivotY + sinkY - 4, 42 * rigScale, 13 * rigScale, is2200K ? 0.38 : forgeSpecE * 0.32, 0);
          ctx.restore();
        }
      }

      if (app.scene === "PLAYING" && app.isCharging && charge > 0.04) {
        this.drawFurnaceChargeGauge(ctx, app, px, basePivotY);
      }
    },

    drawStrikerActionCell: function (ctx, phaseCol, heatRow, pivotX, pivotY, angleRad, forwardPx, drawW, charge) {
      var img = this.images.strikerAtlas;
      if (!img || !img.width || !img.height) return;
      var cw = Math.floor(img.width / 4);
      var ch = Math.floor(img.height / 2);
      var col = clampVal(phaseCol | 0, 0, 3);
      var row = clampVal(heatRow | 0, 0, 1);
      var drawH = drawW * 1.5;
      var pivotOffsetY = drawH * 0.695;

      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(angleRad);
      ctx.drawImage(img, col * cw + 2, row * ch + 2, cw - 4, ch - 4, -drawW * 0.5, -pivotOffsetY - forwardPx, drawW, drawH);

      if (charge > 0.06 || col === 2) {
        ctx.globalCompositeOperation = "lighter";
        var orbY = -drawH * (col === 0 ? 0.38 : 0.52) - forwardPx;
        var gKey = row === 1 || col === 2 ? "whiteGold" : "gold";
        var rad = (col === 2 ? 22 : 11 + charge * 14) * (drawW / 104);
        this.drawGlowDot(ctx, gKey, 0, orbY, rad, col === 2 ? 0.78 : 0.42 + charge * 0.45);
      }
      ctx.restore();
    },

    drawStrikerSprite: function (ctx, img, pivotX, pivotY, angleRad, forwardPx, drawW, charge) {
      var drawH = drawW * 1.5;
      var pivotOffsetY = drawH * 0.695;
      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(angleRad);
      ctx.drawImage(img, -drawW * 0.5, -pivotOffsetY - forwardPx, drawW, drawH);
      if (charge > 0.05) {
        ctx.globalCompositeOperation = "lighter";
        var orbY = -drawH * 0.52 - forwardPx;
        this.drawGlowDot(ctx, charge > 0.78 ? "whiteGold" : "gold", 0, orbY, (12 + charge * 15) * (drawW / 118), 0.45 + charge * 0.48);
      }
      ctx.restore();
    },

    drawFurnaceChargeGauge: function (ctx, app, px, py) {
      var c = clampVal(app.chargeRatio, 0, 1);
      var r = 56;
      var startA = Math.PI * 1.12;
      var spanA = Math.PI * 0.76;

      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(24, 10, 16, 0.75)";
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.arc(px, py + 4, r, startA, startA + spanA);
      ctx.stroke();

      var gColor = c >= 0.76 ? "#FEF08A" : c >= 0.46 ? "#F59E0B" : "#FB923C";
      ctx.strokeStyle = gColor;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(px, py + 4, r, startA, startA + spanA * c);
      ctx.stroke();

      var kelvin = app.getFurnaceTempKelvin ? app.getFurnaceTempKelvin(c) : 1600 + Math.round(c * 600);
      var phaseTag = c >= 0.84 ? "WHITE-HOT!" : c >= 0.46 ? "ARC TOSS" : "LADLE HEAT";
      fillRoundRect(ctx, px - 68, py - 66, 136, 18, 9, "rgba(24, 8, 14, 0.90)");
      strokeRoundRect(ctx, px - 68, py - 66, 136, 18, 9, gColor, 1.15);
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFBEB";
      ctx.font = "bold 9.6px " + FONT_SANS;
      ctx.fillText("🔥 " + kelvin + "K · " + phaseTag, px, py - 53.6, 128);
      ctx.restore();
    },

    drawStrikeSplashes: function (ctx, app) {
      if (this.strikeSplashes.length === 0 && this.moltenFilaments.length === 0 && (!app || app.strikeFlash <= 0.04)) return;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";

      if (app && app.strikeFlash > 0.05) {
        var pt = app.getStrikeSweetSpot(112);
        this.drawGlowDot(ctx, "whiteGold", pt.x, pt.y, 28 * app.strikeFlash, 0.86 * app.strikeFlash);
      }

      for (var f = 0; f < this.moltenFilaments.length; f++) {
        var fil = this.moltenFilaments[f];
        var fu = 1 - clampVal(fil.life / fil.maxLife, 0, 1);
        var flr = 1 - fu;
        var curLen = fil.reach * Math.pow(fu, 0.58);
        var x1 = fil.x0 + fil.dirX * curLen;
        var y1 = fil.y0 + fil.dirY * curLen + fu * fu * 14;
        var cx = fil.x0 + fil.dirX * (curLen * 0.52) + fil.bendX * fu;
        var cy = fil.y0 + fil.dirY * (curLen * 0.52) - fil.bendY * (1 - fu * 0.5);

        ctx.globalAlpha = flr * 0.78;
        ctx.strokeStyle = fil.whiteHot ? "#FDE047" : "#EA580C";
        ctx.lineWidth = fil.width * (0.45 + 0.65 * flr);
        ctx.beginPath();
        ctx.moveTo(fil.x0 + fil.dirX * (curLen * 0.16), fil.y0 + fil.dirY * (curLen * 0.16));
        ctx.quadraticCurveTo(cx, cy, x1, y1);
        ctx.stroke();

        ctx.globalAlpha = flr * 0.96;
        ctx.strokeStyle = "#FFFDF4";
        ctx.lineWidth = fil.width * 0.48 * flr + 0.35;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.quadraticCurveTo((cx + x1) * 0.5, (cy + y1) * 0.5, x1, y1);
        ctx.stroke();

        this.drawGlowDot(ctx, fil.whiteHot ? "whiteGold" : "gold", x1, y1, 4.2 + 2.4 * flr, flr * 0.9);
      }

      for (var i = 0; i < this.strikeSplashes.length; i++) {
        var sp = this.strikeSplashes[i];
        var lr = clampVal(sp.life / sp.maxLife, 0, 1);
        var pal = GLOW_PALETTE[sp.glowKey] || GLOW_PALETTE.gold;
        ctx.globalAlpha = lr * 0.94;
        ctx.strokeStyle = pal.core;
        ctx.lineWidth = 1.8 * lr + 0.5;
        ctx.beginPath();
        ctx.moveTo(sp.prevX - (sp.x - sp.prevX) * 1.1, sp.prevY - (sp.y - sp.prevY) * 1.1);
        ctx.lineTo(sp.x, sp.y);
        ctx.stroke();
        this.drawGlowDot(ctx, sp.glowKey, sp.x, sp.y, sp.size * (0.5 + 0.5 * lr), lr * 0.85);
      }
      ctx.restore();
    },

    drawParabolicChargeGuide: function (ctx, app) {
      var c = app.isCharging ? app.chargeRatio : 0.62;
      var arc = app.computeLaunchArc(app.aimAngle, c);
      var t = app.elapsedTime || 0;
      var active = app.isCharging || app.furyRemaining > 0;
      var locked = Boolean(arc.lockedTarget);

      ctx.save();
      var grad = ctx.createLinearGradient(arc.x0, arc.y0, arc.endX, arc.endY);
      grad.addColorStop(0.0, locked ? "rgba(254, 240, 138, 0.82)" : active ? "rgba(253, 224, 71, 0.68)" : "rgba(253, 224, 71, 0.32)");
      grad.addColorStop(1.0, locked ? "rgba(254, 240, 138, 0.88)" : active ? "rgba(249, 115, 22, 0.56)" : "rgba(251, 191, 36, 0.30)");

      ctx.strokeStyle = grad;
      ctx.lineWidth = locked ? 2.2 : active ? 1.9 : 1.35;
      if (typeof ctx.setLineDash === "function") {
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -(t * 56);
      }
      ctx.beginPath();
      ctx.moveTo(arc.x0, arc.y0);
      ctx.quadraticCurveTo(arc.ctrlX, arc.ctrlY, arc.endX, arc.endY);
      ctx.stroke();

      if (locked && arc.lockedTarget.kind === "RIVER") {
        ctx.strokeStyle = "rgba(253, 224, 71, 0.42)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(arc.endX, arc.endY);
        ctx.lineTo(arc.lockX, arc.lockY);
        ctx.stroke();
      }
      if (typeof ctx.setLineDash === "function") ctx.setLineDash([]);

      if (locked) {
        var lx = arc.lockX;
        var ly = arc.lockY;
        var pulseR = arc.lockedTarget.radius + 6 + Math.sin(t * 9.0) * 2.0;
        var b = pulseR + 2;
        var cLen = 7.5;
        ctx.strokeStyle = "#FDE047";
        ctx.lineWidth = 2.0;
        var corners = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ];
        for (var ci = 0; ci < 4; ci++) {
          var sx = corners[ci][0];
          var sy = corners[ci][1];
          ctx.beginPath();
          ctx.moveTo(lx + sx * b, ly + sy * (b - cLen));
          ctx.lineTo(lx + sx * b, ly + sy * b);
          ctx.lineTo(lx + sx * (b - cLen), ly + sy * b);
          ctx.stroke();
        }
        var tagTxt = arc.lockedTarget.kind === "RIVER" ? "🪷 LOTUS LOCK" : "🎯 LANTERN LOCK";
        fillRoundRect(ctx, lx - 46, ly - pulseR - 20, 92, 15, 7.5, "rgba(120, 42, 12, 0.88)");
        strokeRoundRect(ctx, lx - 46, ly - pulseR - 20, 92, 15, 7.5, "rgba(254, 240, 138, 0.80)", 0.9);
        ctx.fillStyle = "#FEF08A";
        ctx.font = "bold 9px " + FONT_SANS;
        ctx.textAlign = "center";
        ctx.fillText(tagTxt, lx, ly - pulseR - 9.2, 86);
      } else {
        var ex = arc.endX;
        var ey = arc.endY;
        var rOut = 11 + c * 7 + Math.sin(t * 5.5) * 1.5;
        ctx.strokeStyle = active ? "rgba(254, 240, 138, 0.75)" : "rgba(253, 230, 138, 0.36)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(ex, ey, rOut, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(254, 240, 138, 0.85)";
        ctx.beginPath();
        ctx.arc(ex, ey, 3.0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },

    drawForegroundBokehEmbers: function (ctx, app) {
      var sp = this.bokehEmberSprite;
      if (!sp) return;
      var w = this.view.cssW;
      var h = this.view.cssH;
      var t = app ? app.elapsedTime : 0;
      var fgParallax = app ? -app.aimAngle * 22.0 : 0;
      var rdpr = this.view.renderDpr || this.view.dpr || 1;

      ctx.save();
      ctx.setTransform(rdpr, 0, 0, rdpr, 0, 0);
      ctx.globalCompositeOperation = "lighter";
      for (var i = 0; i < this.fgBokehEmbers.length; i++) {
        var be = this.fgBokehEmbers[i];
        var bx = ((be.rx * (w + 48) + Math.sin(t * 1.15 + be.sway) * 16 + fgParallax + (w + 48)) % (w + 48)) - 24;
        var by = be.ry * h;
        ctx.globalAlpha = be.alpha;
        var d = be.r * 2;
        ctx.drawImage(sp, bx - be.r, by - be.r, d, d);
      }
      ctx.restore();
    },

    // ─── 16:9 Widescreen Flanked Artisan Wings (Cultural Lore Codex on Left · Live Metallurgy & Controls on Right) ───
    drawWidescreenWings: function (ctx, app) {
      var v = this.view;
      var wingSpace = v.offsetX;
      if (!v.isWidescreen || wingSpace < 232 || v.cssH < 500) return;

      var rdpr = v.renderDpr || v.dpr || 1;
      var cardW = Math.min(316, wingSpace - 34);
      var leftX = Math.max(16, v.offsetX - cardW - 20);
      var rightX = Math.min(v.cssW - cardW - 16, v.offsetX + DESIGN_W * v.scale + 20);
      var topY = Math.max(20, (v.cssH - 536) * 0.5);

      var activeLvId = app.scene === "HOME" ? app.profile.highestUnlockedLevel : app.currentLevelId;
      var atmos = evalNightAtmosphere(activeLvId);
      var cards = IronFlower.HERITAGE_CARDS || [];
      var lore = cards[app.loreIndex % Math.max(1, cards.length)] || cards[0];

      ctx.save();
      ctx.setTransform(rdpr, 0, 0, rdpr, 0, 0);

      // LEFT WING TOP: Artisan Crest & Night Watch Atmosphere
      fillRoundRect(ctx, leftX, topY, cardW, 174, 18, "rgba(18, 9, 16, 0.78)");
      strokeRoundRect(ctx, leftX, topY, cardW, 174, 18, "rgba(245, 158, 11, 0.45)", 1.3);

      ctx.textAlign = "left";
      ctx.fillStyle = "#FBBF24";
      ctx.font = "bold 9.8px " + FONT_SANS;
      ctx.fillText("CHROMA S2 · INTANGIBLE HERITAGE", leftX + 16, topY + 24, cardW - 32);

      ctx.fillStyle = "#FFFBEB";
      ctx.font = "bold 22px " + FONT_SERIF;
      ctx.fillText("MOLTEN STARS", leftX + 16, topY + 52, cardW - 32);

      ctx.fillStyle = "#FDBA74";
      ctx.font = "600 12px " + FONT_SANS;
      ctx.fillText("1600°C Iron Fireworks (Dashuhua)", leftX + 16, topY + 72, cardW - 32);

      fillRoundRect(ctx, leftX + 16, topY + 88, cardW - 32, 32, 9, "rgba(42, 16, 22, 0.78)");
      strokeRoundRect(ctx, leftX + 16, topY + 88, cardW - 32, 32, 9, "rgba(253, 224, 71, 0.28)", 1);
      ctx.fillStyle = "#FEF08A";
      ctx.font = "bold 11px " + FONT_SANS;
      ctx.fillText("🏮 " + atmos.phaseLabel, leftX + 26, topY + 108, cardW - 52);

      ctx.fillStyle = "rgba(254, 243, 199, 0.85)";
      ctx.font = "600 11px " + FONT_SANS;
      ctx.fillText("Master Rank: " + IronFlower.getRankTitle(app.profile.lifetimeHype), leftX + 16, topY + 148, cardW - 32);

      // LEFT WING BOTTOM: Interactive Dashuhua Cultural Flavor Card
      var loreY = topY + 190;
      var loreH = 338;
      fillRoundRect(ctx, leftX, loreY, cardW, loreH, 18, "rgba(18, 9, 16, 0.80)");
      strokeRoundRect(ctx, leftX, loreY, cardW, loreH, 18, "rgba(245, 158, 11, 0.45)", 1.3);

      if (lore) {
        this.drawPropIcon(ctx, lore.iconCell, leftX + 16, loreY + 18, 44);
        ctx.textAlign = "left";
        ctx.fillStyle = "#FBBF24";
        ctx.font = "bold 9.5px " + FONT_SANS;
        ctx.fillText(lore.chapter, leftX + 68, loreY + 30, cardW - 84);

        ctx.fillStyle = "#FFFBEB";
        ctx.font = "bold 15.5px " + FONT_SERIF;
        ctx.fillText(lore.title, leftX + 68, loreY + 50, cardW - 84);

        ctx.fillStyle = "#FDBA74";
        ctx.font = "600 11px " + FONT_SANS;
        ctx.fillText(lore.subtitle, leftX + 16, loreY + 84, cardW - 32);

        ctx.fillStyle = "rgba(255, 251, 235, 0.88)";
        ctx.font = "12.5px " + FONT_SANS;
        drawWrappedText(ctx, lore.body, leftX + 16, loreY + 114, cardW - 32, 19, 8);

        var btnY = loreY + loreH - 46;
        var smallW = Math.floor((cardW - 44) / 3);
        this.drawButton(ctx, leftX + 16, btnY, smallW, 30, "◂ Prev", "rgba(62, 20, 28, 0.92)", "#F59E0B", 11);
        this.drawButton(ctx, leftX + 22 + smallW, btnY, smallW, 30, "Codex", "rgba(92, 34, 16, 0.92)", "#FDE047", 11);
        this.drawButton(ctx, leftX + 28 + smallW * 2, btnY, smallW, 30, "Next ▸", "rgba(62, 20, 28, 0.92)", "#F59E0B", 11);

        if (!app.modal) {
          this.registerScreenHit("CYCLE_LORE_PREV", leftX + 16, btnY, smallW, 30);
          this.registerScreenHit("OPEN_LORE", leftX + 22 + smallW, btnY, smallW, 30);
          this.registerScreenHit("CYCLE_LORE_NEXT", leftX + 28 + smallW * 2, btnY, smallW, 30);
        }
      }

      // RIGHT WING TOP: Live Crucible Metallurgy & Poetic Streak Telemetry
      fillRoundRect(ctx, rightX, topY, cardW, 242, 18, "rgba(18, 9, 16, 0.80)");
      strokeRoundRect(ctx, rightX, topY, cardW, 242, 18, "rgba(245, 158, 11, 0.45)", 1.3);

      ctx.textAlign = "left";
      ctx.fillStyle = "#FBBF24";
      ctx.font = "bold 9.8px " + FONT_SANS;
      ctx.fillText("LIVE CRUCIBLE METALLURGY", rightX + 16, topY + 24, cardW - 32);

      var chargeNow = app.isCharging ? app.chargeRatio : app.furyRemaining > 0 ? 1.0 : app.furnaceHeat * 0.45;
      var kelvinNow = app.getFurnaceTempKelvin ? app.getFurnaceTempKelvin(chargeNow) : 1680;
      var celsiusNow = app.getFurnaceTempC ? app.getFurnaceTempC(chargeNow) : 1450;

      ctx.fillStyle = "#FFFBEB";
      ctx.font = "bold 20px " + FONT_SANS;
      ctx.fillText(kelvinNow + " K", rightX + 16, topY + 52);

      ctx.textAlign = "right";
      ctx.fillStyle = chargeNow >= 0.74 ? "#FEF08A" : "#FDBA74";
      ctx.font = "bold 12.5px " + FONT_SANS;
      ctx.fillText(celsiusNow + "°C · " + (chargeNow >= 0.74 ? "White-Hot" : "Molten Gold"), rightX + cardW - 16, topY + 50);

      fillRoundRect(ctx, rightX + 16, topY + 64, cardW - 32, 10, 5, "rgba(10, 4, 10, 0.92)");
      var tGrad = ctx.createLinearGradient(rightX + 16, 0, rightX + cardW - 16, 0);
      tGrad.addColorStop(0.0, "#B91C1C");
      tGrad.addColorStop(0.45, "#EA580C");
      tGrad.addColorStop(0.8, "#F59E0B");
      tGrad.addColorStop(1.0, "#FFFDF4");
      fillRoundRect(ctx, rightX + 16, topY + 64, Math.max(12, (cardW - 32) * clampVal(chargeNow, 0.12, 1)), 10, 5, tGrad);

      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(254, 243, 199, 0.72)";
      ctx.font = "10.5px " + FONT_SANS;
      ctx.fillText("Blackbody Cooling: 2200K -> 1600K -> 900K", rightX + 16, topY + 94, cardW - 32);

      var swatches = [
        { c: "#FFFDF4", l: "2200K" },
        { c: "#F59E0B", l: "1600K" },
        { c: "#EA580C", l: "1250K" },
        { c: "#991B1B", l: "900K" },
      ];
      var swW = Math.floor((cardW - 44) / 4);
      for (var si = 0; si < 4; si++) {
        var sx = rightX + 16 + si * (swW + 4);
        fillRoundRect(ctx, sx, topY + 104, swW, 22, 6, "rgba(34, 12, 18, 0.9)");
        fillRoundRect(ctx, sx + 5, topY + 111, 8, 8, 4, swatches[si].c);
        ctx.fillStyle = "#FEF3C7";
        ctx.font = "bold 9.5px " + FONT_SANS;
        ctx.fillText(swatches[si].l, sx + 16, topY + 118.5, swW - 18);
      }

      var appraisal = IronFlower.getComboAppraisal(app.combo);
      fillRoundRect(ctx, rightX + 16, topY + 140, cardW - 32, 84, 12, "rgba(42, 14, 20, 0.85)");
      strokeRoundRect(ctx, rightX + 16, topY + 140, cardW - 32, 84, 12, app.combo >= 3 ? "#FDE047" : "rgba(245, 158, 11, 0.3)", 1.1);

      ctx.fillStyle = "#FBBF24";
      ctx.font = "bold 9.8px " + FONT_SANS;
      ctx.fillText("ARTISAN RHYTHM & STREAK", rightX + 28, topY + 160, cardW - 56);

      ctx.fillStyle = "#FFFBEB";
      ctx.font = "bold 15px " + FONT_SERIF;
      var streakHeadline = app.combo >= 2 ? "🔥 " + app.combo + "× Streak Active" : "Peak Streak: " + app.maxCombo + "×";
      ctx.fillText(streakHeadline, rightX + 28, topY + 184, cardW - 56);

      ctx.fillStyle = appraisal ? "#FEF08A" : "rgba(254, 243, 199, 0.72)";
      ctx.font = "bold 11px " + FONT_SANS;
      ctx.fillText(appraisal ? appraisal.label : "Chain blooms & lanterns for verse rank", rightX + 28, topY + 207, cardW - 56);

      // RIGHT WING BOTTOM: Desktop & Touch Controls Guide
      var ctrlY = topY + 258;
      var ctrlH = 270;
      fillRoundRect(ctx, rightX, ctrlY, cardW, ctrlH, 18, "rgba(18, 9, 16, 0.80)");
      strokeRoundRect(ctx, rightX, ctrlY, cardW, ctrlH, 18, "rgba(245, 158, 11, 0.45)", 1.3);

      ctx.textAlign = "left";
      ctx.fillStyle = "#FBBF24";
      ctx.font = "bold 9.8px " + FONT_SANS;
      ctx.fillText("DESKTOP & TOUCH CONTROLS", rightX + 16, ctrlY + 24, cardW - 32);

      var rows = [
        ["HOLD MOUSE / DRAG", "Ladle, heat & aim arc"],
        ["HOLD SPACEBAR", "Charge 2200K · Release strike"],
        ["A / D  or  ← / →", "Steer willow bat (+-39°)"],
        ["KEYS  1 · 2 · 3 · 4", "Forge skills & Master Workshop"],
        ["E  /  L  /  M  /  ESC", "Salvo · Lore · Audio · Pause"],
      ];
      for (var ri = 0; ri < rows.length; ri++) {
        var ry = ctrlY + 46 + ri * 42;
        fillRoundRect(ctx, rightX + 16, ry - 12, cardW - 32, 34, 8, "rgba(38, 14, 20, 0.72)");
        ctx.fillStyle = "#FEF08A";
        ctx.font = "bold 10.2px " + FONT_SANS;
        ctx.fillText(rows[ri][0], rightX + 24, ry + 1, cardW - 48);
        ctx.fillStyle = "rgba(255, 251, 235, 0.84)";
        ctx.font = "10.5px " + FONT_SANS;
        ctx.fillText(rows[ri][1], rightX + 24, ry + 16, cardW - 48);
      }

      ctx.restore();
    },

    // ─── Panoramic Opening Home Screen (100% Poetic Idiomatic English, Zero Watermarks) ───
    drawHomeScene: function (ctx, app) {
      var t = app.elapsedTime;
      var curLv = IronFlower.getLevelConfig(app.profile.highestUnlockedLevel);

      this.drawPrayerTargetsLayer(ctx, app, app.homeTargets, true);

      var hdrGrad = ctx.createLinearGradient(16, 0, 16, 114);
      hdrGrad.addColorStop(0, "rgba(28, 10, 16, 0.88)");
      hdrGrad.addColorStop(1, "rgba(18, 7, 14, 0.80)");
      fillRoundRect(ctx, 16, 0, 358, 114, 20, hdrGrad);
      strokeRoundRect(ctx, 16, 0, 358, 114, 20, "#F59E0B", 2.2);
      strokeRoundRect(ctx, 21, 5, 348, 104, 16, "rgba(253, 224, 71, 0.28)", 0.9);

      this.drawPropIcon(ctx, 0, 24, 14, 52);

      ctx.textAlign = "left";
      ctx.fillStyle = "#FDE047";
      ctx.font = "bold 9.5px " + FONT_SANS;
      ctx.fillText("🔥 1,000-YEAR HERITAGE · HOLD MOUSE / SPACE TO STRIKE", 82, 22, 282);

      ctx.fillStyle = "#FFFBEB";
      ctx.font = "bold 21px " + FONT_SERIF;
      ctx.fillText("MOLTEN STARS", 82, 48, 172);

      ctx.fillStyle = "#FDBA74";
      ctx.font = "bold 11px " + FONT_SANS;
      ctx.fillText("1600°C Iron Fireworks · Moonlit Canal", 82, 66, 176);

      fillRoundRect(ctx, 262, 34, 102, 32, 11, "rgba(14, 6, 12, 0.82)");
      strokeRoundRect(ctx, 262, 34, 102, 32, 11, "rgba(251, 191, 36, 0.55)", 1.0);
      this.drawPropIcon(ctx, 3, 267, 39, 22);
      ctx.textAlign = "right";
      ctx.fillStyle = "#FEF08A";
      ctx.font = "bold 11.5px " + FONT_SANS;
      ctx.fillText(app.profile.walletCoins + " Ag", 357, 54, 66);

      var previewIds = [5, 3, 6, 1];
      var previewNames = ["Pear Canopy", "Gold Willow", "Jade Crown", "Fire Dragon"];
      for (var i = 0; i < 4; i++) {
        var chipX = 24 + i * 86;
        var chipY = 76;
        fillRoundRect(ctx, chipX, chipY, 82, 30, 10, i === 3 ? "rgba(136, 24, 24, 0.80)" : "rgba(44, 15, 22, 0.74)");
        strokeRoundRect(ctx, chipX, chipY, 82, 30, 10, i === 3 ? "rgba(253, 224, 71, 0.75)" : "rgba(245, 158, 11, 0.42)", 1.0);
        this.drawPropIcon(ctx, previewIds[i], chipX + 3, chipY + 4, 21);
        ctx.textAlign = "left";
        ctx.fillStyle = "#FFFBEB";
        ctx.font = "bold 8.8px " + FONT_SANS;
        ctx.fillText(previewNames[i], chipX + 25, chipY + 18.5, 53);
      }

      var btnX = 26;
      var btnY = 524;
      var btnW = 338;
      var btnH = 60;
      var breath = 1.012 + 0.014 * Math.sin(t * 4.0);
      ctx.save();
      ctx.translate(btnX + btnW * 0.5, btnY + btnH * 0.5);
      ctx.scale(breath, breath);
      ctx.translate(-(btnX + btnW * 0.5), -(btnY + btnH * 0.5));

      var startGrad = ctx.createLinearGradient(btnX, btnY, btnX, btnY + btnH);
      startGrad.addColorStop(0, "#F59E0B");
      startGrad.addColorStop(0.48, "#EA580C");
      startGrad.addColorStop(1, "#B91C1C");
      fillRoundRect(ctx, btnX, btnY, btnW, btnH, 20, startGrad);
      strokeRoundRect(ctx, btnX, btnY, btnW, btnH, 20, "#FEF08A", 2.6);

      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFBEB";
      ctx.font = "bold 18.5px " + FONT_SANS;
      ctx.fillText("🔥 IGNITE THE FORGE · " + curLv.watchTag.toUpperCase(), btnX + btnW * 0.5, btnY + 27, btnW - 24);
      ctx.fillStyle = "#FEF08A";
      ctx.font = "bold 10.8px " + FONT_SANS;
      ctx.fillText(
        '"' + curLv.title + '" · ' + IronFlower.getRankTitle(app.profile.lifetimeHype),
        btnX + btnW * 0.5,
        btnY + 46,
        btnW - 24
      );
      ctx.restore();
      this.registerHit("HOME_START", btnX, btnY, btnW, btnH);

      this.drawButton(ctx, 26, 590, 163, 48, "🏮 Select Night (15)", "rgba(108, 29, 20, 0.90)", "#F59E0B", 13);
      this.registerHit("OPEN_LEVELS_HOME", 26, 590, 163, 48);

      this.drawButton(ctx, 201, 590, 163, 48, "⚒️ Master Forge", "rgba(92, 38, 14, 0.90)", "#FDE047", 13);
      this.registerHit("OPEN_UPGRADE", 201, 590, 163, 48);

      this.drawButton(ctx, 16, 644, 114, 48, "📜 Craft Lore", "rgba(38, 14, 20, 0.92)", "#F59E0B", 12);
      this.registerHit("OPEN_LORE", 16, 644, 114, 48);

      this.drawButton(ctx, 138, 644, 114, 48, "⌨️ Controls", "rgba(38, 14, 20, 0.92)", "#F59E0B", 12);
      this.registerHit("OPEN_CONTROLS", 138, 644, 114, 48);

      var muteLabel = app.profile.muted ? "🔇 Audio: OFF" : "🔊 Audio: ON";
      this.drawButton(ctx, 260, 644, 114, 48, muteLabel, "rgba(38, 14, 20, 0.92)", "#F59E0B", 12);
      this.registerHit("TOGGLE_MUTE", 260, 644, 114, 48);
    },

    drawPlayingScene: function (ctx, app) {
      var cfg = app.levelCfg;
      var targetHype = app.activeTargetHype || cfg.targetHype;

      this.drawPrayerTargetsLayer(ctx, app, app.prayerTargets, false);
      this.drawSpectatorsAndPackets(ctx, app);
      this.drawForegroundForgeRig(ctx, app);

      fillRoundRect(ctx, 10, 0, 64, 56, 14, "rgba(54, 16, 22, 0.90)");
      strokeRoundRect(ctx, 10, 0, 64, 56, 14, "#FBBF24", 2.0);
      ctx.textAlign = "center";
      ctx.fillStyle = "#FEF08A";
      ctx.font = "bold 15px " + FONT_SANS;
      ctx.fillText("⏸", 42, 22);
      ctx.fillStyle = "#FFFBEB";
      ctx.font = "bold 10.5px " + FONT_SANS;
      ctx.fillText("PAUSE", 42, 42, 54);
      this.registerHit("BTN_PAUSE", 10, 0, 64, 56);

      var pulse = this.hudPulse > 0;
      fillRoundRect(ctx, 80, 0, 240, 56, 14, pulse ? "rgba(110, 38, 16, 0.95)" : "rgba(32, 12, 22, 0.88)");
      strokeRoundRect(ctx, 80, 0, 240, 56, 14, pulse ? "#FEF08A" : "rgba(245, 158, 11, 0.72)", pulse ? 2.5 : 1.6);

      ctx.textAlign = "left";
      ctx.fillStyle = "#FDE68A";
      ctx.font = "bold 10.8px " + FONT_SANS;
      var stageLabel =
        app.endlessRound > 0
          ? "Encore " + app.endlessRound + " · " + cfg.title
          : cfg.watchTag + " · " + cfg.title;
      ctx.fillText(stageLabel, 90, 18, 176);

      var secLeft = Math.ceil(app.timeLeft);
      ctx.textAlign = "right";
      ctx.fillStyle = secLeft <= 10 ? "#FDA4AF" : "#FEF08A";
      ctx.font = "bold 12px " + FONT_SANS;
      ctx.fillText("⏱ " + secLeft + "s", 312, 18);

      var ratio = Math.min(1, app.stageHype / Math.max(1, targetHype));
      fillRoundRect(ctx, 90, 25, 222, 22, 11, "rgba(10, 4, 12, 0.92)");
      if (ratio > 0) {
        var barGrad = ctx.createLinearGradient(90, 25, 312, 25);
        barGrad.addColorStop(0, "#991B1B");
        barGrad.addColorStop(0.55, "#C2410C");
        barGrad.addColorStop(1, "#D97706");
        fillRoundRect(ctx, 90, 25, Math.max(18, 222 * ratio), 22, 11, barGrad);
      }
      strokeRoundRect(ctx, 90, 25, 222, 22, 11, "rgba(251, 191, 36, 0.55)", 1.0);
      ctx.save();
      ctx.textAlign = "center";
      ctx.font = "bold 10.8px " + FONT_SANS;
      var appraisal = IronFlower.getComboAppraisal(app.combo);
      var comboBadge = app.combo >= 2 ? " · 🔥" + app.combo + "×" + (appraisal ? " " + appraisal.short : "") : "";
      var hypeStr = "Fervor " + app.stageHype + "/" + targetHype + comboBadge;
      ctx.lineJoin = "round";
      ctx.lineWidth = 3.0;
      ctx.strokeStyle = "rgba(16, 4, 10, 0.96)";
      ctx.strokeText(hypeStr, 201, 40, 212);
      ctx.fillStyle = "#FFFBEB";
      ctx.fillText(hypeStr, 201, 40, 212);
      ctx.restore();

      fillRoundRect(ctx, 326, 0, 54, 56, 14, "rgba(54, 16, 22, 0.90)");
      strokeRoundRect(ctx, 326, 0, 54, 56, 14, "rgba(245, 158, 11, 0.72)", 1.6);
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFBEB";
      ctx.font = "bold 15px " + FONT_SANS;
      ctx.fillText(app.profile.muted ? "🔇" : "🔊", 353, 22);
      ctx.fillStyle = "#FDE68A";
      ctx.font = "bold 9.8px " + FONT_SANS;
      ctx.fillText(app.profile.muted ? "MUTED" : "SOUND", 353, 42, 46);
      this.registerHit("TOGGLE_MUTE", 326, 0, 54, 56);

      // Left Wharf Silver Ledger Card
      fillRoundRect(ctx, 10, 558, 108, 58, 14, "rgba(28, 10, 18, 0.88)");
      strokeRoundRect(ctx, 10, 558, 108, 58, 14, "rgba(245, 158, 11, 0.6)", 1.4);
      this.drawPropIcon(ctx, 3, 15, 565, 23);
      ctx.textAlign = "left";
      ctx.fillStyle = "#FEF08A";
      ctx.font = "bold 13px " + FONT_SANS;
      ctx.fillText(app.profile.walletCoins + " Ag", 42, 582, 70);
      ctx.fillStyle = app.doubleTipsRemaining > 0 ? "#4ADE80" : "#FDBA74";
      ctx.font = "bold 9.8px " + FONT_SANS;
      var multVal = app.getAudienceTipMultiplier ? app.getAudienceTipMultiplier() : 1.0;
      var multStr = Math.round(multVal * 100) % 100 === 0 ? multVal.toFixed(0) : multVal.toFixed(2).replace(/0$/, "");
      ctx.fillText(
        app.doubleTipsRemaining > 0 ? "🧧 2× Tips " + Math.ceil(app.doubleTipsRemaining) + "s" : "Patrons ×" + multStr,
        16,
        603,
        96
      );

      // Right Wharf Crucible & 28-Star Salvo Card
      var lowIron = app.furyRemaining <= 0 && (app.isMelting || app.ironScoops <= Math.ceil(app.maxScoops * 0.3));
      var salvoReady = app.salvoCharge >= 0.995;
      fillRoundRect(
        ctx,
        266,
        556,
        114,
        62,
        14,
        app.overdriveSalvoLeft > 0 ? "rgba(180, 83, 9, 0.94)" : lowIron ? "rgba(153, 27, 27, 0.94)" : "rgba(38, 14, 20, 0.88)"
      );
      strokeRoundRect(ctx, 266, 556, 114, 62, 14, salvoReady || lowIron ? "#FEF08A" : "#F59E0B", salvoReady || lowIron ? 2.1 : 1.5);
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFBEB";
      ctx.font = "bold 10.5px " + FONT_SANS;
      var scoopStr =
        app.furyRemaining > 0
          ? "Crucible ∞ Fury"
          : app.isMelting
            ? "Smelting " + Math.floor(app.meltProgress * 100) + "%"
            : "Ladles " + app.ironScoops + "/" + app.maxScoops;
      ctx.fillText(scoopStr, 323, 575, 104);

      fillRoundRect(ctx, 273, 584, 100, 26, 9, salvoReady ? "rgba(217, 119, 6, 0.96)" : "rgba(78, 32, 16, 0.88)");
      strokeRoundRect(ctx, 273, 584, 100, 26, 9, salvoReady ? "#FEF08A" : "rgba(251, 191, 36, 0.48)", 1.2);
      ctx.fillStyle = "#FFFBEB";
      ctx.font = "bold 9.6px " + FONT_SANS;
      var salvoLabel =
        app.overdriveSalvoLeft > 0
          ? "⚡ Salvo (" + app.overdriveSalvoLeft + ")"
          : salvoReady
            ? "⚡ 28-Star Salvo"
            : "⚡ Salvo " + Math.floor(app.salvoCharge * 100) + "%";
      ctx.fillText(salvoLabel, 323, 600.5, 92);
      this.registerHit("BTN_SKILL_SALVO", 266, 556, 114, 62);

      this.drawBottomActionDock(ctx, app);
      this.drawBottomThumbChargeBar(ctx, app);
      this.drawFloatingTexts(ctx);
      if (app.tutorialHintTimer > 0) {
        this.drawThumbTutorial(ctx, app);
      }
    },

    drawBottomActionDock: function (ctx, app) {
      var y = 630;
      var h = 68;
      var w = 88;
      var gap = 6;
      var x0 = 10;

      var furyOn = app.furyRemaining > 0;
      var furySub = furyOn
        ? "🔥 " + Math.ceil(app.furyRemaining) + "s"
        : app.furyCooldown > 0
          ? "⏳ " + Math.ceil(app.furyCooldown) + "s"
          : "⚡ Ready [1]";
      this.drawDockCard(
        ctx,
        x0,
        y,
        w,
        h,
        0,
        "Bellows",
        "Fury",
        furySub,
        furyOn ? "#B45309" : app.furyCooldown > 0 ? "#4C1D24" : "#991B1B",
        "#FDE047"
      );
      this.registerHit("BTN_SKILL_FURY", x0, y, w, h);

      var x1 = x0 + (w + gap);
      var drgUnlocked = app.profile.fireDragonUnlocked;
      var drgSub =
        app.dragonWaveLeft > 0
          ? "🐉 Soaring"
          : !drgUnlocked
            ? app.profile.freeDragonTrialLeft > 0
              ? "🐉 Trial [2]"
              : "⚒️ " + app.getDragonForgeCost() + " Ag"
            : app.dragonCooldown > 0
              ? "⏳ " + Math.ceil(app.dragonCooldown) + "s"
              : "🐉 Cast [2]";
      this.drawDockCard(
        ctx,
        x1,
        y,
        w,
        h,
        1,
        "Dragon",
        "Surge",
        drgSub,
        drgUnlocked ? "#7C2D12" : "#6B21A8",
        "#FEF08A"
      );
      this.registerHit("BTN_SKILL_DRAGON", x1, y, w, h);

      var x2 = x0 + (w + gap) * 2;
      var dblOn = app.doubleTipsRemaining > 0;
      var dblSub = dblOn
        ? "🧧 " + Math.ceil(app.doubleTipsRemaining) + "s"
        : app.encoreCooldown > 0
          ? "⏳ " + Math.ceil(app.encoreCooldown) + "s"
          : "✨ 2× Ag [3]";
      this.drawDockCard(
        ctx,
        x2,
        y,
        w,
        h,
        2,
        "Patron",
        "Encore",
        dblSub,
        dblOn ? "#065F46" : "#78350F",
        "#FBBF24"
      );
      this.registerHit("BTN_SKILL_ENCORE", x2, y, w, h);

      var x3 = x0 + (w + gap) * 3;
      var canBuy =
        app.pendingBonusChest >= 40 ||
        app.profile.walletCoins >= app.getUpgradeCost("bat") ||
        app.profile.walletCoins >= app.getUpgradeCost("furnace") ||
        app.profile.walletCoins >= app.getUpgradeCost("bellows") ||
        app.profile.walletCoins >= app.getUpgradeCost("audience");
      this.drawDockCard(
        ctx,
        x3,
        y,
        w,
        h,
        7,
        "Master",
        "Forge",
        canBuy ? "● Ready [4]" : app.profile.walletCoins + " Ag",
        "#3B1219",
        canBuy ? "#4ADE80" : "#F59E0B"
      );
      this.registerHit("OPEN_UPGRADE", x3, y, w, h);
    },

    drawDockCard: function (ctx, x, y, w, h, iconCell, line1, line2, subText, bg, border) {
      fillRoundRect(ctx, x, y, w, h, 15, bg);
      strokeRoundRect(ctx, x, y, w, h, 15, border, 1.9);
      this.drawPropIcon(ctx, iconCell, x + 5, y + 7, 29);
      ctx.textAlign = "left";
      ctx.fillStyle = "#FFFBEB";
      ctx.font = "bold 10.2px " + FONT_SANS;
      ctx.fillText(line1, x + 36, y + 19, w - 40);
      ctx.fillText(line2, x + 36, y + 31.5, w - 40);

      fillRoundRect(ctx, x + 6, y + 41, w - 12, 20, 8, "rgba(15, 6, 12, 0.58)");
      ctx.textAlign = "center";
      ctx.fillStyle = "#FEF08A";
      ctx.font = "bold 9.5px " + FONT_SANS;
      ctx.fillText(subText, x + w * 0.5, y + 54.5, w - 16);
    },

    drawBottomThumbChargeBar: function (ctx, app) {
      if (!app.isCharging && app.tutorialHintTimer <= 0) return;
      var trackX = 124;
      var trackY = 615;
      var trackW = 138;
      var norm = clampVal(app.aimAngle / 0.68, -1, 1);
      var knobX = trackX + trackW * 0.5 + norm * (trackW * 0.43);

      ctx.save();
      ctx.globalAlpha = app.isCharging ? 0.95 : 0.62;
      fillRoundRect(ctx, trackX, trackY - 4, trackW, 8, 4, "rgba(20, 7, 13, 0.92)");
      if (app.isCharging && app.chargeRatio > 0) {
        var railGrad = ctx.createLinearGradient(trackX, 0, trackX + trackW, 0);
        railGrad.addColorStop(0, "#EA580C");
        railGrad.addColorStop(1, "#FEF08A");
        fillRoundRect(ctx, trackX + 1.5, trackY - 2.5, (trackW - 3) * app.chargeRatio, 5, 2.5, railGrad);
      }
      strokeRoundRect(ctx, trackX, trackY - 4, trackW, 8, 4, "rgba(253, 224, 71, 0.72)", 1.0);

      ctx.fillStyle = "#EA580C";
      ctx.beginPath();
      ctx.arc(knobX, trackY, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FEF08A";
      ctx.lineWidth = 2.0;
      ctx.stroke();

      var hintA = (app.dragHintAlpha !== undefined ? app.dragHintAlpha : 1.0) * (app.isCharging ? 1.0 : Math.min(1, app.tutorialHintTimer));
      if (hintA > 0.04) {
        ctx.globalAlpha = hintA * 0.92;
        fillRoundRect(ctx, 121, 586, 144, 15, 7.5, "rgba(24, 8, 14, 0.88)");
        strokeRoundRect(ctx, 121, 586, 144, 15, 7.5, "rgba(253, 224, 71, 0.55)", 0.9);
        ctx.textAlign = "center";
        ctx.fillStyle = "#FEF08A";
        ctx.font = "bold 8.5px " + FONT_SANS;
        ctx.fillText("◁ Aim Arc · Release / Space ▷", 193, 596.6, 136);
      }
      ctx.restore();
    },

    drawThumbTutorial: function (ctx, app) {
      var t = app.elapsedTime;
      var fade = Math.min(1, app.tutorialHintTimer / 0.45);
      var hx = 195 + Math.sin(t * 3.2) * 52;
      var hy = 468;
      ctx.save();
      ctx.globalAlpha = fade * 0.94;
      fillRoundRect(ctx, 36, hy - 16, 318, 32, 16, "rgba(24, 9, 15, 0.88)");
      strokeRoundRect(ctx, 36, hy - 16, 318, 32, 16, "#FDE047", 1.5);
      ctx.textAlign = "center";
      ctx.fillStyle = "#FEF08A";
      ctx.font = "bold 10.6px " + FONT_SANS;
      var tutText = this.view.isWidescreen
        ? "⇄ Hold Mouse or Space to Heat · Release to Strike Stars"
        : "⇄ Hold & Slide Below to Heat · Release to Strike Stars";
      ctx.fillText(tutText, 195, hy + 4.2, 302);

      ctx.beginPath();
      ctx.arc(hx, 520, 13, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(253, 224, 71, 0.24)";
      ctx.fill();
      ctx.strokeStyle = "#FDE047";
      ctx.lineWidth = 2.0;
      ctx.stroke();
      ctx.restore();
    },

    drawFloatingTexts: function (ctx) {
      for (var i = 0; i < this.floatingTexts.length; i++) {
        var ft = this.floatingTexts[i];
        var a = Math.min(1, ft.life / (ft.maxLife * 0.45));
        ctx.save();
        ctx.globalAlpha = a * 0.96;
        ctx.font = "bold " + (ft.big ? 13.5 : 12) + "px " + FONT_SANS;
        ctx.textAlign = "center";
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = "rgba(15, 6, 12, 0.94)";
        var cx = Math.max(92, Math.min(DESIGN_W - 92, ft.x));
        ctx.strokeText(ft.text, cx, ft.y, 260);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, cx, ft.y, 260);
        ctx.restore();
      }
    },

    drawTopNonBlockingRibbon: function (ctx) {
      var msg = "";
      var accent = "#FDE047";
      var alpha = 0;

      if (this.seamlessBannerTimer > 0 && this.seamlessBannerText) {
        msg = this.seamlessBannerText;
        accent = this.seamlessBannerAccent;
        var elapsed = this.seamlessBannerMax - this.seamlessBannerTimer;
        alpha = Math.min(1, elapsed / 0.18, this.seamlessBannerTimer / 0.45);
      } else if (this.toastTimer > 0 && this.toastMsg) {
        msg = this.toastMsg;
        accent = "#FBBF24";
        alpha = Math.min(1, this.toastTimer / 0.35);
      }
      if (!msg || alpha <= 0.02) return;

      var y = -36;
      ctx.save();
      ctx.globalAlpha = alpha * 0.95;
      fillRoundRect(ctx, 14, y, 362, 28, 14, "rgba(32, 10, 16, 0.93)");
      strokeRoundRect(ctx, 14, y, 362, 28, 14, accent, 1.5);
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFBEB";
      ctx.font = "bold 10.8px " + FONT_SANS;
      ctx.fillText(msg, 195, y + 18.2, 344);
      ctx.restore();
    },

    drawButton: function (ctx, x, y, w, h, label, bg, border, fontSize) {
      fillRoundRect(ctx, x, y, w, h, 14, bg);
      strokeRoundRect(ctx, x, y, w, h, 14, border, 1.8);
      ctx.fillStyle = "#FFFBEB";
      var fs = fontSize || 14;
      ctx.font = "bold " + fs + "px " + FONT_SANS;
      ctx.textAlign = "center";
      ctx.fillText(label, x + w * 0.5, y + h * 0.5 + fs * 0.35, w - 14);
    },

    drawActiveModal: function (ctx, app) {
      if (!app.modal) return;
      this.hitZones = [];

      var rdpr = this.view.renderDpr || this.view.dpr || 1;
      ctx.save();
      ctx.setTransform(rdpr, 0, 0, rdpr, 0, 0);
      if (app.modal === "UPGRADE" || app.modal === "RESULT") {
        var mGrad = ctx.createLinearGradient(0, 0, 0, this.view.cssH);
        mGrad.addColorStop(0.0, "rgba(10, 6, 18, 0.20)");
        mGrad.addColorStop(0.32, "rgba(10, 6, 18, 0.42)");
        mGrad.addColorStop(0.55, "rgba(9, 5, 16, 0.78)");
        mGrad.addColorStop(1.0, "rgba(8, 4, 14, 0.88)");
        ctx.fillStyle = mGrad;
      } else {
        ctx.fillStyle = "rgba(8, 4, 14, 0.82)";
      }
      ctx.fillRect(0, 0, this.view.cssW, this.view.cssH);
      ctx.restore();

      if (app.modal === "PAUSE") this.drawPauseModal(ctx, app);
      else if (app.modal === "LEVEL_SELECT") this.drawLevelSelectModal(ctx, app);
      else if (app.modal === "UPGRADE") this.drawUpgradeModal(ctx, app);
      else if (app.modal === "RESULT") this.drawResultModal(ctx, app);
      else if (app.modal === "LORE") this.drawLoreModal(ctx, app);
      else if (app.modal === "CONTROLS") this.drawControlsModal(ctx, app);
    },

    drawPauseModal: function (ctx, app) {
      var px = 30;
      var py = 86;
      var pw = 330;
      var ph = 504;

      fillRoundRect(ctx, px, py, pw, ph, 24, "#2B0E16");
      strokeRoundRect(ctx, px, py, pw, ph, 24, "#F59E0B", 3);
      fillRoundRect(ctx, px + 10, py + 10, pw - 20, ph - 20, 18, "rgba(56, 18, 26, 0.96)");

      ctx.textAlign = "center";
      ctx.fillStyle = "#FEF08A";
      ctx.font = "bold 20px " + FONT_SERIF;
      ctx.fillText("⏸ Tend the Crucible", px + pw * 0.5, py + 50, pw - 40);

      ctx.fillStyle = "#FDE68A";
      ctx.font = "12.5px " + FONT_SANS;
      ctx.fillText(app.levelCfg.watchTag + ' · "' + app.levelCfg.title + '"', px + pw * 0.5, py + 76, pw - 40);

      var items = [
        { id: "PAUSE_RESUME", label: "▶️ Resume Night Watch", bg: "#EA580C", border: "#FEF08A" },
        { id: "PAUSE_RESTART", label: "🔄 Rekindle This Night", bg: "#7C2D12", border: "#F59E0B" },
        { id: "PAUSE_LEVELS", label: "🏮 Select Night (1–15)", bg: "#78350F", border: "#F59E0B" },
        { id: "OPEN_LORE", label: "📜 Heritage Lore Codex", bg: "#6B21A8", border: "#FDE047" },
        { id: "PAUSE_HOME", label: "🏠 Return to Wharf", bg: "#4C1D24", border: "#F59E0B" },
      ];

      for (var i = 0; i < items.length; i++) {
        var bx = px + 28;
        var by = py + 104 + i * 73;
        var bw = pw - 56;
        var bh = 55;
        this.drawButton(ctx, bx, by, bw, bh, items[i].label, items[i].bg, items[i].border, 14.5);
        this.registerHit(items[i].id, bx, by, bw, bh);
      }
    },

    drawLevelSelectModal: function (ctx, app) {
      var px = 16;
      var py = 34;
      var pw = 358;
      var ph = 630;

      fillRoundRect(ctx, px, py, pw, ph, 22, "#2B0E16");
      strokeRoundRect(ctx, px, py, pw, ph, 22, "#F59E0B", 2.8);

      ctx.textAlign = "left";
      ctx.fillStyle = "#FEF08A";
      ctx.font = "bold 18.5px " + FONT_SERIF;
      ctx.fillText("🏮 Fifteen Lantern Nights", px + 20, py + 38, pw - 90);

      ctx.fillStyle = "#FDE68A";
      ctx.font = "11.2px " + FONT_SANS;
      ctx.fillText("Lit through Night " + app.profile.highestUnlockedLevel + " / 15 · Seamless ascension on clear", px + 20, py + 60, pw - 90);

      this.drawButton(ctx, px + pw - 58, py + 14, 44, 44, "×", "#7F1D1D", "#FBBF24", 22);
      this.registerHit("CLOSE_LEVELS", px + pw - 58, py + 14, 44, 44);

      for (var i = 0; i < IronFlower.LEVELS.length; i++) {
        var lv = IronFlower.LEVELS[i];
        var col = i % 3;
        var row = Math.floor(i / 3);
        var cx = px + 16 + col * 111;
        var cy = py + 82 + row * 104;
        var cw = 104;
        var ch = 94;
        var unlocked = lv.id <= app.profile.highestUnlockedLevel;
        var stars = Number(app.profile.levelStars[lv.id] || 0);

        fillRoundRect(
          ctx,
          cx,
          cy,
          cw,
          ch,
          14,
          unlocked ? (lv.id === app.currentLevelId ? "#9A3412" : "#4C1D24") : "rgba(18, 9, 15, 0.88)"
        );
        strokeRoundRect(
          ctx,
          cx,
          cy,
          cw,
          ch,
          14,
          unlocked ? (lv.id === app.currentLevelId ? "#FEF08A" : "#F59E0B") : "rgba(180, 83, 9, 0.28)",
          unlocked ? 1.8 : 1
        );

        ctx.textAlign = "center";
        ctx.fillStyle = unlocked ? "#FDE68A" : "rgba(254, 243, 199, 0.35)";
        ctx.font = "bold 10.2px " + FONT_SANS;
        ctx.fillText(lv.watchTag, cx + cw * 0.5, cy + 20, cw - 10);

        ctx.fillStyle = unlocked ? "#FFFBEB" : "rgba(254, 243, 199, 0.30)";
        ctx.font = "bold 10.4px " + FONT_SANS;
        ctx.fillText(unlocked ? lv.title : "🔒 Unkindled", cx + cw * 0.5, cy + 42, cw - 10);

        ctx.fillStyle = unlocked ? "#FCD34D" : "rgba(254, 243, 199, 0.25)";
        ctx.font = "9.8px " + FONT_SANS;
        ctx.fillText("Fervor " + lv.targetHype, cx + cw * 0.5, cy + 61, cw - 10);

        if (unlocked) {
          var starStr = (stars >= 1 ? "★" : "☆") + (stars >= 2 ? "★" : "☆") + (stars >= 3 ? "★" : "☆");
          ctx.fillStyle = stars > 0 ? "#FDE047" : "rgba(253, 224, 71, 0.4)";
          ctx.font = "bold 13px " + FONT_SANS;
          ctx.fillText(starStr, cx + cw * 0.5, cy + 82);
          this.registerHit("SELECT_LEVEL", cx, cy, cw, ch, lv.id);
        }
      }
    },

    drawUpgradeModal: function (ctx, app) {
      var px = 14;
      var py = 126;
      var pw = 362;
      var ph = 562;

      fillRoundRect(ctx, px, py, pw, ph, 22, "rgba(43, 14, 22, 0.95)");
      strokeRoundRect(ctx, px, py, pw, ph, 22, "#F59E0B", 2.6);
      fillRoundRect(ctx, px + 7, py + 7, pw - 14, ph - 14, 18, "rgba(46, 15, 23, 0.95)");

      ctx.textAlign = "left";
      ctx.fillStyle = "#FEF08A";
      ctx.font = "bold 17.5px " + FONT_SERIF;
      ctx.fillText("⚒️ Master Forge Workshop", px + 18, py + 34, pw - 86);

      this.drawPropIcon(ctx, 3, px + 18, py + 41, 21);
      ctx.fillStyle = "#FDE68A";
      ctx.font = "bold 11.5px " + FONT_SANS;
      var watchCfg = IronFlower.getLevelConfig(app.currentLevelId);
      ctx.fillText(
        "Silver: " + app.profile.walletCoins + " Ag  |  " + watchCfg.watchTag + " · " + watchCfg.title,
        px + 44,
        py + 56,
        pw - 108
      );

      this.drawButton(ctx, px + pw - 56, py + 12, 44, 44, "×", "#7F1D1D", "#FBBF24", 22);
      this.registerHit("CLOSE_MODAL", px + pw - 56, py + 12, 44, 44);

      var boxY = py + 68;
      var cofferAmt = Math.round(app.pendingBonusChest || 0);
      var cofferReady = cofferAmt >= 40;
      var boxGrad = ctx.createLinearGradient(px + 14, boxY, px + pw - 14, boxY + 88);
      boxGrad.addColorStop(0, "rgba(153, 27, 27, 0.95)");
      boxGrad.addColorStop(1, "rgba(120, 53, 15, 0.95)");
      fillRoundRect(ctx, px + 14, boxY, pw - 28, 88, 15, boxGrad);
      strokeRoundRect(ctx, px + 14, boxY, pw - 28, 88, 15, "#FEF08A", 1.9);

      this.drawPropIcon(ctx, 2, px + 18, boxY + 10, 42);
      ctx.textAlign = "left";
      ctx.fillStyle = "#FEF08A";
      ctx.font = "bold 12.5px " + FONT_SANS;
      ctx.fillText("🧧 Festival Patron Coffer: +" + cofferAmt + " Silver", px + 65, boxY + 26, pw - 84);
      ctx.fillStyle = "#FDE68A";
      ctx.font = "10.5px " + FONT_SANS;
      ctx.fillText("Fills automatically as falling stars ignite sky & lotus lanterns.", px + 65, boxY + 43, pw - 84);

      this.drawButton(
        ctx,
        px + 20,
        boxY + 52,
        156,
        28,
        cofferReady ? "🧧 Claim +" + cofferAmt + " Ag" : "⏳ Min 40 Ag (" + cofferAmt + ")",
        cofferReady ? "#15803D" : "#44403C",
        cofferReady ? "#86EFAC" : "#A8A29E",
        11
      );
      this.registerHit("BTN_CLAIM_COFFER", px + 20, boxY + 49, 156, 34);

      var drgBtnTxt = app.profile.fireDragonUnlocked
        ? "🐉 Cast Nine-Dragon Surge"
        : app.profile.freeDragonTrialLeft > 0
          ? "🐉 Free Trial Surge"
          : "⚒️ Forge Dragon (" + app.getDragonForgeCost() + " Ag)";
      this.drawButton(ctx, px + 186, boxY + 52, 156, 28, drgBtnTxt, "#9A3412", "#FEF08A", 10.8);
      this.registerHit("BTN_SKILL_DRAGON", px + 186, boxY + 49, 156, 34);

      var tracks = ["bat", "furnace", "bellows", "audience"];
      for (var i = 0; i < tracks.length; i++) {
        var key = tracks[i];
        var def = IronFlower.UPGRADE_DEFS[key];
        var lv = app.profile[def.key] || 1;
        var cost = app.getUpgradeCost(key);
        var cy = py + 166 + i * 90;

        fillRoundRect(ctx, px + 14, cy, pw - 28, 82, 14, "rgba(62, 20, 28, 0.94)");
        strokeRoundRect(ctx, px + 14, cy, pw - 28, 82, 14, "rgba(245, 158, 11, 0.55)", 1.4);

        this.drawPropIcon(ctx, def.iconCell, px + 18, cy + 12, 40);

        ctx.textAlign = "left";
        ctx.fillStyle = "#FFFBEB";
        ctx.font = "bold 13px " + FONT_SANS;
        ctx.fillText(def.title + "  Lv." + lv + "/" + def.maxLevel, px + 64, cy + 25, pw - 82);

        ctx.fillStyle = "#FDE68A";
        ctx.font = "10.8px " + FONT_SANS;
        ctx.fillText(def.desc(lv), px + 64, cy + 43, pw - 82);

        var maxed = !isFinite(cost);
        var afford = !maxed && app.profile.walletCoins >= cost;
        var btnLabel = maxed ? "Grandmaster" : "Forge · " + cost + " Ag";
        this.drawButton(
          ctx,
          px + pw - 152,
          cy + 49,
          128,
          26,
          btnLabel,
          maxed ? "#44403C" : afford ? "#15803D" : "#78350F",
          maxed ? "#78716C" : afford ? "#86EFAC" : "#F59E0B",
          11
        );
        if (!maxed) {
          this.registerHit("BUY_UPGRADE", px + pw - 152, cy + 46, 128, 32, key);
        }
      }

      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(254, 243, 199, 0.78)";
      ctx.font = "10.5px " + FONT_SANS;
      ctx.fillText("Permanent artisan upgrades carry across all 15 festival nights.", px + pw * 0.5, py + ph - 14, pw - 36);
    },

    drawLoreModal: function (ctx, app) {
      var px = 16;
      var py = 46;
      var pw = 358;
      var ph = 612;
      var cards = IronFlower.HERITAGE_CARDS || [];

      fillRoundRect(ctx, px, py, pw, ph, 22, "rgba(38, 12, 20, 0.97)");
      strokeRoundRect(ctx, px, py, pw, ph, 22, "#F59E0B", 2.8);

      ctx.textAlign = "left";
      ctx.fillStyle = "#FEF08A";
      ctx.font = "bold 18px " + FONT_SERIF;
      ctx.fillText("📜 Dashuhua Heritage Codex", px + 20, py + 38, pw - 86);

      ctx.fillStyle = "#FDBA74";
      ctx.font = "11px " + FONT_SANS;
      ctx.fillText("1,000 Years of 1600°C Molten-Iron Pyrotechnics", px + 20, py + 58, pw - 86);

      this.drawButton(ctx, px + pw - 58, py + 14, 44, 44, "×", "#7F1D1D", "#FBBF24", 22);
      this.registerHit("CLOSE_MODAL", px + pw - 58, py + 14, 44, 44);

      for (var i = 0; i < cards.length; i++) {
        var c = cards[i];
        var cy = py + 76 + i * 118;
        fillRoundRect(ctx, px + 14, cy, pw - 28, 108, 14, "rgba(58, 19, 27, 0.92)");
        strokeRoundRect(ctx, px + 14, cy, pw - 28, 108, 14, "rgba(251, 191, 36, 0.48)", 1.2);

        this.drawPropIcon(ctx, c.iconCell, px + 22, cy + 12, 36);
        ctx.textAlign = "left";
        ctx.fillStyle = "#FDE047";
        ctx.font = "bold 9px " + FONT_SANS;
        ctx.fillText(c.chapter + " · " + c.subtitle, px + 66, cy + 23, pw - 92);

        ctx.fillStyle = "#FFFBEB";
        ctx.font = "bold 13.5px " + FONT_SERIF;
        ctx.fillText(c.title, px + 66, cy + 41, pw - 92);

        ctx.fillStyle = "rgba(255, 251, 235, 0.88)";
        ctx.font = "10.6px " + FONT_SANS;
        drawWrappedText(ctx, c.body, px + 22, cy + 62, pw - 44, 14.5, 3);
      }

      this.drawButton(ctx, px + 24, py + ph - 54, pw - 48, 40, "🔥 Return to the Canal Forge", "#EA580C", "#FEF08A", 13.5);
      this.registerHit("CLOSE_MODAL", px + 24, py + ph - 54, pw - 48, 40);
    },

    drawControlsModal: function (ctx) {
      var px = 20;
      var py = 96;
      var pw = 350;
      var ph = 516;

      fillRoundRect(ctx, px, py, pw, ph, 22, "rgba(38, 12, 20, 0.97)");
      strokeRoundRect(ctx, px, py, pw, ph, 22, "#F59E0B", 2.8);

      ctx.textAlign = "left";
      ctx.fillStyle = "#FEF08A";
      ctx.font = "bold 18.5px " + FONT_SERIF;
      ctx.fillText("⌨️ Artisan Forge Controls", px + 20, py + 40, pw - 86);

      ctx.fillStyle = "#FDBA74";
      ctx.font = "11px " + FONT_SANS;
      ctx.fillText("16:9 Desktop Widescreen & 9:16 Mobile Touch", px + 20, py + 60, pw - 86);

      this.drawButton(ctx, px + pw - 58, py + 14, 44, 44, "×", "#7F1D1D", "#FBBF24", 22);
      this.registerHit("CLOSE_MODAL", px + pw - 58, py + 14, 44, 44);

      var guides = [
        ["🖱️ Desktop Mouse", "Hold Left Click to ladle & heat (1600K -> 2200K). Drag or move cursor to aim the parabolic arc; release to strike."],
        ["⌨️ Spacebar + A / D", "Hold SPACEBAR to heat the crucible and release to launch. Steer angle smoothly with A / D or Left / Right Arrows."],
        ["📱 Mobile Single-Thumb", "Hold & slide horizontally in the lower wharf comfort zone—zero finger occlusion over the bridge or night sky."],
        ["🏮 Lanterns & Combos", "Shatter sky lanterns (+-24° pendulum) and ignite river lotuses with falling star rain to multiply Fervor & Silver."],
        ["⚡ Hotkeys 1–4 · E · L · M", "1: Bellows Fury · 2: Dragon Surge · 3: Patron Encore · 4: Master Forge · E: 28-Star Salvo · L: Lore · M: Mute."],
      ];

      for (var i = 0; i < guides.length; i++) {
        var gy = py + 82 + i * 74;
        fillRoundRect(ctx, px + 16, gy, pw - 32, 66, 12, "rgba(58, 19, 27, 0.92)");
        strokeRoundRect(ctx, px + 16, gy, pw - 32, 66, 12, "rgba(251, 191, 36, 0.4)", 1);
        ctx.fillStyle = "#FEF08A";
        ctx.font = "bold 11.5px " + FONT_SANS;
        ctx.fillText(guides[i][0], px + 26, gy + 20, pw - 52);
        ctx.fillStyle = "rgba(255, 251, 235, 0.88)";
        ctx.font = "10.5px " + FONT_SANS;
        drawWrappedText(ctx, guides[i][1], px + 26, gy + 38, pw - 52, 13.5, 2);
      }

      this.drawButton(ctx, px + 24, py + ph - 54, pw - 48, 40, "🔥 Ready to Strike", "#EA580C", "#FEF08A", 14);
      this.registerHit("CLOSE_MODAL", px + 24, py + ph - 54, pw - 48, 40);
    },

    drawResultModal: function (ctx, app) {
      var px = 24;
      var py = 142;
      var pw = 342;
      var ph = 478;
      var targetHype = app.activeTargetHype || app.levelCfg.targetHype;
      var peakAppraisal = IronFlower.getComboAppraisal(app.maxCombo);

      fillRoundRect(ctx, px, py, pw, ph, 24, "rgba(43, 14, 22, 0.95)");
      strokeRoundRect(ctx, px, py, pw, ph, 24, "#F59E0B", 3);

      ctx.textAlign = "center";
      ctx.fillStyle = "#FEF08A";
      ctx.font = "bold 20px " + FONT_SERIF;
      ctx.fillText("🏮 Night Watch Concluded", px + pw * 0.5, py + 48, pw - 36);

      fillRoundRect(ctx, px + 20, py + 68, pw - 40, 122, 16, "rgba(56, 18, 26, 0.94)");
      strokeRoundRect(ctx, px + 20, py + 68, pw - 40, 122, 16, "rgba(245, 158, 11, 0.45)", 1.2);
      ctx.fillStyle = "#FFFBEB";
      ctx.font = "bold 13.5px " + FONT_SANS;
      ctx.fillText(app.levelCfg.watchTag + " Fervor: " + app.stageHype + " / " + targetHype, px + pw * 0.5, py + 98, pw - 56);
      ctx.fillStyle = "#FDE047";
      ctx.font = "bold 12.8px " + FONT_SANS;
      ctx.fillText("Patron Silver: +" + app.roundEarnedCoins + " Ag · Peak " + app.maxCombo + "× Streak", px + pw * 0.5, py + 124, pw - 56);
      ctx.fillStyle = "#FDBA74";
      ctx.font = "bold 11px " + FONT_SANS;
      ctx.fillText(
        peakAppraisal ? 'Verse Rank: "' + peakAppraisal.label + '"' : "Stoke the bellows higher to reach white-hot crown!",
        px + pw * 0.5,
        py + 150,
        pw - 56
      );
      ctx.fillStyle = "rgba(254, 243, 199, 0.8)";
      ctx.font = "10.5px " + FONT_SANS;
      ctx.fillText("Ignite a Final Bellows Encore for +35s & a 28-Star Salvo!", px + pw * 0.5, py + 174, pw - 56);

      var encoreAvail = !app.encoreUsedThisNight;
      this.drawButton(
        ctx,
        px + 24,
        py + 210,
        pw - 48,
        54,
        encoreAvail ? "🔥 Final Bellows Encore (+35s & 28-Star Salvo)" : "⏳ Final Encore Spent This Watch",
        encoreAvail ? "#15803D" : "#44403C",
        encoreAvail ? "#FEF08A" : "#78716C",
        13
      );
      if (encoreAvail) {
        this.registerHit("RESULT_FINAL_ENCORE", px + 24, py + 210, pw - 48, 54);
      }

      this.drawButton(ctx, px + 24, py + 280, pw - 48, 50, "🔄 Rekindle " + app.levelCfg.watchTag, "#EA580C", "#FBBF24", 14.5);
      this.registerHit("PAUSE_RESTART", px + 24, py + 280, pw - 48, 50);

      this.drawButton(ctx, px + 24, py + 346, pw - 48, 46, "⚒️ Master Forge Workshop", "#78350F", "#F59E0B", 13.5);
      this.registerHit("OPEN_UPGRADE", px + 24, py + 346, pw - 48, 46);

      this.drawButton(ctx, px + 24, py + 406, 142, 46, "📜 Craft Lore", "#6B21A8", "#FDE047", 13);
      this.registerHit("OPEN_LORE", px + 24, py + 406, 142, 46);

      this.drawButton(ctx, px + pw - 166, py + 406, 142, 46, "🏠 Wharf Home", "#4C1D24", "#F59E0B", 13);
      this.registerHit("PAUSE_HOME", px + pw - 166, py + 406, 142, 46);
    },

    render2DScene: function () {
      var ctx = this.offCtx;
      var app = IronFlower.app;
      if (!ctx || !app) return;

      var v = this.view;
      var rdpr = v.renderDpr || v.dpr || 1;
      this.hitZones = [];

      ctx.save();
      ctx.setTransform(rdpr, 0, 0, rdpr, 0, 0);
      this.drawFullScreenAtmosphere(ctx);

      ctx.translate(v.offsetX + this.shakeX, v.offsetY + this.shakeY);
      ctx.scale(v.scale, v.scale);

      this.drawDesignStageBackdrop(ctx);
      this.drawRealtimeRiverReflections(ctx);
      this.drawIronFlowerCanopies(ctx);

      if (app.scene === "HOME") {
        this.drawHomeScene(ctx, app);
      } else {
        this.drawPlayingScene(ctx, app);
      }

      this.drawTopNonBlockingRibbon(ctx);

      // Draw 16:9 Desktop Widescreen Heritage & Telemetry Wings before modal overlay
      this.drawWidescreenWings(ctx, app);

      if (!app.modal) {
        this.drawForegroundBokehEmbers(ctx, app);
      }

      if (app.modal) {
        ctx.setTransform(rdpr, 0, 0, rdpr, 0, 0);
        ctx.translate(v.offsetX, v.offsetY);
        ctx.scale(v.scale, v.scale);
        this.drawActiveModal(ctx, app);
      }

      ctx.restore();
    },

    enableDirect2DFallback: function () {
      if (this.useDirect2D) return;
      this.useDirect2D = true;
      if (this.offCanvas && this.offCanvas.style) {
        this.offCanvas.style.display = "block";
      }
      if (window.canvas && window.canvas.style && window.canvas !== this.offCanvas) {
        window.canvas.style.display = "none";
      }
    },

    ensureGlPipeline: function (gl) {
      if (this.glResources && this.glResources.gl === gl) return this.glResources;

      var isWebGL2 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;
      var vsSrc = isWebGL2
        ? "#version 300 es\n" +
          "in vec2 aPos;\n" +
          "in vec2 aUv;\n" +
          "out vec2 vUv;\n" +
          "void main() {\n" +
          "  vUv = aUv;\n" +
          "  gl_Position = vec4(aPos, 0.0, 1.0);\n" +
          "}\n"
        : "attribute vec2 aPos;\n" +
          "attribute vec2 aUv;\n" +
          "varying vec2 vUv;\n" +
          "void main() {\n" +
          "  vUv = aUv;\n" +
          "  gl_Position = vec4(aPos, 0.0, 1.0);\n" +
          "}\n";

      var fsSrc = isWebGL2
        ? "#version 300 es\n" +
          "precision mediump float;\n" +
          "in vec2 vUv;\n" +
          "uniform sampler2D uTex;\n" +
          "out vec4 fragColor;\n" +
          "void main() {\n" +
          "  fragColor = texture(uTex, vUv);\n" +
          "}\n"
        : "precision mediump float;\n" +
          "varying vec2 vUv;\n" +
          "uniform sampler2D uTex;\n" +
          "void main() {\n" +
          "  gl_FragColor = texture2D(uTex, vUv);\n" +
          "}\n";

      function compile(type, src) {
        var sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        return sh;
      }

      var prog = gl.createProgram();
      var vs = compile(gl.VERTEX_SHADER, vsSrc);
      var fs = compile(gl.FRAGMENT_SHADER, fsSrc);
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);

      var quad = new Float32Array([-1, 1, 0, 0, -1, -1, 0, 1, 1, 1, 1, 0, -1, -1, 0, 1, 1, -1, 1, 1, 1, 1, 1, 0]);
      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

      var tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      this.glResources = {
        gl: gl,
        program: prog,
        buffer: buf,
        texture: tex,
        aPos: gl.getAttribLocation(prog, "aPos"),
        aUv: gl.getAttribLocation(prog, "aUv"),
        uTex: gl.getUniformLocation(prog, "uTex"),
      };
      return this.glResources;
    },

    blitToWebGL: function (gl) {
      if (!this.offCanvas) return;
      if (!gl || this.useDirect2D) {
        this.enableDirect2DFallback();
        return;
      }

      try {
        var res = this.ensureGlPipeline(gl);
        gl.viewport(0, 0, gl.drawingBufferWidth || window.canvas.width, gl.drawingBufferHeight || window.canvas.height);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.CULL_FACE);

        gl.useProgram(res.program);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, res.texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        var ow = this.offCanvas.width;
        var oh = this.offCanvas.height;
        if (res.texW !== ow || res.texH !== oh) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.offCanvas);
          res.texW = ow;
          res.texH = oh;
        } else {
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.offCanvas);
        }
        gl.uniform1i(res.uTex, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, res.buffer);
        gl.enableVertexAttribArray(res.aPos);
        gl.vertexAttribPointer(res.aPos, 2, gl.FLOAT, false, 16, 0);
        gl.enableVertexAttribArray(res.aUv);
        gl.vertexAttribPointer(res.aUv, 2, gl.FLOAT, false, 16, 8);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
      } catch (err) {
        // Automatic taint-safe Direct-2D fallback when opened directly via file://
        this.enableDirect2DFallback();
      }
    },

    renderFrame: function (gl) {
      var t = nowMs();
      var dt = this.lastFrameMs > 0 ? (t - this.lastFrameMs) / 1000 : 1 / 60;
      this.lastFrameMs = t;
      if (dt > 0.001 && dt < 0.25) {
        this.fpsSmooth = this.fpsSmooth * 0.9 + (1 / dt) * 0.1;
        if (this.fpsSmooth < 46) {
          this.perfLowFrames++;
          this.perfHighFrames = 0;
          if (this.perfLowFrames >= 24 && this.perfTier > 0) {
            this.perfTier = 0;
            this.perfLowFrames = 0;
          }
        } else if (this.fpsSmooth > 56) {
          this.perfHighFrames++;
          this.perfLowFrames = 0;
          if (this.perfHighFrames >= 90 && this.perfTier < 1) {
            this.perfTier = 1;
            this.perfHighFrames = 0;
          }
        }
      }

      if (IronFlower.app) {
        IronFlower.app.step(dt);
      }
      this.updateLayout(window.canvas);
      this.stepEffects(Math.min(0.08, Math.max(0, dt)));
      this.render2DScene();
      this.blitToWebGL(gl);
    },
  };

  IronFlower.renderer = renderer;
  renderer.init();
})();
