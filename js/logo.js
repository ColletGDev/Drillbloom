// Oyunun loqosu: hərflər xətlərdən qurulur, sonra torpaq, ot və filiz kimi piksel-piksel boyanır.
(function (DQ) {
  'use strict';
  const { hash2 } = DQ, CAP = 40; // baş hərfin hündürlüyü, piksel
  const WORDS = ['DRILL', 'BL*OM']; // '*' fırlanan çiçək qazıcıdır, "O" yerinə

  const arc = (cx, cy, rx, ry, a0, a1) => {
    const n = Math.ceil(Math.abs(a1 - a0) / 18), out = [];
    for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
    return out;
  };
  const STEM = [[0.15, 0.15], [0.15, 0.85]];
  // Hərf: [en, xətlər]. Vahid: 1 = hərfin hündürlüyü, y aşağı
  const GLYPH = {
    B: [0.8, [STEM, [[0.15, 0.15], ...arc(0.4, 0.32, 0.19, 0.17, -90, 90), [0.15, 0.49]], [[0.15, 0.49], ...arc(0.43, 0.67, 0.22, 0.18, -90, 90), [0.15, 0.85]]]],
    D: [0.82, [STEM, [[0.15, 0.15], ...arc(0.34, 0.5, 0.33, 0.35, -90, 90), [0.15, 0.85]]]],
    I: [0.3, [STEM]],
    L: [0.66, [STEM, [[0.15, 0.85], [0.52, 0.85]]]],
    M: [1.02, [[[0.15, 0.85], [0.15, 0.15], [0.51, 0.62], [0.87, 0.15], [0.87, 0.85]]]],
    O: [0.92, [arc(0.46, 0.5, 0.31, 0.35, 0, 360)]],
    R: [0.8, [STEM, [[0.15, 0.15], ...arc(0.4, 0.34, 0.22, 0.19, -90, 90), [0.15, 0.53]], [[0.36, 0.53], [0.65, 0.85]]]],
    '*': [0.98, []],
  };

  const smooth = (x, y, s) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return (hash2(i, j, s) * (1 - a) + hash2(i + 1, j, s) * a) * (1 - b) + (hash2(i, j + 1, s) * (1 - a) + hash2(i + 1, j + 1, s) * a) * b;
  };
  const hex = h => { const n = parseInt(h.slice(1), 16); return (0xff000000 | (n & 255) << 16 | (n & 0xff00) | n >> 16) >>> 0; };
  const tones = list => list.map(hex);
  const pick = (list, v) => list[Math.max(0, Math.min(list.length - 1, Math.floor(v * list.length)))];

  const DIRT = tones(['#65391f', '#784627', '#8b5530', '#9d653c']), GRASS = tones(['#2f6426', '#4f9434', '#79bf42', '#c0ea6c']);
  const LINE = hex('#170d12'), SIDE = hex('#4a2817'), GLOW = hex('#ffe9a0') & 0xffffff;
  const PETALS = tones(['#ff7fb2', '#ffd84a', '#ffffff', '#ff6a5a']), POLLEN = hex('#fff2a8');
  // hərflərin içindəki filizlər: [kölgə, orta, işıq]
  const GEMS = [['#8a4a26', '#d98a4e', '#ffc890'], ['#a86c1a', '#f2b632', '#fff0a0'], ['#1f4c9c', '#3f86e8', '#b4dcff'], ['#8a1836', '#e8405e', '#ffb4c0'], ['#2b7a78', '#6fe0d2', '#e8ffff'], ['#5a6a78', '#cfdce4', '#ffffff']].map(tones);

  // e: kənardan məsafə, lit: işıqlı üz (-1..1), up: üst kənar
  function soil(X, Y, e, lit, up, gems) {
    const rim = 0.9 + smooth(X / 3.5, Y / 3.5, 3) * 1.8 + Math.max(0, up) * 3.4;
    if (e < rim) return GRASS[e > rim - 1 ? 0 : lit > 0.35 && e < 2 ? 3 : lit > -0.35 ? 2 : 1];
    for (const [gx, gy, r, c] of gems) {
      const x = X - gx, y = Y - gy, d = Math.max(Math.abs(x) + Math.abs(y) * 0.45, Math.abs(y) + Math.abs(x) * 0.45) - r;
      if (d < 0) return x + y < -r * 0.45 ? c[2] : x + y > r * 0.55 ? c[0] : c[1];
      if (d < 1) return DIRT[0];
    }
    return e < rim + 1 ? DIRT[0] : pick(DIRT, hash2(X >> 1, Y >> 1, 5) * 0.65 + hash2(X, Y, 6) * 0.35);
  }
  function plant(put, x, y, r) { // ot və güllər
    if (r > 0.45) for (let k = 1; k <= 1 + r * 3; k++) put(x + (k > 2 && r > 0.7 ? 1 : 0), y - k, GRASS[k > 1 ? 3 : 2]);
    if (r > 0.955) {
      const c = pick(PETALS, (r - 0.955) / 0.045);
      for (const [a, b] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) put(x + a, y - 5 + b, c);
      put(x, y - 5, POLLEN);
    }
  }

  class Logo {
    // stacked: sözlər alt-alta (dik telefon), yoxsa bir sətirdə
    constructor(stacked) {
      const rows = stacked ? WORDS : [WORDS.join('')], pad = 16, letters = [];
      const wide = rows.map((row, r) => {
        let x = 0;
        [...row].forEach((ch, n) => {
          const i = letters.length, k = n || (r && stacked) ? 1 : 1.2, w = GLYPH[ch][0] * CAP * k;
          letters.push({ ch, i, r, k, x, y: (hash2(i, 1, 61) - 0.5) * 4 - (k - 1) * CAP * 0.62, a: (hash2(i, 2, 62) - 0.5) * 0.13, w });
          x += w + 1.5;
        });
        return x;
      });
      this.w = Math.ceil(Math.max(...wide)) + pad * 2; this.h = Math.ceil(rows.length * (CAP + 9)) + pad * 2 + 4;
      for (const l of letters) { l.x += (this.w - wide[l.r]) / 2; l.y += pad + 6 + l.r * (CAP + 9); }

      this.shine = []; this.sparks = []; this.next = 0;
      const img = new ImageData(this.w, this.h), out = new Uint32Array(img.data.buffer);
      for (const l of letters) {
        if (l.ch === '*') this.drill = { x: l.x + l.w / 2, y: l.y + CAP / 2, R: 4.2 };
        else this.letter(l, out);
      }
      this.front = this.layer(img);
      this.back = this.layer(this.halo(out));
    }

    layer(img) {
      const c = document.createElement('canvas'); c.width = this.w; c.height = this.h;
      c.getContext('2d').putImageData(img, 0, 0);
      return c;
    }

    letter(l, out) {
      const { w: W, h: H } = this, size = CAP * l.k, half = size * 0.128, segs = [];
      for (const line of GLYPH[l.ch][1]) for (let i = 1; i < line.length; i++) segs.push([line[i - 1], line[i]].flat().map(v => v * size));
      const x0 = Math.floor(l.x) - 8, y0 = Math.floor(l.y) - 14, w = Math.ceil(l.w) + 16, h = Math.ceil(size) + 34;
      const cos = Math.cos(l.a), sin = Math.sin(l.a), mx = l.w / 2, my = size / 2;
      const d = new Float32Array(w * h); // hərfin kənarına məsafə, içəridə mənfi
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const a = x + x0 - l.x - mx, b = y + y0 - l.y - my, px = a * cos + b * sin + mx, py = b * cos - a * sin + my;
        let m = 1e9;
        for (const [ax, ay, bx, by] of segs) {
          const vx = bx - ax, vy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy || 1)));
          m = Math.min(m, Math.hypot(px - ax - vx * t, py - ay - vy * t));
        }
        d[y * w + x] = m - half + (smooth((x + x0) / 3, (y + y0) / 3, 4) - 0.5) * 1.5;
      }
      const gems = [];
      for (let k = 0; k < 3; k++) {
        const s = segs[Math.floor(hash2(l.i, k, 71) * segs.length)], t = hash2(l.i, k, 72), x = l.x + s[0] + (s[2] - s[0]) * t, y = l.y + s[1] + (s[3] - s[1]) * t;
        if (gems.every(q => Math.hypot(q[0] - x, q[1] - y) > 9)) gems.push([Math.round(x), Math.round(y), (2.6 + hash2(l.i, k, 73) * 1.4) * 0.62, GEMS[Math.floor(hash2(l.i, k, 74) * GEMS.length)]]);
      }

      const px = new Uint32Array(w * h), put = (x, y, c) => { if (x >= 0 && y >= 0 && x < w && y < h) px[y * w + x] = c; };
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const n = y * w + x;
        if (d[n] <= 0) {
          const dx = d[n + 1] - d[n - 1], dy = d[n + w] - d[n - w], q = Math.hypot(dx, dy) || 1, lit = -dx / q * 0.5 - dy / q * 0.86, X = x + x0, Y = y + y0;
          px[n] = soil(X, Y, -d[n], lit, -dy / q, gems);
          if (lit > 0.5 && d[n] > -2 && hash2(X, Y, 81) > 0.7) this.shine.push([X, Y]);
        } else for (let k = 1; k <= 4 && y - k >= 0; k++) if (d[n - k * w] <= 0) { px[n] = SIDE; break; } // qalınlıq
      }
      for (let x = 1; x < w - 1; x++) for (let y = 1; y < h - 1; y++) {
        const n = y * w + x;
        if (d[n] <= 0 && d[n - w] > 0 && d[n - 1] < 1.5 && d[n + 1] < 1.5) plant(put, x, y, hash2(x + x0, y + y0, 91));
      }
      for (let pass = 0; pass < 2; pass++) { // iki pikselli kontur
        const src = px.slice();
        for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const n = y * w + x; if (!src[n] && (src[n - 1] || src[n + 1] || src[n - w] || src[n + w])) px[n] = LINE; }
      }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const X = x + x0, Y = y + y0;
        if (px[y * w + x] && X >= 0 && Y >= 0 && X < W && Y < H) out[Y * W + X] = px[y * w + x];
      }
    }

    // Hərflərin arxasındakı işıq: kənara doğru pillə-pillə sönür
    halo(out) {
      const { w: W, h: H, drill: s } = this, img = new ImageData(W, H), o = new Uint32Array(img.data.buffer), R = 13;
      let f = Float32Array.from(out, v => (v ? 1 : 0));
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x - s.x, y - s.y) < s.R * 5) f[y * W + x] = 1;
      for (let pass = 0; pass < 2; pass++) for (const step of [1, W]) {
        const q = new Float32Array(W * H);
        for (let i = 0; i < f.length; i++) { let sum = 0; for (let k = -R; k <= R; k += 2) sum += f[i + k * step] || 0; q[i] = sum / (R + 1); }
        f = q;
      }
      for (let i = 0; i < f.length; i++) {
        const x = i % W, y = i / W | 0, e = Math.min(1, x / 12, (W - x) / 12, y / 12, (H - y) / 12);
        o[i] = (GLOW | Math.round(Math.floor(Math.min(1, f[i] * 1.6) * e * 7 + ((x + y) & 1) * 0.5) / 7 * 0.16 * 255) << 24) >>> 0;
      }
      return img;
    }

    draw(g, time, dy) {
      const { drill: d } = this;
      g.clearRect(0, 0, this.w, this.h);
      g.globalAlpha = 0.82 + 0.18 * Math.sin(time * 1.6); g.drawImage(this.back, 0, dy); g.globalAlpha = 1;
      g.drawImage(this.front, 0, dy);
      const s = DQ.Drill.sprite({ tier: 3, R: d.R, face: -0.35, spin: time * 1.7, open: 1, heat: 0, grow: 1, time, up: {} }, 4);
      g.drawImage(s, Math.round(d.x - s.width / 2), Math.round(d.y - s.height / 2) + dy);
      if (time > this.next) { this.next = time + 0.28; this.sparks.push([...this.shine[Math.floor(Math.random() * this.shine.length)], time]); }
      this.sparks = this.sparks.filter(q => time - q[2] < 0.5);
      g.fillStyle = '#ffffff';
      for (const [x, y, t0] of this.sparks) { // parıltı
        const r = Math.round(Math.sin((time - t0) / 0.5 * Math.PI) * 3);
        g.fillRect(x - r, y + dy, r * 2 + 1, 1); g.fillRect(x, y + dy - r, 1, r * 2 + 1);
      }
    }
  }
  DQ.Logo = Logo;
})(globalThis.DQ = globalThis.DQ || {});
