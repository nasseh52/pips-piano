// The listening engine. Pure signal processing: no browser APIs, so it runs in tests too.
// Feed it microphone samples with push(); it calls onNote({midi, cents, time, level}) for every note it hears.

export class FFT {
  constructor(n) {
    this.n = n; this.cos = new Float32Array(n / 2); this.sin = new Float32Array(n / 2);
    for (let i = 0; i < n / 2; i++) { this.cos[i] = Math.cos(2 * Math.PI * i / n); this.sin[i] = Math.sin(2 * Math.PI * i / n); }
    this.rev = new Uint32Array(n);
    const bits = Math.log2(n);
    for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b); this.rev[i] = r; }
    this.re = new Float32Array(n); this.im = new Float32Array(n);
  }
  run() {
    const { n, re, im, cos, sin, rev } = this;
    for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1, step = n / size;
      for (let i = 0; i < n; i += size) for (let j = 0, k = 0; j < half; j++, k += step) {
        const a = i + j, b = a + half, c = cos[k], s = sin[k];
        const tr = re[b] * c + im[b] * s, ti = im[b] * c - re[b] * s;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
      }
    }
  }
}
const hann = n => Float32Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1)));
export const midiToHz = m => 440 * 2 ** ((m - 69) / 12);
export const hzToMidi = f => 69 + 12 * Math.log2(f / 440);

const RING = 1 << 15, MASK = RING - 1;
const HOP = 256;            // about 11 ms
const ONSET_BIAS = 0.018;   // the detector notices an attack about this late (measured on piano recordings)

export class Ear {
  constructor(sampleRate, opts = {}) {
    this.inRate = sampleRate;
    this.dec = sampleRate > 34000 ? Math.round(sampleRate / 24000) : 1;
    this.fs = sampleRate / this.dec;
    this.onNote = opts.onNote || (() => {});
    this.onFrame = opts.onFrame || null;
    this.onOnset = opts.onOnset || null;     // any sharp sound, even a clap
    this.tuning = opts.tuning || 0;          // cents: how far this piano is from A=440
    this.gate = opts.gate || 0.0022;         // quietest level that counts as playing
    this.voice = !!opts.voice;               // looser settings for humming and singing
    this.expected = null;                    // () => [[midi,...], ...] note groups that would make sense now
    // low-pass before thinning out samples; also hides the metronome tick, which lives above 6 kHz
    const taps = 47, fc = Math.min(4800, sampleRate * 0.45) / sampleRate, mid = (taps - 1) / 2;
    this.fir = Float32Array.from({ length: taps }, (_, i) => {
      const x = i - mid, s = x === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * x) / (Math.PI * x);
      return s * (0.54 - 0.46 * Math.cos(2 * Math.PI * i / (taps - 1)));
    });
    const sum = this.fir.reduce((a, b) => a + b, 0); this.fir = this.fir.map(v => v / sum);
    this.firDelay = mid / sampleRate;
    this.hist = new Float32Array(taps); this.hpos = 0; this.phase = 0;
    this.ring = new Float32Array(RING); this.count = 0;
    this.t0 = null;
    this.fftS = new FFT(1024); this.winS = hann(1024);
    this.fftL = new FFT(4096); this.winL = hann(4096); this.winM = hann(2048);
    this.logPrev = [new Float32Array(200), new Float32Array(200), new Float32Array(200)];
    this.flux = []; this.lastOnset = -1e9; this.cur = null; this.cand = null; this.pend = null;
    this.muteUntil = -1;
    this.level = 0;
  }
  reset() { this.flux = []; this.cur = null; this.cand = null; this.pend = null; }
  timeAt(n) { return this.t0 + n / this.fs - this.firDelay; }

  push(block, time) {
    const { fir, hist, dec } = this, L = fir.length;
    if (time !== undefined) {
      const want = time - this.count / this.fs - 0;
      if (this.t0 === null || Math.abs(want - this.t0) > 0.03) this.t0 = want;   // start, or a gap in the stream
      else this.t0 += (want - this.t0) * 0.02;
    } else if (this.t0 === null) this.t0 = 0;
    for (let i = 0; i < block.length; i++) {
      hist[this.hpos] = block[i]; this.hpos = (this.hpos + 1) % L;
      if (++this.phase >= dec) {
        this.phase = 0;
        let s = 0, p = this.hpos;
        for (let k = 0; k < L; k++) { s += fir[k] * hist[p]; if (++p === L) p = 0; }
        this.ring[this.count & MASK] = s; this.count++;
        if (this.count % HOP === 0) this._hop();
      }
    }
  }

  _hop() {
    const n = this.count, { ring, fs } = this;
    if (n < 1024) return;
    let e = 0; for (let i = n - HOP; i < n; i++) e += ring[i & MASK] ** 2;
    const rms = Math.sqrt(e / HOP); this.level = rms;
    // --- attack detector: how much new sound appeared in the spectrum
    const f = this.fftS;
    for (let i = 0; i < 1024; i++) { f.re[i] = ring[(n - 1024 + i) & MASK] * this.winS[i]; f.im[i] = 0; }
    f.run();
    const now = this.logPrev.pop(); const old = this.logPrev[1];
    let flux = 0;
    for (let k = 3; k < 200; k++) {
      const m = Math.sqrt(f.re[k] ** 2 + f.im[k] ** 2);
      now[k] = Math.log1p(m * 12); const d = now[k] - old[k]; if (d > 0) flux += d;
    }
    this.logPrev.unshift(now);
    this.flux.push(flux); if (this.flux.length > 40) this.flux.shift();
    const t = this.timeAt(n);
    if (t < this.muteUntil) { this.cur = this.cand = this.pend = null; return; }

    const F = this.flux, L = F.length;
    if (L >= 6) {
      const x = F[L - 2];                                    // look one hop back so we can see the peak
      const recent = F.slice(Math.max(0, L - 22), L - 3).sort((a, b) => a - b);
      const med = recent[recent.length >> 1] || 0;
      const thr = med * 2.1 + (this.voice ? 9 : 5.5);
      if (x > thr && x >= F[L - 1] && x >= F[L - 3] && rms > this.gate) {
        const at = n - HOP;
        if (this.pend && !this.pend.done && this.pend.poly && (at - this.pend.at) / fs < 0.17) this.pend.tail = at;   // fingers landing a little apart: same chord
        else if ((at - this.lastOnset) / fs > 0.075) {
          if (this.pend && !this.pend.done) this._decide(true);
          if (this.onOnset) this.onOnset(this.timeAt(at) - ONSET_BIAS);
          this.lastOnset = at; this.pend = { at, votes: [], flux: x, done: false };
        }
      }
    }
    // --- pitch
    const since = this.pend && !this.pend.done ? n - this.pend.at : Infinity;
    const p = this._pitch(since < 2048 ? Math.max(1024, Math.min(2048, since + 384)) : 2048);
    const midi = p.hz ? hzToMidi(p.hz) - this.tuning / 100 : null;
    if (this.onFrame) this.onFrame({ time: t, midi, clarity: p.clarity, level: rms });

    if (this.pend && !this.pend.done) {
      const dt = since / fs;
      if (midi && dt > 0.035 && p.clarity > 0.8) this.pend.votes.push([midi, p.clarity * (dt > 0.06 ? 1.5 : 1)]);
      const groups = this._groups(this.pend.at);
      const poly = groups && groups.some(g => g.length > 1);
      this.pend.poly = !!poly;
      const v = this.pend.votes, m = v.length;
      const agree = m >= 3 && [1, 2, 3].every(i => Math.abs(v[m - i][0] - v[m - 1][0]) < 0.45);
      if (poly ? (n - (this.pend.tail || this.pend.at)) / fs > 0.175 : ((agree && dt > 0.07) || dt > 0.19)) this._decide(false);
    } else if (midi && p.clarity > (this.voice ? 0.86 : 0.93) && rms > this.gate) {
      // --- a smooth change of pitch with no attack (legato, humming)
      const ref = this.cur ? this.cur.pitch : null;
      if (ref !== null && Math.abs(midi - ref) < 0.62) { this.cand = null; this.cur.pitch += (midi - ref) * (this.voice ? 0.04 : 0.02); this.cur.last = t; }
      else {
        if (!this.cand || Math.abs(midi - this.cand.pitch) > 0.5) this.cand = { pitch: midi, n: 1, time: t, level: rms };
        else { this.cand.n++; this.cand.pitch += (midi - this.cand.pitch) / this.cand.n; }
        const need = this.voice ? 7 : 9;
        // when a piano key is let go, a quieter older note can show through: that isn't a new note
        const fading = !this.voice && this.cur && rms < this.cur.level * 0.6;
        if (this.cand.n >= need && !fading && (this.voice || !this.cur || t - this.cur.time > 0.12)) {
          const c = this.cand; this.cand = null;
          if (this.voice || !this.cur) this._emit(c.pitch, c.time - 0.03, rms);
        }
      }
    }
    if (rms < this.gate * 0.5) { this.cur = null; this.cand = null; }
  }

  _groups(at) { return this.expected ? this.expected(this.timeAt(at) - ONSET_BIAS) : null; }

  // McLeod pitch method: how well does the sound line up with a shifted copy of itself?
  _pitch(W) {
    const { ring, fs, fftL: f } = this, n = this.count; W = Math.min(W, n) & ~1;
    let e = 0;
    for (let i = 0; i < 4096; i++) { if (i < W) { const v = ring[(n - W + i) & MASK]; f.re[i] = v; e += v * v; } else f.re[i] = 0; f.im[i] = 0; }
    if (e / W < (this.gate * 0.6) ** 2) return { hz: 0, clarity: 0 };
    f.run();
    for (let i = 0; i < 4096; i++) { f.re[i] = f.re[i] ** 2 + f.im[i] ** 2; f.im[i] = 0; }
    f.run();
    const max = Math.min(W >> 1, Math.floor(fs / 60)), min = Math.floor(fs / 2300);
    let m = 2 * e; const nsdf = this._ns || (this._ns = new Float32Array(2048));
    const s = 1 / 4096;
    for (let k = 0; k <= max; k++) {
      nsdf[k] = m > 0 ? 2 * f.re[k] * s / m : 0;
      const a = ring[(n - W + k) & MASK], b = ring[(n - 1 - k) & MASK]; m -= a * a + b * b;
    }
    let k = 1; while (k < max && nsdf[k] > 0) k++;
    let best = 0; const peaks = [];
    while (k < max) {
      while (k < max && nsdf[k] <= 0) k++;
      let pk = k; while (k < max && nsdf[k] > 0) { if (nsdf[k] > nsdf[pk]) pk = k; k++; }
      if (pk >= min && pk < max - 1 && nsdf[pk] > 0) { peaks.push(pk); if (nsdf[pk] > best) best = nsdf[pk]; }
    }
    for (const q of peaks) if (nsdf[q] >= best * 0.93) {
      const a = nsdf[q - 1], b = nsdf[q], c = nsdf[q + 1], d = a - 2 * b + c;
      const sh = d ? 0.5 * (a - c) / d : 0;
      return { hz: fs / (q + sh), clarity: b };
    }
    return { hz: 0, clarity: 0 };
  }

  _spectrum(end, len, win, out) {
    const f = this.fftL, { ring } = this;
    for (let i = 0; i < 4096; i++) { f.re[i] = i < len && end - len + i >= 0 ? ring[(end - len + i) & MASK] * win[i] : 0; f.im[i] = 0; }
    f.run(); out = out || new Float32Array(2048);
    const g = 2 / (len * 0.5);
    for (let k = 0; k < 2048; k++) out[k] = Math.sqrt(f.re[k] ** 2 + f.im[k] ** 2) * g;
    return out;
  }
  // strongest spectral peak within +-40 cents of hz
  _peak(sp, hz) {
    const bw = this.fs / 4096, c = hz / bw, r = Math.max(1, c * 0.024); let m = 0, at = 0;
    for (let k = Math.max(1, Math.floor(c - r)); k <= Math.min(2046, Math.ceil(c + r)); k++) if (sp[k] > m) { m = sp[k]; at = k; }
    const isPeak = at > 0 && sp[at] >= sp[at - 1] && sp[at] >= sp[at + 1];
    let exact = at; if (isPeak) { const a = sp[at - 1], b = sp[at], d = sp[at + 1]; const q = a - 2 * b + d; exact = at + (q ? 0.5 * (a - d) / q : 0); }
    const cents = isPeak ? 1200 * Math.log2(exact / c) : 999;
    return { m, ok: isPeak && Math.abs(cents) < (hz < 200 ? 75 : 45) };
  }
  // Was this note struck at the last attack? 0..1
  _heard(midi, now, before, total) {
    const f0 = midiToHz(midi + this.tuning / 100); let got = 0, w = 0;
    const weight = [1, 0.9, 0.7, 0.45];
    for (let h = 1; h <= 4; h++) {
      const f = f0 * h * Math.sqrt(1 + 0.0004 * h * h); if (f > 4600) break;
      const a = this._peak(now, f), b = this._peak(before, f); const wt = weight[h - 1] * (h === 1 && f < 140 ? 0.3 : 1);
      w += wt;
      if (a.ok && a.m > total * 0.02 && a.m > b.m * 1.35) got += wt;
    }
    return got / w;
  }

  _decide(early) {
    const p = this.pend, { fs } = this; p.done = true;
    const groups = this._groups(p.at), time = this.timeAt(p.at) - ONSET_BIAS;
    const end = this.count, len = Math.min(4096, Math.max(1024, end - p.at + 200));
    let e = 0; for (let i = p.at; i < end; i++) e += this.ring[i & MASK] ** 2; const level = Math.sqrt(e / Math.max(1, end - p.at));
    // weighted vote over the pitch frames
    let m = null, sure = 0;
    if (p.votes.length) {
      const tally = new Map(); let sum = 0;
      for (const [v, w] of p.votes) { const r = Math.round(v); tally.set(r, (tally.get(r) || 0) + w); sum += w; }
      const [r, w] = [...tally].sort((a, b) => b[1] - a[1])[0]; sure = w / sum;
      const same = p.votes.filter(x => Math.round(x[0]) === r).map(x => x[0]).sort((a, b) => a - b); m = same[same.length >> 1];
      if (sure < 0.5) m = null;
    }
    const sp = () => {
      const w = len >= 4096 ? this.winL : hann(len);
      const now = this._spectrum(end, len, w, this._a || (this._a = new Float32Array(2048)));
      const before = this._spectrum(p.at - 100, 2048, this.winM, this._b || (this._b = new Float32Array(2048)));
      let total = 0; for (let k = 8; k < 800; k++) if (now[k] > total) total = now[k];
      return [now, before, total];
    };
    if (groups && groups.length) {
      const near = groups[0], r = m === null ? null : Math.round(m);
      if (near.length === 1 && r === near[0]) return this._emit(m, time, level, near);
      const s = sp();
      // together: which of the expected notes were struck?
      let best = null;
      for (const g of groups) {
        const hits = g.filter(x => this._heard(x, ...s) >= (g.length > 1 ? 0.5 : 0.62));
        const score = hits.length / g.length - (g === near ? 0 : 0.05);
        if (hits.length && (!best || score > best.score)) best = { score, hits, g };
      }
      if (best) {
        const allowed = best.g.length > 1
          // a clear single pitch that isn't in the group means a wrong key
          ? (m === null || best.g.some(x => (Math.round(m) - x) % 12 === 0) || best.hits.length === best.g.length || sure < 0.7)
          // one note expected: overrule the pitch vote only when that vote was shaky or an octave slip
          : (m === null || sure < 0.72 || (Math.abs(r - best.g[0]) % 12 === 0 && this._octaveSlip(r, best.g[0], s)) || (this.cur && this._own(r, s) < 0.12));
        if (allowed) { for (const h of best.hits) this._emit(h, time, level, best.g); return; }
      }
    }
    if (!this.voice && this.cur && time - this.cur.time < 4) {
      // Two notes sounding at once can trick the pitch method into hearing a deep "shared" note.
      // If the note it reports has no real sound of its own, look for what is new in the spectrum instead.
      const s = sp(); const r = m === null ? null : Math.round(m);
      const own = r === null ? 0 : this._own(r, s);
      if (r === null || sure < 0.6 || own < 0.12 || this._heard(r, ...s) < 0.4) {
        const f = this._freshest(s); if (f !== null) return this._emit(f, time, level);
      }
    }
    if (m !== null && sure >= 0.5) {
      // an attack on top of a ringing note, with nothing new in it, is just noise (a click, a bump)
      const s = sp(); const r = Math.round(m);
      if (!this.voice && this._heard(r, ...s) < 0.3 && this.cur && Math.round(this.cur.pitch) === r) return;
      if (this._octaveSlip(r, r + 12, s)) m += 12;
      this._emit(m, time, level);
    } else if (!early && p.votes.length > 2 && this.voice) this._emit(p.votes[p.votes.length - 1][0], time, level);
  }
  // true when "low" was reported but only its even harmonics exist, i.e. the real note is an octave up
  _octaveSlip(low, high, [now, before]) {
    if (high <= low) return false;
    const f = midiToHz(low + this.tuning / 100); let odd = 0, even = 0;
    const gain = h => Math.max(0, this._peak(now, f * h).m - 1.2 * this._peak(before, f * h).m);
    for (const h of [1, 3, 5]) odd += gain(h); for (const h of [2, 4, 6]) even += gain(h);
    return odd < even * 0.06;
  }
  // how much new sound belongs to this note alone (its odd overtones), relative to the loudest sound
  _own(midi, [now, before, total]) {
    const f = midiToHz(midi + this.tuning / 100); let g = 0;
    for (const h of [1, 3, 5]) g = Math.max(g, this._peak(now, f * h).m - 1.2 * this._peak(before, f * h).m);
    return g / (total || 1);
  }
  // the note whose family of overtones gained the most sound at the last attack
  _freshest([now, before, total]) {
    let best = null, top = 0, second = 0;
    for (let m = 40; m <= 88; m++) {
      const f0 = midiToHz(m + this.tuning / 100); let sc = 0, first = 0;
      for (let h = 1; h <= 5; h++) {
        const f = f0 * h * Math.sqrt(1 + 0.0004 * h * h); if (f > 4600) break;
        const a = this._peak(now, f); const gain = a.ok ? Math.max(0, a.m - 1.2 * this._peak(before, f).m) : 0;
        if (h === 1) first = gain; sc += Math.sqrt(gain) / h ** 0.6;
      }
      if (first < total * 0.08) continue;
      if (sc > top) { second = top; top = sc; best = m; } else if (sc > second) second = sc;
    }
    return best !== null && top > second * 1.08 ? best : null;
  }
  _emit(pitch, time, level) {
    const midi = Math.round(pitch);
    if (this.cur && Math.round(this.cur.pitch) === midi && Math.abs(time - this.cur.time) < 0.115) return;   // same key twice in a tenth of a second: an echo
    this.cur = { pitch, time, level, last: time };
    this.cand = null;
    this.onNote({ midi, cents: Math.round((pitch - midi) * 100), time, level });
  }
}
