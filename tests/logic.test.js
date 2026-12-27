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
require('../js/music.js');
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

test('eyni toxum eyni dünyanı yaradır və yeni filizləri damarlaşdırır', () => {
  const landmarks = new Set();
  for (let i = 0; i < 7; i++) {
    for (let seed = 1; seed <= 11; seed++) {
      const a = DQ.World.generate(i, seed), b = DQ.World.generate(i, seed);
      assert.deepEqual(a.c, b.c);
      assert.deepEqual(a.landmarks, b.landmarks);
      for (const site of a.landmarks) landmarks.add(site.kind);
      if (seed === 5) for (const [id] of a.layer.ores) assert.ok(count(a, M.ORE + DQ.ORE_INDEX[id]) > 40, `qat ${i + 1}: ${id} azdır`);
    }
  }
  assert.deepEqual([...landmarks].sort(), ['fossil', 'geode', 'meteor', 'outpost', 'shaft']);
  for (const id of ['tin', 'amber', 'cobalt', 'amethyst', 'meteorite']) {
    assert.ok(DQ.ITEMS[id]);
    assert.ok(DQ.ORE_INDEX[id] >= 10);
  }
});

test('kvota filizləri hər qatda bir şaxtaya sığır', () => {
  for (let i = 0; i < 5; i++) {
    const w = DQ.World.generate(i, 11);
    for (const [id, need] of w.layer.quota) {
      const it = DQ.ITEMS[id], ore = DQ.ORES[it.ore].id;
      assert.ok(w.layer.ores.some(o => o[0] === ore) || DQ.LAYERS[i - 1].ores.some(o => o[0] === ore), `qat ${i + 1}: ${ore} heç yerdə yoxdur`);
      if (w.layer.ores.some(o => o[0] === ore)) assert.ok(count(w, M.ORE + it.ore) * DQ.ORE_YIELD >= need * (it.ingot ? 4 : 1), `qat ${i + 1}: ${ore} çatmır`);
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

test('ekspedisiya dərinləşdikcə mükafatı artırır və hər qatda güc seçimi verir', () => {
  const g = newGame(0);
  assert.equal(g.startExpedition(), true);
  const firstSeed = g.world.seed;
  assert.equal(g.startExpedition(), false);
  assert.equal(g.s.expedition.multiplier, 2);
  assert.equal(g.s.expedition.pending.length, 3);
  assert.equal(g.chooseExpeditionPower(g.s.expedition.pending[0]), true);
  g.s.py = DQ.SURF + 45 * DQ.CPM; g.update({ x: 0, y: 0 });
  assert.equal(g.s.expedition.multiplier, 2);
  g.s.maxLayer = 1; g.s.quotaDone = true;
  assert.equal(g.goLayer(1), true);
  assert.notEqual(g.world.seed, firstSeed);
  assert.equal(g.s.expedition.pending.length, 3);
  const power = g.s.expedition.pending[0];
  assert.equal(g.chooseExpeditionPower(power), true);
  assert.equal(g.chooseExpeditionPower(power), false);
  assert.equal(g.s.expedition.pending.length, 0);
});

test('ekspedisiya yükü yalnız təhlükəsiz qayıdışda götürür; ölümdə itir', () => {
  const g = newGame(0);
  g.startExpedition();
  g.chooseExpeditionPower('power');
  g.s.expedition.multiplier = 3;
  g.s.cargo = { copper: 10 };
  const money = g.s.money;
  const expectedBonus = Math.round(10 * g.price('copper').each * 2);
  g.docked = true;
  assert.equal(g.returnExpedition(), true);
  assert.equal(g.s.store.copper, 10);
  assert.equal(g.s.money, money + expectedBonus);
  assert.equal(g.s.expedition.active, false);

  g.startExpedition();
  g.chooseExpeditionPower('power');
  g.s.cargo = { copper: 7 };
  g.home('dead');
  assert.equal(g.s.store.copper, 10);
  assert.equal(g.s.cargo.copper, undefined);
  assert.equal(g.s.expedition.active, false);
});

test('dinamit tunel açır, boru da suyu lava sahəsinə köçürür', () => {
  const g = newGame(0);
  g.docked = false; g.s.py = SURF + 30; g.face = 0;
  const tx = Math.floor(g.s.px + g.st.radius + 3), ty = Math.floor(g.s.py);
  carve(g.world, tx - 3, ty - 3, tx + 3, ty + 3, M.DIRT);
  g.s.tools.dynamite = 1;
  assert.equal(g.useTool('dynamite'), true);
  assert.equal(g.s.tools.dynamite, 0);
  assert.ok(g.world.c.slice((ty - 2) * W + tx - 2, (ty - 2) * W + tx + 3).some(m => m === M.AIR));
  g.world.c[ty * W + tx + 2] = M.WATER;
  g.world.c[ty * W + tx] = M.AIR;
  assert.equal(g.useTool('pipe'), true);
  assert.equal(g.world.c[ty * W + tx], M.WATER);
});

test('qazma səsi canavarı oyadır, lava onu məhv edir', () => {
  const g = newGame(1);
  g.startExpedition();
  g.chooseExpeditionPower('power');
  g.docked = false; g.s.py = SURF + 40; g.s.noise = 125;
  g.update(STILL);
  assert.ok(g.s.monster);
  const m = g.s.monster;
  g.world.c[Math.floor(m.y) * W + Math.floor(m.x)] = M.LAVA;
  g.updateMonster(DQ.DT);
  assert.equal(g.s.monster, null);
  assert.ok(g.events.some(e => e.type === 'monsterlava'));
});

test('tunel qazıcısı filizi saxlayır, qəsəbə evi filizlə və pulla tikilir', () => {
  const g = newGame(0);
  g.docked = false; g.s.py = SURF + 20; g.s.money = 2000;
  carve(g.world, g.s.px - 5, SURF + 10, g.s.px + 5, SURF + 30, M.AIR);
  assert.equal(g.placeMachine('drill'), true);
  const machine = g.s.machines[0];
  carve(g.world, machine.x - 3, machine.y - 3, machine.x + 3, machine.y + 3, M.AIR);
  g.world.c[machine.y * W + machine.x + 1] = M.ORE + DQ.ORE_INDEX.copper;
  assert.equal(g.simulateFactories(6), 1);
  assert.equal(g.s.store.copper, 1);
  g.docked = true; g.s.store.copper = 21; g.s.store.iron = 10;
  assert.equal(g.buildHouse(), true);
  assert.equal(g.s.town.houses, 1);
  assert.ok(g.s.town.skills.includes('power'));
  assert.ok(g.st.power > DQ.stats(g.s.up, g.s.lv).power);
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

test('yanacaq iksiri anbardan birini götürüb çəni tam doldurur', () => {
  const g = newGame(0);
  g.s.store.potion_fuel = 2;
  g.s.fuel = 1;
  assert.equal(g.drink('potion_fuel'), true);
  assert.equal(g.s.fuel, g.st.fuel);
  assert.equal(g.s.store.potion_fuel, 1);
  assert.equal(g.sell('potion_fuel'), 0);
  assert.equal(g.sellable(), 0);
  assert.equal(g.sellAll(), 0);
  assert.equal(g.s.store.potion_fuel, 1);
  assert.equal(g.drink('potion_fuel'), true);
  assert.equal(g.s.store.potion_fuel, undefined);
  assert.equal(g.drink('potion_fuel'), false);
});

test('möhkəmlik iksiri gövdəni yarıya qaytarır, artıq çoxdursa azaltmır', () => {
  const g = newGame(0);
  g.s.store.potion_hull = 2;
  g.s.hull = 1;
  assert.equal(g.drink('potion_hull'), true);
  assert.equal(g.s.hull, g.st.hull / 2);
  g.s.hull = g.st.hull * 0.8;
  assert.equal(g.drink('potion_hull'), true);
  assert.equal(g.s.hull, g.st.hull * 0.8);
  assert.equal(g.s.store.potion_hull, undefined);
});

test('sürət iksiri 30 saniyəlik effekti aktivləşdirir və vaxtla bitir', () => {
  const g = newGame(0);
  g.s.store.potion_speed = 1;
  assert.equal(g.drink('potion_speed'), true);
  assert.equal(g.s.effects.speed, 30);
  g.update({ x: 0, y: 0 });
  assert.ok(g.s.effects.speed < 30 && g.s.effects.speed > 29.9);
  g.s.effects.speed = 0.001;
  g.update({ x: 0, y: 0 });
  assert.equal(g.s.effects.speed, 0);
});

test('yük iksiri tutumu 5 artırır və 60 saniyəlik effekti saxlayır', () => {
  const g = newGame(0);
  g.s.store.potion_cargo = 1;
  g.st.cargo = 1;
  assert.equal(g.drink('potion_cargo'), true);
  assert.equal(g.s.effects.cargo, 60);
  g.bits = Array.from({ length: 6 }, () => ({
    age: 1, x: g.s.px, y: g.s.py, vx: 0, vy: 0, ore: 0, rest: false,
  }));
  g.updateBits();
  assert.equal(g.cargoCount, 6);
});

test('maqnit iksiri uzaqdakı filizi 30 saniyə qazıcıya çəkir', () => {
  const g = newGame(0);
  g.s.store.potion_magnet = 1;
  g.st.magnet = 1;
  assert.equal(g.drink('potion_magnet'), true);
  assert.equal(g.s.effects.magnet, 30);
  const ore = { age: 1, x: g.s.px + 15, y: g.s.py, vx: 0, vy: 0, ore: 0, rest: false };
  const start = ore.x;
  g.bits.push(ore);
  g.updateBits();
  assert.ok(ore.x < start);
});

test('soyutma iksiri 45 saniyə lava zərərini yarıya endirir', () => {
  const g = newGame(3);
  g.s.store.potion_cooling = 1;
  assert.equal(g.drink('potion_cooling'), true);
  assert.equal(g.s.effects.cooling, 45);
  carve(g.world, 75, SURF + 20, 125, SURF + 70, M.LAVA);
  g.s.py = SURF + 40; g.docked = false;
  const before = g.s.hull;
  g.update(STILL);
  const damage = before - g.s.hull;
  const fullDamage = (1 / 60) * 26 * (1 - g.st.heat) * Math.min(1, g.inLava / 8);
  assert.ok(damage > 0);
  assert.ok(Math.abs(damage - fullDamage * 0.5) < 1e-6);
});

test('sakitlik iksiri 30 saniyə su və lava axın addımlarını azaldır', () => {
  const g = newGame(0);
  g.s.store.potion_calm = 1;
  assert.equal(g.drink('potion_calm'), true);
  assert.equal(g.s.effects.calm, 30);
  const y = 250, x = 100, i = y * W + x;
  g.world.c.fill(M.AIR, y * W, (y + 2) * W);
  g.world.c[i] = M.WATER;
  g.world.live[y] = 1;
  g.world.tick = 1;
  g.s.py = y; g.docked = false;
  g.update(STILL);
  assert.equal(g.world.c[i], M.WATER);
  g.update(STILL);
  assert.equal(g.world.c[i + W], M.WATER);
});

test('gözləmə iksiri sifarişə 60 saniyə əlavə edir və sifariş olmayanda saxlanır', () => {
  const g = newGame(0);
  g.s.store.potion_patience = 1;
  assert.equal(g.drink('potion_patience'), false);
  assert.equal(g.s.store.potion_patience, 1);
  g.s.order = { items: [], pay: 10, until: g.s.play + 5, warned: false };
  assert.equal(g.drink('potion_patience'), true);
  assert.equal(g.s.order.until, g.s.play + 65);
  assert.equal(g.s.store.potion_patience, undefined);
});

test('parıltı iksiri 60 saniyəlik xəzinə və nadir filiz görünüşünü aktivləşdirir', () => {
  const g = newGame(0);
  g.s.store.potion_glow = 1;
  assert.equal(g.drink('potion_glow'), true);
  assert.equal(g.s.effects.glow, 60);
  const index = 100 * W + 100;
  g.world.c[index] = M.ORE + DQ.ORE_INDEX.amber;
  g.world.seen[index] = 0;
  assert.equal(g.isRareRevealed(index), true);
  g.world.c[index] = M.ORE + DQ.ORE_INDEX.copper;
  assert.equal(g.isRareRevealed(index), false);
  g.s.effects.glow = 0;
  g.world.c[index] = M.ORE + DQ.ORE_INDEX.amber;
  assert.equal(g.isRareRevealed(index), false);
});

test('ehtiyat iksiri bir ölümü qoruyur, sonra birdəfəlik təsir bitir', () => {
  const g = newGame(0);
  g.s.store.potion_reserve = 1;
  assert.equal(g.drink('potion_reserve'), true);
  assert.equal(g.s.reserve, true);
  g.s.cargo = { copper: 10 };
  g.home('dead');
  assert.equal(g.s.store.copper, 10);
  assert.equal(g.s.reserve, false);
  g.s.cargo = { copper: 5 };
  g.home('dead');
  assert.equal(g.s.store.copper, 10);
  assert.equal(g.s.cargo.copper, undefined);
});

test('ehtiyat iksiri ekspedisiyada yükü qoruyub seferi bitirir', () => {
  const g = newGame(0);
  g.startExpedition();
  g.chooseExpeditionPower('power');
  g.s.store.potion_reserve = 1;
  assert.equal(g.drink('potion_reserve'), true);
  g.s.cargo = { copper: 10 };
  g.home('dead');
  assert.equal(g.s.store.copper, 10);
  assert.equal(g.s.cargo.copper, undefined);
  assert.equal(g.s.reserve, false);
  assert.equal(g.s.expedition.active, false);
});

test('iksirlər sandıqdan və nadir satış bonusu kimi düşür', () => {
  const g = newGame(0), c = g.world.chests[0], original = Math.random;
  Math.random = () => 0;
  try { g.loot(c); } finally { Math.random = original; }
  assert.equal(g.s.store.potion_fuel, 1);
  assert.ok(g.events.some(e => e.type === 'chest' && e.a === 'potion' && e.b === 'potion_fuel'));

  g.s.store.coal = 2;
  Math.random = () => 0;
  try { assert.ok(g.sell('coal') > 0); } finally { Math.random = original; }
  assert.equal(g.s.store.potion_fuel, 2);
  assert.ok(g.events.some(e => e.type === 'potiondrop' && e.a === 'fuel'));
});

test('soba: 4 filiz + 1 kömür = 1 külçə, böyük dt ilə də', () => {
  const g = newGame(0);
  g.s.up.furnace = 1; g.recalc();
  g.s.store = { copper: 41, coal: 6 };
  assert.equal(g.furnace(7200), 0, 'atılmayan filiz əriməsin');
  assert.equal(g.load('copper'), 6);
  assert.deepEqual(g.s.store, { copper: 17 });
  assert.equal(g.furnace(7200), 6);
  assert.deepEqual(g.s.store, { copper: 17, copper_i: 6 });
  assert.deepEqual(g.s.fire, {});
  assert.equal(g.load('copper'), 0, 'kömürsüz atmaq olmaz');
});

test('soba: atılan filiz satılmır, geri götürüləndə itmir, bahalısı birinci əriyir', () => {
  const g = newGame(0);
  g.s.store = { copper: 40, coal: 30 };
  assert.equal(g.load('copper', 1), 0, 'soba tikilməyib');
  g.s.up.furnace = 1; g.recalc();
  assert.equal(g.load('coal'), 0, 'kömür özü ərimir');
  g.s.store = { copper: 40, iron: 9, ruby: 8, coal: 11 };
  assert.deepEqual(g.loadAll(), { iron: 2, copper: 9 });
  assert.deepEqual(g.s.store, { copper: 4, iron: 1, ruby: 8 });
  g.sellAll();
  assert.deepEqual(g.s.fire, { iron: 2, copper: 9 });
  assert.equal(Math.round(g.smeltLeft), Math.round(11 / g.st.smelt));
  assert.equal(g.furnace(2 / g.st.smelt + 0.01), 2);
  assert.equal(g.s.store.iron_i, 2);
  assert.equal(g.unload('copper'), 9);
  assert.equal(g.s.store.copper, 36); assert.equal(g.s.store.coal, 9);
  assert.equal(g.furnace(100), 0);
});

test('kəşfiyyat dəsti sonar, istilik sipəri, yanacaq qənaəti və dronu gücləndirir', () => {
  const g = newGame(2), base = DQ.stats(g.s.up, g.s.lv);
  const upgraded = Object.assign({}, g.s.up, { sonar: 1, thermal: 1, recycler: 1, drone: 1 });
  const next = DQ.stats(upgraded, g.s.lv);
  assert.ok(next.sonar > 0);
  assert.ok(next.heat > base.heat);
  assert.ok(next.fuelUse < base.fuelUse);
  assert.ok(next.cargo > base.cargo);
  assert.ok(next.magnet > base.magnet);

  g.s.up.sonar = 1; g.recalc();
  const x = Math.floor(g.s.px + 10), y = Math.floor(SURF + 90), i = y * W + x;
  g.world.c[i] = M.ORE + DQ.ORE_INDEX.amethyst; g.world.seen[i] = 0;
  g.s.py = y;
  assert.ok(g.scanSonar() > 0);
  assert.equal(g.world.seen[i], 255);
});

test('kəşf yerləri gündəliyə bir dəfə düşür, dünya yaddaşında qalır', () => {
  const g = newGame(2), site = { kind: 'geode', x: g.s.px, y: g.s.py };
  g.world.landmarks = [site];
  const before = g.s.xp;
  g.updateLandmarks();
  const after = g.s.xp;
  g.updateLandmarks();
  assert.equal(g.s.sites.geode, true);
  assert.ok(after > before);
  assert.equal(g.s.xp, after);
  assert.deepEqual(DQ.World.unpack(JSON.parse(JSON.stringify(g.world.pack()))).landmarks, [site]);
});

test('kristal çiçəklənməsi və yeraltı titrəyişlər vaxtlı, faydalı hadisələrdir', () => {
  const g = newGame(2);
  g.docked = false;
  g.eventTimer = 0;
  g.updateEvent(DQ.DT);
  assert.ok(['bloom', 'tremor'].includes(g.event));
  assert.equal(g.eventLeft, 20);
  assert.ok(g.events.some(e => e.type === 'event' && e.a === g.event));
  g.updateEvent(21);
  assert.equal(g.event, '');
});

test('kvota layı açır, dibi deşəndə növbəti qat başlayır', () => {
  const g = newGame(0);
  assert.equal(g.goLayer(1), false);
  g.s.store = { coal: 500, copper: 500 };
  g.deliver();
  assert.ok(g.s.quotaDone);
  assert.equal(g.s.store.coal, 500 - DQ.LAYERS[0].quota[0][1]);
  assert.ok(count(g.world, M.SEAL) > 0);
  g.s.py = g.world.H - 16; g.s.fuel = 999;
  for (let i = 0; i < 60 * 60 && g.s.layer === 0; i++) g.update({ x: 0, y: 1 });
  assert.equal(g.s.layer, 1);
  assert.equal(g.s.maxLayer, 1);
  assert.equal(g.s.quotaDone, false);
  assert.ok(g.docked);
});

test('ən dərin qata çatmaq səviyyəni və təkmilləşdirmələri sıfırlayıb daimi prestij gücü verir', () => {
  const g = newGame(4, { layer: 4, maxLayer: 4, quotaDone: true, lv: 30, xp: 12, money: 9876, store: { diamond: 42 } });
  Object.assign(g.s.up, { power: 3, tank: 2, furnace: 1 });
  g.recalc();
  assert.ok(g.goLayer(DQ.LAYERS.length));
  assert.equal(g.s.prestige, 1);
  assert.equal(g.s.lv, 0);
  assert.equal(g.s.xp, 0);
  assert.ok(Object.values(g.s.up).every(level => level === 0));
  assert.equal(g.s.money, 9876);
  assert.deepEqual(g.s.store, { diamond: 42 });
  assert.equal(g.s.layer, DQ.LAYERS.length);
  assert.equal(g.s.maxLayer, DQ.LAYERS.length);
  assert.equal(g.st.power, 1.1);
  assert.equal(JSON.parse(JSON.stringify(g.s)).prestige, 1);
  assert.ok(g.events.some(e => e.type === 'prestige' && e.a === 1));
  assert.ok(Math.abs(DQ.stats(Object.fromEntries(Object.keys(DQ.UPGRADES).map(id => [id, 0])), 0, 2).power - 1.21) < 1e-10);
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

test('lava yaxınlaşanda xəbərdarlıq səsi üçün bir dəfəlik hadisə yaranır', () => {
  const g = newGame(1);
  g.s.px = 100; g.s.py = SURF + 40;
  const x = 108, y = g.s.py | 0;
  g.world.c[y * W + x] = M.LAVA;
  g.scanFluids();
  g.scanFluids();
  assert.equal(g.inLava, 0);
  assert.equal(g.events.filter(e => e.type === 'lavaclose').length, 1);
  g.world.c[y * W + x] = M.AIR;
  g.scanFluids();
  g.world.c[y * W + x] = M.LAVA;
  g.scanFluids();
  assert.equal(g.events.filter(e => e.type === 'lavaclose').length, 2);
});

test('qazıcının görünüşü 5, 10, 15, 20 və 30-cu səviyyədə dəyişir', () => {
  const change = [];
  for (let lv = 1; lv <= 60; lv++) if (DQ.drillTier(lv) !== DQ.drillTier(lv - 1)) change.push(lv);
  assert.deepEqual(change, [5, 10, 15, 20, 30]);
  for (let i = 0; i < DQ.DRILL_LV.length; i++) assert.ok(DQ.STRINGS.az['tier' + i]);
});

test('10, 20 və 30-cu səviyyələrdə ayrıca yeni hissə açılışı yaranır', () => {
  const g = newGame(0);
  for (const level of [10, 20, 30]) {
    g.s.lv = level - 1; g.s.xp = 0; g.events.length = 0; g.recalc();
    g.addXp(DQ.xpNeed(level - 1));
    assert.ok(g.events.some(e => e.type === 'unlock' && e.a === level));
  }
});

test('daş torpaqdan ən azı 2.5 dəfə yavaş qazılır, güc artandan sonra da', () => {
  const speed = (m, over, up) => {
    const g = newGame(over.layer || 0, over);
    Object.assign(g.s.up, up); g.recalc();
    carve(g.world, 60, SURF + 4, 140, g.world.H - 12, m);
    const y0 = g.s.py = SURF + 12;
    for (let i = 0; i < 60 * 4; i++) { g.s.fuel = 99; g.update({ x: 0, y: 1 }); }
    return g.s.py - y0;
  };
  for (const [over, up] of [[{ lv: 6 }, { power: 1 }], [{ lv: 14, layer: 1 }, { power: 7, engine: 3 }], [{ lv: 21, layer: 2 }, { power: 12, engine: 7 }]]) {
    const dirt = speed(M.DIRT, over, up), stone = speed(M.STONE, over, up), hard = speed(M.HARD, over, up);
    assert.ok(dirt > stone * 2.5 && stone > hard * 1.5 && hard > 3, [dirt, stone, hard].map(v => v.toFixed(1)).join(' / '));
  }
});

test('qırılan filizin 40 faizi çantaya düşür', () => {
  const g = newGame(0);
  for (let k = 0; k < 100; k++) g.breakCell(100, 100, 100 * W + 100, M.ORE, 0, 1);
  assert.ok(Math.abs(g.bits.length - 100 * DQ.ORE_YIELD) <= 1, String(g.bits.length));
});

test('azaldılmış kvotanı artıq ödəmiş köhnə yaddaş ilişib qalmır', () => {
  const g = newGame(0, { quota: { coal: 279, copper: 219 } });
  assert.ok(g.s.quotaDone);
  assert.ok(count(g.world, M.SEAL) > 0);
  assert.equal(newGame(0, { quota: { coal: 279 } }).s.quotaDone, false);
});

test('sifariş: gəlir, "hamısını sat" ona toxunmur, ödənir və ya vaxtı keçir', () => {
  const g = newGame(0, { known: { coal: 1, copper: 1 } });
  g.update(STILL);
  assert.equal(g.s.order, null, 'ilk təkmilləşdirmədən əvvəl müştəri gəlməsin');
  g.s.up.power = 1; g.update(STILL);
  const o = g.s.order;
  assert.ok(o && o.items.every(([id, n]) => g.s.known[id] && n >= 3));
  const market = o.items.reduce((a, [id, n]) => a + n * DQ.ITEMS[id].value, 0);
  assert.equal(o.pay, Math.round(market * DQ.ORDER.pay));
  assert.equal(g.fillOrder(), 0);
  for (const [id, n] of o.items) g.s.store[id] = n + 5;
  g.sellAll();
  for (const [id, n] of o.items) assert.equal(g.s.store[id], n);
  const before = g.s.money;
  assert.equal(g.fillOrder(), o.pay);
  assert.equal(g.s.money, before + o.pay);
  assert.deepEqual(g.s.store, {});
  g.update(STILL);
  assert.equal(g.s.order, null, 'növbəti müştəri dərhal gəlməsin');
  g.s.play = g.s.nextOrder; g.update(STILL);
  assert.ok(g.s.order);
  g.s.play = g.s.order.until; g.update(STILL);
  assert.equal(g.s.order, null);
  assert.ok(g.events.some(e => e.type === 'orderlate'));
});

test('sifariş son 30 saniyədə bir dəfə həyəcan verir', () => {
  const g = newGame(0);
  g.s.order = { items: [['coal', 1]], pay: 1, until: 100, warned: false };
  g.s.play = 69.98;
  g.updateOrder();
  assert.equal(g.events.filter(e => e.type === 'orderwarning').length, 0);
  g.s.play = 70;
  g.updateOrder();
  g.updateOrder();
  assert.equal(g.events.filter(e => e.type === 'orderwarning').length, 1);
  assert.equal(g.s.order.warned, true);
});

test('sifariş sobanı bağlamır: filizi hara verəcəyini oyunçu seçir', () => {
  const g = newGame(1);
  g.s.up.furnace = 7; g.recalc();
  g.s.order = { items: [['copper', 476], ['coal', 200]], pay: 1, until: 1e9 };
  g.s.store = { coal: 93, copper: 32, copper_i: 17 };
  assert.equal(g.batches('copper'), 8);
  assert.equal(g.load('copper', 3), 3);
  assert.equal(g.furnace(60), 3);
  assert.equal(g.s.store.copper_i, 20);
  g.sellAll(); // satış isə sifarişin filizinə yenə toxunmur
  assert.equal(g.s.store.copper, 20); assert.equal(g.s.store.coal, 90);
  assert.deepEqual(g.loadAll(), { copper: 5 });
});

test('gündəlik tapşırıq saxlanır, tamamlanma bonus verir və ardıcıl günlər seriyanı artırır', () => {
  const g = newGame(0), day = '2025-01-01';
  g.s.daily = { day: '', id: '', progress: 0, goal: 0, streak: 0, lastDone: '', complete: false };
  g.syncDaily(day);
  const task = g.s.daily;
  assert.ok(['mine', 'sell', 'chest'].includes(task.id));
  assert.equal(g.dailyProgress(task.id, task.goal - 1, day), 0);
  const reward = g.dailyProgress(task.id, 1, day);
  assert.ok(reward > 0);
  assert.equal(task.complete, true);
  assert.equal(task.streak, 1);
  assert.equal(JSON.parse(JSON.stringify(g.s)).daily.lastDone, day);
  assert.ok(g.events.some(e => e.type === 'daily' && e.a === reward));

  g.syncDaily('2025-01-02');
  assert.equal(g.s.daily.streak, 1);
  g.dailyProgress(g.s.daily.id, g.s.daily.goal, '2025-01-02');
  assert.equal(g.s.daily.streak, 2);
  g.syncDaily('2025-01-04');
  assert.equal(g.s.daily.streak, 0);
});

test('xəzinə: 2-4 sandıq və kəşfiyyat bonusları bir dəfə açılır, yaddaşda qalır', () => {
  for (let i = 0; i < 6; i++) for (let seed = 1; seed < 12; seed++) {
    const w = DQ.World.generate(i, seed);
    assert.ok(w.chests.length >= 2 && w.chests.length <= 4);
    for (const c of w.chests) assert.ok(c.x > 20 && c.x < W - 20 && c.y > SURF + 60 && c.y < w.H - 30, JSON.stringify(c));
  }
  const kinds = new Set();
  for (let k = 0; k < 60; k++) {
    const g = newGame(0), c = g.world.chests[0];
    g.s.daily.complete = true;
    Math.random = DQ.rng(k + 1);
    g.docked = false; g.s.px = c.x; g.s.py = c.y - 6;
    for (let i = 0; i < 30; i++) g.update({ x: 0, y: 1 });
    const e = g.events.filter(q => q.type === 'chest');
    assert.equal(e.length, 1);
    kinds.add(e[0].a);
    assert.equal(e[0].d, e[0].a === 'skin' || e[0].a === 'potion' ? 'rare' : e[0].a === 'boost' ? 'uncommon' : 'common');
    if (e[0].a === 'money') assert.ok(g.s.money === e[0].b && e[0].b > 20);
    if (e[0].a === 'potion') assert.ok(DQ.ITEMS[e[0].b].potion && g.s.store[e[0].b] > 0);
    if (e[0].a === 'skin') assert.ok(DQ.SKINS[g.s.skin] && g.s.skins.includes(g.s.skin));
    if (e[0].a === 'boost') { assert.ok(g.s.boost); g.home('rescue'); assert.equal(g.s.boost, false); }
    if (e[0].a === 'survey') assert.ok(g.s.survey > 0);
    if (e[0].a === 'shield') assert.ok(g.s.shield > 0);
    if (e[0].a === 'surge') assert.ok(g.s.surge > 0);
    const again = DQ.World.unpack(JSON.parse(JSON.stringify(g.world.pack())));
    assert.deepEqual(again.chests, g.world.chests);
    assert.ok(again.chests[0].got);
  }
  kinds.delete('potion');
  assert.deepEqual([...kinds].sort(), ['boost', 'money', 'shield', 'skin', 'surge', 'survey']);
});

test('sandıqsız köhnə yaddaş açılır, altı qazılan sandıq düşür', () => {
  const w = DQ.World.generate(0, 9), p = JSON.parse(JSON.stringify(w.pack()));
  delete p.chests;
  const old = DQ.World.unpack(p);
  assert.deepEqual(old.chests, w.chests);
  const g = new DQ.Game(DQ.newState(), old), c = old.chests[0], y = c.y;
  carve(old, c.x - 6, y, c.x + 6, y + 9, M.AIR); carve(old, c.x - 6, y + 10, c.x + 6, y + 12, M.STONE);
  for (let i = 0; i < 90; i++) g.update(STILL);
  assert.equal(c.y, y + 10);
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

test('hər iksirin adı və qısa təsviri bütün dillərdə var', () => {
  for (const [lang, words] of Object.entries(DQ.STRINGS)) for (const key of Object.keys(DQ.POTIONS)) {
    assert.ok(words['potion_' + key], `${lang}: potion_${key}`);
    assert.ok(words['potion_' + key + '_desc'], `${lang}: potion_${key}_desc`);
  }
});

test('gün dövrü dolanır, ayarlarda sabitlənən vaxt dəyişmir', () => {
  for (let p = 0; p < 3 * DQ.DAY_SEC; p += 7) { const t = DQ.dayTime('auto', p); assert.ok(t >= 0 && t < 1); }
  assert.ok(Math.abs(DQ.dayTime('auto', 10) - DQ.dayTime('auto', 10 + DQ.DAY_SEC)) < 1e-9);
  for (const m of ['dawn', 'day', 'sunset', 'night']) assert.equal(DQ.dayTime(m, 5), DQ.dayTime(m, 500));
});

test('günəş vaxt seçimləri arasında dövrəvi və hamar hərəkət edir', () => {
  assert.equal(DQ.blendDay(0.9, 0.1, 0), 0.9);
  assert.ok(Math.abs(DQ.blendDay(0.9, 0.1, 0.5)) < 1e-9);
  assert.ok(Math.abs(DQ.blendDay(0.9, 0.1, 1) - 0.1) < 1e-9);
});

test('menyu düyməsinin üslubu filiz ikonlarına toxunmur', () => {
  // itemIcon-un sinfi də .item-dir: çılpaq .item qaydası ona boşluq verib ikonu gizlədirdi
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '../css/style.css'), 'utf8');
  for (const m of css.matchAll(/(?:^|[,}])\s*\.item\s*[:,{]/gm)) assert.fail('çılpaq .item qaydası: ' + m[0].trim());
});

test('mahnıların taktları tamdır və melodiya akkorda uyğundur', () => {
  assert.ok(Object.keys(DQ.SONGS).length >= 9);
  for (const [id, s] of Object.entries(DQ.SONGS)) {
    const bar = s.bar || 16;
    for (const k of ['arp', 'bass', 'k', 's', 'h', 'r']) if (s[k]) assert.equal(s[k].length, bar, id + '.' + k);
    assert.ok(DQ.MODES[s.mode], id); assert.match(s.form, /^[aAbB]+$/);
    let strong = 0, fits = 0;
    for (const p of 'AB') {
      const bars = s[p].lead.split(' ');
      assert.equal(bars.length, 8, id + p); assert.equal(s[p].chords.length, 8, id + p);
      bars.forEach((b, i) => {
        assert.match(b, /^[0-9a-e.-]+$/); assert.equal(b.length, bar, `${id}.${p} takt ${i + 1}`);
        for (const k of bar === 12 ? [0, 4, 8] : [0, 8]) if (/[0-9a-e]/.test(b[k])) {
          strong++;
          if ([0, 2, 4, s.seventh ? 6 : 0].includes((parseInt(b[k], 16) - s[p].chords[i] + 21) % 7)) fits++;
        }
      });
    }
    assert.ok(fits / strong >= 0.75, `${id}: ${fits}/${strong}`);
  }
});

test('hər yeni şaxtada mahnı dəyişir və hamısının 8 dildə adı var', () => {
  for (const id of DQ.SONG_LIST) for (const l of DQ.LANGS) assert.ok(DQ.STRINGS[l]['song_' + id], l + '.' + id);
  const g = newGame(0, { money: 0 }), heard = new Set();
  let prev = DQ.nextSong(0);
  assert.equal(prev, 'soil');
  for (let layer = 0; layer < 10; layer++) for (let k = 0; k < (layer % 3) + 1; k++) {
    if (layer > g.s.maxLayer) g.s.quotaDone = true;
    if (!layer && !k) continue;
    assert.ok(g.goLayer(layer));
    assert.ok(DQ.SONGS[g.s.song], g.s.song);
    assert.notEqual(g.s.song, prev, `qat ${layer}, şaxta ${k}`);
    if (!k && layer < DQ.LAYERS.length) assert.equal(g.s.song, DQ.LAYERS[layer].key);
    heard.add(prev = g.s.song);
  }
  assert.ok(heard.size >= 7);
});

test('hər qat hekayəsini bütün səkkiz dildə göstərmək üçün tərcümə var', () => {
  for (const layer of DQ.LAYERS) for (const lang of DQ.LANGS) {
    assert.ok(DQ.STRINGS[lang]['story_' + layer.key], lang + '.' + layer.key);
  }
  for (const lang of DQ.LANGS) assert.ok(DQ.STRINGS[lang].story_abyss, lang + '.abyss');
});

test('ikonların sətirləri bərabərdir və hər təkmilləşdirmənin ikonu var', () => {
  for (const [name, [pal, rows]] of Object.entries(DQ.ICONS)) for (const r of rows) {
    assert.equal(r.length, rows.length, name + ': ' + r);
    for (const ch of r) assert.ok('.#okw'.includes(ch) || pal[ch], name + ' rəng: ' + ch);
  }
  for (const id of Object.keys(DQ.UPGRADES)) assert.ok(DQ.ICONS[id], id);
});
