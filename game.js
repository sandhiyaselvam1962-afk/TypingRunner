(() => {
  'use strict';

  const WORDS = [
    'code', 'fast', 'jump', 'run', 'type', 'dash', 'loop', 'byte', 'grid', 'node',
    'spark', 'swift', 'laser', 'pulse', 'cloud', 'logic', 'stack', 'queue', 'frame',
    'pixel', 'turbo', 'cyber', 'orbit', 'shift', 'blaze', 'focus', 'speed', 'track',
    'sprint', 'vector', 'matrix', 'stream', 'beacon', 'syntax', 'binary', 'rocket',
    'signal', 'buffer', 'script', 'render', 'engine', 'thruster', 'velocity', 'keyboard'
  ];

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  const scoreEl = document.getElementById('score');
  const wpmEl = document.getElementById('wpm');
  const accuracyEl = document.getElementById('accuracy');
  const livesEl = document.getElementById('lives');
  const highScoreEl = document.getElementById('high-score');
  const typedPreviewEl = document.getElementById('typed-preview');

  const startOverlay = document.getElementById('start-overlay');
  const gameoverOverlay = document.getElementById('gameover-overlay');
  const startBtn = document.getElementById('start-btn');
  const restartBtn = document.getElementById('restart-btn');

  const finalScoreEl = document.getElementById('final-score');
  const finalWpmEl = document.getElementById('final-wpm');
  const finalAccuracyEl = document.getElementById('final-accuracy');

  const STORAGE_KEY = 'typing_runner_high_score';
  const GROUND_Y = canvas.height - 64;

  const state = {
    running: false,
    paused: false,
    score: 0,
    lives: 3,
    highScore: loadHighScore(),
    obstacles: [],
    particles: [],
    activeObstacle: null,
    typedIndex: 0,
    correctChars: 0,
    totalChars: 0,
    startTime: 0,
    lastFrameTime: 0,
    spawnTimer: 0,
    spawnInterval: 2100,
    baseSpeed: 150,
    runner: {
      x: 96,
      y: GROUND_Y,
      vy: 0,
      width: 34,
      height: 44,
      jumping: false
    }
  };

  highScoreEl.textContent = String(state.highScore);

  function loadHighScore() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? Math.max(0, parseInt(saved, 10) || 0) : 0;
    } catch {
      return 0;
    }
  }

  function saveHighScore(value) {
    try {
      localStorage.setItem(STORAGE_KEY, String(value));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  function resetGame() {
    state.running = true;
    state.paused = false;
    state.score = 0;
    state.lives = 3;
    state.obstacles = [];
    state.particles = [];
    state.activeObstacle = null;
    state.typedIndex = 0;
    state.correctChars = 0;
    state.totalChars = 0;
    state.startTime = performance.now();
    state.lastFrameTime = state.startTime;
    state.spawnTimer = 1400;
    state.spawnInterval = 2100;
    state.baseSpeed = 155;
    state.runner.y = GROUND_Y;
    state.runner.vy = 0;
    state.runner.jumping = false;

    startOverlay.classList.remove('active');
    gameoverOverlay.classList.remove('active');
    updateHud();
    updateTypedPreview();
    requestAnimationFrame(gameLoop);
  }

  function spawnObstacle() {
    const word = WORDS[Math.floor(Math.random() * WORDS.length)];
    const width = Math.max(40, word.length * 11);
    const height = 42;
    state.obstacles.push({
      word,
      x: canvas.width + 20,
      y: GROUND_Y,
      width,
      height,
      speed: state.baseSpeed + Math.min(180, state.score * 0.15)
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
    if (state.paused) return;

    // Runner jump physics
    if (state.runner.jumping) {
      state.runner.vy += 1200 * dt;
      state.runner.y += state.runner.vy * dt;
      if (state.runner.y >= GROUND_Y) {
        state.runner.y = GROUND_Y;
        state.runner.vy = 0;
        state.runner.jumping = false;
      }
    }

    // Spawn obstacles
    state.spawnTimer += dt * 1000;
    if (state.spawnTimer >= state.spawnInterval) {
      state.spawnTimer = 0;
      spawnObstacle();
      state.spawnInterval = Math.max(950, 2100 - state.score * 0.8);
    }

    // Move obstacles
    for (let i = state.obstacles.length - 1; i >= 0; i--) {
      const obs = state.obstacles[i];
      obs.x -= obs.speed * dt;

      // Check collision with runner
      if (obs.x < state.runner.x + state.runner.width && obs.x + obs.width > state.runner.x) {
        state.lives -= 1;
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

    // Update particles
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

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Ground line
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(canvas.width, GROUND_Y);
    ctx.stroke();

    // Runner
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(
      state.runner.x,
      state.runner.y - state.runner.height,
      state.runner.width,
      state.runner.height
    );

    // Obstacles & words
    ctx.font = 'bold 16px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';

    for (const obs of state.obstacles) {
      const isTarget = obs === state.activeObstacle;
      ctx.fillStyle = isTarget ? '#f59e0b' : '#ef4444';
      ctx.fillRect(obs.x, obs.y - obs.height, obs.width, obs.height);

      const textX = obs.x + obs.width / 2;
      const textY = obs.y - obs.height - 12;

      if (isTarget) {
        const typedPart = obs.word.slice(0, state.typedIndex);
        const remainingPart = obs.word.slice(state.typedIndex);
        const fullWidth = ctx.measureText(obs.word).width;
        const typedWidth = ctx.measureText(typedPart).width;
        const startX = textX - fullWidth / 2;

        ctx.textAlign = 'left';
        ctx.fillStyle = '#4ade80';
        ctx.fillText(typedPart, startX, textY);
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(remainingPart, startX + typedWidth, textY);
        ctx.textAlign = 'center';
      } else {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(obs.word, textX, textY);
      }
    }

    // Particles
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / 0.45);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, 5, 5);
    }
    ctx.globalAlpha = 1;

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
    if (!state.running) return;
    const dt = Math.min(0.05, (timestamp - state.lastFrameTime) / 1000);
    state.lastFrameTime = timestamp;

    update(dt);
    draw();
    updateHud();

    if (state.running) {
      requestAnimationFrame(gameLoop);
    }
  }

  function getWpm() {
    const elapsedMinutes = Math.max(0.01, (performance.now() - state.startTime) / 60000);
    return Math.round((state.correctChars / 5) / elapsedMinutes);
  }

  function getAccuracy() {
    if (state.totalChars === 0) return 100;
    return Math.round((state.correctChars / state.totalChars) * 100);
  }

  function updateHud() {
    scoreEl.textContent = String(state.score);
    wpmEl.textContent = String(getWpm());
    accuracyEl.textContent = `${getAccuracy()}%`;
    livesEl.textContent = String(state.lives);
    if (state.score > state.highScore) {
      state.highScore = state.score;
      highScoreEl.textContent = String(state.highScore);
    }
  }

  function updateTypedPreview() {
    if (state.activeObstacle) {
      typedPreviewEl.textContent = state.activeObstacle.word.slice(0, state.typedIndex);
    } else {
      typedPreviewEl.textContent = '';
    }
  }

  function endGame() {
    state.running = false;
    saveHighScore(state.highScore);
    finalScoreEl.textContent = String(state.score);
    finalWpmEl.textContent = `${getWpm()} WPM`;
    finalAccuracyEl.textContent = `${getAccuracy()}%`;
    gameoverOverlay.classList.add('active');
  }

  function handleKeyDown(e) {
    if (!state.running) return;

    if (e.key === 'Escape') {
      state.paused = !state.paused;
      if (!state.paused) {
        state.lastFrameTime = performance.now();
      }
      draw();
      return;
    }

    if (state.paused || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.length !== 1 || !/^[a-zA-Z]$/.test(e.key)) return;

    const char = e.key.toLowerCase();
    state.totalChars += 1;

    if (!state.activeObstacle) {
      // Find the nearest obstacle whose word starts with the typed character
      const candidates = state.obstacles
        .filter((obs) => obs.word[0] === char)
        .sort((a, b) => a.x - b.x);

      if (candidates.length > 0) {
        state.activeObstacle = candidates[0];
        state.typedIndex = 1;
        state.correctChars += 1;
      }
    } else {
      const expectedChar = state.activeObstacle.word[state.typedIndex];
      if (char === expectedChar) {
        state.typedIndex += 1;
        state.correctChars += 1;
      }
    }

    if (state.activeObstacle && state.typedIndex >= state.activeObstacle.word.length) {
      // Word completed: destroy obstacle and jump
      const idx = state.obstacles.indexOf(state.activeObstacle);
      if (idx !== -1) {
        const obs = state.obstacles[idx];
        createParticles(obs.x + obs.width / 2, obs.y - obs.height / 2, '#4ade80');
        state.obstacles.splice(idx, 1);
      }
      state.score += state.activeObstacle.word.length * 10;
      state.activeObstacle = null;
      state.typedIndex = 0;

      if (!state.runner.jumping) {
        state.runner.jumping = true;
        state.runner.vy = -420;
      }
    }

    updateTypedPreview();
    updateHud();
  }

  startBtn.addEventListener('click', resetGame);
  restartBtn.addEventListener('click', resetGame);
  window.addEventListener('keydown', handleKeyDown);

  // Initial draw
  draw();
})();
