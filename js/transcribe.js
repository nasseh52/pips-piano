// The magic ear: turns a recorded melody into written notes.
import { Ear } from './ear.js';
import { nameOf, isBlack } from './music.js';

export function hear(samples, rate, { voice = false, tuning = 0 } = {}) {
  // even out quiet recordings first
  let peak = 0; for (let i = 0; i < samples.length; i += 7) peak = Math.max(peak, Math.abs(samples[i]));
  const gain = peak > 0.001 ? Math.min(12, 0.5 / peak) : 1; const x = gain > 1.3 ? samples.map(v => v * gain) : samples;
  const notes = [], frames = [];
  const ear = new Ear(rate, { voice, tuning, gate: voice ? 0.006 : 0.004, onNote: n => notes.push(n), onFrame: f => frames.push(f) });
  for (let i = 0; i < x.length; i += 512) ear.push(x.subarray(i, i + 512), i / rate);
  return voice ? fromVoice(frames) : fromPiano(notes, frames);
}
function fromPiano(notes, frames) {
  const loud = Math.max(0.001, ...notes.map(n => n.level));
  notes = notes.filter(n => n.level > loud * 0.05);
  return notes.map((n, i) => {
    const next = notes[i + 1]?.time ?? Infinity; let end = n.time;
    for (const f of frames) if (f.time > n.time && f.time < next && f.level > n.level * 0.12) end = f.time;
    return { midi: n.midi, time: n.time, end: Math.min(end, next) };
  });
}
function fromVoice(fr) {
  // steady stretches of pitch become notes; slides and breaths are ignored
  const lv = fr.map(f => f.level).sort((a, b) => a - b), loud = lv[Math.floor(lv.length * .9)] || 0;
  const p = fr.map(f => f.midi && f.clarity > .75 && f.level > loud * .12 ? f.midi : null);
  // where between the piano's keys does this singer sit?
  const off = p.filter(v => v !== null).map(v => (v - Math.round(v)) * 2 * Math.PI); const shift = Math.atan2(off.reduce((s, a) => s + Math.sin(a), 0), off.reduce((s, a) => s + Math.cos(a), 0)) / (2 * Math.PI);
  const med = p.map((v, i) => { const w = p.slice(Math.max(0, i - 6), i + 7).filter(q => q !== null).sort((a, b) => a - b); return v === null || w.length < 4 ? null : w[w.length >> 1] - shift; });
  let segs = [], s = null;
  med.forEach((v, i) => {
    if (v === null) { if (s && i - s.b > 4) { segs.push(s); s = null; } return; }
    if (s && Math.abs(v - s.c) < .6) { s.b = i; s.v.push(v); s.c = s.v.length > 5 ? s.v.slice().sort((a, b) => a - b)[s.v.length >> 1] : v; }
    else { if (s) segs.push(s); s = { a: i, b: i, c: v, v: [v] }; }
  }); if (s) segs.push(s);
  // "la la" on one note: split where the loudness dips
  const out = [];
  for (const g of segs) { let a = g.a; for (let i = g.a + 8; i < g.b - 8; i++) { const l = fr[i].level, L = Math.max(...fr.slice(Math.max(a, i - 9), i).map(f => f.level)), R = Math.max(...fr.slice(i, i + 9).map(f => f.level)); if (l < .5 * L && l < .5 * R && i - a > 10 && l <= fr[i + 1].level) { out.push({ ...g, a, b: i, cut: a !== g.a }); a = i; } } out.push({ ...g, a, cut: a !== g.a }); }
  const ok = out.filter(g => g.b - g.a >= 8);   // shorter than about 90 ms is a slide
  // join a wobble back onto the note it came from
  const res = []; for (const g of ok) { const q = res[res.length - 1], m = Math.round(g.c); if (q && q.midi === m && fr[g.a].time - q.end < .03 && !g.cut) { q.end = fr[g.b].time; continue; } res.push({ midi: m, time: fr[g.a].time - .02, end: fr[g.b].time }); }
  return res;
}

// Find the beat, then snap every note to it. Lengths come out in beats.
export function snap(notes, { bpm = null, start = null } = {}) {
  if (!notes.length) return { bpm: bpm || 90, notes: [] };
  const t = notes.map(n => n.time); let phase = start ?? t[0];
  if (!bpm) {
    let best = [1e9, 90];
    for (let b = 58; b <= 168; b += 1) {
      const q = 60 / b; let err = 0, w = 0, eig = 0;
      for (let i = 1; i < t.length; i++) { const d = (t[i] - t[i - 1]) / q; const r = Math.max(.5, Math.round(d * 2) / 2); err += Math.min(.3, Math.abs(d - r)) / Math.sqrt(r); w++; if (Math.abs(r * 2 % 2) === 1) eig++; }
      const cost = (w ? err / w : 0) + .10 * Math.abs(Math.log2(b / 96)) + .14 * (w ? eig / w : 0);
      if (cost < best[0]) best = [cost, b];
    }
    bpm = best[1];
  }
  const q = 60 / bpm; const out = []; let beat = start === null ? 0 : Math.max(0, Math.round((t[0] - phase) / q * 2) / 2);
  notes.forEach((n, i) => {
    const next = t[i + 1]; let gap = next === undefined ? Math.max(1, Math.round((n.end - n.time) / q)) : Math.max(.5, start === null ? Math.round((next - n.time) / q * 2) / 2 : Math.round((next - phase) / q * 2) / 2 - beat);
    if (gap <= 0) gap = .5; const held = Math.max(.5, Math.round((n.end - n.time) / q * 2) / 2);
    const dur = gap - held >= 1.5 && gap >= 2 ? Math.max(1, Math.ceil(held)) : gap;
    out.push({ midi: n.midi, beat, dur: Math.min(8, Math.min(dur, gap)) }); beat += gap;
  });
  return { bpm, notes: out };
}
// Move the tune to where it is easiest to play: fewest black keys, sitting just above middle C.
export function easyShift(notes) {
  if (!notes.length) return 0; const m = notes.map(n => n.midi); let best = [1e9, 0]; const lo = Math.min(...m), hi = Math.max(...m);
  const W = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
  for (let s = 60 - hi; s <= 84 - lo; s++) { const l = lo + s, h = hi + s; if (l < 55 || h > 79 + 5) continue; let c = 0; notes.forEach((n, i) => { const k = n.midi + s; if (isBlack(k)) c += 3; c -= W[((k % 12) + 12) % 12] * .12 * Math.min(2, n.dur || 1); }); if (((m[m.length - 1] + s) % 12) === 0) c -= 1.2; c += Math.abs(l - 60) * .12 + Math.max(0, h - 72) * .25; if (c < best[0]) best = [c, s]; }
  return best[0] < 1e9 ? best[1] : 12 * Math.round((66 - (lo + hi) / 2) / 12);
}
const VAL = [[4, 'w'], [3, 'h.'], [2, 'h'], [1.5, 'q.'], [1, 'q'], [.5, 'e']];
// Notes in beats -> the app's tune text, cut into bars, with ties across bar lines.
export function toTune(notes, { bpm, barLen = 4, title = 'My tune' }) {
  const flats = notes.filter(n => [10, 3].includes(n.midi % 12)).length > notes.filter(n => [6, 1, 8].includes(n.midi % 12)).length;
  const bars = [[]]; let pos = 0;
  const put = (name, len, tieOut) => { while (len > .01) { const room = barLen - (pos % barLen); let take = Math.min(room, len); const [v, c] = VAL.find(x => x[0] <= take + .01); len -= v; pos += v; bars[bars.length - 1].push(name + c + (name !== 'R' && len > .01 ? '~' : '')); if (pos % barLen < .01 || barLen - pos % barLen < .01) { pos = Math.round(pos); bars.push([]); } } };
  for (const n of notes) { if (n.beat > pos + .01) put('R', n.beat - pos); put(nameOf(n.midi, flats), n.dur); }
  if (pos % barLen) put('R', barLen - pos % barLen); if (!bars[bars.length - 1].length) bars.pop();
  const mid = notes.map(n => n.midi).sort((a, b) => a - b)[notes.length >> 1] ?? 60; const line = bars.map(b => b.join(' ')).join(' | ');
  return { title, by: 'Caught by the magic ear', bpm, time: [barLen, 4], key: 'C', [mid < 57 ? 'lh' : 'rh']: line || 'Rw' };
}
