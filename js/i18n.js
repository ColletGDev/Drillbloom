// Tərcümə köməkçiləri və rəqəm yazılışı. Yazıların özü js/lang.js-dədir.
(function (DQ) {
  'use strict';
  const T = DQ.STRINGS;

  DQ.lang = 'az';
  DQ.LANGS = Object.keys(T);
  // Brauzerin dili oyunda varsa onu, yoxsa ingiliscəni seç
  DQ.guessLang = list => (list || []).map(l => String(l).slice(0, 2).toLowerCase()).find(l => T[l]) || 'en';
  DQ.t = function (key, ...args) {
    const s = T[DQ.lang][key];
    return s === undefined ? key : args.reduce((r, v, i) => r.replace('{' + i + '}', () => v), s);
  };
  DQ.itemName = function (id) {
    const it = DQ.ITEMS[id];
    if (it.potion) return DQ.t('potion_' + it.potion);
    const n = DQ.t(DQ.ORES[it.ore].id + '_');
    if (!it.ingot) return n;
    return DQ.t('ingot', T[DQ.lang].ingot.startsWith('{0}') ? n : n.toLowerCase()); // cümlənin ortasında kiçik hərflə
  };
  DQ.layerName = i => { const l = DQ.getLayer(i); return DQ.t('l_' + l.key, l.n); };

  const UNITS = ['', 'K', 'M', 'B', 'T'];
  DQ.fmt = function (n) {
    n = Math.floor(n);
    if (n < 10000) return String(n);
    let u = 0;
    while (n >= 1000 && u < UNITS.length - 1) { n /= 1000; u++; }
    return (n < 100 ? (Math.floor(n * 10) / 10) : Math.floor(n)) + UNITS[u];
  };
  DQ.money = n => '$' + DQ.fmt(n);
})(globalThis.DQ = globalThis.DQ || {});
