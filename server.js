/*
 * Королевства — сервер мультиплеера.
 * Без внешних зависимостей: HTTP + собственный WebSocket (RFC 6455) + база SQLite (встроенный node:sqlite).
 * Все правители — люди и ИИ — хранятся в файле save/kingdoms.db.
 *
 * Запуск:  node server.js        (порт 8080; PORT=3000 node server.js — другой порт; BOTS=20 — число ИИ в новом мире)
 *
 * Переменные окружения (можно задать в файле .env рядом с server.js):
 *   PORT=8080               порт
 *   HOST=127.0.0.1          слушать только локальный адрес (когда впереди nginx)
 *   ADMIN_PASSWORD=...      пароль админки /admin (по умолчанию slashlab)
 *   TRUST_PROXY=1           сервер стоит за nginx: брать IP игрока из X-Forwarded-For
 *   TLS_CERT=/путь/fullchain.pem  TLS_KEY=/путь/privkey.pem   — HTTPS/WSS без nginx
 *   BOTS=16  DB=save/kingdoms.db  OPEN_BROWSER=1
 */
'use strict';
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// .env: строки вида КЛЮЧ=значение (не перезаписывают уже заданные переменные)
try {
  const envFile = path.join(__dirname, '.env');
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
} catch (e) { /* */ }

const Data = require('./public/js/shared/data.js');
const createAdmin = require('./admin.js');
const Engine = require('./public/js/shared/engine.js');
const YandexAuth = require('./public/js/shared/yandex-auth.js');
const { MySqlStore, getMySqlConfig, formatProbeError } = require('./db-mysql.js');
const { buildAssetBundle } = require('./lib/assets.js');

const PORT = Number(process.env.PORT) || 3000;
const BOTS = process.env.BOTS !== undefined ? Number(process.env.BOTS) : 16;
const SAVE_DIR = path.join(__dirname, 'save');
const DB_FILE = process.env.DB || path.join(SAVE_DIR, 'kingdoms.db');
const LEGACY_JSON = path.join(SAVE_DIR, 'world.json');
const PUBLIC = path.join(__dirname, 'public');
const assets = buildAssetBundle(PUBLIC);
const SESSION_TTL = 30 * 86400000;
const SAVE_EVERY = 10000;
const TRUST_PROXY = process.env.TRUST_PROXY === '1' || process.env.TRUST_PROXY === 'true';
const STARTED = Date.now();
// IP клиента: заголовку X-Forwarded-For верим только за своим прокси (nginx), иначе его легко подделать
function clientIp(req, socket) {
  const raw = (socket || req.socket || {}).remoteAddress || '';
  if (TRUST_PROXY && req.headers['x-forwarded-for']) return String(req.headers['x-forwarded-for']).split(',')[0].trim();
  return String(raw).replace(/^::ffff:/, '');
}

/* ------------------------------------------------------------------ */
/*  База данных MariaDB/MySQL и мир                                    */
/* ------------------------------------------------------------------ */
let store = null;
let dbLabel = 'mariadb';
let world = null;
let mysqlCfg = getMySqlConfig(process.env);

async function initDatabaseAndWorld() {
  mysqlCfg = getMySqlConfig(process.env);
  if (!mysqlCfg.configured) {
    throw new Error(
      'Не заданы параметры подключения к MariaDB (' + mysqlCfg.missing.join(', ') +
      '). Укажите MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD и MYSQL_DATABASE в .env или Secrets.'
    );
  }
  try {
    const myStore = new MySqlStore(mysqlCfg);
    await myStore.init();
    store = myStore;
    dbLabel = 'mariadb://' + myStore.target;
    console.log('[бд] подключено к ' + dbLabel);
  } catch (e) {
    throw new Error('Не удалось подключиться к MariaDB (' + mysqlCfg.host + ':' + mysqlCfg.port + '): ' + formatProbeError(e));
  }

  world = store.loadWorld();
  if (!world && mysqlCfg.migrateFromSqlite && fs.existsSync(DB_FILE)) {
    console.log('[бд] одноразовый перенос мира из SQLite (' + DB_FILE + ') в MariaDB...');
    const { Store } = require('./db.js');
    const sqliteStore = new Store(DB_FILE);
    try {
      const info = await store.importFromSqlite(sqliteStore, { replace: true });
      if (info.imported) {
        await store._preload();
        world = store.loadWorld();
        console.log('[бд] перенос завершён: правителей ' + info.players + ', учётных записей ' + info.accounts);
      }
    } finally {
      sqliteStore.close();
    }
  }

  if (world) {
    Engine.migrate(world);
    if (world.cfg) world.cfg = Engine.normCfg(world.cfg);
    console.log('[мир] загружен из MariaDB: правителей ' + Object.keys(world.players).length + ', учётных записей ' + store.accountCount());
  } else if (fs.existsSync(LEGACY_JSON)) {
    // перенос старого сохранения world.json в MariaDB
    world = JSON.parse(fs.readFileSync(LEGACY_JSON, 'utf8'));
    const accounts = world.accounts || {};
    delete world.accounts;
    Engine.migrate(world);
    store.saveWorld(world);
    let n = 0;
    for (const k in accounts) {
      const a = accounts[k];
      if (!world.players[a.pid] || store.accountByName(a.name)) continue;
      store.createAccount(a.name, a.hash, a.salt, a.pid, Date.now(), null);
      n++;
    }
    fs.renameSync(LEGACY_JSON, LEGACY_JSON + '.imported');
    console.log('[мир] перенесён из world.json в MariaDB: правителей ' + Object.keys(world.players).length + ', учётных записей ' + n);
  } else {
    world = Engine.createWorld({ seed: Math.floor(Math.random() * 1e9), mode: 'online', bots: BOTS, now: Date.now() });
    store.saveWorld(world);
    console.log('[мир] создан новый мир в MariaDB, seed=' + world.seed + ', ИИ-правителей: ' + BOTS);
  }
  // кто сейчас в сети (не сохраняется в базу)
  Object.defineProperty(world, '_online', { value: new Set(), writable: true, enumerable: false });
}

let lastSave = Date.now();
function saveWorld() {
  if (!store || !world) return;
  try {
    const t = Date.now();
    const n = store.saveWorld(world);
    lastSave = Date.now();
    if (n > 200) console.log('[бд] сохранено записей в MariaDB: ' + n + ' за ' + (Date.now() - t) + ' мс');
  } catch (e) {
    console.error('[бд] ошибка сохранения в MariaDB', e);
  }
}
function saveIfDirty(now) {
  const reasons = Engine.consumeDirty ? Engine.consumeDirty(world) : null;
  if (!reasons || !reasons.length) return false;
  lastSave = now || Date.now();
  saveWorld();
  return true;
}

/* ------------------------------------------------------------------ */
/*  Учётные записи                                                     */
/* ------------------------------------------------------------------ */
function hashPass(pass, salt) { return crypto.scryptSync(String(pass), salt, 32).toString('hex'); }
function newToken() { return crypto.randomBytes(32).toString('hex'); }
function tokenHash(t) { return crypto.createHash('sha256').update(String(t)).digest('hex'); }
function issueToken(accId, ip) {
  const token = newToken();
  store.addSession(tokenHash(token), accId, Date.now(), SESSION_TTL, ip);
  return token;
}

// защита от подбора пароля: не более 8 неудачных попыток за 10 минут с одного адреса
const fails = new Map();
function tooMany(ip) {
  const f = fails.get(ip);
  if (!f) return false;
  if (Date.now() - f.t > 600000) { fails.delete(ip); return false; }
  return f.n >= 8;
}
function failed(ip) {
  const f = fails.get(ip) || { n: 0, t: Date.now() };
  f.n++; fails.set(ip, f);
}

function validName(name) {
  name = String(name || '').trim().replace(/\s+/g, ' ');
  if (name.length < 3 || name.length > 16) return { error: 'Имя должно быть от 3 до 16 символов' };
  if (!/^[\p{L}\p{N}_\- ]+$/u.test(name)) return { error: 'В имени можно использовать буквы, цифры, пробел, _ и -' };
  return { name: name };
}
function register(name, pass, civ, ip) {
  if (!Engine.gcfg(world).game.register) return { error: 'Регистрация новых правителей временно закрыта' };
  const v = validName(name);
  if (v.error) return v;
  name = v.name;
  if (String(pass || '').length < 6) return { error: 'Пароль должен быть не короче 6 символов' };
  if (store.accountByName(name)) return { error: 'Такое имя уже занято' };
  for (const p of Object.values(world.players)) if (p.name.toLowerCase() === name.toLowerCase()) return { error: 'Такое имя уже занято' };
  if (!Data.CIVS[civ]) civ = 'rome';
  const salt = crypto.randomBytes(16).toString('hex');
  const now = Date.now();
  const pid = Engine.createPlayer(world, { name: name, civ: civ, now: now });
  let accId;
  try {
    accId = store.createAccount(name, hashPass(pass, salt), salt, pid, now, ip);
  } catch (e) {
    delete world.players[pid];
    return { error: 'Такое имя уже занято' };
  }
  saveWorld();
  console.log('[вход] зарегистрирован ' + name + ' (' + pid + ')');
  return { pid: pid, token: issueToken(accId, ip), name: name };
}
function login(name, pass, ip) {
  if (tooMany(ip)) return { error: 'Слишком много неудачных попыток. Подождите 10 минут.' };
  const acc = store.accountByName(String(name || '').trim());
  if (!acc || (store.isYandexAccount && store.isYandexAccount(acc.id))) { failed(ip); return { error: 'Неверное имя или пароль' }; }
  const h = hashPass(pass, acc.salt);
  if (!crypto.timingSafeEqual(Buffer.from(h, 'hex'), Buffer.from(acc.pass_hash, 'hex'))) { failed(ip); return { error: 'Неверное имя или пароль' }; }
  fails.delete(ip);
  store.touchLogin(acc.id, Date.now(), ip);
  return { pid: acc.player_id, token: issueToken(acc.id, ip), name: acc.name, acc: acc.id };
}
// ограничение создания новых аккаунтов Яндекс Игр с одного IP (не более 12 в час)
const yandexCreates = new Map();
function tooManyYandexCreates(ip) {
  const now = Date.now();
  const list = (yandexCreates.get(ip) || []).filter((t) => now - t < 3600000);
  if (!list.length) yandexCreates.delete(ip);
  else yandexCreates.set(ip, list);
  return list.length >= 12;
}
function recordYandexCreate(ip) {
  const now = Date.now();
  const list = (yandexCreates.get(ip) || []).filter((t) => now - t < 3600000);
  list.push(now);
  yandexCreates.set(ip, list);
}
function loginYandex(yandexId, displayName, civ, ip, lang) {
  const v = YandexAuth.validateYandexId(yandexId);
  if (v.error) return { error: v.error };
  const existing = store.accountByYandexId ? store.accountByYandexId(v.id) : null;
  if (existing && world.players[existing.player_id]) {
    store.touchLogin(existing.id, Date.now(), ip);
    return { pid: existing.player_id, token: issueToken(existing.id, ip), name: existing.name, acc: existing.id, yandex: true };
  }
  if (!Engine.gcfg(world).game.register) return { error: 'Регистрация новых правителей временно закрыта' };
  if (tooManyYandexCreates(ip)) return { error: 'Слишком много новых профилей с одного адреса. Попробуйте позже.' };

  const isTaken = (candidate) => {
    const low = String(candidate || '').trim().toLowerCase();
    if (!low) return true;
    if (store.accountByName(low)) return true;
    for (const p of Object.values(world.players)) {
      if (String(p.name || '').toLowerCase() === low) return true;
    }
    return false;
  };
  const seedBuf = crypto.createHash('sha256').update(v.id).digest();
  const seedNum = seedBuf.readUInt16BE(0);
  const resolvedLang = YandexAuth.resolveLanguage(lang, null, 'ru');
  const name = YandexAuth.pickUniqueRulerName(displayName, resolvedLang, isTaken, seedNum);
  const chosenCiv = Data.CIVS[civ] ? civ : 'rome';
  const salt = crypto.randomBytes(16).toString('hex');
  const randomSecret = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  const pid = Engine.createPlayer(world, { name: name, civ: chosenCiv, now: now });
  let accId;
  try {
    accId = store.createAccount(name, hashPass(randomSecret, salt), salt, pid, now, ip);
    if (store.linkYandexAccount) store.linkYandexAccount(v.id, accId, now);
  } catch (e) {
    delete world.players[pid];
    return { error: 'Не удалось создать профиль правителя. Попробуйте ещё раз.' };
  }
  recordYandexCreate(ip);
  saveWorld();
  console.log('[яндекс-вход] создан правитель ' + name + ' (' + pid + ')');
  return { pid: pid, token: issueToken(accId, ip), name: name, acc: accId, yandex: true, isNew: true };
}
function byToken(token, ip) {
  if (!token) return null;
  const th = tokenHash(token);
  const s = store.session(th);
  if (!s) return null;
  const now = Date.now();
  if (s.expires_at < now) { store.dropSession(th); return null; }
  const acc = store.accountById(s.account_id);
  if (!acc) return null;
  store.touchSession(th, now + SESSION_TTL);
  store.touchLogin(acc.id, now, ip);
  return { pid: acc.player_id, token: token, name: acc.name, acc: acc.id };
}

/* ------------------------------------------------------------------ */
/*  WebSocket                                                          */
/* ------------------------------------------------------------------ */
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_MSG = 1024 * 1024;

class WSConn {
  constructor(socket) {
    this.socket = socket;
    this.buf = Buffer.alloc(0);
    this.frags = [];
    this.fragOp = 0;
    this.closed = false;
    this.alive = true;
    this.onmessage = null;
    this.onclose = null;
    socket.setNoDelay(true);
    socket.on('data', (d) => this._data(d));
    socket.on('close', () => this._closed());
    socket.on('error', () => this._closed());
  }
  _data(d) {
    this.buf = this.buf.length ? Buffer.concat([this.buf, d]) : d;
    for (;;) {
      if (this.buf.length < 2) return;
      const b0 = this.buf[0], b1 = this.buf[1];
      const fin = (b0 & 0x80) !== 0;
      const op = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f;
      let off = 2;
      if (len === 126) {
        if (this.buf.length < 4) return;
        len = this.buf.readUInt16BE(2); off = 4;
      } else if (len === 127) {
        if (this.buf.length < 10) return;
        len = this.buf.readUInt32BE(2) * 4294967296 + this.buf.readUInt32BE(6); off = 10;
      }
      if (len > MAX_MSG) { this.close(1009); return; }
      const maskAt = off;
      if (masked) off += 4;
      if (this.buf.length < off + len) return;
      let payload = Buffer.from(this.buf.subarray(off, off + len));
      if (masked) {
        const m0 = this.buf[maskAt], m1 = this.buf[maskAt + 1], m2 = this.buf[maskAt + 2], m3 = this.buf[maskAt + 3];
        const mk = [m0, m1, m2, m3];
        for (let i = 0; i < payload.length; i++) payload[i] ^= mk[i & 3];
      }
      this.buf = this.buf.subarray(off + len);
      this._frame(fin, op, payload);
      if (this.closed) return;
    }
  }
  _frame(fin, op, payload) {
    if (op === 0x8) { this.close(1000); return; }
    if (op === 0x9) { this._send(0xA, payload); return; }
    if (op === 0xA) { this.alive = true; return; }
    if (op === 0x1 || op === 0x2) { this.frags = [payload]; this.fragOp = op; }
    else if (op === 0x0) { this.frags.push(payload); }
    else return;
    if (fin) {
      const msg = Buffer.concat(this.frags);
      this.frags = [];
      if (this.fragOp === 0x1 && this.onmessage) {
        try { this.onmessage(msg.toString('utf8')); } catch (e) { console.error('[ws] ошибка обработки', e); }
      }
    }
  }
  _send(op, payload) {
    if (this.closed || this.socket.destroyed) return;
    const len = payload.length;
    let head;
    if (len < 126) { head = Buffer.from([0x80 | op, len]); }
    else if (len < 65536) { head = Buffer.alloc(4); head[0] = 0x80 | op; head[1] = 126; head.writeUInt16BE(len, 2); }
    else { head = Buffer.alloc(10); head[0] = 0x80 | op; head[1] = 127; head.writeUInt32BE(Math.floor(len / 4294967296), 2); head.writeUInt32BE(len >>> 0, 6); }
    this.socket.write(Buffer.concat([head, payload]));
  }
  send(obj) { this._send(0x1, Buffer.from(JSON.stringify(obj), 'utf8')); }
  ping() { this._send(0x9, Buffer.alloc(0)); }
  close(code) {
    if (this.closed) return;
    const b = Buffer.alloc(2); b.writeUInt16BE(code || 1000, 0);
    try { this._send(0x8, b); } catch (e) { /* ignore */ }
    this.closed = true;
    try { this.socket.end(); } catch (e) { /* ignore */ }
    this._closed();
  }
  _closed() {
    if (this._fired) return;
    this._fired = true;
    this.closed = true;
    if (this.onclose) this.onclose();
  }
}

/* ------------------------------------------------------------------ */
/*  Сессии                                                             */
/* ------------------------------------------------------------------ */
const sessions = new Set();

function attach(conn, ip) {
  const s = { conn: conn, ip: ip, pid: null, acc: null, token: null, lastState: '', lastSent: 0, rate: [] };
  sessions.add(s);
  conn.onclose = () => { sessions.delete(s); if (s.pid) { const p = world.players[s.pid]; if (p) p.lastSeen = Date.now(); } refreshOnline(); };
  conn.onmessage = (txt) => {
    const t = Date.now();
    s.rate.push(t);
    while (s.rate.length && t - s.rate[0] > 1000) s.rate.shift();
    if (s.rate.length > 40) return;
    let msg;
    try { msg = JSON.parse(txt); } catch (e) { return; }
    if (!msg || typeof msg !== 'object') return;
    handle(s, msg);
  };
  conn.send({ t: 'hello', civs: Object.keys(Data.CIVS), version: Engine.VERSION, players: Object.values(world.players).filter((p) => !p.bot).length, online: onlineCount() });
}
function onlineCount() { return world._online.size; }
// пересчитать, кто в сети, и разослать всем число игроков онлайн (не чаще раза в секунду)
let onlineTimer = null;
function refreshOnline() {
  const ids = new Set();
  for (const s of sessions) if (s.pid && world.players[s.pid]) ids.add(s.pid);
  world._online = ids;
  if (onlineTimer) return;
  onlineTimer = setTimeout(() => {
    onlineTimer = null;
    const msg = { t: 'online', n: world._online.size };
    for (const s of sessions) if (s.pid) s.conn.send(msg);
  }, 1000);
}
function banText(b) {
  return 'Аккаунт заблокирован администратором ' + (b.until ? 'до ' + new Date(b.until).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' }) + ' (МСК)' : 'навсегда') + (b.reason ? '. Причина: ' + b.reason : '');
}
function banned(p) {
  if (!p || !p.ban) return null;
  if (p.ban.until && p.ban.until < Date.now()) { delete p.ban; return null; }
  return banText(p.ban);
}
// отключить все сессии игрока с сообщением
function kickPid(pid, text) {
  let n = 0;
  for (const s of sessions) {
    if (s.pid !== pid) continue;
    s.conn.send({ t: 'kicked', text: text });
    s.pid = null; s.token = null;
    setTimeout(() => s.conn.close(4000), 300);
    n++;
  }
  refreshOnline();
  return n;
}
function kickAll(text) {
  let n = 0;
  for (const s of sessions) { if (!s.pid) continue; s.conn.send({ t: 'kicked', text: text, soft: true }); s.pid = null; setTimeout(() => s.conn.close(4001), 300); n++; }
  refreshOnline();
  return n;
}

function handle(s, msg) {
  if (msg.t === 'auth') {
    let r;
    if (msg.mode === 'register') r = register(msg.name, msg.pass, msg.civ, s.ip);
    else if (msg.mode === 'token') r = byToken(msg.token, s.ip) || { error: 'Сессия устарела, войдите заново' };
    else if (msg.mode === 'yandex') r = loginYandex(msg.yandexId, msg.name, msg.civ, s.ip, msg.lang);
    else r = login(msg.name, msg.pass, s.ip);
    if (r.error) { s.conn.send({ t: 'auth', ok: false, error: r.error }); return; }
    if (!world.players[r.pid]) { s.conn.send({ t: 'auth', ok: false, error: 'Правитель не найден в базе' }); return; }
    const bt = banned(world.players[r.pid]);
    if (bt) { if (r.token) store.dropSession(tokenHash(r.token)); s.conn.send({ t: 'auth', ok: false, error: bt, banned: true }); return; }
    s.pid = r.pid; s.token = r.token; s.acc = r.acc || (store.accountByPlayer(r.pid) || {}).id;
    const isYa = !!(r.yandex || (store.isYandexAccount && store.isYandexAccount(s.acc)));
    Engine.touchPlayer(world, s.pid, Date.now());
    refreshOnline();
    s.conn.send({ t: 'auth', ok: true, token: r.token, pid: r.pid, name: world.players[r.pid].name, yandex: isYa, world: Engine.worldMeta(world), online: world._online.size });
    s.lastState = '';
    pushState(s, true);
    flushEvents();
    saveIfDirty(Date.now());
    const motd = Engine.gcfg(world).game.motd;
    if (motd) s.conn.send({ t: 'ev', ev: { type: 'toast', text: '📢 ' + motd, kind: 'info' } });
    return;
  }
  if (msg.t === 'logout') {
    if (s.token) store.dropSession(tokenHash(s.token));
    s.pid = null; s.token = null;
    refreshOnline();
    s.conn.send({ t: 'res', id: msg.id, ok: true });
    return;
  }
  if (!s.pid) { s.conn.send({ t: 'res', id: msg.id, ok: false, error: 'Нужно войти' }); return; }
  if (msg.t === 'passwd') {
    const acc = s.acc && store.accountById(s.acc);
    let res = { ok: false, error: 'Учётная запись не найдена' };
    if (acc) {
      if (store.isYandexAccount && store.isYandexAccount(acc.id)) res = { ok: false, error: 'Для профиля Яндекс Игр смена пароля не требуется' };
      else if (hashPass(msg.old, acc.salt) !== acc.pass_hash) res = { ok: false, error: 'Текущий пароль указан неверно' };
      else if (String(msg.pass || '').length < 6) res = { ok: false, error: 'Новый пароль должен быть не короче 6 символов' };
      else {
        const salt = crypto.randomBytes(16).toString('hex');
        store.setPassword(acc.id, hashPass(msg.pass, salt), salt);
        s.token = issueToken(acc.id, s.ip);
        res = { ok: true, data: { token: s.token } };
      }
    }
    s.conn.send({ t: 'res', id: msg.id, ok: res.ok, error: res.error, data: res.data });
    return;
  }
  if (msg.t === 'cmd') {
    const now = Date.now();
    const p = world.players[s.pid];
    const nameBefore = p ? p.name : '';
    let res;
    try {
      res = Engine.command(world, s.pid, String(msg.cmd || ''), msg.args || {}, now);
    } catch (e) {
      console.error('[cmd] ' + msg.cmd, e);
      res = { ok: false, error: 'Внутренняя ошибка сервера' };
    }
    if (p && p.name !== nameBefore) { try { store.renameAccount(p.id, p.name); } catch (e) { /* */ } }
    saveIfDirty(now);
    s.conn.send({ t: 'res', id: msg.id, ok: !!res.ok, error: res.error, data: res.data });
    flushEvents();
    pushState(s, false);
    saveIfDirty(Date.now());
  }
}

function pushState(s, force) {
  if (!s.pid || s.conn.closed) return;
  const now = Date.now();
  const view = Engine.playerView(world, s.pid, now);
  if (!view) return;
  const json = JSON.stringify(view);
  if (force || json !== s.lastState || now - s.lastSent > 15000) {
    s.lastState = json;
    s.lastSent = now;
    s.conn._send(0x1, Buffer.from('{"t":"state","now":' + now + ',"p":' + json + '}', 'utf8'));
  }
}

function flushEvents() {
  const evs = Engine.drainEvents(world);
  if (!evs.length) return;
  for (const e of evs) {
    if (e.ev && e.ev.type === 'chat') {
      try { store.logChat(e.ev.ch, e.ev.ch === 'alliance' && typeof e.to === 'string' ? e.to.slice(9) : null, e.ev.msg); } catch (err) { /* */ }
    }
    for (const s of sessions) {
      if (!s.pid) continue;
      if (e.to === 'all' || e.to === s.pid ||
          (typeof e.to === 'string' && e.to.startsWith('alliance:') && world.players[s.pid] && world.players[s.pid].alliance === e.to.slice(9))) {
        s.conn.send({ t: 'ev', ev: e.ev });
      }
    }
  }
}

/* ------------------------------------------------------------------ */
/*  Игровой цикл                                                       */
/* ------------------------------------------------------------------ */
let tickMs = 0;
let adminHandle = () => false;

/* ------------------------------------------------------------------ */
/*  HTTP                                                               */
/* ------------------------------------------------------------------ */
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8'
};
function json(res, code, obj) { res.writeHead(code, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-cache' }); res.end(JSON.stringify(obj)); }

let dbReady = false;
let dbInitPromise = null;
let loopsStarted = false;

function waitForDbReady(timeoutMs) {
  if (dbReady && world && store) return Promise.resolve(true);
  if (!dbInitPromise) return Promise.resolve(false);
  return Promise.race([
    dbInitPromise.then(() => !!(dbReady && world && store)).catch(() => false),
    new Promise((resolve) => setTimeout(() => resolve(false), timeoutMs || 18000))
  ]);
}

function handleHttp(req, res) {
  let url;
  try { url = decodeURIComponent((req.url || '/').split('?')[0]); } catch (e) { res.writeHead(400); res.end(); return; }
  const ip = clientIp(req);
  if (url === '/admin' || url.indexOf('/admin/') === 0) {
    waitForDbReady(18000).then((ok) => {
      if (!ok || !adminHandle) { res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Сервер подключается к базе данных, обновите страницу через пару секунд.'); return; }
      adminHandle(req, res, url, ip);
    });
    return;
  }
  // публичное API читают и приложения (Android-обёртка) с другого адреса
  if (url.indexOf('/api/') === 0) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Allow-Headers': 'Content-Type' }); res.end(); return; }
  }
  if (url === '/api/status') {
    waitForDbReady(18000).then((ok) => {
      if (!ok) { json(res, 503, { ok: false, server: false, error: 'База данных ещё инициализируется' }); return; }
      json(res, 200, {
        ok: true,
        server: true,
        players: Object.values(world.players).filter((p) => !p.bot).length,
        bots: Object.values(world.players).filter((p) => p.bot).length,
        online: onlineCount(),
        version: Engine.VERSION,
        register: Engine.gcfg(world).game.register
      });
    });
    return;
  }
  if (url === '/api/top') {
    waitForDbReady(18000).then((ok) => {
      if (!ok) { json(res, 503, []); return; }
      const top = Object.values(world.players).sort((a, b) => b.power - a.power).slice(0, 20)
        .map((p) => ({ name: p.name, power: p.power, ch: p.b.cityhall ? p.b.cityhall.l : 1, bot: !!p.bot }));
      json(res, 200, top);
    });
    return;
  }
  if (url === '/' || url === '/index.html') {
    assets.sendEntry(req, res, assets.indexEntry);
    return;
  }
  if (assets.routes.has(url)) {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, HEAD', 'Access-Control-Allow-Headers': 'Content-Type' });
      res.end();
      return;
    }
    assets.sendEntry(req, res, assets.routes.get(url));
    return;
  }
  const file = path.normalize(path.join(PUBLIC, url));
  if (!file.startsWith(PUBLIC + path.sep) && file !== PUBLIC) { res.writeHead(403); res.end('403'); return; }
  const ext = path.extname(file).toLowerCase();
  assets.serveStaticFile(req, res, file, MIME[ext] || 'application/octet-stream');
}

// HTTPS/WSS напрямую, если заданы сертификаты (иначе — HTTP; для wss поставьте nginx, см. DEPLOY.md)
let server, secure = false;
if (process.env.TLS_CERT && process.env.TLS_KEY) {
  try {
    server = https.createServer({ cert: fs.readFileSync(process.env.TLS_CERT), key: fs.readFileSync(process.env.TLS_KEY) }, handleHttp);
    secure = true;
  } catch (e) { console.error('[tls] не удалось прочитать сертификаты: ' + e.message + ' — запускаю без HTTPS'); }
}
if (!server) server = http.createServer(handleHttp);
server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;

server.on('upgrade', (req, socket) => {
  if ((req.url || '').split('?')[0] !== '/ws' || String(req.headers.upgrade).toLowerCase() !== 'websocket') { socket.destroy(); return; }
  const key = req.headers['sec-websocket-key'];
  if (!key) { socket.destroy(); return; }
  waitForDbReady(18000).then((ok) => {
    if (!ok || socket.destroyed) { socket.destroy(); return; }
    const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
    const ip = clientIp(req, socket);
    socket.setKeepAlive(true, 30000);
    attach(new WSConn(socket), ip);
  });
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error('\n[ошибка] Порт ' + PORT + ' занят. Закройте другой сервер или запустите с другим портом: PORT=8081 node server.js\n');
  else console.error(e);
  process.exit(1);
});

const HOST = process.env.HOST || undefined; // HOST=127.0.0.1 — принимать соединения только от nginx на этой же машине

function startGameLoops() {
  if (loopsStarted) return;
  loopsStarted = true;
  // админка: страница /admin и API /admin/api
  adminHandle = createAdmin({
    Engine: Engine, Data: Data, store: store, dbFile: dbLabel, started: STARTED,
    getWorld: () => world, saveWorld: saveWorld, hashPass: hashPass, validName: validName,
    kickPid: kickPid, kickAll: kickAll, banText: banText,
    connections: () => sessions.size, tickMs: () => Math.round(tickMs * 10) / 10,
    // после изменений из админки: разослать события и свежее состояние
    afterChange: (pid) => { refreshOnline(); flushEvents(); for (const s of sessions) if (!pid || s.pid === pid) pushState(s, true); }
  });

  setInterval(() => {
    if (!dbReady || !world) return;
    const now = Date.now();
    try { Engine.tick(world, now); } catch (e) { console.error('[tick]', e); }
    tickMs = tickMs * 0.9 + (Date.now() - now) * 0.1;
    flushEvents();
    for (const s of sessions) pushState(s, false);
    if (saveIfDirty(now)) return;
    if (now - lastSave > SAVE_EVERY) { lastSave = now; saveWorld(); }
  }, 1000);
  setInterval(() => { try { if (store) store.purgeSessions(Date.now()); } catch (e) { /* */ } }, 3600000);

  setInterval(() => {
    for (const s of sessions) {
      if (!s.conn.alive) { s.conn.close(1001); continue; }
      s.conn.alive = false;
      s.conn.ping();
    }
  }, 30000);
}

function connectDatabaseWithRetry() {
  dbInitPromise = initDatabaseAndWorld().then(() => {
    dbReady = true;
    startGameLoops();
  }).catch((e) => {
    console.error('\n[ошибка бд] ' + (e && e.message ? e.message : e));
    console.error('[бд] повторная попытка подключения к MariaDB через 5 сек...');
    setTimeout(connectDatabaseWithRetry, 5000);
  });
}

function startServer() {
  server.listen(PORT, HOST, () => {
    console.log('==============================================');
    const proto = secure ? 'https' : 'http';
    console.log('  Королевства — сервер запущен');
    console.log('  Откройте в браузере:  ' + proto + '://localhost:' + PORT);
    console.log('  Друзья в локальной сети: ' + proto + '://<ваш-IP>:' + PORT);
    console.log('  Админка: ' + proto + '://localhost:' + PORT + '/admin' + (process.env.ADMIN_PASSWORD ? '' : ' (пароль по умолчанию: slashlab)'));
    console.log('  WebSocket игроков: ' + (secure ? 'wss' : 'ws') + '://<адрес>:' + PORT + '/ws');
    console.log('  База данных: MariaDB (' + mysqlCfg.host + ':' + mysqlCfg.port + ')');
    console.log('  Остановить: Ctrl+C');
    console.log('==============================================');
    if (process.env.OPEN_BROWSER === '1') {
      const cmd = process.platform === 'win32' ? 'start "" "http://localhost:' + PORT + '"' : process.platform === 'darwin' ? 'open http://localhost:' + PORT : 'xdg-open http://localhost:' + PORT;
      require('child_process').exec(cmd, () => {});
    }
  });
  connectDatabaseWithRetry();
}

let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  console.log('\n[мир] сохраняю в базу и выключаюсь...');
  saveWorld();
  const forceExit = setTimeout(() => process.exit(0), 4000);
  forceExit.unref();
  try {
    if (store && store.close) await store.close();
  } catch (e) { /* */ }
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
process.on('SIGHUP', shutdown);
process.on('SIGBREAK', shutdown);

startServer();
