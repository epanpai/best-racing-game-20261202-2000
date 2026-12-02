// Cars: arcade physics for the player, spline-following AI for rivals.
// One job: how every car moves, drifts, boosts and bumps.
import { CONFIG } from './config.js';
import { clamp, angleDiff } from './random.js';
import { nearestSample, lateralOffset } from './track.js';

export function makeCar(i, name, color, skill, track, gridSlot) {
  const start = track.samples[0];
  const row = Math.floor(gridSlot / 2), col = gridSlot % 2;
  const back = (row * 64) + 40;
  const side = (col === 0 ? -34 : 34);
  const x = start.x - start.tx * back - start.ty * side;
  const y = start.y - start.ty * back + start.tx * side;
  return {
    i, name, color, skill, isPlayer: i === 0,
    x, y, angle: start.angle, speed: 0,
    sample: 0, lap: 1, progress: 0, totalProgress: 0, lastSample: 0,
    lapTimes: [], lapStart: 0, bestLap: null, finished: false, finishTime: null,
    nitro: CONFIG.nitroMax, boosting: false, boostLeft: 0, offTrack: false,
    drift: 0, wobble: 0, finishedRank: 0,
  };
}

export function resetCarToTrack(car, track) {
  const s = track.samples[car.sample];
  car.x = s.x; car.y = s.y; car.angle = s.angle; car.speed = Math.min(car.speed, 120);
}

// Player physics: throttle, brake/reverse, steering that bites with speed,
// drift when steering hard at speed, off-track drag, boost pads + nitro.
export function drivePlayer(car, input, dt, track, audio) {
  const c = CONFIG;
  const steerInput = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  const onTarmac = !car.offTrack;
  const top = car.boostLeft > 0 ? c.boostSpeed : (onTarmac ? c.maxSpeed : c.offTrackMax);
  if (input.up) car.speed += c.accel * dt * (car.speed < 0 ? 1.6 : 1);
  if (input.down) {
    car.speed -= (car.speed > 30 ? c.brake : c.accel * 0.7) * dt;
  }
  if (!input.up && !input.down) car.speed -= car.speed * 0.35 * dt;
  if (car.boostLeft > 0) { car.boostLeft -= dt; car.speed = Math.max(car.speed, c.boostSpeed * 0.92); }
  car.speed = clamp(car.speed, -c.reverseMax, top);
  const steerAuthority = clamp(Math.abs(car.speed) / 220, 0, 1) * (car.speed < 0 ? -1 : 1);
  const drifting = Math.abs(steerInput) > 0 && Math.abs(car.speed) > 330;
  car.drift = drifting ? Math.min(1, car.drift + dt * 4) : Math.max(0, car.drift - dt * 5);
  car.angle += steerInput * c.steerRate * steerAuthority * dt * (1 - car.drift * 0.25);
  // Drift slides the car sideways a touch; grip pulls velocity back to heading.
  const vx = Math.cos(car.angle) * car.speed, vy = Math.sin(car.angle) * car.speed;
  const slide = car.drift * 0.35;
  car.x += (vx - Math.sin(car.angle) * car.speed * slide * steerInput * 0.3) * dt;
  car.y += (vy + Math.cos(car.angle) * car.speed * slide * steerInput * 0.3) * dt;
  if (input.nitro && car.nitro > 1 && car.boostLeft <= 0 && car.speed > 60) {
    car.boostLeft = 0.55; car.nitro -= 55 * dt; audio.boost();
  }
  car.nitro = clamp(car.nitro + dt * 6, 0, c.nitroMax);
  audio.setEngine(clamp(Math.abs(car.speed) / c.maxSpeed, 0, 1), car.boostLeft > 0);
  updateTrackState(car, track);
}

export function driveAI(car, dt, track, rng, raceTime, playerProg) {
  const c = CONFIG;
  // Aim a little ahead on the spline, with a per-car racing line offset.
  const ahead = car.sample + Math.floor(26 + car.skill * 30);
  const target = track.samples[ahead % track.samples.length];
  const wob = Math.sin(raceTime * 0.7 + car.i * 2.1) * 26 * (1 - car.skill);
  const tx = target.x - target.ty * wob, ty = target.y + target.tx * wob;
  const desired = Math.atan2(ty - car.y, tx - car.x);
  const turn = clamp(angleDiff(car.angle, desired) * 2.2, -1, 1);
  const cornerSharp = Math.abs(angleDiff(car.angle, desired));
  const targetSpeed = c.maxSpeed * car.skill * (cornerSharp > 0.55 ? 0.55 : cornerSharp > 0.3 ? 0.78 : 1);
  // Gentle rubber-banding (±6%): back markers push a little, the leader eases off,
  // so the field stays close for a whole race.
  const band = clamp(((playerProg ?? 0) - car.totalProgress) / track.samples.length, -0.06, 0.06) * c.maxSpeed;
  car.speed += ((targetSpeed + band) - car.speed) * Math.min(1, dt * 1.4);
  car.angle += turn * c.steerRate * 0.9 * clamp(Math.abs(car.speed) / 260, 0, 1) * dt;
  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;
  // AI also hits boost pads.
  for (const b of track.boosts) {
    if (Math.hypot(car.x - b.x, car.y - b.y) < 42 && car.boostLeft <= 0) car.boostLeft = c.boostTime;
  }
  if (car.boostLeft > 0) { car.boostLeft -= dt; car.speed = Math.max(car.speed, c.boostSpeed * 0.9); }
  updateTrackState(car, track);
  // If an AI gets stuck off-track, nudge it back toward the centreline.
  if (car.offTrack && car.speed < 90) {
    const s = track.samples[car.sample];
    car.x += (s.x - car.x) * dt * 1.5; car.y += (s.y - car.y) * dt * 1.5;
    car.angle += angleDiff(car.angle, s.angle) * dt * 2;
  }
}

function updateTrackState(car, track) {
  const near = nearestSample(track, car.x, car.y, car.sample);
  car.sample = near.index;
  car.offTrack = near.dist > track.halfWidth;
  const lapLen = track.samples.length;
  let delta = car.sample - car.lastSample;
  if (delta > lapLen / 2) delta -= lapLen;
  if (delta < -lapLen / 2) delta += lapLen;
  car.totalProgress += delta;
  car.lastSample = car.sample;
  // Boost pads.
  for (const b of track.boosts) {
    if (Math.hypot(car.x - b.x, car.y - b.y) < 40 && car.boostLeft <= 0) {
      car.boostLeft = CONFIG.boostTime;
    }
  }
}

// Simple circle-vs-circle bump between cars.
export function separateCars(cars, audio, player) {
  for (let a = 0; a < cars.length; a++) {
    for (let b = a + 1; b < cars.length; b++) {
      const A = cars[a], B = cars[b];
      const dx = B.x - A.x, dy = B.y - A.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 46) {
        const push = (46 - d) / 2, nx = dx / d, ny = dy / d;
        A.x -= nx * push; A.y -= ny * push; B.x += nx * push; B.y += ny * push;
        const tmp = A.speed; A.speed = Math.min(A.speed, B.speed + 40); B.speed = Math.max(B.speed, tmp - 40);
        if ((A === player || B === player) && Math.abs(tmp - B.speed) > 60) audio.bump();
      }
    }
  }
}

export { lateralOffset };
