/*
 * Королевства — игровой движок, часть 2: карта мира, марши, сражения, разведка, боты, тик мира.
 */
(function (root, install) {
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  'use strict';
  const D = E.D;
  const int = E.int;
  const DAY = 86400000;

  /* ============================== РЕЛЬЕФ ============================== */
  function hash2(seed, x, y) {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function noise(seed, x, y, scale) {
    const fx = x / scale, fy = y / scale;
    const x0 = Math.floor(fx), y0 = Math.floor(fy);
    const tx = fx - x0, ty = fy - y0;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = hash2(seed, x0, y0), b = hash2(seed, x0 + 1, y0), c = hash2(seed, x0, y0 + 1), d = hash2(seed, x0 + 1, y0 + 1);
    return (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy;
  }
  function fbm(seed, x, y) {
    return noise(seed, x, y, 24) * 0.55 + noise(seed + 17, x, y, 11) * 0.3 + noise(seed + 41, x, y, 5) * 0.15;
  }
  E.hash2 = hash2;
  // тип клетки: 0 трава, 1 лес, 2 горы, 3 вода, 4 песок/степь, 5 снег
  E.terrain = function (seed, size, x, y) {
    if (x < 0 || y < 0 || x >= size || y >= size) return 3;
    const e = fbm(seed, x, y);
    const m = fbm(seed + 999, x, y);
    const cx = x - size / 2, cy = y - size / 2;
    const d = Math.sqrt(cx * cx + cy * cy) / (size / 2);
    // реки по «хребтам» шума
    const r = Math.abs(noise(seed + 333, x, y, 38) - 0.5);
    if (r < 0.018 && d > 0.12) return 3;
    if (e < 0.27) return 3;
    if (e > 0.74) return 2;
    if (d > 0.93) return 3;
    if (m > 0.62) return 1;
    if (m < 0.33) return 4;
    if (e > 0.68) return 5;
    return 0;
  };
  E.passable = function (w, x, y) { const t = E.terrain(w.seed, w.size, x, y); return t !== 2 && t !== 3; };
  // зона: 1 внешняя, 2 средняя, 3 центр
  E.zone = function (w, x, y) {
    const cx = x - w.size / 2, cy = y - w.size / 2;
    const d = Math.sqrt(cx * cx + cy * cy) / (w.size / 2);
    return d > 0.62 ? 1 : d > 0.3 ? 2 : 3;
  };

  /* ============================== ОБЪЕКТЫ ============================== */
  const GRID_CELL = 8;
  const MAP_SPACING = { objObj: 4.5, fortObj: 5, cityObj: 6, fortCity: 6.5, cityCity: 8 };
  E.MAP_SPACING = MAP_SPACING;

  function occKey(x, y) { return x + ',' + y; }
  function gridKey(cx, cy) { return cx + ',' + cy; }
  function gridAdd(grid, o) {
    const gk = gridKey(Math.floor(o.x / GRID_CELL), Math.floor(o.y / GRID_CELL));
    let bucket = grid.get(gk);
    if (!bucket) { bucket = []; grid.set(gk, bucket); }
    bucket.push(o);
  }
  function gridDel(grid, o) {
    const gk = gridKey(Math.floor(o.x / GRID_CELL), Math.floor(o.y / GRID_CELL));
    const bucket = grid.get(gk);
    if (!bucket) return;
    const idx = bucket.indexOf(o);
    if (idx >= 0) bucket.splice(idx, 1);
    if (!bucket.length) grid.delete(gk);
  }
  function buildOcc(w) {
    const occ = new Map();
    for (const id in w.objs) { const o = w.objs[id]; occ.set(occKey(o.x, o.y), id); }
    for (const id in w.players) {
      const p = w.players[id];
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) occ.set(occKey(p.x + dx, p.y + dy), 'p:' + id);
    }
    return occ;
  }
  function buildGrid(w) {
    const g = new Map();
    for (const id in w.objs) gridAdd(g, w.objs[id]);
    return g;
  }
  function occ(w) { if (!w._occ) Object.defineProperty(w, '_occ', { value: buildOcc(w), writable: true, enumerable: false }); return w._occ; }
  function objGrid(w) { if (!w._grid) Object.defineProperty(w, '_grid', { value: buildGrid(w), writable: true, enumerable: false }); return w._grid; }
  E.resetOcc = function (w) {
    w._occ = null;
    w._grid = null;
    if (Object.getOwnPropertyDescriptor(w, '_occ')) w._occ = buildOcc(w);
    if (Object.getOwnPropertyDescriptor(w, '_grid')) w._grid = buildGrid(w);
  };
  function free(w, x, y, r) {
    const o = occ(w);
    for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
      if (o.has(occKey(x + dx, y + dy))) return false;
      if (!E.passable(w, x + dx, y + dy)) return false;
    }
    return true;
  }
  function isSpaced(w, x, y, opts) {
    opts = opts || {};
    const kind = opts.kind || 'barb';
    const relax = opts.relax || 0;
    const ignoreObjId = opts.ignoreObjId || null;
    const ignorePid = opts.ignorePid || null;
    const minCity = kind === 'city'
      ? Math.max(5, MAP_SPACING.cityCity - relax)
      : kind === 'fort'
        ? Math.max(4, MAP_SPACING.fortCity - relax)
        : Math.max(3, MAP_SPACING.cityObj - relax);
    const minCitySq = minCity * minCity;
    for (const id in w.players) {
      if (id === ignorePid) continue;
      const p = w.players[id];
      const dx = p.x - x, dy = p.y - y;
      if (dx * dx + dy * dy < minCitySq) return false;
    }
    const g = objGrid(w);
    const cx = Math.floor(x / GRID_CELL), cy = Math.floor(y / GRID_CELL);
    for (let gx = cx - 1; gx <= cx + 1; gx++) {
      for (let gy = cy - 1; gy <= cy + 1; gy++) {
        const bucket = g.get(gridKey(gx, gy));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const o = bucket[i];
          if (o.id === ignoreObjId) continue;
          const minD = (kind === 'fort' || o.k === 'fort')
            ? Math.max(3, MAP_SPACING.fortObj - relax)
            : kind === 'city'
              ? Math.max(3, MAP_SPACING.cityObj - relax)
              : Math.max(2.5, MAP_SPACING.objObj - relax);
          const dx = o.x - x, dy = o.y - y;
          if (dx * dx + dy * dy < minD * minD) return false;
        }
      }
    }
    return true;
  }
  E.isSpaced = isSpaced;

  function randomSpot(w, zone, r, kind) {
    const tries = kind === 'fort' ? 320 : 240;
    for (let i = 0; i < tries; i++) {
      const x = 3 + Math.floor(Math.random() * (w.size - 6));
      const y = 3 + Math.floor(Math.random() * (w.size - 6));
      if (zone && E.zone(w, x, y) !== zone) continue;
      if (free(w, x, y, r) && (!kind || isSpaced(w, x, y, { kind: kind }))) return { x: x, y: y };
    }
    return null;
  }
  function findNearbySpot(w, cx, cy, kind, opts) {
    opts = opts || {};
    const r = kind === 'fort' ? 1 : 0;
    const minD = opts.minDist || (kind === 'fort' ? 7 : 5);
    const maxD = opts.maxDist || (kind === 'fort' ? 22 : 16);
    const preferZone = opts.zone || E.zone(w, cx, cy);
    const rings = [
      { lo: minD, hi: maxD, zone: preferZone, tries: 120, relax: 0 },
      { lo: minD, hi: maxD + 10, zone: 0, tries: 120, relax: 0 },
      { lo: maxD, hi: maxD + 22, zone: 0, tries: 100, relax: 0 }
    ];
    for (let ri = 0; ri < rings.length; ri++) {
      const rg = rings[ri];
      for (let i = 0; i < rg.tries; i++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = rg.lo + Math.random() * (rg.hi - rg.lo);
        const x = Math.round(cx + Math.cos(ang) * dist);
        const y = Math.round(cy + Math.sin(ang) * dist);
        if (x < 3 || y < 3 || x >= w.size - 3 || y >= w.size - 3) continue;
        if (x === cx && y === cy) continue;
        if (rg.zone && E.zone(w, x, y) !== rg.zone) continue;
        if (free(w, x, y, r) && isSpaced(w, x, y, { kind: kind, relax: rg.relax, ignoreObjId: opts.ignoreObjId })) return { x: x, y: y };
      }
    }
    // Детерминированный обход ближайших целых клеток по возрастанию радиуса, если случайные пробы не попали в окно
    const scanMax = Math.min(42, maxD + 20);
    const minD2 = minD * minD;
    for (let rad = minD; rad <= scanMax; rad++) {
      const rLo2 = (rad - 0.5) * (rad - 0.5);
      const rHi2 = (rad + 0.5) * (rad + 0.5);
      for (let dx = -rad; dx <= rad; dx++) {
        const x = cx + dx;
        if (x < 3 || x >= w.size - 3) continue;
        for (let dy = -rad; dy <= rad; dy++) {
          const d2 = dx * dx + dy * dy;
          if (d2 < minD2 || d2 < rLo2 || d2 > rHi2) continue;
          const y = cy + dy;
          if (y < 3 || y >= w.size - 3) continue;
          if (free(w, x, y, r) && isSpaced(w, x, y, { kind: kind, relax: 0, ignoreObjId: opts.ignoreObjId })) return { x: x, y: y };
        }
      }
    }
    for (let i = 0; i < 12; i++) {
      const fb = randomSpot(w, preferZone, r, kind) || randomSpot(w, 0, r, kind);
      if (fb && Math.hypot(fb.x - cx, fb.y - cy) >= minD) return fb;
    }
    return randomSpot(w, preferZone, r, kind) || randomSpot(w, 0, r, kind);
  }
  E.findNearbySpot = findNearbySpot;

  E.findSpawn = function (w, zone) {
    for (let i = 0; i < 600; i++) {
      const s = randomSpot(w, zone, 2, 'city');
      if (s) return s;
    }
    for (let i = 0; i < 800; i++) {
      const s = randomSpot(w, zone, 1, 'city');
      if (s) return s;
    }
    for (let i = 0; i < 600; i++) {
      const s = randomSpot(w, 0, 1, 'city');
      if (s) return s;
    }
    for (let i = 0; i < 600; i++) {
      const s = randomSpot(w, zone, 1, null);
      if (s && isSpaced(w, s.x, s.y, { kind: 'city', relax: 1 })) return s;
    }
    return randomSpot(w, 0, 1, null) || { x: Math.floor(w.size / 2), y: Math.floor(w.size / 2) };
  };
  function addObj(w, o) {
    o.id = 'o' + (w.nextId++);
    w.objs[o.id] = o;
    occ(w).set(occKey(o.x, o.y), o.id);
    gridAdd(objGrid(w), o);
    return o;
  }
  function delObj(w, id) {
    const o = w.objs[id];
    if (!o) return;
    occ(w).delete(occKey(o.x, o.y));
    gridDel(objGrid(w), o);
    delete w.objs[id];
  }
  E.delObj = delObj;
  function barbLevelFor(zone) {
    if (zone === 1) return E.rand(1, 10);
    if (zone === 2) return E.rand(8, 22);
    return Math.random() < 0.15 ? E.rand(30, D.BARB_MAX) : E.rand(18, 32);
  }
  function nodeLevelFor(zone) { return zone === 1 ? E.rand(1, 2) : zone === 2 ? E.rand(2, 4) : E.rand(4, 5); }
  // уровень в пределах, заданных в админке
  function inRange(lvl, lo, hi) { return lvl >= lo && lvl <= hi ? lvl : E.rand(lo, hi); }
  function spawnBarb(w, zone, lvl, spot) {
    const s = spot || randomSpot(w, zone, 0, 'barb');
    if (!s) return null;
    const z = zone || E.zone(w, s.x, s.y);
    const c = E.gcfg(w).barb;
    lvl = lvl ? E.clamp(lvl, 1, D.BARB_MAX) : inRange(barbLevelFor(z), c.minLvl, c.maxLvl);
    const army = D.barbarianArmy(lvl);
    const n = Math.max(1, Math.round(army.total * c.power));
    return addObj(w, { k: 'barb', x: s.x, y: s.y, lvl: lvl, n: n, max: n });
  }
  function spawnNode(w, zone, res, lvl, spot) {
    const s = spot || randomSpot(w, zone, 0, 'node');
    if (!s) return null;
    const z = zone || E.zone(w, s.x, s.y);
    const r = Math.random();
    res = D.NODES[res] ? res : r < 0.04 ? 'gems' : r < 0.34 ? 'food' : r < 0.64 ? 'wood' : r < 0.84 ? 'stone' : 'gold';
    lvl = lvl ? E.clamp(lvl, 1, 5) : nodeLevelFor(z);
    const amount = Math.max(1, Math.round(D.NODES[res].amount[lvl - 1] * E.gcfg(w).node.amount));
    return addObj(w, { k: 'node', x: s.x, y: s.y, lvl: lvl, res: res, amount: amount, max: amount, occ: null });
  }
  function spawnFort(w, lvl, spot) {
    const c = E.gcfg(w).fort;
    const zone = spot ? E.zone(w, spot.x, spot.y) : (Math.random() < 0.6 ? 2 : 3);
    const s = spot || randomSpot(w, zone, 1, 'fort') || randomSpot(w, 0, 1, 'fort');
    if (!s) return null;
    lvl = lvl ? E.clamp(lvl, 1, D.FORT_MAX) : inRange(zone === 2 ? E.rand(1, 3) : E.rand(3, D.FORT_MAX), c.minLvl, c.maxLvl);
    const army = D.fortArmy(lvl);
    const n = Math.max(1, Math.round(army.total * c.power));
    return addObj(w, { k: 'fort', x: s.x, y: s.y, lvl: lvl, n: n, max: n });
  }
  // Немедленное возрождение неподалёку после победы над варварами / крепостью или полного сбора ресурсной точки
  E.respawnNearby = function (w, oldObj) {
    if (!oldObj) return null;
    const c = E.gcfg(w);
    const z = E.zone(w, oldObj.x, oldObj.y);
    if (oldObj.k === 'barb') {
      if (!c.barb.respawn) return null;
      const spot = findNearbySpot(w, oldObj.x, oldObj.y, 'barb', { zone: z });
      if (!spot) return null;
      const lvl = inRange(E.clamp(oldObj.lvl + E.rand(-1, 1), 1, D.BARB_MAX), c.barb.minLvl, c.barb.maxLvl);
      return spawnBarb(w, E.zone(w, spot.x, spot.y), lvl, spot);
    }
    if (oldObj.k === 'node') {
      if (!c.node.respawn) return null;
      const spot = findNearbySpot(w, oldObj.x, oldObj.y, 'node', { zone: z });
      if (!spot) return null;
      return spawnNode(w, E.zone(w, spot.x, spot.y), oldObj.res, oldObj.lvl, spot);
    }
    if (oldObj.k === 'fort') {
      if (!c.fort.respawn) return null;
      const spot = findNearbySpot(w, oldObj.x, oldObj.y, 'fort', { zone: z });
      if (!spot) return null;
      const lvl = inRange(oldObj.lvl, c.fort.minLvl, c.fort.maxLvl);
      return spawnFort(w, lvl, spot);
    }
    return null;
  };
  // Развести слишком тесно стоящие объекты (безопасно для уже существующих миров при загрузке)
  E.spreadCrowdedObjects = function (w) {
    const busy = new Set();
    for (const id in (w.marches || {})) { const m = w.marches[id]; if (m.target) busy.add(m.target); }
    for (const id in (w.rallies || {})) { const r = w.rallies[id]; if (r.target) busy.add(r.target); }
    let moved = 0, removed = 0;
    const oMap = occ(w), g = objGrid(w);
    for (const id of Object.keys(w.objs)) {
      const o = w.objs[id];
      if (!o || o.occ || busy.has(id)) continue;
      if (isSpaced(w, o.x, o.y, { kind: o.k, ignoreObjId: id })) continue;
      const spot = findNearbySpot(w, o.x, o.y, o.k, { minDist: 4, maxDist: 18, zone: E.zone(w, o.x, o.y), ignoreObjId: id });
      if (spot) {
        oMap.delete(occKey(o.x, o.y));
        gridDel(g, o);
        o.x = spot.x; o.y = spot.y;
        oMap.set(occKey(o.x, o.y), o.id);
        gridAdd(g, o);
        moved++;
      } else {
        delObj(w, id);
        removed++;
      }
    }
    return { moved: moved, removed: removed };
  };
  // Освободить зону вокруг нового/перенесённого города от слишком близких свободных объектов
  E.clearObjectsNearCity = function (w, p) {
    if (!p) return 0;
    const busy = new Set();
    for (const id in (w.marches || {})) { const m = w.marches[id]; if (m.target) busy.add(m.target); }
    for (const id in (w.rallies || {})) { const r = w.rallies[id]; if (r.target) busy.add(r.target); }
    const oMap = occ(w), g = objGrid(w);
    let moved = 0;
    for (const id of Object.keys(w.objs)) {
      const o = w.objs[id];
      if (!o || o.occ || busy.has(id)) continue;
      const minD = o.k === 'fort' ? MAP_SPACING.fortCity : MAP_SPACING.cityObj;
      const dx = o.x - p.x, dy = o.y - p.y;
      if (dx * dx + dy * dy >= minD * minD) continue;
      const spot = findNearbySpot(w, o.x, o.y, o.k, { minDist: Math.ceil(minD) + 1, maxDist: 22, zone: E.zone(w, o.x, o.y), ignoreObjId: id });
      if (spot) {
        oMap.delete(occKey(o.x, o.y));
        gridDel(g, o);
        o.x = spot.x; o.y = spot.y;
        oMap.set(occKey(o.x, o.y), o.id);
        gridAdd(g, o);
        moved++;
      } else {
        delObj(w, id);
        moved++;
      }
    }
    return moved;
  };
  // сколько объектов должно быть на карте: из админки или по площади карты (с запасом для просторной расстановки)
  function targets(w) {
    const area = w.size * w.size, c = E.gcfg(w);
    return { barb: c.barb.count || Math.round(area / 135), node: c.node.count || Math.round(area / 155), fort: c.fort.count || Math.round(area / 1800) };
  }
  E.mapTargets = targets;
  const zoneRoll = () => { const r = Math.random(); return r < 0.5 ? 1 : r < 0.85 ? 2 : 3; };
  function populate(w, max, force) {
    const tg = targets(w), c = E.gcfg(w);
    let barbs = 0, nodes = 0, forts = 0;
    for (const id in w.objs) { const k = w.objs[id].k; if (k === 'barb') barbs++; else if (k === 'node') nodes++; else if (k === 'fort') forts++; }
    let fm = 0;
    if (force || c.fort.respawn) while (forts < tg.fort && fm < max) { if (spawnFort(w)) forts++; fm++; }
    let made = 0;
    if (force || c.barb.respawn) while (barbs < tg.barb && made < max) { if (spawnBarb(w, zoneRoll())) barbs++; made++; }
    made = 0;
    if (force || c.node.respawn) while (nodes < tg.node && made < max) { if (spawnNode(w, zoneRoll())) nodes++; made++; }
  }
  // для админки: создать / убрать объекты карты
  E.adminSpawn = function (w, kind, n, o) {
    o = o || {};
    let made = 0;
    for (let i = 0; i < n * 3 && made < n; i++) {
      const lvl = o.minLvl ? E.rand(o.minLvl, Math.max(o.minLvl, o.maxLvl || o.minLvl)) : 0;
      const zone = o.zone || zoneRoll();
      const r = kind === 'barb' ? spawnBarb(w, zone, lvl) : kind === 'fort' ? spawnFort(w, lvl) : spawnNode(w, zone, o.res, lvl);
      if (r) made++;
    }
    return made;
  };
  E.adminClear = function (w, kind, o) {
    o = o || {};
    const busy = new Set();
    for (const id in w.marches) { const m = w.marches[id]; if (m.target) busy.add(m.target); }
    for (const id in (w.rallies || {})) { const r = w.rallies[id]; if (r.target) busy.add(r.target); }
    let n = 0;
    for (const id of Object.keys(w.objs)) {
      const ob = w.objs[id];
      if (ob.k !== kind || busy.has(id) || ob.occ) continue;
      if (o.minLvl && ob.lvl < o.minLvl) continue;
      if (o.maxLvl && ob.lvl > o.maxLvl) continue;
      if (o.res && ob.res !== o.res) continue;
      if (o.limit && n >= o.limit) break;
      delObj(w, id); n++;
    }
    return n;
  };
  E.adminPopulate = function (w) { populate(w, 1e6, true); };

  /* ============================== МИР ============================== */
  E.createWorld = function (o) {
    const now = o.now || Date.now();
    const w = {
      v: E.VERSION, seed: o.seed || Math.floor(Math.random() * 1e9), size: o.size || 240, mode: o.mode || 'online', created: now,
      nextId: 1, players: {}, alliances: {}, objs: {}, marches: {}, chat: [], events: [], lastSpawn: now, lastBotThink: now
    };
    const nb = o.bots == null ? 16 : o.bots;
    if (nb > 0) E.createBots(w, nb, now);
    populate(w, 1e6);
    return w;
  };
  E.migrateWorld = function (w) { E.resetOcc(w); E.spreadCrowdedObjects(w); };

  /* ============================== ТЕЛЕПОРТ ============================== */
  E.hasOutgoingAttack = function (w, p) {
    for (const id in w.marches) { const m = w.marches[id]; if (m.pid === p.id && m.kind === 'attack' && m.target && m.target.indexOf('p:') === 0 && m.st === 'go') return true; }
    return false;
  };
  function marchesOut(w, p) { let n = 0; for (const id in w.marches) if (w.marches[id].pid === p.id && w.marches[id].kind !== 'scout') n++; return n; }
  E.teleport = function (w, p, itemId, a, now) {
    if (marchesOut(w, p) > 0) return { error: 'Сначала верните все войска в город' };
    let spot;
    if (itemId === 'tp_random') spot = E.findSpawn(w, 0);
    else {
      if (itemId === 'tp_beginner' && E.chLvl(p) > 10) return { error: 'Телепорт новичка доступен только до 10 ур. Ратуши' };
      const x = int(a.x), y = int(a.y);
      if (x < 3 || y < 3 || x >= w.size - 3 || y >= w.size - 3) return { error: 'Неверные координаты' };
      // освобождаем текущее место
      const o = occ(w);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) o.delete(occKey(p.x + dx, p.y + dy));
      if (!free(w, x, y, 1)) {
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) o.set(occKey(p.x + dx, p.y + dy), 'p:' + p.id);
        return { error: 'Место занято или непроходимо' };
      }
      spot = { x: x, y: y };
    }
    const o = occ(w);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) o.delete(occKey(p.x + dx, p.y + dy));
    p.x = spot.x; p.y = spot.y;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) o.set(occKey(p.x + dx, p.y + dy), 'p:' + p.id);
    E.clearObjectsNearCity(w, p);
    return {};
  };

  /* ============================== СРАЖЕНИЕ ============================== */
  const COUNTER = 1.25, WEAK = 0.85;
  function counterMul(at, dt) {
    if (at === 'siege') return dt === 'city' ? 1.5 : 0.85;
    if (dt === 'siege') return 1.1;
    const T = D.TROOP_TYPES[at];
    if (T.counters === dt) return COUNTER;
    if (T.weak === dt) return WEAK;
    return 1;
  }
  function typeStat(b, type, stat) { return (b[type + stat] || 0) + (b['all' + stat] || 0); }

  // сторона: {troops:{unit:n}, bon:{}, skill:{kind,f,pve}|null, rageMul, name, barb:bool, garrison:bool, tower:atk, wallLvl}
  E.battle = function (A, B, opts) {
    opts = opts || {};
    const sides = [A, B];
    sides.forEach((s) => {
      s.left = {}; s.start = {}; s.lost = {};
      for (const u in s.troops) if (s.troops[u] > 0) { s.left[u] = s.troops[u]; s.start[u] = s.troops[u]; s.lost[u] = 0; }
      s.rage = 0; s.buffs = []; s.skillCasts = 0; s.dmgDealt = 0; s.healed = 0;
    });
    const total = (s) => { let t = 0; for (const u in s.left) t += s.left[u]; return t; };
    let round = 0;
    const MAXR = opts.maxRounds || 250;
    while (round < MAXR && total(A) >= 1 && total(B) >= 1) {
      round++;
      const kills = [{}, {}];
      for (let si = 0; si < 2; si++) {
        const S = sides[si], T = sides[1 - si];
        const nS = total(S), nT = total(T);
        const buffAtk = S.buffs.filter((b) => b.kind === 'buffAtk' && b.until >= round).reduce((m, b) => m + b.v, 0);
        const debuff = T.buffs.filter((b) => b.kind === 'debuff' && b.until >= round).reduce((m, b) => m + b.v, 0);
        const shield = T.buffs.filter((b) => b.kind === 'shield' && b.until >= round).reduce((m, b) => m + b.v, 0);
        let skillMul = 0;
        // ярость и навык
        if (S.skill) {
          S.rage += (S.hurt ? 180 : 120) * (1 + (S.bon.rage || 0) / 100);
          if (S.rage >= (S.skill.rage || 1000)) {
            S.rage = 0; S.skillCasts++;
            const f = S.skill.f;
            if (S.skill.kind === 'damage') skillMul = f / 200 * (1 + (S.bon.skillDmg || 0) / 100) * (S.skill.pve && T.barb ? 1.3 : 1);
            else if (S.skill.kind === 'buffAtk') S.buffs.push({ kind: 'buffAtk', v: f, until: round + 3 });
            else if (S.skill.kind === 'shield') S.buffs.push({ kind: 'shield', v: f, until: round + 3 });
            else if (S.skill.kind === 'debuff') T.buffs.push({ kind: 'debuff', v: f, until: round + 3 });
            else if (S.skill.kind === 'heal') S.pendingHeal = f / 200;
          }
        }
        const base = 260 * Math.sqrt(nS);
        for (const u in S.left) {
          const ud = D.UNITS[u] || S.unitDef[u];
          const share = S.left[u] / nS;
          let atk = ud.atk * (1 + (typeStat(S.bon, ud.type, 'Atk') + buffAtk) / 100);
          if (T.barb) atk *= 1 + (S.bon.barbDmg || 0) / 100;
          if (T.garrison) atk *= 1 + (S.bon.cityAtk || 0) / 100;
          if (S.barb) atk *= 0.55;
          const dmg = base * share * atk * (1 + skillMul) * (1 + debuff / 100) * (1 - Math.min(60, shield) / 100);
          S.dmgDealt += dmg;
          for (const v in T.left) {
            const vd = D.UNITS[v] || T.unitDef[v];
            const tshare = T.left[v] / nT;
            let def = vd.def * (1 + typeStat(T.bon, vd.type, 'Def') / 100);
            if (T.garrison) def *= 1 + ((T.bon.garrisonDef || 0) + (T.wallLvl || 0) * 0.4) / 100;
            const hp = vd.hp * (1 + typeStat(T.bon, vd.type, 'Hp') / 100);
            const cm = counterMul(ud.type, vd.type) * (T.garrison && ud.type === 'siege' ? 1.4 : 1);
            kills[1 - si][v] = (kills[1 - si][v] || 0) + dmg * tshare * cm * 3.5 / (def * hp);
          }
        }
        // башня
        if (S.tower && nT > 0) {
          const tk = S.tower * 0.25 * Math.sqrt(nT) / 100;
          for (const v in T.left) kills[1 - si][v] = (kills[1 - si][v] || 0) + tk * T.left[v] / nT;
        }
      }
      for (let si = 0; si < 2; si++) {
        const S = sides[si];
        let lostNow = 0, before = 0;
        for (const u in S.left) before += S.left[u];
        for (const u in kills[si]) {
          const k = Math.min(S.left[u], kills[si][u]);
          S.left[u] -= k; S.lost[u] += k; lostNow += k;
        }
        S.hurt = lostNow > before * 0.01;
        if (S.pendingHeal) {
          for (const u in S.lost) {
            const h = Math.min(S.lost[u], kills[si][u] ? kills[si][u] * S.pendingHeal : 0);
            S.lost[u] -= h; S.left[u] += h; S.healed += h;
          }
          S.pendingHeal = 0;
        }
      }
    }
    const res = { rounds: round };
    sides.forEach((s) => {
      for (const u in s.left) { s.left[u] = Math.round(s.left[u]); s.lost[u] = s.start[u] - s.left[u]; }
    });
    const ta = total(A), tb = total(B);
    res.winner = ta >= 1 && tb < 1 ? 'A' : tb >= 1 && ta < 1 ? 'B' : (ta / (E.troopTotal(A.start) || 1) >= tb / (E.troopTotal(B.start) || 1) ? 'A' : 'B');
    res.A = { start: A.start, lost: A.lost, left: A.left, skills: A.skillCasts, healed: Math.round(A.healed) };
    res.B = { start: B.start, lost: B.lost, left: B.left, skills: B.skillCasts, healed: Math.round(B.healed) };
    return res;
  };

  // армия варваров
  function barbTroops(o) {
    const mix = o.k === 'fort' ? D.fortArmy(o.lvl).tierMix : D.barbarianArmy(o.lvl).tierMix;
    const tr = {}; const def = {};
    const names = ['warrior', 'swordsman', 'spearman', 'longswordsman', 'royalguard'];
    const archers = ['slinger', 'bowman', 'compositebowman', 'crossbowman', 'royalcrossbowman'];
    mix.forEach((m, i) => {
      if (m <= 0) return;
      const n = o.n * m;
      tr['barb_inf' + i] = Math.round(n * 0.6); def['barb_inf' + i] = D.UNITS[names[i]];
      tr['barb_arc' + i] = Math.round(n * 0.4); def['barb_arc' + i] = D.UNITS[archers[i]];
    });
    for (const k in tr) if (!tr[k]) delete tr[k];
    return { troops: tr, unitDef: def };
  }

  /* ============================== МАРШИ ============================== */
  E.scoutCount = function (p) { const l = E.lvl(p, 'scoutcamp'); return l ? 1 + Math.floor(l / 6) : 0; };
  function marchCap(w, p, cmdId, now) {
    const bon = E.bonuses(w, p, now);
    const cb = cmdId ? E.cmdBonus(p, cmdId) : {};
    const base = D.CH_TROOP_CAP[E.chLvl(p) - 1] + (cmdId && p.cmds[cmdId] ? p.cmds[cmdId].lvl * 200 : 0);
    return Math.floor(base * (1 + ((bon.marchCap || 0) + (cb.marchCap || 0)) / 100));
  }
  E.marchCap = marchCap;
  function marchBonus(w, p, m, now) {
    const out = Object.assign({}, E.bonuses(w, p, now));
    const add = (src) => { for (const k in src) out[k] = (out[k] || 0) + src[k]; };
    if (m.cmd) add(E.cmdBonus(p, m.cmd, false));
    if (m.cmd2) add(E.cmdBonus(p, m.cmd2, true));
    return out;
  }
  function marchSpeed(w, p, troops, cmd, cmd2, now) {
    let s = 999;
    for (const u in troops) if (troops[u] > 0 && D.UNITS[u]) s = Math.min(s, D.UNITS[u].speed);
    if (s === 999) s = 80;
    const bon = E.bonuses(w, p, now);
    let pct = bon.marchSpeed || 0;
    if (cmd) pct += E.cmdBonus(p, cmd).marchSpeed || 0;
    if (cmd2) pct += E.cmdBonus(p, cmd2, true).marchSpeed || 0;
    return s * (1 + pct / 100) * E.spd(w, 'march');
  }
  function travelMs(dist, speed) { return Math.max(3000, dist * 300 / speed * 1000); }
  E.marchPos = function (m, now) {
    if (m.st === 'gather' || m.st === 'camp') return { x: m.x1, y: m.y1 };
    const k = Math.max(0, Math.min(1, (now - m.t0) / Math.max(1, m.t1 - m.t0)));
    return { x: m.x0 + (m.x1 - m.x0) * k, y: m.y0 + (m.y1 - m.y0) * k };
  };
  function loadCap(w, p, m, now) {
    const bon = marchBonus(w, p, m, now);
    let c = 0;
    for (const u in m.troops) c += (D.UNITS[u] ? D.UNITS[u].load : 0) * m.troops[u];
    return c * (1 + (bon.load || 0) / 100);
  }
  const RES_WEIGHT = { food: 1, wood: 1, stone: 1.5, gold: 2, gems: 250 };

  E.CMDS.march = function (w, p, a, now) {
    const kind = ['attack', 'gather', 'scout'].includes(a.kind) ? a.kind : 'attack';
    let tx, ty, target = null;
    if (a.target && String(a.target).indexOf('p:') === 0) {
      const t = w.players[String(a.target).slice(2)];
      if (!t) return { error: 'Цель не найдена' };
      if (t.id === p.id) return { error: 'Это ваш город' };
      if (t.alliance && t.alliance === p.alliance) return { error: 'Это ваш союзник' };
      tx = t.x; ty = t.y; target = 'p:' + t.id;
      if (kind === 'gather') return { error: 'Нельзя собирать в городе' };
      if (t.shield > now) return { error: 'Город под щитом мира' };
      if (t.newbie && E.chLvl(t) < 6 && kind === 'attack') return { error: 'Город под защитой новичка' };
    } else if (a.target && w.objs[a.target]) {
      const o = w.objs[a.target];
      tx = o.x; ty = o.y; target = o.id;
      if (kind === 'gather' && o.k !== 'node') return { error: 'Здесь нечего собирать' };
      if (kind === 'attack' && o.k !== 'barb') return { error: 'Эту цель нельзя атаковать' };
      if (kind === 'gather') {
        const nd = D.NODES[o.res];
        if (nd.tech && !(p.tech[nd.tech] >= 1)) return { error: 'Нужна технология «' + D.TECHS[nd.tech].name + '»' };
      }
    } else return { error: 'Цель не найдена' };

    const dist = Math.hypot(tx - p.x, ty - p.y);
    if (kind === 'scout') {
      const sc = E.scoutCount(p);
      if (!sc) return { error: 'Нужен Лагерь разведчиков' };
      let out = 0; for (const id in w.marches) if (w.marches[id].pid === p.id && w.marches[id].kind === 'scout') out++;
      if (out >= sc) return { error: 'Все разведчики заняты' };
      const bon = E.bonuses(w, p, now);
      const spd = 300 * (1 + ((bon.scoutSpeed || 0) + E.lvl(p, 'scoutcamp') * 2) / 100) * E.spd(w, 'march');
      const m = { id: 'm' + (w.nextId++), pid: p.id, name: p.name, kind: 'scout', troops: {}, cmd: null, cmd2: null, x0: p.x, y0: p.y, x1: tx, y1: ty, target: target, t0: now, t1: now + travelMs(dist, spd), st: 'go', load: {}, spd: spd };
      w.marches[m.id] = m;
      if (target.indexOf('p:') === 0) { const t = w.players[target.slice(2)]; E.toast(w, t.id, 'Ваш город разведывает ' + p.name + '!', 'bad'); if (t && !t.bot) E.markDirty(w, 'march_scout'); }
      if (!p.bot) E.markDirty(w, 'march_send');
      return { data: { id: m.id } };
    }

    if (marchesOut(w, p) >= E.marchSlots(p)) return { error: 'Нет свободных отрядов (' + E.marchSlots(p) + ')' };
    const cmd = String(a.cmd || '');
    if (!p.cmds[cmd]) return { error: 'Выберите командира' };
    if (p.cmds[cmd].busy) return { error: 'Командир уже в походе' };
    const cmd2 = a.cmd2 && p.cmds[a.cmd2] && a.cmd2 !== cmd ? String(a.cmd2) : null;
    if (cmd2 && p.cmds[cmd2].busy) return { error: 'Второй командир уже в походе' };
    const troops = {}; let tot = 0;
    for (const u in (a.troops || {})) {
      const n = int(a.troops[u]);
      if (n <= 0) continue;
      if (!D.UNITS[u] || (p.troops[u] || 0) < n) return { error: 'Недостаточно войск' };
      troops[u] = n; tot += n;
    }
    if (tot < 1) return { error: 'Выберите войска' };
    const cap = marchCap(w, p, cmd, now);
    if (tot > cap) return { error: 'Превышена вместимость отряда (' + cap + ')' };
    if (kind === 'attack' && target.indexOf('p:') !== 0) {
      if (!E.spendAp(p, 50, now)) return { error: 'Недостаточно очков действий (нужно 50)' };
    }
    if (kind === 'attack' && target.indexOf('p:') === 0) { p.shield = 0; } // атака снимает щит
    for (const u in troops) { p.troops[u] -= troops[u]; if (p.troops[u] <= 0) delete p.troops[u]; }
    const spd = marchSpeed(w, p, troops, cmd, cmd2, now);
    const m = {
      id: 'm' + (w.nextId++), pid: p.id, name: p.name, kind: kind, troops: troops, cmd: cmd, cmd2: cmd2,
      x0: p.x, y0: p.y, x1: tx, y1: ty, target: target, t0: now, t1: now + travelMs(dist, spd), st: 'go', load: {}, spd: spd
    };
    w.marches[m.id] = m;
    p.cmds[cmd].busy = m.id;
    if (cmd2) p.cmds[cmd2].busy = m.id;
    if (target.indexOf('p:') === 0) {
      const t = w.players[target.slice(2)];
      E.toast(w, t.id, '⚔ ' + p.name + ' атакует ваш город! Прибытие через ' + E.fmtTime((m.t1 - now) / 1000), 'bad');
      if (t && !t.bot) E.markDirty(w, 'march_attack');
    }
    if (!p.bot) E.markDirty(w, kind === 'attack' ? 'march_attack' : 'march_send');
    return { data: { id: m.id } };
  };
  E.CMDS.recall = function (w, p, a, now) {
    const m = w.marches[a.id];
    if (!m || m.pid !== p.id) return { error: 'Отряд не найден' };
    if (m.st === 'back') return { error: 'Отряд уже возвращается' };
    if (m.st === 'gather') finishGather(w, m, now, true);
    else sendBack(w, m, now);
    return {};
  };
  E.CMDS.marchInfo = function (w, p, a, now) {
    const cmd = String(a.cmd || '');
    return { data: { cap: marchCap(w, p, p.cmds[cmd] ? cmd : null, now), slots: E.marchSlots(p), out: marchesOut(w, p) } };
  };
  function sendBack(w, m, now) {
    const p = w.players[m.pid];
    const pos = E.marchPos(m, now);
    if (m.st === 'gather' && m.target && w.objs[m.target] && w.objs[m.target].occ === m.id) w.objs[m.target].occ = null;
    m.x0 = pos.x; m.y0 = pos.y;
    m.x1 = p ? p.x : pos.x; m.y1 = p ? p.y : pos.y;
    const dist = Math.hypot(m.x1 - m.x0, m.y1 - m.y0);
    m.t0 = now; m.t1 = now + travelMs(dist, m.spd || 80);
    m.st = 'back';
  }
  function arriveHome(w, m, now) {
    const p = w.players[m.pid];
    delete w.marches[m.id];
    if (!p) return;
    for (const u in m.troops) if (m.troops[u] > 0) p.troops[u] = (p.troops[u] || 0) + m.troops[u];
    for (const k in m.load) {
      if (k === 'gems') p.res.gems += Math.floor(m.load[k]);
      else p.res[k] = (p.res[k] || 0) + Math.floor(m.load[k]);
    }
    if (m.cmd && p.cmds[m.cmd]) p.cmds[m.cmd].busy = null;
    if (m.cmd2 && p.cmds[m.cmd2]) p.cmds[m.cmd2].busy = null;
    if (m.kind === 'gather') {
      let s = 0; for (const k in m.load) s += m.load[k];
      if (s > 0) E.toast(w, p.id, 'Отряд вернулся с ресурсами: ' + Object.keys(m.load).map((k) => D.RESOURCES[k].name + ' ' + E.fmt(m.load[k])).join(', '), 'good');
    }
    if (!p.bot) E.markDirty(w, 'march_home');
  }

  // распределение потерь: тяжелораненые в госпиталь, остальные гибнут
  function applyCasualties(w, p, lost, severeShare, deadShare, now) {
    const cap = E.hospitalCap(w, p, now);
    let room = Math.max(0, cap - E.woundedTotal(p));
    const out = { dead: {}, wounded: {}, light: {} };
    for (const u in lost) {
      const n = Math.round(lost[u]);
      if (n <= 0) continue;
      const dead = Math.round(n * deadShare);
      const severe = Math.round(n * severeShare);
      const light = n - dead - severe;
      const toHosp = Math.min(room, severe);
      room -= toHosp;
      const overflow = severe - toHosp;
      if (toHosp > 0) { p.wounded[u] = (p.wounded[u] || 0) + toHosp; out.wounded[u] = toHosp; }
      if (dead + overflow > 0) out.dead[u] = dead + overflow;
      if (light > 0) out.light[u] = light;
      p.stats.dead = (p.stats.dead || 0) + dead + overflow;
    }
    return out;
  }
  function killPoints(lost) {
    const kp = [0.2, 2, 4, 10, 20];
    let s = 0;
    for (const u in lost) { const ud = D.UNITS[u]; if (ud) s += kp[ud.tier - 1] * lost[u]; }
    return Math.round(s);
  }
  function cmdSkillSide(p, cmd) {
    if (!cmd || !p.cmds[cmd]) return null;
    const def = D.COMMANDERS[cmd].skills[0];
    const lv = p.cmds[cmd].sk[0] || 1;
    return { kind: def.kind, f: def.f[lv - 1], pve: def.pve, rage: 1000, name: def.name };
  }
  function troopsSummary(tr) { const o = {}; for (const u in tr) if (tr[u] > 0) o[u] = Math.round(tr[u]); return o; }

  function arriveAttackBarb(w, m, now) {
    const p = w.players[m.pid];
    const o = w.objs[m.target];
    if (!o || o.k !== 'barb') {
      E.mail(w, p, 'report', 'Цель исчезла', { text: 'Когда отряд прибыл, варваров уже не было.' });
      sendBack(w, m, now);
      if (p && !p.bot) E.markDirty(w, 'battle_barb');
      return;
    }
    const bt = barbTroops(o);
    const A = { troops: m.troops, bon: marchBonus(w, p, m, now), skill: cmdSkillSide(p, m.cmd), unitDef: {} };
    const Bs = { troops: bt.troops, bon: {}, skill: null, barb: true, unitDef: bt.unitDef };
    A.unitDef = {};
    const r = E.battle(A, Bs, { maxRounds: 200 });
    // потери атакующего: 70% лёгкие ранения (возвращаются), 30% тяжёлые
    const cas = applyCasualties(w, p, r.A.lost, 0.3, 0, now);
    m.troops = {};
    for (const u in r.A.left) if (r.A.left[u] > 0) m.troops[u] = r.A.left[u];
    for (const u in cas.light) m.troops[u] = (m.troops[u] || 0) + cas.light[u];
    let barbLost = 0; for (const u in r.B.lost) barbLost += r.B.lost[u];
    const win = r.winner === 'A' && E.troopTotal(r.B.left) < 1;
    const report = {
      kind: 'barb', win: win, x: o.x, y: o.y, lvl: o.lvl, rounds: r.rounds,
      me: { name: p.name, cmd: m.cmd, cmd2: m.cmd2, start: troopsSummary(r.A.start), left: troopsSummary(r.A.left), wounded: cas.wounded, light: cas.light, dead: cas.dead, skills: r.A.skills, healed: r.A.healed },
      enemy: { name: 'Варвары ' + o.lvl + ' ур.', start: o.n, lost: Math.round(barbLost), left: Math.max(0, Math.round(o.n - barbLost)) }
    };
    if (win) {
      const rw = D.barbarianReward(o.lvl);
      const lootMul = E.gcfg(w).barb.loot;
      if (lootMul !== 1) { const r2 = {}; for (const k in rw.res) r2[k] = Math.round(rw.res[k] * lootMul); rw.res = r2; }
      const xp = rw.xp;
      const ups = E.addCmdXp(w, p, m.cmd, xp);
      if (m.cmd2) E.addCmdXp(w, p, m.cmd2, xp);
      // ресурсы ограничены грузоподъёмностью
      const lc = loadCap(w, p, m, now);
      let used = 0;
      const got = {};
      for (const k in rw.res) {
        const v = Math.min(rw.res[k], Math.max(0, lc - used));
        if (v > 0) { got[k] = v; used += v; m.load[k] = (m.load[k] || 0) + v; }
      }
      const items = [];
      const roll = (ch, id, n) => { if (Math.random() < ch) { E.addItem(p, id, n); items.push([id, n]); } };
      roll(0.35, o.lvl < 10 ? 'tome_500' : o.lvl < 20 ? 'tome_1000' : 'tome_5000', E.rand(1, 2));
      roll(0.25, E.pick(['speed_univ_5m', 'speed_univ_15m', 'speed_train_15m', 'speed_build_15m']), 1);
      roll(0.30, E.pick(['mat_leather', 'mat_ironore', 'mat_ebony', 'mat_bone']), E.rand(1, 3));
      roll(0.04 + o.lvl * 0.002, 'key_silver', 1);
      roll(0.02, 'starlight', 1);
      p.stats.barbs = (p.stats.barbs || 0) + 1;
      p.stats.maxBarb = Math.max(p.stats.maxBarb || 0, o.lvl);
      E.daily(p, 'barb', 1, now);
      report.reward = { xp: xp, res: got, items: items, levelUps: ups };
      delObj(w, o.id);
      E.respawnNearby(w, o);
    } else {
      o.n = Math.max(1, Math.round(o.n - barbLost));
    }
    p.stats[win ? 'wins' : 'losses'] = (p.stats[win ? 'wins' : 'losses'] || 0) + 1;
    if (!p.bot || win === false) E.mail(w, p, 'report', (win ? 'Победа над варварами ' : 'Поражение от варваров ') + o.lvl + ' ур.', report);
    E.ev(w, 'all', { type: 'battle', x: o.x, y: o.y });
    sendBack(w, m, now);
    if (p && !p.bot) E.markDirty(w, 'battle_barb');
  }

  function arriveAttackCity(w, m, now) {
    const p = w.players[m.pid];
    const t = w.players[m.target.slice(2)];
    if (!t) { sendBack(w, m, now); if (p && !p.bot) E.markDirty(w, 'battle_city'); return; }
    if (t.shield > now) {
      E.mail(w, p, 'report', 'Атака сорвана', { text: 'Город ' + t.name + ' был под щитом мира.' });
      sendBack(w, m, now);
      if ((p && !p.bot) || !t.bot) E.markDirty(w, 'battle_city');
      return;
    }
    E.update(w, t, now);
    const tl = E.lvl(t, 'watchtower');
    const wl = E.lvl(t, 'wall');
    // лучший командир обороны
    let defCmd = null; let best = -1;
    for (const c in t.cmds) if (!t.cmds[c].busy && t.cmds[c].lvl > best) { best = t.cmds[c].lvl; defCmd = c; }
    const defBon = Object.assign({}, E.bonuses(w, t, now));
    if (defCmd) { const cb = E.cmdBonus(t, defCmd); for (const k in cb) defBon[k] = (defBon[k] || 0) + cb[k]; }
    const A = { troops: m.troops, bon: marchBonus(w, p, m, now), skill: cmdSkillSide(p, m.cmd), unitDef: {} };
    const Bs = { troops: Object.assign({}, t.troops), bon: defBon, skill: cmdSkillSide(t, defCmd), garrison: true, wallLvl: wl, tower: 100 + tl * 60, unitDef: {} };
    let r;
    if (E.troopTotal(Bs.troops) < 1) {
      r = { rounds: 0, winner: 'A', A: { start: m.troops, lost: {}, left: Object.assign({}, m.troops), skills: 0, healed: 0 }, B: { start: {}, lost: {}, left: {}, skills: 0, healed: 0 } };
    } else r = E.battle(A, Bs, { maxRounds: 250 });
    // атакующий: 50% погибают, 50% в госпиталь; защитник: всё в госпиталь (переполнение — гибель)
    const casA = applyCasualties(w, p, r.A.lost, 0.5, 0.5, now);
    const casB = applyCasualties(w, t, r.B.lost, 1, 0, now);
    for (const u in r.B.lost) { t.troops[u] = Math.max(0, (t.troops[u] || 0) - Math.round(r.B.lost[u])); if (!t.troops[u]) delete t.troops[u]; }
    m.troops = {};
    for (const u in r.A.left) if (r.A.left[u] > 0) m.troops[u] = r.A.left[u];
    const kpA = killPoints(r.B.lost), kpB = killPoints(r.A.lost);
    p.stats.killPts = (p.stats.killPts || 0) + kpA; p.stats.kills = (p.stats.kills || 0) + E.troopTotal(r.B.lost);
    t.stats.killPts = (t.stats.killPts || 0) + kpB; t.stats.kills = (t.stats.kills || 0) + E.troopTotal(r.A.lost);
    const win = r.winner === 'A' && E.troopTotal(r.B.left) < 1;
    let plunder = {};
    if (win) {
      // грабёж: всё сверх защиты склада, но не больше грузоподъёмности
      const prot = E.protectCap(w, t, now);
      const lc = loadCap(w, p, m, now);
      // доступно для грабежа: половина сверх защиты склада; груз делится пропорционально
      const avail = {}; let totW = 0;
      for (const k of D.RES_KEYS) { avail[k] = Math.max(0, (t.res[k] - prot[k]) * 0.5); totW += avail[k] * RES_WEIGHT[k]; }
      const k0 = totW > lc ? lc / totW : 1;
      for (const k of D.RES_KEYS) {
        const take = Math.floor(avail[k] * k0);
        if (take > 0) { t.res[k] -= take; plunder[k] = take; m.load[k] = (m.load[k] || 0) + take; }
      }
      // стена горит
      const dur = D.WALL_DURABILITY[wl - 1];
      let siege = 0; for (const u in m.troops) if (D.UNITS[u].type === 'siege') siege += m.troops[u];
      t.wall.dmg = (t.wall.dmg || 0) + dur * (0.12 + Math.min(0.25, siege / Math.max(1, E.troopTotal(m.troops)) * 0.5));
      t.wall.fire = now + 30 * 60000;
      if (t.wall.dmg >= dur) {
        t.wall.dmg = 0; t.wall.fire = 0;
        const s = E.findSpawn(w, 0);
        const o = occ(w);
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) o.delete(occKey(t.x + dx, t.y + dy));
        t.x = s.x; t.y = s.y;
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) o.set(occKey(t.x + dx, t.y + dy), 'p:' + t.id);
        E.mail(w, t, 'system', 'Город перенесён', { text: 'Прочность стены упала до нуля, и ваш город был перенесён в случайное место.' });
      }
      p.stats.wins = (p.stats.wins || 0) + 1;
    } else p.stats.losses = (p.stats.losses || 0) + 1;
    const rep = (meIsAtk) => ({
      kind: 'city', win: meIsAtk ? win : !win, x: t.x, y: t.y, rounds: r.rounds, attacker: p.name, defender: t.name,
      me: meIsAtk ? { name: p.name, cmd: m.cmd, cmd2: m.cmd2, start: troopsSummary(r.A.start), left: troopsSummary(r.A.left), wounded: casA.wounded, dead: casA.dead, skills: r.A.skills, kp: kpA }
        : { name: t.name, cmd: defCmd, start: troopsSummary(r.B.start), left: troopsSummary(r.B.left), wounded: casB.wounded, dead: casB.dead, skills: r.B.skills, kp: kpB },
      enemy: meIsAtk ? { name: t.name, cmd: defCmd, start: troopsSummary(r.B.start), left: troopsSummary(r.B.left), lostTotal: E.troopTotal(r.B.lost) }
        : { name: p.name, cmd: m.cmd, start: troopsSummary(r.A.start), left: troopsSummary(r.A.left), lostTotal: E.troopTotal(r.A.lost) },
      plunder: plunder, wall: { lvl: wl, dmg: Math.round(t.wall.dmg), max: D.WALL_DURABILITY[wl - 1] }
    });
    E.mail(w, p, 'report', (win ? 'Победа: ' : 'Поражение: ') + 'атака на ' + t.name, rep(true));
    E.mail(w, t, 'report', (win ? 'Ваш город разграблен: ' : 'Атака отбита: ') + p.name, rep(false));
    E.ev(w, 'all', { type: 'battle', x: t.x, y: t.y });
    sendBack(w, m, now);
    if ((p && !p.bot) || (t && !t.bot)) E.markDirty(w, 'battle_city');
  }

  function arriveGather(w, m, now) {
    const p = w.players[m.pid];
    const o = w.objs[m.target];
    if (!o || o.k !== 'node') { E.toast(w, p.id, 'Ресурсная точка исчезла, отряд возвращается', 'info'); sendBack(w, m, now); if (p && !p.bot) E.markDirty(w, 'march_gather'); return; }
    if (o.occ && w.marches[o.occ] && w.marches[o.occ].id !== m.id) {
      const other = w.marches[o.occ];
      const op = w.players[other.pid];
      if (!op || op.id === p.id || (op.alliance && op.alliance === p.alliance)) { E.toast(w, p.id, 'Точку уже занял союзник', 'info'); sendBack(w, m, now); if (p && !p.bot) E.markDirty(w, 'march_gather'); return; }
      // бой за точку
      const A = { troops: m.troops, bon: marchBonus(w, p, m, now), skill: cmdSkillSide(p, m.cmd), unitDef: {} };
      const Bs = { troops: other.troops, bon: marchBonus(w, op, other, now), skill: cmdSkillSide(op, other.cmd), unitDef: {} };
      const r = E.battle(A, Bs, {});
      const casA = applyCasualties(w, p, r.A.lost, 0.6, 0.2, now);
      const casB = applyCasualties(w, op, r.B.lost, 0.6, 0.2, now);
      m.troops = troopsSummary(r.A.left); other.troops = troopsSummary(r.B.left);
      const kpA = killPoints(r.B.lost), kpB = killPoints(r.A.lost);
      p.stats.killPts = (p.stats.killPts || 0) + kpA; op.stats.killPts = (op.stats.killPts || 0) + kpB;
      const winA = r.winner === 'A';
      const mk = (me, en, cas, win, kp) => ({ kind: 'field', win: win, x: o.x, y: o.y, rounds: r.rounds, me: Object.assign({ cas: cas, kp: kp }, me), enemy: en });
      E.mail(w, p, 'report', (winA ? 'Победа' : 'Поражение') + ' в бою за ' + D.NODES[o.res].name, mk({ name: p.name, start: troopsSummary(r.A.start), left: m.troops, wounded: casA.wounded, dead: casA.dead }, { name: op.name, start: troopsSummary(r.B.start), left: other.troops }, casA, winA, kpA));
      E.mail(w, op, 'report', (winA ? 'Поражение' : 'Победа') + ' в бою за ' + D.NODES[o.res].name, mk({ name: op.name, start: troopsSummary(r.B.start), left: other.troops, wounded: casB.wounded, dead: casB.dead }, { name: p.name, start: troopsSummary(r.A.start), left: m.troops }, casB, !winA, kpB));
      E.ev(w, 'all', { type: 'battle', x: o.x, y: o.y });
      if ((p && !p.bot) || (op && !op.bot)) E.markDirty(w, 'battle_node');
      if (winA) { finishGather(w, other, now, true); }
      else { sendBack(w, m, now); return; }
    }
    if (E.troopTotal(m.troops) < 1) { sendBack(w, m, now); return; }
    // начинаем сбор
    const bon = marchBonus(w, p, m, now);
    const rate = D.GATHER_RATE[o.res] * (1 + ((bon[o.res + 'Gather'] || 0) + (bon.gatherAll || 0)) / 100) * (p.bot ? 1.5 : 1) * E.spd(w, 'gather');
    const cap = loadCap(w, p, m, now) / RES_WEIGHT[o.res];
    const amount = Math.min(o.amount, cap);
    m.st = 'gather'; m.gStart = now; m.gRate = rate; m.gAmount = amount; m.gRes = o.res;
    m.gEnd = now + amount / rate * 3600000;
    m.x0 = m.x1; m.y0 = m.y1;
    o.occ = m.id;
    if (p && !p.bot) E.markDirty(w, 'march_gather');
  }
  function finishGather(w, m, now, early) {
    const o = w.objs[m.target];
    const p = w.players[m.pid];
    const elapsed = Math.max(0, Math.min(now, m.gEnd) - m.gStart);
    const completed = !early && now >= m.gEnd;
    const got = completed
      ? Math.min(o ? o.amount : m.gAmount, Math.round(m.gAmount))
      : Math.min(m.gAmount, Math.floor(m.gRate * elapsed / 3600000));
    if (got > 0) {
      m.load[m.gRes] = (m.load[m.gRes] || 0) + got;
      if (p) {
        p.stats.gathered = (p.stats.gathered || 0) + (m.gRes === 'gems' ? got * 50 : got);
        E.daily(p, 'gather', m.gRes === 'gems' ? got * 50 : got, now);
      }
    }
    if (o) {
      o.amount -= got;
      if (o.occ === m.id) o.occ = null;
      if (o.amount <= (o.res === 'gems' ? 1 : 100)) {
        delObj(w, o.id);
        E.respawnNearby(w, o);
        E.ev(w, 'all', { type: 'mapRefresh', x: o.x, y: o.y });
      }
    }
    sendBack(w, m, now);
    if (p && !p.bot) E.markDirty(w, 'gather_finish');
  }

  function arriveScout(w, m, now) {
    const p = w.players[m.pid];
    let rep;
    if (m.target.indexOf('p:') === 0) {
      const t = w.players[m.target.slice(2)];
      if (!t) { sendBack(w, m, now); return; }
      if (t.shield > now) rep = { kind: 'scout', fail: true, text: 'Город под щитом мира — разведка невозможна.', name: t.name };
      else {
        E.update(w, t, now);
        const prot = E.protectCap(w, t, now);
        const res = {}; for (const k of D.RES_KEYS) res[k] = Math.max(0, Math.floor(t.res[k] - prot[k]));
        const bl = {}; ['cityhall', 'wall', 'watchtower', 'hospital', 'storehouse'].forEach((b) => { bl[b] = E.lvl(t, b); });
        const al = E.allianceOf(w, t);
        rep = {
          kind: 'scout', name: t.name, x: t.x, y: t.y, power: t.power, alliance: al ? al.tag : '', civ: t.civ,
          troops: troopsSummary(t.troops), total: E.troopTotal(t.troops), res: res, buildings: bl,
          wall: { dmg: Math.round(t.wall.dmg || 0), max: D.WALL_DURABILITY[E.lvl(t, 'wall') - 1] },
          cmds: Object.keys(t.cmds).filter((c) => !t.cmds[c].busy).slice(0, 3).map((c) => ({ id: c, lvl: t.cmds[c].lvl }))
        };
        E.mail(w, t, 'system', 'Ваш город разведан', { text: 'Разведчики игрока ' + p.name + ' осмотрели ваш город.' });
      }
    } else {
      const o = w.objs[m.target];
      if (!o) rep = { kind: 'scout', fail: true, text: 'Цель исчезла.' };
      else if (o.k === 'barb') { const bt = barbTroops(o); rep = { kind: 'scout', barb: true, lvl: o.lvl, x: o.x, y: o.y, total: o.n, troops: bt.troops }; }
      else rep = { kind: 'scout', node: true, res: o.res, lvl: o.lvl, x: o.x, y: o.y, amount: o.amount, occ: o.occ && w.marches[o.occ] ? w.marches[o.occ].name : null };
    }
    E.mail(w, p, 'scout', 'Отчёт разведки' + (rep.name ? ': ' + rep.name : ''), rep);
    sendBack(w, m, now);
    const st = m.target && m.target.indexOf('p:') === 0 ? w.players[m.target.slice(2)] : null;
    if ((p && !p.bot) || (st && !st.bot)) E.markDirty(w, 'scout_arrive');
  }

  function processMarches(w, now) {
    processRallies(w, now);
    for (const id in w.marches) {
      const m = w.marches[id];
      if (!m || m.st === 'inrally' || m.st === 'camp') continue;
      if (m.st === 'go' && m.t1 <= now && m.kind === 'rallyjoin') {
        const r = w.rallies && w.rallies[m.rally];
        if (!r || r.launched) { sendBack(w, m, now); continue; }
        m.st = 'camp'; m.x0 = m.x1; m.y0 = m.y1;
        continue;
      }
      if (m.st === 'go' && m.t1 <= now && m.rally && w.rallies && w.rallies[m.rally] && w.rallies[m.rally].launched) { arriveRally(w, m, now); continue; }
      if (m.st === 'go' && m.t1 <= now) {
        if (m.kind === 'scout') arriveScout(w, m, now);
        else if (m.kind === 'gather') arriveGather(w, m, now);
        else if (m.target && m.target.indexOf('p:') === 0) arriveAttackCity(w, m, now);
        else arriveAttackBarb(w, m, now);
        if (w.marches[id] && E.troopTotal(m.troops) < 1 && m.kind !== 'scout' && m.st !== 'gather') {
          // отряд уничтожен
          const p = w.players[m.pid];
          delete w.marches[id];
          if (p) { if (m.cmd && p.cmds[m.cmd]) p.cmds[m.cmd].busy = null; if (m.cmd2 && p.cmds[m.cmd2]) p.cmds[m.cmd2].busy = null; }
        }
      } else if (m.st === 'gather' && m.gEnd <= now) finishGather(w, m, now, false);
      else if (m.st === 'back' && m.t1 <= now) arriveHome(w, m, now);
    }
  }


  /* ============================== СБОРЫ АЛЬЯНСА ============================== */
  E.rallyCap = function (p) { const l = E.lvl(p, 'castle'); return l ? 20000 + l * 12000 : 0; };
  function rallyTotal(w, r) {
    let s = 0;
    for (const mid of r.marches) { const m = w.marches[mid]; if (m) s += E.troopTotal(m.troops); }
    return s;
  }
  function pickTroops(p, src) {
    const troops = {}; let tot = 0;
    for (const u in (src || {})) {
      const n = int(src[u]);
      if (n <= 0) continue;
      if (!D.UNITS[u] || (p.troops[u] || 0) < n) return { error: 'Недостаточно войск' };
      troops[u] = n; tot += n;
    }
    if (tot < 1) return { error: 'Выберите войска' };
    return { troops: troops, tot: tot };
  }
  function checkCmds(p, a) {
    const cmd = String(a.cmd || '');
    if (!p.cmds[cmd]) return { error: 'Выберите командира' };
    if (p.cmds[cmd].busy) return { error: 'Командир уже в походе' };
    const cmd2 = a.cmd2 && p.cmds[a.cmd2] && a.cmd2 !== cmd ? String(a.cmd2) : null;
    if (cmd2 && p.cmds[cmd2].busy) return { error: 'Второй командир уже в походе' };
    return { cmd: cmd, cmd2: cmd2 };
  }
  E.CMDS.rally = function (w, p, a, now) {
    if (!p.alliance) return { error: 'Сбор доступен только в альянсе' };
    const cap = E.rallyCap(p);
    if (!cap) return { error: 'Нужен Замок (7 ур. Ратуши)' };
    if (marchesOut(w, p) >= E.marchSlots(p)) return { error: 'Нет свободных отрядов' };
    w.rallies = w.rallies || {};
    for (const id in w.rallies) if (w.rallies[id].pid === p.id && !w.rallies[id].done) return { error: 'У вас уже есть активный сбор' };
    let tx, ty, target;
    if (a.target && String(a.target).indexOf('p:') === 0) {
      const t = w.players[String(a.target).slice(2)];
      if (!t || t.id === p.id || (t.alliance && t.alliance === p.alliance)) return { error: 'Неверная цель' };
      if (t.shield > now) return { error: 'Город под щитом мира' };
      if (t.newbie && E.chLvl(t) < 6) return { error: 'Город под защитой новичка' };
      tx = t.x; ty = t.y; target = 'p:' + t.id;
    } else {
      const o = w.objs[a.target];
      if (!o || o.k !== 'fort') return { error: 'Сбор можно объявить на крепость варваров или вражеский город' };
      tx = o.x; ty = o.y; target = o.id;
    }
    const c = checkCmds(p, a); if (c.error) return c;
    const t = pickTroops(p, a.troops); if (t.error) return t;
    if (t.tot > E.marchCap(w, p, c.cmd, now)) return { error: 'Превышена вместимость отряда' };
    if (target.indexOf('p:') !== 0 && !E.spendAp(p, 100, now)) return { error: 'Недостаточно очков действий (нужно 100)' };
    if (target.indexOf('p:') === 0) p.shield = 0;
    const wait = [60, 300, 600, 1800].includes(int(a.wait)) ? int(a.wait) : 300;
    for (const u in t.troops) { p.troops[u] -= t.troops[u]; if (p.troops[u] <= 0) delete p.troops[u]; }
    const rid = 'r' + (w.nextId++);
    const m = { id: 'm' + (w.nextId++), pid: p.id, name: p.name, kind: 'rallyjoin', rally: rid, troops: t.troops, cmd: c.cmd, cmd2: c.cmd2, x0: p.x, y0: p.y, x1: p.x, y1: p.y, target: target, t0: now, t1: now, st: 'camp', load: {}, spd: marchSpeed(w, p, t.troops, c.cmd, c.cmd2, now) };
    w.marches[m.id] = m;
    p.cmds[c.cmd].busy = m.id; if (c.cmd2) p.cmds[c.cmd2].busy = m.id;
    w.rallies[rid] = { id: rid, pid: p.id, name: p.name, alliance: p.alliance, target: target, tx: tx, ty: ty, launch: now + wait * 1000, cap: cap, marches: [m.id], created: now };
    E.ev(w, 'alliance:' + p.alliance, { type: 'toast', text: p.name + ' объявил(а) сбор! Присоединяйтесь в окне альянса.', kind: 'info' });
    return { data: { id: rid } };
  };
  E.CMDS.joinRally = function (w, p, a, now) {
    const r = w.rallies && w.rallies[a.rally];
    if (!r || r.launched) return { error: 'Сбор уже выступил или отменён' };
    if (r.alliance !== p.alliance) return { error: 'Это сбор другого альянса' };
    if (r.marches.some((mid) => w.marches[mid] && w.marches[mid].pid === p.id)) return { error: 'Вы уже участвуете в этом сборе' };
    if (marchesOut(w, p) >= E.marchSlots(p)) return { error: 'Нет свободных отрядов' };
    const c = checkCmds(p, a); if (c.error) return c;
    const t = pickTroops(p, a.troops); if (t.error) return t;
    if (t.tot > E.marchCap(w, p, c.cmd, now)) return { error: 'Превышена вместимость отряда' };
    const room = r.cap - rallyTotal(w, r);
    if (t.tot > room) return { error: 'В сборе осталось места: ' + Math.max(0, room) };
    const leader = w.players[r.pid];
    if (!leader) return { error: 'Лидер сбора не найден' };
    for (const u in t.troops) { p.troops[u] -= t.troops[u]; if (p.troops[u] <= 0) delete p.troops[u]; }
    const spd = marchSpeed(w, p, t.troops, c.cmd, c.cmd2, now);
    const dist = Math.hypot(leader.x - p.x, leader.y - p.y);
    const m = { id: 'm' + (w.nextId++), pid: p.id, name: p.name, kind: 'rallyjoin', rally: r.id, troops: t.troops, cmd: c.cmd, cmd2: c.cmd2, x0: p.x, y0: p.y, x1: leader.x, y1: leader.y, target: r.target, t0: now, t1: now + travelMs(dist, spd), st: 'go', load: {}, spd: spd };
    w.marches[m.id] = m;
    p.cmds[c.cmd].busy = m.id; if (c.cmd2) p.cmds[c.cmd2].busy = m.id;
    r.marches.push(m.id);
    return { data: { id: m.id } };
  };
  E.CMDS.rallyCancel = function (w, p, a, now) {
    const r = w.rallies && w.rallies[a.rally];
    if (!r || r.pid !== p.id) return { error: 'Сбор не найден' };
    if (r.launched) return { error: 'Сбор уже выступил' };
    r.marches.forEach((mid) => { const m = w.marches[mid]; if (m) sendBack(w, m, now); });
    delete w.rallies[r.id];
    return {};
  };
  E.rallyList = function (w, p, now) {
    if (!p.alliance || !w.rallies) return [];
    const out = [];
    for (const id in w.rallies) {
      const r = w.rallies[id];
      if (r.alliance !== p.alliance) continue;
      let tname = '';
      if (r.target.indexOf('p:') === 0) { const t = w.players[r.target.slice(2)]; tname = t ? 'Город ' + t.name : '—'; }
      else { const o = w.objs[r.target]; tname = o ? 'Крепость варваров ' + o.lvl + ' ур.' : 'Цель исчезла'; }
      out.push({ id: id, leader: r.name, pid: r.pid, target: tname, tx: r.tx, ty: r.ty, launch: r.launch, launched: !!r.launched, arrive: r.arrive || 0, total: rallyTotal(w, r), cap: r.cap,
        n: r.marches.filter((mid) => w.marches[mid]).length, joined: r.marches.some((mid) => w.marches[mid] && w.marches[mid].pid === p.id) });
    }
    return out;
  };
  function processRallies(w, now) {
    if (!w.rallies) return;
    for (const id in w.rallies) {
      const r = w.rallies[id];
      if (r.launched) { if (!w.marches[r.main]) delete w.rallies[id]; continue; }
      if (r.launch > now) continue;
      const leader = w.players[r.pid];
      const lm = w.marches[r.marches[0]];
      if (!leader || !lm) { r.marches.forEach((mid) => { const m = w.marches[mid]; if (m) sendBack(w, m, now); }); delete w.rallies[id]; continue; }
      // цель ещё существует?
      let ok = true;
      if (r.target.indexOf('p:') === 0) { const t = w.players[r.target.slice(2)]; ok = !!t; if (t) { r.tx = t.x; r.ty = t.y; } }
      else ok = !!w.objs[r.target];
      const members = [];
      r.marches.forEach((mid) => {
        const m = w.marches[mid];
        if (!m) return;
        if (m.st === 'camp' && ok) { m.st = 'inrally'; members.push(mid); }
        else if (m.st === 'go') sendBack(w, m, now);
      });
      if (!ok || !members.length) {
        const hasHuman = (!leader.bot) || members.some((mid) => { const mm = w.marches[mid]; return mm && w.players[mm.pid] && !w.players[mm.pid].bot; });
        members.forEach((mid) => sendBack(w, w.marches[mid], now)); delete w.rallies[id]; E.ev(w, 'alliance:' + r.alliance, { type: 'toast', text: 'Сбор отменён: цель исчезла', kind: 'info' });
        if (hasHuman) E.markDirty(w, 'rally_cancel');
        continue;
      }
      const troops = {};
      members.forEach((mid) => { const m = w.marches[mid]; for (const u in m.troops) troops[u] = (troops[u] || 0) + m.troops[u]; });
      const dist = Math.hypot(r.tx - leader.x, r.ty - leader.y);
      let spd = 999; members.forEach((mid) => { spd = Math.min(spd, w.marches[mid].spd || 80); });
      const main = { id: 'm' + (w.nextId++), pid: r.pid, name: r.name + ' (сбор)', kind: 'attack', rally: id, troops: troops, cmd: lm.cmd, cmd2: lm.cmd2, x0: leader.x, y0: leader.y, x1: r.tx, y1: r.ty, target: r.target, t0: now, t1: now + travelMs(dist, spd), st: 'go', load: {}, spd: spd, members: members };
      w.marches[main.id] = main;
      r.launched = true; r.main = main.id; r.arrive = main.t1;
      E.ev(w, 'alliance:' + r.alliance, { type: 'toast', text: 'Сбор ' + r.name + ' выступил!', kind: 'good' });
      const rt = r.target.indexOf('p:') === 0 ? w.players[r.target.slice(2)] : null;
      if (rt) E.toast(w, rt.id, '⚔ Сбор альянса идёт на ваш город! Прибытие через ' + E.fmtTime((main.t1 - now) / 1000), 'bad');
      if (!leader.bot || (rt && !rt.bot) || members.some((mid) => { const mm = w.marches[mid]; return mm && w.players[mm.pid] && !w.players[mm.pid].bot; })) {
        E.markDirty(w, 'rally_launch');
      }
    }
  }
  function arriveRally(w, main, now) {
    const r = w.rallies[main.rally];
    const leader = w.players[main.pid];
    const members = (main.members || []).map((mid) => w.marches[mid]).filter(Boolean);
    delete w.marches[main.id];
    if (r) delete w.rallies[r.id];
    const finish = () => {
      members.forEach((m) => { m.x0 = main.x1; m.y0 = main.y1; m.x1 = main.x1; m.y1 = main.y1; m.st = 'go'; m.t0 = now; m.t1 = now; sendBack(w, m, now); });
      if ((leader && !leader.bot) || members.some((m) => w.players[m.pid] && !w.players[m.pid].bot)) E.markDirty(w, 'battle_rally');
    };
    if (!leader || !members.length) { finish(); return; }
    let defTroops, defBon = {}, defSkill = null, garrison = false, wallLvl = 0, tower = 0, defUnit = {}, t = null, o = null, defCmd = null;
    if (main.target.indexOf('p:') === 0) {
      t = w.players[main.target.slice(2)];
      if (!t || t.shield > now) { members.forEach((m) => E.mail(w, w.players[m.pid], 'report', 'Сбор сорван', { text: 'Цель недоступна (щит или перенос города).' })); finish(); return; }
      E.update(w, t, now);
      let best = -1; for (const c in t.cmds) if (!t.cmds[c].busy && t.cmds[c].lvl > best) { best = t.cmds[c].lvl; defCmd = c; }
      defBon = Object.assign({}, E.bonuses(w, t, now)); if (defCmd) { const cb = E.cmdBonus(t, defCmd); for (const k in cb) defBon[k] = (defBon[k] || 0) + cb[k]; }
      defTroops = Object.assign({}, t.troops); defSkill = cmdSkillSide(t, defCmd); garrison = true; wallLvl = E.lvl(t, 'wall'); tower = 100 + E.lvl(t, 'watchtower') * 60;
    } else {
      o = w.objs[main.target];
      if (!o) { members.forEach((m) => E.mail(w, w.players[m.pid], 'report', 'Сбор сорван', { text: 'Крепость уже разрушена.' })); finish(); return; }
      const bt = barbTroops(o); defTroops = bt.troops; defUnit = bt.unitDef;
    }
    const A = { troops: main.troops, bon: marchBonus(w, leader, main, now), skill: cmdSkillSide(leader, main.cmd), unitDef: {} };
    const Bs = { troops: defTroops, bon: defBon, skill: defSkill, barb: !t, garrison: garrison, wallLvl: wallLvl, tower: tower, unitDef: defUnit };
    const res = E.troopTotal(defTroops) < 1 ? { rounds: 0, winner: 'A', A: { start: main.troops, lost: {}, left: Object.assign({}, main.troops), skills: 0 }, B: { start: {}, lost: {}, left: {}, skills: 0 } } : E.battle(A, Bs, { maxRounds: 300 });
    const win = res.winner === 'A' && E.troopTotal(res.B.left) < 1;
    let defLost = 0; for (const u in res.B.lost) defLost += res.B.lost[u];
    // защитник
    let casB = null;
    if (t) {
      casB = applyCasualties(w, t, res.B.lost, 1, 0, now);
      for (const u in res.B.lost) { t.troops[u] = Math.max(0, (t.troops[u] || 0) - Math.round(res.B.lost[u])); if (!t.troops[u]) delete t.troops[u]; }
      t.stats.killPts = (t.stats.killPts || 0) + killPoints(res.A.lost);
    } else if (!win) o.n = Math.max(1, Math.round(o.n - defLost));
    else { delObj(w, o.id); E.respawnNearby(w, o); }
    const totalStart = E.troopTotal(main.troops) || 1;
    // распределяем потери и награды по участникам
    members.forEach((m) => {
      const p = w.players[m.pid];
      if (!p) return;
      const lost = {}, left = {};
      for (const u in m.troops) {
        const st = res.A.start[u] || 1;
        const k = (res.A.left[u] || 0) / st;
        left[u] = Math.round(m.troops[u] * k);
        lost[u] = m.troops[u] - left[u];
      }
      const cas = t ? applyCasualties(w, p, lost, 0.5, 0.5, now) : applyCasualties(w, p, lost, 0.3, 0, now);
      m.troops = {};
      for (const u in left) if (left[u] > 0) m.troops[u] = left[u];
      for (const u in (cas.light || {})) m.troops[u] = (m.troops[u] || 0) + cas.light[u];
      const share = E.troopTotal(left) + E.troopTotal(lost);
      const rep = { kind: t ? 'city' : 'fort', rally: true, win: win, x: main.x1, y: main.y1, rounds: res.rounds, leader: leader.name,
        me: { name: p.name, cmd: m.cmd, start: {}, left: troopsSummary(left), wounded: cas.wounded, light: cas.light, dead: cas.dead },
        enemy: t ? { name: t.name, cmd: defCmd, start: troopsSummary(res.B.start), left: troopsSummary(res.B.left), lostTotal: Math.round(defLost) } : { name: 'Крепость варваров ' + o.lvl + ' ур.', start: E.troopTotal(res.B.start), lost: Math.round(defLost), left: Math.round(E.troopTotal(res.B.left)) } };
      rep.me.start = {}; for (const u in left) rep.me.start[u] = left[u] + (lost[u] || 0);
      if (win) {
        if (!t) {
          const rw = D.fortReward(o.lvl);
          const k = Math.max(0.2, share / totalStart);
          const got = {};
          for (const r2 in rw.res) { const v = Math.round(rw.res[r2] * k); if (v > 0) { got[r2] = v; m.load[r2] = (m.load[r2] || 0) + v; } }
          rw.items.forEach((it) => E.addItem(p, it[0], it[1]));
          const ups = E.addCmdXp(w, p, m.cmd, Math.round(rw.xp * (m.pid === leader.id ? 1 : 0.6)));
          p.stats.forts = (p.stats.forts || 0) + 1;
          rep.reward = { xp: Math.round(rw.xp * (m.pid === leader.id ? 1 : 0.6)), res: got, items: rw.items, levelUps: ups };
        } else {
          // грабёж делится пропорционально вкладу
          const prot = E.protectCap(w, t, now);
          const k = share / totalStart;
          const pl = {};
          for (const r2 of D.RES_KEYS) { const v = Math.floor(Math.max(0, (t.res[r2] - prot[r2]) * 0.5) * k * 0.5); if (v > 0) { t.res[r2] -= v; pl[r2] = v; m.load[r2] = (m.load[r2] || 0) + v; } }
          rep.plunder = pl;
        }
      }
      p.stats[win ? 'wins' : 'losses'] = (p.stats[win ? 'wins' : 'losses'] || 0) + 1;
      if (t) p.stats.killPts = (p.stats.killPts || 0) + Math.round(killPoints(res.B.lost) * share / totalStart);
      E.mail(w, p, 'report', (win ? 'Победа сбора: ' : 'Поражение сбора: ') + (t ? t.name : 'крепость ' + o.lvl + ' ур.'), rep);
    });
    if (t) {
      if (win) { const dur = D.WALL_DURABILITY[wallLvl - 1]; t.wall.dmg = (t.wall.dmg || 0) + dur * 0.25; t.wall.fire = now + 30 * 60000; }
      E.mail(w, t, 'report', (win ? 'Сбор альянса разграбил ваш город' : 'Сбор альянса отбит'), { kind: 'city', win: !win, x: t.x, y: t.y, rounds: res.rounds,
        me: { name: t.name, cmd: defCmd, start: troopsSummary(res.B.start), left: troopsSummary(res.B.left), wounded: casB.wounded, dead: casB.dead },
        enemy: { name: leader.name + ' (сбор)', start: troopsSummary(res.A.start), left: troopsSummary(res.A.left), lostTotal: E.troopTotal(res.A.lost) } });
    }
    E.ev(w, 'all', { type: 'battle', x: main.x1, y: main.y1 });
    members.forEach((m) => { m.st = 'go'; m.x0 = main.x1; m.y0 = main.y1; m.x1 = main.x1; m.y1 = main.y1; m.t0 = now; m.t1 = now; sendBack(w, m, now); });
    for (const m of members) { if (E.troopTotal(m.troops) < 1) { const p = w.players[m.pid]; delete w.marches[m.id]; if (p) { if (m.cmd && p.cmds[m.cmd]) p.cmds[m.cmd].busy = null; if (m.cmd2 && p.cmds[m.cmd2]) p.cmds[m.cmd2].busy = null; } } }
    if ((leader && !leader.bot) || (t && !t.bot) || members.some((m) => w.players[m.pid] && !w.players[m.pid].bot)) {
      E.markDirty(w, 'battle_rally');
    }
  }

  /* ============================== ОНЛАЙН ============================== */
  // множество id игроков в сети ведёт сервер (w._online); в одиночной игре в сети только вы
  E.isOnline = (w, id) => !!(w._online && w._online.has(id));
  E.CMDS.online = function (w, p) {
    const ids = w._online ? Array.from(w._online) : [p.id];
    const list = [];
    for (const id of ids) {
      const q = w.players[id];
      if (!q) continue;
      const al = E.allianceOf(w, q);
      list.push({ id: q.id, name: q.name, civ: q.civ, ch: E.chLvl(q), power: Math.round(q.power), tag: al ? al.tag : '', x: q.x, y: q.y, me: q.id === p.id, ally: !!(al && q.alliance === p.alliance) });
    }
    list.sort((a, b) => (b.me - a.me) || (b.power - a.power));
    return { data: { n: list.length, list: list.slice(0, 300), mode: w._online ? 'online' : 'offline' } };
  };

  /* ============================== КАРТА: запросы ============================== */
  E.CMDS.map = function (w, p, a, now) {
    const x = int(a.x), y = int(a.y), wd = E.clamp(int(a.w, 30), 1, 90), ht = E.clamp(int(a.h, 30), 1, 90);
    const objs = [];
    for (const id in w.objs) {
      const o = w.objs[id];
      if (o.x >= x && o.x < x + wd && o.y >= y && o.y < y + ht) {
        const r = { id: o.id, k: o.k, x: o.x, y: o.y, lvl: o.lvl };
        if (o.k === 'node') { r.res = o.res; r.amount = o.amount; r.max = o.max; if (o.occ && w.marches[o.occ]) { const om = w.marches[o.occ]; r.occ = om.name; r.mine = om.pid === p.id; } }
        if (o.k === 'barb' || o.k === 'fort') { r.n = o.n; r.max = o.max; }
        objs.push(r);
      }
    }
    const cities = [];
    for (const id in w.players) {
      const q = w.players[id];
      if (q.x >= x - 1 && q.x < x + wd + 1 && q.y >= y - 1 && q.y < y + ht + 1) {
        const al = E.allianceOf(w, q);
        cities.push({ id: q.id, name: q.name, x: q.x, y: q.y, ch: E.chLvl(q), power: q.power, civ: q.civ, tag: al ? al.tag : '', ally: !!(al && q.alliance === p.alliance), me: q.id === p.id, shield: q.shield > now, fire: q.wall.fire > now, bot: q.bot, on: E.isOnline(w, q.id) });
      }
    }
    const marches = [];
    for (const id in w.marches) {
      const m = w.marches[id];
      if (m.st === 'camp' || m.st === 'inrally') continue;
      const minx = Math.min(m.x0, m.x1), maxx = Math.max(m.x0, m.x1), miny = Math.min(m.y0, m.y1), maxy = Math.max(m.y0, m.y1);
      if (maxx < x - 2 || minx > x + wd + 2 || maxy < y - 2 || miny > y + ht + 2) continue;
      const q = w.players[m.pid];
      marches.push({
        id: m.id, pid: m.pid, name: m.name, kind: m.kind, st: m.st, x0: m.x0, y0: m.y0, x1: m.x1, y1: m.y1, t0: m.t0, t1: m.t1,
        gStart: m.gStart, gEnd: m.gEnd, mine: m.pid === p.id, ally: !!(q && q.alliance && q.alliance === p.alliance), n: E.troopTotal(m.troops), cmd: m.cmd, target: m.target,
        civ: q ? q.civ : null, gRes: m.gRes, ut: (function () { const c = {}; let best = null; for (const u in m.troops) { const d = D.UNITS[u]; if (!d) continue; c[d.type] = (c[d.type] || 0) + m.troops[u]; if (!best || c[d.type] > c[best]) best = d.type; } return best; })()
      });
    }
    return { data: { objs: objs, cities: cities, marches: marches, now: now } };
  };
  E.CMDS.findNearest = function (w, p, a) {
    const kind = a.kind === 'node' ? 'node' : 'barb';
    const lvl = int(a.lvl, 0);
    let best = null, bd = 1e9;
    for (const id in w.objs) {
      const o = w.objs[id];
      if (o.k !== kind) continue;
      if (kind === 'barb' && lvl && o.lvl !== lvl) continue;
      if (kind === 'node' && a.res && o.res !== a.res) continue;
      if (kind === 'node' && o.occ) continue;
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d < bd) { bd = d; best = o; }
    }
    if (!best) return { error: 'Ничего не найдено' };
    return { data: { id: best.id, x: best.x, y: best.y, lvl: best.lvl } };
  };

  /* ============================== БОТЫ ============================== */
  const SYL = ['ар', 'бор', 'вел', 'гор', 'дар', 'ер', 'зан', 'иль', 'кар', 'лен', 'мир', 'нор', 'ост', 'рад', 'свет', 'тор', 'ульф', 'фар', 'хаг', 'яр', 'ла', 'ми', 'ра', 'до', 'вин', 'гард', 'слав', 'мунд', 'рик', 'бальд'];
  const TITLES = ['', '', '', 'Сэр ', 'Лорд ', 'Леди ', 'Ярл ', 'Граф ', 'Хан ', 'Князь '];
  function botName(w) {
    for (let i = 0; i < 50; i++) {
      let n = E.pick(SYL) + E.pick(SYL) + (Math.random() < 0.4 ? E.pick(SYL) : '');
      n = E.pick(TITLES) + n.charAt(0).toUpperCase() + n.slice(1);
      if (!Object.values(w.players).some((p) => p.name === n)) return n;
    }
    return 'Правитель' + w.nextId;
  }
  const BOT_ALLIANCES = [['Северный Легион', 'СЛ'], ['Орден Дракона', 'ОД'], ['Золотая Орда', 'ЗО']];
  // мгновенно «прокачать» бота до уровня ратуши L
  function growBot(w, p, L, now) {
    const set = (t, n, l) => { const key = E.bKey(t, n); p.b[key] = { t: t, l: Math.min(l, D.BUILDINGS[t].max), n: n, at: now, st: 0 }; };
    set('cityhall', 1, L);
    ['wall', 'watchtower', 'barracks', 'storehouse', 'tavern'].forEach((t) => set(t, 1, Math.max(1, L - E.rand(0, 1))));
    const chk = (t) => E.allowedCount(p, t);
    ['farm', 'lumbermill', 'quarry', 'goldmine', 'hospital'].forEach((t) => { for (let n = 1; n <= chk(t); n++) set(t, n, Math.max(1, L - E.rand(0, 3))); });
    ['archeryrange', 'stable', 'siegeworkshop', 'academy', 'scoutcamp', 'alliancecenter', 'tradingpost', 'castle'].forEach((t) => { if (chk(t)) set(t, 1, Math.max(1, L - E.rand(0, 2))); });
    // технологии
    for (const id in D.TECHS) {
      const t = D.TECHS[id];
      let l = 0;
      while (l < t.max && t.levels[l].acad <= L - 1) l++;
      if (l > 0 && Math.random() < 0.8) p.tech[id] = l;
    }
    if (L >= 4) p.tech.quarrying = 1;
    if (L >= 10) p.tech.metallurgy = 1;
    // войска
    const tier = L >= 25 ? 5 : L >= 21 ? 4 : L >= 16 ? 3 : L >= 8 ? 2 : 1;
    const total = Math.round(400 * L * L * (0.6 + Math.random() * 0.8));
    p.troops = {};
    ['infantry', 'archer', 'cavalry', 'siege'].forEach((type, i) => {
      const share = [0.35, 0.3, 0.25, 0.1][i];
      for (let t = Math.max(1, tier - 1); t <= tier; t++) {
        const u = D.unitFor(p.civ, type, t);
        if (u) p.troops[u.id] = (p.troops[u.id] || 0) + Math.round(total * share * (t === tier ? 0.6 : 0.4));
      }
    });
    for (const c in p.cmds) { p.cmds[c].lvl = Math.min(60, Math.max(1, L * 2 + E.rand(-3, 3))); p.cmds[c].stars = Math.min(6, Math.ceil(p.cmds[c].lvl / 10)); p.cmds[c].sk = [Math.min(5, 1 + Math.floor(L / 6)), L > 8 ? 1 + Math.floor(L / 10) : 0, L > 14 ? 1 : 0, 0]; }
    const k = L * L * 3000;
    p.res = { food: k, wood: k, stone: k / 2, gold: k / 4, gems: 0 };
  }
  E.createBots = function (w, n, now) {
    const alliances = [];
    BOT_ALLIANCES.forEach((ba) => {
      const ex = Object.values(w.alliances).find((al) => al.name === ba[0] && al.tag === ba[1]);
      if (ex) { alliances.push(ex.id); return; }
      const id = 'a' + (w.nextId++);
      w.alliances[id] = { id: id, name: ba[0], tag: ba[1], leader: null, members: [], created: now, desc: 'Альянс королевства. Принимаем всех! Помогаем друг другу.', open: true, helps: [], chat: [], log: [] };
      alliances.push(id);
    });
    const civs = Object.keys(D.CIVS);
    for (let i = 0; i < n; i++) {
      const pid = E.createPlayer(w, { name: botName(w), civ: E.pick(civs), bot: true, now: now });
      const p = w.players[pid];
      p.botMul = 2 + Math.random() * 2;
      p.shield = 0; p.newbie = false;
      // дополнительные командиры
      const pool = Object.keys(D.COMMANDERS).filter((c) => D.COMMANDERS[c].rarity !== 'legendary' || Math.random() < 0.15);
      for (let k = 0; k < 2; k++) { const c = E.pick(pool); if (!p.cmds[c]) p.cmds[c] = E.newCommander(); }
      const L = Math.max(2, Math.min(22, Math.round(3 + Math.pow(Math.random(), 1.6) * 17)));
      growBot(w, p, L, now);
      const zone = L >= 15 ? 2 : 1;
      const s = E.findSpawn(w, zone);
      const o = occ(w);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) o.delete(occKey(p.x + dx, p.y + dy));
      p.x = s.x; p.y = s.y;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) o.set(occKey(p.x + dx, p.y + dy), 'p:' + p.id);
      const al = w.alliances[alliances[i % alliances.length]];
      al.members.push(pid); p.alliance = al.id; p.arank = 1;
      p.nextThink = now + E.rand(5, 60) * 1000;
      E.calcPower(w, p);
    }
    alliances.forEach((id) => {
      const al = w.alliances[id];
      if (!al.members.length) { delete w.alliances[id]; return; }
      if (al.leader && w.players[al.leader]) return;
      const top = al.members.map((m) => w.players[m]).sort((a, b) => b.power - a.power)[0];
      al.leader = top.id; top.arank = 5;
    });
  };

  function botThink(w, p, now) {
    const C = E.CMDS;
    C.collectAll(w, p, {}, now);
    // строительство
    if (p.bq.length < E.builders(p, now)) {
      const ch = E.chLvl(p);
      const cands = [];
      const chk = E.buildCheck(w, p, 'cityhall', 'cityhall', now);
      if (!chk.error) {
        if (chk.ok) cands.push(['cityhall', 'cityhall', 0]);
        else (D.BUILDINGS.cityhall.reqs[chk.to] || []).forEach((r) => { if (E.lvl(p, r[0]) < r[1]) { const key = Object.keys(p.b).find((k) => p.b[k].t === r[0]); if (key) cands.push([key, r[0], 1]); else cands.push(['', r[0], 1]); } });
      }
      for (const key in p.b) { const b = p.b[key]; if (b.l < ch && !E.isUpgrading(p, key)) cands.push([key, b.t, 2 + b.l]); }
      D.BUILD_ORDER.forEach((t) => { if (E.countOf(p, t) < E.allowedCount(p, t)) cands.push(['', t, 1]); });
      cands.sort((a, b) => a[2] - b[2]);
      for (const c of cands.slice(0, 6)) {
        const r = c[0] ? C.build(w, p, { bid: c[0] }, now) : C.build(w, p, { type: c[1] }, now);
        if (!r.error) break;
      }
    }
    // исследование
    if (!p.rq && E.lvl(p, 'academy')) {
      const ids = Object.keys(D.TECHS).sort(() => Math.random() - 0.5);
      for (const id of ids) { const r = C.research(w, p, { tech: id }, now); if (!r.error) break; }
    }
    // обучение
    ['barracks', 'archeryrange', 'stable', 'siegeworkshop'].forEach((bt) => {
      if (p.tq[bt] || !E.lvl(p, bt)) return;
      const type = D.BUILDINGS[bt].troop;
      for (let tier = 5; tier >= 1; tier--) {
        const u = D.unitFor(p.civ, type, tier);
        if (!u || !E.unitAvailable(p, u.id)) continue;
        const cap = E.trainCap(w, p, bt, now);
        let n = cap;
        for (const k of D.RES_KEYS) if (u.cost[k]) n = Math.min(n, Math.floor(p.res[k] * 0.3 / u.cost[k]));
        if (n >= 10) { C.train(w, p, { unit: u.id, n: n }, now); break; }
      }
    });
    if (!p.hq && E.woundedTotal(p) > 0) C.heal(w, p, {}, now);
    // помощь альянсу
    if (p.alliance) C.helpAll(w, p, {}, now);
    // сборы альянса
    if (p.alliance && w.rallies && marchesOut(w, p) < E.marchSlots(p)) {
      for (const rid in w.rallies) {
        const r = w.rallies[rid];
        if (r.alliance !== p.alliance || r.launched || r.pid === p.id || r.marches.some((mid) => w.marches[mid] && w.marches[mid].pid === p.id)) continue;
        const freeC = Object.keys(p.cmds).filter((c) => !p.cmds[c].busy);
        if (!freeC.length) break;
        const room = r.cap - rallyTotal(w, r);
        let left = Math.min(room, marchCap(w, p, freeC[0], now), Math.floor(E.troopTotal(p.troops) * 0.3));
        const send = {};
        Object.keys(p.troops).sort((a, b) => D.UNITS[b].tier - D.UNITS[a].tier).forEach((u) => { const k = Math.min(left, p.troops[u]); if (k > 0) { send[u] = k; left -= k; } });
        if (E.troopTotal(send) >= 100) C.joinRally(w, p, { rally: rid, cmd: freeC[0], troops: send }, now);
        break;
      }
    }
    if (p.alliance && E.lvl(p, 'castle') && Math.random() < 0.03 && marchesOut(w, p) < E.marchSlots(p) && !Object.values(w.rallies || {}).some((r) => r.pid === p.id)) {
      const maxL = Math.max(1, Math.min(D.FORT_MAX, Math.floor(E.chLvl(p) / 4)));
      let fort = null, bd = 1e9;
      for (const id in w.objs) { const o = w.objs[id]; if (o.k !== 'fort' || o.lvl > maxL) continue; const d = Math.hypot(o.x - p.x, o.y - p.y); if (d < bd && d < 60) { bd = d; fort = o; } }
      const freeC = Object.keys(p.cmds).filter((c) => !p.cmds[c].busy).sort((a, b) => p.cmds[b].lvl - p.cmds[a].lvl);
      if (fort && freeC.length && E.apNow(p, now) >= 100) {
        let left = Math.min(marchCap(w, p, freeC[0], now), Math.floor(E.troopTotal(p.troops) * 0.4));
        const send = {};
        Object.keys(p.troops).sort((a, b) => D.UNITS[b].tier - D.UNITS[a].tier).forEach((u) => { const k = Math.min(left, p.troops[u]); if (k > 0) { send[u] = k; left -= k; } });
        if (E.troopTotal(send) >= 500) C.rally(w, p, { target: fort.id, cmd: freeC[0], troops: send, wait: 600 }, now);
      }
    }
    // марши
    if (marchesOut(w, p) < E.marchSlots(p)) {
      const free = Object.keys(p.cmds).filter((c) => !p.cmds[c].busy).sort((a, b) => p.cmds[b].lvl - p.cmds[a].lvl);
      if (free.length) {
        const total = E.troopTotal(p.troops);
        const cap = marchCap(w, p, free[0], now);
        const send = {}; let left = Math.min(cap, Math.floor(total * 0.45));
        Object.keys(p.troops).sort((a, b) => D.UNITS[b].tier - D.UNITS[a].tier).forEach((u) => { const k = Math.min(left, p.troops[u]); if (k > 0) { send[u] = k; left -= k; } });
        if (E.troopTotal(send) >= 50) {
          const ch = E.chLvl(p);
          const wantBarb = E.apNow(p, now) >= 50 && Math.random() < 0.55;
          let target = null, bd = 1e9;
          for (const id in w.objs) {
            const o = w.objs[id];
            const d = Math.hypot(o.x - p.x, o.y - p.y);
            if (d > 28 || d >= bd) continue;
            if (wantBarb && o.k === 'barb' && o.lvl <= Math.max(1, Math.floor(ch * 1.1))) { target = o; bd = d; }
            if (!wantBarb && o.k === 'node' && !o.occ) { const nd = D.NODES[o.res]; if (!nd.tech || p.tech[nd.tech]) { target = o; bd = d; } }
          }
          if (target) C.march(w, p, { kind: target.k === 'barb' ? 'attack' : 'gather', target: target.id, cmd: free[0], cmd2: free[1], troops: send }, now);
        }
      }
    }
    // рынок: биржа и аукцион
    if (E.botMarket && E.gcfg(w).bots.market) { try { E.botMarket(w, p, now); } catch (e) { if (typeof console !== 'undefined') console.error('bot market', e); } }
  }

  /* ============================== АДМИНКА: игроки ============================== */
  E.sendBack = sendBack;
  // полностью удалить правителя (человека или ИИ) из мира
  E.deletePlayer = function (w, pid, now) {
    const p = w.players[pid];
    if (!p) return false;
    if (p.alliance && E.CMDS.allianceLeave) E.CMDS.allianceLeave(w, p, {}, now);
    for (const id of Object.keys(w.marches)) {
      const m = w.marches[id];
      if (m.pid !== pid) continue;
      for (const oid in w.objs) if (w.objs[oid].occ === id) w.objs[oid].occ = null;
      delete w.marches[id];
    }
    if (E.marketPurgePlayer) E.marketPurgePlayer(w, pid, now);
    delete w.players[pid];
    E.resetOcc(w);
    return true;
  };
  // перенести город в точку (x, y) или в случайное свободное место зоны
  E.movePlayer = function (w, p, x, y, zone) {
    let s = null;
    if (x != null && y != null && x !== '' && y !== '') {
      x = int(x); y = int(y);
      if (x < 2 || y < 2 || x > w.size - 3 || y > w.size - 3) return { error: 'Координаты за пределами карты (2…' + (w.size - 3) + ')' };
      const o = occ(w);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const k = o.get(occKey(x + dx, y + dy));
        if ((k && k !== 'p:' + p.id) || !E.passable(w, x + dx, y + dy)) return { error: 'Место занято или непроходимо' };
      }
      s = { x: x, y: y };
    } else s = E.findSpawn(w, int(zone) || 1);
    p.x = s.x; p.y = s.y;
    E.resetOcc(w);
    return { data: s };
  };

  /* ============================== ТИК ============================== */
  E.tick = function (w, now) {
    const botsOn = E.gcfg(w).bots.active;
    processMarches(w, now);
    for (const id in w.players) {
      const p = w.players[id];
      E.update(w, p, now);
      if (p.bot && p.nextThink <= now && botsOn) {
        try { botThink(w, p, now); } catch (e) { if (typeof console !== 'undefined') console.error('bot', e); }
        p.nextThink = now + E.rand(25, 90) * 1000;
        E.calcPower(w, p);
      }
    }
    if (now - (w.lastSpawn || 0) > 10000) {
      w.lastSpawn = now;
      populate(w, 25);
    }
  };

  /* ============================== ОФЛАЙН-ДОГОНЯЛКА ============================== */
  // для одиночного режима: прокрутить мир вперёд после долгого отсутствия
  E.catchUp = function (w, from, to) {
    const step = Math.max(60000, Math.ceil((to - from) / 400));
    let t = from;
    let guard = 0;
    while (t < to && guard < 2000) { t = Math.min(to, t + step); E.tick(w, t); guard++; }
    if (t < to) E.tick(w, to);
  };
});
