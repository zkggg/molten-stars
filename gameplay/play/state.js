/**
 * gameplay/play/state.js — Molten Stars: 1600°C Iron Fireworks
 * Core Artisan State Machine, Parabolic Charge-Strike Kinematics,
 * 3D Forced-Pendulum & 5-Node Verlet Tassel Physics, Layered Acoustics & Forge Skills.
 * Pure standalone browser edition — zero platform SDKs, zero ads.
 */

(function () {
  var IronFlower = (window.IronFlower = window.IronFlower || {});
  var SAVE_KEY = "molten_stars_chroma_s2_v1";
  var DRAGON_FORGE_COST = 150;

  var AUDIO_PATHS = {
    bgm: "res/Audio/river-heritage-bgm.mp3",
    ladle: "res/Audio/ladle-sizzle-01.mp3",
    strikeA: "res/Audio/bat-strike-01.mp3",
    strikeB: "res/Audio/bat-strike-02.mp3",
    bloom: "res/Audio/iron-bloom-heavy.mp3",
    quench: "res/Audio/spark-quench-01.mp3",
    dragon: "res/Audio/fire-dragon-roar.mp3",
    bravo: "res/Audio/crowd-bravo-01.mp3",
    coin: "res/Audio/bounty-coin-01.mp3",
    tap: "res/Audio/ui-tap-01.mp3",
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  var COMBO_MILESTONES = { 3: true, 6: true, 10: true, 15: true, 22: true };

  var app = {
    scene: "HOME",
    modal: null,
    modalReturnTo: null,
    loreIndex: 0,

    elapsedTime: 0,
    currentLevelId: 1,
    endlessRound: 0,
    levelCfg: IronFlower.getLevelConfig(1),
    activeTargetHype: 380,
    timeLeft: 55,
    stageHype: 0,
    roundEarnedCoins: 0,
    pendingBonusChest: 96,
    encoreUsedThisNight: false,

    combo: 0,
    maxCombo: 0,
    comboTimer: 0,

    // Forge pivot in 390x710 unified design space (anchored on wet bluestone wharf at 195, 574)
    forgePivotX: 195,
    forgePivotY: 574,
    homeShowcaseAngle: 0,
    aimX: 195,
    aimY: 148,
    aimAngle: 0,
    targetAimAngle: 0,
    steerMode: "BOTTOM_THUMB",
    steerAnchorX: 195,
    steerAnchorAngle: 0,
    activeTouchX: 195,
    activeTouchY: 520,
    steerInputDir: 0,

    // Dual-thermal (1600K -> 2200K) 4-phase willow-bat & cast-iron ladle dynamics
    isCharging: false,
    chargeRatio: 0,
    peakHoldTimer: 0,
    windupPull: 0,
    strikeOffset: 0,
    strikeVel: 0,
    furnaceSink: 0,
    furnaceSinkVel: 0,
    strikeFlash: 0,
    strikeAnimTimer: 0,
    furnaceHeat: 0.35,
    hasDraggedThumb: false,
    dragHintAlpha: 1.0,
    canopyChargeAccum: 0.5,
    strikeCounter: 0,
    delayedQuenches: [],

    // Crucible molten-iron scoops & bellows smelting
    ironScoops: 24,
    maxScoops: 24,
    meltProgress: 0,
    isMelting: false,

    // Pure gameplay Artisan Forge Skills & Cooldowns
    furyRemaining: 0,
    furyCooldown: 0,
    doubleTipsRemaining: 0,
    encoreCooldown: 0,
    salvoCharge: 1.0,
    overdriveSalvoLeft: 0,
    overdriveSalvoTimer: 0,
    dragonWaveLeft: 0,
    dragonWaveTimer: 0,
    dragonCooldown: 0,

    // Sky & river lanterns + cheering riverbank spectators
    prayerTargets: [],
    homeTargets: [],
    bankSpectators: [],

    bgmStarted: false,
    bgmSoftMutedForPause: false,
    lastBgmStartElapsed: -999,
    tutorialHintTimer: 3.8,
    lastSfxMs: {},

    // Renderer hooks
    onLaunchMoltenGlob: null,
    onForgeStrikeBurst: null,
    onTargetHitSpectacle: null,
    onSpawnBountyPacket: null,
    onFloatingText: null,
    onSeamlessBanner: null,
    onToast: null,
    onCameraShake: null,

    profile: {
      highestUnlockedLevel: 1,
      walletCoins: 200,
      lifetimeHype: 0,
      fireDragonUnlocked: false,
      freeDragonTrialLeft: 1,
      batLv: 1,
      furnaceLv: 1,
      bellowsLv: 1,
      audienceLv: 1,
      muted: false,
      levelStars: {},
    },

    initPlatformCapabilities: function () {
      this.loadProfile();
      this.initBankSpectators();
      this.initHomeTargets();
      this.syncStatsFromProfile();
      this.applyAudioMuteState();
    },

    loadProfile: function () {
      var store = (window.MoltenPlatform && window.MoltenPlatform.Storage) || window.KwaiStorage;
      if (!store || typeof store.getSync !== "function") return;
      try {
        var saved = store.getSync(SAVE_KEY);
        if (saved && typeof saved === "object") {
          for (var k in this.profile) {
            if (Object.prototype.hasOwnProperty.call(saved, k) && saved[k] !== undefined) {
              this.profile[k] = saved[k];
            }
          }
          if (!this.profile.levelStars || typeof this.profile.levelStars !== "object") {
            this.profile.levelStars = {};
          }
        }
      } catch (e) {}
    },

    saveProfile: function () {
      var store = (window.MoltenPlatform && window.MoltenPlatform.Storage) || window.KwaiStorage;
      if (!store || typeof store.setSync !== "function") return;
      try {
        store.setSync(SAVE_KEY, this.profile);
      } catch (e) {}
    },

    getAudioEngine: function () {
      if (window.MoltenPlatform && window.MoltenPlatform.Audio) return window.MoltenPlatform.Audio;
      if (window.KwaiMedia && window.KwaiMedia.Audio) return window.KwaiMedia.Audio;
      return null;
    },

    applyAudioMuteState: function () {
      var aud = this.getAudioEngine();
      if (!aud) return;
      var enabled = !this.profile.muted;
      aud.setBgmEnabled(enabled);
      aud.setSfxEnabled(enabled);
      aud.setBgmVolume(0.5);
      aud.setSfxVolume(0.92);
    },

    ensureBgmPlaying: function () {
      if (this.profile.muted) return;
      var aud = this.getAudioEngine();
      if (!aud) return;
      if (typeof aud.unlock === "function") aud.unlock();
      aud.setBgmVolume(0.5);
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.lastBgmStartElapsed = this.elapsedTime;
        aud.playBgm(AUDIO_PATHS.bgm);
      } else if (!this.bgmSoftMutedForPause) {
        this.lastBgmStartElapsed = this.elapsedTime;
        aud.resumeBgm();
      }
      this.bgmSoftMutedForPause = false;
    },

    playSfx: function (key, minGapSec) {
      if (this.profile.muted) return;
      var aud = this.getAudioEngine();
      if (!aud) return;
      var path = AUDIO_PATHS[key];
      if (!path) return;
      var gap = minGapSec || 0.05;
      var last = this.lastSfxMs[key] || -999;
      if (this.elapsedTime - last < gap) return;
      this.lastSfxMs[key] = this.elapsedTime;
      aud.playSfx(path);
    },

    scheduleSparkQuench: function (delaySec, minGapSec) {
      if (this.delayedQuenches.length >= 6) return;
      this.delayedQuenches.push({
        timer: delaySec || 0.28,
        gap: minGapSec || 0.14,
      });
    },

    toggleMute: function () {
      this.profile.muted = !this.profile.muted;
      this.applyAudioMuteState();
      if (!this.profile.muted) {
        this.bgmStarted = false;
        this.ensureBgmPlaying();
        this.playSfx("tap", 0.02);
      }
      this.saveProfile();
      if (this.onToast) {
        this.onToast(this.profile.muted ? "🔇 Riverside Ensemble Muted" : "🔊 44.1kHz Heritage Acoustics Enabled");
      }
    },

    cycleLoreCard: function (delta) {
      var cards = IronFlower.HERITAGE_CARDS || [];
      if (!cards.length) return;
      var step = delta || 1;
      this.loreIndex = (this.loreIndex + step + cards.length) % cards.length;
      this.playSfx("tap", 0.02);
    },

    initBankSpectators: function () {
      this.bankSpectators = [
        { x: 42, y: 318, cheer: 0 },
        { x: 76, y: 356, cheer: 0 },
        { x: 118, y: 312, cheer: 0 },
        { x: 274, y: 310, cheer: 0 },
        { x: 326, y: 278, cheer: 0 },
        { x: 348, y: 332, cheer: 0 },
      ];
    },

    initHomeTargets: function () {
      this.homeTargets = [
        this.makePrayerTarget(0, 2, "SKY", 74, 156, false, 13),
        this.makePrayerTarget(1, 2, "SKY", 316, 148, true, -14),
        this.makePrayerTarget(0, 2, "RIVER", 108, 434, false, 8),
        this.makePrayerTarget(1, 2, "RIVER", 282, 444, true, -9),
      ];
    },

    syncStatsFromProfile: function () {
      this.maxScoops = 24 + (this.profile.bellowsLv - 1) * 10;
      if (this.ironScoops > this.maxScoops) this.ironScoops = this.maxScoops;
    },

    getGlobCountPerStrike: function (charge) {
      if (this.furyRemaining > 0) return 4;
      var base = Math.min(4, 1 + Math.floor(this.profile.batLv * 0.75));
      if ((charge || 0) >= 0.88 && base < 4) return base + 1;
      return base;
    },

    getChargeSpeed: function () {
      var base = 1.95 * (1 + (this.profile.batLv - 1) * 0.22);
      if (this.furyRemaining > 0) return base * 2.35;
      return base;
    },

    getMeltDuration: function () {
      return 0.92 / (1 + (this.profile.bellowsLv - 1) * 0.22);
    },

    getFurnaceTempC: function (charge) {
      var base = 1380 + (this.profile.furnaceLv - 1) * 32;
      return Math.round(base + clamp(charge || 0, 0, 1) * 240);
    },

    getFurnaceTempKelvin: function (charge) {
      var c = clamp(charge !== undefined ? charge : (this.isCharging ? this.chargeRatio : this.furnaceHeat * 0.5), 0, 1);
      if (this.furyRemaining > 0) return 2200;
      var baseK = 1600 + (this.profile.furnaceLv - 1) * 35;
      return Math.min(2200, Math.round(baseK + c * (2200 - baseK)));
    },

    isWhiteHot2200K: function () {
      return this.furyRemaining > 0 || (this.isCharging && this.chargeRatio >= 0.74) || this.strikeAnimTimer > 0.11 || this.furnaceHeat >= 0.85;
    },

    getStrikerActionPhase: function () {
      if (this.strikeAnimTimer > 0.11) return 2;
      if (this.strikeAnimTimer > 0.005) return 3;
      if (this.isCharging) {
        return this.chargeRatio < 0.46 ? 0 : 1;
      }
      return 1;
    },

    getHeatPowerMultiplier: function () {
      return 1 + (this.profile.furnaceLv - 1) * 0.28;
    },

    getRadiusScale: function () {
      return 1 + (this.profile.furnaceLv - 1) * 0.14;
    },

    getAudienceTipMultiplier: function () {
      var mult = 1 + (this.profile.audienceLv - 1) * 0.25;
      if (this.doubleTipsRemaining > 0) mult *= 2.0;
      return mult;
    },

    getDragonForgeCost: function () {
      return DRAGON_FORGE_COST;
    },

    getUpgradeCost: function (trackKey) {
      var def = IronFlower.UPGRADE_DEFS[trackKey];
      if (!def) return Infinity;
      var lv = this.profile[def.key] || 1;
      if (lv >= def.maxLevel) return Infinity;
      return def.baseCost + (lv - 1) * def.costStep;
    },

    buyUpgrade: function (trackKey) {
      var def = IronFlower.UPGRADE_DEFS[trackKey];
      if (!def) return false;
      var cost = this.getUpgradeCost(trackKey);
      if (!isFinite(cost) || this.profile.walletCoins < cost) {
        if (this.onToast) this.onToast("Need " + cost + " Silver — light lanterns or claim the Patron Coffer!");
        this.playSfx("tap", 0.02);
        return false;
      }
      this.profile.walletCoins -= cost;
      this.profile[def.key] = (this.profile[def.key] || 1) + 1;
      this.syncStatsFromProfile();
      this.ironScoops = this.maxScoops;
      this.saveProfile();
      this.playSfx("coin", 0.02);
      if (this.onToast) this.onToast("🔥 " + def.title + " forged to Lv." + this.profile[def.key] + "!");
      return true;
    },

    startLevel: function (levelId) {
      this.ensureBgmPlaying();
      this.playSfx("tap", 0.02);
      this.scene = "PLAYING";
      this.modal = null;
      this.modalReturnTo = null;
      this.currentLevelId = clamp(levelId || this.profile.highestUnlockedLevel || 1, 1, 15);
      this.endlessRound = 0;
      this.levelCfg = IronFlower.getLevelConfig(this.currentLevelId);
      this.activeTargetHype = this.levelCfg.targetHype;
      this.timeLeft = this.levelCfg.duration;
      this.stageHype = 0;
      this.roundEarnedCoins = 0;
      this.encoreUsedThisNight = false;
      this.combo = 0;
      this.maxCombo = 0;
      this.comboTimer = 0;
      this.syncStatsFromProfile();
      this.ironScoops = this.maxScoops;
      this.isMelting = false;
      this.meltProgress = 0;
      this.isCharging = false;
      this.chargeRatio = 0;
      this.peakHoldTimer = 0;
      this.windupPull = 0;
      this.strikeOffset = 0;
      this.strikeVel = 0;
      this.furnaceSink = 0;
      this.furnaceSinkVel = 0;
      this.strikeAnimTimer = 0.22;
      this.hasDraggedThumb = false;
      this.dragHintAlpha = 1.0;
      this.furnaceHeat = 0.48;
      this.furyCooldown = 0;
      this.encoreCooldown = 0;
      this.dragonCooldown = 0;
      this.salvoCharge = Math.max(this.salvoCharge, this.currentLevelId === 1 ? 1.0 : 0.65);
      this.aimX = 195;
      this.aimY = 148;
      this.aimAngle = 0;
      this.targetAimAngle = 0;
      this.activeTouchX = 195;
      this.activeTouchY = 520;
      this.delayedQuenches = [];
      this.tutorialHintTimer = 3.8;
      this.canopyChargeAccum = 0.55;
      this.spawnPrayerTargets();

      // Opening ceremonial Weeping Willow strike illuminating the three arches & night river
      this.launchSingleTechniqueByAngle(0, "weeping_willow", true, 138, 1.0);
    },

    spawnPrayerTargets: function () {
      this.prayerTargets = [];
      var skyN = (this.levelCfg && this.levelCfg.skyLanterns) || 2;
      var rivN = (this.levelCfg && this.levelCfg.riverLanterns) || 2;
      for (var i = 0; i < skyN; i++) {
        this.prayerTargets.push(this.makePrayerTarget(i, skyN, "SKY"));
      }
      for (var r = 0; r < rivN; r++) {
        this.prayerTargets.push(this.makePrayerTarget(r, rivN, "RIVER"));
      }
    },

    makePrayerTarget: function (slotIdx, total, kind, customX, customY, forceJackpot, customSpd) {
      var isRiver = kind === "RIVER";
      var minX = isRiver ? 68 : 50;
      var spanW = isRiver ? 254 : 290;
      var bandW = spanW / Math.max(1, total);
      var x = customX !== undefined ? customX : minX + slotIdx * bandW + bandW * 0.5;
      var y =
        customY !== undefined
          ? customY
          : isRiver
            ? 426 + (slotIdx % 2) * 14
            : 120 + (slotIdx % 3) * 34;
      var baseSpd = ((this.levelCfg && this.levelCfg.lanternSpeed) || 28) * (isRiver ? 0.62 : 1.0);
      var spd = customSpd !== undefined ? customSpd : baseSpd * (slotIdx % 2 === 0 ? 1 : -1);
      var isJackpot = forceJackpot !== undefined ? Boolean(forceJackpot) : slotIdx === total - 1;
      var drawSize = isRiver ? 50 : isJackpot ? 56 : 50;

      var nodes = null;
      if (!isRiver) {
        nodes = [];
        var hookY0 = y + drawSize * 0.41;
        for (var n = 0; n < 5; n++) {
          var ny = hookY0 + n * 7.6;
          nodes.push({ x: x, y: ny, oldX: x, oldY: ny });
        }
      }

      return {
        kind: isRiver ? "RIVER" : "SKY",
        x: x,
        y: y,
        targetY: y,
        vx: spd,
        radius: isRiver ? 24 : isJackpot ? 28 : 25,
        drawSize: drawSize,
        phase: slotIdx * 1.9 + (isRiver ? 0.8 : 0),
        tiltAngle: 0,
        tiltVel: 0,
        hitFlash: 0,
        repositionCooldown: 0,
        jackpot: isJackpot,
        ribbonNodes: nodes,
      };
    },

    getTargetPos: function (tgt, tNow) {
      var bobAmp = tgt.kind === "RIVER" ? 2.4 : 4.0;
      var bobFreq = tgt.kind === "RIVER" ? 2.2 : 2.55;
      var bob = Math.sin((tNow || 0) * bobFreq + tgt.phase) * bobAmp;
      return { x: tgt.x, y: tgt.y + bob };
    },

    applyBlastToPrayerTargets: function (bx, by, techId, listOverride) {
      var list = listOverride || (this.scene === "HOME" ? this.homeTargets : this.prayerTargets);
      if (!list || list.length === 0) return;
      var blastRange =
        techId === "fire_dragon"
          ? 192
          : techId === "iron_shower"
            ? 108
            : 162;
      var mult = techId === "fire_dragon" ? 1.42 : techId === "iron_shower" ? 0.62 : 1.12;
      var tNow = this.elapsedTime || 0;

      for (var i = 0; i < list.length; i++) {
        var tgt = list[i];
        var pos = this.getTargetPos(tgt, tNow);
        if (tgt.kind === "SKY") {
          var dx = pos.x - bx;
          var dy = pos.y - by;
          var dist = Math.hypot(dx, dy);
          if (dist < blastRange) {
            var falloff = Math.pow(1 - dist / blastRange, 1.18);
            var dirX = dx === 0 ? (i % 2 === 0 ? 1 : -1) : dx / Math.max(10, Math.abs(dx));
            tgt.tiltVel = clamp(tgt.tiltVel - dirX * (5.4 + 6.2 * falloff) * mult, -8.2, 8.2);
            if (tgt.ribbonNodes) {
              for (var n = 1; n < tgt.ribbonNodes.length; n++) {
                tgt.ribbonNodes[n].oldX -= dirX * (3.0 + n * 1.45) * falloff * mult;
                tgt.ribbonNodes[n].oldY += (0.8 + n * 0.45) * falloff * mult;
              }
            }
          }
        } else {
          var rdx = pos.x - bx;
          if (Math.abs(rdx) < blastRange * 0.75) {
            var rFall = 1 - Math.abs(rdx) / (blastRange * 0.75);
            var rDir = rdx >= 0 ? 1 : -1;
            tgt.tiltVel = clamp(tgt.tiltVel + rDir * 2.2 * rFall * mult, -3.5, 3.5);
          }
        }
      }
    },

    stepPrayerTargets: function (list, dt, tNow) {
      if (!list || list.length === 0) return;
      var subDt = Math.min(0.033, Math.max(0.001, dt));

      for (var i = 0; i < list.length; i++) {
        var tgt = list[i];
        var isRiver = tgt.kind === "RIVER";
        var loX = isRiver ? 58 : 48;
        var hiX = isRiver ? 332 : 342;
        var prevX = tgt.x;
        tgt.x += tgt.vx * dt;
        if (tgt.x < loX) {
          tgt.x = loX;
          tgt.vx = Math.abs(tgt.vx);
        } else if (tgt.x > hiX) {
          tgt.x = hiX;
          tgt.vx = -Math.abs(tgt.vx);
        }
        if (tgt.repositionCooldown > 0) {
          tgt.repositionCooldown = Math.max(0, tgt.repositionCooldown - dt);
        } else if (tgt.targetY !== undefined) {
          tgt.y += (tgt.targetY - tgt.y) * Math.min(1, dt * 4.0);
        }

        var breeze = Math.sin(tNow * (isRiver ? 2.6 : 2.15) + tgt.phase) * (isRiver ? 0.85 : 1.55) - (isRiver ? 0 : tgt.vx * 0.014);
        var kSpring = isRiver ? 24.0 : 28.0;
        var cDamp = isRiver ? 3.2 : 3.05;
        var maxTilt = isRiver ? 0.18 : 0.42;
        var acc = -kSpring * tgt.tiltAngle - cDamp * tgt.tiltVel + breeze;
        tgt.tiltVel += acc * dt;
        tgt.tiltAngle = clamp(tgt.tiltAngle + tgt.tiltVel * dt, -maxTilt, maxTilt);
        if (tgt.hitFlash > 0) tgt.hitFlash = Math.max(0, tgt.hitFlash - dt * 2.8);

        if (!isRiver && tgt.ribbonNodes && tgt.ribbonNodes.length === 5) {
          var posNow = this.getTargetPos(tgt, tNow);
          var sz = tgt.drawSize || (tgt.jackpot ? 56 : 50);
          var pivX = posNow.x;
          var pivY = posNow.y - sz * 0.38;
          var bodyArm = sz * 0.8;
          var hookX = pivX - Math.sin(tgt.tiltAngle) * bodyArm;
          var hookY = pivY + Math.cos(tgt.tiltAngle) * bodyArm;
          var nodes = tgt.ribbonNodes;
          var segLen = tgt.jackpot ? 10.4 : 9.0;

          nodes[0].oldX = nodes[0].x;
          nodes[0].oldY = nodes[0].y;
          nodes[0].x = hookX;
          nodes[0].y = hookY;

          var dtSq = subDt * subDt;
          var moveVx = (tgt.x - prevX) / Math.max(0.004, dt);
          for (var n = 1; n < nodes.length; n++) {
            var nd = nodes[n];
            var vx = (nd.x - nd.oldX) * 0.956;
            var vy = (nd.y - nd.oldY) * 0.956;
            nd.oldX = nd.x;
            nd.oldY = nd.y;
            var windX =
              -moveVx * 1.15 +
              Math.sin(tNow * 3.4 + tgt.phase + n * 0.58) * 34.0 +
              tgt.tiltVel * 56.0;
            nd.x += vx + windX * dtSq;
            nd.y += vy + 385.0 * dtSq;
          }

          for (var iter = 0; iter < 6; iter++) {
            nodes[0].x = hookX;
            nodes[0].y = hookY;
            for (var k = 0; k < nodes.length - 1; k++) {
              var aNode = nodes[k];
              var bNode = nodes[k + 1];
              var cdx = bNode.x - aNode.x;
              var cdy = bNode.y - aNode.y;
              var cdist = Math.hypot(cdx, cdy) || 0.0001;
              var diff = (cdist - segLen) / cdist;
              if (k === 0) {
                bNode.x -= cdx * diff;
                bNode.y -= cdy * diff;
              } else {
                aNode.x += cdx * diff * 0.45;
                aNode.y += cdy * diff * 0.45;
                bNode.x -= cdx * diff * 0.55;
                bNode.y -= cdy * diff * 0.55;
              }
            }
          }
        }
      }

      for (var a = 0; a < list.length; a++) {
        for (var b = a + 1; b < list.length; b++) {
          var ta = list[a];
          var tb = list[b];
          if (ta.kind !== tb.kind) continue;
          if (ta.kind === "SKY" && Math.abs(ta.y - tb.y) > 44) continue;
          var minSep = ta.kind === "RIVER" ? 108 : 88;
          var dx = tb.x - ta.x;
          var absDx = Math.abs(dx);
          if (absDx < minSep) {
            var dir = dx >= 0 ? 1 : -1;
            var push = (minSep - absDx) * 0.5;
            var loBound = ta.kind === "RIVER" ? 58 : 48;
            var hiBound = ta.kind === "RIVER" ? 332 : 342;
            ta.x = clamp(ta.x - dir * push, loBound, hiBound);
            tb.x = clamp(tb.x + dir * push, loBound, hiBound);
            if (dir > 0) {
              ta.vx = -Math.abs(ta.vx);
              tb.vx = Math.abs(tb.vx);
            } else {
              ta.vx = Math.abs(ta.vx);
              tb.vx = -Math.abs(tb.vx);
            }
          }
        }
      }
    },

    // ─── Aiming & Parabolic Charge-Strike Controls (Mouse, Spacebar & Portrait Single-Thumb) ───
    setAimDirectionAngle: function (angleRad) {
      this.targetAimAngle = clamp(angleRad, -0.68, 0.68);
      var arc = this.computeLaunchArc(this.targetAimAngle, this.isCharging ? this.chargeRatio : 0.65);
      this.aimX = arc.endX;
      this.aimY = arc.endY;
    },

    hoverAim: function (designX, designY) {
      if (this.scene !== "PLAYING" || this.modal !== null) return;
      if (designX < -120 || designX > 510 || designY < 30 || designY > 626) return;
      var tx = clamp(designX, -40, 430);
      var ty = clamp(designY, 40, 624);
      if (ty >= 340) {
        var directAngle = ((tx - this.forgePivotX) / 156) * 0.68;
        this.setAimDirectionAngle(directAngle);
      } else {
        var rawAngle = Math.atan2(tx - this.forgePivotX, Math.max(110, this.forgePivotY - ty));
        this.setAimDirectionAngle(rawAngle);
      }
    },

    beginKeyboardCharge: function () {
      if (this.scene !== "PLAYING" || this.modal !== null) return;
      if (this.furyRemaining <= 0 && this.isMelting) {
        this.playSfx("tap", 0.08);
        return;
      }
      this.isCharging = true;
      this.chargeRatio = Math.max(this.chargeRatio, 0.28);
      this.peakHoldTimer = 0;
      this.playSfx("ladle", 0.16);
    },

    beginChargeAim: function (designX, designY) {
      if (this.furyRemaining <= 0 && this.isMelting) {
        this.playSfx("tap", 0.08);
        return;
      }
      var tx = clamp(designX, -40, 430);
      var ty = clamp(designY, 45, 624);
      this.activeTouchX = clamp(tx, 12, 378);
      this.activeTouchY = ty;

      if (ty >= 315) {
        this.steerMode = "BOTTOM_THUMB";
        var directAngle = ((tx - this.forgePivotX) / 142) * 0.68;
        this.setAimDirectionAngle(directAngle);
        this.steerAnchorX = tx;
        this.steerAnchorAngle = this.targetAimAngle;
      } else {
        this.steerMode = "RAY_ANGLE";
        var rawAngle = Math.atan2(tx - this.forgePivotX, Math.max(120, this.forgePivotY - ty));
        this.setAimDirectionAngle(rawAngle);
        this.steerAnchorX = tx;
        this.steerAnchorAngle = this.targetAimAngle;
      }

      this.isCharging = true;
      this.chargeRatio = Math.max(this.chargeRatio, 0.28);
      this.peakHoldTimer = 0;
      this.playSfx("ladle", 0.16);
    },

    updateChargeAim: function (designX, designY) {
      var tx = clamp(designX, -40, 430);
      var ty = clamp(designY, 45, 624);
      this.activeTouchX = clamp(tx, 12, 378);
      this.activeTouchY = ty;

      if (Math.abs(tx - this.steerAnchorX) >= 8) {
        this.hasDraggedThumb = true;
      }
      if (this.steerMode === "BOTTOM_THUMB" || ty >= 315) {
        this.steerMode = "BOTTOM_THUMB";
        var deltaAngle = ((tx - this.steerAnchorX) / 128) * 0.68;
        var nextAngle = clamp(this.steerAnchorAngle + deltaAngle, -0.68, 0.68);
        if (Math.abs(nextAngle) >= 0.678) {
          this.steerAnchorX = tx;
          this.steerAnchorAngle = nextAngle;
        }
        this.setAimDirectionAngle(nextAngle);
      } else {
        var rawAngle = Math.atan2(tx - this.forgePivotX, Math.max(120, this.forgePivotY - ty));
        this.setAimDirectionAngle(rawAngle);
      }
    },

    endChargeAndThrow: function () {
      if (!this.isCharging) return;
      var releasedCharge = clamp(this.chargeRatio, 0.28, 1.0);
      this.isCharging = false;
      this.chargeRatio = 0;
      this.peakHoldTimer = 0;
      var aud = this.getAudioEngine();
      if (aud && typeof aud.setChargeThermalTone === "function") {
        aud.setChargeThermalTone(0, false);
      }
      this.executeIronFlowerStrike(releasedCharge);
    },

    setAimTarget: function (designX, designY) {
      var tx = clamp(designX, 20, 370);
      var ty = clamp(designY, 72, 480);
      var rawAngle = Math.atan2(tx - this.forgePivotX, Math.max(115, this.forgePivotY - ty));
      this.setAimDirectionAngle(rawAngle);
    },

    getStrikeSweetSpot: function (batLength, customAngle, customPivotY) {
      var len = batLength || 118;
      var ang = customAngle !== undefined ? customAngle : this.aimAngle;
      var effLen = len + this.strikeOffset - this.windupPull * 0.55;
      var basePivotY = customPivotY !== undefined ? customPivotY : this.forgePivotY;
      var pivotY = basePivotY + this.furnaceSink;
      return {
        x: this.forgePivotX + Math.sin(ang) * effLen,
        y: pivotY - Math.cos(ang) * effLen,
      };
    },

    computeLaunchArc: function (angleRad, chargeVal, customApexY) {
      var ang = clamp(angleRad !== undefined ? angleRad : this.aimAngle, -0.74, 0.74);
      var c = clamp(chargeVal !== undefined ? chargeVal : 0.65, 0.2, 1.0);
      var origin = this.getStrikeSweetSpot(116, ang);
      var ux = Math.sin(ang);
      var uy = -Math.cos(ang);

      var apexY = customApexY !== undefined ? customApexY : Math.round(186 - c * 68);
      var sSky = Math.max(170, (origin.y - apexY) / Math.max(0.36, -uy));
      var sWall = Infinity;
      if (ux < -0.015) sWall = (28 - origin.x) / ux;
      else if (ux > 0.015) sWall = (362 - origin.x) / ux;
      var maxDist = Math.max(160, Math.min(sSky, sWall > 0 ? sWall : sSky));

      var skyEndX = clamp(origin.x + ux * maxDist, 26, 364);
      var skyEndY = clamp(origin.y + uy * maxDist, 82, 248);

      var ctrlX = (origin.x + skyEndX) * 0.5 + ux * 22;
      var ctrlY = Math.min(origin.y - 90, skyEndY + (origin.y - skyEndY) * 0.34 - 24);

      var bestTarget = null;
      var bestScore = Infinity;
      var bestLx = 0;
      var bestLy = 0;
      var tNow = this.elapsedTime || 0;
      for (var i = 0; i < this.prayerTargets.length; i++) {
        var tgt = this.prayerTargets[i];
        var pos = this.getTargetPos(tgt, tNow);
        if (tgt.kind === "SKY") {
          var vx = pos.x - origin.x;
          var vy = pos.y - origin.y;
          var proj = vx * ux + vy * uy;
          if (proj > 40 && proj <= maxDist + 36) {
            var cx = origin.x + ux * proj;
            var cy = origin.y + uy * proj;
            var perp = Math.hypot(pos.x - cx, pos.y - cy);
            if (perp <= tgt.radius + 18 && perp < bestScore) {
              bestScore = perp;
              bestTarget = tgt;
              bestLx = pos.x;
              bestLy = pos.y;
            }
          }
        } else {
          var xDiff = Math.abs(pos.x - skyEndX);
          if (!bestTarget && xDiff <= tgt.radius + 16) {
            bestTarget = tgt;
            bestLx = pos.x;
            bestLy = pos.y;
          }
        }
      }

      var finalEndX = bestTarget && bestTarget.kind === "SKY" ? bestLx : skyEndX;
      var finalEndY = bestTarget && bestTarget.kind === "SKY" ? bestLy : skyEndY;

      return {
        x0: origin.x,
        y0: origin.y,
        ctrlX: ctrlX,
        ctrlY: ctrlY,
        ux: ux,
        uy: uy,
        skyEndX: skyEndX,
        skyEndY: skyEndY,
        endX: finalEndX,
        endY: finalEndY,
        lockedTarget: bestTarget,
        lockX: bestLx,
        lockY: bestLy,
        charge: c,
      };
    },

    pickCanopyTechniqueId: function (charge) {
      if (this.profile.fireDragonUnlocked && charge >= 0.85 && Math.random() < 0.32) {
        return "fire_dragon";
      }
      if (charge >= 0.78) {
        var heavyPool = ["weeping_willow", "pear_canopy"];
        if (this.currentLevelId >= 3) heavyPool.push("copper_pavilion");
        return heavyPool[this.strikeCounter % heavyPool.length];
      }
      var stdPool = ["pear_canopy", "weeping_willow"];
      if (this.currentLevelId >= 3) stdPool.push("copper_pavilion");
      return stdPool[this.strikeCounter % stdPool.length];
    },

    executeIronFlowerStrike: function (chargeVal) {
      var c = clamp(chargeVal !== undefined ? chargeVal : 0.72, 0.25, 1.0);
      var isFury = this.furyRemaining > 0;

      if (!isFury) {
        if (this.isMelting) return;
        if (this.ironScoops <= 0) {
          this.isMelting = true;
          this.meltProgress = 0;
          this.playSfx("tap", 0.08);
          return;
        }
        this.ironScoops = Math.max(0, this.ironScoops - 1);
        if (this.ironScoops === 0) {
          this.isMelting = true;
          this.meltProgress = 0;
        }
      }

      this.strikeCounter++;
      this.salvoCharge = clamp(this.salvoCharge + 0.075 * (0.6 + 0.5 * c), 0, 1.0);

      this.windupPull = 0;
      this.strikeAnimTimer = 0.23;
      this.strikeOffset = 13.5 * (0.72 + 0.28 * c);
      this.strikeVel = -225;
      this.furnaceSinkVel = Math.max(this.furnaceSinkVel, 32.0 * (0.72 + 0.28 * c));
      this.furnaceSink = Math.min(4.6, this.furnaceSink + 1.85 * (0.7 + 0.3 * c));
      this.strikeFlash = 1.0;
      this.furnaceHeat = clamp(this.furnaceHeat + 0.16 * c, 0.35, 1.0);

      var sweetPt = this.getStrikeSweetSpot(118);
      if (this.onForgeStrikeBurst) {
        this.onForgeStrikeBurst({
          x: sweetPt.x,
          y: sweetPt.y,
          pivotX: this.forgePivotX,
          pivotY: this.forgePivotY + this.furnaceSink,
          angle: this.aimAngle,
          charge: c,
          fury: isFury,
          strikeCounter: this.strikeCounter,
        });
      }

      this.playSfx(this.strikeCounter % 2 === 0 ? "strikeA" : "strikeB", 0.055);

      if (this.onCameraShake) {
        var shakeAmp = clamp(1.1 + c * 1.35 + (isFury ? 0.35 : 0), 1.1, 2.8);
        this.onCameraShake(shakeAmp, this.aimAngle);
      }

      var globCount = this.getGlobCountPerStrike(c);
      var powerScale = this.getRadiusScale() * (0.88 + 0.34 * c);

      this.canopyChargeAccum += c * (isFury ? 0.85 : 0.68);
      var launchMainCanopy = c >= 0.58 || this.canopyChargeAccum >= 1.0;
      if (this.canopyChargeAccum >= 1.0) this.canopyChargeAccum -= 1.0;

      for (var i = 0; i < globCount; i++) {
        var spread = globCount === 1 ? 0 : ((i / (globCount - 1)) - 0.5) * (0.14 + globCount * 0.032);
        var ang = clamp(this.aimAngle + spread + (Math.random() - 0.5) * 0.03, -0.72, 0.72);
        var isCenterPrimary = i === Math.floor(globCount * 0.5);
        var techId = isCenterPrimary && launchMainCanopy ? this.pickCanopyTechniqueId(c) : "iron_shower";
        var apex = Math.round(182 - c * 64 + ((this.strikeCounter * 13 + i * 19) % 28) - 14);
        var arc = this.computeLaunchArc(ang, c, apex);

        if (this.onLaunchMoltenGlob) {
          this.onLaunchMoltenGlob({
            techId: techId,
            x0: arc.x0 + (i - (globCount - 1) * 0.5) * 4.0,
            y0: arc.y0,
            ctrlX: arc.ctrlX,
            ctrlY: arc.ctrlY,
            tx: isCenterPrimary ? arc.endX : arc.skyEndX,
            ty: isCenterPrimary ? arc.endY : arc.skyEndY,
            charge: c,
            fury: isFury,
            radiusScale: powerScale,
          });
        }
      }
    },

    launchSingleTechniqueByAngle: function (angleRad, techId, silentLaunch, apexY, chargeVal) {
      var c = chargeVal !== undefined ? chargeVal : 0.92;
      var arc = this.computeLaunchArc(angleRad, c, apexY || 134);
      this.launchSingleTechnique(arc.skyEndX, arc.skyEndY, techId, silentLaunch, c);
    },

    launchSingleTechnique: function (tx, ty, techId, silentLaunch, chargeVal) {
      var c = chargeVal !== undefined ? chargeVal : 0.95;
      var origin = this.getStrikeSweetSpot(118);
      if (!silentLaunch) {
        this.playSfx(techId === "fire_dragon" ? "dragon" : "strikeA", 0.12);
        if (this.onForgeStrikeBurst) {
          this.onForgeStrikeBurst({
            x: origin.x,
            y: origin.y,
            pivotX: this.forgePivotX,
            pivotY: this.forgePivotY + this.furnaceSink,
            angle: this.aimAngle,
            charge: c,
            fury: this.furyRemaining > 0,
            strikeCounter: this.strikeCounter,
          });
        }
      }
      var targetX = clamp(tx, 26, 364);
      var targetY = clamp(ty, 84, 260);
      if (this.onLaunchMoltenGlob) {
        this.onLaunchMoltenGlob({
          techId: techId || "weeping_willow",
          x0: origin.x,
          y0: origin.y,
          ctrlX: (origin.x + targetX) * 0.5 + (targetX - this.forgePivotX) * 0.18,
          ctrlY: Math.min(origin.y - 95, targetY + (origin.y - targetY) * 0.32 - 22),
          tx: targetX,
          ty: targetY,
          charge: c,
          fury: this.furyRemaining > 0,
          radiusScale: this.getRadiusScale() * (0.92 + 0.28 * c),
        });
      }
    },

    onMoltenGlobBloomed: function (techId, bx, by, chargeVal) {
      var def = IronFlower.TECHNIQUE_CATALOG[0];
      for (var i = 0; i < IronFlower.TECHNIQUE_CATALOG.length; i++) {
        if (IronFlower.TECHNIQUE_CATALOG[i].id === techId) {
          def = IronFlower.TECHNIQUE_CATALOG[i];
          break;
        }
      }

      var aud = this.getAudioEngine();
      if (!this.profile.muted && aud && typeof aud.playSparkCrackleChime === "function") {
        aud.playSparkCrackleChime((bx - 195) / 170, chargeVal || 0.8);
      }

      if (techId === "fire_dragon") {
        this.playSfx("dragon", 0.18);
        this.scheduleSparkQuench(0.36, 0.14);
        if (this.onCameraShake) this.onCameraShake(2.9, 0);
      } else if (techId === "weeping_willow") {
        this.playSfx("bloom", 0.11);
        this.scheduleSparkQuench(0.22, 0.12);
        if (this.onCameraShake) this.onCameraShake(2.1, 0);
      } else if (techId === "pear_canopy" || techId === "copper_pavilion") {
        this.playSfx("bloom", 0.1);
        this.scheduleSparkQuench(0.3, 0.14);
        if (this.onCameraShake) this.onCameraShake(1.85, 0);
      }

      this.applyBlastToPrayerTargets(bx, by, techId, this.prayerTargets);

      var skyBlastR = techId === "fire_dragon" ? 98 : techId === "iron_shower" ? 48 : 76;
      var riverRainW = techId === "fire_dragon" ? 76 : techId === "weeping_willow" ? 56 : techId === "iron_shower" ? 26 : 44;
      var hitTarget = null;
      var hitPos = null;

      for (var l = 0; l < this.prayerTargets.length; l++) {
        var tgt = this.prayerTargets[l];
        var pos = this.getTargetPos(tgt, this.elapsedTime);
        var isHit = false;
        if (tgt.kind === "SKY") {
          isHit = Math.hypot(bx - pos.x, by - pos.y) <= skyBlastR + tgt.radius;
        } else {
          isHit = techId !== "iron_shower" && Math.abs(bx - pos.x) <= riverRainW + tgt.radius * 0.65;
        }
        if (isHit) {
          hitTarget = tgt;
          hitPos = pos;
          tgt.hitFlash = 1.0;
          var kickDir = pos.x >= bx ? -1 : 1;
          tgt.tiltVel = clamp(tgt.tiltVel + kickDir * (tgt.kind === "SKY" ? 4.2 : 2.6), -8.2, 8.2);
          if ((tgt.repositionCooldown || 0) <= 0) {
            tgt.repositionCooldown = 0.55;
            if (tgt.kind === "SKY") {
              tgt.targetY = 108 + ((Math.round(tgt.y) + 43) % 88);
            } else {
              tgt.targetY = 426 + ((Math.round(tgt.y) + 17) % 20);
            }
            tgt.vx = -tgt.vx;
          }
          break;
        }
      }

      if (hitTarget && this.onTargetHitSpectacle) {
        this.salvoCharge = clamp(this.salvoCharge + (hitTarget.jackpot ? 0.16 : 0.1), 0, 1.0);
        this.onTargetHitSpectacle({
          x: hitPos.x,
          y: hitPos.y,
          kind: hitTarget.kind,
          jackpot: Boolean(hitTarget.jackpot),
          techId: techId,
        });
      }

      this.combo++;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.comboTimer = 3.4;

      var chargeBonus = 0.85 + 0.55 * clamp(chargeVal || 0.7, 0, 1);
      var comboBonus = 1 + Math.min(1.6, this.combo * 0.035);
      var targetMult = hitTarget ? (hitTarget.jackpot ? 2.8 : 1.9) : 1.0;
      var hypeGain = Math.round(def.baseHype * this.getHeatPowerMultiplier() * chargeBonus * comboBonus * targetMult);
      var tipGain = Math.max(
        1,
        Math.round(def.baseTip * this.getHeatPowerMultiplier() * chargeBonus * this.getAudienceTipMultiplier() * (hitTarget ? 1.95 : 1.0))
      );

      var critChance = 0.18 + (this.profile.audienceLv - 1) * 0.09 + (hitTarget ? 0.25 : 0);
      var isBigBounty = techId === "fire_dragon" || ((chargeVal || 0) >= 0.9 && Math.random() < critChance);
      if (isBigBounty) tipGain = Math.round(tipGain * 1.65);

      this.stageHype += hypeGain;
      this.profile.lifetimeHype += hypeGain;
      this.profile.walletCoins += tipGain;
      this.roundEarnedCoins += tipGain;
      this.pendingBonusChest = Math.min(9999, this.pendingBonusChest + Math.max(3, Math.round(tipGain * 0.52)));

      if (hitTarget || isBigBounty || this.combo % 5 === 0) {
        for (var c = 0; c < this.bankSpectators.length; c++) {
          this.bankSpectators[c].cheer = 1.0;
        }
        if (hitTarget || techId === "fire_dragon" || this.combo % 9 === 0) {
          this.playSfx("bravo", 0.55);
        }
        if (this.onSpawnBountyPacket) {
          var sp = this.bankSpectators[this.strikeCounter % this.bankSpectators.length];
          this.onSpawnBountyPacket({
            x0: sp.x,
            y0: sp.y,
            amount: tipGain,
            big: isBigBounty,
          });
        }
      }

      var isComboMilestone = COMBO_MILESTONES[this.combo] || (this.combo > 22 && this.combo % 10 === 0);
      var appraisal = isComboMilestone ? IronFlower.getComboAppraisal(this.combo) : null;

      if (appraisal && this.onFloatingText) {
        this.onFloatingText({
          x: bx,
          y: Math.max(92, by - 34),
          text: "🔥 " + this.combo + "x · " + appraisal.label,
          color: "#FEF08A",
          big: true,
          force: true,
        });
      } else if (hitTarget && this.onFloatingText) {
        var tagPrefix =
          hitTarget.kind === "RIVER"
            ? "🪷 Lotus Ignited +"
            : hitTarget.jackpot
              ? "🏮 Dragon Crown +"
              : "✨ Sky Lantern +";
        this.onFloatingText({
          x: hitPos.x,
          y: Math.max(96, hitPos.y - 28),
          text: tagPrefix + hypeGain + " Fervor",
          color: "#FDE047",
          big: true,
        });
      } else if (techId === "fire_dragon" && this.onFloatingText) {
        this.onFloatingText({
          x: bx,
          y: by - 32,
          text: "🐉 Nine-Dragon Surge · +" + tipGain + " Silver",
          color: "#FEF08A",
          big: true,
        });
      } else if ((chargeVal || 0) >= 0.92 && techId !== "iron_shower" && this.onFloatingText) {
        this.onFloatingText({
          x: bx,
          y: by - 26,
          text: "🔥 2200K Crown Bloom +" + hypeGain,
          color: "#FDBA74",
          big: false,
        });
      }

      this.checkSeamlessStageClear();
    },

    checkSeamlessStageClear: function () {
      if (this.scene !== "PLAYING" || this.stageHype < this.activeTargetHype) return;

      var clearedId = this.currentLevelId;
      var bounty = Math.round(
        this.levelCfg.clearBounty * (this.doubleTipsRemaining > 0 ? 2 : 1) * (1 + this.endlessRound * 0.25)
      );
      var starEarned = this.timeLeft >= this.levelCfg.duration * 0.45 ? 3 : this.timeLeft >= 14 ? 2 : 1;
      var prevStar = Number(this.profile.levelStars[clearedId] || 0);
      if (starEarned > prevStar) this.profile.levelStars[clearedId] = starEarned;

      this.profile.walletCoins += bounty;
      this.roundEarnedCoins += bounty;
      this.pendingBonusChest = Math.min(9999, this.pendingBonusChest + Math.round(bounty * 0.55));

      if (this.currentLevelId < 15) {
        this.currentLevelId += 1;
        if (this.currentLevelId > this.profile.highestUnlockedLevel) {
          this.profile.highestUnlockedLevel = this.currentLevelId;
        }
        this.levelCfg = IronFlower.getLevelConfig(this.currentLevelId);
        var overflow = Math.max(0, this.stageHype - this.activeTargetHype);
        this.activeTargetHype = this.levelCfg.targetHype;
        this.stageHype = Math.min(Math.floor(this.activeTargetHype * 0.35), overflow);
        this.timeLeft = Math.max(this.timeLeft + 24, this.levelCfg.duration);
      } else {
        this.endlessRound += 1;
        var over = Math.max(0, this.stageHype - this.activeTargetHype);
        this.activeTargetHype = Math.round(this.levelCfg.targetHype * (1 + this.endlessRound * 0.35));
        this.stageHype = Math.min(Math.floor(this.activeTargetHype * 0.3), over);
        this.timeLeft = Math.max(this.timeLeft + 28, 65);
      }

      this.ironScoops = this.maxScoops;
      this.isMelting = false;
      this.encoreUsedThisNight = false;
      this.spawnPrayerTargets();
      this.saveProfile();
      this.playSfx("bravo", 0.15);

      this.launchSingleTechnique(116, 152, "weeping_willow", true, 1.0);
      this.launchSingleTechnique(274, 146, "pear_canopy", true, 1.0);

      if (this.onSeamlessBanner) {
        var nextLabel =
          this.endlessRound > 0
            ? "Endless Festival Round " + this.endlessRound
            : "Onward to " + this.levelCfg.watchTag + " · " + this.levelCfg.title;
        this.onSeamlessBanner({
          title: "🧧 +" + bounty + " Silver · " + nextLabel,
          accent: "#FDE047",
        });
      }
    },

    // ─── Pure Artisan Forge Skills (Zero Ads, Cooldown & Mastery Driven) ───
    triggerBellowsFury: function () {
      if (this.furyRemaining > 0) {
        if (this.onToast) this.onToast("🔥 Twin Bellows already roaring at 2200K White-Hot Overdrive!");
        this.playSfx("tap", 0.02);
        return;
      }
      if (this.furyCooldown > 0) {
        if (this.onToast) this.onToast("⏳ Bellows re-pressurizing (" + Math.ceil(this.furyCooldown) + "s remaining)");
        this.playSfx("tap", 0.02);
        return;
      }
      this.furyRemaining = 26.0;
      this.furyCooldown = 32.0;
      this.furnaceHeat = 1.0;
      this.ironScoops = this.maxScoops;
      this.isMelting = false;
      this.playSfx("dragon", 0.05);
      this.launchSingleTechnique(128, 148, "weeping_willow", true, 1.0);
      this.launchSingleTechnique(262, 144, "copper_pavilion", true, 1.0);
      if (this.onToast) this.onToast("🔥 2200K Bellows Fury! Triple Willow Bats & Infinite Crucible!");
    },

    triggerFireDragon: function () {
      if (this.dragonWaveLeft > 0) {
        if (this.onToast) this.onToast("🐉 Nine-Dragon Surge is already piercing the three arches!");
        return;
      }
      if (!this.profile.fireDragonUnlocked) {
        if (this.profile.freeDragonTrialLeft > 0) {
          this.profile.freeDragonTrialLeft = 0;
          this.dragonWaveLeft = 3;
          this.dragonWaveTimer = 0.02;
          this.dragonCooldown = 18.0;
          this.saveProfile();
          if (this.onToast) this.onToast("🐉 Ceremonial Trial: Nine-Dragon Surge unleashed across the canal!");
          return;
        }
        if (this.profile.walletCoins < DRAGON_FORGE_COST) {
          this.playSfx("tap", 0.02);
          if (this.onToast) {
            this.onToast("Need " + DRAGON_FORGE_COST + " Silver to permanently forge the 24K Nine-Dragon Striker!");
          }
          return;
        }
        this.profile.walletCoins -= DRAGON_FORGE_COST;
        this.profile.fireDragonUnlocked = true;
        this.dragonWaveLeft = 3;
        this.dragonWaveTimer = 0.02;
        this.dragonCooldown = 22.0;
        this.playSfx("coin", 0.02);
        this.saveProfile();
        if (this.onToast) this.onToast("🐉 24K Nine-Dragon Striker Forged! Three Fire Dragons soar!");
        return;
      }

      if (this.dragonCooldown > 0) {
        this.playSfx("tap", 0.02);
        if (this.onToast) this.onToast("⏳ Dragon pearl stoking (" + Math.ceil(this.dragonCooldown) + "s remaining)");
        return;
      }
      this.dragonWaveLeft = 3;
      this.dragonWaveTimer = 0.02;
      this.dragonCooldown = 22.0;
      if (this.modal === "UPGRADE") this.modal = null;
      if (this.onToast) this.onToast("🐉 Nine-Dragon Surge! Coiling molten dragons pierce the bridge!");
    },

    triggerPatronEncore: function () {
      if (this.doubleTipsRemaining > 0) {
        if (this.onToast) this.onToast("🧧 Waterside Opera Patrons are already showering 2x Silver!");
        this.playSfx("tap", 0.02);
        return;
      }
      if (this.encoreCooldown > 0) {
        if (this.onToast) this.onToast("⏳ Opera gong encore cooling (" + Math.ceil(this.encoreCooldown) + "s)");
        this.playSfx("tap", 0.02);
        return;
      }
      this.doubleTipsRemaining = 36.0;
      this.encoreCooldown = 34.0;
      this.playSfx("bravo", 0.05);
      if (this.onToast) this.onToast("🧧 Patron Encore! 2x Silver tips from pavilion & painted boats!");
    },

    claimPatronCoffer: function () {
      var available = Math.round(this.pendingBonusChest || 0);
      if (available < 40) {
        this.playSfx("tap", 0.02);
        if (this.onToast) this.onToast("Light sky & lotus lanterns to fill the Patron Coffer (min 40 Silver)!");
        return;
      }
      this.profile.walletCoins += available;
      this.pendingBonusChest = 0;
      this.playSfx("coin", 0.02);
      this.saveProfile();
      if (this.onToast) this.onToast("🧧 Claimed +" + available + " Silver from the Festival Patron Coffer!");
    },

    triggerStarfallSalvo: function () {
      if (this.overdriveSalvoLeft > 0) return;
      if (this.salvoCharge < 0.995) {
        var pct = Math.floor(this.salvoCharge * 100);
        this.playSfx("tap", 0.02);
        if (this.onToast) this.onToast("⚡ Starfall Salvo charging (" + pct + "%) — strike canopies & lanterns!");
        return;
      }
      this.salvoCharge = 0;
      this.ironScoops = this.maxScoops;
      this.isMelting = false;
      this.furnaceHeat = 1.0;
      this.overdriveSalvoLeft = 28;
      this.overdriveSalvoTimer = 0.01;
      this.playSfx("bravo", 0.05);
      if (this.onToast) this.onToast("⚡ 28-Star Salvo Unleashed! A thousand golden boughs light the canal!");
    },

    triggerFinalEncore: function () {
      if (this.encoreUsedThisNight) {
        this.playSfx("tap", 0.02);
        if (this.onToast) this.onToast("Final Bellows Encore already used this watch — rekindle to try again!");
        return;
      }
      this.encoreUsedThisNight = true;
      this.timeLeft = Math.max(this.timeLeft, 0) + 35;
      this.modal = null;
      this.ironScoops = this.maxScoops;
      this.isMelting = false;
      this.furnaceHeat = 1.0;
      this.overdriveSalvoLeft = 28;
      this.overdriveSalvoTimer = 0.01;
      this.playSfx("bravo", 0.05);
      if (this.onToast) this.onToast("🔥 Final Bellows Encore! +35s Watch & 28-Star Salvo Ignited!");
    },

    openModal: function (modalName) {
      this.isCharging = false;
      this.chargeRatio = 0;
      var aud = this.getAudioEngine();
      if (aud && typeof aud.setChargeThermalTone === "function") {
        aud.setChargeThermalTone(0, false);
      }
      this.playSfx("tap", 0.02);
      if (modalName === "PAUSE") {
        this.modal = "PAUSE";
        if (aud) {
          var sinceStart = this.elapsedTime - (this.lastBgmStartElapsed || -999);
          if (sinceStart < 0.65) {
            this.bgmSoftMutedForPause = true;
            aud.setBgmVolume(0);
          } else {
            this.bgmSoftMutedForPause = false;
            aud.pauseBgm();
          }
        }
        return;
      }
      if (modalName === "LEVEL_SELECT" || modalName === "LORE" || modalName === "CONTROLS") {
        this.modalReturnTo = this.modal === "PAUSE" ? "PAUSE" : null;
        this.modal = modalName;
        return;
      }
      this.modal = modalName;
    },

    closeModal: function () {
      this.playSfx("tap", 0.02);
      if (
        (this.modal === "LEVEL_SELECT" || this.modal === "LORE" || this.modal === "CONTROLS") &&
        this.modalReturnTo === "PAUSE"
      ) {
        this.modal = "PAUSE";
        this.modalReturnTo = null;
        return;
      }
      var wasPause = this.modal === "PAUSE";
      this.modal = null;
      this.modalReturnTo = null;
      if (wasPause && !this.profile.muted) {
        this.ensureBgmPlaying();
      }
    },

    step: function (dt) {
      var clampedDt = clamp(dt || 1 / 60, 0, 0.08);
      this.elapsedTime += clampedDt;

      if (this.modal === "PAUSE") return;
      if (this.modal !== null) {
        this.stepPrayerTargets(this.scene === "HOME" ? this.homeTargets : this.prayerTargets, clampedDt * 0.4, this.elapsedTime);
        return;
      }

      if (this.scene === "HOME") {
        this.homeShowcaseAngle = Math.sin(this.elapsedTime * 0.86) * 0.24;
        this.targetAimAngle = this.homeShowcaseAngle;
      } else if (this.steerInputDir !== 0) {
        this.setAimDirectionAngle(this.targetAimAngle + this.steerInputDir * 1.52 * clampedDt);
        this.hasDraggedThumb = true;
      }
      this.aimAngle += (this.targetAimAngle - this.aimAngle) * Math.min(1, clampedDt * 18.5);

      if (this.isCharging) {
        var targetPull = 3.0 + this.chargeRatio * 11.5;
        this.windupPull += (targetPull - this.windupPull) * Math.min(1, clampedDt * 16.0);
      } else {
        this.windupPull *= Math.exp(-16.0 * clampedDt);
      }

      var subH = clampedDt * 0.5;
      for (var sIdx = 0; sIdx < 2; sIdx++) {
        var acc = -335.0 * this.strikeOffset - 27.5 * this.strikeVel;
        this.strikeVel += acc * subH;
        this.strikeOffset = clamp(this.strikeOffset + this.strikeVel * subH, -5.2, 14.5);

        var sinkAcc = -245.0 * this.furnaceSink - 22.0 * this.furnaceSinkVel;
        this.furnaceSinkVel += sinkAcc * subH;
        this.furnaceSink = clamp(this.furnaceSink + this.furnaceSinkVel * subH, -1.2, 5.2);
      }
      if (Math.abs(this.strikeOffset) < 0.04 && Math.abs(this.strikeVel) < 0.4) {
        this.strikeOffset = 0;
        this.strikeVel = 0;
      }
      if (Math.abs(this.furnaceSink) < 0.03 && Math.abs(this.furnaceSinkVel) < 0.3) {
        this.furnaceSink = 0;
        this.furnaceSinkVel = 0;
      }
      this.strikeFlash = Math.max(0, this.strikeFlash - clampedDt * 11.0);
      this.strikeAnimTimer = Math.max(0, this.strikeAnimTimer - clampedDt);
      if (this.hasDraggedThumb || Math.abs(this.aimAngle) > 0.055) {
        this.dragHintAlpha = Math.max(0, this.dragHintAlpha - clampedDt * 6.5);
      }

      if (this.furyRemaining > 0) {
        this.furnaceHeat = 1.0;
      } else if (this.isCharging) {
        this.furnaceHeat = clamp(this.furnaceHeat + clampedDt * 0.65, 0.35, 1.0);
      } else {
        this.furnaceHeat = Math.max(0.32, this.furnaceHeat - clampedDt * 0.24);
      }

      for (var dq = this.delayedQuenches.length - 1; dq >= 0; dq--) {
        this.delayedQuenches[dq].timer -= clampedDt;
        if (this.delayedQuenches[dq].timer <= 0) {
          this.playSfx("quench", this.delayedQuenches[dq].gap);
          this.delayedQuenches.splice(dq, 1);
        }
      }

      for (var b = 0; b < this.bankSpectators.length; b++) {
        if (this.bankSpectators[b].cheer > 0) {
          this.bankSpectators[b].cheer = Math.max(0, this.bankSpectators[b].cheer - clampedDt * 2.4);
        }
      }

      if (this.scene !== "PLAYING") {
        this.stepPrayerTargets(this.homeTargets, clampedDt, this.elapsedTime);
        return;
      }

      this.stepPrayerTargets(this.prayerTargets, clampedDt, this.elapsedTime);

      var liveArc = this.computeLaunchArc(this.aimAngle, this.isCharging ? this.chargeRatio : 0.65);
      this.aimX = liveArc.endX;
      this.aimY = liveArc.endY;

      if (this.tutorialHintTimer > 0) {
        this.tutorialHintTimer = Math.max(0, this.tutorialHintTimer - clampedDt);
      }

      this.timeLeft -= clampedDt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.isCharging = false;
        this.chargeRatio = 0;
        var audEnd = this.getAudioEngine();
        if (audEnd && typeof audEnd.setChargeThermalTone === "function") {
          audEnd.setChargeThermalTone(0, false);
        }
        this.modal = "RESULT";
        return;
      }

      if (this.furyRemaining > 0) {
        this.furyRemaining = Math.max(0, this.furyRemaining - clampedDt);
      } else if (this.furyCooldown > 0) {
        this.furyCooldown = Math.max(0, this.furyCooldown - clampedDt);
      }

      if (this.doubleTipsRemaining > 0) {
        this.doubleTipsRemaining = Math.max(0, this.doubleTipsRemaining - clampedDt);
      } else if (this.encoreCooldown > 0) {
        this.encoreCooldown = Math.max(0, this.encoreCooldown - clampedDt);
      }

      if (this.dragonWaveLeft <= 0 && this.dragonCooldown > 0) {
        this.dragonCooldown = Math.max(0, this.dragonCooldown - clampedDt);
      }

      if (this.comboTimer > 0) {
        this.comboTimer -= clampedDt;
        if (this.comboTimer <= 0) this.combo = 0;
      }

      if (this.isMelting) {
        this.meltProgress += clampedDt / this.getMeltDuration();
        if (this.meltProgress >= 1.0) {
          this.isMelting = false;
          this.meltProgress = 0;
          this.ironScoops = this.maxScoops;
        }
      } else if (!this.isCharging && this.ironScoops < this.maxScoops) {
        this.meltProgress += (clampedDt * 0.62) / this.getMeltDuration();
        if (this.meltProgress >= 0.25) {
          this.meltProgress = 0;
          this.ironScoops = Math.min(this.maxScoops, this.ironScoops + 1);
        }
      }

      var aud = this.getAudioEngine();
      var activelyHeating = this.isCharging && (!this.isMelting || this.furyRemaining > 0);
      if (aud && typeof aud.setChargeThermalTone === "function") {
        aud.setChargeThermalTone(this.chargeRatio, activelyHeating && !this.profile.muted);
      }

      if (activelyHeating) {
        this.chargeRatio = clamp(this.chargeRatio + this.getChargeSpeed() * clampedDt, 0, 1.0);
        if (this.chargeRatio >= 1.0) {
          this.peakHoldTimer += clampedDt;
          var autoBeat = this.furyRemaining > 0 ? 0.05 : 0.09;
          if (this.peakHoldTimer >= autoBeat) {
            this.peakHoldTimer = 0;
            this.executeIronFlowerStrike(1.0);
            if (this.isMelting && this.furyRemaining <= 0) {
              this.isCharging = false;
              this.chargeRatio = 0;
            } else {
              this.chargeRatio = this.furyRemaining > 0 ? 0.42 : 0.22;
            }
          }
        }
      }

      if (this.dragonWaveLeft > 0) {
        this.dragonWaveTimer -= clampedDt;
        if (this.dragonWaveTimer <= 0) {
          var waveIdx = 3 - this.dragonWaveLeft;
          var dxs = [195, 114, 276];
          var dys = [138, 162, 154];
          this.setAimTarget(dxs[waveIdx % 3], dys[waveIdx % 3]);
          this.strikeOffset = 11.5;
          this.strikeVel = -210;
          this.furnaceSink = 2.0;
          this.strikeFlash = 1.0;
          this.launchSingleTechnique(dxs[waveIdx % 3], dys[waveIdx % 3], "fire_dragon", false, 1.0);
          this.dragonWaveLeft--;
          this.dragonWaveTimer = 0.52;
        }
      }

      if (this.overdriveSalvoLeft > 0) {
        this.overdriveSalvoTimer -= clampedDt;
        if (this.overdriveSalvoTimer <= 0) {
          var k = 28 - this.overdriveSalvoLeft;
          var sweepU = (k % 7) / 6;
          var sx = 48 + sweepU * 294;
          var sy = 116 + (k % 3) * 44;
          this.setAimTarget(sx, sy);
          this.strikeOffset = 9.8;
          this.strikeVel = -185;
          this.furnaceSink = 1.5;
          this.strikeFlash = 1.0;
          var tType =
            k % 7 === 6 && this.profile.fireDragonUnlocked
              ? "fire_dragon"
              : k % 3 === 0
                ? "weeping_willow"
                : k % 3 === 1
                  ? "pear_canopy"
                  : "copper_pavilion";
          this.launchSingleTechnique(sx, sy, tType, k % 3 !== 0, 1.0);
          this.overdriveSalvoLeft--;
          this.overdriveSalvoTimer = 0.13;
        }
      }
    },
  };

  IronFlower.app = app;
})();
