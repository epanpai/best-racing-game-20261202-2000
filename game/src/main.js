// Sunset Coast GP — main loop. One job: wire input, world, audio and render.
import { createWorld, startRace, updateWorld, restartWorld } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');
const world = createWorld(seed);
const input = createInput();
const audio = createAudio();
window.__game = { world };

if (shot) {
  applyShot(world, shot, seed);
  window.__shotReady = true;
}

let last = performance.now();
let statusT = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const st = input.state;
  if (input.consume('Enter')) {
    audio.unlock();
    if (world.phase === 'title' || world.phase === 'finished') startRace(world);
  }
  if (input.consume('KeyR')) {
    if (world.phase === 'racing' || world.phase === 'finished' || world.phase === 'paused') {
      restartWorld(world, seed + 1); startRace(world);
    }
  }
  if (input.consume('KeyP')) {
    if (world.phase === 'racing') world.phase = 'paused';
    else if (world.phase === 'paused') world.phase = 'racing';
  }
  if (input.consume('KeyM')) world.muted = audio.toggleMute();
  // Mouse: click START on the title, or anywhere to start.
  if (st.mouse.clicked && world.phase === 'title') {
    const x = st.mouse.clickX, y = st.mouse.clickY;
    if (x >= 490 && x <= 790 && y >= 380 && y <= 444) { audio.unlock(); startRace(world); }
  }
  if (!shot) updateWorld(world, input, dt, audio);
  render(ctx, world, canvas);
  statusT -= dt;
  if (statusT <= 0) {
    statusT = 0.5;
    statusEl.textContent = world.phase === 'racing'
      ? `Lap ${Math.min(world.player.lap, 3)} of 3, position ${world.position} of 8, speed ${Math.round(world.player.speed)}`
      : world.phase;
  }
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
