/* ============================================================
   bake-routes.mjs — fetch REAL highway geometry and bake it
   into js/routes.js for the game's "Real Routes" mode.

   Sources:
     - Route shape:  OSRM demo server (OpenStreetMap road network)
     - Elevation:    open-meteo elevation API (Copernicus DEM)

   Run:  node tools/bake-routes.mjs
   ============================================================ */

const ROUTES = [
  {
    id: 'i5-pdx-sea',
    name: 'The Rain Run',
    highway: 'I-5 NORTH', shield: '5',
    from: 'portland', to: 'seattle',
    region: 'coast',
    startHour: 8,
    blurb: 'The real Interstate 5 — every bend of the Columbia crossing, the Nisqually flats and the Tacoma curves, at 5× real time.',
    a: [-122.6765, 45.5231], b: [-122.3321, 47.6062],
    towns: [
      ['Vancouver WA', 45.6387, -122.6615],
      ['Kelso', 46.1465, -122.9082],
      ['Castle Rock', 46.2751, -122.9076],
      ['Chehalis', 46.6621, -122.9643],
      ['Centralia', 46.7162, -122.9543],
      ['Olympia', 47.0379, -122.9007],
      ['Tacoma', 47.2529, -122.4443],
      ['Federal Way', 47.3223, -122.3126],
    ],
    /* recognizable landmarks at their true mileposts (side: -1 left, +1 right) */
    landmarks: [
      { mi: 112.4, kind: 'capitol', side: -1, off: 5.5, name: 'Washington State Capitol' },
      { mi: 141.2, kind: 'dome', side: 1, off: 4.2, name: 'Tacoma Dome' },
    ],
  },
  {
    id: 'i15-la-lv',
    name: 'Neon Express',
    highway: 'I-15 NORTH', shield: '15',
    from: 'la', to: 'vegas',
    region: 'desert',
    startHour: 17,
    blurb: 'LA to Las Vegas on the real I-15 — up the Cajon Pass, across the Mojave, into the lights after dark.',
    a: [-118.2437, 34.0522], b: [-115.1398, 36.1699],
    towns: [
      ['Rancho Cucamonga', 34.1064, -117.5931],
      ['Cajon Pass', 34.3400, -117.4560],
      ['Victorville', 34.5362, -117.2928],
      ['Barstow', 34.8958, -117.0173],
      ['Baker', 35.2716, -116.0742],
      ['Mountain Pass', 35.4728, -115.5433],
      ['Primm', 35.6103, -115.3883],
      ['Jean', 35.7789, -115.3239],
    ],
    landmarks: [
      { mi: 177.3, kind: 'thermometer', side: -1, off: 3.0, name: 'World\'s Tallest Thermometer' },
      { mi: 219.5, kind: 'solar', side: -1, off: 7.0, name: 'Ivanpah Solar Towers' },
      { mi: 226.2, kind: 'casino', side: -1, off: 4.5, name: 'Primm casino & coaster' },
    ],
  },
  {
    id: 'i5-sf-la',
    name: 'The Valley Runner',
    highway: 'I-5 SOUTH', shield: '5',
    from: 'sf', to: 'la',
    region: 'plains',
    startHour: 7,
    blurb: 'San Francisco to LA the trucker\'s way — over the Altamont, down the long Central Valley, up and over the Grapevine.',
    a: [-122.4194, 37.7749], b: [-118.2437, 34.0522],
    towns: [
      ['Oakland', 37.8044, -122.2712],
      ['Livermore', 37.6819, -121.7680],
      ['Tracy', 37.7397, -121.4252],
      ['Santa Nella', 37.0994, -121.0166],
      ['Harris Ranch', 36.2519, -120.2378],
      ['Kettleman City', 35.9950, -119.9620],
      ['Lost Hills', 35.6161, -119.6943],
      ['Buttonwillow', 35.4008, -119.4701],
      ['Grapevine', 34.9269, -118.9204],
      ['Santa Clarita', 34.3917, -118.5426],
      ['San Fernando', 34.2819, -118.4390],
    ],
    landmarks: [
      { mi: 48.5, kind: 'windfarm', side: -1, off: 5.5, name: 'Altamont wind farm' },
      { mi: 50.2, kind: 'windfarm', side: 1, off: 6.5, name: 'Altamont wind farm' },
      { mi: 52.0, kind: 'windfarm', side: -1, off: 7.5, name: 'Altamont wind farm' },
    ],
    /* the Bay Bridge — not a waterway crossing, so declared by hand:
       western suspension span, Yerba Buena gap, eastern span */
    extraRivers: [
      { mi: 3.6, len: 1.5, name: 'San Francisco Bay', style: 'suspension' },
      { mi: 5.8, len: 2.4, name: 'San Francisco Bay', style: 'truss' },
    ],
  },
  {
    id: 'i70-den-lv',
    name: 'The High Roller',
    highway: 'I-70 · I-15', shield: '70',
    from: 'denver', to: 'vegas',
    region: 'mountain',
    startHour: 7,
    blurb: 'Denver to Las Vegas — over the 11,000-ft roof of the interstate system, down Glenwood Canyon, across Utah\'s empty red desert to the neon. The big one.',
    a: [-104.9903, 39.7392], b: [-115.1398, 36.1699],
    towns: [
      ['Idaho Springs', 39.7420, -105.5133],
      ['Georgetown', 39.7061, -105.6975],
      ['Silverthorne', 39.6295, -106.0714],
      ['Vail', 39.6403, -106.3742],
      ['Eagle', 39.6553, -106.8287],
      ['Glenwood Springs', 39.5505, -107.3248],
      ['Rifle', 39.5347, -107.7832],
      ['Grand Junction', 39.0639, -108.5506],
      ['Green River', 38.9891, -110.1596],
      ['Salina', 38.9577, -111.8599],
      ['Richfield', 38.7725, -112.0841],
      ['Beaver', 38.2769, -112.6413],
      ['Cedar City', 37.6775, -113.0619],
      ['St. George', 37.0965, -113.5684],
      ['Mesquite', 36.8055, -114.0672],
    ],
  },
  {
    id: 'i25-cos-den',
    name: 'The Flight Catcher',
    highway: 'I-25 · E-470', shield: '25',
    from: 'cosprings', to: 'denairport',
    region: 'plains',
    startHour: 6,
    blurb: 'Colorado Springs to Denver International — the real Front Range commute up I-25, Monument Hill at 7,300 ft, then out east to the white tents of DEN. Don\'t miss the flight — or the left exit onto E-470.',
    a: [-104.8214, 38.8339], b: [-104.6737, 39.8561],
    towns: [
      ['Monument', 39.0917, -104.8722],
      ['Castle Rock', 39.3722, -104.8561],
      ['Lone Tree', 39.5297, -104.8966],
      ['Centennial', 39.5807, -104.8772],
      ['Aurora', 39.7294, -104.8319],
    ],
    landmarks: [
      { mi: 3.4, kind: 'gardengods', side: -1, off: 7.5, name: 'Garden of the Gods' },
      { mi: 4.6, kind: 'pulpitrock', side: 1, off: 5.2, name: 'Pulpit Rock' },
      { mi: 22.6, kind: 'palmerlake', side: -1, off: 6.5, name: 'Palmer Lake' },
      { mi: 39.8, kind: 'castlebutte', side: 1, off: 5.5, name: 'The Castle Rock' },
      { mi: 41.0, kind: 'outlets', side: -1, off: 2.4, name: 'Outlets at Castle Rock' },
      { mi: 80.5, kind: 'bluemustang', side: -1, off: 2.0, name: 'Blue Mustang (Blucifer)' },
    ],
    /* the real I-25 / E-470 split at Lone Tree: E-470 East to DEN is a LEFT
       exit. Staying on I-25 is a real alternative now — the longer way via
       I-225 (a right exit you must take later). */
    fork: {
      mi: 52.4, keep: 'left', branch: 'i225',
      sign: 'E-470 EAST · DEN AIRPORT', missSign: 'I-25 NORTH · I-225 — LONGER',
      missLabel: 'I-25 north toward Denver', penaltyMin: 12,
    },
    branches: [{
      id: 'i225', name: 'I-225 alternate',
      highway: 'I-25 · I-225', shield: '225',
      from: 'cosprings', to: 'denairport', region: 'plains', startHour: 6,
      blurb: 'branch',
      a: [-104.8693, 39.5512],                       // the E-470 split
      via: [
        [-104.8815, 39.6220],                        // I-25 through the Tech Center
        [-104.8375, 39.6890],                        // I-225 at Mississippi
      ],
      b: [-104.6737, 39.8561],
      towns: [
        ['Denver Tech Center', 39.6170, -104.8940],
        ['Aurora', 39.7294, -104.8319],
      ],
      landmarks: [
        { mi: -5.5, kind: 'bluemustang', side: -1, off: 2.0, name: 'Blue Mustang (Blucifer)' },
      ],
      /* the I-25 / I-225 interchange: I-225 north is a RIGHT exit */
      forkAt: [-104.8850, 39.6238],
      fork: {
        keep: 'right',
        sign: 'I-225 NORTH · DEN AIRPORT', missSign: 'I-25 NORTH · DOWNTOWN DENVER',
        missLabel: 'I-25 into downtown Denver', penaltyMin: 12,
      },
    }],
  },
  {
    id: 'i95-ny-bos',
    name: 'The Yankee Clipper',
    highway: 'I-95 NORTH', shield: '95',
    from: 'ny', to: 'boston',
    region: 'east',
    startHour: 8,
    blurb: 'New York to Boston up the real I-95 — Connecticut\'s shoreline crawl, the Providence curve, and every toll-country bend in between.',
    a: [-73.9857, 40.7484], b: [-71.0589, 42.3601],
    towns: [
      ['Stamford', 41.0534, -73.5387],
      ['Bridgeport', 41.1865, -73.1952],
      ['New Haven', 41.3083, -72.9279],
      ['Old Saybrook', 41.2918, -72.3764],
      ['New London', 41.3557, -72.0995],
      ['Mystic', 41.3543, -71.9665],
      ['Providence', 41.8240, -71.4128],
      ['Attleboro', 41.9445, -71.2856],
    ],
  },
  {
    id: 'i45-dal-hou',
    name: 'The Lone Star Shot',
    highway: 'I-45 SOUTH', shield: '45',
    from: 'dallas', to: 'houston',
    region: 'south',
    startHour: 9,
    blurb: 'Dallas straight down to Houston on the real I-45 — piney-woods Texas, one giant Sam Houston, and heat shimmer all the way.',
    a: [-96.7970, 32.7767], b: [-95.3698, 29.7604],
    towns: [
      ['Ennis', 32.3293, -96.6253],
      ['Corsicana', 32.0954, -96.4689],
      ['Fairfield', 31.7249, -96.1653],
      ['Buffalo', 31.4638, -96.0580],
      ['Centerville', 31.2577, -95.9783],
      ['Madisonville', 30.9499, -95.9116],
      ['Huntsville', 30.7235, -95.5508],
      ['Conroe', 30.3119, -95.4561],
      ['The Woodlands', 30.1658, -95.4613],
    ],
  },
];

const R_EARTH_MI = 3958.8;
const rad = d => d * Math.PI / 180;

function haversineMi(a, b) {          // a,b = [lon,lat]
  const dLat = rad(b[1] - a[1]), dLon = rad(b[0] - a[0]);
  const s = Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * R_EARTH_MI * Math.asin(Math.sqrt(s));
}

function bearingDeg(a, b) {           // initial bearing a → b
  const y = Math.sin(rad(b[0] - a[0])) * Math.cos(rad(b[1]));
  const x = Math.cos(rad(a[1])) * Math.sin(rad(b[1])) -
    Math.sin(rad(a[1])) * Math.cos(rad(b[1])) * Math.cos(rad(b[0] - a[0]));
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

const normTurn = d => ((d + 540) % 360) - 180;   // signed smallest turn

/* Ramer–Douglas–Peucker simplification (degrees space, fine for display) */
function rdp(pts, eps) {
  if (pts.length < 3) return pts;
  const [x1, y1] = pts[0], [x2, y2] = pts[pts.length - 1];
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1e-12;
  let iMax = 0, dMax = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / len;
    if (d > dMax) { dMax = d; iMax = i; }
  }
  if (dMax <= eps) return [pts[0], pts[pts.length - 1]];
  return rdp(pts.slice(0, iMax + 1), eps).slice(0, -1).concat(rdp(pts.slice(iMax), eps));
}

async function overpass(query) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'greatamerican-roadrace-bake/1.0' },
      body: 'data=' + encodeURIComponent(query),
    });
    if (res.ok) return res.json();
    if ((res.status === 429 || res.status === 504) && attempt < 6) {
      const wait = 5000 * 2 ** attempt;
      console.log(`  overpass ${res.status}, retrying in ${wait / 1000}s…`);
      await new Promise(r => setTimeout(r, wait));
      continue;
    }
    throw new Error(`overpass ${res.status} ${res.statusText}`);
  }
}

/* intersection of segments a1-a2 / b1-b2 in [lon,lat] space (lon scaled by kx).
   Returns fraction along a, or null. */
function segCross(a1, a2, b1, b2, kx) {
  const ax = (a2[0] - a1[0]) * kx, ay = a2[1] - a1[1];
  const bx = (b2[0] - b1[0]) * kx, by = b2[1] - b1[1];
  const d = ax * by - ay * bx;
  if (Math.abs(d) < 1e-15) return null;
  const cx = (b1[0] - a1[0]) * kx, cy = b1[1] - a1[1];
  const t = (cx * by - cy * bx) / d;
  const u = (cx * ay - cy * ax) / d;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  /* crossing angle: reject near-parallel merges (our own ramps) */
  const ang = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)) * 180 / Math.PI;
  if (Math.min(ang, 180 - ang) < 30) return null;
  return t;
}

/* elevation with two providers + a local cache (tools/.elev-cache.json) so
   re-bakes don't re-query thousands of points */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const CACHE_URL = new URL('./.elev-cache.json', import.meta.url);
const elevCache = existsSync(CACHE_URL) ? JSON.parse(readFileSync(CACHE_URL, 'utf8')) : {};
const eKey = p => `${p[1].toFixed(5)},${p[0].toFixed(5)}`;
let elevProvider = 'openmeteo';

async function elevBatchFt(batch) {          // batch of [lon,lat] → feet[]
  const need = batch.filter(p => !(eKey(p) in elevCache));
  if (need.length && elevProvider === 'openmeteo') {
    try {
      const lats = need.map(p => p[1].toFixed(5)).join(',');
      const lons = need.map(p => p[0].toFixed(5)).join(',');
      const el = await getJSON(`https://api.open-meteo.com/v1/elevation?latitude=${lats}&longitude=${lons}`);
      need.forEach((p, i) => { elevCache[eKey(p)] = el.elevation[i]; });
      await new Promise(r => setTimeout(r, 2500));
    } catch (e) {
      console.log(`  open-meteo gave up (${e.message.slice(0, 40)}) — switching to opentopodata`);
      elevProvider = 'otd';
    }
  }
  if (elevProvider === 'otd') {
    const still = batch.filter(p => !(eKey(p) in elevCache));
    if (still.length) {
      const locs = still.map(p => `${p[1].toFixed(5)},${p[0].toFixed(5)}`).join('|');
      const el = await getJSON(`https://api.opentopodata.org/v1/srtm90m?locations=${locs}`);
      still.forEach((p, i) => { elevCache[eKey(p)] = el.results[i].elevation ?? 0; });
      await new Promise(r => setTimeout(r, 1200));   // 1 req/sec limit
    }
  }
  writeFileSync(CACHE_URL, JSON.stringify(elevCache));
  return batch.map(p => Math.round((elevCache[eKey(p)] || 0) * 3.28084));
}

async function getJSON(url) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': 'greatamerican-roadrace-bake/1.0' } });
    if (res.ok) return res.json();
    if ([429, 500, 502, 503, 504].includes(res.status) && attempt < 7) {
      const wait = 2000 * 2 ** attempt;
      console.log(`  ${res.status}, retrying in ${wait / 1000}s…`);
      await new Promise(r => setTimeout(r, wait));
      continue;
    }
    throw new Error(`${res.status} ${res.statusText} — ${url}`);
  }
}

async function bake(def) {
  console.log(`\n=== ${def.name} (${def.from} → ${def.to}) ===`);
  const wayPts = [def.a, ...(def.via || []), def.b].map(p => `${p[0]},${p[1]}`).join(';');
  const url = `https://router.project-osrm.org/route/v1/driving/${wayPts}` +
    `?overview=full&geometries=geojson`;
  const osrm = await getJSON(url);
  const route = osrm.routes[0];
  const coords = route.geometry.coordinates;          // [[lon,lat],...]
  const totalMi = route.distance / 1609.344;
  console.log(`  OSRM: ${coords.length} pts, ${totalMi.toFixed(1)} mi, ${(route.duration / 3600).toFixed(2)} h drive`);

  /* cumulative miles along the raw polyline */
  const cum = [0];
  for (let i = 1; i < coords.length; i++)
    cum.push(cum[i - 1] + haversineMi(coords[i - 1], coords[i]));
  const lenMi = cum[cum.length - 1];

  /* resample every quarter mile */
  const STEP = 0.25;
  const nSteps = Math.floor(lenMi / STEP);
  const samples = [];
  let j = 0;
  for (let k = 0; k <= nSteps; k++) {
    const target = k * STEP;
    while (j < cum.length - 2 && cum[j + 1] < target) j++;
    const span = cum[j + 1] - cum[j] || 1e-9;
    const t = (target - cum[j]) / span;
    samples.push([
      coords[j][0] + (coords[j + 1][0] - coords[j][0]) * t,
      coords[j][1] + (coords[j + 1][1] - coords[j][1]) * t,
    ]);
  }

  /* signed degrees of turn per mile (sum of quarter-mile bearing deltas) */
  const bearings = [];
  for (let k = 0; k + 1 < samples.length; k++)
    bearings.push(bearingDeg(samples[k], samples[k + 1]));
  const miles = Math.floor(lenMi);
  const curves = [];
  for (let m = 0; m < miles; m++) {
    let sum = 0;
    for (let q = m * 4; q < (m + 1) * 4 && q + 1 < bearings.length; q++)
      sum += normTurn(bearings[q + 1] - bearings[q]);
    curves.push(sum);
  }
  /* light smoothing so one sharp kink doesn't spike a whole mile */
  const smooth = curves.map((c, i) => {
    const a = curves[Math.max(0, i - 1)], b = curves[Math.min(curves.length - 1, i + 1)];
    return Math.round((a + 2 * c + b) / 4);
  });
  const mags = smooth.map(Math.abs).sort((x, y) => x - y);
  console.log(`  curves deg/mi — median ${mags[Math.floor(mags.length / 2)]}, p90 ${mags[Math.floor(mags.length * 0.9)]}, max ${mags[mags.length - 1]}`);

  /* elevation at every quarter-mile sample (open-meteo, batches of 90) —
     mile-level sampling flattens every crest and dip into a straight ramp */
  const milePts = [];
  for (let m = 0; m <= miles; m++) milePts.push(samples[Math.min(m * 4, samples.length - 1)]);
  const elevFt = [];
  for (let off = 0; off < samples.length; off += 90)
    elevFt.push(...await elevBatchFt(samples.slice(off, off + 90)));
  /* interstates never exceed ~7% — anything steeper is the DEM measuring the
     mountain ABOVE a tunnel (Eisenhower!). Clamp with a slope-limited envelope. */
  const maxStep = Math.round(370 * STEP);        // ft per sample ≈ 7% grade
  for (let i = 1; i < elevFt.length; i++)
    elevFt[i] = Math.min(elevFt[i], elevFt[i - 1] + maxStep);
  for (let i = elevFt.length - 2; i >= 0; i--)
    elevFt[i] = Math.min(elevFt[i], elevFt[i + 1] + maxStep);
  let undul = 0;
  for (let i = 2; i < elevFt.length; i++)
    if ((elevFt[i] - elevFt[i - 1]) * (elevFt[i - 1] - elevFt[i - 2]) < 0) undul++;
  console.log(`  elevation ft — ${elevFt.length} pts @ ${STEP} mi, start ${elevFt[0]}, max ${Math.max(...elevFt)}, end ${elevFt[elevFt.length - 1]}, ${undul} slope reversals`);

  /* town mileposts: nearest quarter-mile sample */
  const towns = def.towns.map(([name, lat, lon]) => {
    let best = 0, bd = Infinity;
    for (let k = 0; k < samples.length; k++) {
      const d = haversineMi(samples[k], [lon, lat]);
      if (d < bd) { bd = d; best = k; }
    }
    return { mi: Math.round(best * STEP), name, off: +bd.toFixed(1) };
  }).sort((a, b) => a.mi - b.mi);
  for (const t of towns) console.log(`  MP ${String(t.mi).padStart(3)}  ${t.name}${t.off > 4 ? `  (⚠ ${t.off} mi off-route)` : ''}`);

  /* --- real roadside infrastructure from Overpass; long routes are queried
         in chunks or the server times out and silently returns nothing --- */
  const kx = Math.cos(rad((def.a[1] + def.b[1]) / 2));
  const osmSeen = new Set();
  const osm = { elements: [] };
  for (let c0 = 0; c0 < milePts.length; c0 += 240) {
    const chunk = milePts.slice(Math.max(0, c0 - 2), c0 + 242);
    const polyStr = chunk.map(p => `${p[1].toFixed(4)},${p[0].toFixed(4)}`).join(',');
    const part = await overpass(
      `[out:json][timeout:180];(` +
      `node[highway=motorway_junction](around:130,${polyStr});` +
      `way[waterway~"^(river|canal)$"][name](around:90,${polyStr});` +
      `way[bridge][bridge!=no][highway~"^(motorway_link|trunk|trunk_link|primary|primary_link|secondary|tertiary|unclassified|residential)$"](around:45,${polyStr});` +
      `node[amenity=fuel](around:300,${polyStr});` +
      `way[amenity=fuel](around:300,${polyStr});` +
      `);out tags geom;`);
    if (part.remark) console.log(`  overpass remark: ${part.remark}`);
    for (const el of part.elements) {
      const k = el.type + el.id;
      if (!osmSeen.has(k)) { osmSeen.add(k); osm.elements.push(el); }
    }
    await new Promise(r => setTimeout(r, 3000));
  }
  console.log(`  overpass: ${osm.elements.length} elements`);

  const nearestSampleMi = (lat, lon) => {
    let best = 0, bd = Infinity;
    for (let k = 0; k < samples.length; k++) {
      const d = haversineMi(samples[k], [lon, lat]);
      if (d < bd) { bd = d; best = k; }
    }
    return { mi: best * STEP, d: bd };
  };
  /* where does a way's polyline actually cross the route? (null = parallel, not crossing) */
  const crossingMi = geom => {
    for (let i = 0; i + 1 < geom.length; i++) {
      const b1 = [geom[i].lon, geom[i].lat], b2 = [geom[i + 1].lon, geom[i + 1].lat];
      const lo = Math.min(b1[1], b2[1]) - 0.01, hi = Math.max(b1[1], b2[1]) + 0.01;
      const lolo = Math.min(b1[0], b2[0]) - 0.01, lohi = Math.max(b1[0], b2[0]) + 0.01;
      for (let k = 0; k + 1 < samples.length; k++) {
        const a1 = samples[k], a2 = samples[k + 1];
        if (a1[1] < lo && a2[1] < lo || a1[1] > hi && a2[1] > hi) continue;
        if (a1[0] < lolo && a2[0] < lolo || a1[0] > lohi && a2[0] > lohi) continue;
        const t = segCross(a1, a2, b1, b2, kx);
        if (t != null) return (k + t) * STEP;
      }
    }
    return null;
  };

  /* real exits: number + destination, deduped and spaced out */
  let exits = [];
  for (const el of osm.elements) {
    if (el.type !== 'node' || !el.tags || el.tags.highway !== 'motorway_junction') continue;
    const ref = (el.tags.ref || '').split(';')[0].trim();
    const dest = (el.tags['exit_to'] || el.tags.name || '').split(';')[0].trim();
    if (!ref && !dest) continue;
    const { mi, d } = nearestSampleMi(el.lat, el.lon);
    if (d > 0.09 || mi < 2.5 || mi > miles - 3) continue;
    exits.push({ mi: +mi.toFixed(2), ref, name: dest.slice(0, 30) });
  }
  exits.sort((a, b) => a.mi - b.mi);
  const pickedExits = [];
  for (const ex of exits) {
    const last = pickedExits[pickedExits.length - 1];
    if (last && (ex.mi - last.mi < 2.0 || (ex.ref && ex.ref === last.ref))) {
      if (ex.name && !last.name && ex.ref === last.ref) last.name = ex.name;
      continue;
    }
    pickedExits.push(ex);
  }
  exits = pickedExits.slice(0, 48);

  /* real water crossings: must genuinely intersect the route */
  const BIG_RIVERS = /columbia|willamette|sacramento|san joaquin|colorado|snake|cowlitz/i;
  let rivers = [];
  for (const el of osm.elements) {
    if (el.type !== 'way' || !el.tags || !el.tags.waterway || !el.geometry) continue;
    const mi = crossingMi(el.geometry);
    if (mi == null || mi < 2 || mi > miles - 3) continue;
    rivers.push({ mi: +mi.toFixed(2), name: el.tags.name, len: BIG_RIVERS.test(el.tags.name) ? 0.5 : 0.16 });
  }
  rivers.sort((a, b) => a.mi - b.mi);
  rivers = rivers.filter((r, i) => !rivers.slice(0, i).some(o =>
    Math.abs(o.mi - r.mi) < 2.5 && o.name === r.name || Math.abs(o.mi - r.mi) < 0.3)).slice(0, 14);
  if (def.extraRivers) {
    rivers = rivers.filter(r => !def.extraRivers.some(x => r.mi > x.mi - 1 && r.mi < x.mi + x.len + 1))
      .concat(def.extraRivers).sort((a, b) => a.mi - b.mi);
  }

  /* real overpasses: side roads bridging across the interstate */
  let overpasses = [];
  for (const el of osm.elements) {
    if (el.type !== 'way' || !el.tags || !el.tags.bridge || !el.geometry) continue;
    const mi = crossingMi(el.geometry);
    if (mi == null || mi < 2 || mi > miles - 3) continue;
    overpasses.push({ mi: +mi.toFixed(2), name: (el.tags.name || '').slice(0, 30) });
  }
  overpasses.sort((a, b) => a.mi - b.mi);
  const pickedOv = [];
  for (const ov of overpasses) {
    const last = pickedOv[pickedOv.length - 1];
    if (last && ov.mi - last.mi < 1.1) continue;
    if (rivers.some(r => ov.mi > r.mi - 0.3 && ov.mi < r.mi + r.len + 0.3)) continue;
    pickedOv.push(ov);
  }
  overpasses = pickedOv.slice(0, 44);

  /* real gas stations near the highway */
  let fuel = [];
  for (const el of osm.elements) {
    if (!el.tags || el.tags.amenity !== 'fuel') continue;
    const pt = el.type === 'node' ? [el.lon, el.lat]
      : el.geometry && el.geometry.length ? [el.geometry[0].lon, el.geometry[0].lat] : null;
    if (!pt) continue;
    const { mi, d } = nearestSampleMi(pt[1], pt[0]);
    if (d > 0.3 || mi < 5 || mi > miles - 6) continue;
    fuel.push({ mi: +mi.toFixed(1), name: (el.tags.name || el.tags.brand || '').slice(0, 22) });
  }
  fuel.sort((a, b) => a.mi - b.mi || (b.name ? 1 : 0) - (a.name ? 1 : 0));
  fuel = fuel.filter((f, i) => {
    const prev = fuel.slice(0, i).filter(o => Math.abs(o.mi - f.mi) < 1.0);
    return !prev.length;
  }).slice(0, 90);

  console.log(`  exits ${exits.length}, rivers ${rivers.length} [${rivers.map(r => r.name).join(', ')}], overpasses ${overpasses.length}, fuel ${fuel.length}`);
  const gaps = fuel.map((f, i) => i ? f.mi - fuel[i - 1].mi : f.mi);
  console.log(`  fuel gaps — max ${Math.max(...gaps, 0).toFixed(0)} mi; named: ${fuel.filter(f => f.name).length}`);

  /* a fork whose milepost is derived from real interchange coordinates */
  let fork = def.fork ? { ...def.fork } : null;
  if (fork && def.forkAt) {
    const { mi } = nearestSampleMi(def.forkAt[1], def.forkAt[0]);
    fork.mi = +mi.toFixed(1);
    console.log(`  fork (${fork.sign}) at MP ${fork.mi}, keep ${fork.keep}`);
  }
  /* landmarks with negative mi count back from the end */
  const landmarks = (def.landmarks || []).map(lm =>
    lm.mi < 0 ? { ...lm, mi: +(miles + lm.mi).toFixed(1) } : lm);

  /* display polyline for the atlas: simplified + rounded */
  const geo = rdp(coords, 0.0022).map(([lon, lat]) => [+lon.toFixed(4), +lat.toFixed(4)]);
  console.log(`  geo polyline: ${geo.length} pts`);

  const baked = {
    id: def.id, name: def.name, highway: def.highway, shield: def.shield,
    from: def.from, to: def.to, region: def.region, startHour: def.startHour,
    blurb: def.blurb,
    miles, par: Math.round((miles / 95) * 20) / 20,
    towns: towns.map(({ mi, name }) => ({ mi, name })),
    exits, rivers, overpasses, fuel,
    landmarks,
    fork,
    curves: smooth, elevFt, elevStep: STEP, geo,
  };
  if (def.branches) {
    baked.branches = {};
    for (const bd of def.branches) baked.branches[bd.id] = await bake(bd);
  }
  return baked;
}

const baked = [];
for (const def of ROUTES) baked.push(await bake(def));

const out =
`/* ============================================================
   REAL ROUTES — actual US interstate geometry, baked from
   OpenStreetMap (via OSRM) + Copernicus DEM elevations.
   GENERATED FILE — edit tools/bake-routes.mjs and re-run:
     node tools/bake-routes.mjs
   curves[m] = signed degrees of heading change in mile m (+ = right)
   elevFt[m] = elevation in feet at milepost m
   geo       = [lon, lat] polyline for drawing the route map
   ============================================================ */

'use strict';

const REAL_ROUTES = ${JSON.stringify(baked, null, 1).replace(/\n {2,}/g, s => s)};
`;

writeFileSync(new URL('../js/routes.js', import.meta.url), out);
console.log(`\nWrote js/routes.js (${(out.length / 1024).toFixed(0)} KB)`);
