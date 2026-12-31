/*
 * Королевства — интерфейс (часть 2): командиры, предметы, лавка, таверна, альянс, чат, почта,
 * задания, VIP, рейтинг, профиль, настройки, кузница, лицей, торговля, армия, карта и поход.
 */
(function () {
  'use strict';
  const D = window.GameData, E = window.Engine, A = window.Art, UI = window.UI;
  const fmt = E.fmt, fmtTime = E.fmtTime, esc = UI.esc, resIco = UI.resIco;

  /* ============================== КОМАНДИРЫ ============================== */
  const RORDER = { legendary: 0, epic: 1, elite: 2, advanced: 3 };
  function skillDesc(s, lvl) {
    const L = Math.max(1, lvl);
    if (s.type === 'active') {
      const f = s.f[L - 1];
      return { damage: 'Ярость 1000: наносит урон (коэффициент ' + f + ')' + (s.pve ? ', усилен против варваров' : ''), heal: 'Ярость 1000: исцеляет раненых в бою (коэффициент ' + f + ')', shield: 'Ярость 1000: снижает получаемый урон на ' + f + '% на 3 раунда', buffAtk: 'Ярость 1000: +' + f + '% к атаке отряда на 3 раунда', debuff: 'Ярость 1000: снижает защиту врага на ' + f + '% на 3 раунда' }[s.kind];
    }
    return UI.effText(s.eff, s.v[L - 1]);
  }
  UI.skillDesc = skillDesc;
  UI.panels.cmds = {
    title: 'Командиры', cls: 'wide',
    render: function (o) {
      const st = G.st;
      const owned = Object.keys(st.cmds).sort((a, b) => RORDER[D.COMMANDERS[a].rarity] - RORDER[D.COMMANDERS[b].rarity] || st.cmds[b].lvl - st.cmds[a].lvl);
      const others = Object.keys(D.COMMANDERS).filter((id) => !st.cmds[id]).sort((a, b) => (st.items['sc_' + b] || 0) - (st.items['sc_' + a] || 0) || RORDER[D.COMMANDERS[a].rarity] - RORDER[D.COMMANDERS[b].rarity]);
      const sel = o.sel && D.COMMANDERS[o.sel] ? o.sel : owned[0];
      let h = '<div class="cwrap"><div class="clist scroll2">';
      owned.forEach((id) => {
        const c = st.cmds[id];
        h += '<div class="ccard ' + (id === sel ? 'on' : '') + '" data-a="cmdSel" data-c="' + id + '"><img src="' + A.portrait(id, 96) + '"><span>' + esc(D.COMMANDERS[id].name) + '</span><small>ур. ' + c.lvl + ' · ' + '★'.repeat(c.stars) + '</small>' + (c.busy ? '<em>в походе</em>' : '') + (E.talentPoints(c).free > 0 ? '<i class="dot"></i>' : '') + '</div>';
      });
      h += '<div class="csep">Не получены</div>';
      others.forEach((id) => {
        const n = st.items['sc_' + id] || 0, need = D.COMMANDER_UNLOCK[D.COMMANDERS[id].rarity];
        h += '<div class="ccard locked ' + (id === sel ? 'on' : '') + '" data-a="cmdSel" data-c="' + id + '"><img src="' + A.portrait(id, 96) + '"><span>' + esc(D.COMMANDERS[id].name) + '</span><small>' + n + '/' + need + '</small>' + (n >= need ? '<i class="dot"></i>' : '') + '</div>';
      });
      h += '</div><div class="cdetail">' + cmdDetail(sel, o) + '</div></div>';
      return h;
    }
  };
  function cmdDetail(id, o) {
    const st = G.st;
    const def = D.COMMANDERS[id];
    const c = st.cmds[id];
    const rar = D.RARITY[def.rarity];
    let h = '<div class="chead"><canvas class="cport" data-c="' + id + '" width="232" height="232" title="Нажмите, чтобы командир заговорил" style="background-image:url(' + A.portrait(id, 128) + ')"></canvas><div><h3>' + esc(def.name) + '</h3><span class="rar" style="background:' + rar.color + '">' + rar.name + '</span>' +
      '<p class="muted">' + (D.CIVS[def.civ] ? 'Цивилизация: ' + esc(D.CIVS[def.civ].name) : '') + '</p><div class="tals">' + def.talents.map((t) => '<span class="tal">' + esc(D.TALENTS[t].name) + '</span>').join('') + '</div></div></div>';
    if (!c) {
      const n = st.items['sc_' + id] || 0, need = D.COMMANDER_UNLOCK[def.rarity];
      h += '<div class="box"><p>Скульптуры: <b>' + n + ' / ' + need + '</b></p><div class="tbar big"><i style="width:' + Math.min(100, n / need * 100) + '%"></i></div>' + UI.btn('Призвать', 'cmdSummon', { c: id }, 'green', n < need) +
        '<p class="muted">Скульптуры выпадают в таверне. Можно получить и самого командира целиком.</p></div>';
      h += '<h4>Навыки</h4>' + def.skills.map((s, i) => '<div class="skill"><b>' + (i === 0 ? '⚡ ' : '') + esc(s.name) + '</b><span>' + esc(skillDesc(s, 1)) + '</span></div>').join('');
      return h;
    }
    const maxL = E.cmdMaxLevel(c);
    const need = D.xpForLevel(def.rarity, c.lvl);
    h += '<div class="box"><p>Уровень <b>' + c.lvl + '</b> / ' + maxL + ' · <span class="stars">' + '★'.repeat(c.stars) + '<span class="off">' + '★'.repeat(6 - c.stars) + '</span></span>' + (c.busy ? ' · <span class="warn">в походе</span>' : '') + '</p>' +
      '<div class="tbar"><i style="width:' + Math.min(100, c.xp / need * 100) + '%"></i><span>' + fmt(c.xp) + ' / ' + fmt(need) + ' опыта</span></div>';
    const tomes = Object.keys(st.items).filter((k) => D.ITEMS[k] && D.ITEMS[k].xp).sort((a, b) => D.ITEMS[a].xp - D.ITEMS[b].xp);
    if (c.lvl < maxL || c.xp < need) {
      if (tomes.length) h += '<div class="tomes">' + tomes.map((k) => '<div class="tome">' + UI.itemSlot(k, st.items[k]) + UI.btn('+' + fmt(D.ITEMS[k].xp), 'useTome', { c: id, item: k, n: 1 }, 'small') + (st.items[k] > 1 ? UI.btn('×' + Math.min(st.items[k], 10), 'useTome', { c: id, item: k, n: Math.min(st.items[k], 10) }, 'small') : '') + '</div>').join('') + '</div>';
      else h += '<p class="muted">Опыт дают победы над варварами и фолианты знаний.</p>';
    }
    if (c.lvl >= maxL && c.stars < 6) {
      const cost = D.STAR_COST[def.rarity][c.stars - 1];
      h += '<p>Повышение звезды откроет уровни до ' + Math.min(60, (c.stars + 1) * 10) + '.</p>' + UI.btn('Повысить звезду (' + cost + ' скульптур звёздного света, есть ' + (st.items.starlight || 0) + ')', 'cmdStar', { c: id }, 'gold', (st.items.starlight || 0) < cost);
    }
    h += '</div>';
    // навыки
    const own = st.items['sc_' + id] || 0, uni = st.items['sculpt_' + def.rarity] || 0;
    h += '<h4>Навыки <small class="muted">скульптуры: ' + own + ' личных + ' + uni + ' универсальных</small></h4>';
    def.skills.forEach((s, i) => {
      const l = c.sk[i];
      const cost = E.skillCost(id, c, i);
      h += '<div class="skill ' + (l ? '' : 'off') + '"><b>' + (i === 0 ? '⚡ ' : '') + esc(s.name) + ' <span class="sl">' + '●'.repeat(l) + '<span class="off">' + '●'.repeat(5 - l) + '</span></span></b><span>' + esc(skillDesc(s, l || 1)) + '</span>' +
        (l < 5 ? UI.btn((l ? 'Улучшить' : 'Открыть') + ' (' + cost + ')', 'cmdSkill', { c: id, i: i }, 'small', own + uni < cost || (i > 0 && !c.sk[i - 1])) : '') + '</div>';
    });
    // таланты
    const tp = E.talentPoints(c);
    h += '<h4>Таланты <small class="muted">свободно очков: ' + tp.free + ' из ' + tp.total + '</small></h4><div class="talents">';
    def.talents.forEach((t) => {
      const v = c.tal[t] || 0;
      const eff = D.TALENTS[t].eff;
      h += '<div class="talent"><b>' + esc(D.TALENTS[t].name) + ' <span>' + v + '/30</span></b><small>' + Object.keys(eff).map((k) => esc(D.EFFECT_NAMES[k]) + ' +' + Math.round(eff[k] * v * 10) / 10 + '%').join('<br>') + '</small><div class="row">' +
        UI.btn('+1', 'cmdTal', { c: id, t: t, n: 1 }, 'small', tp.free < 1 || v >= 30) + UI.btn('+5', 'cmdTal', { c: id, t: t, n: Math.min(5, tp.free, 30 - v) }, 'small', tp.free < 1 || v >= 30) + '</div></div>';
    });
    h += '</div>' + UI.btn('Сбросить таланты' + (c.lvl >= 10 ? ' (Книга завета: ' + (st.items.covenant || 0) + ')' : ' (бесплатно)'), 'cmdReset', { c: id }, 'small');
    // снаряжение
    h += '<h4>Снаряжение</h4><div class="equip">';
    Object.keys(D.EQUIP_SLOTS).forEach((slot) => {
      const eq = c.eq[slot];
      const avail = Object.keys(st.eqInv || {}).filter((k) => D.EQUIPMENT[k].slot === slot && st.eqInv[k] > 0);
      h += '<div class="eslot">' + '<small>' + D.EQUIP_SLOTS[slot] + '</small>' + (eq ? '<b>' + esc(D.EQUIPMENT[eq].name) + '</b><em>' + UI.effText(D.EQUIPMENT[eq].eff, D.EQUIPMENT[eq].val) + '</em>' + UI.btn('Снять', 'unequip', { c: id, s: slot }, 'small') : avail.length ? avail.map((k) => UI.btn(esc(D.EQUIPMENT[k].name), 'equip', { c: id, e: k }, 'small')).join('') : '<em class="muted">пусто</em>') + '</div>';
    });
    h += '</div>';
    // итоговые бонусы
    const cb = E.cmdBonus(UI.pl(), id);
    const keys = Object.keys(cb).filter((k) => cb[k]);
    if (keys.length) h += '<h4>Бонусы командира в походе</h4><p class="muted">' + keys.map((k) => UI.effText(k, cb[k])).join(' · ') + '</p>';
    return h;
  }
  UI.actions.cmdSel = (d) => { UI.cur.opts.sel = d.c; UI.render(false); };
  UI.actions.cmdSummon = (d) => UI.send('cmdSummon', { cmd: d.c });
  UI.actions.useTome = async (d) => { const r = await UI.send('useItem', { item: d.item, count: +d.n, cmd: d.c }); if (r.ok) UI.toast('Опыт получен', 'good'); };
  UI.actions.cmdStar = (d) => UI.send('cmdStar', { cmd: d.c }, 'Звезда повышена!');
  UI.actions.cmdSkill = (d) => UI.send('cmdSkill', { cmd: d.c, idx: +d.i }, 'Навык улучшен');
  UI.actions.cmdTal = (d) => UI.send('cmdTalent', { cmd: d.c, spec: d.t, n: +d.n });
  UI.actions.cmdReset = (d) => UI.confirm('Сбросить все таланты командира?', () => UI.send('cmdReset', { cmd: d.c }, 'Таланты сброшены'));
  UI.actions.equip = (d) => UI.send('equip', { cmd: d.c, eq: d.e });
  UI.actions.unequip = (d) => UI.send('unequip', { cmd: d.c, slot: d.s });

  /* ============================== ПРЕДМЕТЫ ============================== */
  UI.panels.items = {
    title: 'Предметы', cls: 'wide',
    render: function (o) {
      const st = G.st;
      const cat = o.cat || 'speed';
      let h = '<div class="tabs">' + Object.keys(D.ITEM_CATS).map((c) => '<button class="tab ' + (c === cat ? 'on' : '') + '" data-a="itemTab" data-c="' + c + '">' + D.ITEM_CATS[c] + '</button>').join('') + '</div>';
      let ids = Object.keys(st.items).filter((id) => D.ITEMS[id] && D.ITEMS[id].cat === cat && st.items[id] > 0);
      if (o.res) ids = ids.filter((id) => D.ITEMS[id].res === o.res);
      ids.sort((a, b) => (D.ITEMS[a].secs || D.ITEMS[a].amount || D.ITEMS[a].xp || 0) - (D.ITEMS[b].secs || D.ITEMS[b].amount || D.ITEMS[b].xp || 0) || a.localeCompare(b));
      const sel = o.sel && st.items[o.sel] ? o.sel : ids[0];
      h += '<div class="iwrap"><div class="igrid scroll2">' + (ids.length ? ids.map((id) => '<div class="' + (id === sel ? 'on' : '') + '">' + UI.itemSlot(id, st.items[id], 'itemSel', { i: id }) + '</div>').join('') : '<p class="muted">Нет предметов этой категории.</p>') + '</div><div class="idetail">';
      if (sel) {
        const it = D.ITEMS[sel];
        h += '<div class="ihead">' + UI.itemSlot(sel, st.items[sel]) + '<div><h3>' + esc(it.name) + '</h3><p>' + esc(it.desc || '') + '</p><p class="muted">У вас: ' + fmt(st.items[sel]) + '</p></div></div>';
        if (it.cat === 'speed') h += '<p class="muted">Ускорения применяются к таймерам: нажмите на строку очереди слева или кнопку «Ускорить» в здании.</p>';
        else if (it.cat === 'cmd' && it.xp) {
          h += '<p>Выберите командира:</p><div class="row wrap">' + Object.keys(st.cmds).map((c) => '<button class="btn small" data-a="useTome" data-c="' + c + '" data-item="' + sel + '" data-n="1"><img class="ri" src="' + A.portrait(c, 64) + '"> ' + esc(D.COMMANDERS[c].name) + ' (' + st.cmds[c].lvl + ')</button>').join('') + '</div>';
        } else if (it.cat === 'sculpt' || it.sculpt || it.id === 'starlight' || it.id === 'covenant') h += UI.btn('К командирам', 'go', { p: 'cmds', o: JSON.stringify({ sel: it.cmd || '' }) }, 'blue');
        else if (it.cat === 'key') h += UI.btn('В таверну', 'go', { p: 'tavern' }, 'blue');
        else if (it.cat === 'mat') h += UI.btn('В кузницу', 'go', { p: 'blacksmith' }, 'blue');
        else if (it.cat === 'tp') {
          if (it.id === 'tp_random') h += UI.btn('Телепортироваться', 'useItem', { i: sel, n: 1 }, 'green');
          else h += UI.btn('Выбрать место на карте', 'tpMode', { i: sel }, 'green');
        } else if (sel === 'civ_change') {
          h += '<div class="row wrap">' + Object.keys(D.CIVS).map((c) => UI.btn(esc(D.CIVS[c].name), 'useItemCiv', { i: sel, civ: c }, 'small')).join('') + '</div>';
        } else if (sel === 'name_change') {
          h += '<input type="text" maxlength="16" placeholder="Новое имя" data-keep="newname" id="newname">' + UI.btn('Сменить', 'useItemName', { i: sel }, 'green');
        } else if (sel === 'blueprint') h += '<p class="muted">Используется автоматически при улучшении зданий до 25 уровня.</p>';
        else {
          const n = st.items[sel];
          h += '<div class="row">' + UI.btn('Использовать', 'useItem', { i: sel, n: 1 }, 'green') + (n > 1 && it.cat === 'res' ? UI.btn('Использовать все (' + n + ')', 'useItem', { i: sel, n: n }, '') : '') + '</div>';
        }
      }
      h += '</div></div>';
      return h;
    }
  };
  UI.actions.itemTab = (d) => { UI.cur.opts = { cat: d.c }; UI.render(true); };
  UI.actions.itemSel = (d) => { UI.cur.opts.sel = d.i; UI.render(false); };
  UI.actions.useItem = async (d) => { const r = await UI.send('useItem', { item: d.i, count: +d.n || 1 }); if (r.ok) UI.toast('Использовано: ' + D.ITEMS[d.i].name, 'good'); };
  UI.actions.useItemCiv = (d) => UI.confirm('Сменить цивилизацию на «' + D.CIVS[d.civ].name + '»?', () => UI.send('useItem', { item: d.i, civ: d.civ }, 'Цивилизация изменена'));
  UI.actions.useItemName = () => { const v = (UI.$('#newname') || {}).value; UI.send('useItem', { item: 'name_change', name: v }, 'Имя изменено'); };
  UI.actions.tpMode = (d) => { UI.close(); G.setView('map'); window.WMap.tpMode = d.i; UI.toast('Выберите место для города на карте', 'info'); };

  /* ============================== ЛАВКА ============================== */
  UI.panels.shop = {
    title: 'Лавка', cls: 'wide',
    render: function (o) {
      const st = G.st;
      const cat = o.cat || 'speed';
      const cats = ['speed', 'res', 'boost', 'shield', 'cmd', 'key', 'tp', 'other', 'mat'];
      let h = '<p class="muted">Самоцветы: <b>' + fmt(st.res.gems) + '</b>. Самоцветы добываются в шахтах на карте, за задания, VIP и повышение Ратуши.</p>';
      h += '<div class="tabs">' + cats.map((c) => '<button class="tab ' + (c === cat ? 'on' : '') + '" data-a="shopTab" data-c="' + c + '">' + D.ITEM_CATS[c] + '</button>').join('') + '</div><div class="shop scroll2">';
      Object.values(D.ITEMS).filter((it) => it.cat === cat && it.price).forEach((it) => {
        h += '<div class="srow">' + UI.itemSlot(it.id, st.items[it.id] || 0) + '<div><b>' + esc(it.name) + '</b><small>' + esc(it.desc || '') + '</small></div>' + UI.gemBtn(it.price, 'buy', { i: it.id, n: 1 }) + (it.price * 10 <= st.res.gems ? UI.btn('×10', 'buy', { i: it.id, n: 10 }, 'small') : '') + '</div>';
      });
      return h + '</div>';
    }
  };
  UI.actions.shopTab = (d) => { UI.cur.opts = { cat: d.c }; UI.render(true); };
  UI.actions.buy = (d) => UI.send('buy', { item: d.i, count: +d.n }, 'Куплено');

  /* ============================== ТАВЕРНА ============================== */
  UI.panels.tavern = {
    title: 'Таверна', cls: 'wide',
    render: function (o) {
      const st = G.st, now = UI.now();
      let h = '<div class="chests">';
      [['silver', 'Серебряный сундук', 'key_silver'], ['gold', 'Золотой сундук', 'key_gold']].forEach((c) => {
        const T = D.TAVERN[c[0]];
        const free = st.tavern[c[0]] <= now;
        const keys = st.items[c[2]] || 0;
        h += '<div class="chest ' + c[0] + '"><div class="cimg">' + chestSvg(c[0]) + '</div><h3>' + c[1] + '</h3>' +
          (free ? UI.btn('Открыть бесплатно', 'tavernOpen', { c: c[0], p: 'free', n: 1 }, 'green') : '<p class="muted">Бесплатно через <span class="timer" data-end="' + st.tavern[c[0]] + '"></span></p>') +
          '<p>Ключи: <b>' + keys + '</b></p><div class="row">' + UI.btn('Открыть ключом', 'tavernOpen', { c: c[0], p: 'key', n: 1 }, '', keys < 1) + UI.btn('×10', 'tavernOpen', { c: c[0], p: 'key', n: 10 }, '', keys < 10) + '</div>' +
          '<div class="row">' + UI.gemBtn(T.gemPrice, 'tavernOpen', { c: c[0], p: 'gems', n: 1 }) + UI.gemBtn(Math.round(T.gemPrice * 9), 'tavernOpen', { c: c[0], p: 'gems', n: 10 }, '×10') + '</div>' +
          '<small class="muted">' + (c[0] === 'silver' ? 'Скульптуры элитных и эпических командиров, ускорения, ресурсы, фолианты.' : 'Легендарные и эпические командиры и скульптуры, звёздный свет, крупные ускорения.') + '</small></div>';
      });
      h += '</div>';
      if (o.loot) {
        h += '<h3>Награда</h3><div class="loot">' + o.loot.map((l, i) => {
          if (l.kind === 'cmd') return '<div class="lcard cmd" style="animation-delay:' + (i * 0.08) + 's"><canvas class="cport" data-c="' + l.id + '" width="160" height="160" style="background-image:url(' + A.portrait(l.id, 96) + ')"></canvas><b>Командир!</b><span>' + esc(D.COMMANDERS[l.id].name) + '</span></div>';
          return '<div class="lcard" style="animation-delay:' + (i * 0.08) + 's">' + UI.itemSlot(l.id, l.n) + '<span>' + esc(D.ITEMS[l.id] ? D.ITEMS[l.id].name : l.id) + '</span>' + (l.dup ? '<small>дубликат → скульптуры</small>' : '') + '</div>';
        }).join('') + '</div>';
      }
      return h;
    }
  };
  function renderLootCards(loot) {
    return '<div class="loot">' + (loot || []).map((l, i) => {
      if (l.kind === 'cmd') return '<div class="lcard cmd" style="animation-delay:' + (i * 0.08) + 's"><canvas class="cport" data-c="' + l.id + '" width="160" height="160" style="background-image:url(' + A.portrait(l.id, 96) + ')"></canvas><b>Командир!</b><span>' + esc(D.COMMANDERS[l.id].name) + '</span></div>';
      if (l.kind === 'res') return '<div class="lcard" style="animation-delay:' + (i * 0.08) + 's"><img class="ri-loot" src="' + A.resIcon(l.id) + '"><b>+' + fmt(l.n) + '</b><span>' + esc(D.RESOURCES[l.id] ? D.RESOURCES[l.id].name : l.id) + '</span></div>';
      return '<div class="lcard" style="animation-delay:' + (i * 0.08) + 's">' + UI.itemSlot(l.id, l.n) + '<span>' + esc(D.ITEMS[l.id] ? D.ITEMS[l.id].name : l.id) + '</span>' + (l.dup ? '<small>дубликат → скульптуры</small>' : '') + '</div>';
    }).join('') + '</div>';
  }
  function rewardObjToLoot(rew) {
    const out = [];
    if (!rew) return out;
    Object.keys(D.RESOURCES).forEach((k) => { if (rew[k]) out.push({ kind: 'res', id: k, n: rew[k] }); });
    (rew.items || []).forEach((it) => out.push({ kind: 'item', id: it[0], n: it[1] }));
    return out;
  }
  function chestSvg(kind, w, h, open) {
    if (window.ChestArt && window.ChestArt.chestDataUrl) {
      const url = window.ChestArt.chestDataUrl(kind, w || 180, h || 136, open ? { open: true } : null);
      if (url) return '<img class="chest-art" src="' + url + '" alt="" draggable="false">';
    }
    const c = kind === 'gold' ? ['#c99a1e', '#f5d36b', '#7a5a10'] : ['#8d99a6', '#d7dde3', '#4a5560'];
    return '<svg viewBox="0 0 100 80" width="110"><rect x="10" y="32" width="80" height="40" rx="4" fill="' + c[0] + '" stroke="' + c[2] + '" stroke-width="3"/><path d="M10 34 Q50 0 90 34 Z" fill="' + c[1] + '" stroke="' + c[2] + '" stroke-width="3"/><rect x="44" y="30" width="12" height="16" rx="2" fill="' + c[2] + '"/><rect x="10" y="50" width="80" height="5" fill="' + c[2] + '" opacity=".5"/></svg>';
  }
  UI.actions.tavernOpen = async function (d) {
    const count = +d.n || 1;
    const r = await UI.send('tavern', { chest: d.c, pay: d.p, count: count });
    if (r.ok) {
      UI.cur.opts.loot = r.data.loot;
      UI.render(false);
      if (G.sfx) G.sfx('chest');
      if (window.ChestArt && window.ChestArt.openAnimation) {
        window.ChestArt.openAnimation({
          kind: d.c,
          count: count,
          lootHtml: renderLootCards(r.data.loot)
        });
      }
    }
  };

  /* ============================== АЛЬЯНС ============================== */
  UI.panels.alliance = {
    title: function () { return G.st.alliance ? esc(G.st.alliance.name) + ' [' + esc(G.st.alliance.tag) + ']' : 'Альянс'; },
    cls: 'wide',
    render: function (o) {
      const st = G.st;
      if (!st.alliance) {
        let h = '<p>Вступите в альянс: союзники ускоряют строительство, исследования и лечение помощью, торгуют ресурсами и защищают друг друга.</p>';
        h += '<div class="box"><h3>Альянсы королевства</h3>';
        if (!o.list) { G.net.send('allianceList', {}).then((r) => { if (r.ok && UI.cur && UI.cur.name === 'alliance') { UI.cur.opts.list = r.data; UI.render(false); } }); h += '<p class="muted">Загрузка…</p>'; }
        else if (!o.list.length) h += '<p class="muted">Пока нет ни одного альянса — создайте первый!</p>';
        else h += '<table class="stats list">' + o.list.map((a) => '<tr><td><b>[' + esc(a.tag) + ']</b> ' + esc(a.name) + '<br><small class="muted">' + esc(a.desc || '') + '</small></td><td>👥 ' + a.members + '</td><td>⚔ ' + fmt(a.power) + '</td><td>' + (a.open ? UI.btn('Вступить', 'aJoin', { id: a.id }, 'green small') : 'закрыт') + '</td></tr>').join('') + '</table>';
        h += '</div><div class="box"><h3>Создать альянс</h3><div class="form"><input type="text" maxlength="24" placeholder="Название" id="aname" data-keep="aname"><input type="text" maxlength="4" placeholder="Тег (2–4)" id="atag" data-keep="atag"><input type="text" maxlength="200" placeholder="Описание" id="adesc" data-keep="adesc">' + UI.gemBtn(200, 'aCreate', {}, 'Создать') + '</div></div>';
        return h;
      }
      const al = st.alliance;
      const tab = o.tab || 'members';
      const ral = st.rallies || [];
      let h = '<div class="tabs">' + [['members', 'Участники'], ['help', 'Помощь (' + al.helps.length + ')'], ['rally', 'Сборы (' + ral.length + ')'], ['info', 'Информация'], ['send', 'Торговля']].map((t) => '<button class="tab ' + (t[0] === tab ? 'on' : '') + '" data-a="aTab" data-t="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
      const me = al.members.find((m) => m.id === st.id) || { rank: 1 };
      if (tab === 'members') {
        const ms = al.members.slice().sort((a, b) => b.rank - a.rank || b.power - a.power);
        h += '<table class="stats list">' + ms.map((m) => '<tr><td><img class="ri" src="' + A.civEmblem(m.civ) + '"> <b>' + esc(m.name) + '</b> <span class="rank">R' + m.rank + '</span>' + (m.online ? ' <span class="on">●</span>' : '') + '<br><small class="muted">Ратуша ' + m.ch + ' · ⚔ ' + fmt(m.power) + ' · (' + m.x + ', ' + m.y + ')</small></td><td>' +
          (m.id !== st.id ? UI.btn('📍', 'mapGoto', { x: m.x, y: m.y }, 'small') + (me.rank >= 4 && m.rank < me.rank ? UI.btn('▲', 'aPromote', { pid: m.id, r: Math.min(4, m.rank + 1) }, 'small') + UI.btn('▼', 'aPromote', { pid: m.id, r: Math.max(1, m.rank - 1) }, 'small') + UI.btn('Исключить', 'aKick', { pid: m.id, n: m.name }, 'small red') : '') + (me.rank === 5 ? UI.btn('Лидер', 'aLead', { pid: m.id, n: m.name }, 'small') : '') : '') + '</td></tr>').join('') + '</table>';
      } else if (tab === 'help') {
        h += '<div class="row">' + UI.btn('🤝 Помочь всем', 'helpAll', {}, 'green', !al.helps.length) + '</div>';
        h += al.helps.length ? '<table class="stats list">' + al.helps.map((x) => '<tr><td><b>' + esc(x.name) + '</b>: ' + esc(x.label) + '</td><td>' + x.n + '/' + x.max + '</td></tr>').join('') + '</table>' : '<p class="muted">Сейчас никому не нужна помощь.</p>';
        h += '<p class="muted">Каждая помощь сокращает таймер союзника. Запросить помощь можно кнопкой 🤝 в очереди.</p>';
      } else if (tab === 'rally') {
        if (!ral.length) h += '<p class="muted">Активных сборов нет. Объявить сбор можно на карте: выберите крепость варваров или вражеский город (нужен Замок).</p>';
        else h += ral.map((r) => '<div class="box"><b>' + esc(r.leader) + '</b> → ' + esc(r.target) + ' ' + UI.btn('(' + r.tx + ', ' + r.ty + ')', 'mapGoto', { x: r.tx, y: r.ty }, 'small') +
          '<p>Войска: <b>' + fmt(r.total) + ' / ' + fmt(r.cap) + '</b> · участников: ' + r.n + '</p>' +
          (r.launched ? '<p class="good">Сбор выступил, прибытие через <span class="timer" data-end="' + r.arrive + '">' + fmtTime((r.arrive - UI.now()) / 1000) + '</span></p>' : '<p>Выступление через <span class="timer" data-end="' + r.launch + '">' + fmtTime((r.launch - UI.now()) / 1000) + '</span></p>') +
          '<div class="row">' + (!r.launched && !r.joined ? UI.btn('Присоединиться', 'marchDlg', { kind: 'joinRally', target: r.id, x: r.tx, y: r.ty }, 'green') : '') + (r.joined ? '<span class="good">Вы участвуете</span>' : '') +
          (!r.launched && r.pid === st.id ? UI.btn('Отменить сбор', 'rallyCancel', { id: r.id }, 'red small') : '') + '</div></div>').join('');
        h += '<p class="muted">Крепости варваров слишком сильны для одного отряда — их берут только сбором. Награду получает каждый участник.</p>';
      } else if (tab === 'info') {
        const lead = al.members.find((m) => m.id === al.leader);
        h += '<p>Лидер: <b>' + esc(lead ? lead.name : '—') + '</b> · участников: ' + al.members.length + ' · мощь: ' + fmt(al.members.reduce((s, m) => s + m.power, 0)) + '</p>';
        h += me.rank >= 4 ? '<div class="form"><input type="text" maxlength="200" id="adesc2" data-keep="adesc2" value="' + esc(al.desc) + '">' + UI.btn('Сохранить описание', 'aDesc', {}, 'small') + '<label><input type="checkbox" id="aopen" ' + (al.open ? 'checked' : '') + ' data-a="aOpen"> Свободный вход</label></div>' : '<p>' + esc(al.desc) + '</p>';
        h += '<h4>Журнал</h4><ul class="log">' + al.log.map((l) => '<li><small>' + new Date(l.t).toLocaleString('ru-RU') + '</small> ' + esc(l.text) + '</li>').join('') + '</ul>';
        h += UI.btn('Покинуть альянс', 'aLeave', {}, 'red');
      } else if (tab === 'send') {
        const tl = E.lvl(st, 'tradingpost');
        if (!tl) h += '<p class="warn">Нужен Торговый пост (открывается на 10 ур. Ратуши).</p>';
        else h += UI.panels.tradingpost.render({});
      }
      return h;
    }
  };
  UI.actions.aTab = (d) => { UI.cur.opts.tab = d.t; UI.render(true); };
  UI.actions.rallyCancel = (d) => UI.confirm('Отменить сбор? Все войска вернутся.', () => UI.send('rallyCancel', { rally: d.id }, 'Сбор отменён'));
  UI.actions.aJoin = (d) => UI.send('allianceJoin', { id: d.id }, 'Вы вступили в альянс!');
  UI.actions.aCreate = () => UI.send('allianceCreate', { name: UI.$('#aname').value, tag: UI.$('#atag').value, desc: UI.$('#adesc').value }, 'Альянс создан!');
  UI.actions.aLeave = () => UI.confirm('Покинуть альянс?', () => UI.send('allianceLeave', {}, 'Вы покинули альянс'));
  UI.actions.aKick = (d) => UI.confirm('Исключить ' + esc(d.n) + '?', () => UI.send('allianceKick', { pid: d.pid }));
  UI.actions.aPromote = (d) => UI.send('alliancePromote', { pid: d.pid, rank: +d.r });
  UI.actions.aLead = (d) => UI.confirm('Передать лидерство игроку ' + esc(d.n) + '?', () => UI.send('alliancePromote', { pid: d.pid, rank: 5 }));
  UI.actions.aDesc = () => UI.send('allianceSet', { desc: UI.$('#adesc2').value }, 'Сохранено');
  UI.actions.aOpen = (d, el) => UI.send('allianceSet', { open: el.checked });
  UI.actions.helpAll = async () => { const r = await UI.send('helpAll', {}); if (r.ok) UI.toast('Вы помогли ' + r.data.helped + ' раз', 'good'); };

  UI.panels.tradingpost = {
    title: 'Торговый пост', render: function () {
      const st = G.st;
      if (!st.alliance) return '<p>Вступите в альянс, чтобы отправлять ресурсы союзникам.</p>';
      const tl = E.lvl(st, 'tradingpost');
      if (!tl) return '<p class="warn">Нужен Торговый пост.</p>';
      const others = st.alliance.members.filter((m) => m.id !== st.id);
      if (!others.length) return '<p class="muted">В альянсе нет других участников.</p>';
      return '<p>Налог: <b>' + Math.max(8, 30 - tl) + '%</b> · грузоподъёмность: <b>' + fmt(100000 + tl * 60000) + '</b></p><div class="form"><select id="tpTo" data-keep="tpTo">' + others.map((m) => '<option value="' + m.id + '">' + esc(m.name) + '</option>').join('') + '</select>' +
        D.RES_KEYS.map((k) => '<label class="resin">' + resIco(k) + '<input type="number" min="0" id="tp_' + k + '" data-keep="tp_' + k + '" placeholder="0"></label>').join('') + UI.btn('Отправить', 'sendRes', {}, 'green') + '</div>';
    }
  };
  UI.actions.sendRes = function () {
    const res = {}; D.RES_KEYS.forEach((k) => { res[k] = +(UI.$('#tp_' + k).value || 0); });
    UI.send('sendRes', { to: UI.$('#tpTo').value, res: res }, 'Ресурсы отправлены');
  };

  /* ============================== ЧАТ ============================== */
  UI.chat = { ch: 'world', world: [], alliance: [], open: false, loaded: false };
  UI.toggleChat = function (force) {
    const el = UI.$('#chat');
    UI.chat.open = force != null ? force : !UI.chat.open;
    el.classList.toggle('show', UI.chat.open);
    if (UI.chat.open) {
      G.chatUnread = 0; UI.renderBadges();
      if (!UI.chat.loaded) G.net.send('chatHistory', {}).then((r) => { if (r.ok) { UI.chat.world = r.data.world; UI.chat.alliance = r.data.alliance; UI.chat.loaded = true; UI.renderChat(); } });
      UI.renderChat();
      setTimeout(() => { const i = UI.$('#chatIn'); if (i && window.innerWidth > 700) i.focus(); }, 50);
    }
  };
  UI.renderChat = function () {
    const el = UI.$('#chat');
    const c = UI.chat;
    const list = c[c.ch] || [];
    UI.morph(el, '<div class="chead2"><button class="tab ' + (c.ch === 'world' ? 'on' : '') + '" data-a="chatCh" data-c="world">Королевство</button><button class="tab ' + (c.ch === 'alliance' ? 'on' : '') + '" data-a="chatCh" data-c="alliance"' + (G.st.alliance ? '' : ' disabled') + '>Альянс</button><button class="pclose" data-a="chatClose">✕</button></div>' +
      '<div class="cmsgs" id="cmsgs">' + (list.length ? list.map((m) => '<div class="cmsg ' + (m.pid === G.st.id ? 'me' : '') + '"><img src="' + A.civEmblem(m.civ || 'rome') + '"><div><b data-a="playerInfo" data-pid="' + m.pid + '">' + (m.tag ? '[' + esc(m.tag) + '] ' : '') + esc(m.name) + '</b> <small>' + new Date(m.t).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) + '</small><p>' + esc(m.text) + '</p></div></div>').join('') : '<p class="muted">Сообщений пока нет.</p>') + '</div>' +
      '<form class="cform" data-form="chat"><input id="chatIn" type="text" maxlength="300" placeholder="Сообщение…" autocomplete="off"><button class="btn green">➤</button></form>');
    const box = UI.$('#cmsgs'); if (box) box.scrollTop = box.scrollHeight;
  };
  UI.onChat = function (ch, msg) {
    UI.chat[ch] = UI.chat[ch] || [];
    UI.chat[ch].push(msg);
    if (UI.chat[ch].length > 100) UI.chat[ch].shift();
    if (UI.chat.open && UI.chat.ch === ch) UI.renderChat(); else if (msg.pid !== G.st.id) { G.chatUnread = (G.chatUnread || 0) + 1; UI.renderBadges(); }
  };
  UI.actions.chatCh = (d) => { UI.chat.ch = d.c; UI.renderChat(); };
  UI.actions.chatClose = () => UI.toggleChat(false);
  UI.submitChat = async function () {
    const inp = UI.$('#chatIn');
    const text = inp.value.trim();
    if (!text) return;
    inp.value = '';
    const r = await UI.send('chat', { ch: UI.chat.ch, text: text });
    if (!r.ok) inp.value = text;
    UI.$('#chatIn') && UI.$('#chatIn').focus();
  };

  /* ============================== ПОЧТА ============================== */
  const MAIL_TABS = [['report', 'Сражения'], ['scout', 'Разведка'], ['system', 'Система'], ['pm', 'Личные']];
  UI.panels.mail = {
    title: 'Почта', cls: 'wide',
    render: function (o) {
      const st = G.st;
      const tab = o.tab || 'report';
      let h = '<div class="tabs">' + MAIL_TABS.map((t) => { const n = st.mail.filter((m) => m.kind === t[0] && !m.read).length; return '<button class="tab ' + (t[0] === tab ? 'on' : '') + '" data-a="mailTab" data-t="' + t[0] + '">' + t[1] + (n ? ' <span class="badge">' + n + '</span>' : '') + '</button>'; }).join('') + '</div>';
      const list = st.mail.filter((m) => m.kind === tab);
      const sel = o.sel ? st.mail.find((m) => m.id === o.sel) : null;
      h += '<div class="mwrap"><div class="mlist scroll2">' + (tab === 'pm' ? UI.btn('✉ Написать', 'mailCompose', {}, 'blue small') : '') +
        (list.length ? list.map((m) => '<div class="mrow ' + (m.read ? '' : 'unread') + (sel && sel.id === m.id ? ' on' : '') + '" data-a="mailOpen" data-id="' + m.id + '"><b>' + esc(m.title) + '</b><small>' + new Date(m.t).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + '</small></div>').join('') : '<p class="muted">Писем нет.</p>') +
        (list.length ? '<div class="row">' + UI.btn('Прочитать все', 'mailReadAll', {}, 'small') + UI.btn('Удалить все', 'mailDelAll', { k: tab }, 'small red') + '</div>' : '') + '</div><div class="mdetail">';
      if (o.compose) {
        h += '<div class="form col"><input type="text" id="pmTo" data-keep="pmTo" placeholder="Кому (имя игрока)" value="' + esc(o.to || '') + '"><textarea id="pmText" data-keep="pmText" rows="6" maxlength="1000" placeholder="Текст письма"></textarea>' + UI.btn('Отправить', 'pmSend', {}, 'green') + '</div>';
      } else if (sel) h += mailBody(sel) + '<div class="row">' + UI.btn('Удалить', 'mailDel', { id: sel.id }, 'small red') + '</div>';
      else h += '<p class="muted">Выберите письмо.</p>';
      return h + '</div></div>';
    }
  };
  function sideTable(side, title) {
    if (!side) return '';
    const rows = Object.keys(side.start || {});
    let h = '<div class="side"><h4>' + esc(title) + (side.cmd && D.COMMANDERS[side.cmd] ? ' <img class="ri big" src="' + A.portrait(side.cmd, 64) + '"> ' + esc(D.COMMANDERS[side.cmd].name) : '') + '</h4>';
    if (typeof side.start === 'number') return h + '<p>Войск: ' + fmt(side.start) + ' · потери: ' + fmt(side.lost) + ' · осталось: ' + fmt(side.left) + '</p></div>';
    h += '<table class="stats mini"><tr><th></th><th>Было</th><th>Осталось</th>' + (side.wounded ? '<th>Ранены</th><th>Погибли</th>' : '') + '</tr>';
    rows.forEach((u) => { h += '<tr><td>' + esc(UI.unitName(u)) + '</td><td>' + fmt(side.start[u]) + '</td><td>' + fmt((side.left || {})[u] || 0) + '</td>' + (side.wounded ? '<td>' + fmt(side.wounded[u] || 0) + (side.light && side.light[u] ? ' <small>(+' + fmt(side.light[u]) + ' легко)</small>' : '') + '</td><td>' + fmt((side.dead || {})[u] || 0) + '</td>' : '') + '</tr>'; });
    h += '</table>';
    if (side.skills) h += '<p class="muted">Навык командира применён: ' + side.skills + ' раз' + (side.healed ? ', исцелено ' + fmt(side.healed) : '') + '</p>';
    if (side.kp) h += '<p class="muted">Очки убийств: ' + fmt(side.kp) + '</p>';
    return h + '</div>';
  }
  function mailBody(m) {
    const b = m.body || {};
    if (!m.read) G.net.send('mailRead', { id: m.id });
    let h = '<h3>' + esc(m.title) + '</h3><small class="muted">' + new Date(m.t).toLocaleString('ru-RU') + '</small>';
    if (m.kind === 'report' && b.me) {
      h += '<div class="banner ' + (b.win ? 'win' : 'lose') + '">' + (b.win ? 'ПОБЕДА' : 'ПОРАЖЕНИЕ') + '</div><p>Место: ' + UI.btn('(' + b.x + ', ' + b.y + ')', 'mapGoto', { x: b.x, y: b.y }, 'small') + ' · раундов: ' + b.rounds + '</p>';
      h += '<div class="sides">' + sideTable(b.me, 'Ваши войска') + sideTable(b.enemy, b.enemy.name) + '</div>';
      if (b.reward) {
        h += '<h4>Награда</h4><p>Опыт командиров: +' + fmt(b.reward.xp) + (b.reward.levelUps ? ' (повышение уровня!)' : '') + '</p><div class="cost">' + Object.keys(b.reward.res || {}).map((k) => '<span class="chip">' + resIco(k) + fmt(b.reward.res[k]) + '</span>').join('') + '</div><div class="cost">' + (b.reward.items || []).map((it) => UI.itemSlot(it[0], it[1])).join('') + '</div>';
      }
      if (b.plunder && Object.keys(b.plunder).length) h += '<h4>Добыча</h4><div class="cost">' + Object.keys(b.plunder).map((k) => '<span class="chip">' + resIco(k) + fmt(b.plunder[k]) + '</span>').join('') + '</div>';
      if (b.wall) h += '<p class="muted">Стена: ' + fmt(Math.max(0, b.wall.max - b.wall.dmg)) + ' / ' + fmt(b.wall.max) + '</p>';
    } else if (m.kind === 'scout') {
      if (b.fail) h += '<p class="warn">' + esc(b.text) + '</p>';
      else if (b.barb) h += '<p>Варвары ' + b.lvl + ' ур. · (' + b.x + ', ' + b.y + ')</p><p>Всего войск: <b>' + fmt(b.total) + '</b></p>' + UI.troopTable(b.troops);
      else if (b.node) h += '<p>' + esc(D.NODES[b.res].name) + ' ' + b.lvl + ' ур. · осталось ' + resIco(b.res) + fmt(b.amount) + '</p>' + (b.occ ? '<p>Занято: ' + esc(b.occ) + '</p>' : '');
      else {
        h += '<p><b>' + esc(b.name) + '</b> ' + (b.alliance ? '[' + esc(b.alliance) + ']' : '') + ' · мощь ' + fmt(b.power) + ' · ' + UI.btn('(' + b.x + ', ' + b.y + ')', 'mapGoto', { x: b.x, y: b.y }, 'small') + '</p>';
        h += '<h4>Ресурсы, доступные для грабежа</h4><div class="cost">' + D.RES_KEYS.map((k) => '<span class="chip">' + resIco(k) + fmt(b.res[k]) + '</span>').join('') + '</div>';
        h += '<h4>Гарнизон: ' + fmt(b.total) + '</h4>' + UI.troopTable(b.troops);
        h += '<h4>Здания</h4><p>' + Object.keys(b.buildings).map((k) => esc(D.BUILDINGS[k].name) + ' ' + b.buildings[k]).join(' · ') + '</p>';
        if (b.cmds && b.cmds.length) h += '<p>Командиры: ' + b.cmds.map((c) => esc(D.COMMANDERS[c.id].name) + ' (' + c.lvl + ')').join(', ') + '</p>';
      }
    } else if (m.kind === 'pm') {
      h += '<p class="pm">' + esc(b.text).replace(/\n/g, '<br>') + '</p>' + UI.btn('Ответить', 'mailCompose', { to: b.from }, 'blue small');
    } else {
      h += '<p>' + esc(b.text || '') + '</p>';
      if (b.items) h += '<div class="cost">' + b.items.map((it) => UI.itemSlot(it[0], it[1])).join('') + '</div>';
      if (b.res) h += '<div class="cost">' + Object.keys(b.res).filter((k) => b.res[k]).map((k) => '<span class="chip">' + resIco(k) + fmt(b.res[k]) + '</span>').join('') + '</div>';
    }
    return h;
  }
  UI.actions.mailTab = (d) => { UI.cur.opts = { tab: d.t }; UI.render(true); };
  UI.actions.mailOpen = (d) => { UI.cur.opts.sel = +d.id; UI.cur.opts.compose = false; UI.render(false); };
  UI.actions.mailDel = (d) => { UI.cur.opts.sel = null; UI.send('mailDelete', { id: +d.id }); };
  UI.actions.mailDelAll = (d) => UI.confirm('Удалить все письма в этой вкладке?', () => { UI.cur.opts.sel = null; UI.send('mailDelete', { all: true, kind: d.k }); });
  UI.actions.mailReadAll = () => UI.send('mailRead', { all: true });
  UI.actions.mailCompose = (d) => { if (!UI.cur || UI.cur.name !== 'mail') UI.open('mail', { tab: 'pm' }); UI.cur.opts.compose = true; UI.cur.opts.to = d.to || ''; UI.cur.opts.tab = 'pm'; UI.render(true); };
  UI.actions.pmSend = async () => { const r = await UI.send('pm', { to: UI.$('#pmTo').value, text: UI.$('#pmText').value }, 'Письмо отправлено'); if (r.ok) { UI.cur.opts.compose = false; UI.render(true); } };

  /* ============================== ЗАДАНИЯ ============================== */
  UI.panels.quests = {
    title: 'Задания', cls: 'wide',
    render: function (o) {
      const st = G.st;
      const tab = o.tab || 'main';
      let h = '<div class="tabs">' + UI.btn('Основные', 'qTab', { t: 'main' }, 'tab ' + (tab === 'main' ? 'on' : '')) + UI.btn('Ежедневные', 'qTab', { t: 'daily' }, 'tab ' + (tab === 'daily' ? 'on' : '')) + '</div>';
      const rw = (r) => '<div class="cost">' + D.RES_KEYS.filter((k) => r[k]).map((k) => '<span class="chip">' + resIco(k) + fmt(r[k]) + '</span>').join('') + (r.gems ? '<span class="chip">' + resIco('gems') + r.gems + '</span>' : '') + (r.items || []).map((it) => UI.itemSlot(it[0], it[1])).join('') + '</div>';
      if (tab === 'main') {
        const open = D.QUESTS.filter((q) => !st.quests[q[0]]);
        const done = D.QUESTS.length - open.length;
        h += '<p class="muted">Выполнено ' + done + ' из ' + D.QUESTS.length + '</p>';
        open.slice(0, 8).forEach((q) => {
          const pr = E.questProgress(null, UI.pl(), q);
          const ok = pr >= q[4];
          h += '<div class="quest ' + (ok ? 'done' : '') + '"><div><b>' + esc(q[1]) + '</b><div class="tbar"><i style="width:' + Math.min(100, pr / q[4] * 100) + '%"></i><span>' + fmt(Math.min(pr, q[4])) + ' / ' + fmt(q[4]) + '</span></div>' + rw(q[5]) + '</div>' +
            (ok ? UI.btn('Получить', 'claimQuest', { id: q[0] }, 'green') : UI.btn('Перейти', 'questGo', { id: q[0] }, 'blue small')) + '</div>';
        });
      } else {
        h += '<p>Очки активности сегодня: <b>' + st.dailyPts + '</b></p><div class="dchests">' + D.DAILY_CHESTS.map((c, i) => {
          const claimed = st.daily.claimed.includes(i);
          const ok = st.dailyPts >= c[0];
          const chKind = i >= 4 ? 'gold' : i >= 2 ? 'silver' : 'daily';
          return '<div class="dchest ' + (claimed ? 'claimed' : ok ? 'ready' : '') + '"' + (ok && !claimed ? ' data-a="claimDaily" data-i="' + i + '"' : '') + '><b>' + c[0] + '</b><div class="dcimg">' + chestSvg(chKind, 88, 68, claimed) + '</div><small>' + (claimed ? 'Открыт' : ok ? 'Открыть!' : 'Закрыт') + '</small></div>';
        }).join('') + '</div><div class="tbar"><i style="width:' + Math.min(100, st.dailyPts / 180 * 100) + '%"></i></div>';
        D.DAILY.forEach((d) => {
          const v = st.daily.cnt[d[2]] || 0;
          h += '<div class="quest ' + (v >= d[3] ? 'done' : '') + '"><div><b>' + esc(d[1]) + '</b> <small>+' + d[4] + ' очков</small><div class="tbar"><i style="width:' + Math.min(100, v / d[3] * 100) + '%"></i><span>' + fmt(Math.min(v, d[3])) + ' / ' + fmt(d[3]) + '</span></div></div></div>';
        });
      }
      return h;
    }
  };
  UI.actions.qTab = (d) => { UI.cur.opts = { tab: d.t }; UI.render(true); };
  UI.actions.claimQuest = (d) => UI.send('claimQuest', { id: d.id }, 'Награда получена!');
  UI.actions.claimDaily = async (d) => {
    const idx = +d.i;
    const r = await UI.send('claimDaily', { idx: idx }, 'Сундук открыт!');
    if (r.ok && window.ChestArt && window.ChestArt.openAnimation) {
      if (G.sfx) G.sfx('chest');
      const cfg = D.DAILY_CHESTS[idx];
      const chKind = idx >= 4 ? 'gold' : idx >= 2 ? 'silver' : 'daily';
      window.ChestArt.openAnimation({
        kind: chKind,
        title: 'Сундук активности (' + (cfg ? cfg[0] : '') + ' очк.)',
        lootHtml: renderLootCards(rewardObjToLoot(cfg ? cfg[1] : null))
      });
    }
  };

  /* ============================== VIP ============================== */
  UI.panels.vip = {
    title: 'VIP', render: function () {
      const st = G.st, now = UI.now();
      const lv = st.vipLvl;
      const next = D.VIP[lv + 1];
      let h = '<div class="vipbig">VIP ' + lv + '</div><p>Очки VIP: <b>' + fmt(st.vip.pts) + '</b>' + (next ? ' / ' + fmt(next.pts) : '') + '</p>';
      if (next) h += '<div class="tbar big"><i style="width:' + Math.min(100, (st.vip.pts - D.VIP[lv].pts) / (next.pts - D.VIP[lv].pts) * 100) + '%"></i></div>';
      h += '<p class="muted">Серия ежедневных входов: ' + st.vip.streak + ' дн. Каждый день в игре приносит очки VIP.</p>';
      const claimed = st.vip.chestDay === E.dayKey(now);
      h += '<div class="vip-chest-row"><div class="vip-cimg">' + chestSvg('vip', 120, 92, claimed) + '</div><div class="row">' + UI.btn(claimed ? 'Ежедневный сундук получен' : 'Открыть сундук VIP', 'vipChest', {}, 'gold', claimed) + UI.btn('Очки VIP', 'go', { p: 'items', o: '{"cat":"other"}' }, '') + '</div></div>';
      const bonusRows = (b) => Object.keys(b).map((k) => '<li>' + UI.effText(k, b[k]) + '</li>').join('') || '<li class="muted">—</li>';
      h += '<div class="sides"><div class="side"><h4>Текущие бонусы</h4><ul>' + bonusRows(D.VIP[lv].bonus) + '</ul></div>' + (next ? '<div class="side"><h4>VIP ' + (lv + 1) + '</h4><ul>' + bonusRows(next.bonus) + '</ul></div>' : '') + '</div>';
      return h;
    }
  };
  UI.actions.vipChest = async () => {
    const lv = G.st ? G.st.vipLvl : 0;
    const r = await UI.send('vipChest', {}, 'Сундук VIP получен!');
    if (r.ok && window.ChestArt && window.ChestArt.openAnimation) {
      if (G.sfx) G.sfx('chest');
      const rew = { gems: 10 + lv * 10, items: [['speed_univ_15m', 1 + lv], ['tome_1000', 1 + lv]].concat(lv >= 5 ? [['key_silver', 1]] : []) };
      window.ChestArt.openAnimation({
        kind: 'vip',
        title: 'Ежедневный сундук VIP ' + lv,
        lootHtml: renderLootCards(rewardObjToLoot(rew))
      });
    }
  };

  /* ============================== РЕЙТИНГ / ПРОФИЛЬ ============================== */
  UI.panels.ranking = {
    title: 'Рейтинг правителей', render: function (o) {
      const by = o.by || 'power';
      let h = '<div class="tabs">' + [['power', 'Мощь'], ['kills', 'Очки убийств'], ['barbs', 'Варвары']].map((t) => '<button class="tab ' + (t[0] === by ? 'on' : '') + '" data-a="rankTab" data-b="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
      if (!o.data || o.data.by !== by) {
        G.net.send('ranking', { by: by }).then((r) => { if (r.ok && UI.cur && UI.cur.name === 'ranking') { UI.cur.opts.data = r.data; UI.render(false); } });
        return h + '<p class="muted">Загрузка…</p>';
      }
      h += '<p>Ваше место: <b>' + o.data.me + '</b></p><table class="stats list ranktbl">' + o.data.list.map((x, i) => '<tr class="click ' + (x.id === G.st.id ? 'me' : '') + '" data-a="playerInfo" data-pid="' + x.id + '"><td>' + (i + 1) + '</td><td><img class="ri" src="' + A.civEmblem(x.civ) + '"> ' + (x.tag ? '[' + esc(x.tag) + '] ' : '') + esc(x.name) + '</td><td>Ратуша ' + x.ch + '</td><td><b>' + fmt(x.v) + '</b></td></tr>').join('') + '</table>';
      return h;
    }
  };
  UI.actions.rankTab = (d) => { UI.cur.opts.by = d.b; UI.render(false); };
  UI.actions.playerInfo = async (d) => {
    const r = await G.net.send('playerInfo', { pid: d.pid });
    if (r.ok) UI.go('pinfo', { p: r.data });
  };
  UI.panels.pinfo = {
    title: function (o) { return esc(o.p.name); }, live: false,
    render: function (o) {
      const p = o.p;
      return '<div class="chead"><img src="' + A.civEmblem(p.civ) + '"><div><h3>' + (p.tag ? '[' + esc(p.tag) + '] ' : '') + esc(p.name) + '</h3><p>' + esc(D.CIVS[p.civ].name) + ' · Ратуша ' + p.ch + ' · VIP ' + p.vip + '</p>' + (p.alliance ? '<p>Альянс: ' + esc(p.alliance) + '</p>' : '') + '</div></div>' +
        '<table class="stats"><tr><td>Мощь</td><td>' + fmt(p.power) + '</td></tr><tr><td>Очки убийств</td><td>' + fmt(p.kills) + '</td></tr><tr><td>Побеждено варваров</td><td>' + fmt(p.barbs) + '</td></tr><tr><td>Координаты</td><td>' + p.x + ', ' + p.y + '</td></tr></table>' +
        '<div class="row">' + UI.btn('📍 На карте', 'mapGoto', { x: p.x, y: p.y }, 'blue') + (p.id !== G.st.id ? UI.btn('✉ Написать', 'mailCompose', { to: p.name }, '') : '') + '</div>';
    }
  };
  UI.panels.profile = {
    title: 'Правитель', render: function () {
      const st = G.st;
      const s = st.stats;
      let troops = 0; for (const k in st.troops) troops += st.troops[k];
      st.marches.forEach((m) => { for (const k in m.troops) troops += m.troops[k]; });
      return '<div class="chead"><img src="' + A.civEmblem(st.civ) + '"><div><h3>' + esc(st.name) + '</h3><p>' + esc(D.CIVS[st.civ].name) + ' · Ратуша ' + E.chLvl(st) + ' · VIP ' + st.vipLvl + '</p><p>Координаты: ' + st.x + ', ' + st.y + '</p></div></div>' +
        '<table class="stats"><tr><td>Мощь</td><td>' + fmt(st.power) + '</td></tr><tr><td>Войск</td><td>' + fmt(troops) + '</td></tr><tr><td>Очки убийств</td><td>' + fmt(s.killPts || 0) + '</td></tr><tr><td>Побед / поражений</td><td>' + (s.wins || 0) + ' / ' + (s.losses || 0) + '</td></tr>' +
        '<tr><td>Побеждено варваров</td><td>' + fmt(s.barbs || 0) + ' (макс. ур. ' + (s.maxBarb || 0) + ')</td></tr><tr><td>Собрано ресурсов</td><td>' + fmt(s.gathered || 0) + '</td></tr><tr><td>Обучено войск</td><td>' + fmt(s.trained || 0) + '</td></tr><tr><td>Погибло войск</td><td>' + fmt(s.dead || 0) + '</td></tr></table>' +
        '<div class="row">' + UI.btn('Армия', 'go', { p: 'army' }, 'blue') + UI.btn('Обзор города', 'go', { p: 'cityinfo' }, '') + UI.btn('Настройки', 'go', { p: 'settings' }, '') + '</div>';
    }
  };
  UI.panels.army = {
    title: 'Армия', render: function () {
      const st = G.st;
      let h = '<h3>В городе</h3>' + UI.troopTable(st.troops);
      if (Object.keys(st.wounded).length) h += '<h3>Раненые (' + fmt(E.woundedTotal(st)) + ' / ' + fmt(st.hospitalCap) + ')</h3>' + UI.troopTable(st.wounded) + UI.btn('В госпиталь', 'go', { p: 'hospital' }, 'blue small');
      st.marches.forEach((m) => { if (m.kind !== 'scout') h += '<h3>Отряд: ' + (m.cmd ? esc(D.COMMANDERS[m.cmd].name) : '') + '</h3>' + UI.troopTable(m.troops); });
      h += '<p class="muted">Отрядов в походе: ' + st.marches.filter((m) => m.kind !== 'scout').length + ' / ' + st.marchSlots + '</p>';
      return h;
    }
  };

  /* ============================== НАСТРОЙКИ ============================== */
  UI.panels.settings = {
    title: 'Настройки', render: function () {
      const net = G.net;
      const isYa = !!(G.isYandex || (net && net.yandex));
      const T = (k, v) => (window.I18N ? window.I18N.t(k, v) : k);
      const modeText = isYa
        ? (net.mode === 'online' ? T('yandexMode') : T('offlineMode'))
        : (net.mode === 'online' ? 'Сетевая игра (' + esc(net.url) + ')' : 'Одиночная игра (сохранение в браузере)');
      const saveText = isYa
        ? (net.mode === 'online' ? T('yandexSaveInfo') : T('offlineMode'))
        : 'Прогресс сохраняется на сервере';
      const langName = window.I18N && window.I18N.lang === 'en' ? T('langAutoEn') : T('langAutoRu');
      let h = '<table class="stats"><tr><td>Режим</td><td>' + esc(modeText) + '</td></tr><tr><td>Королевство</td><td>Размер ' + G.meta.size + '×' + G.meta.size + ', зерно ' + G.meta.seed + '</td></tr>' +
        (net.mode === 'online' ? '<tr><td>Хранение</td><td>' + esc(saveText) + '</td></tr>' : '') +
        '<tr><td>' + esc(T('langLabel')) + '</td><td>' + esc(langName) + '</td></tr></table>';
      if (net.mode === 'online' && !isYa) h += '<h4>Смена пароля</h4><div class="form col"><input type="password" id="pwOld" autocomplete="current-password" placeholder="Текущий пароль"><input type="password" id="pwNew" autocomplete="new-password" placeholder="Новый пароль (от 6 символов)"><input type="password" id="pwNew2" autocomplete="new-password" placeholder="Повторите новый пароль">' + UI.btn('Сменить пароль', 'changePass', {}, 'blue') + '</div><p class="muted small">После смены пароля другие устройства выйдут из игры.</p>';
      h += '<label class="chk"><input type="checkbox" data-a="setSound" ' + (G.sound ? 'checked' : '') + '> Звуки</label>';
      h += '<label class="chk"><input type="checkbox" data-a="setLow" ' + (G.lowGfx ? 'checked' : '') + '> Упрощённая графика (меньше анимации)</label>';
      h += '<label class="chk"><input type="checkbox" data-a="setLabels" ' + (G.labels ? 'checked' : '') + '> Подписи зданий в городе</label>';
      if (!isYa) {
        h += '<div class="row">' + UI.btn('Выйти в меню', 'logout', {}, '') + (net.mode === 'offline' ? UI.btn('Начать заново', 'resetGame', {}, 'red') : '') + '</div>';
      } else if (net.mode === 'offline') {
        h += '<div class="row">' + UI.btn(T('btnRetry'), 'yaReconnectOnline', {}, 'gold') + UI.btn('Начать заново', 'resetGame', {}, 'red') + '</div>';
      }
      h += '<h4>Об игре</h4><p class="muted">«Королевства» — фанатская браузерная стратегия в духе Rise of Kingdoms. Вся графика нарисована кодом и не является материалами игры. Названия, характеристики зданий, войск, технологий и список командиров основаны на <a href="https://riseofkingdoms.fandom.com/wiki/Rise_of_Kingdoms_Wiki" target="_blank" rel="noopener">Rise of Kingdoms Wiki</a> (CC BY-SA). Rise of Kingdoms — товарный знак Lilith Games; проект с ними не связан.</p>';
      return h;
    }
  };
  UI.actions.setSound = (d, el) => { G.sound = el.checked; try { localStorage.setItem('kg_sound', G.sound ? '1' : '0'); } catch (e) { /* */ } };
  UI.actions.setLabels = (d, el) => { G.labels = el.checked; try { localStorage.setItem('kg_labels', G.labels ? '1' : '0'); } catch (e) { /* */ } };
  UI.actions.setLow = (d, el) => { G.lowGfx = el.checked; try { localStorage.setItem('kg_low', G.lowGfx ? '1' : '0'); } catch (e) { /* */ } };
  UI.actions.logout = () => G.logout();
  UI.actions.changePass = async function () {
    const o = UI.$('#pwOld').value, n = UI.$('#pwNew').value, n2 = UI.$('#pwNew2').value;
    if (n.length < 6) { UI.toast('Новый пароль должен быть не короче 6 символов', 'bad'); return; }
    if (n !== n2) { UI.toast('Пароли не совпадают', 'bad'); return; }
    const r = await G.net.request('passwd', { old: o, pass: n });
    if (!r.ok) { UI.toast(r.error || 'Ошибка', 'bad'); return; }
    G.net.token = r.data.token;
    try { const t = JSON.parse(localStorage.getItem('kg_token') || '{}'); t.token = r.data.token; localStorage.setItem('kg_token', JSON.stringify(t)); } catch (e) { /* */ }
    UI.toast('Пароль изменён', 'good');
    ['#pwOld', '#pwNew', '#pwNew2'].forEach((s) => { UI.$(s).value = ''; });
  };
  UI.actions.resetGame = () => UI.confirm('Удалить сохранение и начать новую игру? Это необратимо.', () => { window.Net.LocalNet.deleteSave(); G.net.close(); window.Net.LocalNet.deleteSave(); location.reload(); });

  /* ============================== КУЗНИЦА / ЛИЦЕЙ ============================== */
  UI.panels.blacksmith = {
    title: 'Кузница', cls: 'wide', render: function () {
      const st = G.st;
      let h = '<p class="muted">Материалы выпадают из варваров. Созданное снаряжение надевается на командиров.</p><div class="cost">' + ['leather', 'ironore', 'ebony', 'bone'].map((m) => UI.itemSlot('mat_' + m, st.items['mat_' + m] || 0) + '<small>' + esc(D.ITEMS['mat_' + m].name) + '</small>').join('') + '</div>';
      h += '<table class="stats list">' + Object.values(D.EQUIPMENT).map((e) => {
        const ok = Object.keys(e.mats).every((m) => (st.items['mat_' + m] || 0) >= e.mats[m]) && st.res.gold >= e.gold;
        return '<tr><td><b>' + esc(e.name) + '</b> <small class="muted">' + D.EQUIP_SLOTS[e.slot] + '</small><br><small>' + UI.effText(e.eff, e.val) + '</small></td><td><small>' + Object.keys(e.mats).map((m) => esc(D.ITEMS['mat_' + m].name) + ' ' + (st.items['mat_' + m] || 0) + '/' + e.mats[m]).join(', ') + '<br>' + resIco('gold') + fmt(e.gold) + '</small></td><td>' + (st.eqInv[e.id] ? '×' + st.eqInv[e.id] + ' ' : '') + UI.btn('Создать', 'craft', { e: e.id }, 'small green', !ok) + '</td></tr>';
      }).join('') + '</table>';
      return h;
    }
  };
  UI.actions.craft = (d) => UI.send('craft', { eq: d.e });
  UI.panels.quiz = {
    title: 'Лицей мудрости', render: function (o) {
      const st = G.st;
      const q = st.quiz;
      const today = E.dayKey(UI.now());
      if (!q || q.day !== today) return '<p>Ежедневная викторина: 5 вопросов по истории. За каждый правильный ответ — 10 самоцветов и фолиант, за все пять — бонус.</p>' + UI.btn('Начать', 'quizStart', {}, 'green');
      let h = '';
      if (o.last) h += '<p class="' + (o.last.ok ? 'good' : 'warn') + '">' + (o.last.ok ? 'Верно!' : 'Неверно. Правильный ответ: ' + esc(o.last.correct)) + '</p>';
      if (q.done) return h + '<p>Викторина пройдена: <b>' + q.correct + ' / ' + q.q.length + '</b>. Возвращайтесь завтра!</p>';
      const Q = D.QUIZ[q.q[q.i]];
      h += '<p class="muted">Вопрос ' + (q.i + 1) + ' из ' + q.q.length + ' · верно: ' + q.correct + '</p><h3>' + esc(Q[0]) + '</h3><div class="answers">' + q.order[q.i].map((ri, shown) => UI.btn(esc(Q[1][ri]), 'quizAns', { a: shown }, 'ans')).join('') + '</div>';
      return h;
    }
  };
  UI.actions.quizStart = () => UI.send('quizStart', {});
  UI.actions.quizAns = async (d) => { const r = await UI.send('quizAnswer', { a: +d.a }); if (r.ok) { UI.cur.opts.last = r.data; UI.render(false); } };

  /* ============================== КАРТА: всплывающее окно ============================== */
  UI.mapPopup = function (sel, sx, sy) {
    const pop = UI.$('#mappop');
    if (!sel) { pop.classList.remove('show'); return; }
    const st = G.st;
    let h = '';
    const coords = '<small class="muted">(' + sel.x + ', ' + sel.y + ')</small>';
    if (sel.obj && sel.obj.k === 'barb') {
      const o = sel.obj;
      const rw = D.barbarianReward(o.lvl);
      h = '<h3>Варвары ' + o.lvl + ' ур. ' + coords + '</h3><p>Войска: <b>' + fmt(o.n) + '</b>' + (o.n < o.max ? ' / ' + fmt(o.max) : '') + '</p><p class="muted">Опыт командирам: ' + fmt(rw.xp) + ' · стоит 50 ОД</p><div class="row">' +
        UI.btn('⚔ Атаковать', 'marchDlg', { kind: 'attack', target: o.id, x: o.x, y: o.y }, 'red') + UI.btn('👁 Разведать', 'scout', { target: o.id }, '') + '</div>';
    } else if (sel.obj && sel.obj.k === 'fort') {
      const o = sel.obj;
      const can = st.alliance && st.rallyCap > 0;
      h = '<h3>Крепость варваров ' + o.lvl + ' ур. ' + coords + '</h3><p>Войска: <b>' + fmt(o.n) + '</b>' + (o.n < o.max ? ' / ' + fmt(o.max) : '') + '</p><p class="muted">Берётся только сбором альянса (100 ОД). Награды: ключи, фолианты, ускорения' + (o.lvl >= 4 ? ', золотой ключ' : '') + '.</p>' +
        (can ? '' : '<p class="warn">' + (st.alliance ? 'Нужен Замок (7 ур. Ратуши)' : 'Вступите в альянс') + '</p>') + '<div class="row">' +
        UI.btn('🚩 Объявить сбор', 'marchDlg', { kind: 'rally', target: o.id, x: o.x, y: o.y }, 'red', !can) + UI.btn('👁 Разведать', 'scout', { target: o.id }, '') + '</div>';
    } else if (sel.obj && sel.obj.k === 'node') {
      const o = sel.obj;
      const nd = D.NODES[o.res];
      const locked = nd.tech && !(st.tech[nd.tech] >= 1);
      h = '<h3>' + esc(nd.name) + ' ' + o.lvl + ' ур. ' + coords + '</h3><p>Осталось: ' + resIco(o.res) + '<b>' + fmt(o.amount) + '</b> / ' + fmt(o.max) + '</p>' + (o.occ ? '<p class="' + (o.mine ? 'good' : 'warn') + '">Собирает: ' + esc(o.occ) + '</p>' : '') +
        (locked ? '<p class="warn">Нужна технология «' + esc(D.TECHS[nd.tech].name) + '»</p>' : '') + '<div class="row">' +
        UI.btn('⛏ Собрать', 'marchDlg', { kind: 'gather', target: o.id, x: o.x, y: o.y }, 'green', locked || o.mine) + UI.btn('👁 Разведать', 'scout', { target: o.id }, '') + '</div>';
    } else if (sel.city) {
      const c = sel.city;
      if (c.me) h = '<h3>Ваш город ' + coords + '</h3><div class="row">' + UI.btn('Войти в город', 'toCity', {}, 'green') + '</div>';
      else h = '<h3>' + (c.tag ? '[' + esc(c.tag) + '] ' : '') + esc(c.name) + ' ' + coords + '</h3><p>Ратуша ' + c.ch + ' · мощь ' + fmt(c.power) + (c.shield ? ' · 🛡 под щитом' : '') + (c.bot ? ' · <small class="muted">ИИ</small>' : '') + '</p><div class="row">' +
        (c.ally ? '' : UI.btn('⚔ Атаковать', 'marchDlg', { kind: 'attack', target: 'p:' + c.id, x: c.x, y: c.y }, 'red', c.shield) + (st.alliance && st.rallyCap ? UI.btn('🚩 Сбор', 'marchDlg', { kind: 'rally', target: 'p:' + c.id, x: c.x, y: c.y }, 'red', c.shield) : '') + UI.btn('👁 Разведать', 'scout', { target: 'p:' + c.id }, '', c.shield)) +
        UI.btn('Профиль', 'playerInfo', { pid: c.id }, '') + '</div>';
    } else if (sel.march) {
      const m = sel.march;
      h = '<h3>Отряд: ' + esc(m.name) + '</h3><p>' + { attack: 'Атака', gather: 'Сбор', scout: 'Разведка' }[m.kind] + ' · ' + { go: 'в пути', gather: 'собирает', back: 'возвращается' }[m.st] + (m.n ? ' · войск ' + fmt(m.n) : '') + '</p>' + (m.mine && m.st !== 'back' ? UI.btn('↩ Отозвать', 'recall', { id: m.id }, '') : '');
    } else {
      h = '<h3>' + window.WMap.TERRAIN_NAMES[sel.terrain] + ' ' + coords + '</h3><p class="muted">Зона: ' + ['', 'внешняя (варвары 1–10)', 'средняя (варвары 8–22)', 'центр (варвары 18–40)'][E.zone(G.meta, sel.x, sel.y)] + '</p>';
      const tps = ['tp_advanced', 'tp_beginner'].filter((t) => st.items[t]);
      if (tps.length && window.WMap.canPlace(sel.x, sel.y)) h += '<div class="row">' + tps.map((t) => UI.btn('Переместить город (' + esc(D.ITEMS[t].name) + ')', 'tpHere', { i: t, x: sel.x, y: sel.y }, 'small')).join('') + '</div>';
    }
    pop.innerHTML = '<button class="pclose" data-a="popClose">✕</button>' + h;
    pop.classList.add('show');
    const W = window.innerWidth, H = window.innerHeight;
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    let x = sx + 20, y = sy - ph / 2;
    if (x + pw > W - 10) x = sx - pw - 20;
    if (x < 10) x = 10;
    y = Math.max(70, Math.min(H - ph - 80, y));
    pop.style.left = x + 'px'; pop.style.top = y + 'px';
  };
  UI.actions.popClose = () => { window.WMap.sel = null; UI.mapPopup(null); };
  UI.actions.toCity = () => { UI.mapPopup(null); G.setView('city'); };
  UI.actions.scout = (d) => { UI.mapPopup(null); UI.send('march', { kind: 'scout', target: d.target }, 'Разведчики отправлены'); };
  UI.actions.tpHere = (d) => UI.confirm('Переместить город в (' + d.x + ', ' + d.y + ')?', async () => { const r = await UI.send('useItem', { item: d.i, x: +d.x, y: +d.y }, 'Город перемещён!'); if (r.ok) { UI.mapPopup(null); setTimeout(() => G.mapGoto(+d.x, +d.y), 300); } });
  UI.actions.mapGoto = (d) => { UI.close(); G.setView('map'); G.mapGoto(+d.x, +d.y); };
  UI.actions.findBarb = async function (d) {
    const lvl = +(d.lvl || (UI.$('#findLvl') && UI.$('#findLvl').value) || 0);
    const r = await G.net.send('findNearest', { kind: 'barb', lvl: lvl });
    if (r.ok) G.mapGoto(r.data.x, r.data.y, true); else UI.toast(r.error, 'bad');
  };
  UI.actions.findNode = async function (d) {
    const r = await G.net.send('findNearest', { kind: 'node', res: d.res });
    if (r.ok) G.mapGoto(r.data.x, r.data.y, true); else UI.toast(r.error, 'bad');
  };

  /* ============================== ПОХОД ============================== */
  UI.actions.marchDlg = (d) => { UI.mapPopup(null); UI.open('march', { kind: d.kind, target: d.target, x: +d.x, y: +d.y }); };
  UI.panels.march = {
    title: function (o) { return { gather: 'Отряд на сбор ресурсов', rally: 'Объявить сбор альянса', joinRally: 'Присоединиться к сбору' }[o.kind] || 'Отряд в атаку'; }, cls: 'wide',
    render: function (o) {
      const st = G.st, now = UI.now();
      const free = Object.keys(st.cmds).filter((c) => !st.cmds[c].busy).sort((a, b) => st.cmds[b].lvl - st.cmds[a].lvl);
      const out = st.marches.filter((m) => m.kind !== 'scout').length;
      if (out >= st.marchSlots) return '<p class="warn">Все отряды заняты (' + out + '/' + st.marchSlots + '). Новые слоты откроются на 5, 11, 17 и 22 ур. Ратуши.</p>';
      if (!free.length) return '<p class="warn">Все командиры в походе.</p>';
      if (!o.cmd || !free.includes(o.cmd)) o.cmd = free[0];
      if (o.cmd2 && (!free.includes(o.cmd2) || o.cmd2 === o.cmd)) o.cmd2 = '';
      let cap = marchCapLocal(o.cmd);
      let rallyInfo = '';
      if (o.kind === 'joinRally') {
        const r = (st.rallies || []).find((x) => x.id === o.target);
        if (!r || r.launched) return '<p class="warn">Сбор уже выступил или отменён.</p>';
        cap = Math.min(cap, r.cap - r.total);
        rallyInfo = '<p>Сбор игрока <b>' + esc(r.leader) + '</b> → ' + esc(r.target) + '. Свободно мест: <b>' + fmt(r.cap - r.total) + '</b>. Выступление через <span class="timer" data-end="' + r.launch + '">' + fmtTime((r.launch - now) / 1000) + '</span></p>';
      }
      if (o.kind === 'rally') {
        o.wait = o.wait || 300;
        rallyInfo = '<p>Вместимость сбора (Замок): <b>' + fmt(st.rallyCap) + '</b>. Союзники смогут присоединиться до выступления.</p><div class="row">Время сбора: ' +
          [[60, '1 мин'], [300, '5 мин'], [600, '10 мин'], [1800, '30 мин']].map((x) => UI.btn(x[1], 'mWait', { w: x[0] }, 'small ' + (o.wait === x[0] ? 'blue' : ''))).join('') + '</div>';
      }
      if (!o.tr) o.tr = autoFill(cap, o.kind);
      let h = rallyInfo + '<div class="mcmd"><div><h4>Командир</h4><div class="cpick">' + free.map((c) => '<div class="cp ' + (o.cmd === c ? 'on' : '') + '" data-a="mSetCmd" data-c="' + c + '"><img src="' + A.portrait(c, 64) + '"><small>' + esc(D.COMMANDERS[c].name) + ' ' + st.cmds[c].lvl + '</small></div>').join('') + '</div></div>' +
        '<div><h4>Второй командир <small class="muted">(даёт пассивные навыки)</small></h4><div class="cpick"><div class="cp ' + (!o.cmd2 ? 'on' : '') + '" data-a="mSetCmd2" data-c=""><span class="none">—</span><small>нет</small></div>' + free.filter((c) => c !== o.cmd).map((c) => '<div class="cp ' + (o.cmd2 === c ? 'on' : '') + '" data-a="mSetCmd2" data-c="' + c + '"><img src="' + A.portrait(c, 64) + '"><small>' + esc(D.COMMANDERS[c].name) + ' ' + st.cmds[c].lvl + '</small></div>').join('') + '</div></div></div>';
      const ids = Object.keys(st.troops).filter((u) => st.troops[u] > 0).sort((a, b) => D.UNITS[b].tier - D.UNITS[a].tier || a.localeCompare(b));
      let tot = 0; for (const u in o.tr) tot += o.tr[u] || 0;
      h += '<h4>Войска <small class="' + (tot > cap ? 'warn' : 'muted') + '">' + fmt(tot) + ' / ' + fmt(cap) + '</small></h4><div class="mtroops">';
      if (!ids.length) h += '<p class="warn">В городе нет войск. Обучите их в казармах.</p>';
      ids.forEach((u) => {
        const v = Math.min(o.tr[u] || 0, st.troops[u]);
        h += '<div class="mt"><img src="' + A.unitIcon(u) + '"><span>' + esc(D.UNITS[u].name) + '<small>' + fmt(st.troops[u]) + '</small></span><input type="range" min="0" max="' + st.troops[u] + '" value="' + v + '" data-mt="' + u + '"><input type="number" min="0" max="' + st.troops[u] + '" value="' + v + '" data-mt="' + u + '"></div>';
      });
      h += '</div><div class="row">' + UI.btn('Авто', 'mAuto', {}, 'small') + UI.btn('Очистить', 'mClear', {}, 'small') + '</div>';
      // оценка
      const dist = Math.hypot(o.x - st.x, o.y - st.y);
      let spd = 999; for (const u in o.tr) if (o.tr[u] > 0) spd = Math.min(spd, D.UNITS[u].speed);
      if (spd === 999) spd = 80;
      const bon = UI.bon();
      const cb = E.cmdBonus(UI.pl(), o.cmd);
      const cb2 = o.cmd2 ? E.cmdBonus(UI.pl(), o.cmd2, true) : {};
      spd *= 1 + ((bon.marchSpeed || 0) + (cb.marchSpeed || 0) + (cb2.marchSpeed || 0)) / 100;
      const travel = Math.max(3, dist * 300 / spd);
      const apCost = o.kind === 'attack' && o.target.indexOf('p:') !== 0 ? 50 : o.kind === 'rally' && o.target.indexOf('p:') !== 0 ? 100 : 0;
      h += '<p class="time">Расстояние: ' + dist.toFixed(1) + ' кл. · в пути ≈ ' + fmtTime(travel) + (apCost ? ' · расход ОД: ' + apCost + ' (есть ' + E.apNow({ ap: st.apStored, apAt: st.apAt }, now) + ')' : '') + '</p>';
      if (o.kind === 'gather') {
        let load = 0; for (const u in o.tr) load += (D.UNITS[u].load || 0) * (o.tr[u] || 0);
        load *= 1 + ((bon.load || 0) + (cb.load || 0) + (cb2.load || 0)) / 100;
        h += '<p class="muted">Грузоподъёмность: ' + fmt(load) + '</p>';
      }
      h += '<div class="row">' + UI.btn({ gather: '⛏ Отправить на сбор', rally: '🚩 Объявить сбор', joinRally: '🚩 Присоединиться' }[o.kind] || '⚔ В поход!', 'mGo', {}, o.kind === 'gather' ? 'green big' : 'red big', tot < 1 || tot > cap) + '</div>';
      return h;
    },
  };
  UI.inputs = UI.inputs || {};
  UI.inputs.mt = function (inp) {
    const u = inp.dataset.mt;
    UI.cur.opts.tr[u] = Math.max(0, Math.min(G.st.troops[u] || 0, Math.floor(+inp.value || 0)));
    document.querySelectorAll('#modal [data-mt="' + u + '"]').forEach((x) => { if (x !== inp) x.value = UI.cur.opts.tr[u]; });
    clearTimeout(UI._mt); UI._mt = setTimeout(() => UI.render(false), 80);
  };
  function marchCapLocal(cmd) {
    const st = G.st;
    const bon = UI.bon();
    const cb = E.cmdBonus(UI.pl(), cmd);
    const base = D.CH_TROOP_CAP[E.chLvl(st) - 1] + (st.cmds[cmd] ? st.cmds[cmd].lvl * 200 : 0);
    return Math.floor(base * (1 + ((bon.marchCap || 0) + (cb.marchCap || 0)) / 100));
  }
  function autoFill(cap, kind) {
    const st = G.st;
    const tr = {};
    let left = cap;
    const ids = Object.keys(st.troops).filter((u) => st.troops[u] > 0).sort((a, b) => kind === 'gather' ? (D.UNITS[b].load - D.UNITS[a].load) : (D.UNITS[b].tier - D.UNITS[a].tier || D.UNITS[b].atk - D.UNITS[a].atk));
    if (kind !== 'gather') {
      // смешанный отряд: поровну по типам из лучших тиров
      const total = ids.reduce((s, u) => s + st.troops[u], 0);
      ids.forEach((u) => { const k = Math.min(st.troops[u], Math.floor(cap * st.troops[u] / Math.max(1, total))); tr[u] = k; left -= k; });
    }
    ids.forEach((u) => { const k = Math.min(st.troops[u] - (tr[u] || 0), left); if (k > 0) { tr[u] = (tr[u] || 0) + k; left -= k; } });
    return tr;
  }
  UI.actions.mWait = (d) => { UI.cur.opts.wait = +d.w; UI.render(false); };
  UI.actions.mSetCmd = (d) => { UI.cur.opts.cmd = d.c; UI.render(false); };
  UI.actions.mSetCmd2 = (d) => { UI.cur.opts.cmd2 = d.c; UI.render(false); };
  UI.actions.mAuto = () => { UI.cur.opts.tr = autoFill(marchCapLocal(UI.cur.opts.cmd), UI.cur.opts.kind); UI.render(false); };
  UI.actions.mClear = () => { UI.cur.opts.tr = {}; UI.render(false); };
  UI.actions.mGo = async function () {
    const o = UI.cur.opts;
    const tr = {}; for (const u in o.tr) if (o.tr[u] > 0) tr[u] = o.tr[u];
    let r;
    if (o.kind === 'rally') r = await UI.send('rally', { target: o.target, cmd: o.cmd, cmd2: o.cmd2 || null, troops: tr, wait: o.wait || 300 });
    else if (o.kind === 'joinRally') r = await UI.send('joinRally', { rally: o.target, cmd: o.cmd, cmd2: o.cmd2 || null, troops: tr });
    else r = await UI.send('march', { kind: o.kind, target: o.target, cmd: o.cmd, cmd2: o.cmd2 || null, troops: tr });
    if (r.ok) { UI.toast({ gather: 'Отряд отправлен на сбор', rally: 'Сбор объявлен! Союзники могут присоединиться', joinRally: 'Отряд идёт к лидеру сбора' }[o.kind] || 'Отряд выступил!', 'good'); UI.close(); if (G.sfx) G.sfx('march'); G.fetchMap(true); }
  };
})();
