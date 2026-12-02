/**
 * Soundless Step — Main Game Engine
 */
(() => {
  "use strict";

  const VIEW_W = 960;
  const VIEW_H = 540;
  const STORAGE_KEY = "soundless_step_highscore";

  const PHYSICS = {
    gravity: 1650,
    jumpVel: -610,
    runSpeed: 270,
    sneakSpeed: 135,
    maxFall: 860,
    coyoteTime: 0.11,
    jumpBuffer: 0.11
  };

  // DOM References
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hud = document.getElementById("hud");
  const hudLevel = document.getElementById("hud-level");
  const hudHearts = document.getElementById("hud-hearts");
  const hudScore = document.getElementById("hud-score");
  const hudShards = document.getElementById("hud-shards");
  const hudNoiseFill = document.getElementById("hud-noise-fill");
  const hudNoiseState = document.getElementById("hud-noise-state");
  const controlsHint = document.getElementById("controls-hint");
  const levelBanner = document.getElementById("level-banner");
  const bannerSub = document.getElementById("banner-sub");
  const bannerTitle = document.getElementById("banner-title");
  const bannerTip = document.getElementById("banner-tip");

  const screens = {
    start: document.getElementById("start-screen"),
    instructions: document.getElementById("instructions-screen"),
    pause: document.getElementById("pause-screen"),
    levelComplete: document.getElementById("level-complete-screen"),
    gameOver: document.getElementById("gameover-screen"),
    victory: document.getElementById("victory-screen")
  };

  const audio = new SoundEngine();

  // Game State
  let gameState = "menu"; // "menu" | "playing" | "paused" | "levelComplete" | "gameOver" | "victory"
  let returnFromInstructions = "menu";
  let selectedStartLevel = 0;
  let currentLevelIdx = 0;
  let score = 0;
  let levelBaseScore = 0;
  let highScore = Number(localStorage.getItem(STORAGE_KEY) || 0);
  let totalAlertsRun = 0;
  let levelAlerts = 0;
  let elapsedTime = 0;

  // World & Entity State
  let level = null;
  let platforms = [];
  let hazards = [];
  let sentries = [];
  let shards = [];
  let checkpoints = [];
  let activeSpawn = { x: 60, y: 400 };
  let ripples = [];
  let particles = [];
  let stars = [];
  let fireflies = [];
  let camera = { x: 0, y: 0 };
  let noiseLevel = 0;
  let screenShake = 0;

  const player = {
    x: 0,
    y: 0,
    w: 26,
    h: 36,
    vx: 0,
    vy: 0,
    facing: 1,
    onGround: false,
    standingPlatform: null,
    groundType: "normal",
    sneaking: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    stepTimer: 0,
    invulnTimer: 0,
    hearts: 3,
    maxHearts: 3,
    squashX: 1,
    squashY: 1,
    scarfNodes: []
  };

  // Input State
  const keys = {
    left: false,
    right: false,
    jump: false,
    jumpPressed: false,
    sneak: false
  };

  // =========================================================================
  // Initialization & Atmospheric Background Seeds
  // =========================================================================
  function initAtmosphere() {
    stars = Array.from({ length: 65 }, () => ({
      x: Math.random() * VIEW_W,
      y: Math.random() * (VIEW_H * 0.68),
      r: 0.8 + Math.random() * 1.6,
      phase: Math.random() * Math.PI * 2,
      speed: 1 + Math.random() * 2
    }));

    fireflies = Array.from({ length: 24 }, () => ({
      x: Math.random() * VIEW_W,
      y: Math.random() * VIEW_H,
      vx: -12 + Math.random() * 24,
      vy: -8 + Math.random() * 16,
      r: 1.5 + Math.random() * 2,
      phase: Math.random() * Math.PI * 2
    }));
  }

  function updateHighScoreUI() {
    document.getElementById("menu-highscore").textContent = highScore;
    document.getElementById("gameover-high").textContent = highScore;
    document.getElementById("victory-high").textContent = highScore;
  }

  function saveHighScore(val) {
    if (val > highScore) {
      highScore = val;
      localStorage.setItem(STORAGE_KEY, String(highScore));
      updateHighScoreUI();
    }
  }

  // =========================================================================
  // Screen & UI Management
  // =========================================================================
  function hideAllScreens() {
    Object.values(screens).forEach((el) => el.classList.add("hidden"));
  }

  function showScreen(name) {
    hideAllScreens();
    if (screens[name]) screens[name].classList.remove("hidden");
  }

  function setHudVisible(visible) {
    hud.classList.toggle("hidden", !visible);
    controlsHint.classList.toggle("hidden", !visible);
  }

  function showLevelBanner() {
    bannerSub.textContent = `LEVEL ${currentLevelIdx + 1} OF ${LEVELS.length}`;
    bannerTitle.textContent = level.name;
    bannerTip.textContent = level.tip;
    levelBanner.classList.remove("hidden");
    // Restart CSS animation cleanly
    levelBanner.style.animation = "none";
    void levelBanner.offsetWidth;
    levelBanner.style.animation = "";
  }

  function updateHUD() {
    hudLevel.textContent = `${currentLevelIdx + 1}/${LEVELS.length}`;
    hudScore.textContent = score;
    const collected = shards.filter((s) => s.collected).length;
    hudShards.textContent = `${collected}/${shards.length}`;

    // Hearts
    hudHearts.innerHTML = "";
    for (let i = 0; i < player.maxHearts; i++) {
      const span = document.createElement("span");
      span.className = "heart" + (i >= player.hearts ? " lost" : "");
      span.textContent = "❤";
      hudHearts.appendChild(span);
    }

    // Noise bar
    const pct = Math.min(100, Math.round(noiseLevel));
    hudNoiseFill.style.width = `${pct}%`;
    if (pct < 12) {
      hudNoiseState.textContent = "SILENT";
      hudNoiseState.style.color = "#34d399";
      hudNoiseFill.style.background = "linear-gradient(90deg, #34d399, #38bdf8)";
    } else if (pct < 52) {
      hudNoiseState.textContent = "QUIET";
      hudNoiseState.style.color = "#fbbf24";
      hudNoiseFill.style.background = "linear-gradient(90deg, #38bdf8, #fbbf24)";
    } else {
      hudNoiseState.textContent = "LOUD!";
      hudNoiseState.style.color = "#fb7185";
      hudNoiseFill.style.background = "linear-gradient(90deg, #fbbf24, #fb7185)";
    }
  }

  // =========================================================================
  // Level Loading & Reset
  // =========================================================================
  function loadLevel(idx, preserveScore = true) {
    currentLevelIdx = idx;
    const src = LEVELS[idx];
    level = src;

    if (!preserveScore) {
      score = 0;
      totalAlertsRun = 0;
    }
    levelBaseScore = score;
    levelAlerts = 0;
    noiseLevel = 0;
    ripples = [];
    particles = [];

    platforms = src.platforms.map((p) => ({
      ...p,
      originX: p.x,
      originY: p.y,
      dx: 0,
      dy: 0,
      phase: 0
    }));

    hazards = src.hazards.map((h) => ({
      ...h,
      openTimer: 0,
      openAmount: h.type === "spikes" ? 1 : 0
    }));

    sentries = src.sentries.map((s) => ({
      ...s,
      w: 30,
      h: 36,
      dir: 1,
      alerted: false,
      alertTimer: 0,
      wasAlertedThisCycle: false,
      bobPhase: Math.random() * Math.PI * 2
    }));

    shards = src.shards.map((sh) => ({
      x: sh.x,
      y: sh.y,
      r: 10,
      collected: false,
      phase: Math.random() * Math.PI * 2
    }));

    checkpoints = src.checkpoints.map((cp) => ({
      x: cp.x,
      y: cp.y,
      activated: false
    }));

    activeSpawn = { x: src.spawn.x, y: src.spawn.y };
    player.hearts = player.maxHearts;
    respawnPlayer(true);

    camera.x = Math.max(0, Math.min(level.width - VIEW_W, player.x - VIEW_W * 0.35));
    camera.y = Math.max(0, Math.min(level.height - VIEW_H, player.y - VIEW_H * 0.55));

    updateHUD();
    showLevelBanner();
  }

  function respawnPlayer(fullReset = false) {
    player.x = activeSpawn.x;
    player.y = activeSpawn.y;
    player.vx = 0;
    player.vy = 0;
    player.onGround = false;
    player.standingPlatform = null;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    player.invulnTimer = fullReset ? 0.5 : 1.4;
    player.squashX = 1;
    player.squashY = 1;
    player.scarfNodes = Array.from({ length: 5 }, () => ({
      x: player.x + player.w / 2,
      y: player.y + 14
    }));
  }

  function startGame(startIdx = 0) {
    audio.init();
    hideAllScreens();
    setHudVisible(true);
    loadLevel(startIdx, false);
    gameState = "playing";
  }

  function restartCurrentLevel() {
    audio.init();
    hideAllScreens();
    setHudVisible(true);
    score = levelBaseScore;
    loadLevel(currentLevelIdx, true);
    gameState = "playing";
  }

  // =========================================================================
  // Sound Ripple & Particle Helpers
  // =========================================================================
  function emitSoundRipple(x, y, maxRadius, noiseBoost, color = "#38bdf8") {
    ripples.push({
      x,
      y,
      radius: 8,
      maxRadius,
      alpha: 0.9,
      color,
      active: true
    });
    noiseLevel = Math.min(100, noiseLevel + noiseBoost);

    // Check sentries immediately and while expanding
    checkRippleTriggers(x, y, maxRadius);
  }

  function checkRippleTriggers(rx, ry, radius) {
    for (const s of sentries) {
      const sx = s.x + s.w / 2;
      const sy = s.y + s.h / 2;
      const dist = Math.hypot(sx - rx, sy - ry);
      if (dist <= radius + s.hearingRadius * 0.45) {
        triggerSentryAlert(s);
      }
    }

    for (const h of hazards) {
      if (h.type === "soundSpikes") {
        const hx = h.x + h.w / 2;
        const hy = h.y + h.h / 2;
        const dist = Math.hypot(hx - rx, hy - ry);
        if (dist <= radius + (h.triggerRadius || 180) * 0.45) {
          h.openTimer = 1.9;
        }
      }
    }
  }

  function triggerSentryAlert(sentry) {
    if (!sentry.alerted) {
      audio.playAlert();
      levelAlerts += 1;
      totalAlertsRun += 1;
      spawnParticles(sentry.x + sentry.w / 2, sentry.y, "#fb7185", 10, 120);
    }
    sentry.alerted = true;
    sentry.alertTimer = 4.2;
  }

  function spawnParticles(x, y, color, count = 8, speed = 110) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.35 + Math.random() * 0.65) * speed;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - 30,
        r: 2 + Math.random() * 2.5,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        color
      });
    }
  }

  // =========================================================================
  // Damage, Checkpoints & Level Flow
  // =========================================================================
  function hurtPlayer(reason = "Caught by an Echo Sentry.") {
    if (player.invulnTimer > 0 || gameState !== "playing") return;

    player.hearts -= 1;
    audio.playHurt();
    screenShake = 0.25;
    spawnParticles(player.x + player.w / 2, player.y + player.h / 2, "#fb7185", 16, 170);
    updateHUD();

    if (player.hearts <= 0) {
      gameState = "gameOver";
      saveHighScore(score);
      document.getElementById("gameover-reason").textContent = reason;
      document.getElementById("gameover-score").textContent = score;
      updateHighScoreUI();
      showScreen("gameOver");
      return;
    }

    respawnPlayer(false);
  }

  function completeLevel() {
    if (gameState !== "playing") return;
    audio.playLevelComplete();

    const collectedCount = shards.filter((s) => s.collected).length;
    let stealthBonus = 0;
    if (levelAlerts === 0) stealthBonus = 300;
    else if (levelAlerts === 1) stealthBonus = 150;

    score += stealthBonus;
    saveHighScore(score);

    if (currentLevelIdx >= LEVELS.length - 1) {
      gameState = "victory";
      document.getElementById("victory-score").textContent = score;
      document.getElementById("victory-alerts").textContent = totalAlertsRun;
      updateHighScoreUI();
      showScreen("victory");
    } else {
      gameState = "levelComplete";
      document.getElementById("complete-title").textContent = `Level ${currentLevelIdx + 1} Complete!`;
      document.getElementById("stat-shards").textContent = `${collectedCount} / ${shards.length}`;
      document.getElementById("stat-stealth").textContent = `+${stealthBonus}`;
      document.getElementById("stat-total").textContent = score;
      showScreen("levelComplete");
    }
  }

  // =========================================================================
  // Update Loop
  // =========================================================================
  function rectsOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function updatePlatforms(dt) {
    for (const p of platforms) {
      p.dx = 0;
      p.dy = 0;
      if (p.type !== "moving") continue;

      const prevX = p.x;
      const prevY = p.y;
      const travel = Math.abs(p.distance) || 1;
      const angularSpeed = p.speed / travel;
      p.phase += dt * angularSpeed * Math.PI;
      const t = (1 - Math.cos(p.phase)) * 0.5; // Smooth 0 -> 1 -> 0 oscillation

      if (p.axis === "x") {
        p.x = p.originX + p.distance * t;
      } else {
        p.y = p.originY + p.distance * t;
      }
      p.dx = p.x - prevX;
      p.dy = p.y - prevY;
    }
  }

  function updatePlayer(dt) {
    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    if (player.coyoteTimer > 0) player.coyoteTimer -= dt;
    if (player.jumpBufferTimer > 0) player.jumpBufferTimer -= dt;

    if (keys.jumpPressed) {
      player.jumpBufferTimer = PHYSICS.jumpBuffer;
      keys.jumpPressed = false;
    }

    // Carry player with moving platform
    if (player.onGround && player.standingPlatform) {
      player.x += player.standingPlatform.dx;
      player.y += player.standingPlatform.dy;
    }

    player.sneaking = keys.sneak;
    const moveDir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (moveDir !== 0) player.facing = moveDir;

    const targetSpeed = moveDir * (player.sneaking ? PHYSICS.sneakSpeed : PHYSICS.runSpeed);
    // Responsive horizontal acceleration
    const accel = player.onGround ? 24 : 14;
    player.vx += (targetSpeed - player.vx) * Math.min(1, accel * dt);
    if (Math.abs(player.vx) < 4 && moveDir === 0) player.vx = 0;

    // Jump execution (coyote + buffered)
    if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
      player.vy = PHYSICS.jumpVel;
      player.onGround = false;
      player.standingPlatform = null;
      player.coyoteTimer = 0;
      player.jumpBufferTimer = 0;
      player.squashX = 0.78;
      player.squashY = 1.24;
      audio.playJump();
      spawnParticles(player.x + player.w / 2, player.y + player.h, "#7dd3fc", 6, 85);
    }

    // Variable jump height when button released early
    if (!keys.jump && player.vy < -220) {
      player.vy += PHYSICS.gravity * 1.35 * dt;
    }

    // Gravity
    player.vy = Math.min(PHYSICS.maxFall, player.vy + PHYSICS.gravity * dt);

    // Horizontal Movement & Collision
    player.x += player.vx * dt;
    player.x = Math.max(0, Math.min(level.width - player.w, player.x));

    for (const p of platforms) {
      if (rectsOverlap(player, p)) {
        if (player.vx > 0) {
          player.x = p.x - player.w;
          player.vx = 0;
        } else if (player.vx < 0) {
          player.x = p.x + p.w;
          player.vx = 0;
        }
      }
    }

    // Vertical Movement & Collision
    const wasOnGround = player.onGround;
    const impactVy = player.vy;
    player.y += player.vy * dt;
    player.onGround = false;
    player.standingPlatform = null;

    for (const p of platforms) {
      if (rectsOverlap(player, p)) {
        if (player.vy >= 0) {
          player.y = p.y - player.h;
          player.vy = 0;
          player.onGround = true;
          player.standingPlatform = p;
          player.groundType = p.type;
          player.coyoteTimer = PHYSICS.coyoteTime;
        } else if (player.vy < 0) {
          player.y = p.y + p.h;
          player.vy = 0;
        }
      }
    }

    // Landing feedback & Sound Ripple
    if (!wasOnGround && player.onGround) {
      player.squashX = 1.24;
      player.squashY = 0.78;
      const footX = player.x + player.w / 2;
      const footY = player.y + player.h;

      if (player.groundType === "moss") {
        audio.playLand("moss", 0.3);
        spawnParticles(footX, footY, "#34d399", 7, 70);
      } else if (player.groundType === "chime") {
        if (player.sneaking && impactVy < 430) {
          audio.playLand("chime", 0.25);
          emitSoundRipple(footX, footY, 95, 16, "#fbbf24");
        } else {
          audio.playLand("chime", 1);
          emitSoundRipple(footX, footY, 275, 70, "#fbbf24");
          spawnParticles(footX, footY, "#fbbf24", 10, 110);
        }
      } else {
        // Normal or moving stone
        if (player.sneaking || impactVy < 250) {
          audio.playLand("normal", 0.25);
          if (!player.sneaking) emitSoundRipple(footX, footY, 65, 10, "#38bdf8");
        } else {
          const intensity = Math.min(1, impactVy / 680);
          audio.playLand("normal", intensity);
          emitSoundRipple(footX, footY, 130 + intensity * 90, 28 + intensity * 26, "#38bdf8");
          spawnParticles(footX, footY, "#94a3b8", 6, 80);
        }
      }
    }

    // Footstep sound ripples while walking/running
    if (player.onGround && Math.abs(player.vx) > 30) {
      if (!player.sneaking) {
        player.stepTimer -= dt;
        if (player.stepTimer <= 0) {
          const footX = player.x + player.w / 2;
          const footY = player.y + player.h;
          if (player.groundType === "chime") {
            player.stepTimer = 0.22;
            audio.playStep("chime", 0.85);
            emitSoundRipple(footX, footY, 240, 44, "#fbbf24");
          } else if (player.groundType !== "moss") {
            player.stepTimer = 0.26;
            audio.playStep("normal", 0.55);
            emitSoundRipple(footX, footY, 118, 20, "#38bdf8");
          } else {
            player.stepTimer = 0.28;
          }
        }
      }
    } else {
      player.stepTimer = 0.06;
    }

    // Recover squash & stretch smoothly
    player.squashX += (1 - player.squashX) * Math.min(1, 14 * dt);
    player.squashY += (1 - player.squashY) * Math.min(1, 14 * dt);

    // Update flowing scarf nodes
    const anchorX = player.x + player.w / 2 - player.facing * 5;
    const anchorY = player.y + (player.sneaking ? 17 : 13);
    player.scarfNodes[0].x = anchorX;
    player.scarfNodes[0].y = anchorY;
    for (let i = 1; i < player.scarfNodes.length; i++) {
      const prev = player.scarfNodes[i - 1];
      const cur = player.scarfNodes[i];
      cur.x += (prev.x - player.facing * 5 - cur.x) * Math.min(1, 18 * dt);
      cur.y += (prev.y + Math.sin(elapsedTime * 8 + i) * 1.2 - cur.y) * Math.min(1, 18 * dt);
    }

    // Pit fall check
    if (player.y > level.height + 60) {
      hurtPlayer("You fell into the silent abyss.");
    }
  }

  function updateSentries(dt) {
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;

    for (const s of sentries) {
      s.bobPhase += dt * 3;

      if (s.alerted) {
        s.alertTimer -= dt;
        // Chase player horizontally inside patrol bounds
        const sx = s.x + s.w / 2;
        if (Math.abs(px - sx) > 8) {
          s.dir = px > sx ? 1 : -1;
        }
        s.x += s.dir * s.alertSpeed * dt;
        if (s.x <= s.patrolMinX) {
          s.x = s.patrolMinX;
          s.dir = 1;
        } else if (s.x + s.w >= s.patrolMaxX) {
          s.x = s.patrolMaxX - s.w;
          s.dir = -1;
        }

        if (s.alertTimer <= 0) {
          s.alerted = false;
        }
      } else if (s.mode === "patrol") {
        s.x += s.dir * s.speed * dt;
        if (s.x <= s.patrolMinX) {
          s.x = s.patrolMinX;
          s.dir = 1;
        } else if (s.x + s.w >= s.patrolMaxX) {
          s.x = s.patrolMaxX - s.w;
          s.dir = -1;
        }
      }

      // If player moves right next to sentry without sneaking, proximity wakes it
      const distToPlayer = Math.hypot(px - (s.x + s.w / 2), py - (s.y + s.h / 2));
      if (!player.sneaking && Math.abs(player.vx) > 90 && distToPlayer < 85) {
        triggerSentryAlert(s);
      }

      // Direct contact check (slightly forgiving inset hitbox)
      const sentryBox = { x: s.x + 3, y: s.y + 4, w: s.w - 6, h: s.h - 4 };
      if (rectsOverlap(player, sentryBox)) {
        hurtPlayer("An Echo Sentry caught you!");
      }
    }
  }

  function updateWorldObjects(dt) {
    // Hazards
    for (const h of hazards) {
      if (h.type === "soundSpikes") {
        if (h.openTimer > 0) {
          h.openTimer = Math.max(0, h.openTimer - dt);
          h.openAmount = Math.min(1, h.openAmount + dt * 9);
        } else {
          h.openAmount = Math.max(0, h.openAmount - dt * 4);
        }
      }

      if (h.openAmount > 0.45) {
        const spikeBox = {
          x: h.x + 4,
          y: h.y + h.h * (1 - h.openAmount) + 4,
          w: h.w - 8,
          h: h.h * h.openAmount - 4
        };
        if (rectsOverlap(player, spikeBox)) {
          hurtPlayer(
            h.type === "soundSpikes"
              ? "Noise triggered the Acoustic Spikes!"
              : "You hit sharp stone thorns."
          );
        }
      }
    }

    // Checkpoints
    for (const cp of checkpoints) {
      if (!cp.activated) {
        const box = { x: cp.x - 16, y: cp.y - 44, w: 32, h: 44 };
        if (rectsOverlap(player, box)) {
          cp.activated = true;
          activeSpawn = { x: cp.x - player.w / 2, y: cp.y - player.h - 4 };
          audio.playCheckpoint();
          spawnParticles(cp.x, cp.y - 26, "#34d399", 14, 120);
        }
      }
    }

    // Shards
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    for (const sh of shards) {
      sh.phase += dt * 3.5;
      if (!sh.collected && Math.hypot(px - sh.x, py - sh.y) < sh.r + 16) {
        sh.collected = true;
        score += 100;
        audio.playShard();
        spawnParticles(sh.x, sh.y, "#38bdf8", 12, 130);
      }
    }

    // Goal Shrine
    if (rectsOverlap(player, level.goal)) {
      completeLevel();
    }

    // Ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.radius += 260 * dt;
      r.alpha = Math.max(0, 1 - r.radius / r.maxRadius);
      if (r.radius >= r.maxRadius) {
        ripples.splice(i, 1);
      }
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 280 * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    // Noise decay
    noiseLevel = Math.max(0, noiseLevel - 38 * dt);
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt);
  }

  function updateCamera(dt) {
    const targetX = Math.max(0, Math.min(level.width - VIEW_W, player.x + player.w / 2 - VIEW_W * 0.42));
    const targetY = Math.max(0, Math.min(level.height - VIEW_H, player.y + player.h / 2 - VIEW_H * 0.54));
    camera.x += (targetX - camera.x) * Math.min(1, 7 * dt);
    camera.y += (targetY - camera.y) * Math.min(1, 6 * dt);
  }

  function updateAtmosphere(dt) {
    for (const f of fireflies) {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.phase += dt * 2.5;
      if (f.x < -10) f.x = VIEW_W + 10;
      if (f.x > VIEW_W + 10) f.x = -10;
      if (f.y < -10) f.y = VIEW_H + 10;
      if (f.y > VIEW_H + 10) f.y = -10;
    }
  }

  // =========================================================================
  // Rendering
  // =========================================================================
  function drawBackground() {
    const theme = level ? level.theme : LEVELS[0].theme;
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, theme.skyTop);
    grad.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Twinkling stars
    for (const st of stars) {
      const alpha = 0.35 + 0.55 * Math.sin(elapsedTime * st.speed + st.phase);
      ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc((st.x - camera.x * 0.05 + VIEW_W) % VIEW_W, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing Moon
    const moonX = 780 - camera.x * 0.04;
    const moonY = 92;
    const moonGlow = ctx.createRadialGradient(moonX, moonY, 12, moonX, moonY, 76);
    moonGlow.addColorStop(0, "rgba(224, 242, 254, 0.35)");
    moonGlow.addColorStop(1, "rgba(224, 242, 254, 0)");
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 76, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.arc(moonX, moonY, 26, 0, Math.PI * 2);
    ctx.fill();

    // Parallax Hills & Ancient Pillars
    drawParallaxLayer(0.18, theme.hillFar, 360, 55, 220);
    drawParallaxLayer(0.34, theme.hillNear, 420, 42, 165);

    // Fireflies
    for (const f of fireflies) {
      const alpha = 0.25 + 0.45 * Math.sin(f.phase);
      ctx.fillStyle = `rgba(125, 211, 252, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawParallaxLayer(factor, color, baseY, amp, step) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, VIEW_H);
    const offset = -(camera.x * factor) % step;
    for (let x = offset - step; x <= VIEW_W + step; x += step) {
      const worldIndex = Math.floor((x - offset + camera.x * factor) / step);
      const peak = Math.sin(worldIndex * 1.7) * amp;
      ctx.lineTo(x, baseY + peak);
      ctx.lineTo(x + step * 0.5, baseY - amp * 0.45 + peak * 0.5);
    }
    ctx.lineTo(VIEW_W, VIEW_H);
    ctx.closePath();
    ctx.fill();
  }

  function drawPlatforms() {
    for (const p of platforms) {
      // Base stone body
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 6);
      ctx.fill();

      // Subtle stone brick lines
      ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
      ctx.lineWidth = 1;
      ctx.strokeRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);

      if (p.type === "moss") {
        // Lush silent moss cap
        ctx.fillStyle = "#10b981";
        ctx.beginPath();
        ctx.roundRect(p.x - 1, p.y - 2, p.w + 2, 9, 5);
        ctx.fill();

        ctx.fillStyle = "#6ee7b7";
        ctx.fillRect(p.x + 6, p.y, p.w - 12, 2);
      } else if (p.type === "chime") {
        // Resonant amber chime bar
        ctx.fillStyle = "#d97706";
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, 8, 4);
        ctx.fill();

        ctx.fillStyle = "#fde68a";
        for (let bx = p.x + 12; bx < p.x + p.w - 12; bx += 24) {
          ctx.fillRect(bx, p.y + 2, 10, 3);
        }
      } else if (p.type === "moving") {
        // Cyan moving rail cap
        ctx.fillStyle = "#0284c7";
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, 6, 4);
        ctx.fill();

        ctx.fillStyle = "#7dd3fc";
        ctx.beginPath();
        ctx.arc(p.x + p.w / 2, p.y + 12, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Regular stone lip
        ctx.fillStyle = "#475569";
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, 6, [6, 6, 0, 0]);
        ctx.fill();
      }
    }
  }

  function drawHazards() {
    for (const h of hazards) {
      const count = Math.max(2, Math.floor(h.w / 14));
      const spikeW = h.w / count;

      if (h.type === "soundSpikes") {
        // Base slot
        ctx.fillStyle = "#334155";
        ctx.fillRect(h.x, h.y + h.h - 4, h.w, 5);

        if (h.openAmount <= 0.04) {
          // Subtle acoustic sensor LED when dormant
          ctx.fillStyle = "rgba(251, 113, 133, 0.45)";
          ctx.fillRect(h.x + h.w / 2 - 6, h.y + h.h - 5, 12, 2);
          continue;
        }
      }

      const tipH = h.h * h.openAmount;
      ctx.fillStyle = h.type === "soundSpikes" ? "#fb7185" : "#cbd5e1";
      for (let i = 0; i < count; i++) {
        const sx = h.x + i * spikeW;
        ctx.beginPath();
        ctx.moveTo(sx + 1, h.y + h.h);
        ctx.lineTo(sx + spikeW / 2, h.y + h.h - tipH);
        ctx.lineTo(sx + spikeW - 1, h.y + h.h);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function drawCheckpointsAndGoal() {
    // Checkpoints (Lanterns)
    for (const cp of checkpoints) {
      ctx.fillStyle = "#475569";
      ctx.fillRect(cp.x - 2, cp.y - 38, 4, 38);
      ctx.fillStyle = cp.activated ? "#34d399" : "#64748b";
      ctx.beginPath();
      ctx.arc(cp.x, cp.y - 40, 7, 0, Math.PI * 2);
      ctx.fill();
      if (cp.activated) {
        ctx.fillStyle = "rgba(52, 211, 153, 0.22)";
        ctx.beginPath();
        ctx.arc(cp.x, cp.y - 40, 18, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Goal Shrine
    const g = level.goal;
    const gx = g.x + g.w / 2;
    const gy = g.y + g.h / 2;

    // Archway
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(g.x, g.y, g.w, g.h, [24, 24, 4, 4]);
    ctx.stroke();

    // Swirling portal core
    const pulse = 1 + Math.sin(elapsedTime * 4) * 0.08;
    const portalGrad = ctx.createRadialGradient(gx, gy, 4, gx, gy, 30 * pulse);
    portalGrad.addColorStop(0, "rgba(224, 242, 254, 0.95)");
    portalGrad.addColorStop(0.5, "rgba(56, 189, 248, 0.65)");
    portalGrad.addColorStop(1, "rgba(16, 185, 129, 0)");
    ctx.fillStyle = portalGrad;
    ctx.beginPath();
    ctx.ellipse(gx, gy + 4, 17 * pulse, 24 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawShards() {
    for (const sh of shards) {
      if (sh.collected) continue;
      const bobY = sh.y + Math.sin(sh.phase) * 4;

      ctx.save();
      ctx.translate(sh.x, bobY);

      // Halo
      ctx.fillStyle = "rgba(56, 189, 248, 0.22)";
      ctx.beginPath();
      ctx.arc(0, 0, sh.r + 6, 0, Math.PI * 2);
      ctx.fill();

      // Diamond crystal
      ctx.rotate(Math.sin(sh.phase * 0.5) * 0.15);
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(0, -sh.r);
      ctx.lineTo(sh.r * 0.72, 0);
      ctx.lineTo(0, sh.r);
      ctx.lineTo(-sh.r * 0.72, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#e0f2fe";
      ctx.beginPath();
      ctx.moveTo(0, -sh.r * 0.5);
      ctx.lineTo(sh.r * 0.3, 0);
      ctx.lineTo(0, sh.r * 0.5);
      ctx.lineTo(-sh.r * 0.3, 0);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }

  function drawSentries() {
    for (const s of sentries) {
      const cx = s.x + s.w / 2;
      const cy = s.y + s.h / 2 + Math.sin(s.bobPhase) * 2.5;

      // Hearing radius aura
      ctx.save();
      ctx.strokeStyle = s.alerted
        ? "rgba(251, 113, 133, 0.38)"
        : s.mode === "sleep"
          ? "rgba(56, 189, 248, 0.14)"
          : "rgba(251, 191, 36, 0.2)";
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, s.hearingRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Body
      ctx.fillStyle = s.alerted ? "#4c1d2e" : "#1e293b";
      ctx.strokeStyle = s.alerted ? "#fb7185" : s.mode === "sleep" ? "#38bdf8" : "#fbbf24";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(s.x, cy - s.h / 2, s.w, s.h, 10);
      ctx.fill();
      ctx.stroke();

      // Acoustic ear fins
      ctx.fillStyle = s.alerted ? "#fb7185" : "#64748b";
      ctx.beginPath();
      ctx.moveTo(s.x - 4, cy - 6);
      ctx.lineTo(s.x, cy - 12);
      ctx.lineTo(s.x, cy + 2);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(s.x + s.w + 4, cy - 6);
      ctx.lineTo(s.x + s.w, cy - 12);
      ctx.lineTo(s.x + s.w, cy + 2);
      ctx.closePath();
      ctx.fill();

      // Eye
      const eyeX = cx + s.dir * 4;
      const eyeY = cy - 3;
      if (s.mode === "sleep" && !s.alerted) {
        // Closed sleepy eye + floating Zzz
        ctx.strokeStyle = "#7dd3fc";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, eyeY + 2, 5, 0.15, Math.PI - 0.15);
        ctx.stroke();

        ctx.fillStyle = "rgba(125, 211, 252, 0.85)";
        ctx.font = "bold 11px sans-serif";
        ctx.fillText("z", cx + 10, s.y - 6 - Math.sin(s.bobPhase) * 3);
        ctx.fillText("Z", cx + 16, s.y - 14 - Math.sin(s.bobPhase + 1) * 3);
      } else {
        ctx.fillStyle = s.alerted ? "#fb7185" : "#fbbf24";
        ctx.beginPath();
        ctx.arc(eyeX, eyeY, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (s.alerted) {
        ctx.fillStyle = "#fb7185";
        ctx.font = "bold 16px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("!", cx, s.y - 10);
        ctx.textAlign = "left";
      }
    }
  }

  function drawRipplesAndParticles() {
    for (const r of ripples) {
      ctx.save();
      ctx.globalAlpha = r.alpha * 0.75;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Inner echo ring
      if (r.radius > 24) {
        ctx.globalAlpha = r.alpha * 0.35;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius - 16, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const pt of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawPlayer() {
    // Blink during invulnerability
    if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 14) % 2 === 0) {
      return;
    }

    // Flowing scarf trail
    ctx.strokeStyle = player.sneaking ? "#34d399" : "#38bdf8";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    player.scarfNodes.forEach((n, idx) => {
      if (idx === 0) ctx.moveTo(n.x, n.y);
      else ctx.lineTo(n.x, n.y);
    });
    ctx.stroke();

    // Soft silent aura when sneaking
    if (player.sneaking && player.onGround) {
      ctx.strokeStyle = "rgba(52, 211, 153, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(player.x + player.w / 2, player.y + player.h, 16, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.save();
    const footX = player.x + player.w / 2;
    const footY = player.y + player.h;
    ctx.translate(footX, footY);
    const crouchScaleY = player.sneaking ? 0.86 : 1;
    ctx.scale(player.squashX, player.squashY * crouchScaleY);

    // Cloak body
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = player.sneaking ? "#34d399" : "#7dd3fc";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-player.w / 2, -player.h, player.w, player.h, [12, 12, 6, 6]);
    ctx.fill();
    ctx.stroke();

    // Hood shadow & glowing eyes
    const eyeOffsetX = player.facing * 4;
    ctx.fillStyle = player.sneaking ? "#6ee7b7" : "#bae6fd";
    ctx.beginPath();
    ctx.arc(eyeOffsetX - 3, -player.h + 13, 2.4, 0, Math.PI * 2);
    ctx.arc(eyeOffsetX + 4, -player.h + 13, 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function render() {
    drawBackground();
    if (!level) return;

    ctx.save();
    const shakeX = screenShake > 0 ? (Math.random() - 0.5) * 9 : 0;
    const shakeY = screenShake > 0 ? (Math.random() - 0.5) * 9 : 0;
    ctx.translate(-Math.round(camera.x + shakeX), -Math.round(camera.y + shakeY));

    drawPlatforms();
    drawHazards();
    drawCheckpointsAndGoal();
    drawShards();
    drawSentries();
    drawRipplesAndParticles();
    drawPlayer();

    ctx.restore();
  }

  // =========================================================================
  // Main Loop
  // =========================================================================
  let lastTime = performance.now();

  function loop(now) {
    const dt = Math.min(0.035, (now - lastTime) / 1000);
    lastTime = now;
    elapsedTime += dt;

    updateAtmosphere(dt);

    if (gameState === "playing") {
      updatePlatforms(dt);
      updatePlayer(dt);
      updateSentries(dt);
      updateWorldObjects(dt);
      updateCamera(dt);
      updateHUD();
    }

    render();
    requestAnimationFrame(loop);
  }

  // =========================================================================
  // Input & Button Wiring
  // =========================================================================
  function handleKeyDown(e) {
    const code = e.code;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(code)) {
      e.preventDefault();
    }

    if (code === "ArrowLeft" || code === "KeyA") keys.left = true;
    if (code === "ArrowRight" || code === "KeyD") keys.right = true;
    if (code === "ShiftLeft" || code === "ShiftRight" || code === "ArrowDown" || code === "KeyS") {
      keys.sneak = true;
    }
    if (code === "Space" || code === "ArrowUp" || code === "KeyW") {
      if (!keys.jump) keys.jumpPressed = true;
      keys.jump = true;
    }

    if (code === "KeyR" && (gameState === "playing" || gameState === "paused")) {
      restartCurrentLevel();
    }

    if ((code === "KeyP" || code === "Escape") && (gameState === "playing" || gameState === "paused")) {
      togglePause();
    }

    if (code === "KeyM") {
      toggleMuteButton();
    }
  }

  function handleKeyUp(e) {
    const code = e.code;
    if (code === "ArrowLeft" || code === "KeyA") keys.left = false;
    if (code === "ArrowRight" || code === "KeyD") keys.right = false;
    if (code === "ShiftLeft" || code === "ShiftRight" || code === "ArrowDown" || code === "KeyS") {
      keys.sneak = false;
    }
    if (code === "Space" || code === "ArrowUp" || code === "KeyW") {
      keys.jump = false;
    }
  }

  function togglePause() {
    if (gameState === "playing") {
      gameState = "paused";
      showScreen("pause");
    } else if (gameState === "paused") {
      hideAllScreens();
      gameState = "playing";
    }
  }

  function toggleMuteButton() {
    const muted = audio.toggleMute();
    const btn = document.getElementById("btn-mute");
    btn.textContent = muted ? "🔇" : "🔊";
    btn.title = muted ? "Unmute Sound (M)" : "Mute Sound (M)";
  }

  function goToMainMenu() {
    gameState = "menu";
    setHudVisible(false);
    showScreen("start");
    updateHighScoreUI();
  }

  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);

  // Level Select Buttons
  document.querySelectorAll(".lvl-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".lvl-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      selectedStartLevel = Number(btn.dataset.level || 0);
    });
  });

  // Start & Instructions
  document.getElementById("btn-play").addEventListener("click", () => startGame(selectedStartLevel));
  document.getElementById("btn-instructions").addEventListener("click", () => {
    returnFromInstructions = "start";
    showScreen("instructions");
  });
  document.getElementById("btn-close-instructions").addEventListener("click", () => {
    showScreen(returnFromInstructions);
  });

  // HUD & Pause Controls
  document.getElementById("btn-mute").addEventListener("click", toggleMuteButton);
  document.getElementById("btn-restart-hud").addEventListener("click", restartCurrentLevel);
  document.getElementById("btn-pause").addEventListener("click", togglePause);

  document.getElementById("btn-resume").addEventListener("click", togglePause);
  document.getElementById("btn-pause-restart").addEventListener("click", restartCurrentLevel);
  document.getElementById("btn-pause-instructions").addEventListener("click", () => {
    returnFromInstructions = "pause";
    showScreen("instructions");
  });
  document.getElementById("btn-pause-menu").addEventListener("click", goToMainMenu);

  // Level Complete
  document.getElementById("btn-next-level").addEventListener("click", () => {
    hideAllScreens();
    loadLevel(currentLevelIdx + 1, true);
    gameState = "playing";
  });
  document.getElementById("btn-replay-level").addEventListener("click", restartCurrentLevel);

  // Game Over & Victory
  document.getElementById("btn-retry-level").addEventListener("click", restartCurrentLevel);
  document.getElementById("btn-restart-game").addEventListener("click", () => startGame(0));
  document.getElementById("btn-gameover-menu").addEventListener("click", goToMainMenu);
  document.getElementById("btn-play-again").addEventListener("click", () => startGame(0));
  document.getElementById("btn-victory-menu").addEventListener("click", goToMainMenu);

  // Touch / On-screen Buttons
  document.querySelectorAll(".touch-btn").forEach((btn) => {
    const key = btn.dataset.key;
    const press = (e) => {
      e.preventDefault();
      if (key === "jump" && !keys.jump) keys.jumpPressed = true;
      keys[key] = true;
    };
    const release = (e) => {
      e.preventDefault();
      keys[key] = false;
    };
    btn.addEventListener("pointerdown", press);
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointerleave", release);
    btn.addEventListener("pointercancel", release);
  });

  // Boot
  initAtmosphere();
  updateHighScoreUI();
  loadLevel(0, false);
  setHudVisible(false);
  showScreen("start");
  requestAnimationFrame(loop);
})();
