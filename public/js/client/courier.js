/*
 * Королевства — детализированная и анимированная «Курьерская станция».
 * Почтово-гонцевая станция с каменным цоколем, фахверковым/каменным домом связи,
 * высокой голубятней-башней с живыми почтовыми голубями, вращающимся флюгером,
 * конной коновязью с живым курьерским скакуном, клерком с депешами,
 * тёплым фонарём, качающейся вывеской с конвертом и дымом из печной трубы.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CourierArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#23160d';

  function getCourierLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));
    const plinthH = 6.5 + t * 1.2;
    const wallH = 16.5 + t * 2.4;
    const roofH = 14.5 + t * 2.0;

    // Главный почтовый павильон (вдоль оси Y)
    const hall = {
      x0: -0.78, x1: 0.16,
      y0: -0.68, y1: 0.36,
      plinthH: plinthH,
      wallH: wallH,
      eaveZ: plinthH + wallH,
      roofH: roofH,
      ridgeZ: plinthH + wallH + roofH
    };

    // Высокая башня-голубятня в заднем правом углу
    const loft = {
      x: 0.50,
      y: -0.46,
      postH: 24 + t * 4,
      boxH: 13 + t * 1.8,
      roofH: 12 + t * 1.6
    };
    loft.boxZ = plinthH + loft.postH;
    loft.roofZ = loft.boxZ + loft.boxH;
    loft.topZ = loft.roofZ + loft.roofH;

    // Дымоход почтовой печки
    const chimney = {
      x: -0.58,
      y: -0.52,
      baseZ: hall.eaveZ + 2,
      topZ: hall.ridgeZ + 8
    };

    // Вывеска с конвертом на кронштейне
    const sign = {
      x: -0.48,
      y: hall.y1 + 0.08,
      z: plinthH + 11.5
    };

    // Дворовый фонарь у входа
    const lantern = {
      x: 0.06,
      y: hall.y1 + 0.10,
      z: plinthH + 9.5
    };

    // Коновязь и курьерский скакун
    const horse = {
      x: 0.56,
      y: 0.44
    };

    // Почтовый клерк у стойки депеш
    const clerk = {
      x: -0.14,
      y: 0.58
    };

    const palettes = [
      {
        stone: '#938b7d', stoneLit: '#aba395', stoneDark: '#70695d',
        wall: '#e3d5b7', wallLit: '#f2e6cc', wallDark: '#baa888',
        roof: '#9d5a2e', roofLit: '#b96e3d', roofDark: '#713c1a',
        loftWall: '#d9c49d', trim: '#5a3a1e', accent: '#b83c2a', gold: '#dfb242'
      },
      {
        stone: '#9e978a', stoneLit: '#b8b1a4', stoneDark: '#787266',
        wall: '#ece2cd', wallLit: '#f8f0df', wallDark: '#c4b89e',
        roof: '#a6382b', roofLit: '#c34b3c', roofDark: '#76231a',
        loftWall: '#e7dac0', trim: '#5c3c22', accent: '#c93a2b', gold: '#ebc04a'
      },
      {
        stone: '#b6b0a2', stoneLit: '#cfc9bc', stoneDark: '#8b8579',
        wall: '#f5efe1', wallLit: '#fffaf0', wallDark: '#cfc6b3',
        roof: '#2c5985', roofLit: '#4275a8', roofDark: '#1c3c5c',
        loftWall: '#f1e7d2', trim: '#d7a83c', accent: '#c9332a', gold: '#f6cf5d'
      }
    ];

    return {
      tier: t,
      pal: palettes[t],
      hall: hall,
      loft: loft,
      chimney: chimney,
      sign: sign,
      lantern: lantern,
      horse: horse,
      clerk: clerk
    };
  }

  /* ---------------------- Чистые функции анимации ---------------------- */
  function computePigeonsState(t, tier) {
    const count = 2 + Math.max(0, Math.min(2, tier || 0));
    const birds = [];
    for (let i = 0; i < count; i++) {
      const ph = t * (1.35 + i * 0.22) + i * 2.1;
      const orbitR = 0.28 + (i % 2) * 0.14;
      birds.push({
        dx: Math.cos(ph) * orbitR,
        dy: Math.sin(ph) * orbitR * 0.85,
        dz: 6 + i * 3.5 + Math.sin(t * 2.2 + i * 1.7) * 3.2,
        wing: Math.sin(t * (13 + i * 1.5) + i * 1.9),
        facing: -Math.sin(ph) >= 0 ? 1 : -1
      });
    }
    return birds;
  }

  function computeCourierHorseState(t) {
    return {
      headNod: Math.sin(t * 1.9) * 1.6,
      tailSwish: Math.sin(t * 3.6 + 0.8) * 3.2,
      earTwitch: Math.sin(t * 5.2) > 0.7 ? 1 : 0,
      hoofLift: Math.max(0, Math.sin(t * 1.4 - 0.5)) * 1.4
    };
  }

  function computeDispatchClerkState(t) {
    const wave = Math.sin(t * 2.5);
    return {
      armLift: wave * 2.8,
      bodyBob: Math.abs(Math.sin(t * 2.5)) * 0.9,
      scrollTilt: Math.sin(t * 3.2 + 0.6) * 0.22
    };
  }

  function computeWeathervaneState(t) {
    return {
      angle: Math.sin(t * 0.85) * 0.45 + Math.sin(t * 2.1) * 0.15,
      pennantWave: Math.sin(t * 5.2) * 2.6
    };
  }

  function computeSignAndLanternState(t) {
    return {
      signSway: Math.sin(t * 2.3 + 0.4) * 0.11,
      lanternGlow: 0.76 + Math.sin(t * 7.8) * 0.16 + Math.sin(t * 13.4) * 0.08,
      lanternSway: Math.sin(t * 2.9) * 1.1
    };
  }

  function computeChimneyWisps(t) {
    const out = [];
    for (let i = 0; i < 4; i++) {
      const k = ((t * 0.34 + i * 0.25) % 1 + 1) % 1;
      out.push({
        dx: Math.sin(t * 1.4 + i * 2.1) * 3.5 + k * 7.5,
        dy: -k * 24,
        r: 2.2 + k * 5.0,
        alpha: Math.sin(k * Math.PI) * 0.36
      });
    }
    return out;
  }

  /* ---------------------- Вспомогательные примитивы ---------------------- */
  function poly(ctx, P, pts, fill, stroke, lw) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const s = P(pts[i][0], pts[i][1], pts[i][2]);
      if (i === 0) ctx.moveTo(s[0], s[1]);
      else ctx.lineTo(s[0], s[1]);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 0.8; ctx.stroke(); }
  }

  function isoBox(ctx, P, x0, y0, z0, x1, y1, z1, topC, leftC, rightC, stroke) {
    const st = stroke || INK;
    poly(ctx, P, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], topC, st, 0.75);
    poly(ctx, P, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], leftC, st, 0.8);
    poly(ctx, P, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], rightC, st, 0.8);
  }

  function drawRoofTileRows(ctx, P, r0, r1, e1, e0, rows, colDark) {
    ctx.strokeStyle = colDark;
    ctx.lineWidth = 0.65;
    for (let i = 1; i < rows; i++) {
      const k = i / rows;
      const a = [r0[0] + (e0[0] - r0[0]) * k, r0[1] + (e0[1] - r0[1]) * k, r0[2] + (e0[2] - r0[2]) * k];
      const b = [r1[0] + (e1[0] - r1[0]) * k, r1[1] + (e1[1] - r1[1]) * k, r1[2] + (e1[2] - r1[2]) * k];
      const pa = P(a[0], a[1], a[2]), pb = P(b[0], b[1], b[2]);
      ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
    }
  }

  /* ---------------------- Статичный рендер спрайта ---------------------- */
  function build(tier, mats, api) {
    const L = getCourierLayout(tier);
    const P = api.P;
    const custom = api.custom;
    const pal = L.pal;
    const h = L.hall;
    const lf = L.loft;
    const prims = [];

    // 1. Двор-мостовая и каменный цоколь
    prims.push({
      d: -50, z: -2,
      draw: function (ctx) {
        poly(ctx, P, [[-0.96, -0.82, 0], [0.88, -0.82, 0], [0.88, 0.82, 0], [-0.96, 0.82, 0]], 'rgba(130,118,96,0.52)', 'rgba(65,54,40,0.45)', 0.9);
        isoBox(ctx, P, h.x0 - 0.08, h.y0 - 0.08, 0, h.x1 + 0.08, h.y1 + 0.08, h.plinthH, pal.stoneLit, pal.stone, pal.stoneDark);
        // Ступени к почтовому входу
        for (let i = 0; i < 3; i++) {
          const sy = h.y1 + 0.08 + i * 0.09;
          isoBox(ctx, P, -0.44, sy, 0, -0.08, sy + 0.09, Math.max(1.2, h.plinthH - i * 1.9), pal.stoneLit, pal.stone, pal.stoneDark);
        }
      }
    });

    // 2. Главный корпус почтовой станции
    prims.push(custom((h.x0 + h.x1) * 0.5, (h.y0 + h.y1) * 0.5, h.plinthH, function (ctx) {
      isoBox(ctx, P, h.x0, h.y0, h.plinthH, h.x1, h.y1, h.eaveZ, pal.wallLit, pal.wall, pal.wallDark);

      // Фахверк / каменный декор
      ctx.strokeStyle = pal.trim;
      ctx.lineWidth = L.tier === 2 ? 1.5 : 1.7;
      const lines = [
        [[h.x0, h.y1, h.plinthH + 0.6], [h.x1, h.y1, h.plinthH + 0.6]],
        [[h.x0, h.y1, h.eaveZ - 0.7], [h.x1, h.y1, h.eaveZ - 0.7]],
        [[h.x1, h.y0, h.plinthH + 0.6], [h.x1, h.y1, h.plinthH + 0.6]],
        [[h.x1, h.y0, h.eaveZ - 0.7], [h.x1, h.y1, h.eaveZ - 0.7]],
        [[h.x0 + 0.03, h.y1, h.plinthH], [h.x0 + 0.03, h.y1, h.eaveZ]],
        [[h.x1 - 0.03, h.y1, h.plinthH], [h.x1 - 0.03, h.y1, h.eaveZ]],
        [[h.x1, h.y0 + 0.03, h.plinthH], [h.x1, h.y0 + 0.03, h.eaveZ]]
      ];
      if (L.tier === 0) {
        lines.push([[h.x0 + 0.03, h.y1, h.plinthH + 1], [h.x0 + 0.24, h.y1, h.eaveZ - 1]]);
        lines.push([[h.x1, h.y0 + 0.05, h.plinthH + 1], [h.x1, h.y0 + 0.34, h.eaveZ - 1]]);
      }
      for (let i = 0; i < lines.length; i++) {
        const a = P(lines[i][0][0], lines[i][0][1], lines[i][0][2]);
        const b = P(lines[i][1][0], lines[i][1][1], lines[i][1][2]);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }

      // Арочная входная дверь на лицевой стене (+y)
      const dx0 = -0.38, dx1 = -0.14;
      poly(ctx, P, [[dx0 - 0.03, h.y1 + 0.005, h.plinthH], [dx1 + 0.03, h.y1 + 0.005, h.plinthH], [dx1 + 0.03, h.y1 + 0.005, h.plinthH + 12.2], [dx0 - 0.03, h.y1 + 0.005, h.plinthH + 12.2]], pal.stoneLit, INK, 0.7);
      poly(ctx, P, [[dx0, h.y1 + 0.01, h.plinthH], [dx1, h.y1 + 0.01, h.plinthH], [dx1, h.y1 + 0.01, h.plinthH + 11.2], [dx0, h.y1 + 0.01, h.plinthH + 11.2]], '#673d1e', INK, 0.7);
      // Тёплое окошко выдачи писем на +y и боковые окна на +x
      const winY = function (wx0, wx1, wz0, wz1) {
        poly(ctx, P, [[wx0, h.y1 + 0.01, wz0], [wx1, h.y1 + 0.01, wz0], [wx1, h.y1 + 0.01, wz1], [wx0, h.y1 + 0.01, wz1]], '#ffd27a', '#4a2d17', 0.85);
        const mx = (wx0 + wx1) * 0.5, mz = (wz0 + wz1) * 0.5;
        const p1 = P(mx, h.y1 + 0.012, wz0), p2 = P(mx, h.y1 + 0.012, wz1);
        const p3 = P(wx0, h.y1 + 0.012, mz), p4 = P(wx1, h.y1 + 0.012, mz);
        ctx.strokeStyle = '#4a2d17'; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.moveTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]); ctx.stroke();
      };
      winY(-0.68, -0.48, h.plinthH + 5.0, h.plinthH + 12.5);
      // Боковые окна на +x (выдача почты с прилавком)
      [-0.42, 0.04].forEach(function (wy) {
        poly(ctx, P, [[h.x1 + 0.01, wy - 0.12, h.plinthH + 5.2], [h.x1 + 0.01, wy + 0.12, h.plinthH + 5.2], [h.x1 + 0.01, wy + 0.12, h.plinthH + 12.5], [h.x1 + 0.01, wy - 0.12, h.plinthH + 12.5]], '#ffca6b', '#4a2d17', 0.85);
      });
      // Маленький почтовый козырёк над окошком выдачи (+x)
      poly(ctx, P, [[h.x1, -0.22, h.plinthH + 13.8], [h.x1, 0.24, h.plinthH + 13.8], [h.x1 + 0.24, 0.24, h.plinthH + 11.2], [h.x1 + 0.24, -0.22, h.plinthH + 11.2]], pal.accent, INK, 0.75);

      // Двускатная кровля (конёк вдоль Y)
      const mx = (h.x0 + h.x1) * 0.5;
      const ov = 0.09;
      const rBack = [mx, h.y0 - ov, h.ridgeZ];
      const rFront = [mx, h.y1 + ov, h.ridgeZ];
      // Правый (+x) скат
      poly(ctx, P, [rBack, rFront, [h.x1 + ov, h.y1 + ov, h.eaveZ - 1.2], [h.x1 + ov, h.y0 - ov, h.eaveZ - 1.2]], pal.roof, INK, 0.9);
      drawRoofTileRows(ctx, P, rBack, rFront, [h.x1 + ov, h.y1 + ov, h.eaveZ - 1.2], [h.x1 + ov, h.y0 - ov, h.eaveZ - 1.2], 6, 'rgba(30,15,8,0.28)');
      // Левый (-x) скат
      poly(ctx, P, [rFront, rBack, [h.x0 - ov, h.y0 - ov, h.eaveZ - 1.2], [h.x0 - ov, h.y1 + ov, h.eaveZ - 1.2]], pal.roofLit, INK, 0.85);
      // Фронтон (+y) с круглым слуховым окошком
      poly(ctx, P, [[h.x0, h.y1 + 0.01, h.eaveZ], [h.x1, h.y1 + 0.01, h.eaveZ], [mx, h.y1 + 0.01, h.ridgeZ - 0.8]], pal.wall, INK, 0.8);
      const gw = P(mx, h.y1 + 0.015, h.eaveZ + h.roofH * 0.42);
      ctx.fillStyle = '#33281d'; ctx.strokeStyle = pal.gold; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.arc(gw[0], gw[1], 3.4, 0, TAU); ctx.fill(); ctx.stroke();
      // Позолоченный конёк
      const ra = P(rBack[0], rBack[1], rBack[2]), rb = P(rFront[0], rFront[1], rFront[2]);
      ctx.strokeStyle = pal.gold; ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.moveTo(ra[0], ra[1]); ctx.lineTo(rb[0], rb[1]); ctx.stroke();
    }));

    // 3. Печная труба на крыше
    prims.push(custom(L.chimney.x, L.chimney.y, L.chimney.baseZ, function (ctx) {
      isoBox(ctx, P, L.chimney.x - 0.09, L.chimney.y - 0.09, L.chimney.baseZ, L.chimney.x + 0.09, L.chimney.y + 0.09, L.chimney.topZ, '#332820', '#8d8073', '#6b6055');
    }));

    // 4. Высокая башня-голубятня с лётками для почтовых голубей
    prims.push(custom(lf.x, lf.y, 0, function (ctx) {
      // Каменная тумба и 4 резные стойки с раскосами
      isoBox(ctx, P, lf.x - 0.24, lf.y - 0.24, 0, lf.x + 0.24, lf.y + 0.24, h.plinthH, pal.stoneLit, pal.stone, pal.stoneDark);
      ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 2.1;
      [[-0.14, -0.14], [0.14, -0.14], [0.14, 0.14], [-0.14, 0.14]].forEach(function (c) {
        const a = P(lf.x + c[0], lf.y + c[1], h.plinthH);
        const b = P(lf.x + c[0] * 0.82, lf.y + c[1] * 0.82, lf.boxZ);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      });
      // Перекладины и укосины
      ctx.lineWidth = 1.2;
      const brA = P(lf.x - 0.14, lf.y + 0.14, h.plinthH + lf.postH * 0.45);
      const brB = P(lf.x + 0.14, lf.y + 0.14, h.plinthH + lf.postH * 0.82);
      const brC = P(lf.x + 0.14, lf.y - 0.14, h.plinthH + lf.postH * 0.45);
      ctx.beginPath(); ctx.moveTo(brA[0], brA[1]); ctx.lineTo(brB[0], brB[1]); ctx.lineTo(brC[0], brC[1]); ctx.stroke();

      // Домик-голубятня наверху с балкончиком-присадой
      isoBox(ctx, P, lf.x - 0.25, lf.y - 0.25, lf.boxZ - 1.5, lf.x + 0.25, lf.y + 0.25, lf.boxZ, pal.trim, '#6a4626', '#4a2f18');
      isoBox(ctx, P, lf.x - 0.21, lf.y - 0.21, lf.boxZ, lf.x + 0.21, lf.y + 0.21, lf.roofZ, pal.loftWall, pal.loftWall, pal.wallDark);

      // Арочные летки (отверстия для голубей) на обеих видимых гранях
      [-0.09, 0.09].forEach(function (off) {
        [lf.boxZ + 3.5, lf.boxZ + 8.5].forEach(function (lz) {
          const py = P(lf.x + off, lf.y + 0.215, lz);
          ctx.fillStyle = '#23160d';
          ctx.beginPath(); ctx.arc(py[0], py[1], 1.7, Math.PI, 0); ctx.lineTo(py[0] + 1.7, py[1] + 2.2); ctx.lineTo(py[0] - 1.7, py[1] + 2.2); ctx.closePath(); ctx.fill();
          const px = P(lf.x + 0.215, lf.y + off, lz);
          ctx.beginPath(); ctx.arc(px[0], px[1], 1.7, Math.PI, 0); ctx.lineTo(px[0] + 1.7, px[1] + 2.2); ctx.lineTo(px[0] - 1.7, px[1] + 2.2); ctx.closePath(); ctx.fill();
        });
      });

      // Шатровая крыша голубятни
      const ap = [lf.x, lf.y, lf.topZ];
      const r = 0.28;
      poly(ctx, P, [[lf.x - r, lf.y + r, lf.roofZ - 0.6], [lf.x + r, lf.y + r, lf.roofZ - 0.6], ap], pal.roofLit, INK, 0.8);
      poly(ctx, P, [[lf.x + r, lf.y - r, lf.roofZ - 0.6], [lf.x + r, lf.y + r, lf.roofZ - 0.6], ap], pal.roof, INK, 0.8);
      // Сидящий голубь на присаде
      const per = P(lf.x - 0.08, lf.y + 0.24, lf.boxZ + 0.5);
      ctx.fillStyle = '#f8f6f0'; ctx.strokeStyle = INK; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.ellipse(per[0], per[1] - 1.5, 2.3, 1.5, 0, 0, TAU); ctx.fill(); ctx.stroke();
    }));

    // 5. Дворовый реквизит: почтовые сундуки, стопка свитков, коновязь
    prims.push(custom(0.32, 0.54, 0, function (ctx) {
      // Коновязь (деревянная перекладина)
      ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 1.8;
      const p1 = P(0.36, 0.22, 0), p2 = P(0.36, 0.22, 10), p3 = P(0.74, 0.22, 0), p4 = P(0.74, 0.22, 10);
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.moveTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]); ctx.moveTo(p2[0], p2[1] + 1); ctx.lineTo(p4[0], p4[1] + 1); ctx.stroke();
      // Сундук с почтовыми сумками у входа
      isoBox(ctx, P, -0.78, 0.44, 0, -0.52, 0.66, 7.5, '#a8743c', '#8a5a2b', '#66401d');
      // Бочка со свитками и красными печатями
      const bp = P(-0.42, 0.66, 0);
      ctx.fillStyle = '#7e522b'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.ellipse(bp[0], bp[1] - 4, 4.2, 5.2, 0, 0, TAU); ctx.fill(); ctx.stroke();
      // Торчащие пергаментные свитки с сургучной печатью
      [-2, 0, 2].forEach(function (ox) {
        ctx.fillStyle = '#f5e7c4'; ctx.fillRect(bp[0] + ox - 1, bp[1] - 11.5, 2.1, 5.5);
        ctx.fillStyle = '#c43127'; ctx.fillRect(bp[0] + ox - 0.6, bp[1] - 9.2, 1.3, 1.3);
      });
    }));

    return {
      prims: prims,
      flags: [],
      smoke: [],
      couriers: [{ tier: L.tier, layout: L, civ: mats ? mats.civ : '#b8322a' }],
      actors: []
    };
  }

  /* ---------------------- Живые анимации поверх спрайта ---------------------- */
  function drawAnim(ctx, item, bx, by, sc, t, P) {
    const L = item.layout;
    const pal = L.pal;
    const lp = function (x, y, z) { return P(bx + x * sc, by + y * sc, z * sc); };

    // 1. Вращающийся флюгер и флажок на вершине голубятни
    const vane = computeWeathervaneState(t);
    const vTop = lp(L.loft.x, L.loft.y, L.loft.topZ + 12);
    const vBase = lp(L.loft.x, L.loft.y, L.loft.topZ);
    ctx.strokeStyle = '#3a2414'; ctx.lineWidth = 1.4 * sc;
    ctx.beginPath(); ctx.moveTo(vBase[0], vBase[1]); ctx.lineTo(vTop[0], vTop[1]); ctx.stroke();
    // Флюгер-стрелка
    const vx = Math.cos(vane.angle) * 7.5 * sc;
    ctx.strokeStyle = pal.gold; ctx.lineWidth = 1.3 * sc;
    ctx.beginPath(); ctx.moveTo(vTop[0] - vx, vTop[1] + 2 * sc); ctx.lineTo(vTop[0] + vx, vTop[1] + 2 * sc); ctx.stroke();
    // Развевающийся почтовый вымпел
    ctx.fillStyle = item.civ || pal.accent;
    ctx.strokeStyle = pal.gold; ctx.lineWidth = 0.7 * sc;
    ctx.beginPath();
    ctx.moveTo(vTop[0], vTop[1]);
    ctx.quadraticCurveTo(vTop[0] + 6 * sc, vTop[1] + vane.pennantWave * 0.5 * sc, vTop[0] + 13 * sc, vTop[1] + 2.2 * sc + vane.pennantWave * sc);
    ctx.lineTo(vTop[0] + 10 * sc, vTop[1] + 4.5 * sc + vane.pennantWave * 0.7 * sc);
    ctx.lineTo(vTop[0], vTop[1] + 5.5 * sc);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // 2. Почтовые голуби, кружащие вокруг голубятни
    const birds = computePigeonsState(t, L.tier);
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      const bp = lp(L.loft.x + b.dx, L.loft.y + b.dy, L.loft.roofZ + b.dz);
      const ws = (3.4 + b.wing * 2.8) * sc;
      const wy = -b.wing * 2.6 * sc;
      ctx.save();
      ctx.translate(bp[0], bp[1]);
      ctx.fillStyle = '#fcfaf4';
      ctx.strokeStyle = '#4a3d33';
      ctx.lineWidth = 0.7 * sc;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-ws * 0.5, wy - 1.5 * sc, -ws, wy);
      ctx.quadraticCurveTo(-ws * 0.4, 1.2 * sc, 0, 1.1 * sc);
      ctx.quadraticCurveTo(ws * 0.4, 1.2 * sc, ws, wy);
      ctx.quadraticCurveTo(ws * 0.5, wy - 1.5 * sc, 0, 0);
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // 3. Качающаяся вывеска с конвертом и сургучной печатью
    const sl = computeSignAndLanternState(t);
    const sa = lp(L.sign.x, L.sign.y - 0.08, L.sign.z);
    const sb = lp(L.sign.x, L.sign.y + 0.14, L.sign.z);
    ctx.strokeStyle = '#2d1e12'; ctx.lineWidth = 1.3 * sc;
    ctx.beginPath(); ctx.moveTo(sa[0], sa[1]); ctx.lineTo(sb[0], sb[1]); ctx.stroke();
    ctx.save();
    ctx.translate(sb[0], sb[1]);
    ctx.rotate(sl.signSway);
    const sw = 13 * sc, sh = 10 * sc;
    ctx.fillStyle = '#734822'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8 * sc;
    ctx.fillRect(-sw / 2, 2 * sc, sw, sh); ctx.strokeRect(-sw / 2, 2 * sc, sw, sh);
    ctx.fillStyle = '#f6e7c1';
    ctx.fillRect(-sw / 2 + 1.4 * sc, 3.4 * sc, sw - 2.8 * sc, sh - 2.8 * sc);
    // Конверт + красная печать
    ctx.strokeStyle = '#6b4220'; ctx.lineWidth = 0.8 * sc;
    ctx.beginPath();
    ctx.moveTo(-sw / 2 + 1.8 * sc, 3.8 * sc);
    ctx.lineTo(0, 7.6 * sc);
    ctx.lineTo(sw / 2 - 1.8 * sc, 3.8 * sc);
    ctx.stroke();
    ctx.fillStyle = '#c83226';
    ctx.beginPath(); ctx.arc(0, 7.6 * sc, 1.6 * sc, 0, TAU); ctx.fill();
    ctx.restore();

    // 4. Мерцающий фонарь у крыльца
    const lp0 = lp(L.lantern.x, L.lantern.y, L.lantern.z);
    const lx = lp0[0] + sl.lanternSway * sc, ly = lp0[1] + 2.5 * sc;
    const gr = ctx.createRadialGradient(lx, ly, 0, lx, ly, 12 * sc);
    gr.addColorStop(0, 'rgba(255,215,115,' + (0.45 * sl.lanternGlow).toFixed(3) + ')');
    gr.addColorStop(1, 'rgba(255,165,45,0)');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(lx, ly, 12 * sc, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffdf85'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7 * sc;
    ctx.fillRect(lx - 1.8 * sc, ly - 2.4 * sc, 3.6 * sc, 4.8 * sc);
    ctx.strokeRect(lx - 1.8 * sc, ly - 2.4 * sc, 3.6 * sc, 4.8 * sc);

    // 5. Живой курьерский скакун у коновязи (кивает головой, машет хвостом)
    const hs = computeCourierHorseState(t);
    const hp = lp(L.horse.x, L.horse.y, 0);
    ctx.save();
    ctx.translate(hp[0], hp[1]);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(0, 0, 9.5 * sc, 3.2 * sc, 0, 0, TAU); ctx.fill();
    // Ноги
    ctx.strokeStyle = '#4a2c16'; ctx.lineWidth = 1.6 * sc;
    ctx.beginPath();
    ctx.moveTo(-4.5 * sc, -6 * sc); ctx.lineTo(-4.8 * sc, 0);
    ctx.moveTo(-2.2 * sc, -6 * sc); ctx.lineTo(-2.2 * sc, 0);
    ctx.moveTo(3.2 * sc, -6 * sc); ctx.lineTo(3.5 * sc, -hs.hoofLift * sc);
    ctx.moveTo(5.2 * sc, -6 * sc); ctx.lineTo(5.2 * sc, 0);
    ctx.stroke();
    // Хвост
    ctx.strokeStyle = '#2a180c'; ctx.lineWidth = 2.0 * sc;
    ctx.beginPath();
    ctx.moveTo(-7.2 * sc, -9 * sc);
    ctx.quadraticCurveTo((-10.5 + hs.tailSwish * 0.4) * sc, -5.5 * sc, (-9.2 + hs.tailSwish * 0.6) * sc, -2.5 * sc);
    ctx.stroke();
    // Корпус + почтовое седло
    ctx.fillStyle = '#8b5228'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7 * sc;
    ctx.beginPath(); ctx.ellipse(0, -8.5 * sc, 8 * sc, 4.2 * sc, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-3 * sc, -12.2 * sc, 6.2 * sc, 4.2 * sc);
    ctx.fillStyle = '#d4a63a';
    ctx.fillRect(-2.6 * sc, -9.2 * sc, 2.2 * sc, 2.6 * sc);
    // Шея и голова (кивают)
    const hy = (-15.2 + hs.headNod) * sc;
    ctx.fillStyle = '#8b5228';
    ctx.beginPath();
    ctx.moveTo(4.5 * sc, -10 * sc); ctx.lineTo(8.5 * sc, hy); ctx.lineTo(11.6 * sc, hy + 1.8 * sc); ctx.lineTo(7.8 * sc, -7.2 * sc);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();

    // 6. Почтовый клерк, проверяющий запечатанный свиток
    const cl = computeDispatchClerkState(t);
    const cp = lp(L.clerk.x, L.clerk.y, 0);
    ctx.save();
    ctx.translate(cp[0], cp[1] - cl.bodyBob * sc);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(0, cl.bodyBob * sc, 4.4 * sc, 1.7 * sc, 0, 0, TAU); ctx.fill();
    // Туника гонца
    ctx.fillStyle = item.civ || pal.accent;
    ctx.strokeStyle = INK; ctx.lineWidth = 0.7 * sc;
    ctx.beginPath(); ctx.moveTo(-3 * sc, -11.5 * sc); ctx.lineTo(3 * sc, -11.5 * sc); ctx.lineTo(3.8 * sc, -3.5 * sc); ctx.lineTo(-3.8 * sc, -3.5 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Ноги
    ctx.strokeStyle = '#3d2817'; ctx.lineWidth = 1.6 * sc;
    ctx.beginPath(); ctx.moveTo(-1.4 * sc, -3.5 * sc); ctx.lineTo(-1.4 * sc, 0); ctx.moveTo(1.4 * sc, -3.5 * sc); ctx.lineTo(1.4 * sc, 0); ctx.stroke();
    // Голова и берет курьера
    ctx.fillStyle = '#f0c59b'; ctx.beginPath(); ctx.arc(0, -14.2 * sc, 2.5 * sc, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5a3a1e'; ctx.beginPath(); ctx.ellipse(0, -16.2 * sc, 3.2 * sc, 1.3 * sc, 0, 0, TAU); ctx.fill();
    // Рука со свитком депеши
    const ax = 4.2 * sc, ay = (-9.2 - cl.armLift * 0.5) * sc;
    ctx.strokeStyle = item.civ || pal.accent; ctx.lineWidth = 1.5 * sc;
    ctx.beginPath(); ctx.moveTo(2.4 * sc, -10.5 * sc); ctx.lineTo(ax, ay); ctx.stroke();
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(cl.scrollTilt);
    ctx.fillStyle = '#f8ebc7'; ctx.fillRect(-1.2 * sc, -3.5 * sc, 2.4 * sc, 6.2 * sc);
    ctx.fillStyle = '#c83226'; ctx.fillRect(-0.8 * sc, -0.8 * sc, 1.6 * sc, 1.6 * sc);
    ctx.restore();
    ctx.restore();

    // 7. Дым из печной трубы
    const wisps = computeChimneyWisps(t);
    const chTop = lp(L.chimney.x, L.chimney.y, L.chimney.topZ + 1);
    for (let i = 0; i < wisps.length; i++) {
      const w = wisps[i];
      ctx.fillStyle = 'rgba(235,232,225,' + w.alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(chTop[0] + w.dx * sc, chTop[1] + w.dy * sc, w.r * sc, 0, TAU);
      ctx.fill();
    }
  }

  return {
    getCourierLayout: getCourierLayout,
    computePigeonsState: computePigeonsState,
    computeCourierHorseState: computeCourierHorseState,
    computeDispatchClerkState: computeDispatchClerkState,
    computeWeathervaneState: computeWeathervaneState,
    computeSignAndLanternState: computeSignAndLanternState,
    computeChimneyWisps: computeChimneyWisps,
    build: build,
    drawAnim: drawAnim
  };
});
