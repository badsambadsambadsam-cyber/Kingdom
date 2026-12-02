/*
 * Королевства — детализированная и анимированная «Лесопилка».
 * Объёмный бревенчатый сруб на каменном фундаменте, черепичная крыша с коньковым брусом,
 * изогнутая кирпичная труба с дымом, навес с вращающейся циркулярной пилой и летящими опилками,
 * большое вращающееся водяное колесо под свесом крыши, телега с брёвнами и лошадью,
 * штабели досок и брёвен, пень с топором и двое лесорубов.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.LumbermillArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#26140a';

  /* ======================== чистая математика анимаций ======================== */
  function getLumbermillLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));
    const wallTop = 20 + t * 2.2;
    const roofH = 19 + t * 1.8;
    const peakZ = wallTop + roofH;
    const cx = 0.06;
    const cy = -0.22;
    const w = 0.88;
    const d = 0.96;
    return {
      tier: t,
      cabin: { cx: cx, cy: cy, w: w, d: d, baseH: 4.6, wallTop: wallTop, roofH: roofH, peakZ: peakZ },
      wheel: { x: cx + w / 2 + 0.015, y: cy - 0.11, z: 11.4, ry: 0.35, rz: 12.2, thickness: 0.17, paddles: 12, spokes: 6 },
      saw: { x: 0.04, y: 0.56, z: 6.9, radius: 4.8, teeth: 18, benchY: 0.56, benchZ: 5.7 },
      chimney: { x: 0.28, y: -0.40, baseZ: wallTop + 7.5, topZ: peakZ + 8.0 },
      horse: { x: -0.88, y: 0.34, cartX: -0.84, cartY: -0.10 },
      porch: { y0: cy + d / 2, y1: 0.72, zTop: wallTop + 1.8, zEave: 16.0 }
    };
  }

  function computeWaterwheelState(t, cfg) {
    cfg = cfg || {};
    const speed = 1.15;
    const angle = (t * speed) % TAU;
    const paddles = [];
    const n = cfg.paddles || 12;
    for (let i = 0; i < n; i++) {
      const a = angle + (i / n) * TAU;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      paddles.push({
        angle: a,
        cos: ca,
        sin: sa,
        order: ca * 0.4 + sa * 0.6,
        shadeK: (sa * 0.65 - ca * 0.25) * 0.32
      });
    }
    const spokes = [];
    const ns = cfg.spokes || 6;
    for (let i = 0; i < ns; i++) {
      const a = angle + (i / ns) * TAU;
      spokes.push({ angle: a, cos: Math.cos(a), sin: Math.sin(a) });
    }
    const drops = [];
    for (let i = 0; i < 6; i++) {
      const ph = (t * 1.65 + i * 0.17) % 1;
      drops.push({
        phase: ph,
        offsetY: -0.15 + (i % 3) * 0.14 + ph * 0.04,
        dropZ: 4.6 - ph * 4.3,
        alpha: Math.sin(ph * Math.PI) * 0.85
      });
    }
    return { angle: angle, paddles: paddles, spokes: spokes, drops: drops };
  }

  function computeSawState(t) {
    const bladeAngle = (t * 16.0) % TAU;
    const cycle = (t * 0.26) % 1;
    let feed = 0;
    let cutting = false;
    let jitter = 0;
    if (cycle < 0.72) {
      feed = cycle / 0.72;
      cutting = feed > 0.12 && feed < 0.94;
      jitter = cutting ? Math.sin(t * 58) * 0.38 : 0;
    } else if (cycle < 0.88) {
      feed = 1;
      cutting = false;
    } else {
      const k = (cycle - 0.88) / 0.12;
      feed = 1 - k;
      cutting = false;
    }
    const sawdust = [];
    const count = cutting ? 10 : 3;
    for (let i = 0; i < count; i++) {
      const ph = (t * 2.4 + i * (1 / count)) % 1;
      const spread = ((i * 37) % 11) / 10 - 0.5;
      sawdust.push({
        phase: ph,
        dx: spread * 7.5 * ph - ph * 4.0,
        dy: -9.5 * ph + 13.5 * ph * ph,
        size: (1 - ph * 0.55) * (1.1 + (i % 3) * 0.4),
        alpha: (1 - ph) * (cutting ? 0.95 : 0.4)
      });
    }
    return { bladeAngle: bladeAngle, cycle: cycle, feed: feed, cutting: cutting, jitter: jitter, sawdust: sawdust };
  }

  function computeHorseIdle(t) {
    const breath = Math.sin(t * 2.1) * 0.34;
    const headNod = Math.sin(t * 1.15) * 0.85 + Math.max(0, Math.sin(t * 0.45)) * 1.0;
    const tailSwish = Math.sin(t * 3.4) * 1.55;
    const earTwitch = Math.sin(t * 5.2) > 0.85 ? 0.8 : 0;
    const hoofCycle = (t * 0.35) % 1;
    const hoofLift = hoofCycle > 0.86 ? Math.sin(((hoofCycle - 0.86) / 0.14) * Math.PI) * 1.6 : 0;
    return { breath: breath, headNod: headNod, tailSwish: tailSwish, earTwitch: earTwitch, hoofLift: hoofLift };
  }

  function computeChimneyWisps(t) {
    const wisps = [];
    for (let i = 0; i < 6; i++) {
      const ph = (t * 0.36 + i / 6) % 1;
      wisps.push({
        phase: ph,
        ox: ph * 14 + Math.sin(ph * 5.5 + i) * 3.0,
        oy: -ph * 24 - ph * ph * 5,
        r: 2.3 + ph * 5.6,
        alpha: Math.sin(ph * Math.PI) * 0.48
      });
    }
    return wisps;
  }

  /* ======================== утилиты рисования ======================== */
  function drawPoly2(ctx, pts, fill, stroke, lw) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i) ctx.lineTo(pts[i][0], pts[i][1]);
      else ctx.moveTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.lineJoin = 'round'; ctx.stroke(); }
  }

  function drawPoly3(ctx, P, pts3, fill, stroke, lw) {
    const pts2 = pts3.map((q) => P(q[0], q[1], q[2]));
    drawPoly2(ctx, pts2, fill, stroke, lw);
  }

  function drawLine3(ctx, P, a, b, stroke, lw) {
    const pa = P(a[0], a[1], a[2]), pb = P(b[0], b[1], b[2]);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw || 1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pa[0], pa[1]);
    ctx.lineTo(pb[0], pb[1]);
    ctx.stroke();
  }

  // одно круглое бревно в 3D (вытянутое от точки a к точке b) с объёмной тенью и спилом на переднем торце
  function drawRoundLog(ctx, P, a, b, radiusPx, bodyCol, hiCol, darkCol, cutCol) {
    const pa = P(a[0], a[1], a[2]);
    const pb = P(b[0], b[1], b[2]);
    const dx = pb[0] - pa[0], dy = pb[1] - pa[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const r = radiusPx;

    ctx.beginPath();
    ctx.moveTo(pa[0] + nx * r, pa[1] + ny * r);
    ctx.lineTo(pb[0] + nx * r, pb[1] + ny * r);
    ctx.lineTo(pb[0] - nx * r, pb[1] - ny * r);
    ctx.lineTo(pa[0] - nx * r, pa[1] - ny * r);
    ctx.closePath();
    ctx.fillStyle = bodyCol;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(pa[0] - nx * r * 0.15, pa[1] - ny * r * 0.15);
    ctx.lineTo(pb[0] - nx * r * 0.15, pb[1] - ny * r * 0.15);
    ctx.lineTo(pb[0] - nx * r * 0.85, pb[1] - ny * r * 0.85);
    ctx.lineTo(pa[0] - nx * r * 0.85, pa[1] - ny * r * 0.85);
    ctx.closePath();
    ctx.fillStyle = hiCol;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(pa[0] + nx * r * 0.35, pa[1] + ny * r * 0.35);
    ctx.lineTo(pb[0] + nx * r * 0.35, pb[1] + ny * r * 0.35);
    ctx.lineTo(pb[0] + nx * r * 0.95, pb[1] + ny * r * 0.95);
    ctx.lineTo(pa[0] + nx * r * 0.95, pa[1] + ny * r * 0.95);
    ctx.closePath();
    ctx.fillStyle = darkCol;
    ctx.fill();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(pa[0] + nx * r, pa[1] + ny * r);
    ctx.lineTo(pb[0] + nx * r, pb[1] + ny * r);
    ctx.moveTo(pa[0] - nx * r, pa[1] - ny * r);
    ctx.lineTo(pb[0] - nx * r, pb[1] - ny * r);
    ctx.stroke();

    ctx.fillStyle = cutCol || '#e5b878';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(pb[0], pb[1], r * 0.78, r * 0.98, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#9e6833';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.ellipse(pb[0], pb[1], r * 0.42, r * 0.54, 0, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#7a4a22';
    ctx.beginPath();
    ctx.arc(pb[0], pb[1], Math.max(0.55, r * 0.14), 0, TAU);
    ctx.fill();
  }

  // аккуратная стопка свежеспиленных золотистых досок
  function drawPlankStack(ctx, P, x, y, w, d, layers, axis, scale) {
    const sc = scale || 1;
    const boardH = 1.75 * sc;
    const x0 = x - w / 2, x1 = x + w / 2, y0 = y - d / 2, y1 = y + d / 2;
    drawPoly3(ctx, P, [[x0 - 0.025 * sc, y0 + 0.03 * sc, 0], [x1 + 0.04 * sc, y0 + 0.03 * sc, 0], [x1 + 0.04 * sc, y1 + 0.04 * sc, 0], [x0 - 0.025 * sc, y1 + 0.04 * sc, 0]], 'rgba(20,12,4,0.26)');

    for (let i = 0; i < layers; i++) {
      const z0 = i * boardH;
      const z1 = z0 + boardH;
      const jitter = ((i * 7) % 3 - 1) * 0.01 * sc;
      const ax0 = x0 + (axis === 'x' ? jitter : 0), ax1 = x1 + (axis === 'x' ? jitter : 0);
      const ay0 = y0 + (axis === 'y' ? jitter : 0), ay1 = y1 + (axis === 'y' ? jitter : 0);
      const topC = i % 2 === 0 ? '#f0be6a' : '#e6b15c';
      const sideY = i % 2 === 0 ? '#d89b44' : '#c98a36';
      const sideX = i % 2 === 0 ? '#b3752a' : '#a16622';

      drawPoly3(ctx, P, [[ax0, ay1, z0], [ax1, ay1, z0], [ax1, ay1, z1], [ax0, ay1, z1]], sideY, INK, 0.65 * sc);
      drawPoly3(ctx, P, [[ax1, ay0, z0], [ax1, ay1, z0], [ax1, ay1, z1], [ax1, ay0, z1]], sideX, INK, 0.65 * sc);
      if (i === layers - 1) {
        drawPoly3(ctx, P, [[ax0, ay0, z1], [ax1, ay0, z1], [ax1, ay1, z1], [ax0, ay1, z1]], topC, INK, 0.78 * sc);
        const boards = 3;
        for (let b = 1; b < boards; b++) {
          const k = b / boards;
          if (axis === 'x') drawLine3(ctx, P, [ax0, ay0 + (ay1 - ay0) * k, z1], [ax1, ay0 + (ay1 - ay0) * k, z1], 'rgba(70,38,12,0.55)', 0.6 * sc);
          else drawLine3(ctx, P, [ax0 + (ax1 - ax0) * k, ay0, z1], [ax0 + (ax1 - ax0) * k, ay1, z1], 'rgba(70,38,12,0.55)', 0.6 * sc);
        }
      }
    }
  }

  // общая функция рисования дощатой крыши переднего навеса (используется и в статике для bounds, и поверх пилы в анимации!)
  function drawPorchCanopy(ctx, P, bx, by, sc, L) {
    const C = L.cabin;
    const x0 = bx + (C.cx - C.w / 2) * sc;
    const x1 = bx + (C.cx + C.w / 2) * sc;
    const px0 = x0 - 0.03 * sc, px1 = x1 - 0.015 * sc;
    const py0 = by + L.porch.y0 * sc;
    const py1 = by + L.porch.y1 * sc;
    const zTop = L.porch.zTop * sc;
    const zEave = L.porch.zEave * sc;

    // передняя балка под навесом
    drawLine3(ctx, P, [px0 + 0.02 * sc, py1 - 0.015 * sc, zEave - 0.5 * sc], [px1 - 0.02 * sc, py1 - 0.015 * sc, zEave - 0.5 * sc], INK, 2.6 * sc);
    drawLine3(ctx, P, [px0 + 0.02 * sc, py1 - 0.015 * sc, zEave - 0.5 * sc], [px1 - 0.02 * sc, py1 - 0.015 * sc, zEave - 0.5 * sc], '#9a5e2c', 1.5 * sc);

    // дощатая скатная крыша навеса (тёплые медово-оранжевые доски)
    const planks = 8;
    const pCols = ['#eb9538', '#d97d28', '#f0a243', '#cf7222', '#e48930', '#d67825', '#ed983c', '#c96c1f'];
    for (let i = 0; i < planks; i++) {
      const ax = px0 - 0.03 * sc + ((px1 - px0 + 0.06 * sc) * i) / planks;
      const bxx = px0 - 0.03 * sc + ((px1 - px0 + 0.06 * sc) * (i + 1)) / planks;
      drawPoly3(ctx, P, [
        [ax, py0 - 0.01 * sc, zTop],
        [bxx, py0 - 0.01 * sc, zTop],
        [bxx, py1 + 0.05 * sc, zEave],
        [ax, py1 + 0.05 * sc, zEave]
      ], pCols[i % pCols.length], INK, 0.8 * sc);
      drawLine3(ctx, P, [ax + 0.015 * sc, py0 + 0.03 * sc, zTop - 0.5 * sc], [ax + 0.015 * sc, py1, zEave + 0.6 * sc], 'rgba(255,230,170,0.28)', 0.6 * sc);
      drawPoly3(ctx, P, [
        [ax, py1 + 0.05 * sc, zEave],
        [bxx, py1 + 0.05 * sc, zEave],
        [bxx, py1 + 0.05 * sc, zEave - 1.7 * sc],
        [ax, py1 + 0.05 * sc, zEave - 1.7 * sc]
      ], '#9a5620', INK, 0.7 * sc);
    }
    // правый торец навеса
    drawPoly3(ctx, P, [
      [px1 + 0.03 * sc, py0 - 0.01 * sc, zTop],
      [px1 + 0.03 * sc, py1 + 0.05 * sc, zEave],
      [px1 + 0.03 * sc, py1 + 0.05 * sc, zEave - 1.7 * sc],
      [px1 + 0.03 * sc, py0 - 0.01 * sc, zTop - 1.7 * sc]
    ], '#7d451b', INK, 0.8 * sc);
  }

  /* ======================== статичная архитектура лесопилки ======================== */
  function buildLumbermill(t, m, helpers) {
    const P = helpers.P;
    const custom = helpers.custom;
    const rnd = helpers.rnd;
    const hash = helpers.hash;
    const L = getLumbermillLayout(t);
    const C = L.cabin;
    const x0 = C.cx - C.w / 2, x1 = C.cx + C.w / 2;
    const y0 = C.cy - C.d / 2, y1 = C.cy + C.d / 2;
    const p = [];

    // 1. Органичная земляная площадка двора лесопилки + мягкие тени
    p.push({
      d: -99, z: -2, draw: function (ctx) {
        const c = P(0.0, 0.10, 0);
        const g = ctx.createRadialGradient(c[0], c[1], 10, c[0], c[1], 72);
        g.addColorStop(0, 'rgba(148,124,80,0.78)');
        g.addColorStop(0.62, 'rgba(138,118,74,0.48)');
        g.addColorStop(1, 'rgba(124,148,76,0)');
        ctx.save();
        ctx.translate(c[0], c[1]);
        ctx.scale(1.12, 0.56);
        ctx.translate(-c[0], -c[1]);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(c[0], c[1], 72, 0, TAU);
        ctx.fill();
        ctx.restore();

        drawPoly3(ctx, P, [[x0 - 0.08, y0 + 0.04, 0], [x1 + 0.28, y0 + 0.06, 0], [x1 + 0.30, y1 + 0.14, 0], [x0 - 0.05, y1 + 0.42, 0]], 'rgba(20,14,6,0.22)');
      }
    });

    // 2. Деревянная телега с брёвнами слева (-x)
    p.push(custom(L.horse.cartX, L.horse.cartY, 0, function (ctx) {
      const cx = L.horse.cartX, cy = L.horse.cartY;
      const cw = 0.23, cd = 0.36, z0 = 3.9, bh = 4.3;
      drawPoly3(ctx, P, [[cx - cw * 0.7, cy - cd * 0.5, 0], [cx + cw * 0.7, cy - cd * 0.5, 0], [cx + cw * 0.7, cy + cd * 0.6, 0], [cx - cw * 0.7, cy + cd * 0.6, 0]], 'rgba(20,12,4,0.22)');

      // дальнее колесо
      const wcBack = P(cx - cw / 2 - 0.015, cy + 0.03, 3.7);
      ctx.save();
      ctx.translate(wcBack[0], wcBack[1]);
      ctx.strokeStyle = '#3a2210'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(0, 0, 3.8, 5.1, -0.22, 0, TAU); ctx.stroke();
      ctx.restore();

      // борта и днище телеги
      drawPoly3(ctx, P, [[cx - cw / 2, cy - cd / 2, z0], [cx + cw / 2, cy - cd / 2, z0], [cx + cw / 2, cy + cd / 2, z0], [cx - cw / 2, cy + cd / 2, z0]], '#6b401e', INK, 0.75);
      drawPoly3(ctx, P, [[cx - cw / 2, cy - cd / 2, z0], [cx + cw / 2, cy - cd / 2, z0], [cx + cw / 2, cy - cd / 2, z0 + bh], [cx - cw / 2, cy - cd / 2, z0 + bh]], '#7d4d26', INK, 0.75);
      drawPoly3(ctx, P, [[cx - cw / 2, cy - cd / 2, z0], [cx - cw / 2, cy + cd / 2, z0], [cx - cw / 2, cy + cd / 2, z0 + bh], [cx - cw / 2, cy - cd / 2, z0 + bh]], '#8f5a2e', INK, 0.75);

      // пирамида из 6 брёвен в телеге
      const logRows = [
        [-0.068, 0], [0.0, 0], [0.068, 0],
        [-0.034, 2.7], [0.034, 2.7],
        [0.0, 5.3]
      ];
      for (const lr of logRows) {
        drawRoundLog(
          ctx, P,
          [cx + lr[0], cy - cd * 0.62, z0 + 2.8 + lr[1]],
          [cx + lr[0], cy + cd * 0.56, z0 + 2.8 + lr[1]],
          1.9, '#85532a', '#b17742', '#522f14', '#e4b777'
        );
      }

      // правый и передний борта с рейками
      drawPoly3(ctx, P, [[cx + cw / 2, cy - cd / 2, z0], [cx + cw / 2, cy + cd / 2, z0], [cx + cw / 2, cy + cd / 2, z0 + bh], [cx + cw / 2, cy - cd / 2, z0 + bh]], '#875429', INK, 0.8);
      drawPoly3(ctx, P, [[cx - cw / 2, cy + cd / 2, z0], [cx + cw / 2, cy + cd / 2, z0], [cx + cw / 2, cy + cd / 2, z0 + bh], [cx - cw / 2, cy + cd / 2, z0 + bh]], '#9e6534', INK, 0.8);
      for (let k = -1; k <= 1; k++) {
        drawLine3(ctx, P, [cx + cw / 2 + 0.005, cy + k * 0.11, z0], [cx + cw / 2 + 0.005, cy + k * 0.11, z0 + bh + 1.0], INK, 0.85);
      }

      // оглобли к лошади
      drawLine3(ctx, P, [cx - 0.065, cy + cd / 2, z0 + 1.3], [L.horse.x - 0.04, L.horse.y - 0.05, 5.2], '#4d2d14', 1.25);
      drawLine3(ctx, P, [cx + 0.065, cy + cd / 2, z0 + 1.3], [L.horse.x + 0.06, L.horse.y - 0.05, 5.2], '#4d2d14', 1.25);

      // переднее правое колесо телеги со спицами
      const wc = P(cx + cw / 2 + 0.03, cy + 0.03, 3.8);
      ctx.save();
      ctx.translate(wc[0], wc[1]);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.45;
      ctx.beginPath(); ctx.ellipse(0, 0, 4.3, 5.7, -0.22, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#9a6534'; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.ellipse(0, 0, 3.6, 4.8, -0.22, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#4e2d14'; ctx.lineWidth = 0.75;
      for (let s = 0; s < 4; s++) {
        const a = s * Math.PI / 4 + 0.2;
        ctx.beginPath();
        ctx.moveTo(-Math.cos(a) * 3.6, -Math.sin(a) * 4.8);
        ctx.lineTo(Math.cos(a) * 3.6, Math.sin(a) * 4.8);
        ctx.stroke();
      }
      ctx.fillStyle = '#c48b48'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.arc(0, 0, 1.25, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.restore();
    }));

    // 3. Небольшой боковой навес слева от избы (-x)
    p.push(custom(x0 - 0.14, C.cy + 0.08, 0, function (ctx) {
      const sx0 = x0 - 0.24, sx1 = x0 + 0.02;
      const sy0 = y0 + 0.24, sy1 = y1 - 0.02;
      const zE = C.wallTop - 3.8, zW = C.wallTop + 1.2;
      drawLine3(ctx, P, [sx0 + 0.03, sy1 - 0.03, 0], [sx0 + 0.03, sy1 - 0.03, zE + 0.4], INK, 2.8);
      drawLine3(ctx, P, [sx0 + 0.03, sy1 - 0.03, 0], [sx0 + 0.03, sy1 - 0.03, zE + 0.4], '#7e4d25', 1.6);
      drawLine3(ctx, P, [sx0 + 0.03, sy1 - 0.03, zE - 3.5], [sx1, sy1 - 0.03, zE + 0.4], '#6b3f1c', 1.2);
      drawPoly3(ctx, P, [[sx0, sy0, zE], [sx1, sy0, zW], [sx1, sy1 + 0.04, zW], [sx0, sy1 + 0.04, zE]], '#c94924', INK, 0.9);
      for (let r = 1; r <= 3; r++) {
        const k = r / 4;
        const xx = sx1 + (sx0 - sx1) * k, zz = zW + (zE - zW) * k;
        drawLine3(ctx, P, [xx, sy0, zz], [xx, sy1 + 0.04, zz], 'rgba(40,16,8,0.6)', 0.65);
      }
      drawPoly3(ctx, P, [[sx0, sy1 + 0.04, zE], [sx1, sy1 + 0.04, zW], [sx1, sy1 + 0.04, zW - 1.5], [sx0, sy1 + 0.04, zE - 1.5]], '#7c4720', INK, 0.75);
    }));

    // 4. Основной сруб: каменный фундамент + бревенчатые стены + фронтон + окно + каменный жёлоб воды
    p.push({
      d: C.cx + C.cy, z: 1, draw: function (ctx) {
        const baseH = C.baseH;
        const wallTop = C.wallTop;
        const peakZ = C.peakZ;

        // -- Каменный фундамент (+x и +y грани) --
        drawPoly3(ctx, P, [[x1, y0, 0], [x1, y1, 0], [x1, y1, baseH], [x1, y0, baseH]], '#56606b', INK, 0.9);
        drawPoly3(ctx, P, [[x0, y1, 0], [x1, y1, 0], [x1, y1, baseH], [x0, y1, baseH]], '#67727e', INK, 0.9);
        const stonesX = 6;
        for (let i = 0; i < stonesX; i++) {
          const ya = y0 + (C.d * i) / stonesX, yb = y0 + (C.d * (i + 1)) / stonesX;
          const col = i % 2 ? '#4d5661' : '#65707d';
          const h0 = (i % 2) ? baseH * 0.55 : baseH * 0.48;
          drawPoly3(ctx, P, [[x1 + 0.004, ya + 0.008, 0.2], [x1 + 0.004, yb - 0.008, 0.2], [x1 + 0.004, yb - 0.008, h0], [x1 + 0.004, ya + 0.008, h0]], col, INK, 0.7);
          drawPoly3(ctx, P, [[x1 + 0.004, ya + 0.008, h0], [x1 + 0.004, yb - 0.008, h0], [x1 + 0.004, yb - 0.008, baseH - 0.2], [x1 + 0.004, ya + 0.008, baseH - 0.2]], i % 2 ? '#6d7885' : '#555f6b', INK, 0.7);
        }

        // -- Стены сруба --
        drawPoly3(ctx, P, [[x1, y0, baseH], [x1, y1, baseH], [x1, y1, wallTop], [x1, y0, wallTop]], '#5f391b', INK, 0.9);
        drawPoly3(ctx, P, [[x0, y1, baseH], [x1, y1, baseH], [x1, y1, wallTop], [x0, y1, wallTop]], '#8d592d', INK, 0.9);

        // -- Горизонтальные брёвна сруба на грани +x --
        const logCount = 6 + t;
        const logStep = (wallTop - baseH) / logCount;
        for (let i = 0; i < logCount; i++) {
          const zb = baseH + i * logStep;
          const zt = zb + logStep;
          const zm = zb + logStep * 0.52;
          const pBack = P(x1 + 0.008, y0 - 0.032, zm);
          ctx.fillStyle = '#5a3519'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.ellipse(pBack[0], pBack[1], 1.8, logStep * 0.52, 0, 0, TAU); ctx.fill(); ctx.stroke();

          drawPoly3(ctx, P, [[x1 + 0.004, y0 - 0.032, zb], [x1 + 0.004, y1 + 0.048, zb], [x1 + 0.004, y1 + 0.048, zt], [x1 + 0.004, y0 - 0.032, zt]], i % 2 ? '#784824' : '#6e411f', INK, 0.8);
          drawPoly3(ctx, P, [[x1 + 0.005, y0 - 0.025, zb + logStep * 0.58], [x1 + 0.005, y1 + 0.04, zb + logStep * 0.58], [x1 + 0.005, y1 + 0.04, zt - 0.25], [x1 + 0.005, y0 - 0.025, zt - 0.25]], 'rgba(220,155,90,0.28)');
          drawPoly3(ctx, P, [[x1 + 0.005, y0 - 0.025, zb + 0.15], [x1 + 0.005, y1 + 0.04, zb + 0.15], [x1 + 0.005, y1 + 0.04, zb + logStep * 0.32], [x1 + 0.005, y0 - 0.025, zb + logStep * 0.32]], 'rgba(25,12,4,0.34)');

          const pFront = P(x1 + 0.008, y1 + 0.052, zm);
          ctx.fillStyle = '#d49d60'; ctx.strokeStyle = INK; ctx.lineWidth = 0.78;
          ctx.beginPath(); ctx.ellipse(pFront[0], pFront[1], 1.9, logStep * 0.52, 0, 0, TAU); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#8b572a'; ctx.lineWidth = 0.45;
          ctx.beginPath(); ctx.arc(pFront[0], pFront[1], 0.9, 0, TAU); ctx.stroke();

          const pCross = P(x1 + 0.052, y1 + 0.004, zm + logStep * 0.36);
          ctx.fillStyle = '#c48d52'; ctx.strokeStyle = INK; ctx.lineWidth = 0.72;
          ctx.beginPath(); ctx.ellipse(pCross[0], pCross[1], 1.75, logStep * 0.48, 0, 0, TAU); ctx.fill(); ctx.stroke();
        }

        // -- Передняя стена +y и высокий треугольный фронтон (вертикальные доски) --
        drawPoly3(ctx, P, [[x0, y1, wallTop - 0.4], [x1, y1, wallTop - 0.4], [C.cx, y1, peakZ]], '#a56b35', INK, 0.9);
        const nPlanks = 8;
        for (let i = 0; i < nPlanks; i++) {
          const ka = i / nPlanks, kb = (i + 1) / nPlanks;
          const pxa = x0 + C.w * ka, pxb = x0 + C.w * kb;
          const roofZAt = (xx) => wallTop + (1 - Math.abs((xx - C.cx) / (C.w / 2))) * C.roofH;
          const shadeTone = ['#ad7138', '#99602d', '#b87a3e', '#925a29'][i % 4];
          drawPoly3(ctx, P, [[pxa, y1 + 0.004, baseH], [pxb, y1 + 0.004, baseH], [pxb, y1 + 0.004, roofZAt(pxb)], [pxa, y1 + 0.004, roofZAt(pxa)]], shadeTone, 'rgba(38,20,10,0.62)', 0.6);
        }
        drawPoly3(ctx, P, [[x0 - 0.03, y1 + 0.008, wallTop - 1.0], [x1 + 0.03, y1 + 0.008, wallTop - 1.0], [x1 + 0.03, y1 + 0.008, wallTop + 0.9], [x0 - 0.03, y1 + 0.008, wallTop + 0.9]], '#875124', INK, 0.8);
        for (let i = 0; i < logCount; i++) {
          const zm = baseH + (i + 0.5) * logStep;
          const pL = P(x0 - 0.032, y1 + 0.032, zm);
          ctx.fillStyle = '#cf9658'; ctx.strokeStyle = INK; ctx.lineWidth = 0.72;
          ctx.beginPath(); ctx.ellipse(pL[0], pL[1], 1.75, logStep * 0.48, 0, 0, TAU); ctx.fill(); ctx.stroke();
        }

        // -- Тёмное чердачное окошко на фронтоне --
        const aw = 0.105, az0 = wallTop + 4.2, az1 = wallTop + 10.2;
        drawPoly3(ctx, P, [[C.cx - aw - 0.02, y1 + 0.01, az0 - 0.9], [C.cx + aw + 0.02, y1 + 0.01, az0 - 0.9], [C.cx + aw + 0.02, y1 + 0.01, az1 + 0.9], [C.cx - aw - 0.02, y1 + 0.01, az1 + 0.9]], '#693c1a', INK, 0.8);
        drawPoly3(ctx, P, [[C.cx - aw, y1 + 0.014, az0], [C.cx + aw, y1 + 0.014, az0], [C.cx + aw, y1 + 0.014, az1], [C.cx - aw, y1 + 0.014, az1]], '#24140b', INK, 0.75);
        drawPoly3(ctx, P, [[C.cx + aw * 0.5, y1 + 0.014, az0], [C.cx + aw, y1 + 0.014, az0], [C.cx + aw, y1 + 0.014, az1], [C.cx + aw * 0.5, y1 + 0.014, az1]], '#472814');

        // -- Окно на правой бревенчатой стене (+x), левее водяного колеса --
        const wy = y1 - 0.14, ww = 0.078, wz0 = baseH + 3.4, wz1 = baseH + 10.0;
        drawPoly3(ctx, P, [[x1 + 0.012, wy - ww - 0.018, wz0 - 0.9], [x1 + 0.012, wy + ww + 0.018, wz0 - 0.9], [x1 + 0.012, wy + ww + 0.018, wz1 + 0.9], [x1 + 0.012, wy - ww - 0.018, wz1 + 0.9]], '#523016', INK, 0.78);
        drawPoly3(ctx, P, [[x1 + 0.016, wy - ww, wz0], [x1 + 0.016, wy + ww, wz0], [x1 + 0.016, wy + ww, wz1], [x1 + 0.016, wy - ww, wz1]], '#252b36', INK, 0.7);
        drawLine3(ctx, P, [x1 + 0.018, wy, wz0], [x1 + 0.018, wy, wz1], '#6d4120', 0.95);
        drawLine3(ctx, P, [x1 + 0.018, wy - ww, (wz0 + wz1) * 0.5], [x1 + 0.018, wy + ww, (wz0 + wz1) * 0.5], '#6d4120', 0.8);
        drawPoly3(ctx, P, [[x1 + 0.012, wy - ww - 0.025, wz0 - 1.1], [x1 + 0.042, wy - ww - 0.025, wz0 - 1.1], [x1 + 0.042, wy + ww + 0.025, wz0 - 1.1], [x1 + 0.012, wy + ww + 0.025, wz0 - 1.1]], '#8a552a', INK, 0.65);

        // -- Тёмный проём под навесом в передней стене --
        drawPoly3(ctx, P, [[x0 + 0.10, y1 + 0.006, baseH - 1.8], [x1 - 0.12, y1 + 0.006, baseH - 1.8], [x1 - 0.12, y1 + 0.006, wallTop - 3.5], [x0 + 0.10, y1 + 0.006, wallTop - 3.5]], '#2e1a0d', INK, 0.75);

        // -- Каменный желоб мельничного ручья под водяным колесом (+x) --
        const wh = L.wheel;
        drawPoly3(ctx, P, [
          [wh.x - 0.02, wh.y - wh.ry * 0.98, 0.1],
          [wh.x + wh.thickness + 0.09, wh.y - wh.ry * 0.98, 0.1],
          [wh.x + wh.thickness + 0.09, wh.y + wh.ry * 0.98, 0.1],
          [wh.x - 0.02, wh.y + wh.ry * 0.98, 0.1]
        ], '#4c565e', INK, 0.85);
        drawPoly3(ctx, P, [
          [wh.x, wh.y - wh.ry * 0.85, 0.3],
          [wh.x + wh.thickness + 0.05, wh.y - wh.ry * 0.85, 0.3],
          [wh.x + wh.thickness + 0.05, wh.y + wh.ry * 0.85, 0.3],
          [wh.x, wh.y + wh.ry * 0.85, 0.3]
        ], '#2f5f7f', '#203c4e', 0.7);
        // тень колеса на стене
        const wsh = P(x1 + 0.012, wh.y, wh.z);
        ctx.fillStyle = 'rgba(20,10,4,0.34)';
        ctx.beginPath();
        ctx.ellipse(wsh[0], wsh[1], wh.ry * 26, wh.rz * 0.92, -0.36, 0, TAU);
        ctx.fill();
      }
    });

    // 5. Яркая черепичная крыша с отдельными плитками, массивным коньковым брусом и кривой кирпичной трубой
    p.push({
      d: C.cx + C.cy + 0.01, z: C.wallTop, draw: function (ctx) {
        const wallTop = C.wallTop;
        const peakZ = C.peakZ;
        const ovY = 0.085, ovX = 0.12;
        const ry0 = y0 - ovY, ry1 = y1 + ovY;
        const eaveZ = wallTop - 2.6;
        const rxR = x1 + ovX, rxL = x0 - ovX;

        const sag = (ky) => Math.sin(ky * Math.PI) * -1.8;
        const ridgePt = (ky) => [C.cx, ry0 + (ry1 - ry0) * ky, peakZ + sag(ky)];
        const eaveRPt = (ky) => [rxR, ry0 + (ry1 - ry0) * ky, eaveZ + sag(ky) * 0.45];
        const eaveLPt = (ky) => [rxL, ry0 + (ry1 - ry0) * ky, eaveZ + sag(ky) * 0.45];

        // -- Левый скат (-x) --
        const leftPts = [];
        for (let i = 0; i <= 6; i++) leftPts.push(ridgePt(i / 6));
        for (let i = 6; i >= 0; i--) leftPts.push(eaveLPt(i / 6));
        drawPoly3(ctx, P, leftPts, '#b5361d', INK, 1.0);
        for (let r = 1; r <= 5; r++) {
          const kr = r / 6;
          drawLine3(ctx, P, [C.cx + (rxL - C.cx) * kr, ry0, peakZ + (eaveZ - peakZ) * kr], [C.cx + (rxL - C.cx) * kr, ry1, peakZ + (eaveZ - peakZ) * kr], 'rgba(38,16,8,0.58)', 0.65);
        }
        drawPoly3(ctx, P, [eaveLPt(1), ridgePt(1), [C.cx, ry1, peakZ - 2.2], [rxL, ry1, eaveZ - 2.2]], '#8f5222', INK, 0.8);

        // -- Правый широкий скат (+x) — подложка + индивидуальные черепицы --
        const rightPts = [];
        for (let i = 0; i <= 6; i++) rightPts.push(ridgePt(i / 6));
        for (let i = 6; i >= 0; i--) rightPts.push(eaveRPt(i / 6));
        drawPoly3(ctx, P, rightPts, '#9c2d19', INK, 1.05);

        const rows = 8;
        const cols = 9;
        const rr = rnd(hash('lumber-tiles-' + t));
        const tilePalette = t === 2
          ? ['#df4f25', '#ea722e', '#c4361d', '#f29238', '#d65624', '#b82e1a', '#efa23b']
          : ['#dc4c25', '#e86f2d', '#c1371f', '#ef8734', '#ad2d1a', '#e35d28', '#d24121'];

        for (let r = rows - 1; r >= 0; r--) {
          const k0 = r / rows;
          const k1 = (r + 1.06) / rows;
          const stagger = (r % 2) * 0.45;
          for (let c = -1; c <= cols; c++) {
            const c0 = Math.max(0, (c + stagger) / cols);
            const c1 = Math.min(1, (c + 1 + stagger) / cols);
            if (c1 - c0 < 0.02) continue;
            const interp = (ky, kr) => {
              const rp = ridgePt(ky), ep = eaveRPt(ky);
              return [rp[0] + (ep[0] - rp[0]) * kr, rp[1] + (ep[1] - rp[1]) * kr, rp[2] + (ep[2] - rp[2]) * kr];
            };
            const q0 = interp(c0, k0);
            const q1 = interp(c1, k0);
            const q2 = interp(c1, Math.min(1.03, k1));
            const q3 = interp(c0, Math.min(1.03, k1));
            const tileCol = tilePalette[Math.floor(rr() * tilePalette.length)];
            drawPoly3(ctx, P, [q0, q1, q2, q3], tileCol, INK, 0.72);
            if (rr() > 0.32) {
              drawLine3(ctx, P, interp(c0 + 0.01, k0 + 0.015), interp(c1 - 0.01, k0 + 0.015), 'rgba(255,215,140,0.34)', 0.6);
            }
          }
        }

        // -- Ветровая доска на переднем правом скате (+y) и карниз --
        drawPoly3(ctx, P, [ridgePt(1), eaveRPt(1), [rxR, ry1, eaveZ - 2.2], [C.cx, ry1, peakZ - 2.2]], '#7c451c', INK, 0.85);
        drawPoly3(ctx, P, [eaveRPt(0), eaveRPt(1), [rxR, ry1, eaveZ - 1.8], [rxR, ry0, eaveZ - 1.8]], '#6b3b17', INK, 0.8);

        // -- Массивный объёмный коньковый брус --
        const bW = 0.045, bH = 3.2;
        const ryA = ry0 - 0.04, ryB = ry1 + 0.05;
        const rTop = (ky, dx, dz) => [C.cx + dx, ryA + (ryB - ryA) * ky, peakZ + sag(ky) + dz];
        const bSide = [], bTop = [];
        for (let i = 0; i <= 6; i++) bSide.push(rTop(i / 6, bW, bH));
        for (let i = 6; i >= 0; i--) bSide.push(rTop(i / 6, bW, -0.4));
        drawPoly3(ctx, P, bSide, '#a6682a', INK, 0.88);
        for (let i = 0; i <= 6; i++) bTop.push(rTop(i / 6, -bW, bH));
        for (let i = 6; i >= 0; i--) bTop.push(rTop(i / 6, bW, bH));
        drawPoly3(ctx, P, bTop, '#e3a552', INK, 0.88);
        drawPoly3(ctx, P, [rTop(1, -bW, -0.5), rTop(1, bW, -0.5), rTop(1, bW, bH), rTop(1, -bW, bH)], '#c7833a', INK, 0.88);
        if (t >= 2) {
          const tip = P(C.cx, ryB, peakZ + bH + 1.2);
          ctx.fillStyle = '#ffd54a'; ctx.strokeStyle = INK; ctx.lineWidth = 0.75;
          ctx.beginPath(); ctx.arc(tip[0], tip[1], 2.0, 0, TAU); ctx.fill(); ctx.stroke();
        }

        // -- Изогнутая кирпичная труба на правом скате крыши --
        const ch = L.chimney;
        const cw = 0.11, cd = 0.11;
        const z0 = ch.baseZ - 2.2;
        const zMid = ch.baseZ + 4.8;
        const zTop = ch.topZ;
        const bx = ch.x, by = ch.y;
        const tx = ch.x + 0.04, ty = ch.y - 0.035;

        drawPoly3(ctx, P, [[bx + cw / 2, by - cd / 2, z0], [bx + cw / 2, by + cd / 2, z0], [tx + cw / 2, ty + cd / 2, zMid], [tx + cw / 2, ty - cd / 2, zMid]], '#a83c20', INK, 0.85);
        drawPoly3(ctx, P, [[bx - cw / 2, by + cd / 2, z0], [bx + cw / 2, by + cd / 2, z0], [tx + cw / 2, ty + cd / 2, zMid], [tx - cw / 2, ty + cd / 2, zMid]], '#cc5630', INK, 0.85);
        drawPoly3(ctx, P, [[tx + cw / 2, ty - cd / 2, zMid], [tx + cw / 2, ty + cd / 2, zMid], [tx + cw / 2, ty + cd / 2, zTop - 1.8], [tx + cw / 2, ty - cd / 2, zTop - 1.8]], '#b24224', INK, 0.85);
        drawPoly3(ctx, P, [[tx - cw / 2, ty + cd / 2, zMid], [tx + cw / 2, ty + cd / 2, zMid], [tx + cw / 2, ty + cd / 2, zTop - 1.8], [tx - cw / 2, ty + cd / 2, zTop - 1.8]], '#d96338', INK, 0.85);
        for (let zz = z0 + 2.2; zz < zTop - 2.2; zz += 2.3) {
          const k = zz < zMid ? (zz - z0) / (zMid - z0) : 1;
          const xx = bx + (tx - bx) * k, yy = by + (ty - by) * k;
          drawLine3(ctx, P, [xx - cw / 2, yy + cd / 2, zz], [xx + cw / 2, yy + cd / 2, zz], 'rgba(42,16,8,0.52)', 0.55);
          drawLine3(ctx, P, [xx + cw / 2, yy - cd / 2, zz], [xx + cw / 2, yy + cd / 2, zz], 'rgba(42,16,8,0.52)', 0.55);
        }
        const lw = cw * 0.68, ld = cd * 0.68;
        drawPoly3(ctx, P, [[tx + lw, ty - ld, zTop - 1.9], [tx + lw, ty + ld, zTop - 1.9], [tx + lw, ty + ld, zTop], [tx + lw, ty - ld, zTop]], '#9e381e', INK, 0.8);
        drawPoly3(ctx, P, [[tx - lw, ty + ld, zTop - 1.9], [tx + lw, ty + ld, zTop - 1.9], [tx + lw, ty + ld, zTop], [tx - lw, ty + ld, zTop]], '#e07240', INK, 0.8);
        drawPoly3(ctx, P, [[tx - lw, ty - ld, zTop], [tx + lw, ty - ld, zTop], [tx + lw, ty + ld, zTop], [tx - lw, ty + ld, zTop]], '#d96838', INK, 0.8);
        drawPoly3(ctx, P, [[tx - lw * 0.55, ty - ld * 0.55, zTop + 0.18], [tx + lw * 0.55, ty - ld * 0.55, zTop + 0.18], [tx + lw * 0.55, ty + ld * 0.55, zTop + 0.18], [tx - lw * 0.55, ty + ld * 0.55, zTop + 0.18]], '#261810');
      }
    });

    // 6. Передний навес (+y): куча опилок, ножки верстака, опоры и крыша навеса (крыша перерисовывается поверх пилы в drawAnim!)
    p.push({
      d: C.cx + y1 + 0.28, z: 2, draw: function (ctx) {
        const py1 = L.porch.y1;
        const px0 = x0 - 0.03, px1 = x1 - 0.015;
        const zEave = L.porch.zEave;

        // куча свежих золотистых опилок на земле под пильным столом
        const sdG = P(0.14, 0.72, 0.4);
        ctx.fillStyle = '#e2ae48'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(sdG[0] - 7.2, sdG[1] + 1.8);
        ctx.quadraticCurveTo(sdG[0] - 2.5, sdG[1] - 4.5, sdG[0] + 1, sdG[1] - 4.0);
        ctx.quadraticCurveTo(sdG[0] + 5, sdG[1] - 3.0, sdG[0] + 7.5, sdG[1] + 1.8);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffe285';
        ctx.beginPath(); ctx.ellipse(sdG[0] - 0.8, sdG[1] - 1.2, 3.8, 1.8, -0.1, 0, TAU); ctx.fill();

        // ножки и задняя часть верстака
        const bx0 = -0.18, bx1 = 0.28, by0 = 0.46, by1 = 0.65, bz = L.saw.benchZ;
        const legs = [[bx0 + 0.03, by0 + 0.025], [bx1 - 0.03, by0 + 0.025], [bx0 + 0.03, by1 - 0.025], [bx1 - 0.03, by1 - 0.025]];
        for (const lg of legs) {
          drawLine3(ctx, P, [lg[0], lg[1], 0], [lg[0], lg[1], bz], INK, 2.6);
          drawLine3(ctx, P, [lg[0], lg[1], 0], [lg[0], lg[1], bz], '#7b4920', 1.4);
        }
        drawLine3(ctx, P, [bx0 + 0.03, by1 - 0.025, 2.0], [bx1 - 0.03, by1 - 0.025, 2.0], '#6b3e1a', 1.3);
        drawPoly3(ctx, P, [[bx0, by0, bz], [bx1, by0, bz], [bx1, L.saw.y, bz], [bx0, L.saw.y, bz]], '#b67436', INK, 0.78);
        drawPoly3(ctx, P, [[bx1, by0, bz - 1.5], [bx1, by1, bz - 1.5], [bx1, by1, bz], [bx1, by0, bz]], '#804c20', INK, 0.75);

        // левая и правая стойки навеса
        drawLine3(ctx, P, [px0 + 0.03, py1 - 0.015, 0], [px0 + 0.03, py1 - 0.015, zEave], INK, 3.2);
        drawLine3(ctx, P, [px0 + 0.03, py1 - 0.015, 0], [px0 + 0.03, py1 - 0.015, zEave], '#8c5527', 1.9);
        drawLine3(ctx, P, [px0 + 0.03, py1 - 0.015, zEave - 3.8], [px0 + 0.16, py1 - 0.015, zEave - 0.4], '#6e401b', 1.3);

        drawLine3(ctx, P, [px1 - 0.03, py1 - 0.015, 0], [px1 - 0.03, py1 - 0.015, zEave], INK, 3.2);
        drawLine3(ctx, P, [px1 - 0.03, py1 - 0.015, 0], [px1 - 0.03, py1 - 0.015, zEave], '#7d4a21', 1.9);

        // козырёк навеса (для статических габаритов спрайта; также перекрывает пилу в drawAnim)
        drawPorchCanopy(ctx, P, 0, 0, 1, L);
      }
    });

    // 7. Левый штабель свежих золотистых досок (перед навесом слева)
    p.push(custom(-0.34, 0.80, 0, function (ctx) {
      drawPlankStack(ctx, P, -0.34, 0.80, 0.36, 0.20, 5, 'x', 1);
    }));

    // 8. Одиночное бревно на земле слева-спереди (у лесоруба в красной рубахе)
    p.push(custom(-0.46, 0.94, 0, function (ctx) {
      const shA = P(-0.46, 0.80, 0), shB = P(-0.46, 1.04, 0);
      ctx.strokeStyle = 'rgba(20,12,4,0.24)'; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(shA[0] + 1, shA[1] + 1.6); ctx.lineTo(shB[0] + 1, shB[1] + 1.6); ctx.stroke();
      drawRoundLog(ctx, P, [-0.46, 0.80, 2.1], [-0.46, 1.04, 2.1], 2.6, '#85532a', '#b37943', '#522f14', '#e8be80');
    }));

    // 9. Правый высокий штабель золотистых досок (свободно стоит перед правым столбом навеса)
    p.push(custom(0.35, 0.78, 0, function (ctx) {
      drawPlankStack(ctx, P, 0.35, 0.78, 0.30, 0.34, 6 + t, 'y', 1);
    }));

    // 10. Пирамида из 6 толстых необработанных брёвен справа-спереди
    p.push(custom(0.68, 0.46, 0, function (ctx) {
      const lx = 0.68, ly = 0.46;
      drawPoly3(ctx, P, [[lx - 0.19, ly - 0.22, 0], [lx + 0.19, ly - 0.22, 0], [lx + 0.19, ly + 0.28, 0], [lx - 0.19, ly + 0.28, 0]], 'rgba(20,12,4,0.24)');
      const pyramid = [
        [-0.11, 0], [0.0, 0], [0.11, 0],
        [-0.055, 3.6], [0.055, 3.6],
        [0.0, 7.1]
      ];
      for (const lg of pyramid) {
        drawRoundLog(
          ctx, P,
          [lx + lg[0], ly - 0.22, 2.2 + lg[1]],
          [lx + lg[0], ly + 0.28, 2.2 + lg[1]],
          2.4, '#7a4a24', '#a86f3c', '#4a2910', '#e5ba7a'
        );
      }
    }));

    // 11. Пень с воткнутым топором, ручные пилы, топорик и разбросанные щепки на переднем плане
    p.push(custom(0.0, 0.94, 0, function (ctx) {
      const chips = [[-0.05, 0.83], [0.05, 0.81], [-0.11, 0.88], [0.10, 0.89], [-0.03, 0.91]];
      for (let i = 0; i < chips.length; i++) {
        const q = P(chips[i][0], chips[i][1], 0.3);
        ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate((i - 2) * 0.45);
        ctx.fillStyle = i % 2 ? '#ecc070' : '#d69944'; ctx.strokeStyle = INK; ctx.lineWidth = 0.5;
        ctx.fillRect(-3.2, -0.9, 6.4, 1.8); ctx.strokeRect(-3.2, -0.9, 6.4, 1.8);
        ctx.restore();
      }

      // ручная пила справа от пня
      const sw1 = P(0.18, 0.95, 0.4);
      ctx.save(); ctx.translate(sw1[0], sw1[1]); ctx.rotate(-0.42);
      ctx.fillStyle = '#aeb9c2'; ctx.strokeStyle = INK; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(-5, -1.1); ctx.lineTo(3.4, -1.7); ctx.lineTo(3.4, 1.2); ctx.lineTo(-5, 0.8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8d5324';
      ctx.fillRect(3.0, -1.9, 3.0, 3.5); ctx.strokeRect(3.0, -1.9, 3.0, 3.5);
      ctx.restore();

      // вторая ножовка ближе к пильному столу
      const sw2 = P(0.07, 0.84, 0.4);
      ctx.save(); ctx.translate(sw2[0], sw2[1]); ctx.rotate(1.1);
      ctx.fillStyle = '#aeb9c2'; ctx.strokeStyle = INK; ctx.lineWidth = 0.55;
      ctx.beginPath(); ctx.moveTo(-4.2, -0.85); ctx.lineTo(3.0, -1.25); ctx.lineTo(3.0, 0.95); ctx.lineTo(-4.2, 0.65); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8d5324'; ctx.fillRect(2.5, -1.4, 2.4, 2.7); ctx.strokeRect(2.5, -1.4, 2.4, 2.7);
      ctx.restore();

      // маленький топорик слева от пня
      const ha = P(-0.15, 0.94, 0.4);
      ctx.save(); ctx.translate(ha[0], ha[1]); ctx.rotate(0.4);
      ctx.strokeStyle = '#7d4b22'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-3.4, 1.7); ctx.lineTo(1.7, -1.7); ctx.stroke();
      ctx.fillStyle = '#a9b3bc'; ctx.strokeStyle = INK; ctx.lineWidth = 0.55;
      ctx.beginPath(); ctx.moveTo(0, -2.1); ctx.lineTo(3.0, -3.4); ctx.lineTo(3.4, 0); ctx.lineTo(0.4, -0.4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();

      // корявый пень с корнями
      const st = P(-0.02, 0.96, 0);
      ctx.fillStyle = 'rgba(20,12,4,0.26)';
      ctx.beginPath(); ctx.ellipse(st[0] + 0.8, st[1] + 1.2, 6.8, 3.0, 0, 0, TAU); ctx.fill();

      ctx.fillStyle = '#734520'; ctx.strokeStyle = INK; ctx.lineWidth = 0.78;
      ctx.beginPath();
      ctx.moveTo(st[0] - 6.0, st[1] + 1.2);
      ctx.quadraticCurveTo(st[0] - 4.0, st[1] - 1.2, st[0] - 3.8, st[1] - 4.6);
      ctx.lineTo(st[0] + 3.8, st[1] - 4.6);
      ctx.quadraticCurveTo(st[0] + 4.0, st[1] - 1.2, st[0] + 6.2, st[1] + 1.0);
      ctx.lineTo(st[0] + 2.6, st[1] + 0.5);
      ctx.lineTo(st[0] + 1.0, st[1] + 2.2);
      ctx.lineTo(st[0] - 1.5, st[1] + 0.7);
      ctx.lineTo(st[0] - 3.8, st[1] + 2.0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#e5b978'; ctx.strokeStyle = INK; ctx.lineWidth = 0.72;
      ctx.beginPath(); ctx.ellipse(st[0], st[1] - 4.6, 3.9, 1.9, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#a8743c'; ctx.lineWidth = 0.45;
      ctx.beginPath(); ctx.ellipse(st[0], st[1] - 4.6, 2.2, 1.0, 0, 0, TAU); ctx.stroke();

      // топор, воткнутый в пень
      ctx.fillStyle = '#b4c0ca'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(st[0] - 1.3, st[1] - 4.6);
      ctx.lineTo(st[0] - 2.2, st[1] - 8.2);
      ctx.lineTo(st[0] + 1.2, st[1] - 8.9);
      ctx.lineTo(st[0] + 1.5, st[1] - 5.2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(st[0] - 0.5, st[1] - 8.0); ctx.quadraticCurveTo(st[0] + 3.8, st[1] - 10.6, st[0] + 6.2, st[1] - 11.6); ctx.stroke();
      ctx.strokeStyle = '#b9783a'; ctx.lineWidth = 1.45;
      ctx.beginPath(); ctx.moveTo(st[0] - 0.5, st[1] - 8.0); ctx.quadraticCurveTo(st[0] + 3.8, st[1] - 10.6, st[0] + 6.2, st[1] - 11.6); ctx.stroke();
    }));

    return {
      prims: p,
      smoke: [[L.chimney.x + 0.04, L.chimney.y - 0.035, L.chimney.topZ + 1.5]],
      sawmills: [L],
      actors: [
        { x: -0.46, y: 0.54, act: 'sawyer', dir: 1, lumberjack: 'yellow' },
        { x: -0.64, y: 0.80, act: 'chop', dir: 1, lumberjack: 'red' }
      ]
    };
  }

  /* ======================== живая анимация лесопилки ======================== */
  function drawWaterwheelAnim(ctx, P, bx, by, sc, t, L) {
    const wh = L.wheel;
    const C = L.cabin;
    const state = computeWaterwheelState(t, wh);
    const wx0 = bx + wh.x * sc;
    const wx1 = bx + (wh.x + wh.thickness) * sc;
    const wy = by + wh.y * sc;
    const wz = wh.z * sc;
    const ry = wh.ry * sc;
    const rz = wh.rz * sc;
    const iry = ry * 0.78;
    const irz = rz * 0.78;

    const ptIn = (a, radScale) => P(wx0, wy + Math.cos(a) * ry * (radScale || 1), wz + Math.sin(a) * rz * (radScale || 1));
    const ptOut = (a, radScale) => P(wx1, wy + Math.cos(a) * ry * (radScale || 1), wz + Math.sin(a) * rz * (radScale || 1));

    // 1. Внутренний (задний) деревянный обод у стены
    const segs = 24;
    const inRing = [];
    for (let i = 0; i < segs; i++) inRing.push(ptIn((i / segs) * TAU, 1));
    drawPoly2(ctx, inRing, '#4a2b13', INK, 0.9 * sc);

    // 2. Внутренняя тёмная полость колеса
    const drumPts = [];
    for (let i = 0; i < segs; i++) drumPts.push(ptIn((i / segs) * TAU, 0.76));
    drawPoly2(ctx, drumPts, '#361e0c');

    // 3. Боковая цилиндрическая стенка барабана + 12 вращающихся лопастей
    const sortedPaddles = state.paddles.slice().sort((a, b) => a.order - b.order);
    const stepA = TAU / (wh.paddles || 12);
    for (const pd of sortedPaddles) {
      const a0 = pd.angle;
      const a1 = pd.angle + stepA * 0.88;
      const lit = pd.sin > 0.15;
      const bandCol = lit ? '#a36b36' : pd.sin > -0.35 ? '#7c4c23' : '#583316';
      drawPoly2(ctx, [ptIn(a0, 0.99), ptIn(a1, 0.99), ptOut(a1, 0.99), ptOut(a0, 0.99)], bandCol, INK, 0.72 * sc);

      const padCol = lit ? '#bf8346' : '#6c411d';
      drawPoly2(ctx, [ptIn(a0, 0.82), ptIn(a0, 1.05), ptOut(a0, 1.05), ptOut(a0, 0.82)], padCol, INK, 0.68 * sc);
    }

    // 4. Внешний передний деревянный обод (кольцо с вырезом)
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const q = ptOut((i / segs) * TAU, 1.0);
      if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]);
    }
    ctx.closePath();
    for (let i = segs; i >= 0; i--) {
      const q = ptOut((i / segs) * TAU, 0.78);
      if (i === segs) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]);
    }
    ctx.closePath();
    ctx.fillStyle = L.tier >= 2 ? '#b57b3d' : '#966130';
    ctx.fill('evenodd');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.95 * sc;
    ctx.stroke();

    if (L.tier >= 1) {
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const q = ptOut((i / segs) * TAU, 0.90);
        if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]);
      }
      ctx.strokeStyle = L.tier >= 2 ? '#e6b84c' : '#555d66';
      ctx.lineWidth = 0.95 * sc;
      ctx.stroke();
    }
    ctx.restore();

    // 5. 6 вращающихся спиц
    const hub = P(wx1 + 0.006 * sc, wy, wz);
    for (const sp of state.spokes) {
      const rim = P(wx1, wy + sp.cos * iry * 1.04, wz + sp.sin * irz * 1.04);
      const dx = rim[0] - hub[0], dy = rim[1] - hub[1];
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * 1.45 * sc, ny = (dx / len) * 1.45 * sc;
      drawPoly2(ctx, [
        [hub[0] - nx, hub[1] - ny],
        [rim[0] - nx * 0.8, rim[1] - ny * 0.8],
        [rim[0] + nx * 0.8, rim[1] + ny * 0.8],
        [hub[0] + nx, hub[1] + ny]
      ], '#8c582b', INK, 0.68 * sc);
    }

    // 6. Центральная ступица
    ctx.fillStyle = '#5c3718'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85 * sc;
    ctx.beginPath(); ctx.ellipse(hub[0], hub[1], 3.1 * sc, 3.8 * sc, -0.35, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = L.tier >= 2 ? '#e6b84c' : '#b88248';
    ctx.beginPath(); ctx.ellipse(hub[0] + 0.5 * sc, hub[1], 1.6 * sc, 2.0 * sc, -0.35, 0, TAU); ctx.fill(); ctx.stroke();

    // 7. Карнизный свес крыши поверх самой верхней кромки колеса (колесо естественно сидит под крышей!)
    const rxR = bx + (C.cx + C.w / 2 + 0.12) * sc;
    const rxM = bx + (C.cx + C.w / 2 + 0.02) * sc;
    const ryA = by + (wh.y - wh.ry * 0.95) * sc;
    const ryB = by + (wh.y + wh.ry * 0.95) * sc;
    const eaveZ = (C.wallTop - 2.6) * sc;
    const upZ = (C.wallTop + 1.0) * sc;
    drawPoly3(ctx, P, [
      [rxM, ryA, upZ], [rxM, ryB, upZ], [rxR, ryB, eaveZ], [rxR, ryA, eaveZ]
    ], '#c84220', INK, 0.8 * sc);
    drawPoly3(ctx, P, [
      [rxR, ryA, eaveZ], [rxR, ryB, eaveZ], [rxR, ryB, eaveZ - 1.8 * sc], [rxR, ryA, eaveZ - 1.8 * sc]
    ], '#6b3b17', INK, 0.75 * sc);

    // 8. Живая пена и падающие капли воды у нижней части колеса
    const baseWater = P(wx1 + 0.02 * sc, wy, 1.0 * sc);
    ctx.fillStyle = 'rgba(185,232,255,0.6)';
    const foamW = (5.8 + Math.sin(t * 7) * 1.4) * sc;
    ctx.beginPath(); ctx.ellipse(baseWater[0], baseWater[1], foamW, 1.8 * sc, -0.3, 0, TAU); ctx.fill();

    for (const dr of state.drops) {
      const dp = P(wx1 + 0.015 * sc, wy + dr.offsetY * sc, dr.dropZ * sc);
      ctx.fillStyle = 'rgba(200,240,255,' + dr.alpha.toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(dp[0], dp[1], 1.0 * sc, 0, TAU); ctx.fill();
    }
  }

  function drawSawbenchAnim(ctx, P, bx, by, sc, t, L, env) {
    const sw = L.saw;
    const state = computeSawState(t);
    const sx = bx + sw.x * sc;
    const sy = by + sw.y * sc;
    const sz = sw.z * sc;
    const R = sw.radius * sc;
    const c = P(sx, sy, sz);

    // 1. Вращающийся стальной диск циркулярной пилы (в плоскости верстака вдоль оси x)
    ctx.save();
    ctx.translate(c[0], c[1]);
    ctx.transform(0.95, 0.42, 0, 1, 0, 0);

    // ореол вращения
    ctx.fillStyle = 'rgba(220,235,245,0.22)';
    ctx.beginPath(); ctx.arc(0, 0, R * 1.14, 0, TAU); ctx.fill();

    // зубья пилы
    const nTeeth = sw.teeth || 18;
    ctx.fillStyle = '#dce5ec';
    ctx.strokeStyle = '#3c4954';
    ctx.lineWidth = 0.65 * sc;
    ctx.beginPath();
    for (let i = 0; i < nTeeth; i++) {
      const a0 = state.bladeAngle + (i / nTeeth) * TAU;
      const a1 = a0 + (0.55 / nTeeth) * TAU;
      const a2 = a0 + (1.0 / nTeeth) * TAU;
      const rIn = R * 0.86, rOut = R * 1.14;
      if (i === 0) ctx.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
      ctx.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
      ctx.lineTo(Math.cos(a2) * rIn, Math.sin(a2) * rIn);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // стальное полотно диска с бликом
    const gr = ctx.createRadialGradient(-R * 0.25, -R * 0.25, R * 0.1, 0, 0, R);
    gr.addColorStop(0, '#f3f8fc');
    gr.addColorStop(0.6, '#b8c6d2');
    gr.addColorStop(1, '#7a8a96');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.86, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#33404b'; ctx.lineWidth = 0.7 * sc; ctx.stroke();

    // динамический блеск вращения
    ctx.strokeStyle = 'rgba(255,255,255,0.58)';
    ctx.lineWidth = 0.8 * sc;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.56, state.bladeAngle, state.bladeAngle + 1.2);
    ctx.stroke();

    ctx.fillStyle = '#48525b';
    ctx.beginPath(); ctx.arc(0, 0, R * 0.22, 0, TAU); ctx.fill();
    ctx.fillStyle = '#d5dfe6';
    ctx.beginPath(); ctx.arc(0, 0, R * 0.09, 0, TAU); ctx.fill();
    ctx.restore();

    // 2. Передняя половина столешницы верстака (диск торчит из прорези стола!)
    const bx0 = bx - 0.18 * sc, bx1 = bx + 0.28 * sc;
    const byM = sy + 0.008 * sc, by1 = by + 0.65 * sc;
    const bz = sw.benchZ * sc;
    drawPoly3(ctx, P, [[bx0, byM, bz], [bx1, byM, bz], [bx1, by1, bz], [bx0, by1, bz]], '#c27f3c', INK, 0.78 * sc);
    drawPoly3(ctx, P, [[bx0, by1, bz - 1.5 * sc], [bx1, by1, bz - 1.5 * sc], [bx1, by1, bz], [bx0, by1, bz]], '#8c5322', INK, 0.78 * sc);

    // 3. Подаваемое бревно на столе (медленно скользит через пилу с вибрацией)
    const slideX = 0.11 - state.feed * 0.19;
    const jitZ = state.jitter * sc;
    const logX0 = bx + (slideX - 0.14) * sc;
    const logX1 = bx + (slideX + 0.14) * sc;
    const logY = by + 0.59 * sc;
    const logZ = bz + 1.65 * sc + jitZ;
    drawRoundLog(ctx, P, [logX0, logY, logZ], [logX1, logY, logZ], 1.95 * sc, '#835027', '#b17742', '#4f2c12', '#e8be80');
    if (state.feed > 0.22) {
      const pxA = bx + (sw.x - 0.025 - (state.feed - 0.22) * 0.19) * sc;
      const pxB = bx + (sw.x - 0.008) * sc;
      drawPoly3(ctx, P, [[pxA, logY - 0.015 * sc, bz + 0.65 * sc], [pxB, logY - 0.015 * sc, bz + 0.65 * sc], [pxB, logY + 0.05 * sc, bz + 0.65 * sc], [pxA, logY + 0.05 * sc, bz + 0.65 * sc]], '#f3c674', INK, 0.6 * sc);
    }

    // 4. Горка свежих золотых опилок на левом краю верстака
    const sdT = P(bx - 0.10 * sc, by + 0.60 * sc, bz + 0.5 * sc);
    ctx.fillStyle = '#f6d272'; ctx.strokeStyle = INK; ctx.lineWidth = 0.55 * sc;
    ctx.beginPath();
    ctx.moveTo(sdT[0] - 3.4 * sc, sdT[1] + 0.7 * sc);
    ctx.quadraticCurveTo(sdT[0], sdT[1] - 2.6 * sc, sdT[0] + 3.6 * sc, sdT[1] + 0.7 * sc);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // 5. Крыша переднего навеса рисуется ПОВЕРХ диска пилы — пила физически находится ПОД навесом!
    drawPorchCanopy(ctx, P, bx, by, sc, L);

    // 6. Летящие золотистые опилки от вращающихся зубьев пилы (поверх всего для живости)
    const sprayOrigin = P(sx, sy + 0.02 * sc, sz + 1.8 * sc);
    for (const pt of state.sawdust) {
      ctx.fillStyle = 'rgba(255,222,126,' + pt.alpha.toFixed(2) + ')';
      ctx.fillRect(sprayOrigin[0] + pt.dx * sc, sprayOrigin[1] + pt.dy * sc, pt.size * sc, pt.size * sc);
    }
    if (state.cutting && env && env.spark && Math.random() < 0.16) {
      env.spark(sprayOrigin[0], sprayOrigin[1], '#f3cb74', 1);
    }
  }

  function drawHorseAnim(ctx, P, bx, by, sc, t, L) {
    const h = L.horse;
    const idle = computeHorseIdle(t);
    const p = P(bx + h.x * sc, by + h.y * sc, 0);

    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.scale(sc * 0.84, sc * 0.84);

    // тень под конём
    ctx.fillStyle = 'rgba(20,12,4,0.22)';
    ctx.beginPath(); ctx.ellipse(0, 0.8, 9.8, 3.2, 0, 0, TAU); ctx.fill();

    // ноги коня (смотрит влево-вниз вдоль оглобель)
    const legs = [
      { x: 4.2, y: -0.2, lift: 0, col: '#5c3416' },
      { x: 6.0, y: 0.4, lift: 0, col: '#7c4822' },
      { x: -3.0, y: 0.4, lift: idle.hoofLift, col: '#5c3416' },
      { x: -5.2, y: 1.0, lift: 0, col: '#7c4822' }
    ];
    ctx.lineCap = 'round';
    for (const lg of legs) {
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(lg.x, -7.0); ctx.lineTo(lg.x - lg.lift * 0.4, lg.y - lg.lift); ctx.stroke();
      ctx.strokeStyle = lg.col; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(lg.x, -7.0); ctx.lineTo(lg.x - lg.lift * 0.4, lg.y - lg.lift); ctx.stroke();
      ctx.fillStyle = '#24140a';
      ctx.fillRect(lg.x - 1.0 - lg.lift * 0.4, lg.y - 1.0 - lg.lift, 2.1, 1.1);
    }

    ctx.translate(0, idle.breath);

    // хвост
    ctx.fillStyle = '#3b210e'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(6.6, -10.0);
    ctx.quadraticCurveTo(10.0 + idle.tailSwish * 0.6, -7.2, 9.2 + idle.tailSwish, -3.2);
    ctx.lineTo(7.8 + idle.tailSwish * 0.8, -3.8);
    ctx.quadraticCurveTo(8.3 + idle.tailSwish * 0.4, -7.0, 6.0, -8.8);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // туловище лошади
    const bodyGrad = ctx.createLinearGradient(0, -13, 0, -5);
    bodyGrad.addColorStop(0, '#b5743c');
    bodyGrad.addColorStop(0.55, '#8c5124');
    bodyGrad.addColorStop(1, '#5e3415');
    ctx.fillStyle = bodyGrad; ctx.strokeStyle = INK; ctx.lineWidth = 0.88;
    ctx.beginPath(); ctx.ellipse(0.6, -9.0, 7.2, 3.8, -0.06, 0, TAU); ctx.fill(); ctx.stroke();

    // упряжь и хомут
    ctx.strokeStyle = '#4a2a12'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-4.5, -12.0); ctx.quadraticCurveTo(-3.2, -9.2, -4.4, -6.2); ctx.stroke();
    ctx.strokeStyle = '#d4a04a'; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(-4.4, -10.0); ctx.lineTo(3.4, -8.8); ctx.stroke();

    // шея и кивающая голова (направлена вниз-влево)
    ctx.save();
    ctx.translate(-4.4, -10.0);
    ctx.rotate(idle.headNod * 0.045);
    ctx.fillStyle = '#995c2b'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(0.8, 1.4);
    ctx.lineTo(-2.4, -4.8);
    ctx.lineTo(-5.0, -3.6);
    ctx.lineTo(-2.6, 2.0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // морда
    ctx.fillStyle = '#8c5124';
    ctx.beginPath(); ctx.ellipse(-5.2, -2.6, 3.0, 1.7, -0.75, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8cba0';
    ctx.beginPath(); ctx.ellipse(-6.3, -1.4, 1.0, 0.65, -0.7, 0, TAU); ctx.fill();
    ctx.fillStyle = '#180e08';
    ctx.beginPath(); ctx.arc(-4.6, -3.7, 0.6, 0, TAU); ctx.fill();

    // уши
    ctx.fillStyle = '#8c5124'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(-3.0, -4.8); ctx.lineTo(-3.6 - idle.earTwitch * 0.4, -7.1); ctx.lineTo(-2.0, -5.2);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // грива
    ctx.fillStyle = '#3a200e';
    ctx.beginPath();
    ctx.moveTo(-2.2, -5.0); ctx.lineTo(0.8, 0.2); ctx.lineTo(2.0, -0.4); ctx.lineTo(-1.2, -5.4);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  function drawChimneySmokeAnim(ctx, P, bx, by, sc, t, L) {
    const ch = L.chimney;
    const mouth = P(bx + (ch.x + 0.04) * sc, by + (ch.y - 0.035) * sc, (ch.topZ + 0.8) * sc);
    const wisps = computeChimneyWisps(t);
    for (const w of wisps) {
      const x = mouth[0] + w.ox * sc;
      const y = mouth[1] + w.oy * sc;
      const r = w.r * sc;
      const g = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, 0, x, y, r);
      g.addColorStop(0, 'rgba(245,242,235,' + (w.alpha * 1.1).toFixed(2) + ')');
      g.addColorStop(0.65, 'rgba(218,214,206,' + (w.alpha * 0.75).toFixed(2) + ')');
      g.addColorStop(1, 'rgba(200,196,190,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
  }

  function drawSawmillAnim(ctx, L, bx, by, sc, t, P, env) {
    drawHorseAnim(ctx, P, bx, by, sc, t, L);
    drawWaterwheelAnim(ctx, P, bx, by, sc, t, L);
    drawSawbenchAnim(ctx, P, bx, by, sc, t, L, env);
    drawChimneySmokeAnim(ctx, P, bx, by, sc, t, L);
  }

  return {
    getLumbermillLayout: getLumbermillLayout,
    computeWaterwheelState: computeWaterwheelState,
    computeSawState: computeSawState,
    computeHorseIdle: computeHorseIdle,
    computeChimneyWisps: computeChimneyWisps,
    build: buildLumbermill,
    drawAnim: drawSawmillAnim
  };
});
