// Phase 1: Initial game environment setup

const GAME_CONFIG = {
  width: 800,
  height: 600,
  backgroundColor: '#1e293b',
  gridSize: 40,
  gridColor: 'rgba(148, 163, 184, 0.1)',
};

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const gameState = {
  running: true,
  lastTimestamp: 0,
  elapsedTime: 0,
  fps: 0,
  keys: new Set(),
};

function setupCanvas() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = GAME_CONFIG.width * dpr;
  canvas.height = GAME_CONFIG.height * dpr;
  canvas.style.width = `${GAME_CONFIG.width}px`;
  canvas.style.height = `${GAME_CONFIG.height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function setupInput() {
  window.addEventListener('keydown', (event) => {
    gameState.keys.add(event.code);
  });

  window.addEventListener('keyup', (event) => {
    gameState.keys.delete(event.code);
  });
}

function update(deltaTime) {
  gameState.elapsedTime += deltaTime;
  if (deltaTime > 0) {
    gameState.fps = Math.round(1 / deltaTime);
  }
}

function drawGrid() {
  ctx.strokeStyle = GAME_CONFIG.gridColor;
  ctx.lineWidth = 1;

  for (let x = 0; x <= GAME_CONFIG.width; x += GAME_CONFIG.gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, GAME_CONFIG.height);
    ctx.stroke();
  }

  for (let y = 0; y <= GAME_CONFIG.height; y += GAME_CONFIG.gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(GAME_CONFIG.width, y);
    ctx.stroke();
  }
}

function render() {
  // Clear canvas
  ctx.fillStyle = GAME_CONFIG.backgroundColor;
  ctx.fillRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);

  // Reference grid
  drawGrid();

  // Center status message
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Game Environment Ready', GAME_CONFIG.width / 2, GAME_CONFIG.height / 2 - 16);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(
    `Phase 1 initialized · ${GAME_CONFIG.width}×${GAME_CONFIG.height} Canvas`,
    GAME_CONFIG.width / 2,
    GAME_CONFIG.height / 2 + 20
  );

  // Minimal HUD
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '14px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`FPS: ${gameState.fps}`, 16, 16);
  ctx.fillText(`Time: ${gameState.elapsedTime.toFixed(1)}s`, 16, 36);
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
  setupCanvas();
  setupInput();
  requestAnimationFrame(gameLoop);
}

init();
