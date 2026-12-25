// İkonları koddan yaradır (asılılıq yoxdur): node tools/make-icons.js
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const N = 32;

// Çiçək turbin: 6 qızıl ləçək, yaqut uclar, ortada kabina
function shape(x, y) {
  const cx = x - 15.5, cy = y - 15.5, d = Math.hypot(cx, cy);
  if (Math.hypot(cx, cy - 1) < 2.4) return cx < -0.4 && cy < 0.4 ? [244, 255, 255] : [127, 227, 234];
  if (Math.hypot(cx, cy - 1) < 3.6) return [42, 26, 20];
  if (d < 4.8) return cx + cy < -2 ? [255, 221, 134] : [247, 182, 60];
  if (d < 6) return [168, 108, 26];
  if (d < 7) return [26, 16, 12];
  const step = Math.PI / 3, t = Math.atan2(cy, cx) - (d - 7) * 0.045 + step / 2;
  const side = d * Math.sin(((t % step) + step) % step - step / 2), wide = 3.5 * Math.sin(Math.PI * Math.min(1, (d - 3.5) / 11.5));
  if (d < 15 && Math.abs(side) < wide) return d > 12.4 ? [255, 63, 102] : side < 0 ? [255, 220, 108] : [227, 166, 40];
  return null;
}
function pixel(x, y) {
  const c = shape(x, y);
  if (c) return c;
  if (shape(x - 1, y) || shape(x + 1, y) || shape(x, y - 1) || shape(x, y + 1)) return [26, 16, 12];
  const k = 0.9 + (((x >> 1) * 7 + (y >> 1) * 13) % 5) * 0.05;
  return [98 * k, 58 * k, 40 * k];
}
const TABLE = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => { let c = 0xffffffff; for (const v of b) c = TABLE[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc(body), body.length + 4);
  return out;
}
for (const size of [192, 512]) {
  const raw = Buffer.alloc((size * 3 + 1) * size), z = size / N;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const c = pixel(Math.floor(x / z), Math.floor(y / z)), o = y * (size * 3 + 1) + 1 + x * 3;
    for (let k = 0; k < 3; k++) raw[o + k] = Math.min(255, c[k]);
  }
  const head = Buffer.alloc(13); head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head[8] = 8; head[9] = 2;
  fs.writeFileSync(path.join(__dirname, '..', 'icons', `icon-${size}.png`), Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]));
}
