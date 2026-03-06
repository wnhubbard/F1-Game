// N64-style arcade audio — Cruisin'-style music sequencer + enhanced SFX

let actx        = null;
let masterGain  = null;
let musicBus    = null;   // bass + lead + chords
let drumBus     = null;   // kick/snare/hihat
let sfxBus      = null;   // engine + crash + countdown
let muted       = false;

// Engine state
let engineNodes = null;

// Music state
let musicSchedulerId = null;
let musicPhase       = 0;
let nextNoteTime     = 0;
let activeTheme      = null;

// ── MIDI → Hz ─────────────────────────────────────────────────────────────────
function hz(midi) { return midi > 0 ? 440 * Math.pow(2, (midi - 69) / 12) : 0; }

// Note name → MIDI number (C4 = 60)
const N = {
  _:0,
  B1:35, C2:36, D2:38, E2:40, F2:41, G2:43, A2:45, Bb2:46, B2:47,
  C3:48, Cs3:49, D3:50, Eb3:51, E3:52, F3:53, Fs3:54, G3:55, Ab3:56, A3:57, Bb3:58, B3:59,
  C4:60, Cs4:61, D4:62, Eb4:63, E4:64, F4:65, Fs4:66, G4:67, Ab4:68, A4:69, Bb4:70, B4:71,
  C5:72, Cs5:73, D5:74, Eb5:75, E5:76, F5:77, Fs5:78, G5:79, Ab5:80, A5:81, Bb5:82, B5:83,
  C6:84,
};

// ── 3 Cruisin'-style arcade music themes ─────────────────────────────────────
// 32 steps = 2 bars at 16th-note resolution.
// drums: K=kick  S=snare  H=hihat  _=rest
const THEMES = [
  // ── Theme 0 "Monaco Rush" — D minor, 150 BPM (Monaco, Singapore)
  {
    bpm: 150,
    bass: [
      N.D3,N._,N.D3,N.F3, N.A3,N._,N.G3,N._, N.F3,N._,N.F3,N.A3, N.C4,N._,N.Bb3,N._,
      N.A3,N._,N.D3,N._, N.Bb2,N._,N.F3,N._, N.C3,N._,N.G3,N._, N.D3,N._,N._,N._,
    ],
    lead: [
      N.D5,N._,N.A4,N._, N.F4,N.G4,N.A4,N._, N.C5,N._,N.Bb4,N._, N.A4,N._,N._,N._,
      N.Bb4,N._,N.G4,N._, N.A4,N._,N.F4,N._, N.E4,N._,N.D4,N.A3, N.D4,N.E4,N.F4,N._,
    ],
    chord: [
      N.D4,N._,N.F4,N._, N._,N._,N.A4,N._, N.C4,N._,N.E4,N._, N._,N._,N.G4,N._,
      N.Bb3,N._,N.D4,N._, N._,N._,N.F4,N._, N.C4,N._,N.E4,N._, N._,N.D4,N._,N._,
    ],
    drums: [
      'K','_','H','_', 'S','_','H','H', 'K','_','H','_', 'S','H','H','_',
      'K','H','H','_', 'S','_','H','_', 'K','_','H','H', 'S','_','H','K',
    ],
  },

  // ── Theme 1 "Monza Blaze" — E minor, 165 BPM (Monza, Spa)
  {
    bpm: 165,
    bass: [
      N.E3,N._,N.E3,N.G3, N.B3,N._,N.A3,N._, N.A2,N._,N.A2,N.C3, N.E3,N._,N.D3,N._,
      N.G2,N._,N.G2,N.B2, N.D3,N._,N.C3,N._, N.B2,N._,N.Fs3,N._, N.E3,N._,N._,N._,
    ],
    lead: [
      N.E5,N._,N.B4,N._, N.G4,N.A4,N.B4,N._, N.Cs5,N._,N.A4,N._, N.B4,N._,N._,N._,
      N.C5,N._,N.G4,N._, N.A4,N._,N.Fs4,N._, N.G4,N._,N.E4,N.B3, N.E4,N.Fs4,N.G4,N._,
    ],
    chord: [
      N.E4,N._,N.G4,N._, N._,N._,N.B4,N._, N.A3,N._,N.C4,N._, N._,N._,N.E4,N._,
      N.G3,N._,N.B3,N._, N._,N._,N.D4,N._, N.B3,N._,N.Fs4,N._, N._,N.E4,N._,N._,
    ],
    drums: [
      'K','_','H','H', 'S','H','H','_', 'K','H','H','_', 'S','_','H','H',
      'K','_','H','_', 'S','H','H','H', 'K','H','H','K', 'S','_','H','_',
    ],
  },

  // ── Theme 2 "Silverstone Drive" — A minor, 156 BPM (Silverstone, Suzuka)
  {
    bpm: 156,
    bass: [
      N.A2,N._,N.A2,N.C3, N.E3,N._,N.D3,N._, N.F2,N._,N.F2,N.A2, N.C3,N._,N.Bb2,N._,
      N.G2,N._,N.G2,N.B2, N.D3,N._,N.C3,N._, N.E2,N._,N.B2,N._, N.A2,N._,N._,N._,
    ],
    lead: [
      N.A4,N._,N.E5,N._, N.C5,N.D5,N.E5,N._, N.G4,N._,N.F4,N._, N.E4,N._,N._,N._,
      N.F4,N._,N.C5,N._, N.Bb4,N._,N.A4,N._, N.G4,N._,N.E4,N.C4, N.E4,N.F4,N.G4,N._,
    ],
    chord: [
      N.A3,N._,N.C4,N._, N._,N._,N.E4,N._, N.F3,N._,N.A3,N._, N._,N._,N.C4,N._,
      N.G3,N._,N.B3,N._, N._,N._,N.D4,N._, N.E3,N._,N.B3,N._, N._,N.A3,N._,N._,
    ],
    drums: [
      'K','_','H','_', 'S','_','H','_', 'K','_','H','K', 'S','H','H','_',
      'K','H','H','_', 'S','_','H','H', 'K','_','H','_', 'S','K','H','H',
    ],
  },
];

// Per-track theme assignment
const TRACK_THEME = [0, 1, 2, 2, 1, 0];

// ── Init ──────────────────────────────────────────────────────────────────────
export function initAudio() {
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();

    masterGain = actx.createGain();
    masterGain.gain.value = 0.75;
    masterGain.connect(actx.destination);

    musicBus = actx.createGain();
    musicBus.gain.value = 0.50;
    musicBus.connect(masterGain);

    drumBus = actx.createGain();
    drumBus.gain.value = 0.55;
    drumBus.connect(masterGain);

    sfxBus = actx.createGain();
    sfxBus.gain.value = 0.90;
    sfxBus.connect(masterGain);
  } catch (e) {
    console.warn('Web Audio not available', e);
  }
}

export function toggleMute() {
  muted = !muted;
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.75;
  return muted;
}

// ── Engine sound (FM synthesis with filter sweep) ─────────────────────────────
export function startEngine() {
  if (!actx || engineNodes) return;
  actx.resume();

  // Two detuned sawtooths + harmonic square for engine character
  const osc1 = actx.createOscillator();
  osc1.type = 'sawtooth'; osc1.frequency.value = 60;

  const osc2 = actx.createOscillator();
  osc2.type = 'sawtooth'; osc2.frequency.value = 63;   // slightly detuned

  const osc3 = actx.createOscillator();
  osc3.type = 'square'; osc3.frequency.value = 180;    // 3rd harmonic whine

  // Low-pass filter that opens with RPM
  const filter = actx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 300;
  filter.Q.value = 2.5;

  // Distortion for crunch
  const dist = actx.createWaveShaper();
  dist.curve = _distCurve(90);

  const eGain = actx.createGain();
  eGain.gain.value = 0.10;

  osc1.connect(dist); osc2.connect(dist);
  dist.connect(filter);
  osc3.connect(filter);
  filter.connect(eGain);
  eGain.connect(sfxBus);

  osc1.start(); osc2.start(); osc3.start();
  engineNodes = { osc1, osc2, osc3, filter, eGain };
}

export function updateEngine(frac) {
  if (!engineNodes || !actx) return;
  const f = Math.max(0, Math.min(1, frac));
  const t = actx.currentTime;
  const freq = 55 + f * 330;
  engineNodes.osc1.frequency.setTargetAtTime(freq,        t, 0.07);
  engineNodes.osc2.frequency.setTargetAtTime(freq * 1.03, t, 0.07);
  engineNodes.osc3.frequency.setTargetAtTime(freq * 3.1,  t, 0.07);
  engineNodes.filter.frequency.setTargetAtTime(200 + f * 3500, t, 0.09);
  engineNodes.filter.Q.setValueAtTime(1.5 + f * 2.5, t);
  engineNodes.eGain.gain.setTargetAtTime(0.07 + f * 0.10, t, 0.05);
}

export function stopEngine() {
  if (!engineNodes) return;
  try { engineNodes.osc1.stop(); engineNodes.osc2.stop(); engineNodes.osc3.stop(); } catch (e) {}
  engineNodes = null;
}

// ── Music sequencer ───────────────────────────────────────────────────────────
export function startMusic(trackIdx) {
  stopMusic();
  if (!actx) return;
  actx.resume();
  activeTheme  = THEMES[TRACK_THEME[trackIdx] ?? 0];
  musicPhase   = 0;
  nextNoteTime = actx.currentTime + 0.15;

  musicSchedulerId = setInterval(() => {
    if (!actx || !activeTheme) return;
    const lookahead = 0.30;
    const steps = activeTheme.bass.length;
    const s16   = (60 / activeTheme.bpm) / 4;
    while (nextNoteTime < actx.currentTime + lookahead) {
      _scheduleStep(activeTheme, musicPhase % steps, nextNoteTime, s16);
      nextNoteTime += s16;
      musicPhase++;
    }
  }, 40);
}

export function stopMusic() {
  if (musicSchedulerId) { clearInterval(musicSchedulerId); musicSchedulerId = null; }
  activeTheme = null;
}

function _scheduleStep(theme, step, t, s16) {
  // Bass — sawtooth, filtered, punchy
  const b = theme.bass[step];
  if (b > 0) _tone(hz(b), 'sawtooth', t, s16 * 0.80, 0.16, musicBus, 900);

  // Lead — square wave, bright
  const l = theme.lead[step];
  if (l > 0) _tone(hz(l), 'square', t, s16 * 0.72, 0.09, musicBus, 0);

  // Chord — stacked triangle pads
  const c = theme.chord[step];
  if (c > 0) {
    _tone(hz(c),     'triangle', t, s16 * 1.9, 0.055, musicBus, 0);
    _tone(hz(c + 4), 'triangle', t, s16 * 1.9, 0.045, musicBus, 0);
    _tone(hz(c + 7), 'triangle', t, s16 * 1.9, 0.035, musicBus, 0);
  }

  // Drums
  const d = theme.drums[step];
  if (d === 'K') _kick(t);
  else if (d === 'S') _snare(t);
  else if (d === 'H') _hihat(t);
}

// Tone with ADSR envelope
function _tone(freq, type, t, dur, vol, dest, lpFreq) {
  if (!actx || freq === 0) return;
  const osc = actx.createOscillator();
  const g   = actx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.006);
  g.gain.setValueAtTime(vol * 0.72, t + dur * 0.2);
  g.gain.linearRampToValueAtTime(0, t + dur);
  if (lpFreq > 0) {
    const f = actx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = lpFreq; f.Q.value = 0.5;
    osc.connect(f); f.connect(g);
  } else {
    osc.connect(g);
  }
  g.connect(dest);
  osc.start(t); osc.stop(t + dur + 0.01);
}

function _kick(t) {
  if (!actx) return;
  const osc = actx.createOscillator();
  const g   = actx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(160, t);
  osc.frequency.exponentialRampToValueAtTime(35, t + 0.14);
  g.gain.setValueAtTime(0.75, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.20);
  osc.connect(g); g.connect(drumBus);
  osc.start(t); osc.stop(t + 0.22);
}

function _snare(t) {
  if (!actx) return;
  const n   = Math.floor(actx.sampleRate * 0.13);
  const buf = actx.createBuffer(1, n, actx.sampleRate);
  const d   = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.4);
  const src = actx.createBufferSource();
  src.buffer = buf;
  const hp = actx.createBiquadFilter();
  hp.type = 'highpass'; hp.frequency.value = 1800;
  const g = actx.createGain(); g.gain.value = 0.48;
  src.connect(hp); hp.connect(g); g.connect(drumBus); src.start(t);

  // Body tone
  const o = actx.createOscillator();
  const og = actx.createGain();
  o.type = 'triangle'; o.frequency.value = 190;
  og.gain.setValueAtTime(0.18, t);
  og.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
  o.connect(og); og.connect(drumBus); o.start(t); o.stop(t + 0.08);
}

function _hihat(t) {
  if (!actx) return;
  const n   = Math.floor(actx.sampleRate * 0.035);
  const buf = actx.createBuffer(1, n, actx.sampleRate);
  const d   = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = actx.createBufferSource();
  src.buffer = buf;
  const hp = actx.createBiquadFilter();
  hp.type = 'highpass'; hp.frequency.value = 8000;
  const g = actx.createGain(); g.gain.value = 0.22;
  src.connect(hp); hp.connect(g); g.connect(drumBus); src.start(t);
}

// ── One-shot SFX ──────────────────────────────────────────────────────────────
export function playCountdownBeep(n) {
  if (!actx) return;
  actx.resume();
  const t = actx.currentTime;
  if (n > 0) {
    _tone(660,  'square', t,        0.14, 0.40, sfxBus, 0);
  } else {
    // GO! — two-note stab
    _tone(880,  'square', t,        0.20, 0.45, sfxBus, 0);
    _tone(1320, 'square', t + 0.07, 0.18, 0.35, sfxBus, 0);
  }
}

export function playCrash() {
  if (!actx) return;
  actx.resume();
  const t = actx.currentTime;
  // White noise crunch
  const n   = Math.floor(actx.sampleRate * 0.45);
  const buf = actx.createBuffer(1, n, actx.sampleRate);
  const d   = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.1);
  const src = actx.createBufferSource();
  src.buffer = buf;
  const g = actx.createGain(); g.gain.value = 0.55;
  src.connect(g); g.connect(sfxBus); src.start(t);
  // Low boom
  const o = actx.createOscillator();
  const og = actx.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(95, t);
  o.frequency.exponentialRampToValueAtTime(28, t + 0.35);
  og.gain.setValueAtTime(0.45, t);
  og.gain.exponentialRampToValueAtTime(0.001, t + 0.40);
  o.connect(og); og.connect(sfxBus); o.start(t); o.stop(t + 0.42);
}

export function playFinish() {
  if (!actx) return;
  actx.resume();
  stopMusic();
  const t = actx.currentTime;
  // Ascending fanfare arpeggio
  [[440,0],[554,0.12],[659,0.24],[880,0.36],[880,0.55],[1047,0.68],[1319,0.82]].forEach(([f,d]) => {
    _tone(f,       'square',   t + d, 0.19, 0.38, sfxBus, 0);
    _tone(f * 0.5, 'triangle', t + d, 0.24, 0.22, sfxBus, 0);
  });
}

function _distCurve(amount) {
  const n = 256, c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    c[i] = ((Math.PI + amount) * x) / (Math.PI + amount * Math.abs(x));
  }
  return c;
}
