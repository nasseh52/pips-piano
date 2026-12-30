import { sound } from './audio.js';
import { input } from './input.js';
import { store, day } from './store.js';
import { bird, PIP, AVATARS, flockBird, WORLDS, scenery, icon, stars, birdhouse } from './art.js';
import { SONGS, songById } from './songs.js';
import { STOPS, notesUpTo } from './lessons.js';
import { build, pitch, freshTune, label, nameOf, spoken } from './music.js';
import { Stage, Keyboard, sheet, toast, esc, el, wait, say, span } from './stage.js';
import { drawStaff } from './staff.js';
import { hear, snap, easyShift, toTune } from './transcribe.js';

const app = document.getElementById('app'); const pick = a => a[Math.random() * a.length | 0];
let view = null, leave = null;
const songIndex = id => SONGS.findIndex(s => s.id === id), songBird = id => flockBird(songIndex(id));
const doneSet = () => { const p = store.p, s = new Set(Object.keys(p.done)); for (const id in p.songs) if (store.songStars(id) > 0) s.add('s:' + id); return s; };
const stopStars = s => s.song ? store.songStars(s.song) : store.p.done[s.id] || 0;
const totalStars = () => STOPS.reduce((n, s) => n + stopStars(s), 0);

// ---------- frame with tabs
const TABS = [['path', 'Path', 'path'], ['songs', 'Songs', 'songs'], ['ear', 'Magic ear', 'ear'], ['games', 'Games', 'games'], ['flock', 'My flock', 'flock']];
function go(name, ...args) { leave?.(); leave = null; document.querySelector('.veil')?.remove(); view = name; app.className = 'v-' + name; ({ welcome, path, songs, ear, games, flock, grownups })[name](...args); }
function frame(name, body) {
  const p = store.p; app.innerHTML = `<div class="shell"><main class="main">${body}</main>
    <button class="who" data-go="who" aria-label="${esc(p.name)}, ${totalStars()} stars. Players and grown-ups">${bird(AVATARS[p.avatar] || PIP)}<span>${esc(p.name)}</span><b>${totalStars()}<svg class="star on" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.500 2.900 6.100 6.700.900-4.900 4.600 1.200 6.600L12 17.500l-5.900 3.200 1.200-6.600L2.400 9.500l6.700-.9z"/></svg></b></button>
    <nav class="tabs">${TABS.map(([k, t, i]) => `<button data-tab="${k}" ${k === name ? 'aria-current="page"' : ''}>${icon[i]}<span>${t}</span></button>`).join('')}</nav></div>`;
}
app.addEventListener('click', e => { sound.wake(); const t = e.target.closest('[data-tab]'); if (t) return go(t.dataset.tab); if (e.target.closest('[data-go="who"]')) players(); });

// ---------- first visit
function welcome(another) {
  let a = store.players.length % AVATARS.length;
  app.innerHTML = `<div class="welcome"><div class="wires">${'<i></i>'.repeat(5)}</div><form class="hello"><div class="heroPip">${bird(PIP)}</div><h1>Pip’s Piano</h1><p>Hi, I’m Pip. I hop on the notes, you play them. Who’s playing?</p>
    <label for="nm">Your name</label><input id="nm" maxlength="16" autocomplete="off" autocapitalize="words" required placeholder="Type your name">
    <div class="avs" role="radiogroup" aria-label="Pick your bird">${AVATARS.map((x, i) => `<button type="button" role="radio" aria-checked="${i === a}" aria-label="Bird ${i + 1}" data-av="${i}">${bird(x)}</button>`).join('')}</div>
    <button class="btn go" type="submit">Let’s play</button>${another ? '<button class="btn plain" type="button" data-cancel>Never mind</button>' : ''}<small>Names and progress stay on this iPad.</small></form></div>`;
  const f = app.querySelector('form'); f.addEventListener('click', e => { const b = e.target.closest('[data-av]'); if (b) { a = +b.dataset.av; f.querySelectorAll('[data-av]').forEach(x => x.setAttribute('aria-checked', x === b)); sound.wake().then(() => sound.chirp('tap')); } if (e.target.closest('[data-cancel]')) go('path'); });
  f.addEventListener('submit', async e => { e.preventDefault(); const n = f.querySelector('input').value.trim(); if (!n) return; await sound.wake(); sound.chirp('tada'); store.add(n, a); navigator.storage?.persist?.(); await firstSetup(); go('path'); });
}
async function firstSetup() {
  const v = await sheet(`<div class="cardbird">${bird(PIP)}</div><h2>What will you play on?</h2><p>Put the iPad on the music stand and I can hear a real piano or keyboard. No piano nearby? Use the keys on the screen.</p><div class="row"><button class="btn go" data-v="mic">${icon.mic} My piano</button><button class="btn" data-v="touch">${icon.keys} The screen</button></div>`);
  store.p.listen = v; store.save(); if (v === 'mic') await micSetup();
}
async function players() {
  const v = await sheet(`<h2>Who’s playing?</h2><div class="plist">${store.players.map(p => `<button data-v="p:${p.id}" class="${p.id === store.p?.id ? 'on' : ''}">${bird(AVATARS[p.avatar] || PIP)}<span>${esc(p.name)}</span></button>`).join('')}<button data-v="new"><b class="plus">+</b><span>New player</span></button></div><div class="row"><button class="btn plain" data-v="grown">${icon.gear} Grown-ups</button><button class="btn plain" data-v="x">Close</button></div>`, { dismiss: 'x' });
  if (v === 'new') go('welcome', true); else if (v === 'grown') gate(); else if (v.startsWith('p:')) { store.use(v.slice(2)); go('path'); }
}

// ---------- the path: one long set of telephone wires, where lessons are notes and songs are birdhouses
function path() {
  const done = doneSet(), p = store.p; let nowI = STOPS.findIndex(s => !done.has(s.id)); if (nowI < 0) nowI = STOPS.length;
  frame('path', `<div class="pathscroll" tabindex="0" aria-label="Your path"><div class="land"></div></div>${done.size >= 2 ? `<button class="warm" data-warm>${bird(AVATARS[p.avatar] || PIP)}<span><b>Today’s warm-up</b>${warmDone() ? 'Done. Want another?' : 'Three quick things'}</span></button>` : ''}`);
  const sc = app.querySelector('.pathscroll'), land = app.querySelector('.land');
  const draw = () => {
    const H = sc.clientHeight, gap = Math.max(20, Math.min(36, H * .048)), y0 = H * .36, step = Math.max(150, gap * 5), hw = gap * 1.95; let x = 0, h = '', wires = '', poles = '', nodes = '', starts = [];
    WORLDS.forEach((w, wi) => {
      const list = STOPS.map((s, i) => [s, i]).filter(([s]) => s.world === wi), W = Math.round(list.length * step + step * 1.55); starts.push(x);
      h += `<svg class="scene" preserveAspectRatio="none" style="left:${x - (wi ? 90 : 0)}px;width:${W + (wi ? 90 : 0)}px;background:linear-gradient(90deg,${w.sky})" viewBox="0 0 ${(W + (wi ? 90 : 0)) * 1000 / H} 1000" aria-hidden="true">${scenery(wi, (W + (wi ? 90 : 0)) * 1000 / H)}</svg>`;
      const sag = gap * 1.5, wy = (k, fx) => y0 + k * gap + sag * 4 * fx * (1 - fx);
      for (let k = 0; k < 5; k++) wires += `<path d="M${x} ${y0 + k * gap}Q${x + W / 2} ${y0 + k * gap + sag * 2} ${x + W} ${y0 + k * gap}"/>`;
      poles += `<g transform="translate(${x + 14} 0)"><rect x="-7" y="${y0 - gap * 1.3}" width="14" height="${H}" rx="5" fill="#6B4A3A"/>${[0, 1, 2, 3, 4].map(k => `<rect x="-19" y="${y0 + k * gap - 4}" width="38" height="8" rx="4" fill="#8A6350"/>`).join('')}</g>`;
      nodes += `<div class="sign" style="left:${x + 34}px;top:${y0 + gap * 5.6}px"><b>${w.name}</b><span>${w.about}</span></div>`;
      const les = list.filter(([s]) => !s.song);
      list.forEach(([s, i], k) => {
        const nx = x + step * 1.45 + k * step, f = (nx - x) / W, st = stopStars(s), open = i <= nowI || p.unlockAll, now = i === nowI; const cls = `${st ? 'done' : ''} ${open ? '' : 'shut'} ${now ? 'now' : ''}`; const aria = `${s.title}. ${st ? st + ' stars' : open ? 'ready' : 'locked'}`;
        if (s.song) { const top = wy(4, f) - 2; nodes += `<button class="hut ${cls}" data-stop="${i}" style="left:${nx}px;top:${top}px;width:${gap * 4}px" aria-label="Song: ${aria}">${birdhouse(open)}${st ? `<span class="tenant">${bird(songBird(s.song).look)}</span>` : ''}<span class="cap">${esc(s.title)}${st ? stars(st) : ''}</span></button>`; if (now) nodes += pipAt(nx, top + gap * .4, gap); }
        else { const li = les.findIndex(q => q[1] === i), pos = Math.round(les.length > 1 ? li * 6 / (les.length - 1) : 2), ny = wy(4 - pos / 2, f), up = gap * 3.2 + (k % 2 ? gap * .9 : 0); nodes += `<button class="notehead ${cls}" data-stop="${i}" style="left:${nx}px;top:${ny}px;--hw:${hw}px;--hh:${gap * 1.34}px;--up:${up}px" aria-label="Lesson: ${aria}"><i class="nstem"></i><span class="flag">${esc(s.title)}${st ? stars(st) : ''}</span><i class="oval">${st ? '' : open ? '' : icon.lock}</i></button>`; if (now) nodes += pipAt(nx - hw * .1, ny - gap * .55, gap); }
      }); x += W;
    });
    land.style.width = x + 'px'; land.innerHTML = h + `<svg class="wires" width="${x}" height="${H}" aria-hidden="true"><g fill="none" stroke="#26315C" stroke-width="3" class="wl">${wires}</g>${poles}</svg>` + nodes;
    const t = land.querySelector('.now'); if (t) sc.scrollLeft = parseFloat(t.style.left) - sc.clientWidth * .45; else if (nowI >= STOPS.length) sc.scrollLeft = x;
  };
  const pipAt = (x, y, gap) => `<div class="pathpip" style="left:${x}px;top:${y}px;width:${gap * 2.5}px">${bird(PIP)}</div>`;
  draw(); const ro = new ResizeObserver(draw); ro.observe(sc); leave = () => ro.disconnect();
  sc.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) sc.scrollLeft += e.deltaY; }, { passive: true });
  land.addEventListener('click', e => { const b = e.target.closest('[data-stop]') || (e.target.closest('.pathpip') && land.querySelector('.now')); if (!b) return; const i = +b.dataset.stop, s = STOPS[i]; if (b.classList.contains('shut')) { sound.chirp('oops'); toast(`Finish “${STOPS[nowI].title}” first and this one opens up.`, 3000); return; } openStop(s); });
  app.querySelector('[data-warm]')?.addEventListener('click', warmup);
}
function openStop(s) { if (s.song) playSong(songById(s.song), { from: 'path' }); else lesson(s); }

// ---------- lessons
const PICS = {
  q: { rh: 'C4q C4q C4q C4q', bpm: 76 }, hw: { rh: 'C4h C4h | C4w', bpm: 80 }, skip: { rh: 'C4q D4q C4q E4q', bpm: 80, posR: 'C4' }, rest: { rh: 'C4q Rq C4q Rq', bpm: 80 }, bass: { lh: 'C3q D3q E3q F3q | G3w', bpm: 84, posL: 'C3' },
  grand: { rh: 'C4q D4q E4h | Rw', lh: 'Rw | E3q D3q C3h', bpm: 84, posR: 'C4', posL: 'C3' }, scale: { rh: 'C4q/1 D4q/2 E4q/3 F4q/1 | G4q/2 A4q/3 B4q/4 C5q/5', bpm: 92 }, three: { rh: 'C4h. | G4q E4q C4q', time: [3, 4], bpm: 96 }, ee: { rh: 'C4e C4e D4q C4e C4e D4q', bpm: 76 },
  dot: { rh: 'E4q. D4e E4q. D4e', bpm: 80 }, pickup: { rh: 'C4e D4e | E4q G4q G4q. A4e | G4h.', bpm: 88 }, six: { rh: 'C4e D4e E4e G4e E4e D4e', time: [6, 8], bpm: 84 }, sharp: { rh: 'F4h F#4h', bpm: 80 }, keyG: { rh: 'G4q F#4q G4h', key: 'G', bpm: 84 }, flat: { rh: 'B4h Bb4h', bpm: 80 }, keyF: { rh: 'A4q Bb4q A4h', key: 'F', bpm: 84 },
  both: { rh: 'C4h E4h', lh: 'C3h C3h', bpm: 72 }, hold: { rh: 'C4q D4q E4q G4q', lh: 'C3w', bpm: 80 }, chord: { rh: 'C4q E4q G4q [C4E4G4]q', bpm: 80 }, ss: { rh: 'C4s D4s E4s F4s G4q', time: [2, 4], bpm: 60 },
};
const B = (a, t, cls = '', i = '') => `<button class="btn ${cls}" data-a="${a}">${i ? icon[i] : ''}${t}</button>`;
const oneNote = (n, v = 'w') => { const p = pitch(n); return { [p.midi < 56 ? 'lh' : 'rh']: n + v, bpm: 80, posR: p.midi >= 60 && p.midi <= 67 ? 'C4' : null, posL: 'C3' }; };
const until = (st, html, acts = {}) => new Promise(r => st.controls(html, { ...acts, next: () => r('next') }));

async function lesson(stop) {
  leave?.(); leave = null; const st = new Stage(app, { title: stop.title, world: stop.world, onExit: () => go('path') }); app.className = 'v-stage'; leave = () => st.destroy(); const scores = [];
  for (let i = 0; i < stop.steps.length; i++) { st.dots(i, stop.steps.length); const r = await runStep(st, stop.steps[i], stop); if (st.dead) return; if (r != null) scores.push(r); }
  const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 100, n = avg >= 86 ? 3 : avg >= 66 ? 2 : 1; store.finishLesson(stop.id, n); st.dots(99, stop.steps.length); st.halt(); sound.chirp('tada');
  const k = STOPS.indexOf(stop), nx = STOPS[k + 1]; const v = await sheet(`<div class="cardbird dance">${bird(PIP)}</div><h2>${pick(['You did it!', 'Bravo!', 'What a player!', 'Lovely playing!'])}</h2>${stars(n)}<p>${esc(stop.title)} is done.${nx ? nx.song ? ` Next up is a concert: ${esc(nx.title)}.` : ` Next up: ${esc(nx.title)}.` : ''}</p><div class="row">${nx ? `<button class="btn go" data-v="next">${nx.song ? 'Play the song' : 'Next lesson'}</button>` : ''}<button class="btn" data-v="home">Back to the path</button></div>`, { cls: 'party' });
  st.destroy(); leave = null; if (v === 'next') openStop(nx); else go('path');
}

async function runStep(st, s, stop) {
  st.halt(); st.speed = 'normal'; st.onBar = null; tapPad(st, false); st.coach(s.say); st.root.firstElementChild.classList.remove('hush');
  if (s.kind === 'tell') {
    if (s.pic === 'black') { st.show({ rh: 'Rw', bpm: 80 }, { big: true, span: [48, 83] }); st.box.style.visibility = 'hidden'; const pic = el(`<div class="blackpic">${[['two', 3], ['three', 4]].map(([t, w]) => `<figure><svg viewBox="0 0 ${w * 60} 170" aria-hidden="true">${Array.from({ length: w }, (_, i) => `<rect x="${i * 60 + 2}" y="2" width="56" height="166" rx="9" fill="#fff" stroke="#26315C" stroke-width="4"/>`).join('')}${Array.from({ length: w - 1 }, (_, i) => `<rect x="${i * 60 + 42}" y="2" width="36" height="104" rx="6" fill="#26315C"/>`).join('')}</svg><figcaption>${t}</figcaption></figure>`).join('')}</div>`); st.paper.append(pic); const all = [49, 51, 54, 56, 58, 61, 63, 66, 68, 70, 73, 75, 78, 80, 82]; st.hint(all); await until(st, B('next', 'I see them', 'go')); pic.remove(); if (st.dead) return; st.hint(null); st.box.style.visibility = ''; return null; }
    st.show(PICS[s.pic], { big: true, labels: s.pic === 'scale' || s.pic === 'bass' }); let busy = false; const hearIt = async () => { if (busy) return; busy = true; await st.listen(); busy = false; };
    await until(st, B('hear', 'Hear it', '', 'listen') + B('next', 'Got it', 'go'), { hear: hearIt }); st.halt(); input.undeaf(); return null;
  }
  if (s.kind === 'meet') {
    const p = pitch(s.note), t = s.hand === 'R' ? { rh: s.note + 'w', bpm: 80 } : oneNote(s.note); const hearIt = () => { input.deaf(sound.now + 1.6); sound.piano(p.midi, 0, 1.2, .8); st.kb.flash(p.midi, 'app', 900); }; st.show(t, { big: true, labels: true, noTime: true, hintAfter: 0 });
    st.controls(B('hear', 'Hear it', '', 'listen'), { hear: hearIt }); await wait(250); if (st.dead) return; await sound.loading; hearIt();
    for (let k = 0; k < 3; k++) { st.word(['Play it three times', 'Two more', 'Last one'][k], 'yes'); await st.step(); if (st.dead) return; sound.ctx && k === 2 && sound.chirp('happy'); if (k < 2) await wait(250); } await wait(450); return null;
  }
  if (s.kind === 'find') {
    let clean = 0, prev = null; const weak = store.weakest(s.notes.map(n => pitch(n).midi)); st.controls('<span class="tally"></span>', {});
    for (let k = 0; k < s.count; k++) {
      st.$('.tally').innerHTML = Array.from({ length: s.count }, (_, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join(''); let n; do { n = Math.random() < .35 ? s.notes.find(x => pitch(x).midi === weak[0]) : pick(s.notes); } while (n === prev && s.notes.length > 1); prev = n;
      const all = s.notes.map(x => pitch(x).midi); st.show(s.notes.some(x => pitch(x).midi === 55) && pitch(n).midi >= 55 && s.notes.every(x => pitch(x).midi >= 55) ? { rh: n + 'w', bpm: 80 } : oneNote(n), { big: true, noTime: true, quiz: true, span: [Math.min(...all), Math.max(...all)] }); const r = await st.step(); if (st.dead) return; if (r.done && !r.wrong) { clean++; } await wait(160); }
    st.word(clean === s.count ? 'Every single one!' : `${clean} of ${s.count} first try`, 'yes'); sound.chirp('happy'); await wait(1100); return Math.round(100 * clean / s.count);
  }
  if (s.kind === 'echo') return echoStep(st, s.notes, s.len, 3);
  const tune = () => s.fresh ? freshTune(s.fresh.notes, s.fresh) : s.tune; const rhythm = s.kind === 'rhythm', timed = rhythm || s.mode === 'time';
  let t = tune(); st.show(t, { rhythm }); if (rhythm) tapPad(st, true);
  let best = 0;
  for (;;) {
    let r;
    if (!timed) { r = await stepRun(st); if (st.dead) return; best = r.pct; st.word(r.pct >= 90 ? 'Beautiful!' : 'You got there!', 'yes'); sound.chirp('happy'); await wait(1000); return best; }
    r = await timedRun(st, { rhythm }); if (st.dead) return; best = Math.max(best, r.pct); const v = await result(st, r, { lesson: true }); if (st.dead) return;
    if (v === 'next') { tapPad(st, false); return best; } if (v === 'slow') st.speed = 'slow'; if (s.fresh && v === 'new') { t = tune(); } st.show(t, { rhythm }); if (rhythm) tapPad(st, true);
  }
}
function tapPad(st, on) { let pad = st.$('.tappad'); if (on && !pad) { pad = el(`<button class="tappad"><b>Tap here</b><span>or clap your hands</span></button>`); st.$('.kb').after(pad); pad.addEventListener('pointerdown', e => { e.preventDefault(); if (input.micOn) input.deaf(sound.now + .1); input.tap(sound.now - sound.outLatency, 'touch'); pad.classList.remove('hitpad'); void pad.offsetWidth; pad.classList.add('hitpad'); }); } if (!on) pad?.remove(); st.$('.kb').hidden = on; }
// step-by-step with a "hear it first" button
async function stepRun(st, o = {}) { let hearing = false; for (;;) { let again = false; const p = st.step(o); st.controls(B('hear', 'Hear it', '', 'listen') + `<button class="btn ${st.letters ? 'on' : ''}" data-a="abc" aria-pressed="${st.letters}">Letters</button>`, { hear: () => { if (!hearing) { hearing = true; again = true; st.run?.pause(); } else { st.run?.pause(); } }, abc: () => { st.letters = !st.letters; st.paint(); } }); const r = await p; if (st.dead) return {}; if (r.done && !again) return r; if (again) { st.controls(B('hear', 'My turn', 'go', 'stop'), { hear: () => st.run?.pause() }); await st.listen(o); hearing = false; if (st.dead) return {}; } } }
// with the beat: press play when ready, pause any time
async function timedRun(st, o = {}) {
  let from = 0;
  for (;;) {
    const v = await new Promise(r => st.controls(B('go', from ? 'Carry on' : 'Start', 'go', 'play') + (o.rhythm ? '' : B('hear', 'Hear it', '', 'listen')) + st.speedButtons(), { go: () => r('go'), hear: () => r('hear') })); if (st.dead) return {};
    if (v === 'hear') { st.controls(B('stop', 'Stop', '', 'stop'), { stop: () => st.run?.pause() }); await st.listen(); if (st.dead) return {}; continue; }
    st.controls(B('pause', 'Pause', '', 'pause') + `<button class="btn" data-a="tick" aria-pressed="${st.metronome}">${icon.tick}<span>${st.metronome ? 'Tick on' : 'Tick off'}</span></button>`, { pause: () => st.run?.pause?.(), tick: () => { st.metronome = !st.metronome; st.$('[data-a="tick"] span').textContent = st.metronome ? 'Tick on' : 'Tick off'; } });
    const r = await st.time({ ...o, from }); if (st.dead) return {}; if (r.done) return r; from = r.paused;
  }
}
function advice(r) {
  if (r.miss > r.n * .35 && r.extra > r.n * .25) return 'Some other keys got played. Check which key your hand starts on, then try step by step.';
  if (r.miss > r.n * .35) return 'Lots of notes flew by. Try it slower, or step by step first.';
  if (r.early > r.late * 2 && r.early > r.n * .15) return 'You’re rushing a little. Wait until Pip’s feet touch the note.';
  if (r.late > r.early * 2 && r.late > r.n * .15) return 'You’re a touch behind. Look one note ahead so your finger is ready.';
  if (r.extra > r.n * .25) return 'Right rhythm, a few stray keys. Check where your hand sits before you start.';
  if (r.pct >= 90) return 'Right notes, right on time.'; return 'Good going. Once more and it will feel easy.';
}
function result(st, r, { lesson = false } = {}) {
  const ok = r.stars > 0; ok ? sound.chirp('happy') : 0; const onTime = r.perfect + r.good;
  return sheet(`<div class="cardbird">${bird(PIP)}</div><h2>${r.stars === 3 ? 'Wonderful!' : r.stars === 2 ? 'Great playing!' : ok ? 'Nice work!' : 'Almost there!'}</h2>${stars(r.stars)}
    <ul class="counts"><li class="c1"><b>${onTime}</b> on the beat</li><li class="c2"><b>${r.early}</b> early</li><li class="c2"><b>${r.late}</b> late</li><li class="c3"><b>${r.miss}</b> missed</li></ul><p>${advice(r)}</p>
    <div class="row">${lesson ? (ok ? `<button class="btn go" data-v="next">Go on</button><button class="btn" data-v="again">Play it again</button>` : `<button class="btn go" data-v="${st.speed === 'slow' ? 'again' : 'slow'}">${st.speed === 'slow' ? 'Try again' : 'Try it slower'}</button><button class="btn plain" data-v="next">Go on anyway</button>`) : ''}</div>`, { cls: 'res' });
}
async function echoStep(st, notes, len, rounds) {
  let clean = 0; const all = notes.map(n => pitch(n).midi);
  for (let k = 0; k < rounds; k++) {
    let seq = [pick(notes)]; while (seq.length < len) { const i = notes.indexOf(seq[seq.length - 1]); seq.push(notes[Math.max(0, Math.min(notes.length - 1, i + pick([-2, -1, 1, 1, 2, -1, 0])))]); }
    const side = pitch(notes[0]).midi < 56 ? 'lh' : 'rh'; const tune = { [side]: seq.map(n => n + 'q').join(' ') + ' Rq'.repeat((4 - len % 4) % 4), bpm: 84 }; st.show(tune, { big: true, span: [Math.min(...all), Math.max(...all)], hintAfter: 60000 }); st.root.firstElementChild.classList.add('hush'); if (k) st.coach(`Round ${k + 1} of ${rounds}. Listen first.`);
    let wrong = 0, ok = false; while (!ok) { st.controls('<span class="hintline">Shh, listen…</span>', {}); await wait(500); if (st.dead) return; const kf = st.kb.flash; st.kb.flash = () => { }; await st.listen(); st.kb.flash = kf; if (st.dead) return; st.word('Your turn!', 'yes'); let replay = false; const p = st.step(); st.controls(B('hear', 'Hear it again', '', 'listen'), { hear: () => { replay = true; st.run?.pause(); } }); const r = await p; if (st.dead) return; if (r.done) { ok = true; wrong = r.wrong; } }
    if (!wrong) clean++; st.word(wrong ? 'Got it!' : 'Perfect copy!', 'yes'); sound.chirp('happy'); await wait(1100); if (st.dead) return;
  }
  st.root.firstElementChild.classList.remove('hush'); return Math.round(100 * clean / rounds);
}

// ---------- songs
function songs() {
  const p = store.p; const card = s => { const i = songIndex(s.id), n = store.songStars(s.id), b = flockBird(i), r = p.songs[s.id] || {}; return `<button class="song ${n ? 'got' : ''}" data-song="${s.id}"><span class="sb">${bird(b.look)}</span><span class="st"><b>${esc(s.title)}</b><small>${esc(s.by)}</small><span class="speeds" aria-label="${n ? 'Finished at ' + Object.keys(r).filter(k => r[k]).join(', ') : 'Not finished yet'}">${['slow', 'normal', 'fast'].map(k => `<i class="${r[k] ? 'on' : ''}">${k}</i>`).join('')}</span></span></button>`; };
  frame('songs', `<div class="page"><h1>Songs</h1><p class="lead">Pick any song you like. Finish one with the beat and its bird joins your flock.</p>
    ${p.mine.length ? `<h2>My tunes</h2><div class="songs">${p.mine.map((t, i) => `<button class="song got" data-mine="${i}"><span class="sb">${bird(AVATARS[(i + 1) % AVATARS.length])}</span><span class="st"><b>${esc(t.title)}</b><small>Caught by the magic ear</small></span></button>`).join('')}</div>` : ''}
    ${WORLDS.map((w, wi) => `<h2>${w.name} <small>${w.about}</small></h2><div class="songs">${SONGS.filter(s => s.world === wi).map(card).join('')}</div>`).join('')}</div>`);
  app.querySelector('.page').addEventListener('click', e => { const s = e.target.closest('[data-song]'), m = e.target.closest('[data-mine]'); if (s) playSong(songById(s.dataset.song), { from: 'songs' }); if (m) playSong({ ...p.mine[+m.dataset.mine], mine: true, world: 3 }, { from: 'songs' }); });
}
async function playSong(song, { from = 'songs' } = {}) {
  leave?.(); leave = null; const world = song.world ?? 3; app.className = 'v-stage'; const st = new Stage(app, { title: song.title, world, onExit: () => go(from) }); leave = () => st.destroy();
  let mode = store.songStars(song.id) || song.mine ? 'time' : 'step', hands = 'both', at = 0, tune = song, part = null; const two = !!(song.rh && song.lh);
  const COACH = { listen: 'Sit back and watch Pip. Listen to how the song goes.', step: 'No hurry. Pip waits on every note until you find it.', time: song.mine ? 'Play along with Pip, right on the beat.' : 'This is the real concert. Land every note together with Pip.' };
  const full = () => { tune = song; part = null; at = 0; st.show(song); };
  st.show(song); if (from === 'path' && !store.songStars(song.id)) mode = 'listen';
  st.onBar = i => { if (st.run) return; at = st.tune.barStarts[i]; const k = st.tune.moments.findIndex(m => m.t >= at - 1e-6); if (k >= 0) { st.place(k); st.word(`From bar ${i + 1}`, 'soft'); } };
  while (!st.dead) {
    st.coach(part ? 'Just this tricky bit. Get it comfy, then go back to the whole song.' : COACH[mode]);
    const v = await new Promise(r => { const paint = () => st.controls(`<button class="playbig" data-a="go" aria-label="Play">${icon.play}</button>
      <div class="seg" role="group" aria-label="How to play">${[['listen', 'Listen'], ['step', 'Step by step'], ['time', 'With the beat']].map(([k, t]) => `<button data-a="m:${k}" class="${mode === k ? 'on' : ''}" aria-pressed="${mode === k}">${t}</button>`).join('')}</div>
      ${mode === 'step' ? '' : st.speedButtons()}
      ${two ? `<div class="seg" role="group" aria-label="Hands">${[['L', 'Left'], ['both', 'Both'], ['R', 'Right']].map(([k, t]) => `<button data-a="h:${k}" class="${hands === k ? 'on' : ''}" aria-pressed="${hands === k}">${t}</button>`).join('')}</div>` : ''}
      <button class="btn" data-a="abc" aria-pressed="${st.letters}">Letters</button>${mode === 'time' ? `<button class="btn" data-a="tick" aria-pressed="${st.metronome}">${icon.tick}</button>` : ''}${part ? B('whole', 'Whole song', '', 'back') : ''}`,
      { go: () => r('go'), whole: () => { full(); r('x'); }, abc: () => { st.letters = !st.letters; st.paint(); paint(); }, tick: () => { st.metronome = !st.metronome; paint(); toast(st.metronome ? 'Tick on' : 'Tick off', 1200); }, ...Object.fromEntries(['listen', 'step', 'time'].map(k => ['m:' + k, () => { mode = k; r('x'); }])), ...Object.fromEntries(['L', 'both', 'R'].map(k => ['h:' + k, () => { hands = k; paint(); }])) }); paint(); });
    if (st.dead) return; if (v !== 'go') continue;
    st.controls(`<button class="playbig" data-a="pause" aria-label="Pause">${icon.pause}</button><span class="hintline">${mode === 'step' ? 'Pip is waiting for you' : `${{ slow: 'Slow', normal: 'Normal', fast: 'Fast' }[st.speed]} speed`}</span>`, { pause: () => st.run?.pause?.() });
    const r = await (mode === 'listen' ? st.listen({ from: at, hands }) : mode === 'step' ? st.step({ hands, from: at }) : st.time({ hands, from: at })); if (st.dead) return;
    if (!r.done) { at = r.paused ?? r.at ?? 0; const k = st.tune.moments.findIndex(m => m.t >= at - 1e-6); if (k >= 0) st.place(k); continue; }
    const whole = at === 0 && !part && hands === 'both'; at = 0;
    if (mode === 'listen') { if (!part && from === 'path') mode = 'step'; continue; }
    if (mode === 'step') { sound.chirp('tada'); const v = await sheet(`<div class="cardbird">${bird(PIP)}</div><h2>You found every note!</h2><p>${r.wrong ? `${r.wrong} little slip${r.wrong > 1 ? 's' : ''} along the way, all fixed.` : 'Not a single slip.'} Ready to play it with the beat?</p><div class="row"><button class="btn go" data-v="time">With the beat, slowly</button><button class="btn" data-v="again">Once more like this</button></div>`); if (v === 'time') { mode = 'time'; if (!store.songStars(song.id)) st.setSpeed('slow'); } st.clearMarks(); st.place(0); continue; }
    let isNew = false; if (whole && r.stars && !song.mine) isNew = store.finishSong(song.id, st.speed, r.stars);
    if (isNew) await newBird(song, r); 
    const faster = { slow: 'normal', normal: 'fast' }[st.speed], slower = { fast: 'normal', normal: 'slow' }[st.speed]; if (r.stars) sound.chirp('happy');
    const nxt = STOPS[STOPS.findIndex(s => s.song === song.id) + 1];
    const v2 = await sheet(`<div class="cardbird">${song.mine ? bird(PIP) : bird(songBird(song.id).look)}</div><h2>${r.stars === 3 ? 'Wonderful!' : r.stars === 2 ? 'Great concert!' : r.stars ? 'You played it!' : 'So close!'}</h2>${stars(r.stars)}<ul class="counts"><li class="c1"><b>${r.perfect + r.good}</b> on the beat</li><li class="c2"><b>${r.early}</b> early</li><li class="c2"><b>${r.late}</b> late</li><li class="c3"><b>${r.miss}</b> missed</li></ul><p>${advice(r)}${!r.stars && !part ? ' Reach one star to finish the song.' : ''}</p>
      <div class="row">${from === 'path' && whole && r.stars && nxt ? `<button class="btn go" data-v="next">Next stop</button>` : `<button class="btn go" data-v="again">Play again</button>`}${r.tricky ? `<button class="btn" data-v="tricky">Practise the tricky bit</button>` : ''}${!r.stars && slower ? `<button class="btn" data-v="s:${slower}">Slower</button>` : r.stars >= 2 && faster ? `<button class="btn" data-v="s:${faster}">Faster</button>` : ''}<button class="btn plain" data-v="stay">Look at my notes</button></div>`, { cls: 'res', dismiss: 'stay' });
    if (st.dead) return; if (v2 === 'next') { st.destroy(); leave = null; openStop(nxt); return; } if (v2.startsWith('s:')) { st.setSpeed(v2.slice(2)); st.clearMarks(); st.place(0); } if (v2 === 'again') { st.clearMarks(); st.place(0); }
    if (v2 === 'tricky') { const [a, z] = r.tricky, cut = s => s && s.split('|').slice(a, z + 1).join('|'); part = [a, z]; tune = { ...tune, rh: cut(tune.rh), lh: cut(tune.lh) }; st.show(tune); mode = 'step'; }
  }
}
async function newBird(song, r) {
  sound.chirp('tada'); const b = songBird(song.id);
  await sheet(`<div class="hatch">${birdhouse(true)}<span class="popout">${bird(b.look)}</span></div><h2>${esc(b.name)} joined your flock!</h2>${stars(r.stars)}<p>You finished ${esc(song.title)}. Visit your flock and tap ${esc(b.name)} to hear the song.</p><div class="row"><button class="btn go" data-v="ok">Hooray!</button></div>`, { cls: 'party' });
}

// ---------- the flock
function flock() {
  const got = SONGS.map((s, i) => [s, i]).filter(([s]) => store.songStars(s.id) > 0); const per = Math.max(4, Math.min(8, Math.floor((innerWidth - 60) / 130)));
  const rows = []; SONGS.forEach((s, i) => { const r = Math.floor(i / per); (rows[r] ||= []).push([s, i]); });
  frame('flock', `<div class="page flockpage"><h1>My flock</h1><p class="lead">${got.length ? `${got.length} of ${SONGS.length} birds have moved in. Tap one to hear its song.` : 'Nobody here yet. Finish a song with the beat and its bird moves in.'}</p><div class="perches">${rows.map(r => `<div class="perch">${r.map(([s, i]) => { const on = store.songStars(s.id) > 0, b = flockBird(i); return `<button class="fb ${on ? '' : 'egg'}" ${on ? '' : 'disabled'} data-bird="${i}" aria-label="${on ? `${b.name}, sings ${esc(s.title)}` : 'An egg. Finish ' + esc(s.title)}">${on ? bird(b.look) : '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 30c17 0 27 24 27 40S66 95 50 95 23 86 23 70s10-40 27-40z" fill="#fff" opacity=".75"/><path d="M36 62l8 7 8-8 8 8 7-6" fill="none" stroke="#9BC3D6" stroke-width="3" stroke-linecap="round"/></svg>'}<span>${on ? b.name : esc(s.title)}</span></button>`; }).join('')}</div>`).join('')}</div></div>`);
  let timers = []; leave = () => { timers.forEach(clearTimeout); sound.hush(); };
  app.querySelector('.perches').addEventListener('click', async e => { const b = e.target.closest('[data-bird]'); if (!b || b.disabled) return; await sound.wake(); await sound.loading; timers.forEach(clearTimeout); sound.hush(); app.querySelectorAll('.singing').forEach(x => x.classList.remove('singing')); const s = SONGS[+b.dataset.bird], t = build(s), spb = 60 / s.bpm, end = t.barStarts[Math.min(4, t.lens.length - 1)] || t.total; b.classList.add('singing'); const t0 = sound.now + .1; for (const m of t.moments) if (m.t < end) for (const ev of m.evs) for (const n of ev.notes) sound.piano(n.midi, t0 + m.t * spb, ev.sound * spb, ev.hand === 'L' ? .4 : .7); timers = [setTimeout(() => b.classList.remove('singing'), end * spb * 1000 + 200)]; });
}

// ---------- games
const met = () => { const d = doneSet(), n = notesUpTo(d); const base = n.length >= 3 ? n : ['C4', 'D4', 'E4']; return base; };
function games() {
  const p = store.p, G = [['flash', 'Quick read', 'How many notes can you read and play in one minute?', p.best.flash ? `Best: ${p.best.flash}` : '', 0], ['echo', 'Copy Pip', 'Pip sings a little tune. Play it back by ear. It grows each time.', p.best.echo ? `Longest: ${p.best.echo} notes` : '', 3], ['updown', 'Up or down', 'Two notes. Did the tune climb or fall? Just use your ears.', p.best.updown ? `Best run: ${p.best.updown}` : '', 2], ['fresh', 'Never-ending tunes', 'A new tune every time, made from the notes you know.', '', 4], ['free', 'Free play', 'Just you and the keys. Watch your notes land on the wires.', '', 1]];
  frame('games', `<div class="page"><h1>Games</h1><p class="lead">They all help you read, hear or remember music.</p><div class="games">${G.map(([k, t, d, b, a]) => `<button class="game g-${k}" data-game="${k}"><span class="gb">${bird(AVATARS[a + 1] || PIP)}</span><b>${t}</b><span>${d}</span>${b ? `<em>${b}</em>` : ''}</button>`).join('')}</div></div>`);
  app.querySelector('.games').addEventListener('click', e => { const b = e.target.closest('[data-game]'); if (b) GAMES[b.dataset.game](); });
}
const gameStage = (title, w = 1, back = 'games') => { leave?.(); leave = null; app.className = 'v-stage'; const st = new Stage(app, { title, world: w, onExit: () => go(back) }); leave = () => st.destroy(); return st; };
const treble = () => met().filter(n => pitch(n).midi >= 60);
const GAMES = {
  async flash() {
    const st = gameStage('Quick read'); const notes = met(); for (;;) {
      st.coach('Read the note, play the note, next note! One minute on the clock.'); st.show(oneNote('C4'), { big: true, span: [Math.min(...notes.map(n => pitch(n).midi)), Math.max(...notes.map(n => pitch(n).midi))] }); st.box.style.visibility = 'hidden'; await until(st, B('next', 'Start', 'go', 'play')); if (st.dead) return; await sound.wake(); st.box.style.visibility = '';
      let n = 0, prev = null; const end = Date.now() + 60000; let over = false; st.controls('<div class="timer"><i></i></div><b class="score">0</b>', {}); st.$('.timer i').style.animation = 'drain 60s linear forwards'; const to = setTimeout(() => { over = true; st.run?.pause(); }, 60000);
      while (!over && Date.now() < end) { let x; do x = pick(notes); while (x === prev && notes.length > 1); prev = x; st.show(oneNote(x), { big: true, noTime: true, quiz: true, hintAfter: 6000, span: [Math.min(...notes.map(q => pitch(q).midi)), Math.max(...notes.map(q => pitch(q).midi))] }); const r = await st.step(); if (st.dead) { clearTimeout(to); return; } if (r.done && !over) { n++; st.$('.score').textContent = n; } }
      const best = store.p.best.flash || 0, rec = n > best; if (rec) store.p.best.flash = n; store.save(); sound.chirp('tada'); const v = await sheet(`<div class="cardbird dance">${bird(PIP)}</div><h2>${n} notes!</h2><p>${rec ? 'That’s your best ever.' : `Your best is ${best}.`}</p><div class="row"><button class="btn go" data-v="again">Again</button><button class="btn" data-v="x">Back to games</button></div>`); if (st.dead) return; if (v === 'x') { st.destroy(); return go('games'); }
    }
  },
  async echo() {
    const st = gameStage('Copy Pip', 2); const all = treble().filter(n => !n.includes('#') && !n.includes('b')), notes = all.length >= 3 ? all.slice(0, 5) : ['C4', 'D4', 'E4']; st.coach('Listen, then play the same thing. Every round adds a note.'); let len = 2; st.show({ rh: 'Rw' }, { big: true, span: [60, 72] }); st.box.style.visibility = 'hidden'; await until(st, B('next', 'Start', 'go', 'play')); if (st.dead) return; st.box.style.visibility = ''; let slips = 0;
    while (len <= 8) { const r = await echoStep(st, notes, len, 1); if (st.dead) return; if (r === 100) { if (len > (store.p.best.echo || 0)) { store.p.best.echo = len; store.save(); } len++; st.coach(`Now ${len} notes!`); } else { slips++; st.coach(slips > 2 ? 'Last try at this one.' : 'Good fixing! Same length again.'); if (slips > 3) break; } }
    sound.chirp('tada'); const v = await sheet(`<div class="cardbird dance">${bird(PIP)}</div><h2>What good ears!</h2><p>You can copy ${store.p.best.echo || 2} notes by ear.</p><div class="row"><button class="btn go" data-v="again">Again</button><button class="btn" data-v="x">Back to games</button></div>`); st.destroy(); leave = null; v === 'again' ? GAMES.echo() : go('games');
  },
  async updown() {
    const st = gameStage('Up or down', 4); st.root.firstElementChild.classList.add('nokeys'); let run = 0, gap = 7; st.show({ rh: 'C4h C4h', bpm: 80 }, { big: true }); st.root.firstElementChild.classList.add('hush'); st.coach('Did the second note go up or down?'); await until(st, B('next', 'Start', 'go', 'play')); if (st.dead) return; await sound.wake(); await sound.loading;
    for (;;) { const a = 62 + (Math.random() * 10 | 0), up = Math.random() < .5, b = Math.max(57, Math.min(79, a + (up ? gap : -gap))), realUp = b > a; const n = m => nameOf(m); st.show({ rh: `${n(a)}h ${n(b)}h`, bpm: 80 }, { big: true }); const play = () => { sound.hush(); input.deaf(sound.now + 2.2); sound.piano(a, sound.now + .15, .7); sound.piano(b, sound.now + .95, 1); }; play();
      const v = await new Promise(r => st.controls(`<button class="btn huge" data-a="up">${icon.up} Up</button><button class="btn huge" data-a="down">${icon.down} Down</button>` + B('hear', 'Again', 'plain', 'listen'), { up: () => r(true), down: () => r(false), hear: play })); if (st.dead) return; st.root.firstElementChild.classList.remove('hush'); st.state.forEach((s, i) => { s.anyHit = 'hit'; st.paintMoment(i); });
      if (v === realUp) { run++; gap = Math.max(1, 7 - Math.floor(run / 3)); sound.chirp('happy'); st.word(`Yes! ${run} in a row`, 'yes'); if (run > (store.p.best.updown || 0)) { store.p.best.updown = run; store.save(); } } else { run = 0; gap = Math.min(9, gap + 2); st.word(`It went ${realUp ? 'up' : 'down'}. Listen again`, 'soft'); play(); await wait(1200); } await wait(1300); if (st.dead) return; st.root.firstElementChild.classList.add('hush'); }
  },
  async fresh() {
    const st = gameStage('Never-ending tunes', 3); const notes = treble().filter(n => !n.includes('#') && !n.includes('b')); const d = doneSet(); const rh = d.has('h1') ? ['qqqq', 'qqh', 'eeqqq', 'qeeh', 'hqq', 'qqeeq'] : undefined;
    for (;;) { const t = { ...freshTune(notes.length >= 3 ? notes : ['C4', 'D4', 'E4'], { bars: 4, rhythms: rh }), posR: null }; st.coach('Nobody has ever played this one. First step by step, then with the beat.'); st.show(t); await stepRun(st); if (st.dead) return; st.word('Now with the beat!', 'yes'); let again = true; while (again) { st.show(t); const r = await timedRun(st); if (st.dead) return; const v = await sheet(`<div class="cardbird">${bird(PIP)}</div><h2>${r.stars === 3 ? 'Wonderful!' : r.stars ? 'Nicely read!' : 'Good try!'}</h2>${stars(r.stars)}<p>${advice(r)}</p><div class="row"><button class="btn go" data-v="new">A new tune</button><button class="btn" data-v="again">This one again</button></div>`); if (st.dead) return; again = v === 'again'; } }
  },
  async free() {
    const st = gameStage('Free play', 1); st.coach('Play anything you like. I’ll write it on the wires.'); let list = []; const draw = () => { const s = list.slice(-12); const lo = s.filter(m => m < 57).length > s.length / 2; const t = { [lo ? 'lh' : 'rh']: s.map(m => nameOf(m) + 'q').join(' ') || 'Rw' }; const all = list.slice(-12); st.show(t, { big: true, labels: true, span: [Math.min(60, ...all), Math.max(72, ...all)] }); if (s.length) { st.place(s.length - 1, true); } st.onNote = on; }; const on = n => { if (n.midi < 36 || n.midi > 88) return; list.push(n.midi); draw(); st.kb.flash(n.midi, 'good'); }; draw(); st.controls(B('clear', 'Start over', '', 'again'), { clear: () => { list = []; draw(); } });
  },
};
const warmDone = () => store.p.warm === day();
async function warmup() {
  const st = gameStage('Today’s warm-up', 0, 'path'); const notes = met(), weak = store.weakest(notes.map(n => pitch(n).midi)).slice(0, 5).map(m => notes.find(n => pitch(n).midi === m)); const tr = treble().filter(n => !/[#b]/.test(n)); const d = doneSet();
  const beats = d.has('h1') ? ['q q e e q | e e q h', 'q e e q q | q. e h', 'e e e e q q | e e q e e q'] : d.has('m3') ? ['q q h | q Rq q Rq', 'h q Rq | q q q q', 'q Rq h | h q q'] : ['q q h | q q h', 'q q q q | h h', 'h q q | w'];
  const steps = [{ kind: 'find', notes: weak, count: 8, say: 'First, the notes that need a little love.' }, { kind: 'rhythm', say: 'Now wake up your hands. Clap or tap along.', tune: { bpm: 84, rh: pick(beats).replace(/([whqes]\.?)(?=\s|$)/g, 'B4$1').replace(/RB4/g, 'R') } }, { kind: 'tune', mode: 'step', fresh: { notes: tr.length >= 3 ? tr.slice(0, 8) : ['C4', 'D4', 'E4'] }, say: 'And a brand-new tune to finish.' }];
  for (let i = 0; i < 3; i++) { st.dots(i, 3); await runStep(st, steps[i], {}); if (st.dead) return; } store.p.warm = day(); store.save(); st.halt(); sound.chirp('tada'); await sheet(`<div class="cardbird dance">${bird(PIP)}</div><h2>All warmed up!</h2><p>Your fingers are ready. Shall we go on along the path?</p><div class="row"><button class="btn go" data-v="ok">To the path</button></div>`, { cls: 'party' }); st.destroy(); leave = null; go('path');
}

// ---------- magic ear
function ear() {
  let voice = false, click = false, easy = true, raw = null, notes = [], bpm = 90, sel = -1, shift = 0, title = '', rec = false, chunks = [], beat0 = null, offs = [], playing = null, saved = false;
  frame('ear', `<div class="page earpage"></div>`); const pg = app.querySelector('.page');
  leave = () => { stopAll(); }; const stopAll = () => { rec = false; input.recorder = null; offs.forEach(f => f()); offs = []; clearInterval(playing); playing = null; sound.hush(); input.stopMic(); };
  const start = () => {
    pg.innerHTML = `<h1>Magic ear</h1><p class="lead">Play or hum a melody and I’ll write down the notes, so you can learn to play it.</p>
      <div class="earbox"><div class="catch"><svg class="live" viewBox="0 0 600 150" preserveAspectRatio="none" aria-hidden="true">${[0, 1, 2, 3, 4].map(k => `<path d="M0 ${35 + k * 20}H600" stroke="#26315C" stroke-width="2.500"/>`).join('')}</svg><div class="flyers"></div><p class="livetext">One note at a time works best.</p></div>
      <div class="row"><div class="seg" role="group" aria-label="What should I listen to?"><button data-e="piano" class="${voice ? '' : 'on'}">${icon.keys} Piano</button><button data-e="voice" class="${voice ? 'on' : ''}">${icon.mic} Humming or singing</button></div><button class="btn" data-e="click" aria-pressed="${click}">${icon.tick} Tick along</button></div>
      <div class="row"><button class="btn go rec" data-e="rec">${icon.rec} Start listening</button><label class="btn plain filebtn">${icon.songs} Open a recording<input type="file" accept="audio/*,video/mp4,.m4a,.mp3,.wav" hidden></label></div></div>`;
    pg.querySelector('input[type=file]').addEventListener('change', openFile);
  };
  const record = async () => {
    if (!await input.startMic({ voice })) { toast(input.error === 'denied' ? 'The microphone is switched off for this app. A grown-up can turn it on in iPad Settings, under Apps, Safari, Microphone.' : 'No microphone found.'); return; }
    input.configure({ voice }); rec = true; chunks = []; const t0 = { v: null }; beat0 = null; const b = pg.querySelector('.rec'); b.innerHTML = `${icon.stop} Stop`; b.classList.add('on'); pg.querySelectorAll('.seg button,[data-e=click]').forEach(x => x.disabled = true); const live = pg.querySelector('.flyers'), txt = pg.querySelector('.livetext'); live.innerHTML = ''; txt.textContent = click ? 'Four ticks, then you…' : 'I’m listening…';
    let wait0 = sound.now + .1; if (click) { beat0 = sound.now + .5 + 4 * 60 / 88; let k = -4; playing = setInterval(() => { while (beat0 + k * 60 / 88 < sound.now + .3) { sound.tick(beat0 + k * 60 / 88, k % 4 === 0); k++; } }, 60); wait0 = beat0 - .25; input.deaf(wait0); }
    input.recorder = (x, t) => { if (t < wait0) return; if (t0.v === null) t0.v = t; chunks.push(x.slice ? x.slice() : x); if (chunks.length * x.length > 60 * sound.ctx.sampleRate) finish(); };
    let n = 0; offs.push(input.on(q => { if (!rec) return; const p = pitch(nameOf(q.midi)); const y = Math.max(-10, Math.min(130, 115 - (p.step - 30) * 10 + (p.midi < 55 ? -70 : 0))); const f = el(`<span class="flyer" style="top:${y / 1.5}%">${bird(AVATARS[p.step % 6])}</span>`); live.append(f); [...live.children].forEach((c, i, a) => { const k = a.length - 1 - i; c.style.left = 88 - k * 8 + '%'; if (k > 11) c.remove(); }); txt.textContent = `I heard ${label(p, store.p.style)}`; n++; }));
    rec = { t0 };
  };
  const finish = async () => {
    if (!rec) return; const t0 = rec.t0.v, rate = sound.ctx.sampleRate; const len = chunks.reduce((s, c) => s + c.length, 0), all = new Float32Array(len); let o = 0; for (const c of chunks) { all.set(c, o); o += c.length; } stopAll(); pg.querySelector('.livetext').textContent = 'Writing it down…'; await wait(60); digest(all, rate, beat0 !== null && t0 !== null ? { bpm: 88, start: beat0 - t0 + input.latency('mic') } : {});
  };
  const openFile = async e => { const f = e.target.files[0]; if (!f) return; await sound.wake(); const txt = pg.querySelector('.livetext'); txt.textContent = 'Listening to your recording…'; try { const b = await sound.ctx.decodeAudioData(await f.arrayBuffer()); const n = Math.min(b.length, 90 * b.sampleRate), m = new Float32Array(n); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) m[i] += d[i] / b.numberOfChannels; } await wait(60); if (b.duration > 90) toast('I listened to the first 90 seconds.'); title = f.name.replace(/\.[^.]+$/, '').slice(0, 30); digest(m, b.sampleRate, {}); } catch { txt.textContent = 'I can’t open that file. Try an MP3, M4A or WAV recording.'; } };
  const digest = (x, rate, o) => {
    const heard = hear(x, rate, { voice, tuning: voice ? 0 : store.p.mic?.tuning || 0 }); if (heard.length < 2) { start(); pg.querySelector('.livetext').textContent = heard.length ? 'I only caught one note. Try again, a bit closer to the iPad.' : 'I didn’t catch any notes. Try again, a bit closer to the iPad.'; return; }
    const s = snap(heard, o); raw = s.notes; bpm = s.bpm; shift = easyShift(raw); easy = voice || Math.abs(shift) >= 7 ? true : false; notes = raw.map(n => ({ ...n, midi: n.midi + (easy ? shift : 0) })); sel = -1; saved = false; edit();
  };
  const relay = () => { let t = notes[0]?.beat > 4 ? 0 : notes[0]?.beat || 0; notes.forEach((n, i) => { n.beat = t; t += n.dur + (n.gap || 0); }); };
  const tune = () => toTune(notes, { bpm, title: title || 'My tune' });
  const edit = () => {
    if (!notes.length) return start();
    pg.innerHTML = `<h1>Here’s your melody</h1><p class="lead">${notes.length} notes. Tap a note if I got it wrong, then fix it.</p><div class="editsheet"></div>
      <div class="row fix" ${sel < 0 ? 'inert' : ''}><button class="btn" data-e="up">${icon.up} Higher</button><button class="btn" data-e="down">${icon.down} Lower</button><button class="btn" data-e="long">${icon.longer} Longer</button><button class="btn" data-e="short">${icon.shorter} Shorter</button><button class="btn" data-e="del">${icon.bin} Remove</button></div>
      <div class="row"><button class="btn" data-e="easy" aria-pressed="${easy}">Move to easy keys</button><label class="range">Speed <input type="range" min="50" max="160" value="${bpm}" data-e="bpm"></label></div>
      <div class="row"><button class="btn" data-e="play">${icon.listen} Hear it</button><input class="tname" maxlength="30" value="${esc(title)}" placeholder="Name your tune" aria-label="Name your tune"><button class="btn go" data-e="save">Save and practise</button><button class="btn plain" data-e="new">Listen again</button></div>`;
    paint(); pg.querySelector('.tname').addEventListener('input', e => title = e.target.value); pg.querySelector('[type=range]').addEventListener('input', e => bpm = +e.target.value);
  };
  let map = []; const paint = () => { const b = build(tune()); const box = pg.querySelector('.editsheet'); const W = Math.min(1080, box.clientWidth - 24); const lay = drawStaff(b, { sp: W < 600 ? 11 : 14, width: W, labels: true, color: store.p.color, style: store.p.style, headroom: 3, tap: true }); box.innerHTML = lay.svg; map = b.moments.map(m => b.events.indexOf(m.evs[0])); if (sel >= 0) box.querySelector(`[data-e="${map[sel]}"]`)?.classList.add('sel'); pg.querySelector('.fix')?.toggleAttribute('inert', sel < 0); };
  const hearIt = async () => { await sound.wake(); await sound.loading; sound.hush(); const t0 = sound.now + .15; for (const n of notes) sound.piano(n.midi, t0 + (n.beat - notes[0].beat) * 60 / bpm, n.dur * 60 / bpm * .95, .75); };
  pg.addEventListener('click', async e => {
    const g = e.target.closest('.editsheet .note'); if (g) { sel = map.indexOf(+g.dataset.e); if (sel >= 0) sound.piano(notes[sel].midi, 0, .5); paint(); return; }
    const k = e.target.closest('[data-e]')?.dataset.e; if (!k || e.target.closest('[inert]')) return; const n = notes[sel];
    if (k === 'piano' || k === 'voice') { voice = k === 'voice'; start(); } else if (k === 'click') { click = !click; start(); } else if (k === 'rec') { rec ? finish() : record(); } else if (k === 'new') { title = ''; start(); } else if (k === 'play') hearIt();
    else if (k === 'up' || k === 'down') { n.midi = Math.max(36, Math.min(88, n.midi + (k === 'up' ? 1 : -1))); sound.piano(n.midi, 0, .5); paint(); }
    else if (k === 'long' || k === 'short') { const L = [.5, 1, 1.5, 2, 3, 4], i = L.findIndex(v => v >= n.dur); const d = L[Math.max(0, Math.min(5, (i < 0 ? 5 : i) + (k === 'long' ? 1 : -1)))] - n.dur; n.dur += d; notes.slice(sel + 1).forEach(q => q.beat += d); paint(); }
    else if (k === 'del') { const [q] = notes.splice(sel, 1); notes.slice(sel).forEach(z => z.beat -= q.dur); sel = Math.min(sel, notes.length - 1); notes.length ? paint() : start(); }
    else if (k === 'easy') { easy = !easy; notes.forEach(q => q.midi += easy ? shift : -shift); edit(); }
    else if (k === 'save') { const t = tune(); t.id = 'my' + Date.now().toString(36); store.p.mine.unshift(t); store.p.mine = store.p.mine.slice(0, 40); store.save(); sound.hush(); playSong({ ...t, mine: true, world: 3 }, { from: 'songs' }); }
  });
  start();
}

// ---------- microphone set-up
async function micSetup() {
  const p = store.p; const card = html => { document.querySelector('.veil')?.close?.('swap'); const r = sheet(html, { cls: 'setup' }); return r; };
  let v = await card(`<div class="cardbird">${bird(PIP)}</div><h2>Let me hear your piano</h2><p>Your iPad will ask to use the microphone. Tap Allow. Sound is only listened to here on the iPad. It is never saved or sent anywhere.</p><div class="row"><button class="btn go" data-v="ok">${icon.mic} OK, listen</button><button class="btn plain" data-v="x">Not now</button></div>`); if (v !== 'ok') { p.listen = 'touch'; store.save(); return; }
  p.mic = null; if (!await input.startMic()) { await card(`<h2>I can’t hear anything yet</h2><p>${input.error === 'denied' ? 'The microphone is switched off for this app. A grown-up can turn it on in iPad Settings, under Apps, Safari, Microphone, and then open this app again.' : 'This device has no microphone I can use.'} Until then, play on the screen keys.</p><div class="row"><button class="btn go" data-v="ok">OK</button></div>`); p.listen = 'touch'; store.save(); return; }
  const mic = { tuning: 0, boost: 1, latency: .05 }; const listenC = card(`<div class="cardbird">${bird(PIP)}</div><h2>Play middle C, three times</h2><p class="ms">It’s the white key just left of two black keys, nearest the middle.</p><div class="bigdots"><i></i><i></i><i></i></div><div class="meter"><i></i></div><div class="row"><button class="btn plain" data-v="skip">Skip</button></div>`); const veil = sheet.last;
  const got = []; let lv = 0; const loop = () => { if (!veil.isConnected) return; veil.querySelector('.meter i').style.transform = `scaleX(${input.level})`; requestAnimationFrame(loop); }; loop();
  const off = input.on(n => { if (n.src !== 'mic') return; const f = n.midi + n.cents / 100, d = f - 60; const ms = veil.querySelector('.ms'); if (Math.abs(d) < 1.4) { got.push([d, n.level]); veil.querySelectorAll('.bigdots i')[got.length - 1]?.classList.add('on'); ms.textContent = 'Yes, that’s it.'; if (got.length >= 3) setTimeout(() => veil.close('ok'), 500); } else if (Math.abs(Math.abs(d) - 12) < 1.4) ms.textContent = d > 0 ? 'That’s a C, but a higher one. Try the C to the left of it.' : 'That’s a C, but a lower one. Try the C to the right of it.'; else ms.textContent = `I heard ${label(pitch(nameOf(n.midi)))}. Look for the white key just left of two black keys.`; });
  v = await listenC; off(); if (got.length >= 3) { const c = got.map(g => g[0]).sort((a, b) => a - b)[got.length >> 1]; mic.tuning = Math.round(c * 100); lv = got.reduce((s, g) => s + g[1], 0) / got.length; mic.boost = lv < .02 ? Math.min(3, .02 / lv) : 1; }
  v = await card(`<div class="cardbird">${bird(PIP)}</div><h2>Now a quick timing check</h2><p>I’ll play eight beeps and listen for them. Turn the iPad’s sound up, take headphones off, and keep quiet as a mouse.</p><div class="row"><button class="btn go" data-v="ok">Start the beeps</button><button class="btn plain" data-v="x">Skip</button></div>`);
  let note = 'Everything is ready.'; if (v === 'ok') { const l = await timingCheck(); if (l !== null) { mic.latency = l; note = 'Timing is set. Everything is ready.'; } else note = 'I couldn’t hear the beeps, so I’ll use the usual iPad timing. You can run this again from the grown-ups page.'; }
  p.mic = mic; p.listen = 'mic'; store.save(); input.stopMic(); await card(`<div class="cardbird dance">${bird(PIP)}</div><h2>I can hear you!</h2><p>${note}</p>${Math.abs(mic.tuning) > 30 ? `<p>Your piano is tuned a bit ${mic.tuning > 0 ? 'high' : 'low'}. That’s fine, I’ve adjusted.</p>` : ''}<div class="row"><button class="btn go" data-v="ok">Let’s go</button></div>`);
}
async function timingCheck() { const t0 = sound.now + .4, at = Array.from({ length: 8 }, (_, i) => t0 + i * .42), hits = []; const was = store.p.mic; store.p.mic = { ...(was || {}), latency: 0 }; const off = input.onTap(t => { if (t.src === 'mic') hits.push(t.time); }); at.forEach(t => sound.pop(t)); await wait(4300); off(); store.p.mic = was; const d = at.map(a => hits.map(h => h - a).filter(x => x > -.02 && x < .32).sort((x, y) => x - y)[0]).filter(x => x !== undefined).sort((a, b) => a - b); if (d.length < 5) return null; const m = d[d.length >> 1]; return d.filter(x => Math.abs(x - m) < .025).length >= 5 ? Math.max(0, +m.toFixed(3)) : null; }

// ---------- grown-ups
async function gate() { const a = 6 + (Math.random() * 4 | 0), b = 6 + (Math.random() * 4 | 0), r = a * b, o = [r, r + a, r - b, r + 2].sort(() => Math.random() - .5); const v = await sheet(`<h2>Grown-ups only</h2><p>What is ${a} × ${b}?</p><div class="row">${o.map(x => `<button class="btn" data-v="${x}">${x}</button>`).join('')}</div>`, { dismiss: 'x' }); if (+v === r) go('grownups'); }
function grownups() {
  const p = store.p; const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); return [d, Math.round((p.days[day(d)] || 0) / 60)]; }), top = Math.max(15, ...days.map(d => d[1])); const wk = days.slice(7).reduce((s, d) => s + d[1], 0);
  const tricky = Object.entries(p.notes).filter(([, n]) => n[0] + n[1] >= 5 && n[1] / (n[0] + n[1]) > .12).sort((a, b) => b[1][1] / (b[1][0] + b[1][1]) - a[1][1] / (a[1][0] + a[1][1])).slice(0, 5); const seg = (k, opts) => `<div class="seg" role="group">${opts.map(([v, t]) => `<button data-set="${k}:${v}" class="${String(p[k] ?? '') === v ? 'on' : ''}" aria-pressed="${String(p[k] ?? '') === v}">${t}</button>`).join('')}</div>`;
  const done = doneSet().size; app.innerHTML = `<div class="page grown"><button class="round" data-g="back" aria-label="Back">${icon.back}</button><h1>For grown-ups</h1>
    <section><h2>${esc(p.name)}’s practice</h2><p>${wk} minutes in the last 7 days. ${done} of ${STOPS.length} stops finished on the path, ${SONGS.filter(s => store.songStars(s.id)).length} of ${SONGS.length} songs learned.</p><div class="bars" role="img" aria-label="Minutes per day for two weeks">${days.map(([d, m]) => `<span><b>${m || ''}</b><i style="height:${m / top * 100}%"></i><small>${'SMTWTFS'[d.getDay()]}</small></span>`).join('')}</div>
      <p>${tricky.length ? 'Notes that still need work: ' + tricky.map(([m, n]) => `<b>${nameOf(+m).replace('#', '♯')}</b> (${Math.round(100 * n[0] / (n[0] + n[1]))}% right)`).join(', ') + '. The daily warm-up practises these first.' : 'No trouble spots so far.'}</p></section>
    <section><h2>Listening</h2><div class="set"><span>Play on</span>${seg('listen', [['mic', 'Real piano'], ['touch', 'Screen keys']])}</div><div class="set"><span>Microphone<small>${p.mic ? `Set up. Piano tuning ${p.mic.tuning > 0 ? '+' : ''}${p.mic.tuning} cents, sound delay ${Math.round(p.mic.latency * 1000)} ms` : 'Not set up yet'}</small></span><button class="btn" data-g="mic">${p.mic ? 'Set up again' : 'Set up'}</button></div><div class="set"><span>Timing<small>How close to the beat counts as on time</small></span>${seg('exact', [['', 'Gentle'], ['1', 'Exact']])}</div></section>
    <section><h2>Reading help</h2><div class="set"><span>Help level<small>Automatic fades colours, finger numbers and key names as worlds go by</small></span>${seg('help', [['auto', 'Automatic'], ['always', 'Always on'], ['never', 'Off']])}</div><div class="set"><span>Note names</span>${seg('style', [['abc', 'C D E'], ['solfa', 'Do Re Mi']])}</div><div class="set"><span>Coloured notes</span>${seg('color', [['true', 'On'], ['false', 'Off']])}</div><div class="set"><span>Path<small>Open every stop, for players who already know some</small></span>${seg('unlockAll', [['false', 'One at a time'], ['true', 'All open']])}</div></section>
    <section><h2>Progress file</h2><p>Progress is kept only on this iPad. Save a copy now and then, or use it to move to another device.</p><div class="row left"><button class="btn" data-g="export">Save a copy</button><label class="btn">Load a copy<input type="file" accept=".json,application/json" hidden></label><button class="btn plain" data-g="remove">Remove ${esc(p.name)}</button></div></section>
    <section class="fine"><h2>About</h2><p>Piano sound: Salamander Grand Piano by Alexander Holm, CC BY 3.0, shortened for this app. Music symbols: Bravura by Steinberg. Lettering: Grandstander by Tyler Finck and Andika by SIL. All three fonts use the SIL Open Font License. Every melody is traditional or in the public domain, in simple arrangements made for this app.</p></section></div>`;
  app.querySelector('input[type=file]').addEventListener('change', async e => { try { store.import(await e.target.files[0].text()); toast('Progress loaded.', 2500); store.p ? grownups() : go('welcome'); } catch { toast('That isn’t a Pip’s Piano progress file.'); } });
  app.querySelector('.grown').onclick = async e => { const s = e.target.closest('[data-set]'), g = e.target.closest('[data-g]')?.dataset.g; if (s) { const [k, v] = s.dataset.set.split(':'); p[k] = v === 'true' ? true : v === 'false' ? false : v; store.save(); grownups(); return; }
    if (g === 'back') go('path'); if (g === 'mic') { await micSetup(); grownups(); } if (g === 'export') { const f = new File([store.export()], `pips-piano-${day()}.json`, { type: 'application/json' }); if (navigator.canShare?.({ files: [f] })) navigator.share({ files: [f] }).catch(() => { }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); } }
    if (g === 'remove') { const v = await sheet(`<h2>Remove ${esc(p.name)}?</h2><p>All stars, birds and tunes for ${esc(p.name)} will be deleted from this iPad. This can’t be undone.</p><div class="row"><button class="btn danger" data-v="yes">Remove</button><button class="btn" data-v="no">Keep</button></div>`, { dismiss: 'no' }); if (v === 'yes') { store.remove(p.id); if (store.players[0]) { store.use(store.players[0].id); go('path'); } else go('welcome'); } } };
}

// ---------- start
document.addEventListener('visibilitychange', () => { if (document.hidden) { sound.hush(); if (!view) return; } else sound.ctx?.state !== 'running' && sound.ctx?.resume?.().catch(() => { }); });
addEventListener('pointerdown', () => { if (sound.ctx && sound.ctx.state !== 'running') sound.wake(); }, { passive: true });
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
input.initMidi();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
go(store.p ? 'path' : 'welcome');
const iPad = /iPad|iPhone/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (iPad && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches) setTimeout(() => toast('Tip: tap Share, then Add to Home Screen, and Pip gets his own icon.', 9000), 1500);
window.__pip = { store, sound, input, STOPS, go, openStop, playSong, songById };
