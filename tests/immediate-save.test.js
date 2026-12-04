'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const Engine = require('../public/js/shared/engine.js');
const { Store } = require('../db.js');

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'kingdoms-save-test-'));
}

function flushIfDirty(store, world, now) {
  const reasons = Engine.consumeDirty(world);
  if (!reasons.length) return { saved: false, reasons: [], written: 0 };
  const written = store.saveWorld(world, now);
  return { saved: true, reasons: reasons, written: written };
}

function createTestEnv() {
  const dir = makeTempDir();
  const dbFile = path.join(dir, 'world.db');
  const store = new Store(dbFile);
  const t0 = 1750000000000;
  const world = Engine.createWorld({ seed: 777, size: 120, mode: 'online', bots: 0, now: t0 });
  const pid = Engine.createPlayer(world, { name: 'Aurelius', civ: 'rome', now: t0 });
  const p = world.players[pid];
  // Give generous resources, buildings, items, and troops for exercising all flows
  p.res = { food: 500000, wood: 500000, stone: 500000, gold: 500000, gems: 5000 };
  p.b.cityhall.l = 5;
  p.b.academy = { t: 'academy', l: 2, n: 1, at: t0, st: 0 };
  p.b.scoutcamp = { t: 'scoutcamp', l: 2, n: 1, at: t0, st: 0 };
  p.troops = { warrior: 1200, slinger: 600 };
  Engine.consumeDirty(world);
  store.saveWorld(world, t0);
  return { dir, dbFile, store, world, pid, p, t0 };
}

function reloadPlayer(dbFile, pid) {
  const reader = new Store(dbFile);
  try {
    const w = reader.loadWorld();
    return { world: w, player: w.players[pid] };
  } finally {
    reader.close();
  }
}

test('shouldSaveCommand distinguishes mutating actions from read-only or no-op calls', () => {
  assert.equal(Engine.shouldSaveCommand('map', { ok: true, data: {} }), false);
  assert.equal(Engine.shouldSaveCommand('ranking', { ok: true, data: {} }), false);
  assert.equal(Engine.shouldSaveCommand('ping', { ok: true }), false);
  assert.equal(Engine.shouldSaveCommand('build', { ok: false, error: 'err' }), false);
  assert.equal(Engine.shouldSaveCommand('collect', { ok: true, data: { amount: 0 } }), false);
  assert.equal(Engine.shouldSaveCommand('collect', { ok: true, data: { amount: 42 } }), true);
  assert.equal(Engine.shouldSaveCommand('collectAll', { ok: true, data: { food: 0, wood: 0, stone: 0, gold: 0 } }), false);
  assert.equal(Engine.shouldSaveCommand('collectAll', { ok: true, data: { food: 10, wood: 0, stone: 0, gold: 0 } }), true);
  assert.equal(Engine.shouldSaveCommand('useItem', { ok: true }), true);
  assert.equal(Engine.shouldSaveCommand('march', { ok: true, data: { id: 'm1' } }), true);
  assert.equal(Engine.shouldSaveCommand('train', { ok: true }), true);
  assert.equal(Engine.shouldSaveCommand('research', { ok: true }), true);
});

test('immediate SQLite save after building completion, research completion, and troop training completion', () => {
  const { dir, dbFile, store, world, pid, p, t0 } = createTestEnv();
  try {
    // 1. Start and finish building upgrade via tick timer
    const buildRes = Engine.command(world, pid, 'build', { bid: 'farm#1' }, t0);
    assert.equal(buildRes.ok, true);
    let fl = flushIfDirty(store, world, t0);
    assert.equal(fl.saved, true);
    assert.ok(fl.reasons.includes('cmd:build'));
    assert.equal(p.bq.length, 1);

    const buildEnd = p.bq[0].end + 500;
    Engine.tick(world, buildEnd);
    fl = flushIfDirty(store, world, buildEnd);
    assert.equal(fl.saved, true);
    assert.ok(fl.reasons.includes('build_complete'));
    assert.equal(reloadPlayer(dbFile, pid).player.b['farm#1'].l, 2);

    // 2. Start and finish research via tick timer
    const techId = Object.keys(Engine.D.TECHS).find((id) => Engine.techCheck(world, p, id, buildEnd).ok);
    assert.ok(techId);
    const resCmd = Engine.command(world, pid, 'research', { tech: techId }, buildEnd);
    assert.equal(resCmd.ok, true);
    fl = flushIfDirty(store, world, buildEnd);
    assert.equal(fl.saved, true);
    assert.ok(fl.reasons.includes('cmd:research'));

    const resEnd = p.rq.end + 500;
    Engine.tick(world, resEnd);
    fl = flushIfDirty(store, world, resEnd);
    assert.equal(fl.saved, true);
    assert.ok(fl.reasons.includes('research_complete'));
    assert.equal(reloadPlayer(dbFile, pid).player.tech[techId], 1);

    // 3. Start and finish troop training via tick timer
    const beforeWarriors = p.troops.warrior || 0;
    const trainCmd = Engine.command(world, pid, 'train', { unit: 'warrior', n: 25 }, resEnd);
    assert.equal(trainCmd.ok, true);
    fl = flushIfDirty(store, world, resEnd);
    assert.equal(fl.saved, true);
    assert.ok(fl.reasons.includes('cmd:train'));

    const trainEnd = p.tq.barracks.end + 500;
    Engine.tick(world, trainEnd);
    fl = flushIfDirty(store, world, trainEnd);
    assert.equal(fl.saved, true);
    assert.ok(fl.reasons.includes('train_complete'));
    assert.equal(reloadPlayer(dbFile, pid).player.troops.warrior, beforeWarriors + 25);

    // 4. Healing completion triggers immediate save
    p.wounded.warrior = 10;
    const healCmd = Engine.command(world, pid, 'heal', { units: { warrior: 10 } }, trainEnd);
    assert.equal(healCmd.ok, true);
    fl = flushIfDirty(store, world, trainEnd);
    assert.equal(fl.saved, true);
    const healEnd = p.hq.end + 500;
    Engine.tick(world, healEnd);
    fl = flushIfDirty(store, world, healEnd);
    assert.equal(fl.saved, true);
    assert.ok(fl.reasons.includes('heal_complete'));
    assert.equal(reloadPlayer(dbFile, pid).player.troops.warrior, beforeWarriors + 35);
  } finally {
    store.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('immediate SQLite save after resource building collection and backpack item activation', () => {
  const { dir, dbFile, store, world, pid, p, t0 } = createTestEnv();
  try {
    // Advance 10 minutes so farm#1 accumulates resources
    const tCollect = t0 + 600000;
    const foodBefore = p.res.food;
    const colRes = Engine.command(world, pid, 'collect', { bid: 'farm#1' }, tCollect);
    assert.equal(colRes.ok, true);
    assert.ok(colRes.data.amount > 0);
    let fl = flushIfDirty(store, world, tCollect);
    assert.equal(fl.saved, true);
    assert.ok(fl.reasons.includes('cmd:collect'));
    assert.equal(reloadPlayer(dbFile, pid).player.res.food, foodBefore + colRes.data.amount);

    // Immediate re-click with 0 stored should NOT trigger DB write
    const colZero = Engine.command(world, pid, 'collect', { bid: 'farm#1' }, tCollect);
    assert.equal(colZero.ok, true);
    assert.equal(colZero.data.amount, 0);
    fl = flushIfDirty(store, world, tCollect);
    assert.equal(fl.saved, false);

    // Activate backpack resource item (res_food_1)
    const itemsBefore = p.items.res_food_1;
    const foodBeforeItem = p.res.food;
    const useRes = Engine.command(world, pid, 'useItem', { item: 'res_food_1', count: 1 }, tCollect);
    assert.equal(useRes.ok, true);
    fl = flushIfDirty(store, world, tCollect);
    assert.equal(fl.saved, true);
    assert.ok(fl.reasons.includes('cmd:useItem'));
    const reloaded = reloadPlayer(dbFile, pid).player;
    assert.equal(reloaded.items.res_food_1, itemsBefore - 1);
    assert.ok(reloaded.res.food > foodBeforeItem);

    // Activate boost item from backpack
    const boostRes = Engine.command(world, pid, 'useItem', { item: 'boost_gather_8h', count: 1 }, tCollect);
    assert.equal(boostRes.ok, true);
    fl = flushIfDirty(store, world, tCollect);
    assert.equal(fl.saved, true);
    assert.ok(fl.reasons.includes('cmd:useItem'));
    assert.equal(reloadPlayer(dbFile, pid).player.boosts.length, 1);

    // Read-only commands must not trigger dirty save
    const mapRes = Engine.command(world, pid, 'map', { x: 0, y: 0, w: 20, h: 20 }, tCollect);
    assert.equal(mapRes.ok, true);
    assert.equal(flushIfDirty(store, world, tCollect).saved, false);
  } finally {
    store.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('immediate SQLite save after troop dispatch, barbarian battle, city attack battle, and march return', () => {
  const { dir, dbFile, store, world, pid, p, t0 } = createTestEnv();
  try {
    // 1. Place a level 1 barbarian nearby and dispatch troops to attack it
    const barbId = 'o_test_barb';
    world.objs[barbId] = { id: barbId, k: 'barb', x: p.x + 2, y: p.y, lvl: 1, n: 150, max: 150 };
    store.saveWorld(world, t0);

    const cmdId = Object.keys(p.cmds)[0];
    const sendRes = Engine.command(world, pid, 'march', { kind: 'attack', target: barbId, cmd: cmdId, troops: { warrior: 400 } }, t0);
    assert.equal(sendRes.ok, true);
    const marchId = sendRes.data.id;
    let fl = flushIfDirty(store, world, t0);
    assert.equal(fl.saved, true);
    assert.ok(fl.reasons.includes('cmd:march') || fl.reasons.includes('march_attack'));
    let snap = reloadPlayer(dbFile, pid);
    assert.ok(snap.world.marches[marchId], 'dispatched march should already exist in SQLite');
    assert.equal(snap.player.troops.warrior, 800);

    // 2. Arrive & complete battle against barbarian
    const arriveTime = world.marches[marchId].t1 + 100;
    Engine.tick(world, arriveTime);
    fl = flushIfDirty(store, world, arriveTime);
    assert.equal(fl.saved, true);
    assert.ok(fl.reasons.includes('battle_barb'));
    snap = reloadPlayer(dbFile, pid);
    assert.equal(snap.player.stats.barbs, 1);
    assert.equal(snap.world.objs[barbId], undefined, 'defeated barbarian should be removed in SQLite');
    assert.equal(snap.world.marches[marchId].st, 'back');

    // 3. Troops arrive home -> immediate save
    const homeTime = world.marches[marchId].t1 + 100;
    Engine.tick(world, homeTime);
    fl = flushIfDirty(store, world, homeTime);
    assert.equal(fl.saved, true);
    assert.ok(fl.reasons.includes('march_home'));
    snap = reloadPlayer(dbFile, pid);
    assert.equal(snap.world.marches[marchId], undefined);
    assert.equal(snap.player.cmds[cmdId].busy, null);

    // 4. Attack another city (defender unshielded) -> dispatch & battle end both save immediately
    const enemyId = Engine.createPlayer(world, { name: 'Rival', civ: 'egypt', now: homeTime });
    const enemy = world.players[enemyId];
    enemy.shield = 0;
    enemy.newbie = false;
    enemy.troops = { warrior: 80 };
    enemy.x = Math.min(world.size - 5, p.x + 4);
    enemy.y = p.y;
    Engine.consumeDirty(world);
    store.saveWorld(world, homeTime);

    const atkRes = Engine.command(world, pid, 'march', { kind: 'attack', target: 'p:' + enemyId, cmd: cmdId, troops: { warrior: 500 } }, homeTime);
    assert.equal(atkRes.ok, true);
    const atkId = atkRes.data.id;
    fl = flushIfDirty(store, world, homeTime);
    assert.equal(fl.saved, true);
    assert.ok(reloadPlayer(dbFile, pid).world.marches[atkId]);

    const cityHitTime = world.marches[atkId].t1 + 100;
    Engine.tick(world, cityHitTime);
    fl = flushIfDirty(store, world, cityHitTime);
    assert.equal(fl.saved, true);
    assert.ok(fl.reasons.includes('battle_city'));
    const reloadedEnemy = reloadPlayer(dbFile, enemyId).player;
    assert.ok(reloadedEnemy.mail.some((m) => m.kind === 'report'), 'battle report should be persisted immediately');
  } finally {
    store.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('dirty markers are non-enumerable and never leak into serialized JSON', () => {
  const t0 = 1750000000000;
  const world = Engine.createWorld({ seed: 42, size: 80, mode: 'offline', bots: 0, now: t0 });
  Engine.markDirty(world, 'build_complete');
  const serialized = JSON.stringify(world);
  assert.equal(serialized.includes('_saveReasons'), false);
});
