// Verdant Hollow — procedural WebAudio sounds. No audio files: every sound
// is a few oscillators shaped in code, so the game ships no assets at all.
let ctx = null;
let muted = false;

export function setMuted(m) {
  muted = m;
}

export function isMuted() {
  return muted;
}

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type, vol, when) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + (when || 0);
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// Short named sounds: plant (soft plip), water (falling notes), harvest
// (two-note chime), coin/day jingles, click, start fanfare.
export function playSound(name) {
  if (name === 'plant') tone(420, 0.12, 'sine', 0.14);
  else if (name === 'water') { tone(880, 0.1, 'sine', 0.08); tone(660, 0.12, 'sine', 0.08, 0.07); tone(520, 0.14, 'sine', 0.08, 0.14); }
  else if (name === 'harvest') { tone(660, 0.14, 'triangle', 0.14); tone(990, 0.2, 'triangle', 0.14, 0.09); }
  else if (name === 'click') tone(700, 0.05, 'square', 0.05);
  else if (name === 'day') { tone(523, 0.12, 'triangle', 0.1); tone(659, 0.12, 'triangle', 0.1, 0.1); tone(784, 0.18, 'triangle', 0.1, 0.2); }
  else if (name === 'start') { tone(523, 0.12, 'triangle', 0.12); tone(659, 0.12, 'triangle', 0.12, 0.1); tone(784, 0.12, 'triangle', 0.12, 0.2); tone(1047, 0.22, 'triangle', 0.12, 0.3); }
}
