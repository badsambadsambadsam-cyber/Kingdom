/*
 * Королевства — админка сервера.
 * Страница: /admin (файл admin/index.html), API: POST /admin/api  { op, ...параметры }.
 * Вход по паролю из переменной окружения ADMIN_PASSWORD (по умолчанию «slashlab»).
 * Токен админа живёт 12 часов и хранится только в памяти сервера (после перезапуска нужно войти заново).
 * Все изменения записываются в журнал admin_log в базе.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ADMIN_DIR = path.join(__dirname, 'admin');
const TOKEN_TTL = 12 * 3600000;
const MAX_BODY = 512 * 1024;

module.exports = function createAdmin(ctx) {
  const E = ctx.Engine, D = ctx.Data, store = ctx.store;
  const W = () => ctx.getWorld();
  const PASS = String(process.env.ADMIN_PASSWORD || 'slashlab');
  const passHash = crypto.createHash('sha256').update(PASS).digest();
  const tokens = new Map(); // токен → { exp, ip }
  const fails = new Map(); // ip → { n, t }

  /* ---------------------------- служебное ---------------------------- */
  function send(res, code, obj) {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(JSON.stringify(obj));
  }
  function readBody(req) {
    return new Promise((resolve, reject) => {
      let size = 0; const chunks = [];
      req.on('data', (c) => { size += c.length; if (size > MAX_BODY) { reject(new Error('Слишком большой запрос')); req.destroy(); return; } chunks.push(c); });
      req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch (e) { reject(new Error('Неверный JSON')); } });
      req.on('error', reject);
    });
  }
  const num = (v, lo, hi, def) => { const n = Number(v); if (!Number.isFinite(n)) return def; return Math.min(hi, Math.max(lo, n)); };
  const int = (v, lo, hi, def) => { const n = num(v, lo, hi, def); return n == null ? n : Math.round(n); };
  const fail = (text) => { const e = new Error(text); e.user = true; throw e; };
  function player(id) { const p = W().players[id]; if (!p) fail('Игрок не найден'); return p; }
  function acctMap() { const m = new Map(); for (const a of store.allAccounts()) m.set(a.player_id, a); return m; }
  function log(ip, action, target, details) { try { store.adminLog(ip, action, target, details); } catch (e) { /* журнал не должен ломать действие */ } }
  function tooMany(ip) { const f = fails.get(ip); if (!f) return false; if (Date.now() - f.t > 900000) { fails.delete(ip); return false; } return f.n >= 6; }

  /* ---------------------------- сводка ---------------------------- */
  function overview() {
    const w = W(), now = Date.now();
    let humans = 0, bots = 0, banned = 0, muted = 0, active24 = 0;
    for (const id in w.players) {
      const p = w.players[id];
      if (p.bot) bots++; else { humans++; if (now - (p.lastSeen || 0) < 86400000) active24++; }
      if (p.ban) banned++; if (p.mute > now) muted++;
    }
    const objs = { barb: 0, fort: 0, node: 0 }, barbLv = {}, nodeRes = {};
    for (const id in w.objs) {
      const o = w.objs[id];
      objs[o.k] = (objs[o.k] || 0) + 1;
      if (o.k === 'barb') { const b = Math.floor((o.lvl - 1) / 5) * 5 + 1; const key = b + '–' + (b + 4); barbLv[key] = (barbLv[key] || 0) + 1; }
      if (o.k === 'node') nodeRes[o.res] = (nodeRes[o.res] || 0) + 1;
    }
    const mem = process.memoryUsage();
    let dbSize = 0; try { dbSize = fs.statSync(ctx.dbFile).size; } catch (e) { /* */ }
    return {
      version: E.VERSION, uptime: now - ctx.started, now: now, humans: humans, bots: bots, accounts: store.accountCount(), online: w._online ? w._online.size : 0,
      connections: ctx.connections(), active24: active24, banned: banned, muted: muted, alliances: Object.keys(w.alliances).length,
      marches: Object.keys(w.marches).length, rallies: Object.keys(w.rallies || {}).length, objs: objs, barbLv: barbLv, nodeRes: nodeRes,
      targets: E.mapTargets ? E.mapTargets(w) : null, size: w.size, seed: w.seed, created: w.created,
      memMb: Math.round(mem.rss / 1048576), heapMb: Math.round(mem.heapUsed / 1048576), dbMb: Math.round(dbSize / 104857.6) / 10, tickMs: ctx.tickMs(),
      cfg: E.gcfg(w), market: E.marketAdmin ? E.marketAdmin(w, 'stats', {}, now) : null
    };
  }

  /* ---------------------------- игроки ---------------------------- */
  function playerRow(p, accs, now) {
    const w = W(), al = p.alliance && w.alliances[p.alliance];
    const a = accs.get(p.id);
    return {
      id: p.id, name: p.name, bot: !!p.bot, civ: p.civ, ch: E.chLvl(p), power: Math.round(p.power || 0), tag: al ? al.tag : '', vip: E.vipLevel(p),
      res: p.res, online: E.isOnline(w, p.id), lastSeen: p.lastSeen || 0, created: p.created || 0, x: p.x, y: p.y,
      ban: p.ban || null, mute: p.mute > now ? p.mute : 0, acc: !!a, lastLogin: a ? a.last_login : null, kills: Math.round((p.stats && p.stats.killPts) || 0)
    };
  }
  function players(a) {
    const w = W(), now = Date.now(), accs = acctMap();
    const q = String(a.q || '').trim().toLowerCase();
    let rows = Object.values(w.players);
    const f = a.filter || 'all';
    if (f === 'humans') rows = rows.filter((p) => !p.bot);
    else if (f === 'bots') rows = rows.filter((p) => p.bot);
    else if (f === 'online') rows = rows.filter((p) => E.isOnline(w, p.id));
    else if (f === 'banned') rows = rows.filter((p) => p.ban || p.mute > now);
    if (q) rows = rows.filter((p) => p.name.toLowerCase().indexOf(q) >= 0 || p.id === q);
    const sort = a.sort || 'power';
    const key = { power: (p) => -(p.power || 0), name: (p) => p.name.toLowerCase(), ch: (p) => -E.chLvl(p), seen: (p) => -(p.lastSeen || 0), created: (p) => -(p.created || 0), gold: (p) => -(p.res.gold || 0) }[sort] || ((p) => -(p.power || 0));
    rows.sort((x, y) => { const kx = key(x), ky = key(y); return kx < ky ? -1 : kx > ky ? 1 : 0; });
    const per = int(a.per, 10, 200, 50), page = int(a.page, 0, 1e6, 0);
    return { total: rows.length, page: page, per: per, rows: rows.slice(page * per, page * per + per).map((p) => playerRow(p, accs, now)) };
  }
  function playerFull(id) {
    const w = W(), p = player(id), now = Date.now();
    E.update(w, p, now); E.calcPower(w, p);
    const accs = acctMap();
    const out = JSON.parse(JSON.stringify(p));
    delete out.mail;
    out.mailCount = (p.mail || []).length;
    out.row = playerRow(p, accs, now);
    const a = accs.get(p.id);
    out.account = a ? { id: a.id, name: a.name, created: a.created_at, lastLogin: a.last_login } : null;
    out.allowed = {};
    for (const t in D.BUILDINGS) out.allowed[t] = E.allowedCount(p, t);
    out.cmdInfo = {};
    for (const c in p.cmds) out.cmdInfo[c] = E.talentPoints(p.cmds[c]);
    const al = p.alliance && w.alliances[p.alliance];
    out.allianceName = al ? al.name + ' [' + al.tag + ']' : '';
    out.marchesOut = Object.values(w.marches).filter((m) => m.pid === p.id).map((m) => ({ id: m.id, kind: m.kind, st: m.st, t1: m.t1, n: E.troopTotal(m.troops) }));
    return out;
  }
  function setLevelOf(p, key, l, now) {
    const t = E.bType(key);
    const def = D.BUILDINGS[t];
    if (!def) fail('Нет такого здания: ' + t);
    p.bq = p.bq.filter((q) => q.bid !== key);
    if (l <= 0) {
      if (key === 'cityhall') fail('Ратушу нельзя удалить');
      delete p.b[key];
      return;
    }
    l = Math.min(def.max, l);
    if (!p.b[key]) p.b[key] = { t: t, l: l, n: key.indexOf('#') > 0 ? Number(key.split('#')[1]) || 1 : 1, at: now, st: 0 };
    p.b[key].l = l;
    if (def.res) { p.b[key].at = now; p.b[key].st = 0; }
  }
  function playerOp(a, ip) {
    const w = W(), now = Date.now();
    const p = player(a.id);
    const act = String(a.action || '');
    let msg = 'Готово';
    switch (act) {
      case 'res': {
        for (const k of ['food', 'wood', 'stone', 'gold', 'gems']) if (a.res && a.res[k] !== undefined && a.res[k] !== '') p.res[k] = int(a.res[k], 0, 1e12, p.res[k]);
        break;
      }
      case 'addRes': {
        for (const k of ['food', 'wood', 'stone', 'gold', 'gems']) if (a.res && a.res[k]) p.res[k] = Math.max(0, (p.res[k] || 0) + int(a.res[k], -1e12, 1e12, 0));
        E.mail(w, p, 'system', 'Подарок от администрации', { text: a.note || 'Администрация начислила вам ресурсы.' });
        break;
      }
      case 'building': setLevelOf(p, String(a.key || ''), int(a.l, 0, 25, 1), now); break;
      case 'city': {
        const L = int(a.l, 1, 25, 1);
        p.bq = [];
        setLevelOf(p, 'cityhall', L, now);
        for (const t in D.BUILDINGS) {
          if (t === 'cityhall') continue;
          const n = E.allowedCount(p, t);
          for (let i = 1; i <= n; i++) {
            const key = E.bKey(t, i);
            const cur = p.b[key] ? p.b[key].l : 0;
            if (a.onlyUp && cur >= L) continue;
            setLevelOf(p, key, Math.min(D.BUILDINGS[t].max, L), now);
          }
        }
        msg = 'Город отстроен до ' + L + ' ур.';
        break;
      }
      case 'troops': {
        for (const u in (a.troops || {})) {
          if (!D.UNITS[u]) continue;
          const n = int(a.troops[u], 0, 1e9, 0);
          if (n > 0) p.troops[u] = n; else delete p.troops[u];
        }
        break;
      }
      case 'wounded': {
        if (a.mode === 'heal') for (const u in p.wounded) p.troops[u] = (p.troops[u] || 0) + p.wounded[u];
        p.wounded = {}; p.hq = null;
        break;
      }
      case 'tech': {
        if (a.all) {
          for (const id in D.TECHS) { if (a.all === 'max') p.tech[id] = D.TECHS[id].max; else delete p.tech[id]; }
          if (a.all !== 'max') p.rq = null;
        } else {
          const t = D.TECHS[a.tech]; if (!t) fail('Нет такой технологии');
          const l = int(a.l, 0, t.max, 0);
          if (l > 0) p.tech[a.tech] = l; else delete p.tech[a.tech];
          if (p.rq && p.rq.id === a.tech) p.rq = null;
        }
        break;
      }
      case 'cmdAdd': {
        if (a.all) { for (const c in D.COMMANDERS) if (!p.cmds[c]) p.cmds[c] = E.newCommander(); break; }
        if (!D.COMMANDERS[a.cmd]) fail('Нет такого командира');
        if (p.cmds[a.cmd]) fail('Командир уже есть');
        p.cmds[a.cmd] = E.newCommander();
        break;
      }
      case 'cmdSet': {
        const c = p.cmds[a.cmd]; if (!c) fail('У игрока нет этого командира');
        if (a.lvl !== undefined) { c.lvl = int(a.lvl, 1, 60, c.lvl); c.xp = 0; }
        if (a.stars !== undefined) c.stars = int(a.stars, 1, 6, c.stars);
        if (Array.isArray(a.sk)) for (let i = 0; i < 4; i++) if (a.sk[i] !== undefined) c.sk[i] = int(a.sk[i], i === 0 ? 1 : 0, 5, c.sk[i]);
        if (E.talentPoints(c).free < 0 || a.resetTal) c.tal = {};
        break;
      }
      case 'cmdMax': {
        const list = a.cmd ? [a.cmd] : Object.keys(p.cmds);
        list.forEach((id) => { const c = p.cmds[id]; if (!c) return; c.lvl = 60; c.xp = 0; c.stars = 6; c.sk = [5, 5, 5, 5]; });
        break;
      }
      case 'cmdDel': {
        const c = p.cmds[a.cmd]; if (!c) fail('У игрока нет этого командира');
        if (Object.values(w.marches).some((m) => m.pid === p.id && (m.cmd === a.cmd || m.cmd2 === a.cmd))) fail('Командир сейчас в походе');
        for (const slot in (c.eq || {})) p.eqInv[c.eq[slot]] = (p.eqInv[c.eq[slot]] || 0) + 1;
        delete p.cmds[a.cmd];
        break;
      }
      case 'items': {
        for (const id in (a.items || {})) {
          if (!D.ITEMS[id]) continue;
          const n = int(a.items[id], 0, 1e7, 0);
          if (n > 0) p.items[id] = n; else delete p.items[id];
        }
        break;
      }
      case 'vip': p.vip.pts = int(a.pts, 0, 1e9, p.vip.pts); break;
      case 'ap': p.ap = int(a.ap, 0, 1e6, p.ap); p.apAt = now; break;
      case 'shield': { const h = num(a.hours, 0, 24 * 365, 0); p.shield = h > 0 ? now + h * 3600000 : 0; break; }
      case 'teleport': {
        const r = E.movePlayer(w, p, a.x, a.y, a.zone);
        if (r.error) fail(r.error);
        msg = 'Город перенесён в ' + r.data.x + ':' + r.data.y;
        break;
      }
      case 'rename': {
        const v = ctx.validName(a.name);
        if (v.error) fail(v.error);
        const taken = Object.values(w.players).some((q) => q.id !== p.id && q.name.toLowerCase() === v.name.toLowerCase());
        const acc = store.accountByName(v.name);
        if (taken || (acc && acc.player_id !== p.id)) fail('Такое имя уже занято');
        p.name = v.name;
        try { store.renameAccount(p.id, v.name); } catch (e) { fail('Не удалось переименовать учётную запись'); }
        break;
      }
      case 'password': {
        const acc = store.accountByPlayer(p.id);
        if (!acc) fail('У этого правителя нет учётной записи (это ИИ или одиночный игрок)');
        if (String(a.pass || '').length < 6) fail('Пароль — от 6 символов');
        const salt = crypto.randomBytes(16).toString('hex');
        store.setPassword(acc.id, ctx.hashPass(a.pass, salt), salt); // заодно завершает все сессии
        ctx.kickPid(p.id, 'Пароль изменён администратором. Войдите с новым паролем.');
        msg = 'Пароль изменён, все сессии игрока завершены';
        break;
      }
      case 'ban': {
        const h = num(a.hours, 0, 24 * 3650, 0);
        p.ban = { until: h > 0 ? now + h * 3600000 : 0, reason: String(a.reason || '').slice(0, 200), t: now };
        const acc = store.accountByPlayer(p.id);
        if (acc) store.dropSessionsOf(acc.id);
        ctx.kickPid(p.id, ctx.banText(p.ban));
        msg = h > 0 ? 'Заблокирован на ' + h + ' ч' : 'Заблокирован навсегда';
        break;
      }
      case 'unban': delete p.ban; break;
      case 'mute': { const h = num(a.hours, 0, 24 * 3650, 0); p.mute = h > 0 ? now + h * 3600000 : 0; if (h > 0) E.toast(w, p.id, 'Администратор ограничил вам чат на ' + h + ' ч', 'bad'); break; }
      case 'kick': ctx.kickPid(p.id, String(a.reason || 'Вас отключил администратор')); break;
      case 'finish': {
        p.bq.forEach((q) => { q.end = now; });
        if (p.rq) p.rq.end = now;
        for (const t in p.tq) if (p.tq[t]) p.tq[t].end = now;
        if (p.hq) p.hq.end = now;
        E.update(w, p, now);
        break;
      }
      case 'mail': {
        const title = String(a.title || 'Сообщение администрации').slice(0, 80), text = String(a.text || '').slice(0, 2000);
        if (!text) fail('Пустое письмо');
        E.mail(w, p, 'system', title, { text: text });
        break;
      }
      case 'leaveAlliance': if (p.alliance) E.CMDS.allianceLeave(w, p, {}, now); break;
      case 'delete': {
        if (a.confirm !== p.name) fail('Для удаления введите имя правителя');
        ctx.kickPid(p.id, 'Ваш правитель удалён администратором');
        const acc = store.accountByPlayer(p.id);
        if (acc) { store.dropSessionsOf(acc.id); store.deleteAccountOf(p.id); }
        E.deletePlayer(w, p.id, now);
        log(ip, 'player.delete', a.id, { name: p.name });
        ctx.afterChange();
        return { msg: 'Правитель ' + p.name + ' удалён' };
      }
      default: fail('Неизвестное действие: ' + act);
    }
    E.calcPower(w, p);
    log(ip, 'player.' + act, p.id + ' ' + p.name, Object.assign({}, a, { id: undefined, action: undefined, pass: a.pass ? '***' : undefined }));
    ctx.afterChange(p.id);
    return { msg: msg, player: playerFull(p.id) };
  }

  /* ---------------------------- мир ---------------------------- */
  function worldOp(a, ip) {
    const w = W(), now = Date.now();
    const act = String(a.action || '');
    let out = {};
    switch (act) {
      case 'spawn': {
        const kind = ['barb', 'fort', 'node'].indexOf(a.kind) >= 0 ? a.kind : 'barb';
        const n = int(a.n, 1, 5000, 10);
        const made = E.adminSpawn(w, kind, n, { minLvl: int(a.minLvl, 0, 60, 0), maxLvl: int(a.maxLvl, 0, 60, 0), zone: int(a.zone, 0, 3, 0), res: a.res || null });
        out.msg = 'Создано: ' + made;
        break;
      }
      case 'clear': {
        const kind = ['barb', 'fort', 'node'].indexOf(a.kind) >= 0 ? a.kind : 'barb';
        const n = E.adminClear(w, kind, { minLvl: int(a.minLvl, 0, 60, 0), maxLvl: int(a.maxLvl, 0, 60, 0), res: a.res || null, limit: int(a.limit, 0, 1e6, 0) });
        out.msg = 'Удалено: ' + n + ' (объекты, на которые идут отряды, не трогаются)';
        break;
      }
      case 'populate': E.adminPopulate(w); out.msg = 'Карта заполнена до заданного количества'; break;
      case 'addBots': { const n = int(a.n, 1, 500, 5); E.createBots(w, n, now); out.msg = 'Добавлено ИИ-правителей: ' + n; break; }
      case 'removeBots': {
        let bots = Object.values(w.players).filter((p) => p.bot);
        if (a.mode === 'weak') bots.sort((x, y) => x.power - y.power);
        const n = a.all ? bots.length : int(a.n, 1, 10000, 1);
        bots = bots.slice(0, n);
        bots.forEach((p) => E.deletePlayer(w, p.id, now));
        out.msg = 'Удалено ИИ-правителей: ' + bots.length;
        break;
      }
      case 'announce': {
        const text = String(a.text || '').trim().slice(0, 1000);
        if (!text) fail('Пустое объявление');
        if (a.chat) {
          const msg = { t: now, pid: null, name: '📢 Администрация', tag: '', civ: 'rome', text: text.slice(0, 300), sys: true };
          w.chat.push(msg); if (w.chat.length > 100) w.chat.shift();
          E.ev(w, 'all', { type: 'chat', ch: 'world', msg: msg });
        }
        if (a.toast) E.ev(w, 'all', { type: 'toast', text: '📢 ' + text.slice(0, 200), kind: 'info' });
        if (a.mail) for (const id in w.players) { const p = w.players[id]; if (!p.bot) E.mail(w, p, 'system', String(a.title || 'Объявление администрации').slice(0, 80), { text: text }); }
        out.msg = 'Объявление отправлено';
        break;
      }
      case 'gift': {
        const res = {}; let any = false;
        for (const k of ['food', 'wood', 'stone', 'gold', 'gems']) { const v = int(a.res && a.res[k], 0, 1e10, 0); if (v > 0) { res[k] = v; any = true; } }
        const items = [];
        for (const id in (a.items || {})) { const v = int(a.items[id], 0, 1e5, 0); if (v > 0 && D.ITEMS[id]) items.push([id, v]); }
        if (!any && !items.length) fail('Укажите, что подарить');
        let n = 0;
        for (const id in w.players) {
          const p = w.players[id];
          if (p.bot && !a.bots) continue;
          if (a.onlineOnly && !E.isOnline(w, p.id)) continue;
          for (const k in res) p.res[k] += res[k];
          items.forEach((it) => E.addItem(p, it[0], it[1]));
          if (!p.bot) E.mail(w, p, 'system', String(a.title || 'Подарок от администрации').slice(0, 80), { text: String(a.text || 'Спасибо, что играете в Королевства!'), items: items.length ? items : undefined });
          n++;
        }
        out.msg = 'Подарок получили: ' + n;
        break;
      }
      case 'market': {
        const r = E.marketAdmin(w, String(a.sub || ''), a, now);
        if (r.error) fail(r.error);
        out.msg = r.n !== undefined ? 'Готово: ' + r.n : 'Готово';
        break;
      }
      case 'chatClear': w.chat = []; out.msg = 'Чат королевства очищен'; break;
      case 'kickAll': { const n = ctx.kickAll('Сервер перезапускается администратором. Зайдите через минуту.'); out.msg = 'Отключено: ' + n; break; }
      case 'save': ctx.saveWorld(); out.msg = 'Мир сохранён в базу'; break;
      default: fail('Неизвестное действие: ' + act);
    }
    log(ip, 'world.' + act, null, Object.assign({}, a, { action: undefined }));
    ctx.afterChange();
    return out;
  }

  function settings(a, ip) {
    const w = W();
    if (a.cfg) {
      const before = JSON.stringify(E.gcfg(w));
      w.cfg = E.normCfg(a.cfg);
      // привести количество объектов карты к заданному: лишние (без отрядов) убрать, недостающие создать
      const tg = E.mapTargets(w), cnt = { barb: 0, fort: 0, node: 0 };
      for (const id in w.objs) cnt[w.objs[id].k] = (cnt[w.objs[id].k] || 0) + 1;
      const trimmed = {};
      for (const k of ['barb', 'fort', 'node']) if (cnt[k] > tg[k]) trimmed[k] = E.adminClear(w, k, { limit: cnt[k] - tg[k] });
      // варвары вне заданного диапазона уровней убираются, вместо них появятся новые
      const c = w.cfg;
      trimmed.barbLv = E.adminClear(w, 'barb', { maxLvl: c.barb.minLvl - 1 }) + (c.barb.maxLvl < D.BARB_MAX ? E.adminClear(w, 'barb', { minLvl: c.barb.maxLvl + 1 }) : 0);
      trimmed.fortLv = E.adminClear(w, 'fort', { maxLvl: c.fort.minLvl - 1 }) + (c.fort.maxLvl < D.FORT_MAX ? E.adminClear(w, 'fort', { minLvl: c.fort.maxLvl + 1 }) : 0);
      E.adminPopulate(w);
      log(ip, 'settings', null, { before: JSON.parse(before), after: w.cfg, trimmed: trimmed });
      ctx.afterChange();
    }
    return { cfg: E.gcfg(w), defaults: E.CFG_DEFAULT, targets: E.mapTargets(w), auto: (function () { const sv = w.cfg; w.cfg = null; const t = E.mapTargets(w); w.cfg = sv; return t; })(), barbMax: D.BARB_MAX, fortMax: D.FORT_MAX };
  }

  function alliances() {
    const w = W();
    return Object.values(w.alliances).map((al) => {
      const ms = al.members.map((m) => w.players[m]).filter(Boolean);
      const leader = w.players[al.leader];
      return { id: al.id, name: al.name, tag: al.tag, members: ms.length, bots: ms.filter((p) => p.bot).length, power: Math.round(ms.reduce((s, p) => s + (p.power || 0), 0)), leader: leader ? leader.name : '—', open: al.open, desc: al.desc };
    }).sort((x, y) => y.power - x.power);
  }
  function allianceOp(a, ip) {
    const w = W(), now = Date.now();
    const al = w.alliances[a.id]; if (!al) fail('Альянс не найден');
    if (a.action === 'edit') {
      const name = String(a.name || al.name).trim().slice(0, 24), tag = String(a.tag || al.tag).trim().slice(0, 4);
      if (name.length < 3 || tag.length < 2) fail('Название — от 3 символов, тег — 2–4 символа');
      if (Object.values(w.alliances).some((x) => x.id !== al.id && (x.name.toLowerCase() === name.toLowerCase() || x.tag.toLowerCase() === tag.toLowerCase()))) fail('Такое название или тег уже есть');
      al.name = name; al.tag = tag; if (a.desc !== undefined) al.desc = String(a.desc).slice(0, 200); if (a.open !== undefined) al.open = !!a.open;
    } else if (a.action === 'disband') {
      al.members.forEach((m) => { const p = w.players[m]; if (p) { p.alliance = null; p.arank = 0; E.toast(w, p.id, 'Альянс «' + al.name + '» распущен администратором', 'bad'); } });
      if (w.rallies) for (const id in w.rallies) if (w.rallies[id].alliance === al.id) delete w.rallies[id];
      delete w.alliances[al.id];
    } else fail('Неизвестное действие');
    log(ip, 'alliance.' + a.action, al.id + ' ' + al.name, a);
    ctx.afterChange();
    return { msg: 'Готово' };
  }

  function chat() {
    const w = W(), now = Date.now();
    return (w.chat || []).slice(-100).reverse().map((m) => ({ t: m.t, pid: m.pid, name: m.name, tag: m.tag, text: m.text, sys: !!m.sys, muted: !!(m.pid && w.players[m.pid] && w.players[m.pid].mute > now) }));
  }

  /* ---------------------------- маршрутизация ---------------------------- */
  const OPS = {
    overview: () => overview(),
    players: (a) => players(a),
    player: (a) => playerFull(a.id),
    playerOp: (a, ip) => playerOp(a, ip),
    worldOp: (a, ip) => worldOp(a, ip),
    settings: (a, ip) => settings(a, ip),
    alliances: () => alliances(),
    allianceOp: (a, ip) => allianceOp(a, ip),
    chat: () => chat(),
    log: (a) => store.adminLogList(int(a.n, 1, 500, 200)).map((r) => ({ id: r.id, t: r.t, ip: r.ip, action: r.action, target: r.target, details: r.details })),
    world: () => ({ size: W().size, objs: Object.values(W().objs).map((o) => [o.k, o.x, o.y, o.lvl, o.res || '']), cities: Object.values(W().players).map((p) => [p.x, p.y, p.bot ? 1 : 0, E.isOnline(W(), p.id) ? 1 : 0, p.name]) })
  };

  async function api(req, res, ip) {
    if (req.method !== 'POST') { send(res, 405, { ok: false, error: 'Только POST' }); return; }
    let a;
    try { a = await readBody(req); } catch (e) { send(res, 400, { ok: false, error: e.message }); return; }
    const op = String(a.op || '');
    if (op === 'login') {
      if (tooMany(ip)) { send(res, 429, { ok: false, error: 'Слишком много попыток. Подождите 15 минут.' }); return; }
      const h = crypto.createHash('sha256').update(String(a.password || '')).digest();
      if (!crypto.timingSafeEqual(h, passHash)) {
        const f = fails.get(ip) || { n: 0, t: Date.now() }; f.n++; fails.set(ip, f);
        log(ip, 'login.fail', null, null);
        setTimeout(() => send(res, 401, { ok: false, error: 'Неверный пароль' }), 600);
        return;
      }
      fails.delete(ip);
      const token = crypto.randomBytes(32).toString('hex');
      tokens.set(token, { exp: Date.now() + TOKEN_TTL, ip: ip });
      log(ip, 'login', null, null);
      send(res, 200, { ok: true, data: { token: token, ttl: TOKEN_TTL, defaultPass: !process.env.ADMIN_PASSWORD } });
      return;
    }
    const token = String(req.headers['x-admin-token'] || '');
    const t = tokens.get(token);
    if (!t || t.exp < Date.now()) { if (t) tokens.delete(token); send(res, 401, { ok: false, error: 'Нужно войти', auth: true }); return; }
    t.exp = Date.now() + TOKEN_TTL;
    if (op === 'logout') { tokens.delete(token); send(res, 200, { ok: true }); return; }
    const fn = OPS[op];
    if (!fn) { send(res, 400, { ok: false, error: 'Неизвестная операция' }); return; }
    try {
      const data = fn(a, ip);
      send(res, 200, { ok: true, data: data });
    } catch (e) {
      if (!e.user) console.error('[админка] ' + op, e);
      send(res, e.user ? 400 : 500, { ok: false, error: e.user ? e.message : 'Ошибка сервера: ' + e.message });
    }
  }

  function page(res, file) {
    fs.readFile(path.join(ADMIN_DIR, file), (err, buf) => {
      if (err) { res.writeHead(404); res.end('404'); return; }
      res.writeHead(200, {
        'Content-Type': file.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/javascript; charset=utf-8',
        'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff'
      });
      res.end(buf);
    });
  }

  // вернуть true, если запрос относится к админке
  return function handle(req, res, url, ip) {
    if (url === '/admin' || url === '/admin/' || url === '/admin/index.html') { page(res, 'index.html'); return true; }
    if (url === '/admin/api') { api(req, res, ip); return true; }
    if (url.indexOf('/admin/') === 0) { res.writeHead(404); res.end('404'); return true; }
    return false;
  };
};
