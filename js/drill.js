// Qazıcının görünüşü: "Çiçək turbin". Vahid: 1 = qazıcının radiusu, +x = irəli.
// Mərhələ qazma səviyyəsindən asılıdır (DQ.DRILL_LV), hissələr isə alınan təkmilləşdirmələrdən.
(function (DQ) {
  'use strict';
  const S = 4; // 1 xana = 4 piksel
  const TAU = Math.PI * 2;

  // Pərlərin metalı oyundakı filizlərin sırasını izləyir
  // heat: sərt daşda nə qədər qızır
  const LOOKS = [
    { heat: 1, dark: '#573023', base: '#94563a', light: '#c08258', edge: '#d9b394', hull: '#b98434', hullD: '#7a5222', hullL: '#dcae58', trim: '#8a4a30', glass: '#9cc9c4', flame: ['#e8742a', '#ffd27a'] },
    { heat: 1, dark: '#7a3a20', base: '#cf7440', light: '#f5ab72', edge: '#ffdcb8', hull: '#efa22c', hullD: '#a5641a', hullL: '#ffce6e', trim: '#cf7440', glass: '#7fe3ea', flame: ['#ff8a2a', '#ffe08a'] },
    { heat: 1, dark: '#46515d', base: '#8b99a6', light: '#cbd7df', edge: '#ffffff', hull: '#f7b63c', hullD: '#a86c1a', hullL: '#ffdd86', trim: '#2b2422', glass: '#7fe3ea', flame: ['#ff8a2a', '#fff0b0'] },
    { heat: 0.8, dark: '#8a5512', base: '#e3a628', light: '#ffdc6c', edge: '#ff3f66', hull: '#b5303c', hullD: '#6e1826', hullL: '#e46460', trim: '#ffcf4a', glass: '#ffe9a8', flame: ['#ff4a3a', '#ffd27a'] },
    { heat: 0.5, dark: '#1d5a5a', base: '#46b39f', light: '#9cf0dc', edge: '#e8ffff', hull: '#dfe8ea', hullD: '#8398a0', hullL: '#ffffff', trim: '#35c4b4', glass: '#2f7fd6', flame: ['#3ac8ff', '#e0fbff'] },
    { heat: 0.4, dark: '#4b1a80', base: '#b24bf2', light: '#eda6ff', edge: '#ffffff', hull: '#2c1c4a', hullD: '#150c28', hullL: '#5a3f8c', trim: '#ff6cf0', glass: '#ffb8ff', flame: ['#c04bff', '#ffd6ff'], glow: true },
  ];
  // Hər mərhələnin ləçək sıraları: say, başlanğıc, uc, en, burulma, kənar, istiqamət, sürüşmə, rəng
  const ROWS = [
    [{ n: 3, r0: 0.4, r1: 1.12, w: 0.36, tw: 0, edge: 0, dir: 1 }],
    [{ n: 4, r0: 0.4, r1: 1.18, w: 0.36, tw: 0.1, edge: 0, dir: 1 }],
    [{ n: 5, r0: 0.4, r1: 1.24, w: 0.34, tw: 0.16, edge: 0.16, dir: 1 }],
    [{ n: 6, r0: 0.4, r1: 1.28, w: 0.32, tw: 0.14, edge: 0.18, dir: 1 },
      { n: 6, r0: 0.4, r1: 0.94, w: 0.2, tw: -0.08, edge: 0, dir: -1, off: 0.5, col: { base: '#b03048', light: '#f0667c', dark: '#5c1424' } }],
    [{ n: 8, r0: 0.45, r1: 1.32, w: 0.23, tw: 0.2, edge: 0.22, dir: 1 }],
    [{ n: 10, r0: 0.55, r1: 1.34, w: 0.18, tw: 0.22, edge: 0.2, dir: 1 },
      { n: 5, r0: 0.5, r1: 0.95, w: 0.14, tw: -0.12, edge: 0, dir: -1, col: { base: '#ff6cf0', light: '#ffd0ff', dark: '#8a2a9a' } }],
  ];

  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const memo = new Map();
  function mix(a, b, t) {
    t = Math.round(Math.max(0, Math.min(1, t)) * 16) / 16;
    if (!t) return a;
    const key = a + b + t;
    if (!memo.has(key)) {
      const p = rgb(a), q = rgb(b);
      memo.set(key, '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''));
    }
    return memo.get(key);
  }
  // Qızma: tünd narıncıdan ağ-sarıya, uclar daha isti
  const hot = (p, heat) => ({
    dark: mix(p.dark, '#8a1f0a', heat * 0.9), base: mix(p.base, '#ff5418', heat * 0.95),
    light: mix(p.light, '#ffb03a', heat), edge: mix(p.edge || '#ffffff', '#fff3b8', heat),
  });

  const spr = document.createElement('canvas');
  const g = spr.getContext('2d', { willReadFrequently: true });
  const disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const ring = (r0, r1, a0, a1, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r1, a0, a1); g.arc(0, 0, r0, a1, a0, true); g.closePath(); g.fill(); };
  const at = (a, fn) => { g.save(); g.rotate(a); fn(); g.restore(); };

  function petal(p, r0, r1, w, twist, edge) {
    const path = half => {
      const m = r0 + (r1 - r0) * 0.55;
      g.beginPath(); g.moveTo(r0, -w * 0.45);
      g.quadraticCurveTo(m, -w * 1.5, r1, twist);
      if (half) g.quadraticCurveTo(m, 0, r0, 0); else g.quadraticCurveTo(m + 0.08, w * 1.5, r0, w * 0.45);
      g.closePath();
    };
    g.fillStyle = p.base; path(false); g.fill();
    g.fillStyle = p.light; path(true); g.fill();
    if (edge) { g.save(); path(false); g.clip(); ring(r1 - edge, r1 + 0.3, -1, 1, p.edge); g.restore(); }
    rect(r0, -0.03, (r1 - r0) * 0.6, 0.06, p.dark);
  }

  function petals(p, o) {
    const len = (0.62 + 0.38 * o.open) * o.grow, wide = 0.7 + 0.3 * o.open;
    for (const row of ROWS[o.tier]) {
      const col = hot(row.col || p, o.heat);
      for (let i = 0; i < row.n; i++) {
        at(row.dir * o.spin + (i + (row.off || 0)) / row.n * TAU, () => petal(col, row.r0, row.r0 + (row.r1 - row.r0) * len, row.w * wide, row.tw, row.edge));
      }
    }
  }

  function thrusters(p, o) {
    const n = o.up.engine ? 3 : 1, x = -0.62;
    for (let i = 0; i < n; i++) {
      const y = (i - (n - 1) / 2) * 0.34;
      if (o.thrust) {
        const f = 0.18 + (o.up.engine ? 0.22 : 0.08) + Math.random() * 0.14;
        rect(x - 0.12 - f, y - 0.09, f, 0.18, p.flame[0]); rect(x - 0.12 - f * 0.5, y - 0.04, f * 0.5, 0.08, p.flame[1]);
      }
      rect(x - 0.16, y - 0.13, 0.34, 0.26, '#3c3436'); rect(x - 0.16, y - 0.13, 0.09, 0.26, '#8a8084');
    }
  }

  function hub(p, o) {
    const t = o.tier, r = 0.58, armor = o.up.armor;
    const lx = Math.cos(-o.face - 2.3) * 0.07, ly = Math.sin(-o.face - 2.3) * 0.07; // işıq həmişə sol-yuxarıdan düşür
    disc(0, 0, r + 0.07, '#1a100c');
    if (armor) for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.25; ring(r - 0.08, r + 0.13, a, a + 1.08, '#66727e'); ring(r + 0.05, r + 0.13, a, a + 1.08, '#b6c2cb'); }
    disc(0, 0, r - (armor ? 0.06 : 0), p.hullD);
    disc(lx, ly, r - 0.09, p.hull);
    disc(lx * 2.4, ly * 2.4, r - 0.27, p.hullL);
    if (t === 0) { rect(-0.42, 0.1, 0.24, 0.2, p.trim); rect(-0.36, -0.38, 0.12, 0.12, p.trim); }
    else if (t === 1) ring(0.4, 0.48, 0, TAU, p.trim);
    else if (t === 2) for (let i = 0; i < 8; i++) ring(0.38, 0.5, i * TAU / 8, i * TAU / 8 + 0.4, p.trim);
    else if (t === 3) ring(0.42, 0.5, 0, TAU, p.trim);
    else if (t === 4) for (let i = 0; i < 6; i++) at(i * TAU / 6, () => rect(0.34, -0.035, 0.18, 0.07, p.trim));
    else { ring(0.43, 0.5, 0, TAU, p.trim); for (let i = 0; i < 3; i++) at(o.time * -2 + i * TAU / 3, () => rect(0.3, -0.04, 0.16, 0.08, '#ffffff')); }
    disc(0.13, 0, 0.27, '#1a100c'); disc(0.13, 0, 0.2, o.dead ? '#4a6468' : p.glass);
    if (!o.dead) rect(0.04, -0.13, 0.1, 0.1, '#f4ffff');
  }

  function parts(o) {
    const up = o.up;
    for (const s of [-1, 1]) {
      if (up.tank) { rect(-0.55, s * 0.36 - 0.15, 0.48, 0.3, '#1a100c'); rect(-0.5, s * 0.36 - 0.1, 0.38, 0.2, '#6fae3e'); rect(-0.5, s * 0.36 - 0.1, 0.38, 0.07, '#b4e37a'); rect(-0.34, s * 0.36 - 0.1, 0.06, 0.2, '#1a100c'); }
      if (up.magnet) { rect(0.19, s * 0.42 - 0.14, 0.42, 0.28, '#1a100c'); rect(0.24, s * 0.42 - 0.09, 0.2, 0.18, '#e2374a'); rect(0.44, s * 0.42 - 0.09, 0.12, 0.18, '#f2f6f8'); }
    }
    const z = up.light ? 0.13 : 0.08;
    for (const s of up.light ? [-1, 1] : [0]) { disc(0.47, s * 0.17, z + 0.05, '#1a100c'); disc(0.47, s * 0.17, z, o.dead ? '#8a7a50' : '#fff3b0'); }
  }

  // o: { tier, R, face, spin, open, heat, grow, thrust, dead, time, up }
  // Qaytarır: hazır şəkil; bir xanası S pikseldir
  function sprite(o) {
    const p = LOOKS[o.tier], n = Math.ceil(o.R * 3.2 * S / 2) * 2;
    if (spr.width !== n) { spr.width = n; spr.height = n; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, n, n);
    g.translate(n / 2, n / 2); g.rotate(o.face); g.scale(S * o.R, S * o.R);
    petals(p, o); thrusters(p, o); hub(p, o); parts(o);

    // Təmiz piksel kənarı və tünd kontur
    const img = g.getImageData(0, 0, n, n), d = new Uint32Array(img.data.buffer), src = d.slice();
    const full = i => (src[i] >>> 24) > 120;
    for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
      const i = y * n + x;
      d[i] = full(i) ? src[i] | 0xff000000 : (full(i - 1) || full(i + 1) || full(i - n) || full(i + n)) ? 0xff0c101a : 0;
    }
    g.putImageData(img, 0, 0);
    return spr;
  }

  DQ.Drill = { S, LOOKS, sprite };
})(globalThis.DQ = globalThis.DQ || {});
