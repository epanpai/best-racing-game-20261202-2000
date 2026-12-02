// Track spline: closed Catmull-Rom loop sampled into a dense polyline.
// One job: geometry — points, tangents, nearest-sample lookup, off-track test.
import { CONFIG, TRACK_POINTS, BOOST_PADS } from './config.js';
import { clamp } from './random.js';

const SAMPLES = 1400;

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

export function buildTrack() {
  const pts = TRACK_POINTS;
  const n = pts.length;
  const samples = [];
  const per = SAMPLES / n;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let j = 0; j < per; j++) {
      const t = j / per;
      samples.push({ x: catmull(p0[0], p1[0], p2[0], p3[0], t), y: catmull(p0[1], p1[1], p2[1], p3[1], t) });
    }
  }
  // Tangents and cumulative length.
  let total = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = samples[i], b = samples[(i + 1) % samples.length];
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    a.tx = dx / (len || 1); a.ty = dy / (len || 1);
    a.angle = Math.atan2(dy, dx);
    a.s = total; total += len;
  }
  const boosts = BOOST_PADS.map((f) => {
    const s = samples[Math.floor(f * samples.length)];
    return { x: s.x, y: s.y, angle: s.angle, f };
  });
  return { samples, total, boosts, halfWidth: CONFIG.trackWidth / 2 };
}

// Nearest sample index to (x, y), seeded by the previous index so the search
// stays local and cheap even with 1400 samples.
export function nearestSample(track, x, y, hint) {
  const { samples } = track;
  let best = hint, bestD = Infinity;
  const span = 90;
  for (let k = -span; k <= span; k++) {
    const i = (hint + k + samples.length) % samples.length;
    const dx = samples[i].x - x, dy = samples[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  // Rare teleport (respawn): fall back to a full scan.
  if (bestD > 260 * 260) {
    for (let i = 0; i < samples.length; i++) {
      const dx = samples[i].x - x, dy = samples[i].y - y;
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = i; }
    }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

export function pointAt(track, f) {
  const s = track.samples[Math.floor(((f % 1) + 1) % 1 * track.samples.length)];
  return s;
}

// Lateral offset from the centreline at sample i (positive = left of travel).
export function lateralOffset(track, i, x, y) {
  const s = track.samples[i];
  const dx = x - s.x, dy = y - s.y;
  return dx * -s.ty + dy * s.tx;
}

export function isOffTrack(track, i, x, y) {
  return nearestSample(track, x, y, i).dist > track.halfWidth;
}

export function clampToTrack(track, i) {
  return clamp(i, 0, track.samples.length - 1);
}
