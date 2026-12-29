(() => {
  'use strict';

  const BEGINNER_WORDS = ['cat', 'dog', 'run', 'sun', 'hat', 'pen', 'cup', 'red', 'map', 'box'];
  const EASY_WORDS = ['tree', 'bird', 'fish', 'book', 'home', 'star', 'rain', 'wind', 'leaf', 'road', 'lamp', 'door'];
  const HAPPY_WORDS = ['smile', 'happy', 'sunny', 'music', 'dance', 'party', 'laugh', 'sweet', 'green', 'light', 'heart', 'cloud', 'magic', 'dream', 'peace'];
  const WORDS = [
    'code', 'fast', 'jump', 'run', 'type', 'dash', 'loop', 'byte', 'grid', 'node',
    'spark', 'swift', 'laser', 'pulse', 'cloud', 'logic', 'stack', 'queue', 'frame',
    'pixel', 'turbo', 'cyber', 'orbit', 'shift', 'blaze', 'focus', 'speed', 'track',
    'sprint', 'vector', 'matrix', 'stream', 'beacon', 'syntax', 'binary', 'rocket',
    'signal', 'buffer', 'script', 'render', 'engine', 'thruster', 'velocity', 'keyboard'
  ];

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  const levelEl = document.getElementById('level');
  const scoreEl = document.getElementById('score');
  const livesEl = document.getElementById('lives');
  const currentWordEl = document.getElementById('current-word');
  const progressEl = document.getElementById('progress');
  const timerEl = document.getElementById('timer');
  const muteBtn = document.getElementById('mute-btn');
  const typedPreviewEl = document.getElementById('typed-preview');
  const inputDisplayEl = document.querySelector('.input-display');
  const mobileInputEl = document.getElementById('mobile-input');

  const startOverlay = document.getElementById('start-overlay');
  const pauseOverlay = document.getElementById('pause-overlay');
  const levelOverlay = document.getElementById('level-overlay');
  const victoryOverlay = document.getElementById('victory-overlay');
  const gameoverOverlay = document.getElementById('gameover-overlay');
  const startBtn = document.getElementById('start-btn');
  const resumeBtn = document.getElementById('resume-btn');
  const nextLevelBtn = document.getElementById('next-level-btn');
  const victoryRestartBtn = document.getElementById('victory-restart-btn');
  const restartBtn = document.getElementById('restart-btn');

  const completedLevelEl = document.getElementById('completed-level');
  const levelScoreEl = document.getElementById('level-score');
  const levelWordsEl = document.getElementById('level-words');
  const levelAccuracyEl = document.getElementById('level-accuracy');
  const levelLivesEl = document.getElementById('level-lives');
  const victoryScoreEl = document.getElementById('victory-score');
  const victoryWordsEl = document.getElementById('victory-words');
  const victoryAccuracyEl = document.getElementById('victory-accuracy');
  const victoryLivesEl = document.getElementById('victory-lives');
  const finalScoreEl = document.getElementById('final-score');
  const finalWordsEl = document.getElementById('final-words');
  const finalAccuracyEl = document.getElementById('final-accuracy');
  const finalLivesEl = document.getElementById('final-lives');

  const OBSTACLE_COLORS = ['#ec4899', '#8b5cf6', '#f97316', '#06b6d4', '#e11d48'];
  const OBSTACLE_TYPES = ['box', 'barrier', 'rock'];
  const GROUND_Y = canvas.height - 96;
  const LEVEL_1_WORDS = 10;
  const LEVEL_1_TIME = 120;
  const MIN_OBSTACLE_GAP = 220;

  function getWordsTargetForLevel(level) {
    if (level === 1) return LEVEL_1_WORDS;
    if (level === 2) return 12;
    if (level === 3) return 15;
    return 5 + level * 2;
  }

  const state = {
    mode: 'start', // 'start' | 'playing' | 'paused' | 'level_complete' | 'game_over'
    level: 1,
    score: 0,
    lives: 3,
    maxLives: 5,
    streak: 0,
    wordsClearedInLevel: 0,
    totalWordsCompleted: 0,
    correctChars: 0,
    totalChars: 0,
    timeRemaining: LEVEL_1_TIME,
    elapsedSeconds: 0,
    obstacles: [],
    coins: [],
    particles: [],
    floatingTexts: [],
    trackOffset: 0,
    cloudOffset: 0,
    hillOffset: 0,
    treeOffset: 0,
    activeObstacle: null,
    typedIndex: 0,
    errorFlashTimer: 0,
    hitFlashTimer: 0,
    invulnTimer: 0,
    lastFrameTime: 0,
    spawnTimer: 0,
    coinTimer: 0,
    spawnInterval: 2100,
    baseSpeed: 150,
    muted: false,
    runner: {
      x: 96,
      baseX: 96,
      y: GROUND_Y,
      vy: 0,
      width: 34,
      height: 44,
      jumping: false
    }
  };

  function setMode(mode) {
    state.mode = mode;
    startOverlay.classList.toggle('active', mode === 'start');
    pauseOverlay.classList.toggle('active', mode === 'paused');
    levelOverlay.classList.toggle('active', mode === 'level_complete');
    victoryOverlay.classList.toggle('active', mode === 'victory');
    gameoverOverlay.classList.toggle('active', mode === 'game_over');
  }

  function resetGame() {
    state.level = 1;
    state.score = 0;
    state.lives = 3;
    state.streak = 0;
    state.wordsClearedInLevel = 0;
    state.totalWordsCompleted = 0;
    state.correctChars = 0;
    state.totalChars = 0;
    state.timeRemaining = LEVEL_1_TIME;
    state.elapsedSeconds = 0;
    state.obstacles = [];
    state.coins = [];
    state.particles = [];
    state.floatingTexts = [];
    state.trackOffset = 0;
    state.activeObstacle = null;
    state.typedIndex = 0;
    state.errorFlashTimer = 0;
    state.hitFlashTimer = 0;
    state.invulnTimer = 0;
    state.lastFrameTime = performance.now();
    state.spawnTimer = 2400;
    state.coinTimer = 0;
    state.spawnInterval = 2400;
    state.baseSpeed = 95;
    state.runner.x = state.runner.baseX;
    state.runner.y = GROUND_Y;
    state.runner.vy = 0;
    state.runner.jumping = false;

    setMode('playing');
    updateHud();
    updateTypedPreview();
  }

  function startNextLevel() {
    state.level += 1;
    if (state.level === 2) {
      state.lives = 3;
      state.timeRemaining = 150;
      state.baseSpeed = 115;
    } else if (state.level === 3) {
      state.lives = 3;
      state.timeRemaining = 180;
      state.baseSpeed = 125;
    } else {
      if (state.lives < state.maxLives) {
        state.lives += 1;
        addFloatingText(state.runner.x + 16, state.runner.y - 60, '+1 Bonus Life!', '#4ade80');
      }
      state.timeRemaining = Math.max(60, LEVEL_1_TIME - (state.level - 1) * 15);
      state.baseSpeed = Math.min(260, 105 + (state.level - 1) * 35);
    }
    state.wordsClearedInLevel = 0;
    state.obstacles = [];
    state.coins = [];
    state.activeObstacle = null;
    state.typedIndex = 0;
    state.errorFlashTimer = 0;
    state.spawnTimer = 2200;
    state.lastFrameTime = performance.now();
    setMode('playing');
    updateHud();
    updateTypedPreview();
  }

  function spawnObstacle() {
    const pool = state.level === 1
      ? BEGINNER_WORDS
      : state.level === 2
        ? EASY_WORDS
        : state.level === 3
          ? HAPPY_WORDS
          : WORDS;
    const word = pool[Math.floor(Math.random() * pool.length)];
    const type = OBSTACLE_TYPES[Math.floor(Math.random() * OBSTACLE_TYPES.length)];
    const width = Math.max(44, word.length * 11) + (state.level === 2 ? 6 : 0);
    const height = type === 'barrier' ? 40 : type === 'rock' ? 36 : state.level === 2 ? 48 : 44;
    const color = OBSTACLE_COLORS[Math.floor(Math.random() * OBSTACLE_COLORS.length)];
    state.obstacles.push({
      word,
      type,
      x: canvas.width + 20,
      y: GROUND_Y,
      width,
      height,
      color,
      speed: state.baseSpeed
    });
  }

  function spawnCoin() {
    state.coins.push({
      x: canvas.width + 20,
      y: GROUND_Y - 26 - Math.random() * 48,
      radius: 12,
      speed: state.baseSpeed + Math.min(180, state.score * 0.15)
    });
  }

  let audioCtx = null;

  function playSound(type) {
    if (state.muted) return;
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === 'correct') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.start(now);
        osc.stop(now + 0.06);
      } else if (type === 'incorrect') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, now);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (type === 'clear') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.14);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now);
        osc.stop(now + 0.16);
      } else if (type === 'level') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.1);
        osc.frequency.setValueAtTime(783.99, now + 0.2);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.35);
      }
    } catch {
      // Ignore audio errors in restricted environments
    }
  }

  function toggleMute() {
    state.muted = !state.muted;
    if (muteBtn) {
      muteBtn.textContent = state.muted ? 'Sound: OFF' : 'Sound: ON';
    }
  }

  function addFloatingText(x, y, text, color) {
    state.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 0.9
    });
  }

  function createParticles(x, y, color) {
    for (let i = 0; i < 12; i++) {
      state.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 220,
        vy: (Math.random() - 0.8) * 220,
        life: 0.45,
        color
      });
    }
  }

  function update(dt) {
    if (state.mode !== 'playing') return;

    state.elapsedSeconds += dt;
    state.timeRemaining = Math.max(0, state.timeRemaining - dt);
    if (state.timeRemaining <= 0) {
      endGame();
      return;
    }
    if (state.errorFlashTimer > 0) {
      state.errorFlashTimer = Math.max(0, state.errorFlashTimer - dt);
      if (state.errorFlashTimer === 0 && inputDisplayEl) {
        inputDisplayEl.classList.remove('error');
      }
    }
    if (state.hitFlashTimer > 0) {
      state.hitFlashTimer = Math.max(0, state.hitFlashTimer - dt);
    }
    if (state.invulnTimer > 0) {
      state.invulnTimer = Math.max(0, state.invulnTimer - dt);
    }
    const scrollSpeed = state.baseSpeed + Math.min(180, state.score * 0.15);
    state.trackOffset = (state.trackOffset + scrollSpeed * dt) % 64;
    state.cloudOffset = (state.cloudOffset + scrollSpeed * 0.12 * dt) % (canvas.width + 240);
    state.hillOffset = (state.hillOffset + scrollSpeed * 0.25 * dt) % 320;
    state.treeOffset = (state.treeOffset + scrollSpeed * 0.55 * dt) % 180;

    // Ease runner back to baseX after forward dash
    if (state.runner.x > state.runner.baseX) {
      state.runner.x = Math.max(state.runner.baseX, state.runner.x - 140 * dt);
    }

    // Runner jump physics
    if (state.runner.jumping) {
      state.runner.vy += 1200 * dt;
      state.runner.y += state.runner.vy * dt;
      if (state.runner.y >= GROUND_Y) {
        state.runner.x = state.runner.baseX;
    state.runner.y = GROUND_Y;
        state.runner.vy = 0;
        state.runner.jumping = false;
      }
    }

    // Predictable, spaced obstacle spawning
    state.spawnTimer += dt * 1000;
    const lastObs = state.obstacles[state.obstacles.length - 1];
    const hasRoom = !lastObs || lastObs.x + lastObs.width <= canvas.width - MIN_OBSTACLE_GAP;
    if (state.spawnTimer >= state.spawnInterval && hasRoom) {
      state.spawnTimer = 0;
      spawnObstacle();
      state.spawnInterval = Math.max(1100, 2100 - (state.level - 1) * 150);
    }

    // Move obstacles
    for (let i = state.obstacles.length - 1; i >= 0; i--) {
      const obs = state.obstacles[i];
      obs.x -= obs.speed * dt;

      // Check collision with runner
      if (obs.x < state.runner.x + state.runner.width && obs.x + obs.width > state.runner.x) {
        if (state.invulnTimer <= 0) {
          state.lives -= 1;
          state.streak = 0;
          state.hitFlashTimer = 0.3;
          state.invulnTimer = 1.0;
          addFloatingText(state.runner.x + 16, state.runner.y - 60, '-1 Life!', '#f87171');
        }
        createParticles(obs.x + obs.width / 2, obs.y - obs.height / 2, '#f87171');
        if (state.activeObstacle === obs) {
          state.activeObstacle = null;
          state.typedIndex = 0;
        }
        state.obstacles.splice(i, 1);
        updateHud();
        updateTypedPreview();

        if (state.lives <= 0) {
          endGame();
          return;
        }
      } else if (obs.x + obs.width < 0) {
        if (state.activeObstacle === obs) {
          state.activeObstacle = null;
          state.typedIndex = 0;
          updateTypedPreview();
        }
        state.obstacles.splice(i, 1);
      }
    }

    // Spawn coins
    state.coinTimer += dt * 1000;
    if (state.coinTimer >= 1800) {
      state.coinTimer = 0;
      spawnCoin();
    }

    // Move & collect coins
    for (let i = state.coins.length - 1; i >= 0; i--) {
      const coin = state.coins[i];
      coin.x -= coin.speed * dt;
      const rx = state.runner.x + state.runner.width / 2;
      const ry = state.runner.y - state.runner.height / 2;
      const dist = Math.hypot(coin.x - rx, coin.y - ry);
      if (dist < coin.radius + 22) {
        state.score += 25;
        createParticles(coin.x, coin.y, '#fbbf24');
        state.coins.splice(i, 1);
      } else if (coin.x + coin.radius < 0) {
        state.coins.splice(i, 1);
      }
    }

    // Update floating texts
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y -= 38 * dt;
      ft.life -= dt;
      if (ft.life <= 0) {
        state.floatingTexts.splice(i, 1);
      }
    }

    // Auto-select the nearest obstacle as the single target word
    if (!state.activeObstacle && state.obstacles.length > 0) {
      state.activeObstacle = state.obstacles.reduce((nearest, obs) =>
        obs.x < nearest.x ? obs : nearest
      );
      state.typedIndex = 0;
      updateTypedPreview();
    }
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
      }
    }
  }

  function drawRunner(now) {
    const r = state.runner;
    const isRunning = state.mode === 'playing' && !r.jumping;
    const runCycle = now * 0.015;
    const idleBob = state.mode !== 'playing' && !r.jumping ? Math.sin(now * 0.005) * 2 : 0;
    const runBob = isRunning ? Math.abs(Math.sin(runCycle)) * -4 : 0;
    const baseY = r.y + idleBob + runBob;
    const cx = r.x + r.width / 2;

    // Legs
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    if (r.jumping) {
      // Tucked jump legs
      ctx.beginPath();
      ctx.moveTo(cx - 4, baseY - 14);
      ctx.lineTo(cx - 10, baseY - 4);
      ctx.moveTo(cx + 4, baseY - 14);
      ctx.lineTo(cx + 12, baseY - 6);
      ctx.stroke();
    } else if (isRunning) {
      const swing = Math.sin(runCycle) * 10;
      ctx.beginPath();
      ctx.moveTo(cx - 3, baseY - 14);
      ctx.lineTo(cx - 3 + swing, baseY);
      ctx.moveTo(cx + 3, baseY - 14);
      ctx.lineTo(cx + 3 - swing, baseY);
      ctx.stroke();
    } else {
      // Idle stance
      ctx.beginPath();
      ctx.moveTo(cx - 5, baseY - 14);
      ctx.lineTo(cx - 5, baseY);
      ctx.moveTo(cx + 5, baseY - 14);
      ctx.lineTo(cx + 5, baseY);
      ctx.stroke();
    }

    // Torso
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(cx - 10, baseY - 32, 20, 20);

    // Arms
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 4;
    if (r.jumping) {
      ctx.beginPath();
      ctx.moveTo(cx, baseY - 28);
      ctx.lineTo(cx + 12, baseY - 38);
      ctx.stroke();
    } else if (isRunning) {
      const armSwing = Math.cos(runCycle) * 10;
      ctx.beginPath();
      ctx.moveTo(cx, baseY - 28);
      ctx.lineTo(cx + armSwing, baseY - 18);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(cx + 8, baseY - 28);
      ctx.lineTo(cx + 11, baseY - 16);
      ctx.stroke();
    }

    // Head & visor
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(cx, baseY - 40, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx + 2, baseY - 43, 6, 4);
  }

  function drawObstacle(obs, isTarget) {
    const x = obs.x;
    const y = obs.y - obs.height;
    const w = obs.width;
    const h = obs.height;
    const fill = isTarget ? '#facc15' : obs.color;

    if (obs.type === 'rock') {
      ctx.fillStyle = isTarget ? '#facc15' : '#64748b';
      ctx.beginPath();
      ctx.moveTo(x + 4, obs.y);
      ctx.lineTo(x, y + h * 0.55);
      ctx.lineTo(x + w * 0.25, y + 4);
      ctx.lineTo(x + w * 0.72, y);
      ctx.lineTo(x + w, y + h * 0.5);
      ctx.lineTo(x + w - 4, obs.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      return;
    }

    if (obs.type === 'barrier') {
      // Hurdle legs
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(x + 4, y + 14, 5, h - 14);
      ctx.fillRect(x + w - 9, y + 14, 5, h - 14);
      // Top bar
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, w, 16);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, 16);
      return;
    }

    // Default: box / crate
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 4);
    ctx.lineTo(x + w - 4, y + h - 4);
    ctx.moveTo(x + w - 4, y + 4);
    ctx.lineTo(x + 4, y + h - 4);
    ctx.stroke();
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Blue sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    skyGrad.addColorStop(0, '#0ea5e9');
    skyGrad.addColorStop(1, '#bae6fd');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, canvas.width, GROUND_Y);

    // Soft scrolling clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    const cloudPositions = [150, 420, 690];
    for (let i = 0; i < cloudPositions.length; i++) {
      const cx = ((cloudPositions[i] - state.cloudOffset + canvas.width + 240) % (canvas.width + 240)) - 120;
      const cy = 85 + (i % 2) * 35;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.arc(cx + 28, cy - 6, 30, 0, Math.PI * 2);
      ctx.arc(cx + 58, cy, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Parallax distant hills
    ctx.fillStyle = '#34d399';
    for (let x = -state.hillOffset - 160; x < canvas.width + 160; x += 320) {
      ctx.beginPath();
      ctx.arc(x + 160, GROUND_Y, 150, Math.PI, 0);
      ctx.fill();
    }

    // Scrolling trees
    for (let x = -state.treeOffset; x < canvas.width + 180; x += 180) {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x + 16, GROUND_Y - 38, 10, 38);
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.arc(x + 21, GROUND_Y - 52, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(x + 17, GROUND_Y - 56, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Green grass & running track road
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(0, GROUND_Y, canvas.width, 18);
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(0, GROUND_Y + 18, canvas.width, canvas.height - GROUND_Y - 18);

    // White track lane dashes
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let x = -state.trackOffset; x < canvas.width; x += 64) {
      ctx.fillRect(x, GROUND_Y + 52, 34, 5);
    }

    // Golden coins
    for (const coin of state.coins) {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(coin.x, coin.y, coin.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#d97706';
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(coin.x - 3, coin.y - 3, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Runner with idle, running, and jumping animations
    drawRunner(performance.now());

    // Colourful obstacles (boxes, barriers, rocks) & readable words
    ctx.font = 'bold 18px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';

    for (const obs of state.obstacles) {
      const isTarget = obs === state.activeObstacle;
      drawObstacle(obs, isTarget);

      if (!isTarget) continue;

      const textX = obs.x + obs.width / 2;
      const textY = obs.y - obs.height - 14;
      const wordWidth = ctx.measureText(obs.word).width;

      // Dark pill behind the single target word for high-contrast readability
      ctx.fillStyle = state.errorFlashTimer > 0 ? 'rgba(127, 29, 29, 0.9)' : 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(textX - wordWidth / 2 - 8, textY - 17, wordWidth + 16, 24);
      if (state.errorFlashTimer > 0) {
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 2;
        ctx.strokeRect(textX - wordWidth / 2 - 8, textY - 17, wordWidth + 16, 24);
      }

      const typedPart = obs.word.slice(0, state.typedIndex);
      const nextChar = obs.word.slice(state.typedIndex, state.typedIndex + 1);
      const remainingPart = obs.word.slice(state.typedIndex + 1);
      const typedWidth = ctx.measureText(typedPart).width;
      const nextWidth = ctx.measureText(nextChar).width;
      const startX = textX - wordWidth / 2;

      ctx.textAlign = 'left';
      ctx.fillStyle = '#4ade80';
      ctx.fillText(typedPart, startX, textY);
      ctx.fillStyle = state.errorFlashTimer > 0 ? '#f87171' : '#f8fafc';
      ctx.fillText(nextChar, startX + typedWidth, textY);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(remainingPart, startX + typedWidth + nextWidth, textY);
      ctx.textAlign = 'center';
    }

    // Particles
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / 0.45);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, 5, 5);
    }
    ctx.globalAlpha = 1;

    // Floating score / life feedback
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const ft of state.floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / 0.9);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    // Brief hit flash
    if (state.hitFlashTimer > 0) {
      ctx.fillStyle = `rgba(248, 113, 113, ${state.hitFlashTimer * 0.7})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Step-by-step tutorial hints on Level 1
    if (state.mode === 'playing' && state.level === 1 && state.wordsClearedInLevel < 3) {
      let hintText = 'Step 1: Type the word above the obstacle!';
      if (state.wordsClearedInLevel === 1) {
        hintText = 'Step 2: Great! Complete words to jump & clear obstacles.';
      } else if (state.wordsClearedInLevel === 2) {
        hintText = 'Step 3: Keep going! Consecutive words build a score streak.';
      }
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.fillRect(canvas.width / 2 - 240, 16, 480, 34);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(canvas.width / 2 - 240, 16, 480, 34);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(hintText, canvas.width / 2, 38);
    }

    // Pause banner
    if (state.paused) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 28px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED (Press Esc to Resume)', canvas.width / 2, canvas.height / 2);
    }
  }

  function gameLoop(timestamp) {
    const dt = state.lastFrameTime
      ? Math.min(0.05, (timestamp - state.lastFrameTime) / 1000)
      : 0;
    state.lastFrameTime = timestamp;

    update(dt);
    draw();
    if (state.mode === 'playing') {
      updateHud();
    }

    requestAnimationFrame(gameLoop);
  }

  function updateHud() {
    levelEl.textContent = state.level === 1
      ? '1 (Beginner)'
      : state.level === 2
        ? '2 (Easy Runner)'
        : state.level === 3
          ? '3 (Happy Finish)'
          : String(state.level);
    scoreEl.textContent = String(state.score);
    livesEl.textContent = String(state.lives);
    currentWordEl.textContent = state.activeObstacle ? state.activeObstacle.word : '-';
    progressEl.textContent = `${state.wordsClearedInLevel}/${getWordsTargetForLevel(state.level)}`;
    timerEl.textContent = `${Math.ceil(state.timeRemaining)}s`;
  }

  function updateTypedPreview() {
    if (state.activeObstacle) {
      typedPreviewEl.textContent = state.activeObstacle.word.slice(0, state.typedIndex);
    } else {
      typedPreviewEl.textContent = '';
    }
  }

  function getAccuracy() {
    if (state.totalChars === 0) return 100;
    return Math.round((state.correctChars / state.totalChars) * 100);
  }

  function endGame() {
    setMode('game_over');
    if (finalScoreEl) finalScoreEl.textContent = String(state.score);
    if (finalWordsEl) finalWordsEl.textContent = String(state.totalWordsCompleted);
    if (finalAccuracyEl) finalAccuracyEl.textContent = `${getAccuracy()}%`;
    if (finalLivesEl) finalLivesEl.textContent = String(Math.max(0, state.lives));
  }

  function processTypedChar(rawChar) {
    if (state.mode !== 'playing' || !state.activeObstacle) return;
    const char = rawChar.toLowerCase();
    if (!/^[a-z]$/.test(char)) return;

    const expectedChar = state.activeObstacle.word[state.typedIndex];
    state.totalChars += 1;
    if (char === expectedChar) {
      state.correctChars += 1;
      state.typedIndex += 1;
      state.errorFlashTimer = 0;
      if (inputDisplayEl) inputDisplayEl.classList.remove('error');
      playSound('correct');
    } else {
      // Gentle feedback: highlight mistake without resetting progress
      state.errorFlashTimer = 0.25;
      playSound('incorrect');
      if (inputDisplayEl) {
        inputDisplayEl.classList.remove('error');
        void inputDisplayEl.offsetWidth;
        inputDisplayEl.classList.add('error');
      }
    }

    if (state.activeObstacle && state.typedIndex >= state.activeObstacle.word.length) {
      // Word completed: clear matching obstacles, move player forward, jump, and update score
      const completedWord = state.activeObstacle.word;
      let clearedCount = 0;

      for (let i = state.obstacles.length - 1; i >= 0; i--) {
        const obs = state.obstacles[i];
        if (obs.word === completedWord) {
          createParticles(obs.x + obs.width / 2, obs.y - obs.height / 2, '#4ade80');
          state.obstacles.splice(i, 1);
          clearedCount += 1;
        }
      }

      state.streak += 1;
      const basePoints = completedWord.length * 10 * clearedCount;
      const streakBonus = state.streak > 1 ? state.streak * 15 : 0;
      const totalPoints = basePoints + streakBonus;
      state.score += totalPoints;
      state.wordsClearedInLevel += 1;
      state.totalWordsCompleted += 1;
      state.activeObstacle = null;
      state.typedIndex = 0;

      const label = state.streak > 1
        ? `+${totalPoints} (x${state.streak} Streak!)`
        : `+${totalPoints} Nice!`;
      addFloatingText(state.runner.x + 24, state.runner.y - 64, label, '#facc15');
      playSound('clear');

      // Move player forward and jump
      state.runner.x = Math.min(canvas.width - 140, state.runner.x + 56);
      if (!state.runner.jumping) {
        state.runner.jumping = true;
        state.runner.vy = -420;
      }

      if (state.wordsClearedInLevel >= getWordsTargetForLevel(state.level)) {
        playSound('level');
        if (state.level === 3) {
          if (victoryScoreEl) victoryScoreEl.textContent = String(state.score);
          if (victoryWordsEl) victoryWordsEl.textContent = String(state.totalWordsCompleted);
          if (victoryAccuracyEl) victoryAccuracyEl.textContent = `${getAccuracy()}%`;
          if (victoryLivesEl) victoryLivesEl.textContent = String(state.lives);
          setMode('victory');
        } else {
          if (completedLevelEl) completedLevelEl.textContent = String(state.level);
          if (levelScoreEl) levelScoreEl.textContent = String(state.score);
          if (levelWordsEl) levelWordsEl.textContent = String(state.totalWordsCompleted);
          if (levelAccuracyEl) levelAccuracyEl.textContent = `${getAccuracy()}%`;
          if (levelLivesEl) levelLivesEl.textContent = String(state.lives);
          setMode('level_complete');
        }
      }
    }

    updateTypedPreview();
    updateHud();
  }

  function handleKeyDown(e) {
    if (e.key === 'Escape') {
      if (state.mode === 'playing') {
        setMode('paused');
      } else if (state.mode === 'paused') {
        state.lastFrameTime = performance.now();
        setMode('playing');
      }
      return;
    }

    if (e.key === 'Enter' && state.mode !== 'playing') {
      e.preventDefault();
      if (state.mode === 'start' || state.mode === 'game_over' || state.mode === 'victory') {
        resetGame();
      } else if (state.mode === 'paused') {
        state.lastFrameTime = performance.now();
        setMode('playing');
      } else if (state.mode === 'level_complete') {
        startNextLevel();
      }
      return;
    }

    if ((e.key === 'r' || e.key === 'R') && state.mode !== 'playing') {
      e.preventDefault();
      resetGame();
      return;
    }

    if ((e.key === 'm' || e.key === 'M') && state.mode !== 'playing') {
      toggleMute();
      return;
    }

    if (state.mode !== 'playing' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.activeElement === mobileInputEl) return;
    if (e.key.length !== 1) return;

    processTypedChar(e.key);
  }

  startBtn.addEventListener('click', resetGame);
  resumeBtn.addEventListener('click', () => {
    state.lastFrameTime = performance.now();
    setMode('playing');
  });
  nextLevelBtn.addEventListener('click', startNextLevel);
  if (victoryRestartBtn) victoryRestartBtn.addEventListener('click', resetGame);
  if (muteBtn) muteBtn.addEventListener('click', toggleMute);
  restartBtn.addEventListener('click', resetGame);
  window.addEventListener('keydown', handleKeyDown);
  if (mobileInputEl) {
    mobileInputEl.addEventListener('input', () => {
      const value = mobileInputEl.value;
      mobileInputEl.value = '';
      for (const ch of value) {
        processTypedChar(ch);
      }
    });
  }

  // Start smooth requestAnimationFrame loop
  setMode('start');
  requestAnimationFrame(gameLoop);
})();
