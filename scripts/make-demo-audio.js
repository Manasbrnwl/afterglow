/* global require, process, console */
// Usage: node scripts/make-demo-audio.js "qa/fixtures/AFTERGLOW Demo - Evening Light.wav"
// Pairs with the .lrc fixture next to it. The WAV is git-ignored (regenerate it).
// Synthesizes a 48 s, 22.05 kHz mono WAV: a slow, soft arpeggio. Original, no samples.
const fs = require('fs');
const { Buffer } = require('buffer');
const rate = 22050, seconds = 48, n = rate * seconds;
const data = Buffer.alloc(n * 2);
const notes = [220, 277.18, 329.63, 440, 329.63, 277.18, 246.94, 329.63]; // A minor-ish
for (let i = 0; i < n; i++) {
  const t = i / rate;
  const step = Math.floor(t / 0.75) % notes.length;
  const local = t % 0.75;
  const env = Math.exp(-local * 3.2);
  const f = notes[step];
  const s = 0.32 * env * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t))
          + 0.06 * Math.sin(2 * Math.PI * 110 * t);
  data.writeInt16LE(Math.max(-1, Math.min(1, s)) * 32767 | 0, i * 2);
}
const h = Buffer.alloc(44);
h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8);
h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
h.write('data', 36); h.writeUInt32LE(data.length, 40);
fs.writeFileSync(process.argv[2], Buffer.concat([h, data]));
console.log('wav ok');
