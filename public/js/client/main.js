/*
 * Королевства — запуск клиента: экран входа, игровой цикл, ввод, переключение видов.
 */
(function () {
  'use strict';
  const D = window.GameData, E = window.Engine, A = window.Art, UI = window.UI, City = window.City, WMap = window.WMap;
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* */ } };
  const lsDel = (k) => { try { localStorage.removeItem(k); } catch (e) { /* */ } };

  const G = window.G = {
    net: null, st: null, meta: null, timeOffset: 0, view: 'city', floaters: [],
    sound: lsGet('kg_sound') !== '0', lowGfx: lsGet('kg_low') === '1', labels: lsGet('kg_labels') !== '0', chatUnread: 0
  };
  const $ = (s) => document.querySelector(s);

  /* ------------------------------ иконки навигации ------------------------------ */
  const ICON = {
    map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 4v14M15 6v14" stroke="currentColor" stroke-width="2"/>',
    city: '<path d="M3 21V10l3-2v-3h2v2l4-3 4 3V5h2v3l3 2v11z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M10 21v-5h4v5" stroke="currentColor" stroke-width="2" fill="none"/>',
    crown: '<path d="M3 18L4 7l5 5 3-7 3 7 5-5 1 11z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    bag: '<path d="M5 8h14l-1 13H6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 8V6a3 3 0 016 0v2" fill="none" stroke="currentColor" stroke-width="2"/>',
    mug: '<path d="M5 6h10v14H5zM15 9h3a2 2 0 012 2v3a2 2 0 01-2 2h-3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 9h10" stroke="currentColor" stroke-width="2"/>',
    shield: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    mail: '<path d="M3 6h18v12H3z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 6l9 7 9-7" fill="none" stroke="currentColor" stroke-width="2"/>',
    scroll: '<path d="M6 4h11a2 2 0 012 2v12a2 2 0 01-2 2H7a2 2 0 01-2-2V6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 9h7M9 13h7" stroke="currentColor" stroke-width="2"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2"/>',
    market: '<path d="M12 3v17M5 7h14M7 20h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M5 7l-3 7a3 3 0 006 0zM19 7l-3 7a3 3 0 006 0z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'
  };
  const NAVK = { map: 'map', city: 'city', crown: 'cmds', bag: 'bag', mug: 'mug', market: 'market', shield: 'shield', mail: 'mail', scroll: 'scroll', chat: 'chat', menu: 'menu' };
  const svg = (k) => A.navIcon ? '<i class="nico"><img src="' + A.navIcon(NAVK[k] || k) + '" alt=""></i>' : '<svg viewBox="0 0 24 24" width="24" height="24">' + ICON[k] + '</svg>';
  function buildNav() {
    const nav = $('#nav');
    const items = [['toggleView', 'map', 'Карта', null, 'viewBtn'], ['open:cmds', 'crown', 'Командиры', 'cmds'], ['open:items', 'bag', 'Предметы'], ['open:tavern', 'mug', 'Таверна'],
      ['open:market', 'market', 'Рынок'], ['open:alliance', 'shield', 'Альянс', 'alliance'], ['open:mail', 'mail', 'Почта', 'mail'], ['open:quests', 'scroll', 'Задания', 'quests'], ['toggleChat', 'chat', 'Чат', 'chat'], ['moreMenu', 'menu', 'Ещё']];
    nav.innerHTML = items.map((it) => {
      const parts = it[0].split(':');
      return '<button ' + (it[4] ? 'id="' + it[4] + '" ' : '') + 'data-a="' + parts[0] + '"' + (parts[1] ? ' data-p="' + parts[1] + '"' : '') + '>' + svg(it[1]) + '<span>' + it[2] + '</span>' + (it[3] ? '<b class="badge" data-badge="' + it[3] + '" style="display:none"></b>' : '') + '</button>';
    }).join('');
  }
  UI.actions.toggleView = () => G.setView(G.view === 'city' ? 'map' : 'city');
  UI.actions.toggleChat = () => UI.toggleChat();
  UI.actions.moreMenu = () => $('#more').classList.toggle('show');
  UI.actions.moreOpen = (d) => { $('#more').classList.remove('show'); UI.open(d.p); };

  /* ------------------------------ звук ------------------------------ */
  let actx = null;
  G.sfx = function (kind) {
    if (!G.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const now = actx.currentTime;
      const notes = { build: [392, 523], train: [330, 440], chest: [523, 659, 784], march: [220, 294], collect: [660], battle: [110, 90], good: [523, 784], mail: [880] }[kind] || [440];
      notes.forEach((f, i) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = kind === 'battle' ? 'sawtooth' : 'triangle';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, now + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.12, now + i * 0.09 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.25);
        o.connect(g); g.connect(actx.destination);
        o.start(now + i * 0.09); o.stop(now + i * 0.09 + 0.3);
      });
    } catch (e) { /* без звука */ }
  };

  /* ============================== ЭКРАН ВХОДА ============================== */
  const CFG = window.KG_CONFIG || {};
  const isWeb = location.protocol === 'http:' || location.protocol === 'https:';
  const ssGet = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const ssDel = (k) => { try { sessionStorage.removeItem(k); } catch (e) { /* */ } };
  const L = { tab: 'offline', civ: 'rome', mode: 'login', err: ssGet('kg_kick') || '' };
  ssDel('kg_kick');
  // адрес сервера: из js/config.js, иначе тот, с которого открыта страница
  function defaultServer() {
    if (CFG.server) return CFG.server;
    if (isWeb) {
      if (/claude\.ai|claudeusercontent|anthropic/i.test(location.host)) return '';
      return location.host;
    }
    return 'localhost:8080';
  }
  // ws(s)://адрес/ws из того, что ввёл игрок: домен без порта → wss (TLS), локальный адрес или порт → ws
  function wsUrl(server) {
    let s = String(server || '').trim().replace(/\/+$/, '');
    if (/^https?:\/\//i.test(s)) s = s.replace(/^http/i, 'ws');
    if (/^wss?:\/\//i.test(s)) return /\/ws$/.test(s) ? s : s + '/ws';
    const host = s.split('/')[0];
    const local = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) || /^\d+\.\d+\.\d+\.\d+(:\d+)?$/.test(host);
    let secure = location.protocol === 'https:' || /:443$/.test(host) || (!local && !/:\d+$/.test(host));
    if (location.protocol === 'http:' && host === location.host) secure = false;
    return (secure ? 'wss://' : 'ws://') + s + (/\/ws$/.test(s) ? '' : '/ws');
  }
  G.wsUrl = wsUrl;
  const httpBase = (url) => url.replace(/^ws/i, 'http').replace(/\/ws$/, '');
  function civCards() {
    return '<div class="civs">' + Object.keys(D.CIVS).map((c) => {
      const cv = D.CIVS[c];
      const uu = Object.values(D.UNITS).filter((u) => u.civ === c && u.tier === 4)[0];
      return '<div class="civ ' + (L.civ === c ? 'on' : '') + '" data-civ="' + c + '"><img src="' + A.civEmblem(c) + '"><b>' + UI.esc(cv.name) + '</b><small>' +
        Object.keys(cv.bonus).map((k) => UI.effText(k, cv.bonus[k])).join('<br>') + '</small></div>';
    }).join('') + '</div>';
  }
  function civInfo() {
    const cv = D.CIVS[L.civ];
    const uu = Object.values(D.UNITS).filter((u) => u.civ === L.civ && u.tier === 4)[0];
    return '<div class="civinfo"><img src="' + A.portrait(cv.commander, 96) + '"><div><b>' + UI.esc(cv.name) + '</b> — «' + UI.esc(cv.motto) + '»<br>Стартовый командир: <b>' + UI.esc(D.COMMANDERS[cv.commander].name) + '</b>' +
      (uu ? '<br>Уникальные войска: <b>' + UI.esc(uu.name) + '</b> (IV–V тир)' : '<br><small class="muted">Без уникальных войск</small>') + '</div></div>';
  }
  function dbStatusHtml(srv) {
    const d = srv && srv.dbStatus;
    if (!d) return '';
    const addr = UI.esc(d.mysqlHost + ':' + d.mysqlPort);
    const ms = typeof d.latencyMs === 'number' ? ' (' + d.latencyMs + ' мс)' : '';
    let cls = 'warn', text = '';
    if (d.active === 'mysql' && d.connected) {
      cls = 'ok';
      text = 'БД: <b>MySQL ' + addr + '</b> — подключено' + ms;
    } else if (d.active === 'mysql' && !d.connected) {
      cls = 'bad';
      text = 'БД: <b>MySQL ' + addr + '</b> — нет связи' + (d.error ? ' (' + UI.esc(d.error) + ')' : '');
    } else if (d.configured && d.error) {
      cls = 'bad';
      const portNote = d.portReachable ? 'порт открыт' + ms + ', ' : 'порт недоступен, ';
      text = 'БД: <b>SQLite</b> (резерв) · MySQL <b>' + addr + '</b> — ' + portNote + UI.esc(d.error);
    } else if (d.portReachable) {
      cls = 'warn';
      const miss = d.missing && d.missing.length ? '; не заданы: ' + UI.esc(d.missing.join(', ')) : '';
      text = 'БД: <b>SQLite</b> · MySQL <b>' + addr + '</b> — порт открыт' + ms + miss;
    } else {
      cls = 'bad';
      text = 'БД: <b>SQLite</b> · MySQL <b>' + addr + '</b> — порт недоступен' + (d.error ? ': ' + UI.esc(d.error) : '');
    }
    return '<div class="dbstat ' + cls + '"><i></i><span>' + text + '</span><button type="button" class="dbretry" id="lDbCheck" title="Проверить доступность порта MySQL">' + (L.dbChecking ? '…' : '↻') + '</button></div>';
  }
  function renderLogin() {
    const el = $('#login');
    const save = window.Net.LocalNet.hasSave();
    if (CFG.onlineOnly) L.tab = 'online';
    let h = '<div class="lbox"><div class="logo"><h1>Королевства</h1><p>Стройте город, развивайте науку, собирайте командиров и сражайтесь за королевство</p></div>' +
      (CFG.onlineOnly ? '' : '<div class="tabs">' + '<button class="tab ' + (L.tab === 'online' ? 'on' : '') + '" data-ltab="online">' + (L.server ? 'Вход в королевство' : 'Сетевая игра') + '</button><button class="tab ' + (L.tab === 'offline' ? 'on' : '') + '" data-ltab="offline">Одиночная игра (без сервера)</button></div>');
    if (L.tab === 'offline') {
      if (save) h += '<div class="save"><div><b>' + UI.esc(save.name) + '</b><br><small>' + UI.esc(D.CIVS[save.civ] ? D.CIVS[save.civ].name : '') + ' · Ратуша ' + save.ch + '</small></div><button class="btn green big" id="lContinue">Продолжить</button></div><p class="muted c">или начните новое королевство (текущее сохранение будет удалено):</p>';
      h += '<input type="text" id="lName" maxlength="16" placeholder="Имя правителя" value="' + UI.esc(lsGet('kg_name') || '') + '"><h4>Выберите цивилизацию</h4>' + civCards() + civInfo() +
        '<button class="btn gold big" id="lStart">' + (save ? 'Новая игра' : 'Начать игру') + '</button><p class="muted small">Одиночная игра идёт прямо в браузере: королевство населяют правители под управлением ИИ. Прогресс сохраняется в этом браузере, время идёт и когда вкладка закрыта.</p>';
    } else {
      const srv = L.server ? L.server.host : (lsGet('kg_server') || defaultServer());
      const dbName = L.server && L.server.db === 'mysql' ? 'MySQL' : 'SQLite';
      if (L.server) h += '<div class="srvinfo"><div>Сервер королевства: <b>' + UI.esc(L.server.host) + '</b> · правителей: ' + L.server.players + ' · <span class="onl inline"><i></i>в игре сейчас: ' + L.server.online + '</span></div>' + dbStatusHtml(L.server) + (L.server.register === false ? '<div><b>Регистрация новых правителей временно закрыта</b></div>' : '') + '</div>';
      h += '<form id="lForm" autocomplete="on">' + (L.server ? '<input type="hidden" id="lServer" value="' + UI.esc(srv) + '">' : '<input type="text" id="lServer" placeholder="адрес сервера, например localhost:8080" value="' + UI.esc(srv) + '">') +
        '<div class="tabs small"><button type="button" class="tab ' + (L.mode === 'login' ? 'on' : '') + '" data-lmode="login">Вход</button><button type="button" class="tab ' + (L.mode === 'register' ? 'on' : '') + '" data-lmode="register">Регистрация</button></div>' +
        '<input type="text" id="lUser" name="username" autocomplete="username" maxlength="16" placeholder="Имя правителя" value="' + UI.esc(lsGet('kg_user') || '') + '">' +
        '<input type="password" id="lPass" name="password" autocomplete="' + (L.mode === 'register' ? 'new-password' : 'current-password') + '" placeholder="Пароль' + (L.mode === 'register' ? ' (от 6 символов)' : '') + '">' +
        (L.mode === 'register' ? '<input type="password" id="lPass2" autocomplete="new-password" placeholder="Повторите пароль"><h4>Цивилизация</h4>' + civCards() + civInfo() : '') +
        '<button type="submit" class="btn gold big" id="lOnline">' + (L.mode === 'register' ? 'Создать правителя' : 'Войти') + '</button></form>' +
        (L.mode === 'login' ? '<p class="muted small c">Нет учётной записи? <a href="#" data-lmode="register">Зарегистрируйтесь</a> — прогресс хранится на сервере в базе ' + dbName + '.</p>' : '<p class="muted small c">Имя и пароль хранятся на сервере (пароль — только в виде хэша). Весь прогресс сохраняется в базе ' + dbName + ' и доступен с любого устройства.</p>') +
        (L.server ? '' : CFG.server ? '<p class="muted small">Не удалось связаться с сервером игры. Проверьте интернет и попробуйте ещё раз.</p>' : '<p class="muted small">Для сетевой игры запустите сервер: <code>node server.js</code> (или <code>start-server.bat</code>) в папке игры и откройте <code>http://localhost:8080</code>.</p>');
    }
    if (L.err) h += '<p class="err">' + UI.esc(L.err) + '</p>';
    h += '<p class="credit">Данные основаны на Rise of Kingdoms Wiki (CC BY-SA). Фанатский проект, не связан с Lilith Games.</p></div>';
    el.innerHTML = h;
    el.classList.add('show');
    const dbBtn = $('#lDbCheck');
    if (dbBtn) dbBtn.onclick = () => {
      if (L.dbChecking) return;
      const keep = {}; ['lUser', 'lPass', 'lPass2'].forEach((id) => { const i = $('#' + id); if (i) keep[id] = i.value; });
      L.dbChecking = true;
      renderLogin();
      detectServer(true).then((srv) => {
        L.dbChecking = false;
        if (srv) L.server = srv;
        renderLogin();
        for (const id in keep) { const i = $('#' + id); if (i) i.value = keep[id]; }
      });
    };
    el.querySelectorAll('[data-ltab]').forEach((b) => b.onclick = () => { L.tab = b.dataset.ltab; L.err = ''; renderLogin(); });
    el.querySelectorAll('[data-lmode]').forEach((b) => b.onclick = (e) => { e.preventDefault(); const u = $('#lUser') ? $('#lUser').value : ''; L.mode = b.dataset.lmode; L.err = ''; renderLogin(); if ($('#lUser')) $('#lUser').value = u; });
    el.querySelectorAll('[data-civ]').forEach((b) => b.onclick = () => {
      L.civ = b.dataset.civ;
      const keep = {}; ['lName', 'lUser', 'lPass', 'lServer'].forEach((id) => { const i = $('#' + id); if (i) keep[id] = i.value; });
      renderLogin();
      for (const id in keep) { const i = $('#' + id); if (i) i.value = keep[id]; }
    });
    const cont = $('#lContinue');
    if (cont) cont.onclick = () => startOffline(null, null, true);
    const st = $('#lStart');
    if (st) st.onclick = () => {
      const name = $('#lName').value.trim();
      if (name.length < 2) { L.err = 'Введите имя (от 2 символов)'; renderLogin(); return; }
      lsSet('kg_name', name);
      const go = () => startOffline(name, L.civ, false);
      if (save) UI.confirm('Удалить текущее сохранение и начать заново?', go); else go();
    };
    const form = $('#lForm');
    if (form) form.onsubmit = (e) => {
      e.preventDefault();
      const user = $('#lUser').value.trim(), pass = $('#lPass').value;
      if (user.length < 3) { L.err = 'Введите имя (от 3 символов)'; renderLogin(); return; }
      if (L.mode === 'register') {
        if (pass.length < 6) { L.err = 'Пароль должен быть не короче 6 символов'; renderLogin(); $('#lUser').value = user; return; }
        if (pass !== $('#lPass2').value) { L.err = 'Пароли не совпадают'; renderLogin(); $('#lUser').value = user; return; }
      }
      const btn = $('#lOnline'); if (btn) { btn.disabled = true; btn.textContent = 'Подключение…'; }
      startOnline($('#lServer').value.trim(), L.mode, user, pass, L.civ);
    };
  }

  function startOffline(name, civ, cont) {
    const net = new window.Net.LocalNet();
    $('#login').innerHTML = '<div class="lbox"><h2>Загрузка королевства…</h2><p class="muted">' + (cont ? 'Просчитываем события за время вашего отсутствия' : 'Создаём мир, варваров и соседей') + '</p></div>';
    setTimeout(() => {
      try {
        if (cont) net.load(); else net.newGame(name, civ);
      } catch (e) { console.error(e); L.err = 'Не удалось загрузить сохранение: ' + e.message; renderLogin(); return; }
      attach(net);
    }, 30);
  }
  async function startOnline(server, mode, name, pass, civ) {
    if (!server) { L.err = 'Укажите адрес сервера'; renderLogin(); return; }
    lsSet('kg_server', server); lsSet('kg_user', name);
    const url = wsUrl(server);
    const net = new window.Net.OnlineNet(url);
    try { await net.connect(); } catch (e) { L.err = 'Не удалось подключиться к серверу ' + server + (CFG.server ? '. Проверьте интернет.' : '. Запущен ли node server.js?'); renderLogin(); return; }
    const r = await net.auth({ mode: mode, name: name, pass: pass, civ: civ });
    if (!r.ok) { L.err = r.error; net.close(); renderLogin(); return; }
    lsSet('kg_token', JSON.stringify({ url: url, token: r.token }));
    attach(net);
  }
  async function tryAutoLogin() {
    const t = lsGet('kg_token');
    if (!t || !(isWeb || CFG.server)) return false;
    try {
      const o = JSON.parse(t);
      if (isWeb && !CFG.server && o.url.indexOf(location.host) < 0) return false;
      if (CFG.server && o.url !== wsUrl(CFG.server)) return false;
      const net = new window.Net.OnlineNet(o.url);
      await net.connect();
      const r = await net.auth({ mode: 'token', token: o.token });
      if (!r.ok) { net.close(); if (r.banned) { lsDel('kg_token'); L.err = r.error; } return false; }
      L.tab = 'online';
      attach(net);
      return true;
    } catch (e) { return false; }
  }
  G.logout = async function () {
    if (G.net && G.net.mode === 'online') { try { await G.net.request('logout', {}); } catch (e) { /* */ } lsDel('kg_token'); }
    if (G.net) G.net.close();
    location.reload();
  };

  /* ============================== ПОДКЛЮЧЕНИЕ ============================== */
  function attach(net) {
    G.net = net;
    G.meta = net.meta;
    WMap.setMeta(G.meta);
    net.on('state', onState);
    net.on('event', onEvent);
    net.on('close', () => { if (net.mode === 'online') $('#conn').classList.add('show'); });
    net.on('open', () => $('#conn').classList.remove('show'));
    net.on('authfail', (err) => { lsDel('kg_token'); try { sessionStorage.setItem('kg_kick', err || 'Сессия завершена, войдите снова'); } catch (e) { /* */ } location.reload(); });
    // отключение администратором (бан, смена пароля, кик) — на экран входа с причиной
    net.on('kicked', (m) => {
      if (m.soft) { UI.toast(m.text, 'bad'); return; }
      lsDel('kg_token');
      try { sessionStorage.setItem('kg_kick', m.text || 'Вы отключены от сервера'); } catch (e) { /* */ }
      setTimeout(() => location.reload(), 200);
    });
    G.onlineN = net.online || (net.mode === 'online' ? 1 : 0);
    net.on('online', (n) => { G.onlineN = n; if (G.st) UI.renderHUD(); });
    $('#login').classList.remove('show');
    $('#hud').classList.remove('hidden');
    resize();
    if (!G.loopOn) { G.loopOn = true; requestAnimationFrame(loop); }
    setInterval(() => { UI.tickTimers(); if (G.st) { UI.renderQueuesLight(); } }, 250);
    setInterval(() => { if (G.st) UI.renderHUD(); }, 1000);
    setInterval(() => { if (G.view === 'map') G.fetchMap(false); }, 2000);
  }
  UI.renderQueuesLight = function () { /* таймеры обновляются UI.tickTimers */ };

  let firstState = true;
  function onState(p, now) {
    G.timeOffset = now - Date.now();
    const prev = G.st;
    G.st = p;
    if (firstState) {
      firstState = false;
      City.focus('cityhall');
      if (window.innerWidth < 700) { City.cam.z = 0.7; WMap.cam.z = 0.5; }
      WMap.centerOn(p.x, p.y);
    }
    UI.renderHUD();
    UI.refresh();
    if (prev && prev.alliance && !p.alliance && UI.chat.ch === 'alliance') UI.chat.ch = 'world';
  }
  function onEvent(ev) {
    if (!ev) return;
    if (ev.type === 'toast') { UI.toast(ev.text, ev.kind); if (ev.kind === 'good') G.sfx('good'); }
    else if (ev.type === 'chat') UI.onChat(ev.ch, ev.msg);
    else if (ev.type === 'mail') { if (ev.kind === 'report' || ev.kind === 'pm') UI.toast('✉ ' + ev.title, ev.kind === 'report' ? 'info' : 'good'); G.sfx('mail'); }
    else if (ev.type === 'battle') { WMap.flash(ev.x, ev.y, performance.now() / 1000); if (G.view === 'map') G.sfx('battle'); }
    else if (ev.type === 'help') { UI.renderBadges(); }
  }

  /* ============================== ЦИКЛ ============================== */
  const cv = $('#game');
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, DPR = 1;
  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
  }
  window.addEventListener('resize', resize);
  // высота плавающих панелей HUD → CSS-переменные (по ним раскладываются очереди, мини-карта, тосты)
  (function hudVars() {
    const root = document.documentElement.style;
    const upd = () => {
      const t = $('#hud-top'), n = $('#nav'), m = $('#maptools');
      if (t && t.offsetHeight) root.setProperty('--toph', Math.ceil(t.getBoundingClientRect().bottom) + 'px');
      if (n && n.offsetHeight) root.setProperty('--navh', Math.ceil(window.innerHeight - n.getBoundingClientRect().top) + 'px');
      if (m) root.setProperty('--mth', (m.offsetHeight || 0) + 'px');
    };
    if (window.ResizeObserver) { const ro = new ResizeObserver(upd); ['#hud-top', '#nav', '#maptools'].forEach((s) => { const e = $(s); if (e) ro.observe(e); }); }
    window.addEventListener('resize', upd);
    G.hudVars = upd;
    upd();
  })();
  let lastFrame = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (G.lowGfx && ts - lastFrame < 50) return;
    lastFrame = ts;
    if (!G.st) return;
    const t = ts / 1000;
    const now = UI.now();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    try {
      if (G.view === 'city') City.render(ctx, W, H, t, G.st, now);
      else WMap.render(ctx, W, H, t, G.st, now);
    } catch (e) { console.error(e); }
    // всплывающие числа
    G.floaters = G.floaters.filter((f) => t - f.t0 < 1.4);
    G.floaters.forEach((f) => {
      const k = (t - f.t0) / 1.4;
      ctx.globalAlpha = 1 - k;
      ctx.font = 'bold 18px Georgia, serif'; ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y - k * 50); ctx.fillStyle = f.col || '#ffe082'; ctx.fillText(f.text, f.x, f.y - k * 50);
      ctx.globalAlpha = 1;
    });
  }
  G.floater = function (x, y, text, col) { G.floaters.push({ x: x, y: y, text: text, col: col, t0: performance.now() / 1000 }); };

  /* ============================== ВИДЫ ============================== */
  G.setView = function (v) {
    G.view = v;
    document.body.classList.toggle('map', v === 'map');
    const b = $('#viewBtn');
    if (b) b.innerHTML = svg(v === 'city' ? 'map' : 'city') + '<span>' + (v === 'city' ? 'Карта' : 'Город') + '</span>';
    UI.mapPopup(null);
    WMap.sel = null;
    if (v === 'map') G.fetchMap(true);
    else WMap.tpMode = null;
  };
  G.mapGoto = function (x, y, select) {
    if (G.view !== 'map') G.setView('map');
    WMap.centerOn(x, y);
    G.fetchMap(true).then(() => {
      if (select) {
        const s = WMap.toScreen(x, y, W, H);
        const sel = WMap.pick(s[0], s[1], W, H);
        WMap.sel = sel;
        UI.mapPopup(sel, s[0], s[1]);
      }
    });
  };
  let fetching = false, lastFetch = 0;
  G.fetchMap = async function (force) {
    if (!G.net || fetching) return;
    const now = Date.now();
    if (!force && now - lastFetch < 1500) return;
    fetching = true; lastFetch = now;
    const c = WMap.centerTile(W, H);
    const span = Math.min(90, Math.max(40, Math.round(64 / WMap.cam.z)));
    const r = await G.net.send('map', { x: c[0] - Math.round(span / 2), y: c[1] - Math.round(span / 2), w: span, h: span });
    fetching = false;
    if (r.ok) {
      WMap.data = r.data;
      // обновляем выделение
      if (WMap.sel && WMap.sel.obj) {
        const o = r.data.objs.find((q) => q.id === WMap.sel.obj.id);
        if (!o) { WMap.sel = null; UI.mapPopup(null); }
      }
    }
  };

  /* ============================== ВВОД ============================== */
  const ptrs = new Map();
  let drag = null, pinch = null;
  cv.addEventListener('pointerdown', (e) => {
    cv.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false };
    if (ptrs.size === 2) { const p = [...ptrs.values()]; pinch = { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), z: cam().z }; drag = null; }
    $('#more').classList.remove('show');
  });
  cv.addEventListener('pointermove', (e) => {
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && ptrs.size === 2) {
      const p = [...ptrs.values()];
      const d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      cam().z = pinch.z * d / pinch.d; clampCam();
      return;
    }
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 6) drag.moved = true;
      if (drag.moved) { const c = cam(); c.x -= dx / c.z; c.y -= dy / c.z; clampCam(); }
      drag.x = e.clientX; drag.y = e.clientY;
      if (drag.moved && G.view === 'map') UI.mapPopup(null);
      return;
    }
    hover(e.clientX, e.clientY);
  });
  const up = (e) => {
    ptrs.delete(e.pointerId);
    if (pinch && ptrs.size < 2) { pinch = null; drag = null; return; }
    if (drag && !drag.moved) click(e.clientX, e.clientY);
    if (drag && drag.moved && G.view === 'map') G.fetchMap(false);
    drag = null;
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); drag = null; pinch = null; });
  cv.addEventListener('wheel', (e) => {
    e.preventDefault();
    const c = cam();
    const before = [(e.clientX - W / 2) / c.z + c.x, (e.clientY - H / 2) / c.z + c.y];
    c.z *= e.deltaY < 0 ? 1.12 : 1 / 1.12;
    clampCam();
    c.x = before[0] - (e.clientX - W / 2) / c.z; c.y = before[1] - (e.clientY - H / 2) / c.z;
    clampCam();
  }, { passive: false });
  function cam() { return G.view === 'city' ? City.cam : WMap.cam; }
  function clampCam() { if (G.view === 'city') City.clampCam(); else WMap.clampCam(); }
  function hover(x, y) {
    if (!G.st) return;
    if (G.view === 'city') {
      const h = City.hit(x, y, W, H);
      City.hover = h && h.building ? h.building : null;
      cv.style.cursor = h ? 'pointer' : 'grab';
    } else {
      WMap.hoverTile = WMap.toTile(x, y, W, H);
      $('#coords').textContent = 'X ' + WMap.hoverTile[0] + '  Y ' + WMap.hoverTile[1];
    }
  }
  async function click(x, y) {
    if (!G.st) return;
    if (UI.chat.open && window.innerWidth < 700) { UI.toggleChat(false); return; }
    if (G.view === 'city') {
      const h = City.hit(x, y, W, H);
      if (!h) return;
      if (h.bubble) {
        const b = h.bubble;
        if (b.kind === 'collect') {
          const r = await G.net.send('collect', { bid: b.key });
          if (r.ok && r.data.amount) { G.floater(b.x, b.y - 10, '+' + E.fmt(r.data.amount)); G.sfx('collect'); }
        } else if (b.kind === 'train') UI.open('train', { type: G.st.b[b.key].t });
        else if (b.kind === 'research') UI.open('academy');
        else if (b.kind === 'heal') UI.open('hospital');
        else if (b.kind === 'tavern') UI.open('tavern');
        return;
      }
      const b = h.building;
      if (b.empty) { UI.open('building', { type: b.t }); return; }
      UI.open('building', { key: b.key });
    } else {
      if (WMap.tpMode) {
        const t = WMap.toTile(x, y, W, H);
        if (!WMap.canPlace(t[0], t[1])) { UI.toast('Здесь нельзя разместить город', 'bad'); return; }
        const item = WMap.tpMode;
        UI.confirm('Переместить город в (' + t[0] + ', ' + t[1] + ')?', async () => {
          const r = await UI.send('useItem', { item: item, x: t[0], y: t[1] }, 'Город перемещён!');
          if (r.ok) { WMap.tpMode = null; G.fetchMap(true); }
        });
        return;
      }
      const sel = WMap.pick(x, y, W, H);
      WMap.sel = sel;
      UI.mapPopup(sel, x, y);
    }
  }
  // мини-карта
  $('#minimap').addEventListener('click', (e) => {
    const r = e.target.getBoundingClientRect();
    const k = e.target.width / r.width;
    const t = WMap.miniToTile((e.clientX - r.left) * k, (e.clientY - r.top) * k);
    WMap.centerOn(Math.max(0, Math.min(G.meta.size - 1, t[0])), Math.max(0, Math.min(G.meta.size - 1, t[1])));
    G.fetchMap(true);
  });

  // делегирование кликов интерфейса
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-a]');
    if (!el || el.disabled) return;
    if (el.closest('#login')) return;
    const fn = UI.actions[el.dataset.a];
    if (!fn) return;
    if (el.tagName !== 'INPUT') e.preventDefault();
    e.stopPropagation();
    fn(el.dataset, el, e);
  });
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (!t || !t.dataset) return;
    if (t.dataset.a2 && UI.inputs[t.dataset.a2]) UI.inputs[t.dataset.a2](t);
    else if (t.dataset.mt && UI.inputs.mt) UI.inputs.mt(t);
  });
  document.addEventListener('submit', (e) => {
    const f = e.target;
    if (f.dataset.form === 'chat') { e.preventDefault(); UI.submitChat(); }
  });
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') UI.close(); });
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') { if (e.key === 'Escape') e.target.blur(); return; }
    if (!G.st) return;
    if (e.key === 'Escape') { if ($('#confirm').classList.contains('show')) $('#confirm').classList.remove('show'); else if (UI.cur) UI.close(); else if (WMap.tpMode) WMap.tpMode = null; else UI.mapPopup(null); }
    else if (e.key === 'm' || e.key === 'ь') G.setView(G.view === 'city' ? 'map' : 'city');
    else if (e.key === 'Enter') UI.toggleChat(true);
  });
  // панель инструментов карты
  UI.actions.mapHome = () => { WMap.centerOn(G.st.x, G.st.y); G.fetchMap(true); };
  UI.actions.mapGo = () => {
    const x = +$('#gotoX').value, y = +$('#gotoY').value;
    if (Number.isFinite(x) && Number.isFinite(y)) G.mapGoto(Math.max(0, Math.min(G.meta.size - 1, x)), Math.max(0, Math.min(G.meta.size - 1, y)), true);
  };
  UI.actions.zoomIn = () => { cam().z *= 1.25; clampCam(); };
  UI.actions.zoomOut = () => { cam().z /= 1.25; clampCam(); };

  /* ============================== СТАРТ ============================== */
  buildNav();
  $('#maptools').innerHTML = '<button class="btn small" data-a="mapHome" title="К моему городу">⌂ Домой</button>' +
    '<span class="mt-go">X <input id="gotoX" type="number" min="0"> Y <input id="gotoY" type="number" min="0"><button class="btn small" data-a="mapGo">➤</button></span>' +
    '<span class="mt-find">Варвары <select id="findLvl">' + Array.from({ length: D.BARB_MAX }, (_, i) => '<option value="' + (i + 1) + '">' + (i + 1) + '</option>').join('') + '</select><button class="btn small" data-a="findBarb">Найти</button></span>' +
    '<span class="mt-find">' + ['food', 'wood', 'stone', 'gold', 'gems'].map((r) => '<button class="btn small icon" data-a="findNode" data-res="' + r + '" title="Найти: ' + D.NODES[r].name + '"><img class="ri" src="' + A.resIcon(r) + '"></button>').join('') + '</span>';
  $('#zoom').innerHTML = '<button class="btn small" data-a="zoomIn">+</button><button class="btn small" data-a="zoomOut">−</button>';
  $('#more').innerHTML = [['army', 'Армия'], ['ranking', 'Рейтинг'], ['shop', 'Лавка'], ['vip', 'VIP'], ['profile', 'Правитель'], ['cityinfo', 'Обзор города'], ['settings', 'Настройки']].map((m) => '<button data-a="moreOpen" data-p="' + m[0] + '">' + m[1] + '</button>').join('');
  resize();
  // если страница открыта с нашего сервера — сразу показываем вход и регистрацию
  async function detectServer(forceCheck) {
    const srv = defaultServer();
    if (!srv || !(isWeb || CFG.server)) return null;
    const base = CFG.server ? httpBase(wsUrl(CFG.server)) : '';
    try {
      const r = await fetch(base + '/api/status' + (forceCheck ? '?check=1' : ''), { cache: 'no-store' });
      if (!r.ok) return null;
      const j = await r.json();
      return j && j.server ? Object.assign(j, { host: CFG.server || location.host }) : null;
    } catch (e) { return null; }
  }
  detectServer().then((srv) => {
    L.server = srv;
    L.tab = srv || CFG.onlineOnly ? 'online' : 'offline';
    return tryAutoLogin();
  }).then((ok) => { if (!ok) renderLogin(); });
})();
