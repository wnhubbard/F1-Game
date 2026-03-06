// F1 Arcade Racer — game state machine
import { initInput, keys } from './input.js';
import { render, checkCollisions } from './renderer.js';
import { TRACKS, SEGMENT_LENGTH, ROAD_WIDTH } from './tracks.js';
import { initAudio, toggleMute, startEngine, stopEngine, updateEngine,
         playCountdownBeep, playCrash, playFinish,
         startMusic, stopMusic } from './audio.js';
import { fetchRoast } from './roast.js';
import { getLeaderboard, postScore, formatTime, renderLeaderboard } from './leaderboard.js';

// ── Canvas ────────────────────────────────────────────────────────────────────
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const W = canvas.width;   // 800
const H = canvas.height;  // 600

// ── Game state ────────────────────────────────────────────────────────────────
const STATE = { MENU: 'menu', COUNTDOWN: 'countdown', RACING: 'racing', FINISH: 'finish', LB: 'lb' };
let state = STATE.MENU;

let playerName = 'DRIVER';
let playerTeam = 'Ferrari';
let currentLevel = 1;
let currentTrack = null;

// Race physics
let playerZ    = 0;
let playerX    = 0;
let speed      = 0;
let lean       = 0;
let steerInput = 0;   // smoothed -1..1 steering value
let raceStartTime = 0;
let raceTime   = 0;
let flashAlpha = 0;
let crashCooldown = 0;

// ── AI Racers ─────────────────────────────────────────────────────────────────
// Each racer: { z, x, speed, colorIdx, targetX, weaveTimer }
let aiRacers = [];
const NUM_AI = 5;

function initAIRacers(track) {
  aiRacers = [];
  const spacing = track.totalLength / (NUM_AI + 2);
  for (let i = 0; i < NUM_AI; i++) {
    // Spread AI cars ahead of player at start
    const startZ = spacing * (i + 1);
    const lanes = [-ROAD_WIDTH * 0.55, 0, ROAD_WIDTH * 0.55];
    const targetX = lanes[i % lanes.length];
    aiRacers.push({
      z: startZ,
      x: targetX,
      speed: track.maxSpeed * (0.72 + Math.random() * 0.18),
      colorIdx: i,
      targetX,
      weaveTimer: Math.random() * 3,
    });
  }
}

function updateAIRacers(dt, track) {
  const N = track.segments.length;
  for (const r of aiRacers) {
    // Natural speed variation
    r.speed += (Math.random() - 0.5) * track.accel * 0.3 * dt;
    r.speed = Math.max(track.maxSpeed * 0.65, Math.min(track.maxSpeed * 0.92, r.speed));

    // Gentle weaving — pick a new lane periodically
    r.weaveTimer -= dt;
    if (r.weaveTimer <= 0) {
      const lanes = [-ROAD_WIDTH * 0.55, 0, ROAD_WIDTH * 0.55];
      r.targetX = lanes[Math.floor(Math.random() * lanes.length)];
      r.weaveTimer = 2 + Math.random() * 3;
    }
    // Drift toward targetX
    r.x += (r.targetX - r.x) * Math.min(1, dt * 1.2);

    r.z += r.speed * dt;

    // Wrap around track (loop)
    if (r.z >= track.totalLength) {
      r.z -= track.totalLength;
    }
  }
}

// Check if player collides with an AI racer
function checkAICollisions(track) {
  const N = track.segments.length;
  const pz   = ((playerZ % (N * SEGMENT_LENGTH)) + N * SEGMENT_LENGTH);
  const pIdx = Math.floor(pz / SEGMENT_LENGTH) % N;

  for (const r of aiRacers) {
    const rz   = ((r.z % (N * SEGMENT_LENGTH)) + N * SEGMENT_LENGTH);
    const rIdx = Math.floor(rz / SEGMENT_LENGTH) % N;

    let di = rIdx - pIdx;
    if (di < 0) di += N;
    if (di > 2) continue;  // only check close-ahead segments

    // Close enough in Z and X?
    const zDiff = Math.abs(rz - pz);
    if (zDiff < SEGMENT_LENGTH * 2.5 && Math.abs(r.x - playerX) < ROAD_WIDTH * 0.22) {
      return true;
    }
  }
  return false;
}

// ── Overlay helpers ───────────────────────────────────────────────────────────
function showOverlay(which) {
  document.getElementById('menu').classList.remove('active');
  document.getElementById('countdown').classList.remove('active');
  document.getElementById('finish').classList.remove('active');
  document.getElementById('leaderboard').classList.remove('active');
  document.getElementById('hud').classList.add('hidden');

  // Touch controls only visible during race
  const tc = document.getElementById('touch-controls');
  if (tc) tc.classList.toggle('hidden', which !== STATE.RACING);

  if (which === STATE.MENU)      document.getElementById('menu').classList.add('active');
  else if (which === STATE.COUNTDOWN) document.getElementById('countdown').classList.add('active');
  else if (which === STATE.RACING)    document.getElementById('hud').classList.remove('hidden');
  else if (which === STATE.FINISH)    document.getElementById('finish').classList.add('active');
  else if (which === STATE.LB)        document.getElementById('leaderboard').classList.add('active');
}

// ── Menu wiring ───────────────────────────────────────────────────────────────
function initMenu() {
  document.querySelectorAll('.team-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.team-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      playerTeam = btn.dataset.team;
    });
  });
  document.querySelector('.team-btn[data-team="Ferrari"]').classList.add('selected');

  document.querySelectorAll('.track-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.track-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentLevel = parseInt(btn.dataset.level);
    });
  });

  document.getElementById('start-btn').addEventListener('click', () => {
    const raw = document.getElementById('driver-name').value.trim();
    playerName = (raw || 'DRIVER').toUpperCase().slice(0, 15);
    startRace();
  });

  document.getElementById('lb-btn').addEventListener('click', () => openLeaderboard(currentLevel));
  document.getElementById('retry-btn').addEventListener('click', startRace);
  document.getElementById('menu-btn').addEventListener('click', goMenu);
  document.getElementById('lb-close-btn').addEventListener('click', () => { state = STATE.MENU; showOverlay(STATE.MENU); });
  document.getElementById('mute-btn').addEventListener('click', () => {
    const m = toggleMute();
    document.getElementById('mute-btn').textContent = m ? '🔇' : '🔊';
  });

  document.querySelectorAll('.lb-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.lb-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      openLeaderboard(parseInt(tab.dataset.level));
    });
  });

  window.addEventListener('keydown', e => {
    if (e.code === 'Escape') {
      if (state === STATE.RACING || state === STATE.COUNTDOWN) {
        goMenu();
      }
    }
  });
}

// ── Race flow ─────────────────────────────────────────────────────────────────
async function startRace() {
  state = STATE.COUNTDOWN;
  showOverlay(STATE.COUNTDOWN);

  currentTrack = TRACKS[currentLevel - 1];
  playerZ    = 0;
  playerX    = 0;
  speed      = 0;
  lean       = 0;
  steerInput = 0;
  flashAlpha = 0;
  crashCooldown = 0;

  initAIRacers(currentTrack);

  document.getElementById('hud-track').textContent = currentTrack.name;

  const roastEl = document.getElementById('roast-text');
  roastEl.textContent = '…loading roast…';
  fetchRoast(playerName, playerTeam, currentLevel).then(r => {
    roastEl.textContent = `"${r}"`;
  });

  await countdown();
  state = STATE.RACING;
  showOverlay(STATE.RACING);
  raceStartTime = performance.now();
  startEngine();
  startMusic(currentLevel - 1);
}

function countdown() {
  return new Promise(resolve => {
    const el = document.getElementById('count-number');
    [
      { text: '3', delay: 0 },
      { text: '2', delay: 1000 },
      { text: '1', delay: 2000 },
      { text: 'GO!', delay: 3000 },
      { text: '',   delay: 3800, done: true },
    ].forEach(({ text, delay, done }) => {
      setTimeout(() => {
        el.textContent = text;
        const n = parseInt(text);
        playCountdownBeep(isNaN(n) ? 0 : n);
        if (done) resolve();
      }, delay);
    });
  });
}

async function finishRace() {
  state = STATE.FINISH;
  stopEngine();
  playFinish();
  raceTime = performance.now() - raceStartTime;
  showOverlay(STATE.FINISH);
  document.getElementById('finish-time').textContent = formatTime(Math.round(raceTime));
  document.getElementById('finish-rank').textContent = 'Posting score…';
  const result = await postScore(playerName, playerTeam, currentLevel, Math.round(raceTime));
  document.getElementById('finish-rank').textContent = result.rank
    ? (result.rank <= 3 ? `🏆 RANK #${result.rank}!` : `RANK #${result.rank}`)
    : '';
}

function goMenu() {
  state = STATE.MENU;
  showOverlay(STATE.MENU);
  stopEngine();
  stopMusic();
  Object.keys(keys).forEach(k => { keys[k] = false; });
}

async function openLeaderboard(level) {
  state = STATE.LB;
  showOverlay(STATE.LB);
  document.getElementById('lb-table').innerHTML =
    '<div style="text-align:center;padding:20px;color:#666;font-size:8px">LOADING…</div>';
  document.querySelectorAll('.lb-tab').forEach(t =>
    t.classList.toggle('active', parseInt(t.dataset.level) === level));
  renderLeaderboard(await getLeaderboard(level), playerName);
}

// ── HUD ───────────────────────────────────────────────────────────────────────
function updateHUD() {
  const kmh = Math.round((speed / currentTrack.maxSpeed) * 360);
  document.getElementById('hud-speed').textContent = kmh + ' km/h';
  document.getElementById('hud-time').textContent  = formatTime(Math.round(raceTime));
}

// ── Physics constants ─────────────────────────────────────────────────────────
const DECEL     = 600;
const BRAKE_F   = 1400;
const STEER_SPEED = 900;   // A/D lateral speed in world units/sec at full throttle
const OFFROAD_K   = 0.88;

// ── Game loop ─────────────────────────────────────────────────────────────────
let lastTime = null;

function gameLoop(ts) {
  requestAnimationFrame(gameLoop);
  // Clamp dt to max 33ms (30fps min) to prevent physics tunneling on tab refocus
  const dt = lastTime ? Math.min((ts - lastTime) / 1000, 0.033) : 0.016;
  lastTime = ts;

  if (state === STATE.RACING) {
    updateRace(dt);
  } else {
    const t = TRACKS[(currentLevel - 1)] || TRACKS[0];
    render(ctx, W, H, t, 0, 0, playerTeam, 0, 0, null);
  }
}

function updateRace(dt) {
  const track    = currentTrack;
  const maxSpeed = track.maxSpeed;
  const accel    = track.accel;
  const segs     = track.segments;
  const N        = segs.length;

  // Current segment index — needed for road-curve tracking
  const pz   = ((playerZ % (N * SEGMENT_LENGTH)) + N * SEGMENT_LENGTH);
  const pIdx = Math.floor(pz / SEGMENT_LENGTH) % N;

  // ── Speed ──────────────────────────────────────────────────────────────────
  if (keys.up) {
    speed = Math.min(speed + accel * dt, maxSpeed);
  } else if (keys.down) {
    speed = Math.max(speed - BRAKE_F * dt, 0);
  } else {
    speed = Math.max(speed - DECEL * dt, 0);
  }

  // ── Steering — smoothly ramp up/down, no instant jumps ────────────────────
  const targetSteer = keys.left ? -1 : keys.right ? 1 : 0;
  const steerRate   = targetSteer !== 0 ? 5 : 9;
  steerInput += (targetSteer - steerInput) * Math.min(1, dt * steerRate);

  const steerNow = steerInput * STEER_SPEED * dt * Math.max(0.3, speed / maxSpeed);
  playerX += steerNow;

  lean = steerInput;

  // ── Off-road drag — triggers at road edge (playerX is deviation from road center)
  if (Math.abs(playerX) > ROAD_WIDTH) {
    speed *= Math.pow(OFFROAD_K, dt * 60);
  }
  playerX = Math.max(-ROAD_WIDTH * 1.5, Math.min(ROAD_WIDTH * 1.5, playerX));

  // ── Advance along track ────────────────────────────────────────────────────
  playerZ += speed * dt;

  // ── AI racers ──────────────────────────────────────────────────────────────
  updateAIRacers(dt, track);

  // ── Collision ──────────────────────────────────────────────────────────────
  crashCooldown = Math.max(0, crashCooldown - dt);
  if (crashCooldown <= 0) {
    if (checkCollisions(track, playerZ, playerX) || checkAICollisions(track)) {
      speed *= 0.35;
      flashAlpha = 0.7;
      crashCooldown = 1.8;
      playCrash();
    }
  }
  flashAlpha = Math.max(0, flashAlpha - 2.5 * dt);

  // ── Timer ──────────────────────────────────────────────────────────────────
  raceTime = performance.now() - raceStartTime;

  // ── Finish line ────────────────────────────────────────────────────────────
  if (playerZ >= track.totalLength) {
    finishRace();
    return;
  }

  // ── Audio ──────────────────────────────────────────────────────────────────
  updateEngine(speed / maxSpeed);

  // ── Render ─────────────────────────────────────────────────────────────────
  render(ctx, W, H, track, playerZ, playerX, playerTeam, lean, flashAlpha, aiRacers);
  updateHUD();
}

// ── Scaling ───────────────────────────────────────────────────────────────────
function applyScale() {
  const scale = Math.min(1, window.innerWidth / 800, window.innerHeight / 600);
  const x = (window.innerWidth  - 800 * scale) / 2;
  const y = (window.innerHeight - 600 * scale) / 2;
  const w = document.getElementById('game-wrapper');
  w.style.left      = x + 'px';
  w.style.top       = y + 'px';
  w.style.transform = `scale(${scale})`;
}

// ── Boot ──────────────────────────────────────────────────────────────────────
initInput();
initAudio();
initMenu();
applyScale();
window.addEventListener('resize', applyScale);
window.addEventListener('orientationchange', () => setTimeout(applyScale, 100));
showOverlay(STATE.MENU);
requestAnimationFrame(gameLoop);
