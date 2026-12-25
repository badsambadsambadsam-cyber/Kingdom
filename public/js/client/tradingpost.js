/*
 * Королевства — детализированный и анимированный «Торговый пост».
 * Двухэтажный купеческий гильдейский дом с покачивающейся золотой вывеской весов,
 * три красочных полосатых базарных прилавка с шелками, пряностями и коврами,
 * караванная повозка с живой кивающей лошадью, жестикулирующие купцы,
 * открытый сундук с поблёскивающим золотом, развевающиеся вымпелы и тёплые фонари.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TradingPostArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#26170d';

  function getTradingPostLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));
    const h1 = 17.5 + t * 1.5;
    const h2 = 13.0 + t * 1.4;
    const wallTop = h1 + h2;
    const roofH = 17.0 + t * 2.0;
    const peakZ = wallTop + roofH;

    // Главный купеческий дом (задне-левая часть)
    const guild = {
      x0: -1.06, x1: -0.02,
      y0: -1.02, y1: -0.18,
      h1: h1, h2: h2, wallTop: wallTop,
      roofH: roofH, peakZ: peakZ
    };
    guild.cx = (guild.x0 + guild.x1) * 0.5;
    guild.cy = (guild.y0 + guild.y1) * 0.5;

    // Три базарных прилавка с полосатыми навесами
    const stalls = [
      { cx: 0.42, cy: -0.52, w: 0.62, d: 0.46, colA: '#c4362a', colB: '#f6efe0', goods: ['#e8c142', '#d45824', '#8e44ad'] },
      { cx: 0.54, cy: 0.46, w: 0.62, d: 0.46, colA: '#2872a8', colB: '#f6efe0', goods: ['#2fa462', '#f2aa36', '#e8edf2'] },
      { cx: -0.44, cy: 0.54, w: 0.58, d: 0.44, colA: '#2f8254', colB: '#f6efe0', goods: ['#e67e22', '#d4a63a', '#c0392b'] }
    ];

    // Караванная телега и вьючная лошадь справа
    const caravan = {
      cartX: 0.88,
      cartY: -0.06,
      horseX: 0.94,
      horseY: 0.24
    };

    // Купец и покупатель на базарной площади
    const traders = [
      { x: 0.08, y: 0.34, tunic: '#9e382e', hat: '#d4a63a', dir: 1 },
      { x: 0.28, y: 0.16, tunic: '#2f658e', hat: '#6d4c2f', dir: -1 }
    ];

    // Вывеска с золотыми весами на кронштейне (+y фасад дома)
    const sign = { x: guild.x1 - 0.14, y: guild.y1 + 0.08, z: h1 + 2.5 };

    // Открытый сундук с золотом в центре базара
    const chest = { x: -0.04, y: 0.62 };

    // Флагштоки гильдии
    const pennants = [
      { x: guild.cx, y: guild.cy, baseZ: peakZ, topZ: peakZ + 20.0 + t * 2.5, col: '#c83428' },
      { x: 0.86, y: -0.82, baseZ: 0, topZ: 28.0 + t * 3.0, col: '#2872a8' }
    ];

    // Тёплые базарные фонари
    const lanterns = [
      { x: guild.x0 + 0.14, y: guild.y1 + 0.04, z: h1 - 1.5 },
      { x: 0.22, y: 0.48, z: 14.5 }
    ];

    const palettes = [
      {
        roofMain: '#a65432', roofDark: '#7a3b20',
        stone: '#a89f8f', stoneDark: '#857d6f', plaster: '#eee2c6',
        timber: '#5a3a1e', timberLight: '#845930', gold: '#e0ad36', goldHi: '#fff3a0'
      },
      {
        roofMain: '#b8422e', roofDark: '#862e1e',
        stone: '#b4ab9a', stoneDark: '#8e8676', plaster: '#f4ead2',
        timber: '#4e3118', timberLight: '#7a502a', gold: '#ecc042', goldHi: '#fff6b2'
      },
      {
        roofMain: '#2d6a8e', roofDark: '#1e4b66',
        stone: '#c2b9a8', stoneDark: '#9a9180', plaster: '#faf3e2',
        timber: '#442a14', timberLight: '#734a26', gold: '#f7cf54', goldHi: '#fffbc4'
      }
    ];

    return {
      tier: t,
      pal: palettes[t],
      guild: guild,
      stalls: stalls,
      caravan: caravan,
      traders: traders,
      sign: sign,
      chest: chest,
      pennants: pennants,
      lanterns: lanterns
    };
  }

  // 1. Караванная лошадь и жестикулирующие купцы
  function computeCaravanAndTraders(t) {
    const horseHeadNod = Math.sin(t * 2.1) * 1.4;
    const horseTailSway = Math.sin(t * 3.8) * 2.6;
    const traders = [0, 1].map((i) => ({
      gesture: Math.sin(t * 3.2 + i * 2.1) * 0.55,
      bob: Math.abs(Math.sin(t * 2.4 + i * 1.5)) * 0.7
    }));
    return {
      horseHeadNod: horseHeadNod,
      horseTailSway: horseTailSway,
      traders: traders
    };
  }

  // 2. Колыхание полосатых навесов, вывески весов, вымпелов, бликов золота и фонарей
  function computeAwningsAndGlints(t) {
    const glints = [0, 1, 2].map((i) => {
      const ph = (((t * 1.5 + i * 0.33) % 1) + 1) % 1;
      return {
        size: Math.sin(ph * Math.PI) * 3.4,
        alpha: Math.sin(ph * Math.PI)
      };
    });
    return {
      signSwing: Math.sin(t * 2.5) * 0.14,
      canopyWave: Math.sin(t * 3.4) * 1.1,
      pennantWave: t * 5.2,
      glints: glints,
      lanternSway: Math.sin(t * 2.2) * 0.9
    };
  }

  /* ======================== примитивы ======================== */
  function poly(ctx, pts, fill, stroke, lw) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.05; ctx.lineJoin = 'round'; ctx.stroke(); }
  }

  function seg(ctx, a, b, col, lw) {
    ctx.strokeStyle = col || INK;
    ctx.lineWidth = lw || 1.05;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  }

  function drawIsoBox(ctx, P, x0, x1, y0, y1, z0, z1, colTop, colRight, colLeft, lw) {
    const w = lw || 1.05;
    if (colLeft) poly(ctx, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], colLeft, INK, w);
    if (colRight) poly(ctx, [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], colRight, INK, w);
    if (colTop) poly(ctx, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], colTop, INK, w);
  }

  /* ======================== статические слои ======================== */
  function drawMarketSquare(ctx, P) {
    poly(ctx, [
      P(-1.22, -1.06, 0), P(1.12, -1.04, 0), P(1.20, 0.34, 0),
      P(0.98, 1.06, 0), P(-1.02, 1.04, 0), P(-1.22, 0.24, 0)
    ], '#c8ae7c', 'rgba(72, 54, 30, 0.45)', 1.0);
    // Каменный мощёный ковёр в центре базара
    poly(ctx, [
      P(-0.24, -0.14, 0.3), P(0.68, -0.14, 0.3), P(0.68, 0.84, 0.3), P(-0.24, 0.84, 0.3)
    ], '#b8ad99', 'rgba(66, 56, 42, 0.4)', 0.9);
    // Яркий восточный ковёр, расстеленный у лавки
    poly(ctx, [
      P(-0.18, 0.24, 0.5), P(0.18, 0.24, 0.5), P(0.18, 0.54, 0.5), P(-0.18, 0.54, 0.5)
    ], '#a42c28', '#e5b84b', 1.1);
  }

  function drawGuildhouse(ctx, P, L) {
    const g = L.guild;
    const pal = L.pal;

    // 1. Каменный первый этаж
    poly(ctx, [P(g.x0, g.y1, 0), P(g.x1, g.y1, 0), P(g.x1, g.y1, g.h1), P(g.x0, g.y1, g.h1)], pal.stone, INK, 1.15);
    poly(ctx, [P(g.x1, g.y0, 0), P(g.x1, g.y1, 0), P(g.x1, g.y1, g.h1), P(g.x1, g.y0, g.h1)], pal.stoneDark, INK, 1.15);

    // 2. Второй фахверковый этаж (с лёгким нависанием эркера) + фронтон (+x)
    const ex = 0.04;
    poly(ctx, [P(g.x0 - ex, g.y1 + ex, g.h1), P(g.x1 + ex, g.y1 + ex, g.h1), P(g.x1 + ex, g.y1 + ex, g.wallTop), P(g.x0 - ex, g.y1 + ex, g.wallTop)], pal.plaster, INK, 1.15);
    poly(ctx, [
      P(g.x1 + ex, g.y0 - ex, g.h1), P(g.x1 + ex, g.y1 + ex, g.h1),
      P(g.x1 + ex, g.y1 + ex, g.wallTop), P(g.x1 + ex, g.cy, g.peakZ), P(g.x1 + ex, g.y0 - ex, g.wallTop)
    ], '#e0d3b6', INK, 1.15);

    // Фахверковые балки
    seg(ctx, P(g.x0 - ex, g.y1 + ex, g.h1), P(g.x1 + ex, g.y1 + ex, g.h1), pal.timber, 2.2);
    seg(ctx, P(g.x1 + ex, g.y0 - ex, g.h1), P(g.x1 + ex, g.y1 + ex, g.h1), pal.timber, 2.2);
    for (let i = 0; i <= 3; i++) {
      const fx = g.x0 - ex + (g.x1 - g.x0 + ex * 2) * (i / 3);
      seg(ctx, P(fx, g.y1 + ex, g.h1), P(fx, g.y1 + ex, g.wallTop), pal.timber, 1.5);
    }

    // Двойные складские врата (+y)
    poly(ctx, [
      P(g.cx - 0.17, g.y1 + 0.01, 0.3), P(g.cx + 0.17, g.y1 + 0.01, 0.3),
      P(g.cx + 0.17, g.y1 + 0.01, 12.2), P(g.cx - 0.17, g.y1 + 0.01, 12.2)
    ], '#6e4523', INK, 1.05);
    seg(ctx, P(g.cx, g.y1 + 0.015, 0.4), P(g.cx, g.y1 + 0.015, 12.1), INK, 1.0);

    // Тёплые окна второго этажа
    [g.x0 + 0.22, g.x1 - 0.26].forEach((wx) => {
      poly(ctx, [
        P(wx - 0.08, g.y1 + ex + 0.01, g.h1 + 3.0), P(wx + 0.08, g.y1 + ex + 0.01, g.h1 + 3.0),
        P(wx + 0.08, g.y1 + ex + 0.01, g.wallTop - 2.2), P(wx - 0.08, g.y1 + ex + 0.01, g.wallTop - 2.2)
      ], '#fce08a', INK, 0.85);
    });
    // Круглое чердачное окно на фронтоне (+x)
    const gw = P(g.x1 + ex + 0.01, g.cy, g.wallTop + g.roofH * 0.34);
    ctx.fillStyle = '#fae08a'; ctx.strokeStyle = pal.timber; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(gw[0], gw[1], 3.0, 0, TAU); ctx.fill(); ctx.stroke();

    // 3. Черепичная крыша с коньком и флагштоками
    const ov = 0.08;
    poly(ctx, [
      P(g.x0 - ov, g.y0 - ov, g.wallTop - 1.0), P(g.x1 + ov, g.y0 - ov, g.wallTop - 1.0),
      P(g.x1 + ov, g.cy, g.peakZ + 0.6), P(g.x0 - ov, g.cy, g.peakZ + 0.6)
    ], pal.roofDark, INK, 1.15);
    poly(ctx, [
      P(g.x0 - ov, g.cy, g.peakZ + 0.6), P(g.x1 + ov, g.cy, g.peakZ + 0.6),
      P(g.x1 + ov, g.y1 + ov + ex, g.wallTop - 1.2), P(g.x0 - ov, g.y1 + ov + ex, g.wallTop - 1.2)
    ], pal.roofMain, INK, 1.25);
    for (let r = 1; r <= 4; r++) {
      const f = r / 5;
      const ry = g.cy + (g.y1 + ov + ex - g.cy) * f;
      const rz = g.peakZ + 0.6 + (g.wallTop - 1.2 - (g.peakZ + 0.6)) * f;
      seg(ctx, P(g.x0 - ov + 0.02, ry, rz), P(g.x1 + ov - 0.02, ry, rz), 'rgba(38,18,10,0.32)', 0.9);
    }
    seg(ctx, P(g.x0 - ov, g.cy, g.peakZ + 1.0), P(g.x1 + ov, g.cy, g.peakZ + 1.0), pal.gold, 2.4);

    // Мачты вымпелов
    for (let i = 0; i < L.pennants.length; i++) {
      const pn = L.pennants[i];
      seg(ctx, P(pn.x, pn.y, pn.baseZ), P(pn.x, pn.y, pn.topZ), '#4a3520', 1.7);
    }
    // Кронштейн для качающейся вывески весов
    seg(ctx, P(L.sign.x, g.y1 + ex, L.sign.z + 2.5), P(L.sign.x, L.sign.y + 0.14, L.sign.z + 2.5), '#34302c', 1.6);
  }

  function drawStallsAndGoods(ctx, P, L) {
    const pal = L.pal;
    // 1. Прилавки (деревянные столы, стойки и товары — полосатые навесы рисуем в drawAnim для мягкой волны!)
    for (let i = 0; i < L.stalls.length; i++) {
      const st = L.stalls[i];
      const x0 = st.cx - st.w * 0.5, x1 = st.cx + st.w * 0.5;
      const y0 = st.cy - st.d * 0.5, y1 = st.cy + st.d * 0.5;
      // Прилавок
      drawIsoBox(ctx, P, x0 + 0.04, x1 - 0.04, y0 + 0.05, y1 - 0.05, 0, 6.2, '#b0824a', '#744e28', '#8d6234', 0.95);
      // Яркие товары на прилавке (тюки шёлка, специи, сосуды)
      for (let g = 0; g < st.goods.length; g++) {
        const gx = x0 + 0.14 + g * ((st.w - 0.28) / 2);
        const gp = P(gx, st.cy, 7.6);
        ctx.fillStyle = st.goods[g]; ctx.strokeStyle = INK; ctx.lineWidth = 0.75;
        ctx.beginPath(); ctx.arc(gp[0], gp[1], 2.7, 0, TAU); ctx.fill(); ctx.stroke();
      }
      // 4 стойки навеса
      [[x0 + 0.02, y0 + 0.02, 16.5], [x1 - 0.02, y0 + 0.02, 16.5], [x0 + 0.02, y1 - 0.02, 13.5], [x1 - 0.02, y1 - 0.02, 13.5]].forEach((c) => {
        seg(ctx, P(c[0], c[1], 0), P(c[0], c[1], c[2]), pal.timber, 1.8);
      });
    }

    // 2. Караванная повозка с тюками справа
    const cv = L.caravan;
    drawIsoBox(ctx, P, cv.cartX - 0.18, cv.cartX + 0.18, cv.cartY - 0.26, cv.cartY + 0.22, 3.0, 9.0, '#9b6d3c', '#6a4622', '#82592e', 1.0);
    // Мешки и рулоны шёлка в повозке
    const sp1 = P(cv.cartX - 0.04, cv.cartY - 0.08, 10.5);
    const sp2 = P(cv.cartX + 0.06, cv.cartY + 0.06, 10.2);
    ctx.fillStyle = '#e2cfa2'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.ellipse(sp1[0], sp1[1], 4.8, 3.0, 0.2, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c4362a';
    ctx.beginPath(); ctx.ellipse(sp2[0], sp2[1], 4.2, 2.6, -0.15, 0, TAU); ctx.fill(); ctx.stroke();
    // Колёса повозки
    [[cv.cartX + 0.19, cv.cartY - 0.10], [cv.cartX + 0.19, cv.cartY + 0.12]].forEach((wc) => {
      const q = P(wc[0], wc[1], 3.2);
      ctx.fillStyle = '#5a3a1e'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.ellipse(q[0], q[1], 3.2, 4.0, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.gold; ctx.beginPath(); ctx.arc(q[0], q[1], 0.9, 0, TAU); ctx.fill();
    });

    // 3. Ящики, бочка и открытый сундук с золотом в центре площади
    drawIsoBox(ctx, P, -0.84, -0.66, 0.04, 0.20, 0, 5.2, '#a87d4a', '#745028', '#8c6436', 0.9);
    const ch = L.chest;
    drawIsoBox(ctx, P, ch.x - 0.12, ch.x + 0.12, ch.y - 0.09, ch.y + 0.09, 0, 4.4, pal.gold, '#6b4320', '#84552a', 0.9);
    // Откинутая крышка сундука и горка золотых монет
    poly(ctx, [
      P(ch.x - 0.12, ch.y - 0.09, 4.4), P(ch.x + 0.12, ch.y - 0.09, 4.4),
      P(ch.x + 0.12, ch.y - 0.14, 8.6), P(ch.x - 0.12, ch.y - 0.14, 8.6)
    ], '#6b4320', pal.gold, 1.0);
    const cg = P(ch.x, ch.y, 5.4);
    ctx.fillStyle = pal.goldHi;
    ctx.beginPath(); ctx.ellipse(cg[0], cg[1], 4.4, 2.2, 0, 0, TAU); ctx.fill();
  }

  /* ======================== живые анимированные слои ======================== */
  function drawCanopiesAndSignAnim(ctx, P, L, bx, by, sc, aw) {
    const pal = L.pal;
    const Pp = function (x, y, z) { return P(bx + x * sc, by + y * sc, (z || 0) * sc); };

    // 1. Полосатые базарные навесы с живой волной по краю
    for (let i = 0; i < L.stalls.length; i++) {
      const st = L.stalls[i];
      const x0 = st.cx - st.w * 0.54, x1 = st.cx + st.w * 0.54;
      const y0 = st.cy - st.d * 0.54, y1 = st.cy + st.d * 0.54;
      const wave = aw.canopyWave * (i % 2 === 0 ? 1 : -0.8);
      const stripes = 5;
      for (let s = 0; s < stripes; s++) {
        const sx0 = x0 + (x1 - x0) * (s / stripes);
        const sx1 = x0 + (x1 - x0) * ((s + 1) / stripes);
        const w0 = wave * Math.sin((s / stripes) * Math.PI);
        const w1 = wave * Math.sin(((s + 1) / stripes) * Math.PI);
        poly(ctx, [
          Pp(sx0, y0, 17.2), Pp(sx1, y0, 17.2),
          Pp(sx1, y1, 13.2 + w1), Pp(sx0, y1, 13.2 + w0)
        ], s % 2 === 0 ? st.colA : st.colB, 'rgba(38,22,12,0.55)', Math.max(0.65, 0.85 * sc));
      }
      // Фронтонная оборка навеса
      seg(ctx, Pp(x0, y1, 13.2), Pp(x1, y1, 13.2), INK, Math.max(0.75, 1.05 * sc));
    }

    // 2. Качающаяся золотая вывеска торговых весов
    const sp = Pp(L.sign.x, L.sign.y + 0.08, L.sign.z + 2.4);
    ctx.save();
    ctx.translate(sp[0], sp[1]);
    ctx.rotate(aw.signSwing);
    ctx.scale(sc, sc);
    // Щиток вывески
    poly(ctx, [[-4.8, 1.2], [4.8, 1.2], [4.8, 9.6], [0, 11.4], [-4.8, 9.6]], '#4f321a', pal.gold, 1.15);
    // Золотые весы на вывеске
    seg(ctx, [0, 3.0], [0, 8.6], pal.goldHi, 1.1);
    seg(ctx, [-3.0, 4.4], [3.0, 4.4], pal.goldHi, 1.1);
    ctx.fillStyle = pal.goldHi;
    ctx.beginPath(); ctx.arc(-2.9, 6.8, 1.3, 0, Math.PI); ctx.arc(2.9, 6.8, 1.3, 0, Math.PI); ctx.fill();
    ctx.restore();

    // 3. Развевающиеся купеческие вымпелы
    for (let i = 0; i < L.pennants.length; i++) {
      const pn = L.pennants[i];
      const bp = Pp(pn.x, pn.y, pn.topZ);
      ctx.save();
      ctx.translate(bp[0], bp[1]);
      ctx.scale(sc, sc);
      const len = i === 0 ? 18.0 + L.tier * 2.5 : 14.0;
      const h = i === 0 ? 5.2 : 4.2;
      const w1 = Math.sin(aw.pennantWave + i * 1.4) * 1.9;
      const w2 = Math.sin(aw.pennantWave - 1.2 + i * 1.4) * 2.5;
      ctx.fillStyle = pn.col; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.45, w1, len, w2);
      ctx.lineTo(len * 0.82, h * 0.5 + w2 * 0.7);
      ctx.lineTo(len, h + w2);
      ctx.quadraticCurveTo(len * 0.45, h + w1, 0, h);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = pal.goldHi; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(1.5, h * 0.5); ctx.quadraticCurveTo(len * 0.45, h * 0.5 + w1, len * 0.76, h * 0.5 + w2 * 0.7); ctx.stroke();
      ctx.restore();
    }
  }

  function drawCaravanAndTradersAnim(ctx, P, L, bx, by, sc, ct) {
    // 1. Живая вьючная лошадь каравана (кивает головой и помахивает хвостом)
    const hp = P(bx + L.caravan.horseX * sc, by + L.caravan.horseY * sc, 0);
    ctx.save();
    ctx.translate(hp[0], hp[1]);
    ctx.scale(sc, sc);
    ctx.fillStyle = 'rgba(24,15,8,0.22)';
    ctx.beginPath(); ctx.ellipse(0, 1.0, 6.2, 2.8, 0, 0, TAU); ctx.fill();
    // Ноги
    seg(ctx, [-3.6, -5.2], [-3.8, 0.8], '#52341c', 1.7);
    seg(ctx, [-1.4, -5.0], [-1.2, 1.0], '#52341c', 1.7);
    seg(ctx, [2.0, -5.0], [2.2, 0.8], '#52341c', 1.7);
    seg(ctx, [4.0, -5.2], [4.2, 0.6], '#52341c', 1.7);
    // Хвост
    seg(ctx, [-5.4, -7.8], [-8.0, -3.5 + ct.horseTailSway * 0.5], '#2e1d10', 1.9);
    // Туловище + седло-попона
    ctx.fillStyle = '#8b572c'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.ellipse(0, -7.2, 6.2, 3.4, 0, 0, TAU); ctx.fill(); ctx.stroke();
    poly(ctx, [[-2.6, -10.2], [2.4, -10.2], [2.8, -6.2], [-2.2, -6.2]], '#c4362a', '#e8be4a', 0.85);
    // Шея и кивающая голова
    const nod = ct.horseHeadNod;
    poly(ctx, [[3.2, -8.2], [6.4, -13.0 + nod], [8.8, -10.8 + nod], [5.4, -6.6]], '#8b572c', INK, 0.85);
    ctx.fillStyle = '#2e1d10';
    ctx.beginPath(); ctx.arc(7.4, -12.0 + nod, 0.7, 0, TAU); ctx.fill();
    ctx.restore();

    // 2. Торгующиеся купцы на площади
    for (let i = 0; i < L.traders.length; i++) {
      const tr = L.traders[i];
      const st = ct.traders[i];
      const pos = P(bx + tr.x * sc, by + tr.y * sc, 0.4 * sc);
      ctx.save();
      ctx.translate(pos[0], pos[1]);
      ctx.scale(sc * tr.dir, sc);
      ctx.fillStyle = 'rgba(22,14,8,0.22)';
      ctx.beginPath(); ctx.ellipse(0, 0.6, 3.8, 1.8, 0, 0, TAU); ctx.fill();
      seg(ctx, [-1.3, -4.4], [-1.5, 0.5], '#3e2918', 1.8);
      seg(ctx, [1.3, -4.4], [1.5, 0.5], '#3e2918', 1.8);
      poly(ctx, [[-2.6, -3.8], [2.6, -3.8], [2.3, -10.4 - st.bob], [-2.3, -10.4 - st.bob]], tr.tunic, INK, 0.85);
      ctx.fillStyle = '#ecc298'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(0, -12.4 - st.bob, 2.2, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = tr.hat;
      ctx.beginPath(); ctx.ellipse(0, -14.0 - st.bob, 3.0, 1.3, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.save();
      ctx.translate(1.8, -8.8 - st.bob);
      ctx.rotate(-0.3 + st.gesture);
      seg(ctx, [0, 0], [4.0, -1.8], tr.tunic, 1.7);
      ctx.restore();
      ctx.restore();
    }
  }

  function drawGlintsAndLanternsAnim(ctx, P, L, bx, by, sc, aw, env) {
    const nightBoost = (env && env.night) ? 0.25 : 0;
    const ch = L.chest;
    const pts = [
      P(bx + (ch.x - 0.04) * sc, by + ch.y * sc, 5.8 * sc),
      P(bx + (ch.x + 0.06) * sc, by + (ch.y + 0.02) * sc, 5.4 * sc),
      P(bx + L.stalls[2].cx * sc, by + L.stalls[2].cy * sc, 8.2 * sc)
    ];
    for (let i = 0; i < pts.length; i++) {
      const gl = aw.glints[i];
      if (gl.alpha < 0.08) continue;
      const q = pts[i], sz = gl.size * sc;
      ctx.save();
      ctx.translate(q[0], q[1]);
      ctx.strokeStyle = 'rgba(255, 248, 178, ' + gl.alpha.toFixed(3) + ')';
      ctx.lineWidth = Math.max(0.8, 1.15 * sc);
      ctx.beginPath(); ctx.moveTo(-sz, 0); ctx.lineTo(sz, 0); ctx.moveTo(0, -sz); ctx.lineTo(0, sz); ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < L.lanterns.length; i++) {
      const ln = L.lanterns[i];
      const top = P(bx + ln.x * sc, by + ln.y * sc, ln.z * sc);
      const lx = top[0] + aw.lanternSway * (i === 0 ? 1 : -0.8) * sc;
      const ly = top[1] + 2.8 * sc;
      const gr = ctx.createRadialGradient(lx, ly, 0, lx, ly, 11 * sc);
      gr.addColorStop(0, 'rgba(255, 212, 95, ' + Math.min(0.85, 0.34 + nightBoost).toFixed(3) + ')');
      gr.addColorStop(1, 'rgba(255, 150, 30, 0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(lx, ly, 11 * sc, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffe888'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(0.6, 0.85 * sc);
      ctx.beginPath(); ctx.roundRect(lx - 1.6 * sc, ly - 1.8 * sc, 3.2 * sc, 3.8 * sc, 0.7 * sc); ctx.fill(); ctx.stroke();
    }
  }

  function build(tier, mat, helpers) {
    const P = helpers.P;
    const custom = helpers.custom;
    const L = getTradingPostLayout(tier);
    const prims = [
      custom(-1.2, -1.2, 0, function (ctx) { drawMarketSquare(ctx, P, L); }),
      custom(-0.7, -0.7, 6, function (ctx) { drawGuildhouse(ctx, P, L); }),
      custom(0.3, 0.4, 14, function (ctx) { drawStallsAndGoods(ctx, P, L); })
    ];
    return { prims: prims, flags: [], smoke: [], tradingposts: [L], actors: [] };
  }

  function drawAnim(ctx, L, bx, by, sc, t, P, env) {
    const phase = (bx || by) ? (((bx * 1.19 + by * 2.53) % 10) + 10) % 10 : 0;
    const tp = t + phase;
    const ct = computeCaravanAndTraders(tp);
    const aw = computeAwningsAndGlints(tp + 0.25);
    drawCaravanAndTradersAnim(ctx, P, L, bx, by, sc, ct);
    drawCanopiesAndSignAnim(ctx, P, L, bx, by, sc, aw);
    drawGlintsAndLanternsAnim(ctx, P, L, bx, by, sc, aw, env);
  }

  return {
    getTradingPostLayout: getTradingPostLayout,
    computeCaravanAndTraders: computeCaravanAndTraders,
    computeAwningsAndGlints: computeAwningsAndGlints,
    build: build,
    drawAnim: drawAnim
  };
});
