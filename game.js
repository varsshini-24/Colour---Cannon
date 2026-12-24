// Phase 3: Main Menu Development (Color Cannon)

const GAME_CONFIG = {
  width: 800,
  height: 600,
  gridSize: 40,
  starCount: 70,
};

const CANNON_COLORS = [
  { name: 'Red', hex: '#fb7185', glow: 'rgba(251, 113, 133, 0.55)' },
  { name: 'Amber', hex: '#fbbf24', glow: 'rgba(251, 191, 36, 0.55)' },
  { name: 'Emerald', hex: '#34d399', glow: 'rgba(52, 211, 153, 0.55)' },
  { name: 'Cyan', hex: '#38bdf8', glow: 'rgba(56, 189, 248, 0.55)' },
  { name: 'Violet', hex: '#a78bfa', glow: 'rgba(167, 139, 250, 0.55)' },
];

const cannon = {
  x: GAME_CONFIG.width / 2,
  y: GAME_CONFIG.height - 52,
  vx: 0,
  speed: 420, // Responsive movement for catching targets
  minX: 56,
  maxX: GAME_CONFIG.width - 104, // Keeps base and NEXT indicator inside screen bounds
  angle: -Math.PI / 2, // Straight up
  baseRadius: 34,
  barrelLength: 56,
  barrelWidth: 24,
  currentColorIndex: 3, // Cyan
  nextColorIndex: 0, // Red
  switchEffect: 0, // 1 -> 0 animation timer when changing colors
  shootCooldown: 0,
  fireRate: 0.2, // Crisp, balanced shooting rate
  recoil: 0,
};

const BULLET_CONFIG = {
  radius: 8,
  speed: 640, // Fast, satisfying shots
  maxBullets: 12,
};

const bullets = [];

const TARGET_CONFIG = {
  minRadius: 24,
  maxRadius: 30,
  marginX: 56,
  playPadding: 16,
  minSpawnSeparation: 100,
};

const LEVELS = [
  {
    level: 1,
    goalScore: 500, // Match 5 targets to complete Level 1
    maxMissed: 7, // Forgiving threshold for beginners
    timeLimit: null, // No timer on Level 1
    colorCount: 3, // Red, Amber, Emerald
    minSpeed: 48,
    maxSpeed: 74,
    spawnInterval: 1.8,
    maxTargets: 6,
    hitPadding: 4,
    patterns: ['straight'],
  },
  {
    level: 2,
    goalScore: 1000, // Match 10 targets to complete Level 2
    maxMissed: 6,
    timeLimit: 45, // 45-second countdown timer for Level 2
    colorCount: 4, // Red, Amber, Emerald, Cyan
    minSpeed: 72,
    maxSpeed: 108,
    spawnInterval: 1.35,
    maxTargets: 8,
    hitPadding: 3,
    patterns: ['straight', 'wave', 'zigzag'],
  },
];

function getCurrentLevelConfig() {
  return LEVELS[Math.min(gameState.level - 1, LEVELS.length - 1)];
}

const targets = [];
let targetSpawnTimer = 0;

const particles = [];
const floatingTexts = [];
const shockwaves = [];
const stageObstacles = [];

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const hud = {
  score: document.getElementById('hudScore'),
  highScore: document.getElementById('hudHighScore'),
  missed: document.getElementById('hudMissed'),
  timer: document.getElementById('hudTimer'),
  level: document.getElementById('hudLevel'),
  colorName: document.getElementById('hudColorName'),
  colorDot: document.getElementById('hudColorDot'),
};

const ui = {
  mainMenu: document.getElementById('mainMenu'),
  instructionsOverlay: document.getElementById('instructionsOverlay'),
  exitOverlay: document.getElementById('exitOverlay'),
  btnPlay: document.getElementById('btnPlay'),
  btnInstructions: document.getElementById('btnInstructions'),
  btnExit: document.getElementById('btnExit'),
  btnBackFromInstructions: document.getElementById('btnBackFromInstructions'),
  btnReturnMenu: document.getElementById('btnReturnMenu'),
  levelCompleteOverlay: document.getElementById('levelCompleteOverlay'),
  levelCompleteTitle: document.getElementById('levelCompleteTitle'),
  levelCompleteStats: document.getElementById('levelCompleteStats'),
  btnNextLevel: document.getElementById('btnNextLevel'),
  btnReplayLevel: document.getElementById('btnReplayLevel'),
  btnMenuFromComplete: document.getElementById('btnMenuFromComplete'),
  gameOverOverlay: document.getElementById('gameOverOverlay'),
  gameOverReason: document.getElementById('gameOverReason'),
  gameOverStats: document.getElementById('gameOverStats'),
  btnRetryLevel: document.getElementById('btnRetryLevel'),
  btnMenuFromGameOver: document.getElementById('btnMenuFromGameOver'),
  victoryOverlay: document.getElementById('victoryOverlay'),
  victoryStats: document.getElementById('victoryStats'),
  btnRestartGame: document.getElementById('btnRestartGame'),
  btnMenuFromVictory: document.getElementById('btnMenuFromVictory'),
  btnSoundToggle: document.getElementById('btnSoundToggle'),
  btnPauseToggle: document.getElementById('btnPauseToggle'),
  pauseOverlay: document.getElementById('pauseOverlay'),
  btnResume: document.getElementById('btnResume'),
  btnRestartFromPause: document.getElementById('btnRestartFromPause'),
  btnMenuFromPause: document.getElementById('btnMenuFromPause'),
};

// Phase 19: Lightweight Web Audio SFX & background music
const sound = {
  ctx: null,
  muted: false,
  musicTimer: null,
  noteIndex: 0,
  melody: [261.63, 329.63, 392.0, 329.63, 293.66, 349.23, 440.0, 392.0],

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  },

  tone(freq, endFreq, duration, type = 'sine', volume = 0.12) {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  },

  playShoot() {
    this.tone(520, 180, 0.11, 'triangle', 0.1);
  },

  playMatch() {
    this.tone(440, 660, 0.12, 'sine', 0.12);
    setTimeout(() => this.tone(660, 880, 0.14, 'sine', 0.1), 55);
  },

  playMismatch() {
    this.tone(190, 110, 0.14, 'sawtooth', 0.06);
  },

  playColorSwitch() {
    this.tone(600, 740, 0.05, 'sine', 0.06);
  },

  playWin() {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      setTimeout(() => this.tone(n, n, 0.18, 'triangle', 0.11), i * 90);
    });
  },

  playLose() {
    [330, 261.63, 196].forEach((n, i) => {
      setTimeout(() => this.tone(n, n * 0.9, 0.22, 'sawtooth', 0.07), i * 110);
    });
  },

  startMusic() {
    if (this.musicTimer || this.muted) return;
    this.musicTimer = setInterval(() => {
      if (this.muted || gameState.screen !== 'playing') return;
      const freq = this.melody[this.noteIndex % this.melody.length];
      this.noteIndex += 1;
      this.tone(freq * 0.5, freq * 0.5, 0.18, 'triangle', 0.025);
    }, 340);
  },

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  },

  toggleMute() {
    this.muted = !this.muted;
    if (ui.btnSoundToggle) {
      ui.btnSoundToggle.textContent = this.muted ? '🔇 OFF' : '🔊 ON';
    }
    if (this.muted) {
      this.stopMusic();
    } else if (gameState.screen === 'playing') {
      this.ensureContext();
      this.startMusic();
    }
  },
};

const gameState = {
  running: true,
  screen: 'menu', // 'menu' | 'instructions' | 'playing' | 'exit'
  score: 0,
  highScore: 0,
  missed: 0,
  timeRemaining: null,
  lives: 3,
  level: 1,
  lastTimestamp: 0,
  elapsedTime: 0,
  fps: 0,
  keys: new Set(),
  stars: [],
};

function createStars() {
  gameState.stars = Array.from({ length: GAME_CONFIG.starCount }, () => ({
    x: Math.random() * GAME_CONFIG.width,
    y: Math.random() * (GAME_CONFIG.height * 0.72),
    radius: Math.random() * 1.6 + 0.4,
    phase: Math.random() * Math.PI * 2,
    speed: Math.random() * 1.5 + 0.5,
  }));
}

function setupCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = GAME_CONFIG.width * dpr;
  canvas.height = GAME_CONFIG.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function setupStageObstacles() {
  stageObstacles.length = 0;

  if (gameState.level >= 2) {
    // Mid-arena shifting barrier that leaves generous open lanes on both sides
    stageObstacles.push({
      x: GAME_CONFIG.width / 2 - 60,
      y: 265,
      width: 120,
      height: 16,
      vx: 115,
      minX: 70,
      maxX: GAME_CONFIG.width - 70 - 120,
      pulsePhase: 0,
    });
  }
}

function setScreen(screen, startLevel = null) {
  const wasPaused = gameState.screen === 'paused';
  gameState.screen = screen;
  ui.mainMenu.classList.toggle('hidden', screen !== 'menu');
  ui.instructionsOverlay.classList.toggle('hidden', screen !== 'instructions');
  ui.exitOverlay.classList.toggle('hidden', screen !== 'exit');
  ui.levelCompleteOverlay.classList.toggle('hidden', screen !== 'levelComplete');
  ui.gameOverOverlay.classList.toggle('hidden', screen !== 'gameOver');
  ui.victoryOverlay.classList.toggle('hidden', screen !== 'victory');
  if (ui.pauseOverlay) ui.pauseOverlay.classList.toggle('hidden', screen !== 'paused');

  if (screen === 'paused') {
    sound.stopMusic();
    return;
  }

  if (screen === 'playing') {
    sound.ensureContext();
    sound.startMusic();
    if (wasPaused && startLevel === null) {
      return; // Resume without resetting game state
    }
    if (startLevel !== null) {
      gameState.level = startLevel;
    }
    bullets.length = 0;
    targets.length = 0;
    particles.length = 0;
    floatingTexts.length = 0;
    shockwaves.length = 0;
    setupStageObstacles();
    gameState.score = 0;
    gameState.missed = 0;
    gameState.timeRemaining = getCurrentLevelConfig().timeLimit;
    cannon.currentColorIndex = 0; // Start on Red
    cannon.nextColorIndex = 1;
    updateHud();
    targetSpawnTimer = 0.5;
    cannon.shootCooldown = 0;
    cannon.recoil = 0;
  }

  const levelCfg = getCurrentLevelConfig();

  if (screen === 'levelComplete') {
    sound.stopMusic();
    sound.playWin();
    if (ui.levelCompleteTitle) {
      ui.levelCompleteTitle.textContent = `LEVEL ${levelCfg.level} COMPLETE!`;
    }
    if (ui.levelCompleteStats) {
      ui.levelCompleteStats.textContent =
        `Score: ${String(gameState.score).padStart(6, '0')} · Missed: ${gameState.missed} / ${levelCfg.maxMissed}`;
    }
    if (ui.btnNextLevel) {
      const hasNext = gameState.level < LEVELS.length;
      ui.btnNextLevel.style.display = hasNext ? 'block' : 'none';
    }
  }

  if (screen === 'gameOver') {
    sound.stopMusic();
    sound.playLose();
    const timedOut =
      levelCfg.timeLimit !== null && gameState.timeRemaining !== null && gameState.timeRemaining <= 0;
    if (ui.gameOverReason) {
      ui.gameOverReason.textContent = timedOut
        ? "Time's up! You ran out of time."
        : `Too many missed targets (${gameState.missed} / ${levelCfg.maxMissed})!`;
    }
    if (ui.gameOverStats) {
      ui.gameOverStats.textContent =
        `Score: ${String(gameState.score).padStart(6, '0')} · High: ${String(gameState.highScore).padStart(6, '0')}`;
    }
  }

  if (screen === 'victory' && ui.victoryStats) {
    sound.stopMusic();
    sound.playWin();
    ui.victoryStats.textContent =
      `Final Score: ${String(gameState.score).padStart(6, '0')} · High: ${String(gameState.highScore).padStart(6, '0')} · Missed: ${gameState.missed}`;
  }
}

function spawnHitParticles(x, y, hex, glow, count = 12) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const speed = 70 + Math.random() * 140;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 2.5 + Math.random() * 3.5,
      life: 1,
      decay: 2.2 + Math.random() * 1.2,
      hex,
      glow,
    });
  }
}

function spawnFloatingText(x, y, text, color) {
  floatingTexts.push({
    x,
    y,
    text,
    color,
    life: 1,
    decay: 1.5,
  });
}

function checkCollisions() {
  const levelCfg = getCurrentLevelConfig();

  for (let bi = bullets.length - 1; bi >= 0; bi--) {
    const b = bullets[bi];

    for (let ti = targets.length - 1; ti >= 0; ti--) {
      const t = targets[ti];
      const dx = b.x - t.x;
      const dy = b.y - t.y;
      const hitDist = b.radius + t.radius + levelCfg.hitPadding;

      if (dx * dx + dy * dy <= hitDist * hitDist) {
        if (b.colorIndex === t.colorIndex) {
          // Matching color: destroy target & award points
          spawnHitParticles(t.x, t.y, t.hex, t.glow, 18);
          sound.playMatch();
          shockwaves.push({
            x: t.x,
            y: t.y,
            radius: t.radius * 0.8,
            maxRadius: t.radius * 2.6,
            hex: t.hex,
            life: 1,
          });
          spawnFloatingText(t.x, t.y - t.radius * 0.5, '+100 MATCH!', t.hex);

          gameState.score += 100;
          if (gameState.score > gameState.highScore) {
            gameState.highScore = gameState.score;
          }
          updateHud();

          targets.splice(ti, 1);

          if (gameState.score >= levelCfg.goalScore) {
            bullets.splice(bi, 1);
            if (gameState.level >= LEVELS.length) {
              setScreen('victory');
            } else {
              setScreen('levelComplete');
            }
            return;
          }
        } else {
          // Wrong color: keep target, deflect feedback
          spawnHitParticles(b.x, b.y, '#e2e8f0', 'rgba(248, 250, 252, 0.5)', 6);
          sound.playMismatch();
          spawnFloatingText(t.x, t.y - t.radius * 0.6, 'WRONG COLOR', '#fb7185');
          t.wrongFlash = 1;
        }

        bullets.splice(bi, 1);
        break;
      }
    }
  }
}

function spawnTarget() {
  const levelCfg = getCurrentLevelConfig();
  if (targets.length >= levelCfg.maxTargets) return;

  const radius =
    TARGET_CONFIG.minRadius +
    Math.random() * (TARGET_CONFIG.maxRadius - TARGET_CONFIG.minRadius);
  const speed =
    levelCfg.minSpeed +
    Math.random() * (levelCfg.maxSpeed - levelCfg.minSpeed);
  const colorIndex = Math.floor(Math.random() * levelCfg.colorCount);
  const color = CANNON_COLORS[colorIndex];
  const minX = TARGET_CONFIG.marginX;
  const maxX = GAME_CONFIG.width - TARGET_CONFIG.marginX;
  let x = minX + Math.random() * (maxX - minX);

  // Avoid spawning directly on top of the most recent target
  const lastTarget = targets[targets.length - 1];
  if (lastTarget) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = minX + Math.random() * (maxX - minX);
      if (Math.abs(candidate - lastTarget.x) >= TARGET_CONFIG.minSpawnSeparation) {
        x = candidate;
        break;
      }
    }
  }

  const pattern =
    levelCfg.patterns[Math.floor(Math.random() * levelCfg.patterns.length)];
  const vxDir = Math.random() < 0.5 ? -1 : 1;

  targets.push({
    x,
    baseX: x,
    y: -radius - 6,
    radius,
    speed,
    vx: pattern === 'zigzag' ? vxDir * (75 + Math.random() * 55) : 0,
    pattern,
    age: 0,
    waveAmplitude: 42 + Math.random() * 38,
    waveFrequency: 1.8 + Math.random() * 1.4,
    colorIndex,
    hex: color.hex,
    glow: color.glow,
    name: color.name,
    phase: Math.random() * Math.PI * 2,
  });
}

function fireBullet() {
  if (gameState.screen !== 'playing') return;
  if (cannon.shootCooldown > 0) return;
  if (bullets.length >= BULLET_CONFIG.maxBullets) return;

  const color = CANNON_COLORS[cannon.currentColorIndex];
  const muzzleDist = cannon.barrelLength + 6;
  const dirX = Math.cos(cannon.angle);
  const dirY = Math.sin(cannon.angle);

  bullets.push({
    x: cannon.x + dirX * muzzleDist,
    y: cannon.y + dirY * muzzleDist,
    vx: dirX * BULLET_CONFIG.speed,
    vy: dirY * BULLET_CONFIG.speed,
    radius: BULLET_CONFIG.radius,
    colorIndex: cannon.currentColorIndex,
    hex: color.hex,
    glow: color.glow,
    name: color.name,
  });

  cannon.shootCooldown = cannon.fireRate;
  cannon.recoil = 1;
  sound.playShoot();
}

function setupMenu() {
  ui.btnPlay.addEventListener('click', () => {
    setScreen('playing', 1);
  });

  ui.btnInstructions.addEventListener('click', () => {
    setScreen('instructions');
  });

  ui.btnExit.addEventListener('click', () => {
    setScreen('exit');
  });

  ui.btnBackFromInstructions.addEventListener('click', () => {
    setScreen('menu');
  });

  ui.btnReturnMenu.addEventListener('click', () => {
    setScreen('menu');
  });

  ui.btnNextLevel.addEventListener('click', () => {
    setScreen('playing', Math.min(gameState.level + 1, LEVELS.length));
  });

  ui.btnReplayLevel.addEventListener('click', () => {
    setScreen('playing', gameState.level);
  });

  ui.btnMenuFromComplete.addEventListener('click', () => {
    setScreen('menu');
  });

  ui.btnRetryLevel.addEventListener('click', () => {
    setScreen('playing', gameState.level);
  });

  ui.btnMenuFromGameOver.addEventListener('click', () => {
    setScreen('menu');
  });

  ui.btnRestartGame.addEventListener('click', () => {
    setScreen('playing', 1);
  });

  ui.btnMenuFromVictory.addEventListener('click', () => {
    setScreen('menu');
  });

  if (ui.btnSoundToggle) {
    ui.btnSoundToggle.addEventListener('click', () => {
      sound.toggleMute();
    });
  }

  if (ui.btnPauseToggle) {
    ui.btnPauseToggle.addEventListener('click', () => {
      if (gameState.screen === 'playing' || gameState.screen === 'paused') {
        setScreen('paused');
      } else if (gameState.screen === 'paused') {
        setScreen('playing');
      }
    });
  }

  if (ui.btnResume) {
    ui.btnResume.addEventListener('click', () => {
      setScreen('playing');
    });
  }

  if (ui.btnRestartFromPause) {
    ui.btnRestartFromPause.addEventListener('click', () => {
      setScreen('playing', gameState.level);
    });
  }

  if (ui.btnMenuFromPause) {
    ui.btnMenuFromPause.addEventListener('click', () => {
      setScreen('menu');
    });
  }
}

function selectCannonColor(index) {
  const normalized = (index + CANNON_COLORS.length) % CANNON_COLORS.length;
  if (normalized === cannon.currentColorIndex) return;

  cannon.currentColorIndex = normalized;
  cannon.nextColorIndex = (normalized + 1) % CANNON_COLORS.length;
  cannon.switchEffect = 1;
  sound.playColorSwitch();
  updateHud();
}

function setupInput() {
  window.addEventListener('keydown', (event) => {
    if (
      event.code === 'ArrowLeft' ||
      event.code === 'ArrowRight' ||
      event.code === 'ArrowUp' ||
      event.code === 'ArrowDown' ||
      event.code === 'Space'
    ) {
      event.preventDefault();
    }
    gameState.keys.add(event.code);

    if (event.code === 'Escape' && gameState.screen !== 'menu') {
      setScreen('menu');
      return;
    }

    if (event.code === 'KeyP' && !event.repeat) {
      if (gameState.screen === 'playing' || gameState.screen === 'paused') {
        setScreen('paused');
        return;
      }
      if (gameState.screen === 'paused') {
        setScreen('playing');
        return;
      }
    }

    if (gameState.screen === 'playing' && !event.repeat) {
      if (event.code === 'Space') {
        fireBullet();
      } else if (event.code.startsWith('Digit')) {
        const num = Number(event.code.replace('Digit', ''));
        if (num >= 1 && num <= CANNON_COLORS.length) {
          selectCannonColor(num - 1);
        }
      } else if (event.code === 'KeyQ' || event.code === 'ArrowDown') {
        selectCannonColor(cannon.currentColorIndex - 1);
      } else if (event.code === 'KeyE' || event.code === 'KeyC' || event.code === 'ArrowUp') {
        selectCannonColor(cannon.currentColorIndex + 1);
      }
    }
  });

  window.addEventListener('keyup', (event) => {
    gameState.keys.delete(event.code);
  });

  canvas.addEventListener('mousedown', () => {
    if (gameState.screen === 'playing' || gameState.screen === 'paused') {
      fireBullet();
    }
  });

  window.addEventListener('resize', setupCanvas);
}

function updateHud() {
  const activeColor = CANNON_COLORS[cannon.currentColorIndex];
  if (hud.score) hud.score.textContent = String(gameState.score).padStart(6, '0');
  if (hud.highScore) hud.highScore.textContent = String(gameState.highScore).padStart(6, '0');
  if (hud.missed) hud.missed.textContent = String(gameState.missed);
  if (hud.timer) {
    if (gameState.timeRemaining === null) {
      hud.timer.textContent = '--';
      hud.timer.style.color = '#94a3b8';
    } else {
      const secs = Math.max(0, Math.ceil(gameState.timeRemaining));
      hud.timer.textContent = `${secs}s`;
      hud.timer.style.color = secs <= 10 ? '#fb7185' : '#fbbf24';
    }
  }
  if (hud.level) hud.level.textContent = String(gameState.level);
  if (hud.colorName) {
    hud.colorName.textContent = activeColor.name.toUpperCase();
    hud.colorName.style.color = activeColor.hex;
  }
  if (hud.colorDot) {
    hud.colorDot.style.background = activeColor.hex;
    hud.colorDot.style.boxShadow = `0 0 8px ${activeColor.glow}`;
  }
}

function update(deltaTime) {
  gameState.elapsedTime += deltaTime;
  if (deltaTime > 0) {
    gameState.fps = Math.round(1 / deltaTime);
  }

  if (gameState.screen === 'playing' || gameState.screen === 'paused') {
    if (gameState.timeRemaining !== null) {
      gameState.timeRemaining = Math.max(0, gameState.timeRemaining - deltaTime);
      updateHud();
      if (gameState.timeRemaining <= 0) {
        setScreen('gameOver');
        return;
      }
    }

    const moveLeft = gameState.keys.has('ArrowLeft') || gameState.keys.has('KeyA');
    const moveRight = gameState.keys.has('ArrowRight') || gameState.keys.has('KeyD');
    const direction = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);

    const targetVx = direction * cannon.speed;
    const responsiveness = Math.min(1, deltaTime * 18);
    cannon.vx += (targetVx - cannon.vx) * responsiveness;

    if (Math.abs(cannon.vx) < 0.5 && direction === 0) {
      cannon.vx = 0;
    }

    cannon.x += cannon.vx * deltaTime;

    if (cannon.x < cannon.minX) {
      cannon.x = cannon.minX;
      cannon.vx = 0;
    } else if (cannon.x > cannon.maxX) {
      cannon.x = cannon.maxX;
      cannon.vx = 0;
    }

    if (cannon.switchEffect > 0) {
      cannon.switchEffect = Math.max(0, cannon.switchEffect - deltaTime * 3.2);
    }

    if (cannon.shootCooldown > 0) {
      cannon.shootCooldown = Math.max(0, cannon.shootCooldown - deltaTime);
    }

    if (cannon.recoil > 0) {
      cannon.recoil = Math.max(0, cannon.recoil - deltaTime * 7);
    }

    if (gameState.keys.has('Space')) {
      fireBullet();
    }

    // Update shifting stage obstacles (Level 2+)
    for (const obs of stageObstacles) {
      obs.x += obs.vx * deltaTime;
      obs.pulsePhase += deltaTime * 4;
      if (obs.x <= obs.minX) {
        obs.x = obs.minX;
        obs.vx = Math.abs(obs.vx);
      } else if (obs.x >= obs.maxX) {
        obs.x = obs.maxX;
        obs.vx = -Math.abs(obs.vx);
      }
    }

    // Update bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * deltaTime;
      b.y += b.vy * deltaTime;

      // Check collision with shifting stage barriers
      let blocked = false;
      for (const obs of stageObstacles) {
        if (
          b.x + b.radius > obs.x &&
          b.x - b.radius < obs.x + obs.width &&
          b.y + b.radius > obs.y &&
          b.y - b.radius < obs.y + obs.height
        ) {
          spawnHitParticles(b.x, obs.y + obs.height, '#38bdf8', 'rgba(56, 189, 248, 0.6)', 8);
          spawnFloatingText(b.x, obs.y - 8, 'BLOCKED', '#94a3b8');
          blocked = true;
          break;
        }
      }

      if (
        blocked ||
        b.y + b.radius < 0 ||
        b.y - b.radius > GAME_CONFIG.height ||
        b.x + b.radius < 0 ||
        b.x - b.radius > GAME_CONFIG.width
      ) {
        bullets.splice(i, 1);
      }
    }

    // Continuous target spawning
    const levelCfg = getCurrentLevelConfig();
    targetSpawnTimer -= deltaTime;
    if (targetSpawnTimer <= 0) {
      spawnTarget();
      targetSpawnTimer = levelCfg.spawnInterval;
    }

    // Update targets with movement patterns and boundary clamping
    for (let i = targets.length - 1; i >= 0; i--) {
      const t = targets[i];
      t.age += deltaTime;
      t.y += t.speed * deltaTime;

      const minX = TARGET_CONFIG.playPadding + t.radius;
      const maxX = GAME_CONFIG.width - TARGET_CONFIG.playPadding - t.radius;

      if (t.pattern === 'wave') {
        t.x = t.baseX + Math.sin(t.age * t.waveFrequency + t.phase) * t.waveAmplitude;
      } else if (t.pattern === 'zigzag') {
        t.x += t.vx * deltaTime;
        if (t.x <= minX) {
          t.x = minX;
          t.vx = Math.abs(t.vx);
        } else if (t.x >= maxX) {
          t.x = maxX;
          t.vx = -Math.abs(t.vx);
        }
      } else if (t.pattern === 'homing') {
        const dx = cannon.x - t.x;
        const steerSpeed = 62;
        if (Math.abs(dx) > 4) {
          t.x += Math.sign(dx) * Math.min(Math.abs(dx), steerSpeed * deltaTime);
        }
      }

      // Keep all targets inside playable horizontal area
      if (t.x < minX) t.x = minX;
      if (t.x > maxX) t.x = maxX;

      if (t.wrongFlash > 0) {
        t.wrongFlash = Math.max(0, t.wrongFlash - deltaTime * 4);
      }

      if (t.y - t.radius > GAME_CONFIG.height) {
        targets.splice(i, 1);
        gameState.missed += 1;
        updateHud();

        if (gameState.missed >= levelCfg.maxMissed) {
          setScreen('gameOver');
          return;
        }
      }
    }

    // Check bullet-target collisions
    checkCollisions();

    // Update hit particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * deltaTime;
      p.y += p.vy * deltaTime;
      p.life -= p.decay * deltaTime;
      if (p.life <= 0) {
        particles.splice(i, 1);
      }
    }

    // Update shockwaves
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life -= deltaTime * 2.8;
      sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, deltaTime * 10);
      if (sw.life <= 0) {
        shockwaves.splice(i, 1);
      }
    }

    // Update floating feedback texts
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y -= 48 * deltaTime;
      ft.life -= ft.decay * deltaTime;
      if (ft.life <= 0) {
        floatingTexts.splice(i, 1);
      }
    }
  }
}

function drawBackground() {
  const { width, height } = GAME_CONFIG;

  // Deep arcade sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#070b18');
  sky.addColorStop(0.55, '#0f172a');
  sky.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Ambient glow near horizon
  const horizonY = height * 0.68;
  const glow = ctx.createRadialGradient(width / 2, horizonY, 20, width / 2, horizonY, width * 0.55);
  glow.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
  glow.addColorStop(0.5, 'rgba(139, 92, 246, 0.08)');
  glow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Twinkling stars
  for (const star of gameState.stars) {
    const alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(gameState.elapsedTime * star.speed + star.phase));
    ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle background grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.07)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= width; x += GAME_CONFIG.gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, horizonY);
    ctx.stroke();
  }
  for (let y = 0; y <= horizonY; y += GAME_CONFIG.gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Arcade perspective grid floor
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
  ctx.fillRect(0, horizonY, width, height - horizonY);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
  ctx.lineWidth = 1.2;

  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.lineTo(width, horizonY);
  ctx.stroke();

  const rows = 6;
  for (let i = 1; i <= rows; i++) {
    const t = i / rows;
    const y = horizonY + Math.pow(t, 1.7) * (height - horizonY);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  const cols = 12;
  const vanishX = width / 2;
  for (let i = -cols; i <= cols; i++) {
    const bottomX = vanishX + i * 85;
    ctx.beginPath();
    ctx.moveTo(vanishX + i * 18, horizonY);
    ctx.lineTo(bottomX, height);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCannon() {
  const currentColor = CANNON_COLORS[cannon.currentColorIndex];
  const nextColor = CANNON_COLORS[cannon.nextColorIndex];
  const pulse = 0.85 + 0.15 * Math.sin(gameState.elapsedTime * 4);

  ctx.save();
  ctx.translate(cannon.x, cannon.y);

  // Subtle ground shadow under the cannon base
  ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
  ctx.beginPath();
  ctx.ellipse(0, 20, 56, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Base platform ring
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-48, 6, 96, 22, 10);
  ctx.fill();
  ctx.stroke();

  // Rotating barrel
  ctx.save();
  ctx.rotate(cannon.angle + Math.PI / 2);
  ctx.translate(0, cannon.recoil * 7);

  // Barrel outer body
  const barrelGrad = ctx.createLinearGradient(-cannon.barrelWidth / 2, 0, cannon.barrelWidth / 2, 0);
  barrelGrad.addColorStop(0, '#1e293b');
  barrelGrad.addColorStop(0.5, '#475569');
  barrelGrad.addColorStop(1, '#1e293b');

  ctx.fillStyle = barrelGrad;
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-cannon.barrelWidth / 2, -cannon.barrelLength, cannon.barrelWidth, cannon.barrelLength, 6);
  ctx.fill();
  ctx.stroke();

  // Glowing color energy strip along barrel
  ctx.save();
  ctx.shadowColor = currentColor.glow;
  ctx.shadowBlur = 12 * pulse;
  ctx.fillStyle = currentColor.hex;
  ctx.beginPath();
  ctx.roundRect(-4, -cannon.barrelLength + 10, 8, cannon.barrelLength - 22, 4);
  ctx.fill();
  ctx.restore();

  // Muzzle collar
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = currentColor.hex;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-cannon.barrelWidth / 2 - 4, -cannon.barrelLength - 6, cannon.barrelWidth + 8, 12, 4);
  ctx.fill();
  ctx.stroke();

  // Muzzle flash animation when firing
  if (cannon.recoil > 0.35) {
    const flashSize = (cannon.recoil - 0.35) * 28;
    ctx.save();
    ctx.globalAlpha = Math.min(1, cannon.recoil);
    ctx.shadowColor = currentColor.glow;
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, -cannon.barrelLength - 12, flashSize * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();

  // Turret dome body
  const domeGrad = ctx.createRadialGradient(-8, -10, 4, 0, 0, cannon.baseRadius);
  domeGrad.addColorStop(0, '#475569');
  domeGrad.addColorStop(0.7, '#1e293b');
  domeGrad.addColorStop(1, '#0f172a');

  ctx.fillStyle = domeGrad;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, cannon.baseRadius, Math.PI, 0, false);
  ctx.lineTo(cannon.baseRadius, 12);
  ctx.lineTo(-cannon.baseRadius, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Active color indicator orb in cannon core
  const coreScale = 1 + cannon.switchEffect * 0.35;
  ctx.save();
  ctx.shadowColor = currentColor.glow;
  ctx.shadowBlur = 18 * pulse + cannon.switchEffect * 16;
  ctx.fillStyle = currentColor.hex;
  ctx.beginPath();
  ctx.arc(0, -2, 13 * coreScale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Expanding visual pulse ring on color switch
  if (cannon.switchEffect > 0) {
    const ringRadius = 18 + (1 - cannon.switchEffect) * 44;
    ctx.save();
    ctx.strokeStyle = currentColor.hex;
    ctx.globalAlpha = cannon.switchEffect * 0.9;
    ctx.lineWidth = 3 * cannon.switchEffect + 1;
    ctx.beginPath();
    ctx.arc(0, -2, ringRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Brief color name flash above the barrel
    ctx.save();
    ctx.globalAlpha = Math.min(1, cannon.switchEffect * 1.4);
    ctx.fillStyle = currentColor.hex;
    ctx.font = '800 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(currentColor.name.toUpperCase(), 0, -cannon.barrelLength - 18 - (1 - cannon.switchEffect) * 14);
    ctx.restore();
  }

  // Glossy highlight on active color orb
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(-4, -6, 4, 0, Math.PI * 2);
  ctx.fill();

  // Next-color indicator beside the cannon base
  ctx.save();
  ctx.translate(74, 8);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-22, -18, 44, 34, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 8px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('NEXT', 0, -14);

  ctx.shadowColor = nextColor.glow;
  ctx.shadowBlur = 8;
  ctx.fillStyle = nextColor.hex;
  ctx.beginPath();
  ctx.arc(0, 4, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawColorPalette() {
  const startX = 24;
  const y = 26;
  const spacing = 36;
  const currentColor = CANNON_COLORS[cannon.currentColorIndex];

  ctx.save();
  // Panel background
  ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(startX - 10, y - 16, CANNON_COLORS.length * spacing + 8, 42, 10);
  ctx.fill();
  ctx.stroke();

  CANNON_COLORS.forEach((color, idx) => {
    const cx = startX + idx * spacing + 12;
    const isSelected = idx === cannon.currentColorIndex;

    if (isSelected) {
      ctx.save();
      ctx.shadowColor = color.glow;
      ctx.shadowBlur = 12;
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, y + 2, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = color.hex;
    ctx.beginPath();
    ctx.arc(cx, y + 2, isSelected ? 8.5 : 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isSelected ? '#0f172a' : 'rgba(15, 23, 42, 0.8)';
    ctx.font = '800 9px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(idx + 1), cx, y + 2.5);
  });

  // Selected color label
  ctx.fillStyle = currentColor.hex;
  ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`COLOR: ${currentColor.name.toUpperCase()}`, startX, y + 38);
  ctx.restore();
}

function drawStageObstacles() {
  for (const obs of stageObstacles) {
    const pulse = 0.75 + 0.25 * Math.sin(obs.pulsePhase);

    ctx.save();
    // Subtle track guide showing barrier range
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(obs.minX, obs.y + obs.height / 2);
    ctx.lineTo(obs.maxX + obs.width, obs.y + obs.height / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Moving barrier body
    const grad = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.height);
    grad.addColorStop(0, '#334155');
    grad.addColorStop(0.5, '#1e293b');
    grad.addColorStop(1, '#0f172a');

    ctx.fillStyle = grad;
    ctx.strokeStyle = `rgba(56, 189, 248, ${(0.55 + 0.35 * pulse).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.shadowColor = 'rgba(56, 189, 248, 0.45)';
    ctx.shadowBlur = 12 * pulse;
    ctx.beginPath();
    ctx.roundRect(obs.x, obs.y, obs.width, obs.height, 8);
    ctx.fill();
    ctx.stroke();

    // Glowing energy strip along center
    ctx.shadowBlur = 0;
    ctx.fillStyle = `rgba(56, 189, 248, ${(0.4 + 0.4 * pulse).toFixed(2)})`;
    ctx.beginPath();
    ctx.roundRect(obs.x + 14, obs.y + obs.height / 2 - 2, obs.width - 28, 4, 2);
    ctx.fill();

    ctx.restore();
  }
}

function drawParticles() {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.shadowColor = p.glow;
    ctx.shadowBlur = 10;
    ctx.fillStyle = p.hex;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * p.life, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawEffects() {
  // Expanding match shockwaves
  for (const sw of shockwaves) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, sw.life * 0.85);
    ctx.strokeStyle = sw.hex;
    ctx.lineWidth = 3 * sw.life + 1;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Floating feedback text
  for (const ft of floatingTexts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, ft.life);
    ctx.fillStyle = ft.color;
    ctx.font = '800 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(2, 6, 23, 0.9)';
    ctx.shadowBlur = 6;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
}

function drawTargets() {
  for (const t of targets) {
    const pulse = 0.9 + 0.1 * Math.sin(gameState.elapsedTime * 3.5 + t.phase);
    const shakeX = t.wrongFlash > 0 ? Math.sin(gameState.elapsedTime * 60) * 5 * t.wrongFlash : 0;

    ctx.save();
    ctx.translate(t.x + shakeX, t.y);

    // Outer glow & main colored orb
    ctx.shadowColor = t.glow;
    ctx.shadowBlur = 16 * pulse;
    ctx.fillStyle = t.hex;
    ctx.beginPath();
    ctx.arc(0, 0, t.radius, 0, Math.PI * 2);
    ctx.fill();

    // Crisp target ring for arcade clarity
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, t.radius * 0.68, 0, Math.PI * 2);
    ctx.stroke();

    // Glossy highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(-t.radius * 0.28, -t.radius * 0.28, t.radius * 0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function drawBullets() {
  for (const b of bullets) {
    ctx.save();

    // Soft glowing tail
    const tailGrad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + 22);
    tailGrad.addColorStop(0, b.glow);
    tailGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.roundRect(b.x - b.radius * 0.55, b.y, b.radius * 1.1, 22, 4);
    ctx.fill();

    // Main bullet orb
    ctx.shadowColor = b.glow;
    ctx.shadowBlur = 14;
    ctx.fillStyle = b.hex;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();

    // Glossy inner highlight
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.beginPath();
    ctx.arc(b.x - 2.5, b.y - 2.5, 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function drawPlayingHUDHint() {
  const levelCfg = getCurrentLevelConfig();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(251, 191, 36, 0.9)';
  ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(
    `LEVEL ${levelCfg.level} GOAL: ${gameState.score}/${levelCfg.goalScore}  ·  MISSED: ${gameState.missed}/${levelCfg.maxMissed}`,
    GAME_CONFIG.width / 2 + 44,
    20
  );
  ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
  ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(
    `←→/AD Move · 1-${levelCfg.colorCount} Color · Space/Click Shoot`,
    GAME_CONFIG.width / 2 + 44,
    38
  );
  ctx.restore();
}

function drawVignette() {
  const { width, height } = GAME_CONFIG;
  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    width * 0.3,
    width / 2,
    height / 2,
    width * 0.65
  );
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(2, 6, 23, 0.45)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}

function render() {
  drawBackground();

  if (gameState.screen === 'playing' || gameState.screen === 'paused') {
    drawStageObstacles();
    drawTargets();
    drawBullets();
    drawParticles();
    drawEffects();
    drawCannon();
    drawColorPalette();
    drawPlayingHUDHint();
  }

  drawVignette();

  ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
  ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillText(`${gameState.fps} FPS`, GAME_CONFIG.width - 14, 12);
}

function gameLoop(timestamp) {
  if (!gameState.running) return;

  if (gameState.lastTimestamp === 0) {
    gameState.lastTimestamp = timestamp;
  }

  const deltaTime = Math.min((timestamp - gameState.lastTimestamp) / 1000, 0.1);
  gameState.lastTimestamp = timestamp;

  update(deltaTime);
  render();

  requestAnimationFrame(gameLoop);
}

function init() {
  createStars();
  setupCanvas();
  setupMenu();
  setupInput();
  updateHud();
  setScreen('menu');
  requestAnimationFrame(gameLoop);
}

init();
