// Simple Ping Pong Game (Canvas)

// ================= Configuration =================
const CONFIG = {
  paddleWidth: 14,
  paddleHeight: 90,
  paddleSpeed: 6,
  ballSize: 14,
  initialBallSpeed: 5,
  maxBallSpeed: 18,
  ballSpeedIncrement: 0.25,
  ballSpinFactor: 0.25, // how much paddle movement affects ball dy
  aiDifficulty: 0.13,   // 0-1 responsiveness
  aiMaxSpeed: 5.2,
  winningScore: 11,
  trailLength: 6,
  courtLineWidth: 4
};

// ================= State =================
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let W = canvas.width;
let H = canvas.height;

let leftPaddle = {
  x: 20,
  y: H / 2 - CONFIG.paddleHeight / 2,
  vy: 0,
  score: 0,
  color: '#4ade80'
};

let rightPaddle = {
  x: W - 20 - CONFIG.paddleWidth,
  y: H / 2 - CONFIG.paddleHeight / 2,
  vy: 0,
  score: 0,
  color: '#60a5fa'
};

let ball = {
  x: W / 2,
  y: H / 2,
  vx: CONFIG.initialBallSpeed * (Math.random() > 0.5 ? 1 : -1),
  vy: (Math.random() * 2 - 1) * CONFIG.initialBallSpeed * 0.6,
  speed: CONFIG.initialBallSpeed,
  trail: []
};

let running = false;
let paused = false;
let singlePlayer = true;
let lastTime = 0;

// Input
const keys = {
  w: false,
  s: false,
  ArrowUp: false,
  ArrowDown: false
};

// Touch support
let touchActive = false;

// DOM elements
const overlay = document.getElementById('overlay');
const overlayMsg = document.getElementById('overlayMsg');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const restartBtn = document.getElementById('restartBtn');
const modeBtn = document.getElementById('modeBtn');

// ================= Utility =================
function clamp(v, min, max) {
  return v < min ? min : (v > max ? max : v);
}

function resetBall(scoringSide = 0) {
  ball.x = W / 2;
  ball.y = H / 2;
  ball.speed = CONFIG.initialBallSpeed;
  ball.vx = (Math.random() > 0.5 ? 1 : -1) * ball.speed * (scoringSide === 0 ? 1 : -1);
  ball.vy = (Math.random() * 2 - 1) * ball.speed * 0.6;
  ball.trail = [];
}

function restartGame() {
  leftPaddle.score = 0;
  rightPaddle.score = 0;
  leftPaddle.y = H / 2 - CONFIG.paddleHeight / 2;
  rightPaddle.y = H / 2 - CONFIG.paddleHeight / 2;
  resetBall();
  paused = false;
  running = true;
  hideOverlay();
}

function declareWinner(winner) {
  showOverlay(`${winner} Wins!\nPress Restart`);
  running = false;
}

function showOverlay(message) {
  overlayMsg.textContent = message;
  overlay.classList.remove('hidden');
}

function hideOverlay() {
  overlay.classList.add('hidden');
}

// ================= Input Handlers =================
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    togglePause();
  } else if (e.key === 'r' || e.key === 'R') {
    restartGame();
  } else if (['w','s','ArrowUp','ArrowDown'].includes(e.key)) {
    keys[e.key] = true;
  }
});

window.addEventListener('keyup', (e) => {
  if (['w','s','ArrowUp','ArrowDown'].includes(e.key)) {
    keys[e.key] = false;
  }
});

// Touch / pointer for paddles (drag)
function handlePointer(e) {
  const rect = canvas.getBoundingClientRect();
  const y = (e.clientY || (e.touches && e.touches[0].clientY)) - rect.top;
  const x = (e.clientX || (e.touches && e.touches[0].clientX)) - rect.left;

  if (!running || paused) return;
  if (x < W / 2) {
    leftPaddle.y = clamp(y - CONFIG.paddleHeight / 2, 0, H - CONFIG.paddleHeight);
  } else if (!singlePlayer) {
    rightPaddle.y = clamp(y - CONFIG.paddleHeight / 2, 0, H - CONFIG.paddleHeight);
  }
}

canvas.addEventListener('pointerdown', (e) => { touchActive = true; handlePointer(e); });
canvas.addEventListener('pointermove', (e) => { if (touchActive) handlePointer(e); });
window.addEventListener('pointerup', () => touchActive = false);
canvas.addEventListener('touchstart', (e) => { touchActive = true; handlePointer(e); }, {passive:true});
canvas.addEventListener('touchmove', (e) => { if (touchActive) handlePointer(e); }, {passive:true});
window.addEventListener('touchend', () => touchActive = false);

// Buttons
startBtn.addEventListener('click', () => {
  if (!running) {
    restartGame();
  }
});
pauseBtn.addEventListener('click', togglePause);
restartBtn.addEventListener('click', restartGame);
modeBtn.addEventListener('click', () => {
  singlePlayer = !singlePlayer;
  modeBtn.textContent = `Mode: ${singlePlayer ? '1P' : '2P'}`;
  if (!running) {
    showOverlay(`Mode: ${singlePlayer ? 'Single Player' : 'Two Player'}\nPress Start`);
  }
});

// ================= Game Logic =================
function togglePause() {
  if (!running) return;
  paused = !paused;
  if (paused) {
    showOverlay('Paused\nPress Space');
  } else {
    hideOverlay();
  }
}

function update(delta) {
  // Paddles
  const paddleMove = CONFIG.paddleSpeed;
  if (keys.w) leftPaddle.y -= paddleMove;
  if (keys.s) leftPaddle.y += paddleMove;

  if (singlePlayer) {
    // AI movement: move toward ball.y
    const target = ball.y - CONFIG.paddleHeight / 2;
    const diff = target - rightPaddle.y;
    const move = clamp(diff * CONFIG.aiDifficulty, -CONFIG.aiMaxSpeed, CONFIG.aiMaxSpeed);
    rightPaddle.y += move;
  } else {
    if (keys.ArrowUp) rightPaddle.y -= paddleMove;
    if (keys.ArrowDown) rightPaddle.y += paddleMove;
  }

  leftPaddle.y = clamp(leftPaddle.y, 0, H - CONFIG.paddleHeight);
  rightPaddle.y = clamp(rightPaddle.y, 0, H - CONFIG.paddleHeight);

  // Ball trail
  ball.trail.push({x: ball.x, y: ball.y});
  if (ball.trail.length > CONFIG.trailLength) ball.trail.shift();

  // Ball movement
  ball.x += ball.vx;
  ball.y += ball.vy;

  // Top / bottom collision
  if (ball.y < 0) {
    ball.y = 0;
    ball.vy = Math.abs(ball.vy);
  } else if (ball.y + CONFIG.ballSize > H) {
    ball.y = H - CONFIG.ballSize;
    ball.vy = -Math.abs(ball.vy);
  }

  // Paddle collisions
  function collideWithPaddle(p) {
    if (
      ball.x < p.x + CONFIG.paddleWidth &&
      ball.x + CONFIG.ballSize > p.x &&
      ball.y < p.y + CONFIG.paddleHeight &&
      ball.y + CONFIG.ballSize > p.y
    ) {
      // Place ball just outside paddle
      if (ball.vx < 0) {
        ball.x = p.x + CONFIG.paddleWidth;
      } else {
        ball.x = p.x - CONFIG.ballSize;
      }
      // Relative intersect (center-based)
      const paddleCenter = p.y + CONFIG.paddleHeight / 2;
      const intersectY = (ball.y + CONFIG.ballSize / 2) - paddleCenter;
      const norm = intersectY / (CONFIG.paddleHeight / 2); // -1..1
      // Spin factor from paddle movement (approx)
      const spin = p.vy * CONFIG.ballSpinFactor;
      ball.vy = norm * ball.speed + spin;
      // Increase speed
      ball.speed = Math.min(ball.speed + CONFIG.ballSpeedIncrement, CONFIG.maxBallSpeed);
      ball.vx = (ball.vx < 0 ? 1 : -1) * ball.speed;
    }
  }

  collideWithPaddle(leftPaddle);
  collideWithPaddle(rightPaddle);

  // Track paddle velocity (approx)
  leftPaddle.vy = keys.w ? -paddleMove : keys.s ? paddleMove : 0;
  if (!singlePlayer) {
    rightPaddle.vy = keys.ArrowUp ? -paddleMove : keys.ArrowDown ? paddleMove : 0;
  } else {
    // AI vy already applied: approximate
    rightPaddle.vy = 0;
  }

  // Scoring
  if (ball.x + CONFIG.ballSize < 0) {
    rightPaddle.score++;
    if (rightPaddle.score >= CONFIG.winningScore) {
      declareWinner(singlePlayer ? 'AI' : 'Right Player');
    } else {
      resetBall(1);
    }
  } else if (ball.x > W) {
    leftPaddle.score++;
    if (leftPaddle.score >= CONFIG.winningScore) {
      declareWinner('Left Player');
    } else {
      resetBall(0);
    }
  }
}

// ================= Drawing =================
function drawNet() {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = CONFIG.courtLineWidth;
  ctx.setLineDash([14, 14]);
  ctx.beginPath();
  ctx.moveTo(W / 2, 0);
  ctx.lineTo(W / 2, H);
  ctx.stroke();
  ctx.restore();
}

function drawPaddle(p) {
  const grd = ctx.createLinearGradient(p.x, p.y, p.x + CONFIG.paddleWidth, p.y);
  grd.addColorStop(0, p.color);
  grd.addColorStop(1, '#ffffff10');
  ctx.fillStyle = grd;
  ctx.shadowColor = p.color + '55';
  ctx.shadowBlur = 12;
  ctx.fillRect(p.x, p.y, CONFIG.paddleWidth, CONFIG.paddleHeight);
  ctx.shadowBlur = 0;
}

function drawBall() {
  // Trail
  for (let i = 0; i < ball.trail.length; i++) {
    const t = ball.trail[i];
    const alpha = (i + 1) / ball.trail.length;
    ctx.fillStyle = `rgba(255,255,255,${alpha * 0.25})`;
    ctx.beginPath();
    ctx.roundRect(t.x, t.y, CONFIG.ballSize, CONFIG.ballSize, 4);
    ctx.fill();
  }

  // Ball
  const ballGrad = ctx.createRadialGradient(
    ball.x + CONFIG.ballSize * 0.7,
    ball.y + CONFIG.ballSize * 0.3,
    2,
    ball.x + CONFIG.ballSize / 2,
    ball.y + CONFIG.ballSize / 2,
    CONFIG.ballSize * 1.2
  );
  ballGrad.addColorStop(0, '#ffffff');
  ballGrad.addColorStop(1, '#cbd5e150');
  ctx.fillStyle = ballGrad;
  ctx.beginPath();
  ctx.roundRect(ball.x, ball.y, CONFIG.ballSize, CONFIG.ballSize, 4);
  ctx.fill();
}

function drawScores() {
  ctx.fillStyle = '#ffffffcc';
  ctx.font = 'bold 48px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(leftPaddle.score, W / 2 - 80, 20);
  ctx.fillText(rightPaddle.score, W / 2 + 80, 20);

  ctx.font = '12px system-ui';
  ctx.fillStyle = '#ffffff66';
  ctx.fillText(singlePlayer ? 'Single Player' : 'Two Player', W / 2, H - 28);
}

function clear() {
  ctx.clearRect(0, 0, W, H);
  // Subtle background overlay vagueness
  ctx.fillStyle = 'rgba(255,255,255,0.02)';
  ctx.fillRect(0,0,W,H);
}

function render() {
  clear();
  drawNet();
  drawPaddle(leftPaddle);
  drawPaddle(rightPaddle);
  drawBall();
  drawScores();
}

// ================= Main Loop =================
function loop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const delta = timestamp - lastTime;
  lastTime = timestamp;

  if (running && !paused) {
    update(delta);
  }
  render();

  requestAnimationFrame(loop);
}

// Start loop
requestAnimationFrame(loop);

// Initial overlay
showOverlay('Press Start');

// Polyfill for roundRect if needed
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    if (w < 0) { x += w; w = -w; }
    if (h < 0) { y += h; h = -h; }
    if (!r) r = 0;
    if (typeof r === 'number') r = {tl:r,tr:r,br:r,bl:r};
    else {
      const defaultR = {tl:0,tr:0,br:0,bl:0};
      for (const side in defaultR) r[side] = r[side] || defaultR[side];
    }
    this.beginPath();
    this.moveTo(x + r.tl, y);
    this.lineTo(x + w - r.tr, y);
    this.quadraticCurveTo(x + w, y, x + w, y + r.tr);
    this.lineTo(x + w, y + h - r.br);
    this.quadraticCurveTo(x + w, y + h, x + w - r.br, y + h);
    this.lineTo(x + r.bl, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - r.bl);
    this.lineTo(x, y + r.tl);
    this.quadraticCurveTo(x, y, x + r.tl, y);
    this.closePath();
    return this;
  };
}