const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Store, isCorruptionError } = require('../db.js');

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'kingdoms-db-test-'));
}

function makeSampleWorld() {
  return {
    v: 1,
    seed: 12345,
    size: 120,
    mode: 'online',
    created: 1700000000000,
    nextId: 5,
    lastSpawn: 0,
    lastBotThink: 0,
    cfg: null,
    players: {
      p1: { id: 'p1', name: 'Caesar', bot: false, civ: 'rome', power: 500, x: 10, y: 12, b: { cityhall: { l: 3 } } }
    },
    alliances: {},
    objs: {
      o1: { id: 'o1', k: 'barb', x: 20, y: 22, lvl: 2 }
    },
    marches: {},
    rallies: {},
    market: { seq: 1, price: {}, hist: {}, trades: [], orders: {}, lots: {} }
  };
}

test('isCorruptionError detects SQLite malformed and corruption errors', () => {
  assert.equal(isCorruptionError(new Error('database disk image is malformed')), true);
  assert.equal(isCorruptionError(new Error('file is not a database')), true);
  assert.equal(isCorruptionError(new Error('UNIQUE constraint failed')), false);
  assert.equal(isCorruptionError(null), false);
});

test('Store saves, loads, and passes integrity check in DELETE journal mode', () => {
  const dir = makeTempDir();
  const dbFile = path.join(dir, 'test.db');
  try {
    const store = new Store(dbFile);
    assert.equal(store.checkIntegrity(), true);
    const jm = store.db.prepare('PRAGMA journal_mode').get().journal_mode;
    assert.equal(String(jm).toLowerCase(), 'delete');

    const w = makeSampleWorld();
    store.saveWorld(w);
    const accId = store.createAccount('Caesar', 'hash1', 'salt1', 'p1', Date.now(), '127.0.0.1');
    store.addSession('tok1', accId, Date.now(), 60000, '127.0.0.1');
    store.logChat('world', null, { pid: 'p1', name: 'Caesar', text: 'Salve!', t: Date.now() });
    store.close();

    const store2 = new Store(dbFile);
    assert.equal(store2.recovered, false);
    assert.equal(store2.checkIntegrity(), true);
    const loaded = store2.loadWorld();
    assert.equal(loaded.players.p1.name, 'Caesar');
    assert.equal(loaded.objs.o1.lvl, 2);
    assert.equal(store2.accountCount(), 1);
    assert.equal(store2.session('tok1').account_id, accId);
    assert.equal(loaded.chat.length, 1);
    store2.close();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Store automatically recovers when database file is completely corrupted', () => {
  const dir = makeTempDir();
  const dbFile = path.join(dir, 'broken.db');
  try {
    fs.writeFileSync(dbFile, Buffer.from('not-a-valid-sqlite-database-header-1234567890'));
    const store = new Store(dbFile);
    assert.equal(store.recovered, true);
    assert.equal(store.checkIntegrity(), true);
    store.saveWorld(makeSampleWorld());
    assert.equal(store.loadWorld().players.p1.name, 'Caesar');
    store.close();

    const files = fs.readdirSync(dir);
    assert.ok(files.some((f) => f.startsWith('broken.db.corrupt-')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Store recovers data from a database with corrupted index pages', () => {
  const dir = makeTempDir();
  const dbFile = path.join(dir, 'index-corrupt.db');
  try {
    const store = new Store(dbFile);
    const w = makeSampleWorld();
    for (let i = 0; i < 60; i++) {
      w.objs['o' + i] = { id: 'o' + i, k: 'barb', x: i, y: i, lvl: 1 };
    }
    store.saveWorld(w);
    store.createAccount('Augustus', 'hash2', 'salt2', 'p1', Date.now(), '127.0.0.1');
    store.close();

    // Corrupt the B-tree page header of the last 4KB page (map_objects index/leaf) while keeping accounts intact
    const buf = fs.readFileSync(dbFile);
    assert.ok(buf.length >= 8192);
    const lastPageOffset = buf.length - 4096;
    buf.fill(0xff, lastPageOffset, lastPageOffset + 64);
    fs.writeFileSync(dbFile, buf);

    const recoveredStore = new Store(dbFile);
    assert.equal(recoveredStore.recovered, true);
    assert.equal(recoveredStore.checkIntegrity(), true);
    assert.equal(recoveredStore.accountByName('Augustus').player_id, 'p1');
    // Subsequent saves work without ERR_SQLITE_ERROR
    recoveredStore.saveWorld(makeSampleWorld());
    assert.equal(recoveredStore.checkIntegrity(), true);
    // Runtime repair also succeeds cleanly
    assert.equal(recoveredStore.repair(makeSampleWorld()), true);
    assert.equal(recoveredStore.checkIntegrity(), true);
    recoveredStore.close();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Store.loadWorld survives corrupted JSON in meta.market and table rows without losing valid players', () => {
  const dir = makeTempDir();
  const dbFile = path.join(dir, 'corrupt-json.db');
  try {
    const store = new Store(dbFile);
    store.saveWorld(makeSampleWorld());
    // Inject truncated/NUL-corrupted JSON into meta.market and a corrupt map_objects row
    store.meta('market', '{"seq":142,"trades":[{"s":"broken\u0000\u0000');
    store.db.prepare('INSERT INTO map_objects (id, kind, x, y, lvl, data) VALUES (?, ?, ?, ?, ?, ?)')
      .run('bad_obj', 'barb', 5, 5, 1, '{"id":"bad_obj", corrupt\u0000');
    store.close();

    const store2 = new Store(dbFile);
    const loaded = store2.loadWorld();
    assert.ok(loaded);
    assert.equal(loaded.players.p1.name, 'Caesar');
    assert.equal(loaded.objs.o1.lvl, 2);
    assert.equal(loaded.objs.bad_obj, undefined);
    assert.deepEqual(loaded.market.trades, []);
    // meta.market should have been repaired on disk
    assert.doesNotThrow(() => JSON.parse(store2.meta('market')));
    store2.close();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

