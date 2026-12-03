/*
 * Королевства — детализированные и анимированные «Казармы».
 * Двухэтажная каменная казарма с угловыми рустами, фахверковым фронтоном,
 * деревянной галереей-балконом со щитами, двухцветной сине-бордовой черепичной крышей
 * со слуховыми окнами, двумя дымящими кривыми кирпичными трубами, угловой башенкой
 * под синим шатром с развевающимся алым боевым знаменем (скрещённые мечи и лев),
 * левым крытым стрельбищем с бордовой крышей, мишенями, манекеном доспехов и чучелами,
 * правым навесом стражи, арочным входом с факелами и знамёнами, и гарнизоном солдат.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BarracksArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#24140b';

  /* ======================== чистая математика анимаций ======================== */
  function getBarracksLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));
    const wallH1 = 19.5 + t * 1.2;
    const wallH2 = 14.0 + t * 1.0;
    const wallTop = wallH1 + wallH2;
    const roofH = 19.5 + t * 1.5;
    const peakZ = wallTop + roofH;

    // Главный корпус (вытянут вдоль x: длинная стена смотрит на +y / вниз-влево, главный вход на +x / вниз-вправо)
    const main = {
      x0: -0.78, x1: 0.56,
      y0: -0.46, y1: 0.38,
      wallH1: wallH1, wallH2: wallH2, wallTop: wallTop,
      roofH: roofH, peakZ: peakZ
    };
    main.cx = (main.x0 + main.x1) * 0.5;
    main.cy = (main.y0 + main.y1) * 0.5;

    // Передний поперечный фахверковый фронтон (правая часть главного корпуса, x от -0.04 до 0.56)
    const cross = {
      x0: -0.04, x1: main.x1 + 0.02,
      y0: main.y0 - 0.02, y1: main.y1 + 0.04,
      wallTop: wallTop,
      peakZ: wallTop + roofH - 1.5
    };

    // Угловая дозорная башенка на правом-заднем углу (+x, -y)
    const turret = {
      x0: 0.30, x1: 0.64,
      y0: -0.68, y1: -0.34,
      baseZ: wallH1,
      wallTop: wallTop + 9.5 + t * 1.5,
      spireZ: wallTop + 28.0 + t * 2.2,
      finialZ: wallTop + 34.0 + t * 2.2,
      flagTopZ: wallTop + 53.0 + t * 2.5
    };
    turret.cx = (turret.x0 + turret.x1) * 0.5;
    turret.cy = (turret.y0 + turret.y1) * 0.5;

    // Левый крытый тренировочный навес (стрельбище и чучела) на -x стороне
    const shed = {
      x0: -1.34, x1: main.x0,
      y0: -0.14, y1: 0.44,
      hFront: 15.5,
      hBack: 20.5
    };

    // Правый навес стражи на -y стороне за башенкой
    const awning = {
      x0: 0.36, x1: 0.72,
      y0: -0.96, y1: -0.64,
      hFront: 14.5,
      hBack: 18.0
    };

    // Две кривые кирпичные трубы на заднем скате крыши (-y)
    const chimneys = [
      { x: -0.44, y: -0.34, baseZ: wallTop + 7.5, topZ: peakZ + 8.5, tiltX: -0.02, tiltY: -0.04 },
      { x: 0.14, y: -0.38, baseZ: wallTop + 6.5, topZ: peakZ + 7.0, tiltX: 0.03, tiltY: -0.04 }
    ];

    // Главные арочные ворота (+x стена)
    const gate = { x: main.x1, y: 0.02, hw: 0.19, h: 16.5 };

    // 2 настенных факела по бокам арочного входа (+x стена)
    const torches = [
      { x: gate.x + 0.07, y: gate.y + gate.hw + 0.06, z: 12.2 },
      { x: gate.x + 0.07, y: gate.y - gate.hw - 0.06, z: 12.5 }
    ];

    // 2 висячих знамени по краям фасадной стены (+x)
    const wallBanners = [
      { x: gate.x + 0.04, y: main.y1 - 0.08, z: wallH1 - 0.8, col: '#2f60a8', trim: '#e6b84c', icon: 'shield' },
      { x: gate.x + 0.04, y: main.y0 + 0.10, z: wallH1 - 0.8, col: '#b32d25', trim: '#e6b84c', icon: 'sword' }
    ];

    // 2 соломенных тренировочных чучела слева от стрельбища (анимированно покачиваются)
    const dummies = [
      { x: shed.x0 - 0.04, y: shed.y1 + 0.16, phase: 0.0 },
      { x: shed.x0 + 0.28, y: shed.y1 - 0.06, phase: 1.8 }
    ];

    return {
      tier: t,
      main: main,
      cross: cross,
      turret: turret,
      shed: shed,
      awning: awning,
      chimneys: chimneys,
      gate: gate,
      torches: torches,
      wallBanners: wallBanners,
      dummies: dummies
    };
  }

  function computeBannerFlagWave(t) {
    return {
      wave1: Math.sin(t * 3.6) * 2.4,
      wave2: Math.sin(t * 3.6 - 1.3) * 3.4,
      wave3: Math.sin(t * 3.6 - 2.6) * 4.2,
      flutter: Math.sin(t * 8.2) * 0.8
    };
  }

  function computeWallBannersWave(t) {
    return {
      waveA: Math.sin(t * 2.5) * 1.45 + Math.sin(t * 5.0) * 0.35,
      waveB: Math.sin(t * 2.5 + 1.55) * 1.45 + Math.sin(t * 4.8 + 0.8) * 0.35
    };
  }

  function computeTorchFlicker(t) {
    const out = [];
    for (let i = 0; i < 2; i++) {
      const ph = i * 2.1;
      const intensity = 0.82 + Math.sin(t * 9.5 + ph) * 0.12 + Math.sin(t * 16.3 + ph) * 0.06;
      const sway = Math.sin(t * 8.1 + ph) * 1.2 + Math.sin(t * 14.5 + ph) * 0.45;
      const height = 6.0 + Math.sin(t * 11.2 + ph) * 1.35 + Math.cos(t * 18.6 + ph) * 0.55;
      out.push({ intensity: intensity, sway: sway, height: height });
    }
    return out;
  }

  function computeDummyWobble(t) {
    // Чучела слегка покачиваются — будто их только что рубили на тренировке!
    return [0, 1].map((i) => {
      const cycle = (t * 0.45 + i * 0.52) % 1;
      const hitEnv = cycle < 0.35 ? Math.exp(-cycle * 8.5) : 0;
      const tilt = Math.sin(t * 2.0 + i * 1.7) * 0.035 + Math.sin(cycle * 28.0) * 0.14 * hitEnv;
      return { tilt: tilt, strawShake: hitEnv };
    });
  }

  function computeChimneyWisps(t, seed) {
    const out = [];
    const count = 6;
    const baseSeed = (seed || 0) * 1.9;
    for (let i = 0; i < count; i++) {
      const p = ((t * 0.28 + i / count + baseSeed * 0.13) % 1 + 1) % 1;
      const ox = p * 12.5 + Math.sin(p * 6.5 + t * 1.6 + baseSeed) * (1.8 + p * 2.8);
      const oy = -p * 24.0;
      const r = 2.0 + p * 5.2;
      const alpha = Math.sin(p * Math.PI) * 0.34;
      out.push({ ox: ox, oy: oy, r: r, alpha: alpha, p: p });
    }
    return out;
  }

  /* ======================== утилиты рисования ======================== */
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

  function drawStoneWallFace(ctx, P, p00, p10, p11, p01, rows, cols, baseLight, seed, rnd, hash) {
    const rand = rnd(hash(seed));
    const lerp3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    const at = (u, v) => lerp3(lerp3(p00, p10, u), lerp3(p01, p11, u), v);

    // Базовая заливка стены (чтобы не было зазоров)
    drawPoly3(ctx, P, [p00, p10, p11, p01], shadeHex('#8f8e88', baseLight), INK, 0.95);

    const palette = ['#9a9d9e', '#888c90', '#a6a49d', '#7b8085', '#a9957d', '#948673', '#8c9094'];
    for (let r = 0; r < rows; r++) {
      const v0 = r / rows;
      const v1 = (r + 1) / rows;
      const stagger = (r % 2) * (0.45 / cols);
      for (let c = 0; c < cols; c++) {
        const u0 = Math.max(0, c / cols - stagger);
        const u1 = Math.min(1, (c + 1) / cols - stagger);
        if (u1 - u0 < 0.04) continue;
        const col = shadeHex(palette[Math.floor(rand() * palette.length)], baseLight + (rand() - 0.5) * 0.08);
        drawPoly3(ctx, P, [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], col, 'rgba(36,20,11,0.72)', 0.65);
      }
    }
    // Чёткий внешний контур каменной стены
    drawPoly3(ctx, P, [p00, p10, p11, p01], null, INK, 1.0);
  }

  function drawCornerQuoins(ctx, P, cx, cy, z0, z1, count) {
    const dz = (z1 - z0) / count;
    for (let i = 0; i < count; i++) {
      const za = z0 + i * dz;
      const zb = za + dz;
      const wY = i % 2 === 0 ? 0.13 : 0.08;
      const wX = i % 2 === 0 ? 0.08 : 0.13;
      const cY = i % 2 === 0 ? '#a9adaf' : '#94989c';
      const cX = i % 2 === 0 ? '#84888d' : '#74787d';
      drawPoly3(ctx, P, [
        [cx - wY, cy + 0.012, za], [cx + 0.012, cy + 0.012, za],
        [cx + 0.012, cy + 0.012, zb], [cx - wY, cy + 0.012, zb]
      ], cY, INK, 0.8);
      drawPoly3(ctx, P, [
        [cx + 0.012, cy - wX, za], [cx + 0.012, cy + 0.012, za],
        [cx + 0.012, cy + 0.012, zb], [cx + 0.012, cy - wX, zb]
      ], cX, INK, 0.8);
    }
  }

  function drawShutteredWindow(ctx, P, face, cx, cy, z0, hw, hh, lit) {
    const pt = (du, dz) => face === 'y'
      ? [cx + du, cy + 0.014, z0 + dz]
      : [cx + 0.014, cy + du, z0 + dz];

    // Деревянная рама
    drawPoly3(ctx, P, [pt(-hw - 0.02, -0.8), pt(hw + 0.02, -0.8), pt(hw + 0.02, hh + 0.8), pt(-hw - 0.02, hh + 0.8)], '#633818', INK, 0.8);
    // Стекло с ромбовидным переплётом
    drawPoly3(ctx, P, [pt(-hw, 0), pt(hw, 0), pt(hw, hh), pt(-hw, hh)], lit ? '#a87d44' : '#3a2a20', INK, 0.7);
    drawLine3(ctx, P, pt(-hw, 0), pt(hw, hh), 'rgba(28,16,8,0.65)', 0.55);
    drawLine3(ctx, P, pt(hw, 0), pt(-hw, hh), 'rgba(28,16,8,0.65)', 0.55);
    drawLine3(ctx, P, pt(0, 0), pt(0, hh), 'rgba(28,16,8,0.6)', 0.55);
    // Распахнутые деревянные ставни с планками
    const sw = hw * 0.92;
    const shCol = face === 'y' ? '#a66832' : '#855023';
    drawPoly3(ctx, P, [pt(-hw - sw - 0.015, 0), pt(-hw - 0.015, 0), pt(-hw - 0.015, hh), pt(-hw - sw - 0.015, hh)], shCol, INK, 0.72);
    drawPoly3(ctx, P, [pt(hw + 0.015, 0), pt(hw + sw + 0.015, 0), pt(hw + sw + 0.015, hh), pt(hw + 0.015, hh)], shCol, INK, 0.72);
    drawLine3(ctx, P, pt(-hw - sw, hh * 0.35), pt(-hw - 0.02, hh * 0.35), 'rgba(38,18,8,0.55)', 0.55);
    drawLine3(ctx, P, pt(hw + 0.02, hh * 0.35), pt(hw + sw, hh * 0.35), 'rgba(38,18,8,0.55)', 0.55);
    // Подоконник
    drawPoly3(ctx, P, [pt(-hw - 0.04, -1.6), pt(hw + 0.04, -1.6), pt(hw + 0.04, -0.3), pt(-hw - 0.04, -0.3)], '#8c5424', INK, 0.7);
  }

  function drawShingledSlope(ctx, P, pBL, pBR, pTR, pTL, rows, cols, palette, lightShift, seed, rnd, hash) {
    const rand = rnd(hash(seed));
    const lerp3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    const at = (u, v) => lerp3(lerp3(pBL, pBR, u), lerp3(pTL, pTR, u), v);

    drawPoly3(ctx, P, [pBL, pBR, pTR, pTL], shadeHex(palette[0], lightShift - 0.14), INK, 0.9);

    for (let r = 0; r < rows; r++) {
      const v0 = r / rows;
      const v1 = Math.min(1, (r + 1.1) / rows);
      const stagger = (r % 2) * (0.38 / cols);
      for (let c = 0; c < cols; c++) {
        const u0 = Math.max(0, c / cols - stagger);
        const u1 = Math.min(1, (c + 1) / cols - stagger);
        if (u1 - u0 < 0.04) continue;
        const sBL = P.apply(null, at(u0, v0));
        const sBR = P.apply(null, at(u1, v0));
        const sTR = P.apply(null, at(u1, v1));
        const sTL = P.apply(null, at(u0, v1));
        const sBM = [(sBL[0] + sBR[0]) * 0.5, (sBL[1] + sBR[1]) * 0.5 + 1.25];

        const base = palette[Math.floor(rand() * palette.length)];
        const col = shadeHex(base, lightShift + (rand() - 0.5) * 0.07 + v0 * 0.04);

        ctx.fillStyle = col;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.72;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(sTL[0], sTL[1]);
        ctx.lineTo(sTR[0], sTR[1]);
        ctx.lineTo(sBR[0], sBR[1]);
        ctx.quadraticCurveTo(sBM[0], sBM[1], sBL[0], sBL[1]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  function drawCrookedChimney(ctx, P, ch) {
    const x = ch.x, y = ch.y, z0 = ch.baseZ, z1 = ch.topZ;
    const zMid = (z0 + z1) * 0.52;
    const w = 0.075, tx = ch.tiltX, ty = ch.tiltY;

    // Нижняя секция трубы
    drawPoly3(ctx, P, [[x - w, y + w, z0], [x + w, y + w, z0], [x + w + tx * 0.5, y + w + ty * 0.5, zMid], [x - w + tx * 0.5, y + w + ty * 0.5, zMid]], '#c25d3b', INK, 0.8);
    drawPoly3(ctx, P, [[x + w, y - w, z0], [x + w, y + w, z0], [x + w + tx * 0.5, y + w + ty * 0.5, zMid], [x + w + tx * 0.5, y - w + ty * 0.5, zMid]], '#994329', INK, 0.8);
    // Верхняя изогнутая секция
    drawPoly3(ctx, P, [[x - w + tx * 0.5, y + w + ty * 0.5, zMid], [x + w + tx * 0.5, y + w + ty * 0.5, zMid], [x + w + tx, y + w + ty, z1], [x - w + tx, y + w + ty, z1]], '#cf6844', INK, 0.8);
    drawPoly3(ctx, P, [[x + w + tx * 0.5, y - w + ty * 0.5, zMid], [x + w + tx * 0.5, y + w + ty * 0.5, zMid], [x + w + tx, y + w + ty, z1], [x + w + tx, y - w + ty, z1]], '#a34a2d', INK, 0.8);
    // Оголовок трубы
    const cw = w + 0.025;
    drawPoly3(ctx, P, [[x - cw + tx, y + cw + ty, z1 - 1.5], [x + cw + tx, y + cw + ty, z1 - 1.5], [x + cw + tx, y + cw + ty, z1 + 1.2], [x - cw + tx, y + cw + ty, z1 + 1.2]], '#d4734d', INK, 0.8);
    drawPoly3(ctx, P, [[x + cw + tx, y - cw + ty, z1 - 1.5], [x + cw + tx, y + cw + ty, z1 - 1.5], [x + cw + tx, y + cw + ty, z1 + 1.2], [x + cw + tx, y - cw + ty, z1 + 1.2]], '#a64d30', INK, 0.8);
    drawPoly3(ctx, P, [[x - cw + tx, y - cw + ty, z1 + 1.2], [x + cw + tx, y - cw + ty, z1 + 1.2], [x + cw + tx, y + cw + ty, z1 + 1.2], [x - cw + tx, y + cw + ty, z1 + 1.2]], '#2c1c14', INK, 0.75);
  }

  function drawBarrel(ctx, P, x, y, z, scale) {
    const sc = scale || 1;
    const p = P(x, y, z || 0);
    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.scale(sc, sc);
    ctx.fillStyle = 'rgba(20,12,4,0.22)';
    ctx.beginPath(); ctx.ellipse(0, 0.6, 5.2, 2.3, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8b5426'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-4.0, -7.8); ctx.quadraticCurveTo(-5.3, -4.0, -3.8, 0);
    ctx.quadraticCurveTo(0, 1.8, 3.8, 0);
    ctx.quadraticCurveTo(5.3, -4.0, 4.0, -7.8);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#3b4249'; ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-4.4, -5.6); ctx.quadraticCurveTo(0, -4.2, 4.4, -5.6);
    ctx.moveTo(-4.3, -2.0); ctx.quadraticCurveTo(0, -0.6, 4.3, -2.0);
    ctx.stroke();
    ctx.fillStyle = '#b4783c'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.ellipse(0, -7.8, 4.0, 1.75, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawTarget(ctx, P, x, y, z, scale, tilted) {
    const p = P(x, y, z);
    const s = scale || 1;
    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.scale(s, s);
    const tilt = tilted ? 0.25 : 0.12;
    const rings = [
      { r: 5.8, col: '#f2e8d4' },
      { r: 4.3, col: '#c43428' },
      { r: 2.8, col: '#f2e8d4' },
      { r: 1.4, col: '#c43428' }
    ];
    for (let i = 0; i < rings.length; i++) {
      ctx.fillStyle = rings[i].col;
      ctx.strokeStyle = i === 0 ? INK : 'rgba(36,20,11,0.35)';
      ctx.lineWidth = i === 0 ? 0.9 : 0.45;
      ctx.beginPath();
      ctx.ellipse(0, 0, rings[i].r * 0.78, rings[i].r, tilt, 0, TAU);
      ctx.fill(); ctx.stroke();
    }
    // 2 торчащие стрелы с белым оперением
    ctx.strokeStyle = '#5c3416'; ctx.lineWidth = 0.85;
    ctx.beginPath(); ctx.moveTo(-0.5, -0.6); ctx.lineTo(-4.8, -3.2); ctx.moveTo(1.2, 1.5); ctx.lineTo(-2.8, -0.8); ctx.stroke();
    ctx.fillStyle = '#f5f0e2';
    ctx.fillRect(-5.6, -4.0, 1.6, 1.1);
    ctx.fillRect(-3.6, -1.5, 1.6, 1.1);
    ctx.restore();
  }

  function drawLadder(ctx, P, x, y, h) {
    const dx = 0.11;
    drawLine3(ctx, P, [x - dx, y + 0.14, 0], [x - dx, y + 0.02, h], INK, 2.3);
    drawLine3(ctx, P, [x - dx, y + 0.14, 0], [x - dx, y + 0.02, h], '#9c602b', 1.2);
    drawLine3(ctx, P, [x + dx, y + 0.14, 0], [x + dx, y + 0.02, h], INK, 2.3);
    drawLine3(ctx, P, [x + dx, y + 0.14, 0], [x + dx, y + 0.02, h], '#9c602b', 1.2);
    for (let i = 1; i <= 5; i++) {
      const k = i / 6;
      const yy = y + 0.14 - 0.12 * k;
      const zz = h * k;
      drawLine3(ctx, P, [x - dx, yy, zz], [x + dx, yy, zz], '#7d491e', 1.15);
    }
  }

  function drawWheel(ctx, P, x, y, z, r) {
    const p = P(x, y, z);
    const rr = r || 4.8;
    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(0, 0, rr * 0.82, rr, 0.18, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#9c6430'; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.ellipse(0, 0, rr * 0.70, rr * 0.86, 0.18, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#523015'; ctx.lineWidth = 0.7;
    for (let s = 0; s < 4; s++) {
      const a = s * Math.PI / 4 + 0.2;
      ctx.beginPath(); ctx.moveTo(-Math.cos(a) * rr * 0.68, -Math.sin(a) * rr * 0.84); ctx.lineTo(Math.cos(a) * rr * 0.68, Math.sin(a) * rr * 0.84); ctx.stroke();
    }
    ctx.fillStyle = '#c48b48'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.arc(0, 0, 1.2, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawHeaterShield(ctx, x, y, sc, mode) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);
    ctx.fillStyle = '#8b95a0'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-4.0, -4.4); ctx.lineTo(4.0, -4.4); ctx.lineTo(3.6, 0.6);
    ctx.quadraticCurveTo(2.8, 4.0, 0, 5.6); ctx.quadraticCurveTo(-2.8, 4.0, -3.6, 0.6);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = mode === 'blue' ? '#3d6ea8' : mode === 'gold' ? '#b8853a' : '#855830';
    ctx.beginPath();
    ctx.moveTo(-2.8, -3.3); ctx.lineTo(2.8, -3.3); ctx.lineTo(2.5, 0.3);
    ctx.quadraticCurveTo(1.9, 2.8, 0, 4.0); ctx.quadraticCurveTo(-1.9, 2.8, -2.5, 0.3);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8c456';
    ctx.beginPath(); ctx.arc(0, -0.4, 1.2, 0, TAU); ctx.fill();
    ctx.restore();
  }

  /* ======================== сборка статической геометрии казарм ======================== */
  function buildBarracks(tier, _mat, helpers) {
    const P = helpers.P;
    const custom = helpers.custom;
    const rnd = helpers.rnd;
    const hash = helpers.hash;
    const L = getBarracksLayout(tier);
    const M = L.main;
    const C = L.cross;
    const T = L.turret;
    const S = L.shed;
    const AW = L.awning;
    const p = [];

    const BLUE_TILES = ['#2f84d2', '#2370bd', '#449ae6', '#1c5ea3'];
    const RED_TILES = ['#9d2f47', '#842238', '#b53f59', '#701b2e'];

    // 1. Правый крытый навес стражи (-y за башенкой)
    p.push(custom(AW.x0, AW.y0, 0, function (ctx) {
      // Деревянные столбы навеса
      [[AW.x0 + 0.04, AW.y0 + 0.04], [AW.x1 - 0.04, AW.y0 + 0.04], [AW.x1 - 0.04, AW.y1 - 0.04]].forEach((c) => {
        drawLine3(ctx, P, [c[0], c[1], 0], [c[0], c[1], AW.hFront], INK, 3.2);
        drawLine3(ctx, P, [c[0], c[1], 0], [c[0], c[1], AW.hFront], '#874e20', 1.8);
      });
      // Ящик с припасами под навесом
      drawPoly3(ctx, P, [[AW.x0 + 0.06, AW.y1 - 0.14, 0], [AW.x0 + 0.24, AW.y1 - 0.14, 0], [AW.x0 + 0.24, AW.y1 - 0.14, 5.2], [AW.x0 + 0.06, AW.y1 - 0.14, 5.2]], '#965c29', INK, 0.75);
      drawPoly3(ctx, P, [[AW.x0 + 0.24, AW.y1 - 0.30, 0], [AW.x0 + 0.24, AW.y1 - 0.14, 0], [AW.x0 + 0.24, AW.y1 - 0.14, 5.2], [AW.x0 + 0.24, AW.y1 - 0.30, 5.2]], '#75441c', INK, 0.75);
      drawPoly3(ctx, P, [[AW.x0 + 0.06, AW.y1 - 0.30, 5.2], [AW.x0 + 0.24, AW.y1 - 0.30, 5.2], [AW.x0 + 0.24, AW.y1 - 0.14, 5.2], [AW.x0 + 0.06, AW.y1 - 0.14, 5.2]], '#b5773c', INK, 0.75);
      // Синяя черепичная крыша навеса
      drawShingledSlope(ctx, P, [AW.x0, AW.y0 - 0.04, AW.hFront], [AW.x1 + 0.05, AW.y0 - 0.04, AW.hFront], [AW.x1 + 0.05, AW.y1, AW.hBack], [AW.x0, AW.y1, AW.hBack], 3, 4, BLUE_TILES, -0.04, 'br-awn-' + tier, rnd, hash);
    }));

    // 2. Левый тренировочный навес-стрельбище (-x сторона, бордовая крыша)
    p.push(custom(S.x0 + 0.2, S.y0 + 0.2, 0, function (ctx) {
      // Утоптанная земляная площадка под стрельбищем
      drawPoly3(ctx, P, [[S.x0 - 0.08, S.y0 - 0.04, 0], [S.x1, S.y0 - 0.04, 0], [S.x1, S.y1 + 0.22, 0], [S.x0 - 0.08, S.y1 + 0.22, 0]], 'rgba(92,72,44,0.22)');
      // Задняя деревянная дощатая стена стрельбища (-y)
      drawPoly3(ctx, P, [[S.x0, S.y0, 0], [S.x1, S.y0, 0], [S.x1, S.y0, S.hBack], [S.x0, S.y0, S.hBack]], '#6e4320', INK, 0.9);
      for (let i = 1; i < 6; i++) {
        const xx = S.x0 + (S.x1 - S.x0) * (i / 6);
        drawLine3(ctx, P, [xx, S.y0 + 0.005, 0.5], [xx, S.y0 + 0.005, S.hBack - 0.5], 'rgba(34,16,6,0.45)', 0.65);
      }
      // Левая боковая стена навеса (-x)
      drawPoly3(ctx, P, [[S.x0, S.y0, 0], [S.x0, S.y1, 0], [S.x0, S.y1, S.hFront], [S.x0, S.y0, S.hBack]], '#5a3618', INK, 0.9);

      // Мишень на задней стене + мишень на треноге + манекен стальных доспехов!
      drawTarget(ctx, P, S.x0 + 0.34, S.y0 + 0.04, 9.5, 0.85, false);
      // Манекен рыцарских доспехов у стыка со стеной казармы
      const am = P(S.x1 - 0.09, S.y0 + 0.16, 0);
      ctx.save(); ctx.translate(am[0], am[1]);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -8); ctx.stroke();
      ctx.fillStyle = '#8b96a2'; ctx.strokeStyle = INK; ctx.lineWidth = 0.75;
      ctx.beginPath(); ctx.ellipse(0, -10.5, 3.8, 4.6, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#a8b2bd';
      ctx.beginPath(); ctx.arc(0, -16.2, 2.5, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#24140b'; ctx.fillRect(-1.5, -16.5, 3.0, 0.8);
      ctx.restore();

      // Мишень на деревянной треноге
      const tx = S.x0 + 0.36, ty = S.y1 - 0.14;
      drawLine3(ctx, P, [tx - 0.06, ty + 0.05, 0], [tx, ty, 7.5], '#5c3416', 1.3);
      drawLine3(ctx, P, [tx + 0.06, ty + 0.05, 0], [tx, ty, 7.5], '#5c3416', 1.3);
      drawTarget(ctx, P, tx, ty, 7.8, 0.92, true);

      // Передний левый деревянный столб навеса + укосина
      drawLine3(ctx, P, [S.x0 + 0.02, S.y1, 0], [S.x0 + 0.02, S.y1, S.hFront], INK, 3.4);
      drawLine3(ctx, P, [S.x0 + 0.02, S.y1, 0], [S.x0 + 0.02, S.y1, S.hFront], '#8f5524', 1.9);
      drawLine3(ctx, P, [S.x0 + 0.02, S.y1, S.hFront - 4.0], [S.x0 + 0.16, S.y1, S.hFront], '#7a461c', 1.5);

      // Бордовая черепичная крыша навеса стрельбища
      drawShingledSlope(ctx, P, [S.x0 - 0.06, S.y1 + 0.05, S.hFront], [S.x1 + 0.02, S.y1 + 0.05, S.hFront], [S.x1 + 0.02, S.y0 - 0.04, S.hBack], [S.x0 - 0.06, S.y0 - 0.04, S.hBack], 4, 5, RED_TILES, 0.04, 'br-shed-' + tier, rnd, hash);
    }));

    // 3. Главный корпус казарм: 1-й каменный этаж, угловые русты, 2-й деревянно-фахверковый этаж и балкон
    p.push({
      d: M.cx + M.cy, z: 1, draw: function (ctx) {
        // Мягкая тень под зданием
        const sh = P(M.cx + 0.05, M.cy + 0.1, 0);
        ctx.fillStyle = 'rgba(20,12,4,0.18)';
        ctx.beginPath(); ctx.ellipse(sh[0], sh[1] + 5, 62, 26, 0, 0, TAU); ctx.fill();

        // -- 1-Й ЭТАЖ: КАМЕННАЯ КЛАДКА --
        // +y длинная стена (смотрит влево-вниз)
        drawStoneWallFace(ctx, P, [M.x0, M.y1, 0], [M.x1, M.y1, 0], [M.x1, M.y1, M.wallH1], [M.x0, M.y1, M.wallH1], 5, 7, 0.04, 'br-stone-Y-' + tier, rnd, hash);
        // +x фасадная входная стена (смотрит вправо-вниз)
        drawStoneWallFace(ctx, P, [M.x1, M.y1, 0], [M.x1, M.y0, 0], [M.x1, M.y0, M.wallH1], [M.x1, M.y1, M.wallH1], 5, 5, -0.08, 'br-stone-X-' + tier, rnd, hash);
        // Крупные угловые каменные русты на переднем углу (M.x1, M.y1)
        drawCornerQuoins(ctx, P, M.x1, M.y1, 0, M.wallH1, 5);

        // Окна со ставнями и настенная мишень на длинной (+y) стене
        drawShutteredWindow(ctx, P, 'y', M.x0 + 0.25, M.y1, 9.0, 0.075, 6.2, false);
        drawTarget(ctx, P, M.x0 + 0.65, M.y1 + 0.02, 10.5, 0.92, false);
        drawShutteredWindow(ctx, P, 'y', M.x1 - 0.28, M.y1, 6.2, 0.075, 6.2, false);

        // Главные арочные дубовые ворота на фасадной (+x) стене!
        const gt = L.gate;
        const segs = 7;
        const archIn = [], archOut = [];
        for (let i = 0; i <= segs; i++) {
          const a = Math.PI * (1 - i / segs);
          archIn.push([gt.x + 0.015, gt.y + Math.cos(a) * gt.hw, gt.h - 5.0 + Math.sin(a) * 5.2]);
          archOut.push([gt.x + 0.015, gt.y + Math.cos(a) * (gt.hw + 0.075), gt.h - 5.0 + Math.sin(a) * 7.6]);
        }
        const doorPts = [[gt.x + 0.015, gt.y + gt.hw, 0], [gt.x + 0.015, gt.y - gt.hw, 0]];
        for (let i = segs; i >= 0; i--) doorPts.push(archIn[i]);
        drawPoly3(ctx, P, doorPts, '#7d4a20', INK, 0.9);
        for (let k = -0.6; k <= 0.61; k += 0.4) {
          const yy = gt.y + gt.hw * k;
          const tz = gt.h - 5.0 + Math.sqrt(Math.max(0, 1 - k * k)) * 5.0;
          drawLine3(ctx, P, [gt.x + 0.02, yy, 0.5], [gt.x + 0.02, yy, tz], 'rgba(36,18,8,0.65)', 0.7);
        }
        // Железные полосы и дверное кольцо
        [5.2, 10.4].forEach((hz) => {
          drawPoly3(ctx, P, [
            [gt.x + 0.022, gt.y - gt.hw * 0.92, hz - 0.75], [gt.x + 0.022, gt.y + gt.hw * 0.92, hz - 0.75],
            [gt.x + 0.022, gt.y + gt.hw * 0.92, hz + 0.85], [gt.x + 0.022, gt.y - gt.hw * 0.92, hz + 0.85]
          ], '#4f5760', INK, 0.65);
        });
        const rg = P(gt.x + 0.028, gt.y + gt.hw * 0.25, 7.6);
        ctx.strokeStyle = '#c4cdd6'; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(rg[0], rg[1], 1.6, 0, TAU); ctx.stroke();
        // Каменные клинья арки
        for (let i = 0; i < segs; i++) {
          drawPoly3(ctx, P, [archIn[i], archOut[i], archOut[i + 1], archIn[i + 1]], i % 2 === 0 ? '#a4a7aa' : '#8d9092', INK, 0.82);
        }
        // Гербовый щит-замок над аркой ворот
        const ks = P(gt.x + 0.03, gt.y, gt.h + 2.2);
        drawHeaterShield(ctx, ks[0], ks[1], 0.88, 'gold');

        // Кронштейны двух настенных факелов у ворот
        for (const tr of L.torches) {
          drawLine3(ctx, P, [tr.x - 0.05, tr.y, tr.z - 4.8], [tr.x, tr.y, tr.z - 4.8], '#464e57', 1.5);
          drawLine3(ctx, P, [tr.x - 0.02, tr.y, tr.z - 6.8], [tr.x, tr.y, tr.z - 0.8], '#7c481e', 2.0);
        }

        // -- 2-Й ЭТАЖ: ДЕРЕВЯННАЯ ГАЛЕРЕЯ СЛЕВА + ФАХВЕРКОВЫЙ ФРОНТОН СПРАВА --
        // Разделительный карнизный брус между 1-м и 2-м этажом
        drawPoly3(ctx, P, [[M.x0 - 0.03, M.y1 + 0.03, M.wallH1 - 0.8], [M.x1 + 0.03, M.y1 + 0.03, M.wallH1 - 0.8], [M.x1 + 0.03, M.y1 + 0.03, M.wallH1 + 1.8], [M.x0 - 0.03, M.y1 + 0.03, M.wallH1 + 1.8]], '#8f5524', INK, 0.85);
        drawPoly3(ctx, P, [[M.x1 + 0.03, M.y0 - 0.03, M.wallH1 - 0.8], [M.x1 + 0.03, M.y1 + 0.03, M.wallH1 - 0.8], [M.x1 + 0.03, M.y1 + 0.03, M.wallH1 + 1.8], [M.x1 + 0.03, M.y0 - 0.03, M.wallH1 + 1.8]], '#70411a', INK, 0.85);

        // Левая дощатая стена 2-го этажа позади балкона (x от M.x0 до C.x0)
        drawPoly3(ctx, P, [[M.x0, M.y1, M.wallH1 + 1.5], [C.x0, M.y1, M.wallH1 + 1.5], [C.x0, M.y1, M.wallTop], [M.x0, M.y1, M.wallTop]], '#9c622e', INK, 0.9);
        for (let z = M.wallH1 + 4.5; z < M.wallTop; z += 3.0) {
          drawLine3(ctx, P, [M.x0, M.y1 + 0.006, z], [C.x0, M.y1 + 0.006, z], 'rgba(38,18,8,0.45)', 0.65);
        }
        // Дверца на балкон
        drawPoly3(ctx, P, [[M.x0 + 0.22, M.y1 + 0.01, M.wallH1 + 1.8], [M.x0 + 0.38, M.y1 + 0.01, M.wallH1 + 1.8], [M.x0 + 0.38, M.y1 + 0.01, M.wallTop - 2.2], [M.x0 + 0.22, M.y1 + 0.01, M.wallTop - 2.2]], '#6d3e18', INK, 0.78);

        // Выступающий деревянный балкон с перилами и 2 щитами!
        const by = M.y1 + 0.14;
        const bz = M.wallH1 + 1.2;
        const brz = bz + 6.5;
        drawPoly3(ctx, P, [[M.x0 - 0.03, M.y1, bz], [C.x0, M.y1, bz], [C.x0, by, bz], [M.x0 - 0.03, by, bz]], '#7d4a20', INK, 0.8);
        drawPoly3(ctx, P, [[M.x0 - 0.03, by, bz - 1.5], [C.x0, by, bz - 1.5], [C.x0, by, bz + 1.0], [M.x0 - 0.03, by, bz + 1.0]], '#965a28', INK, 0.8);
        // Балясины и поручень балкона
        for (let i = 0; i <= 6; i++) {
          const xx = M.x0 + (C.x0 - M.x0) * (i / 6);
          drawLine3(ctx, P, [xx, by, bz + 0.8], [xx, by, brz], '#6e3e19', 1.3);
        }
        drawPoly3(ctx, P, [[M.x0 - 0.04, by, brz - 1.0], [C.x0 + 0.02, by, brz - 1.0], [C.x0 + 0.02, by, brz + 0.9], [M.x0 - 0.04, by, brz + 0.9]], '#b87a3d', INK, 0.82);
        // 2 щита, навешанных на перила балкона (как на референсе!)
        const sh1 = P(M.x0 + 0.20, by + 0.02, bz + 3.2);
        const sh2 = P(M.x0 + 0.50, by + 0.02, bz + 3.2);
        drawHeaterShield(ctx, sh1[0], sh1[1], 0.78, 'blue');
        drawHeaterShield(ctx, sh2[0], sh2[1], 0.78, 'wood');

        // Правая фахверковая половина 2-го этажа (кремовая штукатурка + дубовые балки + ставни)
        // +y стена поперечного фронтона
        drawPoly3(ctx, P, [[C.x0, C.y1, M.wallH1 + 1.5], [C.x1, C.y1, M.wallH1 + 1.5], [C.x1, C.y1, M.wallTop], [C.x0, C.y1, M.wallTop]], '#e6d5b2', INK, 0.9);
        // Треугольник фронтона (+y)
        const cMidX = (C.x0 + C.x1) * 0.5;
        drawPoly3(ctx, P, [[C.x0, C.y1, M.wallTop], [C.x1, C.y1, M.wallTop], [cMidX, C.y1, C.peakZ]], '#dfcba3', INK, 0.9);
        // Фахверк на +y фронтоне
        drawLine3(ctx, P, [C.x0, C.y1 + 0.008, M.wallTop], [C.x1, C.y1 + 0.008, M.wallTop], '#6e3f1a', 2.0);
        drawLine3(ctx, P, [cMidX, C.y1 + 0.008, M.wallTop], [cMidX, C.y1 + 0.008, C.peakZ - 1.0], '#6e3f1a', 1.8);
        drawLine3(ctx, P, [C.x0 + 0.04, C.y1 + 0.008, M.wallTop], [cMidX, C.y1 + 0.008, M.wallTop + 8.0], '#6e3f1a', 1.4);
        drawLine3(ctx, P, [C.x1 - 0.04, C.y1 + 0.008, M.wallTop], [cMidX, C.y1 + 0.008, M.wallTop + 8.0], '#6e3f1a', 1.4);
        drawShutteredWindow(ctx, P, 'y', cMidX, C.y1, M.wallH1 + 5.0, 0.08, 6.2, true);

        // +x фасадная стена 2-го этажа (два окна со ставнями + фахверк)
        drawPoly3(ctx, P, [[C.x1, M.y0, M.wallH1 + 1.5], [C.x1, C.y1, M.wallH1 + 1.5], [C.x1, C.y1, M.wallTop], [C.x1, M.y0, M.wallTop]], '#ccb690', INK, 0.9);
        // Фасадный фронтон на +x стороне
        drawPoly3(ctx, P, [[C.x1, M.y0, M.wallTop], [C.x1, C.y1, M.wallTop], [C.x1, M.cy, M.peakZ - 1.5]], '#bfa780', INK, 0.9);
        drawLine3(ctx, P, [C.x1 + 0.008, M.y0, M.wallTop], [C.x1 + 0.008, C.y1, M.wallTop], '#5c3314', 2.0);
        drawLine3(ctx, P, [C.x1 + 0.008, M.cy, M.wallH1 + 1.5], [C.x1 + 0.008, M.cy, M.peakZ - 2.0], '#5c3314', 2.0);
        drawLine3(ctx, P, [C.x1 + 0.008, C.y1 - 0.02, M.wallH1 + 1.5], [C.x1 + 0.008, C.y1 - 0.02, M.wallTop], '#5c3314', 2.4);
        drawShutteredWindow(ctx, P, 'x', C.x1, 0.16, M.wallH1 + 4.8, 0.075, 5.8, false);
        drawShutteredWindow(ctx, P, 'x', C.x1, -0.18, M.wallH1 + 4.8, 0.075, 5.8, false);
      }
    });

    // 4. Трубы, двухцветные сине-бордовые крыши, 2 слуховых окна и угловая синяя башенка
    p.push({
      d: M.cx + M.cy + 0.04, z: 2, draw: function (ctx) {
        // 2 кривые кирпичные трубы позади конька
        for (const ch of L.chimneys) drawCrookedChimney(ctx, P, ch);

        const ov = 0.07;
        const zEave = M.wallTop - 1.5;

        // -- ОСНОВНАЯ ДЛИННАЯ СИНЕ-ЧЕРЕПИЧНАЯ КРЫША (конёк вдоль x) --
        // Задний скат (-y) чуть виден над коньком сзади
        drawPoly3(ctx, P, [
          [M.x0 - ov, M.y0 - ov, zEave], [M.x1 + ov, M.y0 - ov, zEave],
          [M.x1 + ov, M.cy, M.peakZ], [M.x0 - ov, M.cy, M.peakZ]
        ], '#1c538c', INK, 0.85);

        // Передний скат (+y) — ярко-синяя волнистая черепица!
        drawShingledSlope(ctx, P,
          [M.x0 - ov, M.y1 + ov, zEave], [M.x1 + ov, M.y1 + ov, zEave],
          [M.x1 + ov, M.cy, M.peakZ], [M.x0 - ov, M.cy, M.peakZ],
          6, 9, BLUE_TILES, 0.05, 'br-roof-main-' + tier, rnd, hash);

        // 2 слуховых дормер-окна на синем скате основной крыши!
        [-0.50, -0.20].forEach((dx) => {
          const dy = M.y1 - 0.12;
          const dz = M.wallTop + 6.0;
          const dw = 0.11;
          drawPoly3(ctx, P, [[dx - dw, dy + 0.12, dz], [dx + dw, dy + 0.12, dz], [dx + dw, dy + 0.12, dz + 5.5], [dx, dy + 0.12, dz + 9.2], [dx - dw, dy + 0.12, dz + 5.5]], '#8b5324', INK, 0.8);
          drawPoly3(ctx, P, [[dx - dw * 0.55, dy + 0.125, dz + 1.0], [dx + dw * 0.55, dy + 0.125, dz + 1.0], [dx + dw * 0.55, dy + 0.125, dz + 4.8], [dx, dy + 0.125, dz + 6.5], [dx - dw * 0.55, dy + 0.125, dz + 4.8]], '#402614', INK, 0.65);
          // крыша дормера (синяя черепица)
          drawPoly3(ctx, P, [[dx - dw - 0.03, dy + 0.15, dz + 5.2], [dx, dy + 0.15, dz + 9.6], [dx, dy - 0.10, dz + 9.6], [dx - dw - 0.03, dy - 0.10, dz + 5.2]], '#2c7bc7', INK, 0.78);
          drawPoly3(ctx, P, [[dx, dy + 0.15, dz + 9.6], [dx + dw + 0.03, dy + 0.15, dz + 5.2], [dx + dw + 0.03, dy - 0.10, dz + 5.2], [dx, dy - 0.10, dz + 9.6]], '#1e5fa1', INK, 0.78);
        });

        // Главный изогнутый коньковый брус
        drawPoly3(ctx, P, [
          [M.x0 - ov, M.cy - 0.04, M.peakZ + 2.4], [M.x1 + ov, M.cy - 0.04, M.peakZ + 2.4],
          [M.x1 + ov, M.cy + 0.04, M.peakZ + 2.4], [M.x0 - ov, M.cy + 0.04, M.peakZ + 2.4]
        ], '#dfa150', INK, 0.82);
        drawPoly3(ctx, P, [
          [M.x0 - ov, M.cy + 0.04, M.peakZ - 0.2], [M.x1 + ov, M.cy + 0.04, M.peakZ - 0.2],
          [M.x1 + ov, M.cy + 0.04, M.peakZ + 2.4], [M.x0 - ov, M.cy + 0.04, M.peakZ + 2.4]
        ], '#a8692c', INK, 0.82);

        // -- ПОПЕРЕЧНЫЙ ФРОНТОН КРЫШИ: ДВУХЦВЕТНАЯ (СЛЕВА СИНЯЯ, СПРАВА БОРДОВАЯ ЧЕРЕПИЦА!) --
        const cMidX = (C.x0 + C.x1) * 0.5;
        const cEave = M.wallTop - 1.5;
        // Левый скат поперечного фронтона (-x, СИНИЙ!)
        drawShingledSlope(ctx, P,
          [C.x0 - 0.05, C.y1 + 0.06, cEave], [C.x0 - 0.05, M.cy, cEave],
          [cMidX, M.cy, C.peakZ], [cMidX, C.y1 + 0.06, C.peakZ],
          5, 4, BLUE_TILES, 0.06, 'br-cross-B-' + tier, rnd, hash);
        // Правый скат поперечного фронтона (+x, БОРДОВЫЙ — точное попадание в референс!)
        drawShingledSlope(ctx, P,
          [C.x1 + 0.05, C.y1 + 0.06, cEave], [C.x1 + 0.05, M.cy, cEave],
          [cMidX, M.cy, C.peakZ], [cMidX, C.y1 + 0.06, C.peakZ],
          5, 4, RED_TILES, -0.02, 'br-cross-R-' + tier, rnd, hash);
        // Ветровые доски и коньковый брус поперечного фронтона
        drawPoly3(ctx, P, [[C.x0 - 0.05, C.y1 + 0.06, cEave], [cMidX, C.y1 + 0.06, C.peakZ], [cMidX, C.y1 + 0.06, C.peakZ - 2.0], [C.x0 - 0.05, C.y1 + 0.06, cEave - 2.0]], '#9c6028', INK, 0.8);
        drawPoly3(ctx, P, [[cMidX, C.y1 + 0.06, C.peakZ], [C.x1 + 0.05, C.y1 + 0.06, cEave], [C.x1 + 0.05, C.y1 + 0.06, cEave - 2.0], [cMidX, C.y1 + 0.06, C.peakZ - 2.0]], '#7a471d', INK, 0.8);
        drawPoly3(ctx, P, [[cMidX - 0.035, M.cy, C.peakZ + 2.0], [cMidX + 0.035, M.cy, C.peakZ + 2.0], [cMidX + 0.035, C.y1 + 0.08, C.peakZ + 2.0], [cMidX - 0.035, C.y1 + 0.08, C.peakZ + 2.0]], '#dfa150', INK, 0.8);

        // -- УГЛОВАЯ КВАДРАТНАЯ БАШЕНКА С СИНИМ ЧЕРЕПИЧНЫМ ШАТРОМ --
        // Деревянно-штукатурный ярус башенки
        drawPoly3(ctx, P, [[T.x0, T.y1, T.baseZ], [T.x1, T.y1, T.baseZ], [T.x1, T.y1, T.wallTop], [T.x0, T.y1, T.wallTop]], '#d9c5a0', INK, 0.9);
        drawPoly3(ctx, P, [[T.x1, T.y0, T.baseZ], [T.x1, T.y1, T.baseZ], [T.x1, T.y1, T.wallTop], [T.x1, T.y0, T.wallTop]], '#bda781', INK, 0.9);
        // Деревянные угловые столбы и карниз башенки
        [[T.x0, T.y1], [T.x1, T.y1], [T.x1, T.y0]].forEach((c) => {
          drawLine3(ctx, P, [c[0], c[1], T.baseZ], [c[0], c[1], T.wallTop], '#6e3f1a', 2.4);
        });
        // Арочная бойница на правой стене башенки
        const tyMid = (T.y0 + T.y1) * 0.5;
        drawPoly3(ctx, P, [
          [T.x1 + 0.01, tyMid - 0.06, T.baseZ + 12.0], [T.x1 + 0.01, tyMid + 0.06, T.baseZ + 12.0],
          [T.x1 + 0.01, tyMid + 0.06, T.wallTop - 4.0], [T.x1 + 0.01, tyMid, T.wallTop - 1.8], [T.x1 + 0.01, tyMid - 0.06, T.wallTop - 4.0]
        ], '#382112', INK, 0.8);

        // Пирамидальный синий черепичный шатёр башенки!
        const tr = (T.x1 - T.x0) * 0.5 + 0.08;
        const apex = [T.cx, T.cy, T.spireZ];
        const cFL = [T.cx - tr, T.cy + tr, T.wallTop - 1.0];
        const cFF = [T.cx + tr, T.cy + tr, T.wallTop - 1.0];
        const cFR = [T.cx + tr, T.cy - tr, T.wallTop - 1.0];
        drawShingledSlope(ctx, P, cFL, cFF, apex, apex, 5, 4, BLUE_TILES, 0.06, 'br-tur-L-' + tier, rnd, hash);
        drawShingledSlope(ctx, P, cFF, cFR, apex, apex, 5, 4, BLUE_TILES, -0.09, 'br-tur-R-' + tier, rnd, hash);
        // Конический серый металлический колпак на вершине башенки
        const capTip = P(T.cx, T.cy, T.finialZ);
        const capL = P(T.cx - 0.08, T.cy + 0.08, T.spireZ - 2.8);
        const capC = P(T.cx + 0.08, T.cy + 0.08, T.spireZ - 2.8);
        const capR = P(T.cx + 0.08, T.cy - 0.08, T.spireZ - 2.8);
        ctx.fillStyle = '#8b95a0'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.moveTo(capL[0], capL[1]); ctx.lineTo(capC[0], capC[1]); ctx.lineTo(capTip[0], capTip[1]); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#5e6873';
        ctx.beginPath(); ctx.moveTo(capC[0], capC[1]); ctx.lineTo(capR[0], capR[1]); ctx.lineTo(capTip[0], capTip[1]); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    });

    // 5. Передние пропсы вдоль левой стены (+y): бочка, 2 лестницы, щит, колесо, открытый сундук с мечами и стойка мечей
    p.push(custom(M.cx, M.y1 + 0.25, 0, function (ctx) {
      drawBarrel(ctx, P, M.x0 + 0.14, M.y1 + 0.14, 0, 0.92);
      drawLadder(ctx, P, M.x0 + 0.36, M.y1, 14.5);
      // Круглый щит и колесо, прислонённые к стене
      const shP = P(M.x0 + 0.72, M.y1 + 0.10, 4.2);
      ctx.fillStyle = '#8c5a2c'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.ellipse(shP[0], shP[1], 3.8, 4.6, 0.16, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b4bcc4'; ctx.beginPath(); ctx.arc(shP[0], shP[1], 1.3, 0, TAU); ctx.fill();
      drawWheel(ctx, P, M.x0 + 0.86, M.y1 + 0.12, 4.4, 4.8);

      // Открытый сундук с торчащими мечами
      const chX = M.x1 - 0.30, chY = M.y1 + 0.14;
      drawPoly3(ctx, P, [[chX - 0.11, chY - 0.07, 4.2], [chX + 0.11, chY - 0.07, 4.2], [chX + 0.11, chY - 0.11, 8.2], [chX - 0.11, chY - 0.11, 8.2]], '#7d4b20', INK, 0.75);
      // клинки внутри сундука
      drawLine3(ctx, P, [chX - 0.04, chY, 3.5], [chX - 0.08, chY, 7.2], '#d4dce4', 1.2);
      drawLine3(ctx, P, [chX + 0.04, chY, 3.5], [chX + 0.08, chY, 7.6], '#d4dce4', 1.2);
      drawPoly3(ctx, P, [[chX - 0.11, chY + 0.07, 0], [chX + 0.11, chY + 0.07, 0], [chX + 0.11, chY + 0.07, 4.5], [chX - 0.11, chY + 0.07, 4.5]], '#9c622e', INK, 0.8);
      drawPoly3(ctx, P, [[chX + 0.11, chY - 0.07, 0], [chX + 0.11, chY + 0.07, 0], [chX + 0.11, chY + 0.07, 4.5], [chX + 0.11, chY - 0.07, 4.5]], '#78471e', INK, 0.8);

      // Вторая лестница у переднего угла
      drawLadder(ctx, P, M.x1 - 0.10, M.y1, 15.5);

      // Левая оружейная стойка с мечами и алебардой перед стрельбищем!
      const rx = S.x0 + 0.38, ry = S.y1 + 0.34;
      drawLine3(ctx, P, [rx - 0.18, ry, 0], [rx - 0.18, ry, 7.5], '#6b3c18', 1.8);
      drawLine3(ctx, P, [rx + 0.18, ry, 0], [rx + 0.18, ry, 7.5], '#6b3c18', 1.8);
      drawLine3(ctx, P, [rx - 0.20, ry, 6.2], [rx + 0.20, ry, 6.2], '#8f5524', 1.7);
      // 3 меча и 1 высокая алебарда
      [-0.10, 0.0, 0.10].forEach((dx, idx) => {
        drawLine3(ctx, P, [rx + dx, ry + 0.01, 1.0], [rx + dx, ry + 0.01, idx === 2 ? 13.5 : 8.5], '#d6dee6', 1.35);
        drawLine3(ctx, P, [rx + dx - 0.03, ry + 0.01, 7.2], [rx + dx + 0.03, ry + 0.01, 7.2], '#c48e2c', 1.1);
      });
    }));

    // 6. Оружейные стойки со щитами и копьями по бокам главных ворот (+x) + колесо и бочка справа
    p.push(custom(M.x1 + 0.20, M.cy + 0.15, 0, function (ctx) {
      [M.y1 - 0.06, M.y0 + 0.16].forEach((ry) => {
        const rx = M.x1 + 0.16;
        drawLine3(ctx, P, [rx, ry - 0.10, 0], [rx, ry - 0.10, 7.5], '#6b3c18', 1.7);
        drawLine3(ctx, P, [rx, ry + 0.10, 0], [rx, ry + 0.10, 7.5], '#6b3c18', 1.7);
        drawLine3(ctx, P, [rx, ry - 0.12, 6.2], [rx, ry + 0.12, 6.2], '#8f5524', 1.6);
        [-0.06, 0.0, 0.06].forEach((dy) => {
          drawLine3(ctx, P, [rx, ry + dy, 0.8], [rx, ry + dy, 13.5], '#693c18', 1.1);
          const tp = P(rx, ry + dy, 14.5);
          ctx.fillStyle = '#d4dce4'; ctx.strokeStyle = INK; ctx.lineWidth = 0.55;
          ctx.beginPath(); ctx.moveTo(tp[0], tp[1] - 2.4); ctx.lineTo(tp[0] + 1.4, tp[1] + 1.2); ctx.lineTo(tp[0] - 1.4, tp[1] + 1.2); ctx.closePath(); ctx.fill(); ctx.stroke();
        });
        const shP = P(rx + 0.04, ry + 0.04, 4.8);
        drawHeaterShield(ctx, shP[0], shP[1], 0.88, 'wood');
      });
      drawWheel(ctx, P, M.x1 + 0.12, M.y0 + 0.02, 4.4, 4.6);
      drawBarrel(ctx, P, M.x1 + 0.10, M.y0 - 0.12, 0, 0.88);
    }));

    return {
      prims: p,
      flags: [],
      smoke: L.chimneys.map((ch) => [ch.x + ch.tiltX, ch.y + ch.tiltY, ch.topZ + 1.5]),
      barracks: [L],
      actors: [
        // Красный бородатый рыцарь-сержант в стальных латах с мечом перед воротами
        { x: M.x1 + 0.44, y: 0.22, act: 'barrackDrill', dir: 1, barracksUnit: 'sergeant' },
        // Новобранец-рабочий с дровами у левой оружейной стойки
        { x: S.x0 + 0.62, y: S.y1 + 0.44, act: 'carry', dir: -1, barracksUnit: 'recruit' },
        // Два копейщика-часовых у правого навеса стражи
        { x: AW.x1 + 0.06, y: AW.y1 - 0.14, act: 'guard', dir: 1, barracksUnit: 'spearguard' },
        { x: AW.x1 + 0.22, y: AW.y0 + 0.04, act: 'guard', dir: -1, barracksUnit: 'spearguard' },
        // Патрульный солдат с рюкзаком и копьём на плече
        { x: M.x1 + 0.58, y: -0.36, act: 'barrackMarch', dir: -1, barracksUnit: 'patrol' }
      ]
    };
  }

  /* ======================== живая анимация казарм ======================== */
  function drawDummiesAnim(ctx, P, bx, by, sc, t, L) {
    const wob = computeDummyWobble(t);
    for (let i = 0; i < L.dummies.length; i++) {
      const dm = L.dummies[i];
      const w = wob[i];
      const base = P(bx + dm.x * sc, by + dm.y * sc, 0);

      ctx.save();
      ctx.translate(base[0], base[1]);
      ctx.scale(sc, sc);
      // Тень
      ctx.fillStyle = 'rgba(20,12,4,0.22)';
      ctx.beginPath(); ctx.ellipse(0, 0.5, 4.6, 1.8, 0, 0, TAU); ctx.fill();

      ctx.rotate(w.tilt);
      // Деревянный столб-крестовина
      ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -14.5); ctx.moveTo(-6.2, -9.8); ctx.lineTo(6.2, -9.8); ctx.stroke();
      ctx.strokeStyle = '#7a481e'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -14.5); ctx.moveTo(-6.2, -9.8); ctx.lineTo(6.2, -9.8); ctx.stroke();

      // Соломенное туловище чучела (золотисто-жёлтая мешковина)
      ctx.fillStyle = '#e0b84c'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.ellipse(0, -9.2, 3.2, 4.4, 0, 0, TAU); ctx.fill(); ctx.stroke();
      // Рукава-солома на перекладине
      ctx.beginPath(); ctx.ellipse(-4.6, -9.8, 2.0, 1.2, 0.1, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(4.6, -9.8, 2.0, 1.2, -0.1, 0, TAU); ctx.fill(); ctx.stroke();
      // Верёвочный пояс
      ctx.strokeStyle = '#6e4219'; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(-3.0, -8.5); ctx.lineTo(3.0, -8.5); ctx.stroke();
      // Соломенная голова с нарисованной рожицей
      ctx.fillStyle = '#ebca64'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(0, -15.2, 2.7, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#24140b';
      ctx.fillRect(-1.1, -15.8, 0.7, 0.7);
      ctx.fillRect(0.5, -15.8, 0.7, 0.7);
      ctx.fillRect(-0.8, -14.2, 1.6, 0.5);
      ctx.restore();
    }
  }

  function drawWallBannersAnim(ctx, P, bx, by, sc, L, wave) {
    const waves = [wave.waveA, wave.waveB];
    for (let i = 0; i < L.wallBanners.length; i++) {
      const bn = L.wallBanners[i];
      const top = P(bx + bn.x * sc, by + bn.y * sc, bn.z * sc);
      const wv = waves[i] * sc;
      const bw = 3.1 * sc, bh = 10.2 * sc;

      ctx.save();
      ctx.translate(top[0], top[1]);
      ctx.strokeStyle = '#4a2a12'; ctx.lineWidth = 1.2 * sc;
      ctx.beginPath(); ctx.moveTo(-bw - 1.2 * sc, 0); ctx.lineTo(bw + 1.2 * sc, 0); ctx.stroke();

      ctx.fillStyle = bn.col; ctx.strokeStyle = INK; ctx.lineWidth = 0.78 * sc;
      ctx.beginPath();
      ctx.moveTo(-bw, 0.5 * sc);
      ctx.lineTo(bw, 0.5 * sc);
      ctx.quadraticCurveTo(bw + wv * 0.5, bh * 0.55, bw + wv, bh * 0.82);
      ctx.lineTo(wv, bh);
      ctx.lineTo(-bw + wv, bh * 0.82);
      ctx.quadraticCurveTo(-bw + wv * 0.5, bh * 0.55, -bw, 0.5 * sc);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Золотой значок (щит или меч) на полотнище
      ctx.fillStyle = bn.trim;
      if (bn.icon === 'sword') {
        ctx.fillRect(wv * 0.42 - 0.5 * sc, bh * 0.22, 1.0 * sc, bh * 0.50);
        ctx.fillRect(wv * 0.42 - 1.7 * sc, bh * 0.58, 3.4 * sc, 0.9 * sc);
      } else {
        ctx.beginPath(); ctx.arc(wv * 0.42, bh * 0.46, 1.45 * sc, 0, TAU); ctx.fill();
      }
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
      // Чаша факела
      ctx.fillStyle = '#474f57'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65 * sc;
      ctx.beginPath(); ctx.moveTo(-2.0 * sc, 0); ctx.lineTo(2.0 * sc, 0); ctx.lineTo(1.2 * sc, 2.0 * sc); ctx.lineTo(-1.2 * sc, 2.0 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();

      // Тёплое пульсирующее свечение
      const rGlow = (12.0 + f.intensity * 3.0) * sc;
      const g = ctx.createRadialGradient(0, -3.0 * sc, 0.4 * sc, 0, -3.0 * sc, rGlow);
      g.addColorStop(0, 'rgba(255,222,108,' + (0.56 * f.intensity).toFixed(2) + ')');
      g.addColorStop(0.45, 'rgba(255,138,32,' + (0.24 * f.intensity).toFixed(2) + ')');
      g.addColorStop(1, 'rgba(255,95,12,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -3.0 * sc, rGlow, 0, TAU); ctx.fill();

      // Танцующее пламя
      const fh = f.height * sc, sw = f.sway * sc;
      ctx.fillStyle = '#ff7d1c';
      ctx.beginPath();
      ctx.moveTo(-2.1 * sc, 0.2 * sc);
      ctx.quadraticCurveTo(-2.5 * sc + sw * 0.4, -fh * 0.56, sw, -fh * 1.12);
      ctx.quadraticCurveTo(2.5 * sc + sw * 0.4, -fh * 0.56, 2.1 * sc, 0.2 * sc);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = '#ffeb78';
      ctx.beginPath();
      ctx.moveTo(-1.2 * sc, 0);
      ctx.quadraticCurveTo(-1.2 * sc + sw * 0.3, -fh * 0.40, sw * 0.6, -fh * 0.76);
      ctx.quadraticCurveTo(1.2 * sc + sw * 0.3, -fh * 0.40, 1.2 * sc, 0);
      ctx.closePath(); ctx.fill();
      ctx.restore();

      if (env && env.spark && Math.sin(t * 6.8 + i * 2.5) > 0.965) {
        env.spark(top[0], top[1] - 4.5 * sc, '#ffb838', 1);
      }
    }
  }

  function drawWarBannerFlagAnim(ctx, P, bx, by, sc, t, L) {
    const T = L.turret;
    const wv = computeBannerFlagWave(t);
    const poleBase = P(bx + T.cx * sc, by + T.cy * sc, T.finialZ * sc);
    const poleTop = P(bx + T.cx * sc, by + T.cy * sc, T.flagTopZ * sc);

    ctx.save();
    // Флагшток с копьём на конце
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5 * sc; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(poleBase[0], poleBase[1] + 1.0 * sc); ctx.lineTo(poleTop[0], poleTop[1]); ctx.stroke();
    ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 1.35 * sc;
    ctx.beginPath(); ctx.moveTo(poleBase[0], poleBase[1] + 1.0 * sc); ctx.lineTo(poleTop[0], poleTop[1]); ctx.stroke();
    // Наконечник копья
    ctx.fillStyle = '#c4cdd6'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65 * sc;
    ctx.beginPath();
    ctx.moveTo(poleTop[0], poleTop[1] - 4.8 * sc);
    ctx.lineTo(poleTop[0] + 1.7 * sc, poleTop[1] - 0.4 * sc);
    ctx.lineTo(poleTop[0] - 1.7 * sc, poleTop[1] - 0.4 * sc);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Большое алое боевое знамя с золотой каймой, скрещёнными мечами и львом!
    const fx = poleTop[0] + 0.8 * sc;
    const fy = poleTop[1] + 1.0 * sc;
    const len = 30.0 * sc;
    const fh = 13.0 * sc;
    const w1 = wv.wave1 * sc, w2 = wv.wave2 * sc, w3 = (wv.wave3 + wv.flutter) * sc;

    // Золотая кайма
    ctx.fillStyle = '#e5b842'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9 * sc; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.bezierCurveTo(fx + len * 0.36, fy - 2.0 * sc + w1, fx + len * 0.68, fy + 2.8 * sc + w2, fx + len, fy + 1.2 * sc + w3);
    ctx.lineTo(fx + len * 0.74, fy + fh * 0.5 + w2 * 0.9);
    ctx.lineTo(fx + len * 0.96, fy + fh + w3 * 0.95);
    ctx.bezierCurveTo(fx + len * 0.64, fy + fh + 2.5 * sc + w2, fx + len * 0.34, fy + fh - 1.8 * sc + w1, fx, fy + fh);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Бордово-алое полотнище внутри каймы
    const pad = 1.5 * sc;
    const flGrad = ctx.createLinearGradient(fx, fy, fx + len, fy);
    flGrad.addColorStop(0, '#b5312c');
    flGrad.addColorStop(0.55, '#962226');
    flGrad.addColorStop(1, '#75181c');
    ctx.fillStyle = flGrad;
    ctx.beginPath();
    ctx.moveTo(fx + pad * 0.5, fy + pad);
    ctx.bezierCurveTo(fx + len * 0.36, fy - 1.5 * sc + pad + w1, fx + len * 0.66, fy + 2.2 * sc + pad + w2, fx + len - pad * 1.5, fy + 1.4 * sc + pad * 0.4 + w3);
    ctx.lineTo(fx + len * 0.70, fy + fh * 0.5 + w2 * 0.9);
    ctx.lineTo(fx + len * 0.90, fy + fh - pad * 0.7 + w3 * 0.95);
    ctx.bezierCurveTo(fx + len * 0.62, fy + fh + 1.8 * sc - pad + w2, fx + len * 0.34, fy + fh - 1.4 * sc - pad + w1, fx + pad * 0.5, fy + fh - pad);
    ctx.closePath();
    ctx.fill();

    // Эмблема скрещённых серебряных мечей + золотой лев
    const ex = fx + 8.5 * sc;
    const ey = fy + fh * 0.5 + w1 * 0.38;
    ctx.strokeStyle = '#e5edf4'; ctx.lineWidth = 1.35 * sc; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - 3.6 * sc, ey - 3.6 * sc); ctx.lineTo(ex + 3.6 * sc, ey + 3.6 * sc);
    ctx.moveTo(ex + 3.6 * sc, ey - 3.6 * sc); ctx.lineTo(ex - 3.6 * sc, ey + 3.6 * sc);
    ctx.stroke();
    // золотые гарды
    ctx.strokeStyle = '#f2ca52'; ctx.lineWidth = 1.0 * sc;
    ctx.beginPath();
    ctx.moveTo(ex - 2.8 * sc, ey + 1.5 * sc); ctx.lineTo(ex - 1.5 * sc, ey + 2.8 * sc);
    ctx.moveTo(ex + 2.8 * sc, ey + 1.5 * sc); ctx.lineTo(ex + 1.5 * sc, ey + 2.8 * sc);
    ctx.stroke();
    // Золотой гербовый лев правее мечей
    const lx = fx + 15.8 * sc, ly = fy + fh * 0.5 + w1 * 0.6;
    ctx.fillStyle = '#f2ca52';
    ctx.beginPath(); ctx.ellipse(lx, ly, 1.5 * sc, 2.3 * sc, 0.2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(lx + 0.5 * sc, ly - 2.3 * sc, 1.15 * sc, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawChimneysSmokeAnim(ctx, P, bx, by, sc, t, L) {
    for (let i = 0; i < L.chimneys.length; i++) {
      const ch = L.chimneys[i];
      const mouth = P(bx + (ch.x + ch.tiltX) * sc, by + (ch.y + ch.tiltY) * sc, (ch.topZ + 1.2) * sc);
      const wisps = computeChimneyWisps(t, i);
      for (const w of wisps) {
        const x = mouth[0] + w.ox * sc;
        const y = mouth[1] + w.oy * sc;
        const r = w.r * sc;
        const g = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, 0, x, y, r);
        g.addColorStop(0, 'rgba(245,240,232,' + (w.alpha * 1.08).toFixed(2) + ')');
        g.addColorStop(0.65, 'rgba(214,208,198,' + (w.alpha * 0.7).toFixed(2) + ')');
        g.addColorStop(1, 'rgba(194,188,180,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      }
    }
  }

  function drawBarracksAnim(ctx, L, bx, by, sc, t, P, env) {
    const wallWave = computeWallBannersWave(t);
    drawDummiesAnim(ctx, P, bx, by, sc, t, L);
    drawWallBannersAnim(ctx, P, bx, by, sc, L, wallWave);
    drawTorchesAnim(ctx, P, bx, by, sc, t, L, env);
    drawWarBannerFlagAnim(ctx, P, bx, by, sc, t, L);
    drawChimneysSmokeAnim(ctx, P, bx, by, sc, t, L);
  }

  return {
    getBarracksLayout: getBarracksLayout,
    computeBannerFlagWave: computeBannerFlagWave,
    computeWallBannersWave: computeWallBannersWave,
    computeTorchFlicker: computeTorchFlicker,
    computeDummyWobble: computeDummyWobble,
    computeChimneyWisps: computeChimneyWisps,
    build: buildBarracks,
    drawAnim: drawBarracksAnim
  };
});
