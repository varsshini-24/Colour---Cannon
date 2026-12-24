// Phase 3: Main Menu Development (Color Cannon)

const GAME_CONFIG = {
  width: 800,
  height: 600,
  gridSize: 40,
  starCount: 70,
};

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const hud = {
  score: document.getElementById('hudScore'),
  highScore: document.getElementById('hudHighScore'),
  lives: document.getElementById('hudLives'),
  level: document.getElementById('hudLevel'),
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
};

const gameState = {
  running: true,
  screen: 'menu', // 'menu' | 'instructions' | 'playing' | 'exit'
  score: 0,
  highScore: 0,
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

function setScreen(screen) {
  gameState.screen = screen;
  ui.mainMenu.classList.toggle('hidden', screen !== 'menu');
  ui.instructionsOverlay.classList.toggle('hidden', screen !== 'instructions');
  ui.exitOverlay.classList.toggle('hidden', screen !== 'exit');
}

function setupMenu() {
  ui.btnPlay.addEventListener('click', () => {
    setScreen('playing');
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
}

function setupInput() {
  window.addEventListener('keydown', (event) => {
    gameState.keys.add(event.code);

    if (event.code === 'Escape' && gameState.screen !== 'menu') {
      setScreen('menu');
    }
  });

  window.addEventListener('keyup', (event) => {
    gameState.keys.delete(event.code);
  });

  window.addEventListener('resize', setupCanvas);
}

function updateHud() {
  if (hud.score) hud.score.textContent = String(gameState.score).padStart(6, '0');
  if (hud.highScore) hud.highScore.textContent = String(gameState.highScore).padStart(6, '0');
  if (hud.lives) hud.lives.textContent = String(gameState.lives);
  if (hud.level) hud.level.textContent = String(gameState.level);
}

function update(deltaTime) {
  gameState.elapsedTime += deltaTime;
  if (deltaTime > 0) {
    gameState.fps = Math.round(1 / deltaTime);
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

function drawPlayingPlaceholder() {
  const { width, height } = GAME_CONFIG;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 28px system-ui, -apple-system, sans-serif';
  ctx.fillText('COLOR CANNON ARENA', width / 2, height * 0.44);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '15px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('Gameplay starts in the next phase · Press ESC for Menu', width / 2, height * 0.51);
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

  if (gameState.screen === 'playing') {
    drawPlayingPlaceholder();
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
