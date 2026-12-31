/*
 * Королевства — хранилище MySQL (удалённый или локальный сервер MySQL/MariaDB).
 * Совместимо по интерфейсу со Store из db.js (SQLite):
 *   - Все запросы параметризованы (mysql2/promise).
 *   - Инициализирует схему (12 таблиц, InnoDB, utf8mb4) и загружает мир при старте через init().
 *   - Сохраняет все изменения (мир, аккаунты, сессии, чат, журнал админки) в MySQL
 *     через последовательную транзакционную очередь с корректным flush() при остановке.
 */
'use strict';

const net = require('net');

const DEFAULT_MYSQL_HOST = '147.78.65.207';
const DEFAULT_MYSQL_PORT = 3306;

function safeJsonParse(raw, label) {
  if (typeof raw !== 'string') return null;
  try {
    return JSON.parse(raw);
  } catch (e) {
    console.warn('[mysql] пропущена повреждённая JSON-запись (' + (label || 'unknown') + '): ' + e.message);
    return null;
  }
}

function parseBool(v, fallback) {
  if (v === undefined || v === null || v === '') return fallback;
  const s = String(v).trim().toLowerCase();
  if (s === '1' || s === 'true' || s === 'yes' || s === 'on') return true;
  if (s === '0' || s === 'false' || s === 'no' || s === 'off') return false;
  return fallback;
}

function getMySqlConfig(env) {
  env = env || process.env;
  const dbType = String(env.DB_TYPE || '').trim().toLowerCase();
  const rawHost = String(env.MYSQL_HOST || '').trim();
  const host = rawHost || DEFAULT_MYSQL_HOST;
  const port = Number(env.MYSQL_PORT) || DEFAULT_MYSQL_PORT;
  const user = String(env.MYSQL_USER || '').trim();
  const password = env.MYSQL_PASSWORD !== undefined ? String(env.MYSQL_PASSWORD) : '';
  const database = String(env.MYSQL_DATABASE || '').trim();
  const useSsl = parseBool(env.MYSQL_SSL, false);
  const rejectUnauthorized = parseBool(env.MYSQL_SSL_REJECT_UNAUTHORIZED, true);
  const migrateFromSqlite = parseBool(env.MYSQL_MIGRATE_SQLITE, false);

  const missing = [];
  if (!user) missing.push('MYSQL_USER');
  if (!password) missing.push('MYSQL_PASSWORD');
  if (!database) missing.push('MYSQL_DATABASE');

  const explicitlyRequested = dbType === 'mysql' || dbType === 'mariadb' || dbType === 'mysql2';
  const configured = !!(host && user && database);
  const enabled = explicitlyRequested || (dbType === '' && configured);

  return {
    enabled: enabled,
    explicitlyRequested: explicitlyRequested,
    configured: configured,
    missing: missing,
    host: host,
    port: port,
    user: user,
    password: password,
    database: database,
    ssl: useSsl ? { rejectUnauthorized: rejectUnauthorized } : undefined,
    migrateFromSqlite: migrateFromSqlite
  };
}

function formatProbeError(err) {
  if (!err) return 'нет ответа';
  const code = err.code || '';
  if (code === 'ETIMEDOUT' || code === 'TIMEOUT') return 'таймаут: порт закрыт или фильтруется файрволом';
  if (code === 'ECONNREFUSED') return 'соединение отклонено: MySQL не слушает внешний интерфейс или порт закрыт';
  if (code === 'EHOSTUNREACH' || code === 'ENETUNREACH') return 'сервер недоступен по сети';
  if (code === 'ENOTFOUND') return 'хост не найден';
  if (code === 'ER_ACCESS_DENIED_ERROR' || String(err.message || '').indexOf('Access denied') >= 0) return 'отказ авторизации — проверьте MYSQL_USER, MYSQL_PASSWORD и доступ пользователя с внешнего IP';
  if (code === 'ER_BAD_DB_ERROR') return 'база данных не существует — проверьте MYSQL_DATABASE';
  return code || String(err.message || 'ошибка подключения').slice(0, 120);
}

function probeTcpPort(host, port, timeoutMs) {
  const targetHost = String(host || DEFAULT_MYSQL_HOST).trim();
  const targetPort = Number(port) || DEFAULT_MYSQL_PORT;
  const limit = Math.max(300, Math.min(8000, Number(timeoutMs) || 2200));
  const started = Date.now();
  return new Promise((resolve) => {
    let settled = false;
    const sock = net.createConnection({ host: targetHost, port: targetPort });
    const done = (res) => {
      if (settled) return;
      settled = true;
      try { sock.destroy(); } catch (e) { /* */ }
      resolve(res);
    };
    sock.setTimeout(limit);
    sock.once('connect', () => {
      done({ ok: true, host: targetHost, port: targetPort, latencyMs: Date.now() - started, code: null, error: null });
    });
    sock.once('timeout', () => {
      done({ ok: false, host: targetHost, port: targetPort, latencyMs: Date.now() - started, code: 'ETIMEDOUT', error: formatProbeError({ code: 'ETIMEDOUT' }) });
    });
    sock.once('error', (err) => {
      done({ ok: false, host: targetHost, port: targetPort, latencyMs: Date.now() - started, code: err && err.code ? err.code : 'ERR', error: formatProbeError(err) });
    });
  });
}

const MYSQL_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS meta (
    \`key\` VARCHAR(64) PRIMARY KEY,
    \`value\` LONGTEXT NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS accounts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(128) NOT NULL,
    name_key VARCHAR(128) NOT NULL UNIQUE,
    pass_hash VARCHAR(255) NOT NULL,
    salt VARCHAR(128) NOT NULL,
    player_id VARCHAR(64) NOT NULL UNIQUE,
    created_at BIGINT NOT NULL,
    last_login BIGINT NULL,
    last_ip VARCHAR(64) NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash VARCHAR(128) PRIMARY KEY,
    account_id INT NOT NULL,
    created_at BIGINT NOT NULL,
    expires_at BIGINT NOT NULL,
    ip VARCHAR(64) NULL,
    INDEX sessions_account (account_id),
    CONSTRAINT fk_sessions_account FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS yandex_accounts (
    yandex_id VARCHAR(128) PRIMARY KEY,
    account_id INT NOT NULL UNIQUE,
    created_at BIGINT NOT NULL,
    CONSTRAINT fk_yandex_account FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS players (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(128) NOT NULL,
    is_bot TINYINT NOT NULL DEFAULT 0,
    civ VARCHAR(32) NULL,
    alliance_id VARCHAR(64) NULL,
    city_hall INT NULL,
    power BIGINT NULL,
    kill_points BIGINT NULL,
    x INT NULL,
    y INT NULL,
    last_seen BIGINT NULL,
    updated_at BIGINT NULL,
    data LONGTEXT NOT NULL,
    INDEX players_power (power)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS alliances (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(128) NULL,
    tag VARCHAR(32) NULL,
    leader_id VARCHAR(64) NULL,
    members INT NULL,
    updated_at BIGINT NULL,
    data LONGTEXT NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS map_objects (
    id VARCHAR(64) PRIMARY KEY,
    kind VARCHAR(32) NULL,
    x INT NULL,
    y INT NULL,
    lvl INT NULL,
    data LONGTEXT NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS marches (
    id VARCHAR(64) PRIMARY KEY,
    player_id VARCHAR(64) NULL,
    data LONGTEXT NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS rallies (
    id VARCHAR(64) PRIMARY KEY,
    data LONGTEXT NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS market_orders (
    id VARCHAR(64) PRIMARY KEY,
    player_id VARCHAR(64) NULL,
    is_bot TINYINT NOT NULL DEFAULT 0,
    side VARCHAR(16) NULL,
    res VARCHAR(32) NULL,
    price BIGINT NULL,
    amount BIGINT NULL,
    created BIGINT NULL,
    data LONGTEXT NOT NULL,
    INDEX market_orders_res (res, side, price)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS auction_lots (
    id VARCHAR(64) PRIMARY KEY,
    seller_id VARCHAR(64) NULL,
    is_bot TINYINT NOT NULL DEFAULT 0,
    kind VARCHAR(32) NULL,
    item VARCHAR(64) NULL,
    qty INT NULL,
    bid BIGINT NULL,
    bidder_id VARCHAR(64) NULL,
    ends_at BIGINT NULL,
    data LONGTEXT NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS chat (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    channel VARCHAR(32) NOT NULL,
    alliance_id VARCHAR(64) NULL,
    player_id VARCHAR(64) NULL,
    name VARCHAR(128) NULL,
    text TEXT NULL,
    t BIGINT NULL,
    INDEX chat_channel (channel, id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS admin_log (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    t BIGINT NOT NULL,
    ip VARCHAR(64) NULL,
    action VARCHAR(128) NOT NULL,
    target VARCHAR(255) NULL,
    details TEXT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
];

const DELETE_SQL = {
  players: 'DELETE FROM players WHERE id = ?',
  alliances: 'DELETE FROM alliances WHERE id = ?',
  map_objects: 'DELETE FROM map_objects WHERE id = ?',
  marches: 'DELETE FROM marches WHERE id = ?',
  rallies: 'DELETE FROM rallies WHERE id = ?',
  market_orders: 'DELETE FROM market_orders WHERE id = ?',
  auction_lots: 'DELETE FROM auction_lots WHERE id = ?'
};

class MySqlStore {
  constructor(config, poolOverride) {
    this.config = Object.assign({
      host: '127.0.0.1',
      port: 3306,
      user: '',
      password: '',
      database: '',
      ssl: undefined
    }, config || {});
    this.kind = 'mysql';
    this.target = this.config.host + ':' + this.config.port + '/' + this.config.database;
    this.pool = poolOverride || null;
    this.cache = new Map();
    this._meta = new Map();
    this._accountsById = new Map();
    this._accountsByName = new Map();
    this._accountsByPlayer = new Map();
    this._yandexById = new Map();
    this._yandexByAcc = new Map();
    this._sessions = new Map();
    this._adminLogs = [];
    this._nextAccId = 1;
    this._nextLogId = 1;
    this._initialRows = null;
    this._writeQueue = Promise.resolve();
    this._lastError = null;
  }

  _enqueue(label, fn) {
    this._writeQueue = this._writeQueue.then(fn).catch((err) => {
      this._lastError = err;
      console.error('[mysql] ошибка записи (' + label + '):', err && err.message ? err.message : err);
    });
    return this._writeQueue;
  }

  async init() {
    if (!this.pool) {
      const mysql = require('mysql2/promise');
      const poolOpts = {
        host: this.config.host,
        port: Number(this.config.port) || 3306,
        user: this.config.user,
        password: this.config.password,
        database: this.config.database,
        charset: 'utf8mb4',
        waitForConnections: true,
        connectionLimit: 3,
        queueLimit: 0,
        connectTimeout: 20000,
        enableKeepAlive: true,
        keepAliveInitialDelay: 15000
      };
      if (this.config.ssl) poolOpts.ssl = this.config.ssl;
      this.pool = mysql.createPool(poolOpts);
    }

    // Проверка соединения, создание отсутствующих таблиц и загрузка мира по одному уже открытому соединению
    const conn = await this.pool.getConnection();
    try {
      await conn.ping();
      let existingTables = new Set();
      try {
        const [tblRows] = typeof conn.query === 'function'
          ? await conn.query('SHOW TABLES')
          : await conn.execute('SHOW TABLES');
        if (Array.isArray(tblRows)) {
          for (const r of tblRows) {
            const val = r && typeof r === 'object' ? Object.values(r)[0] : null;
            if (val) existingTables.add(String(val).toLowerCase());
          }
        }
      } catch (e) { /* */ }
      for (const ddl of MYSQL_SCHEMA) {
        const m = ddl.match(/CREATE TABLE IF NOT EXISTS\s+`?([a-z0-9_]+)`?/i);
        if (m && existingTables.has(m[1].toLowerCase())) continue;
        await conn.execute(ddl);
      }
      await this._preload(conn);
    } finally {
      conn.release();
    }

    return this;
  }

  async _preload(existingConn) {
    this.cache.clear();
    this._meta.clear();
    this._accountsById.clear();
    this._accountsByName.clear();
    this._accountsByPlayer.clear();
    this._yandexById.clear();
    this._yandexByAcc.clear();
    this._sessions.clear();
    this._adminLogs = [];

    const runner = existingConn || this.pool;
    const [metaRows] = await runner.execute('SELECT `key`, `value` FROM meta');
    const [accRows] = await runner.execute('SELECT * FROM accounts ORDER BY id ASC');
    let yaRows = [];
    try {
      const [rows] = await runner.execute('SELECT * FROM yandex_accounts');
      if (Array.isArray(rows)) yaRows = rows;
    } catch (e) { /* таблица может отсутствовать в моках */ }
    const [sesRows] = await runner.execute('SELECT * FROM sessions');
    const [logRows] = await runner.execute('SELECT * FROM admin_log ORDER BY id DESC LIMIT 500');
    const [players] = await runner.execute('SELECT data FROM players');
    const [alliances] = await runner.execute('SELECT data FROM alliances');
    const [objs] = await runner.execute('SELECT data FROM map_objects');
    const [marches] = await runner.execute('SELECT data FROM marches');
    const [rallies] = await runner.execute('SELECT data FROM rallies');
    const [orders] = await runner.execute('SELECT data FROM market_orders');
    const [lots] = await runner.execute('SELECT data FROM auction_lots');
    const [chat] = await runner.execute("SELECT * FROM (SELECT * FROM chat WHERE channel = 'world' ORDER BY id DESC LIMIT 100) AS sub ORDER BY id ASC");

    for (const r of metaRows) this._meta.set(String(r.key), String(r.value));

    let maxAccId = 0;
    for (const r of accRows) {
      const acc = {
        id: Number(r.id),
        name: String(r.name),
        name_key: String(r.name_key || String(r.name).toLowerCase()),
        pass_hash: String(r.pass_hash),
        salt: String(r.salt),
        player_id: String(r.player_id),
        created_at: Number(r.created_at),
        last_login: r.last_login != null ? Number(r.last_login) : null,
        last_ip: r.last_ip || null
      };
      if (acc.id > maxAccId) maxAccId = acc.id;
      this._indexAccount(acc);
    }
    this._nextAccId = maxAccId + 1;

    for (const r of yaRows) {
      if (!r || !r.yandex_id || r.account_id == null) continue;
      const yid = String(r.yandex_id);
      const aid = Number(r.account_id);
      this._yandexById.set(yid, aid);
      this._yandexByAcc.set(aid, yid);
    }

    for (const r of sesRows) {
      this._sessions.set(String(r.token_hash), {
        token_hash: String(r.token_hash),
        account_id: Number(r.account_id),
        created_at: Number(r.created_at),
        expires_at: Number(r.expires_at),
        ip: r.ip || null
      });
    }

    let maxLogId = 0;
    for (const r of logRows) {
      const entry = {
        id: Number(r.id),
        t: Number(r.t),
        ip: r.ip || null,
        action: String(r.action),
        target: r.target != null ? String(r.target) : null,
        details: r.details != null ? String(r.details) : null
      };
      if (entry.id > maxLogId) maxLogId = entry.id;
      this._adminLogs.push(entry);
    }
    this._nextLogId = maxLogId + 1;

    this._initialRows = { players, alliances, objs, marches, rallies, orders, lots, chat };
  }

  _indexAccount(acc) {
    this._accountsById.set(acc.id, acc);
    this._accountsByName.set(acc.name_key, acc);
    this._accountsByPlayer.set(acc.player_id, acc);
  }

  meta(key, value) {
    if (value === undefined) {
      return this._meta.has(key) ? this._meta.get(key) : null;
    }
    const str = String(value);
    this._meta.set(key, str);
    this._enqueue('meta:' + key, async () => {
      await this.pool.execute(
        'INSERT INTO meta (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)',
        [String(key), str]
      );
    });
  }

  hasWorld() {
    return this._meta.has('world');
  }

  loadWorld() {
    const metaJson = this.meta('world');
    if (!metaJson) return null;
    const w = safeJsonParse(metaJson, 'meta:world');
    if (!w || typeof w !== 'object') return null;
    this.cache.set('meta:world', metaJson);
    w.players = {}; w.alliances = {}; w.objs = {}; w.marches = {}; w.rallies = {};
    const rows = this._initialRows || { players: [], alliances: [], objs: [], marches: [], rallies: [], orders: [], lots: [], chat: [] };

    const fill = (list, target, table) => {
      for (const r of list) {
        const o = safeJsonParse(r.data, table);
        if (!o || !o.id) continue;
        target[o.id] = o;
        this.cache.set(table + ':' + o.id, r.data);
      }
    };
    fill(rows.players, w.players, 'players');
    fill(rows.alliances, w.alliances, 'alliances');
    fill(rows.objs, w.objs, 'map_objects');
    fill(rows.marches, w.marches, 'marches');
    fill(rows.rallies, w.rallies, 'rallies');

    const mm = this.meta('market');
    const parsedMarket = mm ? safeJsonParse(mm, 'meta:market') : null;
    if (parsedMarket && typeof parsedMarket === 'object') {
      w.market = parsedMarket;
      this.cache.set('meta:market', mm);
    } else {
      w.market = { seq: 1, price: {}, hist: {}, trades: [] };
      if (mm) {
        const cleanMarket = JSON.stringify(w.market);
        this.meta('market', cleanMarket);
        this.cache.set('meta:market', cleanMarket);
      }
    }
    w.market.orders = {}; w.market.lots = {};
    fill(rows.orders, w.market.orders, 'market_orders');
    fill(rows.lots, w.market.lots, 'auction_lots');

    w.chat = rows.chat.map((r) => ({
      t: Number(r.t),
      pid: r.player_id,
      name: r.name,
      text: r.text,
      tag: '',
      civ: w.players[r.player_id] ? w.players[r.player_id].civ : 'rome'
    }));
    return w;
  }

  saveWorld(w, now) {
    now = now || Date.now();
    const seen = new Set();
    const ops = [];
    let written = 0;

    const put = (table, id, json, sql, params) => {
      const key = table + ':' + id;
      seen.add(key);
      if (this.cache.get(key) === json) return;
      ops.push([sql, params]);
      this.cache.set(key, json);
      written++;
    };

    const worldMeta = JSON.stringify({
      v: w.v, seed: w.seed, size: w.size, mode: w.mode, created: w.created,
      nextId: w.nextId, lastSpawn: w.lastSpawn, lastBotThink: w.lastBotThink, cfg: w.cfg || null
    });
    if (this.cache.get('meta:world') !== worldMeta) {
      this._meta.set('world', worldMeta);
      this.cache.set('meta:world', worldMeta);
      ops.push([
        'INSERT INTO meta (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)',
        ['world', worldMeta]
      ]);
      written++;
    }

    for (const id in w.players) {
      const p = w.players[id];
      const json = JSON.stringify(p);
      put(
        'players', id, json,
        `INSERT INTO players (id, name, is_bot, civ, alliance_id, city_hall, power, kill_points, x, y, last_seen, updated_at, data)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), is_bot = VALUES(is_bot), civ = VALUES(civ), alliance_id = VALUES(alliance_id),
         city_hall = VALUES(city_hall), power = VALUES(power), kill_points = VALUES(kill_points), x = VALUES(x), y = VALUES(y),
         last_seen = VALUES(last_seen), updated_at = VALUES(updated_at), data = VALUES(data)`,
        [
          id, p.name, p.bot ? 1 : 0, p.civ || null, p.alliance || null,
          p.b && p.b.cityhall ? p.b.cityhall.l : 1,
          Math.round(p.power || 0),
          Math.round((p.stats && p.stats.killPts) || 0),
          p.x || 0, p.y || 0, p.lastSeen || null, now, json
        ]
      );
    }

    for (const id in w.alliances) {
      const a = w.alliances[id];
      const json = JSON.stringify(a);
      put(
        'alliances', id, json,
        `INSERT INTO alliances (id, name, tag, leader_id, members, updated_at, data)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), tag = VALUES(tag), leader_id = VALUES(leader_id),
         members = VALUES(members), updated_at = VALUES(updated_at), data = VALUES(data)`,
        [id, a.name || null, a.tag || null, a.leader || null, a.members ? a.members.length : 0, now, json]
      );
    }

    for (const id in w.objs) {
      const o = w.objs[id];
      const json = JSON.stringify(o);
      put(
        'map_objects', id, json,
        `INSERT INTO map_objects (id, kind, x, y, lvl, data)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE kind = VALUES(kind), x = VALUES(x), y = VALUES(y), lvl = VALUES(lvl), data = VALUES(data)`,
        [id, o.k || null, o.x || 0, o.y || 0, o.lvl || 0, json]
      );
    }

    for (const id in w.marches) {
      const m = w.marches[id];
      const json = JSON.stringify(m);
      put(
        'marches', id, json,
        `INSERT INTO marches (id, player_id, data)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE player_id = VALUES(player_id), data = VALUES(data)`,
        [id, m.pid || null, json]
      );
    }

    for (const id in (w.rallies || {})) {
      const json = JSON.stringify(w.rallies[id]);
      put(
        'rallies', id, json,
        `INSERT INTO rallies (id, data) VALUES (?, ?) ON DUPLICATE KEY UPDATE data = VALUES(data)`,
        [id, json]
      );
    }

    const mk = w.market;
    if (mk) {
      const mj = JSON.stringify({ seq: mk.seq, price: mk.price, hist: mk.hist, trades: mk.trades, sold: mk.sold || [], nextTick: 0 });
      if (this.cache.get('meta:market') !== mj) {
        this._meta.set('market', mj);
        this.cache.set('meta:market', mj);
        ops.push([
          'INSERT INTO meta (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)',
          ['market', mj]
        ]);
        written++;
      }
      for (const id in mk.orders) {
        const o = mk.orders[id];
        const json = JSON.stringify(o);
        put(
          'market_orders', id, json,
          `INSERT INTO market_orders (id, player_id, is_bot, side, res, price, amount, created, data)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE amount = VALUES(amount), data = VALUES(data)`,
          [id, o.pid || null, o.bot ? 1 : 0, o.side || null, o.res || null, o.price || 0, o.amt || 0, o.t || 0, json]
        );
      }
      for (const id in mk.lots) {
        const l = mk.lots[id];
        const json = JSON.stringify(l);
        put(
          'auction_lots', id, json,
          `INSERT INTO auction_lots (id, seller_id, is_bot, kind, item, qty, bid, bidder_id, ends_at, data)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE bid = VALUES(bid), bidder_id = VALUES(bidder_id), ends_at = VALUES(ends_at), data = VALUES(data)`,
          [id, l.pid || null, l.bot ? 1 : 0, l.kind || null, l.item || null, l.n || 0, l.bid || 0, l.bidder || null, l.end || 0, json]
        );
      }
    }

    for (const key of Array.from(this.cache.keys())) {
      if (seen.has(key) || key.indexOf('meta:') === 0) continue;
      const i = key.indexOf(':');
      const table = key.slice(0, i), id = key.slice(i + 1);
      if (DELETE_SQL[table]) {
        ops.push([DELETE_SQL[table], [id]]);
        this.cache.delete(key);
        written++;
      }
    }

    if (ops.length > 0) {
      this._enqueue('saveWorld(' + ops.length + ')', async () => {
        const conn = await this.pool.getConnection();
        try {
          await conn.beginTransaction();
          for (const op of ops) {
            await conn.execute(op[0], op[1]);
          }
          await conn.commit();
        } catch (err) {
          try { await conn.rollback(); } catch (e2) { /* */ }
          throw err;
        } finally {
          conn.release();
        }
      });
    }

    return written;
  }

  /* ---------------- аккаунты и сессии ---------------- */
  accountByName(name) {
    return this._accountsByName.get(String(name || '').trim().toLowerCase()) || null;
  }
  accountById(id) {
    return this._accountsById.get(Number(id)) || null;
  }
  accountByPlayer(pid) {
    return this._accountsByPlayer.get(String(pid)) || null;
  }
  accountByYandexId(yandexId) {
    const aid = this._yandexById.get(String(yandexId || '').trim());
    return aid != null ? (this._accountsById.get(aid) || null) : null;
  }
  isYandexAccount(accId) {
    return this._yandexByAcc.has(Number(accId));
  }
  linkYandexAccount(yandexId, accId, now) {
    const yid = String(yandexId || '').trim();
    const aid = Number(accId);
    const ts = Number(now) || Date.now();
    this._yandexById.set(yid, aid);
    this._yandexByAcc.set(aid, yid);
    this._enqueue('linkYandexAccount:' + aid, async () => {
      await this.pool.execute(
        'INSERT INTO yandex_accounts (yandex_id, account_id, created_at) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE account_id = VALUES(account_id)',
        [yid, aid, ts]
      );
    });
  }
  createAccount(name, hash, salt, pid, now, ip) {
    const cleanName = String(name);
    const nameKey = cleanName.toLowerCase();
    if (this._accountsByName.has(nameKey)) {
      throw new Error('UNIQUE constraint failed: accounts.name_key');
    }
    const id = this._nextAccId++;
    const acc = {
      id: id,
      name: cleanName,
      name_key: nameKey,
      pass_hash: String(hash),
      salt: String(salt),
      player_id: String(pid),
      created_at: Number(now) || Date.now(),
      last_login: Number(now) || Date.now(),
      last_ip: ip || null
    };
    this._indexAccount(acc);
    this._enqueue('createAccount:' + id, async () => {
      await this.pool.execute(
        'INSERT INTO accounts (id, name, name_key, pass_hash, salt, player_id, created_at, last_login, last_ip) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [acc.id, acc.name, acc.name_key, acc.pass_hash, acc.salt, acc.player_id, acc.created_at, acc.last_login, acc.last_ip]
      );
    });
    return id;
  }
  touchLogin(id, now, ip) {
    const acc = this._accountsById.get(Number(id));
    if (acc) {
      acc.last_login = Number(now);
      acc.last_ip = ip || null;
    }
    this._enqueue('touchLogin:' + id, async () => {
      await this.pool.execute('UPDATE accounts SET last_login = ?, last_ip = ? WHERE id = ?', [Number(now), ip || null, Number(id)]);
    });
  }
  renameAccount(pid, name) {
    const cleanName = String(name);
    const newKey = cleanName.toLowerCase();
    const acc = this._accountsByPlayer.get(String(pid));
    if (!acc) return;
    const conflict = this._accountsByName.get(newKey);
    if (conflict && conflict.id !== acc.id) {
      throw new Error('UNIQUE constraint failed: accounts.name_key');
    }
    this._accountsByName.delete(acc.name_key);
    acc.name = cleanName;
    acc.name_key = newKey;
    this._accountsByName.set(newKey, acc);
    this._enqueue('renameAccount:' + pid, async () => {
      await this.pool.execute('UPDATE accounts SET name = ?, name_key = ? WHERE player_id = ?', [cleanName, newKey, String(pid)]);
    });
  }
  setPassword(id, hash, salt) {
    const numId = Number(id);
    const acc = this._accountsById.get(numId);
    if (acc) {
      acc.pass_hash = String(hash);
      acc.salt = String(salt);
    }
    for (const [tok, s] of Array.from(this._sessions.entries())) {
      if (s.account_id === numId) this._sessions.delete(tok);
    }
    this._enqueue('setPassword:' + numId, async () => {
      await this.pool.execute('UPDATE accounts SET pass_hash = ?, salt = ? WHERE id = ?', [String(hash), String(salt), numId]);
      await this.pool.execute('DELETE FROM sessions WHERE account_id = ?', [numId]);
    });
  }
  accountCount() {
    return this._accountsById.size;
  }
  addSession(tokenHash, accId, now, ttl, ip) {
    const ses = {
      token_hash: String(tokenHash),
      account_id: Number(accId),
      created_at: Number(now),
      expires_at: Number(now) + Number(ttl),
      ip: ip || null
    };
    this._sessions.set(ses.token_hash, ses);
    this._enqueue('addSession', async () => {
      await this.pool.execute(
        'INSERT INTO sessions (token_hash, account_id, created_at, expires_at, ip) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE expires_at = VALUES(expires_at), ip = VALUES(ip)',
        [ses.token_hash, ses.account_id, ses.created_at, ses.expires_at, ses.ip]
      );
    });
  }
  session(tokenHash) {
    return this._sessions.get(String(tokenHash)) || null;
  }
  touchSession(tokenHash, exp) {
    const s = this._sessions.get(String(tokenHash));
    if (s) s.expires_at = Number(exp);
    this._enqueue('touchSession', async () => {
      await this.pool.execute('UPDATE sessions SET expires_at = ? WHERE token_hash = ?', [Number(exp), String(tokenHash)]);
    });
  }
  dropSession(tokenHash) {
    this._sessions.delete(String(tokenHash));
    this._enqueue('dropSession', async () => {
      await this.pool.execute('DELETE FROM sessions WHERE token_hash = ?', [String(tokenHash)]);
    });
  }
  purgeSessions(now) {
    const cutoff = Number(now);
    for (const [tok, s] of Array.from(this._sessions.entries())) {
      if (s.expires_at < cutoff) this._sessions.delete(tok);
    }
    this._enqueue('purgeSessions', async () => {
      await this.pool.execute('DELETE FROM sessions WHERE expires_at < ?', [cutoff]);
    });
  }
  dropSessionsOf(accId) {
    const numId = Number(accId);
    for (const [tok, s] of Array.from(this._sessions.entries())) {
      if (s.account_id === numId) this._sessions.delete(tok);
    }
    this._enqueue('dropSessionsOf:' + numId, async () => {
      await this.pool.execute('DELETE FROM sessions WHERE account_id = ?', [numId]);
    });
  }
  allAccounts() {
    return Array.from(this._accountsById.values()).map((a) => ({
      id: a.id, name: a.name, player_id: a.player_id, created_at: a.created_at, last_login: a.last_login
    }));
  }
  deleteAccountOf(pid) {
    const acc = this._accountsByPlayer.get(String(pid));
    if (acc) {
      this._accountsById.delete(acc.id);
      this._accountsByName.delete(acc.name_key);
      this._accountsByPlayer.delete(acc.player_id);
      const yid = this._yandexByAcc.get(acc.id);
      if (yid) {
        this._yandexByAcc.delete(acc.id);
        this._yandexById.delete(yid);
      }
      for (const [tok, s] of Array.from(this._sessions.entries())) {
        if (s.account_id === acc.id) this._sessions.delete(tok);
      }
    }
    this._enqueue('deleteAccountOf:' + pid, async () => {
      await this.pool.execute('DELETE FROM accounts WHERE player_id = ?', [String(pid)]);
    });
  }

  /* ---------------- журнал админки ---------------- */
  adminLog(ip, action, target, details) {
    const entry = {
      id: this._nextLogId++,
      t: Date.now(),
      ip: ip || null,
      action: String(action),
      target: target == null ? null : String(target),
      details: details == null ? null : JSON.stringify(details).slice(0, 2000)
    };
    this._adminLogs.unshift(entry);
    if (this._adminLogs.length > 500) this._adminLogs.length = 500;
    this._enqueue('adminLog', async () => {
      await this.pool.execute(
        'INSERT INTO admin_log (t, ip, action, target, details) VALUES (?, ?, ?, ?, ?)',
        [entry.t, entry.ip, entry.action, entry.target, entry.details]
      );
    });
  }
  adminLogList(n) {
    const lim = Math.max(1, Math.min(500, n || 100));
    return this._adminLogs.slice(0, lim);
  }

  /* ---------------- чат ---------------- */
  logChat(channel, allianceId, msg) {
    const row = [
      String(channel),
      allianceId || null,
      msg.pid || null,
      msg.name || '',
      String(msg.text || ''),
      msg.t || Date.now()
    ];
    this._enqueue('logChat', async () => {
      await this.pool.execute(
        'INSERT INTO chat (channel, alliance_id, player_id, name, text, t) VALUES (?, ?, ?, ?, ?, ?)',
        row
      );
    });
  }

  async _clearAllTables() {
    this._enqueue('clearAllTables', async () => {
      const conn = await this.pool.getConnection();
      try {
        await conn.beginTransaction();
        const tables = [
          'sessions', 'accounts', 'players', 'alliances',
          'map_objects', 'marches', 'rallies', 'market_orders',
          'auction_lots', 'chat', 'admin_log', 'meta'
        ];
        for (const t of tables) {
          await conn.execute('DELETE FROM ' + t);
        }
        await conn.commit();
      } catch (err) {
        try { await conn.rollback(); } catch (e2) { /* */ }
        throw err;
      } finally {
        conn.release();
      }
    });
    await this.flush();
    this.cache.clear();
    this._meta.clear();
    this._accountsById.clear();
    this._accountsByName.clear();
    this._accountsByPlayer.clear();
    this._sessions.clear();
    this._adminLogs = [];
    this._nextAccId = 1;
    this._nextLogId = 1;
    this._initialRows = null;
  }

  async importFromSqlite(sqliteStore, opts) {
    opts = opts || {};
    const srcWorld = sqliteStore.loadWorld();
    if (!srcWorld) return { imported: false, mode: opts.replace ? 'replace' : 'merge', players: 0, bots: 0, accounts: 0, alliances: 0, skipped: 0 };

    const srcAccounts = sqliteStore.db.prepare('SELECT * FROM accounts ORDER BY id ASC').all();
    const doReplace = !!opts.replace || !this.hasWorld();

    if (doReplace) {
      if (this.hasWorld() || this.accountCount() > 0) {
        await this._clearAllTables();
      }
      this.saveWorld(srcWorld);
      let accImported = 0;
      for (const a of srcAccounts) {
        if (this.accountByName(a.name) || this.accountByPlayer(a.player_id)) continue;
        this.createAccount(a.name, a.pass_hash, a.salt, a.player_id, a.created_at || Date.now(), a.last_ip || null);
        accImported++;
      }
      const chats = sqliteStore.db.prepare("SELECT * FROM chat WHERE channel = 'world' ORDER BY id ASC").all();
      for (const c of chats) {
        this.logChat(c.channel, c.alliance_id, { pid: c.player_id, name: c.name, text: c.text, t: c.t });
      }
      await this.flush();
      const allPlayers = Object.values(srcWorld.players || {});
      const humanCount = allPlayers.filter((p) => !p.bot).length;
      const botCount = allPlayers.length - humanCount;
      return {
        imported: true,
        mode: 'replace',
        players: allPlayers.length,
        humans: humanCount,
        bots: botCount,
        accounts: accImported,
        alliances: Object.keys(srcWorld.alliances || {}).length,
        skipped: 0
      };
    }

    // Безопасное слияние старых игроков из SQLite в уже существующий мир MariaDB
    const targetWorld = this.loadWorld();
    if (!targetWorld.nextId) targetWorld.nextId = 1;
    const size = Number(targetWorld.size) || 120;
    const occupied = new Set();
    for (const p of Object.values(targetWorld.players || {})) occupied.add(p.x + ',' + p.y);
    for (const o of Object.values(targetWorld.objs || {})) occupied.add(o.x + ',' + o.y);

    const existingNames = new Set();
    for (const p of Object.values(targetWorld.players || {})) {
      if (!p.bot && p.name) existingNames.add(String(p.name).trim().toLowerCase());
    }

    const findFreeSpot = (prefX, prefY) => {
      const clamp = (v) => Math.max(4, Math.min(size - 5, Math.round(Number(v) || Math.floor(size / 2))));
      const bx = clamp(prefX), by = clamp(prefY);
      if (!occupied.has(bx + ',' + by)) return { x: bx, y: by };
      for (let r = 1; r < size; r++) {
        for (let dx = -r; dx <= r; dx++) {
          for (const dy of [-r, r]) {
            const nx = bx + dx, ny = by + dy;
            if (nx >= 4 && nx <= size - 5 && ny >= 4 && ny <= size - 5 && !occupied.has(nx + ',' + ny)) return { x: nx, y: ny };
          }
        }
        for (let dy = -r + 1; dy <= r - 1; dy++) {
          for (const dx of [-r, r]) {
            const nx = bx + dx, ny = by + dy;
            if (nx >= 4 && nx <= size - 5 && ny >= 4 && ny <= size - 5 && !occupied.has(nx + ',' + ny)) return { x: nx, y: ny };
          }
        }
      }
      return { x: bx, y: by };
    };

    const allocPlayerId = (wantedId) => {
      if (wantedId && !targetWorld.players[wantedId] && !this.accountByPlayer(wantedId)) return wantedId;
      let candidate = 'p' + targetWorld.nextId++;
      while (targetWorld.players[candidate] || this.accountByPlayer(candidate)) {
        candidate = 'p' + targetWorld.nextId++;
      }
      return candidate;
    };

    const accByPlayer = new Map();
    for (const a of srcAccounts) accByPlayer.set(String(a.player_id), a);

    const idMap = new Map();
    let importedHumans = 0;
    let importedAccounts = 0;
    let importedAlliances = 0;
    let skipped = 0;

    const srcHumans = Object.values(srcWorld.players || {}).filter((p) => !p.bot);
    for (const p of srcHumans) {
      const acc = accByPlayer.get(String(p.id)) || null;
      const nameKey = String((acc ? acc.name : p.name) || '').trim().toLowerCase();
      if (!nameKey || existingNames.has(nameKey) || (acc && this.accountByName(acc.name))) {
        skipped++;
        continue;
      }

      const cloned = JSON.parse(JSON.stringify(p));
      const newId = allocPlayerId(String(p.id));
      idMap.set(String(p.id), newId);
      cloned.id = newId;

      const spot = findFreeSpot(cloned.x, cloned.y);
      cloned.x = spot.x;
      cloned.y = spot.y;
      occupied.add(spot.x + ',' + spot.y);

      // Сбрасываем ссылку на старый альянс до шага переноса альянсов
      cloned._srcAlliance = cloned.alliance || null;
      cloned.alliance = null;

      targetWorld.players[newId] = cloned;
      existingNames.add(nameKey);
      importedHumans++;

      if (acc) {
        this.createAccount(acc.name, acc.pass_hash, acc.salt, newId, acc.created_at || Date.now(), acc.last_ip || null);
        importedAccounts++;
      }
    }

    // Переносим альянсы перенесённых игроков
    const allianceMap = new Map();
    for (const oldAid in (srcWorld.alliances || {})) {
      const srcA = srcWorld.alliances[oldAid];
      const mappedMembers = (srcA.members || []).map((m) => idMap.get(String(m))).filter(Boolean);
      if (!mappedMembers.length) continue;

      const tagKey = String(srcA.tag || '').trim().toLowerCase();
      const existingA = Object.values(targetWorld.alliances || {}).find(
        (a) => tagKey && String(a.tag || '').trim().toLowerCase() === tagKey
      );
      if (existingA) {
        existingA.members = Array.from(new Set((existingA.members || []).concat(mappedMembers)));
        allianceMap.set(oldAid, existingA.id);
      } else {
        let newAid = oldAid;
        if (!newAid || targetWorld.alliances[newAid]) {
          newAid = 'a' + targetWorld.nextId++;
          while (targetWorld.alliances[newAid]) newAid = 'a' + targetWorld.nextId++;
        }
        const clonedA = JSON.parse(JSON.stringify(srcA));
        clonedA.id = newAid;
        clonedA.members = mappedMembers;
        clonedA.leader = idMap.get(String(srcA.leader)) || mappedMembers[0];
        targetWorld.alliances[newAid] = clonedA;
        allianceMap.set(oldAid, newAid);
        importedAlliances++;
      }
    }

    for (const newId of idMap.values()) {
      const pl = targetWorld.players[newId];
      if (!pl) continue;
      if (pl._srcAlliance && allianceMap.has(pl._srcAlliance)) {
        pl.alliance = allianceMap.get(pl._srcAlliance);
      }
      delete pl._srcAlliance;
    }

    if (importedHumans > 0 || importedAccounts > 0) {
      this.saveWorld(targetWorld);
      await this.flush();
    }

    return {
      imported: importedHumans > 0 || importedAccounts > 0,
      mode: 'merge',
      players: importedHumans,
      humans: importedHumans,
      bots: 0,
      accounts: importedAccounts,
      alliances: importedAlliances,
      skipped: skipped
    };
  }

  async ping() {
    if (!this.pool) return { ok: false, latencyMs: null, code: 'NO_POOL', error: 'соединение не инициализировано' };
    const started = Date.now();
    try {
      const conn = await this.pool.getConnection();
      try {
        await conn.ping();
      } finally {
        conn.release();
      }
      return { ok: true, latencyMs: Date.now() - started, code: null, error: null };
    } catch (err) {
      return { ok: false, latencyMs: Date.now() - started, code: err && err.code ? err.code : 'ERR', error: formatProbeError(err) };
    }
  }

  async flush() {
    await this._writeQueue;
  }

  async close() {
    await this.flush();
    if (this.pool) {
      try { await this.pool.end(); } catch (e) { /* */ }
    }
  }
}

module.exports = {
  MySqlStore: MySqlStore,
  getMySqlConfig: getMySqlConfig,
  probeTcpPort: probeTcpPort,
  formatProbeError: formatProbeError,
  DEFAULT_MYSQL_HOST: DEFAULT_MYSQL_HOST,
  DEFAULT_MYSQL_PORT: DEFAULT_MYSQL_PORT,
  MYSQL_SCHEMA: MYSQL_SCHEMA
};
