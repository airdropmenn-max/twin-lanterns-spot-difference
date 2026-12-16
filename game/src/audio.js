// audio.js — every sound is synthesised with WebAudio: a warm two-note chime
// for a find, a soft wooden knock for a miss, a harp gliss for a hint and a
// little fanfare for finishing. No audio files, nothing fetched.

let context = null;
let muted = false;

/** Create the context lazily on first user gesture (browser autoplay rules). */
function ensureContext() {
  if (!context) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    context = new AC();
  }
  if (context.state === "suspended") context.resume();
  return context;
}

/** One enveloped oscillator note. */
function tone(freq, startIn, duration, type = "sine", volume = 0.16) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + startIn;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

/** A find: brighter and higher as the streak grows. */
export function playFind(streak) {
  const base = 523.25 * Math.pow(2, Math.min(streak, 8) / 12);
  tone(base, 0, 0.22, "triangle", 0.2);
  tone(base * 1.5, 0.07, 0.3, "triangle", 0.18);
  tone(base * 2, 0.14, 0.36, "sine", 0.12);
}

/** A miss: a dull knock, felt more than heard. */
export function playMiss() {
  tone(147, 0, 0.18, "square", 0.07);
  tone(98, 0.02, 0.24, "sine", 0.14);
}

/** A hint: three rising harp notes as Pip's circle shrinks. */
export function playHint() {
  tone(659.25, 0, 0.3, "sine", 0.14);
  tone(783.99, 0.1, 0.3, "sine", 0.14);
  tone(1046.5, 0.2, 0.42, "sine", 0.14);
}

/** Level complete: a short lantern-lighting fanfare. */
export function playComplete() {
  const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
  notes.forEach((freq, i) => tone(freq, i * 0.13, 0.45, "triangle", 0.18));
  tone(1318.5, 0.82, 0.8, "sine", 0.14);
}

/** Time out: two descending notes, kind rather than harsh. */
export function playTimeOut() {
  tone(392, 0, 0.35, "triangle", 0.15);
  tone(293.66, 0.28, 0.6, "triangle", 0.15);
}

/** UI click. */
export function playClick() {
  tone(880, 0, 0.08, "sine", 0.08);
}

/** Toggle mute; returns the new state. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

/** Whether sound is currently muted (for the HUD label). */
export function isMuted() {
  return muted;
}
