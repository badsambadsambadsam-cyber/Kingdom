/*
 * Королевства — детализированная и анимированная «Сторожевая башня».
 * Коническая каменная башня из разноцветных валунов с арочной окованной дверью,
 * деревянным крыльцом и двумя факелами, нависающий деревянный второй ярус на консолях
 * с боковой пристройкой под синей черепицей и анимированным подъёмником-лебёдкой,
 * открытая смотровая площадка с дозорным, раскачивающимся бронзовым колоколом,
 * стойкой копий, щитами и двумя угловыми факелами, пирамидальная синяя черепичная
 * крыша с металлическим навершием и развевающимся геральдическим знаменем.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.WatchtowerArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#24140b';

  /* ======================== чистая математика анимаций ======================== */
  function getWatchtowerLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));
    const stoneH = 44 + t * 3;
    const midH = 21 + t * 1.5;
    const midTop = stoneH + midH;
    const deckH = 33 + t * 1.5;
    const roofBase = midTop + deckH;
    const roofH = 33 + t * 2;
    const peakZ = roofBase + roofH;
    const finialZ = peakZ + 8;
    const flagTopZ = finialZ + 20;

    const rBot = 0.61;
    const rTop = 0.43;
    const midR = 0.47;
    const deckR = 0.54;
    const roofR = 0.66;
    const railH = 10.5;

    return {
      tier: t,
      stone: { rBot: rBot, rTop: rTop, h: stoneH, courses: 6 },
      mid: { r: midR, z0: stoneH, z1: midTop, h: midH },
      bay: { x0: -0.24, x1: 0.14, y0: midR - 0.02, y1: midR + 0.18, z0: stoneH + 2.8, z1: midTop - 2.2 },
      deck: { r: deckR, z0: midTop, z1: roofBase, railH: railH },
      roof: { r: roofR, z0: roofBase, peakZ: peakZ, finialZ: finialZ, flagTopZ: flagTopZ },
      bell: { x: 0.02, y: 0.02, pivotZ: roofBase - 8.0, drop: 15.0 },
      sentry: { x: -0.22, y: 0.24, z: midTop + 1.5 },
      hoist: {
        beamX: midR + 0.04,
        beamY: -midR + 0.06,
        pulleyX: midR + 0.19,
        pulleyY: -midR - 0.05,
        pulleyZ: midTop - 2.0,
        minDrop: 18.0,
        maxDrop: 29.0
      },
      torches: [
        // 2 нижних факела по бокам от арочной двери (+x грань)
        { x: rBot * 0.72, y: 0.34, z: 16.5, kind: 'wall' },
        { x: rBot * 0.80, y: -0.28, z: 17.5, kind: 'wall' },
        // 2 верхних угловых факела на перилах смотровой площадки
        { x: -deckR - 0.03, y: deckR + 0.03, z: midTop + railH + 5.5, kind: 'post' },
        { x: deckR + 0.03, y: -deckR - 0.03, z: midTop + railH + 5.5, kind: 'post' }
      ],
      shields: [
        { face: 'y', x: -0.14, y: deckR + 0.04, z: midTop + railH * 0.45 },
        { face: 'x', x: deckR + 0.04, y: -0.14, z: midTop + railH * 0.45 }
      ]
    };
  }

  function computeFlagWave(t) {
    return {
      wave1: Math.sin(t * 3.8) * 2.2,
      wave2: Math.sin(t * 3.8 - 1.35) * 3.2,
      wave3: Math.sin(t * 3.8 - 2.65) * 3.8,
      flutter: Math.sin(t * 8.4) * 0.75
    };
  }

  function computeTorchFlicker(t) {
    const out = [];
    for (let i = 0; i < 4; i++) {
      const ph = i * 1.9;
      const intensity = 0.82 + Math.sin(t * 9.3 + ph) * 0.12 + Math.sin(t * 16.7 + ph * 1.7) * 0.07;
      const sway = Math.sin(t * 7.8 + ph) * 1.3 + Math.sin(t * 14.1 + ph) * 0.5;
      const height = 6.2 + Math.sin(t * 11.4 + ph) * 1.4 + Math.cos(t * 19.2 + ph) * 0.6;
      out.push({ intensity: intensity, sway: sway, height: height });
    }
    return out;
  }

  function computeBellSwing(t) {
    // Мерное покачивание на ветру + периодический короткий дозорный звон
    const cycle = (t * 0.14) % 1;
    const ringing = cycle > 0.78 && cycle < 0.94;
    const ringEnv = ringing ? Math.sin(((cycle - 0.78) / 0.16) * Math.PI) : 0;
    const angle = Math.sin(t * 1.8) * 0.055 + Math.sin(t * 7.2) * 0.18 * ringEnv;
    const clapper = angle * 1.35 + Math.sin(t * 7.2 - 0.5) * 0.08 * ringEnv;
    return { angle: angle, clapper: clapper, ringing: ringing };
  }

  function computeHoistState(t) {
    // Плавный подъём и спуск корзины с припасами + лёгкое раскачивание на ветру
    const phase = (Math.sin(t * 0.52) + 1) * 0.5; // 0..1
    const dropFrac = 0.25 + phase * 0.75; // 0.25..1.0
    const wheelAngle = phase * Math.PI * 3.2;
    const sway = Math.sin(t * 1.65) * 1.55 + Math.sin(t * 3.1) * 0.4;
    return { dropFrac: dropFrac, wheelAngle: wheelAngle, sway: sway };
  }

  function computeSentryState(t) {
    // Дозорный осматривает окрестности влево-вправо, дышит, моргает и изредка вскидывает копьё
    const scanWave = Math.sin(t * 0.55);
    const lookDir = scanWave >= -0.15 ? 1 : -1;
    const breath = Math.sin(t * 2.4) * 0.45;
    const blink = ((t * 0.95) % 4.3) < 0.14;
    const alertCycle = (t * 0.19) % 1;
    const spearLift = alertCycle > 0.72 && alertCycle < 0.88
      ? Math.sin(((alertCycle - 0.72) / 0.16) * Math.PI) * 2.4
      : 0;
    const mouthOpen = alertCycle > 0.74 && alertCycle < 0.85 && Math.sin(t * 14) > 0;
    return {
      lookDir: lookDir,
      breath: breath,
      blink: blink,
      spearLift: spearLift,
      mouthOpen: mouthOpen
    };
  }

  /* ======================== вспомогательные утилиты рисования ======================== */
  function drawPoly3(ctx, P, pts3, fill, stroke, lw) {
    ctx.beginPath();
    for (let i = 0; i < pts3.length; i++) {
      const q = P(pts3[i][0], pts3[i][1], pts3[i][2]);
      if (i) ctx.lineTo(q[0], q[1]);
      else ctx.moveTo(q[0], q[1]);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw != null ? lw : 0.85;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }

  function drawLine3(ctx, P, a, b, col, lw) {
    const p0 = P(a[0], a[1], a[2]);
    const p1 = P(b[0], b[1], b[2]);
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.lineTo(p1[0], p1[1]);
    ctx.stroke();
  }

  function shadeHex(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + Math.round(amt * 255)));
    const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + Math.round(amt * 255)));
    const b = Math.max(0, Math.min(255, (n & 255) + Math.round(amt * 255)));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function stonePoint(r, ang, z) {
    return [Math.cos(ang) * r, Math.sin(ang) * r, z];
  }

  /* ======================== 1. Каменное основание башни ======================== */
  function drawStoneBase(ctx, P, L, rnd, hash) {
    const st = L.stone;
    const rand = rnd(hash('wt-stones-' + L.tier));
    const courses = st.courses;
    const sides = 10;

    // Тень под основанием
    const sh = P(0.05, 0.05, 0);
    ctx.fillStyle = 'rgba(20,12,4,0.22)';
    ctx.beginPath();
    ctx.ellipse(sh[0], sh[1] + 2, 26, 13.5, 0, 0, TAU);
    ctx.fill();

    // Палитра булыжников: серые сланцы и выразительный тёплый охристый песчаник как на референсе
    const stonePalette = [
      '#93989c', '#7f848a', '#a6a9ab', '#73787e',
      '#b4936d', '#9e805e', '#8c9094', '#be9f79', '#8a745b'
    ];

    const courseZ = [];
    for (let c = 0; c <= courses; c++) {
      const k = c / courses;
      const eased = Math.pow(k, 0.86);
      courseZ.push(eased * st.h);
    }

    for (let c = 0; c < courses; c++) {
      const z0 = courseZ[c];
      const z1 = courseZ[c + 1];
      const k0 = z0 / st.h;
      const k1 = z1 / st.h;
      const r0 = st.rBot + (st.rTop - st.rBot) * k0;
      const r1 = st.rBot + (st.rTop - st.rBot) * k1;
      const stagger = (c % 2) * (Math.PI / sides);

      const blocks = [];
      for (let s = 0; s < sides; s++) {
        const a0 = -Math.PI * 0.55 + (s / sides) * TAU + stagger;
        const a1 = -Math.PI * 0.55 + ((s + 1) / sides) * TAU + stagger;
        const am = (a0 + a1) * 0.5;
        const d = Math.cos(am) + Math.sin(am);
        if (d < -0.58) continue;
        blocks.push({ a0: a0, a1: a1, am: am, d: d, idx: s });
      }
      blocks.sort((a, b) => a.d - b.d);

      for (const b of blocks) {
        const bulge0 = c === 0 ? 1.07 + rand() * 0.06 : 1.0 + rand() * 0.03;
        const bulge1 = c === 0 ? 1.03 + rand() * 0.03 : 1.0 + rand() * 0.025;
        const p00 = stonePoint(r0 * bulge0, b.a0, z0);
        const p10 = stonePoint(r0 * bulge0, b.a1, z0);
        const p11 = stonePoint(r1 * bulge1, b.a1, z1);
        const p01 = stonePoint(r1 * bulge1, b.a0, z1);

        const light = Math.sin(b.am - 0.55);
        const base = stonePalette[Math.floor(rand() * stonePalette.length)];
        const col = shadeHex(base, light * 0.12 - (1 - k0) * 0.04);

        const s00 = P(p00[0], p00[1], p00[2]);
        const s10 = P(p10[0], p10[1], p10[2]);
        const s11 = P(p11[0], p11[1], p11[2]);
        const s01 = P(p01[0], p01[1], p01[2]);

        // Слегка скруглённый булыжник (органический контур вместо сухой сетки)
        const lerpPt = (a, b2, f) => [a[0] + (b2[0] - a[0]) * f, a[1] + (b2[1] - a[1]) * f];
        const rndness = c === 0 ? 0.22 : 0.16;
        ctx.fillStyle = col;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.98;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        const m0 = lerpPt(s00, s10, rndness);
        ctx.moveTo(m0[0], m0[1]);
        const e0 = lerpPt(s00, s10, 1 - rndness), e1 = lerpPt(s10, s11, rndness);
        ctx.lineTo(e0[0], e0[1]); ctx.quadraticCurveTo(s10[0], s10[1], e1[0], e1[1]);
        const e2 = lerpPt(s10, s11, 1 - rndness), e3 = lerpPt(s11, s01, rndness);
        ctx.lineTo(e2[0], e2[1]); ctx.quadraticCurveTo(s11[0], s11[1], e3[0], e3[1]);
        const e4 = lerpPt(s11, s01, 1 - rndness), e5 = lerpPt(s01, s00, rndness);
        ctx.lineTo(e4[0], e4[1]); ctx.quadraticCurveTo(s01[0], s01[1], e5[0], e5[1]);
        const e6 = lerpPt(s01, s00, 1 - rndness);
        ctx.lineTo(e6[0], e6[1]); ctx.quadraticCurveTo(s00[0], s00[1], m0[0], m0[1]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Верхний светлый блик-фаска на камне
        ctx.strokeStyle = 'rgba(255,248,234,0.32)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(s01[0] + (s00[0] - s01[0]) * 0.2, s01[1] + (s00[1] - s01[1]) * 0.2);
        ctx.lineTo(s11[0] + (s10[0] - s11[0]) * 0.2, s11[1] + (s10[1] - s11[1]) * 0.2);
        ctx.stroke();

        // Тёмная нижняя грань камня
        ctx.strokeStyle = 'rgba(28,18,10,0.3)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(s00[0] + (s01[0] - s00[0]) * 0.16, s00[1] + (s01[1] - s00[1]) * 0.16);
        ctx.lineTo(s10[0] + (s11[0] - s10[0]) * 0.16, s10[1] + (s11[1] - s10[1]) * 0.16);
        ctx.stroke();
      }
    }

    // 3 каменных бойницы-окошка (два слева-спереди, одно сверху справа-спереди)
    drawStoneEmbrasure(ctx, P, L, 1.56, 15.0, 7.5); // нижнее левое
    drawStoneEmbrasure(ctx, P, L, 1.48, 33.0, 7.0); // верхнее левое
    drawStoneEmbrasure(ctx, P, L, 0.28, 33.5, 7.0); // верхнее правое над входом
  }

  function drawStoneEmbrasure(ctx, P, L, ang, zMid, h) {
    const st = L.stone;
    const rAt = (z) => st.rBot + (st.rTop - st.rBot) * (z / st.h) + 0.02;
    const da = 0.17;
    const z0 = zMid - h * 0.5;
    const z1 = zMid + h * 0.5;
    const r0 = rAt(z0), r1 = rAt(z1);

    // Каменное обрамление (перемычка, подоконник, боковые камни)
    const padA = 0.08, padZ = 2.0;
    drawPoly3(ctx, P, [
      stonePoint(r0, ang - da - padA, z0 - padZ),
      stonePoint(r0, ang + da + padA, z0 - padZ),
      stonePoint(r1, ang + da + padA, z1 + padZ),
      stonePoint(r1, ang - da - padA, z1 + padZ)
    ], '#989a9b', INK, 0.9);

    // Глубокий тёмный проём бойницы
    drawPoly3(ctx, P, [
      stonePoint(r0 + 0.008, ang - da, z0),
      stonePoint(r0 + 0.008, ang + da, z0),
      stonePoint(r1 + 0.008, ang + da, z1),
      stonePoint(r1 + 0.008, ang - da, z1)
    ], '#1c140e', INK, 0.85);

    // Боковая освещённая грань внутри откоса
    drawPoly3(ctx, P, [
      stonePoint(r0 + 0.008, ang - da, z0),
      stonePoint(r0 + 0.008, ang - da * 0.35, z0 + 0.8),
      stonePoint(r1 + 0.008, ang - da * 0.35, z1 - 0.5),
      stonePoint(r1 + 0.008, ang - da, z1)
    ], '#5c554c');
  }

  /* ======================== 2. Арочная входная дверь и деревянные ступени ======================== */
  function drawEntranceDoorAndStairs(ctx, P, L) {
    const st = L.stone;
    const dx = st.rBot * 0.87; // плоскость двери на +x грани
    const cy = 0.04;
    const hw = 0.20;
    const dh = 18.0;

    // Каменный арочный портал (веер клинчатых камней-вуссуаров)
    const archPtsOuter = [];
    const archPtsInner = [];
    const segs = 7;
    for (let i = 0; i <= segs; i++) {
      const a = Math.PI * (1 - i / segs); // от pi (+y левый край) к 0 (-y правый край)
      const yyIn = cy + Math.cos(a) * hw;
      const zzIn = dh - 5.5 + Math.sin(a) * 6.0;
      const yyOut = cy + Math.cos(a) * (hw + 0.09);
      const zzOut = dh - 5.5 + Math.sin(a) * 8.6;
      archPtsInner.push([dx + 0.02, yyIn, zzIn]);
      archPtsOuter.push([dx + 0.02, yyOut, zzOut]);
    }

    // Боковые каменные косяки портала
    drawPoly3(ctx, P, [
      [dx + 0.01, cy + hw, 0], [dx + 0.01, cy + hw + 0.09, 0],
      [dx + 0.01, cy + hw + 0.09, dh - 5.5], [dx + 0.01, cy + hw, dh - 5.5]
    ], '#9c9ea0', INK, 0.9);
    drawPoly3(ctx, P, [
      [dx + 0.01, cy - hw - 0.09, 0], [dx + 0.01, cy - hw, 0],
      [dx + 0.01, cy - hw, dh - 5.5], [dx + 0.01, cy - hw - 0.09, dh - 5.5]
    ], '#7c8085', INK, 0.9);

    // Дубовая арочная дверь
    const doorPoly = [[dx + 0.015, cy + hw, 0], [dx + 0.015, cy - hw, 0]];
    for (let i = segs; i >= 0; i--) doorPoly.push(archPtsInner[i]);
    drawPoly3(ctx, P, doorPoly, '#7c481f', INK, 0.9);

    // Вертикальные доски двери
    for (let k = -0.6; k <= 0.61; k += 0.4) {
      const yy = cy + hw * k;
      const topZ = dh - 5.5 + Math.sqrt(Math.max(0, 1 - k * k)) * 5.8;
      drawLine3(ctx, P, [dx + 0.022, yy, 1.0], [dx + 0.022, yy, topZ], 'rgba(36,18,8,0.65)', 0.75);
    }

    // Две железные окованные полосы с заклёпками
    [6.5, 11.8].forEach((hz) => {
      drawPoly3(ctx, P, [
        [dx + 0.024, cy - hw * 0.92, hz - 0.8],
        [dx + 0.024, cy + hw * 0.92, hz - 0.8],
        [dx + 0.024, cy + hw * 0.92, hz + 0.9],
        [dx + 0.024, cy - hw * 0.92, hz + 0.9]
      ], '#555e68', INK, 0.65);
    });

    // Железное дверное кольцо
    const ringP = P(dx + 0.03, cy - hw * 0.36, 9.2);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.arc(ringP[0], ringP[1], 1.8, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#aeb7c2'; ctx.lineWidth = 0.95;
    ctx.beginPath(); ctx.arc(ringP[0], ringP[1], 1.8, 0, TAU); ctx.stroke();

    // Клинчатые камни арки поверх дверного контура
    for (let i = 0; i < segs; i++) {
      const col = i % 2 === 0 ? '#a2a5a8' : '#8d8c84';
      drawPoly3(ctx, P, [archPtsInner[i], archPtsOuter[i], archPtsOuter[i + 1], archPtsInner[i + 1]], col, INK, 0.85);
    }

    // Выступающее 3-ступенчатое деревянное крыльцо перед дверью (+x)
    const sx0 = dx + 0.02;
    const sw = hw * 0.92;
    const steps = [
      { x0: sx0, x1: sx0 + 0.14, z: 4.0 },
      { x0: sx0 + 0.12, x1: sx0 + 0.25, z: 2.5 },
      { x0: sx0 + 0.23, x1: sx0 + 0.36, z: 1.1 }
    ];
    for (const s of steps) {
      // подступенок
      drawPoly3(ctx, P, [
        [s.x1, cy - sw, s.z - 1.3], [s.x1, cy + sw, s.z - 1.3],
        [s.x1, cy + sw, s.z], [s.x1, cy - sw, s.z]
      ], '#7a471d', INK, 0.75);
      // ступенька сверху
      drawPoly3(ctx, P, [
        [s.x0, cy - sw, s.z], [s.x1, cy - sw, s.z],
        [s.x1, cy + sw, s.z], [s.x0, cy + sw, s.z]
      ], '#b87b3e', INK, 0.8);
    }
    // Боковые косоуры крыльца
    drawPoly3(ctx, P, [
      [sx0, cy + sw, 4.2], [sx0 + 0.38, cy + sw, 0],
      [sx0 + 0.32, cy + sw, 0], [sx0, cy + sw, 2.2]
    ], '#8f5525', INK, 0.8);
    drawPoly3(ctx, P, [
      [sx0, cy - sw, 4.2], [sx0 + 0.38, cy - sw, 0],
      [sx0 + 0.32, cy - sw, 0], [sx0, cy - sw, 2.2]
    ], '#6e3f18', INK, 0.75);

    // Кованые кронштейны нижних факелов по бокам арки
    for (let i = 0; i < 2; i++) {
      const tr = L.torches[i];
      drawLine3(ctx, P, [tr.x - 0.06, tr.y, tr.z - 5.2], [tr.x, tr.y, tr.z - 5.2], '#4b535c', 1.6);
      drawLine3(ctx, P, [tr.x - 0.02, tr.y, tr.z - 7.5], [tr.x, tr.y, tr.z - 1.0], '#6e401a', 2.2);
      drawLine3(ctx, P, [tr.x - 0.02, tr.y, tr.z - 7.5], [tr.x, tr.y, tr.z - 1.0], '#9e622d', 1.1);
    }
  }

  /* ======================== 3. Деревянный второй ярус на консолях и боковая пристройка ======================== */
  function drawMidTimberStory(ctx, P, L) {
    const md = L.mid;
    const r = md.r;
    const z0 = md.z0;
    const z1 = md.z1;

    // Консольные балки под свесом деревянного яруса (по 3 на каждой видимой грани)
    [-0.28, 0.0, 0.28].forEach((pos) => {
      // +y грань (лево-перед)
      drawPoly3(ctx, P, [
        [pos - 0.055, r - 0.04, z0 - 4.8], [pos + 0.055, r - 0.04, z0 - 4.8],
        [pos + 0.055, r + 0.08, z0 - 1.6], [pos - 0.055, r + 0.08, z0 - 1.6]
      ], '#6b3b17', INK, 0.75);
      drawPoly3(ctx, P, [
        [pos - 0.055, r + 0.08, z0 - 1.6], [pos + 0.055, r + 0.08, z0 - 1.6],
        [pos + 0.055, r + 0.08, z0 + 1.2], [pos - 0.055, r + 0.08, z0 + 1.2]
      ], '#b27438', INK, 0.75);
      // +x грань (право-перед)
      drawPoly3(ctx, P, [
        [r - 0.04, pos - 0.055, z0 - 4.8], [r - 0.04, pos + 0.055, z0 - 4.8],
        [r + 0.08, pos + 0.055, z0 - 1.6], [r + 0.08, pos - 0.055, z0 - 1.6]
      ], '#572f12', INK, 0.75);
      drawPoly3(ctx, P, [
        [r + 0.08, pos - 0.055, z0 - 1.6], [r + 0.08, pos + 0.055, z0 - 1.6],
        [r + 0.08, pos + 0.055, z0 + 1.2], [r + 0.08, pos - 0.055, z0 + 1.2]
      ], '#8c5525', INK, 0.75);
    });

    // Нижний обвязочный брус
    const br = r + 0.04;
    drawPoly3(ctx, P, [[-br, br, z0 - 1.0], [br, br, z0 - 1.0], [br, br, z0 + 2.2], [-br, br, z0 + 2.2]], '#965a28', INK, 0.85);
    drawPoly3(ctx, P, [[br, -br, z0 - 1.0], [br, br, z0 - 1.0], [br, br, z0 + 2.2], [br, -br, z0 + 2.2]], '#75431c', INK, 0.85);

    // Вертикально-дощатые стены второго яруса
    // +y стена (освещённая левая)
    drawPoly3(ctx, P, [[-r, r, z0 + 2.0], [r, r, z0 + 2.0], [r, r, z1], [-r, r, z1]], '#a66630', INK, 0.95);
    // +x стена (теневая правая)
    drawPoly3(ctx, P, [[r, -r, z0 + 2.0], [r, r, z0 + 2.0], [r, r, z1], [r, -r, z1]], '#824c20', INK, 0.95);

    // Вертикальные стыки досок на обеих стенах
    for (let i = -3; i <= 3; i++) {
      const u = (i / 4) * r;
      drawLine3(ctx, P, [u, r + 0.005, z0 + 2.2], [u, r + 0.005, z1 - 0.5], 'rgba(38,18,8,0.52)', 0.7);
      drawLine3(ctx, P, [r + 0.005, u, z0 + 2.2], [r + 0.005, u, z1 - 0.5], 'rgba(32,15,6,0.56)', 0.7);
    }

    // Угловые вертикальные брусья
    drawPoly3(ctx, P, [[r - 0.06, r + 0.01, z0 + 2.0], [r + 0.01, r + 0.01, z0 + 2.0], [r + 0.01, r + 0.01, z1], [r - 0.06, r + 0.01, z1]], '#bd7b3d', INK, 0.75);
    drawPoly3(ctx, P, [[r + 0.01, r - 0.06, z0 + 2.0], [r + 0.01, r + 0.01, z0 + 2.0], [r + 0.01, r + 0.01, z1], [r + 0.01, r - 0.06, z1]], '#8d5324', INK, 0.75);

    // Квадратное окошко на правой (+x) стене второго яруса
    const wy = 0.0;
    const wz0 = z0 + 7.0, wz1 = z0 + 14.5;
    drawPoly3(ctx, P, [
      [r + 0.012, wy - 0.11, wz0 - 1.2], [r + 0.012, wy + 0.11, wz0 - 1.2],
      [r + 0.012, wy + 0.11, wz1 + 1.2], [r + 0.012, wy - 0.11, wz1 + 1.2]
    ], '#6b3c18', INK, 0.8);
    drawPoly3(ctx, P, [
      [r + 0.018, wy - 0.075, wz0], [r + 0.018, wy + 0.075, wz0],
      [r + 0.018, wy + 0.075, wz1], [r + 0.018, wy - 0.075, wz1]
    ], '#1c120c', INK, 0.75);

    // Выступающий деревянный эркер на левой (+y) стене с синей черепичной крышей!
    const by = L.bay;
    const bx0 = by.x0, bx1 = by.x1, by0 = by.y0, by1 = by.y1;
    const bz0 = by.z0, bzRoof = by.z0 + 9.2, bzTop = by.z1 + 1.0;

    // Подпорки под эркером
    [bx0 + 0.06, bx1 - 0.06].forEach((kx) => {
      drawPoly3(ctx, P, [
        [kx - 0.03, by0, bz0 - 3.2], [kx + 0.03, by0, bz0 - 3.2],
        [kx + 0.03, by1, bz0], [kx - 0.03, by1, bz0]
      ], '#693915', INK, 0.7);
    });
    // Стены эркера (+y и +x)
    drawPoly3(ctx, P, [[bx0, by1, bz0], [bx1, by1, bz0], [bx1, by1, bzRoof], [bx0, by1, bzRoof]], '#b57438', INK, 0.85);
    drawPoly3(ctx, P, [[bx1, by0, bz0], [bx1, by1, bz0], [bx1, by1, bzRoof], [bx1, by0, bzTop]], '#874f22', INK, 0.85);
    // Окошко в эркере
    const bmx = (bx0 + bx1) * 0.5;
    drawPoly3(ctx, P, [
      [bmx - 0.07, by1 + 0.008, bz0 + 2.2], [bmx + 0.07, by1 + 0.008, bz0 + 2.2],
      [bmx + 0.07, by1 + 0.008, bz0 + 7.2], [bmx - 0.07, by1 + 0.008, bz0 + 7.2]
    ], '#1c120c', INK, 0.75);
    // Маленькая скатная синяя черепичная крыша эркера
    const bRoofPoly = [
      [bx0 - 0.04, by0, bzTop], [bx1 + 0.04, by0, bzTop],
      [bx1 + 0.05, by1 + 0.05, bzRoof - 1.2], [bx0 - 0.05, by1 + 0.05, bzRoof - 1.2]
    ];
    drawPoly3(ctx, P, bRoofPoly, '#2678c4', INK, 0.9);
    // 3 ряда синей черепицы на козырьке эркера
    for (let row = 0; row < 3; row++) {
      const v0 = row / 3, v1 = (row + 1) / 3;
      const cols = 4;
      for (let c = 0; c < cols; c++) {
        const u0 = c / cols, u1 = (c + 1) / cols;
        const interp = (u, v) => {
          const tx = (bx0 - 0.04) + (bx1 - bx0 + 0.08) * u;
          const bx = (bx0 - 0.05) + (bx1 - bx0 + 0.10) * u;
          return [
            tx + (bx - tx) * v,
            by0 + (by1 + 0.05 - by0) * v,
            bzTop + (bzRoof - 1.2 - bzTop) * v
          ];
        };
        const tileCol = (row + c) % 2 === 0 ? '#388fe0' : '#2472bd';
        drawPoly3(ctx, P, [interp(u0, v0), interp(u1, v0), interp(u1, v1), interp(u0, v1)], tileCol, INK, 0.65);
      }
    }
  }

  /* ======================== 4. Смотровая площадка (пол, задние перила, стойка копий, угловые столбы) ======================== */
  function drawLookoutBaseAndBack(ctx, P, L) {
    const dk = L.deck;
    const r = dk.r;
    const z0 = dk.z0;
    const z1 = dk.z1;
    const rh = dk.railH;

    // Выступающий настил площадки (бордюр и доски пола)
    drawPoly3(ctx, P, [[-r, r, z0 - 2.2], [r, r, z0 - 2.2], [r, r, z0 + 1.2], [-r, r, z0 + 1.2]], '#965a28', INK, 0.9);
    drawPoly3(ctx, P, [[r, -r, z0 - 2.2], [r, r, z0 - 2.2], [r, r, z0 + 1.2], [r, -r, z0 + 1.2]], '#75431c', INK, 0.9);
    drawPoly3(ctx, P, [[-r, -r, z0 + 1.0], [r, -r, z0 + 1.0], [r, r, z0 + 1.0], [-r, r, z0 + 1.0]], '#a46934', INK, 0.85);
    for (let i = -2; i <= 2; i++) {
      const u = (i / 3) * r;
      drawLine3(ctx, P, [-r, u, z0 + 1.05], [r, u, z0 + 1.05], 'rgba(42,20,8,0.38)', 0.6);
    }

    // Задние перила (-y и -x стороны)
    const railZ = z0 + rh;
    // -y задняя перекладина
    drawPoly3(ctx, P, [[-r, -r, railZ - 1.5], [r, -r, railZ - 1.5], [r, -r, railZ + 0.6], [-r, -r, railZ + 0.6]], '#75441c', INK, 0.75);
    // -x задняя перекладина
    drawPoly3(ctx, P, [[-r, -r, railZ - 1.5], [-r, r, railZ - 1.5], [-r, r, railZ + 0.6], [-r, -r, railZ + 0.6]], '#8c5323', INK, 0.75);

    // 3 задних/боковых опорных столба крыши (передний центральный столб рисуется в drawAnim с честным перекрытием крышей!)
    const postCorners = [[-r + 0.06, -r + 0.06], [-r + 0.06, r - 0.06], [r - 0.06, -r + 0.06]];
    for (const c of postCorners) {
      drawLine3(ctx, P, [c[0], c[1], z0 + 1.0], [c[0], c[1], z1 + 1.0], INK, 4.6);
      drawLine3(ctx, P, [c[0], c[1], z0 + 1.0], [c[0], c[1], z1 + 1.0], '#9e622b', 2.6);
    }

    // Стойка с тремя копьями на правой стороне открытой площадки (хорошо видна под свесом крыши!)
    const rx = 0.25, ry = -0.17;
    drawLine3(ctx, P, [rx - 0.04, ry - 0.15, z0 + 1.8], [rx - 0.04, ry + 0.15, z0 + 1.8], '#6b3c18', 2.2);
    drawLine3(ctx, P, [rx - 0.04, ry - 0.14, z0 + 9.0], [rx - 0.04, ry + 0.14, z0 + 9.0], '#854e22', 2.0);
    drawLine3(ctx, P, [rx - 0.04, ry - 0.14, z0 + 1.5], [rx - 0.04, ry - 0.14, z0 + 10.5], '#6b3c18', 1.7);
    drawLine3(ctx, P, [rx - 0.04, ry + 0.14, z0 + 1.5], [rx - 0.04, ry + 0.14, z0 + 10.5], '#6b3c18', 1.7);
    [-0.10, 0.0, 0.10].forEach((dy, idx) => {
      const spX = rx + idx * 0.015;
      const spY = ry + dy;
      const tipZ = z0 + 22.0 + (idx === 1 ? 2.2 : 0);
      drawLine3(ctx, P, [spX, spY, z0 + 1.6], [spX, spY, tipZ - 3.6], '#5c3416', 1.3);
      const tip = P(spX, spY, tipZ);
      ctx.fillStyle = '#d3dce6'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(tip[0], tip[1] - 3.4);
      ctx.lineTo(tip[0] + 1.9, tip[1] + 1.5);
      ctx.lineTo(tip[0], tip[1] + 2.7);
      ctx.lineTo(tip[0] - 1.9, tip[1] + 1.5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    });
  }

  /* ======================== 5. Синяя черепичная пирамидальная крыша ======================== */
  function drawBlueRoofSlope(ctx, P, cornerA, cornerB, apex, rows, baseCols, lightShift, gapCell, seed, rnd, hash) {
    const rand = rnd(hash(seed));
    // Изогнутый (слегка вогнутый) профиль ската как на референсе
    const pt = (u, v) => {
      // v = 0 на карнизе, v = 1 на вершине
      const flare = 1 - Math.pow(v, 0.88);
      const ex = cornerA[0] + (cornerB[0] - cornerA[0]) * u;
      const ey = cornerA[1] + (cornerB[1] - cornerA[1]) * u;
      const x = apex[0] + (ex - apex[0]) * flare;
      const y = apex[1] + (ey - apex[1]) * flare;
      const z = cornerA[2] + (apex[2] - cornerA[2]) * Math.pow(v, 1.06);
      return [x, y, z];
    };

    // Тёмная деревянная подложка обрешётки (видна сквозь 1-2 очаровательные прорехи черепицы!)
    drawPoly3(ctx, P, [cornerA, cornerB, apex], '#3b2110', INK, 0.95);

    const bluePalette = ['#2f86d6', '#2576c4', '#4097e3', '#1e68b2'];

    // Рисуем ряды снизу вверх (от карниза к вершине) так, чтобы верхние черепицы перекрывались естественно,
    // но для черепицы нижний край верхнего ряда лежит поверх нижнего -> рисуем СНИЗУ ВВЕРХ!
    for (let r = 0; r < rows; r++) {
      const v0 = r / rows;
      const v1 = Math.min(1, (r + 1.08) / rows);
      const cols = Math.max(2, Math.round(baseCols * (1 - v0 * 0.72)));
      const stagger = (r % 2) * (0.28 / cols);

      for (let c = 0; c < cols; c++) {
        // Очаровательная прореха-щель в черепице как на референсе
        if (gapCell && r === gapCell.r && c === gapCell.c) continue;

        const u0 = Math.max(0, c / cols - stagger * 0.4);
        const u1 = Math.min(1, (c + 1) / cols - stagger * 0.4);
        if (u1 - u0 < 0.04) continue;

        const pBL = P.apply(null, pt(u0, v0));
        const pBR = P.apply(null, pt(u1, v0));
        const pTR = P.apply(null, pt(u1, v1));
        const pTL = P.apply(null, pt(u0, v1));
        const pBM = [(pBL[0] + pBR[0]) * 0.5, (pBL[1] + pBR[1]) * 0.5 + 1.35];

        const baseCol = bluePalette[Math.floor(rand() * bluePalette.length)];
        const col = shadeHex(baseCol, lightShift + (rand() - 0.5) * 0.08 + v0 * 0.04);

        ctx.fillStyle = col;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.78;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(pTL[0], pTL[1]);
        ctx.lineTo(pTR[0], pTR[1]);
        ctx.lineTo(pBR[0], pBR[1]);
        ctx.quadraticCurveTo(pBM[0], pBM[1], pBL[0], pBL[1]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Яркий небесно-голубой блик на верхней кромке черепицы
        ctx.strokeStyle = 'rgba(195,232,255,0.34)';
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(pTL[0] + (pTR[0] - pTL[0]) * 0.15, pTL[1] + (pTR[1] - pTL[1]) * 0.15 + 0.6);
        ctx.lineTo(pTR[0] - (pTR[0] - pTL[0]) * 0.15, pTR[1] - (pTR[1] - pTL[1]) * 0.15 + 0.6);
        ctx.stroke();
      }
    }
  }

  function drawBlueRoof(ctx, P, L, rnd, hash) {
    const rf = L.roof;
    const r = rf.r;
    const z0 = rf.z0;
    const apex = [0, 0, rf.peakZ];

    const cFL = [-r, r, z0];   // левый угол (экранно слева)
    const cFF = [r, r, z0];    // передний угол (экранно снизу по центру)
    const cFR = [r, -r, z0];   // правый угол (экранно справа)
    const cBB = [-r, -r, z0];  // задний угол

    // Тёмный подбой крыши (толщина свеса)
    drawPoly3(ctx, P, [cFL, cFF, [r, r, z0 - 2.2], [-r, r, z0 - 2.2]], '#153a63', INK, 0.85);
    drawPoly3(ctx, P, [cFF, cFR, [r, -r, z0 - 2.2], [r, r, z0 - 2.2]], '#0e2b4d', INK, 0.85);

    // Чуть виднеющиеся задние кромки крыши по бокам
    drawPoly3(ctx, P, [cBB, cFL, apex], '#19548f', INK, 0.85);
    drawPoly3(ctx, P, [cFR, cBB, apex], '#124273', INK, 0.85);

    // Лево-передний (+y) освещённый скат с одной характерной щелью в черепице
    drawBlueRoofSlope(ctx, P, cFL, cFF, apex, 7, 6, 0.06, { r: 2, c: 2 }, 'wt-roof-L-' + L.tier, rnd, hash);
    // Право-передний (+x) теневой скат с одной щелью в черепице
    drawBlueRoofSlope(ctx, P, cFF, cFR, apex, 7, 6, -0.09, { r: 2, c: 3 }, 'wt-roof-R-' + L.tier, rnd, hash);

    // Выраженные угловые коньковые рёбра из выпуклых синих черепиц (переднее центральное ребро)
    const ridgeSteps = 7;
    for (let i = 0; i < ridgeSteps; i++) {
      const k0 = i / ridgeSteps;
      const k1 = (i + 1) / ridgeSteps;
      const flare0 = 1 - Math.pow(k0, 0.88);
      const flare1 = 1 - Math.pow(k1, 0.88);
      const p0 = [r * flare0, r * flare0, z0 + (rf.peakZ - z0) * Math.pow(k0, 1.06)];
      const p1 = [r * flare1, r * flare1, z0 + (rf.peakZ - z0) * Math.pow(k1, 1.06)];
      const s0 = P(p0[0], p0[1], p0[2]);
      const s1 = P(p1[0], p1[1], p1[2]);
      const w = 3.2 - k0 * 1.4;
      ctx.fillStyle = i % 2 === 0 ? '#4ca3eb' : '#3184d1';
      ctx.strokeStyle = INK; ctx.lineWidth = 0.78;
      ctx.beginPath();
      ctx.moveTo(s1[0] - w * 0.75, s1[1]);
      ctx.lineTo(s1[0] + w * 0.75, s1[1]);
      ctx.lineTo(s0[0] + w, s0[1] + 1.0);
      ctx.quadraticCurveTo(s0[0], s0[1] + 2.6, s0[0] - w, s0[1] + 1.0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // Конический металлический колпак-навершие на вершине крыши
    const baseCapZ = rf.peakZ - 4.5;
    const tipCap = P(0, 0, rf.finialZ);
    const capL = P(-0.14, 0.14, baseCapZ);
    const capC = P(0.14, 0.14, baseCapZ);
    const capR = P(0.14, -0.14, baseCapZ);

    ctx.fillStyle = '#8b95a0'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(capL[0], capL[1]);
    ctx.quadraticCurveTo(capC[0] - 2, capC[1] + 1.5, capC[0], capC[1]);
    ctx.lineTo(tipCap[0], tipCap[1]);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#5c6570';
    ctx.beginPath();
    ctx.moveTo(capC[0], capC[1]);
    ctx.quadraticCurveTo(capR[0] - 1, capR[1] + 1.2, capR[0], capR[1]);
    ctx.lineTo(tipCap[0], tipCap[1]);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Блик на металле колпака
    ctx.strokeStyle = 'rgba(235,244,255,0.45)'; ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo((capL[0] + capC[0]) * 0.5, (capL[1] + capC[1]) * 0.5 - 1);
    ctx.lineTo(tipCap[0] - 0.5, tipCap[1] + 2);
    ctx.stroke();
  }

  /* ======================== сборка статической геометрии башни ======================== */
  function buildWatchtower(tier, _mat, helpers) {
    const P = helpers.P;
    const rnd = helpers.rnd;
    const hash = helpers.hash;
    const L = getWatchtowerLayout(tier);
    const p = [];

    // 1. Коническое каменное основание башни из разноцветных валунов
    p.push({
      d: 0.0, z: 0, draw: function (ctx) {
        drawStoneBase(ctx, P, L, rnd, hash);
      }
    });

    // 2. Арочная окованная дверь, 3-ступенчатое крыльцо и кронштейны нижних факелов
    p.push({
      d: 0.85, z: 1, draw: function (ctx) {
        drawEntranceDoorAndStairs(ctx, P, L);
      }
    });

    // 3. Нависающий деревянный второй ярус на консолях + левый эркер с синей черепицей
    p.push({
      d: 0.90, z: 2, draw: function (ctx) {
        drawMidTimberStory(ctx, P, L);
      }
    });

    // 4. Смотровая площадка (пол, задние перила, задние столбы и стойка с тремя копьями)
    p.push({
      d: 0.92, z: 3, draw: function (ctx) {
        drawLookoutBaseAndBack(ctx, P, L);
      }
    });

    // 5. Синяя черепичная пирамидальная крыша и металлический колпак
    // (Колокол, дозорный и передние перила со щитами рисуются в drawAnim с честным перекрытием!)
    p.push({
      d: 0.95, z: 4, draw: function (ctx) {
        drawBlueRoof(ctx, P, L, rnd, hash);
      }
    });

    return {
      prims: p,
      flags: [], // собственный анимированный геральдический флаг рисуется в drawAnim
      fire: [],  // 4 факела с искрами и ореолами рисуются в drawAnim
      watchtowers: [L],
      actors: [] // анимированный дозорный на смотровой площадке рисуется в drawAnim
    };
  }

  /* ======================== живая анимация башни ======================== */
  function drawHoistAnim(ctx, P, bx, by, sc, t, L) {
    const hs = L.hoist;
    const st = computeHoistState(t);
    const drop = (hs.minDrop + (hs.maxDrop - hs.minDrop) * st.dropFrac) * sc;
    const swayX = st.sway * sc;

    const wallAnchor = P(bx + hs.beamX * sc, by + hs.beamY * sc, (hs.pulleyZ + 1.5) * sc);
    const pulley = P(bx + hs.pulleyX * sc, by + hs.pulleyY * sc, hs.pulleyZ * sc);

    ctx.save();
    // Выносная деревянная балка лебёдки
    ctx.strokeStyle = INK; ctx.lineWidth = 3.8 * sc; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(wallAnchor[0], wallAnchor[1]); ctx.lineTo(pulley[0], pulley[1] - 1.5 * sc); ctx.stroke();
    ctx.strokeStyle = '#8b5424'; ctx.lineWidth = 2.2 * sc;
    ctx.beginPath(); ctx.moveTo(wallAnchor[0], wallAnchor[1]); ctx.lineTo(pulley[0], pulley[1] - 1.5 * sc); ctx.stroke();

    // Веревка вниз к корзине
    const knotX = pulley[0] + swayX * 0.72;
    const knotY = pulley[1] + drop;
    ctx.strokeStyle = INK; ctx.lineWidth = 1.9 * sc;
    ctx.beginPath();
    ctx.moveTo(pulley[0], pulley[1] + 2.5 * sc);
    ctx.quadraticCurveTo(pulley[0] + swayX * 0.35, pulley[1] + drop * 0.55, knotX, knotY);
    ctx.stroke();
    ctx.strokeStyle = '#d4b378'; ctx.lineWidth = 1.0 * sc;
    ctx.beginPath();
    ctx.moveTo(pulley[0], pulley[1] + 2.5 * sc);
    ctx.quadraticCurveTo(pulley[0] + swayX * 0.35, pulley[1] + drop * 0.55, knotX, knotY);
    ctx.stroke();

    // Вращающееся металлическое колесо-блок
    ctx.save();
    ctx.translate(pulley[0], pulley[1]);
    const pr = 3.8 * sc;
    ctx.fillStyle = '#7b8590'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85 * sc;
    ctx.beginPath(); ctx.arc(0, 0, pr, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#3b434c'; ctx.lineWidth = 0.7 * sc;
    for (let k = 0; k < 3; k++) {
      const a = st.wheelAngle + (k * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(-Math.cos(a) * pr * 0.85, -Math.sin(a) * pr * 0.85);
      ctx.lineTo(Math.cos(a) * pr * 0.85, Math.sin(a) * pr * 0.85);
      ctx.stroke();
    }
    ctx.fillStyle = '#c5cdd6'; ctx.strokeStyle = INK; ctx.lineWidth = 0.55 * sc;
    ctx.beginPath(); ctx.arc(0, 0, 1.3 * sc, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();

    // Подвешенный окованный ящик-корзина на 4 стропах
    const bx0 = knotX + swayX * 0.28;
    const by0 = knotY + 5.8 * sc;
    const cw = 4.6 * sc, ch = 3.8 * sc, cd = 2.0 * sc;

    // 4 стропы к углам корзины
    ctx.strokeStyle = '#5c4223'; ctx.lineWidth = 0.8 * sc;
    [[-cw, -cd * 0.4], [cw, -cd * 0.4], [0, cd], [0, -cd]].forEach((c) => {
      ctx.beginPath(); ctx.moveTo(knotX, knotY); ctx.lineTo(bx0 + c[0], by0 + c[1]); ctx.stroke();
    });
    // Деревянно-железная корзина (вид в изометрии)
    ctx.strokeStyle = INK; ctx.lineWidth = 0.8 * sc; ctx.lineJoin = 'round';
    // левая грань
    ctx.fillStyle = '#7c8288';
    ctx.beginPath();
    ctx.moveTo(bx0 - cw, by0 - cd * 0.2); ctx.lineTo(bx0, by0 + cd);
    ctx.lineTo(bx0, by0 + cd + ch); ctx.lineTo(bx0 - cw, by0 - cd * 0.2 + ch);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // правая грань
    ctx.fillStyle = '#5e656c';
    ctx.beginPath();
    ctx.moveTo(bx0, by0 + cd); ctx.lineTo(bx0 + cw, by0 - cd * 0.2);
    ctx.lineTo(bx0 + cw, by0 - cd * 0.2 + ch); ctx.lineTo(bx0, by0 + cd + ch);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // верхний внутренний срез корзины
    ctx.fillStyle = '#4a3019';
    ctx.beginPath();
    ctx.moveTo(bx0, by0 - cd * 1.1); ctx.lineTo(bx0 + cw, by0 - cd * 0.2);
    ctx.lineTo(bx0, by0 + cd); ctx.lineTo(bx0 - cw, by0 - cd * 0.2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawBellAnim(ctx, P, bx, by, sc, t, L) {
    const bl = L.bell;
    const st = computeBellSwing(t);
    const pivot = P(bx + bl.x * sc, by + bl.y * sc, bl.pivotZ * sc);

    // Раскачивающийся золотой бронзовый колокол внутри открытой галереи (под свесом крыши!)
    ctx.save();
    ctx.translate(pivot[0], pivot[1]);
    ctx.rotate(st.angle);

    const h = bl.drop * sc;
    const wTop = 3.0 * sc, wMid = 5.4 * sc, wLip = 7.6 * sc;

    // Язык колокола (чуть отстаёт по фазе)
    ctx.save();
    ctx.rotate(st.clapper - st.angle);
    ctx.fillStyle = '#59340a'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65 * sc;
    ctx.beginPath(); ctx.arc(0, h + 1.3 * sc, 1.5 * sc, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();

    // Корпус бронзового колокола
    const gr = ctx.createLinearGradient(-wLip, 0, wLip, 0);
    gr.addColorStop(0, '#966216');
    gr.addColorStop(0.35, '#f6cf59');
    gr.addColorStop(0.65, '#d69c2c');
    gr.addColorStop(1, '#7a4b0d');
    ctx.fillStyle = gr; ctx.strokeStyle = INK; ctx.lineWidth = 0.9 * sc;
    ctx.beginPath();
    ctx.moveTo(-wTop, 0);
    ctx.quadraticCurveTo(-wMid, h * 0.55, -wLip, h);
    ctx.quadraticCurveTo(0, h + 2.4 * sc, wLip, h);
    ctx.quadraticCurveTo(wMid, h * 0.55, wTop, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Тёмная внутренняя кромка юбки колокола
    ctx.fillStyle = '#5a350a';
    ctx.beginPath();
    ctx.ellipse(0, h, wLip * 0.85, 1.5 * sc, 0, 0, TAU);
    ctx.fill();

    // Яркий вертикальный блик на бронзе
    ctx.strokeStyle = 'rgba(255,248,200,0.68)'; ctx.lineWidth = 1.15 * sc; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-wTop * 0.45, h * 0.2);
    ctx.quadraticCurveTo(-wMid * 0.48, h * 0.56, -wLip * 0.42, h * 0.86);
    ctx.stroke();

    // При лёгком звоне рисуем тонкую золотую звуковую дугу-отблеск
    if (st.ringing) {
      ctx.strokeStyle = 'rgba(255,226,120,0.72)'; ctx.lineWidth = 0.95 * sc;
      ctx.beginPath(); ctx.arc(-wLip - 1.5 * sc, h * 0.72, 2.8 * sc, Math.PI * 0.7, Math.PI * 1.3); ctx.stroke();
      ctx.beginPath(); ctx.arc(wLip + 1.5 * sc, h * 0.72, 2.8 * sc, -Math.PI * 0.3, Math.PI * 0.3); ctx.stroke();
    }
    ctx.restore();
  }

  function drawFrontRoofEaveCapAnim(ctx, P, bx, by, sc, L) {
    // Передний карнизный угол синей крыши — рисуется ПОСЛЕ колокола, дозорного и переднего столба,
    // чтобы они честно уходили ПОД нависающую синюю черепицу без наложения!
    const rf = L.roof;
    const r = rf.r;
    const z0 = rf.z0;
    const pt = (x, y, z) => P(bx + x * sc, by + y * sc, z * sc);

    const cTip = pt(r, r, z0);
    const cTipBot = pt(r, r, z0 - 2.2);
    const cL = pt(r * 0.15, r, z0);
    const cLBot = pt(r * 0.15, r, z0 - 2.2);
    const cR = pt(r, r * 0.15, z0);
    const cRBot = pt(r, r * 0.15, z0 - 2.2);
    const cUp = pt(r * 0.62, r * 0.62, z0 + 10.5);
    const cUpL = pt(r * 0.05, r * 0.72, z0 + 9.5);
    const cUpR = pt(r * 0.72, r * 0.05, z0 + 9.5);

    ctx.save();
    ctx.lineJoin = 'round';
    // Тёмный нижний срез подбоя переднего свеса
    ctx.fillStyle = '#153a63'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85 * sc;
    ctx.beginPath(); ctx.moveTo(cL[0], cL[1]); ctx.lineTo(cTip[0], cTip[1]); ctx.lineTo(cTipBot[0], cTipBot[1]); ctx.lineTo(cLBot[0], cLBot[1]); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0e2b4d';
    ctx.beginPath(); ctx.moveTo(cTip[0], cTip[1]); ctx.lineTo(cR[0], cR[1]); ctx.lineTo(cRBot[0], cRBot[1]); ctx.lineTo(cTipBot[0], cTipBot[1]); ctx.closePath(); ctx.fill(); ctx.stroke();

    // Нижние ряды черепицы на левом и правом передних свесах
    ctx.fillStyle = '#2d82d1';
    ctx.beginPath(); ctx.moveTo(cUpL[0], cUpL[1]); ctx.lineTo(cUp[0], cUp[1]); ctx.lineTo(cTip[0], cTip[1]); ctx.lineTo(cL[0], cL[1]); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1f68b2';
    ctx.beginPath(); ctx.moveTo(cUp[0], cUp[1]); ctx.lineTo(cUpR[0], cUpR[1]); ctx.lineTo(cR[0], cR[1]); ctx.lineTo(cTip[0], cTip[1]); ctx.closePath(); ctx.fill(); ctx.stroke();

    // 2 нижних коньковых черепичных лепестка на переднем мысе
    const cMid = pt(r * 0.82, r * 0.82, z0 + 4.8);
    [[cTip, 3.3], [cMid, 2.9]].forEach((item, idx) => {
      const q = item[0], w = item[1] * sc;
      ctx.fillStyle = idx === 0 ? '#4ca3eb' : '#3184d1';
      ctx.strokeStyle = INK; ctx.lineWidth = 0.78 * sc;
      ctx.beginPath();
      ctx.moveTo(q[0] - w * 0.85, q[1] - 4.0 * sc);
      ctx.lineTo(q[0] + w * 0.85, q[1] - 4.0 * sc);
      ctx.lineTo(q[0] + w, q[1] + 0.6 * sc);
      ctx.quadraticCurveTo(q[0], q[1] + 2.4 * sc, q[0] - w, q[1] + 0.6 * sc);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    });
    ctx.restore();
  }

  function drawSentryAnim(ctx, P, bx, by, sc, t, L) {
    const sn = L.sentry;
    const st = computeSentryState(t);
    const p = P(bx + sn.x * sc, by + sn.y * sc, sn.z * sc);

    ctx.save();
    ctx.translate(p[0], p[1] + st.breath * sc);
    ctx.scale(sc, sc);

    // Копьё в руке (стоит вертикально слева от дозорного как на референсе)
    const sx = -5.8;
    const lift = st.spearLift;
    ctx.strokeStyle = INK; ctx.lineWidth = 2.3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx, -1.0 - lift); ctx.lineTo(sx - 0.5, -21.5 - lift); ctx.stroke();
    ctx.strokeStyle = '#8b5526'; ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.moveTo(sx, -1.0 - lift); ctx.lineTo(sx - 0.5, -21.5 - lift); ctx.stroke();
    // Стальной наконечник копья
    ctx.fillStyle = '#d3dce5'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(sx - 0.7, -26.4 - lift);
    ctx.lineTo(sx + 1.6, -21.6 - lift);
    ctx.lineTo(sx - 0.5, -20.2 - lift);
    ctx.lineTo(sx - 2.6, -21.6 - lift);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Туловище в стальной кирасе
    const armGrad = ctx.createLinearGradient(-4.5, -13, 4.5, -5);
    armGrad.addColorStop(0, '#b5c1cd');
    armGrad.addColorStop(0.55, '#8693a0');
    armGrad.addColorStop(1, '#58626e');
    ctx.fillStyle = armGrad; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-4.0, -13.0);
    ctx.lineTo(4.2, -13.0);
    ctx.lineTo(3.6, -3.5);
    ctx.lineTo(-3.6, -3.5);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Наплечники (стальные полусферы)
    ctx.fillStyle = '#9aa7b4';
    ctx.beginPath(); ctx.ellipse(-4.1, -11.4, 2.2, 1.9, -0.2, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(4.1, -11.4, 2.2, 1.9, 0.2, 0, TAU); ctx.fill(); ctx.stroke();

    // Рука, сжимающая копьё
    ctx.strokeStyle = '#7c8996'; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(-3.8, -10.8); ctx.lineTo(sx + 0.5, -10.2 - lift * 0.7); ctx.stroke();
    ctx.fillStyle = '#f0c49a'; ctx.strokeStyle = INK; ctx.lineWidth = 0.55;
    ctx.beginPath(); ctx.arc(sx + 0.2, -10.2 - lift * 0.7, 1.35, 0, TAU); ctx.fill(); ctx.stroke();

    // Вторая рука в латной перчатке на груди/перилах
    ctx.strokeStyle = '#7c8996'; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(4.0, -10.5); ctx.lineTo(3.2, -7.2); ctx.stroke();

    // Голова и выразительное лицо (поворачивает взгляд влево/вправо)
    const dir = st.lookDir;
    ctx.fillStyle = '#f2c69c'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(0.2, -16.4, 3.3, 0, TAU); ctx.fill(); ctx.stroke();

    // Глаза и брови
    ctx.fillStyle = '#24140b';
    if (!st.blink) {
      ctx.fillRect(dir > 0 ? -1.0 : -1.8, -16.8, 0.9, 1.0);
      ctx.fillRect(dir > 0 ? 1.2 : 0.4, -16.8, 0.9, 1.0);
    } else {
      ctx.fillRect(dir > 0 ? -1.1 : -1.9, -16.3, 1.0, 0.4);
      ctx.fillRect(dir > 0 ? 1.1 : 0.3, -16.3, 1.0, 0.4);
    }
    // Рот (иногда перекликается!)
    if (st.mouthOpen) {
      ctx.fillStyle = '#6d251a';
      ctx.beginPath(); ctx.ellipse(dir * 0.4, -14.7, 1.15, 0.7, 0, 0, TAU); ctx.fill();
    } else {
      ctx.strokeStyle = '#703d22'; ctx.lineWidth = 0.65;
      ctx.beginPath(); ctx.moveTo(-0.7 + dir * 0.3, -14.8); ctx.lineTo(1.0 + dir * 0.3, -14.8); ctx.stroke();
    }

    // Стальной купольный шлем с нащёчниками и бликом
    const hGrad = ctx.createLinearGradient(-3.5, -21, 3.5, -16);
    hGrad.addColorStop(0, '#cfd8e2');
    hGrad.addColorStop(0.55, '#8e9ba8');
    hGrad.addColorStop(1, '#5d6875');
    ctx.fillStyle = hGrad; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(0.2, -17.3, 3.7, Math.PI * 0.95, Math.PI * 0.05);
    ctx.lineTo(3.8, -15.6);
    ctx.quadraticCurveTo(0.2, -16.8, -3.5, -15.6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Блик на шлеме
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.ellipse(-1.2, -19.2, 1.2, 0.65, -0.4, 0, TAU); ctx.fill();

    ctx.restore();
  }

  function drawFrontParapetAndShieldsAnim(ctx, P, bx, by, sc, L) {
    const dk = L.deck;
    const r = dk.r;
    const z0 = dk.z0 + 1.0;
    const rz = dk.z0 + dk.railH;
    const pt = (x, y, z) => [bx + x * sc, by + y * sc, z * sc];

    // Передний центральный столб (уходит ровно под нижний свес крыши!)
    const cFront = [r - 0.06, r - 0.06];
    drawLine3(ctx, P, pt(cFront[0], cFront[1], z0), pt(cFront[0], cFront[1], dk.z1 - 2.2), INK, 4.6 * sc);
    drawLine3(ctx, P, pt(cFront[0], cFront[1], z0), pt(cFront[0], cFront[1], dk.z1 - 2.2), '#a86930', 2.6 * sc);

    // Вертикальные балясины передних перил (+y и +x стороны)
    for (let i = -3; i <= 3; i++) {
      const u = (i / 4) * (r - 0.04);
      drawLine3(ctx, P, pt(u, r, z0), pt(u, r, rz - 1.2), INK, 2.3 * sc);
      drawLine3(ctx, P, pt(u, r, z0), pt(u, r, rz - 1.2), '#9c5e28', 1.25 * sc);
      drawLine3(ctx, P, pt(r, u, z0), pt(r, u, rz - 1.2), INK, 2.3 * sc);
      drawLine3(ctx, P, pt(r, u, z0), pt(r, u, rz - 1.2), '#7d481e', 1.25 * sc);
    }

    // Верхние поручни передних перил (+y и +x)
    drawPoly3(ctx, P, [
      pt(-r - 0.02, r, rz - 1.6), pt(r + 0.02, r, rz - 1.6),
      pt(r + 0.02, r, rz + 0.8), pt(-r - 0.02, r, rz + 0.8)
    ], '#b8783c', INK, 0.85 * sc);
    drawPoly3(ctx, P, [
      pt(r, -r - 0.02, rz - 1.6), pt(r, r + 0.02, rz - 1.6),
      pt(r, r + 0.02, rz + 0.8), pt(r, -r - 0.02, rz + 0.8)
    ], '#915725', INK, 0.85 * sc);

    // Нижняя доска парапета
    drawPoly3(ctx, P, [
      pt(-r, r, z0), pt(r, r, z0), pt(r, r, z0 + 2.4), pt(-r, r, z0 + 2.4)
    ], '#9c5e28', INK, 0.8 * sc);
    drawPoly3(ctx, P, [
      pt(r, -r, z0), pt(r, r, z0), pt(r, r, z0 + 2.4), pt(r, -r, z0 + 2.4)
    ], '#7c481e', INK, 0.8 * sc);

    // Два металлических каплевидных щита, закреплённых на передних перилах
    for (const sh of L.shields) {
      const c = P(bx + sh.x * sc, by + sh.y * sc, sh.z * sc);
      const tilt = sh.face === 'y' ? 0.22 : -0.22;
      ctx.save();
      ctx.translate(c[0], c[1]);
      ctx.scale(sc, sc);
      ctx.transform(1, tilt, 0, 1, 0, 0);

      // Стальная окантовка щита
      ctx.fillStyle = sh.face === 'y' ? '#9ea8b3' : '#7a8490';
      ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-4.4, -4.8);
      ctx.quadraticCurveTo(0, -6.2, 4.4, -4.8);
      ctx.lineTo(4.0, 0.8);
      ctx.quadraticCurveTo(3.2, 4.6, 0, 6.4);
      ctx.quadraticCurveTo(-3.2, 4.6, -4.0, 0.8);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Внутреннее поле щита (дерево/бронза на левом, тёмная сталь на правом)
      ctx.fillStyle = sh.face === 'y' ? '#a6723a' : '#57626f';
      ctx.beginPath();
      ctx.moveTo(-3.1, -3.6);
      ctx.quadraticCurveTo(0, -4.6, 3.1, -3.6);
      ctx.lineTo(2.8, 0.5);
      ctx.quadraticCurveTo(2.1, 3.3, 0, 4.6);
      ctx.quadraticCurveTo(-2.1, 3.3, -2.8, 0.5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Центральный стальной умбон (выпуклая заклёпка)
      ctx.fillStyle = '#dce4ec'; ctx.strokeStyle = INK; ctx.lineWidth = 0.55;
      ctx.beginPath(); ctx.arc(0, -0.3, 1.35, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  function drawTorchesAnim(ctx, P, bx, by, sc, t, L, env) {
    const fl = computeTorchFlicker(t);
    for (let i = 0; i < L.torches.length; i++) {
      const tr = L.torches[i];
      const f = fl[i];
      const top = P(bx + tr.x * sc, by + tr.y * sc, tr.z * sc);

      ctx.save();
      ctx.translate(top[0], top[1]);

      // Деревянное древко для верхних угловых факелов
      if (tr.kind === 'post') {
        ctx.strokeStyle = INK; ctx.lineWidth = 2.6 * sc; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 6.5 * sc); ctx.lineTo(0, 0.4 * sc); ctx.stroke();
        ctx.strokeStyle = '#7e4a1f'; ctx.lineWidth = 1.45 * sc;
        ctx.beginPath(); ctx.moveTo(0, 6.5 * sc); ctx.lineTo(0, 0.4 * sc); ctx.stroke();
      }
      // Чаша факела
      ctx.fillStyle = '#484f57'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7 * sc;
      ctx.beginPath();
      ctx.moveTo(-2.2 * sc, 0); ctx.lineTo(2.2 * sc, 0);
      ctx.lineTo(1.4 * sc, 2.2 * sc); ctx.lineTo(-1.4 * sc, 2.2 * sc);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Тёплое пульсирующее свечение факела
      const rGlow = (13.0 + f.intensity * 3.5) * sc;
      const g = ctx.createRadialGradient(0, -3.5 * sc, 0.5 * sc, 0, -3.5 * sc, rGlow);
      g.addColorStop(0, 'rgba(255,220,105,' + (0.58 * f.intensity).toFixed(2) + ')');
      g.addColorStop(0.45, 'rgba(255,135,32,' + (0.24 * f.intensity).toFixed(2) + ')');
      g.addColorStop(1, 'rgba(255,90,10,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -3.5 * sc, rGlow, 0, TAU); ctx.fill();

      // Внешнее оранжевое пламя
      const fh = f.height * sc;
      const sw = f.sway * sc;
      ctx.fillStyle = '#ff7b1c';
      ctx.beginPath();
      ctx.moveTo(-2.3 * sc, 0.2 * sc);
      ctx.quadraticCurveTo(-2.8 * sc + sw * 0.4, -fh * 0.58, sw, -fh * 1.15);
      ctx.quadraticCurveTo(2.8 * sc + sw * 0.4, -fh * 0.58, 2.3 * sc, 0.2 * sc);
      ctx.closePath();
      ctx.fill();

      // Внутреннее ярко-жёлтое ядро огня
      ctx.fillStyle = '#ffea75';
      ctx.beginPath();
      ctx.moveTo(-1.35 * sc, 0);
      ctx.quadraticCurveTo(-1.4 * sc + sw * 0.3, -fh * 0.42, sw * 0.65, -fh * 0.78);
      ctx.quadraticCurveTo(1.4 * sc + sw * 0.3, -fh * 0.42, 1.35 * sc, 0);
      ctx.closePath();
      ctx.fill();

      ctx.restore();

      // Летящие угольки-искры в игровом мире
      if (env && env.spark && Math.sin(t * 6.5 + i * 2.7) > 0.965) {
        env.spark(top[0], top[1] - 5 * sc, '#ffb838', 1);
      }
    }
  }

  function drawBannerFlagAnim(ctx, P, bx, by, sc, t, L) {
    const rf = L.roof;
    const wv = computeFlagWave(t);
    const poleBase = P(bx, by, rf.finialZ * sc);
    const poleTop = P(bx, by, rf.flagTopZ * sc);

    ctx.save();
    // Флагшток с металлическим копьём на конце
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6 * sc; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(poleBase[0], poleBase[1] + 1.0 * sc); ctx.lineTo(poleTop[0], poleTop[1]); ctx.stroke();
    ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 1.4 * sc;
    ctx.beginPath(); ctx.moveTo(poleBase[0], poleBase[1] + 1.0 * sc); ctx.lineTo(poleTop[0], poleTop[1]); ctx.stroke();

    // Копьевидный наконечник флагштока
    ctx.fillStyle = '#bcc6d0'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7 * sc;
    ctx.beginPath();
    ctx.moveTo(poleTop[0], poleTop[1] - 5.2 * sc);
    ctx.lineTo(poleTop[0] + 1.8 * sc, poleTop[1] - 0.6 * sc);
    ctx.lineTo(poleTop[0], poleTop[1] + 0.5 * sc);
    ctx.lineTo(poleTop[0] - 1.8 * sc, poleTop[1] - 0.6 * sc);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Развевающееся синее знамя с раздвоенным хвостом и золотой каймой!
    const fx = poleTop[0] + 0.8 * sc;
    const fy = poleTop[1] + 1.2 * sc;
    const len = 25.0 * sc;
    const fh = 11.2 * sc;
    const w1 = wv.wave1 * sc;
    const w2 = wv.wave2 * sc;
    const w3 = (wv.wave3 + wv.flutter) * sc;

    // Золотая кайма-подложка
    ctx.fillStyle = '#e8ba42'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9 * sc; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.bezierCurveTo(fx + len * 0.36, fy - 1.8 * sc + w1, fx + len * 0.68, fy + 2.6 * sc + w2, fx + len, fy + 1.2 * sc + w3);
    ctx.lineTo(fx + len * 0.76, fy + fh * 0.5 + w2 * 0.9);
    ctx.lineTo(fx + len * 0.96, fy + fh + w3 * 0.95);
    ctx.bezierCurveTo(fx + len * 0.64, fy + fh + 2.4 * sc + w2, fx + len * 0.34, fy + fh - 1.6 * sc + w1, fx, fy + fh);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Синее полотнище внутри золотой каймы
    const pad = 1.45 * sc;
    const flGrad = ctx.createLinearGradient(fx, fy, fx + len, fy);
    flGrad.addColorStop(0, '#3675c8');
    flGrad.addColorStop(0.5, '#2558a6');
    flGrad.addColorStop(1, '#1a4282');
    ctx.fillStyle = flGrad;
    ctx.beginPath();
    ctx.moveTo(fx + pad * 0.5, fy + pad);
    ctx.bezierCurveTo(fx + len * 0.36, fy - 1.4 * sc + pad + w1, fx + len * 0.66, fy + 2.2 * sc + pad + w2, fx + len - pad * 1.4, fy + 1.4 * sc + pad * 0.5 + w3);
    ctx.lineTo(fx + len * 0.72, fy + fh * 0.5 + w2 * 0.9);
    ctx.lineTo(fx + len * 0.90, fy + fh - pad * 0.7 + w3 * 0.95);
    ctx.bezierCurveTo(fx + len * 0.62, fy + fh + 1.8 * sc - pad + w2, fx + len * 0.34, fy + fh - 1.4 * sc - pad + w1, fx + pad * 0.5, fy + fh - pad);
    ctx.closePath();
    ctx.fill();

    // Гербовый четверочастный красно-белый щит на знамени у древка (как на референсе!)
    const sx = fx + 7.2 * sc;
    const sy = fy + fh * 0.5 + w1 * 0.36;
    const sw = 3.2 * sc, sh = 4.0 * sc;

    ctx.save();
    ctx.translate(sx, sy);
    // верх-лево красный, верх-право кремовый, низ-лево кремовый, низ-право красный
    ctx.fillStyle = '#c83b2b';
    ctx.beginPath(); ctx.moveTo(-sw, -sh); ctx.lineTo(sw, -sh); ctx.lineTo(sw, sh * 0.15); ctx.quadraticCurveTo(sw * 0.6, sh * 0.85, 0, sh); ctx.quadraticCurveTo(-sw * 0.6, sh * 0.85, -sw, sh * 0.15); ctx.closePath(); ctx.fill();
    // кремовые четверти (верх-право и низ-лево)
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#f4ecd8';
    ctx.fillRect(0, -sh, sw + 1, sh);
    ctx.fillRect(-sw - 1, 0, sw + 1, sh + 1);
    ctx.restore();
    // золотая рамка щита
    ctx.strokeStyle = '#f2ca52'; ctx.lineWidth = 0.8 * sc;
    ctx.beginPath(); ctx.moveTo(-sw, -sh); ctx.lineTo(sw, -sh); ctx.lineTo(sw, sh * 0.15); ctx.quadraticCurveTo(sw * 0.6, sh * 0.85, 0, sh); ctx.quadraticCurveTo(-sw * 0.6, sh * 0.85, -sw, sh * 0.15); ctx.closePath(); ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  function drawWatchtowerAnim(ctx, L, bx, by, sc, t, P, env) {
    drawHoistAnim(ctx, P, bx, by, sc, t, L);
    drawBellAnim(ctx, P, bx, by, sc, t, L);
    drawSentryAnim(ctx, P, bx, by, sc, t, L);
    drawFrontParapetAndShieldsAnim(ctx, P, bx, by, sc, L);
    drawFrontRoofEaveCapAnim(ctx, P, bx, by, sc, L);
    drawTorchesAnim(ctx, P, bx, by, sc, t, L, env);
    drawBannerFlagAnim(ctx, P, bx, by, sc, t, L);
  }

  return {
    getWatchtowerLayout: getWatchtowerLayout,
    computeFlagWave: computeFlagWave,
    computeTorchFlicker: computeTorchFlicker,
    computeBellSwing: computeBellSwing,
    computeHoistState: computeHoistState,
    computeSentryState: computeSentryState,
    build: buildWatchtower,
    drawAnim: drawWatchtowerAnim
  };
});
