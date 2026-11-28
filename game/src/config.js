// Wattle Run — every tuning number and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on screen size.

export const FIELD = { width: 1280, height: 720, groundY: 618 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How far the turkey runs before the Pinewood gate: reaching it is an escape. */
export const ESCAPE_METERS = 1200;

/** World metres per logical pixel of travel (distance = pixels scrolled * this). */
export const METERS_PER_PIXEL = 0.055;

export const TURKEY = {
  // Screen anchor: the turkey sits this far from the left edge and the world scrolls past it.
  anchorX: 330,
  width: 96,
  height: 84,
  duckHeight: 54,
  // A long, floaty arc: at running speed the bird is airborne for a full second, which is
  // what makes the jump-timing window wide enough for human thumbs.
  gravity: 2300,
  jumpVelocity: 1150,
  flapVelocity: 900,
  runSpeedStart: 330,
  runSpeedMax: 560,
  runSpeedRampMeters: 900,
  dashSpeed: 300,
  dashSeconds: 0.34,
  dashCooldown: 1.15,
  invulnerable: 1.6,
};

export const FARMER = {
  // The chase gap, in pixels of world space behind the turkey. It breathes with play: clean
  // running and dashes push him back, hits and mud let him close in, and he lunges on a timer.
  startGap: 430,
  minGap: 96,
  maxGap: 760,
  catchGap: 62,
  driftBackPerSecond: 15,
  closeOnHit: 130,
  closeInMudPerSecond: 150,
  lungeEveryMin: 4.5,
  lungeEveryMax: 7.5,
  lungeWindup: 0.55,
  lungeSeconds: 0.62,
  lungeSpeed: 340,
  recoverSeconds: 0.8,
};

export const HAZARD = {
  // Spawn pacing: the gap between obstacles shrinks as the run goes on.
  gapStart: 540,
  gapMin: 360,
  gapRampMeters: 1000,
  gapJitter: 190,
  knifeEveryMin: 2.6,
  knifeEveryMax: 4.6,
  knifeSpeed: 430,
  cornChance: 0.55,
  goldenCornChance: 0.06,
  mudChance: 0.16,
  nearMissPixels: 26,
};

export const SCORE = {
  perMeter: 1,
  corn: 25,
  goldenCorn: 150,
  nearMiss: 15,
  dashPast: 10,
};

export const LIVES = 3;

/** How many world things can exist at once; pools are allocated once, at boot. */
export const POOL = { obstacles: 40, particles: 260, floaters: 24 };

/** Stage boundaries in metres: the run crosses farmyard, kitchen yard, then the dusk woods. */
export const STAGES = [
  { until: 420, name: 'Huckleberry Farmyard' },
  { until: 840, name: 'The Kitchen Yard' },
  { until: Infinity, name: 'Pinewood Dusk' },
];

export const PALETTE = {
  text: '#fff6e8',
  textDim: '#f3d9ae',
  ink: '#3a2110',
  panel: 'rgba(46, 24, 8, 0.72)',
  panelEdge: '#ffb347',
  heart: '#e5484d',
  heartEmpty: 'rgba(255, 246, 232, 0.25)',
  corn: '#f7b731',
  cornDark: '#d98e04',
  dash: '#7bd88f',
  danger: '#ff5d47',
  // Three skies, lerped across the run: dawn gold, late-afternoon amber, pinewood dusk.
  skies: [
    { top: '#7ec8e3', mid: '#f7d08a', low: '#f9a65a', sun: '#fff3b0', hillFar: '#8a9a5b', hillNear: '#6d8143' },
    { top: '#5f9fd8', mid: '#f2a65a', low: '#e2703a', sun: '#ffe9a8', hillFar: '#7d8f57', hillNear: '#5f7038' },
    { top: '#2e4370', mid: '#b65c7a', low: '#e2703a', sun: '#ffb37a', hillFar: '#3d4a3a', hillNear: '#2c3a2c' },
  ],
  groundTop: '#9c6b30',
  ground: '#7a4f21',
  groundDark: '#5d3c17',
  grass: '#7fae4c',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'wattle-run.best';
