// İşə sal: node --test tests/logic.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/config.js');
require('../js/world.js');
require('../js/game.js');
require('../js/lang.js');
require('../js/i18n.js');
require('../js/icons.js');
const DQ = globalThis.DQ, { M, W, SURF } = DQ;

const count = (w, m) => w.c.reduce((n, v) => n + (v === m), 0);
const STILL = { x: 0, y: 0 };
function newGame(layer, over) {
  Math.random = DQ.rng(7);
  const s = DQ.newState();
  Object.assign(s, { layer: layer || 0, maxLayer: layer || 0, seed: 42 }, over);
  return new DQ.Game(s);
}
function carve(w, x0, y0, x1, y1, m) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) w.c[y * W + x] = m; }

test('eyni toxum eyni dünyanı yaradır, bütün qatlar yaranır', () => {
  for (let i = 0; i < 7; i++) {
    const a = DQ.World.generate(i, 5), b = DQ.World.generate(i, 5);
    assert.deepEqual(a.c, b.c);
    for (const [id] of a.layer.ores) assert.ok(count(a, M.ORE + DQ.ORE_INDEX[id]) > 40, `qat ${i + 1}: ${id} azdır`);
  }
});

test('kvota filizləri hər qatda bir şaxtaya sığır', () => {
  for (let i = 0; i < 5; i++) {
    const w = DQ.World.generate(i, 11);
    for (const [id, need] of w.layer.quota) {
      const it = DQ.ITEMS[id], ore = DQ.ORES[it.ore].id;
      assert.ok(w.layer.ores.some(o => o[0] === ore) || DQ.LAYERS[i - 1].ores.some(o => o[0] === ore), `qat ${i + 1}: ${ore} heç yerdə yoxdur`);
      if (w.layer.ores.some(o => o[0] === ore)) assert.ok(count(w, M.ORE + it.ore) >= need * (it.ingot ? 4 : 1), `qat ${i + 1}: ${ore} çatmır`);
    }
  }
});

test('su axanda itmir və çoxalmır, aşağı yığılır', () => {
  const w = DQ.World.generate(0, 3);
  carve(w, 20, 200, 180, 260, M.DIRT);
  carve(w, 60, 210, 140, 250, M.AIR);
  carve(w, 60, 210, 80, 225, M.WATER);
  const before = count(w, M.WATER);
  for (let i = 0; i < 900; i++) w.step(190, 265);
  assert.equal(count(w, M.WATER), before);
  let low = 0;
  for (let y = 244; y <= 250; y++) for (let x = 60; x <= 140; x++) low += w.c[y * W + x] === M.WATER;
  assert.ok(low > 300, 'su dibə yayılmayıb: ' + low);
});

test('su ilə lava obsidian yaradır', () => {
  const w = DQ.World.generate(1, 3);
  carve(w, 60, 210, 100, 250, M.DIRT);
  carve(w, 70, 220, 90, 240, M.AIR);
  carve(w, 70, 236, 90, 240, M.LAVA);
  carve(w, 70, 220, 90, 224, M.WATER);
  for (let i = 0; i < 400; i++) w.step(200, 255);
  assert.ok(count(w, M.OBSIDIAN) > 10);
});

test('yaddaş: dünya itkisiz yazılıb oxunur', () => {
  const g = newGame(3);
  for (let i = 0; i < 300; i++) g.update({ x: 0.2, y: 1 });
  const p = JSON.parse(JSON.stringify(g.world.pack()));
  assert.deepEqual(DQ.World.unpack(p).c, g.world.c);
  assert.ok(JSON.stringify(p).length < 400000, 'yaddaş çox böyükdür');
});

test('yanacaq bitəndə də yuxarı qazıb çıxmaq olur', () => {
  const g = newGame(0);
  carve(g.world, 60, SURF + 30, 140, SURF + 120, M.STONE);
  g.s.py = SURF + 80; g.s.fuel = 0;
  let t = 0;
  while (!g.docked && t < 60 * 240) { g.update({ x: 0, y: -1 }); t++; }
  assert.ok(g.docked, 'ilişib qaldı');
});

test('obsidianın içində də ilişmir, zəif qazma ilə son qatda da', () => {
  const g = newGame(4);
  const x = g.s.px | 0, y = SURF + 40;
  carve(g.world, x - 9, y - 9, x + 9, y + 9, M.OBSIDIAN);
  g.s.py = y; g.s.fuel = 0;
  let t = 0;
  while (g.s.py > y - 12 && t < 60 * 180) { g.update({ x: 0, y: -1 }); t++; }
  assert.ok(g.s.py <= y - 12, 'obsidiandan çıxa bilmədi');
});

test('filiz toplanır, yük həddini aşmır, evdə boşalır və satılır', () => {
  const g = newGame(0);
  carve(g.world, 80, SURF + 4, 120, SURF + 40, M.ORE);
  for (let i = 0; i < 60 * 12; i++) { g.update({ x: 0, y: 1 }); assert.ok(g.cargoCount <= g.st.cargo); }
  assert.equal(g.cargoCount, g.st.cargo);
  g.home('rescue');
  assert.equal(g.s.store.coal, 25);
  assert.ok(g.sellAll() > 0);
  assert.equal(g.s.store.coal, undefined);
  assert.ok(g.s.lv > 0);
});

test('soba: 4 filiz + 1 kömür = 1 külçə, böyük dt ilə də', () => {
  const g = newGame(0);
  g.s.up.furnace = 1; g.recalc();
  g.s.store = { copper: 41, coal: 6 };
  assert.equal(g.furnace(7200), 6);
  assert.deepEqual(g.s.store, { copper: 17, copper_i: 6 });
  g.s.store.coal = 100;
  assert.equal(g.furnace(7200), 4);
  assert.equal(g.s.store.copper, 1);
  g.s.smelt.copper = false; g.s.store.copper = 40;
  assert.equal(g.furnace(100), 0);
});

test('kvota layı açır, dibi deşəndə növbəti qat başlayır', () => {
  const g = newGame(0);
  assert.equal(g.goLayer(1), false);
  g.s.store = { coal: 500, copper: 500 };
  g.deliver();
  assert.ok(g.s.quotaDone);
  assert.equal(g.s.store.coal, 500 - 280);
  assert.ok(count(g.world, M.SEAL) > 0);
  g.s.py = g.world.H - 16; g.s.fuel = 999;
  for (let i = 0; i < 60 * 60 && g.s.layer === 0; i++) g.update({ x: 0, y: 1 });
  assert.equal(g.s.layer, 1);
  assert.equal(g.s.maxLayer, 1);
  assert.equal(g.s.quotaDone, false);
  assert.ok(g.docked);
});

test('bağlı lay kvotasız deşilmir', () => {
  const g = newGame(0);
  g.s.py = g.world.H - 16; g.s.up.power = 40; g.recalc(); g.s.fuel = 999;
  for (let i = 0; i < 600; i++) g.update({ x: 0, y: 1 });
  assert.equal(g.s.layer, 0);
  assert.ok(g.events.some(e => e.type === 'sealed'));
});

test('lava gövdəni əridir, yük itir, oyunçu evdə oyanır', () => {
  const g = newGame(3);
  carve(g.world, 80, SURF + 20, 120, SURF + 60, M.LAVA);
  g.s.py = SURF + 40; g.docked = false; g.s.cargo = { gold: 10 };
  for (let i = 0; i < 60 * 20 && !g.docked; i++) g.update(STILL);
  assert.ok(g.docked);
  assert.equal(g.s.store.gold || 0, 0);
  assert.equal(g.s.hull, g.st.hull);
});

test('qazıcının görünüşü 5, 10, 15, 20 və 30-cu səviyyədə dəyişir', () => {
  const change = [];
  for (let lv = 1; lv <= 60; lv++) if (DQ.drillTier(lv) !== DQ.drillTier(lv - 1)) change.push(lv);
  assert.deepEqual(change, [5, 10, 15, 20, 30]);
  for (let i = 0; i < DQ.DRILL_LV.length; i++) assert.ok(DQ.STRINGS.az['tier' + i]);
});

test('promokod pul verir, səhv kod heç nə vermir', () => {
  const g = newGame(0);
  assert.equal(g.promo('RamalinL1L5'), false);
  assert.equal(g.promo(''), false);
  assert.equal(g.promo('constructor'), false);
  assert.equal(g.s.money, 0);
  assert.equal(g.promo('RamalınL1L5onurğası'), true);
  assert.equal(g.s.money, 999999);
  assert.ok(g.events.some(e => e.type === 'promo' && e.b === 'GAMEMODE ON'));
  assert.equal(g.promo('  ramalınl1l5onurğası '), true);
});

test('bütün dillərdə eyni açarlar və eyni {0} yerləri var', () => {
  const az = DQ.STRINGS.az;
  assert.ok(DQ.LANGS.length >= 8);
  for (const l of DQ.LANGS) {
    const s = DQ.STRINGS[l];
    assert.ok(DQ.LANG_NAMES[l], l);
    assert.deepEqual(Object.keys(s).sort(), Object.keys(az).sort(), l);
    for (const k of Object.keys(az)) {
      assert.ok(s[k].trim(), l + '.' + k);
      assert.equal(s[k].includes('{0}'), az[k].includes('{0}'), l + '.' + k);
    }
  }
  assert.equal(DQ.guessLang(['tr-TR', 'en']), 'tr');
  assert.equal(DQ.guessLang(['ja', 'zz']), 'en');
  assert.equal(DQ.guessLang(undefined), 'en');
});

test('gün dövrü dolanır, ayarlarda sabitlənən vaxt dəyişmir', () => {
  for (let p = 0; p < 3 * DQ.DAY_SEC; p += 7) { const t = DQ.dayTime('auto', p); assert.ok(t >= 0 && t < 1); }
  assert.ok(Math.abs(DQ.dayTime('auto', 10) - DQ.dayTime('auto', 10 + DQ.DAY_SEC)) < 1e-9);
  for (const m of ['dawn', 'day', 'sunset', 'night']) assert.equal(DQ.dayTime(m, 5), DQ.dayTime(m, 500));
});

test('ikonların sətirləri bərabərdir və hər təkmilləşdirmənin ikonu var', () => {
  for (const [name, [pal, rows]] of Object.entries(DQ.ICONS)) for (const r of rows) {
    assert.equal(r.length, rows.length, name + ': ' + r);
    for (const ch of r) assert.ok('.#okw'.includes(ch) || pal[ch], name + ' rəng: ' + ch);
  }
  for (const id of Object.keys(DQ.UPGRADES)) assert.ok(DQ.ICONS[id], id);
});
