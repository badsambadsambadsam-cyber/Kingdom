'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const Engine = require(path.join(__dirname, '..', 'public', 'js', 'shared', 'engine.js'));
const WorldTerrain = require(path.join(__dirname, '..', 'public', 'js', 'client', 'worldmap-terrain.js'));

function makeEngine() { return Engine; }

test('createWorld enforces minimum spacing between all objects and cities', () => {
  const E = makeEngine();
  const now = 1_700_000_000_000;
  const w = E.createWorld({ seed: 424242, size: 200, mode: 'online', bots: 12, now });
  const objs = Object.values(w.objs);
  const cities = Object.values(w.players);

  assert.ok(objs.length > 200, 'world should populate plenty of objects');
  assert.ok(cities.length === 12, 'world should create bots');

  for (let i = 0; i < objs.length; i++) {
    const a = objs[i];
    for (let j = i + 1; j < objs.length; j++) {
      const b = objs[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const minD = (a.k === 'fort' || b.k === 'fort') ? E.MAP_SPACING.fortObj : E.MAP_SPACING.objObj;
      assert.ok(
        d >= minD - 1e-9,
        `objects ${a.id}(${a.k}@${a.x},${a.y}) and ${b.id}(${b.k}@${b.x},${b.y}) too close: ${d.toFixed(2)} < ${minD}`
      );
    }
    for (const c of cities) {
      const d = Math.hypot(a.x - c.x, a.y - c.y);
      const minC = a.k === 'fort' ? E.MAP_SPACING.fortCity : E.MAP_SPACING.cityObj;
      assert.ok(
        d >= minC - 1e-9,
        `object ${a.id}(${a.k}@${a.x},${a.y}) too close to city ${c.id}(${c.x},${c.y}): ${d.toFixed(2)} < ${minC}`
      );
    }
  }
});

test('migrateWorld declutters crowded unengaged objects without touching occupied ones', () => {
  const E = makeEngine();
  const now = 1_700_000_000_000;
  const w = E.createWorld({ seed: 12345, size: 120, mode: 'online', bots: 0, now });
  const pid = E.createPlayer(w, { name: 'Tester', civ: 'rome', now });
  const p = w.players[pid];

  // Сразу после создания игрока рядом с его городом не должно быть слишком близких объектов
  for (const o of Object.values(w.objs)) {
    const d0 = Math.hypot(o.x - p.x, o.y - p.y);
    const minC = o.k === 'fort' ? E.MAP_SPACING.fortCity : E.MAP_SPACING.cityObj;
    assert.ok(d0 >= minC - 1e-9, `new player city must have >= ${minC} clearance from ${o.id}, got ${d0.toFixed(2)}`);
  }

  // Находим проходимую клетку рядом с городом игрока
  let nx = p.x + 2, ny = p.y;
  for (let dx = -2; dx <= 2; dx++) {
    for (let dy = -2; dy <= 2; dy++) {
      if ((Math.abs(dx) === 2 || Math.abs(dy) === 2) && E.passable(w, p.x + dx, p.y + dy)) {
        nx = p.x + dx; ny = p.y + dy;
      }
    }
  }

  // Ставим тесную пару объектов и один занятый объект
  const crowdId = 'o' + (w.nextId++);
  w.objs[crowdId] = { k: 'barb', id: crowdId, x: nx, y: ny, lvl: 1, n: 100, max: 100 };
  const occId = 'o' + (w.nextId++);
  w.objs[occId] = { k: 'node', id: occId, x: nx, y: ny + 1, lvl: 1, res: 'food', amount: 5000, max: 5000, occ: 'm_busy' };
  const occOrigX = w.objs[occId].x;
  const occOrigY = w.objs[occId].y;

  E.migrateWorld(w);

  // Занятый объект не тронут
  assert.equal(w.objs[occId].x, occOrigX);
  assert.equal(w.objs[occId].y, occOrigY);

  // Тесный свободный объект разведён на безопасную дистанцию от города
  if (w.objs[crowdId]) {
    const dCity = Math.hypot(w.objs[crowdId].x - p.x, w.objs[crowdId].y - p.y);
    assert.ok(dCity >= E.MAP_SPACING.cityObj - 1e-9, `relocated barb should be >= ${E.MAP_SPACING.cityObj} from city, got ${dCity}`);
  }
});

test('defeating a barbarian camp deletes it immediately and respawns a new camp nearby', () => {
  const E = makeEngine();
  const now = 1_700_000_000_000;
  const w = E.createWorld({ seed: 77777, size: 160, mode: 'online', bots: 0, now });
  const pid = E.createPlayer(w, { name: 'Hero', civ: 'rome', now });
  const p = w.players[pid];
  p.troops = { warrior: 8000, slinger: 4000 };
  p.ap = 500;

  // Выбираем ближайший лагерь варваров низкого уровня (или создаём рядом)
  let target = Object.values(w.objs).find((o) => o.k === 'barb' && o.lvl <= 3);
  if (!target) {
    const spot = E.findNearbySpot(w, p.x, p.y, 'barb', { minDist: 6, maxDist: 16 });
    target = { id: 'o' + (w.nextId++), k: 'barb', x: spot.x, y: spot.y, lvl: 1, n: 150, max: 150 };
    w.objs[target.id] = target;
    E.resetOcc(w);
  } else {
    target.lvl = 1;
    target.n = 150;
    target.max = 150;
  }

  const oldId = target.id;
  const oldX = target.x;
  const oldY = target.y;
  const beforeIds = new Set(Object.keys(w.objs));

  const cmd = Object.keys(p.cmds)[0];
  const res = E.CMDS.march(w, p, { kind: 'attack', target: oldId, cmd, troops: { warrior: 2000 } }, now);
  assert.ok(!res.error, 'march should start: ' + (res.error || ''));
  const m = Object.values(w.marches)[0];
  assert.ok(m, 'march must exist');

  // Проматываем до момента прибытия (до 10-секундного populate)
  w.lastSpawn = m.t1 + 60_000;
  E.tick(w, m.t1 + 50);

  assert.equal(w.objs[oldId], undefined, 'defeated barbarian camp must disappear immediately');

  const newBarbs = Object.values(w.objs).filter((o) => o.k === 'barb' && !beforeIds.has(o.id));
  assert.ok(newBarbs.length >= 1, 'a replacement barbarian camp must respawn immediately');

  const spawned = newBarbs[0];
  const dist = Math.hypot(spawned.x - oldX, spawned.y - oldY);
  assert.ok(spawned.x !== oldX || spawned.y !== oldY, 'respawned camp must appear in a different tile');
  assert.ok(dist >= 4 && dist <= 38, `respawned camp should appear nearby (got dist=${dist.toFixed(2)})`);
  assert.ok(E.isSpaced(w, spawned.x, spawned.y, { kind: 'barb', ignoreObjId: spawned.id }), 'respawned camp must obey spacing');
});

test('exhausting a resource node deletes it immediately and respawns a replacement nearby', () => {
  const E = makeEngine();
  const now = 1_700_000_000_000;
  const w = E.createWorld({ seed: 88888, size: 160, mode: 'online', bots: 0, now });
  const pid = E.createPlayer(w, { name: 'Gatherer', civ: 'rome', now });
  const p = w.players[pid];
  p.troops = { warrior: 2000 };

  let node = Object.values(w.objs).find((o) => o.k === 'node' && o.res === 'food');
  assert.ok(node, 'world should have a food resource node');
  node.amount = 2000;
  node.max = 2000;

  const oldId = node.id;
  const oldX = node.x;
  const oldY = node.y;
  const oldRes = node.res;
  const beforeIds = new Set(Object.keys(w.objs));

  const cmd = Object.keys(p.cmds)[0];
  const r = E.CMDS.march(w, p, { kind: 'gather', target: oldId, cmd, troops: { warrior: 2000 } }, now);
  assert.ok(!r.error, 'gather march should launch: ' + (r.error || ''));
  const m = Object.values(w.marches)[0];

  // Прибытие на точку
  E.tick(w, m.t1 + 50);
  assert.equal(m.st, 'gather', 'march should enter gather state');

  // Завершение сбора (ставим lastSpawn вперёд, чтобы проверить именно мгновенный респаун, а не populate)
  w.lastSpawn = m.gEnd + 60_000;
  E.tick(w, m.gEnd + 50);

  assert.equal(w.objs[oldId], undefined, 'exhausted resource node must disappear immediately');
  assert.equal(m.load[oldRes], 2000, 'march should collect 100% of remaining resources without rounding leftover');

  const newNodes = Object.values(w.objs).filter((o) => o.k === 'node' && !beforeIds.has(o.id));
  assert.ok(newNodes.length >= 1, 'a replacement resource node must respawn immediately');

  const spawned = newNodes[0];
  const dist = Math.hypot(spawned.x - oldX, spawned.y - oldY);
  assert.equal(spawned.res, oldRes, 'replacement node preserves resource type');
  assert.ok(spawned.x !== oldX || spawned.y !== oldY, 'replacement node appears at a new tile');
  assert.ok(dist >= 4 && dist <= 38, `replacement node should appear nearby (got dist=${dist.toFixed(2)})`);
  assert.ok(E.isSpaced(w, spawned.x, spawned.y, { kind: 'node', ignoreObjId: spawned.id }), 'replacement node must obey spacing');
});

test('respawnNearby immediately replaces a defeated barbarian fortress nearby with proper spacing', () => {
  const E = makeEngine();
  const now = 1_700_000_000_000;
  const w = E.createWorld({ seed: 55555, size: 160, mode: 'online', bots: 4, now });
  const fort = Object.values(w.objs).find((o) => o.k === 'fort');
  assert.ok(fort, 'world should have a barbarian fortress');
  const oldId = fort.id;
  const oldX = fort.x;
  const oldY = fort.y;

  E.delObj(w, oldId);
  const spawned = E.respawnNearby(w, fort);
  assert.equal(w.objs[oldId], undefined, 'old fort removed');
  assert.ok(spawned && spawned.k === 'fort', 'new fort spawned immediately');
  assert.ok(spawned.x !== oldX || spawned.y !== oldY, 'new fort appears at a different tile');
  const dist = Math.hypot(spawned.x - oldX, spawned.y - oldY);
  assert.ok(dist >= 5 && dist <= 45, `new fort should spawn nearby (got dist=${dist.toFixed(2)})`);
  assert.ok(E.isSpaced(w, spawned.x, spawned.y, { kind: 'fort', ignoreObjId: spawned.id }), 'new fort respects spacing');
});

test('WorldTerrain forest clearings remove trees under structures and create a sunlit meadow glade surrounded by forest', () => {
  const allForest = () => 1;
  const seed = 9911;

  // Без полян — в лесу всегда рисуются деревья
  const denseTrees = WorldTerrain.computeDecorPlacements(allForest, seed, 20, 20, 0, 0, 64, 32, []);
  assert.ok(denseTrees.length >= 2, 'forest tile without clearing should have trees');

  // Поляна вокруг лагеря варваров на (20, 20)
  const clearings = WorldTerrain.buildClearings([{ k: 'barb', x: 20, y: 20 }], [{ x: 50, y: 50 }]);

  // В центре и на соседних клетках поляны деревьев быть НЕ должно
  for (const [gx, gy] of [[20, 20], [21, 20], [19, 20], [20, 21], [20, 19], [21, 21]]) {
    const dec = WorldTerrain.computeDecorPlacements(allForest, seed, gx, gy, 0, 0, 64, 32, clearings);
    assert.equal(dec.length, 0, `tile (${gx},${gy}) inside barb clearing must have zero trees/decor`);
  }

  // Вокруг поляны (на расстоянии 3 клеток) лес сохраняется
  const ringTrees = WorldTerrain.computeDecorPlacements(allForest, seed, 23, 20, 0, 0, 64, 32, clearings);
  assert.ok(ringTrees.length >= 2, 'surrounding forest outside clearing must keep trees');

  // Под городом на (50, 50) очищается более широкая поляна (>= 3 клеток), а на расстоянии 5 — лес
  for (const [gx, gy] of [[50, 50], [52, 50], [50, 52], [48, 50], [52, 52]]) {
    const dec = WorldTerrain.computeDecorPlacements(allForest, seed, gx, gy, 0, 0, 64, 32, clearings);
    assert.equal(dec.length, 0, `tile (${gx},${gy}) inside city clearing must have zero trees`);
  }
  const outerCityTrees = WorldTerrain.computeDecorPlacements(allForest, seed, 55, 50, 0, 0, 64, 32, clearings);
  assert.ok(outerCityTrees.length >= 2, 'forest surrounding city clearing must keep trees');

  // Цвет земли на поляне становится светлее (тёплый луг вместо тёмной лесной подстилки)
  const darkForestTile = WorldTerrain.computeBiomeTileStyle(allForest, seed, 30, 30, clearings);
  const gladeTile = WorldTerrain.computeBiomeTileStyle(allForest, seed, 20, 20, clearings);
  assert.equal(darkForestTile.isClearing, false);
  assert.equal(gladeTile.isClearing, true);
  assert.equal(gladeTile.clearingFactor, 1);
  const greenVal = (hex) => parseInt(hex.slice(3, 5), 16);
  assert.ok(
    greenVal(gladeTile.baseColor) > greenVal(darkForestTile.baseColor) + 20,
    `glade color (${gladeTile.baseColor}) should be noticeably lighter meadow green than forest floor (${darkForestTile.baseColor})`
  );
});
