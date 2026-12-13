// Every sound is synthesised with WebAudio — no audio files, nothing to load.
// Water laps underneath, birds answer at dawn, and each game event has its own voice.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  /** Browsers only allow audio after a gesture; main.js calls this on the first input. */
  unlock() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.ctx = new AudioCtor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startWater();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  startWater() {
    const ctx = this.ctx;
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02; // brown-ish, soft
      data[i] = last * 3.2;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 480;
    const gain = ctx.createGain();
    gain.gain.value = 0.16;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain).connect(gain.gain);
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
    lfo.start();
  }

  tone(freq, seconds, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    amp.gain.setValueAtTime(0, start);
    amp.gain.linearRampToValueAtTime(gain, start + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(amp).connect(this.master);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  noise(seconds, { gain = 0.2, from = 900, to = 300, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + seconds);
    const amp = ctx.createGain();
    amp.gain.value = gain;
    source.connect(filter).connect(amp).connect(this.master);
    source.start(start);
  }

  /** One game event, one voice. Unknown events stay silent. */
  play(event) {
    switch (event) {
      case 'cast': this.noise(0.5, { gain: 0.12, from: 500, to: 1800 }); break;
      case 'plop': this.tone(320, 0.22, { gain: 0.22, slideTo: 90 }); this.noise(0.18, { gain: 0.1, from: 1200, to: 400 }); break;
      case 'nibble': this.tone(660, 0.09, { type: 'triangle', gain: 0.08 }); break;
      case 'bite': this.tone(988, 0.16, { type: 'triangle', gain: 0.2 }); this.tone(1319, 0.22, { type: 'triangle', gain: 0.18, delay: 0.09 }); break;
      case 'hook': this.noise(0.3, { gain: 0.2, from: 1600, to: 500 }); this.tone(220, 0.25, { gain: 0.16, slideTo: 440 }); break;
      case 'telegraph': this.tone(392, 0.14, { type: 'square', gain: 0.05 }); break;
      case 'surge': this.noise(0.45, { gain: 0.16, from: 700, to: 240 }); break;
      case 'reel': this.tone(1800, 0.03, { type: 'square', gain: 0.025 }); break;
      case 'catch':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.32, { type: 'triangle', gain: 0.16, delay: i * 0.1 }));
        this.noise(0.4, { gain: 0.14, from: 1400, to: 500 });
        break;
      case 'coin': this.tone(1568, 0.12, { type: 'triangle', gain: 0.12, delay: 0.35 }); this.tone(2093, 0.2, { type: 'triangle', gain: 0.1, delay: 0.45 }); break;
      case 'escape': this.tone(440, 0.4, { gain: 0.12, slideTo: 196 }); break;
      case 'scare': this.tone(300, 0.15, { gain: 0.08, slideTo: 200 }); break;
      case 'buy': this.tone(880, 0.14, { type: 'triangle', gain: 0.14 }); this.tone(1175, 0.22, { type: 'triangle', gain: 0.12, delay: 0.08 }); break;
      case 'denied': this.tone(196, 0.2, { type: 'square', gain: 0.06 }); break;
      case 'shop': this.tone(740, 0.12, { type: 'triangle', gain: 0.1 }); break;
      case 'bait': this.tone(587, 0.09, { type: 'triangle', gain: 0.09 }); break;
      case 'travel': this.noise(0.7, { gain: 0.08, from: 400, to: 900 }); break;
      case 'dayend': [392, 330, 262].forEach((f, i) => this.tone(f, 0.4, { type: 'triangle', gain: 0.13, delay: i * 0.18 })); break;
      case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.5, { type: 'triangle', gain: 0.16, delay: i * 0.14 })); break;
      case 'lose': [330, 294, 262, 220].forEach((f, i) => this.tone(f, 0.45, { type: 'triangle', gain: 0.12, delay: i * 0.2 })); break;
      default: break;
    }
  }
}
