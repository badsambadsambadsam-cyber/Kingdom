const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const YandexAuth = require('../public/js/shared/yandex-auth.js');
const { Store } = require('../db.js');
const { MySqlStore } = require('../db-mysql.js');

test('resolveLanguage strictly maps Yandex SDK ISO 639-1 codes with fallback (Req 2.14)', () => {
  assert.equal(YandexAuth.resolveLanguage('ru', ['en-US'], 'en'), 'ru');
  assert.equal(YandexAuth.resolveLanguage('ru-RU', ['en-US'], 'en'), 'ru');
  assert.equal(YandexAuth.resolveLanguage('be', ['en-US'], 'en'), 'ru');
  assert.equal(YandexAuth.resolveLanguage('kk', ['en-US'], 'en'), 'ru');
  assert.equal(YandexAuth.resolveLanguage('uk', ['en-US'], 'en'), 'ru');
  assert.equal(YandexAuth.resolveLanguage('uz', ['en-US'], 'en'), 'ru');

  assert.equal(YandexAuth.resolveLanguage('en', ['ru-RU'], 'ru'), 'en');
  assert.equal(YandexAuth.resolveLanguage('tr', ['ru-RU'], 'en'), 'en');
  assert.equal(YandexAuth.resolveLanguage('de', ['ru-RU'], 'en'), 'en');
  assert.equal(YandexAuth.resolveLanguage('fr', ['ru-RU'], 'en'), 'en');

  // Fallback to browser language when SDK lang is empty
  assert.equal(YandexAuth.resolveLanguage('', ['ru-RU', 'en-US'], 'en'), 'ru');
  assert.equal(YandexAuth.resolveLanguage('', ['en-GB'], 'ru'), 'en');
  assert.equal(YandexAuth.resolveLanguage('', [], 'en'), 'en');
  assert.equal(YandexAuth.resolveLanguage('', [], 'ru'), 'ru');
});

test('validateYandexId accepts valid getUniqueID strings and rejects malformed inputs', () => {
  assert.deepEqual(YandexAuth.validateYandexId('abc12345_XYZ-99+/='), { id: 'abc12345_XYZ-99+/=' });
  assert.ok(YandexAuth.validateYandexId('').error);
  assert.ok(YandexAuth.validateYandexId('short').error);
  assert.ok(YandexAuth.validateYandexId('bad id with spaces').error);
  assert.ok(YandexAuth.validateYandexId('<script>alert(1)</script>').error);
  assert.ok(YandexAuth.validateYandexId('a'.repeat(129)).error);
});

test('pickUniqueRulerName sanitizes display names and resolves conflicts cleanly', () => {
  const taken = new Set(['alex', 'правитель 1234']);
  const isTaken = (n) => taken.has(n.toLowerCase());

  assert.equal(YandexAuth.pickUniqueRulerName('  Ivan   Petrov!!  ', 'ru', isTaken, 42), 'Ivan Petrov');
  const collided = YandexAuth.pickUniqueRulerName('Alex', 'en', isTaken, 55);
  assert.ok(collided.startsWith('Alex '));
  assert.equal(isTaken(collided), false);

  const fallbackRu = YandexAuth.pickUniqueRulerName('', 'ru', isTaken, 234);
  assert.ok(fallbackRu.startsWith('Правитель '));
  assert.equal(isTaken(fallbackRu), false);

  const fallbackEn = YandexAuth.pickUniqueRulerName('!!!', 'en', isTaken, 234);
  assert.ok(fallbackEn.startsWith('Ruler '));
});

test('SQLite Store links, looks up, identifies, and cascade-deletes Yandex accounts', () => {
  const store = new Store(':memory:');
  try {
    const accId = store.createAccount('YandexHero', 'hash1', 'salt1', 'p_ya1', 1000, '127.0.0.1');
    const regularId = store.createAccount('SiteHero', 'hash2', 'salt2', 'p_site1', 1000, '127.0.0.1');

    store.linkYandexAccount('ya_unique_99887766', accId, 1001);

    assert.equal(store.isYandexAccount(accId), true);
    assert.equal(store.isYandexAccount(regularId), false);
    const found = store.accountByYandexId('ya_unique_99887766');
    assert.ok(found);
    assert.equal(found.id, accId);
    assert.equal(found.player_id, 'p_ya1');

    store.deleteAccountOf('p_ya1');
    assert.equal(store.accountByYandexId('ya_unique_99887766'), null);
    assert.equal(store.isYandexAccount(accId), false);
  } finally {
    store.close();
  }
});

test('MySqlStore links, preloads, identifies, and cleans up Yandex accounts with parameterized SQL', async () => {
  const queries = [];
  const state = {
    meta: [],
    accounts: [
      { id: 7, name: 'PreloadedYa', name_key: 'preloadedya', pass_hash: 'h', salt: 's', player_id: 'p7', created_at: 10, last_login: 20, last_ip: null }
    ],
    yandex_accounts: [
      { yandex_id: 'ya_preloaded_123456', account_id: 7, created_at: 10 }
    ],
    sessions: [],
    admin_log: [],
    players: [],
    alliances: [],
    map_objects: [],
    marches: [],
    rallies: [],
    market_orders: [],
    auction_lots: [],
    chat: []
  };

  const run = async (sql, params) => {
    const clean = sql.replace(/\s+/g, ' ').trim();
    queries.push({ sql: clean, params: params || [] });
    if (/^SELECT `key`, `value` FROM meta$/i.test(clean)) return [state.meta, []];
    if (/^SELECT \* FROM accounts/i.test(clean)) return [state.accounts, []];
    if (/^SELECT \* FROM yandex_accounts/i.test(clean)) return [state.yandex_accounts, []];
    if (/^SELECT \* FROM sessions/i.test(clean)) return [state.sessions, []];
    if (/^SELECT \* FROM admin_log/i.test(clean)) return [state.admin_log, []];
    if (/FROM chat/i.test(clean)) return [state.chat, []];
    if (/^SELECT data FROM/i.test(clean)) return [[], []];
    return [{ affectedRows: 1 }, []];
  };

  const pool = {
    async execute(sql, params) { return run(sql, params); },
    async getConnection() {
      return {
        async ping() {},
        async execute(sql, params) { return run(sql, params); },
        async beginTransaction() {},
        async commit() {},
        async rollback() {},
        release() {}
      };
    },
    async end() {}
  };

  const store = new MySqlStore({ host: '127.0.0.1', user: 'u', password: 'p', database: 'd' }, pool);
  await store.init();

  assert.equal(store.isYandexAccount(7), true);
  assert.equal(store.accountByYandexId('ya_preloaded_123456').player_id, 'p7');

  const acc2 = store.createAccount('NewYaPlayer', 'h2', 's2', 'p8', 100, '1.2.3.4');
  store.linkYandexAccount('ya_new_98765432', acc2, 100);
  await store.flush();

  assert.equal(store.isYandexAccount(acc2), true);
  assert.equal(store.accountByYandexId('ya_new_98765432').player_id, 'p8');
  const linkQuery = queries.find((q) => /INSERT INTO yandex_accounts/i.test(q.sql));
  assert.ok(linkQuery, 'linkYandexAccount should issue parameterized INSERT INTO yandex_accounts');
  assert.deepEqual(linkQuery.params, ['ya_new_98765432', acc2, 100]);

  store.deleteAccountOf('p8');
  assert.equal(store.accountByYandexId('ya_new_98765432'), null);
  assert.equal(store.isYandexAccount(acc2), false);
  await store.close();
});

test('yandex-games/index.html conforms to Yandex Games SDK, Req 2.14, and transparent host error UX', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'yandex-games', 'index.html'), 'utf8');
  assert.ok(html.includes('<script src="/sdk.js"></script>'), 'Must load Yandex SDK via relative /sdk.js');
  assert.ok(html.includes('YaGames.init()'), 'Must initialize Yandex SDK');
  assert.ok(html.includes('ysdk.environment.i18n'), 'Must read ysdk.environment.i18n.lang at startup (Req 2.14)');
  assert.ok(html.includes('LoadingAPI.ready()'), 'Must notify LoadingAPI.ready()');
  assert.ok(html.includes("https://kingdomgame.ru"), 'Must reference external host kingdomgame.ru');
  assert.ok(!html.includes('type="password"'), 'Must not contain external password auth inputs');
  assert.ok(html.includes('yaBootRetry') && html.includes('yaBootReload') && html.includes('yaBootCheck'),
    'Must provide retry, reload, and server check actions on host error');

  // Verify client scripts match public/index.html (excluding config.js which is inline)
  const pubHtml = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const pubScripts = Array.from(pubHtml.matchAll(/<script src="(js\/[^"]+)"><\/script>/g))
    .map((m) => m[1])
    .filter((s) => s !== 'js/config.js');
  for (const s of pubScripts) {
    assert.ok(html.includes("'" + s + "'"), 'yandex-games/index.html missing script ' + s);
  }
});

test('client main.js uses getPlayer({ scopes: false }) without auth prompt and preserves website login', () => {
  const mainJs = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'client', 'main.js'), 'utf8');
  assert.ok(mainJs.includes('getPlayer({ scopes: false })'), 'Must call getPlayer({ scopes: false })');
  assert.ok(mainJs.includes('getUniqueID'), 'Must use player.getUniqueID()');
  assert.ok(!mainJs.includes('openAuthDialog'), 'Must not force Yandex authorization popup');
  assert.ok(mainJs.includes('if (G.isYandex)'), 'Must branch cleanly between Yandex mode and normal website/RuStore mode');
  assert.ok(mainJs.includes('renderLogin()'), 'Normal website/RuStore login flow must remain intact');
});
