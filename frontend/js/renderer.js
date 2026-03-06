// Pseudo-3D road renderer — corrected projection + painter's algorithm

import { ROAD_WIDTH, SEGMENT_LENGTH } from './tracks.js';
import { drawObstacle, drawPlayerCar, drawScenery, drawAICar } from './sprites.js';

const CAMERA_HEIGHT = 1200;
const CAMERA_DEPTH  = 0.84;

// Smoothed camera lean — persists between frames to prevent instant jumps
let _screenLean = 0;

// Project one road-surface point at z-distance from camera.
// screenLean = screen-space pixel offset (camera pan, independent of z).
function project(z, worldRelX, playerX, W, H, screenLean) {
  const scale  = CAMERA_DEPTH / z;
  const screenX = W / 2 + (screenLean || 0) + (worldRelX - playerX) * scale * W / 2;
  const screenY = H / 2 + CAMERA_HEIGHT * scale * H / 2;
  const screenW = ROAD_WIDTH * scale * W / 2;
  return { screenX, screenY, screenW, scale };
}

// Filled quadrilateral helper
function quad(ctx, x1,y1, x2,y2, x3,y3, x4,y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1,y1); ctx.lineTo(x2,y2);
  ctx.lineTo(x3,y3); ctx.lineTo(x4,y4);
  ctx.closePath();
  ctx.fill();
}

// Draw one road segment trapezoid
function drawSegment(ctx, W, seg, tx, ty, tw, bx, by, bw) {
  const pal  = seg.palette;
  const even = seg.even;

  // Grass — full-width horizontal band
  ctx.fillStyle = even ? pal.grass1 : pal.grass2;
  ctx.fillRect(0, ty, W, by - ty);

  // Road surface
  quad(ctx, tx-tw,ty, tx+tw,ty, bx+bw,by, bx-bw,by, even ? pal.road1 : pal.road2);

  // Rumble strips
  const trw = tw * 0.20, brw = bw * 0.20;
  const rumble = even ? pal.rumble1 : pal.rumble2;
  quad(ctx, tx-tw,ty, tx-tw+trw,ty, bx-bw+brw,by, bx-bw,by, rumble);
  quad(ctx, tx+tw-trw,ty, tx+tw,ty, bx+bw,by, bx+bw-brw,by, rumble);

  // Centre lane dash (bold yellow)
  if (even) {
    const tlw = tw * 0.03, blw = bw * 0.03;
    quad(ctx, tx-tlw,ty, tx+tlw,ty, bx+blw,by, bx-blw,by, pal.lane);
  }

  // Edge white lines
  const tew = tw * 0.015, bew = bw * 0.015;
  const edgeColor = '#FFFFFF';
  quad(ctx, tx-tw+trw,ty, tx-tw+trw+tew,ty, bx-bw+brw+bew,by, bx-bw+brw,by, edgeColor);
  quad(ctx, tx+tw-trw-tew,ty, tx+tw-trw,ty, bx+bw-brw,by, bx+bw-brw-bew,by, edgeColor);
}

// Sky gradient + ground fill + per-track atmosphere
function drawBackground(ctx, W, H, pal, horizonY) {
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  sky.addColorStop(0, pal.sky[0]);
  sky.addColorStop(1, pal.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, Math.max(1, horizonY));

  ctx.fillStyle = pal.ground;
  ctx.fillRect(0, horizonY, W, H - horizonY);

  const s0 = pal.sky[0];

  // ── Monaco / Monza — bright day sun + fluffy clouds ──────────────
  if (s0 === '#1E90FF' || s0 === '#00BFFF') {
    // Sun
    const sx = W * 0.76, sy = horizonY * 0.24;
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 44);
    sg.addColorStop(0,   'rgba(255,255,200,0.98)');
    sg.addColorStop(0.35,'rgba(255,230,60,0.65)');
    sg.addColorStop(1,   'rgba(255,210,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(sx, sy, 44, 0, Math.PI*2); ctx.fill();
    // Clouds
    _cloud(ctx, W*0.14, horizonY*0.28, 90,  'rgba(255,255,255,0.80)');
    _cloud(ctx, W*0.52, horizonY*0.18, 68,  'rgba(255,255,255,0.65)');
    _cloud(ctx, W*0.84, horizonY*0.36, 78,  'rgba(255,255,255,0.72)');
    _cloud(ctx, W*0.35, horizonY*0.50, 50,  'rgba(255,255,255,0.55)');
  }

  // ── Silverstone — thick overcast clouds ──────────────────────────
  if (s0 === '#99AACC') {
    _cloud(ctx, W*0.08, horizonY*0.14, 130, 'rgba(185,195,215,0.75)');
    _cloud(ctx, W*0.38, horizonY*0.24, 110, 'rgba(165,180,205,0.65)');
    _cloud(ctx, W*0.68, horizonY*0.10, 150, 'rgba(175,188,210,0.70)');
    _cloud(ctx, W*0.88, horizonY*0.38,  90, 'rgba(160,175,200,0.60)');
    // Overcast ambient dimming near horizon
    const oc = ctx.createLinearGradient(0, horizonY*0.6, 0, horizonY);
    oc.addColorStop(0, 'rgba(120,140,165,0)');
    oc.addColorStop(1, 'rgba(110,130,155,0.22)');
    ctx.fillStyle = oc; ctx.fillRect(0, horizonY*0.6, W, horizonY*0.4);
  }

  // ── Suzuka — dramatic dusk with horizon glow + setting sun ───────
  if (s0 === '#FF8C00') {
    // Horizon glow band
    const dg = ctx.createLinearGradient(0, horizonY * 0.4, 0, horizonY);
    dg.addColorStop(0, 'rgba(255,90,0,0)');
    dg.addColorStop(1, 'rgba(255,60,0,0.42)');
    ctx.fillStyle = dg; ctx.fillRect(0, horizonY * 0.4, W, horizonY * 0.6);
    // Setting sun near left horizon
    const dx = W * 0.22, dy = horizonY * 0.80;
    const dsg = ctx.createRadialGradient(dx, dy, 0, dx, dy, 40);
    dsg.addColorStop(0,   'rgba(255,210,20,0.95)');
    dsg.addColorStop(0.5, 'rgba(255,120,0,0.55)');
    dsg.addColorStop(1,   'rgba(255,60,0,0)');
    ctx.fillStyle = dsg;
    ctx.beginPath(); ctx.arc(dx, dy, 40, 0, Math.PI*2); ctx.fill();
    // Purple dusk clouds
    _cloud(ctx, W*0.55, horizonY*0.30, 100, 'rgba(160,60,180,0.35)');
    _cloud(ctx, W*0.80, horizonY*0.50, 80,  'rgba(180,70,150,0.28)');
  }

  // ── Spa — dark stormy + animated rain ────────────────────────────
  if (s0 === '#334466') {
    // Dark storm clouds
    _cloud(ctx, W*0.10, horizonY*0.18, 160, 'rgba(55,65,90,0.80)');
    _cloud(ctx, W*0.45, horizonY*0.10, 140, 'rgba(45,55,80,0.75)');
    _cloud(ctx, W*0.78, horizonY*0.28, 120, 'rgba(50,62,88,0.72)');
    // Animated rain streaks
    const now = Date.now();
    ctx.strokeStyle = 'rgba(180,210,255,0.18)';
    ctx.lineWidth = 1;
    for (let r = 0; r < 90; r++) {
      const rx = ((r * 173 + now * 0.25) % W);
      const ry = ((r * 89  + now * 0.65) % H);
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 2, ry + 11); ctx.stroke();
    }
    ctx.lineWidth = 1;
    // Puddle shimmer at horizon
    const pg = ctx.createLinearGradient(0, horizonY - 6, 0, horizonY + 8);
    pg.addColorStop(0, 'rgba(100,140,180,0)');
    pg.addColorStop(0.5,'rgba(100,150,200,0.22)');
    pg.addColorStop(1, 'rgba(80,120,160,0)');
    ctx.fillStyle = pg; ctx.fillRect(0, horizonY - 6, W, 14);
  }

  // ── Singapore — night stars + moon + neon glow ────────────────────
  if (s0 === '#06060F') {
    // Stars
    ctx.fillStyle = 'rgba(255,255,255,0.80)';
    for (let s = 0; s < 120; s++) {
      const blink = Math.sin(Date.now() * 0.001 + s) > 0.96;
      ctx.fillStyle = blink ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.65)';
      ctx.fillRect((s * 97) % W, (s * 53) % (horizonY * 0.88), 1.5, 1.5);
    }
    // Moon
    ctx.fillStyle = 'rgba(255,252,220,0.92)';
    ctx.beginPath(); ctx.arc(W * 0.80, horizonY * 0.28, 20, 0, Math.PI*2); ctx.fill();
    // Moon shadow (crescent)
    ctx.fillStyle = 'rgba(6,6,15,0.82)';
    ctx.beginPath(); ctx.arc(W * 0.78, horizonY * 0.26, 17, 0, Math.PI*2); ctx.fill();
    // Neon city glow from below horizon
    const ng = ctx.createLinearGradient(0, horizonY, 0, horizonY + 40);
    ng.addColorStop(0, 'rgba(0,220,180,0.18)');
    ng.addColorStop(1, 'rgba(0,180,140,0)');
    ctx.fillStyle = ng; ctx.fillRect(0, horizonY, W, 40);
    // Side building glow
    ctx.fillStyle = 'rgba(0,255,200,0.05)';
    ctx.fillRect(0, 0, W*0.14, horizonY);
    ctx.fillStyle = 'rgba(255,100,0,0.04)';
    ctx.fillRect(W*0.86, 0, W*0.14, horizonY);
  }
}

function _cloud(ctx, cx, cy, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(cx, cy, size, size*0.38, 0, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx-size*0.34, cy+size*0.10, size*0.62, size*0.30, 0, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx+size*0.34, cy+size*0.08, size*0.58, size*0.27, 0, 0, Math.PI*2); ctx.fill();
  // Cloud top highlight
  ctx.fillStyle = color.replace(/[\d.]+\)$/, v => Math.min(1, parseFloat(v) * 1.4) + ')');
  ctx.beginPath(); ctx.ellipse(cx-size*0.08, cy-size*0.10, size*0.45, size*0.14, 0, 0, Math.PI*2); ctx.fill();
}

// ── Main render ───────────────────────────────────────────────────────────────
export function render(ctx, W, H, track, playerZ, playerX, teamName, lean, flashAlpha, aiRacers) {
  const segs = track.segments;
  const N    = segs.length;
  const DD   = track.drawDistance;
  const fog  = track.fog;

  const pz   = ((playerZ % (N * SEGMENT_LENGTH)) + N * SEGMENT_LENGTH);
  const pIdx = Math.floor(pz / SEGMENT_LENGTH) % N;
  const playerRoadX = segs[pIdx].worldX;

  // ── Smoothed camera lean — gentle hint of upcoming curve direction ──────────
  // Using only 5 segments look-ahead + small multiplier to avoid violent swings
  // on chicane crossovers. Lerp prevents instant jumps between frames.
  const LOOK_AHEAD  = 5;
  const futureRoadX = segs[(pIdx + LOOK_AHEAD) % N].worldX;
  const curveDiff   = futureRoadX - playerRoadX;
  const farScale    = CAMERA_DEPTH / (LOOK_AHEAD * SEGMENT_LENGTH);
  const targetLean  = -curveDiff * farScale * (W / 2) * 0.12;
  _screenLean      += (targetLean - _screenLean) * 0.10;
  const screenLean  = _screenLean;

  // ── Project all DD segments ───────────────────────────────────────────────
  const proj = new Array(DD);
  for (let i = 0; i < DD; i++) {
    const idx = (pIdx + i) % N;
    const seg = segs[idx];
    const z   = (i + 1) * SEGMENT_LENGTH;
    const p   = project(z, seg.worldX - playerRoadX, playerX, W, H, screenLean);
    proj[i]   = { ...p, seg, z, idx, fogFactor: Math.min(1, fog + (i / DD) * fog * 4) };
  }

  const horizonY = Math.max(0, Math.min(H * 0.50, proj[DD - 1].screenY));
  drawBackground(ctx, W, H, track.palette, horizonY);

  // ── Draw segments FAR→NEAR (painter's algorithm) ─────────────────────────
  const spriteBatch = [];

  for (let i = DD - 1; i >= 0; i--) {
    const curr = proj[i];
    const prev = i > 0 ? proj[i - 1] : null;

    const ty = curr.screenY;
    const tx = curr.screenX;
    const tw = curr.screenW;
    const by = prev ? prev.screenY : H;
    const bx = prev ? prev.screenX : W / 2;
    const bw = prev ? prev.screenW : tw * 1.6;

    if (ty >= H || by <= 0 || ty >= by) continue;

    const drawTy = Math.max(0, ty);
    const drawBy = Math.min(H, by);
    if (drawTy >= drawBy) continue;

    drawSegment(ctx, W, curr.seg, tx, drawTy, tw, bx, drawBy, bw);

    // Fog overlay
    if (curr.fogFactor > 0.03) {
      const [r, g, b] = hexRgb(track.palette.sky[1]);
      ctx.fillStyle = `rgba(${r},${g},${b},${curr.fogFactor.toFixed(2)})`;
      ctx.fillRect(0, drawTy, W, drawBy - drawTy);
    }

    // Collect scenery + obstacle sprites
    const midY = (drawTy + drawBy) / 2;
    for (const sc of curr.seg.scenery) {
      const side = sc.side === 'left' ? -1 : 1;
      const scX  = tx + side * tw * sc.offsetFactor;
      if (midY > 0 && midY < H)
        spriteBatch.push({ kind: 'scene', type: sc.type, x: scX, y: midY, sz: tw, flip: sc.side === 'left' });
    }
    for (const obs of curr.seg.obstacles) {
      const obX = tx + (obs.x / ROAD_WIDTH) * tw;
      if (midY > 0 && midY < H)
        spriteBatch.push({ kind: 'obs', type: obs.type, x: obX, y: midY, sz: tw, colorIdx: obs.colorIdx || 0 });
    }
  }

  // ── Collect AI racers into sprite batch ───────────────────────────────────
  if (aiRacers) {
    for (const racer of aiRacers) {
      const rz   = ((racer.z % (N * SEGMENT_LENGTH)) + N * SEGMENT_LENGTH);
      const rIdx = Math.floor(rz / SEGMENT_LENGTH) % N;

      let di = rIdx - pIdx;
      if (di < 0) di += N;
      if (di <= 0 || di >= DD) continue;

      const p = proj[di];
      if (!p) continue;

      // Use midY between far and near edges — same anchor as obstacle sprites
      const pNear = proj[di - 1];
      const farY  = p.screenY;
      const nearY = pNear ? pNear.screenY : H;
      const midY  = (Math.max(0, farY) + Math.min(H, nearY)) / 2;

      if (midY > 0 && midY < H) {
        const racerScreenX = p.screenX + (racer.x / ROAD_WIDTH) * p.screenW;
        spriteBatch.push({
          kind: 'racer', x: racerScreenX, y: midY,
          sz: p.screenW, colorIdx: racer.colorIdx,
        });
      }
    }
  }

  // ── Draw sprites: far first ───────────────────────────────────────────────
  spriteBatch.sort((a, b) => a.y - b.y);
  for (const s of spriteBatch) {
    if (s.kind === 'scene')  drawScenery(ctx, s.type, s.x, s.y, s.sz, s.flip);
    else if (s.kind === 'obs')    drawObstacle(ctx, s.type, s.x, s.y, s.sz, s.colorIdx);
    else if (s.kind === 'racer')  drawAICar(ctx, s.x, s.y, s.sz, s.colorIdx);
  }

  // ── Player car (lower on screen = more road visible ahead) ────────────────
  drawPlayerCar(ctx, teamName, W, H, lean, screenLean);

  // ── Crash flash ───────────────────────────────────────────────────────────
  if (flashAlpha > 0) {
    ctx.fillStyle = `rgba(255,40,0,${flashAlpha.toFixed(2)})`;
    ctx.fillRect(0, 0, W, H);
  }

  // ── Minimap ───────────────────────────────────────────────────────────────
  if (aiRacers !== null) {
    drawMinimap(ctx, W, H, track, playerZ, aiRacers);
  }
}

// Linearly interpolate along sparse minimap waypoints given a 0-1 progress fraction
function minimapLerp(path, frac) {
  const t  = Math.max(0, Math.min(0.9999, frac)) * (path.length - 1);
  const i0 = Math.floor(t);
  const i1 = Math.min(i0 + 1, path.length - 1);
  const u  = t - i0;
  return { x: path[i0].x + (path[i1].x - path[i0].x) * u,
           y: path[i0].y + (path[i1].y - path[i0].y) * u };
}

// ── Minimap — bottom-right corner, shows track shape + player/AI positions ───
function drawMinimap(ctx, W, H, track, playerZ, aiRacers) {
  const path = track.minimapPath;
  if (!path || path.length === 0) return;

  const MAP_W = 115;
  const MAP_H = 90;
  const MAP_X = W - MAP_W - 8;
  const MAP_Y = H - MAP_H - 8;
  const PAD   = 9;
  const innerW = MAP_W - PAD * 2;
  const innerH = MAP_H - PAD * 2 - 8; // leave room for label

  // Background + border
  ctx.fillStyle   = 'rgba(0,0,0,0.78)';
  ctx.fillRect(MAP_X, MAP_Y, MAP_W, MAP_H);
  ctx.strokeStyle = '#444';
  ctx.lineWidth   = 1;
  ctx.strokeRect(MAP_X, MAP_Y, MAP_W, MAP_H);

  // Track path (closed loop)
  ctx.strokeStyle = '#666';
  ctx.lineWidth   = 2;
  ctx.lineJoin    = 'round';
  ctx.beginPath();
  for (let i = 0; i < path.length; i++) {
    const px = MAP_X + PAD + path[i].x * innerW;
    const py = MAP_Y + PAD + path[i].y * innerH;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();

  // Finish line marker (start/finish = index 0)
  const fp0 = path[0];
  const fx = MAP_X + PAD + fp0.x * innerW;
  const fy = MAP_Y + PAD + fp0.y * innerH;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth   = 2;
  ctx.beginPath();
  ctx.moveTo(fx - 4, fy);
  ctx.lineTo(fx + 4, fy);
  ctx.stroke();

  // AI racer dots
  if (aiRacers && aiRacers.length > 0) {
    ctx.fillStyle = '#888';
    for (const r of aiRacers) {
      const rp = minimapLerp(path, Math.max(0, r.z % track.totalLength) / track.totalLength);
      ctx.beginPath();
      ctx.arc(MAP_X + PAD + rp.x * innerW, MAP_Y + PAD + rp.y * innerH, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Player dot (bright red, drawn last so always on top)
  const pp = minimapLerp(path, Math.max(0, playerZ % track.totalLength) / track.totalLength);
  ctx.fillStyle = '#e10600';
  ctx.beginPath();
  ctx.arc(MAP_X + PAD + pp.x * innerW, MAP_Y + PAD + pp.y * innerH, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth   = 1;
  ctx.stroke();

  // Track name label
  ctx.fillStyle  = '#888';
  ctx.font       = '5px monospace';
  ctx.textAlign  = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(track.name, MAP_X + 4, MAP_Y + MAP_H - 3);
  ctx.textBaseline = 'alphabetic';
}

// ── Collision detection ───────────────────────────────────────────────────────
export function checkCollisions(track, playerZ, playerX) {
  const N    = track.segments.length;
  const pz   = ((playerZ % (N * SEGMENT_LENGTH)) + N * SEGMENT_LENGTH);
  const pIdx = Math.floor(pz / SEGMENT_LENGTH) % N;

  for (let di = 0; di <= 2; di++) {
    const seg = track.segments[(pIdx + di) % N];
    for (const obs of seg.obstacles) {
      if (Math.abs(obs.x - playerX) < ROAD_WIDTH * 0.22 && di <= 1) return true;
    }
  }
  return false;
}

// Hex '#rrggbb' → [r,g,b]
function hexRgb(hex) {
  return [
    parseInt(hex.slice(1,3),16),
    parseInt(hex.slice(3,5),16),
    parseInt(hex.slice(5,7),16),
  ];
}
