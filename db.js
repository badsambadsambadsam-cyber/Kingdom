/*
 * Королевства — хранилище SQLite.
 * Использует встроенный модуль node:sqlite (Node.js 22.13+ / 23.4+) без установки пакетов.
 * Если его нет, пробует пакет better-sqlite3 (npm install better-sqlite3).
 *
 * Таблицы:
 *   meta        — параметры мира (seed, размер, счётчик id…)
 *   accounts    — учётные записи игроков (имя, хэш пароля scrypt + соль, id правителя)
 *   sessions    — токены входа (хранится только SHA-256 токена), срок действия
 *   players     — правители: и люди, и ИИ (is_bot = 1); полное состояние в data (JSON) + основные поля для запросов
 *   alliances   — альянсы
 *   map_objects — варвары, крепости, ресурсные точки
 *   marches     — отряды в пути
 *   rallies     — сборы альянсов
 *   market_orders — заявки биржи (покупка/продажа ресурсов за золото), в т.ч. заявки ИИ
 *   auction_lots  — лоты аукциона со ставками
 *   meta.market   — курсы, свечи по часам и последние сделки
 *   chat        — история чата королевства и альянсов
 *   admin_log   — журнал действий администратора (админка /admin)
 *   meta.world  — в т.ч. cfg: настройки игры, заданные в админке (скорости, варвары, ИИ…)
 */
'use strict';

// тихо пропускаем предупреждение «SQLite is an experimental feature»
const origEmit = process.emitWarning;
process.emitWarning = function (w) {
  if (String(w && w.message ? w.message : w).indexOf('SQLite') >= 0) return;
  return origEmit.apply(process, arguments);
};

function openDriver(file) {
  try {
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(file);
    return { kind: 'node:sqlite', db: db };
  } catch (e) {
    try {
      const Better = require('better-sqlite3');
      return { kind: 'better-sqlite3', db: new Better(file) };
    } catch (e2) {
      const err = new Error('Нет поддержки SQLite. Установите Node.js 22.13 или новее (https://nodejs.org, версия LTS) ' +
        'или выполните в папке игры: npm install better-sqlite3');
      err.code = 'NO_SQLITE';
      throw err;
    }
  }
}

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS accounts (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  name_key   TEXT NOT NULL UNIQUE,
  pass_hash  TEXT NOT NULL,
  salt       TEXT NOT NULL,
  player_id  TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  last_login INTEGER,
  last_ip    TEXT
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  ip         TEXT
);
CREATE INDEX IF NOT EXISTS sessions_account ON sessions(account_id);
CREATE TABLE IF NOT EXISTS players (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  is_bot      INTEGER NOT NULL DEFAULT 0,
  civ         TEXT,
  alliance_id TEXT,
  city_hall   INTEGER,
  power       INTEGER,
  kill_points INTEGER,
  x           INTEGER,
  y           INTEGER,
  last_seen   INTEGER,
  updated_at  INTEGER,
  data        TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS players_power ON players(power DESC);
CREATE TABLE IF NOT EXISTS alliances (
  id         TEXT PRIMARY KEY,
  name       TEXT,
  tag        TEXT,
  leader_id  TEXT,
  members    INTEGER,
  updated_at INTEGER,
  data       TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS map_objects (
  id   TEXT PRIMARY KEY,
  kind TEXT,
  x    INTEGER,
  y    INTEGER,
  lvl  INTEGER,
  data TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS marches (
  id        TEXT PRIMARY KEY,
  player_id TEXT,
  data      TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS rallies (
  id   TEXT PRIMARY KEY,
  data TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS market_orders (
  id        TEXT PRIMARY KEY,
  player_id TEXT,
  is_bot    INTEGER NOT NULL DEFAULT 0,
  side      TEXT,
  res       TEXT,
  price     INTEGER,
  amount    INTEGER,
  created   INTEGER,
  data      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS market_orders_res ON market_orders(res, side, price);
CREATE TABLE IF NOT EXISTS auction_lots (
  id        TEXT PRIMARY KEY,
  seller_id TEXT,
  is_bot    INTEGER NOT NULL DEFAULT 0,
  kind      TEXT,
  item      TEXT,
  qty       INTEGER,
  bid       INTEGER,
  bidder_id TEXT,
  ends_at   INTEGER,
  data      TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS chat (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  channel     TEXT NOT NULL,
  alliance_id TEXT,
  player_id   TEXT,
  name        TEXT,
  text        TEXT,
  t           INTEGER
);
CREATE INDEX IF NOT EXISTS chat_channel ON chat(channel, id);
CREATE TABLE IF NOT EXISTS admin_log (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  t       INTEGER NOT NULL,
  ip      TEXT,
  action  TEXT NOT NULL,
  target  TEXT,
  details TEXT
);
`;

class Store {
  constructor(file) {
    const d = openDriver(file);
    this.kind = d.kind;
    this.db = d.db;
    this.db.exec(SCHEMA);
    // SQLite NOCASE не понимает кириллицу, поэтому ищем по name_key = имя в нижнем регистре
    const cols = this.db.prepare('PRAGMA table_info(accounts)').all().map((c) => c.name);
    if (cols.indexOf('name_key') < 0) {
      this.db.exec('ALTER TABLE accounts ADD COLUMN name_key TEXT');
      for (const r of this.db.prepare('SELECT id, name FROM accounts').all()) this.db.prepare('UPDATE accounts SET name_key = ? WHERE id = ?').run(String(r.name).toLowerCase(), r.id);
      this.db.exec('CREATE UNIQUE INDEX IF NOT EXISTS accounts_name_key ON accounts(name_key)');
    }
    this.cache = new Map(); // таблица:id → последний записанный JSON
    const q = (sql) => this.db.prepare(sql);
    this.st = {
      getMeta: q('SELECT value FROM meta WHERE key = ?'),
      setMeta: q('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'),
      accByName: q('SELECT * FROM accounts WHERE name_key = ?'),
      accById: q('SELECT * FROM accounts WHERE id = ?'),
      accByPlayer: q('SELECT * FROM accounts WHERE player_id = ?'),
      accInsert: q('INSERT INTO accounts (name, name_key, pass_hash, salt, player_id, created_at, last_login, last_ip) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'),
      accLogin: q('UPDATE accounts SET last_login = ?, last_ip = ? WHERE id = ?'),
      accRename: q('UPDATE accounts SET name = ?, name_key = ? WHERE player_id = ?'),
      accPass: q('UPDATE accounts SET pass_hash = ?, salt = ? WHERE id = ?'),
      accCount: q('SELECT COUNT(*) AS n FROM accounts'),
      accAll: q('SELECT id, name, player_id, created_at, last_login FROM accounts'),
      accDelByPlayer: q('DELETE FROM accounts WHERE player_id = ?'),
      sesCountAcc: q('SELECT COUNT(*) AS n FROM sessions WHERE account_id = ?'),
      logIns: q('INSERT INTO admin_log (t, ip, action, target, details) VALUES (?, ?, ?, ?, ?)'),
      logList: q('SELECT * FROM admin_log ORDER BY id DESC LIMIT ?'),
      sesInsert: q('INSERT INTO sessions (token_hash, account_id, created_at, expires_at, ip) VALUES (?, ?, ?, ?, ?)'),
      sesGet: q('SELECT * FROM sessions WHERE token_hash = ?'),
      sesTouch: q('UPDATE sessions SET expires_at = ? WHERE token_hash = ?'),
      sesDel: q('DELETE FROM sessions WHERE token_hash = ?'),
      sesDelAcc: q('DELETE FROM sessions WHERE account_id = ?'),
      sesPurge: q('DELETE FROM sessions WHERE expires_at < ?'),
      plUpsert: q(`INSERT INTO players (id, name, is_bot, civ, alliance_id, city_hall, power, kill_points, x, y, last_seen, updated_at, data)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                   ON CONFLICT(id) DO UPDATE SET name = excluded.name, is_bot = excluded.is_bot, civ = excluded.civ, alliance_id = excluded.alliance_id,
                   city_hall = excluded.city_hall, power = excluded.power, kill_points = excluded.kill_points, x = excluded.x, y = excluded.y,
                   last_seen = excluded.last_seen, updated_at = excluded.updated_at, data = excluded.data`),
      plDel: q('DELETE FROM players WHERE id = ?'),
      plAll: q('SELECT data FROM players'),
      alUpsert: q(`INSERT INTO alliances (id, name, tag, leader_id, members, updated_at, data) VALUES (?, ?, ?, ?, ?, ?, ?)
                   ON CONFLICT(id) DO UPDATE SET name = excluded.name, tag = excluded.tag, leader_id = excluded.leader_id, members = excluded.members,
                   updated_at = excluded.updated_at, data = excluded.data`),
      alDel: q('DELETE FROM alliances WHERE id = ?'),
      alAll: q('SELECT data FROM alliances'),
      obUpsert: q(`INSERT INTO map_objects (id, kind, x, y, lvl, data) VALUES (?, ?, ?, ?, ?, ?)
                   ON CONFLICT(id) DO UPDATE SET kind = excluded.kind, x = excluded.x, y = excluded.y, lvl = excluded.lvl, data = excluded.data`),
      obDel: q('DELETE FROM map_objects WHERE id = ?'),
      obAll: q('SELECT data FROM map_objects'),
      maUpsert: q('INSERT INTO marches (id, player_id, data) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET player_id = excluded.player_id, data = excluded.data'),
      maDel: q('DELETE FROM marches WHERE id = ?'),
      maAll: q('SELECT data FROM marches'),
      raUpsert: q('INSERT INTO rallies (id, data) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data'),
      raDel: q('DELETE FROM rallies WHERE id = ?'),
      raAll: q('SELECT data FROM rallies'),
      moUpsert: q('INSERT INTO market_orders (id, player_id, is_bot, side, res, price, amount, created, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET amount = excluded.amount, data = excluded.data'),
      moDel: q('DELETE FROM market_orders WHERE id = ?'),
      moAll: q('SELECT data FROM market_orders'),
      alUpsertLot: q('INSERT INTO auction_lots (id, seller_id, is_bot, kind, item, qty, bid, bidder_id, ends_at, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET bid = excluded.bid, bidder_id = excluded.bidder_id, ends_at = excluded.ends_at, data = excluded.data'),
      alDelLot: q('DELETE FROM auction_lots WHERE id = ?'),
      alAllLot: q('SELECT data FROM auction_lots'),
      chatIns: q('INSERT INTO chat (channel, alliance_id, player_id, name, text, t) VALUES (?, ?, ?, ?, ?, ?)'),
      chatLast: q("SELECT * FROM (SELECT * FROM chat WHERE channel = 'world' ORDER BY id DESC LIMIT 100) ORDER BY id ASC")
    };
  }
  tx(fn) {
    this.db.exec('BEGIN');
    try { const r = fn(); this.db.exec('COMMIT'); return r; } catch (e) { try { this.db.exec('ROLLBACK'); } catch (e2) { /* */ } throw e; }
  }
  meta(key, value) {
    if (value === undefined) { const r = this.st.getMeta.get(key); return r ? r.value : null; }
    this.st.setMeta.run(key, String(value));
  }
  hasWorld() { return !!this.meta('world'); }

  /* ---------------- мир ---------------- */
  loadWorld() {
    const metaJson = this.meta('world');
    if (!metaJson) return null;
    const w = JSON.parse(metaJson);
    w.players = {}; w.alliances = {}; w.objs = {}; w.marches = {}; w.rallies = {};
    const fill = (rows, target, table) => {
      for (const r of rows) {
        const o = JSON.parse(r.data);
        target[o.id] = o;
        this.cache.set(table + ':' + o.id, r.data);
      }
    };
    fill(this.st.plAll.all(), w.players, 'players');
    fill(this.st.alAll.all(), w.alliances, 'alliances');
    fill(this.st.obAll.all(), w.objs, 'map_objects');
    fill(this.st.maAll.all(), w.marches, 'marches');
    fill(this.st.raAll.all(), w.rallies, 'rallies');
    const mm = this.meta('market');
    w.market = mm ? JSON.parse(mm) : { seq: 1, price: {}, hist: {}, trades: [] };
    w.market.orders = {}; w.market.lots = {};
    fill(this.st.moAll.all(), w.market.orders, 'market_orders');
    fill(this.st.alAllLot.all(), w.market.lots, 'auction_lots');
    if (mm) this.cache.set('meta:market', mm);
    w.chat = this.st.chatLast.all().map((r) => ({ t: r.t, pid: r.player_id, name: r.name, text: r.text, tag: '', civ: w.players[r.player_id] ? w.players[r.player_id].civ : 'rome' }));
    return w;
  }
  // запись только изменившихся записей
  saveWorld(w, now) {
    now = now || Date.now();
    const seen = new Set();
    let written = 0;
    const put = (table, id, json, fn) => {
      const key = table + ':' + id;
      seen.add(key);
      if (this.cache.get(key) === json) return;
      fn();
      this.cache.set(key, json);
      written++;
    };
    this.tx(() => {
      this.meta('world', JSON.stringify({ v: w.v, seed: w.seed, size: w.size, mode: w.mode, created: w.created, nextId: w.nextId, lastSpawn: w.lastSpawn, lastBotThink: w.lastBotThink, cfg: w.cfg || null }));
      for (const id in w.players) {
        const p = w.players[id];
        const json = JSON.stringify(p);
        put('players', id, json, () => this.st.plUpsert.run(id, p.name, p.bot ? 1 : 0, p.civ, p.alliance || null, p.b && p.b.cityhall ? p.b.cityhall.l : 1,
          Math.round(p.power || 0), Math.round((p.stats && p.stats.killPts) || 0), p.x, p.y, p.lastSeen || null, now, json));
      }
      for (const id in w.alliances) {
        const a = w.alliances[id];
        const json = JSON.stringify(a);
        put('alliances', id, json, () => this.st.alUpsert.run(id, a.name, a.tag, a.leader || null, a.members.length, now, json));
      }
      for (const id in w.objs) {
        const o = w.objs[id];
        const json = JSON.stringify(o);
        put('map_objects', id, json, () => this.st.obUpsert.run(id, o.k, o.x, o.y, o.lvl || 0, json));
      }
      for (const id in w.marches) {
        const m = w.marches[id];
        const json = JSON.stringify(m);
        put('marches', id, json, () => this.st.maUpsert.run(id, m.pid, json));
      }
      for (const id in (w.rallies || {})) {
        const json = JSON.stringify(w.rallies[id]);
        put('rallies', id, json, () => this.st.raUpsert.run(id, json));
      }
      // рынок
      const mk = w.market;
      if (mk) {
        const mj = JSON.stringify({ seq: mk.seq, price: mk.price, hist: mk.hist, trades: mk.trades, sold: mk.sold || [], nextTick: 0 });
        if (this.cache.get('meta:market') !== mj) { this.meta('market', mj); this.cache.set('meta:market', mj); written++; }
        for (const id in mk.orders) {
          const o = mk.orders[id];
          const json = JSON.stringify(o);
          put('market_orders', id, json, () => this.st.moUpsert.run(id, o.pid, o.bot ? 1 : 0, o.side, o.res, o.price, o.amt, o.t, json));
        }
        for (const id in mk.lots) {
          const l = mk.lots[id];
          const json = JSON.stringify(l);
          put('auction_lots', id, json, () => this.st.alUpsertLot.run(id, l.pid, l.bot ? 1 : 0, l.kind, l.item, l.n, l.bid || 0, l.bidder || null, l.end, json));
        }
      }
      // удалённые записи
      const del = { players: this.st.plDel, alliances: this.st.alDel, map_objects: this.st.obDel, marches: this.st.maDel, rallies: this.st.raDel, market_orders: this.st.moDel, auction_lots: this.st.alDelLot };
      for (const key of Array.from(this.cache.keys())) {
        if (seen.has(key)) continue;
        const i = key.indexOf(':');
        const table = key.slice(0, i), id = key.slice(i + 1);
        if (del[table]) { del[table].run(id); this.cache.delete(key); written++; }
      }
    });
    return written;
  }

  /* ---------------- аккаунты и сессии ---------------- */
  accountByName(name) { return this.st.accByName.get(String(name).trim().toLowerCase()) || null; }
  accountById(id) { return this.st.accById.get(id) || null; }
  accountByPlayer(pid) { return this.st.accByPlayer.get(pid) || null; }
  createAccount(name, hash, salt, pid, now, ip) {
    const r = this.st.accInsert.run(name, String(name).toLowerCase(), hash, salt, pid, now, now, ip || null);
    return Number(r.lastInsertRowid);
  }
  touchLogin(id, now, ip) { this.st.accLogin.run(now, ip || null, id); }
  renameAccount(pid, name) { this.st.accRename.run(name, String(name).toLowerCase(), pid); }
  setPassword(id, hash, salt) { this.st.accPass.run(hash, salt, id); this.st.sesDelAcc.run(id); }
  accountCount() { return this.st.accCount.get().n; }
  addSession(tokenHash, accId, now, ttl, ip) { this.st.sesInsert.run(tokenHash, accId, now, now + ttl, ip || null); }
  session(tokenHash) { return this.st.sesGet.get(tokenHash) || null; }
  touchSession(tokenHash, exp) { this.st.sesTouch.run(exp, tokenHash); }
  dropSession(tokenHash) { this.st.sesDel.run(tokenHash); }
  purgeSessions(now) { this.st.sesPurge.run(now); }
  dropSessionsOf(accId) { this.st.sesDelAcc.run(accId); }
  allAccounts() { return this.st.accAll.all(); }
  deleteAccountOf(pid) { this.st.accDelByPlayer.run(pid); }

  /* ---------------- журнал админки ---------------- */
  adminLog(ip, action, target, details) { this.st.logIns.run(Date.now(), ip || null, String(action), target == null ? null : String(target), details == null ? null : JSON.stringify(details).slice(0, 2000)); }
  adminLogList(n) { return this.st.logList.all(Math.max(1, Math.min(500, n || 100))); }

  /* ---------------- чат ---------------- */
  logChat(channel, allianceId, msg) {
    this.st.chatIns.run(channel, allianceId || null, msg.pid || null, msg.name || '', String(msg.text || ''), msg.t || Date.now());
  }
  close() { try { this.db.close(); } catch (e) { /* */ } }
}

module.exports = { Store: Store };
