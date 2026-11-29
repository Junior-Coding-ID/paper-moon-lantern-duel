// WebAudio oscillator sounds — no audio files, everything synthesized.
export class AudioSys {
  constructor() { this.ctx = null; this.master = null; }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
    } catch { this.ctx = null; }
  }
  tone(freq, dur, type = 'square', vol = 1, slideTo = null, delay = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.9 * vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  playHitSound(kind) {
    if (kind === 'special') { this.tone(180, 0.22, 'sawtooth', 1, 60); this.tone(880, 0.14, 'triangle', 0.7, 220); return; }
    if (kind === 'heavy') { this.tone(140, 0.14, 'square', 1, 70); this.tone(520, 0.08, 'triangle', 0.5, 180); return; }
    this.tone(320, 0.07, 'square', 0.8, 140);
  }
  playBlockSound() { this.tone(240, 0.06, 'triangle', 0.7, 320); this.tone(1200, 0.05, 'sine', 0.35); }
  playSpecialSound() { this.tone(440, 0.3, 'sine', 0.8, 1320); this.tone(660, 0.3, 'sine', 0.5, 1980, 0.05); }
  playRoundWinSound() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.8, null, i * 0.11)); }
  playMatchWinSound() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.8, null, i * 0.13)); }
  playLanternSound() { this.tone(980, 0.12, 'sine', 0.5, 660); }
  playStepSound() { this.tone(200, 0.04, 'sine', 0.25, 120); }
}
