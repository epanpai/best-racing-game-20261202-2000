// Sunset Coast GP — tuning, palette and track layout. One job: constants.
// A coastal circuit: long beach straight, cliff hairpin, harbour S-curves,
// sunset palette so the track reads in a single screenshot.
export const CONFIG = {
  title: 'SUNSET COAST GP',
  lapsToWin: 3,
  racerCount: 8,
  trackWidth: 150,
  worldW: 3400,
  worldH: 2200,
  // Canvas is 1280x720; camera zoom when chasing the player.
  camZoom: 0.62,
  maxSpeed: 440, // px/s on tarmac (~ 240 km/h shown)
  offTrackMax: 170,
  accel: 380,
  brake: 620,
  reverseMax: 160,
  steerRate: 2.6,
  grip: 3.2,
  boostSpeed: 620,
  boostTime: 1.1,
  nitroMax: 100,
  aiSkill: [0.99, 0.97, 0.95, 0.93, 0.90, 0.88, 0.85],
  aiNames: ['YOU', 'MARLOW', 'KITE', 'SOLEN', 'BRINE', 'VESPA', 'ORIN', 'TALLOW'],
  carColors: ['#ffcf3d', '#ff5a5a', '#4ecbff', '#7dff6a', '#c77dff', '#ff8ad8', '#ff9a3d', '#e8e8e8'],
  palette: {
    grass: '#2e7d4f', grassDark: '#276b44', sand: '#e8c98a', sea: '#1d6f8f',
    seaDeep: '#155a75', asphalt: '#3a3f4a', asphaltEdge: '#f4f1de',
    kerbRed: '#e63946', kerbWhite: '#f1faee', line: '#ffd166',
    hud: '#101820', hudAccent: '#ffcf3d', boost: '#38e1ff',
  },
};

// Control points of the coastal loop (clockwise). The shape is the identity
// of the track: beach straight south, cliff hairpin west, harbour esses east.
export const TRACK_POINTS = [
  [1700, 1900], [2350, 1920], [2950, 1800], [3200, 1500], [3150, 1150],
  [2850, 900], [2900, 560], [2550, 320], [2050, 300], [1600, 380],
  [1150, 300], [700, 420], [420, 700], [380, 1050], [520, 1380],
  [800, 1560], [950, 1750], [1250, 1880],
];

// Boost pads sit on straights, as fractions along the loop (0..1).
export const BOOST_PADS = [0.06, 0.36, 0.68, 0.9];

export function kmh(pxPerSec) {
  return Math.round((pxPerSec / CONFIG.maxSpeed) * 242);
}
