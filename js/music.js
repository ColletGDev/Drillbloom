// Musiqi: mahnıların notları və onları WebAudio ilə çalan mühərrik. Səs faylı yoxdur.
// Yeni mahnı: SONGS-a blok əlavə et, adını js/lang.js-də song_<id> kimi yaz. Testlər notları yoxlayır.
(function (DQ) {
  'use strict';
  const MODES = {
    major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11],
    mixolydian: [0, 2, 4, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], hijaz: [0, 1, 4, 5, 7, 8, 10],
  };

  // Bir hərf = 1/16 nota, boşluq taktları ayırır. '-' notu uzadır, '.' susur.
  // lead: qammanın pilləsi (0-9, a-e; 7 = bir oktava yuxarı). chords: hər taktın akkordunun pilləsi.
  // arp: akkordun neçənci səsi. bass: 0 kök, 1 kvinta, 2 oktava, 3 tersiya. k/s/h/r: baraban, trampet, zil, zəng.
  // form: hissələrin sırası; kiçik hərf = həmin hissə melodiyasız.
  const SONGS = DQ.SONGS = {
    menu: {
      bpm: 108, root: 62, mode: 'major', lead: 'square', pluck: 'pluck', pad: 'soft', low: 'bass', form: 'aABAbB',
      arp: '0.1.2.3.4.3.2.1.', bass: '0--.0.2.0--.1.2.', k: 'x.....x.x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.',
      A: { chords: [0, 4, 5, 3, 0, 4, 3, 4], lead: '4---2-4-7-----4- 6---4-6-8---6--- 9-----8-7---5--- 5---7---5-4-3--- 4---2-4-7-----8- 8---6---4---6-8- 7---5---3---5-7- 8-----6-4-------' },
      B: { chords: [5, 3, 0, 4, 5, 3, 4, 4], lead: '9---7-9-c---9--- a---9-8-7---5--- 7---4-7-9---7--- 8---6-8-b---8--- 9---7-9-c---b--- a---9-8-7-----5- 6---8---b---8--- 9---8---6---4---' },
    },
    soil: {
      bpm: 100, root: 65, mode: 'major', lead: 'marimba', pluck: 'pluck', pad: 'soft', low: 'bass', form: 'aABAbAB',
      arp: '0...2...1...2...', bass: '0-..1-..0-..1-..', k: 'x.......x.......', s: '....x.......x..x', h: '..x...x...x...x.',
      A: { chords: [0, 3, 0, 4, 0, 3, 4, 0], lead: '0.2.4.2.4...2... 3.5.7.5.7...5... 4.2.0.2.4...7... 6.4.6.8.6....... 0.2.4.2.7...4... 5.7.5.3.5...3... 4.6.8.6.4...1... 2...0...0.......' },
      B: { chords: [5, 1, 4, 0, 3, 0, 4, 4], lead: '9...7.5.7...9... 8...a.8.5....... 6.8.b.8.6...4... 7.......4...2... 5.7.a.7.5...7... 4.7.9.7.4...2... 6...8...b...8... 9.8.6.4.6.......' },
    },
    sand: {
      bpm: 92, root: 62, mode: 'hijaz', lead: 'reed', pluck: 'oud', pad: 'drone', low: 'bass', form: 'aABAbB', kit: [190, 3400, 6000],
      arp: '0.0.1.0.2.0.1.0.', bass: '0-----0.0---1---', k: 'x.......x.......', s: '..x...x.....x...', h: '....x..x....x.xx',
      A: { chords: [0, 0, 1, 0, 3, 0, 1, 0], lead: '4---3-2-3---2-1- 2---1-0-0------- 3---4-5-5---4-3- 4-------2-3-4--- 7---5-7-8---7-5- 4---5-4-3---2--- 3---2-1-5---3--- 2-1-0-----------' },
      B: { chords: [3, 3, 0, 0, 6, 6, 1, 0], lead: '7---a---9-8-7--- 8-7-5---7------- 9---8-7-8---7--- 7-5-4-------4--- 6---8---a---8--- a-9-8---6------- 5---3---8---5--- 4-3-2-1-0-------' },
    },
    ice: { // vals: takt 12 notdur
      bpm: 94, root: 64, mode: 'lydian', bar: 12, lead: 'bell', pluck: 'glass', pad: 'soft', low: 'sub', form: 'aABAbB', kit: [110, 5200, 8000],
      arp: '0.1.2.3.2.1.', bass: '0-------1---', k: 'x...........', s: '....x...x...', h: '..x...x...x.',
      A: { chords: [0, 1, 5, 4, 0, 1, 4, 0], lead: '4---7---9--- 8---a---8--- 9-------7--- 8---6---4--- 7---9---b--- a---8---5--- 6-------8--- 7-----------' },
      B: { chords: [5, 2, 1, 4, 5, 2, 4, 4], lead: 'c---b---9--- b---9---6--- a-------8--- b----------- 9---c---9--- b---d---b--- 8---6---8--- 4-----------' },
    },
    magma: {
      bpm: 138, root: 57, mode: 'minor', lead: 'saw', pluck: 'pluck', pad: 'drone', low: 'growl', form: 'aABAbBA',
      arp: '0.2.1.2.0.2.1.2.', bass: '0.00.00.0.00.02.', k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.',
      A: { chords: [0, 0, 5, 6, 0, 0, 3, 6], lead: '0-0-7-4-----2-4- 7---4---2---0--- 5-5-9-7-----5-7- 8---6---8---a--- b---9-7-9---7-4- 7---4---7------- a---7-a-9---7--- 8---6-8-a-------' },
      B: { chords: [5, 6, 0, 0, 5, 6, 4, 4], lead: '9-------7------- 8-------a------- b-------9---7--- 4---7---9---b--- c-------9------- d-------a------- b---8---b---d--- b-a-8-6-4-------' },
    },
    core: {
      bpm: 116, root: 59, mode: 'dorian', lead: 'air', pluck: 'pluck', pad: 'soft', low: 'growl', form: 'aABAbB',
      arp: '0123210121232101', bass: '..0-..0-..0-..2-', k: 'x...x...x...x...', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx',
      A: { chords: [0, 3, 0, 3, 2, 6, 3, 3], lead: '4-------7---9--- a-----9-7------- 9-------7---4--- 5-----7-a------- b---9---6---9--- a---8---6---8--- 7---5---7---a--- c-------a-------' },
      B: { chords: [0, 6, 3, 3, 0, 6, 2, 3], lead: 'b-9-7---b-9-7--- a-8-6---a-8-6--- a-7-5---a-7-5--- 7---a---c------- b-9-7---e---b--- d---a---8---a--- b---9---b---d--- c---a---7-------' },
    },
    abyss: {
      bpm: 72, root: 61, mode: 'phrygian', lead: 'choir', pluck: 'glass', pad: 'drone', low: 'sub', form: 'aABb', kit: [90, 900, 5000],
      arp: '0.....2.....1...', bass: '0---------------', k: 'x..x............', s: '............x...', h: '........x.......',
      A: { chords: [0, 1, 0, 5, 0, 1, 6, 0], lead: '0-------4------- 5-------3------- 4---2---0------- 2-------5------- 7-------4---7--- 8-------5------- 6---8---a---8--- 7---------------' },
      B: { chords: [5, 6, 0, 0, 5, 1, 0, 0], lead: '9---7---5------- 8---6---8---a--- b-----9-7------- 4-------0------- 9---c---9------- 8---a---8---5--- 7---4---2---4--- 0---------------' },
    },
    night: { // lo-fi: yellənən ritm, septakkordlar
      bpm: 76, root: 63, mode: 'major', seventh: true, swing: 0.3, lead: 'flute', pluck: 'keys', pad: 'soft', low: 'sub', form: 'aABAbB', kit: [120, 1500, 6500],
      arp: '0..2..1...2..1..', bass: '0-----0-1---2---', k: 'x......x..x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.',
      A: { chords: [1, 4, 0, 5, 1, 4, 0, 0], lead: '5---3-5-8------- 6-----4-6------- 4---2-4-7---6--- 4-------5---7--- 8---a-8-5------- 8---6---4------- 7-----6-4------- 2-------4-------' },
      B: { chords: [3, 2, 1, 4, 3, 2, 1, 4], lead: '9---7-9-a------- 9---6-8-9------- 8---5-7-8------- 6---8---b------- c---a---9---7--- b---9---6------- 8---a---c---a--- b---8---6-------' },
    },
    forge: { // dəmirçi: sinkopalı melodiya və zindan zəngi
      bpm: 124, root: 57, mode: 'mixolydian', lead: 'square', pluck: 'oud', pad: 'soft', low: 'growl', form: 'aABAbB',
      arp: '..2...1...2...3.', bass: '0-.0-.2.0-.1-.2.', k: 'x..x..x...x.x...', s: '....x.......x..x', h: 'x.xxx.xxx.xxx.xx', r: '....x.......x...',
      A: { chords: [0, 0, 6, 3, 0, 0, 6, 3], lead: '0-.2-.4---2-0-.. 4-.7-.9---7-4-.. 8-.6-.8---a-8-.. 7-.5-.7-----5-.. 7-.9-.b---9-7-.. 9-.7-.4---7-9-.. a-.8-.6---8-a-.. a-.7-.5-------..' },
      B: { chords: [3, 3, 0, 0, 6, 6, 4, 4], lead: 'a---7-a-c---a--- 7---5-7-a------- 9---7-9-b---9--- 7---4-7-9------- 8---6-8-a---8--- 6---8---d------- b---8---b---d--- b-8-6-4-6-8-b-..' },
    },
  };
  for (const id in SONGS) for (const p of 'AB') SONGS[id][p].notes = SONGS[id][p].lead.replace(/ /g, '');

  // Alətlər. osc: [dalğa, tezlik nisbəti, səs], a/d/s/r: hücum, sönmə, saxlanma, buraxma, cut: süzgəc (notun tezliyinin misli), g: səs
  const VOICE = {
    square: { osc: [['square', 1, 0.7], ['square', 1.005, 0.4]], a: 0.012, d: 0.2, s: 0.55, r: 0.07, cut: 4, vib: true },
    marimba: { g: 1.6, osc: [['sine', 1, 1], ['sine', 4, 0.28]], a: 0.004, d: 0.16, s: 0.05, r: 0.12 },
    reed: { osc: [['sawtooth', 1, 0.6], ['square', 1, 0.35]], a: 0.03, d: 0.2, s: 0.8, r: 0.05, cut: 3.4, vib: true, scoop: 0.94 },
    bell: { g: 1.2, osc: [['sine', 1, 0.9], ['sine', 2.76, 0.22], ['sine', 5.4, 0.08]], a: 0.004, d: 0.5, s: 0.08, r: 0.35 },
    saw: { g: 1.8, osc: [['sawtooth', 0.996, 0.5], ['sawtooth', 1.004, 0.5]], a: 0.012, d: 0.25, s: 0.6, r: 0.07, cut: 4.5, vib: true },
    air: { osc: [['triangle', 1, 0.9], ['sawtooth', 1.003, 0.16]], a: 0.05, d: 0.4, s: 0.75, r: 0.18, cut: 5, vib: true },
    choir: { osc: [['triangle', 0.997, 0.7], ['triangle', 1.004, 0.7], ['sine', 2, 0.2]], a: 0.16, d: 0.5, s: 0.8, r: 0.3, cut: 4, vib: true },
    flute: { g: 1.15, osc: [['triangle', 1, 0.9], ['sine', 2, 0.18]], a: 0.04, d: 0.25, s: 0.7, r: 0.1, vib: true },
    pluck: { osc: [['square', 1, 0.5], ['triangle', 1, 0.5]], a: 0.004, d: 0.08, s: 0.02, r: 0.05, cut: 3 },
    oud: { g: 1.4, osc: [['sawtooth', 1, 0.7], ['sawtooth', 2.005, 0.2]], a: 0.004, d: 0.11, s: 0.03, r: 0.06, cut: 4 },
    glass: { osc: [['sine', 1, 0.8], ['sine', 3, 0.14]], a: 0.006, d: 0.28, s: 0.03, r: 0.25 },
    keys: { osc: [['triangle', 1, 0.8], ['sine', 4, 0.1]], a: 0.008, d: 0.35, s: 0.15, r: 0.15 },
    soft: { osc: [['sawtooth', 0.995, 0.4], ['sawtooth', 1.005, 0.4]], a: 0.35, d: 0.6, s: 0.8, r: 0.3, cut: 2.2 },
    drone: { osc: [['sawtooth', 0.997, 0.45], ['triangle', 1.004, 0.5]], a: 0.25, d: 0.8, s: 0.8, r: 0.3, cut: 2.6 },
    bass: { osc: [['triangle', 1, 0.9], ['square', 1, 0.25]], a: 0.008, d: 0.2, s: 0.6, r: 0.05, cut: 6 },
    growl: { g: 1.15, osc: [['sawtooth', 1, 0.6], ['square', 0.998, 0.4]], a: 0.006, d: 0.14, s: 0.45, r: 0.04, cut: 5 },
    sub: { g: 0.8, osc: [['sine', 1, 1], ['triangle', 2, 0.22]], a: 0.02, d: 0.4, s: 0.8, r: 0.12 },
  };
  // [quru səs, əks-səda, zal]
  const BUS = { pad: [0.1, 0, 0.35], bass: [0.16, 0, 0], arp: [0.15, 0.25, 0.25], lead: [0.17, 0.28, 0.3], drum: [0.5, 0, 0.05], hat: [0.2, 0, 0.05], alarm: [0.17, 0.1, 0.1] };

  const pitch = ch => (ch === '.' || ch === '-' ? -1 : parseInt(ch, 16));
  const held = (str, i) => { let n = 1; while (str[i + n] === '-') n++; return n; };

  class Music {
    constructor(ctx, out) {
      const c = this.ctx = ctx, gain = v => { const g = c.createGain(); g.gain.value = v; return g; };
      this.id = null; this.want = null; this.n = 0; this.at = 0; this.swap = 0;
      this.wet = c.createBiquadFilter(); this.wet.type = 'lowpass'; this.wet.frequency.value = 18000; // suyun altında boğulur
      this.fade = gain(0);
      const press = c.createDynamicsCompressor(); press.threshold.value = -14; press.ratio.value = 4;
      this.fade.connect(this.wet).connect(press).connect(out);

      this.echo = c.createDelay(1); const loop = gain(0.34), dull = c.createBiquadFilter(); dull.type = 'lowpass'; dull.frequency.value = 2600;
      this.echo.connect(dull).connect(loop).connect(this.echo); dull.connect(this.fade);
      const hall = c.createConvolver(); hall.buffer = this.room(1.7); hall.connect(this.fade);
      this.bus = {}; this.line = {}; this.level = {};
      for (const id in BUS) {
        const [dry, wet, room] = BUS[id], v = this.line[id] = gain(dry);
        v.connect(this.fade);
        if (wet) v.connect(gain(wet)).connect(this.echo);
        if (room) v.connect(gain(room)).connect(hall);
        this.level[id] = 0;
      }
      this.open();
      const lfo = c.createOscillator(); lfo.frequency.value = 5.4; this.vib = gain(11); lfo.connect(this.vib); lfo.start();
      this.noise = this.room(0);
      this.mix({ home: true });
    }

    // Notların girişi. Mahnı dəyişəndə təzələnir ki, əvvəlkinin uzun notları yenisinə qarışmasın
    open() {
      for (const id in BUS) {
        if (this.bus[id]) this.bus[id].disconnect();
        const g = this.bus[id] = this.ctx.createGain();
        g.gain.value = this.level[id]; g.connect(this.line[id]);
      }
    }

    // Küy: tail > 0 olanda sönən zal səsi
    room(tail) {
      const c = this.ctx, len = Math.round(c.sampleRate * (tail || 1)), buf = c.createBuffer(tail ? 2 : 1, len, c.sampleRate);
      for (let k = 0; k < buf.numberOfChannels; k++) {
        const d = buf.getChannelData(k);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (tail ? Math.pow(1 - i / len, 2.6) * 0.5 : 1);
      }
      return buf;
    }

    // Oyunun vəziyyəti musiqinin qatlarını açıb-bağlayır: evdə sakit, qazanda zərb, təhlükədə həyəcan
    mix({ home, menu, energy = 0, danger, water, boost }) {
      const e = boost ? 1 : energy, t = this.ctx.currentTime;
      const to = menu ? { pad: 1, bass: 1, arp: 1, lead: 1, drum: 0.85, hat: 0.7, alarm: 0 }
        : home ? { pad: 1.1, bass: 0.7, arp: 1, lead: 0.85, drum: 0, hat: 0, alarm: 0 }
          : { pad: 0.85, bass: 1, arp: 0.6 + 0.4 * e, lead: danger ? 0.5 : 1, drum: 0.5 + 0.5 * e, hat: 0.2 + 0.8 * e, alarm: danger ? 1 : 0 };
      for (const id in to) if (Math.abs(to[id] - this.level[id]) > 0.02) { this.level[id] = to[id]; this.bus[id].gain.setTargetAtTime(to[id], t, 0.35); }
      if (this.muffled !== !!water) { this.muffled = !!water; this.wet.frequency.setTargetAtTime(water ? 650 : 18000, t, 0.12); }
      this.boost = !!boost;
    }

    get song() { return SONGS[this.id || this.want] || SONGS.menu; }
    // Mahnının qammasındakı pillənin tezliyi. Oyunun öz səsləri də bununla köklənir
    hz(deg, oct) {
      const s = this.song, m = ((deg % 7) + 7) % 7;
      return 440 * Math.pow(2, (s.root - 69 + 12 * (Math.floor(deg / 7) + (oct || 0)) + MODES[s.mode][m]) / 12);
    }

    // Pentatonika: yan-yana hansı səslər düşsə də mahnıya uyğun gəlir
    penta(n) { return this.hz((MODES[this.song.mode][2] === 3 ? [0, 2, 3, 4, 6] : [0, 1, 2, 4, 5])[n % 5] + 7 * Math.floor(n / 5), 1); }

    // Hər kadrda çağırılır: ahead saniyə irəlinin notlarını yazır, mahnı dəyişəndə yumşaq keçir
    tick(t, ahead = 0.25) {
      if (this.want !== this.id) {
        if (this.id && !this.swap) { this.swap = t + 0.6; this.fade.gain.setTargetAtTime(0, t, 0.14); }
        if (t < this.swap) return;
        this.open();
        this.id = this.want; this.swap = 0; this.n = 0; this.at = t + 0.06;
        const g = this.fade.gain;
        g.cancelScheduledValues(t); g.setValueAtTime(0, t); g.setTargetAtTime(1, t, 0.08);
        this.echo.delayTime.setValueAtTime(Math.min(0.9, 45 / this.song.bpm), t);
      } else if (this.swap) { this.swap = 0; this.fade.gain.setTargetAtTime(1, t, 0.1); } // istədiyi mahnıya geri qayıtdı
      if (!this.id) return;
      if (this.at < t) this.at = t + 0.05;
      const len = 15 / this.song.bpm;
      while (this.at < t + ahead) { this.step(this.at, len); this.at += len; this.n++; }
    }

    step(t0, len) {
      const s = this.song, bar = s.bar || 16, size = bar * 8, at = Math.floor(this.n / size) % s.form.length;
      const key = s.form[at], part = s[key.toUpperCase()], i = this.n % size, b = Math.floor(i / bar), k = i % bar;
      const c = part.chords[b], sings = key !== key.toLowerCase(), L = this.level, t = t0 + (k & 1 ? (s.swing || 0) * len : 0);
      const human = 0.9 + Math.random() * 0.2;

      if (!k) for (const d of s.seventh ? [0, 2, 4, 6] : [0, 2, 4]) this.note(s.pad, 'pad', this.hz((c + d) % 7, -1), t, bar * len * 0.96, 0.8);

      const bs = pitch(s.bass[k]);
      if (bs >= 0) this.note(s.low, 'bass', this.hz(c + [0, 4, 7, 2][bs], s.root < 60 ? -1 : -2), t, held(s.bass, k) * len * 0.92, human);

      const ar = pitch(s.arp[k]);
      if (ar >= 0) {
        const deg = c + [0, 2, 4, 7, 9][ar];
        this.note(s.pluck, 'arp', this.hz(deg, 0), t, len * 1.6, human * (sings ? 0.8 : 1.15));
        if (this.boost) this.note(s.pluck, 'arp', this.hz(deg, 1), t, len, human * 0.6);
      }

      const ld = sings ? pitch(part.notes[i]) : -1;
      if (ld >= 0) {
        const dur = held(part.notes, i) * len * 0.95;
        this.note(s.lead, 'lead', this.hz(ld), t, dur, human);
        if (s.form.slice(0, at).includes(key)) this.note(s.lead, 'lead', this.hz(ld - 5), t, dur, human * 0.4); // təkrarda ikinci səs
      }

      const kit = s.kit || [150, 1900, 7500], fill = b === 7 && k >= bar - 4;
      if (L.drum > 0.02) {
        if (s.k[k] === 'x') this.kick(t, kit[0], human);
        if (s.s[k] === 'x' || fill) this.hit('drum', t, 'bandpass', kit[1], 0.09, (fill ? 0.3 + 0.12 * (k - bar + 4) : 0.55) * human);
        if (s.r && s.r[k] === 'x') this.note('bell', 'drum', this.hz(4, 2), t, len, 0.1);
      }
      if (L.hat > 0.02 && s.h[k] === 'x') this.hit('hat', t, 'highpass', kit[2], k % 4 === 2 ? 0.05 : 0.025, human);
      if (L.alarm > 0.02 && k % 2 === 0) { // təhlükə: tələsik döyüntü
        this.note('pluck', 'alarm', this.hz(k % 4 ? 7 : 8, 0), t, len, k % 4 ? 0.7 : 1);
        if (k % 8 === 0) this.kick(t, 110, 0.7, 'alarm');
      }
    }

    note(kind, bus, f, t, dur, vol) {
      if (this.level[bus] < 0.02) return;
      const c = this.ctx, v = VOICE[kind];
      vol *= v.g || 1;
      const g = c.createGain(), end = t + Math.max(dur, v.a), stop = end + v.r * 6;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + v.a);
      g.gain.setTargetAtTime(vol * v.s, t + v.a, v.d);
      g.gain.setTargetAtTime(0, end, v.r);
      g.connect(this.bus[bus]);
      let into = g;
      if (v.cut) { into = c.createBiquadFilter(); into.type = 'lowpass'; into.frequency.value = Math.min(9000, f * v.cut); into.connect(g); }
      for (const [type, ratio, amp] of v.osc) {
        const o = c.createOscillator(), a = c.createGain();
        o.type = type; a.gain.value = amp;
        o.frequency.setValueAtTime(f * ratio * (v.scoop || 1), t);
        if (v.scoop) o.frequency.exponentialRampToValueAtTime(f * ratio, t + 0.06);
        if (v.vib && dur > 0.28) this.vib.connect(o.detune);
        o.connect(a).connect(into); o.start(t); o.stop(stop);
      }
    }
    kick(t, f, vol, bus) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.3, t + 0.11);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      o.connect(g).connect(this.bus[bus || 'drum']); o.start(t); o.stop(t + 0.28);
    }
    hit(bus, t, type, f, dur, vol) {
      const c = this.ctx, s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.noise; q.type = type; q.frequency.value = f; q.Q.value = 0.8;
      g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t, dur * 0.6);
      s.connect(q).connect(g).connect(this.bus[bus]); s.start(t, Math.random() * 0.5); s.stop(t + dur * 5);
    }
  }
  DQ.MODES = MODES;
  DQ.SONG_LIST = ['auto', ...Object.keys(SONGS)];
  DQ.Music = Music;
})(globalThis.DQ = globalThis.DQ || {});
