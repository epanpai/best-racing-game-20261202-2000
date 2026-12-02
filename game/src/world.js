// Race state machine: title -> countdown -> racing -> finished.
// One job: laps, positions, timing, countdown, results.
import { CONFIG } from './config.js';
import { buildTrack } from './track.js';
import { makeCar, drivePlayer, driveAI, separateCars, resetCarToTrack } from './cars.js';
import { makeRng } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const track = buildTrack();
  const cars = [];
  // Grid: player starts P6 so there is a field to chase and pass.
  const gridOrder = [3, 1, 5, 2, 6, 0, 4, 7];
  for (let slot = 0; slot < CONFIG.racerCount; slot++) {
    const ci = gridOrder[slot];
    cars.push(makeCar(ci, CONFIG.aiNames[ci], CONFIG.carColors[ci], CONFIG.aiSkill[ci] ?? 0.85, track, slot));
  }
  const player = cars.find((c) => c.isPlayer);
  const world = {
    seed, track, cars, player, rng,
    phase: 'title', // title | countdown | racing | paused | finished
    raceTime: 0, countdown: 0, countStep: 3,
    lap: 1, position: 6, positions: [],
    message: '', messageT: 0, muted: false,
    results: [], winner: null, bestLap: null,
    over: false, won: false, score: 0,
  };
  updatePositions(world);
  return world;
}

export function startRace(world) {
  world.phase = 'countdown';
  world.countdown = 3.2; world.countStep = 3;
  world.raceTime = 0;
  for (const c of world.cars) { c.lapStart = 0; c.lapTimes = []; c.totalProgress = 0; c.lap = 1; }
}

export function updatePositions(world) {
  const order = [...world.cars].sort((a, b) => {
    if (a.finished !== b.finished) return a.finished ? -1 : 1;
    if (a.finished && b.finished) return (a.finishTime ?? 0) - (b.finishTime ?? 0);
    return b.totalProgress - a.totalProgress;
  });
  world.positions = order;
  world.position = order.indexOf(world.player) + 1;
}

function fmtTime(t) {
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

export function updateWorld(world, input, dt, audio) {
  if (world.phase === 'countdown') {
    world.countdown -= dt;
    const step = Math.ceil(world.countdown);
    if (step !== world.countStep && step >= 0) {
      world.countStep = step;
      audio.count(step === 0);
    }
    if (world.countdown <= 0) { world.phase = 'racing'; world.message = 'GO!'; world.messageT = 1; }
    return;
  }
  if (world.phase !== 'racing') return;
  world.raceTime += dt;
  const p = world.player;
  drivePlayer(p, input.state, dt, world.track, audio);
  for (const c of world.cars) {
    if (!c.isPlayer && !c.finished) driveAI(c, dt, world.track, world.rng, world.raceTime, world.player.totalProgress);
  }
  separateCars(world.cars, audio, p);
  // Lap detection: totalProgress crosses one full loop per lap.
  const lapLen = world.track.samples.length;
  for (const c of world.cars) {
    const lap = Math.floor(c.totalProgress / lapLen) + 1;
    if (lap > c.lap && lap <= CONFIG.lapsToWin + 1) {
      const lt = world.raceTime - c.lapStart;
      c.lapTimes.push(lt);
      if (!c.bestLap || lt < c.bestLap) c.bestLap = lt;
      c.lapStart = world.raceTime;
      c.lap = lap;
      if (c.isPlayer) {
        if (lap <= CONFIG.lapsToWin) { world.message = `LAP ${lap}/${CONFIG.lapsToWin}`; world.messageT = 1.4; audio.lap(); }
        else { finishCar(world, c, audio); }
      } else if (lap > CONFIG.lapsToWin) {
        finishCar(world, c, audio);
      }
    }
  }
  if (world.messageT > 0) world.messageT -= dt;
  updatePositions(world);
  // Race ends when the player finishes; rivals keep their order by progress.
  if (p.finished && world.phase === 'racing') {
    world.phase = 'finished';
    world.over = true;
    world.won = world.position === 1;
    world.score = Math.round(100000 / Math.max(1, p.finishTime)) + (world.won ? 5000 : 0);
    world.results = world.positions.map((c, idx) => ({
      pos: idx + 1, name: c.name, color: c.color, time: c.finishTime ?? world.raceTime,
      bestLap: c.bestLap, finished: c.finished,
    }));
    audio.finish();
  }
}

function finishCar(world, car, audio) {
  car.finished = true;
  car.finishTime = world.raceTime;
  if (car.isPlayer) { world.message = 'FINISH!'; world.messageT = 2; }
}

export function restartWorld(world, seed) {
  const fresh = createWorld(seed ?? world.seed);
  Object.assign(world, fresh);
}

export { fmtTime };
