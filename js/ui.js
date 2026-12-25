// HTML interfeysi: göstəricilər, baza paneli, ayarlar.
(function (DQ) {
  'use strict';
  const { t, ORES, ITEMS, icon, itemIcon, headIcon } = DQ;
  const $ = id => document.getElementById(id);

  // Emalatxana sxemi: ikon hansı tərəfdədir və qazıcının harasını göstərir (vahid: radius, burun aşağı)
  const LEFT = ['engine', 'tank', 'cargo', 'magnet'], RIGHT = ['armor', 'power', 'size', 'light'];
  const SPOT = { engine: [-0.32, -0.68], tank: [-0.36, -0.3], cargo: [-0.2, 0.06], magnet: [-0.42, 0.4], armor: [0.42, -0.42], power: [0.95, -0.12], size: [1.3, 0.3], light: [0.17, 0.47] };
  const DAYS = ['auto', 'dawn', 'day', 'sunset', 'night'];

  class UI {
    constructor(app) {
      this.app = app;
      this.tab = null;
      this.seen = {};
      this.refresh = 0;
      this.pick = 'power'; this.clock = 0; this.flash = 0; // emalatxanada seçilən hissə
      document.querySelectorAll('[data-i]').forEach(e => { e.innerHTML = icon(e.dataset.i); });
      $('gear').innerHTML = icon('gear');
      $('gear').onclick = () => app.settings(true);
      $('rescue').onclick = () => this.confirm('rescue', 'rescueAsk', 'rescue', () => app.game.home('rescue'));
      $('dock').onclick = $('sheet').onclick = e => {
        const b = e.target.closest('[data-act]');
        if (b && !b.disabled) this.act(b.dataset.act, b.dataset.id);
      };
      $('modal').onclick = e => {
        const b = e.target.closest('[data-act]');
        if (b) this.act(b.dataset.act, b.dataset.id);
      };
      $('modal').oninput = e => {
        const s = app.set;
        if (e.target.name === 'promo') { $('promobad').textContent = ''; return; }
        if (e.target.name === 'sfx') s.sfx = e.target.value / 100;
        if (e.target.name === 'music') s.music = e.target.value / 100;
        app.applySettings();
      };
      $('modal').onchange = e => { if (e.target.name === 'lang') this.act('lang', e.target.value); };
      $('modal').onsubmit = e => { e.preventDefault(); this.promo(e.target.elements.promo); };
      this.texts();
    }

    promo(input) {
      if (!input.value.trim()) return;
      if (!this.app.game.promo(input.value)) {
        this.app.sound.event({ type: 'sealed' });
        $('promobad').textContent = t('promoBad');
        input.select();
        return;
      }
      input.blur(); // telefonda klaviatura bağlansın, fişənglər görünsün
      this.open(null);
      this.app.settings(false);
    }

    texts() {
      document.documentElement.lang = DQ.lang;
      document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
      document.querySelectorAll('[data-l]').forEach(e => { e.setAttribute('aria-label', t(e.dataset.l)); });
      this.seen = {};
      this.dock(); this.render();
    }

    // İki dəfə basmaq tələb edən düymələr
    confirm(id, askKey, normalKey, fn) {
      const b = $(id);
      if (b.classList.contains('ask')) { clearTimeout(this.askT); b.classList.remove('ask'); b.querySelector('span').textContent = t(normalKey); fn(); return; }
      b.classList.add('ask'); b.querySelector('span').textContent = t(askKey);
      this.askT = setTimeout(() => { b.classList.remove('ask'); b.querySelector('span').textContent = t(normalKey); }, 3000);
    }

    act(a, id) {
      const g = this.app.game, s = g.s;
      this.app.sound.event({ type: 'click' });
      if (a === 'tab') this.open(this.tab === id ? null : id);
      else if (a === 'close') this.open(null);
      else if (a === 'sellall') { if (g.sellAll() && s.tut === 3) s.tut = 4; }
      else if (a === 'sell') { if (g.sell(id) && s.tut === 3) s.tut = 4; }
      else if (a === 'keep') { if (s.keep[id]) delete s.keep[id]; else s.keep[id] = true; }
      else if (a === 'pick') this.pick = id;
      else if (a === 'buy') { if (g.buy(id)) { this.flash = 1; if (s.tut === 4) s.tut = 5; } }
      else if (a === 'smelt') s.smelt[id] = s.smelt[id] === false;
      else if (a === 'deliver') g.deliver();
      else if (a === 'travel') { g.goLayer(+id); this.open(null); }
      else if (a === 'resume') this.app.settings(false);
      else if (a === 'lang') { this.app.set.lang = id; this.app.applySettings(); this.texts(); this.modal(); }
      else if (a === 'day') { this.app.set.day = id; this.app.applySettings(); this.modal(); }
      else if (a === 'vibro') { this.app.set.vibro = !this.app.set.vibro; this.app.applySettings(); this.modal(); }
      else if (a === 'reset') { this.confirm('reset', 'resetAsk', 'reset', () => this.app.reset()); return; }
      this.dock(); this.render();
      this.app.save();
    }

    open(tab) {
      this.tab = tab;
      $('base').classList.toggle('open', !!tab);
      $('base').dataset.tab = tab || '';
      this.dock(); this.render();
      if (tab) $('sheet').scrollTop = 0;
    }

    set(id, v, fn) { if (this.seen[id] !== v) { this.seen[id] = v; fn($(id), v); } }

    frame(dt) {
      const g = this.app.game, s = g.s, st = g.st;
      const text = (e, v) => { e.textContent = v; }, width = (e, v) => { e.style.transform = `scaleX(${v})`; };
      const ratio = v => Math.round(Math.max(0, Math.min(1, v)) * 200) / 200;
      this.set('depth', String(Math.floor(g.depth + (g.docked ? 0 : DQ.layerOffset(s.layer)))), text);
      this.set('lname', DQ.layerName(s.layer), text);
      this.set('money', DQ.money(s.money), (e, v) => { e.textContent = v; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); });
      this.set('dlv', String(s.lv), text);
      this.set('xpbar', ratio(s.xp / DQ.xpNeed(s.lv)), width);
      this.set('fuelbar', ratio(s.fuel / st.fuel), width);
      this.set('fueltxt', String(Math.ceil(s.fuel)), text);
      this.set('hullbar', ratio(s.hull / st.hull), width);
      this.set('hulltxt', String(Math.ceil(s.hull)), text);
      this.set('cargobar', ratio(g.cargoCount / st.cargo), width);
      this.set('cargotxt', g.cargoCount + '/' + st.cargo, text);
      const low = !g.docked && s.fuel < st.fuel * 0.3;
      this.set('vignette', s.hull < st.hull * 0.5 && g.inLava ? 'burn' : low ? 'low' : '', (e, v) => { e.className = v; });
      this.set('fuelrow', low, (e, v) => e.classList.toggle('warn', v));
      this.set('cargorow', g.cargoCount >= st.cargo, (e, v) => e.classList.toggle('warn', v));
      this.set('rescue', g.docked, (e, v) => { e.hidden = v; });
      this.set('base', g.docked, (e, v) => { e.classList.toggle('show', v); if (!v) this.open(null); else this.dock(); });

      const tut = s.tut < 5 ? 'tut' + s.tut : '';
      this.set('hint', tut + DQ.lang, e => { e.textContent = tut ? t(tut) : ''; e.hidden = !tut; });

      if (this.tab === 'shop' && g.docked) this.doll(dt);

      // Canlı rəqəmlər: siyahını yenidən qurmadan, düymələr itməsin deyə
      this.refresh -= dt;
      if (this.refresh <= 0 && g.docked) {
        this.refresh = 0.3;
        const sig = this.signature();
        if (sig !== this.sig) { this.dock(); this.render(); }
        else this.live();
      }
    }

    signature() {
      const s = this.app.game.s;
      return [this.tab, s.lv, Object.keys(s.store).join(), Math.floor(s.play / 45), s.maxLayer, s.layer, s.quotaDone, s.up.furnace,
        Object.keys(DQ.UPGRADES).map(id => +this.app.game.canBuy(id)).join('')].join('|');
    }

    live() {
      const g = this.app.game;
      document.querySelectorAll('#base [data-live]').forEach(e => {
        const [k, id] = e.dataset.live.split(':'), n = g.s.store[id] || 0;
        let v;
        if (k === 'n') v = '×' + DQ.fmt(n);
        else if (k === 'gain') v = DQ.money(n * g.price(id).each);
        else if (k === 'market') v = String(Math.ceil(g.marketLeft));
        else if (k === 'all') v = DQ.money(g.sellable());
        else if (k === 'smelt') { e.style.transform = `scaleX(${Math.min(1, g.smeltT)})`; return; }
        else if (k === 'state') v = this.smeltState();
        if (e.textContent !== v) e.textContent = v;
      });
    }

    smeltState() {
      const g = this.app.game;
      return g.smeltTarget() ? t('on') : t(g.s.store.coal ? 'smeltIdle' : 'smeltCoal');
    }

    dock() {
      const g = this.app.game;
      if (!g) return;
      const q = g.quotaList(), need = q.reduce((a, b) => a + b.need, 0), done = q.reduce((a, b) => a + b.done, 0);
      const canShop = Object.keys(DQ.UPGRADES).some(id => id !== 'furnace' && g.canBuy(id));
      const canGive = !g.s.quotaDone && q.some(x => x.have > 0 && x.done < x.need);
      const btn = (id, label, dot) =>
        `<button data-act="tab" data-id="${id}" class="tab${this.tab === id ? ' on' : ''}">${icon(id)}<span>${label}</span>${dot ? '<i class="dot"></i>' : ''}</button>`;
      $('dock').innerHTML =
        `<button data-act="sellall" class="sellall" ${g.sellable() ? '' : 'disabled'}><span>${t('sellAll')}</span><b class="n" data-live="all">${DQ.money(g.sellable())}</b></button>` +
        `<nav>${btn('store', t('store'))}${btn('shop', t('shop'), canShop)}` +
        `${btn('furnace', t('furnaceTab'), g.canBuy('furnace') && !g.s.up.furnace)}` +
        `${btn('quota', g.s.quotaDone ? t('quota') + ' ✓' : t('quota') + ' ' + Math.floor(done / need * 100) + '%', canGive || g.s.quotaDone)}</nav>`;
      this.sig = this.signature();
    }

    render() {
      const el = $('sheet');
      if (!this.app.game || !this.tab) { el.innerHTML = ''; return; }
      const top = el.scrollTop, title = this.tab === 'furnace' ? 'furnaceTab' : this.tab;
      el.innerHTML = `<header>${icon(this.tab)}<h2>${t(title)}</h2>${this.tab === 'store' ? `<span class="tick">${icon('clock')}<b data-live="market"></b></span>` : ''}
        <button data-act="close" class="x" aria-label="${t('close')}">×</button></header>` + this['tab_' + this.tab]();
      el.scrollTop = top;
      this.live();
      if (this.tab === 'shop') this.doll(0);
    }

    tab_store() {
      const g = this.app.game, s = g.s;
      const ids = Object.keys(s.store).sort((a, b) => ITEMS[b].value - ITEMS[a].value);
      if (!ids.length) return `<p class="note">${t('storeEmpty')}</p>`;
      return ids.map(id => {
        const d = Math.round((g.price(id).mult - 1) * 100), keep = !!s.keep[id], hint = t(keep ? 'keepOn' : 'keepOff');
        return `<div class="row">${itemIcon(id)}<div class="grow"><b data-live="n:${id}"></b>
          <small>${DQ.itemName(id)} <span class="${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '▲' : '▼'}${Math.abs(d)}%</span></small></div>
          <button data-act="keep" data-id="${id}" class="lock${keep ? ' on' : ''}" title="${hint}" aria-label="${hint}">${icon(keep ? 'lock' : 'open')}</button>
          <button data-act="sell" data-id="${id}" class="go" data-live="gain:${id}"></button></div>`;
      }).join('');
    }

    // Seçilən təkmilləşdirmə: adı, indi → sonra və bir düymə
    upgradeBox(id) {
      const g = this.app.game, lv = g.s.up[id], u = DQ.UPGRADES[id], full = u.max && lv >= u.max;
      const f = {
        power: x => '×' + (x.power < 10 ? x.power.toFixed(1) : DQ.fmt(x.power)), tank: x => x.fuel, cargo: x => x.cargo,
        engine: x => (x.speed / DQ.CPM).toFixed(1), size: x => (x.radius * 2 / DQ.CPM).toFixed(1), magnet: x => (x.magnet / DQ.CPM).toFixed(1),
        light: x => (x.light / DQ.CPM).toFixed(1), armor: x => x.hull, furnace: x => Math.round(x.smelt * 60),
      }[id];
      const next = full ? '' : `<i>→</i><strong>${f(DQ.stats(Object.assign({}, g.s.up, { [id]: lv + 1 }), g.s.lv))}</strong>`;
      return `<div class="pick">${icon(id)}<div class="grow"><b>${t('up_' + id)}</b><small>${t('up_' + id + '_d')}</small></div><div class="fx n">${f(g.st)}${next}</div></div>
        <button class="wide buy" data-act="buy" data-id="${id}" ${full || !g.canBuy(id) ? 'disabled' : ''}>${full ? t('max')
          : `<span>${t(id === 'furnace' && !lv ? 'build' : 'upgrade')}</span><b class="n">${DQ.money(DQ.upgradeCost(id, lv))}</b>`}</button>`;
    }

    tab_shop() {
      const g = this.app.game, s = g.s;
      const slot = id => {
        const lv = s.up[id], u = DQ.UPGRADES[id], full = u.max && lv >= u.max;
        return `<button data-act="pick" data-id="${id}" class="slot${id === this.pick ? ' on' : ''}${g.canBuy(id) ? ' can' : ''}" aria-pressed="${id === this.pick}" aria-label="${t('up_' + id)}, ${lv}">
          ${icon(id)}<i>${lv}</i><span>${full ? t('max') : DQ.money(DQ.upgradeCost(id, lv))}</span></button>`;
      };
      return `<div class="shop"><div class="rig"><div class="side">${LEFT.map(slot).join('')}</div><div class="bench"><canvas id="doll"></canvas></div><div class="side">${RIGHT.map(slot).join('')}</div></div>
        <div>${this.upgradeBox(this.pick)}${this.heads()}</div></div>`;
    }

    // Qazıcının 6 başlığı: açılanlar rəngli, qalanları kölgə, altında lazım olan səviyyə
    heads() {
      const s = this.app.game.s, L = DQ.DRILL_LV, tier = DQ.drillTier(s.lv);
      const xp = (a, b) => { let n = 0; for (let i = a; i < b; i++) n += DQ.xpNeed(i); return n; };
      const next = L[tier + 1], part = next ? (xp(L[tier], s.lv) + s.xp) / xp(L[tier], next) : 1;
      return `<h3>${t('heads')}</h3><p class="note">${t('headsHint')}</p><div class="heads">${L.map((lv, i) =>
        `<div class="${i === tier ? 'now' : i > tier ? 'off' : ''}" title="${t('tier' + i)}">${headIcon(i)}<b>${lv}</b></div>`).join('')}</div>
        <div class="bar big"><div class="fill xp" style="transform:scaleX(${part.toFixed(3)})"></div></div>`;
    }

    // Böyük qazıcı: seçilən ikondan hissəyə xətt gedir, alınandan sonrakı görünüş yanıb-sönür
    doll(dt) {
      const c = $('doll');
      if (!c || !c.clientWidth) return;
      const w = c.clientWidth >> 1, h = c.clientHeight >> 1, g = c.getContext('2d'), s = this.app.game.s, id = this.pick;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      this.clock += dt; this.flash = Math.max(0, this.flash - dt * 2);
      const u = DQ.UPGRADES[id], more = this.clock % 1.2 > 0.5 && !(u.max && s.up[id] >= u.max);
      const up = more ? Object.assign({}, s.up, { [id]: s.up[id] + 1 }) : s.up, cx = w >> 1, cy = (h >> 1) - 2;
      const R = Math.min(6.2 + 0.35 * up.size, w / 11.4), k = R * DQ.Drill.S;
      const spr = DQ.Drill.sprite({ tier: DQ.drillTier(s.lv), R, face: Math.PI / 2, spin: this.clock * 0.5, open: 1, heat: 0, grow: 1, thrust: id === 'engine', dead: false, time: this.clock, up });
      g.clearRect(0, 0, w, h);
      g.drawImage(spr, cx - spr.width / 2, cy - spr.height / 2);

      if (id === 'size') { // enini göstərən ölçü xətti
        const q = Math.round(k * 1.34), y = Math.round(cy + k * 1.34) + 5;
        g.fillStyle = '#f7b63c'; g.fillRect(cx - q, y, q * 2, 1); g.fillRect(cx - q, y - 2, 1, 5); g.fillRect(cx + q - 1, y - 2, 1, 5);
      }
      const left = LEFT.includes(id), i = (left ? LEFT : RIGHT).indexOf(id);
      const x0 = left ? 0 : w - 1, y0 = Math.round((i + 0.5) / 4 * h), x1 = Math.round(cx + SPOT[id][0] * k), y1 = Math.round(cy + SPOT[id][1] * k);
      const bend = left ? 7 : w - 8, n = Math.max(Math.abs(x1 - bend), Math.abs(y1 - y0), 1);
      const dot = (x, y, z, col) => { g.fillStyle = col; g.fillRect(x - (z >> 1), y - (z >> 1), z, z); };
      for (const [z, col] of [[3, '#1a100c'], [1, '#ffd25a']]) {
        for (let x = x0; x !== bend; x += left ? 1 : -1) dot(x, y0, z, col);
        for (let j = 0; j <= n; j++) dot(Math.round(bend + (x1 - bend) * j / n), Math.round(y0 + (y1 - y0) * j / n), z, col);
      }
      const z = this.clock % 0.8 < 0.4 ? 7 : 5;
      dot(x1, y1, z + 2, '#1a100c'); dot(x1, y1, z, '#ffd25a'); dot(x1, y1, z - 4, '#fff6df');
      if (this.flash > 0) {
        g.globalAlpha = this.flash; g.strokeStyle = '#fff0b8'; g.lineWidth = 2;
        g.beginPath(); g.arc(cx, cy, k * (1.2 + (1 - this.flash) * 0.9), 0, 7); g.stroke(); g.globalAlpha = 1;
      }
    }

    tab_furnace() {
      const g = this.app.game, s = g.s, now = g.smeltTarget() || 'copper';
      const recipe = `<div class="recipe">${itemIcon(now)}<b>4</b><i>+</i>${itemIcon('coal')}<b>1</b><i>→</i>${itemIcon(now + '_i')}<b class="up">×${DQ.INGOT_BONUS}</b></div>`;
      if (!s.up.furnace) return recipe + this.upgradeBox('furnace') + `<p class="note">${t('smeltInfo')}</p>`;
      const rows = ORES.filter(o => o.smelt && (s.store[o.id] || s.store[o.id + '_i'])).map(o => {
        const on = s.smelt[o.id] !== false;
        return `<div class="row melt">${itemIcon(o.id)}<b data-live="n:${o.id}"></b><i>→</i>${itemIcon(o.id + '_i')}<b data-live="n:${o.id}_i"></b><span class="grow"></span>
          <button data-act="smelt" data-id="${o.id}" class="switch${on ? ' on' : ''}" role="switch" aria-checked="${on}" aria-label="${DQ.itemName(o.id)}: ${t(on ? 'on' : 'off')}"><i></i></button></div>`;
      }).join('');
      return recipe + `<div class="smelt"><div class="bar big"><div class="fill hot" data-live="smelt"></div></div>
        <div class="split"><span data-live="state"></span><span class="tick">${itemIcon('coal')}<b data-live="n:coal"></b></span></div></div>` +
        rows + this.upgradeBox('furnace') + `<p class="note">${t('smeltInfo')}</p>`;
    }

    tab_quota() {
      const g = this.app.game, s = g.s, list = g.quotaList();
      const can = !s.quotaDone && list.some(q => q.have > 0 && q.done < q.need);
      let h = `<p class="note">${t(s.quotaDone ? 'quotaOk' : 'quotaInfo')}</p>` +
        list.map(q => `<div class="row">${itemIcon(q.id)}<div class="grow"><div class="split"><b>${DQ.itemName(q.id)}</b><em>${q.done}/${q.need}</em></div>
          <div class="bar big"><div class="fill${q.done >= q.need ? ' xp' : ''}" style="transform:scaleX(${q.done / q.need})"></div></div></div></div>`).join('');
      h += s.quotaDone ? `<button class="wide" data-act="travel" data-id="${s.maxLayer + 1}">${t('descend')}</button>`
        : `<button class="wide" data-act="deliver" ${can ? '' : 'disabled'}>${t('deliver')}</button>`;
      h += `<h3>${t('layers')}</h3><p class="note">${t('renewInfo')}</p>`;
      for (let i = s.maxLayer; i >= Math.max(0, s.maxLayer - 7); i--) {
        const here = i === s.layer, L = DQ.getLayer(i), col = c => `rgb(${c.join(',')})`;
        h += `<div class="row slim"><i class="swatch" style="background:linear-gradient(${col(L.dirt)} 34%,${col(L.stone)} 34% 67%,${col(L.rock)} 67%)"></i>
          <div class="grow"><b>${i + 1}. ${DQ.layerName(i)}</b>${here ? `<small>${t('here')}</small>` : ''}</div>
          <button class="go flat" data-act="travel" data-id="${i}">${t(here ? 'renew' : 'travel')}</button></div>`;
      }
      return h;
    }

    modal() {
      const m = $('modal'), s = this.app.set;
      m.hidden = !this.app.paused;
      if (!this.app.paused) { m.innerHTML = ''; return; }
      const name = (i, key) => `<span class="name">${icon(i)}${t(key)}</span>`;
      const slider = key => `<label>${name(key === 'sfx' ? 'sound' : 'music', key)}<input type="range" name="${key}" min="0" max="100" value="${Math.round(s[key] * 100)}"></label>`;
      m.innerHTML = `<div class="card" role="dialog" aria-label="${t('settings')}"><h2>${t('settings')}</h2>
        ${slider('sfx')}${slider('music')}
        <label>${name('globe', 'lang')}<select name="lang">${DQ.LANGS.map(l => `<option value="${l}"${l === s.lang ? ' selected' : ''}>${DQ.LANG_NAMES[l]}</option>`).join('')}</select></label>
        ${navigator.vibrate ? `<label>${name('vibro', 'vibro')}<button data-act="vibro" class="switch${s.vibro ? ' on' : ''}" role="switch" aria-checked="${s.vibro}" aria-label="${t('vibro')}"><i></i></button></label>` : ''}
        <div class="split"><span>${t('dayTime')}</span><em>${t('d_' + s.day)}</em></div>
        <div class="seg">${DAYS.map(d => `<button data-act="day" data-id="${d}" class="${s.day === d ? 'on' : ''}" aria-pressed="${s.day === d}" aria-label="${t('d_' + d)}" title="${t('d_' + d)}">${icon('d_' + d)}</button>`).join('')}</div>
        <form class="promo"><label for="promo">${t('promo')}</label>
          <div><input id="promo" name="promo" type="text" placeholder="${t('promoHint')}" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go">
          <button>${t('promoGo')}</button></div><p id="promobad" role="alert"></p></form>
        <button class="wide" data-act="resume">${t('resume')}</button>
        <p class="note">${t('help')}</p>
        <button class="danger" id="reset" data-act="reset"><span>${t('reset')}</span></button></div>`;
    }

    toast(msg, kind) {
      const box = $('toasts'), d = document.createElement('div');
      d.className = 'toast ' + (kind || ''); d.textContent = msg;
      box.appendChild(d);
      while (box.children.length > 3) box.firstChild.remove();
      setTimeout(() => d.remove(), 3200);
    }
    banner(a, b) {
      const e = $('banner');
      e.innerHTML = '<small></small><b></b>';
      e.firstChild.textContent = a; e.lastChild.textContent = b;
      e.classList.remove('play'); void e.offsetWidth; e.classList.add('play');
    }

    event(e) {
      const g = this.app.game;
      if (e.type === 'full') this.toast(t('e_full'), 'warn');
      else if (e.type === 'lowfuel') this.toast(t('e_low'), 'warn');
      else if (e.type === 'sealed') this.toast(t('e_sealed'), 'warn');
      else if (e.type === 'dock' && e.a) this.toast(t('e_dock', e.a));
      else if (e.type === 'sold') this.toast(t('e_sold', DQ.money(e.a)), 'good');
      else if (e.type === 'delivered') this.toast(t('e_delivered', e.a));
      else if (e.type === 'quota') this.toast(t('e_quota'), 'good');
      else if (e.type === 'won') this.toast(t('e_won'), 'good');
      else if (e.type === 'home' && e.a === 'dead') this.toast(t('e_dead'), 'warn');
      else if (e.type === 'home' && e.a === 'rescue') this.toast(t('e_rescue', e.b), 'warn');
      else if (e.type === 'level' && DQ.drillTier(e.a) > DQ.drillTier(e.a - 1)) this.banner(t('e_evolve', e.a), t('tier' + DQ.drillTier(e.a)));
      else if (e.type === 'promo') { this.banner('+$' + e.a, e.b); this.app.save(); }
      else if (e.type === 'layer') this.banner(t('layerN', e.a + 1), DQ.layerName(e.a));
      if (['dock', 'home', 'layer'].includes(e.type) && g.docked) { this.dock(); this.render(); }
    }
  }
  DQ.UI = UI;
})(globalThis.DQ = globalThis.DQ || {});
