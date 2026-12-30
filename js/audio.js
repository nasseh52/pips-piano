// Sound out: a real grand piano (recorded samples), the metronome tick, and bird chirps.
const FILES = { 33: 'A1', 36: 'C2', 39: 'Ds2', 42: 'Fs2', 45: 'A2', 48: 'C3', 51: 'Ds3', 54: 'Fs3', 57: 'A3', 60: 'C4', 63: 'Ds4', 66: 'Fs4', 69: 'A4', 72: 'C5', 75: 'Ds5', 78: 'Fs5', 81: 'A5', 84: 'C6', 87: 'Ds6' };
const KEYS = Object.keys(FILES).map(Number);
class Sound {
  ctx = null; bufs = {}; live = new Set();
  get now() { return this.ctx ? this.ctx.currentTime : 0; }
  // how long after we schedule a sound the ear hears it
  get outLatency() { return this.ctx ? Math.min(0.25, this.ctx.outputLatency || this.ctx.baseLatency || 0.01) : 0; }
  // must first run inside a tap: iPadOS keeps sound off until then
  async wake() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      this.master = this.ctx.createGain(); this.master.gain.value = 0.9; const c = this.ctx.createDynamicsCompressor(); c.threshold.value = -10; c.ratio.value = 6;
      this.master.connect(c).connect(this.ctx.destination);
      const n = this.ctx.createBuffer(1, 1200, this.ctx.sampleRate), d = n.getChannelData(0); for (let i = 0; i < 1200; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 220); this.noise = n;
      this.session('playback'); this.loading = this.load();
    }
    if (this.ctx.state !== 'running') { try { await this.ctx.resume(); } catch { } }
  }
  session(type) { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { } }
  async load() {
    await Promise.all(KEYS.map(async m => { try { const r = await fetch(`audio/${FILES[m]}.mp3`); this.bufs[m] = await this.ctx.decodeAudioData(await r.arrayBuffer()); } catch (e) { console.warn('sample', m, e); } }));
  }
  piano(midi, when = 0, dur = 1, vel = 0.8) {
    if (!this.ctx) return; const c = this.ctx, t = Math.max(c.currentTime, when), g = c.createGain(); g.connect(this.master);
    const m = KEYS.filter(k => this.bufs[k]).sort((a, b) => Math.abs(a - midi) - Math.abs(b - midi))[0]; let src;
    if (m !== undefined) { src = c.createBufferSource(); src.buffer = this.bufs[m]; src.playbackRate.value = 2 ** ((midi - m) / 12); g.gain.value = vel * 1.5; }
    else { src = c.createOscillator(); src.type = 'triangle'; src.frequency.value = 440 * 2 ** ((midi - 69) / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * .4, t + .008); g.gain.setTargetAtTime(0, t + .02, .6); }
    src.connect(g); src.start(t); const end = t + dur;
    g.gain.setTargetAtTime(0, end, 0.07); src.stop(end + 0.6);
    const h = { stop: () => { try { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, c.currentTime, .04); src.stop(c.currentTime + .25); } catch { } } };
    this.live.add(h); src.onended = () => this.live.delete(h); return h;
  }
  hush() { for (const h of this.live) h.stop(); this.live.clear(); }
  // The tick sits above 6 kHz, where the listening engine is deaf, so it is never mistaken for a note.
  tick(when, strong) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; f.type = 'highpass'; f.frequency.value = 6500; f.Q.value = 2; g.gain.value = strong ? 1.6 : .8;
    s.connect(f).connect(g).connect(this.master); s.start(when); const h = { stop: () => { try { s.stop(); } catch { } } }; this.live.add(h); s.onended = () => this.live.delete(h);
  }
  pop(when) { // calibration sound: easy for the microphone to catch
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.value = 1047; g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(.8, when + .002); g.gain.setTargetAtTime(0, when + .02, .02); o.connect(g).connect(this.master); o.start(when); o.stop(when + .2);
  }
  chirp(kind = 'happy') {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + .01;
    const seq = { happy: [[2100, 2900, 0], [2500, 3400, .11]], tada: [[1900, 2500, 0], [2300, 2900, .1], [2700, 3600, .2], [3000, 3900, .34]], oops: [[1500, 1150, 0]], tap: [[2300, 2700, 0]] }[kind];
    for (const [a, b, d] of seq) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(a, t + d); o.frequency.exponentialRampToValueAtTime(b, t + d + .07); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.11, t + d + .012); g.gain.exponentialRampToValueAtTime(.001, t + d + .1); o.connect(g).connect(this.master); o.start(t + d); o.stop(t + d + .12); }
  }
}
export const sound = new Sound();
