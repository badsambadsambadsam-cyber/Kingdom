/*
 * Королевства — интерфейс (часть 1): ядро окон, HUD, очереди, здания, обучение, академия, госпиталь, ускорения.
 */
(function () {
  'use strict';
  const D = window.GameData, E = window.Engine, A = window.Art;
  const fmt = E.fmt, fmtTime = E.fmtTime;
  const UI = { cur: null, panels: {}, actions: {} };
  window.UI = UI;

  /* ------------------------------ утилиты ------------------------------ */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  UI.esc = esc;
  UI.$ = (s, el) => (el || document).querySelector(s);
  UI.$$ = (s, el) => Array.prototype.slice.call((el || document).querySelectorAll(s));
  UI.now = () => Date.now() + (window.G ? G.timeOffset : 0);
  UI.pl = () => Object.assign({}, G.st, { alliance: G.st.alliance ? G.st.alliance.id : null });
  // «мир» для расчётов на клиенте: альянс и скорости сервера из админки
  UI.fw = () => ({ alliances: G.st.alliance ? { [G.st.alliance.id]: {} } : {}, cfg: G.st.gs || null });
  UI.bon = () => E.bonuses(UI.fw(), UI.pl(), UI.now());
  const resIco = (k, cls) => '<img class="ri ' + (cls || '') + '" src="' + A.resIcon(k) + '" alt="">';
  UI.resIco = resIco;
  UI.costHtml = function (cost, mult) {
    mult = mult || 1;
    let h = '<div class="cost">';
    for (const k of D.RES_KEYS) {
      const v = Math.round((cost[k] || 0) * mult);
      if (!v) continue;
      const ok = (G.st.res[k] || 0) >= v;
      h += '<span class="chip ' + (ok ? '' : 'bad') + '">' + resIco(k) + fmt(v) + (ok ? '' : ' <small>/ ' + fmt(G.st.res[k]) + '</small>') + '</span>';
    }
    return h + '</div>';
  };
  UI.reqHtml = function (reqs) {
    if (!reqs || !reqs.length) return '';
    return '<ul class="reqs">' + reqs.map((r) => '<li class="' + (r.ok ? 'ok' : 'no') + '">' + (r.ok ? '✔' : '✘') + ' ' + esc(r.text) + '</li>').join('') + '</ul>';
  };
  UI.timer = function (end, start) {
    const now = UI.now();
    const k = Math.max(0, Math.min(1, (now - start) / Math.max(1, end - start)));
    return '<div class="tbar"><i data-ps="' + start + '" data-pe="' + end + '" style="width:' + (k * 100) + '%"></i><span class="timer" data-end="' + end + '">' + fmtTime((end - now) / 1000) + '</span></div>';
  };
  UI.btn = function (label, act, data, cls, disabled) {
    let attrs = '';
    for (const k in (data || {})) attrs += ' data-' + k + '="' + esc(data[k]) + '"';
    return '<button class="btn ' + (cls || '') + '" data-a="' + act + '"' + attrs + (disabled ? ' disabled' : '') + '>' + label + '</button>';
  };
  UI.gemBtn = function (n, act, data, label) { return UI.btn((label || '') + ' ' + n + ' <img class="ri" src="' + A.resIcon('gems') + '">', act, data, 'gem', G.st.res.gems < n); };
  UI.unitName = function (id) {
    if (D.UNITS[id]) return D.UNITS[id].name;
    const m = /^barb_(inf|arc)(\d)$/.exec(id);
    if (m) return 'Варвары: ' + (m[1] === 'inf' ? 'пехота' : 'стрелки') + ' ' + ['I', 'II', 'III', 'IV', 'V'][+m[2]];
    return id;
  };
  UI.itemSlot = function (id, n, act, data) {
    const it = D.ITEMS[id];
    let attrs = '';
    for (const k in (data || {})) attrs += ' data-' + k + '="' + esc(data[k]) + '"';
    return '<div class="islot" ' + (act ? 'data-a="' + act + '"' : '') + attrs + ' title="' + esc(it ? it.name : id) + '"><img src="' + A.itemIcon(id) + '"><b>' + (n > 1 ? fmt(n) : n === 1 ? '1' : '') + '</b></div>';
  };
  UI.troopTable = function (tr, extra) {
    const ids = Object.keys(tr || {}).filter((k) => tr[k] > 0);
    if (!ids.length) return '<p class="muted">—</p>';
    return '<div class="troops">' + ids.map((id) => '<div class="trow">' + (D.UNITS[id] ? '<img src="' + A.unitIcon(id) + '">' : '<span class="barbic">⚔</span>') + '<span>' + esc(UI.unitName(id)) + '</span><b>' + fmt(tr[id]) + '</b>' + (extra ? extra(id) : '') + '</div>').join('') + '</div>';
  };
  UI.effText = function (eff, v) {
    if (eff === 'unit' || eff === 'unlock') return D.EFFECT_NAMES[eff];
    return (D.EFFECT_NAMES[eff] || eff) + ' ' + (D.FLAT_EFFECTS[eff] ? '+' + v : '+' + (Math.round(v * 10) / 10) + '%');
  };

  /* ------------------------------ окна ------------------------------ */
  UI.open = function (name, opts) {
    UI.cur = { name: name, opts: opts || {} };
    UI.render(true);
  };
  UI.close = function () {
    UI.cur = null;
    const m = UI.$('#modal');
    m.classList.remove('show');
    m.innerHTML = '';
  };
  UI.back = function () { if (UI.cur && UI.cur.prev) { const p = UI.cur.prev; UI.cur = p; UI.render(true); } else UI.close(); };
  UI.go = function (name, opts) { const prev = UI.cur; UI.cur = { name: name, opts: opts || {}, prev: prev }; UI.render(true); };
  /* ---------- morph: точечное обновление DOM без пересоздания (нет мерцания) ---------- */
  function syncAttrs(a, b) {
    const ba = b.attributes, aa = a.attributes;
    // у <details> атрибут open управляется пользователем — не трогаем его при обновлении
    const skip = a.tagName === 'DETAILS' ? 'open' : null;
    for (let i = aa.length - 1; i >= 0; i--) { const n = aa[i].name; if (n !== skip && !b.hasAttribute(n)) a.removeAttribute(n); }
    for (let i = 0; i < ba.length; i++) { const n = ba[i].name, v = ba[i].value; if (n !== skip && a.getAttribute(n) !== v) a.setAttribute(n, v); }
    if (a.tagName === 'INPUT' || a.tagName === 'SELECT' || a.tagName === 'TEXTAREA') {
      const focused = document.activeElement === a;
      if (a.type === 'checkbox' || a.type === 'radio') { if (!focused) a.checked = b.hasAttribute('checked'); }
      else if (!focused && !a.dataset.keep && b.hasAttribute('value') && a.value !== b.getAttribute('value')) a.value = b.getAttribute('value');
    }
  }
  function patchChildren(a, b) {
    const an = Array.prototype.slice.call(a.childNodes), bn = Array.prototype.slice.call(b.childNodes);
    for (let i = 0; i < bn.length; i++) {
      const nb = bn[i], na = an[i];
      if (!na) { a.appendChild(nb); continue; }
      if (na.nodeType !== nb.nodeType || na.nodeName !== nb.nodeName || (na.nodeType === 1 && na.getAttribute('data-k') !== nb.getAttribute('data-k'))) { a.replaceChild(nb, na); continue; }
      if (na.nodeType === 3 || na.nodeType === 8) { if (na.nodeValue !== nb.nodeValue) na.nodeValue = nb.nodeValue; continue; }
      if (na.nodeType !== 1) continue;
      syncAttrs(na, nb);
      if (na.hasAttribute('data-nomorph')) continue;
      if (na.tagName === 'TEXTAREA') continue;
      patchChildren(na, nb);
    }
    for (let i = bn.length; i < an.length; i++) if (an[i].parentNode === a) a.removeChild(an[i]);
  }
  UI.morph = function (el, html) {
    if (!el) return;
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    patchChildren(el, tpl.content);
  };

  // защита от повторного входа: панель может отправить запрос во время отрисовки,
  // а офлайн-сервер ответит синхронно новым состоянием → ещё одна отрисовка
  let inRender = false, again = false;
  UI.render = function (fresh) {
    if (inRender) { again = true; return; }
    inRender = true;
    try { renderNow(fresh); } finally { inRender = false; }
    if (again) { again = false; setTimeout(() => { if (UI.cur) UI.render(false); }, 0); }
  };
  function renderNow(fresh) {
    const m = UI.$('#modal');
    if (!UI.cur || !G.st) return;
    const P = UI.panels[UI.cur.name];
    if (!P) return;
    let html;
    try { html = P.render(UI.cur.opts); } catch (e) { console.error(e); html = '<p>Ошибка интерфейса: ' + esc(e.message) + '</p>'; }
    if (html == null) { UI.close(); return; }
    if (!UI.cur) return;
    const title = typeof P.title === 'function' ? P.title(UI.cur.opts) : P.title;
    const head = (UI.cur.prev ? '<button class="pback" data-a="back">‹</button>' : '') + '<h2>' + title + '</h2><button class="pclose" data-a="close">✕</button>';
    const panel = m.querySelector('.panel');
    const key = UI.cur.name + '|' + (P.cls || '');
    if (!panel || panel.dataset.pk !== key || !m.classList.contains('show')) {
      m.innerHTML = '<div class="panel ' + (P.cls || '') + '" data-pk="' + esc(key) + '"><div class="phead">' + head + '</div><div class="pbody">' + html + '</div></div>';
      m.classList.add('show');
    } else {
      UI.morph(panel.querySelector('.phead'), head);
      const body = panel.querySelector('.pbody');
      UI.morph(body, html);
      if (fresh && body) body.scrollTop = 0;
    }
    UI.tickTimers();
  }
  UI.refresh = function () {
    if (!UI.cur) return;
    const P = UI.panels[UI.cur.name];
    if (P && P.live === false) return;
    UI.render(false);
  };

  // команды на сервер
  UI.send = async function (cmd, args, okMsg) {
    const r = await G.net.send(cmd, args);
    if (!r.ok) {
      if (r.data && r.data.missing && r.error === 'Недостаточно ресурсов') UI.toast('Недостаточно ресурсов: ' + Object.keys(r.data.missing).map((k) => D.RESOURCES[k].name + ' ' + fmt(r.data.missing[k])).join(', '), 'bad');
      else UI.toast(r.error || 'Ошибка', 'bad');
    } else if (okMsg) UI.toast(okMsg, 'good');
    return r;
  };

  /* ------------------------------ уведомления ------------------------------ */
  UI.toast = function (text, kind) {
    const box = UI.$('#toasts');
    if (!box) return;
    if (box.children.length > 4) box.removeChild(box.firstChild);
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.textContent = text;
    box.appendChild(el);
    setTimeout(() => el.classList.add('out'), 3800);
    setTimeout(() => el.remove(), 4400);
  };
  UI.confirm = function (text, yes) {
    const m = UI.$('#confirm');
    m.innerHTML = '<div class="cbox"><p>' + text + '</p><div class="row">' + UI.btn('Да', 'cyes', {}, 'green') + UI.btn('Отмена', 'cno', {}, '') + '</div></div>';
    m.classList.add('show');
    UI._confirmYes = yes;
  };
  UI.actions.cyes = function () { UI.$('#confirm').classList.remove('show'); if (UI._confirmYes) UI._confirmYes(); };
  UI.actions.cno = function () { UI.$('#confirm').classList.remove('show'); };
  UI.actions.close = () => UI.close();
  UI.actions.back = () => UI.back();
  UI.actions.go = (d) => UI.go(d.p, d.o ? JSON.parse(d.o) : {});
  UI.actions.open = (d) => UI.open(d.p, d.o ? JSON.parse(d.o) : {});

  // таймеры
  UI.tickTimers = function () {
    const now = UI.now();
    document.querySelectorAll('.timer[data-end]').forEach((el) => { el.textContent = fmtTime((+el.dataset.end - now) / 1000); });
    document.querySelectorAll('[data-pe]').forEach((el) => {
      const s = +el.dataset.ps, e = +el.dataset.pe;
      el.style.width = (Math.max(0, Math.min(1, (now - s) / Math.max(1, e - s))) * 100) + '%';
    });
  };

  /* ================================ HUD ================================ */
  UI.renderHUD = function () {
    const st = G.st;
    if (!st) return;
    const now = UI.now();
    const top = UI.$('#hud-top');
    const ap = E.apNow({ ap: st.apStored, apAt: st.apAt }, now);
    const prod = E.productionPerHour(UI.fw(), UI.pl(), now);
    let res = '';
    for (const k of D.RES_KEYS) res += '<div class="rchip" data-a="open" data-p="items" data-o=\'{"cat":"res","res":"' + k + '"}\' title="' + D.RESOURCES[k].name + ': ' + fmt(st.res[k]) + ' (+' + fmt(prod[k]) + '/ч)">' + resIco(k) + '<span>' + fmt(st.res[k]) + '</span></div>';
    res += '<div class="rchip gem" data-a="open" data-p="shop">' + resIco('gems') + '<span>' + fmt(st.res.gems) + '</span><em>+</em></div>';
    const cmdId = Object.keys(st.cmds)[0];
    UI.morph(top,
      '<div class="ava" data-a="open" data-p="profile"><img src="' + A.civEmblem(st.civ) + '"><div class="ainfo"><b>' + esc(st.name) + '</b><span>⚔ ' + fmt(st.power) + '</span></div>' +
      '<div class="vip" data-a="open" data-p="vip">VIP ' + st.vipLvl + '</div></div>' +
      '<div class="apbar" title="Очки действий: ' + ap + '/1000"><i style="width:' + Math.min(100, ap / 10) + '%"></i><span>ОД ' + ap + '</span></div>' +
      (st.shield > now ? '<div class="shield" title="Щит мира">🛡 <span class="timer" data-end="' + st.shield + '">' + fmtTime((st.shield - now) / 1000) + '</span></div>' : '') +
      (G.net && G.net.mode === 'online' ? '<div class="onl" data-a="open" data-p="online" title="Игроки в сети"><i></i><span>' + (G.onlineN || 1) + '</span><small>онлайн</small></div>' : '') +
      '<div class="res">' + res + '</div>');
    // на узком экране большие числа могут не влезть — тогда чуть ужимаем шрифт
    const rs = top.querySelector('.res');
    if (rs) { rs.classList.remove('tight'); if ([...rs.children].some((c) => c.scrollWidth > c.clientWidth + 1)) rs.classList.add('tight'); }
    UI.renderQueues();
    UI.renderBadges();
    UI.renderQuestRibbon();
    // тревога
    const al = UI.$('#alarm');
    const inc = (st.incoming || []).filter((x) => x.kind !== 'scout');
    if (inc.length) { UI.morph(al, '⚠ На вас идёт атака: ' + esc(inc[0].name) + ' — <span class="timer" data-end="' + inc[0].t1 + '">' + fmtTime((inc[0].t1 - now) / 1000) + '</span>'); al.classList.add('show'); }
    else al.classList.remove('show');
  };
  UI.renderBadges = function () {
    const st = G.st;
    const unread = st.mail.filter((m) => !m.read).length;
    const setB = (id, n) => { const el = UI.$('#nav [data-badge="' + id + '"]'); if (el) { el.textContent = n > 0 ? (n > 99 ? '99+' : n) : ''; el.style.display = n > 0 ? '' : 'none'; } };
    setB('mail', unread);
    let q = 0;
    D.QUESTS.forEach((qq) => { if (!st.quests[qq[0]] && E.questProgress(null, UI.pl(), qq) >= qq[4]) q++; });
    D.DAILY_CHESTS.forEach((c, i) => { if (!st.daily.claimed.includes(i) && st.dailyPts >= c[0]) q++; });
    setB('quests', q);
    setB('alliance', st.alliance ? st.alliance.helps.length + (st.rallies || []).filter((r) => !r.launched && !r.joined).length : 0);
    setB('chat', G.chatUnread || 0);
    let cmdUp = 0;
    for (const id in st.cmds) { const tp = E.talentPoints(st.cmds[id]); if (tp.free > 0) cmdUp++; }
    setB('cmds', cmdUp);
  };
  UI.renderQuestRibbon = function () {
    const st = G.st;
    const el = UI.$('#quest-ribbon');
    const q = D.QUESTS.find((qq) => !st.quests[qq[0]]);
    if (!q) { el.style.display = 'none'; return; }
    const pr = E.questProgress(null, UI.pl(), q);
    const done = pr >= q[4];
    el.style.display = '';
    el.className = done ? 'done' : '';
    UI.morph(el, '<span class="qi">' + (done ? '✔' : '📜') + '</span><span>' + esc(q[1]) + '</span><small>' + (done ? 'Получить награду' : fmt(Math.min(pr, q[4])) + '/' + fmt(q[4])) + '</small>');
    el.dataset.a = done ? 'claimQuest' : 'questGo';
    el.dataset.id = q[0];
  };
  UI.actions.questGo = function (d) {
    const q = D.QUESTS.find((x) => x[0] === d.id);
    if (!q) return;
    if (q[2] === 'building') {
      G.setView('city');
      const st = G.st;
      const key = Object.keys(st.b).find((k) => st.b[k].t === q[3]);
      if (key) { window.City.focus(q[3]); UI.open('building', { key: key }); }
      else { window.City.focus(q[3]); UI.open('building', { type: q[3] }); }
    } else if (q[2] === 'tech') UI.open('academy', { tree: D.TECHS[q[3]].tree, sel: q[3] });
    else if (q[2] === 'trained' || q[2] === 'trainedAll') UI.open('train', { type: 'barracks' });
    else if (q[2] === 'barbs' || q[2] === 'barbLevel') { G.setView('map'); UI.actions.findBarb({}); }
    else if (q[2] === 'gathered') { G.setView('map'); UI.open('quests'); }
    else if (q[2] === 'alliance') UI.open('alliance');
    else if (q[2] === 'cmdlevel') UI.open('cmds');
    else UI.open('quests');
  };

  /* ------------------------------ очереди ------------------------------ */
  UI.queuesCollapsed = (function () {
    try { return localStorage.getItem('kg_qcol') === '1'; } catch (e) { return false; }
  })();
  UI.syncQueuesToggle = function (activeCount) {
    const box = UI.$('#queues-box');
    const btn = UI.$('#queues-toggle');
    if (!box || !btn) return;
    const col = !!UI.queuesCollapsed;
    box.classList.toggle('collapsed', col);
    const arr = btn.querySelector('.qarr');
    if (arr) arr.textContent = col ? '▶' : '◀';
    const tip = col ? 'Развернуть панель очередей' : 'Свернуть панель очередей';
    btn.title = tip;
    btn.setAttribute('aria-label', tip);
    btn.setAttribute('aria-expanded', col ? 'false' : 'true');
    const cnt = btn.querySelector('.qcnt');
    if (cnt && typeof activeCount === 'number') {
      cnt.style.display = col && activeCount > 0 ? '' : 'none';
      cnt.textContent = activeCount > 0 ? String(activeCount) : '';
    }
  };
  UI.actions.toggleQueues = function () {
    UI.queuesCollapsed = !UI.queuesCollapsed;
    try { localStorage.setItem('kg_qcol', UI.queuesCollapsed ? '1' : '0'); } catch (e) {}
    UI.syncQueuesToggle(UI._lastActiveQueues || 0);
  };
  UI.renderQueues = function () {
    const st = G.st;
    const el = UI.$('#queues');
    let h = '';
    let activeCount = 0;
    const row = (icon, label, q, target, extra) => {
      activeCount++;
      const helpAsked = st.alliance && st.alliance.myHelps.includes(target);
      return '<div class="qrow" data-a="open" data-p="speedup" data-o=\'' + JSON.stringify({ target: target }) + '\'><img src="' + icon + '"><div class="qinfo"><span>' + esc(label) + '</span>' + UI.timer(q.end, q.start) + '</div>' +
        (st.alliance && !helpAsked ? '<button class="qbtn help" data-a="askHelp" data-target="' + target + '" title="Помощь альянса">🤝</button>' : '') +
        '<button class="qbtn" title="Ускорить">⚡</button>' + (extra || '') + '</div>';
    };
    for (let i = 0; i < st.builders; i++) {
      const q = st.bq[i];
      if (q) h += row(A.buildingIcon(q.t, D.CIVS[st.civ].color), D.BUILDINGS[q.t].name + ' → ' + q.to, q, 'build:' + q.bid);
      else h += '<div class="qrow idle" data-a="idleBuilder"><span class="qic">🔨</span><div class="qinfo"><span>Строитель ' + (i + 1) + ' свободен</span></div></div>';
    }
    if (st.builders < 2) h += '<div class="qrow idle small" data-a="open" data-p="buildershut"><span class="qic">🔒</span><div class="qinfo"><span>Нанять 2-го строителя</span></div></div>';
    if (st.rq) h += row(A.techIcon(st.rq.id), D.TECHS[st.rq.id].name + ' ' + st.rq.to, st.rq, 'research');
    else if (E.lvl(st, 'academy')) h += '<div class="qrow idle" data-a="open" data-p="academy"><span class="qic">📖</span><div class="qinfo"><span>Академия простаивает</span></div></div>';
    for (const bt in st.tq) { const q = st.tq[bt]; h += row(A.unitIcon(q.unit), D.UNITS[q.unit].name + ' ×' + fmt(q.n), q, 'train:' + bt); }
    if (st.hq) h += row(A.simpleIcon('heart', '#e57373'), 'Лечение', st.hq, 'heal');
    st.marches.forEach((m) => {
      activeCount++;
      const rl = m.rally ? (st.rallies || []).find((r) => r.id === m.rally) : null;
      const label = { attack: 'Атака', gather: 'Сбор ресурсов', scout: 'Разведка', rallyjoin: 'Сбор альянса' }[m.kind] + ' · ' + ({ go: m.kind === 'rallyjoin' ? 'к лидеру' : 'в пути', gather: 'собирает', back: 'возврат', camp: 'ожидание', inrally: 'в бою' }[m.st] || '');
      let end = m.st === 'gather' ? m.gEnd : m.t1, start = m.st === 'gather' ? m.gStart : m.t0;
      if (m.st === 'camp' && rl) { end = rl.launch; start = m.t0; }
      if (m.st === 'inrally' && rl) { end = rl.arrive || rl.launch; start = rl.launch; }
      h += '<div class="qrow march" data-a="mapGoto" data-x="' + Math.round(m.x1) + '" data-y="' + Math.round(m.y1) + '"><img src="' + (m.cmd ? A.portrait(m.cmd, 64) : A.simpleIcon('eye', '#90caf9')) + '"><div class="qinfo"><span>' + label + '</span>' + UI.timer(end, start) + '</div>' +
        (m.st !== 'back' && m.st !== 'inrally' && !(m.st === 'camp' && rl && rl.pid === st.id) ? '<button class="qbtn" data-a="recall" data-id="' + m.id + '" title="Отозвать">↩</button>' : '') + '</div>';
    });
    UI._lastActiveQueues = activeCount;
    UI.morph(el, h);
    UI.syncQueuesToggle(activeCount);
  };
  UI.actions.askHelp = (d) => UI.send('askHelp', { target: d.target }, 'Запрос помощи отправлен');
  UI.actions.recall = (d) => UI.send('recall', { id: d.id }, 'Отряд возвращается');
  UI.actions.idleBuilder = function () {
    // предложить, что улучшить: ратушу или требование
    const st = G.st;
    const chk = E.buildCheck(UI.fw(), UI.pl(), 'cityhall', 'cityhall', UI.now());
    G.setView('city');
    if (!chk.error && !chk.ok) {
      const req = (D.BUILDINGS.cityhall.reqs[chk.to] || []).find((r) => E.lvl(st, r[0]) < r[1]);
      if (req) { const key = Object.keys(st.b).find((k) => st.b[k].t === req[0]); window.City.focus(req[0]); UI.open('building', key ? { key: key } : { type: req[0] }); return; }
    }
    window.City.focus('cityhall');
    UI.open('building', { key: 'cityhall' });
  };

  /* ============================== ЗДАНИЕ ============================== */
  const FUNC = {
    cityhall: [['Обзор города', 'cityinfo']], barracks: [['Обучить', 'train']], archeryrange: [['Обучить', 'train']], stable: [['Обучить', 'train']], siegeworkshop: [['Обучить', 'train']],
    academy: [['Исследовать', 'academy']], hospital: [['Лечить', 'hospital']], tavern: [['Открыть сундуки', 'tavern']], alliancecenter: [['Альянс', 'alliance']],
    tradingpost: [['Биржа', 'market'], ['Аукцион', 'market', 'auc'], ['Отправить ресурсы', 'tradingpost']], shop: [['Лавка', 'shop']], courier: [['Почта', 'mail']], monument: [['Рейтинги', 'ranking']],
    blacksmith: [['Кузница', 'blacksmith']], lyceum: [['Викторина', 'quiz']], buildershut: [['Строители', 'buildershut']], wall: [['Стена', 'wall']],
    watchtower: [['Наблюдение', 'watch']], castle: [['Наблюдение', 'watch']], scoutcamp: [['Разведка', 'scouts']], storehouse: [['Защита ресурсов', 'storeinfo']]
  };
  UI.panels.building = {
    title: function (o) {
      const st = G.st;
      const b = o.key ? st.b[o.key] : (o.type && !E.isMulti(o.type) ? st.b[o.type] : null);
      const t = b ? b.t : o.type;
      return esc(D.BUILDINGS[t].name) + (b && b.l ? ' <small>ур. ' + b.l + '</small>' : '');
    },
    cls: 'wide',
    render: function (o) {
      const st = G.st;
      const now = UI.now();
      let key = o.key;
      if (!key && o.type && !E.isMulti(o.type) && st.b[o.type]) { key = o.type; o.key = key; }
      if (key && !st.b[key]) return null;
      const b = key ? st.b[key] : null;
      const t = b ? b.t : o.type;
      const def = D.BUILDINGS[t];
      const cur = b ? b.l : 0;
      const q = key ? st.bq.find((x) => x.bid === key) : null;
      let h = '<div class="bhead"><img class="bimg" src="' + A.buildingIcon(t, D.CIVS[st.civ].color) + '"><div><p>' + esc(def.desc) + '</p>';
      if (cur > 0) {
        h += '<table class="stats">';
        const now2 = def.stat(cur), nx = cur < def.max ? def.stat(cur + 1) : null;
        now2.forEach((s, i) => { h += '<tr><td>' + esc(s[0]) + '</td><td>' + (typeof s[1] === 'number' ? fmt(s[1]) : esc(s[1])) + '</td>' + (nx ? '<td class="up">→ ' + (typeof nx[i][1] === 'number' ? fmt(nx[i][1]) : esc(nx[i][1])) + '</td>' : '') + '</tr>'; });
        if (def.res) {
          const bon = UI.bon();
          const v = E.stored(UI.pl(), b, bon, now);
          h += '<tr><td>Накоплено</td><td colspan="2">' + resIco(def.res) + fmt(v) + ' / ' + fmt(E.rateOf(UI.pl(), b, bon) * 10) + '</td></tr>';
        }
        h += '</table>';
      }
      h += '</div></div>';
      // функции
      const fn = FUNC[t] || [];
      if (cur > 0 && fn.length) h += '<div class="row funcs">' + fn.map((f) => UI.btn(f[0], 'go', { p: f[1], o: JSON.stringify({ type: t, key: key, tab: f[2] }) }, 'blue')).join('') + (def.res ? UI.btn('Собрать', 'collect', { bid: key }, 'green') : '') + '</div>';
      else if (cur > 0 && def.res) h += '<div class="row funcs">' + UI.btn('Собрать', 'collect', { bid: key }, 'green') + '</div>';
      // улучшение
      if (q) {
        h += '<div class="box"><h3>' + (cur === 0 ? 'Строительство' : 'Улучшение до ' + q.to + ' ур.') + '</h3>' + UI.timer(q.end, q.start) +
          '<div class="row">' + UI.btn('Ускорить', 'go', { p: 'speedup', o: JSON.stringify({ target: 'build:' + key }) }, 'blue') +
          (st.alliance && !st.alliance.myHelps.includes('build:' + key) ? UI.btn('Помощь альянса', 'askHelp', { target: 'build:' + key }, '') : '') +
          UI.btn('Отменить', 'cancelBuild', { bid: key }, 'red') + '</div></div>';
      } else if (cur < def.max) {
        const k = key || (E.isMulti(t) ? E.bKey(t, (function () { let n = 1; while (n < 5 && st.b[E.bKey(t, n)]) n++; return n; })()) : t);
        const chk = E.buildCheck(UI.fw(), UI.pl(), k, t, now);
        if (chk.error) h += '<p class="muted">' + esc(chk.error) + '</p>';
        else {
          const lackRes = !!E.missingRes(st, chk.cost);
          const gemsRes = lackRes ? E.gemsForRes(E.missingRes(st, chk.cost)) : 0;
          const busy = st.bq.length >= st.builders;
          h += '<div class="box"><h3>' + (cur === 0 ? 'Постройка' : 'Улучшение до ' + chk.to + ' ур.') + '</h3>' + UI.reqHtml(chk.reqs) + UI.costHtml(chk.cost) +
            (chk.items.length ? '<div class="cost">' + chk.items.map((it) => UI.itemSlot(it[0], it[1])).join('') + '</div>' : '') +
            '<p class="time">⏱ ' + fmtTime(chk.time) + (chk.time !== chk.baseTime ? ' <small>(без бонусов ' + fmtTime(chk.baseTime) + ')</small>' : '') + ' · Мощь +' + fmt(chk.power) + '</p>' +
            (busy ? '<p class="warn">Все строители заняты.' + (st.builders < 2 ? ' Можно нанять второго в Хижине строителя.' : '') + '</p>' : '') +
            '<div class="row">' +
            (lackRes ? UI.gemBtn(gemsRes, 'build', { bid: key || '', type: t, gems: 1 }, 'Докупить и строить') : UI.btn(cur === 0 ? 'Построить' : 'Улучшить', 'build', { bid: key || '', type: t }, 'green', !chk.ok || busy)) +
            UI.gemBtn(E.gemsForSeconds(chk.time) + gemsRes, 'build', { bid: key || '', type: t, gems: lackRes ? 1 : 0, instant: 1 }, 'Мгновенно') +
            '</div></div>';
        }
      } else h += '<p class="good">Достигнут максимальный уровень.</p>';
      if (cur > 0) h += '<details class="lvls" open data-k="lv-' + t + '"><summary>Таблица уровней</summary>' + levelTable(t, cur) + '</details>';
      return h;
    }
  };
  function levelTable(t, cur) {
    const def = D.BUILDINGS[t];
    let h = '<table class="ltable"><tr><th>Ур.</th><th>' + resIco('food') + '</th><th>' + resIco('wood') + '</th><th>' + resIco('stone') + '</th><th>' + resIco('gold') + '</th><th>Время</th><th>Мощь</th></tr>';
    for (let i = 0; i < def.max; i++) {
      const r = def.table[i];
      h += '<tr' + (cur === i + 1 ? ' class="cur"' : cur === i ? ' class="next"' : '') + '><td>' + (i + 1) + '</td><td>' + fmt(r.food) + '</td><td>' + fmt(r.wood) + '</td><td>' + fmt(r.stone) + '</td><td>' + fmt(r.gold) + '</td><td>' + fmtTime(r.time) + '</td><td>' + fmt(r.power) + '</td></tr>';
    }
    return h + '</table>';
  }
  UI.actions.build = async function (d) {
    const args = d.bid ? { bid: d.bid } : { type: d.type };
    if (d.gems === '1') args.useGems = true;
    if (d.instant === '1') args.instant = true;
    const r = await UI.send('build', args);
    if (r.ok) {
      UI.toast(d.instant === '1' ? 'Готово!' : 'Строительство начато', 'good');
      if (!d.bid && r.data && r.data.bid) UI.cur.opts = { key: r.data.bid };
      if (window.G.sfx) G.sfx('build');
    }
  };
  UI.actions.cancelBuild = function (d) { UI.confirm('Отменить строительство? Вернётся 50% ресурсов.', () => UI.send('cancelBuild', { bid: d.bid })); };
  UI.actions.collect = async function (d) { const r = await UI.send('collect', { bid: d.bid }); if (r.ok && r.data.amount) UI.toast('Собрано: ' + fmt(r.data.amount), 'good'); };

  UI.panels.cityinfo = {
    title: 'Обзор города', render: function () {
      const st = G.st;
      const now = UI.now();
      const prod = E.productionPerHour(UI.fw(), UI.pl(), now);
      const bon = UI.bon();
      let h = '<h3>Производство в час</h3><div class="cost">' + D.RES_KEYS.map((k) => '<span class="chip">' + resIco(k) + fmt(prod[k]) + '/ч</span>').join('') + '</div>';
      h += '<div class="row">' + UI.btn('Собрать всё', 'collectAll', {}, 'green') + '</div>';
      h += '<h3>Бонусы</h3><table class="stats">';
      Object.keys(bon).sort().forEach((k) => { if (bon[k]) h += '<tr><td>' + esc(D.EFFECT_NAMES[k] || k) + '</td><td>' + (D.FLAT_EFFECTS[k] ? '+' + bon[k] : '+' + Math.round(bon[k] * 10) / 10 + '%') + '</td></tr>'; });
      h += '</table><h3>Цивилизация: ' + esc(D.CIVS[st.civ].name) + '</h3><p class="muted">«' + esc(D.CIVS[st.civ].motto) + '»</p>';
      h += '<h3>Здания</h3><table class="stats">' + Object.keys(st.b).sort().map((k) => '<tr data-a="go" data-p="building" data-o=\'{"key":"' + k + '"}\' class="click"><td>' + esc(D.BUILDINGS[st.b[k].t].name) + (st.b[k].n > 1 ? ' №' + st.b[k].n : '') + '</td><td>' + st.b[k].l + ' ур.</td></tr>').join('') + '</table>';
      return h;
    }
  };
  UI.actions.collectAll = async function () { const r = await UI.send('collectAll', {}); if (r.ok) { const s = Object.keys(r.data).filter((k) => r.data[k] > 0).map((k) => D.RESOURCES[k].name + ' +' + fmt(r.data[k])); UI.toast(s.length ? 'Собрано: ' + s.join(', ') : 'Нечего собирать', s.length ? 'good' : ''); } };
  UI.panels.storeinfo = {
    title: 'Склад', render: function () {
      const p = G.st.protect;
      return '<p>Ресурсы в пределах этих значений нельзя разграбить:</p><div class="cost">' + D.RES_KEYS.map((k) => '<span class="chip">' + resIco(k) + fmt(p[k]) + '</span>').join('') + '</div>' +
        '<p class="muted">При атаке на ваш город противник может забрать до половины ресурсов сверх защиты, но не больше грузоподъёмности своих войск.</p>';
    }
  };
  UI.panels.wall = {
    title: 'Стена', render: function () {
      const st = G.st, now = UI.now();
      const l = E.lvl(st, 'wall');
      const max = D.WALL_DURABILITY[l - 1];
      const dur = Math.max(0, Math.round(max - (st.wall.dmg || 0)));
      let h = '<p>Прочность: <b>' + fmt(dur) + ' / ' + fmt(max) + '</b></p><div class="tbar big"><i style="width:' + (dur / max * 100) + '%"></i></div>';
      if (st.wall.fire > now) h += '<p class="warn">🔥 Город горит! Стена теряет прочность. Огонь погаснет через <span class="timer" data-end="' + st.wall.fire + '"></span></p>' + UI.gemBtn(50, 'extinguish', {}, 'Потушить');
      else if (st.wall.dmg > 0) h += '<p class="muted">Стена постепенно восстанавливается (≈1% в минуту).</p>' + UI.gemBtn(30, 'repairWall', {}, 'Починить сразу');
      h += '<p class="muted">Если прочность упадёт до нуля, город будет перенесён в случайное место королевства.</p>';
      return h;
    }
  };
  UI.actions.extinguish = () => UI.send('wallRepair', { fire: 1 }, 'Огонь потушен');
  UI.actions.repairWall = () => UI.send('wallRepair', {}, 'Стена восстановлена');
  UI.panels.watch = {
    title: 'Наблюдение', render: function () {
      const inc = G.st.incoming || [];
      if (!inc.length) return '<p class="good">Враги не замечены. Ваш город в безопасности.</p><p class="muted">Сторожевая башня предупреждает о приближающихся атаках и разведчиках и обстреливает нападающих.</p>';
      return '<table class="stats">' + inc.map((m) => '<tr><td>' + (m.kind === 'scout' ? '👁 Разведчики' : '⚔ Атака') + '</td><td>' + esc(m.name) + '</td><td><span class="timer" data-end="' + m.t1 + '"></span></td></tr>').join('') + '</table>' +
        '<p class="muted">Совет: включите щит мира из предметов или усильте гарнизон.</p>' + UI.btn('Предметы: защита', 'go', { p: 'items', o: '{"cat":"shield"}' }, 'blue');
    }
  };
  UI.panels.scouts = {
    title: 'Лагерь разведчиков', render: function () {
      const st = G.st;
      const out = st.marches.filter((m) => m.kind === 'scout').length;
      return '<p>Разведчики: <b>' + (st.scouts - out) + ' / ' + st.scouts + '</b> доступны.</p><p class="muted">Выберите на карте город, лагерь варваров или ресурсную точку и нажмите «Разведать». Отчёт придёт на почту.</p>' + UI.btn('На карту', 'toMap', {}, 'blue');
    }
  };
  UI.actions.toMap = () => { UI.close(); G.setView('map'); };
  UI.panels.buildershut = {
    title: 'Хижина строителя', render: function () {
      const st = G.st, now = UI.now();
      let h = '<p>Строителей: <b>' + st.builders + '</b>. Первый строитель работает всегда.</p>';
      if (st.builder2 > now) h += '<p class="good">Второй строитель нанят ещё на <span class="timer" data-end="' + st.builder2 + '"></span></p>';
      else h += '<p class="muted">Второй строитель позволяет строить два здания одновременно.</p>';
      h += '<div class="row">' + (st.items.builder_2d ? UI.btn('Нанять предметом (×' + st.items.builder_2d + ')', 'rentBuilder', {}, 'green') : '') + UI.gemBtn(300, 'rentBuilder', {}, 'Нанять на 2 дня') + '</div>';
      return h;
    }
  };
  UI.actions.rentBuilder = () => UI.send('rentBuilder', {}, 'Строитель нанят');

  /* ============================== ОБУЧЕНИЕ ============================== */
  UI.panels.train = {
    title: function (o) { const t = o.type || 'barracks'; return esc(D.BUILDINGS[t].name) + ': обучение'; },
    cls: 'wide',
    render: function (o) {
      const st = G.st, now = UI.now();
      const bt = o.type && D.BUILDINGS[o.type].troop ? o.type : 'barracks';
      const type = D.BUILDINGS[bt].troop;
      if (!E.lvl(st, bt)) return '<p>Сначала постройте здание: ' + esc(D.BUILDINGS[bt].name) + '.</p>';
      let h = '<div class="tabs">' + ['barracks', 'archeryrange', 'stable', 'siegeworkshop'].map((b) => '<button class="tab ' + (b === bt ? 'on' : '') + '" data-a="trainTab" data-t="' + b + '"' + (E.lvl(st, b) ? '' : ' disabled') + '>' + D.TROOP_TYPES[D.BUILDINGS[b].troop].name + '</button>').join('') + '</div>';
      const q = st.tq[bt];
      if (q) {
        h += '<div class="box"><h3>Обучается: ' + esc(D.UNITS[q.unit].name) + ' ×' + fmt(q.n) + '</h3>' + UI.timer(q.end, q.start) + '<div class="row">' +
          UI.btn('Ускорить', 'go', { p: 'speedup', o: JSON.stringify({ target: 'train:' + bt }) }, 'blue') +
          (st.alliance && !st.alliance.myHelps.includes('train:' + bt) ? UI.btn('Помощь альянса', 'askHelp', { target: 'train:' + bt }) : '') + '</div></div>';
      }
      const units = [];
      for (let tier = 1; tier <= 5; tier++) { const u = D.unitFor(st.civ, type, tier); if (u) units.push(u); }
      const sel = o.unit && units.find((u) => u.id === o.unit) ? o.unit : (units.slice().reverse().find((u) => E.unitAvailable(st, u.id)) || units[0]).id;
      h += '<div class="units">' + units.map((u) => {
        const av = E.unitAvailable(st, u.id);
        return '<div class="ucard ' + (u.id === sel ? 'on' : '') + (av ? '' : ' locked') + '" data-a="trainSel" data-u="' + u.id + '"><img src="' + A.unitIcon(u.id) + '"><span>' + esc(u.name) + '</span><small>' + (st.troops[u.id] ? fmt(st.troops[u.id]) : '0') + '</small>' + (av ? '' : '<em>🔒</em>') + '</div>';
      }).join('') + '</div>';
      const u = D.UNITS[sel];
      const av = E.unitAvailable(st, u.id);
      const cap = E.trainCap(UI.fw(), UI.pl(), bt, now);
      h += '<div class="box"><div class="ustats"><canvas class="wport" data-u="' + u.id + '" data-civ="' + D.CIVS[st.civ].color + '" width="400" height="260" style="background-image:url(' + A.unitIcon(u.id) + ')"></canvas><div><h3>' + esc(u.name) + ' <small>' + ['I', 'II', 'III', 'IV', 'V'][u.tier - 1] + ' тир' + (u.civ ? ' · уникальный: ' + esc(D.CIVS[u.civ].name) : '') + '</small></h3>' +
        '<table class="stats mini"><tr><td>Атака</td><td>' + u.atk + '</td><td>Защита</td><td>' + u.def + '</td><td>Здоровье</td><td>' + u.hp + '</td></tr><tr><td>Скорость</td><td>' + u.speed + '</td><td>Груз</td><td>' + u.load + '</td><td>Мощь</td><td>' + u.power + '</td></tr></table>' +
        '<p class="muted">' + esc(D.TROOP_TYPES[u.type].name) + ': ' + ({ infantry: 'сильна против кавалерии, слаба против лучников', archer: 'сильны против пехоты, слабы против кавалерии', cavalry: 'сильна против лучников, слаба против пехоты', siege: 'наносит повышенный урон городам, много перевозит' }[u.type]) + '.</p></div></div>';
      if (!av) {
        h += '<p class="warn">Отряд откроется после исследования «' + esc(D.TECHS[u.tech].name) + '» в Академии.</p>' + UI.btn('В Академию', 'go', { p: 'academy', o: JSON.stringify({ tree: 'mil', sel: u.tech }) }, 'blue');
      } else {
        let maxAff = cap;
        for (const k of D.RES_KEYS) if (u.cost[k]) maxAff = Math.min(maxAff, Math.floor(st.res[k] / u.cost[k]));
        const n = Math.max(1, Math.min(cap, +(o.n || Math.max(1, maxAff))));
        UI.cur.opts.n = n; UI.cur.opts.unit = sel; UI.cur.opts.type = bt;
        const time = E.trainTime(UI.fw(), UI.pl(), u.id, n, now);
        const cost = E.mulCost(u.cost, n);
        const miss = E.missingRes(st, cost);
        const gemsRes = miss ? E.gemsForRes(miss) : 0;
        h += '<div class="slider"><input type="range" min="1" max="' + cap + '" value="' + n + '" data-a2="trainN"><input type="number" min="1" max="' + cap + '" value="' + n + '" data-a2="trainN"><button class="btn small" data-a="trainMax" data-n="' + Math.max(1, maxAff) + '">Макс</button></div>' +
          UI.costHtml(cost) + '<p class="time">⏱ ' + fmtTime(time) + ' · вместимость обучения ' + fmt(cap) + '</p><div class="row">' +
          (miss ? UI.gemBtn(gemsRes, 'trainGo', { gems: 1 }, 'Докупить и обучить') : UI.btn('Обучить', 'trainGo', {}, 'green', !!q)) +
          UI.gemBtn(E.gemsForSeconds(time) + gemsRes, 'trainGo', { instant: 1, gems: miss ? 1 : 0 }, 'Мгновенно') + '</div>';
      }
      h += '</div>';
      return h;
    },
  };
  UI.inputs = UI.inputs || {};
  UI.inputs.trainN = function (inp) {
    UI.cur.opts.n = Math.max(1, +inp.value || 1);
    document.querySelectorAll('#modal [data-a2="trainN"]').forEach((x) => { if (x !== inp) x.value = inp.value; });
    UI.render(false);
  };
  UI.actions.trainTab = (d) => { UI.cur.opts = { type: d.t }; UI.render(true); };
  UI.actions.trainSel = (d) => { UI.cur.opts.unit = d.u; UI.cur.opts.n = null; UI.render(true); };
  UI.actions.trainMax = (d) => { UI.cur.opts.n = +d.n; UI.render(true); };
  UI.actions.trainGo = async function (d) {
    const o = UI.cur.opts;
    const r = await UI.send('train', { unit: o.unit, n: o.n, useGems: d.gems === '1', instant: d.instant === '1' });
    if (r.ok) { UI.toast(d.instant === '1' ? 'Войска обучены!' : 'Обучение начато', 'good'); if (G.sfx) G.sfx('train'); }
  };

  /* ============================== АКАДЕМИЯ ============================== */
  UI.panels.academy = {
    title: 'Академия', cls: 'wide',
    render: function (o) {
      const st = G.st, now = UI.now();
      if (!E.lvl(st, 'academy')) return '<p>Постройте Академию (откроется на 4 ур. Ратуши).</p>';
      const tree = o.tree || 'econ';
      let h = '<div class="tabs">' + UI.btn('Экономика', 'acTab', { t: 'econ' }, 'tab ' + (tree === 'econ' ? 'on' : '')) + UI.btn('Военное дело', 'acTab', { t: 'mil' }, 'tab ' + (tree === 'mil' ? 'on' : '')) + '</div>';
      if (st.rq) h += '<div class="box"><h3>Исследуется: ' + esc(D.TECHS[st.rq.id].name) + ' → ' + st.rq.to + '</h3>' + UI.timer(st.rq.end, st.rq.start) + '<div class="row">' + UI.btn('Ускорить', 'go', { p: 'speedup', o: '{"target":"research"}' }, 'blue') + (st.alliance && !st.alliance.myHelps.includes('research') ? UI.btn('Помощь альянса', 'askHelp', { target: 'research' }) : '') + UI.btn('Отменить', 'cancelResearch', {}, 'red') + '</div></div>';
      const list = Object.values(D.TECHS).filter((t) => t.tree === tree).sort((a, b) => a.levels[0].acad - b.levels[0].acad || a.order - b.order);
      // группировка по уровню академии
      const groups = {};
      list.forEach((t) => { const k = t.levels[0].acad; (groups[k] = groups[k] || []).push(t); });
      const sel = o.sel && D.TECHS[o.sel] ? o.sel : null;
      h += '<div class="acwrap"><div class="techgrid scroll2">';
      Object.keys(groups).sort((a, b) => a - b).forEach((k) => {
        h += '<div class="tgroup"><div class="tglabel">Академия ' + k + '</div><div class="tgitems">';
        groups[k].forEach((t) => {
          const l = st.tech[t.id] || 0;
          const chk = E.techCheck(UI.fw(), UI.pl(), t.id, now);
          const cls = l >= t.max ? 'max' : chk.ok ? 'avail' : 'locked';
          const busy = st.rq && st.rq.id === t.id;
          h += '<div class="tcard ' + cls + (sel === t.id ? ' on' : '') + (busy ? ' busy' : '') + '" data-a="acSel" data-t="' + t.id + '"><img src="' + A.techIcon(t.id) + '"><span>' + esc(t.name) + '</span><small>' + l + '/' + t.max + '</small></div>';
        });
        h += '</div></div>';
      });
      h += '</div><div class="tdetail">';
      if (sel) {
        const t = D.TECHS[sel];
        const l = st.tech[sel] || 0;
        h += '<div class="thead"><img src="' + A.techIcon(sel) + '"><div><h3>' + esc(t.name) + '</h3><p>' + esc(t.desc) + '</p><p>Уровень <b>' + l + ' / ' + t.max + '</b></p></div></div>';
        if (t.levels[0].val) h += '<p>' + UI.effText(t.effect, l ? t.levels[l - 1].val : 0) + (l < t.max ? ' → <b class="up">' + UI.effText(t.effect, t.levels[l].val) + '</b>' : '') + '</p>';
        if (t.effect === 'unit') { const u = D.unitFor(st.civ, Object.values(D.UNITS).find((x) => x.tech === sel).type, Object.values(D.UNITS).find((x) => x.tech === sel).tier); if (u) h += '<div class="trow"><img src="' + A.unitIcon(u.id) + '"><span>Открывает: ' + esc(u.name) + '</span></div>'; }
        if (l < t.max) {
          const chk = E.techCheck(UI.fw(), UI.pl(), sel, now);
          const miss = E.missingRes(st, chk.cost);
          const gemsRes = miss ? E.gemsForRes(miss) : 0;
          h += UI.reqHtml(chk.reqs) + UI.costHtml(chk.cost) + '<p class="time">⏱ ' + fmtTime(chk.time) + '</p><div class="row">' +
            (miss ? UI.gemBtn(gemsRes, 'research', { t: sel, gems: 1 }, 'Докупить') : UI.btn('Исследовать', 'research', { t: sel }, 'green', !chk.ok || !!st.rq)) +
            UI.gemBtn(E.gemsForSeconds(chk.time) + gemsRes, 'research', { t: sel, instant: 1, gems: miss ? 1 : 0 }, 'Мгновенно') + '</div>';
          if (st.rq) h += '<p class="warn">Одновременно можно вести только одно исследование.</p>';
        } else h += '<p class="good">Изучено полностью.</p>';
      } else h += '<p class="muted">Выберите технологию слева.</p><p class="muted">Зелёные — доступны для изучения, серые — заблокированы, золотые — изучены полностью.</p>';
      h += '</div></div>';
      return h;
    }
  };
  UI.actions.acTab = (d) => { UI.cur.opts = { tree: d.t }; UI.render(true); };
  UI.actions.acSel = (d) => { UI.cur.opts.sel = d.t; UI.render(false); };
  UI.actions.research = async function (d) {
    const r = await UI.send('research', { tech: d.t, useGems: d.gems === '1', instant: d.instant === '1' });
    if (r.ok) UI.toast(d.instant === '1' ? 'Исследование завершено!' : 'Исследование начато', 'good');
  };
  UI.actions.cancelResearch = () => UI.confirm('Отменить исследование? Вернётся 50% ресурсов.', () => UI.send('cancelResearch', {}));

  /* ============================== ГОСПИТАЛЬ ============================== */
  UI.panels.hospital = {
    title: 'Госпиталь', render: function () {
      const st = G.st;
      const tot = E.woundedTotal(st);
      let h = '<p>Раненые: <b>' + fmt(tot) + ' / ' + fmt(st.hospitalCap) + '</b></p><div class="tbar big"><i style="width:' + Math.min(100, tot / Math.max(1, st.hospitalCap) * 100) + '%"></i></div>';
      if (st.hq) h += '<div class="box"><h3>Идёт лечение</h3>' + UI.troopTable(st.hq.units) + UI.timer(st.hq.end, st.hq.start) + '<div class="row">' + UI.btn('Ускорить', 'go', { p: 'speedup', o: '{"target":"heal"}' }, 'blue') + (st.alliance && !st.alliance.myHelps.includes('heal') ? UI.btn('Помощь альянса', 'askHelp', { target: 'heal' }) : '') + '</div></div>';
      if (!tot) return h + '<p class="muted">Раненых нет. Тяжелораненые после боёв попадают сюда; если места не хватит — погибнут.</p>';
      h += UI.troopTable(st.wounded);
      const hc = E.healCost(st.wounded);
      const bon = UI.bon();
      const time = Math.max(1, Math.round(hc.time / (1 + (bon.healSpeed || 0) / 100) / E.spd(UI.fw(), 'heal')));
      const miss = E.missingRes(st, hc.cost);
      h += UI.costHtml(hc.cost) + '<p class="time">⏱ ' + fmtTime(time) + '</p><div class="row">' +
        (miss ? UI.gemBtn(E.gemsForRes(miss), 'healGo', { gems: 1 }, 'Докупить и лечить') : UI.btn('Лечить всех', 'healGo', {}, 'green', !!st.hq)) +
        UI.gemBtn(E.gemsForSeconds(time) + (miss ? E.gemsForRes(miss) : 0), 'healGo', { instant: 1, gems: miss ? 1 : 0 }, 'Мгновенно') + '</div>';
      return h;
    }
  };
  UI.actions.healGo = (d) => UI.send('heal', { useGems: d.gems === '1', instant: d.instant === '1' }, 'Лечение начато');

  /* ============================== УСКОРЕНИЯ ============================== */
  UI.panels.speedup = {
    title: 'Ускорение',
    render: function (o) {
      const st = G.st, now = UI.now();
      const target = o.target;
      const q = E.timerRef(st, target);
      if (!q) return null;
      const kind = target.indexOf('build:') === 0 ? 'build' : target === 'research' ? 'research' : target.indexOf('train:') === 0 ? 'train' : 'heal';
      const label = kind === 'build' ? D.BUILDINGS[q.t].name + ' → ' + q.to + ' ур.' : kind === 'research' ? D.TECHS[q.id].name + ' ' + q.to : kind === 'train' ? D.UNITS[q.unit].name + ' ×' + fmt(q.n) : 'Лечение войск';
      const rem = (q.end - now) / 1000;
      let h = '<h3>' + esc(label) + '</h3>' + UI.timer(q.end, q.start);
      const items = Object.keys(st.items).map((id) => D.ITEMS[id]).filter((it) => it && it.cat === 'speed' && (it.kind === kind || it.kind === 'univ')).sort((a, b) => (a.kind === 'univ') - (b.kind === 'univ') || a.secs - b.secs);
      h += '<div class="row">' + UI.gemBtn(E.gemsForSeconds(rem), 'spGems', { target: target }, 'Завершить сейчас') + (items.length ? UI.btn('Авто-ускорение', 'spAuto', { target: target }, 'blue') : '') +
        (st.alliance && !st.alliance.myHelps.includes(target) ? UI.btn('🤝 Помощь альянса', 'askHelp', { target: target }) : '') + '</div>';
      if (!items.length) h += '<p class="muted">Нет подходящих ускорений. Их можно получить за задания, в таверне, за варваров или купить в лавке.</p>' + UI.btn('В лавку', 'go', { p: 'shop', o: '{"cat":"speed"}' });
      else h += '<div class="splist">' + items.map((it) => {
        const n = st.items[it.id];
        const need = Math.max(1, Math.min(n, Math.ceil(rem / it.secs)));
        return '<div class="sprow">' + UI.itemSlot(it.id, n) + '<span>' + esc(it.name) + '</span>' + UI.btn('×1', 'spUse', { target: target, item: it.id, n: 1 }, 'small') + (need > 1 ? UI.btn('×' + need, 'spUse', { target: target, item: it.id, n: need }, 'small') : '') + '</div>';
      }).join('') + '</div>';
      return h;
    }
  };
  UI.actions.spGems = (d) => UI.send('speedup', { target: d.target, gems: true }, 'Готово!');
  UI.actions.spAuto = async (d) => { const r = await UI.send('speedupAuto', { target: d.target }); if (r.ok) UI.toast('Использовано ускорений: ' + r.data.used, 'good'); };
  UI.actions.spUse = (d) => UI.send('speedup', { target: d.target, item: d.item, count: +d.n });
})();
