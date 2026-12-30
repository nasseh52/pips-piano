// All drawings: the birds, the scenery and the icons.
const hsl = (h, s, l) => `hsl(${h} ${s}% ${l}%)`;
export const PIP = { h: 47, s: 98, l: 60, belly: '#FFF6D6', crest: 'tuft', beak: '#F2762E' };

// One bird, 100 x 100, standing on y = 94. look: {h,s,l,belly,crest,mark,beak}
export function bird(look = PIP, { cls = '', title = '' } = {}) {
  const { h, s, l, belly = hsl(h, 60, 92), crest = 'none', mark = 'none', beak = '#F2932E' } = look;
  const c = hsl(h, s, l), d = hsl(h, Math.min(s, 80), Math.max(18, l - 18)), dd = hsl(h, Math.min(s, 70), Math.max(12, l - 32));
  const crests = {
    none: '', tuft: `<path d="M52 21c-3-8 1-14 6-16-1 5 0 7 2 9 1-5 5-8 10-8-4 4-5 8-5 14z" fill="${d}"/>`,
    spike: `<path d="M44 24 36 6l12 9 2-13 9 13 9-8-3 18z" fill="${d}"/>`,
    curl: `<path d="M57 21c-2-10 6-18 13-14 6 4 2 12-4 9" fill="none" stroke="${d}" stroke-width="4.5" stroke-linecap="round"/>`,
    cap: `<path d="M39 34c2-12 11-18 22-18s19 6 21 17c-12-6-30-6-43 1z" fill="${dd}"/>`,
    comb: `<path d="M47 21c-4-6 2-11 6-7 1-6 8-6 9 0 5-4 10 1 7 7z" fill="#E5484D"/>`,
    fan: `<path d="M50 22 41 7M57 19 54 3M65 19l3-15M72 22l9-12" stroke="${d}" stroke-width="4" stroke-linecap="round"/><g fill="${dd}"><circle cx="41" cy="7" r="4"/><circle cx="54" cy="4" r="4"/><circle cx="68" cy="4" r="4"/><circle cx="81" cy="10" r="4"/></g>`,
  };
  const marks = {
    none: '', spots: `<g fill="${dd}" opacity=".55"><circle cx="49" cy="66" r="2.6"/><circle cx="58" cy="72" r="2.6"/><circle cx="66" cy="65" r="2.6"/><circle cx="53" cy="79" r="2.6"/><circle cx="65" cy="79" r="2.6"/></g>`,
    band: `<path d="M41 55c12 7 32 7 43-1l-1 8c-12 6-29 6-41 0z" fill="${dd}" opacity=".75"/>`,
    mask: `<path d="M48 36c4-8 30-9 34-1 2 6-6 11-17 11s-19-4-17-10z" fill="${dd}" opacity=".85"/>`,
    bib: `<path d="M53 52c8 4 19 4 26-1 1 11-4 18-13 18S53 62 53 52z" fill="#E5533D"/>`,
  };
  return `<svg class="bird ${cls}" viewBox="0 0 100 100" ${title ? `role="img" aria-label="${title}"` : 'aria-hidden="true"'}>
<g class="b-all"><path class="b-tail" d="M27 64C15 62 6 54 3 44c9 3 14 4 19 4-6-5-8-9-9-14 9 6 17 11 25 16z" fill="${d}"/>
<path d="M50 88v7M63 88v7M45 95h11M58 95h11" stroke="${beak}" stroke-width="3.4" stroke-linecap="round" fill="none"/>
${crests[crest] || ''}
<path d="M62 16c17 0 27 11 27 27 0 5-1 8-1 13 0 21-13 34-34 34-20 0-34-12-34-28 0-10 7-15 14-21 5-13 12-25 28-25z" fill="${c}"/>
<path d="M85 55c1 19-10 32-28 32-12 0-18-7-17-17 1-11 12-15 22-14 9 1 17 2 23-1z" fill="${belly}"/>
${marks[mark] || ''}
<path class="b-wing" d="M22 58c9-7 25-6 32 4 4 7-2 17-13 18-13 1-21-9-19-22z" fill="${d}"/><path d="M31 66c5 1 10 3 14 7M29 72c4 1 7 3 10 5" stroke="${dd}" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".55"/>
<path class="b-jaw" d="M85 45c4 1 8 1 11 0-1 6-7 8-12 5z" fill="${beak}" style="filter:brightness(.82)"/>
<path d="M84 34c8 1 13 5 15 10-5 3-11 4-17 3-1-5-1-9 2-13z" fill="${beak}"/>
<g class="b-eye"><circle cx="69" cy="37" r="8" fill="#fff"/><circle cx="71" cy="37.5" r="5" fill="#1D2547"/><circle cx="73" cy="35.4" r="1.8" fill="#fff"/></g>
<ellipse cx="66" cy="49" rx="5" ry="3" fill="#F2545B" opacity=".3"/></g></svg>`;
}

const CR = ['none', 'tuft', 'spike', 'curl', 'cap', 'fan', 'comb'], MK = ['none', 'spots', 'band', 'mask', 'bib'];
const NAMES = ['Crumb', 'Lune', 'Woolly', 'Rhody', 'Dipper', 'Ludwig', 'Jingle', 'Biscuit', 'Auntie', 'Relay', 'Twink', 'Marcher', 'Knickknack', 'Jacques', 'Bridget', 'Antonín', 'Banjo', 'Paddle', 'Feather', 'Farmer', 'Aura', 'Candle', 'Gracie', 'Holly', 'Trumpet', 'Fleece', 'Schiller', 'Diamond', 'Satchmo', 'Stille', 'Dozy', 'Whirl', 'Troll', 'Pachel', 'Odette', 'Willow', 'Petzold', 'Elise', 'Johann'];
const HUES = [18, 205, 330, 95, 190, 262, 355, 28, 285, 160, 222, 40, 130, 210, 12, 300, 82, 178, 48, 108, 270, 340, 200, 150, 35, 315, 245, 192, 24, 218, 280, 350, 140, 60, 0, 100, 232, 300, 255];
export const flockBird = i => ({ name: NAMES[i % NAMES.length], look: { h: HUES[i % HUES.length], s: 62 + (i * 7) % 26, l: i === 34 ? 94 : 50 + (i * 11) % 18, crest: CR[(i * 3 + 1) % CR.length], mark: MK[(i * 2) % MK.length], beak: i % 3 ? '#F2932E' : '#E8622C' } });
export const AVATARS = [PIP, { h: 350, s: 82, l: 64, crest: 'curl', beak: '#F2932E' }, { h: 200, s: 78, l: 56, crest: 'spike', beak: '#F2932E' }, { h: 268, s: 58, l: 64, crest: 'fan', beak: '#F2932E' }, { h: 150, s: 52, l: 48, crest: 'tuft', mark: 'spots', beak: '#F2932E' }, { h: 22, s: 88, l: 60, crest: 'comb', beak: '#E8622C' }];

// ---- scenery. Each world is W wide and 1000 tall; the wires are drawn on top by the path screen.
export const WORLDS = [
  { name: 'The garden', about: 'Your first three notes', sky: ['#FFE3B8', '#BFE8EE'], hill: ['#A9D8A0', '#6FBF73', '#3E9B62'] },
  { name: 'The meadow', about: 'A whole hand of notes', sky: ['#BFE8EE', '#A5DDF2'], hill: ['#B9DE8C', '#8CCB62', '#58A84C'] },
  { name: 'The river', about: 'Now the left hand', sky: ['#A5DDF2', '#B6E3EA'], hill: ['#9AD0B4', '#62B8A0', '#3D9FB8'] },
  { name: 'The town', about: 'Up to high C', sky: ['#B6E3EA', '#FFE0C2'], hill: ['#F3B98F', '#DE8D6A', '#B9606A'] },
  { name: 'The harbour', about: 'Quick notes and dots', sky: ['#FFE0C2', '#FFC9A8'], hill: ['#8CC4CF', '#4E9DB5', '#2C7899'] },
  { name: 'The mountain', about: 'Sharps and flats', sky: ['#FFC9A8', '#E3A6BE'], hill: ['#B79CC9', '#8B76B5', '#5F5799'] },
  { name: 'The forest', about: 'Both hands together', sky: ['#E3A6BE', '#7C78B8'], hill: ['#6C80A8', '#466A8C', '#2B5069'] },
  { name: 'The night sky', about: 'The great classics', sky: ['#7C78B8', '#232C63'], hill: ['#3D4585', '#2B3270', '#1C2354'] },
];
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const tree = (x, y, s, a, b) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-5 0h10V-40H-5z" fill="${b}"/><path d="M0-120c26 0 40 20 36 42-2 22-18 40-36 40s-34-18-36-40c-4-22 10-42 36-42z" fill="${a}"/></g>`;
const pine = (x, y, s, a) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-150 26-100H14L36-55H20L46 0H-46L-20-55H-36L-14-100H-26z" fill="${a}"/>`;
export function scenery(i, W) {
  const w = WORLDS[i], r = rng(i * 97 + 13), [h1, h2, h3] = w.hill; let o = '';
  const hill = (y, amp, col, n = 3) => { let d = `M-2 1000V${y}`; const st = (W + 4) / n; for (let k = 0; k < n; k++) { const x = -2 + k * st; d += `C${x + st * .33} ${y - amp * (k % 2 ? -.6 : 1)} ${x + st * .66} ${y - amp * (k % 2 ? -.6 : 1)} ${x + st} ${y}`; } return `<path d="${d}V1000z" fill="${col}"/>`; };
  const cloud = (x, y, s, op = .85) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0c-22 0-30-26-10-34 0-26 36-32 46-10 22-10 42 10 32 28 16 6 8 16-4 16z" fill="#fff" opacity="${op}"/>`;
  if (i === 7) { for (let k = 0; k < 90; k++) o += `<circle cx="${r() * W | 0}" cy="${r() * 640 | 0}" r="${(1 + r() * 2.6).toFixed(1)}" fill="#FFF3C9" opacity="${(.4 + r() * .6).toFixed(2)}"/>`; o += `<path d="M${W * .8} 90a62 62 0 1 0 58 88 50 50 0 0 1-58-88z" fill="#FFF3C9"/>`; }
  else if (i < 5) o += cloud(W * .22, 110 + 40 * r(), 1.5) + cloud(W * .68, 70 + 60 * r(), 1.1, .7);
  if (i === 0) o += `<circle cx="${W * .5}" cy="640" r="120" fill="#FFF1C9"/>`;
  if (i === 4) o += `<circle cx="${W * .62}" cy="700" r="110" fill="#FFF0D0" opacity=".9"/>`;
  if (i === 5) o += `<path d="M${W * .05} 900 ${W * .28} 470 ${W * .4} 640 ${W * .6} 380 ${W * .98} 900z" fill="${h1}"/><path d="M${W * .6} 380l-52 92 30-12 22 26 24-24 34 14z" fill="#fff"/><path d="M${W * .28} 470l-36 68 24-8 14 18 20-18 14 8z" fill="#fff"/>`;
  o += hill(i === 5 ? 800 : 740, 60, h1, 3);
  if (i === 3) { let x = 20; while (x < W - 60) { const bw = 60 + r() * 50, bh = 70 + r() * 110; o += `<path d="M${x} 850v${-bh}l${bw / 2} -${30 + r() * 20} ${bw / 2} ${36}V850z" fill="${r() < .5 ? h2 : h3}"/>`; for (let q = 0; q < 2; q++) o += `<rect x="${x + 12 + q * (bw - 36)}" y="${850 - bh + 30}" width="13" height="18" rx="3" fill="#FFE9A8"/>`; x += bw + 6 + r() * 30; } }
  if (i === 6) for (let k = 0; k < 16; k++) o += pine(k * W / 15.5 + r() * 20, 830 + r() * 20, 1 + r() * .8, k % 2 ? h2 : h1);
  o += hill(830, 34, h2, 4);
  if (i === 0) { for (let k = 0; k < 9; k++) { const x = 60 + k * (W - 100) / 9 + r() * 30, y = 865 + r() * 40, c = ['#F2545B', '#FFC72E', '#fff', '#B25BC9'][k % 4]; o += `<path d="M${x} ${y}v-38" stroke="${h3}" stroke-width="5"/><g fill="${c}"><circle cx="${x - 9}" cy="${y - 44}" r="8"/><circle cx="${x + 9}" cy="${y - 44}" r="8"/><circle cx="${x}" cy="${y - 54}" r="8"/><circle cx="${x}" cy="${y - 36}" r="8"/></g><circle cx="${x}" cy="${y - 45}" r="6" fill="#FFE9A8"/>`; } }
  if (i === 1) for (let k = 0; k < 6; k++) o += tree(90 + k * W / 6 + r() * 50, 860 + r() * 20, .8 + r() * .6, k % 2 ? h3 : '#77BF55', '#8A6242');
  if (i === 2) o += `<path d="M-2 890c${W * .2}-40 ${W * .3} 30 ${W * .5} 0s${W * .3}-30 ${W * .5 + 4} 0V1000H-2z" fill="${h3}"/><path d="M${W * .1} 930h90M${W * .4} 950h120M${W * .72} 925h80" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".5"/>`;
  else if (i === 4) o += `<rect x="-2" y="850" width="${W + 4}" height="160" fill="${h3}"/>` + [.2, .52, .82].map((f, k) => `<g transform="translate(${W * f} 868) scale(${1 + k * .15})"><path d="M-50 0h100l-16 28h-68z" fill="${['#F2545B', '#fff', '#FFC72E'][k]}"/><path d="M0-4v-96l46 80z" fill="#fff"/><path d="M-6-12v-70l-34 70z" fill="#FFE9D0"/></g>`).join('') + `<path d="M${W * .05} 940h110M${W * .36} 960h140M${W * .7} 945h100" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".4"/>`;
  else o += hill(900, 20, h3, 3);
  if (i === 6) for (let k = 0; k < 7; k++) o += pine(40 + k * W / 6.6, 960, 1.3 + r() * .5, h3);
  return o;
}

const ic = (d, extra = '') => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${d}${extra}</svg>`;
export const icon = {
  path: ic('<path d="M2 8c6 3 14 3 20 0M2 15c6 3 14 3 20 0"/><circle cx="8" cy="8" r="2.6" fill="currentColor"/><circle cx="16" cy="15" r="2.6" fill="currentColor"/>'),
  songs: ic('<path d="M9 18V5l11-2v13"/><circle cx="6.4" cy="18" r="2.8" fill="currentColor"/><circle cx="17.4" cy="16" r="2.8" fill="currentColor"/>'),
  ear: ic('<path d="M7 10a5.5 5.5 0 0 1 11 0c0 4-4 5-4 8.500a3 3 0 0 1-5.500 1.500"/><path d="M10 10.500a2.600 2.600 0 0 1 5 0c0 2-2.500 2-2.500 4"/><path d="M4 5.500v7M1.500 8v2"/>'),
  games: ic('<path d="m12 3 2.700 5.700 6.300.800-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/>'),
  flock: ic('<path d="M3 11c4 0 5-5 10-5 4 0 6 3 6 6 0 5-4 7-8 7-5 0-8-3-8-8z"/><path d="m19 10 3 1.500-3 1.500M9 12c2 0 4 1 4 3"/><circle cx="15" cy="10" r=".6" fill="currentColor"/>'),
  back: ic('<path d="M15 5l-7 7 7 7"/>'), play: ic('<path d="M7 4.500v15l12-7.500z" fill="currentColor"/>'), pause: ic('<path d="M8 5v14M16 5v14" stroke-width="4"/>'),
  listen: ic('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/><path d="M15.500 9a4 4 0 0 1 0 6M18.300 6.500a8 8 0 0 1 0 11"/>'),
  mic: ic('<rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>'),
  keys: ic('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M9 19v-6M15 19v-6"/><path d="M9 5v8M15 5v8" stroke-width="4"/>'),
  again: ic('<path d="M20 12a8 8 0 1 1-2.500-5.800M20 3v4.500h-4.500"/>'), check: ic('<path d="m5 12.500 4.500 4.500L19 7.500"/>'),
  tick: ic('<path d="M8 3h8l3 18H5zM12 15l5-9"/>'), gear: ic('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>'),
  up: ic('<path d="M12 19V5M6 11l6-6 6 6"/>'), down: ic('<path d="M12 5v14M6 13l6 6 6-6"/>'), longer: ic('<path d="M3 12h18M17 8l4 4-4 4M7 8l-4 4 4 4"/>'), shorter: ic('<path d="M2 12h7M22 12h-7M6 8l4 4-4 4M18 8l-4 4 4 4"/>'), bin: ic('<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>'),
  say: ic('<path d="M4 5h16v11H11l-5 4v-4H4z"/><path d="M8 9.500h8M8 12.500h5"/>'), lock: ic('<rect x="5" y="11" width="14" height="9" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'), rec: ic('<circle cx="12" cy="12" r="6" fill="currentColor"/>'), stop: ic('<rect x="6.500" y="6.500" width="11" height="11" rx="1.500" fill="currentColor"/>'), loop: ic('<path d="M4 11V9a3 3 0 0 1 3-3h12M16 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H5M8 21l-3-3 3-3"/>'), close: ic('<path d="M6 6l12 12M18 6 6 18"/>'),
};
export const star = on => `<svg class="star ${on ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.500 2.900 6.100 6.700.900-4.900 4.600 1.200 6.600L12 17.500l-5.900 3.200 1.200-6.600L2.400 9.500l6.700-.9z"/></svg>`;
export const stars = n => `<span class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => star(i <= n)).join('')}</span>`;
export function birdhouse(open, inner = '') {
  return `<svg viewBox="0 0 120 130" class="house" aria-hidden="true"><path d="M60 0v16" stroke="#26315C" stroke-width="4"/><path d="M18 60h84v62a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6z" fill="${open ? '#F9A86B' : '#C9CFDD'}"/><path d="M60 12 112 58c3 3 1 8-3 8H11c-4 0-6-5-3-8z" fill="${open ? '#E5484D' : '#9BA5BD'}"/><circle cx="60" cy="90" r="23" fill="${open ? '#6B3A2E' : '#78839F'}"/></svg>${inner}`;
}
