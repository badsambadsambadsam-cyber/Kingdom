/*
 * Королевства — окно рынка: биржа ресурсов (стакан заявок, курс, график) и аукцион.
 */
(function () {
  'use strict';
  const D = window.GameData, E = window.Engine, A = window.Art;
  const UI = window.UI;
  const esc = UI.esc, fmt = E.fmt, fmtTime = E.fmtTime;
  const MK = E.MARKET;
  const RES_NAME = { food: 'Еда', wood: 'Дерево', stone: 'Камень', gems: 'Самоцветы', gold: 'Золото' };
  const resIco = (k, cls) => '<img class="ri ' + (cls || '') + '" src="' + A.resIcon(k) + '" alt="">';

  /* ------------------------------ данные ------------------------------ */
  UI.mk = null;
  let busy = false;
  UI.mkFetch = async function () {
    if (busy || !G.net) return;
    busy = true;
    try {
      const r = await G.net.send('market', {});
      if (r.ok) { UI.mk = r.data; UI.mk.got = Date.now(); if (UI.cur && UI.cur.name === 'market') UI.render(false); }
    } finally { busy = false; }
  };
  setInterval(() => { if (UI.cur && UI.cur.name === 'market' && !document.hidden) UI.mkFetch(); }, 3000);
  async function act(cmd, args, ok) { const r = await UI.send(cmd, args, ok); if (r.ok) { if (G.sfx) G.sfx('collect'); UI.mkFetch(); } return r; }

  // форма биржи и аукциона хранится между перерисовками
  const F = { res: 'food', side: 'buy', amt: '', price: '', aCat: 'all', lotKind: 'item', lotItem: '', lotN: '1', lotStart: '', lotBuy: '', lotHours: '12', bid: {} };
  UI.mkForm = F;

  function unitLabel(res) { return res === 'gems' ? 'за 1 шт.' : 'за 1 000'; }
  function totalGold(res, amt, price) { return Math.round((+amt || 0) / MK.UNIT[res] * (+price || 0)); }
  function change(h) {
    if (!h || h.length < 2) return 0;
    const last = h[h.length - 1].c, prev = h[Math.max(0, h.length - 25)].o;
    return prev ? (last - prev) / prev * 100 : 0;
  }

  /* ------------------------------ график курса ------------------------------ */
  // одна серия (курс выбранного ресурса), поэтому без легенды: заголовок называет ряд
  function chart(res, h, base) {
    const W = 420, H = 150, L = 44, R = 10, T = 12, B = 22;
    if (!h || !h.length) return '<div class="pchart empty"><p class="muted">Сделок пока не было. Курс: ' + fmt(base) + ' золота ' + unitLabel(res) + '.</p></div>';
    const pts = h.map((c) => [c.t, c.c, c.h, c.l, c.v]);
    let lo = Math.min.apply(null, pts.map((p) => p[3])), hi = Math.max.apply(null, pts.map((p) => p[2]));
    if (hi - lo < hi * 0.04) { lo -= hi * 0.02; hi += hi * 0.02; }
    const t0 = pts[0][0], t1 = Math.max(pts[pts.length - 1][0], t0 + 3600000);
    const x = (t) => L + (t - t0) / (t1 - t0) * (W - L - R), y = (v) => T + (hi - v) / (hi - lo) * (H - T - B);
    const line = pts.map((p, i) => (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join(' ');
    const area = line + ' L' + x(pts[pts.length - 1][0]).toFixed(1) + ' ' + (H - B) + ' L' + x(pts[0][0]).toFixed(1) + ' ' + (H - B) + ' Z';
    const grid = [hi, (hi + lo) / 2, lo].map((v) => '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '" class="cg"/><text x="' + (L - 6) + '" y="' + (y(v) + 3.5).toFixed(1) + '" class="cl" text-anchor="end">' + fmt(Math.round(v)) + '</text>').join('');
    const hrs = Math.round((t1 - t0) / 3600000);
    const xl = '<text x="' + L + '" y="' + (H - 6) + '" class="cl">−' + hrs + ' ч</text><text x="' + (W - R) + '" y="' + (H - 6) + '" class="cl" text-anchor="end">сейчас</text>';
    const vmax = Math.max.apply(null, pts.map((p) => p[4])) || 1;
    const bw = Math.max(2, (W - L - R) / Math.max(24, pts.length) - 2);
    const vol = pts.map((p) => { const hh = p[4] / vmax * 18; return '<rect x="' + (x(p[0]) - bw / 2).toFixed(1) + '" y="' + (H - B - hh).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + hh.toFixed(1) + '" rx="1" class="cv"/>'; }).join('');
    const last = pts[pts.length - 1];
    const data = esc(JSON.stringify(pts.map((p) => [p[0], p[1], p[2], p[3], p[4]])));
    return '<div class="pchart" data-res="' + res + '" data-pts="' + data + '" data-lo="' + lo + '" data-hi="' + hi + '" data-t0="' + t0 + '" data-t1="' + t1 + '">' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><defs><linearGradient id="cgf" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#c8902a" stop-opacity="0.35"/><stop offset="1" stop-color="#c8902a" stop-opacity="0"/></linearGradient></defs>' +
      grid + vol + '<path d="' + area + '" fill="url(#cgf)"/><path d="' + line + '" class="cline"/>' +
      '<circle cx="' + x(last[0]).toFixed(1) + '" cy="' + y(last[1]).toFixed(1) + '" r="4" class="cdot"/>' + xl +
      '<line class="cx" x1="0" x2="0" y1="' + T + '" y2="' + (H - B) + '" style="display:none"/></svg></div>';
  }
  // всплывающая подсказка у графика (живёт вне перерисовываемой панели)
  let tip = null;
  document.addEventListener('mousemove', (e) => {
    const el = e.target.closest && e.target.closest('.pchart[data-pts]');
    if (!tip) { tip = document.createElement('div'); tip.className = 'ctip'; document.body.appendChild(tip); }
    if (!el) { tip.style.display = 'none'; document.querySelectorAll('.pchart .cx').forEach((l) => { l.style.display = 'none'; }); return; }
    const pts = JSON.parse(el.dataset.pts), r = el.getBoundingClientRect();
    const W = 420, L = 44, R = 10;
    const fx = (e.clientX - r.left) / r.width * W;
    const t0 = +el.dataset.t0, t1 = +el.dataset.t1;
    const tt = t0 + (fx - L) / (W - L - R) * (t1 - t0);
    let best = pts[0];
    pts.forEach((p) => { if (Math.abs(p[0] - tt) < Math.abs(best[0] - tt)) best = p; });
    const bx = L + (best[0] - t0) / (t1 - t0) * (W - L - R);
    const ln = el.querySelector('.cx'); if (ln) { ln.setAttribute('x1', bx); ln.setAttribute('x2', bx); ln.style.display = ''; }
    const d = new Date(best[0]);
    tip.innerHTML = '<b>' + String(d.getHours()).padStart(2, '0') + ':00, ' + d.getDate() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '</b><br>Курс: <b>' + fmt(best[1]) + '</b> ' + unitLabel(el.dataset.res) + '<br>Мин–макс: ' + fmt(best[3]) + '–' + fmt(best[2]) + '<br>Объём: ' + fmt(best[4]);
    tip.style.display = 'block';
    tip.style.left = Math.min(window.innerWidth - 190, e.clientX + 14) + 'px';
    tip.style.top = (e.clientY - 20) + 'px';
  });

  /* ------------------------------ окно рынка ------------------------------ */
  UI.panels.market = {
    title: function () { return 'Рынок королевства'; },
    cls: 'wide market',
    render: function (o) {
      const st = G.st;
      const tab = o.tab || 'ex';
      let h = '<div class="tabs mtabs">' + [['ex', 'Биржа ресурсов'], ['auc', 'Аукцион'], ['my', 'Мои сделки']].map((t) => '<button class="tab ' + (tab === t[0] ? 'on' : '') + '" data-a="mkTab" data-t="' + t[0] + '">' + t[1] + '</button>').join('') +
        '<span class="mwallet">' + resIco('gold') + '<b>' + fmt(st.res.gold) + '</b> ' + resIco('gems') + '<b>' + fmt(st.res.gems) + '</b></span></div>';
      if (!UI.mk) { if (!busy) setTimeout(UI.mkFetch, 0); return h + '<p class="muted c">Загружаем торги…</p>'; }
      if (tab === 'ex') h += exchange(st);
      else if (tab === 'auc') h += auction(st);
      else h += mine(st);
      return h;
    }
  };
  UI.actions.mkTab = (d) => { UI.cur.opts.tab = d.t; UI.render(true); UI.mkFetch(); };
  UI.actions.openMarket = (d) => { UI.open('market', { tab: d.t || 'ex' }); UI.mkFetch(); };

  /* ------------------------------ биржа ------------------------------ */
  function exchange(st) {
    const mk = UI.mk, res = F.res;
    let h = '<div class="mres">' + MK.EX_RES.map((r) => {
      const ch = change(mk.hist[r]);
      return '<button class="mchip ' + (r === res ? 'on' : '') + '" data-a="mkRes" data-r="' + r + '">' + resIco(r, 'big') + '<span><b>' + RES_NAME[r] + '</b><small>' + fmt(mk.price[r]) + ' ' + resIco('gold') + ' ' + unitLabel(r) + '</small></span><em class="' + (ch > 0.05 ? 'up' : ch < -0.05 ? 'down' : '') + '">' + (ch > 0 ? '▲' : ch < 0 ? '▼' : '•') + ' ' + Math.abs(ch).toFixed(1) + '%</em></button>';
    }).join('') + '</div>';
    const bk = mk.books[res];
    const bestAsk = bk.asks[0] ? bk.asks[0][0] : null, bestBid = bk.bids[0] ? bk.bids[0][0] : null;
    // график и сделки
    h += '<div class="mgrid"><div class="mcol"><h4>Курс: ' + RES_NAME[res] + ' <small class="muted">(золото ' + unitLabel(res) + ', по часам)</small></h4>' + chart(res, mk.hist[res], mk.price[res]);
    const tr = mk.trades.filter((t) => t.res === res).slice(0, 8);
    h += '<h4>Последние сделки</h4>' + (tr.length ? '<table class="mtable"><tr><th>Время</th><th>Цена</th><th>Кол-во</th><th>Покупатель → продавец</th></tr>' + tr.map((t) => '<tr><td>' + clock(t.t) + '</td><td>' + fmt(t.price) + '</td><td>' + fmt(t.amt) + '</td><td class="ell">' + esc(t.b) + ' ← ' + esc(t.s) + '</td></tr>').join('') + '</table>' : '<p class="muted">Пока нет сделок.</p>') + '</div>';
    // стакан
    h += '<div class="mcol"><h4>Стакан заявок</h4><div class="book">';
    h += '<div class="bh"><span>Цена</span><span>Кол-во</span></div>';
    const asks = bk.asks.slice(0, 7).reverse();
    h += asks.length ? asks.map((a) => bookRow('ask', a, res, bk)).join('') : '<p class="muted small c">нет продавцов</p>';
    const spread = bestAsk && bestBid ? bestAsk - bestBid : null;
    h += '<div class="bmid">' + fmt(mk.price[res]) + resIco('gold') + (spread != null ? ' <small>спред ' + fmt(spread) + '</small>' : '') + '</div>';
    h += bk.bids.length ? bk.bids.slice(0, 7).map((b) => bookRow('bid', b, res, bk)).join('') : '<p class="muted small c">нет покупателей</p>';
    h += '</div><p class="muted small">Нажмите на строку, чтобы подставить цену в заявку.</p></div>';
    // форма
    const side = F.side;
    const price = F.price !== '' ? F.price : String(side === 'buy' ? (bestAsk || mk.price[res]) : (bestBid || mk.price[res]));
    const step = res === 'gems' ? 1 : 1000;
    const have = res === 'gems' ? st.res.gems : st.res[res];
    const amtN = +F.amt || 0;
    const total = totalGold(res, amtN, +price);
    const tax = Math.round(total * mk.tax);
    const maxBuy = Math.floor(st.res.gold / Math.max(1, +price)) * (res === 'gems' ? 1 : 1000);
    const maxAmt = side === 'buy' ? maxBuy : Math.floor(have / step) * step;
    const quick = res === 'gems' ? [10, 50, 100] : [10000, 50000, 100000];
    h += '<div class="mcol mform"><div class="seg">' +
      '<button class="' + (side === 'buy' ? 'on buy' : '') + '" data-a="mkSide" data-s="buy">Купить</button><button class="' + (side === 'sell' ? 'on sell' : '') + '" data-a="mkSide" data-s="sell">Продать</button></div>' +
      '<p class="small muted">У вас: ' + resIco(res) + fmt(have) + ' · ' + resIco('gold') + fmt(st.res.gold) + '</p>' +
      '<label>Количество (' + (res === 'gems' ? 'шт.' : 'кратно 1 000') + ')<input type="number" min="' + step + '" step="' + step + '" data-a2="mkAmt" data-keep="1" value="' + esc(F.amt) + '" placeholder="' + fmt(step * 10) + '"></label>' +
      '<div class="row quick">' + quick.map((q) => '<button class="btn small" data-a="mkQty" data-n="' + q + '">' + fmt(q) + '</button>').join('') + '<button class="btn small" data-a="mkQty" data-n="' + maxAmt + '">Макс</button></div>' +
      '<label>Цена, золото ' + unitLabel(res) + '<input type="number" min="1" data-a2="mkPrice" data-keep="1" value="' + esc(price) + '"></label>' +
      '<table class="stats small"><tr><td>Сумма</td><td>' + resIco('gold') + fmt(total) + '</td></tr>' + (side === 'sell' ? '<tr><td>Налог биржи ' + (mk.tax * 100).toFixed(1) + '%</td><td>−' + fmt(tax) + '</td></tr><tr><td>Вы получите</td><td><b>' + fmt(total - tax) + '</b></td></tr>' : '') + '</table>' +
      '<div class="row">' + UI.btn(side === 'buy' ? 'Заявка на покупку' : 'Заявка на продажу', 'mkOrder', {}, side === 'buy' ? 'green' : 'red', !amtN) +
      UI.btn(side === 'buy' ? 'Купить по рынку' : 'Продать по рынку', 'mkOrder', { m: 1 }, 'blue', !amtN || (side === 'buy' ? !bestAsk : !bestBid)) + '</div>' +
      '<p class="muted small">Заявка ждёт встречную до 48 ч, ресурсы или золото на это время резервируются. Налог с продажи снижает уровень Торгового поста.</p></div></div>';
    // мои заявки
    const my = mk.mine.filter((x) => x.res === res);
    if (my.length) h += '<h4>Мои заявки: ' + RES_NAME[res] + '</h4>' + ordersTable(my);
    return h;
  }
  function bookRow(kind, r, res, bk) {
    const maxV = Math.max.apply(null, bk.asks.concat(bk.bids).map((x) => x[1])) || 1;
    return '<div class="brow ' + kind + '" data-a="mkPick" data-p="' + r[0] + '" data-s="' + (kind === 'ask' ? 'buy' : 'sell') + '"><i style="width:' + Math.round(r[1] / maxV * 100) + '%"></i><span>' + fmt(r[0]) + '</span><span>' + fmt(r[1]) + (r[2] > 1 ? ' <small>(' + r[2] + ')</small>' : '') + '</span></div>';
  }
  function ordersTable(list) {
    return '<table class="mtable"><tr><th></th><th>Ресурс</th><th>Цена</th><th>Исполнено</th><th></th></tr>' + list.map((o) =>
      '<tr><td><span class="pill ' + o.side + '">' + (o.side === 'buy' ? 'покупка' : 'продажа') + '</span></td><td>' + resIco(o.res) + RES_NAME[o.res] + '</td><td>' + fmt(o.price) + '</td><td>' + fmt(o.amt0 - o.amt) + ' / ' + fmt(o.amt0) + '</td><td>' + UI.btn('Снять', 'mkCancel', { id: o.id }, 'small') + '</td></tr>').join('') + '</table>';
  }
  function clock(t) { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  UI.actions.mkRes = (d) => { F.res = d.r; F.price = ''; F.amt = ''; UI.render(false); };
  UI.actions.mkSide = (d) => { F.side = d.s; F.price = ''; UI.render(false); };
  UI.actions.mkQty = (d) => { F.amt = String(d.n); UI.$$('[data-a2="mkAmt"]').forEach((i) => { i.value = F.amt; }); UI.render(false); };
  UI.actions.mkPick = (d) => { F.price = String(d.p); F.side = d.s; UI.$$('[data-a2="mkPrice"]').forEach((i) => { i.value = F.price; }); UI.render(false); };
  UI.inputs.mkAmt = (i) => { F.amt = i.value; UI.render(false); };
  UI.inputs.mkPrice = (i) => { F.price = i.value; UI.render(false); };
  UI.actions.mkOrder = async (d) => {
    const mk = UI.mk, res = F.res;
    const price = F.price !== '' ? +F.price : (F.side === 'buy' ? (mk.books[res].asks[0] || [mk.price[res]])[0] : (mk.books[res].bids[0] || [mk.price[res]])[0]);
    const r = await act('exOrder', { side: F.side, res: res, amt: +F.amt, price: price, market: d.m === '1' });
    if (r.ok) {
      const f = r.data.filled, left = r.data.left;
      UI.toast(f ? (F.side === 'buy' ? 'Куплено ' : 'Продано ') + fmt(f) + (left ? ', остаток ' + fmt(left) + ' ждёт в стакане' : '') : 'Заявка выставлена', 'good');
      F.amt = ''; UI.$$('[data-a2="mkAmt"]').forEach((i) => { i.value = ''; });
    }
  };
  UI.actions.mkCancel = (d) => act('exCancel', { id: d.id }, 'Заявка снята, резерв возвращён');

  /* ------------------------------ аукцион ------------------------------ */
  const CATS = [['all', 'Все'], ['speed', 'Ускорения'], ['res', 'Ресурсы'], ['cmd', 'Командиры'], ['boost', 'Усиления'], ['other', 'Прочее'], ['lead', 'Мои ставки'], ['mine', 'Мои лоты']];
  function catOf(l) {
    if (l.kind === 'res') return 'res';
    const it = D.ITEMS[l.item];
    if (!it) return 'other';
    if (it.cat === 'speed') return 'speed';
    if (it.cat === 'res') return 'res';
    if (it.cat === 'sculpt' || it.cat === 'cmd') return 'cmd';
    if (it.cat === 'boost' || it.cat === 'shield') return 'boost';
    return 'other';
  }
  function lotIcon(l) { return l.kind === 'item' ? A.itemIcon(l.item) : A.resIcon(l.item); }
  function lotTitle(l) { return l.kind === 'item' ? (D.ITEMS[l.item] ? D.ITEMS[l.item].name : l.item) : RES_NAME[l.item] + ' ' + fmt(l.n); }
  function auction(st) {
    const mk = UI.mk, now = UI.now();
    let h = '<div class="row wrap acats">' + CATS.map((c) => '<button class="tab small ' + (F.aCat === c[0] ? 'on' : '') + '" data-a="aucCat" data-c="' + c[0] + '">' + c[1] + '</button>').join('') + '</div>';
    let lots = mk.lots.filter((l) => l.end > now);
    if (F.aCat === 'mine') lots = lots.filter((l) => l.mine);
    else if (F.aCat === 'lead') lots = lots.filter((l) => l.lead);
    else if (F.aCat !== 'all') lots = lots.filter((l) => catOf(l) === F.aCat);
    h += '<div class="lots">' + (lots.length ? lots.slice(0, 40).map((l) => lotCard(l, st, now)).join('') : '<p class="muted c">Лотов нет. Выставьте свой!</p>') + '</div>';
    h += sellForm(st);
    if (mk.sold && mk.sold.length) h += '<h4>Недавно продано</h4><table class="mtable">' + mk.sold.slice(0, 8).map((s) => '<tr><td>' + clock(s.t) + '</td><td class="ell">' + esc(s.name) + '</td><td>' + resIco('gold') + fmt(s.price) + '</td><td class="ell muted">' + esc(s.s) + ' → ' + esc(s.b) + '</td></tr>').join('') + '</table>';
    return h;
  }
  function lotCard(l, st, now) {
    const left = l.end - now;
    const hot = left < 5 * 60000;
    const cur = l.bid || l.start;
    const myBid = F.bid[l.id] != null ? F.bid[l.id] : String(l.min);
    let actions = '';
    if (l.mine) actions = l.bids ? '<span class="pill">ваш лот</span>' : UI.btn('Снять', 'aucCancel', { id: l.id }, 'small');
    else if (l.lead) actions = '<span class="pill lead">ваша ставка лидирует</span>' + (l.buyout ? UI.btn('Выкуп ' + fmt(l.buyout), 'aucBuy', { id: l.id }, 'small gold', st.res.gold + l.bid < l.buyout) : '');
    else actions = '<div class="bidrow"><input type="number" min="' + l.min + '" data-a2="aucBidIn" data-id="' + l.id + '" data-keep="1" value="' + esc(myBid) + '">' + UI.btn('Ставка', 'aucBid', { id: l.id }, 'small green', st.res.gold < l.min) + '</div>' +
      (l.buyout ? UI.btn('Выкупить за ' + fmt(l.buyout), 'aucBuy', { id: l.id }, 'small gold', st.res.gold < l.buyout) : '');
    return '<div class="lot ' + (l.lead ? 'lead ' : '') + (l.mine ? 'mine ' : '') + (hot ? 'hot' : '') + '" data-k="lot-' + l.id + '">' +
      '<div class="licon"><img src="' + lotIcon(l) + '">' + (l.kind === 'item' && l.n > 1 ? '<b>×' + l.n + '</b>' : '') + '</div>' +
      '<div class="linfo"><b class="ell">' + esc(lotTitle(l)) + '</b><small class="muted ell">Продавец: ' + esc(l.name) + (l.bot ? ' (ИИ)' : '') + '</small>' +
      '<div class="lprice">' + resIco('gold') + '<b>' + fmt(cur) + '</b> <small>' + (l.bid ? l.bids + ' ставок · ' + esc(l.leader) : 'старт') + '</small></div>' +
      '<small class="muted">Оценка ≈ ' + fmt(l.value) + ' · <span class="timer ' + (hot ? 'warn' : '') + '" data-end="' + l.end + '">' + fmtTime(left / 1000) + '</span></small></div>' +
      '<div class="lact">' + actions + '</div></div>';
  }
  function sellForm(st) {
    const items = Object.keys(st.items).filter((id) => st.items[id] > 0 && D.ITEMS[id] && !/^gems_/.test(id)).sort((a, b) => (D.ITEMS[a].cat + D.ITEMS[a].name).localeCompare(D.ITEMS[b].cat + D.ITEMS[b].name));
    const kind = F.lotKind;
    if (kind === 'item' && (!F.lotItem || !st.items[F.lotItem])) F.lotItem = items[0] || '';
    if (kind === 'res' && MK.EX_RES.indexOf(F.lotItem) < 0) F.lotItem = 'food';
    const it = F.lotItem;
    const n = +F.lotN || 0;
    const mk = UI.mk;
    const val = kind === 'item' ? (D.ITEMS[it] ? Math.round((D.ITEMS[it].price || 10) * mk.price.gems * 0.75) * n : 0) : Math.round(n / MK.UNIT[it] * mk.price[it]);
    const start = +F.lotStart || 0, fee = Math.max(5, Math.round(start * 0.01));
    let h = '<div class="box sellf"><h4>Выставить лот</h4><div class="seg">' +
      '<button class="' + (kind === 'item' ? 'on' : '') + '" data-a="lotKind" data-k="item">Предмет</button><button class="' + (kind === 'res' ? 'on' : '') + '" data-a="lotKind" data-k="res">Ресурсы</button></div><div class="form sform">';
    if (kind === 'item') {
      if (!items.length) return h + '<p class="muted">В инвентаре нет предметов.</p></div></div>';
      h += '<label>Предмет<select data-a2="lotItem">' + items.map((id) => '<option value="' + id + '"' + (id === it ? ' selected' : '') + '>' + esc(D.ITEMS[id].name) + ' (×' + fmt(st.items[id]) + ')</option>').join('') + '</select></label>' +
        '<label>Количество<input type="number" min="1" max="' + (st.items[it] || 1) + '" data-a2="lotN" data-keep="1" value="' + esc(F.lotN) + '"></label>';
    } else {
      h += '<label>Ресурс<select data-a2="lotItem">' + MK.EX_RES.map((r) => '<option value="' + r + '"' + (r === it ? ' selected' : '') + '>' + RES_NAME[r] + ' (у вас ' + fmt(r === 'gems' ? st.res.gems : st.res[r]) + ')</option>').join('') + '</select></label>' +
        '<label>Количество' + (it === 'gems' ? '' : ' (от 10 000)') + '<input type="number" min="1" data-a2="lotN" data-keep="1" value="' + esc(F.lotN) + '"></label>';
    }
    h += '<label>Стартовая цена<input type="number" min="10" data-a2="lotStart" data-keep="1" value="' + esc(F.lotStart) + '" placeholder="' + fmt(Math.max(10, Math.round(val * 0.4))) + '"></label>' +
      '<label>Цена выкупа (необязательно)<input type="number" min="0" data-a2="lotBuy" data-keep="1" value="' + esc(F.lotBuy) + '" placeholder="' + fmt(Math.round(val * 0.95)) + '"></label>' +
      '<label>Длительность<select data-a2="lotHours">' + MK.AUC_HOURS.map((hh) => '<option value="' + hh + '"' + (String(hh) === F.lotHours ? ' selected' : '') + '>' + hh + ' ч</option>').join('') + '</select></label></div>' +
      '<p class="small">' + (val ? 'Рыночная оценка: ' + resIco('gold') + '<b>' + fmt(val) + '</b> · ' : '') + 'Сбор за выставление: ' + fmt(fee) + ' · налог с продажи ' + Math.round(mk.aucTax * 100) + '%</p>' +
      UI.btn('Выставить на аукцион', 'lotCreate', {}, 'gold', !n || !start) + '</div>';
    return h;
  }
  UI.actions.aucCat = (d) => { F.aCat = d.c; UI.render(false); };
  UI.actions.lotKind = (d) => { F.lotKind = d.k; F.lotItem = ''; F.lotN = d.k === 'res' ? '10000' : '1'; UI.render(false); };
  ['lotItem', 'lotN', 'lotStart', 'lotBuy', 'lotHours'].forEach((k) => { UI.inputs[k] = (i) => { F[k] = i.value; UI.render(false); }; });
  UI.inputs.aucBidIn = (i) => { F.bid[i.dataset.id] = i.value; };
  UI.actions.aucBid = async (d) => {
    const lot = UI.mk.lots.find((l) => l.id === d.id);
    const amount = +(F.bid[d.id] || (lot && lot.min) || 0);
    const r = await act('aucBid', { id: d.id, amount: amount }, 'Ставка принята');
    if (r.ok) delete F.bid[d.id];
  };
  UI.actions.aucBuy = (d) => { const l = UI.mk.lots.find((x) => x.id === d.id); UI.confirm('Выкупить «' + esc(lotTitle(l)) + '» за ' + fmt(l.buyout) + ' золота?', () => act('aucBuyout', { id: d.id }, 'Лот ваш! Он уже в инвентаре')); };
  UI.actions.aucCancel = (d) => act('aucCancel', { id: d.id }, 'Лот снят и возвращён');
  UI.actions.lotCreate = async () => {
    const r = await act('aucCreate', { kind: F.lotKind, item: F.lotItem, n: +F.lotN, start: +F.lotStart, buyout: +F.lotBuy || 0, hours: +F.lotHours }, 'Лот выставлен на аукцион');
    if (r.ok) { F.lotStart = ''; F.lotBuy = ''; F.aCat = 'mine'; UI.$$('[data-a2="lotStart"],[data-a2="lotBuy"]').forEach((i) => { i.value = ''; }); }
  };

  /* ------------------------------ мои сделки ------------------------------ */
  function mine(st) {
    const mk = UI.mk, now = UI.now();
    let h = '<h4>Заявки на бирже (' + mk.mine.length + ' из ' + mk.maxOrders + ')</h4>' + (mk.mine.length ? ordersTable(mk.mine) : '<p class="muted">Открытых заявок нет.</p>');
    const myLots = mk.lots.filter((l) => (l.mine || l.lead) && l.end > now);
    h += '<h4>Лоты и ставки</h4>' + (myLots.length ? '<div class="lots">' + myLots.map((l) => lotCard(l, st, now)).join('') + '</div>' : '<p class="muted">Нет активных лотов и ставок.</p>');
    h += '<h4>Журнал</h4>' + (mk.log.length ? '<ul class="mlog">' + mk.log.map((e) => '<li><small>' + clock(e.t) + '</small> ' + esc(e.text) + '</li>').join('') + '</ul>' : '<p class="muted">Здесь появятся ваши сделки.</p>');
    return h;
  }

  /* ============================== ИГРОКИ В СЕТИ ============================== */
  UI.panels.online = {
    title: function () { return 'Игроки в сети'; },
    live: false,
    render: function (o) {
      if (!G.net || G.net.mode !== 'online') {
        return '<p>В одиночной игре в королевстве только вы и правители под управлением ИИ.</p><p class="muted">Чтобы видеть других игроков, войдите на сервер королевства (вкладка «Вход в королевство» на экране входа).</p>';
      }
      if (!o.data) {
        if (!o.loading) {
          o.loading = true;
          G.net.send('online', {}).then((r) => {
            o.loading = false;
            if (r.ok && UI.cur && UI.cur.name === 'online') { UI.cur.opts.data = r.data; G.onlineN = r.data.n; UI.render(false); UI.renderHUD(); }
          });
        }
        return '<p class="muted">Загрузка…</p>';
      }
      const d = o.data;
      let h = '<div class="row"><span class="onl inline"><i></i>Сейчас в игре: <b>' + d.n + '</b></span><span style="flex:1"></span>' + UI.btn('⟳ Обновить', 'onlineRefresh', {}, 'small') + '</div>';
      if (d.list.length <= 1) h += '<p class="muted">Кроме вас сейчас никого нет. Позовите друзей — королевство станет живее!</p>';
      h += '<div class="olist">' + d.list.map((p) =>
        '<div class="orow' + (p.me ? ' me' : '') + '"><img src="' + A.civEmblem(p.civ) + '" alt=""><div class="oinfo"><b><i class="odot"></i>' + (p.tag ? '[' + esc(p.tag) + '] ' : '') + esc(p.name) + (p.me ? ' <small>(вы)</small>' : '') + '</b>' +
        '<small>' + esc(D.CIVS[p.civ] ? D.CIVS[p.civ].name : '') + ' · Ратуша ' + p.ch + ' · мощь ' + fmt(p.power) + (p.ally && !p.me ? ' · союзник' : '') + '</small></div>' +
        (p.me ? '' : '<div class="obtn">' + UI.btn('Профиль', 'playerInfo', { pid: p.id }, 'small') + UI.btn('📍', 'mapGoto', { x: p.x, y: p.y }, 'small blue') + UI.btn('✉', 'mailCompose', { to: p.name }, 'small') + '</div>') + '</div>').join('') + '</div>';
      if (d.n > d.list.length) h += '<p class="muted small">Показаны первые ' + d.list.length + ' по мощи.</p>';
      return h;
    }
  };
  UI.actions.onlineRefresh = () => { if (UI.cur && UI.cur.name === 'online') { UI.cur.opts.data = null; UI.render(false); } };
})();
