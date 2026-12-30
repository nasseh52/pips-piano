// Note names, tune parsing and small melody helpers.
export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const DUR = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25 };
const SHARPS = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
export const KEYS = { C: 0, Am: 0, G: 1, Em: 1, D: 2, Bm: 2, A: 3, F: -1, Dm: -1, Bb: -2 };

export function pitch(name) {
  const m = /^([A-G])(#|b|n)?(\d)$/.exec(name); if (!m) throw new Error('bad note ' + name);
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0, oct = +m[3];
  return { name, letter: m[1], acc, oct, natural: m[2] === 'n', midi: 12 * (oct + 1) + SEMI[m[1]] + acc, step: oct * 7 + LETTERS.indexOf(m[1]) };
}
const FLATNAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'], SHARPNAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const nameOf = (midi, flats) => (flats ? FLATNAMES : SHARPNAMES)[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
export const isBlack = midi => [1, 3, 6, 8, 10].includes(((midi % 12) + 12) % 12);
const SOLFA = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };
export function label(p, style = 'abc') {
  if (typeof p === 'number') p = pitch(nameOf(p));
  return (style === 'solfa' ? SOLFA[p.letter] : p.letter) + (p.acc > 0 ? '♯' : p.acc < 0 ? '♭' : '');
}
export const spoken = p => p.letter + (p.acc > 0 ? ' sharp' : p.acc < 0 ? ' flat' : '');
// what the key signature already does to each letter
export function keyMap(key) {
  const n = KEYS[key] || 0, m = {};
  for (let i = 0; i < Math.abs(n); i++) m[n > 0 ? SHARPS[i] : SHARPS[6 - i]] = n > 0 ? 1 : -1;
  return m;
}
export function parseLine(str, hand, barLen, pickup = 0) {
  const out = []; let t = 0; const bars = str.trim().split('|').map(s => s.trim()).filter(Boolean); const lens = [];
  bars.forEach((b, bi) => {
    const t0 = t;
    for (const tok of b.split(/\s+/)) {
      const m = /^(R|\[[^\]]+\]|[A-G][#bn]?\d)([whqes])(\.)?(~)?(?:\/(\d))?$/.exec(tok); if (!m) throw new Error('bad token ' + tok);
      const dur = DUR[m[2]] * (m[3] ? 1.5 : 1);
      const notes = m[1] === 'R' ? [] : m[1][0] === '[' ? m[1].slice(1, -1).match(/[A-G][#bn]?\d/g).map(pitch) : [pitch(m[1])];
      out.push({ hand, start: t, dur, base: m[2], dot: !!m[3], tie: !!m[4], finger: m[5] ? +m[5] : 0, notes, rest: !notes.length, bar: bi });
      t += dur;
    }
    lens.push(t - t0);
  });
  return { events: out, lens, total: t };
}
// Turn a tune into bars, events and playable moments.
export function build(tune) {
  const [n, d] = tune.time || [4, 4], barLen = n * 4 / d;
  const parts = [];
  if (tune.rh) parts.push(parseLine(tune.rh, 'R', barLen));
  if (tune.lh) parts.push(parseLine(tune.lh, 'L', barLen));
  const lens = parts[0].lens, total = parts[0].total;
  const events = parts.flatMap(p => p.events);
  const barStarts = []; let t = 0; for (const l of lens) { barStarts.push(t); t += l; }
  const pulse = d === 8 && n % 3 === 0 ? 1.5 : 4 / d;
  // moments: everything struck at the same time (tied notes ring on, they aren't struck again)
  const map = new Map();
  for (const h of ['R', 'L']) {
    let held = null;
    for (const e of events.filter(x => x.hand === h)) {
      if (e.rest) { held = null; continue; }
      if (held) { held.sound += e.dur; e.tied = held; if (!e.tie) held = null; continue; }
      e.sound = e.dur; const k = e.start.toFixed(4); if (!map.has(k)) map.set(k, { t: e.start, evs: [] }); map.get(k).evs.push(e);
      held = e.tie ? e : null;
    }
  }
  const moments = [...map.values()].sort((a, b) => a.t - b.t);
  const pickup = lens[0] < barLen - 1e-6 ? lens[0] : 0;
  return { ...tune, time: [n, d], key: tune.key || 'C', barLen, pulse, lens, barStarts, total, events, moments, pickup, twoHands: !!(tune.rh && tune.lh) };
}
export function range(b) { let lo = 200, hi = 0; for (const e of b.events) for (const p of e.notes) { lo = Math.min(lo, p.midi); hi = Math.max(hi, p.midi); } return [lo, hi]; }

// A fresh little tune from a set of notes: mostly steps, ends on the home note.
export function freshTune(names, { bars = 4, rhythms = ['qqqq', 'qqh', 'hqq', 'hh'], time = [4, 4], hand = 'R', home, rnd = Math.random } = {}) {
  const set = names.map(pitch).sort((a, b) => a.step - b.step); home = home || set[0].name;
  const hi = set.findIndex(p => p.name === home); let i = hi; const out = [];
  for (let b = 0; b < bars; b++) {
    const last = b === bars - 1; const pat = last ? (time[0] === 3 ? 'h.' : rnd() < 0.5 ? 'w' : 'hh') : rhythms[rnd() * rhythms.length | 0];
    const vals = pat.match(/[whqes]\.?/g);
    out.push(vals.map((v, k) => {
      if (b || k) {
        if (last && k === vals.length - 1) i = hi;
        else { const jump = rnd(); let d = jump < 0.18 ? 0 : jump < 0.8 ? 1 : 2; if (rnd() < 0.5) d = -d; if (i + d < 0 || i + d >= set.length) d = -d; i = Math.max(0, Math.min(set.length - 1, i + d)); }
      }
      return set[i].name + v;
    }).join(' '));
  }
  return { time, bpm: 80, [hand === 'L' ? 'lh' : 'rh']: out.join(' | ') };
}
// Five-finger numbers when the hand sits still
export function addFingers(b, posR, posL) {
  for (const e of b.events) if (e.notes.length === 1 && !e.finger) {
    const home = e.hand === 'R' ? posR : posL; if (!home) continue;
    const k = e.notes[0].step - pitch(home).step; if (k >= 0 && k < 5) e.finger = e.hand === 'R' ? k + 1 : 5 - k;
  }
  return b;
}
