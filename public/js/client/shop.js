/*
 * Королевства — детализированная и анимированная «Лавка» (Лавка редкостей).
 * Роскошный купеческий павильон на узорном восточном ковре с резными колоннами,
 * полосатым шёлковым шатром и позолоченным куполом-навершием, витринами со
 * сверкающими самоцветами и реликвиями, качающимися витражными фонарями,
 * курящейся курильницей, развевающимся вымпелом и живым купцом-зазывалой.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ShopArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#23160d';

  function getShopLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));
    const postH = 26.5 + t * 3.0;
    const canopyH = 16.5 + t * 3.4;

    // Узорный ковёр-основание павильона
    const carpet = {
      x0: -0.94, x1: 0.94,
      y0: -0.82, y1: 0.88
    };

    // Шатёр-павильон на четырёх резных столбах
    const pavilion = {
      x0: -0.68, x1: 0.64,
      y0: -0.62, y1: 0.46,
      postH: postH,
      canopyH: canopyH,
      peakZ: postH + canopyH,
      finialZ: postH + canopyH + 14.5 + t * 3.0
    };

    // Витринные прилавки с самоцветами
    const gems = [
      { x: -0.34, y: 0.24, z: 10.5, col: '#ff427b', hi: '#ffc2d6', phase: 0.0 },
      { x: -0.06, y: 0.28, z: 10.5, col: '#3594ff', hi: '#c7e5ff', phase: 1.4 },
      { x: 0.22, y: 0.24, z: 10.5, col: '#2be07a', hi: '#c9ffe0', phase: 2.8 },
      { x: 0.46, y: 0.14, z: 10.5, col: '#ffd230', hi: '#fff6be', phase: 4.1 }
    ];

    // Подвесные цветные фонари по углам шатра
    const lanterns = [
      { x: pavilion.x0 - 0.04, y: pavilion.y1 + 0.04, z: postH - 1.5, col: '#ffbe4d', phase: 0.2 },
      { x: pavilion.x1 + 0.04, y: pavilion.y1 + 0.04, z: postH - 1.5, col: '#ff79b0', phase: 2.0 },
      { x: pavilion.x1 + 0.04, y: pavilion.y0 - 0.04, z: postH - 1.5, col: '#69d2ff', phase: 3.8 }
    ];

    // Курильница с ароматным дымом у входа
    const censer = {
      x: -0.68,
      y: 0.66,
      z: 8.5
    };

    // Качающаяся золотая вывеска-кошель сбоку
    const sign = {
      x: pavilion.x1 + 0.14,
      y: 0.10,
      z: postH - 5.0
    };

    const palettes = [
      {
        canopyA: '#7a2f87', canopyB: '#f4ebd4',
        carpet: '#91292c', carpetBorder: '#d6a43c',
        wood: '#784c28', woodLit: '#9a6538', woodDark: '#523219',
        gold: '#ddb245', accent: '#9e388d'
      },
      {
        canopyA: '#6c248f', canopyB: '#faf1dc',
        carpet: '#9f2432', carpetBorder: '#e5b848',
        wood: '#7a4926', woodLit: '#a16337', woodDark: '#4f2d16',
        gold: '#ecc352', accent: '#b4349a'
      },
      {
        canopyA: '#4e1d86', canopyB: '#fff6e0',
        carpet: '#a91e38', carpetBorder: '#f7cf5d',
        wood: '#6f4222', woodLit: '#985c30', woodDark: '#482812',
        gold: '#ffd968', accent: '#c938a8'
      }
    ];

    return {
      tier: t,
      pal: palettes[t],
      carpet: carpet,
      pavilion: pavilion,
      gems: gems,
      lanterns: lanterns,
      censer: censer,
      sign: sign
    };
  }

  // 1. Мерцание и вращение бликов на витринных самоцветах
  function computeGemSparkles(t) {
    return [0, 1, 2, 3].map((i) => {
      const pulse = Math.pow((Math.sin(t * 3.4 + i * 1.55) + 1) * 0.5, 2.2);
      const starSize = 2.0 + pulse * 4.4;
      const rot = t * 1.1 + i * 0.8;
      return { idx: i, pulse: pulse, starSize: starSize, rot: rot };
    });
  }

  // 2. Колыхание шёлкового шатра, фонарей, вывески и вымпела
  function computeCanopyAndLanterns(t) {
    return {
      canopyRipple: Math.sin(t * 2.8) * 1.3,
      lanternSway: [
        Math.sin(t * 2.1 + 0.3) * 1.4,
        Math.sin(t * 2.3 + 1.9) * 1.4,
        Math.sin(t * 1.9 + 3.4) * 1.3
      ],
      lanternGlow: 0.78 + Math.sin(t * 7.2) * 0.16,
      signSwing: Math.sin(t * 2.4 + 0.5) * 1.8,
      pennantWave: Math.sin(t * 4.6) * 2.5
    };
  }

  // 3. Купец-зазывала, покупатель и струйки благовоний
  function computeMerchantAndIncense(t) {
    const wisps = [];
    for (let i = 0; i < 4; i++) {
      const u = ((t * 0.42 + i * 0.25) % 1 + 1) % 1;
      wisps.push({
        u: u,
        rise: u * 22,
        drift: Math.sin(u * TAU + t * 2.0 + i) * 3.6,
        alpha: Math.sin(u * Math.PI) * 0.48,
        r: 2.0 + u * 3.6
      });
    }
    return {
      merchantGesture: Math.sin(t * 3.1),
      merchantBob: Math.sin(t * 2.4) * 0.8,
      customerNod: Math.sin(t * 1.9 + 1.1) * 0.9,
      wisps: wisps
    };
  }

  function poly(ctx, P, pts, fill, stroke, lw) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const q = P(pts[i][0], pts[i][1], pts[i][2]);
      if (i) ctx.lineTo(q[0], q[1]);
      else ctx.moveTo(q[0], q[1]);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.lineJoin = 'round'; ctx.stroke(); }
  }

  function seg(ctx, P, a, b, col, lw) {
    const p1 = P(a[0], a[1], a[2]), p2 = P(b[0], b[1], b[2]);
    ctx.strokeStyle = col;
    ctx.lineWidth = lw || 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.stroke();
  }

  function build(tier, mats, helpers) {
    const L = getShopLayout(tier);
    const P = helpers.P;
    const custom = helpers.custom;
    const pal = L.pal;
    const civCol = (mats && mats.accent) || pal.accent;
    const prims = [];

    // 1. Узорный восточный ковёр и каменная площадка
    prims.push({
      d: -99, z: -2,
      draw: function (ctx) {
        const c = L.carpet;
        // Песчано-каменная отмостка
        poly(ctx, P, [[c.x0 - 0.14, c.y0 - 0.12, 0], [c.x1 + 0.14, c.y0 - 0.12, 0], [c.x1 + 0.14, c.y1 + 0.12, 0], [c.x0 - 0.14, c.y1 + 0.12, 0]], '#c5b48c', 'rgba(72,56,36,0.45)', 0.9);
        // Основной багровый ковёр
        poly(ctx, P, [[c.x0, c.y0, 0.5], [c.x1, c.y0, 0.5], [c.x1, c.y1, 0.5], [c.x0, c.y1, 0.5]], pal.carpet, INK, 1.0);
        // Золотая кайма и центральный медальон ковра
        poly(ctx, P, [[c.x0 + 0.10, c.y0 + 0.10, 0.7], [c.x1 - 0.10, c.y0 + 0.10, 0.7], [c.x1 - 0.10, c.y1 - 0.10, 0.7], [c.x0 + 0.10, c.y1 - 0.10, 0.7]], null, pal.carpetBorder, 1.4);
        poly(ctx, P, [[0, -0.34, 0.8], [0.40, 0.04, 0.8], [0, 0.42, 0.8], [-0.40, 0.04, 0.8]], '#6e1c30', pal.carpetBorder, 1.0);
      }
    });

    // 2. Задняя резная ширма, полки с диковинами и прилавки
    prims.push(custom(0, -0.05, 0, function (ctx) {
      const pv = L.pavilion;

      // Задние столбы шатра
      [[pv.x0, pv.y0], [pv.x1, pv.y0]].forEach((q) => {
        seg(ctx, P, [q[0], q[1], 0.5], [q[0], q[1], pv.postH], pal.woodDark, 3.0);
        seg(ctx, P, [q[0], q[1], 0.5], [q[0], q[1], pv.postH], pal.gold, 0.8);
      });

      // Задний шкаф-стеллаж с тканями, амфорами и свитками
      poly(ctx, P, [[pv.x0 + 0.06, pv.y0 + 0.05, 1.0], [pv.x1 - 0.06, pv.y0 + 0.05, 1.0], [pv.x1 - 0.06, pv.y0 + 0.05, 20.5], [pv.x0 + 0.06, pv.y0 + 0.05, 20.5]], '#5c361d', INK, 1.0);
      // Полки со свертками шёлка и золотыми кубками
      [7.5, 14.0].forEach((sz) => {
        seg(ctx, P, [pv.x0 + 0.10, pv.y0 + 0.08, sz], [pv.x1 - 0.10, pv.y0 + 0.08, sz], pal.woodLit, 1.8);
      });
      [[-0.44, '#d94545'], [-0.22, '#3d7ed6'], [0.02, '#e8b938'], [0.24, '#3ab575'], [0.44, '#b84cd9']].forEach((it) => {
        const q = P(it[0], pv.y0 + 0.10, 10.5);
        ctx.fillStyle = it[1];
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.7;
        ctx.fillRect(q[0] - 3.6, q[1] - 3.0, 7.2, 5.2);
        ctx.strokeRect(q[0] - 3.6, q[1] - 3.0, 7.2, 5.2);
      });
      // Золотые амфоры на верхней полке
      [-0.36, -0.06, 0.24].forEach((ax) => {
        const q = P(ax, pv.y0 + 0.10, 16.5);
        ctx.fillStyle = pal.gold;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.ellipse(q[0], q[1], 2.8, 3.8, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
      });

      // Главный бархатный прилавок-витрина в форме буквы Г
      // Передняя стойка
      poly(ctx, P, [[-0.56, 0.08, 0.8], [0.54, 0.08, 0.8], [0.54, 0.36, 0.8], [-0.56, 0.36, 0.8]], pal.woodDark, INK, 0.9);
      poly(ctx, P, [[-0.56, 0.36, 0.8], [0.54, 0.36, 0.8], [0.54, 0.36, 9.5], [-0.56, 0.36, 9.5]], '#6e3d21', INK, 1.0);
      poly(ctx, P, [[0.54, 0.08, 0.8], [0.54, 0.36, 0.8], [0.54, 0.36, 9.5], [0.54, 0.08, 9.5]], '#522c17', INK, 1.0);
      // Бархатная скатерть поверх прилавка с золотой бахромой
      poly(ctx, P, [[-0.58, 0.06, 9.6], [0.56, 0.06, 9.6], [0.56, 0.38, 9.6], [-0.58, 0.38, 9.6]], '#6b1c5a', pal.gold, 1.0);
      poly(ctx, P, [[-0.58, 0.38, 9.6], [0.56, 0.38, 9.6], [0.56, 0.38, 6.2], [-0.58, 0.38, 6.2]], '#581548', pal.gold, 0.8);

      // Сундук с сокровищами слева от прилавка
      poly(ctx, P, [[-0.86, 0.14, 0.8], [-0.58, 0.14, 0.8], [-0.58, 0.38, 0.8], [-0.86, 0.38, 0.8]], '#683c1c', INK, 0.8);
      poly(ctx, P, [[-0.86, 0.38, 0.8], [-0.58, 0.38, 0.8], [-0.58, 0.38, 7.6], [-0.86, 0.38, 7.6]], '#7d4a22', INK, 0.9);
      poly(ctx, P, [[-0.86, 0.14, 7.6], [-0.58, 0.14, 7.6], [-0.58, 0.38, 7.6], [-0.86, 0.38, 7.6]], '#f4c740', INK, 0.8);

      // Курильница на бронзовом треножнике у входа
      const cp = P(L.censer.x, L.censer.y, 0.8);
      ctx.strokeStyle = '#5a4326';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cp[0] - 4, cp[1]); ctx.lineTo(cp[0], cp[1] - 7);
      ctx.moveTo(cp[0] + 4, cp[1]); ctx.lineTo(cp[0], cp[1] - 7);
      ctx.moveTo(cp[0], cp[1] + 1); ctx.lineTo(cp[0], cp[1] - 7);
      ctx.stroke();
      ctx.fillStyle = pal.gold;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(cp[0], cp[1] - 8.0, 4.6, 2.5, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Крупные гранёные самоцветы на бархатной витрине
      L.gems.forEach((g) => {
        const gp = P(g.x, g.y, g.z);
        ctx.fillStyle = g.col;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(gp[0], gp[1] - 5.2);
        ctx.lineTo(gp[0] + 3.6, gp[1] - 1.2);
        ctx.lineTo(gp[0], gp[1] + 2.2);
        ctx.lineTo(gp[0] - 3.6, gp[1] - 1.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = g.hi;
        ctx.beginPath();
        ctx.moveTo(gp[0], gp[1] - 4.4);
        ctx.lineTo(gp[0] + 1.4, gp[1] - 1.6);
        ctx.lineTo(gp[0] - 1.4, gp[1] - 1.6);
        ctx.closePath();
        ctx.fill();
      });

      // Передние резные столбы шатра
      [[pv.x0, pv.y1], [pv.x1, pv.y1]].forEach((q) => {
        seg(ctx, P, [q[0], q[1], 0.6], [q[0], q[1], pv.postH], pal.wood, 3.2);
        seg(ctx, P, [q[0], q[1], 0.6], [q[0], q[1], pv.postH], pal.gold, 0.85);
        // Декоративные капители
        const cap = P(q[0], q[1], pv.postH - 1.5);
        ctx.fillStyle = pal.gold;
        ctx.fillRect(cap[0] - 2.8, cap[1] - 1.5, 5.6, 3.0);
      });

      // Полосатый четырёхскатный шёлковый шатёр-купол
      const cx = (pv.x0 + pv.x1) * 0.5, cy = (pv.y0 + pv.y1) * 0.5;
      const e0x = pv.x0 - 0.14, e1x = pv.x1 + 0.14, e0y = pv.y0 - 0.14, e1y = pv.y1 + 0.14;
      const zEave = pv.postH - 1.5, zPeak = pv.peakZ;

      // Задние скаты
      poly(ctx, P, [[e0x, e0y, zEave], [e1x, e0y, zEave], [cx, cy, zPeak]], pal.canopyA, INK, 0.9);
      poly(ctx, P, [[e0x, e0y, zEave], [e0x, e1y, zEave], [cx, cy, zPeak]], pal.canopyA, INK, 0.9);

      // Передний (+y) и правый (+x) скаты с контрастными полосами шёлка
      const stripes = 6;
      for (let i = 0; i < stripes; i++) {
        const u0 = i / stripes, u1 = (i + 1) / stripes;
        const col = i % 2 === 0 ? pal.canopyA : pal.canopyB;
        // Передний скат (+y)
        const fx0 = e0x + (e1x - e0x) * u0, fx1 = e0x + (e1x - e0x) * u1;
        poly(ctx, P, [[fx0, e1y, zEave], [fx1, e1y, zEave], [cx, cy, zPeak]], col, 'rgba(35,20,10,0.45)', 0.75);
        // Фестон-ламбрекен внизу полосы
        poly(ctx, P, [[fx0, e1y, zEave], [fx1, e1y, zEave], [fx1, e1y, zEave - 4.0], [(fx0 + fx1) * 0.5, e1y, zEave - 5.4], [fx0, e1y, zEave - 4.0]], col, pal.gold, 0.7);
        // Правый скат (+x)
        const sy0 = e0y + (e1y - e0y) * u0, sy1 = e0y + (e1y - e0y) * u1;
        const colR = i % 2 === 0 ? '#551e6a' : '#e5d9bc';
        poly(ctx, P, [[e1x, sy0, zEave], [e1x, sy1, zEave], [cx, cy, zPeak]], colR, 'rgba(35,20,10,0.45)', 0.75);
        poly(ctx, P, [[e1x, sy0, zEave], [e1x, sy1, zEave], [e1x, sy1, zEave - 4.0], [e1x, (sy0 + sy1) * 0.5, zEave - 5.4], [e1x, sy0, zEave - 4.0]], colR, pal.gold, 0.7);
      }

      // Золотая окантовка рёбер шатра
      [[e0x, e1y], [e1x, e1y], [e1x, e0y]].forEach((corner) => {
        seg(ctx, P, [corner[0], corner[1], zEave], [cx, cy, zPeak], pal.gold, 1.4);
      });

      // Позолоченный шаровой купол-навершие (на T1/T2 ещё более величественный)
      const pk = P(cx, cy, zPeak);
      if (L.tier >= 1) {
        ctx.fillStyle = pal.gold;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.ellipse(pk[0], pk[1] - 3.5, 6.2 + L.tier * 1.4, 4.8 + L.tier * 1.0, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
      seg(ctx, P, [cx, cy, zPeak], [cx, cy, pv.finialZ], pal.gold, 1.9);
      const top = P(cx, cy, pv.finialZ);
      ctx.fillStyle = '#fff1a6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.arc(top[0], top[1], 3.0 + L.tier * 0.5, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }));

    return {
      prims: prims,
      shops: [{ tier: L.tier, civ: civCol, layout: L }],
      flags: [],
      smoke: [],
      actors: []
    };
  }

  function drawAnim(ctx, sh, bx, by, sc, t, P) {
    const L = sh.layout;
    const pal = L.pal;
    const civCol = sh.civ || pal.accent;
    const sparkles = computeGemSparkles(t);
    const motion = computeCanopyAndLanterns(t);
    const life = computeMerchantAndIncense(t);
    const pt = (lx, ly, lz) => P(bx + lx * sc, by + ly * sc, lz * sc);

    // 1. Развевающийся шёлковый вымпел на шпиле шатра
    {
      const cx = (L.pavilion.x0 + L.pavilion.x1) * 0.5, cy = (L.pavilion.y0 + L.pavilion.y1) * 0.5;
      const p0 = pt(cx, cy, L.pavilion.finialZ - 2.0);
      const w = 22 * sc, fh = 7.0 * sc, wv = motion.pennantWave * sc;
      ctx.fillStyle = civCol;
      ctx.strokeStyle = pal.gold;
      ctx.lineWidth = Math.max(0.8, 1.0 * sc);
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.quadraticCurveTo(p0[0] + w * 0.5, p0[1] - 1.5 * sc + wv, p0[0] + w, p0[1] + 2.0 * sc + wv * 0.7);
      ctx.lineTo(p0[0] + w * 0.76, p0[1] + fh * 0.5 + wv * 0.6);
      ctx.lineTo(p0[0] + w, p0[1] + fh + wv * 0.7);
      ctx.quadraticCurveTo(p0[0] + w * 0.5, p0[1] + fh - 1.2 * sc + wv, p0[0], p0[1] + fh);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 2. Сверкающие 4-лучевые звёзды-блики над самоцветами
    L.gems.forEach((g, idx) => {
      const sp = sparkles[idx];
      if (sp.pulse < 0.15) return;
      const gp = pt(g.x, g.y, g.z + 3.5);
      const r = sp.starSize * sc;
      ctx.save();
      ctx.translate(gp[0], gp[1]);
      ctx.rotate(sp.rot);
      ctx.fillStyle = 'rgba(255,252,228,' + (0.4 + sp.pulse * 0.6).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.lineTo(r * 0.24, -r * 0.24);
      ctx.lineTo(r, 0); ctx.lineTo(r * 0.24, r * 0.24);
      ctx.lineTo(0, r); ctx.lineTo(-r * 0.24, r * 0.24);
      ctx.lineTo(-r, 0); ctx.lineTo(-r * 0.24, -r * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });

    // 3. Качающиеся витражные фонари со светящимися ореолами
    L.lanterns.forEach((ln, idx) => {
      const lp = pt(ln.x, ln.y, ln.z);
      const sw = motion.lanternSway[idx] * sc;
      const lx = lp[0] + sw, ly = lp[1] + 5.2 * sc;
      const gr = ctx.createRadialGradient(lx, ly, 0, lx, ly, 12.5 * sc);
      gr.addColorStop(0, ln.col + '88');
      gr.addColorStop(1, ln.col + '00');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(lx, ly, 12.5 * sc, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#3b2412';
      ctx.lineWidth = 0.9 * sc;
      ctx.beginPath();
      ctx.moveTo(lp[0], lp[1]);
      ctx.lineTo(lx, ly - 2.6 * sc);
      ctx.stroke();
      ctx.fillStyle = ln.col;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.75 * sc;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 2.7 * sc, 3.6 * sc, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
    });

    // 4. Качающаяся золотая вывеска-мешочек сбоку
    {
      const sp = pt(L.sign.x, L.sign.y, L.sign.z);
      ctx.strokeStyle = pal.gold;
      ctx.lineWidth = 1.4 * sc;
      ctx.beginPath();
      ctx.moveTo(sp[0] - 5 * sc, sp[1]);
      ctx.lineTo(sp[0] + 5 * sc, sp[1]);
      ctx.stroke();
      ctx.save();
      ctx.translate(sp[0] + 2 * sc, sp[1]);
      ctx.rotate(motion.signSwing * 0.06);
      ctx.fillStyle = '#5e2378';
      ctx.strokeStyle = pal.gold;
      ctx.lineWidth = 1.0 * sc;
      ctx.beginPath();
      ctx.arc(0, 6.2 * sc, 4.8 * sc, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe27a';
      ctx.beginPath();
      ctx.moveTo(0, 3.2 * sc); ctx.lineTo(2.4 * sc, 6.2 * sc); ctx.lineTo(0, 9.0 * sc); ctx.lineTo(-2.4 * sc, 6.2 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 5. Ароматный дым из бронзовой курильницы
    {
      const cp = pt(L.censer.x, L.censer.y, L.censer.z);
      life.wisps.forEach((w) => {
        ctx.fillStyle = 'rgba(235,222,250,' + w.alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(cp[0] + w.drift * sc, cp[1] - w.rise * sc, w.r * sc, 0, TAU);
        ctx.fill();
      });
    }

    // 6. Живой купец-зазывала за прилавком + покупатель на ковре
    {
      const mp = pt(-0.04, -0.06, 0.8);
      const s = sc * 0.94;
      const bob = life.merchantBob * s;
      // Богатый халат купца
      ctx.fillStyle = '#7e258a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.85 * s;
      ctx.beginPath();
      ctx.ellipse(mp[0], mp[1] - 10.5 * s + bob, 4.2 * s, 5.2 * s, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      // Голова и тюрбан с пером
      ctx.fillStyle = '#ebba8f';
      ctx.beginPath();
      ctx.arc(mp[0], mp[1] - 16.5 * s + bob, 2.6 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f4ebd4';
      ctx.beginPath();
      ctx.ellipse(mp[0], mp[1] - 18.6 * s + bob, 3.4 * s, 2.0 * s, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      // Жестикулирующая рука с сияющим самоцветом
      const armY = mp[1] - (12.5 + life.merchantGesture * 2.5) * s;
      ctx.strokeStyle = '#7e258a';
      ctx.lineWidth = 1.9 * s;
      ctx.beginPath();
      ctx.moveTo(mp[0] + 3.0 * s, mp[1] - 12.2 * s + bob);
      ctx.lineTo(mp[0] + 7.2 * s, armY);
      ctx.stroke();
      ctx.fillStyle = '#ffe56b';
      ctx.beginPath();
      ctx.arc(mp[0] + 7.6 * s, armY - 1.2 * s, 1.8 * s, 0, TAU);
      ctx.fill();

      // Покупатель перед прилавком, разглядывающий товары
      const bp = pt(0.08, 0.68, 0.8);
      const nod = life.customerNod * s;
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(bp[0], bp[1] + 0.8 * s, 4.0 * s, 1.9 * s, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#3c6a8d';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.8 * s;
      ctx.beginPath();
      ctx.ellipse(bp[0], bp[1] - 7.4 * s, 3.4 * s, 5.2 * s, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f0c49a';
      ctx.beginPath();
      ctx.arc(bp[0], bp[1] - 14.0 * s + nod, 2.4 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
  }

  return {
    getShopLayout: getShopLayout,
    computeGemSparkles: computeGemSparkles,
    computeCanopyAndLanterns: computeCanopyAndLanterns,
    computeMerchantAndIncense: computeMerchantAndIncense,
    build: build,
    drawAnim: drawAnim
  };
});
