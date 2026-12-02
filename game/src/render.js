// Rendering: canvas top-down camera, the coastal track, cars, HUD, minimap,
// title / countdown / results screens. One job: everything the eye sees.
import { CONFIG, kmh } from './config.js';
import { fmtTime } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCar(ctx, car, ghost) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  if (ghost) ctx.globalAlpha = 0.35;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(3, 4, 24, 13, 0, 0, Math.PI * 2); ctx.fill();
  // Body: nose, cockpit, rear wing — silhouette tells cars apart.
  ctx.fillStyle = car.color;
  ctx.beginPath();
  ctx.moveTo(26, 0); ctx.lineTo(16, -11); ctx.lineTo(-14, -12);
  ctx.lineTo(-24, -9); ctx.lineTo(-24, 9); ctx.lineTo(-14, 12);
  ctx.lineTo(16, 11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.ellipse(2, 0, 9, 6.5, 0, 0, Math.PI * 2); ctx.fill(); // cockpit
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-25, -13, 5, 26); // rear wing
  ctx.fillStyle = '#101820';
  ctx.fillRect(14, -12, 4, 4); ctx.fillRect(14, 8, 4, 4); // front wheels hint
  ctx.fillRect(-16, -13, 6, 4); ctx.fillRect(-16, 9, 6, 4);
  // Player marker: gold outline + chevron.
  if (car.isPlayer) {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, 30, 17, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  if (car.boostLeft > 0) {
    ctx.save();
    ctx.globalAlpha = 0.7; ctx.fillStyle = '#38e1ff';
    ctx.beginPath();
    ctx.moveTo(car.x - Math.cos(car.angle) * 24, car.y - Math.sin(car.angle) * 24);
    ctx.lineTo(car.x - Math.cos(car.angle) * 52 - Math.sin(car.angle) * 8, car.y - Math.sin(car.angle) * 52 + Math.cos(car.angle) * 8);
    ctx.lineTo(car.x - Math.cos(car.angle) * 52 + Math.sin(car.angle) * 8, car.y - Math.sin(car.angle) * 52 - Math.cos(car.angle) * 8);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
}

function drawTrack(ctx, world) {
  const { track } = world;
  const pal = CONFIG.palette;
  const s = track.samples;
  // Grass + sea + sand backdrop.
  ctx.fillStyle = pal.grass; ctx.fillRect(-400, -400, CONFIG.worldW + 800, CONFIG.worldH + 800);
  // Sea along the south edge, sand beach between sea and track.
  ctx.fillStyle = pal.seaDeep; ctx.fillRect(-400, 1960, CONFIG.worldW + 800, 640);
  ctx.fillStyle = pal.sea; ctx.fillRect(-400, 1960, CONFIG.worldW + 800, 60);
  ctx.fillStyle = pal.sand; ctx.fillRect(-400, 1860, CONFIG.worldW + 800, 100);
  // Grass texture: subtle darker patches.
  ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = pal.grassDark;
  for (let i = 0; i < 40; i++) {
    const gx = ((i * 613) % CONFIG.worldW) - 200, gy = ((i * 977) % 1700) - 100;
    ctx.beginPath(); ctx.ellipse(gx, gy, 90 + (i % 5) * 18, 45 + (i % 3) * 12, 0.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Asphalt: wide stroke along the spline, then kerb dashes, then centre line.
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(s[0].x, s[0].y);
    for (let i = 1; i < s.length; i++) ctx.lineTo(s[i].x, s[i].y);
    ctx.closePath();
  };
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  path(); ctx.strokeStyle = pal.asphaltEdge; ctx.lineWidth = CONFIG.trackWidth + 14; ctx.stroke();
  path(); ctx.strokeStyle = pal.asphalt; ctx.lineWidth = CONFIG.trackWidth; ctx.stroke();
  // Kerb: alternating red/white dashes on both edges.
  for (let i = 0; i < s.length; i += 26) {
    const a = s[i], b = s[Math.min(i + 13, s.length - 1)];
    const nx = -a.ty, ny = a.tx;
    ctx.strokeStyle = (Math.floor(i / 26) % 2 === 0) ? pal.kerbRed : pal.kerbWhite;
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(a.x + nx * (CONFIG.trackWidth / 2), a.y + ny * (CONFIG.trackWidth / 2));
    ctx.lineTo(b.x + nx * (CONFIG.trackWidth / 2), b.y + ny * (CONFIG.trackWidth / 2)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(a.x - nx * (CONFIG.trackWidth / 2), a.y - ny * (CONFIG.trackWidth / 2));
    ctx.lineTo(b.x - nx * (CONFIG.trackWidth / 2), b.y - ny * (CONFIG.trackWidth / 2)); ctx.stroke();
  }
  // Centre dashes.
  ctx.setLineDash([26, 34]);
  path(); ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 4; ctx.stroke();
  ctx.setLineDash([]);
  // Boost pads: cyan chevrons on the tarmac.
  for (const b of track.boosts) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle);
    ctx.fillStyle = 'rgba(56,225,255,0.85)';
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(k * 26 + 18, -34); ctx.lineTo(k * 26 + 34, 0); ctx.lineTo(k * 26 + 18, 34);
      ctx.lineTo(k * 26 + 6, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  // Start / finish line: checkered band across the track at sample 0.
  const f = s[0];
  ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.angle);
  for (let r = -3; r < 3; r++) {
    for (let cix = -1; cix < 2; cix++) {
      ctx.fillStyle = ((r + cix) % 2 === 0) ? '#fff' : '#111';
      ctx.fillRect(cix * 12, r * 25, 12, 25);
    }
  }
  ctx.restore();
  // Corner names painted on the grass — the track's identity.
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = 'bold 44px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('BEACH STRAIGHT', 2300, 2050);
  ctx.fillText('CLIFF HAIRPIN', 480, 880);
  ctx.fillText('HARBOUR ESSES', 2750, 700);
  ctx.font = 'bold 30px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText('SUNSET COAST CIRCUIT  •  5.4 KM', 1700, 1150);
  ctx.restore();
}

// ---- Static layers: the track and the minimap base are painted once into
// offscreen canvases (software rendering a 1400-point spline every frame
// costs ~400 ms in headless Chromium); each frame only blits them.
let trackLayer = null;
let minimapLayer = null;

function getTrackLayer(world) {
  if (trackLayer) return trackLayer;
  trackLayer = document.createElement('canvas');
  // Half resolution: blitting a 4200x3000 layer every frame costs ~200 ms
  // in software rendering; at half res the track still reads sharply.
  trackLayer.width = Math.ceil((CONFIG.worldW + 800) / 2);
  trackLayer.height = Math.ceil((CONFIG.worldH + 800) / 2);
  const c = trackLayer.getContext('2d');
  c.scale(0.5, 0.5);
  c.translate(400, 400);
  drawTrack(c, world);
  return trackLayer;
}

function getMinimapLayer(world) {
  if (minimapLayer) return minimapLayer;
  minimapLayer = document.createElement('canvas');
  minimapLayer.width = 216; minimapLayer.height = 146;
  const c = minimapLayer.getContext('2d');
  c.fillStyle = 'rgba(10,18,24,0.82)'; roundRect(c, 0, 0, 216, 146, 10); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1; roundRect(c, 0, 0, 216, 146, 10); c.stroke();
  const sx = 200 / CONFIG.worldW, sy = 130 / CONFIG.worldH;
  c.strokeStyle = '#f4f1de'; c.lineWidth = 5; c.lineJoin = 'round';
  c.beginPath();
  world.track.samples.forEach((p, i) => { const X = 8 + p.x * sx, Y = 8 + p.y * sy; i === 0 ? c.moveTo(X, Y) : c.lineTo(X, Y); });
  c.closePath(); c.stroke();
  return minimapLayer;
}

function drawMinimap(ctx, world) {
  ctx.save();
  ctx.drawImage(getMinimapLayer(world), 1280 - 216 - 18, 14);
  const sx = 200 / CONFIG.worldW, sy = 130 / CONFIG.worldH;
  const x0 = 1280 - 200 - 18 + 8, y0 = 14 + 8;
  for (const c of world.cars) {
    ctx.fillStyle = c.color;
    ctx.beginPath(); ctx.arc(x0 + c.x * sx, y0 + c.y * sy, c.isPlayer ? 5 : 3.5, 0, Math.PI * 2); ctx.fill();
    if (c.isPlayer) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  const p = world.player;
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  // Top-left: LAP big + position.
  ctx.fillStyle = 'rgba(10,18,24,0.82)'; roundRect(ctx, 16, 14, 250, 92, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 34px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`LAP ${Math.min(p.lap, CONFIG.lapsToWin)}/${CONFIG.lapsToWin}`, 32, 52);
  ctx.fillStyle = CONFIG.palette.hudAccent; ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`P${world.position} / ${CONFIG.racerCount}`, 32, 86);
  ctx.fillStyle = '#9fb3c8'; ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(fmtTime(world.raceTime), 168, 86);
  // Top-centre: race message (LAP 2, GO!, FINISH).
  if (world.messageT > 0) {
    ctx.font = 'bold 52px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillText(world.message, 642, 128);
    ctx.fillStyle = '#ffcf3d';
    ctx.fillText(world.message, 640, 126);
  }
  // Bottom-right: speed + nitro (above minimap).
  ctx.fillStyle = 'rgba(10,18,24,0.82)'; roundRect(ctx, 1004, 560, 258, 96, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 46px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(`${kmh(Math.abs(p.speed))}`, 1180, 612);
  ctx.fillStyle = '#9fb3c8'; ctx.font = 'bold 18px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('km/h', 1188, 612);
  // Nitro bar.
  ctx.fillStyle = 'rgba(255,255,255,0.2)'; roundRect(ctx, 1020, 626, 226, 12, 6); ctx.fill();
  ctx.fillStyle = '#38e1ff'; roundRect(ctx, 1020, 626, 226 * (p.nitro / 100), 12, 6); ctx.fill();
  ctx.fillStyle = '#9fb3c8'; ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('NITRO [SPACE]', 1020, 582);
  if (p.offTrack) {
    ctx.fillStyle = '#ff5a5a'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('OFF TRACK — SLOW!', 640, 690);
  }
  // Bottom-left: best lap + controls hint.
  ctx.fillStyle = 'rgba(10,18,24,0.7)'; roundRect(ctx, 16, 640, 330, 64, 10); ctx.fill();
  ctx.fillStyle = '#e8e8e8'; ctx.font = '15px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(p.bestLap ? `Best lap  ${fmtTime(p.bestLap)}` : 'Best lap  —', 30, 666);
  ctx.fillStyle = '#9fb3c8';
  ctx.fillText('↑ gas   ↓ brake   ← → steer   P pause   R restart', 30, 690);
  drawMinimap(ctx, world);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  // Dim the track behind the title, keep cars visible on the grid.
  ctx.fillStyle = 'rgba(8,14,20,0.55)'; ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcf3d'; ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('SUNSET COAST GP', 640, 210);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('3 LAPS  •  8 RACERS  •  1 COASTAL CIRCUIT', 640, 262);
  ctx.fillStyle = '#cfe3ef'; ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Out-brake them into the Cliff Hairpin. Ride the boost pads down Beach Straight.', 640, 300);
  ctx.fillText('First across the line after 3 laps wins. Nitro with SPACE — spend it wisely.', 640, 330);
  // Start button (mouse) + key hint.
  const pulse = 0.75 + Math.sin(performance.now() / 280) * 0.25;
  ctx.fillStyle = `rgba(255,207,61,${pulse})`; roundRect(ctx, 490, 380, 300, 64, 14); ctx.fill();
  ctx.fillStyle = '#101820'; ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('START RACE  ▶', 640, 422);
  ctx.fillStyle = '#9fb3c8'; ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click START  •  ↑↓←→ / WASD to drive  •  M mute', 640, 480);
  ctx.fillStyle = '#8fa8bb'; ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('An original game by epan-pai — made for the make.fun racing bounty.', 640, 690);
  ctx.restore();
}

function drawCountdown(ctx, world) {
  const n = Math.ceil(world.countdown);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 150px system-ui, sans-serif';
  const label = n > 0 ? String(n) : 'GO!';
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillText(label, 644, 384);
  ctx.fillStyle = n > 0 ? '#ff5a5a' : '#7dff6a'; ctx.fillText(label, 640, 380);
  ctx.font = 'bold 26px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText('Lights out in…', 640, 470);
  ctx.restore();
}

function drawResults(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,14,20,0.78)'; ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = world.won ? '#ffcf3d' : '#fff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(world.won ? 'YOU WIN THE GP!' : `FINISH — P${world.position}`, 640, 110);
  ctx.fillStyle = '#cfe3ef'; ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`Total time ${fmtTime(world.player.finishTime ?? world.raceTime)}   •   Best lap ${world.player.bestLap ? fmtTime(world.player.bestLap) : '—'}`, 640, 152);
  // Results table.
  const x0 = 380, y0 = 190, rowH = 44;
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; roundRect(ctx, x0 - 20, y0 - 14, 560, rowH * 8 + 28, 12); ctx.fill();
  world.results.forEach((r, i) => {
    const y = y0 + i * rowH + 22;
    ctx.textAlign = 'left';
    ctx.fillStyle = r.name === 'YOU' ? '#ffcf3d' : '#fff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(`P${r.pos}`, x0, y);
    ctx.fillStyle = r.color; ctx.beginPath(); ctx.arc(x0 + 78, y - 7, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = r.name === 'YOU' ? '#ffcf3d' : '#e8e8e8';
    ctx.fillText(r.name, x0 + 100, y);
    ctx.textAlign = 'right'; ctx.fillStyle = '#9fb3c8'; ctx.font = '19px system-ui, sans-serif';
    ctx.fillText(r.finished ? fmtTime(r.time) : `+${fmtTime(Math.max(0, r.time - (world.player.finishTime ?? r.time)))}`, x0 + 520, y);
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#9fb3c8'; ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Press R to race again  •  ENTER for a new grid', 640, 640);
  ctx.restore();
}

export function render(ctx, world, canvas) {
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  const p = world.player;
  // Camera: follow the player; title shows the whole start/finish area.
  let cx = p.x, cy = p.y, zoom = CONFIG.camZoom;
  if (world.phase === 'title') { cx = 1700; cy = 1500; zoom = 0.42; }
  ctx.save();
  ctx.scale(zoom, zoom);
  ctx.translate(W / 2 / zoom - cx, H / 2 / zoom - cy);
  ctx.drawImage(getTrackLayer(world), -400, -400, CONFIG.worldW + 800, CONFIG.worldH + 800);
  // Draw rivals behind the player by progress so overlaps read correctly.
  const order = [...world.cars].sort((a, b) => a.totalProgress - b.totalProgress);
  for (const c of order) drawCar(ctx, c, false);
  ctx.restore();
  if (world.phase === 'title') drawTitle(ctx, world);
  else if (world.phase === 'countdown') { drawHud(ctx, world); drawCountdown(ctx, world); }
  else if (world.phase === 'finished') { drawHud(ctx, world); drawResults(ctx, world); }
  else { drawHud(ctx, world); if (world.phase === 'paused') { ctx.fillStyle = 'rgba(8,14,20,0.6)'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#fff'; ctx.font = 'bold 56px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('PAUSED', 640, 360); } }
}
