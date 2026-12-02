// Synth audio: WebAudio oscillators only, no audio files. Engine hum follows
// speed, skid noise on drift, chimes for lap / finish / countdown.
export function createAudio() {
  let ctx = null, engineOsc = null, engineGain = null, master = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.22; master.connect(ctx.destination);
      engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 60;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
      engineGain = ctx.createGain(); engineGain.gain.value = 0.0;
      engineOsc.connect(lp); lp.connect(engineGain); engineGain.connect(master);
      engineOsc.start();
      return true;
    } catch { return false; }
  }

  function blip(freq, dur, type, vol, when = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  return {
    unlock() { if (ensure() && ctx.state === 'suspended') ctx.resume(); },
    setEngine(speedFrac, boosting) {
      if (!ctx || muted) return;
      engineOsc.frequency.value = 55 + speedFrac * 165 + (boosting ? 40 : 0);
      engineGain.gain.value = 0.05 + speedFrac * 0.075;
    },
    count(final) { this.unlock(); blip(final ? 880 : 440, 0.18, 'square', 0.16); },
    lap() { this.unlock(); blip(660, 0.12, 'sine', 0.2); blip(990, 0.22, 'sine', 0.2, 0.12); },
    finish() {
      this.unlock();
      [523, 659, 784, 1047].forEach((f, i) => blip(f, 0.3, 'triangle', 0.2, i * 0.13));
    },
    bump() { this.unlock(); blip(140, 0.09, 'square', 0.12); },
    boost() { this.unlock(); blip(300, 0.35, 'sawtooth', 0.1); blip(600, 0.35, 'sine', 0.12, 0.05); },
    toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; },
  };
}
