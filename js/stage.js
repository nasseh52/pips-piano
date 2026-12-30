// The practice screen: sheet music, Pip, the keyboard, and the three ways to play (listen, step by step, with the beat).
import { sound } from './audio.js';
import { input } from './input.js';
import { store } from './store.js';
import { bird, PIP, icon, stars, WORLDS } from './art.js';
import { build, range, pitch, nameOf, label, spoken, isBlack, addFingers } from './music.js';
import { drawStaff } from './staff.js';

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const SPEEDS = { slow: { f: .65, name: 'Slow' }, normal: { f: 1, name: 'Normal' }, fast: { f: 1.3, name: 'Fast' } };
export const wait = ms => new Promise(r => setTimeout(r, ms));

export function say(text) {
  if (!('speechSynthesis' in window)) return; speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/♯/g, ' sharp').replace(/♭/g, ' flat')); u.lang = 'en-US'; u.rate = .95; u.pitch = 1.15;
  if (input.micOn) { input.deaf(sound.now + 30); u.onend = u.onerror = () => input.undeaf(); } speechSynthesis.speak(u);
}

// ---------- the on-screen piano
export class Keyboard {
  constructor(root, onPress) { this.root = root; root.classList.add('keys'); this.onPress = onPress; this.held = new Map();
    root.addEventListener('pointerdown', e => { const k = e.target.closest('[data-m]'); if (!k) return; e.preventDefault(); k.classList.add('down'); this.held.set(e.pointerId, [k, this.onPress(+k.dataset.m)]); });
    this.up = e => { const h = this.held.get(e.pointerId); if (!h) return; h[0].classList.remove('down'); h[1]?.stop?.(); this.held.delete(e.pointerId); };
    addEventListener('pointerup', this.up); addEventListener('pointercancel', this.up); }
  draw(lo, hi, { labels = 'c', style = 'abc' } = {}) {
    while (isBlack(lo)) lo--; while (isBlack(hi)) hi++;
    const white = []; for (let m = lo; m <= hi; m++) if (!isBlack(m)) white.push(m); const w = 100 / white.length; let h = '';
    white.forEach((m, i) => { const n = pitch(nameOf(m)); h += `<button class="wk" data-m="${m}" style="left:${i * w}%;width:${w}%" aria-label="${spoken(n)} ${n.oct}" tabindex="-1"><span>${labels === 'all' || (labels === 'c' && n.letter === 'C') ? label(n, style) : ''}</span>${m === 60 ? '<i></i>' : ''}</button>`; if (isBlack(m + 1) && m < hi) h += `<button class="bk" data-m="${m + 1}" style="left:${(i + 1) * w - w * .31}%;width:${w * .62}%" aria-label="${spoken(pitch(nameOf(m + 1)))} ${n.oct}" tabindex="-1"></button>`; });
    this.root.innerHTML = h; this.lo = lo; this.hi = hi;
  }
  key(m) { return this.root.querySelector(`[data-m="${m}"]`); }
  hint(ms) { this.root.querySelectorAll('.hint').forEach(k => k.classList.remove('hint')); for (const m of ms || []) this.key(m)?.classList.add('hint'); }
  flash(m, cls, ms = 350) { const k = this.key(m); if (!k) return; k.classList.remove('good', 'bad', 'app'); void k.offsetWidth; k.classList.add(cls); setTimeout(() => k.classList.remove(cls), ms); }
  destroy() { removeEventListener('pointerup', this.up); removeEventListener('pointercancel', this.up); }
}

// pick a keyboard span that covers the tune and never feels cramped
export function span(lo, hi) {
  if (lo >= 60 && hi <= 77) return [53, 77];                 // middle C with its neighbours on both sides
  let a = lo - ((lo % 12) + 12) % 12, b = hi + (12 - hi % 12) % 12; if (b === a) b += 12;
  while (b - a < 24) { if (a >= 60 || b < 72) b += 12; else a -= 12; }
  if (lo - a >= 7 && b - a > 24) a += 5; return [a, b];
}

export class Stage {
  constructor(root, { title, world = 0, onExit, choices = false }) {
    this.root = root; this.world = world; this.onExit = onExit; this.speed = 'normal'; this.metronome = true; this.letters = store.p.help === 'always'; this.off = []; this.dead = false; this.lastPlay = 0;
    const [s1, s2] = WORLDS[world].sky;
    root.innerHTML = `<section class="stage ${world === 7 ? 'dark' : ''}" style="--s1:${s1};--s2:${s2}">
      <header class="bar"><button class="round" data-a="exit" aria-label="Back">${icon.back}</button><h1>${esc(title)}</h1><div class="dots" aria-hidden="true"></div>
        <div class="seg src" role="group" aria-label="Play on"><button data-src="mic" aria-label="My piano, using the microphone">${icon.mic}<span>My piano</span><i class="lvl"></i></button><button data-src="touch" aria-label="Keys on the screen">${icon.keys}<span>Screen</span></button></div></header>
      <div class="coach"><div class="coachbird">${bird(PIP)}</div><div class="bubble" role="status" aria-live="polite"><p></p><button class="mini" data-a="say" aria-label="Read it to me">${icon.listen}</button></div></div>
      <div class="paper"><div class="scroll"><div class="sheetbox"></div></div><div class="count" aria-hidden="true"></div><div class="word" aria-hidden="true"></div></div>
      <div class="transport"></div><div class="kb"></div></section>`;
    this.$ = q => root.querySelector(q); this.paper = this.$('.paper'); this.box = this.$('.sheetbox'); this.scroller = this.$('.scroll'); this.tr = this.$('.transport');
    this.kb = new Keyboard(this.$('.kb'), m => input.press(m));
    this.pip = el(`<div class="pip">${bird(PIP)}</div>`);
    root.addEventListener('click', this.click = e => { const a = e.target.closest('[data-a],[data-src],[data-speed],[data-bar]'); if (!a || !root.contains(a)) return; if (a.dataset.src) this.source(a.dataset.src); else if (a.dataset.speed) this.setSpeed(a.dataset.speed); else if (a.dataset.bar && this.onBar) this.onBar(+a.dataset.bar); else this.act(a.dataset.a); });
    this.off.push(input.on(n => { this.lastPlay = Date.now(); this.onNote?.(n); }), input.onTap(t => { this.lastPlay = Date.now(); this.onTap?.(t); }));
    this.clock = setInterval(() => { if (Date.now() - this.lastPlay < 20000 && !document.hidden) store.addTime(5); }, 5000);
    this.levelLoop = () => { if (this.dead) return; const l = this.$('.lvl'); if (l) l.style.transform = `scaleX(${input.usesMic ? input.level : 0})`; requestAnimationFrame(this.levelLoop); }; this.levelLoop();
    this.resize = () => { clearTimeout(this.rt); this.rt = setTimeout(() => { if (!this.dead && this.tune) this.paint(); }, 150); }; addEventListener('resize', this.resize);
    this.source(store.p.listen, true); this.lockScreen(); window.__stage = this;
  }
  async lockScreen() { try { this.lock = await navigator.wakeLock?.request('screen'); } catch { } }
  act(a) { if (a === 'exit') { this.destroy(); this.onExit(); } else if (a === 'say') say(this.$('.bubble p').textContent); else this.actions?.[a]?.(); }
  destroy() { if (this.dead) return; this.dead = true; this.halt(); this.off.forEach(f => f()); clearInterval(this.clock); clearTimeout(this.rt); removeEventListener('resize', this.resize); this.root.removeEventListener('click', this.click); this.kb.destroy(); input.expect(null); input.stopMic(); window.speechSynthesis?.cancel(); this.lock?.release?.().catch(() => { }); }
  coach(text) { this.$('.bubble p').textContent = text; }
  dots(i, n) { this.$('.dots').innerHTML = Array.from({ length: n }, (_, k) => `<i class="${k < i ? 'on' : k === i ? 'now' : ''}"></i>`).join(''); }
  async source(src, first) {
    store.p.listen = src; store.save(); const mark = () => this.root.querySelectorAll('[data-src]').forEach(b => { b.classList.toggle('on', b.dataset.src === store.p.listen); b.setAttribute('aria-pressed', b.dataset.src === store.p.listen); }); mark();
    this.root.firstElementChild.classList.toggle('small-keys', src === 'mic');
    if (src === 'mic') {
      const ok = await input.startMic(); if (this.dead) { input.stopMic(); return; }
      if (!ok) { store.p.listen = 'touch'; mark(); this.root.firstElementChild.classList.remove('small-keys'); toast(input.error === 'denied' ? 'The microphone is switched off for this app, so you are on screen keys. A grown-up can turn it on in iPad Settings, under Apps, Safari, Microphone.' : 'No microphone found. You can play on the screen keys.'); }
    } else input.stopMic();
    if (!first && this.tune) this.paint();
  }
  // ---------- showing a tune
  show(tune, opts = {}) { this.halt(); this.raw = tune; this.opts = opts; this.tune = addFingers(build(tune), tune.posR, tune.posL); this.state = this.tune.moments.map(() => ({ hit: new Map(), miss: false })); this.paint(); this.place(0, true); }
  paint() {
    const p = store.p, b = this.tune, o = this.opts, W = Math.min(1180, this.scroller.clientWidth - 28), H = this.scroller.clientHeight; if (W < 50) return;
    const small = W < 620; let sp = o.big ? Math.min(26, W / 22, H / 13) : Math.min(small ? 12 : b.twoHands ? 15 : 17, H / (b.twoHands ? 22 : 13)); sp = Math.max(small ? 9 : 11.5, sp);
    const auto = p.help === 'auto';
    const draw = q => drawStaff(b, { sp: q, width: W, color: p.color && (p.help === 'always' || (auto && this.world <= 2)) && !o.rhythm, labels: this.letters || o.labels, style: p.style, fingers: this.world <= 3 && !o.rhythm && !o.quiz && p.help !== 'never', rhythm: o.rhythm, noTime: o.noTime, headroom: 4.6 });
    this.lay = draw(sp); if (this.lay.sysH > H - 4 && sp > 9.5) this.lay = draw(sp = Math.max(9.5, sp * (H - 4) / this.lay.sysH));   // always fit at least one full line
    this.box.innerHTML = this.lay.svg; this.box.style.height = this.lay.height + 'px'; this.box.style.width = this.lay.usedW + 'px'; this.box.append(this.pip); this.pip.style.width = sp * 3.7 + 'px';
    this.box.classList.toggle('fits', this.lay.height <= H);
    this.state?.forEach((s, i) => this.paintMoment(i));
    const keep = !o.rhythm; this.$('.kb').hidden = !keep; 
    if (keep) { const [lo, hi] = o.span || range(b); const [a, z] = span(lo, hi); this.kb.draw(a, z, { labels: p.help === 'never' ? 'c' : p.help === 'always' || this.world <= 1 || this.letters ? 'all' : 'c', style: p.style }); }
    if (this.hintNow) this.kb.hint(this.hintNow); this.place(this.cur || 0, true);
  }
  heads(e) { return this.box.querySelector(`[data-e="${this.tune.events.indexOf(e)}"]`); }
  paintMoment(i) {
    const st = this.state[i], m = this.tune.moments[i];
    for (const e of m.evs) { const g = this.heads(e); if (!g) continue; for (const h of g.querySelectorAll('.head')) { const r = st.hit.get(+h.dataset.midi) || (st.anyHit); h.classList.remove('hit', 'early', 'late', 'miss'); if (r) h.classList.add(r === 'early' || r === 'late' ? r : 'hit'); else if (st.miss && !st.skip?.has(+h.dataset.midi)) h.classList.add('miss'); } }
  }
  place(i, now) { this.cur = i; const m = this.lay?.moments[Math.min(i, this.lay.moments.length - 1)]; if (!m) return; this.movePip(m.x, m.y, now ? 0 : 1); this.follow(m); }
  movePip(x, y, ease) { this.pip.classList.toggle('ease', !!ease); this.pip.style.transform = `translate(${x}px, ${y}px)`; }
  follow(m) { if (this.sysSeen === m.sys && this.seenLay === this.lay) return; this.sysSeen = m.sys; this.seenLay = this.lay; const H = this.scroller.clientHeight; if (this.lay.height > H) this.scroller.scrollTo({ top: Math.max(0, m.y0 - (H > this.lay.sysH * 1.9 ? (H - 2 * this.lay.sysH) / 2 : 4)), behavior: calm() ? 'auto' : 'smooth' }); else this.scroller.scrollTop = 0; }
  word(text, cls = '') { const w = this.$('.word'); w.textContent = text; w.className = 'word'; void w.offsetWidth; w.className = 'word show ' + cls; }
  hint(ms) { this.hintNow = ms; this.kb.hint(ms); }
  halt() { this.run = null; this.onNote = this.onTap = null; clearInterval(this.sched); cancelAnimationFrame(this.raf); clearTimeout(this.idle); sound.hush(); input.expect(null); this.hint(null); const c = this.$('.count'); if (c) c.textContent = ''; this.pip?.classList.remove('sing'); }
  get spb() { return 60 / ((this.tune.bpm || 80) * SPEEDS[this.speed].f); }
  setSpeed(s) { this.speed = s; this.root.querySelectorAll('[data-speed]').forEach(b => { b.classList.toggle('on', b.dataset.speed === s); b.setAttribute('aria-pressed', b.dataset.speed === s); }); this.onSpeed?.(); }
  clearMarks() { this.state = this.tune.moments.map(() => ({ hit: new Map(), miss: false })); this.box.querySelectorAll('.head').forEach(h => h.classList.remove('hit', 'early', 'late', 'miss')); }
  mine(m, hands) { return m.evs.filter(e => hands === 'both' || !this.tune.twoHands || e.hand === hands); }

  // ---------- 1. listen
  async listen({ from = 0, hands = 'both', loop } = {}) {
    await sound.wake(); await sound.loading; if (this.dead) return; this.halt(); this.clearMarks(); const b = this.tune, spb = this.spb, t0 = sound.now + .25 - from * spb; input.deaf(1e9);
    return new Promise(res => {
      const run = this.run = { mode: 'listen', pause: () => { this.halt(); input.undeaf(); res({ paused: from < b.total ? (sound.now - t0) / spb : 0 }); } }; let i = b.moments.findIndex(m => m.t >= from - 1e-6); if (i < 0) i = 0;
      const show = [];
      this.sched = setInterval(() => { while (i < b.moments.length && t0 + b.moments[i].t * spb < sound.now + .2) { const m = b.moments[i]; for (const e of this.mine(m, hands)) for (const p of e.notes) sound.piano(p.midi, t0 + m.t * spb, e.sound * spb * .96, e.hand === 'L' ? .5 : .75); show.push(i); i++; } }, 30);
      const tick = () => { if (this.run !== run) return; const now = sound.now - sound.outLatency; const pos = (now - t0) / spb; this.glide(pos); while (show.length && b.moments[show[0]].t <= pos) { const m = b.moments[show.shift()]; for (const e of this.mine(m, hands)) for (const p of e.notes) this.kb.flash(p.midi, 'app', Math.min(600, e.sound * spb * 900)); this.pip.classList.add('sing'); }
        if (pos > b.total + .3) { this.halt(); input.undeaf(); this.place(0, true); res({ done: true }); return; } this.raf = requestAnimationFrame(tick); }; this.raf = requestAnimationFrame(tick);
    });
  }
  // Pip hops from note to note and lands exactly on the beat
  glide(pos) {
    const M = this.tune.moments, P = this.lay.moments; let i = this.cur || 0; if (M[i] && M[i].t > pos) i = 0; while (i + 1 < M.length && M[i + 1].t <= pos) i++; this.cur = i; const a = P[i], z = P[i + 1]; this.follow(a);
    if (!z || pos < M[0].t) { this.movePip(a.x, a.y, 0); return; }
    const d = M[i + 1].t - M[i].t, hop = Math.min(d, 1), rest = d - hop; const f = Math.max(0, Math.min(1, (pos - M[i].t - rest) / hop)); const H = this.lay.sp * (1.1 + hop * 1.7);
    if (a.sys === z.sys) this.movePip(a.x + (z.x - a.x) * f, a.y + (z.y - a.y) * f - 4 * H * f * (1 - f), 0);
    else if (f < .5) this.movePip(a.x + f * 2 * this.lay.sp * 5, a.y - 4 * H * f * (1 - f), 0); else { this.follow(z); this.movePip(z.x - (1 - f) * 2 * this.lay.sp * 5, z.y - 4 * H * f * (1 - f), 0); }
  }

  // ---------- 2. step by step: the music waits for the player
  step({ hands = 'both', from = 0 } = {}) {
    this.halt(); this.clearMarks(); const b = this.tune, M = b.moments; let wrong = 0, clean = 0, bad = 0, i = 0, last = 0, tidy = true;
    while (M[i] && M[i].t < from) i++;
    return new Promise(res => {
      const run = this.run = { mode: 'step', pause: () => { this.halt(); res({ stopped: true, at: M[i]?.t || 0 }); } }; let need = null;
      const next = () => { while (i < M.length && !this.mine(M[i], hands).length) i++; if (i >= M.length) { this.halt(); res({ done: true, pct: Math.round(100 * clean / Math.max(1, clean + bad)), wrong }); return; }
        need = new Set(this.mine(M[i], hands).flatMap(e => e.notes.map(p => p.midi))); tidy = true; this.place(i); this.hint(null); wake(); };
      const wake = () => { clearTimeout(this.idle); this.idle = setTimeout(() => { if (this.run === run && need) this.hint([...need]); }, this.opts.hintAfter ?? (this.world < 2 ? 5000 : 8000)); };
      input.expect(() => need ? [[...need]] : null);
      this.onNote = n => {
        if (this.run !== run || !need) return; const st = this.state[i];
        if (need.has(n.midi)) { need.delete(n.midi); st.hit.set(n.midi, 'hit'); this.paintMoment(i); this.kb.flash(n.midi, 'good'); last = n.time; store.noteResult(n.midi, tidy); this.pip.classList.remove('flap'); void this.pip.offsetWidth; this.pip.classList.add('flap');
          if (!need.size) { tidy ? clean++ : bad++; need = null; i++; if (i >= M.length) setTimeout(next, 500); else next(); } else this.hint(null) || wake(); return; }
        if (n.src === 'mic' && (n.time - last < .16 || st.hit.has(n.midi))) return;    // the last note still ringing
        if (st.hit.has(n.midi)) return; wrong++; tidy = false; this.kb.flash(n.midi, 'bad'); const want = this.mine(M[i], hands).flatMap(e => e.notes).filter(p => need.has(p.midi)); const w = want[0]; store.noteResult(w.midi, false);
        const flats = w.acc < 0 || /^(F|Bb|Dm)$/.test(b.key), got = pitch(nameOf(n.midi, flats)); const s = store.p.style;
        const dir = Math.abs(n.midi - w.midi) === 0 ? '' : n.midi % 12 === w.midi % 12 ? (n.midi < w.midi ? ' one ladder higher' : ' one ladder lower') : n.midi < w.midi ? ', a little higher' : ', a little lower'; this.word(`That was ${label(got, s)}. Find ${label(w, s)}${dir}.`, 'soft'); this.hint([...need]); wake();
      }; next();
    });
  }

  // ---------- 3. with the beat
  async time({ hands = 'both', from = 0, rhythm = false } = {}) {
    await sound.wake(); await sound.loading; if (this.dead) return; this.halt(); if (from === 0) this.clearMarks(); const b = this.tune, spb = this.spb, M = b.moments, pulse = b.pulse, [P, G] = store.p.exact ? [.055, .09] : [.085, .135];
    const lead = Math.max(b.barLen, 3 * pulse) + (from === 0 && b.pickup ? b.barLen - b.pickup : 0), nLead = Math.round(lead / pulse), leadB = nLead * pulse;
    const t0 = sound.now + .35 + (leadB - from) * spb; const at = i => t0 + M[i].t * spb;
    const other = hands !== 'both' && b.twoHands ? (hands === 'R' ? 'L' : 'R') : null;
    if (from > 0) this.state.forEach((s, i) => { if (M[i].t >= from - 1e-6) { s.hit.clear(); s.miss = false; s.anyHit = null; this.paintMoment(i); } });
    let first = M.findIndex(m => m.t >= from - 1e-6); this.cur = first; this.place(first, true); if (input.micOn) this.ear0 = input.undeaf();
    return new Promise(res => {
      const run = this.run = { mode: 'time', t0 }; let k = -nLead, ai = first, judged = first; let extra = 0; const count = this.$('.count');
      run.pause = () => { const pos = (sound.now - t0) / spb; this.halt(); const bar = Math.max(0, b.barStarts.findLastIndex(s => s <= Math.max(from, pos) + 1e-6)); res({ paused: b.barStarts[bar] }); };
      this.sched = setInterval(() => {
        const until = sound.now + .2;
        for (; from + k * pulse < b.total - 1e-6 && t0 + (from + k * pulse) * spb < until; k++) { const x = from + k * pulse, inBar = b.pickup ? x + b.barLen - b.pickup : x; if (this.metronome || k < 0) sound.tick(t0 + x * spb, Math.abs(((inBar % b.barLen) + b.barLen) % b.barLen) < .01); }
        if (other) for (; ai < M.length && at(ai) < until; ai++) for (const e of M[ai].evs) if (e.hand === other) for (const p of e.notes) sound.piano(p.midi, at(ai), e.sound * spb * .95, .45);
      }, 25);
      const need = M.map(m => this.mine(m, hands).flatMap(e => e.notes.map(p => p.midi))); const app = M.map(m => other ? m.evs.filter(e => e.hand === other).flatMap(e => e.notes.map(p => p.midi)) : []);
      M.forEach((m, i) => { this.state[i].skip = new Set(app[i]); });
      const near = (t, r) => { const o = []; for (let i = Math.max(first, judged - 3); i < M.length && at(i) < t + r; i++) if (Math.abs(at(i) - t) <= r) o.push(i); return o.sort((a, c) => Math.abs(at(a) - t) - Math.abs(at(c) - t)); };
      if (!rhythm) input.expect(t => { const g = near(t, .38).map(i => [...need[i].filter(m => !this.state[i].hit.has(m)), ...app[i]]).filter(g => g.length); return g.length ? g : null; });
      const gapAfter = i => Math.min(i > 0 ? M[i].t - M[i - 1].t : 9, i + 1 < M.length ? M[i + 1].t - M[i].t : 9) * spb;
      const grade = (i, d) => { return Math.abs(d) <= P ? 'perfect' : Math.abs(d) <= G ? 'good' : d < 0 ? 'early' : 'late'; };
      const cheer = (g, i) => { if (i % 4 === 3 || g === 'early' || g === 'late') this.word({ perfect: 'Right on the beat!', good: 'Nice!', early: 'A little early', late: 'A little late' }[g], g === 'early' || g === 'late' ? 'soft' : 'yes'); };
      const got = (i, midi, d) => { const g = grade(i, d); this.state[i].hit.set(midi, g); (this.state[i].d ||= []).push(d); this.state[i].miss = false; this.paintMoment(i); if (midi > 0) { this.kb.flash(midi, 'good'); store.noteResult(midi, true); } cheer(g, i); this.pip.classList.remove('flap'); void this.pip.offsetWidth; this.pip.classList.add('flap'); };
      if (rhythm) { let lastTap = -1; this.onTap = q => { if (this.run !== run || q.time - lastTap < .09) return; lastTap = q.time; const c = near(q.time, .34).find(i => !this.state[i].anyHit && Math.abs(q.time - at(i)) < Math.max(.12, Math.min(.34, gapAfter(i) * .55))); if (c === undefined) { if (q.time > t0 + (from - .4) * spb) extra++; return; } const g = grade(c, q.time - at(c)); this.state[c].anyHit = g; this.state[c].d = [q.time - at(c)]; this.paintMoment(c); cheer(g, c); }; }
      else this.onNote = n => { if (this.run !== run) return; const c = near(n.time, .4); const i = c.find(i => need[i].includes(n.midi) && !this.state[i].hit.has(n.midi) && Math.abs(n.time - at(i)) < Math.max(.14, Math.min(.38, gapAfter(i) * .6))); if (i !== undefined) return got(i, n.midi, n.time - at(i));
        if (n.time < t0 + (from - .5) * spb || c.some(i => app[i].includes(n.midi)) || c.some(i => need[i].includes(n.midi))) return; extra += n.src === 'mic' ? .5 : 1; this.kb.flash(n.midi, 'bad'); };
      const frame = () => {
        if (this.run !== run) return; const heard = sound.now - sound.outLatency, pos = (heard - t0) / spb;
        if (pos < from) { const left = Math.ceil((from - pos) / pulse - 1e-3); const f = 1 - ((from - pos) / pulse - (left - 1)); const m = this.lay.moments[first]; this.movePip(m.x, m.y - 4 * this.lay.sp * 1.3 * f * (1 - f), 0); const txt = left <= nLead ? String(nLead - left + 1) : ''; if (count.textContent !== txt) { count.textContent = txt; count.classList.remove('beat'); void count.offsetWidth; count.classList.add('beat'); } }
        else { if (count.textContent) count.textContent = ''; this.glide(pos); }
        while (judged < M.length && sound.now - input.latency(input.micOn ? 'mic' : 'touch') > at(judged) + .42 + (input.micOn ? .22 : 0)) { const s = this.state[judged]; const miss = rhythm ? !s.anyHit : need[judged].some(m => !s.hit.has(m)); if (miss) { s.miss = true; this.paintMoment(judged); if (!rhythm) for (const m of need[judged]) if (!s.hit.has(m)) store.noteResult(m, false); } judged++; }
        if (judged >= M.length && pos > b.total - .05) { this.halt(); res(this.tally(need, extra, rhythm)); return; }
        this.raf = requestAnimationFrame(frame);
      }; this.raf = requestAnimationFrame(frame);
    });
  }
  tally(need, extra, rhythm) {
    const W = { perfect: 1, good: .9, early: .5, late: .5 }; let n = 0, s = 0; const c = { perfect: 0, good: 0, early: 0, late: 0, miss: 0 }; const ds = []; const bars = {};
    this.state.forEach((st, i) => { const list = rhythm ? [st.anyHit] : need[i].map(m => st.hit.get(m)); const bar = this.tune.moments[i].evs[0].bar; for (const g of list) { n++; const v = g ? W[g] : 0; s += v; c[g || 'miss']++; bars[bar] = (bars[bar] || 0) + 1 - v; } ds.push(...(st.d || [])); });
    ds.sort((a, b) => a - b); const pct = Math.max(0, Math.round(100 * (s - Math.min(extra * .4, n * .3)) / Math.max(1, n)));
    let tricky = null, worst = .9; const nb = this.tune.lens.length; for (let i = 0; i < nb - 1; i++) { const v = (bars[i] || 0) + (bars[i + 1] || 0); if (v > worst) { worst = v; tricky = [i, i + 1]; } }
    return { done: true, pct, stars: pct >= 90 ? 3 : pct >= 76 ? 2 : pct >= 60 ? 1 : 0, ...c, n, extra: Math.round(extra), drift: ds.length ? ds[ds.length >> 1] : 0, tricky: nb > 3 ? tricky : null };
  }
  // ---------- buttons
  controls(html, actions) { this.tr.innerHTML = html; this.actions = actions; }
  speedButtons() { return `<div class="seg" role="group" aria-label="Speed">${Object.entries(SPEEDS).map(([k, v]) => `<button data-speed="${k}" class="${this.speed === k ? 'on' : ''}" aria-pressed="${this.speed === k}">${v.name}</button>`).join('')}</div>`; }
}
export function toast(text, ms = 6000) { document.querySelector('.toast')?.remove(); const t = el(`<div class="toast" role="alert">${esc(text)}</div>`); document.body.append(t); setTimeout(() => t.remove(), ms); }
// A sheet that rises over the page. Resolves with the chosen button's value.
export function sheet(html, { cls = '', dismiss = null } = {}) {
  return new Promise(res => { const back = document.activeElement; const d = el(`<div class="veil"><div class="sheetcard ${cls}" role="dialog" aria-modal="true" tabindex="-1">${html}</div></div>`); document.body.append(d); d.firstElementChild.focus();
    const close = v => { d.remove(); removeEventListener('keydown', key); back?.focus?.(); res(v); }; const key = e => { if (e.key === 'Escape' && dismiss !== null) close(dismiss); }; addEventListener('keydown', key);
    d.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) close(b.dataset.v); else if (e.target === d && dismiss !== null) close(dismiss); }); d.close = close; sheet.last = d; });
}
export { stars };
