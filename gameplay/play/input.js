/**
 * gameplay/play/input.js — Molten Stars: 1600°C Iron Fireworks
 * Unified Desktop Widescreen (Mouse Hold/Drag/Hover + Spacebar Hold/Release + A/D/Arrow Steering)
 * & 9:16 Mobile Portrait Zero-Occlusion Single-Thumb Touch Controller.
 */

(function () {
  var IronFlower = (window.IronFlower = window.IronFlower || {});

  function getLogicalStagePos(clientX, clientY) {
    var root = document.getElementById("stage-root") || window.canvas;
    if (!root || typeof root.getBoundingClientRect !== "function") {
      return { x: clientX, y: clientY };
    }
    var rect = root.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) {
      return { x: clientX, y: clientY };
    }
    var renderer = IronFlower.renderer;
    var logicalW = (renderer && renderer.view && renderer.view.cssW) || rect.width;
    var logicalH = (renderer && renderer.view && renderer.view.cssH) || rect.height;
    return {
      x: ((clientX - rect.left) * logicalW) / rect.width,
      y: ((clientY - rect.top) * logicalH) / rect.height,
    };
  }

  function findHitZone(renderer, dx, dy) {
    var zones = renderer.hitZones || [];
    for (var i = zones.length - 1; i >= 0; i--) {
      var z = zones[i];
      if (dx >= z.x && dx <= z.x + z.w && dy >= z.y && dy <= z.y + z.h) {
        return z;
      }
    }
    return null;
  }

  function dispatchZoneAction(app, zone) {
    if (!app || !zone) return;
    app.ensureBgmPlaying();
    switch (zone.id) {
      case "HOME_START":
        app.startLevel(app.profile.highestUnlockedLevel);
        break;
      case "OPEN_LEVELS_HOME":
      case "PAUSE_LEVELS":
        app.openModal("LEVEL_SELECT");
        break;
      case "CLOSE_LEVELS":
      case "CLOSE_MODAL":
      case "PAUSE_RESUME":
        app.closeModal();
        break;
      case "SELECT_LEVEL":
        app.startLevel(zone.payload);
        break;
      case "OPEN_UPGRADE":
        app.openModal("UPGRADE");
        break;
      case "BUY_UPGRADE":
        app.buyUpgrade(zone.payload);
        break;
      case "OPEN_LORE":
        app.openModal("LORE");
        break;
      case "OPEN_CONTROLS":
        app.openModal("CONTROLS");
        break;
      case "CYCLE_LORE_NEXT":
        app.cycleLoreCard(1);
        break;
      case "CYCLE_LORE_PREV":
        app.cycleLoreCard(-1);
        break;
      case "BTN_PAUSE":
        app.openModal("PAUSE");
        break;
      case "PAUSE_RESTART":
        app.startLevel(app.currentLevelId);
        break;
      case "PAUSE_HOME":
        app.isCharging = false;
        app.chargeRatio = 0;
        app.modal = null;
        app.modalReturnTo = null;
        app.scene = "HOME";
        app.ensureBgmPlaying();
        app.playSfx("tap", 0.02);
        break;
      case "TOGGLE_MUTE":
        app.toggleMute();
        break;
      case "BTN_SKILL_FURY":
        app.triggerBellowsFury();
        break;
      case "BTN_SKILL_DRAGON":
        app.triggerFireDragon();
        break;
      case "BTN_SKILL_ENCORE":
        app.triggerPatronEncore();
        break;
      case "BTN_CLAIM_COFFER":
        app.claimPatronCoffer();
        break;
      case "BTN_SKILL_SALVO":
        app.triggerStarfallSalvo();
        break;
      case "RESULT_FINAL_ENCORE":
        app.triggerFinalEncore();
        break;
      default:
        break;
    }
  }

  function installInput() {
    var targetEl = document.getElementById("stage-root") || window.canvas;
    if (!targetEl || window.__moltenStarsInputBound) return;
    window.__moltenStarsInputBound = true;

    var pointerDown = false;
    var spaceHeld = false;
    var spaceConsumedForNav = false;
    var keysHeld = { left: false, right: false };

    function syncSteerDir() {
      var app = IronFlower.app;
      if (!app) return;
      app.steerInputDir = (keysHeld.right ? 1 : 0) - (keysHeld.left ? 1 : 0);
    }

    function handleDown(clientX, clientY) {
      var app = IronFlower.app;
      var renderer = IronFlower.renderer;
      if (!app || !renderer) return;

      var logical = getLogicalStagePos(clientX, clientY);
      var pt = renderer.screenToDesign(logical.x, logical.y);
      var hit = findHitZone(renderer, pt.x, pt.y);

      if (hit) {
        pointerDown = false;
        if (!spaceHeld) {
          app.isCharging = false;
          app.chargeRatio = 0;
        }
        dispatchZoneAction(app, hit);
        return;
      }

      if (app.scene === "PLAYING" && app.modal === null) {
        if (pt.y >= 42 && pt.y <= 626 && pt.x >= -140 && pt.x <= 530) {
          pointerDown = true;
          app.ensureBgmPlaying();
          app.beginChargeAim(pt.x, pt.y);
        }
      }
    }

    function handleMove(clientX, clientY, isTouch) {
      var app = IronFlower.app;
      var renderer = IronFlower.renderer;
      if (!app || !renderer || app.scene !== "PLAYING" || app.modal !== null) return;

      var logical = getLogicalStagePos(clientX, clientY);
      var pt = renderer.screenToDesign(logical.x, logical.y);

      if (pointerDown) {
        app.updateChargeAim(pt.x, pt.y);
      } else if (!isTouch && typeof app.hoverAim === "function") {
        app.hoverAim(pt.x, pt.y);
      }
    }

    function handleUp() {
      if (!pointerDown) return;
      pointerDown = false;
      if (!spaceHeld && IronFlower.app) {
        IronFlower.app.endChargeAndThrow();
      }
    }

    targetEl.addEventListener(
      "touchstart",
      function (e) {
        if (e && typeof e.preventDefault === "function") e.preventDefault();
        var t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);
        if (t) handleDown(t.clientX, t.clientY);
      },
      { passive: false }
    );

    targetEl.addEventListener(
      "touchmove",
      function (e) {
        if (e && typeof e.preventDefault === "function") e.preventDefault();
        var t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);
        if (t) handleMove(t.clientX, t.clientY, true);
      },
      { passive: false }
    );

    targetEl.addEventListener(
      "touchend",
      function (e) {
        if (e && typeof e.preventDefault === "function") e.preventDefault();
        handleUp();
      },
      { passive: false }
    );

    targetEl.addEventListener(
      "touchcancel",
      function (e) {
        if (e && typeof e.preventDefault === "function") e.preventDefault();
        handleUp();
      },
      { passive: false }
    );

    targetEl.addEventListener("mousedown", function (e) {
      if (e.button !== 0) return;
      handleDown(e.clientX, e.clientY);
    });

    window.addEventListener("mousemove", function (e) {
      handleMove(e.clientX, e.clientY, false);
    });

    window.addEventListener("mouseup", function () {
      handleUp();
    });

    // ─── Desktop Keyboard Controls (Space Hold/Release, A/D & Arrow Aiming, 1-4 Forge Skills, L/M/P/Esc) ───
    window.addEventListener("keydown", function (e) {
      var app = IronFlower.app;
      if (!app) return;
      var code = e.code || "";

      if (code === "Space") {
        if (typeof e.preventDefault === "function") e.preventDefault();
        if (e.repeat) return;
        app.ensureBgmPlaying();
        if (app.modal === "PAUSE") {
          spaceConsumedForNav = true;
          app.closeModal();
          return;
        }
        if (app.modal === "RESULT") {
          spaceConsumedForNav = true;
          app.startLevel(app.currentLevelId);
          return;
        }
        if (app.modal !== null) return;
        if (app.scene === "HOME") {
          spaceConsumedForNav = true;
          app.startLevel(app.profile.highestUnlockedLevel);
          return;
        }
        if (app.scene === "PLAYING") {
          spaceConsumedForNav = false;
          spaceHeld = true;
          app.beginKeyboardCharge();
        }
        return;
      }

      if (code === "Enter") {
        if (app.scene === "HOME" && app.modal === null) {
          app.startLevel(app.profile.highestUnlockedLevel);
        } else if (app.modal === "PAUSE") {
          app.closeModal();
        }
        return;
      }

      if (code === "ArrowLeft" || code === "KeyA") {
        if (app.modal === "LORE" && !e.repeat) {
          app.cycleLoreCard(-1);
          return;
        }
        keysHeld.left = true;
        syncSteerDir();
        return;
      }

      if (code === "ArrowRight" || code === "KeyD") {
        if (app.modal === "LORE" && !e.repeat) {
          app.cycleLoreCard(1);
          return;
        }
        keysHeld.right = true;
        syncSteerDir();
        return;
      }

      if (e.repeat) return;

      if (code === "KeyM") {
        app.toggleMute();
      } else if (code === "KeyL") {
        if (app.modal === "LORE") app.closeModal();
        else if (app.modal === null || app.modal === "PAUSE") app.openModal("LORE");
      } else if (code === "Escape" || code === "KeyP") {
        if (app.modal !== null) app.closeModal();
        else if (app.scene === "PLAYING") app.openModal("PAUSE");
      } else if (code === "Digit1" && app.scene === "PLAYING" && app.modal === null) {
        app.triggerBellowsFury();
      } else if (code === "Digit2" && app.scene === "PLAYING" && app.modal === null) {
        app.triggerFireDragon();
      } else if (code === "Digit3" && app.scene === "PLAYING" && app.modal === null) {
        app.triggerPatronEncore();
      } else if (code === "Digit4") {
        if (app.modal === "UPGRADE") app.closeModal();
        else if (app.modal === null) app.openModal("UPGRADE");
      } else if (code === "KeyE" && app.scene === "PLAYING" && app.modal === null) {
        app.triggerStarfallSalvo();
      }
    });

    window.addEventListener("keyup", function (e) {
      var app = IronFlower.app;
      if (!app) return;
      var code = e.code || "";

      if (code === "Space") {
        if (typeof e.preventDefault === "function") e.preventDefault();
        spaceHeld = false;
        if (spaceConsumedForNav) {
          spaceConsumedForNav = false;
          return;
        }
        if (!pointerDown && app.scene === "PLAYING" && app.modal === null) {
          app.endChargeAndThrow();
        }
        return;
      }

      if (code === "ArrowLeft" || code === "KeyA") {
        keysHeld.left = false;
        syncSteerDir();
      } else if (code === "ArrowRight" || code === "KeyD") {
        keysHeld.right = false;
        syncSteerDir();
      }
    });

    window.addEventListener("blur", function () {
      pointerDown = false;
      spaceHeld = false;
      spaceConsumedForNav = false;
      keysHeld.left = false;
      keysHeld.right = false;
      syncSteerDir();
      if (IronFlower.app && IronFlower.app.isCharging) {
        IronFlower.app.endChargeAndThrow();
      }
    });
  }

  installInput();
})();
