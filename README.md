[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/epanpai/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/epanpai/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

# Sunset Coast GP

Game balap asli untuk [make.fun — Make the best racing game](https://make.fun/bounty/best-racing-game-20261202-2000).

Tiga lap mengelilingi Sunset Coast Circuit — sirkuit pesisir dengan Beach
Straight, Cliff Hairpin, dan Harbour Esses — melawan 7 rival AI. Kamu start
dari P6 dan harus menyalip mereka sebelum garis finis.

- Kendali: **↑ gas, ↓ rem/mundur, ← → setir, SPACE nitro**, P jeda, R restart, M bisu. Klik tombol START atau tekan ENTER.
- Tikungan menghadiahi pengereman dini; keluar jalur (rumput/pasir) melambat; bantalan boost cyan dan nitro memberi kecepatan ekstra.
- HUD: lap dan posisi besar di kiri atas, kecepatan km/h + bar nitro di kanan bawah, minimap sirkuit di kanan atas, best lap di kiri bawah.
- AI 7 rival dengan skill berbeda + rubber-banding halus supaya rombongan tetap rapat sampai lap terakhir.
- Semua art digambar prosedural di canvas, semua suara disintesis WebAudio — tanpa file eksternal, tanpa network request.

## Main

```sh
node serve.ts   # lalu buka http://localhost:8080
```

## Struktur

- `game/index.html` — halaman game
- `game/src/config.js` — konstanta, palet, layout sirkuit
- `game/src/random.js` — RNG seed + helper sudut
- `game/src/track.js` — spline Catmull-Rom sirkuit, lookup titik terdekat
- `game/src/audio.js` — suara synth WebAudio (mesin, lap, finis, boost)
- `game/src/input.js` — keyboard + mouse
- `game/src/cars.js` — fisika pemain, AI, drift, boost, tabrakan
- `game/src/world.js` — state balapan: lap, posisi, waktu, hasil
- `game/src/render.js` — kamera, sirkuit, mobil, HUD, minimap, layar judul/hasil
- `game/src/shots.js` — pose deterministik untuk 4 screenshot
- `game/src/main.js` — loop utama
