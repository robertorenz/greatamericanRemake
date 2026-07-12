/* ============================================================
   The Great American Cross-Country Road Race — remake
   Engine: pseudo-3D road, procedural sprites, race state
   ============================================================ */

'use strict';

/* ---------------------------------------------------------- *
 * Constants
 * ---------------------------------------------------------- */
const SEG_LEN        = 200;            // world units per road segment
const SEG_PER_MILE   = 30;             // 1 mile = 30 segments = 6000 units
const UNITS_PER_MILE = SEG_LEN * SEG_PER_MILE;
const ROAD_WIDTH     = 2100;           // half-width of road in world units
const LANES          = 3;
const CAM_HEIGHT     = 1050;
const FOV_DEG        = 100;
const CAM_DEPTH      = 1 / Math.tan((FOV_DEG / 2) * Math.PI / 180);
const PLAYER_Z       = CAM_HEIGHT * CAM_DEPTH;
const DRAW_DIST      = 280;            // segments drawn (clear day)
const RUMBLE_LEN     = 3;              // segments per rumble stripe

const MAX_HI     = 19900;              // reference top speed (fastest car), for physics scaling
const COAST      = -1700;
const BRAKE      = -11000;
const OFFROAD_MAX = 5200;
const REVERSE_MAX = 2200;              // ~22 mph backing up

const CLOCK_SCALE  = 60;               // arcade: 1 real second = 1 game minute
/* Real-route mode: time runs 5× real speed. The engine's speed unit is
   fixed (mph = units/100), so miles must get longer as the clock slows:
   unitsPerMile = 360000 / clockScale keeps the speedo honest in both modes
   (arcade: 360000/60 = 6000 = UNITS_PER_MILE). */
const REAL_CLOCK_SCALE = 5;
const REAL_CURVE_GAIN  = 0.075;        // engine curve per (degree of heading change / mile)
const REAL_ELEV_UNITS  = 14;           // world Y units per foot of real elevation
const SPEED_LIMIT  = 55;               // posted
const BUST_MPH     = 68;               // radar tolerance
const TICKET_MIN   = 45;               // game-minutes lost per ticket
const PITSTOP_MIN  = 15;               // game-minutes per city stop
const TANK_MILES_BASE = 0.16;          // gal-ish burn per mile, see burnRate()

const mphOf = s => s / 100;

/* ---------------------------------------------------------- *
 * Small helpers
 * ---------------------------------------------------------- */
const clamp   = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp    = (a, b, t) => a + (b - a) * t;
const rand    = (lo, hi) => lo + Math.random() * (hi - lo);
const randInt = (lo, hi) => Math.floor(rand(lo, hi + 1));
const pick    = arr => arr[Math.floor(Math.random() * arr.length)];
const easeIn    = (a, b, p) => a + (b - a) * p * p;
const easeInOut = (a, b, p) => a + (b - a) * (-Math.cos(p * Math.PI) / 2 + 0.5);

function hexLerp(c1, c2, t) {
  const p = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const [r1, g1, b1] = p(c1), [r2, g2, b2] = p(c2);
  return `rgb(${Math.round(lerp(r1, r2, t))},${Math.round(lerp(g1, g2, t))},${Math.round(lerp(b1, b2, t))})`;
}

function fmtClock(gameSec) {
  const s = ((gameSec % 86400) + 86400) % 86400;
  let h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12; if (h === 0) h = 12;
  return `${h}:${String(m).padStart(2, '0')} ${ap}`;
}
function fmtDuration(gameSec) {
  const h = Math.floor(gameSec / 3600), m = Math.floor((gameSec % 3600) / 60);
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

/* ---------------------------------------------------------- *
 * Records (localStorage)
 * ---------------------------------------------------------- */
function loadRecords() {
  try { return JSON.parse(localStorage.getItem('gacrr.records') || '{}'); }
  catch (e) { return {}; }
}
function recordFor(race) {
  const r = loadRecords();
  return r[race.id] != null ? r[race.id] : race.par;
}
function saveRecord(raceId, hours) {
  const r = loadRecords();
  r[raceId] = hours;
  localStorage.setItem('gacrr.records', JSON.stringify(r));
}

/* ---------------------------------------------------------- *
 * Audio — tiny WebAudio synth (engine, radar, siren, crash)
 * ---------------------------------------------------------- */
const AudioSys = {
  ctx: null, muted: false,
  engineOsc: null, engineOsc2: null, engineGain: null,
  sirenOsc: null, sirenGain: null, sirenTimer: 0,
  lastBeep: 0,

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch (e) { return; }
    const c = this.ctx;
    this.engineGain = c.createGain(); this.engineGain.gain.value = 0;
    const filt = c.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 700;
    this.engineOsc = c.createOscillator(); this.engineOsc.type = 'sawtooth'; this.engineOsc.frequency.value = 50;
    this.engineOsc2 = c.createOscillator(); this.engineOsc2.type = 'square'; this.engineOsc2.frequency.value = 25;
    const g2 = c.createGain(); g2.gain.value = 0.4;
    this.engineOsc.connect(filt); this.engineOsc2.connect(g2); g2.connect(filt);
    filt.connect(this.engineGain); this.engineGain.connect(c.destination);
    this.engineOsc.start(); this.engineOsc2.start();
  },
  engine(on, speedFrac) {
    if (!this.ctx) return;
    const target = (on && !this.muted) ? 0.035 : 0;
    this.engineGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    if (on) {
      const f = 45 + speedFrac * 130;
      this.engineOsc.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.05);
      this.engineOsc2.frequency.setTargetAtTime(f / 2, this.ctx.currentTime, 0.05);
    }
  },
  beep(freq = 1450, dur = 0.06, vol = 0.06) {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur);
  },
  crash(vol) {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, len = 0.4, buf = c.createBuffer(1, c.sampleRate * len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = c.createBufferSource(); src.buffer = buf;
    const g = c.createGain(); g.gain.value = vol || 0.22;
    src.connect(g); g.connect(c.destination); src.start();
  },
  siren(on, dt) {
    if (!this.ctx) return;
    if (on && !this.sirenOsc && !this.muted) {
      this.sirenOsc = this.ctx.createOscillator(); this.sirenOsc.type = 'triangle';
      this.sirenGain = this.ctx.createGain(); this.sirenGain.gain.value = 0.05;
      this.sirenOsc.connect(this.sirenGain); this.sirenGain.connect(this.ctx.destination);
      this.sirenOsc.start();
    }
    if (this.sirenOsc) {
      if (!on) { try { this.sirenOsc.stop(); } catch (e) {} this.sirenOsc = null; return; }
      this.sirenTimer += dt;
      this.sirenOsc.frequency.value = (Math.floor(this.sirenTimer * 2.4) % 2) ? 880 : 640;
    }
  },
};

/* ---------------------------------------------------------- *
 * Procedural sprites — chunky retro pixel art on offscreen canvases
 * Each: { c: canvas, worldW: world-unit width }
 * ---------------------------------------------------------- */
const SPR = {};

function mkCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
/* High-density canvas: same logical coordinates, s× the pixels.
   The renderer sizes sprites by aspect ratio, so world size is unchanged —
   the art just stays crisp when you drive right up to it. */
function mkCanvasHD(w, h, s = 2.5) {
  const c = mkCanvas(Math.round(w * s), Math.round(h * s));
  c.getContext('2d').scale(s, s);
  return c;
}
function px(ctx, x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }
function vgrad(g, y0, y1, c0, c1) {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, c0); gr.addColorStop(1, c1);
  return gr;
}

function shadeHex(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(Math.round(((n >> 16) & 255) * f), 0, 255);
  const gr = clamp(Math.round(((n >> 8) & 255) * f), 0, 255);
  const b = clamp(Math.round((n & 255) * f), 0, 255);
  return `rgb(${r},${gr},${b})`;
}

/* Parametric rear-view vehicle painter for the player's garage */
function drawVehicle(shape, hex) {
  const c = mkCanvas(128, 104), g = c.getContext('2d');
  const dark = shadeHex(hex, 0.62), darker = shadeHex(hex, 0.42);
  const glass = '#26303c', chrome = '#b8bcc2', rubber = '#15161a', hub = '#3a3d44';
  const W = 128;
  const wheels = (y, h, inset, hubCol) => {
    px(g, inset, y, 26, h, rubber); px(g, W - inset - 26, y, 26, h, rubber);
    px(g, inset + 4, y + 4, 18, Math.max(6, h - 16), hubCol || hub);
    px(g, W - inset - 22, y + 4, 18, Math.max(6, h - 16), hubCol || hub);
  };
  const tails = (y, w, h) => { px(g, 10, y, w, h, '#d83a28'); px(g, W - 10 - w, y, w, h, '#d83a28'); };
  const plate = y => px(g, 46, y, 36, 7, '#9aa0a8');
  px(g, 8, 92, 112, 10, 'rgba(0,0,0,0.35)');                       // shadow
  let worldW = 700;

  switch (shape) {
    case 'coupe':      // low, wide, full-width light strip
      wheels(68, 24, 8);
      px(g, 12, 40, 104, 12, hex);
      px(g, 6, 48, 116, 26, hex);
      px(g, 24, 26, 80, 18, dark); px(g, 30, 30, 68, 12, glass);
      px(g, 6, 68, 116, 8, darker);
      px(g, 10, 54, 108, 6, '#d83a28');
      px(g, 20, 62, 14, 4, darker); px(g, 94, 62, 14, 4, darker);
      plate(78); worldW = 720; break;

    case 'muscle':     // spoiler, dual exhaust
      wheels(66, 28, 6);
      px(g, 12, 12, 104, 6, darker);                               // spoiler blade
      px(g, 20, 18, 6, 10, darker); px(g, 102, 18, 6, 10, darker);
      px(g, 30, 20, 68, 18, dark); px(g, 36, 24, 56, 12, glass);
      px(g, 8, 42, 112, 32, hex);
      px(g, 8, 68, 112, 10, darker);
      tails(50, 16, 8); plate(76);
      px(g, 28, 84, 12, 6, chrome); px(g, 88, 84, 12, 6, chrome);
      worldW = 730; break;

    case 'targa':      // open top, silver hoop, headrests
      wheels(68, 24, 8);
      px(g, 24, 24, 80, 8, chrome);                                // rollbar
      px(g, 28, 32, 72, 12, '#1c2026');                            // cockpit
      px(g, 38, 27, 14, 11, '#33383f'); px(g, 76, 27, 14, 11, '#33383f');
      px(g, 12, 42, 104, 10, hex);
      px(g, 6, 50, 116, 24, hex);
      px(g, 6, 66, 116, 8, darker);
      tails(54, 14, 7); plate(78); worldW = 700; break;

    case 'sedan':
      wheels(66, 26, 10);
      px(g, 20, 18, 88, 20, dark); px(g, 26, 22, 76, 14, glass);
      px(g, 14, 34, 100, 12, hex);
      px(g, 8, 42, 112, 34, hex);
      px(g, 8, 68, 112, 10, darker);
      tails(52, 14, 8); plate(76); worldW = 700; break;

    case 'intercep':   // unmarked cruiser: steel wheels, antenna, spotlight
      wheels(66, 26, 10, chrome);
      px(g, 100, 4, 3, 26, '#1a1c20');                             // whip antenna
      px(g, 20, 18, 88, 20, dark); px(g, 26, 22, 76, 14, glass);
      px(g, 14, 30, 10, 8, '#1a1c20');                             // spotlight
      px(g, 14, 34, 100, 12, hex);
      px(g, 8, 42, 112, 34, hex);
      px(g, 8, 68, 112, 10, darker);
      tails(52, 14, 8); plate(76); worldW = 700; break;

    case 'brougham':   // land yacht: vinyl roof, chrome bumper
      wheels(68, 26, 4);
      px(g, 14, 16, 100, 24, '#4a443c');                           // vinyl roof
      px(g, 22, 22, 84, 15, glass);
      px(g, 10, 38, 108, 8, hex);
      px(g, 4, 44, 120, 32, hex);
      px(g, 4, 70, 120, 10, chrome);                               // chrome bumper
      tails(52, 18, 8); plate(80); worldW = 770; break;

    case 'wagon':      // long roof, rails, tall glass
      wheels(66, 26, 10);
      px(g, 20, 10, 88, 4, '#8a8f96');                             // roof rails
      px(g, 16, 14, 96, 28, dark); px(g, 22, 18, 84, 22, glass);
      px(g, 8, 40, 112, 36, hex);
      px(g, 8, 68, 112, 10, darker);
      tails(46, 10, 14); plate(78); worldW = 720; break;

    case 'pickup':     // high clearance, tailgate
      wheels(60, 32, 8);
      px(g, 30, 12, 68, 24, hex);                                  // cab
      px(g, 38, 16, 52, 14, glass);
      px(g, 8, 36, 112, 34, hex);                                  // tailgate
      px(g, 16, 48, 96, 9, dark);                                  // body stripe
      px(g, 8, 62, 112, 8, darker);
      tails(40, 10, 10); plate(74); worldW = 740; break;

    case 'van':        // tall box, high windows, ladder
      wheels(66, 26, 8);
      px(g, 10, 8, 108, 64, hex);
      px(g, 10, 8, 108, 8, dark);                                  // roof cap
      px(g, 22, 20, 34, 16, glass); px(g, 72, 20, 34, 16, glass);
      px(g, 63, 20, 2, 48, dark);                                  // door seam
      px(g, 14, 24, 4, 44, '#9aa0a8');                             // ladder
      px(g, 12, 30, 8, 3, '#9aa0a8'); px(g, 12, 42, 8, 3, '#9aa0a8'); px(g, 12, 54, 8, 3, '#9aa0a8');
      px(g, 10, 64, 108, 8, darker);
      tails(50, 10, 12); plate(76); worldW = 760; break;

    case 'hatch':      // small and narrow
    default:
      wheels(66, 24, 16);
      px(g, 28, 18, 72, 24, dark); px(g, 34, 22, 60, 18, glass);
      px(g, 22, 40, 84, 8, hex);
      px(g, 18, 46, 92, 30, hex);
      px(g, 18, 68, 92, 8, darker);
      tails(48, 10, 9); plate(76); worldW = 620; break;
  }
  return { c, worldW };
}

function drawCarBack(body, dark, glassCol, isCop) {
  const c = mkCanvas(128, 92), g = c.getContext('2d');
  px(g, 8, 78, 112, 10, 'rgba(0,0,0,0.35)');                 // shadow
  px(g, 10, 58, 26, 26, '#15161a'); px(g, 92, 58, 26, 26, '#15161a'); // wheels
  px(g, 14, 62, 18, 8, '#3a3d44'); px(g, 96, 62, 18, 8, '#3a3d44');
  px(g, 8, 34, 112, 34, body);                               // body
  px(g, 14, 26, 100, 12, body);
  px(g, 20, 10, 88, 20, dark);                               // cabin
  px(g, 26, 14, 76, 14, glassCol);                           // rear glass
  px(g, 8, 60, 112, 10, dark);                               // lower skirt
  px(g, 10, 46, 14, 8, '#c22e22'); px(g, 104, 46, 14, 8, '#c22e22'); // taillights
  px(g, 30, 48, 68, 5, dark);
  px(g, 46, 66, 36, 6, '#9aa0a8');                           // bumper plate
  if (isCop) {
    px(g, 30, 2, 68, 10, '#1a1c22');
    px(g, 34, 3, 26, 8, '#d23b2f');
    px(g, 68, 3, 26, 8, '#2b5d8f');
    px(g, 20, 30, 88, 8, '#f2f0e8');
  }
  return { c, worldW: 700 };
}

function drawSemi() {
  const c = mkCanvas(120, 150), g = c.getContext('2d');
  px(g, 6, 138, 108, 10, 'rgba(0,0,0,0.35)');
  px(g, 10, 118, 24, 26, '#15161a'); px(g, 86, 118, 24, 26, '#15161a');
  px(g, 6, 8, 108, 118, '#b9beb9');
  px(g, 6, 8, 108, 10, '#8f948f');
  px(g, 14, 22, 92, 92, '#a8ada8');
  g.strokeStyle = '#7c817c'; g.lineWidth = 3;
  g.strokeRect(14, 22, 92, 92);
  g.beginPath(); g.moveTo(60, 22); g.lineTo(60, 114); g.stroke();
  px(g, 6, 126, 108, 8, '#43464b');
  px(g, 8, 128, 12, 5, '#c22e22'); px(g, 100, 128, 12, 5, '#c22e22');
  const f = g; f.fillStyle = '#5c6160'; f.font = 'bold 16px sans-serif';
  return { c, worldW: 950 };
}

function drawPine() {
  const c = mkCanvas(96, 160), g = c.getContext('2d');
  px(g, 42, 128, 12, 32, '#5b432c');
  g.fillStyle = '#2e5934';
  for (let i = 0; i < 4; i++) {
    const y = 8 + i * 32, half = 16 + i * 9;
    g.beginPath(); g.moveTo(48, y); g.lineTo(48 - half, y + 42); g.lineTo(48 + half, y + 42); g.fill();
  }
  return { c, worldW: 850 };
}
function drawTree() {
  const c = mkCanvas(120, 140), g = c.getContext('2d');
  px(g, 52, 100, 16, 40, '#5b432c');
  g.fillStyle = '#3f6b35';
  g.beginPath(); g.arc(60, 62, 46, 0, 7); g.fill();
  g.fillStyle = '#4a7a3e';
  g.beginPath(); g.arc(42, 50, 28, 0, 7); g.fill();
  g.beginPath(); g.arc(80, 44, 24, 0, 7); g.fill();
  return { c, worldW: 1000 };
}
function drawPalm() {
  const c = mkCanvas(120, 160), g = c.getContext('2d');
  g.strokeStyle = '#7a5c38'; g.lineWidth = 10;
  g.beginPath(); g.moveTo(70, 158); g.quadraticCurveTo(58, 90, 66, 40); g.stroke();
  g.strokeStyle = '#3c7a40'; g.lineWidth = 8; g.lineCap = 'round';
  for (const a of [-2.6, -2.1, -1.4, -0.7, -0.2, 0.4]) {
    g.beginPath(); g.moveTo(66, 40);
    g.quadraticCurveTo(66 + Math.cos(a) * 34, 40 + Math.sin(a) * 22, 66 + Math.cos(a) * 52, 40 + Math.sin(a) * 40 + 14);
    g.stroke();
  }
  return { c, worldW: 900 };
}
function drawCactus() {
  const c = mkCanvas(90, 140), g = c.getContext('2d');
  g.fillStyle = '#4c7a3c';
  px(g, 38, 20, 16, 120, '#4c7a3c');
  px(g, 14, 50, 12, 40, '#4c7a3c'); px(g, 14, 50, 26, 12, '#4c7a3c');
  px(g, 64, 34, 12, 44, '#4c7a3c'); px(g, 52, 34, 24, 12, '#4c7a3c');
  return { c, worldW: 620 };
}
function drawDeadTree() {
  const c = mkCanvas(100, 120), g = c.getContext('2d');
  g.strokeStyle = '#6e5a40'; g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(50, 120); g.lineTo(50, 40); g.stroke();
  g.lineWidth = 5;
  g.beginPath(); g.moveTo(50, 70); g.lineTo(22, 34); g.stroke();
  g.beginPath(); g.moveTo(50, 55); g.lineTo(80, 22); g.stroke();
  return { c, worldW: 700 };
}
function drawMesa() {
  const c = mkCanvas(260, 120), g = c.getContext('2d');
  g.fillStyle = '#96603a';
  g.beginPath(); g.moveTo(0, 120); g.lineTo(30, 30); g.lineTo(70, 22); g.lineTo(90, 30);
  g.lineTo(170, 30); g.lineTo(200, 24); g.lineTo(232, 34); g.lineTo(260, 120); g.fill();
  px(g, 30, 44, 202, 8, '#7c4c2c');
  px(g, 40, 66, 190, 6, '#7c4c2c');
  return { c, worldW: 4200 };
}
function drawBoulder() {
  const c = mkCanvas(110, 70), g = c.getContext('2d');
  g.fillStyle = '#8b8d88';
  g.beginPath(); g.moveTo(6, 70); g.quadraticCurveTo(10, 14, 55, 10);
  g.quadraticCurveTo(100, 12, 104, 70); g.fill();
  px(g, 30, 34, 40, 8, '#75776f');
  return { c, worldW: 800 };
}
function drawBarn() {
  const c = mkCanvas(180, 130), g = c.getContext('2d');
  px(g, 20, 54, 140, 76, '#9e3a2c');
  g.fillStyle = '#7c2c22';
  g.beginPath(); g.moveTo(10, 58); g.lineTo(90, 8); g.lineTo(170, 58); g.fill();
  px(g, 74, 84, 32, 46, '#5e2018');
  g.strokeStyle = '#f0e8d4'; g.lineWidth = 4;
  g.strokeRect(74, 84, 32, 46);
  g.beginPath(); g.moveTo(74, 84); g.lineTo(106, 130); g.moveTo(106, 84); g.lineTo(74, 130); g.stroke();
  return { c, worldW: 1900 };
}
function drawSilo() {
  const c = mkCanvas(80, 170), g = c.getContext('2d');
  px(g, 18, 34, 44, 136, '#b8bcc0');
  g.fillStyle = '#8f9498';
  g.beginPath(); g.arc(40, 36, 22, Math.PI, 0); g.fill();
  for (let y = 54; y < 165; y += 22) px(g, 18, y, 44, 4, '#9a9ea2');
  return { c, worldW: 800 };
}
function drawShack() {
  const c = mkCanvas(160, 100), g = c.getContext('2d');
  px(g, 16, 40, 128, 60, '#8a7a5c');
  g.fillStyle = '#6e6046';
  g.beginPath(); g.moveTo(6, 44); g.lineTo(80, 10); g.lineTo(154, 44); g.fill();
  px(g, 66, 62, 28, 38, '#4c4232');
  px(g, 110, 56, 20, 20, '#3c465c');
  return { c, worldW: 1500 };
}
function drawBillboard(text) {
  const c = mkCanvas(240, 150), g = c.getContext('2d');
  px(g, 40, 96, 12, 54, '#6b5a40'); px(g, 188, 96, 12, 54, '#6b5a40');
  px(g, 12, 10, 216, 92, '#efe6cf');
  g.strokeStyle = '#4a4436'; g.lineWidth = 6; g.strokeRect(12, 10, 216, 92);
  g.fillStyle = '#37342c';
  g.font = 'bold 30px "Arial Narrow", Impact, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const words = text.split(' ');
  if (g.measureText(text).width < 196 || words.length === 1) {
    g.fillText(text, 120, 56, 196);
  } else {
    const mid = Math.ceil(words.length / 2);
    g.fillText(words.slice(0, mid).join(' '), 120, 40, 196);
    g.fillText(words.slice(mid).join(' '), 120, 74, 196);
  }
  return { c, worldW: 1700 };
}
function drawLimitSign() {
  const c = mkCanvas(90, 170), g = c.getContext('2d');
  px(g, 40, 92, 10, 78, '#8a8f96');
  px(g, 14, 6, 62, 88, '#f2f0e8');
  g.strokeStyle = '#26282c'; g.lineWidth = 4; g.strokeRect(16, 8, 58, 84);
  g.fillStyle = '#26282c'; g.textAlign = 'center';
  g.font = 'bold 15px Arial'; g.fillText('SPEED', 45, 28); g.fillText('LIMIT', 45, 45);
  g.font = 'bold 32px Arial'; g.fillText(String(SPEED_LIMIT), 45, 82);
  return { c, worldW: 520 };
}
function drawPoleSign(text, color) {
  const c = mkCanvas(110, 190), g = c.getContext('2d');
  px(g, 50, 70, 12, 120, '#8a8f96');
  g.fillStyle = color;
  g.beginPath(); g.arc(56, 42, 40, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center';
  g.font = 'bold 28px Impact, sans-serif'; g.fillText(text, 56, 52);
  return { c, worldW: 700 };
}

/* Flat, squat road-surface hazards */
function drawPothole() {
  const c = mkCanvas(140, 26), g = c.getContext('2d');
  g.fillStyle = '#7c7c74';
  g.beginPath(); g.ellipse(70, 12, 66, 11, 0, 0, 7); g.fill();
  g.fillStyle = '#1a1a1e';
  g.beginPath(); g.ellipse(70, 13, 58, 8, 0, 0, 7); g.fill();
  return { c, worldW: 430 };
}
function drawGarbage() {
  const c = mkCanvas(110, 62), g = c.getContext('2d');
  px(g, 4, 52, 102, 8, 'rgba(0,0,0,0.3)');
  g.fillStyle = '#2c2c30';                              // tire
  g.beginPath(); g.arc(30, 40, 20, 0, 7); g.fill();
  g.fillStyle = '#141418';
  g.beginPath(); g.arc(30, 40, 9, 0, 7); g.fill();
  px(g, 54, 26, 34, 32, '#8a6a42');                     // crate
  px(g, 54, 26, 34, 7, '#6e5434');
  g.fillStyle = '#9aa0a4';                              // trash bag
  g.beginPath(); g.arc(98, 46, 13, 0, 7); g.fill();
  return { c, worldW: 400 };
}

function drawShop() {
  const c = mkCanvas(300, 170), g = c.getContext('2d');
  px(g, 20, 26, 260, 130, '#8f949c');                   // building
  px(g, 20, 26, 260, 18, '#5c626c');                    // fascia
  px(g, 44, 62, 120, 94, '#3c4048');                    // garage door
  for (let y = 70; y < 150; y += 16) px(g, 44, y, 120, 4, '#4c525c');
  px(g, 190, 76, 44, 80, '#4c5668');                    // office door/window
  px(g, 244, 76, 24, 28, '#4c5668');
  px(g, 252, 130, 18, 26, '#8a4a2c'); px(g, 268, 136, 12, 20, '#5c6a3c'); // oil drums
  px(g, 6, 156, 288, 10, 'rgba(0,0,0,0.25)');
  g.fillStyle = '#f2f0e8'; g.font = 'bold 22px Impact, sans-serif'; g.textAlign = 'center';
  g.fillText('MECHANIC', 150, 42);
  return { c, worldW: 3000 };
}
/* Interstate-style blue services sign with a fuel-pump or wrench glyph */
function drawServiceSign(main, sub, glyph) {
  const c = mkCanvas(240, 200), g = c.getContext('2d');
  px(g, 46, 120, 12, 80, '#8a8f96'); px(g, 182, 120, 12, 80, '#8a8f96');
  px(g, 8, 8, 224, 116, '#2b5d8f');
  g.strokeStyle = '#f2f0e8'; g.lineWidth = 5; g.strokeRect(12, 12, 216, 108);
  if (glyph === 'wrench') {
    g.save(); g.translate(44, 58); g.rotate(-0.72);
    px(g, -6, -22, 12, 46, '#f2f0e8');                 // handle
    g.fillStyle = '#f2f0e8';
    g.beginPath(); g.arc(0, -26, 13, 0, 7); g.fill();  // head
    g.fillStyle = '#2b5d8f';
    px(g, -5, -40, 10, 16, '#2b5d8f');                 // jaw notch
    g.restore();
  } else {
    px(g, 28, 34, 30, 44, '#f2f0e8');                  // pump body
    px(g, 33, 40, 20, 14, '#2b5d8f');                  // pump window
    px(g, 58, 44, 4, 4, '#f2f0e8'); px(g, 60, 44, 4, 26, '#f2f0e8');  // hose
  }
  g.fillStyle = '#f2f0e8'; g.textAlign = 'left';
  g.font = 'bold 30px Impact, "Arial Narrow", sans-serif';
  g.fillText(main, 74, 62, 150);
  g.font = 'bold 22px "Arial Narrow", Arial, sans-serif';
  g.fillText(sub, 28, 106, 192);
  return { c, worldW: 1750 };
}

/* Green EXIT panel with directional arrow, at the mouth of the ramp */
function drawExitSign(dir) {
  const c = mkCanvas(150, 190), g = c.getContext('2d');
  px(g, 68, 92, 12, 98, '#8a8f96');
  px(g, 8, 8, 134, 84, '#12633f');
  g.strokeStyle = '#f2f0e8'; g.lineWidth = 4; g.strokeRect(11, 11, 128, 78);
  g.fillStyle = '#f2f0e8'; g.textAlign = 'center';
  g.font = 'bold 32px Impact, sans-serif'; g.fillText('EXIT', 75, 46);
  g.save();
  if (dir < 0) { g.translate(150, 0); g.scale(-1, 1); }
  g.beginPath(); g.moveTo(45, 68); g.lineTo(90, 68); g.lineTo(90, 58); g.lineTo(114, 73);
  g.lineTo(90, 88); g.lineTo(90, 78); g.lineTo(45, 78); g.closePath(); g.fill();
  g.restore();
  return { c, worldW: 900 };
}

/* Green interstate mileage sign: rows of [placeName, miles] */
function drawDistanceSign(rows) {
  const rowH = 40, panelH = 22 + rows.length * rowH;
  const c = mkCanvas(340, panelH + 84), g = c.getContext('2d');
  px(g, 58, panelH, 12, 84, '#8a8f96'); px(g, 270, panelH, 12, 84, '#8a8f96');
  px(g, 8, 8, 324, panelH, '#12633f');
  g.strokeStyle = '#f2f0e8'; g.lineWidth = 5; g.strokeRect(12, 12, 316, panelH - 8);
  g.fillStyle = '#f2f0e8';
  g.font = 'bold 28px "Arial Narrow", Arial, sans-serif';
  rows.forEach(([name, mi], i) => {
    const y = 46 + i * rowH;
    g.textAlign = 'left'; g.fillText(name.toUpperCase(), 26, y, 236);
    g.textAlign = 'right'; g.fillText(String(Math.max(1, Math.round(mi))), 314, y);
  });
  return { c, worldW: 2100 };
}

/* Real numbered exit sign: EXIT tab + destination, advance ("1 MILE") or arrow */
function drawRealExitSign(ref, dest, bottom) {
  const c = mkCanvas(320, 252), g = c.getContext('2d');
  px(g, 58, 168, 11, 84, '#8a8f96'); px(g, 251, 168, 11, 84, '#8a8f96');
  if (ref) {                                        // exit-number tab, top right
    px(g, 176, 0, 136, 36, '#12633f');
    g.strokeStyle = '#f2f0e8'; g.lineWidth = 3; g.strokeRect(179, 3, 130, 30);
    g.fillStyle = '#f2f0e8'; g.font = 'bold 21px "Arial Narrow", Arial'; g.textAlign = 'center';
    g.fillText('EXIT ' + ref, 244, 26);
  }
  px(g, 8, 38, 304, 130, '#12633f');
  g.strokeStyle = '#f2f0e8'; g.lineWidth = 4; g.strokeRect(12, 42, 296, 122);
  g.fillStyle = '#f2f0e8'; g.textAlign = 'center';
  g.font = 'bold 26px "Arial Narrow", Arial';
  const label = dest || (ref ? 'EXIT ' + ref : 'EXIT');
  g.fillText(label.toUpperCase(), 160, dest ? 84 : 96, 276);
  if (bottom === 'arrow') {
    g.beginPath(); g.moveTo(120, 130); g.lineTo(178, 130); g.lineTo(178, 118);
    g.lineTo(210, 138); g.lineTo(178, 158); g.lineTo(178, 146); g.lineTo(120, 146);
    g.closePath(); g.fill();
  } else {
    g.font = 'bold 24px "Arial Narrow", Arial';
    g.fillText(bottom, 160, 144, 276);
  }
  return { c, worldW: 1900 };
}

/* River / water crossing name sign */
function drawRiverSign(name) {
  const c = mkCanvasHD(340, 150, 2), g = c.getContext('2d');
  px(g, 62, 74, 10, 76, '#8a8f96'); px(g, 268, 74, 10, 76, '#8a8f96');
  px(g, 8, 8, 324, 66, '#12633f');
  g.strokeStyle = '#f2f0e8'; g.lineWidth = 4; g.strokeRect(12, 12, 316, 58);
  g.fillStyle = '#f2f0e8'; g.textAlign = 'center';
  g.font = 'bold 26px "Arial Narrow", Arial';
  g.fillText(name.toUpperCase(), 170, 50, 296);
  return { c, worldW: 1600 };
}

/* Concrete overpass carrying a side road across the interstate.
   Center-bottom is transparent — the player drives through the gap. */
function drawOverpass() {
  const c = mkCanvasHD(760, 260, 2), g = c.getContext('2d');
  px(g, 0, 6, 760, 14, '#7d7970');                    // guardrail band
  for (let x = 6; x < 760; x += 26) px(g, x, 2, 4, 18, '#8d897e');
  px(g, 0, 20, 760, 34, '#a09a8b');                   // deck
  px(g, 0, 54, 760, 10, '#6e6a60');                   // deck shadow edge
  const pier = (x) => {
    px(g, x, 64, 40, 196, '#948f82');
    px(g, x, 64, 8, 196, '#7d7970');                  // shading
    px(g, x - 8, 64, 56, 12, '#847f73');              // cap
  };
  pier(216); pier(504);
  return { c, worldW: 16500 };
}

/* Small-town water tower with the town's name on the tank */
function drawWaterTower(name) {
  const c = mkCanvasHD(300, 330, 2), g = c.getContext('2d');
  g.strokeStyle = '#7a8088'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(96, 128); g.lineTo(66, 330); g.stroke();     // legs
  g.beginPath(); g.moveTo(204, 128); g.lineTo(234, 330); g.stroke();
  g.beginPath(); g.moveTo(150, 140); g.lineTo(150, 330); g.stroke();
  g.lineWidth = 4;
  g.beginPath(); g.moveTo(80, 240); g.lineTo(220, 240); g.stroke();    // brace
  g.fillStyle = '#c9d2d8';                                             // tank
  g.beginPath(); g.ellipse(150, 96, 92, 62, 0, 0, 7); g.fill();
  g.fillStyle = '#aab6be';
  g.beginPath(); g.ellipse(150, 132, 92, 26, 0, 0, Math.PI); g.fill(); // tank belly
  g.beginPath(); g.moveTo(112, 46); g.lineTo(150, 16); g.lineTo(188, 46); // roof
  g.closePath(); g.fillStyle = '#8d979e'; g.fill();
  g.fillStyle = '#37424c'; g.textAlign = 'center';
  g.font = 'bold 30px Impact, "Arial Narrow", sans-serif';
  g.fillText(name.toUpperCase(), 150, 106, 160);
  return { c, worldW: 2500 };
}

/* Town-edge houses and small commercial blocks */
function drawHouse(v) {
  const c = mkCanvas(280, 170), g = c.getContext('2d');
  const wall = v ? '#c9c2ae' : '#b7c4c9', roof = v ? '#6e4a3a' : '#4e5a64';
  px(g, 40, 78, 200, 92, wall);
  g.fillStyle = roof;
  g.beginPath(); g.moveTo(22, 82); g.lineTo(140, 18); g.lineTo(258, 82); g.closePath(); g.fill();
  px(g, 126, 112, 34, 58, '#5a4632');                 // door
  px(g, 62, 100, 34, 30, '#3f4a56'); px(g, 186, 100, 34, 30, '#3f4a56'); // windows
  px(g, 58, 96, 42, 4, '#f2f0e8'); px(g, 182, 96, 42, 4, '#f2f0e8');
  px(g, 200, 30, 18, 40, '#8a5a44');                  // chimney
  return { c, worldW: 2100 };
}
function drawUrbanBlock(v) {
  const c = mkCanvas(320, 220), g = c.getContext('2d');
  const wall = v ? '#9a6a50' : '#8f959c', trim = v ? '#7c523c' : '#6f757c';
  px(g, 20, 30, 280, 190, wall);
  px(g, 20, 30, 280, 12, trim);
  px(g, 20, 208, 280, 12, trim);
  g.fillStyle = '#2e3844';
  for (let y = 58; y < 150; y += 38)
    for (let x = 40; x < 280; x += 46) px(g, x, y, 26, 22, '#2e3844');
  px(g, 36, 162, 248, 40, '#d8d2c0');                 // storefront
  px(g, 48, 168, 90, 28, '#3f4a56'); px(g, 182, 168, 90, 28, '#3f4a56');
  return { c, worldW: 2700 };
}

/* Summit marker: real local maximum of the elevation profile */
function drawSummitSign(name, ft) {
  const c = mkCanvasHD(340, 220, 2), g = c.getContext('2d');
  px(g, 60, 128, 11, 92, '#8a8f96'); px(g, 269, 128, 11, 92, '#8a8f96');
  px(g, 8, 8, 324, 120, '#12633f');
  g.strokeStyle = '#f2f0e8'; g.lineWidth = 4; g.strokeRect(12, 12, 316, 112);
  g.fillStyle = '#f2f0e8'; g.textAlign = 'center';
  g.font = 'bold 30px "Arial Narrow", Arial';
  g.fillText(name.toUpperCase(), 170, 56, 296);
  g.font = 'bold 26px "Arial Narrow", Arial';
  g.fillText(`ELEV ${ft.toLocaleString('en-US')} FT`, 170, 102, 296);
  return { c, worldW: 1800 };
}

/* Yellow diamond: steep downgrade ahead */
function drawGradeSign(pct, miles) {
  const c = mkCanvas(240, 300), g = c.getContext('2d');
  px(g, 114, 168, 12, 132, '#8a8f96');
  g.save(); g.translate(120, 92); g.rotate(Math.PI / 4);
  px(g, -62, -62, 124, 124, '#e8b93c');
  g.strokeStyle = '#2c2a24'; g.lineWidth = 6; g.strokeRect(-56, -56, 112, 112);
  g.restore();
  g.fillStyle = '#2c2a24'; g.textAlign = 'center';
  g.font = 'bold 34px Impact, "Arial Narrow", sans-serif';
  g.fillText(`${pct}%`, 120, 86);
  g.font = 'bold 18px "Arial Narrow", Arial';
  g.fillText('GRADE', 120, 112);
  px(g, 30, 170, 180, 44, '#e8b93c');
  g.strokeStyle = '#2c2a24'; g.lineWidth = 4; g.strokeRect(33, 173, 174, 38);
  g.font = 'bold 20px "Arial Narrow", Arial';
  g.fillText(`NEXT ${miles} MILES`, 120, 199);
  return { c, worldW: 1050 };
}

/* Station name board at a real gas stop */
function drawStationBoard(name) {
  const c = mkCanvas(280, 260), g = c.getContext('2d');
  px(g, 128, 90, 14, 170, '#8a8f96');
  px(g, 10, 8, 260, 84, '#f2f0e8');
  g.strokeStyle = '#2b5d8f'; g.lineWidth = 6; g.strokeRect(13, 11, 254, 78);
  g.fillStyle = '#2b5d8f'; g.textAlign = 'center';
  g.font = 'bold 28px Impact, "Arial Narrow", sans-serif';
  g.fillText(name.toUpperCase(), 140, 60, 234);
  return { c, worldW: 1500 };
}

/* Rock cut / mountainside wall flanking real climbs */
function drawRockWall(pal, v) {
  const c = mkCanvasHD(640, 300, 2), g = c.getContext('2d');
  const top = i => 30 + 46 * Math.abs(Math.sin(i * 2.7 + v * 5)) + 24 * Math.abs(Math.sin(i * 6.1 + v * 3));
  g.fillStyle = pal[0];
  g.beginPath(); g.moveTo(0, 300);
  for (let i = 0; i <= 16; i++) g.lineTo(i * 40, top(i));
  g.lineTo(640, 300); g.closePath(); g.fill();
  g.fillStyle = pal[1];                                // lit facets
  for (let i = 0; i < 16; i += 2) {
    g.beginPath();
    g.moveTo(i * 40, top(i)); g.lineTo(i * 40 + 40, top(i + 1));
    g.lineTo(i * 40 + 34, Math.min(300, top(i + 1) + 150)); g.lineTo(i * 40, Math.min(300, top(i) + 130));
    g.closePath(); g.fill();
  }
  g.strokeStyle = pal[2]; g.lineWidth = 3;             // strata lines
  for (let y = 90; y < 290; y += 44) {
    g.beginPath(); g.moveTo(0, y + 12 * Math.sin(y + v));
    for (let x = 40; x <= 640; x += 40) g.lineTo(x, y + 12 * Math.sin(x / 60 + y + v));
    g.stroke();
  }
  return { c, worldW: 8200 };
}

/* Big distant peak seen from the pass — the valley side view */
function drawPeak(snow, pal) {
  const c = mkCanvasHD(720, 330, 2), g = c.getContext('2d');
  const m = (cx, w, h, col) => {
    g.fillStyle = col;
    g.beginPath(); g.moveTo(cx - w / 2, 330);
    g.lineTo(cx - w * 0.12, h + (330 - h) * 0.22); g.lineTo(cx, h);
    g.lineTo(cx + w * 0.15, h + (330 - h) * 0.18); g.lineTo(cx + w / 2, 330);
    g.closePath(); g.fill();
    if (snow) {
      g.fillStyle = '#eef1f4';
      g.beginPath(); g.moveTo(cx - w * 0.09, h + (330 - h) * 0.17); g.lineTo(cx, h);
      g.lineTo(cx + w * 0.11, h + (330 - h) * 0.14); g.lineTo(cx + w * 0.04, h + (330 - h) * 0.22);
      g.closePath(); g.fill();
    }
  };
  m(190, 420, 96, pal[0]);
  m(480, 520, 36, pal[1]);
  m(640, 300, 150, pal[0]);
  return { c, worldW: 17000 };
}

/* Freeway-split sign: two panels, arrows, LEFT EXIT plaque on the keeper */
function drawForkSign(keepText, missText, keep) {
  const c = mkCanvasHD(560, 310, 2), g = c.getContext('2d');
  px(g, 84, 210, 12, 100, '#8a8f96'); px(g, 464, 210, 12, 100, '#8a8f96');
  const arrow = (cx, cy, rot) => {
    g.save(); g.translate(cx, cy); g.rotate(rot);
    g.beginPath(); g.moveTo(-7, 26); g.lineTo(-7, -6); g.lineTo(-18, -6);
    g.lineTo(0, -30); g.lineTo(18, -6); g.lineTo(7, -6); g.lineTo(7, 26);
    g.closePath(); g.fill();
    g.restore();
  };
  const panel = (x, txt, rot, hot) => {
    px(g, x, 8, 252, 202, '#12633f');
    g.strokeStyle = '#f2f0e8'; g.lineWidth = 5; g.strokeRect(x + 4, 12, 244, 194);
    g.fillStyle = '#f2f0e8'; g.textAlign = 'center';
    g.font = 'bold 25px "Arial Narrow", Arial';
    txt.split('·').map(s => s.trim()).forEach((ln, i) => g.fillText(ln, x + 126, 52 + i * 32, 232));
    arrow(x + 126, 150, rot);
    if (hot) {
      px(g, x + 56, 178, 140, 26, '#e8c33c');
      g.fillStyle = '#2c2a24'; g.font = 'bold 18px "Arial Narrow", Arial';
      g.fillText(keep.toUpperCase() + ' EXIT', x + 126, 197);
    }
  };
  const keepLeft = keep === 'left';
  panel(keepLeft ? 14 : 294, keepText, keepLeft ? -0.55 : 0.55, true);
  panel(keepLeft ? 294 : 14, missText, 0, false);
  return { c, worldW: 2700 };
}

/* Green steel through-truss portal — the Interstate Bridge look.
   Drive-through: the center is transparent, like the overpass. */
function drawTruss() {
  const c = mkCanvasHD(760, 300, 2), g = c.getContext('2d');
  const green = '#3f6a52', dark = '#33573f';
  px(g, 0, 24, 760, 16, green);                       // top chord
  px(g, 208, 24, 26, 276, green);                     // legs
  px(g, 526, 24, 26, 276, green);
  g.strokeStyle = dark; g.lineWidth = 9;              // arch + lattice
  g.beginPath(); g.moveTo(214, 120); g.quadraticCurveTo(380, -30, 546, 120); g.stroke();
  g.lineWidth = 5;
  for (let x = 250; x < 520; x += 62) {
    g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 40, 78); g.stroke();
    g.beginPath(); g.moveTo(x + 40, 32); g.lineTo(x, 78); g.stroke();
  }
  px(g, 200, 0, 42, 30, dark); px(g, 518, 0, 42, 30, dark);   // portal caps
  return { c, worldW: 15500 };
}

/* Suspension tower with draped cables — the Bay Bridge western span */
function drawSuspTower() {
  const c = mkCanvasHD(760, 340, 2), g = c.getContext('2d');
  const steel = '#6d7480', dark = '#575d68';
  const leg = x => { px(g, x, 20, 30, 320, steel); px(g, x + 22, 20, 8, 320, dark); };
  leg(228); leg(502);
  px(g, 214, 20, 332, 18, steel);                     // tower top strut
  px(g, 222, 120, 316, 14, steel);                    // mid struts
  px(g, 222, 220, 316, 14, steel);
  g.strokeStyle = dark; g.lineWidth = 7;              // main cables draping away
  g.beginPath(); g.moveTo(0, 210); g.quadraticCurveTo(120, 34, 243, 26); g.stroke();
  g.beginPath(); g.moveTo(760, 210); g.quadraticCurveTo(640, 34, 517, 26); g.stroke();
  g.lineWidth = 3;                                    // suspenders
  for (let x = 40; x < 220; x += 36) {
    const t = (x - 0) / 243, cy = 210 - 176 * (2 * t - t * t);
    g.beginPath(); g.moveTo(x, cy + 6); g.lineTo(x, 300); g.stroke();
    g.beginPath(); g.moveTo(760 - x, cy + 6); g.lineTo(760 - x, 300); g.stroke();
  }
  return { c, worldW: 15500 };
}

/* ---------- Recognizable landmarks, placed at real mileposts ---------- */
const LANDMARK_DRAWERS = {
  dome() {                                            // Tacoma Dome
    const c = mkCanvasHD(420, 240), g = c.getContext('2d');
    g.fillStyle = '#7a5c40';
    g.beginPath(); g.arc(210, 218, 178, Math.PI, 0); g.fill();
    g.strokeStyle = '#5f4630'; g.lineWidth = 4;       // wood ribs
    for (let a = 1; a < 8; a++) {
      const t = a / 8 * Math.PI;
      g.beginPath(); g.moveTo(210, 40);
      g.quadraticCurveTo(210 + Math.cos(Math.PI - t) * 120, 90, 210 + Math.cos(Math.PI - t) * 178, 218);
      g.stroke();
    }
    px(g, 30, 218, 360, 22, '#8d97a0');               // base ring
    px(g, 196, 20, 28, 20, '#5f4630');                // cap
    return { c, worldW: 5200 };
  },
  capitol() {                                         // WA State Capitol dome
    const c = mkCanvasHD(320, 300), g = c.getContext('2d');
    px(g, 30, 210, 260, 90, '#cfc9b8');               // sandstone block
    g.fillStyle = '#3a4450';
    for (let x = 52; x < 270; x += 34) px(g, x, 232, 16, 46, '#3a4450');
    px(g, 96, 150, 128, 60, '#cfc9b8');               // colonnade drum
    g.fillStyle = '#a49e8e';
    for (let x = 102; x < 220; x += 18) px(g, x, 154, 8, 52, '#a49e8e');
    g.fillStyle = '#b8b2a2';                          // dome
    g.beginPath(); g.arc(160, 150, 66, Math.PI, 0); g.fill();
    px(g, 150, 60, 20, 26, '#b8b2a2');                // lantern
    g.beginPath(); g.arc(160, 58, 12, Math.PI, 0); g.fill();
    return { c, worldW: 4800 };
  },
  thermometer() {                                     // Baker's 134-ft thermometer
    const c = mkCanvasHD(180, 340, 3), g = c.getContext('2d');
    px(g, 66, 10, 48, 300, '#e8e6de');                // white column
    g.strokeStyle = '#b8b4a8'; g.lineWidth = 3; g.strokeRect(66, 10, 48, 300);
    for (let y = 26; y < 290; y += 34)                // red digital blocks
      px(g, 76, y, 28, 20, y > 120 ? '#c8442c' : '#3a3f47');
    px(g, 58, 0, 64, 14, '#c8442c');                  // cap
    px(g, 40, 310, 100, 30, '#9a9284');               // base
    return { c, worldW: 1500 };
  },
  solar() {                                           // Ivanpah heliostat towers
    const c = mkCanvasHD(560, 260), g = c.getContext('2d');
    const tower = x => {
      px(g, x, 60, 14, 160, '#c9cdd2');
      g.fillStyle = '#fff4c8';                        // glowing receiver
      g.beginPath(); g.arc(x + 7, 52, 16, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,238,170,0.45)';
      g.beginPath(); g.arc(x + 7, 52, 26, 0, 7); g.fill();
    };
    tower(120); tower(300); tower(452);
    g.fillStyle = '#dfe6ec';                          // mirror field shimmer
    for (let x = 10; x < 545; x += 17)
      for (let y = 224; y < 254; y += 12)
        if (Math.random() < 0.7) px(g, x, y, 11, 5, '#dfe6ec');
    return { c, worldW: 14000 };
  },
  casino() {                                          // Primm: hotel + coaster
    const c = mkCanvasHD(560, 260), g = c.getContext('2d');
    px(g, 40, 90, 220, 170, '#c8b690');               // hotel slab
    px(g, 40, 90, 220, 16, '#a4402e');
    g.fillStyle = '#4c5668';
    for (let y = 118; y < 240; y += 22)
      for (let x = 54; x < 244; x += 26) px(g, x, y, 14, 12, '#4c5668');
    g.strokeStyle = '#e8c33c'; g.lineWidth = 7;       // yellow coaster loop
    g.beginPath(); g.moveTo(280, 260); g.quadraticCurveTo(330, 40, 420, 120); g.stroke();
    g.beginPath(); g.arc(430, 150, 46, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(470, 190); g.quadraticCurveTo(520, 230, 560, 200); g.stroke();
    g.strokeStyle = '#b09230'; g.lineWidth = 4;       // supports
    for (let x = 300; x < 540; x += 40) { g.beginPath(); g.moveTo(x, 260); g.lineTo(x + 8, 160); g.stroke(); }
    return { c, worldW: 9000 };
  },
  gardengods() {                                      // red sandstone fins, Pikes Peak behind
    const c = mkCanvasHD(560, 300), g = c.getContext('2d');
    /* Pikes Peak, hazed with distance */
    g.fillStyle = vgrad(g, 60, 300, '#9aa6b2', '#7e8a96');
    g.beginPath(); g.moveTo(40, 300); g.lineTo(180, 148); g.lineTo(270, 60);
    g.lineTo(352, 138); g.lineTo(500, 300); g.closePath(); g.fill();
    g.fillStyle = 'rgba(60,72,86,0.35)';              // shaded east face
    g.beginPath(); g.moveTo(270, 60); g.lineTo(352, 138); g.lineTo(500, 300);
    g.lineTo(330, 300); g.lineTo(288, 150); g.closePath(); g.fill();
    g.fillStyle = '#f2f5f8';                          // ragged snowfield
    g.beginPath(); g.moveTo(224, 112); g.lineTo(248, 84); g.lineTo(270, 60);
    g.lineTo(296, 88); g.lineTo(318, 114); g.lineTo(300, 122); g.lineTo(288, 104);
    g.lineTo(276, 126); g.lineTo(262, 102); g.lineTo(250, 128); g.lineTo(238, 108);
    g.closePath(); g.fill();
    /* red sandstone fins: sunlit face, shadow face, rim light, strata */
    const fin = (x, w, h, lean) => {
      const topX = x + lean, topY = 300 - h;
      g.fillStyle = vgrad(g, topY, 300, '#cd6a45', '#a94e32');
      g.beginPath(); g.moveTo(x, 300); g.lineTo(topX, topY);
      g.lineTo(topX + w * 0.4, topY + 14); g.lineTo(x + w, 300); g.closePath(); g.fill();
      g.fillStyle = vgrad(g, topY, 300, '#96432b', '#7c3722');
      g.beginPath(); g.moveTo(x + w * 0.55, 300); g.lineTo(topX + w * 0.4, topY + 14);
      g.lineTo(x + w, 300); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(240,214,190,0.6)'; g.lineWidth = 2.2;   // rim light
      g.beginPath(); g.moveTo(x + 4, 296); g.lineTo(topX, topY + 2); g.stroke();
      g.strokeStyle = 'rgba(122,56,36,0.5)'; g.lineWidth = 1.6;     // strata
      for (let t = 0.25; t < 1; t += 0.22) {
        g.beginPath();
        g.moveTo(x + (topX - x) * t + 4, 300 - h * t);
        g.lineTo(x + w * 0.5 + (topX + w * 0.4 - x - w * 0.5) * t, 300 - (h - 14) * t);
        g.stroke();
      }
    };
    fin(60, 90, 190, 24); fin(200, 110, 230, 30); fin(360, 84, 170, 20); fin(470, 70, 120, 14);
    g.fillStyle = '#5c6e48';                          // scrub at the bases
    for (let x = 50; x < 550; x += 26) {
      const r = 5 + (x * 7 % 6);
      g.beginPath(); g.arc(x, 297, r, Math.PI, 0); g.fill();
    }
    return { c, worldW: 15000 };
  },
  pulpitrock() {                                      // flat-topped sandstone bluff
    const c = mkCanvasHD(420, 240), g = c.getContext('2d');
    g.fillStyle = vgrad(g, 130, 240, '#93a469', '#7c8d56');  // scrub hill
    g.beginPath(); g.moveTo(0, 240); g.quadraticCurveTo(210, 130, 420, 240); g.fill();
    g.fillStyle = vgrad(g, 58, 170, '#e0d0a8', '#c6b489');   // bluff body
    g.beginPath(); g.moveTo(120, 168); g.lineTo(140, 66); g.lineTo(290, 66); g.lineTo(316, 168);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(120,100,66,0.35)';            // shaded right face
    g.beginPath(); g.moveTo(250, 66); g.lineTo(290, 66); g.lineTo(316, 168);
    g.lineTo(268, 168); g.closePath(); g.fill();
    g.fillStyle = vgrad(g, 52, 74, '#efe3c2', '#ddcda6');    // pale caprock
    g.beginPath(); g.moveTo(124, 74); g.lineTo(128, 56); g.lineTo(300, 56); g.lineTo(306, 74);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(146,124,88,0.75)'; g.lineWidth = 2; // strata bands
    for (const sy of [92, 112, 132, 150]) {
      g.beginPath(); g.moveTo(126 + (168 - sy) * 0.12, sy); g.lineTo(310 - (168 - sy) * 0.14, sy); g.stroke();
    }
    for (const gx of [168, 204, 240, 272]) {          // erosion gullies, tapered
      g.fillStyle = 'rgba(122,102,70,0.55)';
      g.beginPath(); g.moveTo(gx, 76); g.lineTo(gx - 10, 166); g.lineTo(gx - 4, 166);
      g.lineTo(gx + 3, 76); g.closePath(); g.fill();
    }
    g.fillStyle = '#66763f';                          // junipers on the slope
    for (let x = 30; x < 400; x += 22) {
      const yy = 240 - 38 * Math.sin(Math.PI * x / 420) + (x % 3) * 4;
      g.beginPath(); g.arc(x, yy, 4 + (x * 5 % 4), Math.PI, 0); g.fill();
    }
    return { c, worldW: 7000 };
  },
  palmerlake() {                                      // the lake + hillside star
    const c = mkCanvasHD(480, 280), g = c.getContext('2d');
    g.fillStyle = vgrad(g, 60, 280, '#5b7a5e', '#40573f');   // far wooded hill
    g.beginPath(); g.moveTo(0, 280); g.lineTo(150, 60); g.lineTo(340, 280); g.closePath(); g.fill();
    g.fillStyle = 'rgba(24,36,26,0.35)';              // shaded flank
    g.beginPath(); g.moveTo(150, 60); g.lineTo(340, 280); g.lineTo(210, 280); g.closePath(); g.fill();
    g.fillStyle = '#33482f';                          // tree texture
    for (let i = 0; i < 90; i++) {
      const t = i / 90, x = 20 + t * 300, peakY = 280 - 200 * Math.sin(Math.PI * Math.min(x, 300) / 340);
      const y = peakY + ((i * 37) % Math.max(12, (280 - peakY) * 0.8));
      g.beginPath(); g.moveTo(x, y + 8); g.lineTo(x + 3.5, y); g.lineTo(x + 7, y + 8); g.closePath(); g.fill();
    }
    const sx = 152, sy = 126, R = 36;                 // the 500-ft hillside star
    g.strokeStyle = 'rgba(250,250,240,0.35)'; g.lineWidth = 9;   // glow
    const star = () => {
      g.beginPath();
      for (let k = 0; k <= 10; k++) {
        const r = k % 2 ? R * 0.42 : R, a = -Math.PI / 2 + k * Math.PI / 5;
        const px2 = sx + Math.cos(a) * r, py2 = sy + Math.sin(a) * r;
        k ? g.lineTo(px2, py2) : g.moveTo(px2, py2);
      }
      g.closePath(); g.stroke();
    };
    star();
    g.strokeStyle = '#f6f4ea'; g.lineWidth = 4; star();
    g.fillStyle = vgrad(g, 226, 278, '#5b8cab', '#33566e');  // the lake
    g.beginPath(); g.ellipse(330, 252, 142, 27, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(235,244,248,0.5)'; g.lineWidth = 1.6;  // ripples
    for (const [rx, ry] of [[70, 246], [110, 256], [40, 260], [90, 266]]) {
      g.beginPath(); g.moveTo(330 - rx, ry); g.lineTo(330 - rx + 34, ry); g.stroke();
      g.beginPath(); g.moveTo(330 + rx - 34, ry + 3); g.lineTo(330 + rx, ry + 3); g.stroke();
    }
    px(g, 356, 236, 44, 5, '#7a5c40');                // little dock
    px(g, 366, 241, 5, 12, '#6a4e36'); px(g, 388, 241, 5, 12, '#6a4e36');
    return { c, worldW: 11000 };
  },
  castlebutte() {                                     // the Castle Rock itself
    const c = mkCanvasHD(380, 260), g = c.getContext('2d');
    g.fillStyle = vgrad(g, 96, 260, '#a3925f', '#82734a');   // talus cone
    g.beginPath(); g.moveTo(10, 260); g.lineTo(190, 96); g.lineTo(370, 260); g.closePath(); g.fill();
    g.fillStyle = 'rgba(70,58,34,0.3)';               // cone shade
    g.beginPath(); g.moveTo(190, 96); g.lineTo(370, 260); g.lineTo(226, 260); g.closePath(); g.fill();
    g.fillStyle = vgrad(g, 34, 122, '#cdbb8c', '#ab9868');   // castle caprock
    g.beginPath(); g.moveTo(124, 120); g.lineTo(133, 42); g.lineTo(251, 42); g.lineTo(260, 120);
    g.closePath(); g.fill();
    g.fillStyle = vgrad(g, 28, 48, '#dccb9a', '#c3b184');    // cap rim
    g.beginPath(); g.moveTo(122, 46); g.lineTo(126, 30); g.lineTo(258, 30); g.lineTo(262, 46);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(88,72,42,0.45)';              // shaded face
    g.beginPath(); g.moveTo(196, 120); g.lineTo(202, 44); g.lineTo(251, 42); g.lineTo(260, 120);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(110,92,56,0.55)'; g.lineWidth = 2; // vertical fluting
    for (let fx = 140; fx < 254; fx += 13) {
      g.beginPath(); g.moveTo(fx, 48); g.lineTo(fx - 2, 116); g.stroke();
    }
    g.fillStyle = '#6d7a44';                          // scrub on the skirt
    for (let x = 26; x < 360; x += 24) {
      const yy = 258 - Math.max(0, 120 - Math.abs(x - 190)) * 0.5;
      g.beginPath(); g.arc(x, yy, 4.5 + (x * 3 % 4), Math.PI, 0); g.fill();
    }
    return { c, worldW: 6500 };
  },
  outlets() {                                         // outlet mall + big sign
    const c = mkCanvasHD(560, 220), g = c.getContext('2d');
    g.fillStyle = vgrad(g, 96, 206, '#d5c9ae', '#b6a98c');   // long retail strip
    g.fillRect(20, 96, 520, 110);
    g.fillStyle = vgrad(g, 90, 116, '#9a5040', '#7e4033');   // roof band
    g.fillRect(20, 92, 520, 22);
    for (let x = 44; x < 520; x += 64) {              // storefront bays
      g.fillStyle = vgrad(g, 140, 192, '#5d6a7e', '#39434f');
      g.fillRect(x, 140, 40, 52);
      g.fillStyle = 'rgba(228,238,246,0.35)';         // glass glint
      g.beginPath(); g.moveTo(x + 4, 192); g.lineTo(x + 18, 140); g.lineTo(x + 27, 140);
      g.lineTo(x + 13, 192); g.closePath(); g.fill();
      px(g, x - 4, 132, 48, 7, '#8a4436');            // awning
      px(g, x + 6, 118, 28, 11, '#f2ead6');           // shop sign
      px(g, x + 9, 121, 22, 2, '#8a8478');
      px(g, x + 9, 125, 15, 2, '#a8a294');
    }
    g.fillStyle = vgrad(g, 10, 96, '#9aa0a8', '#7e848c');    // pylon
    g.fillRect(460, 10, 16, 86);
    g.fillStyle = vgrad(g, 8, 54, '#b64c36', '#93392a');     // sign face
    g.fillRect(400, 8, 136, 46);
    g.strokeStyle = '#f2f0e8'; g.lineWidth = 3; g.strokeRect(403, 11, 130, 40);
    g.fillStyle = '#f2f0e8'; g.textAlign = 'center';
    g.font = 'bold 26px Impact, "Arial Narrow", sans-serif';
    g.fillText('OUTLETS', 468, 40);
    for (let x = 40; x < 520; x += 34) {              // parked cars, varied
      g.fillStyle = ['#3c4450', '#6a4438', '#46586a', '#7c7f83'][Math.floor(x / 34) % 4];
      g.beginPath(); g.roundRect(x, 206, 24, 10, 3); g.fill();
      px(g, x + 4, 203, 14, 5, 'rgba(20,26,32,0.8)');
    }
    for (let x = 90; x < 520; x += 130) {             // lot light poles
      px(g, x, 158, 3, 50, '#8a8f96'); px(g, x - 7, 154, 17, 4, '#8a8f96');
    }
    return { c, worldW: 9500 };
  },
  bluemustang() {                                     // Blucifer, red eyes and all
    const c = mkCanvasHD(260, 340, 3), g = c.getContext('2d');
    g.fillStyle = vgrad(g, 298, 340, '#a8b0b8', '#7e858c');  // pedestal
    g.beginPath(); g.roundRect(62, 302, 142, 38, 4); g.fill();
    px(g, 70, 316, 126, 12, '#98a0a8');

    /* far-side legs first, in shadow blue */
    g.fillStyle = '#1a2f77';
    g.beginPath();                                    // far hind leg
    g.moveTo(146, 304); g.lineTo(140, 258); g.lineTo(130, 224);
    g.lineTo(146, 214); g.lineTo(154, 256); g.lineTo(158, 304);
    g.closePath(); g.fill();
    g.beginPath();                                    // far foreleg, bent, pawing
    g.moveTo(172, 128); g.bezierCurveTo(186, 116, 198, 116, 204, 126);
    g.lineTo(198, 140); g.bezierCurveTo(196, 156, 194, 168, 190, 180);
    g.lineTo(180, 176); g.bezierCurveTo(184, 162, 184, 150, 182, 142);
    g.closePath(); g.fill();
    px(g, 182, 176, 11, 9, '#101f56');                // far fore hoof

    /* tail: flows off the croup down to the base — the sculpture's support */
    g.fillStyle = '#12266b';
    g.beginPath();
    g.moveTo(100, 202);
    g.bezierCurveTo(76, 224, 60, 254, 56, 288);
    g.bezierCurveTo(55, 298, 60, 304, 70, 305);
    g.bezierCurveTo(80, 305, 84, 296, 84, 286);
    g.bezierCurveTo(86, 262, 94, 236, 108, 216);
    g.closePath(); g.fill();

    /* body: long rearing diagonal, high arched neck — gradient hide */
    const hide = g.createLinearGradient(90, 30, 200, 300);
    hide.addColorStop(0, '#4169e0'); hide.addColorStop(0.45, '#2547a8'); hide.addColorStop(1, '#182e73');
    g.fillStyle = hide;
    g.beginPath();
    g.moveTo(118, 304);                               // near hind hoof
    g.bezierCurveTo(112, 276, 108, 254, 112, 236);    // cannon up to hock
    g.bezierCurveTo(102, 222, 96, 208, 98, 192);      // gaskin into the thigh
    g.bezierCurveTo(94, 172, 98, 152, 110, 138);      // croup rising
    g.bezierCurveTo(120, 122, 134, 112, 148, 106);    // the long back to withers
    g.bezierCurveTo(160, 100, 172, 88, 182, 72);      // neck climbing high
    g.bezierCurveTo(190, 60, 198, 50, 208, 44);       // crest to the poll
    g.bezierCurveTo(216, 40, 226, 40, 232, 46);       // forehead
    g.bezierCurveTo(238, 52, 240, 60, 236, 66);       // down the nose
    g.lineTo(244, 78);                                // muzzle tip
    g.bezierCurveTo(240, 84, 232, 84, 224, 80);       // lips / chin
    g.bezierCurveTo(214, 92, 208, 102, 204, 112);     // jawline into throat
    g.bezierCurveTo(198, 126, 192, 136, 186, 144);    // throat down to chest
    g.bezierCurveTo(182, 158, 176, 170, 168, 178);    // chest front
    g.bezierCurveTo(158, 200, 150, 226, 144, 252);    // belly line falling away
    g.bezierCurveTo(140, 272, 136, 290, 134, 304);    // down the near hind
    g.closePath(); g.fill();

    /* near foreleg: raised high and folded, hoof hanging */
    g.fillStyle = hide;
    g.beginPath();
    g.moveTo(176, 150);                               // shoulder
    g.bezierCurveTo(192, 138, 210, 132, 222, 138);    // forearm up-forward
    g.lineTo(226, 150);                               // knee
    g.bezierCurveTo(224, 166, 220, 182, 214, 196);    // cannon hanging down
    g.lineTo(202, 190);
    g.bezierCurveTo(208, 176, 208, 164, 204, 156);    // back of cannon
    g.closePath(); g.fill();
    px(g, 204, 190, 12, 10, '#101f56');               // near fore hoof
    px(g, 112, 296, 13, 10, '#101f56');               // hind hooves
    px(g, 146, 296, 13, 10, '#0d1b4c');

    /* mane: wind-torn spikes off the crest */
    g.fillStyle = '#12266b';
    g.beginPath();
    g.moveTo(150, 106);
    g.lineTo(136, 92); g.lineTo(152, 90);
    g.lineTo(144, 74); g.lineTo(162, 78);
    g.lineTo(158, 60); g.lineTo(176, 66);
    g.lineTo(176, 48); g.lineTo(192, 54);
    g.lineTo(194, 38); g.lineTo(208, 44);
    g.bezierCurveTo(198, 50, 190, 60, 182, 72);
    g.bezierCurveTo(172, 88, 160, 100, 150, 106);
    g.closePath(); g.fill();
    /* ears */
    g.beginPath(); g.moveTo(212, 42); g.lineTo(216, 26); g.lineTo(224, 40); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(226, 44); g.lineTo(234, 30); g.lineTo(236, 46); g.closePath(); g.fill();

    /* muscle highlights: neck line, chest, thigh */
    g.strokeStyle = 'rgba(130,170,255,0.5)'; g.lineWidth = 3.5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(196, 116); g.bezierCurveTo(206, 96, 214, 78, 224, 62); g.stroke();
    g.beginPath(); g.moveTo(170, 172); g.bezierCurveTo(178, 158, 184, 146, 190, 136); g.stroke();
    g.beginPath(); g.moveTo(106, 190); g.bezierCurveTo(102, 172, 106, 156, 116, 142); g.stroke();
    g.lineCap = 'butt';

    /* the eyes — red, glowing */
    g.fillStyle = 'rgba(232,48,44,0.32)';
    g.beginPath(); g.arc(224, 56, 10, 0, 7); g.fill();
    g.fillStyle = '#ff4a40';
    g.beginPath(); g.arc(224, 56, 3.8, 0, 7); g.fill();
    g.fillStyle = '#ffd0c8';
    g.beginPath(); g.arc(223, 55, 1.4, 0, 7); g.fill();
    return { c, worldW: 2400 };
  },
  windfarm() {                                        // Altamont turbines
    const c = mkCanvasHD(520, 300), g = c.getContext('2d');
    const turbine = (x, y, s) => {
      g.strokeStyle = '#e4e6e2'; g.lineWidth = 6 * s;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 110 * s); g.stroke();
      g.lineWidth = 5 * s;
      for (let b = 0; b < 3; b++) {
        const a = b * 2.09 + x * 0.7;
        g.beginPath(); g.moveTo(x, y - 110 * s);
        g.lineTo(x + Math.cos(a) * 52 * s, y - 110 * s + Math.sin(a) * 52 * s); g.stroke();
      }
    };
    g.fillStyle = '#9aa06a';                          // golden hill
    g.beginPath(); g.moveTo(0, 300); g.quadraticCurveTo(260, 170, 520, 300); g.fill();
    turbine(90, 268, 1); turbine(230, 240, 0.85); turbine(360, 252, 0.95); turbine(465, 272, 0.8);
    return { c, worldW: 12000 };
  },
};
const LANDMARK_CACHE = {};
function getLandmark(kind) {
  if (PHOTO_SPRITES[kind]) return PHOTO_SPRITES[kind];   // photo-real, when baked
  if (!LANDMARK_CACHE[kind] && LANDMARK_DRAWERS[kind]) LANDMARK_CACHE[kind] = LANDMARK_DRAWERS[kind]();
  return LANDMARK_CACHE[kind];
}

/* Photo-real landmark sprites from js/photos.js (data URIs, decoded once) */
const PHOTO_SPRITES = {};
function buildPhotoSprites() {
  if (typeof REAL_PHOTOS === 'undefined') return;
  for (const kind in REAL_PHOTOS) {
    const def = REAL_PHOTOS[kind];
    const img = new Image();
    img.onload = () => {
      const c = mkCanvas(img.width, img.height);
      c.getContext('2d').drawImage(img, 0, 0);
      PHOTO_SPRITES[kind] = { c, worldW: def.worldW };
    };
    img.src = def.uri;
  }
}

function drawStation() {
  const c = mkCanvas(300, 170), g = c.getContext('2d');
  px(g, 24, 30, 252, 16, '#e8e2d2');                  // canopy
  px(g, 24, 46, 252, 6, '#c8442c');
  px(g, 40, 52, 10, 100, '#b8b4a8'); px(g, 250, 52, 10, 100, '#b8b4a8');
  px(g, 190, 70, 86, 92, '#ddd6c4');                  // kiosk
  px(g, 204, 96, 28, 66, '#4c5668');
  px(g, 244, 96, 22, 22, '#4c5668');
  px(g, 70, 108, 24, 54, '#c8442c');                  // pumps
  px(g, 110, 108, 24, 54, '#c8442c');
  px(g, 74, 114, 16, 14, '#f2f0e8'); px(g, 114, 114, 16, 14, '#f2f0e8');
  px(g, 10, 158, 284, 10, 'rgba(0,0,0,0.25)');
  g.fillStyle = '#37342c'; g.font = 'bold 20px Impact, sans-serif'; g.textAlign = 'center';
  g.fillText('GAS  ·  DINER', 150, 26);
  return { c, worldW: 3000 };
}
function drawSkyline() {
  const c = mkCanvas(560, 180), g = c.getContext('2d');
  let x = 0;
  while (x < 560) {
    const bw = randInt(38, 82), bh = randInt(60, 165);
    g.fillStyle = pick(['#3d4650', '#333c46', '#46505a']);
    g.fillRect(x, 180 - bh, bw, bh);
    g.fillStyle = '#e8c86a';
    for (let wy = 188 - bh; wy < 168; wy += 16)
      for (let wx = x + 6; wx < x + bw - 8; wx += 14)
        if (Math.random() < 0.4) g.fillRect(wx, wy, 5, 7);
    x += bw + 6;
  }
  return { c, worldW: 15000 };
}
/* ---------- City skylines with landmarks (720x210, bottom-anchored) ---------- */
const CITYSCAPES = {};
function getCityScape(cityId) {
  if (!CITYSCAPES[cityId]) CITYSCAPES[cityId] = drawCityScape(cityId);
  return CITYSCAPES[cityId];
}

function drawCityScape(cityId) {
  const c = mkCanvasHD(720, 210, 2), g = c.getContext('2d');
  const GH = 210;
  const B = ['#333c46', '#3d4650', '#46505a'];
  const bldg = (x, w, h, col) => {
    g.fillStyle = col || pick(B);
    g.fillRect(x, GH - h, w, h);
    g.fillStyle = '#e8c86a';
    for (let wy = GH - h + 8; wy < GH - 14; wy += 15)
      for (let wx = x + 5; wx < x + w - 7; wx += 13)
        if (Math.random() < 0.35) g.fillRect(wx, wy, 4, 6);
  };
  const strip = (x0, x1, lo, hi) => {
    let x = x0;
    while (x < x1) { const w = randInt(30, 64); bldg(x, Math.min(w, x1 - x), randInt(lo, hi)); x += w + randInt(4, 10); }
  };
  const mtn = (cx, w, h, col, cap) => {
    g.fillStyle = col;
    g.beginPath(); g.moveTo(cx - w / 2, GH); g.lineTo(cx, GH - h); g.lineTo(cx + w / 2, GH); g.fill();
    if (cap) {
      g.fillStyle = '#e8ecf0';
      g.beginPath(); g.moveTo(cx - w * 0.13, GH - h + h * 0.26); g.lineTo(cx, GH - h);
      g.lineTo(cx + w * 0.13, GH - h + h * 0.26); g.fill();
    }
  };
  const palm = (x, h) => {
    g.strokeStyle = '#3c5a40'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(x, GH); g.quadraticCurveTo(x + 3, GH - h * 0.6, x + 6, GH - h); g.stroke();
    g.lineWidth = 3;
    for (const a of [-2.6, -1.9, -1.1, -0.4, 0.2])
      { g.beginPath(); g.moveTo(x + 6, GH - h); g.lineTo(x + 6 + Math.cos(a) * 16, GH - h + Math.sin(a) * 12 + 6); g.stroke(); }
  };

  switch (cityId) {
    case 'ny':
      strip(0, 720, 70, 150);
      bldg(200, 44, 158, '#2e3640'); px(g, 216, GH - 184, 10, 26, '#2e3640');       // Empire + spire
      bldg(470, 36, 176, '#2b323a'); bldg(514, 36, 176, '#2b323a');                 // twin towers
      px(g, 64, GH - 22, 30, 22, '#3d4650');                                        // Liberty pedestal
      px(g, 74, GH - 52, 12, 30, '#4d8a72');
      g.strokeStyle = '#4d8a72'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(84, GH - 50); g.lineTo(94, GH - 68); g.stroke();
      px(g, 92, GH - 74, 6, 6, '#e8c86a');                                          // torch
      break;
    case 'chicago':
      strip(0, 720, 60, 130);
      px(g, 300, 60, 54, 150, '#242b33'); px(g, 308, 40, 38, 20, '#242b33'); px(g, 316, 26, 22, 14, '#242b33');
      px(g, 318, 4, 3, 22, '#242b33'); px(g, 334, 4, 3, 22, '#242b33');             // Sears + antennas
      g.fillStyle = '#2b323a';
      g.beginPath(); g.moveTo(520, GH); g.lineTo(534, 70); g.lineTo(562, 70); g.lineTo(576, GH); g.fill();
      px(g, 540, 48, 3, 22, '#2b323a'); px(g, 554, 48, 3, 22, '#2b323a');           // Hancock
      break;
    case 'stlouis':
      strip(120, 600, 40, 90);
      g.strokeStyle = '#c4c8cc'; g.lineWidth = 9;
      g.beginPath(); g.ellipse(360, GH, 150, 176, 0, Math.PI, 0); g.stroke();       // Gateway Arch
      break;
    case 'seattle':
      mtn(600, 260, 130, '#4d5866', true);                                          // Rainier
      strip(0, 480, 50, 110);
      g.strokeStyle = '#3d4650'; g.lineWidth = 5;
      g.beginPath(); g.moveTo(340, GH); g.lineTo(360, 96); g.moveTo(384, GH); g.lineTo(364, 96); g.stroke();
      g.fillStyle = '#3d4650';
      g.beginPath(); g.ellipse(362, 90, 28, 10, 0, 0, 7); g.fill();                 // Space Needle saucer
      px(g, 359, 62, 5, 22, '#3d4650');
      break;
    case 'sf':
      strip(430, 720, 40, 80);
      g.fillStyle = '#46505a';
      g.beginPath(); g.moveTo(520, GH); g.lineTo(540, 62); g.lineTo(560, GH); g.fill(); // Transamerica
      g.strokeStyle = '#b5492f'; g.lineWidth = 8;
      px(g, 116, 92, 10, 118, '#b5492f'); px(g, 296, 92, 10, 118, '#b5492f');       // GG towers
      px(g, 106, 118, 30, 7, '#b5492f'); px(g, 286, 118, 30, 7, '#b5492f');
      g.lineWidth = 4;
      g.beginPath(); g.moveTo(20, 170); g.quadraticCurveTo(120, 96, 206, 150);
      g.quadraticCurveTo(300, 96, 400, 170); g.stroke();                            // cables
      px(g, 0, 158, 720, 16, 'rgba(200,206,206,0.30)');                             // fog band
      break;
    case 'la':
      g.fillStyle = '#e8c86a'; g.beginPath(); g.arc(620, 54, 24, 0, 7); g.fill();   // sun
      g.fillStyle = '#3d4650';
      g.beginPath(); g.ellipse(560, GH, 210, 74, 0, Math.PI, 0); g.fill();          // hills
      g.fillStyle = '#e8ecf0'; g.font = 'bold 13px monospace'; g.textAlign = 'center';
      g.fillText('HOLLYWOOD', 560, 152);
      strip(0, 380, 30, 78);
      palm(60, 46); palm(410, 52); palm(460, 40);
      break;
    case 'vegas':
      strip(0, 720, 50, 118);
      px(g, 178, 88, 30, 122, '#c8442c'); g.strokeStyle = '#f2f0e8'; g.lineWidth = 3; g.strokeRect(180, 90, 26, 118);
      px(g, 480, 106, 26, 104, '#2c7a78'); g.strokeRect(482, 108, 22, 100);         // neon signs
      g.fillStyle = '#e8c86a';
      for (let i = 0; i < 7; i++) g.fillRect(184 + (i % 2) * 14, 98 + i * 15, 5, 5);
      g.strokeStyle = '#e8c86a'; g.lineWidth = 3;                                    // star burst
      for (let a = 0; a < 6; a++) {
        g.beginPath(); g.moveTo(360, 74); g.lineTo(360 + Math.cos(a * 1.05) * 22, 74 + Math.sin(a * 1.05) * 22); g.stroke();
      }
      break;
    case 'dc':
      strip(0, 260, 30, 55); strip(460, 540, 30, 55);
      g.fillStyle = '#e4e6e2';
      g.beginPath(); g.moveTo(348, GH); g.lineTo(353, 76); g.lineTo(357, 62);
      g.lineTo(361, 76); g.lineTo(366, GH); g.fill();                               // Monument
      px(g, 560, 180, 96, 30, '#dfe2de');
      g.beginPath(); g.arc(608, 180, 28, Math.PI, 0); g.fill();                     // Capitol dome
      px(g, 604, 142, 8, 12, '#dfe2de');
      break;
    case 'miami':
      bldg(160, 44, 120, '#c98f7a'); bldg(230, 50, 145, '#8fb3a8'); bldg(300, 40, 105, '#b8a08c');
      bldg(360, 54, 132, '#8fa3b3'); bldg(440, 42, 96, '#c9a08a'); strip(500, 720, 40, 85);
      for (const x of [40, 90, 560, 610, 665]) palm(x, randInt(38, 55));
      break;
    case 'neworleans':
      g.strokeStyle = '#5c646c'; g.lineWidth = 4;                                   // bridge truss
      for (let x = 20; x < 180; x += 26) {
        g.beginPath(); g.moveTo(x, 148); g.lineTo(x + 13, 128); g.lineTo(x + 26, 148); g.stroke();
        g.beginPath(); g.moveTo(x, 148); g.lineTo(x, GH); g.stroke();
      }
      px(g, 14, 144, 176, 6, '#5c646c');
      strip(200, 440, 30, 70);
      g.fillStyle = '#8a8f96';
      g.beginPath(); g.ellipse(560, GH, 120, 74, 0, Math.PI, 0); g.fill();          // Superdome
      g.strokeStyle = '#6e747c'; g.lineWidth = 3;
      g.beginPath(); g.ellipse(560, GH, 120, 74, 0, Math.PI * 1.25, Math.PI * 1.75); g.stroke();
      break;
    case 'dallas':
      strip(60, 640, 55, 135);
      px(g, 340, 106, 7, 104, '#3d4650');                                           // Reunion Tower
      g.fillStyle = '#3d4650'; g.beginPath(); g.arc(343, 92, 22, 0, 7); g.fill();
      g.fillStyle = '#e8c86a';
      for (let a = 0; a < 8; a++) g.fillRect(343 + Math.cos(a * 0.79) * 14 - 2, 92 + Math.sin(a * 0.79) * 14 - 2, 4, 4);
      break;
    case 'houston':
      strip(0, 470, 60, 140);
      g.strokeStyle = '#4c525a'; g.lineWidth = 3;                                   // derricks
      for (const dx of [560, 650]) {
        g.beginPath(); g.moveTo(dx - 20, GH); g.lineTo(dx, GH - 70); g.lineTo(dx + 20, GH); g.stroke();
        g.beginPath(); g.moveTo(dx - 12, GH - 26); g.lineTo(dx + 12, GH - 26); g.stroke();
      }
      px(g, 610, GH - 96, 4, 96, '#4c525a');                                        // flare stack
      g.fillStyle = '#e0862c'; g.beginPath(); g.arc(612, GH - 102, 7, 0, 7); g.fill();
      break;
    case 'denver':
      mtn(140, 320, 130, '#46525e', true); mtn(380, 360, 152, '#3d4956', true); mtn(600, 300, 118, '#46525e', true);
      strip(180, 540, 50, 105);
      break;
    case 'phoenix':
      g.fillStyle = '#e0862c'; g.beginPath(); g.arc(540, 62, 30, 0, 7); g.fill();
      mtn(120, 260, 80, '#5c4636'); mtn(640, 240, 70, '#5c4636');
      strip(220, 480, 25, 55);
      g.fillStyle = '#4c7a3c';
      for (const sx of [70, 150, 610, 686]) {
        px(g, sx, GH - 52, 8, 52, '#4c7a3c'); px(g, sx - 10, GH - 40, 8, 20, '#4c7a3c');
        px(g, sx - 10, GH - 40, 18, 8, '#4c7a3c'); px(g, sx + 10, GH - 34, 8, 16, '#4c7a3c');
        px(g, sx, GH - 34, 18, 8, '#4c7a3c');
      }
      break;
    case 'albuquerque':
      mtn(600, 300, 100, '#6e5440');
      for (let x = 100; x < 460; x += randInt(40, 70)) px(g, x, GH - randInt(20, 36), randInt(30, 50), 40, '#6e5440');
      g.fillStyle = '#c8442c'; g.beginPath(); g.arc(500, 78, 26, 0, 7); g.fill();   // balloon
      g.fillStyle = '#e8c86a'; g.fillRect(492, 58, 6, 40);
      g.strokeStyle = '#4c4436'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(486, 96); g.lineTo(494, 116); g.moveTo(514, 96); g.lineTo(506, 116); g.stroke();
      px(g, 492, 116, 16, 10, '#6e5440');
      break;
    case 'slc':
      mtn(160, 320, 140, '#4d5a68', true); mtn(560, 340, 150, '#46525e', true);
      strip(260, 460, 35, 75);
      g.fillStyle = '#e4e6e2';
      for (const [sx, sh] of [[330, 40], [345, 52], [360, 68], [378, 52], [393, 40]])
        { g.beginPath(); g.moveTo(sx, GH); g.lineTo(sx + 5, GH - sh); g.lineTo(sx + 10, GH); g.fill(); }
      px(g, 363, GH - 74, 4, 6, '#e8c86a');                                         // gold angel
      break;
    case 'memphis':
      strip(160, 560, 30, 70);
      g.strokeStyle = '#8a8f96'; g.lineWidth = 6;                                   // "M" bridge
      g.beginPath(); g.moveTo(20, GH); g.quadraticCurveTo(70, 92, 120, GH); g.stroke();
      g.beginPath(); g.moveTo(120, GH); g.quadraticCurveTo(170, 92, 220, GH); g.stroke();
      g.strokeStyle = '#e0862c'; g.lineWidth = 4;                                   // neon guitar
      g.beginPath(); g.arc(600, 160, 22, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(600, 138); g.lineTo(600, 78); g.stroke();
      px(g, 592, 74, 16, 8, '#e0862c');
      break;
    case 'okc':
      strip(80, 380, 40, 95);
      g.fillStyle = '#b0b4b0';
      for (let i = 0; i < 5; i++) {
        px(g, 500 + i * 22, 116, 18, 94, '#b0b4b0');
        g.beginPath(); g.arc(509 + i * 22, 116, 9, Math.PI, 0); g.fill();           // grain elevators
      }
      break;
    case 'kansascity':
      strip(60, 300, 45, 95); strip(430, 660, 45, 95);
      px(g, 340, 80, 42, 130, '#3d4650'); px(g, 350, 58, 22, 22, '#3d4650');        // deco tower
      px(g, 356, 40, 10, 18, '#3d4650'); px(g, 354, 34, 14, 8, '#e8c86a');          // lit crown
      break;
    case 'minneapolis':
      g.fillStyle = '#b0b4b0';
      for (let i = 0; i < 4; i++) { px(g, 60 + i * 20, 140, 16, 70, '#b0b4b0'); g.beginPath(); g.arc(68 + i * 20, 140, 8, Math.PI, 0); g.fill(); }
      strip(180, 640, 55, 120);
      px(g, 330, 58, 58, 152, '#4a5866');                                           // IDS glass slab
      g.strokeStyle = '#5f7080'; g.lineWidth = 1.5;
      for (let y = 70; y < 200; y += 14) { g.beginPath(); g.moveTo(332, y); g.lineTo(386, y); g.stroke(); }
      break;
    case 'atlanta':
      strip(80, 640, 55, 120);
      px(g, 360, 54, 38, 156, '#46505a');
      g.fillStyle = '#46505a'; g.beginPath(); g.arc(379, 54, 19, Math.PI, 0); g.fill(); // Peachtree cylinder
      px(g, 362, 64, 34, 5, '#e8c86a');
      break;
    case 'boston':
      strip(0, 280, 40, 85); strip(400, 720, 40, 85);
      g.fillStyle = '#51606e';
      g.beginPath(); g.moveTo(300, GH); g.lineTo(300, 74); g.lineTo(352, 60); g.lineTo(352, GH); g.fill(); // Hancock slant
      px(g, 470, 130, 26, 80, '#8a7a68');                                           // church
      g.fillStyle = '#e4e6e2';
      g.beginPath(); g.moveTo(470, 130); g.lineTo(483, 96); g.lineTo(496, 130); g.fill();
      break;
    case 'denairport':                                                              // DEN tent-peak terminal
      mtn(60, 300, 90, '#4d5866', true);                                            // Front Range behind
      mtn(200, 260, 70, '#57636e', true);
      g.fillStyle = '#eef0ee';                                                      // fabric roof peaks
      for (let i = 0; i < 8; i++) {
        const px0 = 180 + i * 62, ph = 74 + (i % 2) * 22;
        g.beginPath(); g.moveTo(px0 - 40, GH); g.lineTo(px0, GH - ph); g.lineTo(px0 + 40, GH);
        g.closePath(); g.fill();
      }
      px(g, 120, GH - 58, 560, 20, '#9aa2aa');                                      // terminal base
      px(g, 640, GH - 130, 12, 130, '#8d97a0');                                     // control tower
      px(g, 626, GH - 152, 40, 26, '#4c5668');
      g.fillStyle = '#e8c86a'; g.fillRect(630, GH - 148, 32, 6);
      break;
    case 'portland':
      mtn(520, 340, 156, '#4d5866', true);                                          // Mt Hood
      strip(0, 360, 30, 72);
      g.strokeStyle = '#5c646c'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(80, GH); g.quadraticCurveTo(150, 120, 220, GH); g.stroke();
      px(g, 76, 176, 150, 5, '#5c646c');                                            // bridge
      break;
    default:
      strip(0, 720, 60, 150);
  }
  return c;
}

function drawBanner(cityName) {
  const c = mkCanvas(640, 190), g = c.getContext('2d');
  px(g, 14, 0, 18, 190, '#8a8f96'); px(g, 608, 0, 18, 190, '#8a8f96');
  px(g, 0, 18, 640, 86, '#12633f');
  g.strokeStyle = '#f2f0e8'; g.lineWidth = 6; g.strokeRect(8, 26, 624, 70);
  g.fillStyle = '#f2f0e8'; g.textAlign = 'center';
  g.font = 'bold 44px Impact, "Arial Narrow", sans-serif';
  g.fillText(cityName.toUpperCase(), 320, 76, 590);
  g.font = 'bold 20px Arial'; g.fillText('CITY LIMIT — CHECKPOINT', 320, 96, 590);
  return { c, worldW: 6200 };
}

/* Paint progressive wear onto a copy of the player sprite.
   level 1: scratches + dents · 2: cracked glass, dead taillight, duct tape
   · 3: crumpled panels, hanging bumper, both lights out */
function damageOverlay(base, level) {
  const c = mkCanvas(base.c.width, base.c.height), g = c.getContext('2d');
  g.drawImage(base.c, 0, 0);
  let s = 987654 + level * 4241;                       // seeded so levels are stable
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const rr = (lo, hi) => lo + rnd() * (hi - lo);

  for (let i = 0; i < level * 5; i++) {                // scratches
    const x = rr(14, 108), y = rr(34, 72), a = rr(0, Math.PI), len = rr(6, 16);
    g.strokeStyle = i % 2 ? 'rgba(25,25,30,0.55)' : 'rgba(228,228,220,0.30)';
    g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  for (let i = 0; i < level * 2; i++) {                // dents
    const x = rr(18, 108), y = rr(40, 70), r = rr(5, 10);
    const dg = g.createRadialGradient(x, y, 1, x, y, r);
    dg.addColorStop(0, 'rgba(15,15,20,0.5)'); dg.addColorStop(1, 'rgba(15,15,20,0)');
    g.fillStyle = dg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  if (level >= 2) {
    const cx = rr(40, 88), cy = rr(22, 34);            // cracked rear glass
    g.strokeStyle = 'rgba(235,240,245,0.65)'; g.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) {
      const a = rr(0, Math.PI * 2), len = rr(7, 17);
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len); g.stroke();
    }
    px(g, rnd() < 0.5 ? 9 : 96, 45, 18, 11, 'rgba(25,25,30,0.75)');  // taillight out
    const tx = rr(24, 92), ty = rr(44, 64);            // duct tape X
    g.save(); g.translate(tx, ty); g.rotate(0.6);
    px(g, -12, -3, 24, 6, 'rgba(180,180,175,0.8)');
    g.rotate(-1.2); px(g, -12, -3, 24, 6, 'rgba(180,180,175,0.8)');
    g.restore();
  }
  if (level >= 3) {
    g.fillStyle = 'rgba(12,12,16,0.45)';               // crumpled lower panels
    g.beginPath(); g.moveTo(10, 78);
    for (let x2 = 10; x2 <= 118; x2 += 12) g.lineTo(x2, 78 - rr(0, 9));
    g.lineTo(118, 84); g.lineTo(10, 84); g.closePath(); g.fill();
    g.save(); g.translate(64, 84); g.rotate(0.09);     // hanging bumper
    px(g, -46, 0, 78, 7, '#7c8188'); g.restore();
    px(g, 9, 45, 18, 11, 'rgba(25,25,30,0.75)');       // both lights dead
    px(g, 96, 45, 18, 11, 'rgba(25,25,30,0.75)');
    for (let i = 0; i < 3; i++)
      px(g, rr(20, 100), rr(30, 40), rr(4, 9), rr(3, 6), 'rgba(10,10,14,0.6)');
  }
  return { c, worldW: base.worldW };
}

function setPlayerSprites(base) {
  SPR.playerCar = base;
  SPR.playerDmg = [base, damageOverlay(base, 1), damageOverlay(base, 2), damageOverlay(base, 3)];
}

function buildSprites() {
  setPlayerSprites(drawVehicle('coupe', '#c8442c'));
  SPR.sedan1 = drawCarBack('#3c6ea5', '#24466b', '#26303c', false);
  SPR.sedan2 = drawCarBack('#b0872f', '#7d5e1e', '#26303c', false);
  SPR.sedan3 = drawCarBack('#4d7a45', '#33522d', '#26303c', false);
  SPR.sedan4 = drawCarBack('#9a9ea6', '#63666d', '#26303c', false);
  SPR.wagon  = drawCarBack('#7a4a32', '#4e2f20', '#26303c', false);
  SPR.cop    = drawCarBack('#eceae2', '#26282c', '#26303c', true);
  SPR.semi   = drawSemi();
  SPR.pine = drawPine(); SPR.tree = drawTree(); SPR.palm = drawPalm();
  SPR.cactus = drawCactus(); SPR.deadtree = drawDeadTree(); SPR.mesa = drawMesa();
  SPR.boulder = drawBoulder(); SPR.barn = drawBarn(); SPR.silo = drawSilo();
  SPR.shack = drawShack();
  SPR.limitSign = drawLimitSign();
  SPR.gasSign = drawPoleSign('GAS', '#c8442c');
  SPR.mechSign = drawPoleSign('FIX', '#2b5d8f');
  SPR.station = drawStation(); SPR.shop = drawShop(); SPR.skyline = drawSkyline();
  SPR.pothole = drawPothole(); SPR.garbage = drawGarbage();
  SPR.exitSignR = drawExitSign(1);
  SPR.exitSignL = drawExitSign(-1);
  SPR.svc8 = drawServiceSign('GAS · FOOD', 'EXIT 8 MILES');
  SPR.svc4R = drawServiceSign('GAS', '4 MILES — RIGHT');
  SPR.svc4L = drawServiceSign('GAS', '4 MILES — LEFT');
  SPR.svcNextR = drawServiceSign('GAS', 'NEXT RIGHT');
  SPR.svcNextL = drawServiceSign('GAS', 'NEXT LEFT');
  SPR.msvc8 = drawServiceSign('MECHANIC', 'EXIT 8 MILES', 'wrench');
  SPR.msvc4R = drawServiceSign('MECHANIC', '4 MILES — RIGHT', 'wrench');
  SPR.msvc4L = drawServiceSign('MECHANIC', '4 MILES — LEFT', 'wrench');
  SPR.msvcNextR = drawServiceSign('MECHANIC', 'NEXT RIGHT', 'wrench');
  SPR.msvcNextL = drawServiceSign('MECHANIC', 'NEXT LEFT', 'wrench');
  SPR.billboards = BILLBOARD_TEXTS.map(t => drawBillboard(t));
  SPR.overpass = drawOverpass();
  SPR.truss = drawTruss();
  SPR.suspTower = drawSuspTower();
  SPR.urban = [drawHouse(0), drawHouse(1), drawUrbanBlock(0), drawUrbanBlock(1)];
}

/* ---------------------------------------------------------- *
 * Global state
 * ---------------------------------------------------------- */
const state = {
  screen: 'title',       // title | garage | map | drive
  paused: false,
  modalOpen: false,
  race: null,            // { def, current, path[], clock, startClock, legsDone }
  leg: null,             // active driving leg
  car: null,             // resolved car stats (see resolveCar)
  pendingRace: null,
  garage: { carId: 'vantage', colorId: 'red' },
  keys: {},
  mapHover: null,
  bgOffset: 0,
  stars: [],
};
try {
  const saved = JSON.parse(localStorage.getItem('gacrr.garage') || 'null');
  if (saved && CARS.some(c => c.id === saved.carId)) state.garage = saved;
} catch (e) { /* keep defaults */ }
for (let i = 0; i < 110; i++) state.stars.push([Math.random(), Math.random() * 0.55, rand(0.4, 1)]);

const cvs = { game: null, map: null, gctx: null, mctx: null };

/* ---------------------------------------------------------- *
 * Modal system (per house rules: modals, never alert())
 * ---------------------------------------------------------- */
function showModal({ title, sub, body, buttons, tone }) {
  const root = document.getElementById('modal-root');
  root.innerHTML = '';
  const back = document.createElement('div'); back.className = 'modal-backdrop';
  const box = document.createElement('div'); box.className = 'modal' + (tone ? ' modal-' + tone : '');
  box.innerHTML =
    `<div class="modal-head"><h2>${title}</h2>${sub ? `<p class="modal-sub">${sub}</p>` : ''}</div>` +
    `<div class="modal-body">${body || ''}</div>`;
  const foot = document.createElement('div'); foot.className = 'modal-foot';
  for (const b of buttons) {
    const btn = document.createElement('button');
    btn.className = 'btn ' + (b.class || 'btn-primary');
    btn.textContent = b.label;
    btn.onclick = () => { hideModal(); if (b.cb) b.cb(); };
    foot.appendChild(btn);
  }
  box.appendChild(foot);
  back.appendChild(box); root.appendChild(back);
  state.modalOpen = true;
  const first = foot.querySelector('button'); if (first) first.focus();
}
function hideModal() {
  document.getElementById('modal-root').innerHTML = '';
  state.modalOpen = false;
}

/* ---------------------------------------------------------- *
 * Screens
 * ---------------------------------------------------------- */
function showScreen(name) {
  state.screen = name;
  for (const s of ['title', 'garage', 'map', 'drive'])
    document.getElementById('screen-' + s).classList.toggle('active', s === name);
}

/* ---------- Title ---------- */
function buildTitle() {
  const list = document.getElementById('race-list');
  list.innerHTML = '';
  for (const race of RACES) {
    const rec = recordFor(race);
    const el = document.createElement('button');
    el.className = 'race-card';
    el.innerHTML =
      `<span class="race-route">${CITIES[race.from].name} → ${CITIES[race.to].name}</span>` +
      `<span class="race-name">${race.name}</span>` +
      `<span class="race-blurb">${race.blurb}</span>` +
      `<span class="race-record">RECORD ${Math.floor(rec)}h ${String(Math.round((rec % 1) * 60)).padStart(2, '0')}m</span>`;
    el.onclick = () => { AudioSys.init(); openGarage(race); };
    list.appendChild(el);
  }

  const rlist = document.getElementById('real-route-list');
  rlist.innerHTML = '';
  for (const rt of REAL_ROUTES) {
    const def = realRouteDef(rt);
    const rec = recordFor(def);
    const estMin = Math.round(rt.miles * 0.12 / 5) * 5;   // ≈ real minutes at ~100 mph avg
    const el = document.createElement('button');
    el.className = 'race-card real-card';
    el.innerHTML =
      `<span class="race-route">${CITIES[rt.from].name} → ${CITIES[rt.to].name} · ${rt.highway}</span>` +
      `<span class="race-name">${rt.name}</span>` +
      `<span class="race-blurb">${rt.blurb}</span>` +
      `<span class="race-record">RECORD ${Math.floor(rec)}h ${String(Math.round((rec % 1) * 60)).padStart(2, '0')}m · ${rt.miles} REAL MILES · ≈${estMin} MIN AT THE WHEEL</span>`;
    el.onclick = () => { AudioSys.init(); openGarage(def); };
    rlist.appendChild(el);
  }
}

/* wrap a baked real route in a race definition */
function realRouteDef(rt) {
  return {
    id: rt.id, name: rt.name, from: rt.from, to: rt.to,
    par: rt.par, blurb: rt.blurb, startHour: rt.startHour,
    real: true, route: rt,
  };
}

/* ---------- Garage ---------- */
const PERK_LABEL = {
  radar: 'Long-range radar detector',
  offroad: 'Barely slowed by the shoulder',
  tough: 'Shrugs off collisions',
};

function statTicks(label, n) {
  let t = `<span class="stat-row"><i>${label}</i>`;
  for (let i = 1; i <= 5; i++) t += `<b${i <= n ? ' class="on"' : ''}></b>`;
  return t + '</span>';
}
function topRating(mph) { return mph >= 190 ? 5 : mph >= 175 ? 4 : mph >= 155 ? 3 : mph >= 145 ? 2 : 1; }

function buildGarage() {
  const grid = document.getElementById('garage-grid');
  grid.innerHTML = '';
  for (const car of CARS) {
    const card = document.createElement('button');
    card.className = 'car-card';
    card.dataset.car = car.id;
    card.innerHTML =
      `<canvas class="car-preview" width="128" height="104"></canvas>
       <span class="car-name">${car.name}</span>
       <span class="car-top">${car.top} MPH</span>
       <span class="car-stats">${statTicks('SPD', topRating(car.top))}${statTicks('ACC', car.accel)}${statTicks('GRP', car.handling)}${statTicks('MPG', car.econ)}</span>
       <span class="car-blurb">${car.blurb}</span>
       ${car.perk ? `<span class="car-perk">★ ${PERK_LABEL[car.perk]}</span>` : '<span class="car-perk none">&nbsp;</span>'}`;
    card.onclick = () => {
      state.garage.carId = car.id;
      AudioSys.init(); AudioSys.beep(520, 0.04, 0.04);
      refreshGarage();
    };
    grid.appendChild(card);
  }

  const sw = document.getElementById('garage-colors');
  sw.innerHTML = '';
  for (const col of CAR_COLORS) {
    const b = document.createElement('button');
    b.className = 'swatch';
    b.dataset.color = col.id;
    b.style.background = col.hex;
    b.title = col.name;
    b.setAttribute('aria-label', col.name);
    b.onclick = () => {
      state.garage.colorId = col.id;
      AudioSys.beep(700, 0.04, 0.04);
      refreshGarage();
    };
    sw.appendChild(b);
  }

  document.getElementById('garage-back').onclick = () => showScreen('title');
  document.getElementById('garage-start').onclick = launchRace;
}

function garageColorHex() {
  const col = CAR_COLORS.find(c => c.id === state.garage.colorId);
  return col ? col.hex : CAR_COLORS[0].hex;
}

function refreshGarage() {
  const hex = garageColorHex();
  document.querySelectorAll('.car-card').forEach(card => {
    const def = CARS.find(c => c.id === card.dataset.car);
    const selected = def.id === state.garage.carId;
    card.classList.toggle('selected', selected);
    const cv = card.querySelector('.car-preview'), g = cv.getContext('2d');
    const colHex = selected ? hex : CAR_COLORS.find(c => c.id === def.color).hex;
    g.clearRect(0, 0, cv.width, cv.height);
    g.drawImage(drawVehicle(def.shape, colHex).c, 0, 0);
  });
  document.querySelectorAll('.swatch').forEach(s =>
    s.classList.toggle('selected', s.dataset.color === state.garage.colorId));
  const def = CARS.find(c => c.id === state.garage.carId);
  const col = CAR_COLORS.find(c => c.id === state.garage.colorId);
  document.getElementById('garage-start').textContent =
    `Hit the road — ${col ? col.name + ' ' : ''}${def.name}`;
}

function openGarage(raceDef) {
  state.pendingRace = raceDef;
  document.getElementById('garage-race').textContent =
    `${raceDef.name}: ${CITIES[raceDef.from].name} → ${CITIES[raceDef.to].name}`;
  refreshGarage();
  showScreen('garage');
}

function resolveCar() {
  const def = CARS.find(c => c.id === state.garage.carId) || CARS[0];
  const hex = garageColorHex();
  const maxHi = def.top * 100;
  return {
    def, hex,
    maxHi,
    maxLo: maxHi * 0.52,
    accelLo: 3800 + def.accel * 450,
    accelHi: 1450 + def.accel * 270,
    steerMul: 0.82 + def.handling * 0.07,
    burnMul: 1.36 - def.econ * 0.13,
    radarSegs: def.perk === 'radar' ? 420 : 260,
    offroad: def.perk === 'offroad',
    tough: def.perk === 'tough',
  };
}

function launchRace() {
  localStorage.setItem('gacrr.garage', JSON.stringify(state.garage));
  state.car = resolveCar();
  setPlayerSprites(drawVehicle(state.car.def.shape, state.car.hex));
  document.getElementById('hud-car').textContent = state.car.def.name.toUpperCase();
  startRace(state.pendingRace);
}

function startRace(raceDef) {
  const startClock = (raceDef.startHour ?? 8) * 3600;
  state.race = {
    def: raceDef,
    current: raceDef.from,
    path: [raceDef.from],
    clock: startClock,
    startClock,
    clockScale: raceDef.real ? REAL_CLOCK_SCALE : CLOCK_SCALE,
    legsDone: 0,
    tickets: 0,
    crashes: 0,
  };
  if (raceDef.real) enterRealMap(); else enterMap();
}

/* ---------- Map screen ---------- */
function neighborsOf(cityId) {
  const out = [];
  for (const [a, b, miles, region] of ROADS) {
    if (a === cityId) out.push({ to: b, miles, region });
    else if (b === cityId) out.push({ to: a, miles, region });
  }
  return out;
}

function rollWeather(region) {
  const w = REGIONS[region].weather;
  let r = Math.random();
  for (const kind of ['snow', 'sleet', 'rain', 'fog']) {
    const p = w[kind] || 0;
    if (r < p) return kind;
    r -= p;
  }
  return 'clear';
}

/* how much of the tires' grip survives the weather */
const WEATHER_GRIP = { clear: 1, fog: 0.92, rain: 0.78, sleet: 0.65, snow: 0.55 };
/* hard cap on top speed by weather */
const WEATHER_CAP = { clear: 1, fog: 0.96, rain: 0.93, sleet: 0.86, snow: 0.78 };

function enterMap() {
  const race = state.race;
  // roll a forecast per adjacent highway; the forecast IS the weather you get
  race.forecast = {};
  for (const n of neighborsOf(race.current))
    race.forecast[n.to] = rollWeather(n.region);
  state.mapHover = null;
  document.querySelector('.atlas-title').textContent = 'ROAD ATLAS — UNITED STATES';
  document.querySelector('.atlas-note').textContent = 'click a circled city to drive that leg';
  showScreen('map');
  updateMapPanel();
}

function updateMapPanel() {
  const race = state.race;
  document.getElementById('map-race-name').textContent = race.def.name;
  document.getElementById('map-route').textContent =
    `${CITIES[race.def.from].name} → ${CITIES[race.def.to].name}`;
  document.getElementById('map-elapsed').textContent = fmtDuration(race.clock - race.startClock);
  document.getElementById('map-clock').textContent = `Day ${Math.floor(race.clock / 86400) + 1}, ${fmtClock(race.clock)}`;
  const rec = recordFor(race.def);
  document.getElementById('map-record').textContent = `${Math.floor(rec)}h ${String(Math.round((rec % 1) * 60)).padStart(2, '0')}m`;

  const legs = document.getElementById('map-legs');
  legs.innerHTML = '';
  const WLABEL = { clear: 'Clear', rain: 'Rain', snow: 'Snow', sleet: 'Sleet', fog: 'Fog' };
  for (const n of neighborsOf(race.current)) {
    const li = document.createElement('button');
    li.className = 'leg-option' + (race.forecast[n.to] !== 'clear' ? ' leg-weather' : '');
    li.innerHTML = `<b>${CITIES[n.to].name}</b><span>${n.miles} mi · ${REGIONS[n.region].label} · ${WLABEL[race.forecast[n.to]]}</span>`;
    li.onmouseenter = () => { state.mapHover = n.to; };
    li.onmouseleave = () => { if (state.mapHover === n.to) state.mapHover = null; };
    li.onclick = () => beginLeg(n);
    legs.appendChild(li);
  }
}

function mapClickTarget(ev) {
  const canvas = cvs.map, rect = canvas.getBoundingClientRect();
  const mx = (ev.clientX - rect.left) * canvas.width / rect.width;
  const my = (ev.clientY - rect.top) * canvas.height / rect.height;
  if (state.race.def.real) {
    const P = state.realProj;
    if (P && (mx - P.end[0]) ** 2 + (my - P.end[1]) ** 2 < 22 ** 2) return realLegDef();
    return null;
  }
  for (const n of neighborsOf(state.race.current)) {
    const c = CITIES[n.to];
    if ((mx - c.x) ** 2 + (my - c.y) ** 2 < 18 ** 2) return n;
  }
  return null;
}

function renderMap(t) {
  const g = cvs.mctx, W = cvs.map.width, H = cvs.map.height;
  const race = state.race;
  g.fillStyle = '#e9dfc8'; g.fillRect(0, 0, W, H);
  // paper grain
  g.fillStyle = 'rgba(120,100,60,0.05)';
  for (let i = 0; i < 40; i++) g.fillRect((i * 197) % W, (i * 431) % H, 90, 1);

  // land
  g.beginPath();
  US_OUTLINE.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.closePath();
  g.fillStyle = '#f2ead6'; g.fill();
  g.strokeStyle = '#5b5340'; g.lineWidth = 2.5; g.stroke();
  g.fillStyle = '#c8d4d2';
  for (const lake of GREAT_LAKES) {
    g.beginPath(); lake.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.closePath(); g.fill();
  }

  // highways
  const traveled = new Set();
  for (let i = 0; i + 1 < race.path.length; i++)
    traveled.add([race.path[i], race.path[i + 1]].sort().join('|'));
  for (const [a, b] of ROADS) {
    const A = CITIES[a], B = CITIES[b];
    const key = [a, b].sort().join('|');
    const isTrav = traveled.has(key);
    const isNext = (a === race.current || b === race.current);
    g.beginPath(); g.moveTo(A.x, A.y); g.lineTo(B.x, B.y);
    if (isTrav) { g.strokeStyle = '#12633f'; g.lineWidth = 4.5; }
    else if (isNext) { g.strokeStyle = '#a4402e'; g.lineWidth = 2.6; }
    else { g.strokeStyle = 'rgba(90,80,60,0.55)'; g.lineWidth = 1.6; }
    g.stroke();
  }

  // cities
  const pulse = 0.5 + 0.5 * Math.sin(t / 280);
  for (const id in CITIES) {
    const c = CITIES[id];
    if (c.hidden) continue;                       // real-route-only endpoints
    const isCur = id === race.current;
    const isDest = id === race.def.to;
    const isNext = neighborsOf(race.current).some(n => n.to === id);
    const hovered = state.mapHover === id;

    if (isNext) {
      g.beginPath(); g.arc(c.x, c.y, 11 + pulse * 4, 0, 7);
      g.strokeStyle = hovered ? '#a4402e' : 'rgba(164,64,46,0.7)';
      g.lineWidth = hovered ? 3.5 : 2; g.stroke();
    }
    g.beginPath(); g.arc(c.x, c.y, isCur || isDest ? 6.5 : 4, 0, 7);
    g.fillStyle = isCur ? '#12633f' : isDest ? '#a4402e' : '#4b4436';
    g.fill();
    if (isDest) {                                  // destination star burst
      g.strokeStyle = '#a4402e'; g.lineWidth = 2;
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 4 + Math.PI / 8;
        g.beginPath();
        g.moveTo(c.x + Math.cos(a) * 9, c.y + Math.sin(a) * 9);
        g.lineTo(c.x + Math.cos(a) * 14, c.y + Math.sin(a) * 14);
        g.stroke();
      }
    }
    g.font = (isCur || isDest || isNext) ? 'bold 13px "Arial Narrow", Arial' : '11px "Arial Narrow", Arial';
    g.fillStyle = '#3a3428';
    g.textAlign = 'center';
    const above = c.y < 130 || ['stlouis', 'dallas', 'vegas'].includes(id);
    g.fillText(CITIES[id].name.toUpperCase(), c.x, above ? c.y - 12 : c.y + 20);
  }

  // compass + title cartouche
  g.strokeStyle = '#5b5340'; g.lineWidth = 1.5;
  g.beginPath(); g.arc(905, 90, 22, 0, 7); g.stroke();
  g.beginPath(); g.moveTo(905, 74); g.lineTo(900, 96); g.lineTo(905, 90); g.lineTo(910, 96); g.closePath();
  g.fillStyle = '#a4402e'; g.fill();
  g.fillStyle = '#3a3428'; g.font = 'bold 12px Arial'; g.textAlign = 'center';
  g.fillText('N', 905, 68);

  cvs.map.style.cursor = state.mapHover ? 'pointer' : 'default';
}

/* ---------- Real-route map: zoomed atlas page of one actual highway ---------- */
function enterRealMap() {
  const race = state.race, rt = race.def.route;
  race.forecast = { [race.def.to]: rollWeather(rt.region) };
  state.mapHover = null;
  document.querySelector('.atlas-title').textContent =
    `ROAD ATLAS — ${rt.highway} · ${CITIES[rt.from].name.toUpperCase()} TO ${CITIES[rt.to].name.toUpperCase()}`;
  document.querySelector('.atlas-note').textContent = 'the true shape of the highway — click the destination to drive';
  showScreen('map');
  updateRealMapPanel();
}

function realLegDef() {
  const rt = state.race.def.route;
  return { to: rt.to, miles: rt.miles, region: rt.region, route: rt };
}

function updateRealMapPanel() {
  const race = state.race, rt = race.def.route;
  document.getElementById('map-race-name').textContent = race.def.name;
  document.getElementById('map-route').textContent =
    `${CITIES[rt.from].name} → ${CITIES[rt.to].name} — the real ${rt.highway.split(' ')[0]}`;
  document.getElementById('map-elapsed').textContent = fmtDuration(race.clock - race.startClock);
  document.getElementById('map-clock').textContent = `Day 1, ${fmtClock(race.clock)}`;
  const rec = recordFor(race.def);
  document.getElementById('map-record').textContent =
    `${Math.floor(rec)}h ${String(Math.round((rec % 1) * 60)).padStart(2, '0')}m`;

  const legs = document.getElementById('map-legs');
  legs.innerHTML = '';
  const WLABEL = { clear: 'Clear', rain: 'Rain', snow: 'Snow', sleet: 'Sleet', fog: 'Fog' };
  const wx = race.forecast[rt.to];
  const li = document.createElement('button');
  li.className = 'leg-option' + (wx !== 'clear' ? ' leg-weather' : '');
  const forkNote = rt.fork && rt.fork.branch ? ' · two ways in — watch the split' : '';
  li.innerHTML = `<b>Drive ${rt.highway}</b>` +
    `<span>${rt.miles} real mi · ${REGIONS[rt.region].label} · ${WLABEL[wx]} · time runs 5× real${forkNote}</span>`;
  li.onmouseenter = () => { state.mapHover = rt.to; };
  li.onmouseleave = () => { if (state.mapHover === rt.to) state.mapHover = null; };
  li.onclick = () => beginLeg(realLegDef());
  legs.appendChild(li);
}

/* project route geo into canvas space; cached per route */
function realProjection(rt, W, H) {
  if (state.realProj && state.realProj.id === rt.id) return state.realProj;
  const PAD = 86;
  let minLon = 1e9, maxLon = -1e9, minLat = 1e9, maxLat = -1e9;
  for (const [lon, lat] of rt.geo) {
    minLon = Math.min(minLon, lon); maxLon = Math.max(maxLon, lon);
    minLat = Math.min(minLat, lat); maxLat = Math.max(maxLat, lat);
  }
  const kx = Math.cos(((minLat + maxLat) / 2) * Math.PI / 180);
  const scale = Math.min(
    (W - 2 * PAD) / ((maxLon - minLon) * kx || 1e-9),
    (H - 2 * PAD) / ((maxLat - minLat) || 1e-9));
  const ox = (W - (maxLon - minLon) * kx * scale) / 2;
  const oy = (H - (maxLat - minLat) * scale) / 2;
  const proj = ([lon, lat]) => [
    ox + (lon - minLon) * kx * scale,
    H - oy - (lat - minLat) * scale,
  ];
  /* cumulative miles along the polyline, so mileposts land where they belong */
  const cumMi = [0];
  for (let i = 1; i < rt.geo.length; i++) {
    const dLat = rt.geo[i][1] - rt.geo[i - 1][1];
    const dLon = (rt.geo[i][0] - rt.geo[i - 1][0]) * kx;
    cumMi.push(cumMi[i - 1] + 69 * Math.hypot(dLat, dLon));
  }
  const pts = rt.geo.map(proj);
  const atMile = mi => {
    const target = mi / rt.miles * cumMi[cumMi.length - 1];
    let i = 0;
    while (i < cumMi.length - 2 && cumMi[i + 1] < target) i++;
    const t = clamp((target - cumMi[i]) / ((cumMi[i + 1] - cumMi[i]) || 1e-9), 0, 1);
    return [lerp(pts[i][0], pts[i + 1][0], t), lerp(pts[i][1], pts[i + 1][1], t)];
  };
  state.realProj = {
    id: rt.id, proj, scale, kx, pts, atMile,
    start: pts[0], end: pts[pts.length - 1],
    minLon, maxLon, minLat, maxLat,
  };
  return state.realProj;
}

function drawShield(g, x, y, num) {
  g.save(); g.translate(x - 17, y - 18); g.scale(0.6, 0.6);
  g.beginPath();
  g.moveTo(30, 2); g.bezierCurveTo(38, 8, 50, 8, 56, 6);
  g.bezierCurveTo(58, 26, 52, 46, 30, 58);
  g.bezierCurveTo(8, 46, 2, 26, 4, 6);
  g.bezierCurveTo(10, 8, 22, 8, 30, 2);
  g.fillStyle = '#2b5d8f'; g.fill();
  g.strokeStyle = '#f2f0e8'; g.lineWidth = 3; g.stroke();
  g.beginPath();
  g.moveTo(4.6, 13); g.lineTo(55.4, 13); g.lineTo(56, 6);
  g.bezierCurveTo(50, 8, 38, 8, 30, 2);
  g.bezierCurveTo(22, 8, 10, 8, 4, 6);
  g.closePath(); g.fillStyle = '#c8442c'; g.fill();
  g.fillStyle = '#f2f0e8'; g.font = 'bold 24px Arial'; g.textAlign = 'center';
  g.fillText(num, 30, 44);
  g.restore();
}

function renderRealRouteMap(t) {
  const g = cvs.mctx, W = cvs.map.width, H = cvs.map.height;
  const race = state.race, rt = race.def.route;
  const P = realProjection(rt, W, H);

  g.fillStyle = '#e9dfc8'; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(120,100,60,0.05)';
  for (let i = 0; i < 40; i++) g.fillRect((i * 197) % W, (i * 431) % H, 90, 1);

  /* lat/lon graticule every half degree */
  g.strokeStyle = 'rgba(90,80,60,0.18)'; g.lineWidth = 1;
  g.fillStyle = 'rgba(90,80,60,0.55)'; g.font = '10px "Arial Narrow", Arial';
  for (let lat = Math.ceil(P.minLat * 2) / 2; lat <= P.maxLat; lat += 0.5) {
    const [, y] = P.proj([P.minLon, lat]);
    g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
    g.textAlign = 'left'; g.fillText(`${lat.toFixed(1)}°N`, 6, y - 3);
  }
  for (let lon = Math.ceil(P.minLon * 2) / 2; lon <= P.maxLon; lon += 0.5) {
    const [x] = P.proj([lon, P.minLat]);
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke();
    g.textAlign = 'center'; g.fillText(`${Math.abs(lon).toFixed(1)}°W`, x, H - 6);
  }

  /* alternate branches first (the longer way), dashed under the main line */
  g.lineJoin = 'round'; g.lineCap = 'round';
  if (rt.branches) {
    for (const k in rt.branches) {
      const bpts = rt.branches[k].geo.map(P.proj);
      g.setLineDash([8, 7]);
      g.beginPath(); bpts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
      g.strokeStyle = '#5b5340'; g.lineWidth = 5; g.stroke();
      g.strokeStyle = '#8a7a4a'; g.lineWidth = 2.6; g.stroke();
      g.setLineDash([]);
    }
  }

  /* the real highway: casing + red fill, true shape */
  g.beginPath();
  P.pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.strokeStyle = '#5b5340'; g.lineWidth = 7.5; g.stroke();
  g.strokeStyle = '#a4402e'; g.lineWidth = 4; g.stroke();

  /* towns along the route */
  g.font = '11px "Arial Narrow", Arial';
  rt.towns.forEach((tw, i) => {
    const pt = P.atMile(tw.mi);
    g.beginPath(); g.arc(pt[0], pt[1], 3, 0, 7);
    g.fillStyle = '#f2ead6'; g.fill();
    g.strokeStyle = '#4b4436'; g.lineWidth = 1.5; g.stroke();
    const side = i % 2 ? -1 : 1;
    g.fillStyle = '#3a3428'; g.textAlign = side > 0 ? 'left' : 'right';
    g.fillText(`${tw.name.toUpperCase()} · MP ${tw.mi}`, pt[0] + side * 9, pt[1] + 4);
  });

  /* endpoints */
  const pulse = 0.5 + 0.5 * Math.sin(t / 280);
  const hovered = state.mapHover === rt.to;
  g.beginPath(); g.arc(P.start[0], P.start[1], 6.5, 0, 7);
  g.fillStyle = '#12633f'; g.fill();
  g.beginPath(); g.arc(P.end[0], P.end[1], 11 + pulse * 4, 0, 7);
  g.strokeStyle = hovered ? '#a4402e' : 'rgba(164,64,46,0.7)';
  g.lineWidth = hovered ? 3.5 : 2; g.stroke();
  g.beginPath(); g.arc(P.end[0], P.end[1], 6.5, 0, 7);
  g.fillStyle = '#a4402e'; g.fill();
  g.strokeStyle = '#a4402e'; g.lineWidth = 2;
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 4 + Math.PI / 8;
    g.beginPath();
    g.moveTo(P.end[0] + Math.cos(a) * 9, P.end[1] + Math.sin(a) * 9);
    g.lineTo(P.end[0] + Math.cos(a) * 14, P.end[1] + Math.sin(a) * 14);
    g.stroke();
  }
  g.fillStyle = '#3a3428'; g.textAlign = 'center';
  g.font = 'bold 14px "Arial Narrow", Arial';
  g.fillText(CITIES[rt.from].name.toUpperCase(), P.start[0], P.start[1] + 24);
  g.fillText(CITIES[rt.to].name.toUpperCase() + ' — CLICK TO DRIVE', P.end[0], P.end[1] - 18);

  /* interstate shield, at whichever milepost is clearest of town labels */
  let shieldMi = rt.miles / 2, bestGap = -1;
  for (const f of [0.28, 0.38, 0.5, 0.62, 0.72]) {
    const mi = rt.miles * f;
    const gap = Math.min(...rt.towns.map(tw => Math.abs(tw.mi - mi)));
    if (gap > bestGap) { bestGap = gap; shieldMi = mi; }
  }
  const mid = P.atMile(shieldMi);
  drawShield(g, mid[0] + 30, mid[1], rt.shield);

  /* scale bar: 25 miles */
  const miPerDegLat = 69;
  const px25 = (25 / miPerDegLat) * P.scale;
  g.strokeStyle = '#3a3428'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(40, H - 34); g.lineTo(40 + px25, H - 34); g.stroke();
  g.beginPath(); g.moveTo(40, H - 40); g.lineTo(40, H - 28); g.stroke();
  g.beginPath(); g.moveTo(40 + px25, H - 40); g.lineTo(40 + px25, H - 28); g.stroke();
  g.font = '11px "Arial Narrow", Arial'; g.textAlign = 'left';
  g.fillText('25 MILES — TRUE SHAPE, OPENSTREETMAP', 40, H - 46);

  /* compass */
  g.strokeStyle = '#5b5340'; g.lineWidth = 1.5;
  g.beginPath(); g.arc(905, 90, 22, 0, 7); g.stroke();
  g.beginPath(); g.moveTo(905, 74); g.lineTo(900, 96); g.lineTo(905, 90); g.lineTo(910, 96); g.closePath();
  g.fillStyle = '#a4402e'; g.fill();
  g.fillStyle = '#3a3428'; g.font = 'bold 12px Arial'; g.textAlign = 'center';
  g.fillText('N', 905, 68);

  cvs.map.style.cursor = hovered ? 'pointer' : 'default';
}

/* ---------------------------------------------------------- *
 * Leg construction — procedural highway
 * ---------------------------------------------------------- */
function beginLeg(n, carry) {
  const race = state.race;
  const weather = race.forecast[n.to] || 'clear';
  const region = REGIONS[n.region];
  /* real routes run at 5× time, so each mile is 12× longer in world units */
  const segPerMile = n.route ? Math.round(360000 / (REAL_CLOCK_SCALE * SEG_LEN)) : SEG_PER_MILE;
  const finishSegs = Math.round(n.miles * segPerMile);
  /* world-length in "arcade miles" — keeps traffic/hazard/trap density per
     second of driving the same in both modes */
  const effMiles = n.miles * segPerMile / SEG_PER_MILE;

  const leg = {
    to: n.to, miles: n.miles, regionId: n.region, region, weather,
    route: n.route || null, highway: n.route ? n.route.highway : null,
    baseElev: n.route ? n.route.elevFt[0] : 0,
    segPerMile, upm: segPerMile * SEG_LEN,
    segments: [],
    trackLen: 0, finishZ: finishSegs * SEG_LEN,
    cars: [], cops: [], stops: [], hazards: [],
    position: 0, speed: 0, playerX: 0, gear: 'LO',
    fuel: 100, lowFuelWarned: false,
    damage: 0, wreckWarned: false, repairing: false,
    pullDir: Math.random() < 0.5 ? -1 : 1,   // which way bent alignment drags
    crashT: 0, crashCooldown: 0, busted: null, refueling: false,
    startClock: race.clock,
    banner: null, bannerT: 0,
    radarDist: Infinity,
  };
  if (carry) {                       // switching freeways mid-drive: keep the car's state
    leg.fuel = carry.fuel; leg.damage = carry.damage;
    leg.pullDir = carry.pullDir; leg.speed = carry.speed;
    leg.startClock = carry.startClock;
  }

  /* --- road geometry --- */
  const segs = leg.segments;
  const addSeg = (curve, y) => {
    const i = segs.length;
    segs.push({
      index: i, curve,
      p1: { world: { y: segs.length ? segs[i - 1].p2.world.y : 0, z: i * SEG_LEN }, camera: {}, screen: {} },
      p2: { world: { y, z: (i + 1) * SEG_LEN }, camera: {}, screen: {} },
      sprites: [], carIdx: [],
      clip: 0, fog: 1,
    });
  };
  const lastY = () => segs.length ? segs[segs.length - 1].p2.world.y : 0;
  const addRoad = (enter, hold, leave, curve, hillDy) => {
    const startY = lastY(), endY = startY + hillDy * SEG_LEN;
    const total = enter + hold + leave;
    for (let i = 0; i < enter; i++) addSeg(easeIn(0, curve, i / enter), easeInOut(startY, endY, i / total));
    for (let i = 0; i < hold; i++) addSeg(curve, easeInOut(startY, endY, (enter + i) / total));
    for (let i = 0; i < leave; i++) addSeg(easeInOut(curve, 0, i / leave), easeInOut(startY, endY, (enter + hold + i) / total));
  };

  /* real-elevation lookup in feet at any milepost (elevFt may be sampled
     finer than 1/mile — elevStep says how fine) */
  const sampleAt = (arr, x) => {
    const i = clamp(Math.floor(x), 0, arr.length - 1);
    const j = Math.min(i + 1, arr.length - 1);
    return lerp(arr[i], arr[j], clamp(x - i, 0, 1));
  };
  const E = n.route ? (mi => sampleAt(n.route.elevFt, mi / (n.route.elevStep || 1))) : null;

  if (n.route) {
    /* real geometry: curves[m] = signed deg of heading change in mile m,
       E(mi) = real elevation — sampled per segment */
    const e0 = E(0);
    for (let i = 0; i < finishSegs; i++) {
      const mi = (i + 0.5) / segPerMile;
      const curve = clamp(sampleAt(n.route.curves, mi - 0.5) * REAL_CURVE_GAIN, -5.4, 5.4);
      const y = (E((i + 1) / segPerMile) - e0) * REAL_ELEV_UNITS;
      addSeg(curve, y);
    }
  } else {
    addRoad(50, 60, 40, 0, 0);                                 // gentle start
    const curv = region.curviness, hill = region.hilliness;
    while (segs.length < finishSegs - 260) {
      const roll = Math.random();
      if (roll < 0.28) addRoad(randInt(60, 160), randInt(50, 220), randInt(60, 160), 0, rand(-28, 28) * hill);
      else if (roll < 0.5) addRoad(randInt(50, 90), randInt(40, 140), randInt(50, 90), rand(1.4, 4.6) * curv, rand(-14, 22) * hill);
      else if (roll < 0.72) addRoad(randInt(50, 90), randInt(40, 140), randInt(50, 90), -rand(1.4, 4.6) * curv, rand(-14, 22) * hill);
      else if (roll < 0.86) addRoad(randInt(40, 70), randInt(30, 70), randInt(40, 70), rand(2.4, 5.2) * curv, 0);
      else addRoad(randInt(80, 200), randInt(60, 180), randInt(80, 200), 0, 0);
    }
    // flat, straight run-in to the city
    addRoad(80, Math.max(40, finishSegs - segs.length - 160), 80, 0, -lastY() / SEG_LEN);
  }
  while (segs.length < finishSegs + 600) addSeg(0, lastY());
  leg.trackLen = segs.length * SEG_LEN;

  /* --- roadside scenery (real routes turn urban near their real towns,
         and mountainous where the real elevation profile climbs) --- */
  /* urban intensity 0..1: dense in the town core, fading out fast */
  const urbanAt = mi => {
    if (!n.route) return 0;
    const dEnd = Math.min(mi, n.miles - mi);
    let d = dEnd < 2.2 ? dEnd * 0.45 : Infinity;             // city cores at each end
    for (const tw of n.route.towns) d = Math.min(d, Math.abs(tw.mi - mi));
    return d < 1.0 ? 1 - d * 0.75 : 0;
  };
  const gradeAt = mi => E(mi + 0.5) - E(mi - 0.5);           // ft per mile, from real DEM
  const arid = n.region === 'desert' || n.region === 'plains';
  const rockPal = arid ? ['#96754e', '#a98a5e', '#7d5f42'] : ['#6f6a60', '#837d70', '#5b564d'];
  const rockWalls = n.route ? [drawRockWall(rockPal, 1), drawRockWall(rockPal, 2), drawRockWall(rockPal, 3)] : null;
  const peakSpr = n.route ? drawPeak(!arid, arid ? ['#8a6a48', '#a3825c'] : ['#5c6a74', '#6e7d88']) : null;
  let wallSide = Math.random() < 0.5 ? -1 : 1;
  let sIdx = randInt(20, 40);
  while (sIdx < finishSegs - 40) {
    const mmi = sIdx / segPerMile;
    if (n.route && Math.abs(gradeAt(mmi)) > 130) {
      /* mountain pass: rock cut hugs the inside of the bend, valley opens opposite */
      const cv = segs[sIdx].curve;
      if (cv > 0.4) wallSide = 1; else if (cv < -0.4) wallSide = -1;
      segs[sIdx].sprites.push({ spr: pick(rockWalls), offset: wallSide * rand(2.15, 3.0) });
      const r = Math.random();
      if (r < 0.28) segs[sIdx].sprites.push({ spr: peakSpr, offset: -wallSide * rand(4.5, 8) });
      else if (r < 0.55) segs[sIdx].sprites.push({ spr: arid ? SPR.boulder : SPR.pine, offset: -wallSide * rand(1.6, 2.6) });
      sIdx += randInt(5, 11);
    } else if (urbanAt(mmi) > 0 && Math.random() < urbanAt(mmi)) {
      const r = Math.random();
      const spr = r < 0.62 ? pick(SPR.urban) : r < 0.78 ? pick(SPR.billboards) : SPR.tree;
      const side = Math.random() < 0.5 ? -1 : 1;
      segs[sIdx].sprites.push({ spr, offset: side * rand(1.5, 3.2) });
      sIdx += randInt(7, 18);
    } else {
      const kind = pick(region.sprites);
      const spr = kind === 'billboard' ? pick(SPR.billboards) : SPR[kind];
      const side = Math.random() < 0.5 ? -1 : 1;
      const off = kind === 'mesa' ? rand(3.6, 6.5) : rand(1.35, 3.0);
      segs[sIdx].sprites.push({ spr, offset: side * off });
      sIdx += randInt(6, region === REGIONS.desert ? 26 : 16);
    }
  }

  /* --- real-route town mileage signs (green interstate guide signs) --- */
  if (n.route) {
    const towns = n.route.towns;
    const destName = CITIES[n.to].name;
    for (let k = 0; k < towns.length; k++) {
      const signMi = towns[k].mi - 2;
      if (signMi < 1) continue;
      const rows = [[towns[k].name, 2]];
      if (towns[k + 1]) rows.push([towns[k + 1].name, towns[k + 1].mi - signMi]);
      rows.push([destName, n.miles - signMi]);
      const at = Math.round(signMi * segPerMile);
      if (segs[at]) segs[at].sprites.push({ spr: drawDistanceSign(rows), offset: 1.55 });
      /* the town's water tower, standing off in the fields — but a real
         landmark at the same milepost gets the skyline to itself */
      const twMi = towns[k].mi + 0.3;
      const lmClose = (n.route.landmarks || []).some(lm => Math.abs(twMi - lm.mi) < 0.9);
      const twAt = Math.round(twMi * segPerMile);
      if (!lmClose && segs[twAt] && twAt < finishSegs - 200)
        segs[twAt].sprites.push({ spr: drawWaterTower(towns[k].name), offset: (k % 2 ? 1 : -1) * rand(2.5, 3.2) });
    }
    // periodic reassurance signs between towns: "SEATTLE 120"
    for (let mi = 20; mi < n.miles - 8; mi += 25) {
      const at = Math.round(mi * segPerMile) + 7;
      if (segs[at]) segs[at].sprites.push({ spr: drawDistanceSign([[destName, n.miles - mi]]), offset: 1.55 });
    }

    /* summit signs at real local maxima of the elevation profile */
    let lastSummit = -99;
    for (let m = 4; m < n.miles - 5; m++) {
      const e = E(m);
      if (e < E(m - 1) || e < E(m + 1) || m - lastSummit < 8) continue;
      let lmin = e, rmin = e;
      for (let k = Math.max(0, m - 10); k < m; k++) lmin = Math.min(lmin, E(k));
      for (let k = m + 1; k <= Math.min(n.miles, m + 10); k++) rmin = Math.min(rmin, E(k));
      if (Math.min(e - lmin, e - rmin) < 220) continue;      // needs real prominence
      lastSummit = m;
      const tn = towns.find(t => Math.abs(t.mi - m) < 4);
      const at = Math.round(m * segPerMile);
      if (segs[at]) segs[at].sprites.push({
        spr: drawSummitSign(tn ? tn.name : 'SUMMIT', Math.round(e)), offset: 1.5,
      });
    }

    /* yellow warnings where the real road drops hard */
    let clearAt = -1;
    for (let m = 2; m < n.miles - 4; m++) {
      if (m < clearAt) continue;
      if (E(m + 1) - E(m) > -150 || E(m + 2) - E(m + 1) > -90) continue;
      let len = 0, steepest = 0;
      while (m + len + 1 <= n.miles && E(m + len + 1) - E(m + len) < -60) {
        steepest = Math.max(steepest, E(m + len) - E(m + len + 1));
        len++;
      }
      const pct = Math.min(9, Math.max(3, Math.round(steepest / 52.8)));
      const at = Math.round((m - 0.35) * segPerMile);
      if (segs[at]) segs[at].sprites.push({ spr: drawGradeSign(pct, Math.max(1, len)), offset: 1.45 });
      clearAt = m + len + 3;
    }
  }

  /* --- service exits (gas + mechanic): signed ramp, apron, stop to use --- */
  const apronFrac = (i, st) => {
    if (i < st.pumpsStart) return clamp((i - st.rampStart) / (st.pumpsStart - st.rampStart), 0, 1);
    if (i <= st.pumpsEnd) return 1;
    return clamp(1 - (i - st.pumpsEnd) / (st.rampEnd - st.pumpsEnd), 0, 1);
  };
  const stopRanges = [];
  const makeStop = (type, z, label) => {
    const side = Math.random() < 0.5 ? -1 : 1;   // -1 left, +1 right
    const st = { type, label, rampStart: z, pumpsStart: z + 120, pumpsEnd: z + 170, rampEnd: z + 195, side, warned: false, missed: false };
    if (st.rampEnd >= finishSegs - 60 || z - 250 < 150) return;
    if (n.route && n.route.fork && Math.abs(z - n.route.fork.mi * segPerMile) < 950) return;
    leg.stops.push(st);
    stopRanges.push([z - 250, st.rampEnd + 15]);
    for (let i = Math.max(0, z - 250); i <= st.rampEnd + 15 && i < segs.length; i++)
      segs[i].sprites.length = 0;                // clear scenery around the facility
    for (let i = st.rampStart; i <= st.rampEnd && i < segs.length; i++) {
      segs[i].apronP1 = apronFrac(i, st);
      segs[i].apronP2 = apronFrac(i + 1, st);
      segs[i].apronSide = side;
    }
    const putS = (at, spr, off) => { if (segs[at]) segs[at].sprites.push({ spr, offset: off ?? 1.7 }); };
    const gas = type === 'gas';
    putS(z - 240, gas ? SPR.svc8 : SPR.msvc8);
    putS(z - 120, gas ? (side > 0 ? SPR.svc4R : SPR.svc4L) : (side > 0 ? SPR.msvc4R : SPR.msvc4L));
    putS(z - 45, gas ? (side > 0 ? SPR.svcNextR : SPR.svcNextL) : (side > 0 ? SPR.msvcNextR : SPR.msvcNextL));
    putS(z + 4, side > 0 ? SPR.exitSignR : SPR.exitSignL, side * 1.5);
    putS(st.pumpsStart + 6, gas ? SPR.gasSign : SPR.mechSign, side * 2.1);
    putS(st.pumpsStart + 16, gas ? SPR.station : SPR.shop, side * 2.8);
    if (label) putS(st.pumpsStart + 26, drawStationBoard(label), side * 2.3);
    putS(st.pumpsEnd + 10, gas ? SPR.gasSign : SPR.mechSign, side * 2.1);
  };
  const overlapsStop = (z) =>
    stopRanges.some(r => z - 250 < r[1] + 60 && z + 260 > r[0] - 60);

  if (n.route && (n.route.fuel || []).length) {
    /* real gas stations, chosen for ~9–22 mile spacing; where nothing real
       exists in the window (the Mojave, Utah's I-70 gap), the last station
       before the emptiness is it — just like the real road */
    const fuels = n.route.fuel;
    let cursor = -4, guard = 0;
    while (cursor < n.miles - 14 && guard++ < 160) {
      const lo = cursor + 9, hi = cursor + 22, center = cursor + 14;
      const usable = f => f.mi > cursor + 5 && f.mi < n.miles - 8;
      const inWin = fuels.filter(f => usable(f) && f.mi >= lo && f.mi <= hi);
      let pickF;
      if (inWin.length) {
        const score = f => Math.abs(f.mi - center) - (f.name ? 9 : 0);
        pickF = inWin.reduce((a, b) => score(a) <= score(b) ? a : b);
      } else {
        const before = fuels.filter(f => usable(f) && f.mi < lo);
        pickF = before[before.length - 1] || fuels.find(f => usable(f) && f.mi > hi);
      }
      if (!pickF) break;
      makeStop('gas', Math.round(pickF.mi * segPerMile), pickF.name || undefined);
      cursor = pickF.mi;
    }
  } else {
    let gasMile = rand(85, 120);
    while (gasMile < n.miles - 30) {
      makeStop('gas', Math.round(gasMile * segPerMile));
      gasMile += rand(100, 135);
    }
  }
  let mechMile = n.route ? rand(7, 16) : rand(55, 95);
  while (mechMile < n.miles - (n.route ? 10 : 30)) {
    let z = Math.round(mechMile * segPerMile);
    let guard = 0;
    while (overlapsStop(z) && guard++ < 10) z += 480;
    makeStop('mech', z);
    mechMile += n.route ? rand(9, 20) : rand(110, 150);
  }

  /* --- the real freeway split (I-25 / E-470): hold the signed side --- */
  if (n.route && n.route.fork) {
    const fk = n.route.fork;
    const F = Math.round(fk.mi * segPerMile), FEND = F + 170;
    if (F > 600 && FEND < finishSegs - 400) {
      leg.fork = {
        seg: F, end: FEND, keep: fk.keep, sign: fk.sign, missLabel: fk.missLabel,
        branchId: fk.branch || null,
        penaltyMin: fk.penaltyMin || 12, warned: false, done: false,
      };
      stopRanges.push([F - 900, FEND + 120]);        // keep hazards & exits clear
      const wrongSide = fk.keep === 'left' ? 1 : -1;
      for (let i = F; i <= FEND && i < segs.length; i++) {
        segs[i].apronP1 = Math.max(segs[i].apronP1 || 0, Math.min(1.6, (i - F) / 90));
        segs[i].apronP2 = Math.max(segs[i].apronP2 || 0, Math.min(1.6, (i + 1 - F) / 90));
        segs[i].apronSide = wrongSide;
      }
      const signSpr = drawForkSign(fk.sign, fk.missSign, fk.keep);
      for (const at of [F - 2 * segPerMile, F - Math.round(0.75 * segPerMile), F - 55])
        if (segs[at]) segs[at].sprites.push({ spr: signSpr, offset: 1.6 });
    }
  }

  /* --- real infrastructure: numbered exits, river bridges, overpasses --- */
  if (n.route) {
    const nearStops = (a, b) => stopRanges.some(r => b > r[0] - 80 && a < r[1] + 80);

    /* real exits — decorative ramps; the race stays on the interstate */
    for (const ex of n.route.exits || []) {
      const at = Math.round(ex.mi * segPerMile), rampEnd = at + 90;
      if (at < 400 || rampEnd > finishSegs - 300 || nearStops(at - 30, rampEnd)) continue;
      const advAt = at - segPerMile;                 // advance sign one real mile out
      if (segs[advAt] && !nearStops(advAt - 10, advAt + 10))
        segs[advAt].sprites.push({ spr: drawRealExitSign(ex.ref, ex.name, '1 MILE'), offset: 1.55 });
      segs[at - 14].sprites.push({ spr: drawRealExitSign(ex.ref, ex.name, 'arrow'), offset: 1.55 });
      segs[at + 2].sprites.push({ spr: SPR.exitSignR, offset: 1.5 });
      for (let i = at; i <= rampEnd && i < segs.length; i++) {
        const p = 0.8 * (i < at + 30 ? (i - at) / 30 : i > rampEnd - 30 ? (rampEnd - i) / 30 : 1);
        segs[i].apronP1 = Math.max(segs[i].apronP1 || 0, p);
        segs[i].apronP2 = Math.max(segs[i].apronP2 || 0, p);
        segs[i].apronSide = 1;
      }
    }

    /* real rivers: the road becomes a bridge deck over water */
    for (const rv of n.route.rivers || []) {
      const s0 = Math.round(rv.mi * segPerMile), s1 = Math.round((rv.mi + rv.len) * segPerMile);
      if (s0 < 300 || s1 > finishSegs - 250 || nearStops(s0 - 100, s1 + 100)) continue;
      for (let i = s0; i <= s1 && i < segs.length; i++) {
        segs[i].water = true;
        segs[i].sprites.length = 0;                  // nothing grows on a bridge
        segs[i].apronP1 = segs[i].apronP2 = 0;       // no exit ramps mid-river
      }
      /* big crossings get real steel: truss portals (the Interstate Bridge
         over the Columbia) or suspension towers (the Bay Bridge) */
      const style = rv.style || (rv.len >= 0.4 ? 'truss' : null);
      if (style === 'truss') {
        for (let i = s0 + 14; i < s1 - 8; i += 20)
          segs[i].sprites.push({ spr: SPR.truss, offset: 0 });
      } else if (style === 'suspension') {
        const span = s1 - s0;
        for (const f of [0.18, 0.5, 0.82])
          segs[s0 + Math.round(span * f)].sprites.push({ spr: SPR.suspTower, offset: 0 });
      }
      const sAt = s0 - Math.round(0.22 * segPerMile);
      if (segs[sAt] && !segs[sAt].water)
        segs[sAt].sprites.push({ spr: drawRiverSign(rv.name), offset: 1.45 });
    }

    /* real overpasses: side roads bridging the interstate — drive under them */
    for (const ov of n.route.overpasses || []) {
      const at = Math.round(ov.mi * segPerMile);
      if (at < 350 || at > finishSegs - 300 || nearStops(at - 40, at + 40)) continue;
      if (segs[at] && !segs[at].water) segs[at].sprites.push({ spr: SPR.overpass, offset: 0 });
    }

    /* recognizable landmarks at their true mileposts */
    for (const lm of n.route.landmarks || []) {
      const spr = getLandmark(lm.kind);
      const at = Math.round(lm.mi * segPerMile);
      if (!spr || !segs[at] || segs[at].water) continue;
      segs[at].sprites.push({ spr, offset: (lm.side || 1) * (lm.off || 2.5) });
    }
  }

  /* --- potholes & road debris (never inside service zones) --- */
  const hazardCount = Math.round(effMiles / 12);   // sparse — a surprise, not a slalom
  let hTries = 0;
  while (leg.hazards.length < hazardCount && hTries++ < hazardCount * 30) {
    const at = randInt(220, finishSegs - 60);
    if (segs[at].water) continue;                    // no potholes on bridge decks
    if (stopRanges.some(r => at > r[0] - 20 && at < r[1] + 20)) continue;
    const type = Math.random() < 0.55 ? 'pothole' : 'garbage';
    const offset = rand(-0.75, 0.75);
    leg.hazards.push({ z: at * SEG_LEN, offset, type, hit: false });
    segs[at].sprites.push({ spr: type === 'pothole' ? SPR.pothole : SPR.garbage, offset });
  }

  /* --- speed traps --- */
  /* speed traps: rarer per world-mile on real routes or they'd be nonstop */
  const copCount = Math.max(2, Math.round(effMiles / (n.route ? 170 : 85)));
  const copZone = [Math.round(finishSegs * 0.12), Math.round(finishSegs * 0.94)];
  let tries = 0;
  while (leg.cops.length < copCount && tries++ < 200) {
    const seg = randInt(copZone[0], copZone[1]);
    if (segs[seg].water) continue;                   // cruisers don't park on bridges
    if (leg.cops.some(c => Math.abs(c.seg - seg) < 420)) continue;
    const side = Math.random() < 0.6 ? 1 : -1;
    leg.cops.push({ seg, z: seg * SEG_LEN, side, busted: false });
    segs[seg].sprites.push({ spr: SPR.cop, offset: side * 1.32, isCop: true });
    const signAt = seg - randInt(90, 140);
    segs[signAt] && segs[signAt].sprites.push({ spr: SPR.limitSign, offset: 1.45 });
  }

  /* --- traffic --- */
  const carCount = clamp(Math.round(effMiles / 8), 16, n.route ? 400 : 95);
  const carSprites = [SPR.sedan1, SPR.sedan2, SPR.sedan3, SPR.sedan4, SPR.wagon];
  for (let i = 0; i < carCount; i++) {
    const isSemi = Math.random() < 0.18;
    const lane = pick([-0.62, 0, 0.62]);
    leg.cars.push({
      z: rand(0.015, 1) * leg.finishZ,
      offset: lane, target: lane, drawOff: lane,
      laneT: rand(1, 8), phase: rand(0, 6.28),
      speed: isSemi ? rand(5200, 6800) : rand(5600, 11000),
      spr: isSemi ? SPR.semi : pick(carSprites),
    });
  }

  /* --- city arrival dressing: this city's own skyline builds up --- */
  const fs = finishSegs;
  leg.cityScape = getCityScape(n.to);
  const scapeSpr = { c: leg.cityScape, worldW: 17000 };
  segs[fs - 320].sprites.push({ spr: SPR.skyline, offset: -3.8 });
  segs[fs - 270].sprites.push({ spr: SPR.skyline, offset: 4.0 });
  segs[fs - 180].sprites.push({ spr: scapeSpr, offset: -3.4 });
  segs[fs - 150].sprites.push({ spr: scapeSpr, offset: 3.6 });
  segs[fs - 2].sprites.push({ spr: drawBanner(CITIES[n.to].name), offset: 0 });

  leg.from = race.current;
  state.leg = leg;
  buildMinimap(leg);
  setBanner(`${CITIES[race.current].name}  →  ${CITIES[n.to].name} — ${n.miles} MILES`, 3.5);
  showScreen('drive');
}

function setBanner(text, secs, tone) {
  const leg = state.leg;
  if (!leg) return;
  leg.banner = text; leg.bannerT = secs; leg.bannerTone = tone || '';
}

/* ---------------------------------------------------------- *
 * Driving — update
 * ---------------------------------------------------------- */
function findSegment(leg, z) {
  return leg.segments[clamp(Math.floor(z / SEG_LEN), 0, leg.segments.length - 1)];
}

function gripOf(leg) {
  return WEATHER_GRIP[leg.weather] || 1;
}

function updateDrive(dt) {
  const leg = state.leg, race = state.race, k = state.keys;
  race.clock += dt * (race.clockScale || CLOCK_SCALE);

  const CAR = state.car;
  const grip = gripOf(leg);
  /* damage bleeds top speed away: -35% at 99%, hard 35 mph limp at 100% */
  let maxSpeed = (leg.gear === 'LO' ? CAR.maxLo : CAR.maxHi)
    * (WEATHER_CAP[leg.weather] || 1)
    * (1 - 0.0035 * Math.min(leg.damage, 100));
  if (leg.fuel <= 0) maxSpeed = Math.min(maxSpeed, 2600);
  if (leg.damage >= 100) maxSpeed = Math.min(maxSpeed, 3500);
  const sf = clamp(Math.abs(leg.speed) / CAR.maxHi, 0, 1);   // relative to this car's ceiling
  const sfA = clamp(Math.abs(leg.speed) / MAX_HI, 0, 1);     // absolute speed, for physics

  /* --- police bust sequence overrides control --- */
  if (leg.busted) {
    leg.busted.t += dt;
    leg.speed = Math.max(0, leg.speed + BRAKE * 0.55 * dt);
    leg.playerX = lerp(leg.playerX, 0.75, dt * 1.2);
    AudioSys.siren(true, dt);
    if (leg.speed < 60 && leg.busted.t > 1.2 && !leg.busted.ticketed) {
      leg.busted.ticketed = true;
      AudioSys.siren(false, dt);
      race.clock += TICKET_MIN * 60;
      race.tickets++;
      showModal({
        title: 'Pulled over',
        sub: 'The trooper takes his time walking up.',
        tone: 'ticket',
        body: `<p class="ticket-line">STATE PATROL — CITATION</p>
               <p>Clocked at <b>${Math.round(leg.busted.mph)} mph</b> in a ${SPEED_LIMIT} zone.</p>
               <p>Lecture, license check and paperwork cost you <b>${TICKET_MIN} minutes</b>.</p>`,
        buttons: [{ label: 'Yes, officer', cb: () => { leg.busted = null; } }],
      });
    }
  } else if (leg.crashT > 0) {
    /* --- crash spin --- */
    leg.crashT -= dt;
    leg.speed = Math.max(0, leg.speed - 14000 * dt);
  } else {
    /* --- normal control --- */
    const steer = (k.ArrowLeft || k.KeyA ? -1 : 0) + (k.ArrowRight || k.KeyD ? 1 : 0);
    leg.playerX += steer * dt * 2.1 * CAR.steerMul * (0.32 + 0.58 * sf) * grip;

    /* centrifugal force: sfA^1.5 so it bites at cruising speed, not just flat out.
       The tightest bends are unholdable at top speed — brake or get thrown off. */
    const seg = findSegment(leg, leg.position + PLAYER_Z);
    const sfPow = sfA * Math.sqrt(sfA);
    leg.playerX -= dt * sfPow * seg.curve * 0.62 * (2 - grip);

    /* road crown + crosswind wander: the car never tracks perfectly straight,
       so straights need constant small corrections (worse in rain/snow) */
    leg.wanderT = (leg.wanderT || 0) + dt;
    leg.playerX += (Math.sin(leg.wanderT * 0.8) * 0.6 + Math.sin(leg.wanderT * 2.7) * 0.4)
      * 0.25 * sfPow * (2 - grip) * (1 + leg.damage / 120) * dt;

    /* bent alignment: past ~25% damage the car steadily pulls to one side */
    const bent = Math.max(0, (leg.damage - 25) / 75);
    if (bent > 0)
      leg.playerX += leg.pullDir * Math.pow(bent, 1.3) * 0.55 * (0.3 + 0.7 * sfA) * dt;

    /* hydroplane / ice patches: random sideways slides on bad surfaces */
    if (grip < 0.9) {
      leg.slipT = (leg.slipT ?? rand(3, 8)) - dt;
      if (leg.slipT <= 0 && sfA > 0.3) {
        leg.slip = { dir: Math.random() < 0.5 ? -1 : 1, t: 0.5 };
        leg.slipT = rand(4, 10) * grip * 1.5;      // worse surface = more often
        setBanner(leg.weather === 'rain' ? 'HYDROPLANING!' : 'ICE!', 0.9, 'warn');
      }
      if (leg.slip && leg.slip.t > 0) {
        leg.slip.t -= dt;
        leg.playerX += leg.slip.dir * (1 - grip) * 2.6 * sfA * dt;
      }
    }

    if (k.ArrowUp || k.KeyW) {
      /* wheelspin: bad surfaces waste throttle */
      leg.speed += (leg.gear === 'LO' ? CAR.accelLo : CAR.accelHi) * (0.55 + 0.45 * grip) * dt;
    } else if (k.ArrowDown || k.KeyS) {
      /* brake to a stop; keep holding to back up (missed the pumps?) */
      leg.speed += (leg.speed > 0 ? BRAKE * grip : -2400) * dt;
    } else {
      leg.speed += (leg.speed > 0 ? COAST : -COAST) * dt;
      if (Math.abs(leg.speed) < 220) leg.speed = 0;
    }

    /* off the pavement — unless we're on a gas-exit apron (or driving the 4x4) */
    const apron = (seg.apronP1 || 0) * 1.1;
    const aSide = seg.apronSide || 1;
    const limR = 1 + (aSide > 0 ? apron : 0);
    const limL = 1 + (aSide < 0 ? apron : 0);
    const off = leg.playerX > limR || leg.playerX < -limL;
    const offCap = CAR.offroad ? OFFROAD_MAX * 1.75 : OFFROAD_MAX;
    if (off && leg.speed > offCap)
      leg.speed += (BRAKE / (CAR.offroad ? 3.2 : 1.6)) * dt;
    if (off && Math.abs(leg.speed) > 4000)
      leg.damage = Math.min(100, leg.damage + (CAR.offroad ? 0.4 : 0.9) * dt);
    leg.speed = clamp(leg.speed, -REVERSE_MAX, maxSpeed);
    leg.playerX = clamp(leg.playerX, -1.9, 1.9);
  }

  const prevPos = leg.position;
  leg.position = clamp(leg.position + leg.speed * dt, 0, leg.trackLen - 1);

  /* --- fuel: burnPerMile() is % of tank per mile, scaled by the car's thirst --- */
  const milesMoved = Math.abs(leg.position - prevPos) / leg.upm;
  leg.fuel = Math.max(0, leg.fuel - milesMoved * burnPerMile(sf) * CAR.burnMul);
  if (leg.fuel < 18 && !leg.lowFuelWarned) {
    leg.lowFuelWarned = true;
    setBanner('LOW FUEL — WATCH FOR GAS SIGNS', 4, 'warn');
    AudioSys.beep(500, 0.2, 0.08);
  }
  if (leg.fuel <= 0 && leg.speed > 2700) setBanner('OUT OF GAS — LIMP TO A STATION', 3, 'warn');

  /* --- potholes & debris --- */
  if (leg.crashT <= 0 && !leg.busted) {
    const noseNow = leg.position + PLAYER_Z, nosePrev = prevPos + PLAYER_Z;
    for (const h of leg.hazards) {
      if (h.hit || h.z < nosePrev - 400 || h.z > noseNow + 400) continue;
      const crossed = nosePrev < h.z && noseNow >= h.z;
      if (crossed && Math.abs(leg.playerX - h.offset) < 0.24 && Math.abs(leg.speed) > 1500) {
        h.hit = true;
        const dmg = (h.type === 'pothole' ? rand(3, 6) : rand(5, 9)) * (0.6 + 0.7 * sfA);
        leg.damage = Math.min(100, leg.damage + dmg);
        leg.speed *= h.type === 'pothole' ? 0.86 : 0.8;
        leg.playerX += rand(-0.07, 0.07);
        AudioSys.crash(0.1);
        setBanner(h.type === 'pothole' ? 'POTHOLE!' : 'ROAD DEBRIS!', 1.3, 'bad');
      }
    }
  }
  if (leg.damage >= 100 && !leg.wreckWarned) {
    leg.wreckWarned = true;
    setBanner("ENGINE'S SHOT — LIMP TO A MECHANIC", 4.5, 'bad');
  }

  /* --- service exits: pull onto the apron, stop to refuel / get fixed --- */
  leg.refueling = false;
  leg.repairing = false;
  const pSeg = Math.floor(leg.position / SEG_LEN);
  for (const st of leg.stops) {
    const gas = st.type === 'gas';
    const needsIt = gas ? leg.fuel < 55 : leg.damage > 40;
    if (!st.warned && pSeg >= st.rampStart - 240 && pSeg < st.rampStart && needsIt) {
      st.warned = true;
      setBanner(gas ? "GAS EXIT AHEAD — DON'T MISS IT" : 'MECHANIC AHEAD — GET FIXED UP', 3.5, 'warn');
    }
    if (pSeg >= st.pumpsStart && pSeg <= st.pumpsEnd) {
      const atPumps = st.side > 0 ? leg.playerX > 1.12 : leg.playerX < -1.12;
      const mphAbs = Math.abs(mphOf(leg.speed));
      if (atPumps && mphAbs < 4) {
        if (gas) {
          leg.refueling = true;
          leg.stopLabel = st.label || null;
          if (leg.fuel < 100) {
            leg.fuel = Math.min(100, leg.fuel + 26 * dt);
            leg.lowFuelWarned = leg.fuel < 18;
          }
        } else {
          leg.repairing = true;
          if (leg.damage > 0) {
            leg.damage = Math.max(0, leg.damage - 12 * dt);
            if (leg.damage < 100) leg.wreckWarned = false;
          }
        }
      } else if (mphAbs < 32 && (gas ? leg.fuel < 97 : leg.damage > 3) && !leg.banner) {
        setBanner(atPumps ? (gas ? 'STOP AT THE PUMPS' : 'STOP AT THE SHOP')
          : `PULL ${st.side > 0 ? 'RIGHT' : 'LEFT'} INTO THE ${gas ? 'STATION' : 'SHOP'}`, 0.4, 'ok');
      }
    }
    /* blew past the exit while needing it? tell them reverse exists */
    if (!st.missed && (gas ? leg.fuel < 45 : leg.damage > 50) && !leg.refueling && !leg.repairing &&
        pSeg > st.pumpsEnd + 12 && pSeg < st.rampEnd + 60 && leg.speed > 0) {
      st.missed = true;
      setBanner(`MISSED THE ${gas ? 'PUMPS' : 'MECHANIC'} — HOLD ↓ TO BACK UP`, 4, 'warn');
    }
  }

  /* --- freeway split: were you on the signed side when the road divided? --- */
  if (leg.fork && !leg.busted && leg.crashT <= 0) {
    const fSeg = Math.floor((leg.position + PLAYER_Z) / SEG_LEN);
    if (!leg.fork.warned && fSeg >= leg.fork.seg - 2.2 * leg.segPerMile && fSeg < leg.fork.seg) {
      leg.fork.warned = true;
      setBanner(`${leg.fork.sign} — KEEP ${leg.fork.keep.toUpperCase()}`, 4.5, 'warn');
      AudioSys.beep(620, 0.16, 0.07);
    }
    if (!leg.fork.done && fSeg >= leg.fork.end - 8) {
      leg.fork.done = true;
      const keepSide = leg.fork.keep === 'left' ? -1 : 1;
      const br = leg.fork.branchId && leg.route && leg.route.branches &&
        leg.route.branches[leg.fork.branchId];
      if (br) {
        /* a real alternate: only a deliberate move out onto the divided
           carriageway (past the lane edge, like pulling into a gas apron)
           swaps freeways — normal lane position stays on the signed route */
        if (leg.playerX * -keepSide > 1.05) {
          const fk = leg.fork;
          const carry = {
            fuel: leg.fuel, damage: leg.damage, pullDir: leg.pullDir,
            speed: leg.speed, startClock: leg.startClock,
          };
          beginLeg({ to: br.to, miles: br.miles, region: br.region, route: br }, carry);
          showModal({
            title: 'The long way round',
            sub: `Now on ${br.highway}`,
            body: `<p>You held the <b>${fk.missLabel}</b> side at the split instead
                   of <b>${fk.sign}</b>.</p>
                   <p>Same destination, longer road: <b>${br.miles} real miles</b>.
                   Your fuel, damage and the clock carry over — and watch the signs,
                   there's a required exit ahead.</p>`,
            buttons: [{ label: 'Drive on', cb: () => {} }],
          });
          return;                                  // this leg no longer exists
        }
        setBanner(leg.fork.sign + ' — RIGHT ROAD', 3, 'ok');
      } else if (leg.playerX * keepSide < 0.3) {
        /* a required exit: you have to be over on the signed side to make it */
        race.clock += leg.fork.penaltyMin * 60;
        leg.speed = 0; leg.playerX = 0;
        showModal({
          title: 'Missed the exit!',
          sub: 'That was the split',
          tone: 'ticket',
          body: `<p>The signs said keep ${leg.fork.keep} for <b>${leg.fork.sign}</b>
                 — you stayed on <b>${leg.fork.missLabel}</b>.</p>
                 <p>Finding a turnaround and doubling back costs
                 <b>${leg.fork.penaltyMin} minutes</b>.</p>`,
          buttons: [{ label: 'Back on route', cb: () => {} }],
        });
      } else {
        setBanner(leg.fork.sign + ' — RIGHT ROAD', 3, 'ok');
      }
    }
  }

  /* --- traffic --- */
  for (const car of leg.cars) {
    const relPrev = car.z - (prevPos + PLAYER_Z);
    car.z += car.speed * dt;
    if (car.z >= leg.trackLen) car.z -= leg.trackLen;

    /* lane changes: pick a new lane every few seconds — but never right
       in front of the player's nose, and not into an occupied slot */
    car.laneT -= dt;
    if (car.laneT <= 0) {
      car.laneT = rand(2.5, 9);
      const isSemi = car.spr === SPR.semi;
      if (Math.random() < (isSemi ? 0.35 : 0.65)) {
        const tgt = pick([-0.62, 0, 0.62].filter(l => l !== car.target));
        const aheadOfPlayer = car.z - (leg.position + PLAYER_Z);
        const unfair = aheadOfPlayer > 0 && aheadOfPlayer < 25 * SEG_LEN;
        const blocked = leg.cars.some(o => o !== car &&
          Math.abs(o.target - tgt) < 0.2 && Math.abs(o.z - car.z) < 900);
        if (!unfair && !blocked) car.target = tgt;
      }
    }
    car.offset += clamp(car.target - car.offset, -0.55 * dt, 0.55 * dt);
    /* constant lazy weave inside the lane */
    car.drawOff = car.offset + Math.sin(car.z / 2200 + car.phase) * 0.05;

    if (leg.crashCooldown <= 0 && leg.crashT <= 0 && !leg.busted) {
      const dz = car.z - (leg.position + PLAYER_Z);
      // swept check: inside the box now, OR we passed clean through it this frame
      const hitZ = (dz > -150 && dz < 150) || (relPrev > 120 && dz < -120 && relPrev < 800);
      if (hitZ && Math.abs(car.drawOff - leg.playerX) < 0.34 &&
          (leg.speed > car.speed - 300 || leg.speed < -200)) {
        race.crashes++;
        leg.crashT = CAR.tough ? 0.8 : 1.4;
        leg.crashCooldown = 2.4;
        leg.speed = Math.min(leg.speed, car.speed * (CAR.tough ? 0.55 : 0.3));
        leg.damage = Math.min(100, leg.damage + (CAR.tough ? rand(4, 7) : rand(8, 14)));
        AudioSys.crash();
        setBanner(CAR.tough ? 'BUMPED!' : 'CRASH!', 2.2, 'bad');
      }
    }
  }
  leg.crashCooldown = Math.max(0, leg.crashCooldown - dt);

  /* --- speed traps + radar detector (range depends on the car) --- */
  const radarRange = CAR.radarSegs * SEG_LEN;
  leg.radarDist = Infinity;
  const mph = mphOf(leg.speed);
  for (const cop of leg.cops) {
    if (cop.busted) continue;
    const ahead = cop.z - leg.position;
    if (ahead > 0 && ahead < radarRange) leg.radarDist = Math.min(leg.radarDist, ahead);
    if (prevPos < cop.z && leg.position >= cop.z && mph > BUST_MPH && !leg.busted && leg.crashT <= 0) {
      cop.busted = true;
      leg.busted = { t: 0, mph, ticketed: false };
      setBanner('BUSTED — PULL OVER', 3, 'bad');
    }
  }
  leg.radarOn = leg.radarDist < radarRange;
  leg.radarClose = leg.radarDist < radarRange * 0.23;
  if (leg.radarOn && !leg.busted) {
    const now = performance.now();
    const interval = lerp(120, 900, clamp(leg.radarDist / radarRange, 0, 1));
    if (now - AudioSys.lastBeep > interval) { AudioSys.lastBeep = now; AudioSys.beep(); }
  }

  /* --- banner countdown --- */
  if (leg.bannerT > 0) { leg.bannerT -= dt; if (leg.bannerT <= 0) leg.banner = null; }

  /* --- engine sound --- */
  AudioSys.engine(true, sf);
  if (!leg.busted) AudioSys.siren(false, dt);

  /* --- arrival --- */
  if (leg.position >= leg.finishZ) legComplete();
}

/* Corrected simple fuel burn (see updateDrive) */
function burnPerMile(sf) { return TANK_MILES_BASE + 0.30 * sf * sf; }

function legComplete() {
  const leg = state.leg, race = state.race;
  AudioSys.engine(false, 0);
  AudioSys.siren(false, 0);

  const legTime = race.clock - leg.startClock;
  const avg = Math.round(leg.miles / Math.max(legTime / 3600, 0.01));
  if (leg.to !== race.def.to) race.clock += PITSTOP_MIN * 60;   // no pit stop at the finish line
  race.current = leg.to;
  race.path.push(leg.to);
  race.legsDone++;
  state.leg = null;

  if (leg.to === race.def.to) { raceComplete(); return; }

  showModal({
    title: `Welcome to ${CITIES[leg.to].name}`,
    sub: 'Checkpoint reached',
    body: `<div class="stat-grid">
             <div><span>Leg</span><b>${leg.miles} mi</b></div>
             <div><span>Leg time</span><b>${fmtDuration(legTime)}</b></div>
             <div><span>Average</span><b>${avg} mph</b></div>
             <div><span>Race time</span><b>${fmtDuration(race.clock - race.startClock)}</b></div>
           </div>
           <p>Tank topped off, dents hammered out. Pit stop costs <b>${PITSTOP_MIN} minutes</b> — already on the clock.</p>`,
    buttons: [{ label: 'Open the road atlas', cb: enterMap }],
  });
}

function raceComplete() {
  const race = state.race;
  const totalSec = race.clock - race.startClock;
  const hours = totalSec / 3600;
  const rec = recordFor(race.def);
  const isRecord = hours < rec;
  if (isRecord) saveRecord(race.def.id, Math.round(hours * 100) / 100);

  showModal({
    title: isRecord ? 'NEW RECORD!' : `You made it to ${CITIES[race.def.to].name}`,
    sub: race.def.name,
    tone: isRecord ? 'gold' : '',
    body: `<div class="stat-grid">
             <div><span>Total time</span><b>${fmtDuration(totalSec)}</b></div>
             <div><span>Record</span><b>${Math.floor(rec)}h ${String(Math.round((rec % 1) * 60)).padStart(2, '0')}m</b></div>
             <div><span>Legs driven</span><b>${race.legsDone}</b></div>
             <div><span>Tickets / crashes</span><b>${race.tickets} / ${race.crashes}</b></div>
           </div>
           <p>${isRecord
             ? 'Your name goes in the book. The old record is history.'
             : 'The record stands — pick a faster line and keep it over the limit where the radar can\'t see.'}</p>`,
    buttons: [{ label: 'Back to the garage', cb: () => { state.race = null; buildTitle(); showScreen('title'); } }],
  });
}

/* ---------------------------------------------------------- *
 * Driving — render
 * ---------------------------------------------------------- */
const SKY_KEYS = [
  [0.0, '#070d18', '#101a2c'], [4.5, '#070d18', '#101a2c'],
  [6.0, '#31425e', '#c8703c'], [7.5, '#6fa5cf', '#cfe3ee'],
  [12.0, '#4f8fc4', '#a9d0e4'], [17.0, '#5b93bd', '#d8c98f'],
  [19.0, '#a35a33', '#e0a45c'], [20.5, '#0d1526', '#20293e'],
  [24.0, '#070d18', '#101a2c'],
];
function skyAt(hour) {
  for (let i = 0; i + 1 < SKY_KEYS.length; i++) {
    if (hour >= SKY_KEYS[i][0] && hour <= SKY_KEYS[i + 1][0]) {
      const t = (hour - SKY_KEYS[i][0]) / (SKY_KEYS[i + 1][0] - SKY_KEYS[i][0] || 1);
      return [hexLerp(SKY_KEYS[i][1], SKY_KEYS[i + 1][1], t), hexLerp(SKY_KEYS[i][2], SKY_KEYS[i + 1][2], t)];
    }
  }
  return [SKY_KEYS[0][1], SKY_KEYS[0][2]];
}
function darkAmount(hour) {
  if (hour >= 21 || hour < 4.5) return 1;
  if (hour >= 4.5 && hour < 6.5) return 1 - (hour - 4.5) / 2;
  if (hour >= 19 && hour < 21) return (hour - 19) / 2;
  return 0;
}

function project(p, camX, camY, camZ, w, h) {
  p.camera.x = -camX;
  p.camera.y = p.world.y - camY;
  p.camera.z = p.world.z - camZ;
  const scale = CAM_DEPTH / Math.max(p.camera.z, 1);
  p.screen.scale = scale;
  p.screen.x = Math.round(w / 2 + scale * p.camera.x * w / 2);
  p.screen.y = Math.round(h / 2 - scale * p.camera.y * h / 2);
  p.screen.w = scale * ROAD_WIDTH * w / 2;
}

function poly(g, x1, y1, x2, y2, x3, y3, x4, y4, col) {
  g.fillStyle = col;
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.lineTo(x4, y4); g.fill();
}

function renderDrive(t, dt) {
  const g = cvs.gctx, W = cvs.game.width, H = cvs.game.height;
  const leg = state.leg, race = state.race, region = leg.region;

  const hour = ((race.clock % 86400) / 3600);
  const dark = darkAmount(hour);
  const night = dark > 0.5;
  const fogWeather = leg.weather === 'fog';
  const drawDist = fogWeather ? 110 : night ? 150 : DRAW_DIST;
  const wet = leg.weather === 'rain' || leg.weather === 'sleet';
  const fogColor = night ? '#0a1220' : fogWeather ? '#c4c6c0' : wet ? '#8d9aa4' : '#c9d8e2';
  const fogDensity = fogWeather ? 8 : night ? 5 : wet ? 4 : 2.2;

  /* --- sky --- */
  let [skyTop, skyBot] = skyAt(hour);
  if (leg.weather === 'rain' && !night) { skyTop = '#5b6770'; skyBot = '#8d9aa4'; }
  if (leg.weather === 'sleet' && !night) { skyTop = '#616d78'; skyBot = '#98a4ac'; }
  if (fogWeather && !night) { skyTop = '#a8aca6'; skyBot = '#c4c6c0'; }
  const grad = g.createLinearGradient(0, 0, 0, H * 0.6);
  grad.addColorStop(0, skyTop); grad.addColorStop(1, skyBot);
  g.fillStyle = grad; g.fillRect(0, 0, W, H);

  if (dark > 0.35 && !fogWeather) {
    for (const [sx, sy, sa] of state.stars) {
      g.fillStyle = `rgba(232,236,244,${(0.75 * sa * (dark - 0.35)).toFixed(3)})`;
      g.fillRect(Math.floor(sx * W), Math.floor(sy * H), 2, 2);
    }
    // moon
    g.fillStyle = `rgba(226,230,220,${0.9 * dark})`;
    g.beginPath(); g.arc(W * 0.78, H * 0.16, 26, 0, 7); g.fill();
    g.fillStyle = skyTop;
    g.beginPath(); g.arc(W * 0.78 - 12, H * 0.16 - 6, 22, 0, 7); g.fill();
  }

  /* --- horizon silhouettes --- */
  const horizonY = H * 0.5;
  if (!leg.hillsShape) {
    leg.hillsShape = [];
    for (let i = 0; i < 80; i++) leg.hillsShape.push(rand(0.25, 1));
  }
  g.fillStyle = night ? hexLerp(region.horizon, '#0a1016', 0.72) : region.horizon;
  g.beginPath(); g.moveTo(-50, horizonY + 2);
  const hs = leg.hillsShape, hillMax = leg.regionId === 'mountain' ? 66 : leg.regionId === 'desert' ? 42 : 26;
  for (let i = 0; i < 60; i++) {
    const hx = ((i * 40 + state.bgOffset) % (W + 160) + (W + 160)) % (W + 160) - 80;
    g.lineTo(hx, horizonY + 2 - hs[i % hs.length] * hillMax);
  }
  g.lineTo(W + 50, horizonY + 2); g.closePath(); g.fill();

  /* --- destination city rising on the horizon (from ~38 miles out) --- */
  const milesOut = (leg.finishZ - leg.position) / UNITS_PER_MILE;
  const APPROACH_MI = 38;
  if (milesOut < APPROACH_MI && leg.cityScape) {
    const pApp = clamp(1 - milesOut / APPROACH_MI, 0, 1);
    const img = leg.cityScape;
    const cw = W * (0.10 + 1.05 * Math.pow(pApp, 1.7));      // speck → skyline
    const ch = cw * (img.height / img.width);
    const sway = Math.sin(state.bgOffset / 420) * W * 0.03;
    g.globalAlpha = clamp(pApp * 3, 0.12, 1) * (fogWeather ? 0.45 : 1);
    g.drawImage(img, W / 2 - cw / 2 + sway, horizonY + 2 - ch, cw, ch);
    g.globalAlpha = 1;
  }

  /* --- road segments --- */
  const basePercent = (leg.position % SEG_LEN) / SEG_LEN;
  const baseSeg = findSegment(leg, leg.position);
  const playerSeg = findSegment(leg, leg.position + PLAYER_Z);
  const playerPercent = ((leg.position + PLAYER_Z) % SEG_LEN) / SEG_LEN;
  const playerY = lerp(playerSeg.p1.world.y, playerSeg.p2.world.y, playerPercent);

  state.bgOffset -= playerSeg.curve * (leg.speed / MAX_HI) * dt * 24;

  const grassDay = leg.weather === 'snow' ? ['#dfe3e6', '#d3d8dc'] : region.grass;
  const grassNight = leg.weather === 'snow' ? ['#39404a', '#333a43'] : region.grassNight;
  const grass = night ? grassNight : grassDay;
  const roadCols = night ? ['#33343a', '#303138'] : ['#696966', '#646461'];
  const rumbleA = night ? ['#5a574d', '#5c2018'] : region.rumble;
  const laneCol = night ? '#8e8e86' : '#d9d9d2';
  /* real-route river crossings: water, concrete curbs, pale railings */
  const waterCols = night ? ['#0e1a26', '#0c1622'] : wet ? ['#46626f', '#415d6a'] : ['#41647e', '#3c5e77'];
  const bridgeCurb = night ? '#4c4a42' : '#b3ad9e';
  const railCol = night ? '#6e6a60' : '#e5e2d6';

  let maxY = H, x = 0, dx = -(baseSeg.curve * basePercent);
  const camY = playerY + CAM_HEIGHT;
  const visible = [];

  for (let n = 0; n < drawDist; n++) {
    const i = baseSeg.index + n;
    if (i >= leg.segments.length) break;
    const seg = leg.segments[i];

    project(seg.p1, leg.playerX * ROAD_WIDTH - x, camY, leg.position, W, H);
    project(seg.p2, leg.playerX * ROAD_WIDTH - x - dx, camY, leg.position, W, H);
    x += dx; dx += seg.curve;

    seg.clip = maxY;
    seg.fog = 1 / Math.exp((n / drawDist) * (n / drawDist) * fogDensity);

    if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= maxY) { visible.push(seg); continue; }

    const p1 = seg.p1.screen, p2 = seg.p2.screen;
    const stripe = Math.floor(i / RUMBLE_LEN) % 2;

    const onBridge = !!seg.water;
    poly(g, 0, p1.y, W, p1.y, W, p2.y, 0, p2.y, onBridge ? waterCols[stripe] : grass[stripe]);
    const r1 = p1.w / 8, r2 = p2.w / 8;
    poly(g, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, onBridge ? bridgeCurb : rumbleA[stripe]);
    poly(g, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, onBridge ? bridgeCurb : rumbleA[stripe]);
    poly(g, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, roadCols[stripe]);
    if (onBridge) {                                  // parapet railings past the curbs
      poly(g, p1.x - p1.w - r1 * 1.55, p1.y, p1.x - p1.w - r1, p1.y, p2.x - p2.w - r2, p2.y, p2.x - p2.w - r2 * 1.55, p2.y, railCol);
      poly(g, p1.x + p1.w + r1 * 1.55, p1.y, p1.x + p1.w + r1, p1.y, p2.x + p2.w + r2, p2.y, p2.x + p2.w + r2 * 1.55, p2.y, railCol);
    }

    /* gas-exit apron: extra pavement opening up on the station side */
    const a1 = (seg.apronP1 || 0) * 1.1, a2 = (seg.apronP2 || 0) * 1.1;
    if (a1 > 0.01 || a2 > 0.01) {
      const sd = seg.apronSide || 1;
      poly(g, p1.x + sd * p1.w, p1.y, p1.x + sd * (p1.w * (1 + a1) + p1.w / 8), p1.y,
        p2.x + sd * (p2.w * (1 + a2) + p2.w / 8), p2.y, p2.x + sd * p2.w, p2.y,
        night ? '#3d3e44' : '#7a7a71');
      if (stripe === 0 && p1.w > 40) {
        const e1 = p1.w / 36, e2 = p2.w / 36;
        poly(g, p1.x + sd * p1.w - e1, p1.y, p1.x + sd * p1.w + e1, p1.y,
          p2.x + sd * p2.w + e2, p2.y, p2.x + sd * p2.w - e2, p2.y, laneCol);
      }
    }

    if (stripe === 0 && p1.w > 40) {
      const l1 = p1.w / 36, l2 = p2.w / 36;
      for (let lane = 1; lane < LANES; lane++) {
        const lx1 = p1.x - p1.w + (2 * p1.w * lane / LANES);
        const lx2 = p2.x - p2.w + (2 * p2.w * lane / LANES);
        poly(g, lx1 - l1, p1.y, lx1 + l1, p1.y, lx2 + l2, p2.y, lx2 - l2, p2.y, laneCol);
      }
    }
    // fog veil over this strip
    if (seg.fog < 0.985) {
      g.fillStyle = fogColor;
      g.globalAlpha = 1 - seg.fog;
      g.fillRect(0, p2.y, W, Math.max(1, p1.y - p2.y));
      g.globalAlpha = 1;
    }
    maxY = p2.y;
    visible.push(seg);
  }

  /* --- index traffic into segments for this frame --- */
  for (const seg of visible) seg.carIdx.length = 0;
  const baseI = baseSeg.index, topI = baseI + drawDist;
  for (const car of leg.cars) {
    const ci = Math.floor(car.z / SEG_LEN);
    if (ci >= baseI && ci < topI && ci < leg.segments.length) {
      const seg = leg.segments[ci];
      if (seg.carIdx) seg.carIdx.push(car);
    }
  }

  /* --- sprites & cars, back to front --- */
  for (let vi = visible.length - 1; vi >= 1; vi--) {
    const seg = visible[vi];
    const sc1 = seg.p1.screen;
    if (!sc1 || seg.p1.camera.z <= CAM_DEPTH) continue;
    const alpha = clamp(seg.fog * 1.15, 0, 1);

    for (const s of seg.sprites) {
      if (!s.spr) continue;
      drawWorldSprite(g, s.spr, sc1.x + sc1.scale * s.offset * ROAD_WIDTH * W / 2,
        sc1.y, sc1.scale, seg.clip, W, alpha);
    }
    for (const car of seg.carIdx) {
      const pct = (car.z % SEG_LEN) / SEG_LEN;
      const cx = lerp(seg.p1.screen.x, seg.p2.screen.x, pct) +
        lerp(seg.p1.screen.scale, seg.p2.screen.scale, pct) * car.drawOff * ROAD_WIDTH * W / 2;
      const cy = lerp(seg.p1.screen.y, seg.p2.screen.y, pct);
      const cs = lerp(seg.p1.screen.scale, seg.p2.screen.scale, pct);
      drawWorldSprite(g, car.spr, cx, cy, cs, seg.clip, W, alpha);
    }
  }

  /* --- weather particles (sleet gets both streaks and flakes) --- */
  if (leg.weather === 'rain' || leg.weather === 'sleet') {
    g.strokeStyle = 'rgba(190,208,222,0.5)'; g.lineWidth = 1.5;
    g.beginPath();
    const streaks = leg.weather === 'rain' ? 70 : 40;
    for (let i = 0; i < streaks; i++) {
      const rx = Math.random() * W, ry = Math.random() * H;
      g.moveTo(rx, ry); g.lineTo(rx - 3, ry + 14);
    }
    g.stroke();
  }
  if (leg.weather === 'snow' || leg.weather === 'sleet') {
    if (!leg.flakes) {
      leg.flakes = [];
      const nFlakes = leg.weather === 'snow' ? 90 : 45;
      for (let i = 0; i < nFlakes; i++) leg.flakes.push([Math.random() * W, Math.random() * H, rand(0.6, 1.8)]);
    }
    g.fillStyle = 'rgba(240,244,248,0.85)';
    for (const f of leg.flakes) {
      f[1] += f[2] * 130 * dt; f[0] += Math.sin(t / 400 + f[2] * 9) * 40 * dt;
      if (f[1] > H) { f[1] = -4; f[0] = Math.random() * W; }
      g.fillRect(f[0], f[1], f[2] * 1.6, f[2] * 1.6);
    }
  }

  /* --- player car --- */
  drawPlayer(g, W, H, t);

  /* --- night darkness + headlight cone --- */
  if (dark > 0.02) {
    const hl = g.createRadialGradient(W / 2, H * 0.82, W * 0.1, W / 2, H * 0.72, W * 0.85);
    hl.addColorStop(0, `rgba(4,8,16,${(0.10 * dark).toFixed(3)})`);
    hl.addColorStop(0.45, `rgba(4,8,16,${(0.32 * dark).toFixed(3)})`);
    hl.addColorStop(1, `rgba(3,6,13,${(0.78 * dark).toFixed(3)})`);
    g.fillStyle = hl; g.fillRect(0, 0, W, H);
  }

  /* --- police lights overlay while busted --- */
  if (leg.busted && !leg.busted.ticketed) {
    const phase = Math.floor(t / 130) % 2;
    g.fillStyle = phase ? 'rgba(200,60,44,0.16)' : 'rgba(52,98,160,0.16)';
    g.fillRect(0, 0, W, H);
  }
}

function drawWorldSprite(g, spr, destX, destY, scale, clipY, W, alpha) {
  const destW = spr.worldW * scale * W / 2;
  if (destW < 2 || destW > W * 2.4) return;
  const destH = destW * (spr.c.height / spr.c.width);
  const x = destX - destW / 2, y = destY - destH;
  const clipped = Math.max(0, y + destH - clipY);
  if (clipped >= destH) return;
  const srcH = spr.c.height * (1 - clipped / destH);
  if (alpha < 1) g.globalAlpha = alpha;
  g.drawImage(spr.c, 0, 0, spr.c.width, srcH, x, y, destW, destH - clipped);
  if (alpha < 1) g.globalAlpha = 1;
}

function drawPlayer(g, W, H, t) {
  const leg = state.leg;
  const lvl = leg.damage >= 75 ? 3 : leg.damage >= 45 ? 2 : leg.damage >= 18 ? 1 : 0;
  const spr = (SPR.playerDmg && SPR.playerDmg[lvl]) || SPR.playerCar;
  const sf = leg.speed / state.car.maxHi;
  const w = W * 0.26 * (spr.worldW / 700), h = w * (spr.c.height / spr.c.width);
  const bounce = Math.sin(t / 55) * sf * 2.5 +
    (Math.abs(leg.playerX) > 1 && leg.speed > 1000 ? Math.sin(t / 28) * 3.5 : 0);
  const steer = (state.keys.ArrowLeft || state.keys.KeyA ? -1 : 0) + (state.keys.ArrowRight || state.keys.KeyD ? 1 : 0);

  g.save();
  g.translate(W / 2, H - h * 0.52 + bounce);
  if (leg.crashT > 0) g.rotate(Math.sin(leg.crashT * 12) * 0.35);
  else g.rotate(steer * sf * 0.05 +
    leg.pullDir * Math.max(0, (leg.damage - 25) / 75) * 0.035);   // crooked when bent
  /* engine smoke once the car is badly hurt */
  if (leg.damage >= 60) {
    const puffs = leg.damage >= 85 ? 4 : 2;
    for (let i = 0; i < puffs; i++) {
      const ph = ((t / 420) + i * 0.31) % 1;
      const sx = -w * 0.30 + Math.sin(t / 260 + i * 2.1) * w * 0.05;
      const sy = -h * 0.45 - ph * h * 1.1;
      const r = w * 0.045 + ph * w * 0.10;
      g.fillStyle = `rgba(72,74,78,${(0.36 * (1 - ph)).toFixed(3)})`;
      g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill();
    }
  }
  g.drawImage(spr.c, -w / 2, -h / 2, w, h);
  // brake glow
  if (state.keys.ArrowDown || state.keys.KeyS) {
    g.fillStyle = 'rgba(220,60,40,0.55)';
    g.fillRect(-w / 2 + w * 0.06, -h / 2 + h * 0.5, w * 0.13, h * 0.1);
    g.fillRect(w / 2 - w * 0.19, -h / 2 + h * 0.5, w * 0.13, h * 0.1);
  }
  g.restore();
}

/* ---------------------------------------------------------- *
 * HUD
 * ---------------------------------------------------------- */
const hud = {};
function bindHud() {
  for (const id of ['speed', 'gear-lo', 'gear-hi', 'fuel-fill', 'radar', 'clock', 'day',
    'next', 'weather', 'elev', 'elapsed', 'progress-fill', 'banner', 'limit', 'dmg-fill', 'dmg'])
    hud[id] = document.getElementById('hud-' + id);
  hud.mmTrack = document.getElementById('mm-track');
  hud.mmCar = document.getElementById('mm-car');
  hud.mmFrom = document.getElementById('mm-from');
  hud.mmTo = document.getElementById('mm-to');
}

function buildMinimap(leg) {
  hud.mmTrack.querySelectorAll('.mm-stop').forEach(e => e.remove());
  for (const st of leg.stops) {
    const d = document.createElement('div');
    d.className = 'mm-stop ' + (st.type === 'gas' ? 'gas' : 'mech');
    d.style.left = (100 * st.pumpsStart * SEG_LEN / leg.finishZ).toFixed(2) + '%';
    d.title = st.type === 'gas' ? 'Gas' : 'Mechanic';
    hud.mmTrack.appendChild(d);
  }
}

function updateHud() {
  const leg = state.leg, race = state.race;
  if (!leg) return;
  const mph = Math.round(mphOf(leg.speed));
  hud.speed.textContent = String(Math.abs(mph)).padStart(3, '0');
  hud.speed.classList.toggle('speeding', mph > BUST_MPH);
  hud.speed.classList.toggle('reverse', mph < 0);
  hud['gear-lo'].classList.toggle('on', leg.gear === 'LO');
  hud['gear-hi'].classList.toggle('on', leg.gear === 'HI');
  hud['fuel-fill'].style.width = leg.fuel.toFixed(1) + '%';
  hud['fuel-fill'].classList.toggle('low', leg.fuel < 18);
  hud.radar.classList.toggle('on', !!leg.radarOn && (Math.floor(performance.now() / 180) % 2 === 0 || !!leg.radarClose));
  hud.clock.textContent = fmtClock(race.clock);
  hud.day.textContent = 'DAY ' + (Math.floor(race.clock / 86400) + 1);
  const milesLeft = Math.max(0, Math.ceil((leg.finishZ - leg.position) / leg.upm));
  hud.next.textContent = `${CITIES[leg.to].name.toUpperCase()} ${milesLeft} MI`;
  const WLBL = { clear: 'CLEAR', rain: 'RAIN', snow: 'SNOW', sleet: 'SLEET', fog: 'FOG' };
  hud.weather.textContent = `${(leg.highway || leg.region.label).toUpperCase()} · ${WLBL[leg.weather]}`;
  if (leg.route) {
    const y = findSegment(leg, leg.position + PLAYER_Z).p2.world.y;
    const ft = Math.round(y / REAL_ELEV_UNITS + leg.baseElev);
    const mtr = Math.round(ft * 0.3048);
    hud.elev.textContent = `ELEV ${ft.toLocaleString('en-US')} FT · ${mtr.toLocaleString('en-US')} M`;
    hud.elev.style.display = '';
  } else {
    hud.elev.style.display = 'none';
  }
  hud.elapsed.textContent = fmtDuration(race.clock - race.startClock);
  const progress = clamp(leg.position / leg.finishZ, 0, 1);
  hud['progress-fill'].style.width = (100 * progress).toFixed(2) + '%';
  hud.mmCar.style.left = (100 * progress).toFixed(2) + '%';
  const doneMi = Math.floor(leg.position / leg.upm);
  hud.mmFrom.textContent = `${CITIES[leg.from].name.toUpperCase()} · ${doneMi} MI DONE`;
  hud.mmTo.textContent = `${milesLeft} MI TO GO · ${CITIES[leg.to].name.toUpperCase()}`;

  hud['dmg-fill'].style.width = leg.damage.toFixed(1) + '%';
  hud['dmg-fill'].classList.toggle('bad', leg.damage >= 80);
  hud.dmg.textContent = Math.round(leg.damage) + '%';

  if (leg.refueling) {
    hud.banner.textContent = leg.fuel >= 99.9 ? 'TANK FULL — ROLL OUT'
      : 'REFUELING' + (leg.stopLabel ? ' AT ' + leg.stopLabel.toUpperCase() : '') + '…';
    hud.banner.className = 'hud-banner show ok';
  } else if (leg.repairing) {
    hud.banner.textContent = leg.damage <= 0 ? 'GOOD AS NEW — ROLL OUT' : 'REPAIRING…';
    hud.banner.className = 'hud-banner show ok';
  } else if (leg.banner) {
    hud.banner.textContent = leg.banner;
    hud.banner.className = 'hud-banner show ' + (leg.bannerTone || '');
  } else {
    hud.banner.className = 'hud-banner';
  }
}

/* ---------------------------------------------------------- *
 * Pause
 * ---------------------------------------------------------- */
function togglePause() {
  if (state.screen !== 'drive' || state.modalOpen || !state.leg) return;
  AudioSys.engine(false, 0);
  AudioSys.siren(false, 0);
  showModal({
    title: 'Paused',
    sub: 'Engine idling at the shoulder',
    body: '<p>Arrows / WASD drive · SPACE shifts LO/HI · hold &darr; past a stop to reverse · M mutes · ESC pauses.</p>' +
      '<p>Radar lamp means a speed trap is ahead — be under ' + BUST_MPH + ' when you pass the cruiser.</p>',
    buttons: [
      { label: 'Back to the road', cb: () => {} },
      {
        label: 'Abandon race', class: 'btn-ghost', cb: () => {
          state.leg = null; state.race = null;
          buildTitle(); showScreen('title');
        },
      },
    ],
  });
}

/* ---------------------------------------------------------- *
 * Input
 * ---------------------------------------------------------- */
function bindInput() {
  const handled = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
    'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyM', 'Escape', 'KeyX'];
  window.addEventListener('keydown', e => {
    if (handled.includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    state.keys[e.code] = true;
    AudioSys.init();
    if ((e.code === 'Space' || e.code === 'KeyX') && state.screen === 'drive' && state.leg && !state.modalOpen) {
      state.leg.gear = state.leg.gear === 'LO' ? 'HI' : 'LO';
      AudioSys.beep(320, 0.05, 0.05);
    }
    if (e.code === 'KeyM') {
      AudioSys.muted = !AudioSys.muted;
      if (AudioSys.muted) { AudioSys.engine(false, 0); AudioSys.siren(false, 0); }
    }
    if (e.code === 'Escape') togglePause();
  });
  window.addEventListener('keyup', e => { state.keys[e.code] = false; });
  window.addEventListener('blur', () => {
    state.keys = {};
    if (state.screen === 'drive' && !state.modalOpen) togglePause();
  });

  cvs.map.addEventListener('mousemove', ev => {
    if (state.screen !== 'map' || !state.race) return;
    const n = mapClickTarget(ev);
    state.mapHover = n ? n.to : null;
  });
  cvs.map.addEventListener('click', ev => {
    if (state.screen !== 'map' || state.modalOpen) return;
    const n = mapClickTarget(ev);
    if (n) { AudioSys.init(); beginLeg(n); }
  });
}

/* ---------------------------------------------------------- *
 * Main loop
 * ---------------------------------------------------------- */
let lastT = 0;
function frame(t) {
  const dt = Math.min((t - lastT) / 1000 || 0.016, 0.05);
  lastT = t;

  if (state.screen === 'map' && state.race) {
    if (state.race.def.real) renderRealRouteMap(t); else renderMap(t);
  } else if (state.screen === 'drive' && state.leg) {
    if (!state.modalOpen) updateDrive(dt);
    else { AudioSys.engine(false, 0); AudioSys.siren(false, 0); }
    if (state.leg) { renderDrive(t, dt); updateHud(); }
  }
  requestAnimationFrame(frame);
}

/* ---------------------------------------------------------- *
 * Boot
 * ---------------------------------------------------------- */
window.addEventListener('DOMContentLoaded', () => {
  cvs.game = document.getElementById('gameCanvas');
  cvs.map = document.getElementById('mapCanvas');
  cvs.gctx = cvs.game.getContext('2d');
  cvs.mctx = cvs.map.getContext('2d');
  buildSprites();
  buildPhotoSprites();
  bindHud();
  bindInput();
  buildTitle();
  buildGarage();
  showScreen('title');
  requestAnimationFrame(frame);
});
