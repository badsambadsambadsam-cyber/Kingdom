/*
 * Королевства — сетевой слой клиента.
 * OnlineNet: WebSocket к серверу node server.js
 * LocalNet: одиночная игра — тот же движок работает прямо в браузере, мир хранится в localStorage.
 */
(function () {
  'use strict';
  const E = window.Engine;

  class Emitter {
    constructor() { this.h = {}; }
    on(ev, fn) { (this.h[ev] = this.h[ev] || []).push(fn); }
    emit(ev, a, b) { (this.h[ev] || []).forEach((f) => { try { f(a, b); } catch (e) { console.error(e); } }); }
  }

  /* ============================== ONLINE ============================== */
  class OnlineNet extends Emitter {
    constructor(url) {
      super();
      this.url = url;
      this.seq = 1;
      this.pending = new Map();
      this.ws = null;
      this.token = null;
      this.authed = false;
      this.mode = 'online';
      this.closedByUser = false;
      this.yandex = false;
      this._reconnTimer = null;
    }
    connect(timeoutMs) {
      const limit = Number(timeoutMs) > 0 ? Number(timeoutMs) : 10000;
      return new Promise((resolve, reject) => {
        let done = false;
        let timer = null;
        const fail = (msg) => {
          if (done) return;
          done = true;
          if (timer) clearTimeout(timer);
          try { if (this.ws && this.ws.readyState < 2) this.ws.close(); } catch (e) { /* */ }
          reject(new Error(msg));
        };
        try { this.ws = new WebSocket(this.url); } catch (e) { reject(e); return; }
        timer = setTimeout(() => fail('Превышено время ожидания подключения к серверу'), limit);
        this.ws.onopen = () => { if (done) return; done = true; if (timer) clearTimeout(timer); this.emit('open'); resolve(); };
        this.ws.onerror = () => fail('Не удалось подключиться к серверу');
        this.ws.onclose = () => {
          if (!done) { fail('Сервер закрыл соединение'); return; }
          this.authed = false;
          for (const [, p] of this.pending) p({ ok: false, error: 'Соединение потеряно' });
          this.pending.clear();
          this.emit('close');
          if (!this.closedByUser && this.token) {
            if (this._reconnTimer) clearTimeout(this._reconnTimer);
            this._reconnTimer = setTimeout(() => this.reconnect(), 2500);
          }
        };
        this.ws.onmessage = (e) => {
          let m; try { m = JSON.parse(e.data); } catch (err) { return; }
          if (m.t === 'res') { const p = this.pending.get(m.id); if (p) { this.pending.delete(m.id); p(m); } }
          else if (m.t === 'state') this.emit('state', m.p, m.now);
          else if (m.t === 'ev') this.emit('event', m.ev);
          else if (m.t === 'auth') { if (this._authCb) { const cb = this._authCb; this._authCb = null; cb(m); } }
          else if (m.t === 'hello') this.emit('hello', m);
          else if (m.t === 'online') { this.online = m.n; this.emit('online', m.n); }
          else if (m.t === 'kicked') { if (!m.soft) this.closedByUser = true; this.emit('kicked', m); }
        };
      });
    }
    reconnect() {
      if (this.closedByUser) return;
      if (this._reconnTimer) { clearTimeout(this._reconnTimer); this._reconnTimer = null; }
      this.emit('reconnecting');
      this.connect(10000).then(() => this.auth({ mode: 'token', token: this.token })).then((r) => {
        if (!r.ok) { this.closedByUser = true; this.emit('authfail', r.error); }
      }).catch(() => {
        if (!this.closedByUser) this._reconnTimer = setTimeout(() => this.reconnect(), 4000);
      });
    }
    reconnectNow() {
      if (this.closedByUser) return;
      if (this.ws && (this.ws.readyState === 0 || this.ws.readyState === 1)) return;
      this.reconnect();
    }
    auth(o) {
      return new Promise((resolve) => {
        const timer = setTimeout(() => {
          if (this._authCb) { this._authCb = null; resolve({ ok: false, error: 'Сервер не ответил на запрос входа' }); }
        }, 12000);
        this._authCb = (m) => {
          clearTimeout(timer);
          if (m.ok) { this.authed = true; this.token = m.token; this.pid = m.pid; this.yandex = !!m.yandex; this.meta = m.world; if (m.online) { this.online = m.online; this.emit('online', m.online); } }
          resolve(m);
        };
        this.ws.send(JSON.stringify(Object.assign({ t: 'auth' }, o)));
      });
    }
    send(cmd, args) {
      return new Promise((resolve) => {
        if (!this.ws || this.ws.readyState !== 1) { resolve({ ok: false, error: 'Нет соединения с сервером' }); return; }
        const id = this.seq++;
        this.pending.set(id, resolve);
        this.ws.send(JSON.stringify({ t: 'cmd', id: id, cmd: cmd, args: args || {} }));
        setTimeout(() => { if (this.pending.has(id)) { this.pending.delete(id); resolve({ ok: false, error: 'Сервер не ответил' }); } }, 15000);
      });
    }
    request(t, extra) {
      return new Promise((resolve) => {
        if (!this.ws || this.ws.readyState !== 1) { resolve({ ok: false, error: 'Нет соединения с сервером' }); return; }
        const id = this.seq++;
        this.pending.set(id, resolve);
        this.ws.send(JSON.stringify(Object.assign({ t: t, id: id }, extra || {})));
        setTimeout(() => { if (this.pending.has(id)) { this.pending.delete(id); resolve({ ok: false, error: 'Сервер не ответил' }); } }, 15000);
      });
    }
    close() { this.closedByUser = true; if (this.ws) this.ws.close(); }
  }

  /* ============================== OFFLINE ============================== */
  const SAVE_KEY = 'kingdoms_offline_world_v3';
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) { /* */ } }

  class LocalNet extends Emitter {
    constructor() {
      super();
      this.mode = 'offline';
      this.w = null;
      this.pid = null;
      this.timer = null;
      this.lastJson = '';
      this.memoryOnly = false;
    }
    static hasSave() {
      const s = lsGet(SAVE_KEY);
      if (!s) return null;
      try { const o = JSON.parse(s); const p = o.players[o.me]; return p ? { name: p.name, civ: p.civ, ch: p.b.cityhall ? p.b.cityhall.l : 1, saved: o.savedAt } : null; } catch (e) { return null; }
    }
    static deleteSave() { lsDel(SAVE_KEY); }
    newGame(name, civ) {
      const now = Date.now();
      this.w = E.createWorld({ seed: Math.floor(Math.random() * 1e9), mode: 'offline', bots: 20, now: now, size: 200 });
      this.pid = E.createPlayer(this.w, { name: name, civ: civ, now: now });
      this.w.me = this.pid;
      E.touchPlayer(this.w, this.pid, now);
      this.meta = E.worldMeta(this.w);
      this.save();
      this.start();
    }
    load(onProgress) {
      const s = lsGet(SAVE_KEY);
      this.w = JSON.parse(s);
      E.migrate(this.w);
      this.pid = this.w.me;
      const now = Date.now();
      const from = this.w.savedAt || now;
      if (now - from > 5000) E.catchUp(this.w, from, now);
      E.drainEvents(this.w);
      E.touchPlayer(this.w, this.pid, now);
      this.meta = E.worldMeta(this.w);
      this.start();
    }
    start() {
      if (this.timer) clearInterval(this.timer);
      this.timer = setInterval(() => this.tick(), 1000);
      this.lastSave = Date.now();
      setTimeout(() => this.pushState(true), 0);
      window.addEventListener('beforeunload', () => this.save());
      document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); });
    }
    tick() {
      const now = Date.now();
      try { E.tick(this.w, now); } catch (e) { console.error(e); }
      this.flush();
      this.pushState(false);
      const dirty = E.consumeDirty ? E.consumeDirty(this.w) : [];
      if (dirty.length || now - this.lastSave > 15000) { this.lastSave = now; this.save(); }
    }
    flush() {
      const evs = E.drainEvents(this.w);
      const me = this.w.players[this.pid];
      for (const e of evs) {
        if (e.to === 'all' || e.to === this.pid || (typeof e.to === 'string' && e.to.indexOf('alliance:') === 0 && me.alliance === e.to.slice(9))) this.emit('event', e.ev);
      }
    }
    pushState(force) {
      const now = Date.now();
      const v = E.playerView(this.w, this.pid, now);
      const j = JSON.stringify(v);
      if (force || j !== this.lastJson) { this.lastJson = j; this.emit('state', JSON.parse(j), now); }
    }
    save() {
      if (!this.w) return;
      this.w.savedAt = Date.now();
      const ev = this.w.events; this.w.events = [];
      const ok = lsSet(SAVE_KEY, JSON.stringify(this.w));
      this.w.events = ev;
      if (!ok && !this.memoryOnly) { this.memoryOnly = true; this.emit('event', { type: 'toast', text: 'Браузер не разрешает сохранение — прогресс будет только в этой вкладке', kind: 'bad' }); }
    }
    send(cmd, args) {
      const now = Date.now();
      const r = E.command(this.w, this.pid, cmd, args || {}, now);
      this.flush();
      this.pushState(false);
      if (E.consumeDirty && E.consumeDirty(this.w).length) { this.lastSave = now; this.save(); }
      return Promise.resolve({ ok: r.ok, error: r.error, data: r.data });
    }
    close() { if (this.timer) clearInterval(this.timer); this.save(); }
  }

  window.Net = { OnlineNet: OnlineNet, LocalNet: LocalNet };
})();
