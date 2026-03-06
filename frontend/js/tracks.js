// Track definitions — 6 F1 circuits
// Segments precompute worldX (road curve offset in world units)
// so the renderer can do correct perspective projection.

export const SEGMENT_LENGTH = 200;   // world units per segment
export const ROAD_WIDTH = 2000;      // road half-width (world units)
const CURVE_STRENGTH = 130;          // world units of X shift per curve unit per segment

// ── Color palettes — vivid N64-style ────────────────────────────────────────
const PALETTES = [
  // 1 Monaco — bright Mediterranean day
  { sky: ['#1E90FF','#87CEEB'], ground: '#8B7536',
    road1: '#606060', road2: '#505050',
    grass1: '#22CC22', grass2: '#1aaa1a',
    rumble1: '#FF0000', rumble2: '#FFFFFF', lane: '#FFFF00' },
  // 2 Monza — vivid Italian summer
  { sky: ['#00BFFF','#5FC8F0'], ground: '#7A7A30',
    road1: '#686868', road2: '#585858',
    grass1: '#30DD30', grass2: '#26bb26',
    rumble1: '#FF2200', rumble2: '#FFFFFF', lane: '#FFFF00' },
  // 3 Silverstone — bright overcast
  { sky: ['#99AACC','#7799BB'], ground: '#667766',
    road1: '#585858', road2: '#484848',
    grass1: '#44BB44', grass2: '#38993a',
    rumble1: '#AAAAAA', rumble2: '#EEEEEE', lane: '#FFFFFF' },
  // 4 Suzuka — vivid dusk orange
  { sky: ['#FF8C00','#CC2288'], ground: '#503030',
    road1: '#505050', road2: '#404040',
    grass1: '#336622', grass2: '#294d1a',
    rumble1: '#FF6600', rumble2: '#FFEE00', lane: '#FFEE00' },
  // 5 Spa — dramatic stormy
  { sky: ['#334466','#223355'], ground: '#3a4030',
    road1: '#404848', road2: '#343c3c',
    grass1: '#3a7030', grass2: '#2d5826',
    rumble1: '#5588CC', rumble2: '#BBCCDD', lane: '#88AACC' },
  // 6 Singapore — neon night
  { sky: ['#06060F','#000008'], ground: '#150820',
    road1: '#252525', road2: '#181818',
    grass1: '#0a1a08', grass2: '#081206',
    rumble1: '#FF2200', rumble2: '#00FFCC', lane: '#00CCFF' },
];

// Scenery types per track
const TRACK_SCENERY = [
  // Monaco
  { left: ['armco','building_low','armco'], right: ['armco','building_low','barrier_concrete'] },
  // Monza
  { left: ['tree_deciduous','grandstand','tree_deciduous'], right: ['tree_deciduous','tree_deciduous','grandstand'] },
  // Silverstone
  { left: ['advert_board','grass_bank','advert_board'], right: ['grass_bank','advert_board','grass_bank'] },
  // Suzuka
  { left: ['pine_tree','torii_gate','pine_tree'], right: ['pine_tree','pine_tree','pine_tree'] },
  // Spa
  { left: ['pine_tree','pine_tree','pine_tree'], right: ['pine_tree','pine_tree','pine_tree'] },
  // Singapore
  { left: ['skyscraper','light_tower','skyscraper'], right: ['skyscraper','light_tower','skyscraper'] },
];

// ── Track section definitions — real-life layouts ────────────────────────────
// curve: positive = right turn, negative = left turn, 0 = straight
// magnitude: 0.3-0.5 flat-out kink, 0.6-0.9 fast sweeper, 1.0-1.5 medium corner,
//            1.6-2.2 tight corner, 2.3-2.8 near-hairpin, 3.0 full hairpin
const TRACKS_RAW = [
  // ── 1. Monaco — tight street circuit, constant walls, almost no straights ──
  // minimapPts: normalized [x,y] waypoints tracing real circuit shape (0=top/left, 1=bottom/right)
  {
    name: 'MONACO', totalSegs: 240, maxSpeed: 1400, accel: 900, fog: 0.0,
    // Backward-C shape: S/F on east side, Grand Hotel hairpin on west, tunnel at south
    minimapPts: [
      [0.82,0.55],[0.90,0.38],[0.88,0.18],[0.72,0.08],[0.52,0.08],
      [0.35,0.20],[0.20,0.38],[0.12,0.55],[0.22,0.70],[0.35,0.82],
      [0.55,0.90],[0.65,0.82],[0.65,0.70],[0.60,0.60],[0.68,0.56],
      [0.76,0.55],[0.82,0.55],
    ],
    sections: [
      { length: 20,  curve:  0.0  }, // Start/Finish straight
      { length: 14,  curve:  2.5  }, // Sainte-Dévote (tight right)
      { length: 30,  curve: -0.5  }, // Beau Rivage climb (long uphill left sweep)
      { length: 16,  curve:  0.8  }, // Massenet (fast right sweep)
      { length: 10,  curve:  0.0  }, // Casino approach
      { length: 12,  curve: -1.0  }, // Casino Square (left kink)
      { length: 11,  curve:  2.0  }, // Mirabeau Haute (tight right)
      { length:  8,  curve:  0.0  }, // Mirabeau descent
      { length: 12,  curve: -3.0  }, // Grand Hotel / Loews Hairpin (tightest in F1)
      { length: 10,  curve:  2.0  }, // Mirabeau Bas (tight right, downhill)
      { length: 10,  curve:  0.0  }, // Portier approach
      { length: 11,  curve: -1.2  }, // Portier (medium left into tunnel)
      { length: 35,  curve:  0.4  }, // Tunnel (gentle right, high speed)
      { length: 10,  curve:  0.0  }, // Tunnel exit
      { length:  9,  curve:  2.2  }, // Nouvelle Chicane right
      { length:  8,  curve: -2.2  }, // Nouvelle Chicane left
      { length: 14,  curve:  0.0  }, // Waterfront straight
      { length: 14,  curve: -1.0  }, // Tabac (medium-fast left)
      { length:  8,  curve:  0.0  }, // Piscine approach
      { length:  9,  curve:  1.8  }, // Piscine right
      { length:  9,  curve: -1.8  }, // Piscine left
      { length:  9,  curve: -1.5  }, // Swimming Pool left
      { length:  8,  curve:  1.5  }, // Swimming Pool right
      { length:  9,  curve:  0.0  }, // Rascasse approach
      { length: 12,  curve:  2.8  }, // La Rascasse (near-hairpin right)
      { length: 11,  curve: -2.2  }, // Antony Noghès (tight left, final corner)
    ],
    obstacles: { freq: 0.012, types: ['car_slow'] },
    sceneryFreq: 0.55,
  },

  // ── 2. Monza — pure speed, massive straights, heavy-braking chicanes ────────
  {
    name: 'MONZA', totalSegs: 400, maxSpeed: 1800, accel: 1100, fog: 0.0,
    // Near-oval: S/F straight on left, chicanes at top, Parabolica at bottom-right
    minimapPts: [
      [0.18,0.60],[0.18,0.25],[0.30,0.12],[0.52,0.08],[0.70,0.14],
      [0.82,0.30],[0.85,0.48],[0.80,0.65],[0.78,0.78],[0.68,0.88],
      [0.48,0.90],[0.28,0.85],[0.18,0.72],[0.18,0.60],
    ],
    sections: [
      { length: 80,  curve:  0.0  }, // Start/Finish straight (1.1 km)
      { length: 11,  curve:  2.5  }, // Rettifilo chicane right
      { length: 11,  curve: -2.5  }, // Rettifilo chicane left
      { length: 14,  curve:  0.0  }, // Post-chicane link
      { length: 28,  curve:  0.6  }, // Curva Grande (flat-out right sweeper)
      { length: 16,  curve:  0.0  }, // Pre-Roggia straight
      { length: 11,  curve: -2.5  }, // Roggia chicane left
      { length: 11,  curve:  2.5  }, // Roggia chicane right
      { length: 22,  curve:  0.0  }, // Lesmo approach straight
      { length: 17,  curve:  1.5  }, // Lesmo 1 (medium-fast right)
      { length: 10,  curve:  0.0  }, // Inter-Lesmo straight
      { length: 15,  curve:  1.8  }, // Lesmo 2 (tighter right)
      { length: 46,  curve:  0.0  }, // Ascari straight through trees
      { length:  9,  curve:  2.0  }, // Ascari chicane right 1
      { length:  8,  curve: -2.0  }, // Ascari chicane left
      { length:  9,  curve:  1.5  }, // Ascari chicane right 2
      { length: 14,  curve:  0.0  }, // Pre-Parabolica straight
      { length: 13,  curve:  2.2  }, // Parabolica entry (tight right)
      { length: 13,  curve:  1.5  }, // Parabolica mid
      { length: 12,  curve:  0.8  }, // Parabolica exit sweep
    ],
    obstacles: { freq: 0.022, types: ['car_slow', 'car_slow'] },
    sceneryFreq: 0.4,
  },

  // ── 3. Silverstone — high-speed flowing layout, iconic Maggotts-Becketts ────
  {
    name: 'SILVERSTONE', totalSegs: 320, maxSpeed: 1600, accel: 1000, fog: 0.1,
    // Wing/boomerang shape: S/F top-left, esses connecting two straights, Luffield bottom-left
    minimapPts: [
      [0.32,0.18],[0.55,0.15],[0.72,0.28],[0.80,0.48],[0.75,0.65],
      [0.88,0.78],[0.72,0.90],[0.48,0.88],[0.25,0.80],[0.15,0.62],
      [0.22,0.42],[0.30,0.30],[0.32,0.18],
    ],
    sections: [
      { length: 42,  curve:  0.0  }, // Hamilton Straight (S/F)
      { length: 16,  curve:  0.7  }, // Abbey (fast right, light lift)
      { length:  8,  curve:  0.0  }, // Abbey-Farm link
      { length: 13,  curve: -0.6  }, // Farm (fast left, near-flat)
      { length: 10,  curve:  0.0  }, // Village approach
      { length: 13,  curve:  1.8  }, // Village (medium-tight right)
      { length: 13,  curve: -2.5  }, // The Loop (tight left, slowest corner)
      { length:  9,  curve:  0.0  }, // Loop-Aintree link
      { length: 11,  curve:  0.4  }, // Aintree (fast right kink, flat)
      { length: 14,  curve: -1.5  }, // Brooklands (medium left)
      { length: 16,  curve:  2.2  }, // Luffield (tight right, long arc)
      { length: 13,  curve:  0.5  }, // Woodcote (fast right kink)
      { length: 18,  curve:  0.8  }, // Copse (very fast right sweeper)
      { length: 13,  curve: -0.9  }, // Maggotts (fast left)
      { length: 13,  curve:  1.0  }, // Becketts (fast right) — heart of the complex
      { length: 12,  curve: -0.8  }, // Chapel (fast left, completes complex)
      { length: 54,  curve:  0.0  }, // Hangar Straight (longest, DRS zone)
      { length: 16,  curve:  1.3  }, // Stowe (medium-fast right)
      { length:  9,  curve:  0.0  }, // Vale approach
      { length: 10,  curve: -1.8  }, // Vale (slow left)
      { length: 14,  curve:  1.2  }, // Club (medium right, final corner)
    ],
    obstacles: { freq: 0.018, types: ['car_slow', 'barrier'] },
    sceneryFreq: 0.45,
  },

  // ── 4. Suzuka — figure-8, iconic Esses, 130R, Spoon, Hairpin ───────────────
  {
    name: 'SUZUKA', totalSegs: 330, maxSpeed: 1650, accel: 1050, fog: 0.05,
    // Iconic figure-8: outer loop (top/left) crosses inner back-straight via overpass
    minimapPts: [
      [0.80,0.55],[0.88,0.40],[0.82,0.22],[0.65,0.12],[0.45,0.15],
      [0.28,0.28],[0.18,0.48],[0.25,0.68],[0.42,0.82],
      [0.35,0.92],[0.18,0.88],[0.12,0.75],
      [0.20,0.60],[0.42,0.55],  // back-straight crosses over esses here
      [0.60,0.60],[0.75,0.72],[0.80,0.55],
    ],
    sections: [
      { length: 36,  curve:  0.0  }, // Start/Finish straight
      { length: 15,  curve:  1.2  }, // First Curve (medium-fast right)
      { length:  8,  curve:  0.0  }, // Link to Second Curve
      { length: 12,  curve:  2.0  }, // Second Curve (tight right)
      { length: 10,  curve: -0.9  }, // Esses left 1
      { length:  9,  curve:  0.9  }, // Esses right 1
      { length:  9,  curve: -1.0  }, // Esses left 2
      { length:  9,  curve:  1.0  }, // Esses right 2
      { length:  9,  curve: -0.9  }, // Esses left 3
      { length: 19,  curve: -0.7  }, // Dunlop Curve (long fast left sweep)
      { length: 13,  curve:  0.0  }, // Degner approach
      { length: 11,  curve:  2.0  }, // Degner 1 (tight right)
      { length: 10,  curve:  1.8  }, // Degner 2
      { length: 16,  curve:  0.0  }, // Overpass / figure-8 link
      { length: 10,  curve:  0.5  }, // Pre-Hairpin kink
      { length: 13,  curve: -3.0  }, // Hairpin (tightest corner, best overtake)
      { length: 15,  curve:  0.4  }, // 200R (flat-out right)
      { length: 13,  curve:  0.0  }, // Spoon approach
      { length: 15,  curve: -1.5  }, // Spoon Curve 1
      { length: 13,  curve: -1.2  }, // Spoon Curve 2
      { length: 72,  curve:  0.0  }, // Back Straight (longest, ~1.25 km)
      { length: 19,  curve: -0.5  }, // 130R (flat-out left, most intimidating in F1)
      { length: 10,  curve:  2.5  }, // Casio Triangle chicane right
      { length:  9,  curve: -2.5  }, // Casio Triangle chicane left
      { length: 12,  curve:  0.8  }, // Last Curve (gentle right onto S/F)
    ],
    obstacles: { freq: 0.022, types: ['car_slow', 'barrier', 'debris'] },
    sceneryFreq: 0.45,
  },

  // ── 5. Spa — massive elevation, Eau Rouge, Kemmel, Pouhon, rain ─────────────
  {
    name: 'SPA', totalSegs: 370, maxSpeed: 1750, accel: 1100, fog: 0.4,
    // Elongated shape: S/F top-right, La Source hairpin, long Kemmel descent, valley at Pouhon
    minimapPts: [
      [0.80,0.22],[0.60,0.15],[0.42,0.22],[0.35,0.40],[0.30,0.60],
      [0.18,0.72],[0.15,0.58],[0.22,0.42],[0.38,0.35],[0.48,0.48],
      [0.62,0.60],[0.72,0.72],[0.80,0.78],[0.90,0.65],[0.88,0.45],
      [0.80,0.32],[0.80,0.22],
    ],
    sections: [
      { length: 40,  curve:  0.0  }, // Start/Finish straight (DRS)
      { length: 14,  curve:  3.0  }, // La Source (right hairpin, slowest)
      { length: 12,  curve:  0.0  }, // Eau Rouge descent
      { length: 12,  curve: -0.6  }, // Eau Rouge (fast left, flat in F1)
      { length: 11,  curve:  0.5  }, // Raidillon right (uphill, flat)
      { length: 10,  curve: -0.4  }, // Raidillon left crest
      { length: 78,  curve:  0.0  }, // Kemmel Straight (1.05 km, 350+ km/h)
      { length: 11,  curve:  1.8  }, // Les Combes right
      { length: 10,  curve: -1.8  }, // Les Combes left
      { length:  8,  curve:  1.2  }, // Les Combes right 2
      { length: 13,  curve:  0.0  }, // Post-Combes link
      { length: 12,  curve: -1.3  }, // Malmedy (medium left)
      { length: 11,  curve:  0.0  }, // Bruxelles approach
      { length: 13,  curve: -2.0  }, // Bruxelles / Rivage (medium-hairpin left)
      { length: 11,  curve: -1.2  }, // Speakers Corner (medium left)
      { length: 20,  curve:  0.0  }, // Pouhon descent
      { length: 16,  curve: -0.8  }, // Pouhon Left 1 (fast double-apex, ~300 km/h)
      { length: 14,  curve: -0.7  }, // Pouhon Left 2
      { length: 12,  curve:  0.0  }, // Fagnes approach
      { length: 11,  curve:  1.4  }, // Les Fagnes right
      { length: 10,  curve: -1.4  }, // Les Fagnes left
      { length: 12,  curve:  1.3  }, // Campus right
      { length: 11,  curve: -1.0  }, // Campus left
      { length: 13,  curve:  0.8  }, // Paul Frère (fast right)
      { length: 32,  curve:  0.0  }, // Blanchimont forest straight
      { length: 18,  curve: -0.5  }, // Blanchimont (flat-out left, ~310 km/h)
      { length: 10,  curve:  2.5  }, // Bus Stop chicane right
      { length:  9,  curve: -2.5  }, // Bus Stop chicane left
      { length: 15,  curve:  0.0  }, // Post-Bus-Stop straight
    ],
    obstacles: { freq: 0.028, types: ['car_slow', 'debris', 'debris'] },
    sceneryFreq: 0.6,
  },

  // ── 6. Singapore night — relentless stop-start, neon walls everywhere ───────
  {
    name: 'SINGAPORE', totalSegs: 240, maxSpeed: 1450, accel: 950, fog: 0.0,
    // Tight city circuit: nearly rectangular with many sharp chicanes
    minimapPts: [
      [0.50,0.08],[0.78,0.10],[0.90,0.22],[0.90,0.40],[0.78,0.50],
      [0.88,0.62],[0.75,0.75],[0.58,0.80],[0.62,0.90],[0.45,0.94],
      [0.28,0.88],[0.15,0.75],[0.12,0.55],[0.18,0.38],[0.28,0.28],
      [0.38,0.15],[0.50,0.08],
    ],
    sections: [
      { length: 33,  curve:  0.0  }, // Start/Finish straight
      { length: 11,  curve:  1.8  }, // T1 Sheares (medium-tight right)
      { length:  9,  curve: -1.5  }, // T2 quick left
      { length: 11,  curve: -2.5  }, // T3 hairpin left (main overtake spot)
      { length: 23,  curve:  0.0  }, // Republic Boulevard straight
      { length: 11,  curve:  1.5  }, // T4 right onto Raffles approach
      { length: 10,  curve:  2.0  }, // T5 tight right, heavy braking
      { length: 13,  curve: -0.5  }, // T6 Raffles fast left (280+ km/h, near-flat)
      { length: 11,  curve:  2.2  }, // T7 Memorial tight right
      { length: 13,  curve:  0.0  }, // Stamford approach
      { length: 10,  curve:  1.4  }, // T8 right onto Stamford Rd
      { length: 12,  curve: -0.7  }, // T9 fast left sweep
      { length: 11,  curve: -1.2  }, // T10 Singapore Sling left
      { length: 12,  curve:  0.0  }, // Padang link
      { length: 10,  curve:  1.0  }, // T11 right
      { length:  9,  curve: -1.0  }, // T12 left
      { length:  9,  curve:  0.0  }, // Anderson approach
      { length: 11,  curve: -2.8  }, // T13 Anderson Bridge hairpin left
      { length: 18,  curve:  0.0  }, // Esplanade Drive straight
      { length: 10,  curve:  1.5  }, // T14 right onto Esplanade
      { length: 10,  curve: -1.3  }, // T15 left over bridge
      { length: 29,  curve:  0.0  }, // Raffles Avenue straight (DRS, 2023 layout)
      { length: 10,  curve:  2.3  }, // T16 tight right (new section)
      { length:  9,  curve: -2.0  }, // T17 tight left rebound
      { length: 12,  curve:  0.7  }, // T18 fast right sweep
      { length: 11,  curve: -0.6  }, // T19 fast left sweep onto S/F
    ],
    obstacles: { freq: 0.035, types: ['car_slow', 'barrier', 'barrier'] },
    sceneryFreq: 0.7,
  },
];

// ── Build segment array from section definitions ───────────────────────────────
function buildSegments(sections, palette, totalSegs) {
  const segs = [];
  const rawTotal = sections.reduce((s, x) => s + x.length, 0);
  const scaledSections = sections.map(s => ({
    ...s,
    count: Math.max(1, Math.round(s.length / rawTotal * totalSegs)),
  }));

  for (const sec of scaledSections) {
    for (let i = 0; i < sec.count; i++) {
      segs.push({
        index: segs.length,
        curve: sec.curve || 0,
        palette,
        even: Math.floor(segs.length / 3) % 2 === 0,
        worldX: 0,
        obstacles: [],
        scenery: [],
      });
    }
  }

  while (segs.length < totalSegs) segs.push({ ...segs[segs.length - 1], index: segs.length });
  segs.length = totalSegs;

  // Accumulate worldX offsets
  let x = 0;
  for (const s of segs) {
    x += s.curve * CURVE_STRENGTH;
    s.worldX = x;
  }

  // Circuit closing: append ~20 segments that smoothly return worldX to 0
  // so the road doesn't visually snap when the player crosses the finish line
  const CLOSE_SEGS = 20;
  const closingCurve = -x / (CLOSE_SEGS * CURVE_STRENGTH);
  for (let i = 0; i < CLOSE_SEGS; i++) {
    x += closingCurve * CURVE_STRENGTH;
    segs.push({
      index: segs.length,
      curve: closingCurve,
      palette,
      even: Math.floor(segs.length / 3) % 2 === 0,
      worldX: x,
      obstacles: [],
      scenery: [],
    });
  }

  return segs;
}

// Place obstacles
function placeObstacles(segs, config) {
  const LANES = [-ROAD_WIDTH * 0.58, 0, ROAD_WIDTH * 0.58];
  let lastObstacle = -20;

  for (let i = 60; i < segs.length - 20; i++) {
    if (i - lastObstacle < 12) continue;
    if (Math.random() < config.freq * 1.5) {
      const t   = config.types[Math.floor(Math.random() * config.types.length)];
      const x   = LANES[Math.floor(Math.random() * LANES.length)];
      const col = Math.floor(Math.random() * 6);
      segs[i].obstacles.push({ type: t, x, colorIdx: col });
      lastObstacle = i;
    }
  }
}

// Minimum offsetFactor (road-centre to sprite-centre, in road-half-width units) per type.
// Calculated as 1.0 + sprite_halfWidth_fraction + small gap, so the inner edge of each
// sprite clears the road surface.  armco/barrier_concrete are inner-edge-anchored in the
// sprite drawing itself (x=0 = road-side face), so they are placed directly at the edge.
const SCENERY_MIN_OFFSET = {
  armco:            1.0,   // inner-edge-anchored barrier — hugs road edge
  barrier_concrete: 1.0,   // inner-edge-anchored barrier — hugs road edge
  pine_tree:        1.5,   // narrow; halfWidth ≈ 0.28 sz → min 1.28 + gap
  tree_deciduous:   1.8,   // canopy halfWidth ≈ 0.52 sz → min 1.52 + gap
  building_low:     1.9,   // halfWidth ≈ 0.63 sz → min 1.63 + gap
  skyscraper:       1.6,   // halfWidth ≈ 0.39 sz → min 1.39 + gap
  grandstand:       2.1,   // halfWidth ≈ 0.80 sz (after width reduction) → min 1.80 + gap
  advert_board:     1.85,  // halfWidth ≈ 0.65 sz (after width reduction) → min 1.65 + gap
  grass_bank:       1.75,  // halfWidth ≈ 0.65 sz (after width reduction) → min 1.65 + gap
  torii_gate:       2.0,   // halfWidth ≈ 0.83 sz → min 1.83 + gap
  light_tower:      1.8,   // arm extends ~1.1 sz rightward → min 1.6 + gap
};
const SCENERY_OFFSET_RANGE = 0.4;   // random variation added on top of minimum

// Place scenery on both sides of road
function placeScenery(segs, trackIdx, freq) {
  const sc = TRACK_SCENERY[trackIdx];

  for (let i = 5; i < segs.length; i++) {
    if (Math.random() < freq) {
      const lt = sc.left[Math.floor(Math.random() * sc.left.length)];
      const minOff = SCENERY_MIN_OFFSET[lt] ?? 1.8;
      segs[i].scenery.push({ side: 'left', type: lt, offsetFactor: minOff + Math.random() * SCENERY_OFFSET_RANGE });
    }
    if (Math.random() < freq) {
      const rt = sc.right[Math.floor(Math.random() * sc.right.length)];
      const minOff = SCENERY_MIN_OFFSET[rt] ?? 1.8;
      segs[i].scenery.push({ side: 'right', type: rt, offsetFactor: minOff + Math.random() * SCENERY_OFFSET_RANGE });
    }
  }
}

// ── Build all 6 tracks ────────────────────────────────────────────────────────
export const TRACKS = TRACKS_RAW.map((raw, i) => {
  const palette = PALETTES[i];
  const segs = buildSegments(raw.sections, palette, raw.totalSegs);
  placeObstacles(segs, raw.obstacles);
  placeScenery(segs, i, raw.sceneryFreq);

  // Convert hardcoded [[x,y]] waypoints to [{x,y}] objects (already normalized 0-1)
  const minimapPath = raw.minimapPts.map(([x, y]) => ({ x, y }));

  return {
    name: raw.name,
    segments: segs,
    totalLength: segs.length * SEGMENT_LENGTH,
    maxSpeed: raw.maxSpeed,
    accel: raw.accel,
    fog: raw.fog,
    palette,
    drawDistance: Math.max(80, Math.round(150 - raw.fog * 250)),
    minimapPath,
  };
});
