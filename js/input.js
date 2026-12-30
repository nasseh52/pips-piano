// Everything the player can play on: microphone, on-screen keys, a MIDI keyboard (where the browser allows it) or computer keys.
// Listeners get {midi, time, src}. "time" is lined up with what the player hears, so it can be compared with the beat directly.
import { sound } from './audio.js';
import { Ear } from './ear.js';
import { store } from './store.js';

class Input {
  subs = new Set(); taps = new Set(); frames = new Set(); ear = null; micOn = false; error = null; recorder = null;
  on(fn) { this.subs.add(fn); return () => this.subs.delete(fn); }
  onTap(fn) { this.taps.add(fn); return () => this.taps.delete(fn); }
  onFrame(fn) { this.frames.add(fn); return () => this.frames.delete(fn); }
  emit(n) { for (const f of [...this.subs]) f(n); }
  tap(time, src) { for (const f of [...this.taps]) f({ time, src }); }
  get usesMic() { return store.p?.listen === 'mic'; }
  get level() { return this.micOn && this.ear ? Math.min(1, Math.sqrt(this.ear.level / 0.12)) : 0; }

  async startMic(opts = {}) {
    if (this.micOn) { this.configure(opts); return true; }
    await sound.wake(); this.error = null;
    if (!navigator.mediaDevices?.getUserMedia) { this.error = 'nomic'; return false; }
    sound.session('play-and-record');
    try { this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } }); }
    catch (e) { this.error = e.name === 'NotAllowedError' ? 'denied' : 'nomic'; sound.session('playback'); return false; }
    const c = sound.ctx; if (c.state !== 'running') await c.resume();
    this.srcNode = c.createMediaStreamSource(this.stream); this.configure(opts);
    const take = (x, t) => { if (this.recorder) this.recorder(x, t); this.ear.push(x, t); };
    const sink = c.createGain(); sink.gain.value = 0; sink.connect(c.destination);
    try {
      if (!this.module) this.module = c.audioWorklet.addModule('js/mic-worklet.js'); await this.module;
      this.node = new AudioWorkletNode(c, 'tap'); this.node.port.onmessage = e => take(e.data.x, e.data.t);
    } catch {
      this.node = c.createScriptProcessor(1024, 1, 1); this.node.onaudioprocess = e => take(new Float32Array(e.inputBuffer.getChannelData(0)), c.currentTime - 1024 / c.sampleRate);
    }
    this.srcNode.connect(this.node); this.node.connect(sink); this.micOn = true;
    this.stream.getAudioTracks()[0].onended = () => this.stopMic();
    return true;
  }
  configure({ voice = false } = {}) {
    const s = store.p?.mic || {};
    this.ear = new Ear(sound.ctx.sampleRate, {
      voice, tuning: voice ? 0 : s.tuning || 0, gate: 0.0022 / (s.boost || 1),
      onNote: n => this.emit({ midi: n.midi, cents: n.cents, level: n.level, time: n.time - this.latency('mic'), src: 'mic' }),
      onOnset: t => this.tap(t - this.latency('mic'), 'mic'),
      onFrame: f => { for (const fn of this.frames) fn(f); },
    });
    this.ear.expected = this.expected ? t => this.expected(t - this.latency('mic')) : null;
  }
  expect(fn) { this.expected = fn; if (this.ear) this.ear.expected = fn ? t => fn(t - this.latency('mic')) : null; }
  latency(src) { return src === 'mic' ? (store.p?.mic?.latency ?? 0.05) : sound.outLatency; }
  // stop listening for a moment, e.g. while the app itself is playing
  deaf(until) { if (this.ear) this.ear.muteUntil = Math.max(this.ear.muteUntil, until); }
  undeaf() { if (this.ear) this.ear.muteUntil = sound.now + 0.25; }
  stopMic() {
    if (!this.micOn) return; this.micOn = false;
    try { this.srcNode.disconnect(); this.node.disconnect(); this.stream.getTracks().forEach(t => t.stop()); } catch { } sound.session('playback');
  }
  press(midi, src = 'touch') { sound.wake(); const h = sound.piano(midi, 0, 3, .85); if (this.micOn) this.deaf(sound.now + .5); const time = sound.now - this.latency('touch'); this.emit({ midi, time, src }); this.tap(time, src); return h; }
  initMidi() {
    if (!navigator.requestMIDIAccess) return; navigator.requestMIDIAccess().then(a => { const hook = () => { for (const i of a.inputs.values()) i.onmidimessage = e => { const [s, m, v] = e.data; if ((s & 0xf0) === 0x90 && v) { const t = sound.now - sound.outLatency; this.emit({ midi: m, time: t, src: 'midi' }); this.tap(t, 'midi'); } }; }; hook(); a.onstatechange = hook; }).catch(() => { });
  }
}
export const input = new Input();
const PC = { a: 60, w: 61, s: 62, e: 63, d: 64, f: 65, t: 66, g: 67, y: 68, h: 69, u: 70, j: 71, k: 72, o: 73, l: 74 };
addEventListener('keydown', e => { if (e.repeat || e.metaKey || e.ctrlKey || /input|textarea|select/i.test(e.target.tagName)) return; const m = PC[e.key]; if (m && input.subs.size + input.taps.size) input.press(m, 'pc'); });
