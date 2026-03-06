// Pixel-art sprites drawn on canvas.
// Sprite functions receive `sz` = road half-width in pixels at that distance,
// so everything scales correctly with perspective.

export const TEAMS = {
  Mercedes:   { primary: '#00D2BE', secondary: '#1a1a1a', accent: '#FFFFFF' },
  'Red Bull': { primary: '#0600EF', secondary: '#1c0a00', accent: '#CC0000' },
  Ferrari:    { primary: '#DC0000', secondary: '#FFCC00', accent: '#FFFFFF' },
  McLaren:    { primary: '#FF8000', secondary: '#000000', accent: '#FFFFFF' },
};

// Vivid N64-style AI car colors
const AI_COLORS = ['#00FFD2','#3344FF','#FF1111','#FF9900','#00AAFF','#33DD00'];

// ── Shade helpers ─────────────────────────────────────────────────────────────
function _light(ctx, x, y, w, h, alpha = 0.18) {
  ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  ctx.fillRect(x, y, w, h);
}
function _shadow(ctx, x, y, w, h, alpha = 0.28) {
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  ctx.fillRect(x, y, w, h);
}
function _poly(ctx, pts, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i+1]);
  ctx.closePath(); ctx.fill();
}

// ── Player car ────────────────────────────────────────────────────────────────
// Viewed from slightly above and behind — the N64 racing camera angle.
export function drawPlayerCar(ctx, teamName, W, H, lean, screenLean = 0) {
  const t  = TEAMS[teamName] || TEAMS.Ferrari;
  const cx = W / 2 + screenLean + lean * 60;
  const cy = H - 130;   // adjusted for flipped orientation

  ctx.save();
  ctx.translate(cx, cy);
  // Flip Y so rear wing (y=-82 in drawing) faces the viewer at the bottom of screen
  ctx.scale(1, -1);

  // ── Ground shadow — at y=-88 so it appears just below the rear wing ──
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(2, -88, 60, 13, 0, 0, Math.PI*2); ctx.fill();

  // ── Rear tires ───────────────────────────────────────────────────
  ctx.fillStyle = '#111';
  _poly(ctx, [-76,-55, -56,-55, -56,-10, -76,-10], '#111');
  _poly(ctx, [ 56,-55,  76,-55,  76,-10,  56,-10], '#111');
  // Tire grooves
  ctx.fillStyle = '#2c2c2c';
  ctx.fillRect(-74, -45, 16, 4);  ctx.fillRect(-74, -33, 16, 4);  ctx.fillRect(-74, -21, 16, 4);
  ctx.fillRect( 58, -45, 16, 4);  ctx.fillRect( 58, -33, 16, 4);  ctx.fillRect( 58, -21, 16, 4);
  // Rim highlight
  _light(ctx, -72, -40, 12, 6, 0.35);
  _light(ctx,  60, -40, 12, 6, 0.35);

  // ── Rear wing endplates ──────────────────────────────────────────
  ctx.fillStyle = t.secondary;
  ctx.fillRect(-58, -86, 14, 24);
  ctx.fillRect( 44, -86, 14, 24);

  // ── Rear wing ────────────────────────────────────────────────────
  ctx.fillStyle = t.primary;
  ctx.fillRect(-52, -82, 104, 12);
  // Wing underside (shadow)
  _shadow(ctx, -52, -70, 104, 5, 0.35);
  // Wing top highlight
  _light(ctx, -50, -82, 100, 5, 0.20);

  // ── Engine cover / airbox ────────────────────────────────────────
  ctx.fillStyle = t.secondary;
  ctx.fillRect(-14, -72, 28, 18);
  // Airbox inlet highlight
  ctx.fillStyle = '#000';
  ctx.fillRect(-8, -72, 16, 8);

  // ── Left sidepod (in shadow) ─────────────────────────────────────
  _poly(ctx, [-56,-62, -18,-62, -18, 10, -32, 14, -56,  8], t.primary);
  _shadow(ctx, -54, -60, 34, 68, 0.22);
  // Sidepod intake
  ctx.fillStyle = '#000';
  _poly(ctx, [-52,-58, -26,-58, -26,-42, -52,-42], '#111');
  _light(ctx, -50, -56, 22, 4, 0.25);

  // ── Right sidepod (highlight side) ───────────────────────────────
  _poly(ctx, [18,-62, 56,-62, 56, 8, 32, 14, 18, 10], t.primary);
  _light(ctx, 20, -60, 34, 8, 0.18);
  // Sidepod intake
  ctx.fillStyle = '#111';
  _poly(ctx, [26,-58, 52,-58, 52,-42, 26,-42], '#111');
  _light(ctx, 28, -56, 22, 4, 0.25);

  // ── Main monocoque body ──────────────────────────────────────────
  _poly(ctx, [-20,-68, 20,-68, 24, 10, 16, 22, -16, 22, -24, 10], t.primary);
  // Top surface highlight (lit from above)
  _light(ctx, -12, -66, 24, 20, 0.22);

  // ── Accent livery stripe ─────────────────────────────────────────
  ctx.fillStyle = t.accent;
  ctx.fillRect(-5, -68, 10, 92);

  // ── Cockpit / monocoque top ──────────────────────────────────────
  // Halo ring
  ctx.strokeStyle = t.secondary === '#1a1a1a' ? '#333' : t.secondary;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, -26, 14, 9, 0, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -17); ctx.lineTo(0, -36);   // center pillar
  ctx.stroke();
  ctx.lineWidth = 1;

  // Helmet
  ctx.fillStyle = '#ddd';
  ctx.beginPath(); ctx.ellipse(0, -28, 8, 10, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = t.accent;
  ctx.beginPath(); ctx.ellipse(0, -30, 7, 5, 0, Math.PI * 1.15, Math.PI * 1.85); ctx.fill();
  // Visor
  ctx.fillStyle = 'rgba(100,200,255,0.55)';
  ctx.beginPath(); ctx.ellipse(0, -28, 5, 4, 0, Math.PI * 1.25, Math.PI * 1.75); ctx.fill();

  // ── Nose cone ────────────────────────────────────────────────────
  _poly(ctx, [-16, 22, 16, 22,  8, 38,  -8, 38], t.primary);
  _light(ctx, -4, 23, 8, 8, 0.20);
  _shadow(ctx, -14, 30, 10, 8, 0.20);

  // ── Front wing ───────────────────────────────────────────────────
  ctx.fillStyle = t.primary;
  ctx.fillRect(-50, 33, 100, 9);
  // Endplates
  ctx.fillStyle = t.secondary;
  ctx.fillRect(-50, 28, 10, 18);
  ctx.fillRect( 40, 28, 10, 18);
  // Underside shadow
  _shadow(ctx, -48, 40, 96, 3, 0.30);
  // Top highlight
  _light(ctx, -48, 33, 96, 3, 0.22);

  // ── Front tires ──────────────────────────────────────────────────
  ctx.fillStyle = '#111';
  ctx.fillRect(-54, 10, 15, 26);
  ctx.fillRect( 39, 10, 15, 26);
  // Grooves
  ctx.fillStyle = '#2c2c2c';
  ctx.fillRect(-52, 16, 11, 3); ctx.fillRect(-52, 24, 11, 3);
  ctx.fillRect( 41, 16, 11, 3); ctx.fillRect( 41, 24, 11, 3);
  // Rim highlights
  _light(ctx, -51, 14, 9, 4, 0.35);
  _light(ctx,  42, 14, 9, 4, 0.35);

  ctx.restore();
}

// ── AI opponent car ───────────────────────────────────────────────────────────
// sz = road half-width in pixels. F1 car ≈ 12% of road half-width each side.
export function drawAICar(ctx, sx, sy, sz, colorIdx) {
  const c  = AI_COLORS[colorIdx % AI_COLORS.length];
  const w  = Math.max(5,  sz * 0.12);
  const h  = Math.max(3,  sz * 0.075);

  // Keep anchor at (sx, sy-h) so car sits above road — flip Y so rear faces viewer
  ctx.save(); ctx.translate(sx, sy - h); ctx.scale(1, -1);

  // Shadow — at y=-h so it appears just below rear tires after flip
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, -h * 0.95, w * 0.8, h * 0.22, 0, 0, Math.PI*2); ctx.fill();

  // Rear wing
  ctx.fillStyle = c;
  ctx.fillRect(-w * 1.18, -h * 0.92, w * 2.36, h * 0.16);
  // Wing shadow
  _shadow(ctx, -w * 1.18, -h * 0.76, w * 2.36, h * 0.06, 0.3);

  // Body (tapered — wider rear, narrow nose)
  _poly(ctx, [-w, -h*.52,  w, -h*.52,  w*.55, h*.15,  -w*.55, h*.15], c);
  // Body top highlight
  _light(ctx, -w*.55, -h*.50, w*1.1, h*.16, 0.22);

  // Cockpit
  ctx.fillStyle = '#111';
  ctx.fillRect(-w * .22, -h * .90, w * .44, h * .44);
  // Cockpit shade
  _shadow(ctx, -w*.20, -h*.85, w*.40, h*.36, 0.20);

  // Rear tires
  ctx.fillStyle = '#111';
  ctx.fillRect(-w*1.30, -h*.42, w*.25, h*.57);
  ctx.fillRect( w*1.05, -h*.42, w*.25, h*.57);
  _light(ctx, -w*1.26, -h*.28, w*.17, h*.10, 0.30);
  _light(ctx,  w*1.09, -h*.28, w*.17, h*.10, 0.30);

  // Front wing
  ctx.fillStyle = c;
  ctx.fillRect(-w*.70, h*.08, w*1.40, h*.11);
  _light(ctx, -w*.68, h*.08, w*1.36, h*.04, 0.18);

  ctx.restore();
}

// ── Tire barrier ──────────────────────────────────────────────────────────────
export function drawBarrier(ctx, sx, sy, sz) {
  const w = Math.max(6, sz * 0.35);
  const h = Math.max(4, sz * 0.25);
  ctx.save(); ctx.translate(sx, sy - h * 0.5);
  const rows = 2, cols = 3;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tx = (c - 1) * w * 0.38;
      const ty = (r - 0.5) * h * 0.55;
      const col = (r + c) % 2 === 0 ? '#CC0000' : '#FFFFFF';
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(tx, ty, w * .16, 0, Math.PI*2); ctx.fill();
      _shadow(ctx, tx - w*.16, ty + w*.06, w*.32, w*.10, 0.3);
      ctx.fillStyle = '#111';
      ctx.beginPath(); ctx.arc(tx, ty, w * .07, 0, Math.PI*2); ctx.fill();
    }
  }
  ctx.restore();
}

// ── Road debris ───────────────────────────────────────────────────────────────
export function drawDebris(ctx, sx, sy, sz) {
  const s = Math.max(4, sz * 0.12);
  ctx.save(); ctx.translate(sx, sy);
  ctx.fillStyle = '#555'; ctx.fillRect(-s, -s * .4, s * 2, s * .4);
  ctx.fillStyle = '#333'; ctx.fillRect(-s * .4, -s * .7, s * .8, s * .3);
  _light(ctx, -s*.8, -s*.38, s*1.6, s*.10, 0.18);
  ctx.restore();
}

export function drawObstacle(ctx, type, sx, sy, sz, colorIdx) {
  if      (type === 'car_slow') drawAICar(ctx, sx, sy, sz, colorIdx);
  else if (type === 'barrier')  drawBarrier(ctx, sx, sy, sz);
  else if (type === 'debris')   drawDebris(ctx, sx, sy, sz);
}

// ── Scenery sprites ───────────────────────────────────────────────────────────
export function drawScenery(ctx, type, sx, sy, sz, flipX) {
  if (sz < 3) return;
  ctx.save();
  ctx.translate(sx, sy);
  if (flipX) ctx.scale(-1, 1);
  switch (type) {
    case 'pine_tree':         _pine(ctx, sz);         break;
    case 'tree_deciduous':    _deciduous(ctx, sz);    break;
    case 'building_low':      _buildingLow(ctx, sz);  break;
    case 'skyscraper':        _skyscraper(ctx, sz);   break;
    case 'armco':             _armco(ctx, sz);        break;
    case 'barrier_concrete':  _concrete(ctx, sz);     break;
    case 'grandstand':        _grandstand(ctx, sz);   break;
    case 'advert_board':      _advertBoard(ctx, sz);  break;
    case 'grass_bank':        _grassBank(ctx, sz);    break;
    case 'torii_gate':        _torii(ctx, sz);        break;
    case 'light_tower':       _lightTower(ctx, sz);   break;
  }
  ctx.restore();
}

function _pine(ctx, sz) {
  const w = Math.max(7, sz * 0.55), h = Math.max(12, sz * 1.5);
  // Trunk
  ctx.fillStyle = '#4a2e10';
  ctx.fillRect(-w * .07, -h * .18, w * .14, h * .20);
  _shadow(ctx, -w*.07, -h*.18, w*.07, h*.20, 0.25);
  // Three tiers — front face lighter
  [[w*.32,-h],[w*.48,-h*.64],[w*.62,-h*.28]].forEach(([hw,ty], i) => {
    ctx.fillStyle = i % 2 === 0 ? '#1a4a0a' : '#26620e';
    ctx.beginPath();
    ctx.moveTo(0, ty - h * .30); ctx.lineTo(-hw, ty); ctx.lineTo(hw, ty);
    ctx.closePath(); ctx.fill();
    // Highlight right face
    ctx.fillStyle = 'rgba(120,200,60,0.18)';
    ctx.beginPath();
    ctx.moveTo(0, ty - h * .30); ctx.lineTo(hw, ty); ctx.lineTo(hw * .5, ty);
    ctx.closePath(); ctx.fill();
  });
}

function _deciduous(ctx, sz) {
  const r = Math.max(9, sz * 0.52), h = Math.max(12, sz * 1.35);
  ctx.fillStyle = '#4a2e10';
  ctx.fillRect(-sz * .07, -h * .22, sz * .14, h * .27);
  _shadow(ctx, -sz*.07, -h*.22, sz*.07, h*.27, 0.25);
  // Canopy clusters
  ctx.fillStyle = '#2d8a1a';
  ctx.beginPath(); ctx.arc(0, -h * .55, r, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#35a820';
  ctx.beginPath(); ctx.arc(-r * .4, -h * .68, r * .58, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(r * .35, -h * .50, r * .52, 0, Math.PI*2); ctx.fill();
  // Top highlight
  _light(ctx, -r*.3, -h*.75, r*.6, r*.25, 0.18);
}

function _buildingLow(ctx, sz) {
  const w = Math.max(16, sz * 1.25), h = Math.max(18, sz * 1.7);
  // Main facade
  ctx.fillStyle = '#d4c8b0'; ctx.fillRect(-w*.5, -h, w, h);
  // Shadow side
  _shadow(ctx, -w*.5, -h, w*.15, h, 0.25);
  // Roof edge
  ctx.fillStyle = '#c0b49e'; ctx.fillRect(-w*.5, -h, w, h * .07);
  // Windows
  ctx.fillStyle = '#88aadd';
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    ctx.fillRect(-w*.38 + c * w*.35, -h*.90 + r * h*.28, w*.22, h*.20);
    _light(ctx, -w*.37 + c * w*.35, -h*.89 + r * h*.28, w*.08, h*.06, 0.40);
  }
  // Horizontal bands
  ctx.fillStyle = '#a89878';
  ctx.fillRect(-w*.5, -h*.50, w, h*.03); ctx.fillRect(-w*.5, -h*.25, w, h*.025);
}

function _skyscraper(ctx, sz) {
  const w = Math.max(10, sz * 0.78), h = Math.max(32, sz * 3.8);
  // Main facade
  ctx.fillStyle = '#1a2535'; ctx.fillRect(-w * .5, -h, w, h);
  // Lit side (right face)
  ctx.fillStyle = '#223344'; ctx.fillRect(w * .3, -h, w * .2, h);
  // Glass strip floors
  ctx.fillStyle = '#2a3f58';
  for (let i = 0; i < 18; i++) ctx.fillRect(-w*.46, -h + i * h/18 + h*.01, w*.76, h*.04);
  // Lit windows (random each draw)
  ctx.fillStyle = 'rgba(255,220,80,0.88)';
  for (let r = 0; r < 20; r++) for (let c = 0; c < 2; c++) {
    if (Math.random() > .30) ctx.fillRect(-w*.34 + c * w*.58, -h*.97 + r * h/20, w*.20, h*.038);
  }
  // Top antenna
  ctx.fillStyle = '#556';
  ctx.fillRect(-sz * .04, -h - sz * .4, sz * .08, sz * .4);
  ctx.fillStyle = 'rgba(255,60,60,.9)';
  ctx.beginPath(); ctx.arc(0, -h - sz * .4, sz * .07, 0, Math.PI*2); ctx.fill();
}

// Inner-edge-anchored: x=0 is the road-side edge, sprite extends outward (positive x).
// Placed at offsetFactor=1.0 so the inner face sits exactly at the road edge.
function _armco(ctx, sz) {
  const w = Math.max(10, sz * 1.4), h = Math.max(3, sz * 0.30);
  // Posts
  ctx.fillStyle = '#555';
  for (let i = 0; i < 3; i++) ctx.fillRect(w * .04 + i * w / 2.5, -h * 3.2, w * .08, h * 3.2);
  // Main rail
  ctx.fillStyle = '#bbb'; ctx.fillRect(0, -h, w, h);
  _light(ctx, 0, -h, w, h * .4, 0.22);
  _shadow(ctx, 0, -h * .55, w, h * .45, 0.20);
  // Corrugation
  ctx.fillStyle = '#888';
  for (let i = 0; i < 5; i++) ctx.fillRect(w * .02 + i * w / 5, -h, w / 6, h * .5);
}

// Inner-edge-anchored: x=0 is the road-side face, extends outward.
function _concrete(ctx, sz) {
  const w = Math.max(8, sz * 1.2), h = Math.max(6, sz * 0.58);
  // Main body (Jersey barrier profile)
  ctx.fillStyle = '#b0b0b0';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(0, -h * .5);
  ctx.lineTo(w * .2, -h); ctx.lineTo(w * .8, -h);
  ctx.lineTo(w, -h * .5); ctx.lineTo(w, 0);
  ctx.closePath(); ctx.fill();
  // Top face lighter
  ctx.fillStyle = '#cccccc';
  ctx.beginPath();
  ctx.moveTo(w * .2, -h); ctx.lineTo(w * .8, -h);
  ctx.lineTo(w, -h * .5); ctx.lineTo(0, -h * .5);
  ctx.closePath(); ctx.fill();
  // Joint line
  ctx.fillStyle = '#999'; ctx.fillRect(0, -h * .18, w, h * .18);
}

function _grandstand(ctx, sz) {
  const w = Math.max(16, sz * 1.6), h = Math.max(18, sz * 2.2);
  for (let tier = 0; tier < 3; tier++) {
    const tw = w * (1 - tier * .18), tx = -tw * .5;
    const th = h * .36, ty = -h + tier * th;
    ctx.fillStyle = tier % 2 === 0 ? '#cccccc' : '#aaaaaa';
    ctx.fillRect(tx, ty, tw, th);
    _shadow(ctx, tx, ty, tw * .12, th, 0.20);
    // Seat rows
    const seatColor = tier % 2 === 0 ? '#dd2200' : '#0033bb';
    ctx.fillStyle = seatColor;
    for (let i = 0; i < 11; i++) ctx.fillRect(tx + i * tw/11 + 1, ty + 3, tw/14, th * .68);
    // Seat row highlights
    for (let i = 0; i < 11; i++) _light(ctx, tx + i * tw/11 + 1, ty + 3, tw/28, th * .15, 0.25);
  }
  // Roof canopy
  ctx.fillStyle = '#888'; ctx.fillRect(-w * .52, -h - h * .12, w * 1.04, h * .12);
  _light(ctx, -w * .52, -h - h * .12, w * 1.04, h * .04, 0.22);
}

function _advertBoard(ctx, sz) {
  const w = Math.max(10, sz * 1.3), h = Math.max(7, sz * 0.78);
  const colors = ['#CC0000','#0055CC','#FF8800','#009900','#CC00CC'];
  const c = colors[Math.round(sz * 7) % colors.length];
  // Post
  ctx.fillStyle = '#666'; ctx.fillRect(-sz*.06, -h * 2.7, sz * .12, h * 2.7);
  // Board background
  ctx.fillStyle = c; ctx.fillRect(-w*.5, -h * 2.65, w, h);
  // White content area
  ctx.fillStyle = 'rgba(255,255,255,0.90)'; ctx.fillRect(-w*.44, -h * 2.57, w * .88, h * .66);
  // Text lines
  ctx.fillStyle = c; ctx.fillRect(-w*.40, -h * 2.53, w * .80, h * .13);
  ctx.fillRect(-w*.40, -h * 2.36, w * .55, h * .12);
  // Board shine
  _light(ctx, -w*.44, -h*2.65, w*.44, h*.12, 0.25);
}

function _grassBank(ctx, sz) {
  const w = Math.max(10, sz * 1.3), h = Math.max(7, sz * 0.75);
  ctx.fillStyle = '#3a6a20';
  ctx.beginPath();
  ctx.moveTo(-w*.5, 0); ctx.lineTo(w*.5, 0);
  ctx.lineTo(w*.32, -h); ctx.lineTo(-w*.32, -h);
  ctx.closePath(); ctx.fill();
  // Top surface lighter
  ctx.fillStyle = '#4e8a2a'; ctx.fillRect(-w*.32, -h, w*.64, h * .22);
  _light(ctx, -w*.28, -h, w*.56, h * .10, 0.15);
}

function _torii(ctx, sz) {
  const w = Math.max(13, sz * 1.65), h = Math.max(16, sz * 2.3);
  ctx.fillStyle = '#cc2200';
  // Pillars
  ctx.fillRect(-w*.38, -h, sz * .18, h); ctx.fillRect(w * .20, -h, sz * .18, h);
  // Top beams
  ctx.fillRect(-w*.50, -h,      w * .96, sz * .18);
  ctx.fillRect(-w*.42, -h*.78, w * .80, sz * .13);
  // Shadow side
  ctx.fillStyle = '#991800';
  ctx.fillRect(-w*.38, -h, sz * .07, h); ctx.fillRect(w * .20, -h, sz * .07, h);
  // Highlight
  ctx.fillStyle = '#ff3300';
  ctx.fillRect(-w*.48, -h, w * .06, sz * .18);
  _light(ctx, -w*.50, -h, w*.96, sz*.06, 0.18);
}

function _lightTower(ctx, sz) {
  const h = Math.max(22, sz * 4.5);
  // Main pole (shadow + front)
  ctx.fillStyle = '#444'; ctx.fillRect(-sz * .08, -h, sz * .08, h);
  ctx.fillStyle = '#666'; ctx.fillRect(-sz * .01, -h, sz * .09, h);
  // Horizontal arm
  ctx.fillStyle = '#555'; ctx.fillRect(-sz * .08, -h * .9, sz * 1.1, sz * .09);
  _light(ctx, -sz*.06, -h*.9, sz*1.06, sz*.04, 0.20);
  // Light heads
  for (let i = 0; i < 4; i++) {
    const lx = sz * .1 + i * sz * .24, ly = -h * .93;
    // Housing
    ctx.fillStyle = '#333';
    ctx.fillRect(lx - sz*.13, ly - sz*.14, sz*.26, sz*.24);
    // Bulb glow
    ctx.fillStyle = 'rgba(255,248,160,.95)';
    ctx.beginPath(); ctx.arc(lx, ly, sz * .10, 0, Math.PI*2); ctx.fill();
    // Halo
    ctx.fillStyle = 'rgba(255,245,120,.14)';
    ctx.beginPath(); ctx.arc(lx, ly, sz * .30, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = 'rgba(255,245,100,.06)';
    ctx.beginPath(); ctx.arc(lx, ly, sz * .55, 0, Math.PI*2); ctx.fill();
  }
}
