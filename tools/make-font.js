// Rəqəmlər üçün piksel şrift: aşağıdakı şəkillərdən TrueType düzəldib css/numbers.css-ə yazır.
// İşə sal: node tools/make-font.js
'use strict';
const fs = require('fs');
const path = require('path');
const PX = 100, EM = 1000, ASC = 800, DESC = 200; // 1 piksel = 100 vahid, 10 piksel = 1em

const GLYPHS = {
  0: '.####. ##..## ##..## ##..## ##..## ##..## .####.',
  1: '..##.. .###.. ..##.. ..##.. ..##.. ..##.. .####.',
  2: '.####. ##..## ....## ...##. ..##.. .##... ######',
  3: '.####. ##..## ....## ..###. ....## ##..## .####.',
  4: '...### ..#### .##.## ##..## ###### ....## ....##',
  5: '###### ##.... #####. ....## ....## ##..## .####.',
  6: '.####. ##.... ##.... #####. ##..## ##..## .####.',
  7: '###### ....## ...##. ..##.. ..##.. .##... .##...',
  8: '.####. ##..## ##..## .####. ##..## ##..## .####.',
  9: '.####. ##..## ##..## .##### ....## ....## .####.',
  $: '..##.. .##### ##.... .####. ....## #####. ..##..',
  '.': '.. .. .. .. .. ## ##',
  '%': '##...# ##..## ...##. ..##.. .##... ##..## #...##',
  '+': '...... ..##.. ..##.. ###### ..##.. ..##.. ......',
  '-': '.... .... .... #### .... .... ....',
  '/': '....## ....## ...##. ..##.. .##... ##.... ##....',
  '×': '...... ##..## .####. ..##.. .####. ##..## ......',
  '→': '....... ...##.. ....##. ####### ....##. ...##.. .......',
  K: '##..## ##.##. ####.. ###... ####.. ##.##. ##..##',
  M: '##...## ###.### ####### ##.#.## ##...## ##...## ##...##',
  B: '#####. ##..## ##..## #####. ##..## ##..## #####.',
  T: '###### ..##.. ..##.. ..##.. ..##.. ..##.. ..##..',
};

// Dolu xanaların sərhədi: daxili tərəflər bir-birini silir, qalanlar kontura düzülür
function outline(rows) {
  const edges = new Map(), key = (x, y) => x + ',' + y;
  const on = (x, y) => y >= 0 && y < 7 && rows[6 - y][x] === '#';
  const add = (x0, y0, x1, y1) => { const k = key(x0, y0); if (!edges.has(k)) edges.set(k, []); edges.get(k).push([x1, y1]); };
  for (let y = 0; y < 7; y++) for (let x = 0; x < rows[0].length; x++) if (on(x, y)) {
    if (!on(x - 1, y)) add(x, y, x, y + 1);
    if (!on(x, y + 1)) add(x, y + 1, x + 1, y + 1);
    if (!on(x + 1, y)) add(x + 1, y + 1, x + 1, y);
    if (!on(x, y - 1)) add(x + 1, y, x, y);
  }
  const loops = [];
  while (edges.size) {
    const start = edges.keys().next().value, pts = [];
    let [x, y] = start.split(',').map(Number), dx = 0, dy = 0;
    do {
      const k = key(x, y), list = edges.get(k);
      let i = 0; // künc-küncə toxunan xanalarda sağa dön ki, konturlar ayrı qalsın
      if (list.length > 1) i = Math.max(0, list.findIndex(p => (p[0] - x) === dy && (p[1] - y) === -dx));
      const [n] = list.splice(i, 1);
      if (!list.length) edges.delete(k);
      const ex = n[0] - x, ey = n[1] - y;
      if (ex !== dx || ey !== dy) pts.push([x * PX, y * PX]);
      dx = ex; dy = ey; [x, y] = n;
    } while (key(x, y) !== start);
    const a = pts[0], b = pts[1], z = pts[pts.length - 1]; // başlanğıc düz xəttin ortasındadırsa at
    if ((a[0] === b[0] && a[0] === z[0]) || (a[1] === b[1] && a[1] === z[1])) pts.shift();
    loops.push(pts);
  }
  return loops;
}

const u16 = (...v) => { const b = Buffer.alloc(v.length * 2); v.forEach((n, i) => b.writeUInt16BE(n & 0xffff, i * 2)); return b; };
const u32 = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((n, i) => b.writeUInt32BE(n >>> 0, i * 4)); return b; };
const pad = b => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4)]);
const sum = b => { let s = 0; const p = pad(b); for (let i = 0; i < p.length; i += 4) s = (s + p.readUInt32BE(i)) >>> 0; return s; };

function glyf(loops) {
  if (!loops.length) return Buffer.alloc(0);
  const pts = loops.flat(), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  let n = -1;
  const ends = loops.map(l => (n += l.length));
  const delta = i => pts.map((p, j) => p[i] - (j ? pts[j - 1][i] : 0));
  return pad(Buffer.concat([u16(loops.length, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)), u16(...ends), u16(0),
    Buffer.from(pts.map(() => 1)), u16(...delta(0)), u16(...delta(1))]));
}

const chars = Object.keys(GLYPHS).sort((a, b) => a.codePointAt(0) - b.codePointAt(0));
const list = [{ code: 0, adv: 600, loops: [] }, { code: 32, adv: 400, loops: [] }].concat(chars.map(c => {
  const rows = GLYPHS[c].split(' ');
  if (rows.length !== 7 || rows.some(r => r.length !== rows[0].length)) throw new Error('şəkil səhvdir: ' + c);
  return { code: c.codePointAt(0), adv: (rows[0].length + 1) * PX, loops: outline(rows) };
}));

const data = list.map(g => glyf(g.loops)), loca = [0];
data.forEach(d => loca.push(loca[loca.length - 1] + d.length));
const maxAdv = Math.max(...list.map(g => g.adv));

const segs = list.slice(1).map((g, i) => ({ code: g.code, id: i + 1 }));
const segCount = segs.length + 1, pow = Math.floor(Math.log2(segCount));
const cmapSub = Buffer.concat([
  u16(4, 16 + segCount * 8, 0, segCount * 2, 2 * (1 << pow), pow, 2 * segCount - 2 * (1 << pow)),
  u16(...segs.map(s => s.code), 0xffff), u16(0), u16(...segs.map(s => s.code), 0xffff),
  u16(...segs.map(s => s.id - s.code), 1), u16(...Array(segCount).fill(0)),
]);
const names = [[1, 'DQ Num'], [2, 'Regular'], [3, 'DQ Num'], [4, 'DQ Num'], [6, 'DQNum']].map(([id, s]) => [id, Buffer.from(s, 'utf16le').swap16()]);
let off = 0;
const nameTable = Buffer.concat([u16(0, names.length, 6 + names.length * 12),
  ...names.map(([id, b]) => { const r = u16(3, 1, 0x409, id, b.length, off); off += b.length; return r; }), ...names.map(n => n[1])]);

const tables = {
  'OS/2': Buffer.concat([u16(4, 600, 700, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0), Buffer.alloc(10), u32(1, 0, 0, 0), Buffer.from('DQAZ'),
    u16(0x40, 32, 0x2192, ASC, -DESC, 0, ASC, DESC), u32(1, 0), u16(500, 700, 0, 32, 1)]),
  cmap: Buffer.concat([u16(0, 1, 3, 1), u32(12), cmapSub]),
  glyf: Buffer.concat(data),
  head: Buffer.concat([u32(0x10000, 0x10000, 0, 0x5f0f3cf5), u16(0x0b, EM), Buffer.alloc(16), u16(0, 0, 700, 700, 0, 8, 2, 1, 0)]),
  hhea: Buffer.concat([u32(0x10000), u16(ASC, -DESC, 0, maxAdv, 0, 0, 700, 1, 0, 0, 0, 0, 0, 0, 0, list.length)]),
  hmtx: Buffer.concat(list.map(g => u16(g.adv, g.loops.length ? Math.min(...g.loops.flat().map(p => p[0])) : 0))),
  loca: u32(...loca),
  maxp: Buffer.concat([u32(0x10000), u16(list.length, Math.max(...list.map(g => g.loops.flat().length)), Math.max(...list.map(g => g.loops.length)), 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0)]),
  name: nameTable,
  post: Buffer.concat([u32(0x30000, 0), u16(-100, 50), u32(1, 0, 0, 0, 0)]),
};
const tags = Object.keys(tables).sort((a, b) => (a < b ? -1 : 1)), tp = Math.floor(Math.log2(tags.length));
let pos = 12 + tags.length * 16;
const dir = [u32(0x10000), u16(tags.length, 16 << tp, tp, tags.length * 16 - (16 << tp))], body = [];
let headPos = 0;
for (const t of tags) {
  const b = tables[t];
  if (t === 'head') headPos = pos;
  dir.push(Buffer.from(t), u32(sum(b), pos, b.length));
  body.push(pad(b)); pos += pad(b).length;
}
const font = Buffer.concat([...dir, ...body]);
font.writeUInt32BE((0xb1b0afba - sum(font)) >>> 0, headPos + 8);

const out = path.join(__dirname, '..', 'css', 'numbers.css');
fs.writeFileSync(out, `/* tools/make-font.js yaradır, əl ilə dəyişmə */\n@font-face { font-family: "DQ Num"; src: url(data:font/ttf;base64,${font.toString('base64')}) format("truetype"); }\n`);
console.log(out, font.length, 'bayt,', list.length, 'işarə');
