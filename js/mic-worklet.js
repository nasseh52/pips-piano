// Runs on the audio thread: hands microphone samples to the page with an exact time stamp.
class Tap extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Float32Array(512); this.n = 0; this.t = 0; }
  process(inputs) {
    const x = inputs[0][0]; if (!x) return true;
    if (this.n === 0) this.t = currentTime;
    this.buf.set(x, this.n); this.n += x.length;
    if (this.n >= 512) { this.port.postMessage({ t: this.t, x: this.buf }); this.buf = new Float32Array(512); this.n = 0; }
    return true;
  }
}
registerProcessor('tap', Tap);
