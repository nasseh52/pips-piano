// Progress lives only on this device.
const KEY = 'pips-piano-v1';
const fresh = (name, avatar) => ({ id: 'p' + Date.now().toString(36), name, avatar, listen: 'mic', done: {}, songs: {}, days: {}, notes: {}, best: {}, mine: [], mic: null, help: 'auto', color: true, style: 'abc', unlockAll: false, voice: true });
let data = { players: [], current: null };
try { data = { ...data, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
export const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const store = {
  get players() { return data.players; }, get p() { return data.players.find(p => p.id === data.current) || null; },
  add(name, avatar) { const p = fresh(name, avatar); data.players.push(p); data.current = p.id; this.save(); return p; },
  use(id) { data.current = id; this.save(); }, remove(id) { data.players = data.players.filter(p => p.id !== id); if (data.current === id) data.current = null; this.save(); },
  save() { try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; } },
  // seconds of practice today
  addTime(s) { const p = this.p; if (!p) return; const k = day(); p.days[k] = (p.days[k] || 0) + s; this.save(); },
  noteResult(midi, ok) { const p = this.p; if (!p) return; const n = p.notes[midi] || (p.notes[midi] = [0, 0]); n[ok ? 0 : 1]++; if (n[0] + n[1] > 60) { n[0] *= .6; n[1] *= .6; } },
  weakest(set) { const p = this.p; const sc = m => { const n = p.notes[m]; return n ? (n[1] + 1) / (n[0] + n[1] + 2) : .5; }; return [...set].sort((a, b) => sc(b) - sc(a)); },
  finishLesson(id, stars) { const p = this.p; p.done[id] = Math.max(p.done[id] || 0, stars); this.save(); },
  finishSong(id, speed, stars) { const p = this.p, s = p.songs[id] || (p.songs[id] = {}); const first = !Object.values(s).some(v => v > 0) && stars > 0; s[speed] = Math.max(s[speed] || 0, stars); this.save(); return first; },
  songStars: id => Math.max(0, ...Object.values(store.p?.songs[id] || {})),
  export: () => JSON.stringify({ app: 'pips-piano', version: 1, saved: new Date().toISOString(), data }),
  import(text) { const j = JSON.parse(text); if (j.app !== 'pips-piano' || !Array.isArray(j.data?.players)) throw new Error('not a backup'); data = j.data; this.save(); },
};
