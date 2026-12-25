// Bütün balans rəqəmləri buradadır: materiallar, filizlər, qatlar, təkmilləşdirmələr.
(function (DQ) {
  'use strict';

  DQ.W = 200;        // dünyanın eni (xana)
  DQ.SURF = 70;      // yer səthinin sətri
  DQ.CPM = 6;        // 1 metr = 6 xana
  DQ.HOME_X = 100;
  DQ.FLOOR = 10;     // dibdəki bağlı layın qalınlığı

  const M = DQ.M = {
    AIR: 0, DIRT: 1, STONE: 2, HARD: 3, SAND: 4, WATER: 5, LAVA: 6,
    OBSIDIAN: 7, BEDROCK: 8, SEAL: 9, GRASS: 10, ORE: 16,
  };

  // value: 1 vahidin qiyməti, smelt: külçəyə çevrilir
  DQ.ORES = [
    { id: 'coal',     value: 1,   xp: 1,   hard: 1.2, smelt: false, color: [58, 60, 70],    hi: [112, 118, 134] },
    { id: 'copper',   value: 3,   xp: 2,   hard: 1.4, smelt: true,  color: [214, 112, 58],  hi: [255, 176, 120] },
    { id: 'iron',     value: 7,   xp: 4,   hard: 1.6, smelt: true,  color: [186, 170, 160], hi: [236, 226, 214] },
    { id: 'silver',   value: 16,  xp: 8,   hard: 1.6, smelt: true,  color: [170, 196, 214], hi: [240, 250, 255] },
    { id: 'gold',     value: 34,  xp: 14,  hard: 1.6, smelt: true,  color: [240, 184, 40],  hi: [255, 238, 140] },
    { id: 'sapphire', value: 60,  xp: 22,  hard: 1.9, smelt: false, color: [52, 112, 236],  hi: [160, 206, 255] },
    { id: 'ruby',     value: 95,  xp: 32,  hard: 1.9, smelt: false, color: [222, 40, 78],   hi: [255, 160, 176] },
    { id: 'titanium', value: 140, xp: 45,  hard: 2.1, smelt: true,  color: [120, 214, 190], hi: [214, 255, 242] },
    { id: 'diamond',  value: 240, xp: 70,  hard: 2.3, smelt: false, color: [150, 236, 255], hi: [255, 255, 255] },
    { id: 'plasma',   value: 420, xp: 110, hard: 2.6, smelt: false, color: [226, 86, 255],  hi: [255, 206, 255], glow: true },
  ];
  DQ.ORE_INDEX = {};
  DQ.ORES.forEach((o, i) => { DQ.ORE_INDEX[o.id] = i; });

  DQ.ORES_PER_INGOT = 4;
  DQ.INGOT_BONUS = 2.2;

  // Anbardakı hər şey: filizlər + "<filiz>_i" külçələri
  DQ.ITEMS = {};
  DQ.ORES.forEach((o, i) => {
    DQ.ITEMS[o.id] = { id: o.id, ore: i, ingot: false, value: o.value };
    if (o.smelt) {
      DQ.ITEMS[o.id + '_i'] = {
        id: o.id + '_i', ore: i, ingot: true,
        value: Math.round(o.value * DQ.ORES_PER_INGOT * DQ.INGOT_BONUS),
      };
    }
  });

  const solid = DQ.SOLID = new Uint8Array(64);
  const mobile = DQ.MOBILE = new Uint8Array(64);
  const hard = DQ.HARDNESS = new Float32Array(64);
  [M.DIRT, M.STONE, M.HARD, M.SAND, M.OBSIDIAN, M.BEDROCK, M.SEAL, M.GRASS].forEach(m => { solid[m] = 1; });
  [M.SAND, M.WATER, M.LAVA].forEach(m => { mobile[m] = 1; });
  hard[M.GRASS] = 0.6; hard[M.DIRT] = 1; hard[M.SAND] = 0.5; hard[M.STONE] = 2.8;
  hard[M.HARD] = 5.5; hard[M.OBSIDIAN] = 6; hard[M.SEAL] = 3; hard[M.BEDROCK] = Infinity;
  DQ.ORES.forEach((o, i) => { solid[M.ORE + i] = 1; hard[M.ORE + i] = o.hard; });

  // ores: [id, çəki, hansı dərinlikdən (0..1)]
  DQ.LAYERS = [
    {
      key: 'soil', hard: 1, meters: 70, veins: 1.25, water: 5, lava: 0, sand: 2, caves: 0.80,
      dirt: [152, 94, 54], stone: [108, 114, 126], rock: [76, 82, 98], tunnel: [46, 29, 27],
      skyTop: [58, 74, 122], skyBottom: [244, 164, 104], hill: [122, 84, 104], open: true,
      ores: [['coal', 10, 0], ['copper', 7, 0.05], ['iron', 2.5, 0.45]],
      quota: [['coal', 280], ['copper', 220]],
    },
    {
      key: 'sand', hard: 2.2, meters: 85, veins: 1.2, water: 4, lava: 2, sand: 16, caves: 0.80,
      dirt: [192, 150, 86], stone: [138, 108, 84], rock: [104, 78, 66], tunnel: [62, 44, 32],
      skyTop: [30, 22, 22], skyBottom: [92, 64, 44], hill: [52, 36, 30],
      ores: [['coal', 5, 0], ['copper', 6, 0], ['iron', 7, 0.05], ['silver', 3, 0.4]],
      quota: [['iron', 180], ['copper_i', 25]],
    },
    {
      key: 'ice', hard: 6.5, meters: 100, veins: 1.2, water: 20, lava: 2, sand: 3, caves: 0.77,
      dirt: [98, 138, 166], stone: [64, 90, 122], rock: [42, 62, 94], tunnel: [23, 36, 56],
      skyTop: [10, 18, 36], skyBottom: [40, 76, 112], hill: [24, 44, 72],
      ores: [['coal', 4, 0], ['iron', 4, 0], ['silver', 7, 0], ['gold', 4, 0.25], ['sapphire', 2.4, 0.45]],
      quota: [['silver_i', 45], ['sapphire', 90]],
    },
    {
      key: 'magma', hard: 15, meters: 115, veins: 1.2, water: 4, lava: 22, sand: 3, caves: 0.78,
      dirt: [98, 58, 56], stone: [66, 54, 62], rock: [44, 38, 48], tunnel: [32, 15, 19],
      skyTop: [22, 8, 10], skyBottom: [110, 38, 24], hill: [50, 18, 18],
      ores: [['coal', 4, 0], ['silver', 3, 0], ['gold', 7, 0], ['ruby', 4, 0.2], ['titanium', 2.4, 0.5]],
      quota: [['gold_i', 170], ['ruby', 450]],
    },
    {
      key: 'core', hard: 34, meters: 130, veins: 1.3, water: 9, lava: 14, sand: 0, caves: 0.75,
      dirt: [82, 58, 122], stone: [52, 42, 90], rock: [34, 28, 64], tunnel: [20, 13, 38],
      skyTop: [10, 4, 24], skyBottom: [76, 34, 116], hill: [34, 16, 62],
      ores: [['coal', 4, 0], ['gold', 3, 0], ['titanium', 6, 0], ['diamond', 4, 0.2], ['plasma', 2.2, 0.5]],
      quota: [['titanium_i', 90], ['diamond', 220], ['plasma', 90]],
    },
  ];

  // 5-ci qatdan sonra sonsuz qatlar: sərtlik və kvota artır, damarlar zənginləşir
  DQ.getLayer = function (i) {
    if (i < DQ.LAYERS.length) return DQ.LAYERS[i];
    const k = i - DQ.LAYERS.length + 1;
    const look = DQ.LAYERS[1 + ((k - 1) % 4)];
    const grow = Math.pow(1.3, k);
    return Object.assign({}, look, {
      key: 'abyss', n: k, hard: 34 * Math.pow(1.45, k), meters: 130,
      veins: Math.min(2.2, 1.3 + k * 0.1), water: 10, lava: 16 + Math.min(k * 2, 14), sand: 4,
      ores: [['coal', 4, 0], ['titanium', 5, 0], ['diamond', 6, 0], ['plasma', 3 + k * 0.5, 0.1]],
      quota: [
        ['titanium_i', Math.round(200 * grow)],
        ['diamond', Math.round(800 * grow)],
        ['plasma', Math.round(550 * grow)],
      ],
    });
  };
  DQ.layerOffset = function (i) {
    let m = 0;
    for (let k = 0; k < i; k++) m += DQ.getLayer(k).meters;
    return m;
  };

  // max: 0 = limitsiz
  DQ.UPGRADES = {
    power:   { base: 30,  grow: 1.62, max: 0 },
    tank:    { base: 35,  grow: 1.60, max: 20 },
    cargo:   { base: 40,  grow: 1.66, max: 20 },
    engine:  { base: 60,  grow: 1.95, max: 12 },
    size:    { base: 350, grow: 5.2,  max: 5 },
    magnet:  { base: 90,  grow: 2.6,  max: 6 },
    light:   { base: 70,  grow: 2.6,  max: 6 },
    armor:   { base: 120, grow: 2.3,  max: 10 },
    furnace: { base: 220, grow: 2.5,  max: 10 },
  };
  DQ.upgradeCost = function (id, lv) {
    const u = DQ.UPGRADES[id];
    return Math.round(u.base * Math.pow(u.grow, lv));
  };

  // Səviyyələrdən hesablanan bütün göstəricilər
  DQ.stats = function (up, drillLv) {
    return {
      power: Math.pow(1.22, up.power) * (1 + 0.05 * drillLv),
      fuel: 32 + 9 * up.tank,
      cargo: Math.round(50 * Math.pow(1.2, up.cargo)),
      speed: 19 * (1 + 0.09 * up.engine),
      radius: 4.2 + 0.65 * up.size,
      magnet: 10 + 3.5 * up.magnet,
      light: 24 + 4.5 * up.light,
      hull: 60 + 25 * up.armor,
      heat: 1 - Math.pow(0.86, up.armor),
      smelt: up.furnace ? 0.5 * Math.pow(1.5, up.furnace - 1) : 0, // külçə / saniyə
    };
  };
  // Qazıcının görünüşü bu səviyyələrdə dəyişir
  DQ.DRILL_LV = [0, 5, 10, 15, 20, 30];
  DQ.drillTier = lv => { let t = 0; while (t + 1 < DQ.DRILL_LV.length && lv >= DQ.DRILL_LV[t + 1]) t++; return t; };

  // Gün dövrü: 0 = günəş doğur, 0.6 = batır, sonra gecə. Ayarlarda vaxtı sabitləmək olur
  DQ.DAY_SEC = 360;
  DQ.DAY_FIXED = { dawn: 0.07, day: 0.3, sunset: 0.512, night: 0.8 };
  DQ.dayTime = (mode, play) => (mode in DQ.DAY_FIXED ? DQ.DAY_FIXED[mode] : (0.47 + play / DQ.DAY_SEC) % 1);

  // Promokodlar: böyük-kiçik hərf və boşluq fərq etmir. Yeni kod üçün bir sətir əlavə et
  DQ.PROMO = {
    'RamalınL1L5onurğası': { money: 999999, text: 'GAMEMODE ON' },
  };
  const promoKey = s => String(s).normalize('NFC').replace(/\s+/g, '').toLocaleLowerCase('az');
  DQ.findPromo = function (text) {
    const k = Object.keys(DQ.PROMO).find(c => promoKey(c) === promoKey(text));
    return k ? DQ.PROMO[k] : null;
  };

  DQ.xpNeed = lv => Math.round(60 * Math.pow(1.3, lv));
})(globalThis.DQ = globalThis.DQ || {});
