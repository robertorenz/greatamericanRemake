/* ============================================================
   The Great American Cross-Country Road Race — remake
   Data: cities, highways, races, regions, US map outline
   ============================================================ */

'use strict';

/* Map space is 960 x 600 */
const CITIES = {
  seattle:     { name: 'Seattle',        x: 105, y: 105 },
  portland:    { name: 'Portland',       x:  88, y: 152 },
  sf:          { name: 'San Francisco',  x:  62, y: 258 },
  la:          { name: 'Los Angeles',    x:  98, y: 345 },
  vegas:       { name: 'Las Vegas',      x: 155, y: 300 },
  phoenix:     { name: 'Phoenix',        x: 195, y: 372 },
  slc:         { name: 'Salt Lake City', x: 220, y: 215 },
  denver:      { name: 'Denver',         x: 330, y: 255 },
  albuquerque: { name: 'Albuquerque',    x: 300, y: 350 },
  okc:         { name: 'Oklahoma City',  x: 455, y: 350 },
  dallas:      { name: 'Dallas',         x: 465, y: 420 },
  houston:     { name: 'Houston',        x: 495, y: 480 },
  kansascity:  { name: 'Kansas City',    x: 485, y: 280 },
  minneapolis: { name: 'Minneapolis',    x: 525, y: 148 },
  chicago:     { name: 'Chicago',        x: 605, y: 198 },
  stlouis:     { name: 'St. Louis',      x: 575, y: 278 },
  memphis:     { name: 'Memphis',        x: 585, y: 360 },
  neworleans:  { name: 'New Orleans',    x: 615, y: 472 },
  atlanta:     { name: 'Atlanta',        x: 690, y: 380 },
  miami:       { name: 'Miami',          x: 848, y: 540 },
  dc:          { name: 'Washington DC',  x: 793, y: 265 },
  ny:          { name: 'New York',       x: 828, y: 213 },
  boston:      { name: 'Boston',         x: 858, y: 168 },
  /* real-route-only endpoints: hidden from the arcade atlas */
  cosprings:   { name: 'Colorado Springs',    x: 326, y: 290, hidden: true },
  denairport:  { name: 'Denver Intl Airport', x: 350, y: 247, hidden: true },
};

/* Highways: [cityA, cityB, miles, region]
   Regions drive scenery + weather odds: desert, mountain, plains, south, coast, east */
const ROADS = [
  ['seattle', 'portland',      175, 'coast'],
  ['portland', 'sf',           635, 'coast'],
  ['seattle', 'slc',           840, 'mountain'],
  ['sf', 'la',                 385, 'coast'],
  ['sf', 'slc',                735, 'desert'],
  ['la', 'vegas',              270, 'desert'],
  ['la', 'phoenix',            375, 'desert'],
  ['vegas', 'slc',             420, 'desert'],
  ['vegas', 'phoenix',         300, 'desert'],
  ['phoenix', 'albuquerque',   420, 'desert'],
  ['slc', 'denver',            520, 'mountain'],
  ['denver', 'albuquerque',    450, 'mountain'],
  ['albuquerque', 'okc',       540, 'plains'],
  ['albuquerque', 'dallas',    650, 'plains'],
  ['denver', 'kansascity',     600, 'plains'],
  ['okc', 'dallas',            210, 'plains'],
  ['okc', 'kansascity',        350, 'plains'],
  ['okc', 'memphis',           465, 'plains'],
  ['dallas', 'houston',        240, 'south'],
  ['dallas', 'memphis',        450, 'south'],
  ['houston', 'neworleans',    350, 'south'],
  ['kansascity', 'stlouis',    250, 'plains'],
  ['kansascity', 'minneapolis',440, 'plains'],
  ['minneapolis', 'chicago',   400, 'plains'],
  ['chicago', 'stlouis',       300, 'plains'],
  ['stlouis', 'memphis',       285, 'south'],
  ['memphis', 'atlanta',       385, 'south'],
  ['memphis', 'neworleans',    395, 'south'],
  ['neworleans', 'atlanta',    470, 'south'],
  ['atlanta', 'miami',         660, 'south'],
  ['atlanta', 'dc',            640, 'east'],
  ['chicago', 'dc',            700, 'east'],
  ['chicago', 'ny',            790, 'east'],
  ['stlouis', 'dc',            820, 'east'],
  ['dc', 'ny',                 225, 'east'],
  ['ny', 'boston',             215, 'east'],
];

/* ---------------- Garage ----------------
   ratings 1–5: accel, handling, econ. top = mph.
   perk: 'radar' (detector range x1.6), 'offroad' (shoulder barely slows it),
         'tough' (crashes are half as bad) */
const CAR_COLORS = [
  { id: 'red',      name: 'Rally Red',      hex: '#c8442c' },
  { id: 'blue',     name: 'Midnight Blue',  hex: '#2b5d8f' },
  { id: 'green',    name: 'Racing Green',   hex: '#1a7a52' },
  { id: 'white',    name: 'Arctic White',   hex: '#e8e6de' },
  { id: 'graphite', name: 'Graphite',       hex: '#4a4f57' },
  { id: 'sand',     name: 'Desert Sand',    hex: '#c8a45c' },
  { id: 'orange',   name: 'Sunburst Orange',hex: '#e0862c' },
  { id: 'teal',     name: 'Gulf Teal',      hex: '#2c7a78' },
];

const CARS = [
  { id: 'vantage',  name: 'Vantage GT',        shape: 'coupe',   top: 199, accel: 5, handling: 3, econ: 1,
    color: 'red',      blurb: 'Italian exotic. Nothing on the road touches it — if you can feed it.' },
  { id: 'roadmstr', name: 'Roadmaster 442',    shape: 'muscle',  top: 186, accel: 5, handling: 2, econ: 1,
    color: 'graphite', blurb: 'Big-block muscle. Brutal off the line, allergic to corners.' },
  { id: 'targa',    name: 'Targa 88',          shape: 'targa',   top: 182, accel: 3, handling: 5, econ: 3,
    color: 'teal',     blurb: 'Open-top precision. Carves mountain passes like nothing else.' },
  { id: 'arrow',    name: 'Silver Arrow Turbo',shape: 'sedan',   top: 178, accel: 4, handling: 4, econ: 3,
    color: 'white',    blurb: 'European turbo sedan. Fast, composed, no bad habits.' },
  { id: 'intercep', name: 'Interceptor SE',    shape: 'intercep',top: 172, accel: 3, handling: 3, econ: 3,
    color: 'graphite', perk: 'radar',
    blurb: 'Surplus highway-patrol unit. Its old radar gear sniffs speed traps from far out.' },
  { id: 'brougham', name: 'Cruiser Brougham',  shape: 'brougham',top: 158, accel: 2, handling: 2, econ: 3,
    color: 'sand',     blurb: 'Two tons of land yacht. Slow, thirsty in the hills, unbothered by everything.' },
  { id: 'wagoneer', name: 'Wagoneer Estate',   shape: 'wagon',   top: 150, accel: 2, handling: 2, econ: 4,
    color: 'green',    blurb: 'The family hauler. Sips fuel and skips gas stops the hotshots can\'t.' },
  { id: 'sundowner',name: 'Sundowner 4x4',     shape: 'pickup',  top: 148, accel: 3, handling: 2, econ: 2,
    color: 'orange',   perk: 'offroad',
    blurb: 'High-riding ranch truck. Shoulder, grass and gravel barely slow it down.' },
  { id: 'pony',     name: 'Pony LX',           shape: 'hatch',   top: 142, accel: 3, handling: 5, econ: 5,
    color: 'blue',     blurb: 'Featherweight hatch. Huge range, dartlike steering, no top end.' },
  { id: 'econovan', name: 'Econovan Custom',   shape: 'van',     top: 136, accel: 1, handling: 1, econ: 3,
    color: 'white',    perk: 'tough',
    blurb: 'Shag-carpeted box on wheels. Bounces off traffic that would spin anything else.' },
];

/* The four races. par = default record, in game-hours. */
const RACES = [
  {
    id: 'sprint',
    name: 'Dixie Dash',
    from: 'chicago', to: 'neworleans',
    blurb: 'Chicago to New Orleans. A one-day shakedown run — learn the car before you cross the country.',
    par: 9.5,
  },
  {
    id: 'golden',
    name: 'The Golden Gate Run',
    from: 'sf', to: 'dc',
    blurb: 'San Francisco to Washington DC. Desert, mountains and plains between you and the Capitol.',
    par: 26,
  },
  {
    id: 'coast',
    name: 'Rain City to the Keys',
    from: 'seattle', to: 'miami',
    blurb: 'Seattle to Miami. The longest diagonal in America — every kind of weather on one tank at a time.',
    par: 30,
  },
  {
    id: 'great',
    name: 'The Great American',
    from: 'la', to: 'ny',
    blurb: 'Los Angeles to New York. The classic. Pick any route, dodge the smokeys, beat the record.',
    par: 25,
  },
];

/* Scenery + weather personality per region */
const REGIONS = {
  desert: {
    label: 'Desert',
    grass: ['#b4854c', '#a97c46'], grassNight: ['#3a2c1c', '#352818'],
    rumble: ['#c9c4b4', '#a4402e'],
    horizon: '#8a5f38',
    sprites: ['cactus', 'cactus', 'mesa', 'billboard', 'deadtree'],
    weather: { clear: 0.9, rain: 0.04, fog: 0.06, snow: 0, sleet: 0 },
    curviness: 0.65, hilliness: 0.5,
  },
  mountain: {
    label: 'Mountains',
    grass: ['#5a7350', '#516a48'], grassNight: ['#1c2419', '#181f15'],
    rumble: ['#cfc9bb', '#a4402e'],
    horizon: '#4d5e56',
    sprites: ['pine', 'pine', 'pine', 'boulder', 'billboard'],
    weather: { clear: 0.44, rain: 0.12, fog: 0.1, snow: 0.22, sleet: 0.12 },
    curviness: 1.15, hilliness: 1.0,
  },
  plains: {
    label: 'Great Plains',
    grass: ['#7d9b52', '#74914b'], grassNight: ['#232b17', '#1f2714'],
    rumble: ['#d3cebe', '#a4402e'],
    horizon: '#6f8749',
    sprites: ['barn', 'silo', 'billboard', 'tree', 'tree'],
    weather: { clear: 0.65, rain: 0.16, fog: 0.05, snow: 0.07, sleet: 0.07 },
    curviness: 0.5, hilliness: 0.3,
  },
  south: {
    label: 'Deep South',
    grass: ['#5f8a4a', '#578143'], grassNight: ['#1b2615', '#172112'],
    rumble: ['#d3cebe', '#a4402e'],
    horizon: '#517543',
    sprites: ['tree', 'tree', 'palm', 'billboard', 'shack'],
    weather: { clear: 0.55, rain: 0.35, fog: 0.1, snow: 0, sleet: 0 },
    curviness: 0.65, hilliness: 0.35,
  },
  coast: {
    label: 'Pacific Coast',
    grass: ['#6b8f55', '#62864d'], grassNight: ['#1e2817', '#1a2314'],
    rumble: ['#d3cebe', '#a4402e'],
    horizon: '#4c6e5e',
    sprites: ['palm', 'pine', 'tree', 'billboard', 'palm'],
    weather: { clear: 0.57, rain: 0.18, fog: 0.2, snow: 0, sleet: 0.05 },
    curviness: 0.95, hilliness: 0.6,
  },
  east: {
    label: 'Eastern Seaboard',
    grass: ['#6a8c4f', '#618348'], grassNight: ['#1d2716', '#192213'],
    rumble: ['#d3cebe', '#a4402e'],
    horizon: '#54724a',
    sprites: ['tree', 'tree', 'billboard', 'barn', 'pine'],
    weather: { clear: 0.46, rain: 0.22, fog: 0.12, snow: 0.08, sleet: 0.12 },
    curviness: 0.75, hilliness: 0.5,
  },
};

const BILLBOARD_TEXTS = [
  'EAT', 'MOTEL', 'GAS AHEAD', 'BUCKLE UP', 'LAST CHANCE GAS',
  'SEE THE CAVERNS', 'FIREWORKS', 'PECANS 2 MI', 'RENO FUN', 'WORLD\'S BIGGEST PIE',
];

/* Simplified continental US outline for the atlas map (960x600 space) */
const US_OUTLINE = [
  [78, 95], [165, 78], [300, 70], [450, 62], [545, 88],
  [575, 120], [600, 145], [628, 118], [665, 128], [700, 100],
  [745, 118], [800, 82], [828, 105], [845, 145],
  [858, 160], [842, 205], [858, 250], [838, 298], [848, 340],
  [805, 398], [815, 442], [852, 470], [878, 540], [852, 558],
  [820, 505], [795, 462], [735, 452], [655, 458], [605, 475],
  [565, 458], [525, 482], [488, 522], [438, 562], [408, 540],
  [388, 482], [335, 472], [325, 432], [255, 432], [185, 422],
  [122, 402], [78, 372], [55, 302], [48, 252], [62, 182],
  [58, 132], [78, 95],
];

/* Great Lakes squiggle, purely decorative */
const GREAT_LAKES = [
  [[560, 118], [585, 138], [598, 128], [590, 108], [568, 104]],
  [[612, 130], [640, 150], [652, 138], [636, 118], [618, 118]],
];
