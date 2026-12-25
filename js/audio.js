// Bütün səslər WebAudio ilə yerindəcə yaradılır, fayl yoxdur.
(function (DQ) {
  'use strict';

  class Sound {
    constructor() { this.ctx = null; this.sfx = 0.7; this.music = 0.4; this.combo = 0; this.comboT = 0; this.next = 0; this.step = 0; }

    // Brauzer səsə yalnız ilk toxunuşdan sonra icazə verir
    unlock() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const c = this.ctx = new AC();
      this.out = c.createGain(); this.out.connect(c.destination);
      this.mus = c.createGain(); this.mus.connect(c.destination);

      const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
      this.band = c.createBiquadFilter(); this.band.type = 'bandpass'; this.band.frequency.value = 500; this.band.Q.value = 0.8;
      this.digGain = c.createGain(); this.digGain.gain.value = 0;
      src.connect(this.band).connect(this.digGain).connect(this.out); src.start();

      this.eng = c.createOscillator(); this.eng.type = 'triangle'; this.eng.frequency.value = 48;
      this.engGain = c.createGain(); this.engGain.gain.value = 0;
      this.eng.connect(this.engGain).connect(this.out); this.eng.start();
      this.volumes();
    }

    volumes() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this.out.gain.setTargetAtTime(this.sfx, t, 0.03);
      this.mus.gain.setTargetAtTime(this.music * 0.5, t, 0.1);
    }

    pause(on) { if (this.ctx) { if (on) this.ctx.suspend(); else this.ctx.resume(); } }

    tone(f, dur, type, vol, slide, delay) {
      if (!this.ctx) return;
      const c = this.ctx, t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(this.out); o.start(t); o.stop(t + dur + 0.02);
    }
    hiss(dur, freq, vol) {
      if (!this.ctx) return;
      const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.7;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f).connect(g).connect(this.out); s.start(t, Math.random()); s.stop(t + dur);
    }

    frame(game, dt, active) {
      if (!this.ctx) return;
      const t = this.ctx.currentTime, hard = Math.min(9, game.digHard);
      const speed = Math.hypot(game.vx, game.vy);
      this.digGain.gain.setTargetAtTime(active ? game.dig * (0.1 + hard * 0.012) : 0, t, 0.04);
      this.band.frequency.setTargetAtTime(340 + hard * 210, t, 0.05);
      this.engGain.gain.setTargetAtTime(active && game.s.fuel > 0 ? 0.03 + Math.min(0.05, speed * 0.0018) : 0, t, 0.08);
      this.eng.frequency.setTargetAtTime(44 + speed * 0.9 + game.dig * 14, t, 0.08);
      this.comboT -= dt; if (this.comboT < 0) this.combo = 0;
      this.tune(t);
    }

    // Sakit pentatonik fon: hər qatın öz tonu
    tune(t) {
      if (this.music <= 0) return;
      if (this.next < t) this.next = t + 0.05;
      if (this.next > t + 0.2) return;
      const c = this.ctx, scale = [0, 3, 5, 7, 10, 12, 15];
      const root = [110, 98, 123.5, 82.4, 92.5][(DQ.app ? DQ.app.game.s.layer : 0) % 5];
      const play = (f, dur, vol, type) => {
        const o = c.createOscillator(), g = c.createGain();
        o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, this.next); g.gain.exponentialRampToValueAtTime(vol, this.next + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, this.next + dur);
        o.connect(g).connect(this.mus); o.start(this.next); o.stop(this.next + dur + 0.05);
      };
      if (this.step % 16 === 0) play(root / 2, 5.5, 0.16, 'triangle');
      if (this.step % 16 === 8) play(root * 0.75, 4.5, 0.1, 'triangle');
      if (Math.random() < 0.42) play(root * 2 * Math.pow(2, scale[Math.floor(Math.random() * scale.length)] / 12), 1.6, 0.06, 'sine');
      this.step++;
      this.next += 0.36;
    }

    event(e) {
      switch (e.type) {
        case 'pickup': {
          this.combo = Math.min(24, this.combo + 1); this.comboT = 0.5;
          if (this.combo % 2) this.tone(420 * Math.pow(2, this.combo / 24) + e.b * 25, 0.07, 'square', 0.035);
          break;
        }
        case 'level':
          if (DQ.drillTier(e.a) > DQ.drillTier(e.a - 1)) { // təkamül: metal şaqqıltısı və yüksələn akkord
            this.hiss(0.5, 2600, 0.25); this.tone(140, 0.5, 'sawtooth', 0.1, 4);
            [0, 7, 12, 16, 19, 24].forEach((n, i) => this.tone(294 * Math.pow(2, n / 12), 0.4, 'square', 0.06, 0, 0.15 + i * 0.08));
            break;
          }
          [0, 4, 7, 12].forEach((n, i) => this.tone(392 * Math.pow(2, n / 12), 0.22, 'square', 0.07, 0, i * 0.07)); break;
        case 'sold': [0, 5, 9, 12, 17].forEach((n, i) => this.tone(660 * Math.pow(2, n / 12), 0.12, 'triangle', 0.12, 0, i * 0.045)); break;
        case 'bought': this.tone(220, 0.16, 'sawtooth', 0.07, 2.6); this.tone(880, 0.2, 'triangle', 0.1, 0, 0.1); break;
        case 'quota': case 'won': [0, 4, 7, 12, 16, 19].forEach((n, i) => this.tone(330 * Math.pow(2, n / 12), 0.4, 'triangle', 0.12, 0, i * 0.1)); break;
        case 'promo': [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => this.tone(392 * Math.pow(2, n / 12), 0.3, 'square', 0.06, 0, i * 0.07)); break;
        case 'rocket': this.tone(500, 0.5, 'sine', 0.05, 3.2); break;
        case 'firework': this.hiss(0.8, 420, 0.4); this.tone(110, 0.35, 'triangle', 0.2, 0.4); this.hiss(0.5, 5200, 0.06); break;
        case 'delivered': this.tone(520, 0.12, 'triangle', 0.1, 1.4); break;
        case 'dock': if (e.a) this.hiss(0.35, 700, 0.18); break;
        case 'lowfuel': this.tone(740, 0.14, 'square', 0.06); this.tone(740, 0.14, 'square', 0.06, 0, 0.22); break;
        case 'full': this.tone(200, 0.16, 'square', 0.06, 0.7); break;
        case 'sealed': this.tone(120, 0.25, 'square', 0.08, 0.6); break;
        case 'spark': if (Math.random() < 0.3) this.tone(1500 + Math.random() * 900, 0.05, 'square', 0.02, 0.6); break;
        case 'steam': if (Math.random() < 0.25) this.hiss(0.25, 3200, 0.05); break;
        case 'boom': this.hiss(0.9, 180, 0.7); this.tone(90, 0.7, 'sawtooth', 0.25, 0.3); break;
        case 'layer': this.tone(70, 1.2, 'sawtooth', 0.12, 2.2); break;
        case 'click': this.tone(330, 0.05, 'triangle', 0.08); break;
      }
    }
  }
  DQ.Sound = Sound;
})(globalThis.DQ = globalThis.DQ || {});
