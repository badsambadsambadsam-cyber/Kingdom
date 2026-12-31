/*
 * Королевства — игровой движок (общий для сервера Node.js и браузера).
 * Часть 1: игроки, экономика, здания, исследования, войска, предметы, командиры,
 * таверна, задания, VIP, альянсы, чат, почта, представление игрока, диспетчер команд.
 * Часть 2 (engine-world.js): карта, марши, сражения, боты, тик мира.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const E = factory(require('./data.js'));
    require('./engine-world.js')(E);
    require('./engine-market.js')(E);
    module.exports = E;
  } else {
    root.Engine = factory(root.GameData);
  }
})(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  const E = { VERSION: 3, D: D };
  const DAY = 86400000;
  const B = D.BUILDINGS;

  /* ------------------------------ утилиты ------------------------------ */
  const int = (v, def) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? n : (def || 0); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  E.int = int; E.clamp = clamp;
  E.fmt = function (n) {
    n = Math.floor(n || 0);
    if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(n >= 1e10 ? 0 : 1).replace('.0', '') + 'B';
    if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 1 : 2).replace(/\.?0+$/, '') + 'M';
    if (Math.abs(n) >= 1e4) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return String(n);
  };
  E.fmtTime = function (sec) {
    sec = Math.max(0, Math.ceil(sec));
    const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    if (d > 0) return d + 'д ' + h + 'ч' + (m ? ' ' + m + 'м' : '');
    if (h > 0) return h + 'ч ' + m + 'м';
    if (m > 0) return m + 'м ' + (s < 10 ? '0' : '') + s + 'с';
    return s + 'с';
  };
  E.dayKey = function (now) { return Math.floor((now + 3 * 3600000) / DAY); }; // сутки по Москве
  E.rand = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
  E.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };

  function ev(w, to, e) { w.events = w.events || []; w.events.push({ to: to, ev: e }); }
  E.ev = ev;
  E.toast = function (w, pid, text, kind) { if (w.players[pid] && w.players[pid].bot) return; ev(w, pid, { type: 'toast', text: text, kind: kind || 'info' }); };
  E.drainEvents = function (w) { const e = w.events || []; w.events = []; return e; };

  /* ---------------------- мгновенное сохранение ---------------------- */
  E.markDirty = function (w, reason) {
    if (!w) return;
    if (!w._saveReasons) Object.defineProperty(w, '_saveReasons', { value: new Set(), writable: true, enumerable: false });
    w._saveReasons.add(String(reason || 'state'));
  };
  E.consumeDirty = function (w) {
    if (!w || !w._saveReasons || !w._saveReasons.size) return [];
    const out = Array.from(w._saveReasons);
    w._saveReasons.clear();
    return out;
  };
  E.READ_ONLY_CMDS = new Set(['ping', 'map', 'findNearest', 'marchInfo', 'online', 'ranking', 'playerInfo', 'allianceList', 'chatHistory', 'market']);
  E.shouldSaveCommand = function (cmd, res) {
    if (!res || !res.ok) return false;
    if (E.READ_ONLY_CMDS.has(cmd)) return false;
    if (cmd === 'collect') return !!(res.data && res.data.amount > 0);
    if (cmd === 'collectAll') {
      const d = res.data;
      return !!(d && ((d.food || 0) + (d.wood || 0) + (d.stone || 0) + (d.gold || 0) > 0));
    }
    if (cmd === 'helpAll') return !!(res.data && res.data.helped > 0);
    if (cmd === 'speedupAuto') return !!(res.data && res.data.used > 0);
    return true;
  };

  /* ------------------------------ стоимость ------------------------------ */
  E.gemsForSeconds = function (s) { return s <= 0 ? 0 : Math.max(1, Math.ceil(s / 3600 * 140)); };
  const GEM_RATE = { food: 200, wood: 200, stone: 150, gold: 100 };
  E.gemsForRes = function (missing) {
    let g = 0;
    for (const k in missing) if (missing[k] > 0) g += Math.ceil(missing[k] / GEM_RATE[k]);
    return g;
  };
  function missingRes(p, cost) {
    const m = {}; let any = false;
    for (const k of D.RES_KEYS) { const need = (cost[k] || 0) - (p.res[k] || 0); if (need > 0) { m[k] = need; any = true; } }
    return any ? m : null;
  }
  // списывает стоимость; при useGems докупает недостающее
  function pay(p, cost, useGems) {
    const miss = missingRes(p, cost);
    let gems = 0;
    if (miss) {
      if (!useGems) return { error: 'Недостаточно ресурсов', missing: miss };
      gems = E.gemsForRes(miss);
      if (p.res.gems < gems) return { error: 'Недостаточно самоцветов (нужно ' + gems + ')' };
    }
    p.res.gems -= gems;
    for (const k of D.RES_KEYS) p.res[k] = Math.max(0, (p.res[k] || 0) - (cost[k] || 0) + (miss && miss[k] ? miss[k] : 0));
    return { ok: true, gems: gems };
  }
  E.pay = pay;
  E.missingRes = missingRes;
  function mulCost(c, n) { const r = {}; for (const k of D.RES_KEYS) r[k] = Math.round((c[k] || 0) * n); return r; }
  E.mulCost = mulCost;

  /* ------------------------------ здания ------------------------------ */
  E.isMulti = (t) => !!B[t].count;
  E.bKey = (t, n) => (B[t].count ? t + '#' + n : t);
  E.bType = (key) => key.split('#')[0];
  E.lvl = function (p, t) { // максимальный уровень здания типа t
    let m = 0;
    for (const k in p.b) if (p.b[k].t === t && p.b[k].l > m) m = p.b[k].l;
    return m;
  };
  E.chLvl = (p) => (p.b.cityhall ? p.b.cityhall.l : 1);
  E.allowedCount = function (p, t) {
    const def = B[t];
    const ch = E.chLvl(p);
    if (def.count) return def.count[Math.min(ch, def.count.length) - 1] || 0;
    if (def.start) return 1;
    return ch >= (def.unlock || 1) ? 1 : 0;
  };
  E.countOf = function (p, t) { let c = 0; for (const k in p.b) if (p.b[k].t === t) c++; return c; };
  E.isUpgrading = (p, key) => p.bq.some((q) => q.bid === key);
  E.builders = (p, now) => 1 + (p.builder2 > now ? 1 : 0);

  /* ------------------------ настройки игры (задаются в админке) ------------------------ */
  // скорости — множители: 2 = в 2 раза быстрее; count = 0 — число объектов на карте подбирается автоматически
  E.CFG_DEFAULT = {
    speed: { build: 1, research: 1, train: 1, heal: 1, march: 1, gather: 1 },
    prod: 1,
    start: { food: 60000, wood: 60000, stone: 20000, gold: 5000, gems: 600, shieldH: 72 },
    barb: { count: 0, minLvl: 1, maxLvl: D.BARB_MAX, power: 1, loot: 1, respawn: true },
    fort: { count: 0, minLvl: 1, maxLvl: D.FORT_MAX, power: 1, respawn: true },
    node: { count: 0, amount: 1, respawn: true },
    bots: { active: true, market: true },
    game: { register: true, chat: true, motd: '' }
  };
  E.normCfg = function (c) {
    const d = E.CFG_DEFAULT, out = JSON.parse(JSON.stringify(d));
    c = c || {};
    const num = (v, def, lo, hi) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def; };
    const bool = (v, def) => (v === undefined || v === null ? def : !!v);
    const g = (k) => c[k] || {};
    for (const k in d.speed) out.speed[k] = num(g('speed')[k], 1, 0.1, 100);
    out.prod = num(c.prod, 1, 0.1, 100);
    for (const k of ['food', 'wood', 'stone', 'gold']) out.start[k] = Math.round(num(g('start')[k], d.start[k], 0, 1e9));
    out.start.gems = Math.round(num(g('start').gems, d.start.gems, 0, 1e7));
    out.start.shieldH = num(g('start').shieldH, d.start.shieldH, 0, 720);
    const b = g('barb');
    out.barb.count = Math.round(num(b.count, 0, 0, 20000));
    out.barb.minLvl = Math.round(num(b.minLvl, 1, 1, D.BARB_MAX));
    out.barb.maxLvl = Math.round(num(b.maxLvl, D.BARB_MAX, out.barb.minLvl, D.BARB_MAX));
    out.barb.power = num(b.power, 1, 0.1, 20); out.barb.loot = num(b.loot, 1, 0, 50); out.barb.respawn = bool(b.respawn, true);
    const f = g('fort');
    out.fort.count = Math.round(num(f.count, 0, 0, 2000));
    out.fort.minLvl = Math.round(num(f.minLvl, 1, 1, D.FORT_MAX));
    out.fort.maxLvl = Math.round(num(f.maxLvl, D.FORT_MAX, out.fort.minLvl, D.FORT_MAX));
    out.fort.power = num(f.power, 1, 0.1, 20); out.fort.respawn = bool(f.respawn, true);
    const n = g('node');
    out.node.count = Math.round(num(n.count, 0, 0, 20000)); out.node.amount = num(n.amount, 1, 0.1, 20); out.node.respawn = bool(n.respawn, true);
    out.bots.active = bool(g('bots').active, true); out.bots.market = bool(g('bots').market, true);
    out.game.register = bool(g('game').register, true); out.game.chat = bool(g('game').chat, true);
    out.game.motd = String(g('game').motd || '').slice(0, 300);
    return out;
  };
  E.gcfg = (w) => (w && w.cfg && w.cfg.barb ? w.cfg : E.CFG_DEFAULT);
  E.spd = function (w, k) { const c = w && w.cfg; const v = c && c.speed && c.speed[k]; return v > 0 ? v : 1; };
  E.prodMul = function (w) { const c = w && w.cfg; return c && c.prod > 0 ? c.prod : 1; };

  // проверка возможности улучшения: возвращает {cost, time, to, reqs:[{text, ok}], ok, error}
  E.buildCheck = function (w, p, key, t, now) {
    const def = B[t];
    if (!def) return { error: 'Нет такого здания' };
    const cur = p.b[key] ? p.b[key].l : 0;
    const to = cur + 1;
    if (to > def.max) return { error: 'Максимальный уровень' };
    const row = def.table[to - 1];
    const reqs = [];
    const ch = E.chLvl(p);
    if (t === 'cityhall') {
      (D.BUILDINGS.cityhall.reqs[to] || []).forEach((r) => reqs.push({ text: B[r[0]].name + ' ур. ' + r[1], ok: E.lvl(p, r[0]) >= r[1] }));
    } else {
      if (to > ch) reqs.push({ text: 'Ратуша ур. ' + to, ok: false });
      else if (to > 1) reqs.push({ text: 'Ратуша ур. ' + to, ok: true });
      if (def.reqSame) reqs.push({ text: B[def.reqSame].name + ' ур. ' + to, ok: E.lvl(p, def.reqSame) >= to });
      if (def.tech) reqs.push({ text: 'Технология «' + D.TECHS[def.tech].name + '»', ok: (p.tech[def.tech] || 0) >= 1 });
    }
    if (cur === 0 && !p.b[key]) {
      const allowed = E.allowedCount(p, t), have = E.countOf(p, t);
      if (have >= allowed) reqs.push({ text: 'Нужен более высокий уровень Ратуши', ok: false });
    }
    const cost = { food: row.food, wood: row.wood, stone: row.stone, gold: row.gold };
    const items = [];
    if (to === 25 && ['cityhall', 'wall', 'barracks', 'academy'].includes(t)) items.push(['blueprint', 1]);
    items.forEach((it) => reqs.push({ text: D.ITEMS[it[0]].name + ' ×' + it[1], ok: (p.items[it[0]] || 0) >= it[1] }));
    const bon = E.bonuses(w, p, now);
    const time = Math.max(1, Math.round(row.time / (1 + (bon.buildSpeed || 0) / 100) / E.spd(w, 'build')));
    const ok = reqs.every((r) => r.ok);
    return { cost: cost, time: time, baseTime: row.time, to: to, reqs: reqs, items: items, ok: ok, power: row.power };
  };

  function finishBuild(w, p, q, now) {
    const t = q.t;
    if (!p.b[q.bid]) p.b[q.bid] = { t: t, l: 0, n: q.n || 1, at: now, st: 0 };
    const b = p.b[q.bid];
    b.l = q.to;
    if (B[t].res) { b.at = q.end; b.st = 0; }
    E.daily(p, 'build', 1, now);
    E.toast(w, p.id, B[t].name + ' улучшено до ' + q.to + ' ур.', 'good');
    if (t === 'cityhall') {
      const rw = D.CH_REWARDS[q.to];
      if (rw) {
        rw.forEach((r) => {
          if (r[0] === 'gems_100') p.res.gems += 100 * r[1];
          else E.addItem(p, r[0], r[1]);
        });
        E.mail(w, p, 'system', 'Ратуша ' + q.to + ' уровня!', { text: 'Поздравляем! Ваша Ратуша достигла ' + q.to + ' уровня. Награда зачислена.', items: rw });
      }
      // защита новичка снимается на 10 ур. ратуши (≈)
      if (q.to >= 10 && p.newbie) { p.newbie = false; }
    }
    if (!p.bot) E.markDirty(w, 'build_complete');
  }

  /* ------------------------------ бонусы ------------------------------ */
  E.techBonus = function (p) {
    const out = {};
    for (const id in p.tech) {
      const t = D.TECHS[id];
      if (!t || !t.levels[0].val) continue;
      const l = p.tech[id];
      if (l > 0) out[t.effect] = (out[t.effect] || 0) + t.levels[l - 1].val;
    }
    return out;
  };
  E.vipLevel = function (p) {
    let l = 0;
    for (let i = 0; i < D.VIP.length; i++) if (p.vip.pts >= D.VIP[i].pts) l = i;
    return l;
  };
  // суммарные бонусы города (без командиров)
  E.bonuses = function (w, p, now) {
    const out = {};
    const add = (src) => { for (const k in src) out[k] = (out[k] || 0) + src[k]; };
    add(D.CIVS[p.civ] ? D.CIVS[p.civ].bonus : {});
    add(E.techBonus(p));
    add(D.VIP[E.vipLevel(p)].bonus);
    for (const b of p.boosts) if (b.end > now) out[b.eff] = (out[b.eff] || 0) + b.val;
    const acad = E.lvl(p, 'academy');
    if (acad) out.researchSpeed = (out.researchSpeed || 0) + D.ACADEMY_SPEED[acad - 1];
    if (p.alliance && w.alliances[p.alliance]) out.gatherAll = (out.gatherAll || 0) + 5; // бонус территории альянса ≈
    // множитель производства сервера (не попадает в JSON — только для расчётов)
    const pm = E.prodMul(w);
    if (pm !== 1) Object.defineProperty(out, '_prod', { value: pm, enumerable: false });
    return out;
  };

  /* ------------------------------ производство ------------------------------ */
  function rateOf(p, b, bon) {
    const def = B[b.t];
    if (!def.res) return 0;
    const base = def.res === 'food' || def.res === 'wood' ? D.FARM_RATE[b.l - 1] : def.res === 'stone' ? D.STONE_RATE[b.l - 1] : D.GOLD_RATE[b.l - 1];
    const k = def.res + 'Prod';
    return base * (1 + (bon[k] || 0) / 100) * (p.bot ? (p.botMul || 2) : 1) * (bon._prod || 1);
  }
  E.rateOf = rateOf;
  E.stored = function (p, b, bon, now) {
    const def = B[b.t];
    if (!def.res || b.l < 1) return 0;
    const rate = rateOf(p, b, bon);
    const cap = rate * 10;
    const dt = Math.max(0, now - b.at) / 3600000;
    return Math.min(cap, (b.st || 0) + rate * dt);
  };
  E.collect = function (w, p, key, now, bon) {
    const b = p.b[key];
    if (!b || !B[b.t].res || E.isUpgrading(p, key)) return 0;
    bon = bon || E.bonuses(w, p, now);
    const v = Math.floor(E.stored(p, b, bon, now));
    if (v <= 0) return 0;
    p.res[B[b.t].res] += v;
    b.st = 0; b.at = now;
    return v;
  };
  E.productionPerHour = function (w, p, now) {
    const bon = E.bonuses(w, p, now);
    const out = { food: 0, wood: 0, stone: 0, gold: 0 };
    for (const k in p.b) { const b = p.b[k]; if (B[b.t].res && b.l > 0) out[B[b.t].res] += rateOf(p, b, bon); }
    return out;
  };

  /* ------------------------------ вместимости ------------------------------ */
  E.hospitalCap = function (w, p, now) {
    let c = 0;
    for (const k in p.b) if (p.b[k].t === 'hospital' && p.b[k].l > 0) c += D.HOSPITAL_CAP[p.b[k].l - 1];
    const bon = E.bonuses(w, p, now);
    return Math.floor(c * (1 + (bon.hospitalCap || 0) / 100));
  };
  E.trainCap = function (w, p, t, now) {
    const l = E.lvl(p, t);
    if (!l) return 0;
    const bon = E.bonuses(w, p, now);
    return D.TRAIN_CAP[l - 1] + (bon.trainCap || 0);
  };
  E.protectCap = function (w, p, now) {
    const l = E.lvl(p, 'storehouse');
    const bon = E.bonuses(w, p, now);
    const base = l ? D.STORE_PROTECT[l - 1] * (1 + (bon.protect || 0) / 100) : 0;
    return { food: base, wood: base, stone: base * 0.75, gold: base * 0.5 };
  };
  E.marchSlots = function (p) {
    const ch = E.chLvl(p);
    return 1 + (ch >= 5 ? 1 : 0) + (ch >= 11 ? 1 : 0) + (ch >= 17 ? 1 : 0) + (ch >= 22 ? 1 : 0);
  };
  E.woundedTotal = (p) => { let s = 0; for (const k in p.wounded) s += p.wounded[k]; return s; };
  E.troopTotal = (troops) => { let s = 0; for (const k in troops) s += troops[k]; return s; };

  /* ------------------------------ AP ------------------------------ */
  E.AP_MAX = 1000;
  E.AP_REGEN = 72000; // мс на 1 очко
  E.apNow = function (p, now) {
    if (p.ap >= E.AP_MAX) return p.ap;
    return Math.min(E.AP_MAX, p.ap + Math.floor((now - p.apAt) / E.AP_REGEN));
  };
  E.spendAp = function (p, n, now) {
    const cur = E.apNow(p, now);
    if (cur < n) return false;
    // фиксируем восстановленное
    if (p.ap < E.AP_MAX) { const gained = cur - p.ap; p.apAt += gained * E.AP_REGEN; }
    p.ap = cur - n;
    if (p.ap < E.AP_MAX && cur >= E.AP_MAX) p.apAt = now;
    return true;
  };

  /* ------------------------------ предметы ------------------------------ */
  E.addItem = function (p, id, n) {
    if (!D.ITEMS[id]) return;
    p.items[id] = (p.items[id] || 0) + (n || 1);
  };
  E.takeItem = function (p, id, n) {
    n = n || 1;
    if ((p.items[id] || 0) < n) return false;
    p.items[id] -= n;
    if (p.items[id] <= 0) delete p.items[id];
    return true;
  };
  E.grant = function (w, p, reward) { // {food, wood, stone, gold, gems, items:[[id,n]]}
    if (!reward) return;
    for (const k of D.RES_KEYS) if (reward[k]) p.res[k] += reward[k];
    if (reward.gems) p.res.gems += reward.gems;
    (reward.items || []).forEach((it) => {
      if (it[0] === 'gems_100') p.res.gems += 100 * it[1];
      else E.addItem(p, it[0], it[1]);
    });
  };

  /* ------------------------------ почта ------------------------------ */
  E.mail = function (w, p, kind, title, body) {
    if (p.bot) return; // боты почту не хранят
    p.mailSeq = (p.mailSeq || 0) + 1;
    p.mail.unshift({ id: p.mailSeq, kind: kind, title: title, body: body, t: Date.now(), read: false });
    if (p.mail.length > 60) p.mail.length = 60;
    if (!p.bot) ev(w, p.id, { type: 'mail', kind: kind, title: title });
  };

  /* ------------------------------ задания ------------------------------ */
  E.daily = function (p, key, n, now) {
    const day = E.dayKey(now || Date.now());
    if (!p.daily || p.daily.day !== day) p.daily = { day: day, cnt: {}, pts: 0, claimed: [] };
    p.daily.cnt[key] = (p.daily.cnt[key] || 0) + n;
  };
  function dailyPoints(p) {
    let pts = 0;
    D.DAILY.forEach((d) => { if ((p.daily.cnt[d[2]] || 0) >= d[3]) pts += d[4]; });
    return pts;
  }
  E.questProgress = function (w, p, q) {
    const type = q[2], param = q[3];
    switch (type) {
      case 'building': return E.lvl(p, param);
      case 'tech': return p.tech[param] || 0;
      case 'trained': return (p.stats.trainedType && p.stats.trainedType[param]) || 0;
      case 'trainedAll': return p.stats.trained || 0;
      case 'barbs': return p.stats.barbs || 0;
      case 'barbLevel': return p.stats.maxBarb || 0;
      case 'gathered': return p.stats.gathered || 0;
      case 'alliance': return p.alliance ? 1 : 0;
      case 'cmdlevel': { let m = 0; for (const c in p.cmds) m = Math.max(m, p.cmds[c].lvl); return m; }
      case 'power': return p.power || 0;
    }
    return 0;
  };

  /* ------------------------------ командиры ------------------------------ */
  E.newCommander = function () { return { lvl: 1, xp: 0, stars: 1, sk: [1, 0, 0, 0], tal: {}, eq: {}, busy: null }; };
  E.cmdMaxLevel = (c) => Math.min(60, c.stars * 10);
  E.addCmdXp = function (w, p, id, xp) {
    const c = p.cmds[id];
    if (!c) return 0;
    const r = D.COMMANDERS[id].rarity;
    c.xp += Math.floor(xp);
    let ups = 0;
    while (c.lvl < E.cmdMaxLevel(c)) {
      const need = D.xpForLevel(r, c.lvl);
      if (c.xp < need) break;
      c.xp -= need; c.lvl++; ups++;
    }
    if (c.lvl >= E.cmdMaxLevel(c)) c.xp = Math.min(c.xp, D.xpForLevel(r, c.lvl));
    return ups;
  };
  E.talentPoints = function (c) {
    let spent = 0;
    for (const k in c.tal) spent += c.tal[k];
    const total = c.lvl - 1 + (c.stars >= 5 ? 5 : 0) + (c.stars >= 6 ? 5 : 0);
    return { total: total, spent: spent, free: total - spent };
  };
  // бонусы командира (таланты + пассивные навыки + снаряжение)
  E.cmdBonus = function (p, id, secondary) {
    const out = {};
    const c = p.cmds[id];
    if (!c) return out;
    const def = D.COMMANDERS[id];
    const add = (k, v) => { out[k] = (out[k] || 0) + v; };
    if (!secondary) {
      for (const spec in c.tal) {
        const tdef = D.TALENTS[spec];
        if (!tdef) continue;
        for (const k in tdef.eff) add(k, tdef.eff[k] * c.tal[spec]);
      }
      for (const slot in c.eq) { const e = D.EQUIPMENT[c.eq[slot]]; if (e) add(e.eff, e.val); }
    }
    def.skills.forEach((s, i) => {
      if (s.type === 'passive' && c.sk[i] > 0) add(s.eff, s.v[c.sk[i] - 1]);
    });
    return out;
  };
  E.cmdPower = function (id, c) {
    const rk = { legendary: 4, epic: 3, elite: 2, advanced: 1 }[D.COMMANDERS[id].rarity];
    let s = c.lvl * 60 * rk + c.stars * 300 * rk;
    c.sk.forEach((l) => { s += l * 150 * rk; });
    return s;
  };

  /* ------------------------------ мощь ------------------------------ */
  E.calcPower = function (w, p) {
    let pw = 0;
    for (const k in p.b) { const b = p.b[k]; if (b.l > 0) pw += B[b.t].table[b.l - 1].power; }
    for (const id in p.tech) { const l = p.tech[id]; if (l > 0) for (let i = 0; i < l; i++) pw += D.TECHS[id].levels[i].power; }
    const addTroops = (tr) => { for (const u in tr) if (D.UNITS[u]) pw += D.UNITS[u].power * tr[u]; };
    addTroops(p.troops);
    for (const mid in w.marches) { const m = w.marches[mid]; if (m.pid === p.id) addTroops(m.troops); }
    for (const id in p.cmds) pw += E.cmdPower(id, p.cmds[id]);
    p.power = Math.round(pw);
    return p.power;
  };

  /* ------------------------------ игрок ------------------------------ */
  E.createPlayer = function (w, o) {
    const now = o.now || Date.now();
    const id = 'p' + (w.nextId++);
    const civ = D.CIVS[o.civ] ? o.civ : 'rome';
    const pos = E.findSpawn ? E.findSpawn(w, 1) : { x: 10, y: 10 };
    const sc0 = E.gcfg(w).start;
    const p = {
      id: id, name: String(o.name).slice(0, 20), civ: civ, bot: !!o.bot, created: now, lastSeen: now, x: pos.x, y: pos.y,
      res: { food: sc0.food, wood: sc0.wood, stone: sc0.stone, gold: sc0.gold, gems: sc0.gems },
      b: {}, bq: [], builder2: now + 2 * DAY, tech: {}, rq: null, tq: {}, hq: null,
      troops: { warrior: 500, slinger: 300 }, wounded: {}, cmds: {}, items: {}, eqInv: {}, boosts: [],
      shield: now + sc0.shieldH * 3600000, newbie: true, vip: { pts: 0, lastLogin: 0, streak: 0, chestDay: 0 },
      ap: E.AP_MAX, apAt: now, alliance: null, arank: 0, tavern: { silver: 0, gold: now + 6 * 3600000 },
      stats: { barbs: 0, maxBarb: 0, trained: 0, trainedType: {}, gathered: 0, kills: 0, killPts: 0, dead: 0, wins: 0, losses: 0 },
      quests: {}, daily: { day: 0, cnt: {}, pts: 0, claimed: [] }, mail: [], mailSeq: 0, quiz: null,
      wall: { dmg: 0, fire: 0 }, power: 0, scoutsOut: 0
    };
    const put = (t, n, l) => { p.b[E.bKey(t, n)] = { t: t, l: l, n: n, at: now, st: 0 }; };
    put('cityhall', 1, 1); put('wall', 1, 1); put('watchtower', 1, 1); put('barracks', 1, 1); put('hospital', 1, 1);
    put('farm', 1, 1); put('storehouse', 1, 1); put('tavern', 1, 1); put('buildershut', 1, 1);
    const sc = D.CIVS[civ].commander;
    p.cmds[sc] = E.newCommander();
    p.cmds.centurion = E.newCommander();
    [['speed_univ_5m', 10], ['speed_univ_60m', 3], ['speed_build_30m', 3], ['speed_research_30m', 2], ['speed_train_15m', 3],
      ['key_silver', 3], ['key_gold', 1], ['tome_1000', 5], ['tome_5000', 2], ['tp_beginner', 1], ['res_food_1', 5], ['res_wood_1', 5],
      ['boost_gather_8h', 1], ['ap_100', 2], ['starlight', 2]].forEach((it) => E.addItem(p, it[0], it[1]));
    w.players[id] = p;
    if (E.resetOcc) E.resetOcc(w);
    if (E.clearObjectsNearCity) E.clearObjectsNearCity(w, p);
    E.calcPower(w, p);
    if (!p.bot) {
      E.mail(w, p, 'system', 'Добро пожаловать, правитель!', {
        text: 'Ваше королевство только зарождается. Улучшайте Ратушу, исследуйте технологии в Академии, обучайте войска и побеждайте варваров на карте мира. ' +
          'Первые 3 дня ваш город защищён щитом мира. Удачи!'
      });
    }
    return id;
  };

  E.touchPlayer = function (w, pid, now) {
    const p = w.players[pid];
    if (!p) return;
    p.lastSeen = now;
    const day = E.dayKey(now);
    if (p.vip.lastLogin !== day) {
      p.vip.streak = p.vip.lastLogin === day - 1 ? p.vip.streak + 1 : 1;
      p.vip.lastLogin = day;
      const pts = D.VIP_LOGIN_POINTS[Math.min(p.vip.streak, D.VIP_LOGIN_POINTS.length - 1)];
      p.vip.pts += pts;
      E.daily(p, 'login', 1, now);
      if (!p.bot) {
        E.toast(w, pid, 'Ежедневный вход: +' + pts + ' очков VIP (серия ' + p.vip.streak + ' дн.)', 'good');
        E.markDirty(w, 'daily_login');
      }
    }
  };

  /* ---------------------- обновление таймеров игрока ---------------------- */
  E.update = function (w, p, now) {
    // строительство
    if (p.bq.length) {
      const done = p.bq.filter((q) => q.end <= now).sort((a, b) => a.end - b.end);
      if (done.length) {
        p.bq = p.bq.filter((q) => q.end > now);
        done.forEach((q) => finishBuild(w, p, q, now));
        E.removeHelps(w, p, 'build:' + done.map((q) => q.bid).join('|'));
      }
    }
    // исследование
    if (p.rq && p.rq.end <= now) {
      const r = p.rq;
      p.tech[r.id] = r.to;
      p.rq = null;
      E.toast(w, p.id, 'Исследование «' + D.TECHS[r.id].name + '» ' + r.to + ' ур. завершено', 'good');
      E.removeHelps(w, p, 'research');
      if (!p.bot) E.markDirty(w, 'research_complete');
    }
    // обучение
    for (const bt in p.tq) {
      const q = p.tq[bt];
      if (q && q.end <= now) {
        p.troops[q.unit] = (p.troops[q.unit] || 0) + q.n;
        p.stats.trained = (p.stats.trained || 0) + q.n;
        const ut = D.UNITS[q.unit].type;
        p.stats.trainedType[ut] = (p.stats.trainedType[ut] || 0) + q.n;
        E.daily(p, 'train', q.n, now);
        delete p.tq[bt];
        E.toast(w, p.id, 'Обучено: ' + D.UNITS[q.unit].name + ' ×' + q.n, 'good');
        E.removeHelps(w, p, 'train:' + bt);
        if (!p.bot) E.markDirty(w, 'train_complete');
      }
    }
    // лечение
    if (p.hq && p.hq.end <= now) {
      for (const u in p.hq.units) p.troops[u] = (p.troops[u] || 0) + p.hq.units[u];
      p.hq = null;
      E.toast(w, p.id, 'Лечение завершено', 'good');
      E.removeHelps(w, p, 'heal');
      if (!p.bot) E.markDirty(w, 'heal_complete');
    }
    // бусты
    if (p.boosts.length) p.boosts = p.boosts.filter((b) => b.end > now);
    // ежедневное
    const day = E.dayKey(now);
    if (!p.daily || p.daily.day !== day) p.daily = { day: day, cnt: {}, pts: 0, claimed: [] };
    // прочность стены восстанавливается сама (≈ 1% в минуту) если не горит
    if (p.wall.dmg > 0 && p.wall.fire < now) {
      const dt = (now - (p.wall.at || now)) / 60000;
      p.wall.dmg = Math.max(0, p.wall.dmg - dt * 0.01 * D.WALL_DURABILITY[E.lvl(p, 'wall') - 1]);
    }
    p.wall.at = now;
  };

  /* ------------------------------ помощь альянса ------------------------------ */
  E.removeHelps = function (w, p, target) {
    if (!p.alliance || !w.alliances[p.alliance]) return;
    const a = w.alliances[p.alliance];
    const targets = target.indexOf('build:') === 0 ? target.slice(6).split('|').map((x) => 'build:' + x) : [target];
    a.helps = a.helps.filter((h) => !(h.pid === p.id && targets.includes(h.target)));
  };
  function timerRef(p, target) {
    if (target.indexOf('build:') === 0) return p.bq.find((q) => q.bid === target.slice(6));
    if (target === 'research') return p.rq;
    if (target.indexOf('train:') === 0) return p.tq[target.slice(6)];
    if (target === 'heal') return p.hq;
    return null;
  }
  E.timerRef = timerRef;
  function timerLabel(p, target) {
    const q = timerRef(p, target);
    if (!q) return '';
    if (target.indexOf('build:') === 0) return B[q.t].name + ' → ' + q.to + ' ур.';
    if (target === 'research') return D.TECHS[q.id].name + ' ' + q.to + ' ур.';
    if (target.indexOf('train:') === 0) return 'Обучение: ' + D.UNITS[q.unit].name;
    if (target === 'heal') return 'Лечение войск';
    return target;
  }

  /* =============================== КОМАНДЫ =============================== */
  const C = {};
  E.CMDS = C;

  C.collect = function (w, p, a, now) {
    const key = String(a.bid || '');
    const v = E.collect(w, p, key, now);
    if (v > 0) E.daily(p, 'collect', 1, now);
    return { data: { amount: v } };
  };
  C.collectAll = function (w, p, a, now) {
    const bon = E.bonuses(w, p, now);
    const got = { food: 0, wood: 0, stone: 0, gold: 0 };
    let any = 0;
    for (const k in p.b) {
      const b = p.b[k];
      if (!B[b.t].res) continue;
      const v = E.collect(w, p, k, now, bon);
      if (v > 0) { got[B[b.t].res] += v; any++; }
    }
    if (any) E.daily(p, 'collect', any, now);
    return { data: got };
  };

  C.build = function (w, p, a, now) {
    let key = String(a.bid || '');
    let t;
    let n = 1;
    if (key && p.b[key]) { t = p.b[key].t; n = p.b[key].n; }
    else {
      t = String(a.type || '');
      if (!B[t]) return { error: 'Нет такого здания' };
      if (B[t].count) {
        // следующий свободный номер
        n = 1; while (p.b[E.bKey(t, n)]) n++;
        if (n > 4) return { error: 'Построены все здания этого типа' };
      } else if (p.b[t]) return { error: 'Здание уже построено' };
      key = E.bKey(t, n);
    }
    if (E.isUpgrading(p, key)) return { error: 'Здание уже улучшается' };
    if (p.bq.length >= E.builders(p, now)) return { error: 'Все строители заняты' };
    if (t === 'academy' && p.rq) return { error: 'Нельзя улучшать Академию во время исследования' };
    if (B[t].troop && p.tq[t]) return { error: 'Нельзя улучшать здание во время обучения' };
    const chk = E.buildCheck(w, p, key, t, now);
    if (chk.error) return { error: chk.error };
    if (!chk.ok) return { error: 'Не выполнены требования: ' + chk.reqs.filter((r) => !r.ok).map((r) => r.text).join(', ') };
    const r = pay(p, chk.cost, !!a.useGems);
    if (r.error) return r;
    chk.items.forEach((it) => E.takeItem(p, it[0], it[1]));
    if (B[t].res && p.b[key]) E.collect(w, p, key, now);
    const q = { bid: key, t: t, n: n, to: chk.to, start: now, end: now + chk.time * 1000, dur: chk.time * 1000 };
    if (a.instant) {
      const g = E.gemsForSeconds(chk.time);
      if (p.res.gems < g) return { error: 'Недостаточно самоцветов (' + g + ')' };
      p.res.gems -= g; q.end = now;
    }
    if (!p.b[key]) p.b[key] = { t: t, l: 0, n: n, at: now, st: 0 };
    if (B[t].res) p.b[key].at = q.end;
    p.bq.push(q);
    E.update(w, p, now);
    return { data: { bid: key } };
  };
  C.cancelBuild = function (w, p, a, now) {
    const i = p.bq.findIndex((q) => q.bid === a.bid);
    if (i < 0) return { error: 'Нет такой постройки' };
    const q = p.bq[i];
    const row = B[q.t].table[q.to - 1];
    for (const k of D.RES_KEYS) p.res[k] += Math.floor(row[k] * 0.5);
    p.bq.splice(i, 1);
    if (p.b[q.bid] && p.b[q.bid].l === 0) delete p.b[q.bid];
    else if (p.b[q.bid] && B[q.t].res) p.b[q.bid].at = now;
    E.removeHelps(w, p, 'build:' + q.bid);
    return {};
  };
  C.rentBuilder = function (w, p, a, now) {
    if (E.takeItem(p, 'builder_2d', 1)) { p.builder2 = Math.max(p.builder2, now) + 2 * DAY; return {}; }
    const g = 300;
    if (p.res.gems < g) return { error: 'Нужно ' + g + ' самоцветов' };
    p.res.gems -= g;
    p.builder2 = Math.max(p.builder2, now) + 2 * DAY;
    return {};
  };

  // ---------- исследования ----------
  E.techCheck = function (w, p, id, now) {
    const t = D.TECHS[id];
    if (!t) return { error: 'Нет такой технологии' };
    const cur = p.tech[id] || 0;
    if (cur >= t.max) return { error: 'Изучено полностью' };
    const lv = t.levels[cur];
    const reqs = [];
    const acad = E.lvl(p, 'academy');
    reqs.push({ text: 'Академия ур. ' + lv.acad, ok: acad >= lv.acad });
    if (cur === 0) t.req.forEach((r) => reqs.push({ text: D.TECHS[r[0]].name + ' ур. ' + r[1], ok: (p.tech[r[0]] || 0) >= r[1] }));
    const bon = E.bonuses(w, p, now);
    const time = Math.max(1, Math.round(lv.time / (1 + (bon.researchSpeed || 0) / 100) / E.spd(w, 'research')));
    return { cost: { food: lv.food, wood: lv.wood, stone: lv.stone, gold: lv.gold }, time: time, baseTime: lv.time, to: cur + 1, reqs: reqs, ok: reqs.every((r) => r.ok), val: lv.val };
  };
  C.research = function (w, p, a, now) {
    const id = String(a.tech || '');
    if (!E.lvl(p, 'academy')) return { error: 'Сначала постройте Академию' };
    if (E.isUpgrading(p, 'academy')) return { error: 'Академия улучшается' };
    if (p.rq) return { error: 'Уже идёт исследование' };
    const chk = E.techCheck(w, p, id, now);
    if (chk.error) return chk;
    if (!chk.ok) return { error: 'Не выполнены требования: ' + chk.reqs.filter((r) => !r.ok).map((r) => r.text).join(', ') };
    const r = pay(p, chk.cost, !!a.useGems);
    if (r.error) return r;
    p.rq = { id: id, to: chk.to, start: now, end: now + chk.time * 1000, dur: chk.time * 1000 };
    if (a.instant) {
      const g = E.gemsForSeconds(chk.time);
      if (p.res.gems < g) { p.rq = null; for (const k of D.RES_KEYS) p.res[k] += chk.cost[k]; return { error: 'Недостаточно самоцветов (' + g + ')' }; }
      p.res.gems -= g; p.rq.end = now;
    }
    E.daily(p, 'research', 1, now);
    E.update(w, p, now);
    return {};
  };
  C.cancelResearch = function (w, p, a, now) {
    if (!p.rq) return { error: 'Нет исследования' };
    const lv = D.TECHS[p.rq.id].levels[p.rq.to - 1];
    for (const k of D.RES_KEYS) p.res[k] += Math.floor(lv[k] * 0.5);
    p.rq = null;
    E.removeHelps(w, p, 'research');
    return {};
  };

  // ---------- войска ----------
  E.unitAvailable = function (p, unitId) {
    const u = D.UNITS[unitId];
    if (!u) return false;
    const pref = D.unitFor(p.civ, u.type, u.tier);
    if (!pref || pref.id !== unitId) return false;
    if (u.tech && !(p.tech[u.tech] >= 1)) return false;
    return true;
  };
  E.trainTime = function (w, p, unitId, n, now) {
    const u = D.UNITS[unitId];
    const bon = E.bonuses(w, p, now);
    const bl = E.lvl(p, D.TROOP_TYPES[u.type].building);
    return Math.max(1, Math.round(u.time * n / (1 + ((bon.trainSpeed || 0) + bl * 0.5) / 100) / E.spd(w, 'train')));
  };
  C.train = function (w, p, a, now) {
    const unitId = String(a.unit || '');
    const u = D.UNITS[unitId];
    if (!u) return { error: 'Нет такого отряда' };
    const bt = D.TROOP_TYPES[u.type].building;
    if (!E.lvl(p, bt)) return { error: 'Нужно здание: ' + B[bt].name };
    if (E.isUpgrading(p, bt)) return { error: 'Здание улучшается' };
    if (p.tq[bt]) return { error: 'Здание уже обучает войска' };
    if (!E.unitAvailable(p, unitId)) return { error: 'Этот отряд ещё не открыт' };
    const n = int(a.n);
    const cap = E.trainCap(w, p, bt, now);
    if (n < 1) return { error: 'Укажите количество' };
    if (n > cap) return { error: 'Максимум за раз: ' + cap };
    const cost = mulCost(u.cost, n);
    const r = pay(p, cost, !!a.useGems);
    if (r.error) return r;
    const time = E.trainTime(w, p, unitId, n, now);
    p.tq[bt] = { unit: unitId, n: n, start: now, end: now + time * 1000, dur: time * 1000 };
    if (a.instant) {
      const g = E.gemsForSeconds(time);
      if (p.res.gems < g) { delete p.tq[bt]; for (const k of D.RES_KEYS) p.res[k] += cost[k]; return { error: 'Недостаточно самоцветов (' + g + ')' }; }
      p.res.gems -= g; p.tq[bt].end = now;
    }
    E.update(w, p, now);
    return {};
  };
  C.dismiss = function (w, p, a) {
    const u = String(a.unit || ''); const n = int(a.n);
    if (!p.troops[u] || n < 1 || n > p.troops[u]) return { error: 'Неверное количество' };
    p.troops[u] -= n; if (!p.troops[u]) delete p.troops[u];
    return {};
  };
  E.healCost = function (units) {
    const c = { food: 0, wood: 0, stone: 0, gold: 0 }; let time = 0;
    for (const id in units) {
      const u = D.UNITS[id]; const n = units[id];
      for (const k of D.RES_KEYS) c[k] += Math.ceil(u.cost[k] * 0.4 * n);
      time += u.time * 0.1 * n;
    }
    return { cost: c, time: time };
  };
  C.heal = function (w, p, a, now) {
    if (p.hq) return { error: 'Уже идёт лечение' };
    const units = {};
    const src = a.units || p.wounded;
    let total = 0;
    for (const id in src) {
      const n = Math.min(int(src[id]), p.wounded[id] || 0);
      if (n > 0 && D.UNITS[id]) { units[id] = n; total += n; }
    }
    if (!total) return { error: 'Нет раненых' };
    const hc = E.healCost(units);
    const r = pay(p, hc.cost, !!a.useGems);
    if (r.error) return r;
    const bon = E.bonuses(w, p, now);
    const time = Math.max(1, Math.round(hc.time / (1 + (bon.healSpeed || 0) / 100) / E.spd(w, 'heal')));
    for (const id in units) { p.wounded[id] -= units[id]; if (p.wounded[id] <= 0) delete p.wounded[id]; }
    p.hq = { units: units, start: now, end: now + time * 1000, dur: time * 1000 };
    if (a.instant) {
      const g = E.gemsForSeconds(time);
      if (p.res.gems >= g) { p.res.gems -= g; p.hq.end = now; }
    }
    E.update(w, p, now);
    return {};
  };

  // ---------- ускорения ----------
  C.speedup = function (w, p, a, now) {
    const target = String(a.target || '');
    const q = timerRef(p, target);
    if (!q) return { error: 'Нечего ускорять' };
    const kind = target.indexOf('build:') === 0 ? 'build' : target === 'research' ? 'research' : target.indexOf('train:') === 0 ? 'train' : 'heal';
    if (a.gems) {
      const g = E.gemsForSeconds((q.end - now) / 1000);
      if (p.res.gems < g) return { error: 'Недостаточно самоцветов (' + g + ')' };
      p.res.gems -= g; q.end = now;
    } else {
      const it = D.ITEMS[a.item];
      if (!it || it.cat !== 'speed' || (it.kind !== 'univ' && it.kind !== kind)) return { error: 'Этот предмет не подходит' };
      const n = Math.max(1, int(a.count, 1));
      if (!E.takeItem(p, it.id, n)) return { error: 'Нет предметов' };
      q.end -= it.secs * 1000 * n;
    }
    E.update(w, p, now);
    return {};
  };
  // автоматически подобрать ускорения
  C.speedupAuto = function (w, p, a, now) {
    const target = String(a.target || '');
    const q = timerRef(p, target);
    if (!q) return { error: 'Нечего ускорять' };
    const kind = target.indexOf('build:') === 0 ? 'build' : target === 'research' ? 'research' : target.indexOf('train:') === 0 ? 'train' : 'heal';
    const list = Object.keys(p.items).map((id) => D.ITEMS[id]).filter((it) => it && it.cat === 'speed' && (it.kind === kind || it.kind === 'univ'))
      .sort((x, y) => (x.kind === 'univ') - (y.kind === 'univ') || y.secs - x.secs);
    let used = 0;
    for (const it of list) {
      while (p.items[it.id] > 0) {
        const rem = (q.end - now) / 1000;
        if (rem <= 0) break;
        if (it.secs > rem * 1.25 && rem > 60) break; // не тратить крупные ускорения на мелочь
        E.takeItem(p, it.id, 1); q.end -= it.secs * 1000; used++;
      }
    }
    E.update(w, p, now);
    return { data: { used: used } };
  };

  // ---------- предметы ----------
  C.useItem = function (w, p, a, now) {
    const it = D.ITEMS[a.item];
    if (!it) return { error: 'Нет такого предмета' };
    const n = Math.max(1, int(a.count, 1));
    if ((p.items[it.id] || 0) < n) return { error: 'Недостаточно предметов' };
    switch (it.cat) {
      case 'res':
        if (it.res === 'gems') p.res.gems += it.amount * n; else p.res[it.res] += it.amount * n;
        break;
      case 'boost': {
        p.boosts = p.boosts.filter((b) => !(b.eff === it.eff && b.end > now && b.src === it.id));
        const same = p.boosts.find((b) => b.eff === it.eff && b.end > now);
        if (same) { same.end = Math.max(same.end, now) + it.secs * 1000 * n; same.val = Math.max(same.val, it.val); }
        else p.boosts.push({ eff: it.eff, val: it.val, end: now + it.secs * 1000 * n, src: it.id, name: it.name });
        break;
      }
      case 'shield':
        if (E.hasOutgoingAttack && E.hasOutgoingAttack(w, p)) return { error: 'Нельзя включить щит, пока ваши войска атакуют' };
        p.shield = Math.max(p.shield, now) + it.secs * 1000 * n;
        break;
      case 'cmd':
        if (it.xp) {
          const cid = String(a.cmd || '');
          if (!p.cmds[cid]) return { error: 'Выберите командира' };
          const c = p.cmds[cid];
          if (c.lvl >= E.cmdMaxLevel(c) && c.xp >= D.xpForLevel(D.COMMANDERS[cid].rarity, c.lvl)) return { error: 'Командир достиг предела уровня — повысьте звёзды' };
          E.addCmdXp(w, p, cid, it.xp * n);
        } else if (it.id === 'covenant') {
          const c = p.cmds[a.cmd];
          if (!c) return { error: 'Выберите командира' };
          c.tal = {};
        } else return { error: 'Этот предмет используется в меню командира' };
        break;
      case 'other':
        if (it.ap) { p.ap = E.apNow(p, now) + it.ap * n; p.apAt = now; }
        else if (it.vip) p.vip.pts += it.vip * n;
        else if (it.id === 'builder_2d') p.builder2 = Math.max(p.builder2, now) + 2 * DAY * n;
        else if (it.id === 'civ_change') {
          if (!D.CIVS[a.civ]) return { error: 'Выберите цивилизацию' };
          p.civ = a.civ;
        } else if (it.id === 'name_change') {
          const nm = String(a.name || '').trim();
          if (nm.length < 3 || nm.length > 16) return { error: 'Имя: 3–16 символов' };
          for (const q in w.players) if (w.players[q].name.toLowerCase() === nm.toLowerCase()) return { error: 'Имя занято' };
          p.name = nm;
          if (w.accounts) for (const k in w.accounts) if (w.accounts[k].pid === p.id) { const acc = w.accounts[k]; delete w.accounts[k]; acc.name = nm; w.accounts[nm.toLowerCase()] = acc; }
        } else return { error: 'Этот предмет используется автоматически' };
        break;
      case 'tp':
        if (!E.teleport) return { error: 'Недоступно' };
        { const r = E.teleport(w, p, it.id, a, now); if (r.error) return r; }
        break;
      default:
        return { error: 'Этот предмет нельзя использовать напрямую' };
    }
    E.takeItem(p, it.id, n);
    return {};
  };
  C.buy = function (w, p, a) {
    const it = D.ITEMS[a.item];
    if (!it || !it.price) return { error: 'Этот предмет не продаётся' };
    const n = clamp(int(a.count, 1), 1, 1000);
    const g = it.price * n;
    if (p.res.gems < g) return { error: 'Недостаточно самоцветов (' + g + ')' };
    p.res.gems -= g;
    E.addItem(p, it.id, n);
    return {};
  };

  // ---------- командиры ----------
  C.cmdStar = function (w, p, a) {
    const id = String(a.cmd || ''); const c = p.cmds[id];
    if (!c) return { error: 'Нет командира' };
    if (c.stars >= 6) return { error: 'Максимум звёзд' };
    if (c.lvl < E.cmdMaxLevel(c)) return { error: 'Командир должен достичь ' + E.cmdMaxLevel(c) + ' уровня' };
    const need = D.STAR_COST[D.COMMANDERS[id].rarity][c.stars - 1];
    if (!E.takeItem(p, 'starlight', need)) return { error: 'Нужно скульптур звёздного света: ' + need };
    c.stars++;
    E.addCmdXp(w, p, id, 0);
    return {};
  };
  function useSculptures(p, id, need) {
    const own = p.items['sc_' + id] || 0;
    const r = D.COMMANDERS[id].rarity;
    const uni = p.items['sculpt_' + r] || 0;
    if (own + uni < need) return false;
    const fromOwn = Math.min(own, need);
    if (fromOwn) E.takeItem(p, 'sc_' + id, fromOwn);
    if (need - fromOwn) E.takeItem(p, 'sculpt_' + r, need - fromOwn);
    return true;
  }
  E.skillCost = function (id, c, idx) {
    const cur = c.sk[idx];
    if (cur >= 5) return 0;
    const tbl = D.SKILL_COST[D.COMMANDERS[id].rarity];
    return cur === 0 ? tbl[0] : tbl[cur - 1];
  };
  C.cmdSkill = function (w, p, a) {
    const id = String(a.cmd || ''); const c = p.cmds[id];
    if (!c) return { error: 'Нет командира' };
    const idx = clamp(int(a.idx), 0, 3);
    if (c.sk[idx] >= 5) return { error: 'Навык максимального уровня' };
    if (idx > 0 && c.sk[idx - 1] === 0) return { error: 'Сначала откройте предыдущий навык' };
    const need = E.skillCost(id, c, idx);
    if (!useSculptures(p, id, need)) return { error: 'Нужно скульптур: ' + need };
    c.sk[idx]++;
    return {};
  };
  C.cmdTalent = function (w, p, a) {
    const id = String(a.cmd || ''); const c = p.cmds[id];
    if (!c) return { error: 'Нет командира' };
    const spec = String(a.spec || '');
    if (!D.COMMANDERS[id].talents.includes(spec)) return { error: 'Нет такой ветки талантов' };
    const n = Math.max(1, int(a.n, 1));
    const tp = E.talentPoints(c);
    if (tp.free < n) return { error: 'Нет свободных очков талантов' };
    if ((c.tal[spec] || 0) + n > 30) return { error: 'В одну ветку можно вложить не более 30 очков' };
    c.tal[spec] = (c.tal[spec] || 0) + n;
    return {};
  };
  C.cmdReset = function (w, p, a) {
    const c = p.cmds[a.cmd];
    if (!c) return { error: 'Нет командира' };
    if (c.lvl >= 10 && !E.takeItem(p, 'covenant', 1)) return { error: 'Нужна «Книга завета» (бесплатно до 10 ур.)' };
    c.tal = {};
    return {};
  };
  C.cmdSummon = function (w, p, a) {
    const id = String(a.cmd || '');
    const def = D.COMMANDERS[id];
    if (!def) return { error: 'Нет такого командира' };
    if (p.cmds[id]) return { error: 'Командир уже у вас' };
    const need = D.COMMANDER_UNLOCK[def.rarity];
    if ((p.items['sc_' + id] || 0) < need) return { error: 'Нужно скульптур: ' + need };
    E.takeItem(p, 'sc_' + id, need);
    p.cmds[id] = E.newCommander();
    E.toast(w, p.id, 'Новый командир: ' + def.name + '!', 'good');
    return {};
  };
  C.craft = function (w, p, a) {
    if (!E.lvl(p, 'blacksmith')) return { error: 'Нужна Кузница' };
    const e = D.EQUIPMENT[a.eq];
    if (!e) return { error: 'Нет такого снаряжения' };
    for (const m in e.mats) if ((p.items['mat_' + m] || 0) < e.mats[m]) return { error: 'Недостаточно материалов' };
    if (p.res.gold < e.gold) return { error: 'Недостаточно золота' };
    for (const m in e.mats) E.takeItem(p, 'mat_' + m, e.mats[m]);
    p.res.gold -= e.gold;
    p.eqInv[e.id] = (p.eqInv[e.id] || 0) + 1;
    E.toast(w, p.id, 'Создано: ' + e.name, 'good');
    return {};
  };
  C.equip = function (w, p, a) {
    const c = p.cmds[a.cmd]; const e = D.EQUIPMENT[a.eq];
    if (!c || !e) return { error: 'Неверные параметры' };
    if (!(p.eqInv[e.id] > 0)) return { error: 'Нет этого снаряжения' };
    if (c.eq[e.slot]) p.eqInv[c.eq[e.slot]] = (p.eqInv[c.eq[e.slot]] || 0) + 1;
    p.eqInv[e.id]--; if (!p.eqInv[e.id]) delete p.eqInv[e.id];
    c.eq[e.slot] = e.id;
    return {};
  };
  C.unequip = function (w, p, a) {
    const c = p.cmds[a.cmd];
    if (!c || !c.eq[a.slot]) return { error: 'Слот пуст' };
    const id = c.eq[a.slot];
    p.eqInv[id] = (p.eqInv[id] || 0) + 1;
    delete c.eq[a.slot];
    return {};
  };

  // ---------- таверна ----------
  function lootTable(kind, tavernLvl) {
    const bonus = tavernLvl * 0.004;
    const cmdsBy = (r) => Object.keys(D.COMMANDERS).filter((id) => D.COMMANDERS[id].rarity === r);
    if (kind === 'silver') {
      return [
        [0.24, () => ['sc', E.pick(cmdsBy('advanced')), E.rand(1, 5)]],
        [0.20, () => ['sc', E.pick(cmdsBy('elite')), E.rand(1, 3)]],
        [0.06 + bonus, () => ['sc', E.pick(cmdsBy('epic')), E.rand(1, 2)]],
        [0.01 + bonus / 2, () => ['cmd', E.pick(cmdsBy('elite').concat(cmdsBy('epic')))]],
        [0.15, () => ['item', E.pick(['speed_univ_5m', 'speed_univ_15m', 'speed_build_15m', 'speed_research_15m', 'speed_train_15m']), E.rand(1, 3)]],
        [0.14, () => ['item', E.pick(['res_food_2', 'res_wood_2', 'res_stone_2', 'res_gold_1']), E.rand(1, 3)]],
        [0.15, () => ['item', E.pick(['tome_1000', 'tome_500', 'tome_5000']), E.rand(1, 3)]],
        [0.05, () => ['item', 'starlight', 1]]
      ];
    }
    return [
      [0.30, () => ['sc', E.pick(cmdsBy('epic')), E.rand(1, 5)]],
      [0.10 + bonus, () => ['sc', E.pick(cmdsBy('legendary')), E.rand(1, 2)]],
      [0.015 + bonus / 3, () => ['cmd', E.pick(cmdsBy('legendary'))]],
      [0.04, () => ['cmd', E.pick(cmdsBy('epic'))]],
      [0.15, () => ['item', E.pick(['speed_univ_60m', 'speed_univ_3h', 'speed_build_3h', 'speed_research_3h', 'speed_train_3h']), E.rand(1, 2)]],
      [0.12, () => ['item', E.pick(['tome_5000', 'tome_10000', 'tome_20000']), E.rand(1, 3)]],
      [0.10, () => ['item', 'starlight', E.rand(1, 4)]],
      [0.08, () => ['item', E.pick(['sculpt_epic', 'key_silver']), E.rand(1, 3)]],
      [0.095, () => ['item', E.pick(['res_food_3', 'res_wood_3', 'res_stone_3', 'res_gold_3']), E.rand(1, 2)]]
    ];
  }
  function rollLoot(w, p, kind) {
    const tbl = lootTable(kind, E.lvl(p, 'tavern'));
    const tot = tbl.reduce((s, r) => s + r[0], 0);
    let x = Math.random() * tot;
    let res = null;
    for (const r of tbl) { x -= r[0]; if (x <= 0) { res = r[1](); break; } }
    if (!res) res = tbl[0][1]();
    if (res[0] === 'cmd') {
      const id = res[1];
      if (p.cmds[id]) { // дубликат → скульптуры
        const n = { legendary: 10, epic: 10, elite: 10, advanced: 10 }[D.COMMANDERS[id].rarity];
        E.addItem(p, 'sc_' + id, n);
        return { kind: 'sc', id: 'sc_' + id, n: n, dup: id };
      }
      p.cmds[id] = E.newCommander();
      return { kind: 'cmd', id: id, n: 1 };
    }
    if (res[0] === 'sc') { E.addItem(p, 'sc_' + res[1], res[2]); return { kind: 'sc', id: 'sc_' + res[1], n: res[2] }; }
    E.addItem(p, res[1], res[2]);
    return { kind: 'item', id: res[1], n: res[2] };
  }
  C.tavern = function (w, p, a, now) {
    const kind = a.chest === 'gold' ? 'gold' : 'silver';
    const T = D.TAVERN[kind];
    const n = a.count === 10 ? 10 : 1;
    let paid = false;
    if (a.pay === 'free') {
      if (n !== 1 || p.tavern[kind] > now) return { error: 'Бесплатный сундук ещё недоступен' };
      p.tavern[kind] = now + T.freeEvery * 1000; paid = true;
    } else if (a.pay === 'gems') {
      const g = T.gemPrice * n * (n === 10 ? 0.9 : 1);
      if (p.res.gems < g) return { error: 'Недостаточно самоцветов (' + g + ')' };
      p.res.gems -= g; paid = true;
    } else {
      if (!E.takeItem(p, T.key, n)) return { error: 'Недостаточно ключей' };
      paid = true;
    }
    if (!paid) return { error: 'Ошибка оплаты' };
    const out = [];
    for (let i = 0; i < n; i++) out.push(rollLoot(w, p, kind));
    E.daily(p, 'tavern', n, now);
    return { data: { loot: out } };
  };

  // ---------- задания / VIP ----------
  C.claimQuest = function (w, p, a) {
    const q = D.QUESTS.find((x) => x[0] === a.id);
    if (!q) return { error: 'Нет такого задания' };
    if (p.quests[q[0]]) return { error: 'Награда уже получена' };
    if (E.questProgress(w, p, q) < q[4]) return { error: 'Задание не выполнено' };
    p.quests[q[0]] = 1;
    E.grant(w, p, q[5]);
    return {};
  };
  C.claimDaily = function (w, p, a, now) {
    E.daily(p, 'login', 0, now);
    const i = clamp(int(a.idx), 0, D.DAILY_CHESTS.length - 1);
    if (p.daily.claimed.includes(i)) return { error: 'Уже получено' };
    if (dailyPoints(p) < D.DAILY_CHESTS[i][0]) return { error: 'Недостаточно очков активности' };
    p.daily.claimed.push(i);
    E.grant(w, p, D.DAILY_CHESTS[i][1]);
    return {};
  };
  C.vipChest = function (w, p, a, now) {
    const day = E.dayKey(now);
    if (p.vip.chestDay === day) return { error: 'Сегодня уже получено' };
    const lv = E.vipLevel(p);
    p.vip.chestDay = day;
    E.grant(w, p, { gems: 10 + lv * 10, items: [['speed_univ_15m', 1 + lv], ['tome_1000', 1 + lv]].concat(lv >= 5 ? [['key_silver', 1]] : []) });
    return {};
  };

  // ---------- лицей ----------
  C.quizStart = function (w, p, a, now) {
    if (!E.lvl(p, 'lyceum')) return { error: 'Нужен Лицей мудрости' };
    const day = E.dayKey(now);
    if (p.quiz && p.quiz.day === day) return { data: p.quiz };
    const idx = [];
    while (idx.length < 5) { const k = Math.floor(Math.random() * D.QUIZ.length); if (!idx.includes(k)) idx.push(k); }
    // перемешиваем варианты
    const order = idx.map(() => [0, 1, 2, 3].sort(() => Math.random() - 0.5));
    p.quiz = { day: day, q: idx, order: order, i: 0, correct: 0, done: false };
    return { data: p.quiz };
  };
  C.quizAnswer = function (w, p, a, now) {
    const q = p.quiz;
    if (!q || q.done || q.day !== E.dayKey(now)) return { error: 'Викторина не начата' };
    const qi = q.q[q.i];
    const shown = clamp(int(a.a), 0, 3);
    const real = q.order[q.i][shown];
    const ok = real === D.QUIZ[qi][2];
    if (ok) { q.correct++; E.grant(w, p, { gems: 10, items: [['tome_1000', 1]] }); }
    q.i++;
    if (q.i >= q.q.length) {
      q.done = true;
      if (q.correct === q.q.length) E.grant(w, p, { items: [['key_silver', 1], ['speed_univ_60m', 1]] });
    }
    return { data: { ok: ok, correct: D.QUIZ[qi][1][D.QUIZ[qi][2]], quiz: q } };
  };

  // ---------- альянс ----------
  E.allianceOf = (w, p) => (p.alliance ? w.alliances[p.alliance] : null);
  C.allianceCreate = function (w, p, a, now) {
    if (p.alliance) return { error: 'Вы уже в альянсе' };
    const name = String(a.name || '').trim(); const tag = String(a.tag || '').trim().toUpperCase();
    if (name.length < 3 || name.length > 24) return { error: 'Название: 3–24 символа' };
    if (!/^[A-ZА-ЯЁ0-9]{2,4}$/.test(tag)) return { error: 'Тег: 2–4 буквы или цифры' };
    for (const id in w.alliances) {
      if (w.alliances[id].tag === tag) return { error: 'Тег занят' };
      if (w.alliances[id].name.toLowerCase() === name.toLowerCase()) return { error: 'Название занято' };
    }
    const cost = 200;
    if (!p.bot) { if (p.res.gems < cost) return { error: 'Нужно ' + cost + ' самоцветов' }; p.res.gems -= cost; }
    const id = 'a' + (w.nextId++);
    w.alliances[id] = { id: id, name: name, tag: tag, leader: p.id, members: [p.id], created: now, desc: String(a.desc || '').slice(0, 200), open: true, helps: [], chat: [], log: [] };
    p.alliance = id; p.arank = 5;
    return { data: { id: id } };
  };
  C.allianceJoin = function (w, p, a, now) {
    if (p.alliance) return { error: 'Вы уже в альянсе' };
    const al = w.alliances[a.id];
    if (!al) return { error: 'Альянс не найден' };
    if (!al.open) return { error: 'Альянс закрыт' };
    if (al.members.length >= 100) return { error: 'Альянс заполнен' };
    al.members.push(p.id); p.alliance = al.id; p.arank = 1;
    E.allianceLog(w, al, p.name + ' вступил(а) в альянс');
    ev(w, 'alliance:' + al.id, { type: 'toast', text: p.name + ' вступил(а) в альянс', kind: 'info' });
    return {};
  };
  E.allianceLog = function (w, al, text) { al.log.unshift({ t: Date.now(), text: text }); if (al.log.length > 40) al.log.length = 40; };
  C.allianceLeave = function (w, p) {
    const al = E.allianceOf(w, p);
    if (!al) return { error: 'Вы не в альянсе' };
    al.members = al.members.filter((m) => m !== p.id);
    al.helps = al.helps.filter((h) => h.pid !== p.id);
    p.alliance = null; p.arank = 0;
    if (!al.members.length) delete w.alliances[al.id];
    else if (al.leader === p.id) {
      const next = al.members.map((m) => w.players[m]).sort((x, y) => y.arank - x.arank || y.power - x.power)[0];
      al.leader = next.id; next.arank = 5;
      E.allianceLog(w, al, next.name + ' стал(а) лидером');
    }
    E.allianceLog(w, al, p.name + ' покинул(а) альянс');
    return {};
  };
  C.allianceKick = function (w, p, a) {
    const al = E.allianceOf(w, p);
    const t = w.players[a.pid];
    if (!al || !t || t.alliance !== al.id || t.id === p.id) return { error: 'Неверная цель' };
    if (p.arank < 4 || t.arank >= p.arank) return { error: 'Недостаточно прав' };
    al.members = al.members.filter((m) => m !== t.id);
    al.helps = al.helps.filter((h) => h.pid !== t.id);
    t.alliance = null; t.arank = 0;
    E.mail(w, t, 'system', 'Вас исключили из альянса', { text: 'Вас исключили из альянса «' + al.name + '».' });
    E.allianceLog(w, al, t.name + ' исключён(а)');
    return {};
  };
  C.alliancePromote = function (w, p, a) {
    const al = E.allianceOf(w, p);
    const t = w.players[a.pid];
    const rank = clamp(int(a.rank), 1, 5);
    if (!al || !t || t.alliance !== al.id || t.id === p.id) return { error: 'Неверная цель' };
    if (p.arank < 4 || t.arank >= p.arank || rank >= p.arank && rank !== 5) return { error: 'Недостаточно прав' };
    if (rank === 5) {
      if (p.arank !== 5) return { error: 'Только лидер может передать лидерство' };
      al.leader = t.id; t.arank = 5; p.arank = 4;
    } else t.arank = rank;
    E.allianceLog(w, al, t.name + ': ранг R' + t.arank);
    return {};
  };
  C.allianceSet = function (w, p, a) {
    const al = E.allianceOf(w, p);
    if (!al || p.arank < 4) return { error: 'Недостаточно прав' };
    if (a.desc !== undefined) al.desc = String(a.desc).slice(0, 200);
    if (a.open !== undefined) al.open = !!a.open;
    return {};
  };
  C.allianceList = function (w) {
    const list = Object.values(w.alliances).map((al) => ({
      id: al.id, name: al.name, tag: al.tag, members: al.members.length, open: al.open, desc: al.desc,
      power: al.members.reduce((s, m) => s + (w.players[m] ? w.players[m].power : 0), 0),
      leader: w.players[al.leader] ? w.players[al.leader].name : ''
    })).sort((x, y) => y.power - x.power);
    return { data: list };
  };
  C.askHelp = function (w, p, a, now) {
    const al = E.allianceOf(w, p);
    if (!al) return { error: 'Вступите в альянс' };
    const target = String(a.target || '');
    const q = timerRef(p, target);
    if (!q) return { error: 'Нечего ускорять' };
    if (al.helps.some((h) => h.pid === p.id && h.target === target)) return { error: 'Помощь уже запрошена' };
    const acl = E.lvl(p, 'alliancecenter');
    al.helps.push({ id: 'h' + (w.nextId++), pid: p.id, name: p.name, target: target, label: timerLabel(p, target), n: 0, max: 5 + acl, by: [] });
    ev(w, 'alliance:' + al.id, { type: 'help' });
    return {};
  };
  C.helpAll = function (w, p, a, now) {
    const al = E.allianceOf(w, p);
    if (!al) return { error: 'Вы не в альянсе' };
    let cnt = 0;
    for (const h of al.helps.slice()) {
      if (h.pid === p.id || h.by.includes(p.id)) continue;
      const owner = w.players[h.pid];
      if (!owner) continue;
      E.applyHelp(w, al, h, owner, p, now);
      cnt++;
    }
    if (cnt) { E.daily(p, 'help', cnt, now); p.stats.helps = (p.stats.helps || 0) + cnt; }
    return { data: { helped: cnt } };
  };
  E.applyHelp = function (w, al, h, owner, helper, now) {
    const q = timerRef(owner, h.target);
    if (!q) { al.helps = al.helps.filter((x) => x !== h); return; }
    const acl = E.lvl(owner, 'alliancecenter');
    const cut = Math.max((30 + acl * 6) * 1000, (q.dur || 0) * 0.01);
    q.end -= cut;
    h.n++; h.by.push(helper.id);
    if (h.n >= h.max) al.helps = al.helps.filter((x) => x !== h);
    E.update(w, owner, now);
  };
  C.sendRes = function (w, p, a, now) {
    const t = w.players[a.to];
    if (!t || !p.alliance || t.alliance !== p.alliance || t.id === p.id) return { error: 'Можно отправлять только союзникам' };
    const tl = E.lvl(p, 'tradingpost');
    if (!tl) return { error: 'Нужен Торговый пост' };
    const cap = 100000 + tl * 60000;
    const tax = Math.max(8, 30 - tl) / 100;
    const send = {}; let tot = 0;
    for (const k of D.RES_KEYS) { const v = Math.max(0, int(a.res && a.res[k])); if (v > p.res[k]) return { error: 'Недостаточно ресурсов' }; send[k] = v; tot += v; }
    if (!tot) return { error: 'Укажите ресурсы' };
    if (tot > cap) return { error: 'Грузоподъёмность: ' + cap };
    for (const k of D.RES_KEYS) { p.res[k] -= send[k]; t.res[k] += Math.floor(send[k] * (1 - tax)); }
    E.mail(w, t, 'system', 'Ресурсы от ' + p.name, { text: p.name + ' отправил(а) вам ресурсы.', res: send });
    return {};
  };

  // ---------- чат и почта ----------
  E.muted = function (p, now) {
    if (p.mute && p.mute > (now || Date.now())) return 'Чат для вас ограничен администратором до ' + new Date(p.mute).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' }) + ' (МСК)';
    return null;
  };
  C.chat = function (w, p, a, now) {
    if (!E.gcfg(w).game.chat) return { error: 'Чат временно отключён администратором' };
    const mu = E.muted(p, now); if (mu) return { error: mu };
    const text = String(a.text || '').trim().slice(0, 300);
    if (!text) return { error: 'Пустое сообщение' };
    if (p.lastChat && now - p.lastChat < 1500) return { error: 'Не так быстро' };
    p.lastChat = now;
    const al = E.allianceOf(w, p);
    const msg = { t: now, pid: p.id, name: p.name, tag: al ? al.tag : '', civ: p.civ, text: text };
    if (a.ch === 'alliance') {
      if (!al) return { error: 'Вы не в альянсе' };
      al.chat.push(msg); if (al.chat.length > 80) al.chat.shift();
      ev(w, 'alliance:' + al.id, { type: 'chat', ch: 'alliance', msg: msg });
    } else {
      w.chat = w.chat || [];
      w.chat.push(msg); if (w.chat.length > 100) w.chat.shift();
      ev(w, 'all', { type: 'chat', ch: 'world', msg: msg });
    }
    return {};
  };
  C.chatHistory = function (w, p) {
    const al = E.allianceOf(w, p);
    return { data: { world: (w.chat || []).slice(-60), alliance: al ? al.chat.slice(-60) : [] } };
  };
  C.mailRead = function (w, p, a) {
    const m = p.mail.find((x) => x.id === int(a.id));
    if (m) m.read = true;
    if (a.all) p.mail.forEach((x) => { x.read = true; });
    return {};
  };
  C.mailDelete = function (w, p, a) {
    if (a.all) p.mail = a.kind ? p.mail.filter((x) => x.kind !== a.kind) : [];
    else p.mail = p.mail.filter((x) => x.id !== int(a.id));
    return {};
  };
  C.wallRepair = function (w, p, a, now) {
    if (a.fire) {
      if (!(p.wall.fire > now)) return { error: 'Город не горит' };
      if (p.res.gems < 50) return { error: 'Нужно 50 самоцветов' };
      p.res.gems -= 50; p.wall.fire = 0;
      return {};
    }
    if (!(p.wall.dmg > 0)) return { error: 'Стена цела' };
    if (p.wall.fire > now) return { error: 'Сначала потушите огонь' };
    if (p.res.gems < 30) return { error: 'Нужно 30 самоцветов' };
    p.res.gems -= 30; p.wall.dmg = 0;
    return {};
  };
  C.pm = function (w, p, a, now) {
    const mu = E.muted(p, now); if (mu) return { error: mu };
    const name = String(a.to || '').trim().toLowerCase();
    const t = Object.values(w.players).find((x) => x.name.toLowerCase() === name);
    if (!t) return { error: 'Игрок не найден' };
    const text = String(a.text || '').trim().slice(0, 1000);
    if (!text) return { error: 'Пустое сообщение' };
    E.mail(w, t, 'pm', 'Письмо от ' + p.name, { from: p.name, fromId: p.id, text: text });
    return {};
  };
  C.ranking = function (w, p, a) {
    const by = ['power', 'kills', 'barbs'].includes(a.by) ? a.by : 'power';
    const val = (x) => (by === 'power' ? x.power : by === 'kills' ? x.stats.killPts || 0 : x.stats.barbs || 0);
    const list = Object.values(w.players).map((x) => ({
      id: x.id, name: x.name, civ: x.civ, ch: E.chLvl(x), v: val(x), tag: x.alliance && w.alliances[x.alliance] ? w.alliances[x.alliance].tag : '', bot: x.bot
    })).sort((x, y) => y.v - x.v);
    const me = list.findIndex((x) => x.id === p.id);
    return { data: { list: list.slice(0, 50), me: me + 1, by: by } };
  };
  C.playerInfo = function (w, p, a) {
    const t = w.players[a.pid];
    if (!t) return { error: 'Игрок не найден' };
    const al = E.allianceOf(w, t);
    return { data: { id: t.id, name: t.name, civ: t.civ, power: t.power, ch: E.chLvl(t), x: t.x, y: t.y, alliance: al ? al.name : '', tag: al ? al.tag : '', kills: t.stats.killPts || 0, barbs: t.stats.barbs || 0, bot: t.bot, vip: E.vipLevel(t), online: E.isOnline ? E.isOnline(w, t.id) : false, lastSeen: t.bot ? 0 : t.lastSeen } };
  };
  C.ping = function () { return {}; };

  /* ------------------------------ представление ------------------------------ */
  E.playerView = function (w, pid, now) {
    const p = w.players[pid];
    if (!p) return null;
    E.update(w, p, now);
    E.calcPower(w, p);
    const al = E.allianceOf(w, p);
    const bon = E.bonuses(w, p, now);
    const marches = [];
    for (const id in w.marches) { const m = w.marches[id]; if (m.pid === pid) marches.push(m); }
    let alliance = null;
    if (al) {
      alliance = {
        id: al.id, name: al.name, tag: al.tag, leader: al.leader, desc: al.desc, open: al.open, log: al.log.slice(0, 20),
        members: al.members.map((m) => { const x = w.players[m]; return x ? { id: x.id, name: x.name, power: x.power, rank: x.arank, ch: E.chLvl(x), civ: x.civ, online: x.bot || now - x.lastSeen < 120000, x: x.x, y: x.y } : null; }).filter(Boolean),
        helps: al.helps.filter((h) => h.pid !== pid && !h.by.includes(pid)).map((h) => ({ id: h.id, name: h.name, label: h.label, n: h.n, max: h.max })),
        myHelps: al.helps.filter((h) => h.pid === pid).map((h) => h.target)
      };
    }
    // входящие атаки
    const incoming = [];
    for (const id in w.marches) {
      const m = w.marches[id];
      if (m.st === 'go' && m.kind === 'attack' && m.target === 'p:' + pid) incoming.push({ id: m.id, name: m.name, t1: m.t1, kind: m.kind });
      if (m.st === 'go' && m.kind === 'scout' && m.target === 'p:' + pid) incoming.push({ id: m.id, name: m.name, t1: m.t1, kind: 'scout' });
    }
    return {
      id: p.id, name: p.name, civ: p.civ, x: p.x, y: p.y, res: p.res, b: p.b, bq: p.bq, builders: E.builders(p, now), builder2: p.builder2,
      tech: p.tech, rq: p.rq, tq: p.tq, hq: p.hq, troops: p.troops, wounded: p.wounded, cmds: p.cmds, items: p.items, eqInv: p.eqInv,
      boosts: p.boosts, shield: p.shield, vip: p.vip, vipLvl: E.vipLevel(p), ap: E.apNow(p, now), apAt: p.apAt, apStored: p.ap,
      tavern: p.tavern, stats: p.stats, quests: p.quests, daily: p.daily, dailyPts: dailyPoints(p),
      mail: p.mail.map((m) => ({ id: m.id, kind: m.kind, title: m.title, t: m.t, read: m.read, body: m.body })),
      quiz: p.quiz, wall: p.wall, power: p.power, bonus: bon, marches: marches, marchSlots: E.marchSlots(p),
      hospitalCap: E.hospitalCap(w, p, now), protect: E.protectCap(w, p, now), alliance: alliance, incoming: incoming,
      scouts: E.scoutCount ? E.scoutCount(p) : 1,
      rallies: E.rallyList ? E.rallyList(w, p, now) : [], rallyCap: E.rallyCap ? E.rallyCap(p) : 0,
      gs: w.cfg ? { speed: E.gcfg(w).speed, prod: E.prodMul(w) } : null, mute: p.mute > now ? p.mute : 0
    };
  };

  /* ------------------------------ диспетчер ------------------------------ */
  E.command = function (w, pid, cmd, args, now) {
    const p = w.players[pid];
    if (!p) return { ok: false, error: 'Игрок не найден' };
    if (!Object.prototype.hasOwnProperty.call(C, cmd)) return { ok: false, error: 'Неизвестная команда: ' + cmd };
    p.lastSeen = now;
    E.update(w, p, now);
    let r;
    try { r = C[cmd](w, p, args || {}, now) || {}; } catch (e) {
      if (typeof console !== 'undefined') console.error(e);
      return { ok: false, error: 'Ошибка: ' + (e && e.message) };
    }
    if (r.error) return { ok: false, error: r.error, data: r.missing ? { missing: r.missing } : undefined };
    E.calcPower(w, p);
    const out = { ok: true, data: r.data };
    if (!p.bot && E.shouldSaveCommand(cmd, out)) E.markDirty(w, 'cmd:' + cmd);
    return out;
  };

  E.worldMeta = function (w) { return { seed: w.seed, size: w.size, mode: w.mode, created: w.created }; };

  E.migrate = function (w) {
    w.events = [];
    w.chat = w.chat || [];
    w.alliances = w.alliances || {};
    w.marches = w.marches || {};
    w.objs = w.objs || {};
    for (const id in w.players) {
      const p = w.players[id];
      p.stats = p.stats || {}; p.stats.trainedType = p.stats.trainedType || {};
      p.eqInv = p.eqInv || {}; p.wall = p.wall || { dmg: 0, fire: 0 }; p.boosts = p.boosts || [];
      p.quests = p.quests || {}; p.mail = p.mail || [];
      for (const c in p.cmds) { const cm = p.cmds[c]; cm.eq = cm.eq || {}; cm.tal = cm.tal || {}; }
    }
    if (E.migrateWorld) E.migrateWorld(w);
    w.v = E.VERSION;
  };

  return E;
});
