/*
 * Королевства — детализированный и анимированный «Золотой рудник».
 * Ступенчатый скальный массив с каменными уступами, тёплыми гранями и мерцающими золотыми жилами,
 * бревенчатая крепь штольни с рельсами, высокий копёр с навесом, вращающимся шкивом и бадьёй,
 * выкатывающаяся вагонетка с золотой рудой, плавильная печь с дымом, золотые слитки с искрами и фонари.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.GoldmineArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#24170e';

  function getGoldmineLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));

    // Ступенчатый скальный массив (задняя и центральная часть)
    const crag = {
      cx: -0.18,
      cy: -0.36,
      peakZ: 54.0 + t * 5.0
    };

    // Портал штольни и рельсы вперёд (+y)
    const portal = {
      x: -0.06,
      y: 0.16,
      railEndY: 0.94,
      h: 17.5 + t * 1.0
    };

    // Шахтный копёр с крытым навесом, вращающимся шкивом и бадьёй (справа-сзади)
    const headframe = {
      x: 0.66,
      y: -0.24,
      baseZ: 3.5,
      topZ: 54.0 + t * 5.5,
      wheelR: 6.6 + t * 0.5
    };

    // Каменная плавильная печь для золотых слитков (слева спереди)
    const smelter = {
      x0: -1.10, x1: -0.58,
      y0: 0.18, y1: 0.66,
      bodyH: 16.0 + t * 1.6,
      chimneyZ: 34.0 + t * 3.5
    };

    // Груда золотой руды и штабель золотых слитков (справа спереди)
    const hoard = {
      x: 0.60,
      y: 0.58
    };

    // Шахтёр с киркой у золотой россыпи
    const miner = {
      x: 0.30,
      y: 0.72
    };

    // Золотые жилы на уступах скалы
    const veins = [
      { x: -0.74, y: -0.18, z: 22 },
      { x: -0.36, y: -0.10, z: 34 },
      { x: 0.14, y: -0.14, z: 28 },
      { x: -0.54, y: 0.06, z: 12 },
      { x: 0.24, y: 0.04, z: 15 }
    ];

    // Шахтные фонари
    const lanterns = [
      { x: portal.x + 0.28, y: portal.y + 0.05, z: portal.h - 1.0 },
      { x: headframe.x - 0.16, y: headframe.y + 0.20, z: 18.0 }
    ];

    const palettes = [
      {
        rockMain: '#847868', rockLit: '#a19380', rockDark: '#5e5549', rockTop: '#b2a490',
        timber: '#694524', timberLight: '#8e6136', roof: '#8c4c2e',
        gold: '#ebb624', goldHi: '#fff39c', goldDeep: '#ba7f12',
        metal: '#4a4e54', accent: '#cc8c1e'
      },
      {
        rockMain: '#7a7064', rockLit: '#988c7d', rockDark: '#544c44', rockTop: '#aa9e8d',
        timber: '#5c3b1e', timberLight: '#825730', roof: '#9c3f2a',
        gold: '#f5c22c', goldHi: '#fff7b0', goldDeep: '#c48914',
        metal: '#434850', accent: '#de9f22'
      },
      {
        rockMain: '#70685f', rockLit: '#91867b', rockDark: '#4a443e', rockTop: '#a4998c',
        timber: '#503218', timberLight: '#7b512c', roof: '#3c5a7c',
        gold: '#ffd33a', goldHi: '#fffcc6', goldDeep: '#d49818',
        metal: '#3c434d', accent: '#f5c236'
      }
    ];

    return {
      tier: t,
      pal: palettes[t],
      crag: crag,
      portal: portal,
      headframe: headframe,
      smelter: smelter,
      hoard: hoard,
      miner: miner,
      veins: veins,
      lanterns: lanterns
    };
  }

  function smoothstep(u) {
    const c = Math.max(0, Math.min(1, u));
    return c * c * (3 - 2 * c);
  }

  function computeMineHoistAndCart(t) {
    const hoistSin = Math.sin(t * 1.15);
    const bucketDepth = 0.5 + 0.44 * hoistSin;
    const wheelAngle = -hoistSin * 3.8;

    const period = 8.4;
    const p = ((t % period) + period) % period;
    let cartProgress = 0;
    if (p < 2.6) {
      cartProgress = smoothstep(p / 2.6);
    } else if (p < 4.8) {
      cartProgress = 1.0;
    } else if (p < 7.2) {
      cartProgress = 1.0 - smoothstep((p - 4.8) / 2.4);
    } else {
      cartProgress = 0.0;
    }
    const cartWheelAngle = cartProgress * 9.0;

    const mph = ((t * 2.3) % 1 + 1) % 1;
    const strike = mph < 0.26 ? smoothstep(mph / 0.26) : 1.0 - smoothstep((mph - 0.26) / 0.74);
    const minerArmAngle = -1.05 + strike * 1.5;

    return {
      wheelAngle: wheelAngle,
      bucketDepth: bucketDepth,
      cartProgress: cartProgress,
      cartWheelAngle: cartWheelAngle,
      minerArmAngle: minerArmAngle,
      minerLean: strike * 1.3
    };
  }

  function computeGoldSparklesAndSmelter(t) {
    const veinPulse = 0.55 + Math.sin(t * 3.4) * 0.35;
    const sparkles = [];
    for (let i = 0; i < 5; i++) {
      const ph = (((t * 1.4 + i * 0.23) % 1) + 1) % 1;
      sparkles.push({
        size: Math.sin(ph * Math.PI) * 4.2,
        alpha: Math.sin(ph * Math.PI)
      });
    }
    const smoke = [];
    for (let i = 0; i < 4; i++) {
      const ph = (((t * 0.38 + i * 0.25) % 1) + 1) % 1;
      smoke.push({
        dx: ph * 9.5 + Math.sin(t * 2.1 + i * 1.6) * 2.0,
        dy: -ph * 22.0,
        r: 2.3 + ph * 4.8,
        alpha: Math.sin(ph * Math.PI) * 0.42
      });
    }
    return {
      veinPulse: veinPulse,
      sparkles: sparkles,
      smoke: smoke,
      furnaceGlow: 0.55 + Math.sin(t * 8.6) * 0.16,
      lanternSway: Math.sin(t * 2.3) * 0.85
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
  function drawMineGround(ctx, P) {
    poly(ctx, [
      P(-1.26, -1.08, 0), P(1.08, -1.06, 0), P(1.18, 0.36, 0),
      P(1.00, 1.08, 0), P(-1.08, 1.04, 0), P(-1.26, 0.24, 0)
    ], '#988463', 'rgba(54, 42, 26, 0.45)', 1.0);
    // Каменная отсыпка перед штольней
    poly(ctx, [
      P(-0.48, 0.16, 0.2), P(0.44, 0.16, 0.2), P(0.44, 1.00, 0.2), P(-0.48, 1.00, 0.2)
    ], '#85755c', 'rgba(56, 44, 28, 0.35)', 0.85);
    // Рассыпанные камни по периметру
    [[-0.95, 0.82], [0.92, 0.22], [-0.46, 0.84], [0.24, 0.92]].forEach((st) => {
      const p = P(st[0], st[1], 1.2);
      ctx.fillStyle = '#7e7468'; ctx.strokeStyle = INK; ctx.lineWidth = 0.75;
      ctx.beginPath(); ctx.ellipse(p[0], p[1], 3.2, 1.9, 0, 0, TAU); ctx.fill(); ctx.stroke();
    });
  }

  function drawCragAndPortal(ctx, P, L) {
    const pal = L.pal;
    const pz = L.crag.peakZ;

    // 1. Многоярусный ступенчатый горный массив (3 выразительных каменных уступа + вершина!)
    // Нижний широкий каменный уступ
    drawIsoBox(ctx, P, -1.12, 0.44, -0.98, 0.18, 0, 19.5, pal.rockTop, pal.rockDark, pal.rockMain, 1.15);
    // Средний смещённый скальный уступ
    drawIsoBox(ctx, P, -0.96, 0.30, -0.94, -0.02, 19.5, 35.0, pal.rockTop, pal.rockDark, pal.rockLit, 1.15);
    // Верхний скальный пик (гранёная вершина)
    const apex = P(-0.34, -0.52, pz);
    const lS = P(-0.88, -0.22, 35.0);
    const fS = P(-0.18, -0.06, 35.0);
    const rS = P(0.24, -0.54, 35.0);
    const bS = P(-0.52, -0.90, 35.0);
    poly(ctx, [lS, fS, apex], pal.rockLit, INK, 1.15);
    poly(ctx, [fS, rS, apex], pal.rockDark, INK, 1.15);
    poly(ctx, [bS, lS, apex], pal.rockTop, INK, 1.05);
    // Скошенный боковой контрфорс слева
    poly(ctx, [P(-1.18, 0.08, 0), P(-1.12, 0.18, 19.5), P(-0.96, -0.02, 35.0), P(-1.12, -0.56, 19.5)], pal.rockLit, INK, 1.05);

    // Трещины и слои породы на скале
    seg(ctx, P(-1.08, 0.18, 9.5), P(-0.38, 0.18, 11.0), 'rgba(36,24,16,0.45)', 1.0);
    seg(ctx, P(0.18, 0.18, 10.5), P(0.42, 0.18, 9.0), 'rgba(36,24,16,0.45)', 1.0);
    seg(ctx, P(-0.92, -0.02, 27.0), P(0.22, -0.02, 26.0), 'rgba(36,24,16,0.45)', 1.0);

    // Деревянные подпорки и мосток старателей на среднем уступе
    seg(ctx, P(-0.88, 0.02, 19.5), P(-0.88, 0.02, 25.0), pal.timber, 2.0);
    seg(ctx, P(-0.56, 0.02, 19.5), P(-0.56, 0.02, 25.0), pal.timber, 2.0);
    seg(ctx, P(-0.92, 0.02, 24.0), P(-0.52, 0.02, 24.0), pal.timberLight, 1.8);

    // 2. Яркие диагональные золотые жилы в скале
    for (let i = 0; i < L.veins.length; i++) {
      const v = L.veins[i];
      const c = P(v.x, v.y, v.z);
      ctx.strokeStyle = pal.goldDeep; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(c[0] - 6.0, c[1] + 2.2);
      ctx.lineTo(c[0] - 1.4, c[1] - 1.6);
      ctx.lineTo(c[0] + 2.8, c[1] + 0.6);
      ctx.lineTo(c[0] + 6.4, c[1] - 2.4);
      ctx.stroke();
      ctx.strokeStyle = pal.gold; ctx.lineWidth = 2.0;
      ctx.stroke();
      ctx.strokeStyle = pal.goldHi; ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(c[0] - 4.0, c[1] + 1.2);
      ctx.lineTo(c[0] - 1.2, c[1] - 1.4);
      ctx.lineTo(c[0] + 2.2, c[1] + 0.1);
      ctx.stroke();
    }

    // 3. Мощный бревенчатый портал штольни с навесом (+y)
    const pt = L.portal;
    const x0 = pt.x - 0.25, x1 = pt.x + 0.25;
    poly(ctx, [
      P(x0 + 0.03, pt.y + 0.01, 0), P(x1 - 0.03, pt.y + 0.01, 0),
      P(x1 - 0.03, pt.y + 0.01, pt.h - 1.2), P(x0 + 0.03, pt.y + 0.01, pt.h - 1.2)
    ], '#160f0a', INK, 1.05);
    poly(ctx, [
      P(x0 + 0.08, pt.y - 0.04, 0), P(x1 - 0.08, pt.y - 0.04, 0),
      P(x1 - 0.08, pt.y - 0.04, pt.h - 3.2), P(x0 + 0.08, pt.y - 0.04, pt.h - 3.2)
    ], '#2b1e14', null);
    seg(ctx, P(x0, pt.y + 0.03, 0), P(x0, pt.y + 0.03, pt.h), pal.timber, 4.0);
    seg(ctx, P(x1, pt.y + 0.03, 0), P(x1, pt.y + 0.03, pt.h), pal.timber, 4.0);
    seg(ctx, P(x0 - 0.07, pt.y + 0.04, pt.h + 0.6), P(x1 + 0.07, pt.y + 0.04, pt.h + 0.6), pal.timberLight, 4.6);
    seg(ctx, P(x0 - 0.07, pt.y + 0.04, pt.h + 0.6), P(x1 + 0.07, pt.y + 0.04, pt.h + 0.6), INK, 0.9);
    // Козырёк над входом в штольню
    poly(ctx, [
      P(x0 - 0.08, pt.y - 0.06, pt.h + 4.0), P(x1 + 0.08, pt.y - 0.06, pt.h + 4.0),
      P(x1 + 0.08, pt.y + 0.14, pt.h + 0.4), P(x0 - 0.08, pt.y + 0.14, pt.h + 0.4)
    ], pal.roof, INK, 1.05);
    // Золотой щиток над входом
    const em = P(pt.x, pt.y + 0.10, pt.h + 2.2);
    ctx.fillStyle = pal.gold; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
    ctx.beginPath(); ctx.arc(em[0], em[1], 3.8, 0, TAU); ctx.fill(); ctx.stroke();

    // 4. Шпалы и стальные рельсы
    for (let yy = pt.y + 0.06; yy <= pt.railEndY; yy += 0.11) {
      seg(ctx, P(pt.x - 0.16, yy, 0.3), P(pt.x + 0.16, yy, 0.3), '#5b3c1f', 1.8);
    }
    seg(ctx, P(pt.x - 0.10, pt.y + 0.02, 0.6), P(pt.x - 0.10, pt.railEndY + 0.04, 0.6), '#9da6b0', 1.5);
    seg(ctx, P(pt.x + 0.10, pt.y + 0.02, 0.6), P(pt.x + 0.10, pt.railEndY + 0.04, 0.6), '#9da6b0', 1.5);
  }

  function drawHeadframeBase(ctx, P, L) {
    const hf = L.headframe;
    const pal = L.pal;
    // Деревянный помост вокруг ствола шахты
    drawIsoBox(ctx, P, hf.x - 0.28, hf.x + 0.28, hf.y - 0.26, hf.y + 0.26, 0, hf.baseZ, '#9a6e3e', '#694524', '#82572e', 1.05);
    poly(ctx, [
      P(hf.x - 0.15, hf.y - 0.13, hf.baseZ + 0.2), P(hf.x + 0.15, hf.y - 0.13, hf.baseZ + 0.2),
      P(hf.x + 0.15, hf.y + 0.13, hf.baseZ + 0.2), P(hf.x - 0.15, hf.y + 0.13, hf.baseZ + 0.2)
    ], '#18110c', INK, 0.85);
    // Задние стойки копра
    const botB = [[hf.x - 0.24, hf.y - 0.22], [hf.x + 0.24, hf.y - 0.22]];
    const topB = [[hf.x - 0.09, hf.y - 0.08], [hf.x + 0.09, hf.y - 0.08]];
    for (let i = 0; i < 2; i++) {
      seg(ctx, P(botB[i][0], botB[i][1], hf.baseZ), P(topB[i][0], topB[i][1], hf.topZ), pal.timber, 2.6);
    }
    seg(ctx, P(hf.x - 0.18, hf.y - 0.16, 18), P(hf.x + 0.18, hf.y - 0.16, 18), pal.timber, 1.5);
    seg(ctx, P(hf.x - 0.14, hf.y - 0.12, 34), P(hf.x + 0.14, hf.y - 0.12, 34), pal.timber, 1.5);
  }

  function drawSmelterAndHoard(ctx, P, L) {
    const sm = L.smelter;
    const pal = L.pal;
    // 1. Каменная плавильная печь слева с кладкой и кровлей
    drawIsoBox(ctx, P, sm.x0, sm.x1, sm.y0, sm.y1, 0, sm.bodyH, '#8d8376', '#645c52', '#7e756a', 1.15);
    seg(ctx, P(sm.x0 + 0.02, sm.y1 + 0.01, sm.bodyH * 0.45), P(sm.x1 - 0.02, sm.y1 + 0.01, sm.bodyH * 0.45), 'rgba(36,24,16,0.4)', 0.9);
    const cx = (sm.x0 + sm.x1) * 0.5, cy = (sm.y0 + sm.y1) * 0.5;
    drawIsoBox(ctx, P, cx - 0.12, cx + 0.12, cy - 0.12, cy + 0.12, sm.bodyH, sm.chimneyZ, '#564e46', '#6b6258', '#83796d', 1.05);
    drawIsoBox(ctx, P, cx - 0.15, cx + 0.15, cy - 0.15, cy + 0.15, sm.chimneyZ - 2.2, sm.chimneyZ + 0.5, '#48413a', '#5f574e', '#756c62', 0.9);
    // Топка с расплавленным золотом
    poly(ctx, [
      P(sm.x1 + 0.01, cy - 0.14, 1.5), P(sm.x1 + 0.01, cy + 0.14, 1.5),
      P(sm.x1 + 0.01, cy + 0.14, 9.5), P(sm.x1 + 0.01, cy - 0.14, 9.5)
    ], '#22120a', INK, 0.95);
    poly(ctx, [
      P(sm.x1 + 0.015, cy - 0.09, 2.0), P(sm.x1 + 0.015, cy + 0.09, 2.0),
      P(sm.x1 + 0.015, cy + 0.08, 6.8), P(sm.x1 + 0.015, cy - 0.08, 6.8)
    ], '#ffad28', null);

    // 2. Богатая россыпь золотой руды и сияющая пирамида слитков справа
    const hd = L.hoard;
    const hc = P(hd.x, hd.y, 0.5);
    ctx.fillStyle = '#7c6d56'; ctx.strokeStyle = INK; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.ellipse(hc[0], hc[1] - 2.2, 15.5, 7.6, 0, 0, TAU); ctx.fill(); ctx.stroke();
    const nuggets = [[-8, -2], [-4, -6], [1, -5], [7, -1], [-1, -1], [4, -7], [-6, 1], [3, -2], [-2, -3]];
    for (let i = 0; i < nuggets.length; i++) {
      ctx.fillStyle = i % 2 === 0 ? pal.gold : pal.goldHi;
      ctx.strokeStyle = '#6e4908'; ctx.lineWidth = 0.65;
      ctx.beginPath(); ctx.arc(hc[0] + nuggets[i][0], hc[1] + nuggets[i][1], 2.7, 0, TAU); ctx.fill(); ctx.stroke();
    }
    const bx = hd.x + 0.25, by = hd.y + 0.18;
    drawIsoBox(ctx, P, bx - 0.16, bx + 0.16, by - 0.12, by + 0.12, 0, 1.6, '#8e6136', '#664320', '#7a5129', 0.85);
    drawIsoBox(ctx, P, bx - 0.12, bx + 0.02, by - 0.07, by + 0.07, 1.6, 4.6, pal.goldHi, pal.goldDeep, pal.gold, 0.8);
    drawIsoBox(ctx, P, bx + 0.02, bx + 0.14, by - 0.07, by + 0.07, 1.6, 4.6, pal.goldHi, pal.goldDeep, pal.gold, 0.8);
    drawIsoBox(ctx, P, bx - 0.06, bx + 0.08, by - 0.06, by + 0.06, 4.6, 7.4, pal.goldHi, pal.goldDeep, pal.gold, 0.8);
  }

  /* ======================== живые анимированные слои ======================== */
  function drawHeadframeAnim(ctx, P, L, bx, by, sc, mh) {
    const hf = L.headframe;
    const pal = L.pal;
    const Pp = function (x, y, z) { return P(bx + x * sc, by + y * sc, (z || 0) * sc); };

    const wheelC = Pp(hf.x, hf.y, hf.topZ + 2.0);
    const bucketZ = hf.baseZ + 3.0 + (1 - mh.bucketDepth) * (hf.topZ - hf.baseZ - 16.0);
    const bucketP = Pp(hf.x, hf.y + 0.04, bucketZ);
    seg(ctx, [wheelC[0], wheelC[1]], [bucketP[0], bucketP[1] - 3 * sc], '#2e2b28', Math.max(0.9, 1.3 * sc));
    ctx.save();
    ctx.translate(bucketP[0], bucketP[1]);
    ctx.scale(sc, sc);
    poly(ctx, [[-4.4, -4.0], [4.4, -4.0], [3.4, 3.6], [-3.4, 3.6]], '#7f532a', INK, 0.95);
    seg(ctx, [-3.8, 0], [3.8, 0], '#3e4146', 1.3);
    ctx.fillStyle = pal.gold;
    ctx.beginPath(); ctx.ellipse(0, -4.2, 4.0, 1.8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.goldHi;
    ctx.beginPath(); ctx.arc(-1.2, -4.6, 1.1, 0, TAU); ctx.arc(1.4, -4.0, 0.9, 0, TAU); ctx.fill();
    ctx.restore();

    // Передние стойки копра + диагональные раскосы + мини-крыша над шкивом
    const botF = [[hf.x - 0.24, hf.y + 0.22], [hf.x + 0.24, hf.y + 0.22]];
    const topF = [[hf.x - 0.09, hf.y + 0.08], [hf.x + 0.09, hf.y + 0.08]];
    for (let i = 0; i < 2; i++) {
      seg(ctx, Pp(botF[i][0], botF[i][1], hf.baseZ), Pp(topF[i][0], topF[i][1], hf.topZ), pal.timberLight, Math.max(1.6, 2.7 * sc));
    }
    seg(ctx, Pp(hf.x - 0.18, hf.y + 0.16, 18), Pp(hf.x + 0.18, hf.y + 0.16, 18), pal.timberLight, Math.max(1.0, 1.6 * sc));
    seg(ctx, Pp(hf.x - 0.14, hf.y + 0.12, 34), Pp(hf.x + 0.14, hf.y + 0.12, 34), pal.timberLight, Math.max(1.0, 1.6 * sc));
    seg(ctx, Pp(hf.x - 0.18, hf.y + 0.16, 18), Pp(hf.x + 0.14, hf.y + 0.12, 34), pal.timber, Math.max(0.85, 1.2 * sc));
    seg(ctx, Pp(hf.x - 0.12, hf.y + 0.09, hf.topZ), Pp(hf.x + 0.12, hf.y + 0.09, hf.topZ), pal.timber, Math.max(1.4, 2.4 * sc));

    // Вращающееся колесо шкива
    const wr = hf.wheelR * sc;
    ctx.save();
    ctx.translate(wheelC[0], wheelC[1]);
    ctx.strokeStyle = '#3f3834'; ctx.lineWidth = Math.max(1.4, 2.3 * sc);
    ctx.beginPath(); ctx.ellipse(0, 0, wr * 0.78, wr, 0, 0, TAU); ctx.stroke();
    for (let s = 0; s < 4; s++) {
      const a = mh.wheelAngle + s * Math.PI * 0.25;
      seg(ctx, [-Math.cos(a) * wr * 0.72, -Math.sin(a) * wr * 0.92], [Math.cos(a) * wr * 0.72, Math.sin(a) * wr * 0.92], '#9b7438', Math.max(0.75, 1.15 * sc));
    }
    ctx.fillStyle = pal.gold; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(0.65, 0.85 * sc);
    ctx.beginPath(); ctx.arc(0, 0, 2.0 * sc, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawCartAndMinerAnim(ctx, P, L, bx, by, sc, mh) {
    const pt = L.portal;
    const pal = L.pal;
    const cy = pt.y + 0.14 + mh.cartProgress * (pt.railEndY - pt.y - 0.20);
    const cp = P(bx + pt.x * sc, by + cy * sc, 2.0 * sc);
    ctx.save();
    ctx.translate(cp[0], cp[1]);
    ctx.scale(sc * 1.12, sc * 1.12);
    poly(ctx, [[-6.8, -1.6], [1.6, 2.6], [7.6, -0.6], [-0.8, -4.8]], '#4a4d54', INK, 0.95);
    poly(ctx, [[-6.8, -1.6], [1.6, 2.6], [2.6, -4.8], [-7.5, -9.0]], '#686d76', INK, 0.95);
    poly(ctx, [[1.6, 2.6], [7.6, -0.6], [8.6, -7.6], [2.6, -4.8]], '#494d54', INK, 0.95);
    ctx.fillStyle = pal.gold; ctx.strokeStyle = '#754e0b'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.ellipse(0.5, -6.8, 6.8, 3.6, -0.18, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = pal.goldHi;
    ctx.beginPath(); ctx.arc(-2.0, -7.8, 1.5, 0, TAU); ctx.arc(2.2, -7.2, 1.4, 0, TAU); ctx.arc(0.2, -5.8, 1.1, 0, TAU); ctx.fill();
    [[-3.6, 1.3], [3.6, 2.8]].forEach((wc) => {
      ctx.fillStyle = '#33363b'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(wc[0], wc[1], 2.7, 0, TAU); ctx.fill(); ctx.stroke();
      const a = mh.cartWheelAngle;
      seg(ctx, [wc[0] - Math.cos(a) * 2.0, wc[1] - Math.sin(a) * 2.0], [wc[0] + Math.cos(a) * 2.0, wc[1] + Math.sin(a) * 2.0], '#b4bbc4', 0.85);
    });
    ctx.restore();

    const mp = P(bx + L.miner.x * sc, by + L.miner.y * sc, 0);
    ctx.save();
    ctx.translate(mp[0], mp[1]);
    ctx.scale(sc, sc);
    ctx.fillStyle = 'rgba(22,14,8,0.24)';
    ctx.beginPath(); ctx.ellipse(0, 0.8, 4.2, 1.9, 0, 0, TAU); ctx.fill();
    seg(ctx, [-1.4, -4.6], [-1.7, 0.5], '#3d2a1b', 2.0);
    seg(ctx, [1.4, -4.6], [1.7, 0.5], '#3d2a1b', 2.0);
    const ln = mh.minerLean;
    poly(ctx, [[-2.6, -4.2], [2.6, -4.2], [2.3 + ln, -10.8], [-2.3 + ln, -10.8]], '#5e6b78', INK, 0.85);
    ctx.fillStyle = '#e7bd94'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(ln, -12.6, 2.3, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = pal.gold;
    ctx.beginPath(); ctx.arc(ln, -13.5, 2.4, Math.PI, TAU); ctx.fill(); ctx.stroke();
    ctx.save();
    ctx.translate(1.6 + ln, -9.6);
    ctx.rotate(mh.minerArmAngle);
    seg(ctx, [0, 0], [0, -5.4], '#6c4928', 1.6);
    ctx.strokeStyle = '#a8b2bc'; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.arc(0, -5.6, 4.0, -Math.PI * 0.85, -Math.PI * 0.15); ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  function drawSparklesAndSmelterAnim(ctx, P, L, bx, by, sc, fx, env) {
    const nightBoost = (env && env.night) ? 0.25 : 0;
    const pal = L.pal;
    const sparklePts = [
      P(bx + L.veins[1].x * sc, by + L.veins[1].y * sc, L.veins[1].z * sc),
      P(bx + L.veins[2].x * sc, by + L.veins[2].y * sc, L.veins[2].z * sc),
      P(bx + L.hoard.x * sc, by + L.hoard.y * sc, 5.4 * sc),
      P(bx + (L.hoard.x + 0.25) * sc, by + (L.hoard.y + 0.16) * sc, 7.8 * sc),
      P(bx + (L.hoard.x - 0.14) * sc, by + (L.hoard.y + 0.04) * sc, 3.8 * sc)
    ];
    for (let i = 0; i < sparklePts.length; i++) {
      const sp = fx.sparkles[i];
      if (sp.alpha < 0.08) continue;
      const q = sparklePts[i], sz = sp.size * sc;
      ctx.save();
      ctx.translate(q[0], q[1]);
      ctx.strokeStyle = 'rgba(255, 250, 180, ' + sp.alpha.toFixed(3) + ')';
      ctx.lineWidth = Math.max(0.85, 1.3 * sc);
      ctx.beginPath();
      ctx.moveTo(-sz, 0); ctx.lineTo(sz, 0);
      ctx.moveTo(0, -sz); ctx.lineTo(0, sz);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 235, ' + sp.alpha.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(0, 0, sz * 0.34, 0, TAU); ctx.fill();
      ctx.restore();
    }

    const sm = L.smelter;
    const fp = P(bx + (sm.x1 + 0.02) * sc, by + ((sm.y0 + sm.y1) * 0.5) * sc, 5.0 * sc);
    const fr = 13.5 * sc;
    const fg = ctx.createRadialGradient(fp[0], fp[1], 0, fp[0], fp[1], fr);
    fg.addColorStop(0, 'rgba(255, 180, 48, ' + Math.min(0.88, fx.furnaceGlow + nightBoost).toFixed(3) + ')');
    fg.addColorStop(1, 'rgba(255, 95, 15, 0)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(fp[0], fp[1], fr, 0, TAU); ctx.fill();

    const chP = P(bx + ((sm.x0 + sm.x1) * 0.5) * sc, by + ((sm.y0 + sm.y1) * 0.5) * sc, (sm.chimneyZ + 1.0) * sc);
    for (let i = 0; i < fx.smoke.length; i++) {
      const pf = fx.smoke[i];
      if (pf.alpha <= 0.02) continue;
      const sx = chP[0] + pf.dx * sc, sy = chP[1] + pf.dy * sc, sr = pf.r * sc;
      const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
      sg.addColorStop(0, 'rgba(228, 220, 208, ' + pf.alpha.toFixed(3) + ')');
      sg.addColorStop(1, 'rgba(180, 175, 165, 0)');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill();
    }

    for (let i = 0; i < L.lanterns.length; i++) {
      const ln = L.lanterns[i];
      const top = P(bx + ln.x * sc, by + ln.y * sc, ln.z * sc);
      const lx = top[0] + fx.lanternSway * (i === 0 ? 1 : -0.85) * sc;
      const ly = top[1] + 2.8 * sc;
      const gr = ctx.createRadialGradient(lx, ly, 0, lx, ly, 11 * sc);
      gr.addColorStop(0, 'rgba(255, 218, 95, ' + Math.min(0.85, 0.36 + nightBoost).toFixed(3) + ')');
      gr.addColorStop(1, 'rgba(255, 155, 30, 0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(lx, ly, 11 * sc, 0, TAU); ctx.fill();
      ctx.fillStyle = pal.goldHi; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(0.6, 0.85 * sc);
      ctx.beginPath(); ctx.roundRect(lx - 1.7 * sc, ly - 1.9 * sc, 3.4 * sc, 4.0 * sc, 0.7 * sc); ctx.fill(); ctx.stroke();
    }
  }

  function build(tier, mat, helpers) {
    const P = helpers.P;
    const custom = helpers.custom;
    const L = getGoldmineLayout(tier);
    const prims = [
      custom(-1.2, -1.2, 0, function (ctx) { drawMineGround(ctx, P, L); }),
      custom(-0.2, -0.5, 6, function (ctx) { drawCragAndPortal(ctx, P, L); }),
      custom(0.5, -0.2, 10, function (ctx) { drawHeadframeBase(ctx, P, L); }),
      custom(0.3, 0.6, 16, function (ctx) { drawSmelterAndHoard(ctx, P, L); })
    ];
    return { prims: prims, flags: [], smoke: [], goldmines: [L], actors: [] };
  }

  function drawAnim(ctx, L, bx, by, sc, t, P, env) {
    const phase = (bx || by) ? (((bx * 1.61 + by * 2.39) % 10) + 10) % 10 : 0;
    const tp = t + phase;
    const mh = computeMineHoistAndCart(tp);
    const fx = computeGoldSparklesAndSmelter(tp + 0.4);
    drawHeadframeAnim(ctx, P, L, bx, by, sc, mh);
    drawCartAndMinerAnim(ctx, P, L, bx, by, sc, mh);
    drawSparklesAndSmelterAnim(ctx, P, L, bx, by, sc, fx, env);
  }

  return {
    getGoldmineLayout: getGoldmineLayout,
    computeMineHoistAndCart: computeMineHoistAndCart,
    computeGoldSparklesAndSmelter: computeGoldSparklesAndSmelter,
    build: build,
    drawAnim: drawAnim
  };
});
