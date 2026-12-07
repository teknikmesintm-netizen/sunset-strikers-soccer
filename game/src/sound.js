// Tiny WebAudio sound effects, synthesised, no audio files.
// Everything is guarded: in a headless screenshot run there is no gesture, so the
// context is never created and the game stays silent.

let ctx = null;
let muted = false;

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    muted = true;
    return null;
  }
}

function tone(freq, dur, type, gain, when = 0) {
  const ac = audio();
  if (!ac) return;
  try {
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    // Sound never blocks play.
  }
}

function noise(dur, gain, when = 0) {
  const ac = audio();
  if (!ac) return;
  try {
    const t0 = ac.currentTime + when;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    src.connect(filter).connect(g).connect(ac.destination);
    src.start(t0);
  } catch {
    // Sound never blocks play.
  }
}

/** Short thump when the ball is kicked. */
export function playKick(power = 1) {
  tone(160 + 60 * power, 0.09, 'sine', 0.25);
  noise(0.06, 0.12);
}

/** Two blasts: kick-off and full time. */
export function playWhistle(long = false) {
  tone(2350, 0.22, 'square', 0.06);
  tone(2350, long ? 0.7 : 0.22, 'square', 0.06, 0.3);
}

/** Rising cheer when a goal goes in. */
export function playGoal() {
  tone(523, 0.12, 'triangle', 0.16);
  tone(659, 0.12, 'triangle', 0.16, 0.1);
  tone(784, 0.22, 'triangle', 0.18, 0.2);
  noise(0.9, 0.16, 0.05);
}
