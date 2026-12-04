/*
 * Королевства — игровой движок, часть 3: биржа ресурсов и аукцион.
 *
 * Биржа: стакан заявок на покупку и продажу еды, дерева, камня и самоцветов за золото.
 *   Цена — золото за 1000 ед. ресурса (самоцветы — за 1 шт.). Заявки встречно сводятся по лучшей цене,
 *   сделка идёт по цене заявки, стоявшей в стакане. Курс — цена последней сделки, есть свечи по часам.
 * Аукцион: лоты (предметы, ресурсы, самоцветы) со стартовой ценой и выкупом, ставки в золоте,
 *   продление при ставке в последние минуты, возврат перебитых ставок, налог с продажи.
 * ИИ-правители торгуют на бирже и аукционе сами: продают излишки, покупают нехватку, выставляют и выкупают лоты.
 */
(function (root, install) {
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (E) {
  'use strict';
  const D = E.D;
  const int = E.int;
  const MIN = 60000, HOUR = 3600000;
  const C = E.CMDS;

  const EX_RES = ['food', 'wood', 'stone', 'gems'];
  const BASE = { food: 520, wood: 520, stone: 780, gems: 130 }; // золото за единицу торга
  const UNIT = { food: 1000, wood: 1000, stone: 1000, gems: 1 };
  const ORDER_TTL = 48 * HOUR, MAX_ORDERS = 12, MAX_LOTS = 6;
  const AUC_HOURS = [1, 4, 12, 24];
  const AUC_TAX = 0.05, AUC_STEP = 0.05, AUC_EXTEND = 2 * MIN;
  const NO_AUCTION = { gems_100: 1, gems_500: 1 };
  E.MARKET = { EX_RES: EX_RES, BASE: BASE, UNIT: UNIT, AUC_HOURS: AUC_HOURS, AUC_TAX: AUC_TAX, AUC_STEP: AUC_STEP, ORDER_TTL: ORDER_TTL, MAX_ORDERS: MAX_ORDERS, MAX_LOTS: MAX_LOTS };

  function mk(w) {
    if (!w.market) w.market = { seq: 1, orders: {}, lots: {}, price: {}, hist: {}, trades: [] };
    const m = w.market;
    m.orders = m.orders || {}; m.lots = m.lots || {}; m.price = m.price || {}; m.hist = m.hist || {}; m.trades = m.trades || [];
    EX_RES.forEach((r) => { if (!(m.price[r] > 0)) m.price[r] = BASE[r]; if (!m.hist[r]) m.hist[r] = []; });
    return m;
  }
  E.market = mk;
  const exTax = (p) => Math.max(0.005, 0.03 - (E.lvl(p, 'tradingpost') || 0) * 0.001);
  E.exTax = exTax;
  const goldOf = (res, amt, price) => Math.round(amt / UNIT[res] * price);
  const resName = (r) => r === 'gems' ? 'Самоцветы' : D.RESOURCES[r].name;
  function plog(p, text, now) { if (p.bot) return; p.mkLog = p.mkLog || []; p.mkLog.unshift({ t: now, text: text }); if (p.mkLog.length > 40) p.mkLog.length = 40; }
  function addRes(p, r, n) { if (r === 'gems') p.res.gems += n; else p.res[r] += n; }
  function hasRes(p, r) { return r === 'gems' ? p.res.gems : p.res[r]; }
  // ценность предмета в золоте (по цене в самоцветах и текущему курсу самоцветов)
  function itemValue(w, id) { const it = D.ITEMS[id]; if (!it) return 0; return Math.round((it.price || 10) * mk(w).price.gems * 0.75); }
  function lotValue(w, l) { return l.kind === 'item' ? itemValue(w, l.item) * l.n : goldOf(l.item, l.n, mk(w).price[l.item]); }
  E.lotValue = lotValue;

  /* ------------------------------ сделки на бирже ------------------------------ */
  function record(w, m, res, price, amt, buyer, seller, now) {
    m.price[res] = price;
    const h = m.hist[res];
    const bucket = Math.floor(now / HOUR) * HOUR;
    let c = h[h.length - 1];
    if (!c || c.t !== bucket) { c = { t: bucket, o: price, h: price, l: price, c: price, v: 0 }; h.push(c); if (h.length > 72) h.shift(); }
    c.h = Math.max(c.h, price); c.l = Math.min(c.l, price); c.c = price; c.v += amt;
    m.trades.unshift({ t: now, res: res, price: price, amt: amt, b: buyer ? buyer.name : '—', s: seller ? seller.name : '—' });
    if (m.trades.length > 40) m.trades.length = 40;
  }
  function closeOrder(w, m, o, now, why) {
    const p = w.players[o.pid];
    if (p) {
      if (o.side === 'buy' && o.esc > 0) p.res.gold += o.esc;
      if (o.side === 'sell' && o.amt > 0) addRes(p, o.res, o.amt);
      if (why) { plog(p, why, now); E.toast(w, p.id, why); }
      if (!p.bot && E.markDirty) E.markDirty(w, 'market_order_close');
    }
    delete m.orders[o.id];
  }
  function settle(w, m, buy, sell, q, price, now, takerSide) {
    const res = buy.res;
    const bp = w.players[buy.pid], sp = w.players[sell.pid];
    const gold = goldOf(res, q, price);
    const reserved = Math.min(buy.esc, goldOf(res, q, buy.price));
    buy.esc -= reserved;
    buy.amt -= q; sell.amt -= q;
    if (bp) { addRes(bp, res, q); if (reserved > gold) bp.res.gold += reserved - gold; }
    const net = sp ? Math.floor(gold * (1 - exTax(sp))) : 0;
    if (sp) sp.res.gold += net;
    record(w, m, res, price, q, bp, sp, now);
    const qty = E.fmt(q) + ' ' + resName(res).toLowerCase();
    if (bp) plog(bp, 'Куплено ' + qty + ' за ' + E.fmt(gold) + ' золота', now);
    if (sp) plog(sp, 'Продано ' + qty + ' за ' + E.fmt(net) + ' золота (после налога)', now);
    // тот, чья заявка ждала в стакане, узнаёт о сделке всплывающим сообщением
    const maker = takerSide === 'buy' ? sp : bp;
    if (maker && !maker.bot) E.toast(w, maker.id, 'Биржа: ' + (takerSide === 'buy' ? 'продано ' : 'куплено ') + qty, 'good');
    if (E.markDirty && ((bp && !bp.bot) || (sp && !sp.bot))) E.markDirty(w, 'market_trade');
    if (buy.amt <= 0) closeOrder(w, m, buy, now);
    if (sell.amt <= 0) closeOrder(w, m, sell, now);
  }
  function matchOrder(w, m, o, now) {
    const opp = [];
    for (const id in m.orders) {
      const x = m.orders[id];
      if (x.res !== o.res || x.side === o.side || x.amt <= 0 || x.pid === o.pid) continue;
      if (o.side === 'buy' ? x.price <= o.price : x.price >= o.price) opp.push(x);
    }
    opp.sort((a, b) => o.side === 'buy' ? (a.price - b.price || a.t - b.t) : (b.price - a.price || a.t - b.t));
    let filled = 0;
    for (const x of opp) {
      if (o.amt <= 0) break;
      const q = Math.min(o.amt, x.amt);
      if (q <= 0) continue;
      if (o.side === 'buy') settle(w, m, o, x, q, x.price, now, 'buy');
      else settle(w, m, x, o, q, x.price, now, 'sell');
      filled += q;
    }
    return filled;
  }
  // стакан: лучшие цены покупки и продажи (агрегировано по цене)
  function book(m, res, depth) {
    const bids = {}, asks = {};
    for (const id in m.orders) {
      const o = m.orders[id];
      if (o.res !== res || o.amt <= 0) continue;
      const t = o.side === 'buy' ? bids : asks;
      t[o.price] = t[o.price] || [o.price, 0, 0];
      t[o.price][1] += o.amt; t[o.price][2]++;
    }
    return {
      bids: Object.values(bids).sort((a, b) => b[0] - a[0]).slice(0, depth || 8),
      asks: Object.values(asks).sort((a, b) => a[0] - b[0]).slice(0, depth || 8)
    };
  }
  E.marketBook = book;

  /* ------------------------------ команды биржи ------------------------------ */
  C.exOrder = function (w, p, a, now) {
    const m = mk(w);
    const res = String(a.res), side = a.side === 'sell' ? 'sell' : 'buy';
    if (EX_RES.indexOf(res) < 0) return { error: 'Этот ресурс не торгуется на бирже' };
    let amt = int(a.amt);
    if (UNIT[res] > 1) amt = Math.floor(amt / 1000) * 1000;
    if (amt < (UNIT[res] > 1 ? 1000 : 1)) return { error: res === 'gems' ? 'Минимум — 1 самоцвет' : 'Минимум — 1 000 ед. (кратно 1 000)' };
    let price = int(a.price);
    const bk = book(m, res, 1);
    if (a.market) {
      // по рынку: берём лучшую встречную цену с запасом 15% и не оставляем остаток в стакане
      const best = side === 'buy' ? (bk.asks[0] && bk.asks[0][0]) : (bk.bids[0] && bk.bids[0][0]);
      if (!best) return { error: side === 'buy' ? 'Сейчас никто не продаёт этот ресурс' : 'Сейчас никто не покупает этот ресурс' };
      price = side === 'buy' ? Math.ceil(best * 1.15) : Math.max(1, Math.floor(best * 0.85));
    }
    if (price < 1) return { error: 'Укажите цену' };
    if (price > m.price[res] * 20 || price < Math.max(1, m.price[res] / 20)) return { error: 'Цена слишком далека от рыночной' };
    const mine = Object.values(m.orders).filter((o) => o.pid === p.id).length;
    if (!a.market && mine >= MAX_ORDERS) return { error: 'Не больше ' + MAX_ORDERS + ' заявок одновременно' };
    const o = { id: 'o' + (m.seq++), pid: p.id, name: p.name, side: side, res: res, price: price, amt: amt, amt0: amt, t: now, esc: 0, bot: !!p.bot };
    if (side === 'buy') {
      const need = goldOf(res, amt, price);
      if (p.res.gold < need) return { error: 'Не хватает золота: нужно ' + E.fmt(need) };
      p.res.gold -= need; o.esc = need;
    } else {
      if (hasRes(p, res) < amt) return { error: 'Не хватает ресурса' };
      addRes(p, res, -amt);
    }
    m.orders[o.id] = o;
    const filled = matchOrder(w, m, o, now);
    if (m.orders[o.id] && (a.market || a.ioc)) closeOrder(w, m, o, now);
    if (!p.bot && filled === 0 && m.orders[o.id]) plog(p, 'Заявка: ' + (side === 'buy' ? 'покупка ' : 'продажа ') + E.fmt(amt) + ' ' + resName(res).toLowerCase() + ' по ' + E.fmt(price), now);
    E.daily && !p.bot && E.daily(p, 'trade', 1, now);
    return { data: { filled: filled, left: m.orders[o.id] ? m.orders[o.id].amt : 0 } };
  };
  C.exCancel = function (w, p, a, now) {
    const m = mk(w);
    const o = m.orders[a.id];
    if (!o || o.pid !== p.id) return { error: 'Заявка не найдена' };
    closeOrder(w, m, o, now);
    return {};
  };

  /* ------------------------------ админка ------------------------------ */
  // снять лот без победителя: ставка возвращается, предмет — продавцу
  function adminDropLot(w, m, l) {
    if (l.bidder && w.players[l.bidder]) w.players[l.bidder].res.gold += l.bid;
    delete m.lots[l.id];
    if (w.players[l.pid]) { if (l.kind === 'item') E.addItem(w.players[l.pid], l.item, l.n); else addRes(w.players[l.pid], l.item, l.n); }
  }
  E.marketAdmin = function (w, action, a, now) {
    const m = mk(w);
    a = a || {};
    if (action === 'stats') {
      const st = { price: m.price, base: BASE, unit: UNIT, orders: { buy: 0, sell: 0, bots: 0, players: 0 }, lots: { total: 0, bots: 0, withBids: 0 }, trades: m.trades.slice(0, 20), sold: (m.sold || []).slice(0, 10) };
      for (const id in m.orders) { const o = m.orders[id]; st.orders[o.side]++; st.orders[o.bot ? 'bots' : 'players']++; }
      for (const id in m.lots) { const l = m.lots[id]; st.lots.total++; if (l.bot) st.lots.bots++; if (l.bidder) st.lots.withBids++; }
      st.lotList = Object.values(m.lots).sort((x, y) => x.end - y.end).slice(0, 100).map((l) => ({ id: l.id, name: E.lotName(l), seller: l.name, bot: l.bot, bid: l.bid, start: l.start, buyout: l.buyout, bidder: l.bidderName, end: l.end }));
      return st;
    }
    if (action === 'setPrice') {
      if (EX_RES.indexOf(a.res) < 0) return { error: 'Нет такого ресурса' };
      const pr = Math.max(1, Math.round(Number(a.price) || 0));
      m.price[a.res] = pr; return {};
    }
    if (action === 'resetPrices') { EX_RES.forEach((r) => { m.price[r] = BASE[r]; m.hist[r] = []; }); m.trades = []; return {}; }
    if (action === 'cancelOrders') { let n = 0; for (const id of Object.keys(m.orders)) { const o = m.orders[id]; if (a.botsOnly && !o.bot) continue; closeOrder(w, m, o, now, o.bot ? null : 'Администратор снял вашу заявку на бирже, резерв возвращён'); n++; } return { n: n }; }
    if (action === 'cancelLots') { let n = 0; for (const id of Object.keys(m.lots)) { const l = m.lots[id]; if (a.botsOnly && !l.bot) continue; if (a.id && l.id !== a.id) continue; adminDropLot(w, m, l); n++; } return { n: n }; }
    return { error: 'Неизвестное действие' };
  };
  // перед удалением игрока: снять его заявки и лоты, вернуть чужие ставки
  E.marketPurgePlayer = function (w, pid, now) {
    const m = mk(w);
    for (const id of Object.keys(m.orders)) if (m.orders[id].pid === pid) delete m.orders[id];
    for (const id of Object.keys(m.lots)) {
      const l = m.lots[id];
      if (l.pid === pid) { if (l.bidder && w.players[l.bidder]) w.players[l.bidder].res.gold += l.bid; delete m.lots[id]; }
      else if (l.bidder === pid) { l.bid = 0; l.bidder = null; l.bidderName = ''; }
    }
  };

  /* ------------------------------ аукцион ------------------------------ */
  function lotName(l) {
    if (l.kind === 'item') return (D.ITEMS[l.item] ? D.ITEMS[l.item].name : l.item) + (l.n > 1 ? ' ×' + l.n : '');
    return resName(l.item) + ' ' + E.fmt(l.n);
  }
  E.lotName = lotName;
  function minBid(l) { return l.bid ? Math.max(l.bid + 1, Math.ceil(l.bid * (1 + AUC_STEP))) : l.start; }
  E.minBid = minBid;
  function giveLot(w, p, l) { if (!p) return; if (l.kind === 'item') E.addItem(p, l.item, l.n); else addRes(p, l.item, l.n); }
  function finishLot(w, m, l, now, buyout) {
    const seller = w.players[l.pid], winner = l.bidder ? w.players[l.bidder] : null;
    delete m.lots[l.id];
    if (winner) {
      giveLot(w, winner, l);
      const net = Math.floor(l.bid * (1 - AUC_TAX));
      if (seller) seller.res.gold += net;
      if (winner && !winner.bot) { E.mail(w, winner, 'system', 'Аукцион: лот ваш', 'Вы ' + (buyout ? 'выкупили' : 'выиграли') + ' лот «' + lotName(l) + '» за ' + E.fmt(l.bid) + ' золота. Он уже в вашем ' + (l.kind === 'item' ? 'инвентаре.' : 'хранилище.')); plog(winner, 'Аукцион: получен лот «' + lotName(l) + '» за ' + E.fmt(l.bid), now); }
      if (seller && !seller.bot) { E.mail(w, seller, 'system', 'Аукцион: лот продан', 'Лот «' + lotName(l) + '» продан игроку ' + winner.name + ' за ' + E.fmt(l.bid) + ' золота. После налога ' + Math.round(AUC_TAX * 100) + '% вы получили ' + E.fmt(net) + ' золота.'); plog(seller, 'Аукцион: продан лот «' + lotName(l) + '», +' + E.fmt(net) + ' золота', now); }
      m.sold = (m.sold || []); m.sold.unshift({ t: now, name: lotName(l), price: l.bid, s: l.name, b: winner.name }); if (m.sold.length > 20) m.sold.length = 20;
    } else {
      giveLot(w, seller, l);
      if (seller && !seller.bot) { E.mail(w, seller, 'system', 'Аукцион: лот не продан', 'На лот «' + lotName(l) + '» не было ставок. Он возвращён вам.'); plog(seller, 'Аукцион: лот «' + lotName(l) + '» возвращён', now); }
    }
    if (E.markDirty && ((seller && !seller.bot) || (winner && !winner.bot))) E.markDirty(w, 'auction_finish');
  }
  C.aucCreate = function (w, p, a, now) {
    const m = mk(w);
    const kind = a.kind === 'res' ? 'res' : 'item';
    const item = String(a.item || '');
    let n = int(a.n);
    if (n < 1) return { error: 'Укажите количество' };
    if (kind === 'item') {
      if (!D.ITEMS[item] || NO_AUCTION[item]) return { error: 'Этот предмет нельзя выставить' };
      if ((p.items[item] || 0) < n) return { error: 'Не хватает предметов' };
    } else {
      if (EX_RES.indexOf(item) < 0) return { error: 'Этот ресурс нельзя выставить' };
      if (item !== 'gems') { n = Math.floor(n / 1000) * 1000; if (n < 10000) return { error: 'Минимальный лот — 10 000 ед.' }; }
      if (hasRes(p, item) < n) return { error: 'Не хватает ресурса' };
    }
    const start = int(a.start), buyout = int(a.buyout);
    if (start < 10) return { error: 'Стартовая цена — от 10 золота' };
    if (buyout && buyout <= start) return { error: 'Цена выкупа должна быть выше стартовой' };
    const hours = AUC_HOURS.indexOf(int(a.hours)) >= 0 ? int(a.hours) : 12;
    const mine = Object.values(m.lots).filter((l) => l.pid === p.id).length;
    if (mine >= MAX_LOTS) return { error: 'Не больше ' + MAX_LOTS + ' лотов одновременно' };
    const fee = Math.max(5, Math.round(start * 0.01));
    if (p.res.gold < fee) return { error: 'Нужно ' + fee + ' золота на сбор за выставление' };
    p.res.gold -= fee;
    if (kind === 'item') E.takeItem(p, item, n); else addRes(p, item, -n);
    const l = { id: 'l' + (m.seq++), pid: p.id, name: p.name, kind: kind, item: item, n: n, start: start, buyout: buyout || 0, bid: 0, bidder: null, bidderName: '', bids: 0, t0: now, end: now + hours * HOUR, bot: !!p.bot };
    m.lots[l.id] = l;
    plog(p, 'Аукцион: выставлен лот «' + lotName(l) + '» (сбор ' + fee + ' золота)', now);
    return { data: { id: l.id } };
  };
  function placeBid(w, m, p, l, amount, now) {
    // вернуть ставку прежнему лидеру
    if (l.bidder) {
      const prev = w.players[l.bidder];
      if (prev) {
        prev.res.gold += l.bid;
        if (!prev.bot && prev.id !== p.id) { E.mail(w, prev, 'system', 'Аукцион: ставку перебили', 'Вашу ставку ' + E.fmt(l.bid) + ' на лот «' + lotName(l) + '» перебил ' + p.name + ' (' + E.fmt(amount) + '). Золото возвращено.'); E.toast(w, prev.id, 'Вашу ставку на «' + lotName(l) + '» перебили', 'bad'); if (E.markDirty) E.markDirty(w, 'auction_outbid'); }
      }
    }
    p.res.gold -= amount;
    l.bid = amount; l.bidder = p.id; l.bidderName = p.name; l.bids++;
    if (l.end - now < AUC_EXTEND) l.end = now + AUC_EXTEND;
  }
  C.aucBid = function (w, p, a, now) {
    const m = mk(w);
    const l = m.lots[a.id];
    if (!l || l.end <= now) return { error: 'Лот уже закрыт' };
    if (l.pid === p.id) return { error: 'Нельзя делать ставки на свой лот' };
    if (l.bidder === p.id) return { error: 'Ваша ставка уже лидирует' };
    let amount = int(a.amount) || minBid(l);
    if (amount < minBid(l)) return { error: 'Минимальная ставка — ' + E.fmt(minBid(l)) };
    if (l.buyout && amount >= l.buyout) return C.aucBuyout(w, p, a, now);
    if (p.res.gold < amount) return { error: 'Не хватает золота' };
    placeBid(w, m, p, l, amount, now);
    plog(p, 'Аукцион: ставка ' + E.fmt(amount) + ' на «' + lotName(l) + '»', now);
    return { data: { bid: amount } };
  };
  C.aucBuyout = function (w, p, a, now) {
    const m = mk(w);
    const l = m.lots[a.id];
    if (!l || l.end <= now) return { error: 'Лот уже закрыт' };
    if (!l.buyout) return { error: 'У лота нет цены выкупа' };
    if (l.pid === p.id) return { error: 'Это ваш лот' };
    const own = l.bidder === p.id ? l.bid : 0;
    if (p.res.gold + own < l.buyout) return { error: 'Не хватает золота' };
    placeBid(w, m, p, l, l.buyout, now);
    finishLot(w, m, l, now, true);
    return { data: { bought: true } };
  };
  C.aucCancel = function (w, p, a, now) {
    const m = mk(w);
    const l = m.lots[a.id];
    if (!l || l.pid !== p.id) return { error: 'Лот не найден' };
    if (l.bidder) return { error: 'На лот уже есть ставки — снять нельзя' };
    delete m.lots[l.id];
    giveLot(w, p, l);
    plog(p, 'Аукцион: лот «' + lotName(l) + '» снят', now);
    return {};
  };

  /* ------------------------------ данные для окна рынка ------------------------------ */
  C.market = function (w, p, a, now) {
    const m = mk(w);
    const books = {}, hist = {};
    EX_RES.forEach((r) => { books[r] = book(m, r, 8); hist[r] = m.hist[r].slice(-48); });
    const mine = Object.values(m.orders).filter((o) => o.pid === p.id).sort((x, y) => y.t - x.t)
      .map((o) => ({ id: o.id, side: o.side, res: o.res, price: o.price, amt: o.amt, amt0: o.amt0, t: o.t }));
    const lots = Object.values(m.lots).sort((x, y) => x.end - y.end).map((l) => ({
      id: l.id, name: l.name, kind: l.kind, item: l.item, n: l.n, start: l.start, buyout: l.buyout, bid: l.bid, bids: l.bids,
      leader: l.bidderName, end: l.end, mine: l.pid === p.id, lead: l.bidder === p.id, min: minBid(l), value: lotValue(w, l), bot: l.bot
    }));
    return { data: {
      price: m.price, base: BASE, unit: UNIT, tax: exTax(p), aucTax: AUC_TAX, books: books, hist: hist, trades: m.trades.slice(0, 25),
      mine: mine, log: (p.mkLog || []).slice(0, 25), lots: lots, sold: (m.sold || []).slice(0, 10), now: now, maxOrders: MAX_ORDERS, maxLots: MAX_LOTS
    } };
  };

  /* ------------------------------ тик рынка ------------------------------ */
  E.marketTick = function (w, now) {
    const m = mk(w);
    if (m.nextTick && now < m.nextTick) return;
    m.nextTick = now + 1000;
    for (const id in m.orders) {
      const o = m.orders[id];
      if (now - o.t > ORDER_TTL) closeOrder(w, m, o, now, 'Биржа: заявка истекла, остаток возвращён');
    }
    for (const id in m.lots) { const l = m.lots[id]; if (l.end <= now) finishLot(w, m, l, now, false); }
    // гильдия купцов: если в стакане пусто, кто-то из ИИ-правителей выставит заявку
    if ((!m.nextSeed || now >= m.nextSeed) && (!E.gcfg || E.gcfg(w).bots.market)) {
      m.nextSeed = now + 30000;
      const bots = Object.values(w.players).filter((p) => p.bot);
      if (!bots.length) return;
      // на аукционе всегда должно быть что посмотреть: ИИ выставляет трофеи из походов
      if (Object.keys(m.lots).length < 10) {
        const p = bots[Math.floor(Math.random() * bots.length)];
        const pool = ['speed_univ_15m', 'speed_univ_60m', 'speed_univ_3h', 'speed_build_60m', 'speed_build_3h', 'speed_research_60m', 'speed_research_3h', 'speed_train_60m', 'speed_heal_60m',
          'tome_1000', 'tome_5000', 'boost_gather_8h', 'boost_atk_2h', 'boost_def_2h', 'key_silver', 'key_gold', 'ap_100', 'shield_8h', 'sculpt_epic', 'sculpt_elite', 'res_food_3', 'res_wood_3', 'res_stone_3', 'res_gold_2', 'tp_random'];
        const cmds = Object.keys(D.COMMANDERS).filter((c) => D.COMMANDERS[c].rarity !== 'legendary' || Math.random() < 0.15);
        const id = Math.random() < 0.18 ? 'sc_' + cmds[Math.floor(Math.random() * cmds.length)] : pool[Math.floor(Math.random() * pool.length)];
        if (D.ITEMS[id]) {
          const n = /^sc_/.test(id) ? E.rand(1, 5) : E.rand(1, 3);
          E.addItem(p, id, n);
          const val = itemValue(w, id) * n;
          C.aucCreate(w, p, { kind: 'item', item: id, n: n, start: Math.max(10, Math.round(val * (0.2 + Math.random() * 0.25))), buyout: Math.round(val * (0.8 + Math.random() * 0.35)), hours: AUC_HOURS[E.rand(0, 3)] }, now);
        }
      }
      EX_RES.forEach((res) => {
        const bk = book(m, res, 1);
        if (!bk.asks.length) {
          const s = bots.filter((p) => hasRes(p, res) > (res === 'gems' ? 80 : 40000));
          if (s.length) { const p = s[Math.floor(Math.random() * s.length)]; C.exOrder(w, p, { side: 'sell', res: res, amt: res === 'gems' ? E.rand(5, 30) : E.rand(5, 20) * 1000, price: quote(m, res, 'sell') }, now); }
        }
        if (!bk.bids.length) {
          const b = bots.filter((p) => p.res.gold > 60000);
          if (b.length) { const p = b[Math.floor(Math.random() * b.length)]; C.exOrder(w, p, { side: 'buy', res: res, amt: res === 'gems' ? E.rand(5, 30) : E.rand(5, 20) * 1000, price: quote(m, res, 'buy') }, now); }
        }
      });
    }
  };

  /* ------------------------------ ИИ на рынке ------------------------------ */
  function want(p) {
    // сколько ресурсов «хочется» держать про запас — растёт с уровнем Ратуши
    const ch = E.chLvl(p);
    return 15000 + ch * ch * 2200;
  }
  function quote(m, res, side) {
    // котировка вокруг смеси текущего курса и базовой цены (тянет курс к норме)
    const fair = m.price[res] * 0.85 + BASE[res] * 0.15;
    const k = side === 'sell' ? 0.96 + Math.random() * 0.09 : 0.94 + Math.random() * 0.09;
    return Math.max(1, Math.round(fair * k));
  }
  E.botMarket = function (w, p, now) {
    const m = mk(w);
    if (Math.random() > 0.45) return;
    const my = Object.values(m.orders).filter((o) => o.pid === p.id);
    // старые заявки снимаем
    my.forEach((o) => { if (now - o.t > 6 * HOUR && Math.random() < 0.5) closeOrder(w, m, o, now); });
    const open = Object.values(m.orders).filter((o) => o.pid === p.id).length;
    const target = want(p);
    if (open < 4) {
      const res = EX_RES[Math.floor(Math.random() * EX_RES.length)];
      if (res === 'gems') {
        if (p.res.gems > 400 && Math.random() < 0.5) C.exOrder(w, p, { side: 'sell', res: 'gems', amt: E.rand(10, Math.min(120, Math.floor(p.res.gems * 0.2))), price: quote(m, 'gems', 'sell') }, now);
        else if (p.res.gold > target * 3 && Math.random() < 0.4) C.exOrder(w, p, { side: 'buy', res: 'gems', amt: E.rand(5, 60), price: quote(m, 'gems', 'buy') }, now);
      } else {
        const have = p.res[res];
        const bk = book(m, res, 1), fair = m.price[res] * 0.85 + BASE[res] * 0.15;
        // срочная нужда или большой излишек — сделка сразу по лучшей встречной цене
        if (have < target * 0.4 && bk.asks.length && bk.asks[0][0] <= fair * 1.07 && p.res.gold > 5000) {
          const amt = Math.min(bk.asks[0][1], Math.floor(p.res.gold * 0.3 / bk.asks[0][0]) * 1000, Math.ceil((target - have) * 0.5 / 1000) * 1000);
          if (amt >= 1000) { C.exOrder(w, p, { side: 'buy', res: res, amt: amt, price: bk.asks[0][0], ioc: 1 }, now); return; }
        }
        if (have > target * 3 && bk.bids.length && bk.bids[0][0] >= fair * 0.94) {
          const amt = Math.min(bk.bids[0][1], Math.floor((have - target) * 0.2 / 1000) * 1000);
          if (amt >= 1000) { C.exOrder(w, p, { side: 'sell', res: res, amt: amt, price: bk.bids[0][0], ioc: 1 }, now); return; }
        }
        if (have > target * 2.2) {
          const amt = Math.floor((have - target) * (0.1 + Math.random() * 0.25) / 1000) * 1000;
          if (amt >= 1000) C.exOrder(w, p, { side: 'sell', res: res, amt: amt, price: quote(m, res, 'sell') }, now);
        } else if (have < target * 0.6 && p.res.gold > 3000) {
          const price = quote(m, res, 'buy');
          const maxAmt = Math.floor(p.res.gold * 0.35 / price) * 1000;
          const amt = Math.min(maxAmt, Math.floor((target - have) * 0.5 / 1000) * 1000);
          if (amt >= 1000) C.exOrder(w, p, { side: 'buy', res: res, amt: amt, price: price }, now);
        } else if (Math.random() < 0.25) {
          // маркетмейкер: небольшая заявка с обеих сторон, чтобы в стакане всегда было с кем торговать
          const side = Math.random() < 0.5 ? 'buy' : 'sell';
          const amt = E.rand(2, 12) * 1000;
          if (side === 'sell' && have > amt * 3) C.exOrder(w, p, { side: 'sell', res: res, amt: amt, price: quote(m, res, 'sell') }, now);
          if (side === 'buy' && p.res.gold > goldOf(res, amt, m.price[res]) * 4) C.exOrder(w, p, { side: 'buy', res: res, amt: amt, price: quote(m, res, 'buy') }, now);
        }
      }
    }
    // аукцион: ставки на выгодные лоты
    const lots = Object.values(m.lots).filter((l) => l.pid !== p.id && l.bidder !== p.id && l.end > now).sort(() => Math.random() - 0.5).slice(0, 3);
    for (const l of lots) {
      if (Math.random() > 0.7) continue;
      const val = lotValue(w, l);
      const useful = l.kind === 'item' && /^sc_/.test(l.item) ? (p.cmds[l.item.slice(3)] ? 1.4 : 0.6) : 1;
      const limit = val * (0.55 + Math.random() * 0.25) * useful;
      const next = minBid(l);
      if (l.buyout && l.buyout <= limit * 0.9 && p.res.gold > l.buyout * 3) C.aucBuyout(w, p, { id: l.id }, now);
      else if (next <= limit && p.res.gold > next * 3) C.aucBid(w, p, { id: l.id, amount: next }, now);
    }
    // аукцион: выставить излишек предметов
    const myLots = Object.values(m.lots).filter((l) => l.pid === p.id).length;
    if (myLots < 2 && Math.random() < 0.12) {
      const cands = Object.keys(p.items).filter((id) => p.items[id] >= 2 && D.ITEMS[id] && !NO_AUCTION[id] && /^(speed_|res_|tome_|boost_|sc_|key_|ap_)/.test(id) && !(/^sc_/.test(id) && p.cmds[id.slice(3)]));
      if (cands.length) {
        const id = cands[Math.floor(Math.random() * cands.length)];
        const n = Math.max(1, Math.min(p.items[id] - 1, E.rand(1, 5)));
        const val = itemValue(w, id) * n;
        if (val >= 50) C.aucCreate(w, p, { kind: 'item', item: id, n: n, start: Math.max(10, Math.round(val * (0.25 + Math.random() * 0.2))), buyout: Math.round(val * (0.85 + Math.random() * 0.3)), hours: AUC_HOURS[E.rand(0, 3)] }, now);
      } else if (p.res.stone > want(p) * 3 && Math.random() < 0.3) {
        const n = Math.floor(p.res.stone * 0.15 / 10000) * 10000;
        if (n >= 10000) { const val = goldOf('stone', n, m.price.stone); C.aucCreate(w, p, { kind: 'res', item: 'stone', n: n, start: Math.round(val * 0.5), buyout: Math.round(val * 1.05), hours: 4 }, now); }
      }
    }
  };

  // подключение к тику мира и к мыслям ботов
  const baseTick = E.tick;
  E.tick = function (w, now) { baseTick(w, now); E.marketTick(w, now); };
});
