const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');
const { Store } = require('../db.js');
const {
  MySqlStore,
  getMySqlConfig,
  probeTcpPort,
  formatProbeError,
  DEFAULT_MYSQL_HOST,
  DEFAULT_MYSQL_PORT,
  MYSQL_SCHEMA
} = require('../db-mysql.js');

function createMockMySqlPool(initial) {
  const state = Object.assign({
    meta: [],
    accounts: [],
    yandex_accounts: [],
    sessions: [],
    players: [],
    alliances: [],
    map_objects: [],
    marches: [],
    rallies: [],
    market_orders: [],
    auction_lots: [],
    chat: [],
    admin_log: []
  }, initial || {});

  const executed = [];
  let txDepth = 0;
  let ended = false;

  async function runQuery(sql, params) {
    const clean = sql.replace(/\s+/g, ' ').trim();
    executed.push({ sql: clean, params: params ? params.slice() : [] });
    if (/^SELECT `key`, `value` FROM meta$/i.test(clean)) return [state.meta, []];
    if (/^SELECT \* FROM accounts/i.test(clean)) return [state.accounts, []];
    if (/^SELECT \* FROM yandex_accounts/i.test(clean)) return [state.yandex_accounts, []];
    if (/^SELECT \* FROM sessions/i.test(clean)) return [state.sessions, []];
    if (/^SELECT \* FROM admin_log/i.test(clean)) return [state.admin_log, []];
    if (/^SELECT data FROM players$/i.test(clean)) return [state.players, []];
    if (/^SELECT data FROM alliances$/i.test(clean)) return [state.alliances, []];
    if (/^SELECT data FROM map_objects$/i.test(clean)) return [state.map_objects, []];
    if (/^SELECT data FROM marches$/i.test(clean)) return [state.marches, []];
    if (/^SELECT data FROM rallies$/i.test(clean)) return [state.rallies, []];
    if (/^SELECT data FROM market_orders$/i.test(clean)) return [state.market_orders, []];
    if (/^SELECT data FROM auction_lots$/i.test(clean)) return [state.auction_lots, []];
    if (/FROM chat/i.test(clean)) return [state.chat, []];
    return [{ affectedRows: 1 }, []];
  }

  const pool = {
    executed,
    get ended() { return ended; },
    async execute(sql, params) {
      return runQuery(sql, params);
    },
    async getConnection() {
      return {
        async ping() { executed.push({ sql: 'PING', params: [] }); },
        async beginTransaction() { txDepth++; executed.push({ sql: 'BEGIN', params: [] }); },
        async commit() { txDepth--; executed.push({ sql: 'COMMIT', params: [] }); },
        async rollback() { txDepth--; executed.push({ sql: 'ROLLBACK', params: [] }); },
        async execute(sql, params) { return runQuery(sql, params); },
        release() {}
      };
    },
    async end() {
      ended = true;
      assert.equal(txDepth, 0);
    }
  };
  return pool;
}

function makeSampleWorld() {
  return {
    v: 1,
    seed: 98765,
    size: 120,
    mode: 'online',
    created: 1700000000000,
    nextId: 10,
    lastSpawn: 0,
    lastBotThink: 0,
    cfg: null,
    players: {
      p1: { id: 'p1', name: 'Trajan', bot: false, civ: 'rome', power: 1200, x: 15, y: 20, b: { cityhall: { l: 5 } } }
    },
    alliances: {},
    objs: {
      o1: { id: 'o1', k: 'barb', x: 30, y: 31, lvl: 4 }
    },
    marches: {},
    rallies: {},
    market: { seq: 1, price: { food: 500 }, hist: {}, trades: [], orders: {}, lots: {} }
  };
}

test('getMySqlConfig parses env vars and defaults host/port', () => {
  const empty = getMySqlConfig({});
  assert.equal(empty.enabled, false);
  assert.equal(empty.host, DEFAULT_MYSQL_HOST);
  assert.equal(empty.port, DEFAULT_MYSQL_PORT);
  assert.deepEqual(empty.missing, ['MYSQL_USER', 'MYSQL_PASSWORD', 'MYSQL_DATABASE']);

  const auto = getMySqlConfig({
    MYSQL_HOST: '147.78.65.207',
    MYSQL_USER: 'kingdoms',
    MYSQL_PASSWORD: 'secret',
    MYSQL_DATABASE: 'kingdoms_db'
  });
  assert.equal(auto.enabled, true);
  assert.equal(auto.configured, true);
  assert.equal(auto.host, '147.78.65.207');
  assert.equal(auto.port, 3306);
  assert.equal(auto.ssl, undefined);

  const sslCustom = getMySqlConfig({
    DB_TYPE: 'mysql',
    MYSQL_HOST: '147.78.65.207',
    MYSQL_PORT: '3307',
    MYSQL_USER: 'kingdoms',
    MYSQL_PASSWORD: 'secret',
    MYSQL_DATABASE: 'kingdoms_db',
    MYSQL_SSL: '1',
    MYSQL_MIGRATE_SQLITE: 'true'
  });
  assert.equal(sslCustom.enabled, true);
  assert.equal(sslCustom.port, 3307);
  assert.deepEqual(sslCustom.ssl, { rejectUnauthorized: true });
  assert.equal(sslCustom.migrateFromSqlite, true);

  const defaultHostCreds = getMySqlConfig({
    MYSQL_USER: 'kingdoms',
    MYSQL_PASSWORD: 'secret',
    MYSQL_DATABASE: 'kingdoms_db'
  });
  assert.equal(defaultHostCreds.enabled, true);
  assert.equal(defaultHostCreds.configured, true);
  assert.equal(defaultHostCreds.host, DEFAULT_MYSQL_HOST);

  const forcedSqlite = getMySqlConfig({
    DB_TYPE: 'sqlite',
    MYSQL_USER: 'kingdoms',
    MYSQL_PASSWORD: 'secret',
    MYSQL_DATABASE: 'kingdoms_db'
  });
  assert.equal(forcedSqlite.enabled, false);

  const mariadbAlias = getMySqlConfig({
    DB_TYPE: 'mariadb',
    MYSQL_HOST: '147.78.65.207',
    MYSQL_USER: 'kingdoms',
    MYSQL_PASSWORD: 'secret',
    MYSQL_DATABASE: 'kingdoms_db'
  });
  assert.equal(mariadbAlias.enabled, true);
  assert.equal(mariadbAlias.explicitlyRequested, true);
  assert.equal(mariadbAlias.configured, true);

  const missingCreds = getMySqlConfig({ DB_TYPE: 'mysql', MYSQL_HOST: '147.78.65.207' });
  assert.equal(missingCreds.enabled, true);
  assert.equal(missingCreds.configured, false);
});

test('MySqlStore initializes schema, saves diffs transactionally, and manages accounts/sessions with parameterized queries', async () => {
  const pool = createMockMySqlPool();
  const store = new MySqlStore({
    host: '147.78.65.207',
    port: 3306,
    user: 'kingdoms',
    password: 'hidden-password-value',
    database: 'kingdoms_db'
  }, pool);

  // target never leaks password
  assert.equal(store.target, '147.78.65.207:3306/kingdoms_db');
  assert.equal(store.target.includes('hidden-password-value'), false);

  await store.init();
  const ddlCount = pool.executed.filter((q) => q.sql.startsWith('CREATE TABLE IF NOT EXISTS')).length;
  assert.equal(ddlCount, MYSQL_SCHEMA.length);

  const w = makeSampleWorld();
  const written1 = store.saveWorld(w);
  assert.ok(written1 >= 4);
  await store.flush();
  assert.ok(pool.executed.some((q) => q.sql === 'BEGIN'));
  assert.ok(pool.executed.some((q) => q.sql === 'COMMIT'));

  // Saving unchanged world writes 0 rows
  const written2 = store.saveWorld(w);
  assert.equal(written2, 0);

  // Deleting an object emits parameterized DELETE
  delete w.objs.o1;
  const written3 = store.saveWorld(w);
  assert.equal(written3, 1);
  await store.flush();
  assert.ok(pool.executed.some((q) => q.sql === 'DELETE FROM map_objects WHERE id = ?' && q.params[0] === 'o1'));

  // Account & session lifecycle with SQL injection attempt string safely parameterized
  const weirdName = "O'Reilly; DROP TABLE accounts;--";
  const accId = store.createAccount(weirdName, 'hashA', 'saltA', 'p1', 1000, '1.2.3.4');
  assert.equal(accId, 1);
  assert.equal(store.accountByName(weirdName).player_id, 'p1');
  assert.equal(store.accountCount(), 1);

  store.addSession('tokHash1', accId, 1000, 5000, '1.2.3.4');
  assert.equal(store.session('tokHash1').expires_at, 6000);
  store.touchSession('tokHash1', 9000);
  assert.equal(store.session('tokHash1').expires_at, 9000);
  store.setPassword(accId, 'hashB', 'saltB');
  assert.equal(store.session('tokHash1'), null);

  store.adminLog('1.2.3.4', 'grant', 'p1', { food: 1000 });
  assert.equal(store.adminLogList(10).length, 1);
  store.logChat('world', null, { pid: 'p1', name: weirdName, text: 'Hello!', t: 2000 });

  await store.close();
  assert.equal(pool.ended, true);
  // Ensure user input was passed via params, never concatenated into SQL
  const accInsert = pool.executed.find((q) => q.sql.startsWith('INSERT INTO accounts'));
  assert.ok(accInsert);
  assert.equal(accInsert.sql.includes("O'Reilly"), false);
  assert.equal(accInsert.params[1], weirdName);
});

test('MySqlStore.loadWorld survives corrupted market JSON and imports cleanly from SQLite', async () => {
  const poolCorrupt = createMockMySqlPool({
    meta: [
      { key: 'world', value: JSON.stringify({ v: 1, seed: 42, size: 120, mode: 'online', created: 1, nextId: 2, lastSpawn: 0, lastBotThink: 0 }) },
      { key: 'market', value: '{"seq":99,"broken":\u0000' }
    ],
    players: [
      { data: JSON.stringify({ id: 'p1', name: 'Marcus', civ: 'rome', power: 777 }) }
    ]
  });
  const store1 = new MySqlStore({ host: '147.78.65.207', port: 3306, user: 'u', password: 'p', database: 'd' }, poolCorrupt);
  await store1.init();
  const loaded = store1.loadWorld();
  assert.equal(loaded.players.p1.name, 'Marcus');
  assert.deepEqual(loaded.market.trades, []);
  await store1.close();

  // Test importFromSqlite against a real temp SQLite database
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kingdoms-mysql-mig-'));
  const sqliteFile = path.join(dir, 'src.db');
  try {
    const sqlite = new Store(sqliteFile);
    sqlite.saveWorld(makeSampleWorld());
    sqlite.createAccount('Trajan', 'h1', 's1', 'p1', 1000, '127.0.0.1');
    sqlite.logChat('world', null, { pid: 'p1', name: 'Trajan', text: 'Ave!', t: 1001 });

    const pool2 = createMockMySqlPool();
    const myStore = new MySqlStore({ host: '147.78.65.207', port: 3306, user: 'u', password: 'p', database: 'd' }, pool2);
    await myStore.init();
    const res = await myStore.importFromSqlite(sqlite);
    assert.equal(res.imported, true);
    assert.equal(res.players, 1);
    assert.equal(res.accounts, 1);
    assert.equal(myStore.accountByName('Trajan').player_id, 'p1');
    sqlite.close();
    await myStore.close();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('probeTcpPort detects open and closed TCP ports and formatProbeError translates codes', async () => {
  assert.match(formatProbeError({ code: 'ETIMEDOUT' }), /таймаут/i);
  assert.match(formatProbeError({ code: 'ECONNREFUSED' }), /отклонено/i);
  assert.match(formatProbeError({ code: 'ER_ACCESS_DENIED_ERROR' }), /авторизации/i);
  assert.match(formatProbeError({ code: 'ER_BAD_DB_ERROR' }), /база данных/i);

  const srv = net.createServer();
  await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
  const port = srv.address().port;
  try {
    const openRes = await probeTcpPort('127.0.0.1', port, 1500);
    assert.equal(openRes.ok, true);
    assert.equal(openRes.host, '127.0.0.1');
    assert.equal(openRes.port, port);
    assert.ok(typeof openRes.latencyMs === 'number' && openRes.latencyMs >= 0);
  } finally {
    await new Promise((resolve) => srv.close(resolve));
  }

  const closedRes = await probeTcpPort('127.0.0.1', port, 1500);
  assert.equal(closedRes.ok, false);
  assert.equal(closedRes.code, 'ECONNREFUSED');
  assert.match(closedRes.error, /отклонено/i);
});

test('MySqlStore.ping reports ok latency and handles connection errors gracefully', async () => {
  const pool = createMockMySqlPool();
  const store = new MySqlStore({ host: '147.78.65.207', port: 3306, user: 'u', password: 'p', database: 'd' }, pool);
  await store.init();
  const okPing = await store.ping();
  assert.equal(okPing.ok, true);
  assert.ok(typeof okPing.latencyMs === 'number' && okPing.latencyMs >= 0);
  await store.close();

  const failingPool = {
    async getConnection() {
      const err = new Error('Access denied for user');
      err.code = 'ER_ACCESS_DENIED_ERROR';
      throw err;
    },
    async end() {}
  };
  const badStore = new MySqlStore({ host: '147.78.65.207', port: 3306, user: 'u', password: 'bad', database: 'd' }, failingPool);
  const badPing = await badStore.ping();
  assert.equal(badPing.ok, false);
  assert.equal(badPing.code, 'ER_ACCESS_DENIED_ERROR');
  assert.match(badPing.error, /авторизации/i);
});

test('MySqlStore.importFromSqlite safely merges old SQLite players into existing MariaDB world and supports --replace', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kingdoms-merge-'));
  const sqliteFile = path.join(dir, 'old.db');
  try {
    const sqlite = new Store(sqliteFile);
    const oldWorld = makeSampleWorld();
    oldWorld.players.p1 = { id: 'p1', name: 'OldKing', bot: false, civ: 'rome', power: 5500, x: 15, y: 20, alliance: 'a1', b: { cityhall: { l: 12 } } };
    oldWorld.players.p2 = { id: 'p2', name: 'ExistingUser', bot: false, civ: 'china', power: 100, x: 18, y: 20, b: { cityhall: { l: 3 } } };
    oldWorld.alliances.a1 = { id: 'a1', name: 'Old Guard', tag: 'OLD', leader: 'p1', members: ['p1'] };
    sqlite.saveWorld(oldWorld);
    sqlite.createAccount('OldKing', 'oldHash1', 'oldSalt1', 'p1', 1000, '1.1.1.1');
    sqlite.createAccount('ExistingUser', 'dupHash', 'dupSalt', 'p2', 1001, '1.1.1.2');

    // MariaDB already has a world with player p1 ("ExistingUser") at (15, 20)
    const existingWorldMeta = { v: 1, seed: 111, size: 120, mode: 'online', created: 2000, nextId: 5, lastSpawn: 0, lastBotThink: 0 };
    const existingP1 = { id: 'p1', name: 'ExistingUser', bot: false, civ: 'britain', power: 900, x: 15, y: 20, b: { cityhall: { l: 4 } } };
    const pool = createMockMySqlPool({
      meta: [{ key: 'world', value: JSON.stringify(existingWorldMeta) }],
      players: [{ data: JSON.stringify(existingP1) }],
      accounts: [{ id: 1, name: 'ExistingUser', name_key: 'existinguser', pass_hash: 'keepHash', salt: 'keepSalt', player_id: 'p1', created_at: 2000, last_login: 2000, last_ip: null }]
    });

    const myStore = new MySqlStore({ host: '147.78.65.207', port: 3306, user: 'u', password: 'p', database: 'd' }, pool);
    await myStore.init();

    // Default merge mode: imports OldKing with remapped ID & non-overlapping coords, keeps ExistingUser intact
    const mergeRes = await myStore.importFromSqlite(sqlite);
    assert.equal(mergeRes.imported, true);
    assert.equal(mergeRes.mode, 'merge');
    assert.equal(mergeRes.humans, 1);
    assert.equal(mergeRes.accounts, 1);
    assert.equal(mergeRes.alliances, 1);
    assert.equal(mergeRes.skipped, 1);

    const oldKingAcc = myStore.accountByName('OldKing');
    assert.ok(oldKingAcc);
    assert.equal(oldKingAcc.pass_hash, 'oldHash1');
    assert.equal(oldKingAcc.salt, 'oldSalt1');
    assert.notEqual(oldKingAcc.player_id, 'p1');
    assert.equal(myStore.accountByName('ExistingUser').pass_hash, 'keepHash');

    // Replace mode: clears MariaDB tables and restores entire SQLite world 1-to-1
    const replaceRes = await myStore.importFromSqlite(sqlite, { replace: true });
    assert.equal(replaceRes.imported, true);
    assert.equal(replaceRes.mode, 'replace');
    assert.equal(replaceRes.humans, 2);
    assert.equal(replaceRes.accounts, 2);
    assert.ok(pool.executed.some((q) => q.sql === 'DELETE FROM accounts'));
    assert.equal(myStore.accountByName('OldKing').player_id, 'p1');

    sqlite.close();
    await myStore.close();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});


