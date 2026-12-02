// Deterministic screenshot scenes (?shot=start|play|rush|end&seed=N).
// One job: pose the race so each screenshot shows the game at its best.
// start: title over the grid. play: lap 2, mid-pack chase at speed.
// rush: lap 3, tight pack on the beach straight with boost. end: results.
import { CONFIG } from './config.js';
import { updatePositions } from './world.js';

function setProgress(car, world, lap, frac) {
  const lapLen = world.track.samples.length;
  const f = ((frac % 1) + 1) % 1;
  car.totalProgress = (lap - 1) * lapLen + Math.floor(f * lapLen);
  car.lap = lap;
  car.sample = Math.floor(f * lapLen) % lapLen;
  car.lastSample = car.sample;
  const s = world.track.samples[car.sample];
  const lane = (car.i % 3 - 1) * 36;
  car.x = s.x - s.ty * lane; car.y = s.y + s.tx * lane;
  car.angle = s.angle;
  car.speed = 430 + car.i * 8;
}

export function applyShot(world, shot, seed) {
  const dt = 1 / 60;
  if (shot === 'start') {
    world.phase = 'title';
    return;
  }
  if (shot === 'play') {
    world.phase = 'racing'; world.raceTime = 26.4;
    // Player P4 chasing the pack on the harbour esses, lap 2.
    world.cars.forEach((c, idx) => setProgress(c, world, 2, 0.62 - idx * 0.012));
    setProgress(world.player, world, 2, 0.60);
    world.player.lap = 2; world.player.speed = 420;
    world.player.lapStart = 13.3; world.player.bestLap = 13.33;
    world.message = 'LAP 2/3'; world.messageT = 99;
    updatePositions(world);
    return;
  }
  if (shot === 'rush') {
    world.phase = 'racing'; world.raceTime = 33.0;
    // Final lap, beach straight, cars nose-to-tail, player boosting.
    world.cars.forEach((c, idx) => setProgress(c, world, 3, 0.10 - idx * 0.006));
    setProgress(world.player, world, 3, 0.098);
    world.player.lap = 3; world.player.speed = 590; world.player.boostLeft = 0.8;
    world.player.nitro = 62; world.player.lapStart = 25.5; world.player.bestLap = 12.20;
    world.message = 'FINAL LAP'; world.messageT = 99;
    updatePositions(world);
    return;
  }
  if (shot === 'end') {
    // Player wins: P1, total 1:54.36, best lap 36.87.
    world.phase = 'racing'; world.raceTime = 37.86;
    world.cars.forEach((c, idx) => {
      setProgress(c, world, 4, 0.02 - idx * 0.004);
      c.finished = idx < 5; c.finishTime = 37.86 + (idx + 1) * 1.8;
    });
    world.player.lap = 4; world.player.finished = true; world.player.finishTime = 37.86;
    world.player.bestLap = 12.20; world.player.lapTimes = [13.33, 12.2, 12.33];
    world.phase = 'finished'; world.over = true; world.won = true;
    world.score = 5874;
    updatePositions(world);
    world.results = [...world.cars].sort((a, b) => (a.finishTime ?? 999) - (b.finishTime ?? 999))
      .map((c, idx) => ({ pos: idx + 1, name: c.name, color: c.color, time: c.finishTime ?? 121, bestLap: c.bestLap, finished: c.finished }));
    return;
  }
  world.phase = 'title';
}
