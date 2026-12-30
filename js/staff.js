// Draws sheet music as SVG and remembers where every moment of the tune sits on the page.
import { G } from './glyphs.js';
import { keyMap, KEYS, label } from './music.js';
export const NOTE_COLORS = { C: '#DB2F3A', D: '#E27414', E: '#B98A00', F: '#2F8F45', G: '#147FA6', A: '#5A54C4', B: '#B23A97' };
const INK = '#26315C';
const SHARP_POS = { T: [38, 35, 39, 36, 33, 37, 34], B: [24, 21, 25, 22, 19, 23, 20] }, FLAT_POS = { T: [34, 37, 33, 36, 32, 35, 31], B: [20, 23, 19, 22, 18, 21, 17] };

export function drawStaff(b, o) {
  const sp = o.sp, W = o.width, U = sp / 250;
  const { color = false, labels = false, fingers = false, rhythm = false, style = 'abc', headroom = 5.2 } = o;
  const hands = rhythm ? ['R'] : b.twoHands ? ['R', 'L'] : [b.lh && !b.rh ? 'L' : 'R'];
  const clefOf = h => h === 'L' ? 'B' : 'T';
  const g = (name, x, y, fill = INK, s = 1, extra = '') => `<path d="${G[name][0]}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(U * s).toFixed(4)} ${(-U * s).toFixed(4)})" fill="${fill}" ${extra}/>`;
  // ---- vertical room
  const ext = h => { let hi = clefOf(h) === 'T' ? 38 : 26, lo = hi - 8; for (const e of b.events) if (e.hand === h) for (const p of e.notes) { hi = Math.max(hi, p.step); lo = Math.min(lo, p.step); } return [hi, lo]; };
  const topStep = h => clefOf(h) === 'T' ? 38 : 26;
  const above = h => rhythm ? 3 : Math.max(0, (ext(h)[0] - topStep(h)) / 2) , below = h => rhythm ? 0.6 : Math.max(0, (topStep(h) - 8 - ext(h)[1]) / 2);
  let y = headroom * sp + above(hands[0]) * sp; const tops = {}; tops[hands[0]] = y;
  if (hands[1]) { y += 4 * sp + (below('R') + above('L')) * sp + 4.6 * sp; tops[hands[1]] = y; }
  const sysH = y + 4 * sp + below(hands[hands.length - 1]) * sp + (fingers || labels === 'under' ? 3.2 : 2) * sp;
  const yOf = (step, h) => rhythm ? tops[h] + 2 * sp : tops[h] + (topStep(h) - step) * sp / 2;
  // ---- horizontal room
  const nk = Math.abs(KEYS[b.key] || 0), left = rhythm ? sp * 1.2 : sp * (3.6 + nk * 1.05) + (hands[1] ? sp * .8 : 0), timeW = rhythm || o.noTime ? 0 : sp * 2.4;
  const bars = b.barStarts.map((t0, i) => {
    const t1 = t0 + b.lens[i], ts = [...new Set(b.events.filter(e => e.bar === i && hands.includes(e.hand)).map(e => e.start))].sort((a, c) => a - c);
    const slices = ts.map((t, k) => { const d = (ts[k + 1] ?? t1) - t; const acc = b.events.some(e => e.start === t && e.notes.some(p => p.acc && !keyMap(b.key)[p.letter])); return { t, acc: acc ? sp * .95 : 0, w: sp * (1.5 + 2.35 * Math.sqrt(d) + (acc ? .95 : 0)) }; });
    return { i, slices, w: slices.reduce((s, x) => s + x.w, 0) + sp * 1.5 };
  });
  const systems = []; let cur = null;
  for (const bar of bars) {
    const room = W - left - (systems.length <= 1 ? timeW : 0) - sp;
    if (!cur || cur.w + bar.w > room && cur.bars.length || (o.perLine && cur.bars.length >= o.perLine)) { cur = { bars: [], w: 0 }; systems.push(cur); }
    cur.bars.push(bar); cur.w += bar.w;
  }
  // don't leave one lonely bar on the last line
  const L = systems.length; if (L > 1 && systems[L - 1].bars.length === 1 && systems[L - 2].bars.length > 2) { const m = systems[L - 2].bars.pop(); systems[L - 2].w -= m.w; systems[L - 1].bars.unshift(m); systems[L - 1].w += m.w; }
  let usedW = 0; const out = [], xAt = new Map(), barBoxes = []; const headW = 1.18 * sp;
  const pos = new Map(); // event -> {x, sys}
  systems.forEach((sys, si) => {
    const y0 = si * sysH, x0 = left + (si === 0 ? timeW : 0), room = W - x0 - sp * .6; const stretch = Math.min(room / sys.w, si === L - 1 && L > 1 ? 1.35 : rhythm ? 2 : 1.75);
    const right = x0 + sys.w * stretch; usedW = Math.max(usedW, right + sp * .4);
    let s = '';
    for (const h of hands) {
      if (rhythm) s += `<path d="M${sp * .3} ${y0 + tops[h] + 2 * sp}H${right}" stroke="${INK}" stroke-width="${sp * .13}"/>`;
      else for (let k = 0; k < 5; k++) s += `<path d="M${sp * .3 + (hands[1] ? sp * .8 : 0)} ${y0 + tops[h] + k * sp}H${right}" stroke="${INK}" stroke-width="${Math.max(1, sp * .11).toFixed(2)}" opacity=".75"/>`;
      if (!rhythm) {
        const cx = sp * .7 + (hands[1] ? sp * .8 : 0);
        s += clefOf(h) === 'T' ? g('gClef', cx, y0 + tops[h] + 3 * sp) : g('fClef', cx, y0 + tops[h] + sp);
        const n = KEYS[b.key] || 0; for (let k = 0; k < Math.abs(n); k++) { const st = (n > 0 ? SHARP_POS : FLAT_POS)[clefOf(h)][k]; s += g(n > 0 ? 'sharp' : 'flat', sp * (3.5 + k * 1.05) + (hands[1] ? sp * .8 : 0), y0 + yOf(st, h)); }
        if (si === 0 && !o.noTime) { const tx = left + sp * .35; s += digits(b.time[0], tx, y0 + tops[h] + sp) + digits(b.time[1], tx, y0 + tops[h] + 3 * sp); }
      }
    }
    const yT = rhythm ? tops.R + sp : tops[hands[0]], yB = rhythm ? tops.R + 3 * sp : tops[hands[hands.length - 1]] + 4 * sp;
    if (hands[1]) s += `<path d="M${sp * 1.1} ${y0 + yT}V${y0 + yB}" stroke="${INK}" stroke-width="${sp * .16}"/>` + `<path d="${G.brace[0]}" fill="${INK}" transform="translate(${sp * .15} ${y0 + yB}) scale(${sp * .008} ${-(yB - yT) / 997})"/>`;
    let x = x0;
    for (const bar of sys.bars) {
      const bx = x; x += sp * .55 * stretch;
      for (const sl of bar.slices) { sl.x = x + sl.acc; xAt.set(sl.t, { x: sl.x + headW / 2, sys: si, y0 }); x += sl.w * stretch; }
      x = bx + bar.w * stretch; const end = bar.i === bars.length - 1;
      s += `<path d="M${x - (end ? sp * .75 : 0)} ${y0 + yT}V${y0 + yB}" stroke="${INK}" stroke-width="${sp * .14}"/>` + (end ? `<path d="M${x - sp * .22} ${y0 + yT}V${y0 + yB}" stroke="${INK}" stroke-width="${sp * .45}"/>` : '');
      barBoxes.push({ i: bar.i, x: bx, w: x - bx, y: y0 + yT, h: yB - yT });
      for (const h of hands) s += drawBar(bar, h, y0);
    }
    out.push(s);
  });
  function digits(n, x, yy) { return String(n).split('').map((c, k) => g('t' + c, x + k * sp * 1.6, yy)).join(''); }
  function drawBar(bar, h, y0) {
    const evs = b.events.filter(e => e.bar === bar.i && e.hand === h); const km = keyMap(b.key), acc = {}; let s = '';
    const mid = topStep(h) - 4, beat = b.pulse;
    const xOf = e => bar.slices.find(q => q.t === e.start).x;
    // beams
    const groups = []; let run = [];
    const t0 = b.barStarts[bar.i], shift = bar.i === 0 && b.pickup ? b.barLen - b.pickup : 0;
    const flush = () => { if (run.length > 1) groups.push(run); run = []; };
    let lastBeat = -1;
    for (const e of evs) { const bt = Math.floor((e.start - t0 + shift) / beat + 1e-6); if (e.rest || e.dur >= 1 || (bt !== lastBeat && run.length)) flush(); if (!e.rest && e.dur < 1) run.push(e); lastBeat = bt; } flush();
    const inBeam = new Map(); for (const gr of groups) { const st = gr.flatMap(e => e.notes.map(p => p.step)); const up = rhythm || Math.max(...st) - mid <= mid - Math.min(...st); for (const e of gr) inBeam.set(e, { gr, up }); }
    const stemEnd = new Map();
    for (const { gr, up } of new Set([...inBeam.values()].map(v => v))) { if (stemEnd.has(gr[0])) continue;
      const pt = gr.map(e => ({ e, x: xOf(e) + (up ? headW - sp * .06 : sp * .06), y: yOf(up ? Math.max(...e.notes.map(p => p.step)) : Math.min(...e.notes.map(p => p.step)), h) }));
      const a = pt[0], z = pt[pt.length - 1]; let slope = Math.max(-.22, Math.min(.22, (z.y - a.y) / (z.x - a.x) * .6)); const dir = up ? -1 : 1;
      let c = up ? Infinity : -Infinity; for (const p of pt) { const v = p.y + dir * 3.1 * sp - slope * p.x; c = up ? Math.min(c, v) : Math.max(c, v); }
      for (const p of pt) stemEnd.set(p.e, slope * p.x + c);
      const beam = (x1, x2, off) => `<path d="M${x1} ${y0 + slope * x1 + c + off}L${x2} ${y0 + slope * x2 + c + off}v${sp * .5 * -dir}L${x1} ${y0 + slope * x1 + c + off + sp * .5 * -dir}z" fill="${INK}"/>`;
      s += beam(a.x - sp * .06, z.x + sp * .06, 0);
      pt.forEach((p, k) => { if (p.e.base !== 's') return; const nx = pt[k + 1]; const off = -dir * sp * .78; if (nx && nx.e.base === 's') s += beam(p.x - sp * .06, nx.x + sp * .06, off); else if (!(k && pt[k - 1].e.base === 's')) s += k ? beam(p.x - sp * 1.1, p.x, off) : beam(p.x, p.x + sp * 1.1, off); });
    }
    for (const e of evs) {
      const x = xOf(e);
      if (e.rest) {
        const full = Math.abs(e.dur - b.lens[bar.i]) < 1e-6, cx = full ? (bar.slices[0].x + bar.slices[bar.slices.length - 1].x) / 2 : x; const top = y0 + tops[h];
        s += e.base === 'w' ? g('rw', full && bar.slices.length > 1 ? cx : x + sp * .6, top + sp) : e.base === 'h' ? g('rh', x, top + 2 * sp) : g({ q: 'rq', e: 're', s: 'rs' }[e.base], x, top + 2 * sp);
        if (e.dot) s += `<circle cx="${x + sp * 1.55}" cy="${top + 1.5 * sp}" r="${sp * .2}" fill="${INK}"/>`; continue;
      }
      const steps = e.notes.map(p => p.step), hi = Math.max(...steps), lo = Math.min(...steps); const bm = inBeam.get(e), up = bm ? bm.up : rhythm || hi - mid <= mid - lo && !(hi === mid && lo === mid);
      let t = ''; const head = e.base === 'w' ? 'whole' : e.base === 'h' ? 'half' : 'black', hw = G[head][1][2] * U;
      // ledger lines
      if (!rhythm) { for (let st = topStep(h) + 2; st <= hi; st += 2) t += `<path d="M${x - sp * .4} ${y0 + yOf(st, h)}h${hw + sp * .8}" stroke="${INK}" stroke-width="${sp * .14}"/>`; for (let st = topStep(h) - 10; st >= lo; st -= 2) t += `<path d="M${x - sp * .4} ${y0 + yOf(st, h)}h${hw + sp * .8}" stroke="${INK}" stroke-width="${sp * .14}"/>`; }
      if (e.base !== 'w') {
        const sx = x + (up ? headW - sp * .06 : sp * .06), y1 = y0 + yOf(up ? lo : hi, h), far = up ? hi : lo; let y2 = bm ? y0 + stemEnd.get(e) : y0 + yOf(far, h) + (up ? -3.5 : 3.5) * sp;
        t += `<path class="stem" d="M${sx} ${y1 + (up ? -sp * .15 : sp * .15)}V${y2}" stroke="${INK}" stroke-width="${sp * .13}"/>`;
        if (!bm && e.base !== 'h' && e.base !== 'q') t += g((e.base === 'e' ? 'f8' : 'f16') + (up ? 'u' : 'd'), sx - sp * .065, y2);
      }
      e.notes.slice().sort((p, q) => p.step - q.step).forEach((p, k, arr) => {
        const ny = y0 + yOf(p.step, h), col = color ? NOTE_COLORS[p.letter] : INK; const off = k && p.step - arr[k - 1].step === 1 ? hw * .95 : 0;
        const want = p.acc, now = acc[p.step] ?? km[p.letter] ?? 0;
        if (!rhythm && want !== now) { acc[p.step] = want; t += g(want > 0 ? 'sharp' : want < 0 ? 'flat' : 'natural', x - sp * 1.2, ny); }
        t += `<g class="head" data-midi="${p.midi}" style="transform-origin:${x + hw / 2}px ${ny}px">${head !== 'black' ? `<ellipse cx="${x + hw / 2}" cy="${ny}" rx="${hw * .42}" ry="${sp * .42}" fill="#fff"/>` : ''}${g(head, x + off, ny, col, 1, 'class="hg"')}` +
          (labels && !rhythm ? `<text x="${x + off + hw / 2}" y="${ny + sp * .3}" text-anchor="middle" font-size="${sp * (style === 'solfa' ? .62 : .86)}" font-weight="800" font-family="Grandstander" fill="${head === 'black' ? '#fff' : col}" ${head === 'black' ? '' : `stroke="#fff" stroke-width="${sp * .2}" paint-order="stroke"`}>${label(p, style)}</text>` : '') + '</g>';
        if (e.dot) t += `<circle cx="${x + off + hw + sp * .45}" cy="${ny - (((p.step - topStep(h)) % 2) === 0 && !rhythm ? sp * .5 : 0)}" r="${sp * .2}" fill="${INK}"/>`;
      });
      if (fingers && e.finger) { const fy = y0 + tops[h] + 4 * sp + below(h) * sp + 2.1 * sp; t += `<text x="${x + hw / 2}" y="${fy}" text-anchor="middle" font-size="${sp * 1.15}" font-family="Grandstander" font-weight="600" fill="#5C678F">${e.finger}</text>`; }
      const topY = Math.min(y0 + yOf(hi, h) - sp * .6, e.base !== 'w' && up ? (bm ? y0 + stemEnd.get(e) : y0 + yOf(hi, h) - 3.5 * sp) : Infinity);
      pos.set(e, { x: x + hw / 2, y: y0 + yOf(hi, h), topY, h, up, lowY: y0 + yOf(lo, h) });
      if (o.tap) t += `<rect x="${x - sp * .9}" y="${y0 + tops[h] - 2.5 * sp}" width="${headW + sp * 1.8}" height="${9 * sp}" fill="transparent"/>`;
      s += `<g class="note" data-e="${b.events.indexOf(e)}">${t}</g>`;
    }
    return s;
  }
  let ties = '';
  for (const e of b.events) if (e.tie && !e.rest) { const k = b.events.filter(q => q.hand === e.hand), n = k[k.indexOf(e) + 1]; const p = pos.get(e), q = pos.get(n); if (!p || !q) continue; const d = p.up ? 1 : -1, yy = (p.up ? p.lowY : p.y) + d * sp * .8; if (q.x > p.x) ties += `<path d="M${p.x + sp * .3} ${yy}Q${(p.x + q.x) / 2} ${yy + d * sp * 1.1} ${q.x - sp * .3} ${yy}" fill="none" stroke="${INK}" stroke-width="${sp * .16}"/>`; }
  const height = systems.length * sysH;
  const svg = `<svg class="sheet" width="${usedW}" height="${height}" viewBox="0 0 ${usedW} ${height}" role="img" aria-label="Sheet music"><g class="barhits">${barBoxes.map(q => `<rect data-bar="${q.i}" x="${q.x}" y="${q.y - sp}" width="${q.w}" height="${q.h + 2 * sp}" rx="${sp * .6}" fill="transparent"/>`).join('')}</g>${out.join('')}${ties}<g class="marks"></g></svg>`;
  // where Pip lands for each moment: on the top wire, or on top of anything taller
  const moments = b.moments.map(m => { const a = xAt.get(m.t); const top = Math.min(a.y0 + (rhythm ? tops.R + 2 * sp : tops[hands[0]]) - sp * .15, ...m.evs.map(e => pos.get(e)?.topY ?? Infinity)); return { x: a.x, y: top, sys: a.sys, y0: a.y0 }; });
  return { svg, height, usedW, sysH, moments, pos, xAt, barBoxes, systems: systems.length, sp };
}
