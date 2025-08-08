// Flappy Space - mobile portrait, scroll starfield, tap to start
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
let DPR = window.devicePixelRatio || 1;

function resizeCanvas() {
  const w = Math.min(window.innerWidth, 420);
  const h = Math.min(window.innerHeight, 900);
  canvas.style.width = w + "px";
  canvas.style.height = h + "px";
  canvas.width = Math.floor(w * DPR);
  canvas.height = Math.floor(h * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

let running = false;
let inStart = true;

const shipImg = new Image();
shipImg.src = "assets/img/spaceship.svg";
const pipeImg = new Image();
pipeImg.src = "assets/img/pipe.png";

const flapSnd = new Audio("assets/sounds/flap.wav");
const crashSnd = new Audio("assets/sounds/crash.wav");
const bgLoop = new Audio("assets/sounds/space-chords-loop-310493.mp3");
bgLoop.loop = true;
bgLoop.volume = 0.95;

let ship = { x: 80, y: 200, w: 48, h: 36, vy: 0 };
const gravity = 0.35;
const jump = -7.5;
let pipes = [];
let frame = 0;
let score = 0;
let gameOver = false;
let speed = 2.2; // reduced speed for mobile

// starfield
let stars = [];
for (let i = 0; i < 80; i++) {
  stars.push({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    z: Math.random() * 1.5 + 0.2,
    s: Math.random() * 1.5 + 0.5,
  });
}
function drawStars(dt) {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let s of stars) {
    s.x -= 0.3 * s.z * (dt / 16);
    if (s.x < -2) {
      s.x = canvas.width + 2;
      s.y = Math.random() * canvas.height;
    }
    ctx.fillStyle = "white";
    ctx.globalAlpha = 0.9 * s.z;
    ctx.fillRect(s.x, s.y, s.s * s.z, s.s * s.z);
    ctx.globalAlpha = 1;
  }
}

// function spawnPipe(){
//   const gap = Math.floor(140 + Math.random()*40);
//   const top = Math.floor(40 + Math.random()*(canvas.height - gap - 120));
//   pipes.push({x: canvas.width + 10, top: top, gap: gap, w: 72, passed:false});
// }
function spawnPipe() {
  const gap = Math.floor(140 + Math.random() * 40);
  const pipeMargin = 100; // pixels visible at both top & bottom
  const minTop = pipeMargin;
  const maxTop = canvas.height - gap - pipeMargin;

  const top = Math.floor(minTop + Math.random() * (maxTop - minTop));
  pipes.push({
    x: canvas.width + 10,
    top: top,
    gap: gap,
    w: 72,
    passed: false,
  });
}

function resetGame() {
  ship.y = canvas.height / 2;
  ship.vy = 0;
  pipes = [];
  frame = 0;
  score = 0;
  gameOver = false;
}

function startGame() {
  inStart = false;
  running = true;

  const overlay = document.getElementById("startScreen");
  overlay.style.transition = "opacity 0.6s";
  overlay.style.opacity = "0";
  setTimeout(() => (overlay.style.display = "none"), 600);

  resetGame();
  bgLoop.currentTime = 0;
  bgLoop.play().catch(() => {});
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

// input
function flap() {
  if (!running && inStart) {
    startGame();
    return;
  }
  if (gameOver) {
    resetGame();
    gameOver = false;
    inStart = true;
    return;
  }
  ship.vy = jump;
  try {
    flapSnd.currentTime = 0;
    flapSnd.play();
  } catch (e) {}
}

window.addEventListener(
  "touchstart",
  (e) => {
    e.preventDefault();
    flap();
  },
  { passive: false }
);
window.addEventListener("mousedown", (e) => {
  flap();
});

// loop
let lastTime = performance.now();
function loop(now) {
  const dt = Math.max(1, now - lastTime);
  lastTime = now;
  if (!running) {
    // draw start screen
    drawStars(dt);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(shipImg, ship.x, ship.y - 20, ship.w, ship.h);
    ctx.fillStyle = "#fff";
    ctx.font = "28px sans-serif";
    ctx.fillText("Tap to Start", canvas.width / 2 - 70, canvas.height / 2 + 60);
    requestAnimationFrame(loop);
    return;
  }

  // update
  frame++;
  ship.vy += gravity;
  ship.y += ship.vy;

  // pipes movement
  for (let i = pipes.length - 1; i >= 0; i--) {
    let p = pipes[i];
    p.x -= speed * (dt / 16);
    // collision
    // top pipe rect
    if (ship.x + ship.w > p.x && ship.x < p.x + p.w) {
      if (ship.y < p.top || ship.y + ship.h > p.top + p.gap) {
        gameOver = true;
      }
    }
    if (!p.passed && p.x + p.w < ship.x) {
      score++;
      p.passed = true;
    }
    if (p.x + p.w < -50) pipes.splice(i, 1);
  }

  if (frame % 100 === 0) spawnPipe();

  if (ship.y + ship.h > canvas.height || ship.y < 0) gameOver = true;

  // draw
  drawStars(dt);
  // draw pipes
  for (let p of pipes) {
    // top pipe draw (flip)
    ctx.save();
    ctx.translate(p.x + p.w / 2, p.top / 2);
    ctx.scale(1, -1);
    ctx.drawImage(pipeImg, -p.w / 2, -p.top / 2, p.w, p.top);
    ctx.restore();
    // bottom
    ctx.drawImage(
      pipeImg,
      p.x,
      p.top + p.gap,
      p.w,
      canvas.height - (p.top + p.gap)
    );
  }
  // draw ship
  ctx.drawImage(shipImg, ship.x, ship.y, ship.w, ship.h);

  // score
  ctx.fillStyle = "#fff";
  ctx.font = "20px sans-serif";
  ctx.fillText("Score: " + score, 14, 26);

  if (gameOver) {
    try {
      crashSnd.play();
    } catch (e) {}
    running = false;
    inStart = true;
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(0, canvas.height / 2 - 40, canvas.width, 80);
    ctx.fillStyle = "#fff";
    ctx.font = "28px sans-serif";
    ctx.fillText("Game Over - Tap to Restart", 20, canvas.height / 2 + 6);
    bgLoop.pause();
    return;
  }

  requestAnimationFrame(loop);
}
