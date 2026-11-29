// audio.js — every sound in Tumbang Works is synthesised with WebAudio.
// No audio files: thuds, pops, creaks and snaps are built from oscillators
// and filtered noise, so the game ships zero media and stays offline.
let audioCtx = null;
let muted = false;

/** Lazily create the shared AudioContext (browsers need a user gesture first). */
export function ensureAudio() {
  if (audioCtx) return audioCtx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  } catch {
    audioCtx = null;
  }
  return audioCtx;
}

/** Toggle mute; returns the new muted state. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

/** True when sound is muted. */
export function isMuted() {
  return muted;
}

/** A short burst of filtered noise, the body of every impact sound. */
export function noiseBurst(ctx, when, duration, frequency, gain) {
  const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = frequency;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, when);
  g.gain.exponentialRampToValueAtTime(0.001, when + duration);
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(when);
}

/** A low thud for wood and stone hitting the ground. `hard` is 0..1. */
export function playThud(hard) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(120 + hard * 40, t);
  osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.25 + hard * 0.4, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.18);
  noiseBurst(ctx, t, 0.08, 900, 0.12 + hard * 0.2);
}

/** A bright pop for spawning a part or picking a tool. */
export function playPop() {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(520, t);
  osc.frequency.exponentialRampToValueAtTime(880, t + 0.07);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.18, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.11);
}

/** A wooden crack when a joint snaps under stress. */
export function playCrack() {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  noiseBurst(ctx, ctx.currentTime, 0.06, 2400, 0.3);
}

/** A deep boom for a bomb going off. */
export function playBoom() {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(90, t);
  osc.frequency.exponentialRampToValueAtTime(28, t + 0.5);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.6, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.6);
  noiseBurst(ctx, t, 0.4, 500, 0.5);
}

/** A rising chime arpeggio for winning a level. */
export function playWin() {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const notes = [523, 659, 784, 1047];
  notes.forEach((freq, i) => {
    const t = ctx.currentTime + i * 0.11;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.32);
  });
}

/** A soft click for toolbar buttons. */
export function playClick() {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  noiseBurst(ctx, ctx.currentTime, 0.03, 3000, 0.12);
}
