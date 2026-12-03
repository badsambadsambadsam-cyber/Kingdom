/*
 * Королевства — детализированный и анимированный «Госпиталь».
 * Двухэтажный фахверковый лазарет с каменным первым этажом и рустами,
 * терракотово-оранжевой черепичной крышей левого крыла, синей шатровой башенкой
 * со слуховым окном, вращающимся флюгером и алым крестом на шпиле,
 * двумя дымящими трубами, светящимися витражными окнами и связками сушёных трав,
 * арочным входом со ступеньками, факелом, фонарём и вывеской с красным крестом,
 * крытой санитарной повозкой с живым конём, носилками, ящиками с зельями,
 * боковым навесом со скамьёй и четырьмя оживлёнными персонажами.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.HospitalArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#24140b';

  /* ======================== чистая геометрия и математика анимаций ======================== */
  function getHospitalLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));
    const wallH1 = 18.5 + t * 1.1;
    const wallH2 = 15.5 + t * 1.0;
    const wallTop = wallH1 + wallH2;

    // Левое двухэтажное крыло (-x сторона, фронтон смотрит на +y / вниз-влево)
    const leftWing = {
      x0: -0.82, x1: -0.24,
      y0: -0.44, y1: 0.34,
      wallH1: wallH1,
      wallTop: wallTop,
      peakZ: wallTop + 16.5 + t * 1.2
    };
    leftWing.cx = (leftWing.x0 + leftWing.x1) * 0.5;
    leftWing.cy = (leftWing.y0 + leftWing.y1) * 0.5;

    // Центральный входной корпус + угловая шатровая башенка (+y вход, +x правый фасад)
    const center = {
      x0: -0.24, x1: 0.44,
      y0: -0.26, y1: 0.44,
      wallH1: wallH1,
      wallTop: wallTop,
      gablePeakZ: wallTop + 16.0 + t * 1.0
    };
    center.cx = (center.x0 + center.x1) * 0.5;
    center.cy = (center.y0 + center.y1) * 0.5;

    // Синяя пирамидальная башенка на правом-заднем углу центрального корпуса
    const turret = {
      x0: -0.08, x1: 0.46,
      y0: -0.28, y1: 0.28,
      baseZ: wallTop - 0.5,
      spireZ: wallTop + 26.5 + t * 1.8,
      capZ: wallTop + 32.0 + t * 1.8,
      vaneZ: wallTop + 35.8 + t * 1.8,
      crossZ: wallTop + 41.5 + t * 2.0
    };
    turret.cx = (turret.x0 + turret.x1) * 0.5;
    turret.cy = (turret.y0 + turret.y1) * 0.5;

    // Заднее правое синее крыло (-y сторона за башенкой)
    const rightWing = {
      x0: 0.06, x1: 0.64,
      y0: -0.68, y1: -0.18,
      wallH1: wallH1,
      wallTop: wallTop - 1.5,
      peakZ: wallTop + 13.0 + t * 1.0
    };
    rightWing.cx = (rightWing.x0 + rightWing.x1) * 0.5;
    rightWing.cy = (rightWing.y0 + rightWing.y1) * 0.5;

    // Левый задний синий навес (-x за левым крылом)
    const leftPorch = {
      x0: -1.20, x1: leftWing.x0,
      y0: -0.36, y1: 0.12,
      hFront: 13.6,
      hBack: 17.8
    };

    // Правый синий навес веранды (+x сбоку от правого крыла)
    const rightPorch = {
      x0: 0.44, x1: 0.94,
      y0: -0.62, y1: -0.02,
      hFront: 13.0,
      hBack: 17.5
    };

    // Две дымящие трубы (левая серая каменная, правая кирпичная за башенкой)
    const chimneys = [
      { id: 'left', x: -0.64, y: -0.34, baseZ: wallTop + 7.0, topZ: wallTop + 23.0 + t * 1.2, col: '#8d969e', capCol: '#596169' },
      { id: 'right', x: 0.24, y: -0.58, baseZ: wallTop + 5.5, topZ: wallTop + 19.5 + t * 1.0, col: '#9e8468', capCol: '#6b553f' }
    ];

    // Главный вход со ступеньками (+y фасад центрального корпуса)
    const door = { x: 0.14, y: center.y1, hw: 0.14, h: 14.2 };
    const torch = { x: door.x - door.hw - 0.14, y: center.y1 + 0.04, z: 11.4 };
    const lantern = { x: door.x + door.hw + 0.10, y: center.y1 + 0.04, z: 11.2 };

    // 6 связок сушёных целебных трав под верхними окнами (3 на левом крыле, 3 на правом фасаде)
    const herbBundles = [
      { x: leftWing.cx - 0.12, y: leftWing.y1 + 0.04, z: wallH1 + 3.2, col: '#6d943a', tip: '#8cb84e', phase: 0.0 },
      { x: leftWing.cx, y: leftWing.y1 + 0.04, z: wallH1 + 2.8, col: '#4f7d32', tip: '#74a84a', phase: 0.9 },
      { x: leftWing.cx + 0.12, y: leftWing.y1 + 0.04, z: wallH1 + 3.2, col: '#7b5aa0', tip: '#a67fd4', phase: 1.7 },
      { x: center.x1 + 0.04, y: center.cy + 0.12, z: wallH1 + 3.0, col: '#6b8c38', tip: '#8fb34e', phase: 0.5 },
      { x: center.x1 + 0.04, y: center.cy, z: wallH1 + 2.7, col: '#4c7830', tip: '#6fa046', phase: 1.4 },
      { x: center.x1 + 0.04, y: center.cy - 0.12, z: wallH1 + 3.0, col: '#c4a644', tip: '#e3c764', phase: 2.3 }
    ];

    // Светящиеся тёплые окна (для мягкой пульсации света в drawAnim)
    const glowWindows = [
      { x: leftWing.cx, y: leftWing.y1 + 0.03, z: 8.8, r: 8.0 },
      { x: leftWing.cx, y: leftWing.y1 + 0.03, z: wallH1 + 8.5, r: 8.5 },
      { x: center.x1 + 0.03, y: center.cy + 0.02, z: 9.0, r: 8.0 },
      { x: center.x1 + 0.03, y: center.cy + 0.02, z: wallH1 + 8.5, r: 8.5 },
      { x: turret.x1 - 0.02, y: turret.cy, z: turret.baseZ + 11.5, r: 6.0 }
    ];

    // Крытая санитарная повозка и запряжённый конь слева
    const wagon = { x: -1.04, y: 0.56, z: 0 };
    const horse = { x: -0.58, y: 0.72, z: 0 };

    // Скамья для раненого у правой веранды
    const bench = { x: 0.96, y: 0.36, z: 0 };

    // 4 живых персонажа (лекарь слева, медсестра спереди, раненый на скамье, солдат на костылях справа)
    const healer = { x: -1.32, y: 0.88, z: 0 };
    const nurse = { x: -0.18, y: 1.00, z: 0 };
    const patient = { x: 0.96, y: 0.36, z: 0 };
    const crutchSoldier = { x: 1.25, y: 0.16, z: 0 };

    return {
      tier: t,
      leftWing: leftWing,
      center: center,
      turret: turret,
      rightWing: rightWing,
      leftPorch: leftPorch,
      rightPorch: rightPorch,
      chimneys: chimneys,
      door: door,
      torch: torch,
      lantern: lantern,
      herbBundles: herbBundles,
      glowWindows: glowWindows,
      wagon: wagon,
      horse: horse,
      bench: bench,
      healer: healer,
      nurse: nurse,
      patient: patient,
      crutchSoldier: crutchSoldier
    };
  }

  function computeWeathervaneState(t) {
    const angle = Math.sin(t * 0.65) * 0.95 + Math.sin(t * 1.45 + 0.7) * 0.28;
    return {
      angle: angle,
      scaleX: Math.cos(angle),
      tilt: Math.sin(t * 1.9) * 0.045
    };
  }

  function computeChimneySmoke(t) {
    const makePuffs = (phase) => {
      const puffs = [];
      for (let i = 0; i < 4; i++) {
        const p = (t * 0.34 + i * 0.25 + phase) % 1;
        puffs.push({
          dx: p * 6.5 + Math.sin(p * 5.2 + i + phase) * (1.2 + p * 2.2),
          dy: -p * 20.0,
          r: 1.7 + p * 3.8,
          alpha: Math.sin(p * Math.PI) * 0.44
        });
      }
      return puffs;
    };
    return [makePuffs(0.0), makePuffs(0.42)];
  }

  function computeTorchAndLantern(t) {
    const torchScale = 0.88 + Math.sin(t * 11.8) * 0.14 + Math.cos(t * 19.6) * 0.06;
    const torchLean = Math.sin(t * 8.2) * 0.9;
    const torchGlow = 0.78 + Math.sin(t * 10.4) * 0.16;
    const embers = [];
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.92 + i * 0.33) % 1;
      embers.push({
        dx: Math.sin(t * 4.5 + i * 2.2) * (1.1 + p * 1.8),
        dy: -p * 11.0,
        alpha: Math.max(0, 1 - p * 1.15),
        r: Math.max(0.4, (1 - p * 0.6) * 0.9)
      });
    }
    const lanternSway = Math.sin(t * 2.2 + 0.5) * 0.085;
    const lanternGlow = 0.84 + Math.sin(t * 6.2 + 1.1) * 0.12;
    const windowGlow = 0.84 + Math.sin(t * 2.8) * 0.12;
    return {
      torchScale: torchScale,
      torchLean: torchLean,
      torchGlow: torchGlow,
      embers: embers,
      lanternSway: lanternSway,
      lanternGlow: lanternGlow,
      windowGlow: windowGlow
    };
  }

  function computeHerbSway(t, count) {
    const out = [];
    const n = count || 6;
    for (let i = 0; i < n; i++) {
      out.push(Math.sin(t * 2.3 + i * 0.95) * 0.11 + Math.sin(t * 4.7 + i * 1.4) * 0.03);
    }
    return out;
  }

  function computeWagonHorseIdle(t) {
    const breath = Math.sin(t * 1.95) * 0.32;
    const headNod = Math.sin(t * 1.18 + 0.4) * 0.12 + Math.sin(t * 2.7) * 0.03;
    const tailSwish = Math.sin(t * 2.9 + 0.8) * 0.26 + Math.sin(t * 6.1) * 0.06;
    const earFlick = Math.sin(t * 3.8 + 1.1) > 0.80 ? 0.28 : 0;
    const hoofPhase = (t * 0.34) % 1;
    const hoofLift = hoofPhase > 0.84 ? Math.sin(((hoofPhase - 0.84) / 0.16) * Math.PI) * 1.2 : 0;
    return { breath: breath, headNod: headNod, tailSwish: tailSwish, earFlick: earFlick, hoofLift: hoofLift };
  }

  function computeHospitalCharacters(t) {
    return {
      healer: {
        breath: Math.sin(t * 2.0) * 0.28,
        vialLift: Math.sin(t * 1.7) * 0.75,
        headTilt: Math.sin(t * 1.15) * 0.08
      },
      nurse: {
        breath: Math.sin(t * 2.2 + 1.0) * 0.30,
        bottleBob: Math.sin(t * 2.5 + 0.4) * 0.55,
        stepShift: Math.sin(t * 0.95) * 0.9
      },
      patient: {
        breath: Math.sin(t * 1.7 + 0.6) * 0.26,
        headTurn: Math.sin(t * 0.85) * 0.55
      },
      crutchSoldier: {
        breath: Math.sin(t * 1.85 + 2.0) * 0.30,
        lean: Math.sin(t * 1.35) * 0.06,
        footLift: Math.max(0, Math.sin(t * 1.35)) * 0.45
      }
    };
  }

  /* ======================== базовые примитивы ======================== */
  function drawPoly3(ctx, P, pts, fill, stroke, lw) {
    ctx.beginPath();
    pts.forEach((pt, i) => {
      const q = P(pt[0], pt[1], pt[2]);
      if (i === 0) ctx.moveTo(q[0], q[1]);
      else ctx.lineTo(q[0], q[1]);
    });
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 0.85; ctx.lineJoin = 'round'; ctx.stroke(); }
  }

  function drawLine3(ctx, P, a, b, stroke, lw) {
    const pa = P(a[0], a[1], a[2]);
    const pb = P(b[0], b[1], b[2]);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pa[0], pa[1]);
    ctx.lineTo(pb[0], pb[1]);
    ctx.stroke();
  }

  function drawBeam3(ctx, P, a, b, width, colMain, colLight) {
    const pa = P(a[0], a[1], a[2]);
    const pb = P(b[0], b[1], b[2]);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK; ctx.lineWidth = width + 1.35;
    ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
    ctx.strokeStyle = colMain || '#6c4220'; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
    if (colLight) {
      ctx.strokeStyle = colLight; ctx.lineWidth = Math.max(0.55, width * 0.34);
      ctx.beginPath(); ctx.moveTo(pa[0] - 0.4, pa[1]); ctx.lineTo(pb[0] - 0.4, pb[1]); ctx.stroke();
    }
    ctx.restore();
  }

  function drawGlowingWindow(ctx, P, face, cx, cy, z0, hw, hh) {
    const pts = face === 'y'
      ? [[cx - hw, cy, z0], [cx + hw, cy, z0], [cx + hw, cy, z0 + hh], [cx - hw, cy, z0 + hh]]
      : [[cx, cy - hw, z0], [cx, cy + hw, z0], [cx, cy + hw, z0 + hh], [cx, cy - hw, z0 + hh]];
    // тёмная деревянная рама
    drawPoly3(ctx, P, pts, '#5c3618', INK, 0.9);
    // внутреннее тёплое янтарное стекло
    const m = hw * 0.16, mz = hh * 0.10;
    const gPts = face === 'y'
      ? [[cx - hw + m, cy + 0.004, z0 + mz], [cx + hw - m, cy + 0.004, z0 + mz], [cx + hw - m, cy + 0.004, z0 + hh - mz], [cx - hw + m, cy + 0.004, z0 + hh - mz]]
      : [[cx + 0.004, cy - hw + m, z0 + mz], [cx + 0.004, cy + hw - m, z0 + mz], [cx + 0.004, cy + hw - m, z0 + hh - mz], [cx + 0.004, cy - hw + m, z0 + hh - mz]];
    drawPoly3(ctx, P, gPts, '#f5c74d', '#3a210d', 0.65);

    // светлый центр и ромбовидный витражный переплёт
    const cPts = face === 'y'
      ? [[cx - hw * 0.48, cy + 0.006, z0 + hh * 0.28], [cx + hw * 0.48, cy + 0.006, z0 + hh * 0.28], [cx + hw * 0.48, cy + 0.006, z0 + hh * 0.78], [cx - hw * 0.48, cy + 0.006, z0 + hh * 0.78]]
      : [[cx + 0.006, cy - hw * 0.48, z0 + hh * 0.28], [cx + 0.006, cy + hw * 0.48, z0 + hh * 0.28], [cx + 0.006, cy + hw * 0.48, z0 + hh * 0.78], [cx + 0.006, cy - hw * 0.48, z0 + hh * 0.78]];
    drawPoly3(ctx, P, cPts, '#ffe688', null, 0);

    // диагональная свинцовая решётка витража
    const diagCol = 'rgba(70,38,14,0.65)';
    if (face === 'y') {
      drawLine3(ctx, P, [cx - hw + m, cy + 0.008, z0 + hh * 0.5], [cx, cy + 0.008, z0 + hh - mz], diagCol, 0.6);
      drawLine3(ctx, P, [cx, cy + 0.008, z0 + mz], [cx + hw - m, cy + 0.008, z0 + hh * 0.5], diagCol, 0.6);
      drawLine3(ctx, P, [cx, cy + 0.008, z0 + hh - mz], [cx + hw - m, cy + 0.008, z0 + hh * 0.5], diagCol, 0.6);
      drawLine3(ctx, P, [cx - hw + m, cy + 0.008, z0 + hh * 0.5], [cx, cy + 0.008, z0 + mz], diagCol, 0.6);
      // подоконник
      drawBeam3(ctx, P, [cx - hw - 0.02, cy + 0.015, z0 - 0.2], [cx + hw + 0.02, cy + 0.015, z0 - 0.2], 1.5, '#7a4b24', '#a46c3a');
    } else {
      drawLine3(ctx, P, [cx + 0.008, cy - hw + m, z0 + hh * 0.5], [cx + 0.008, cy, z0 + hh - mz], diagCol, 0.6);
      drawLine3(ctx, P, [cx + 0.008, cy, z0 + mz], [cx + 0.008, cy + hw - m, z0 + hh * 0.5], diagCol, 0.6);
      drawLine3(ctx, P, [cx + 0.008, cy, z0 + hh - mz], [cx + 0.008, cy + hw - m, z0 + hh * 0.5], diagCol, 0.6);
      drawLine3(ctx, P, [cx + 0.008, cy - hw + m, z0 + hh * 0.5], [cx + 0.008, cy, z0 + mz], diagCol, 0.6);
      drawBeam3(ctx, P, [cx + 0.015, cy - hw - 0.02, z0 - 0.2], [cx + 0.015, cy + hw + 0.02, z0 - 0.2], 1.5, '#683e1c', '#8e5a2e');
    }
  }

  function drawRedCrossOnFace(ctx, P, face, cx, cy, cz, armW, armH, col) {
    const c = col || '#cf3224';
    const w1 = armW * 0.34, h1 = armH * 0.34;
    if (face === 'y') {
      // вертикальная и горизонтальная перекладины (единым контуром креста)
      drawPoly3(ctx, P, [
        [cx - w1, cy, cz + armH], [cx + w1, cy, cz + armH],
        [cx + w1, cy, cz + h1], [cx + armW, cy, cz + h1],
        [cx + armW, cy, cz - h1], [cx + w1, cy, cz - h1],
        [cx + w1, cy, cz - armH], [cx - w1, cy, cz - armH],
        [cx - w1, cy, cz - h1], [cx - armW, cy, cz - h1],
        [cx - armW, cy, cz + h1], [cx - w1, cy, cz + h1]
      ], c, INK, 0.85);
    } else {
      drawPoly3(ctx, P, [
        [cx, cy - w1, cz + armH], [cx, cy + w1, cz + armH],
        [cx, cy + w1, cz + h1], [cx, cy + armW, cz + h1],
        [cx, cy + armW, cz - h1], [cx, cy + w1, cz - h1],
        [cx, cy + w1, cz - armH], [cx, cy - w1, cz - armH],
        [cx, cy - w1, cz - h1], [cx, cy - armW, cz - h1],
        [cx, cy - armW, cz + h1], [cx, cy - w1, cz + h1]
      ], c, INK, 0.85);
    }
  }

  function drawShingledQuad(ctx, P, quad, rows, cols, palette, strokeCol) {
    const lerpP = (u, v) => {
      const a0 = quad[0], a1 = quad[1], a2 = quad[2], a3 = quad[3];
      const bx0 = a0[0] + (a1[0] - a0[0]) * u, by0 = a0[1] + (a1[1] - a0[1]) * u, bz0 = a0[2] + (a1[2] - a0[2]) * u;
      const bx1 = a3[0] + (a2[0] - a3[0]) * u, by1 = a3[1] + (a2[1] - a3[1]) * u, bz1 = a3[2] + (a2[2] - a3[2]) * u;
      return P(bx0 + (bx1 - bx0) * v, by0 + (by1 - by0) * v, bz0 + (bz1 - bz0) * v);
    };
    drawPoly3(ctx, P, quad, palette[0], INK, 0.95);
    ctx.save();
    for (let r = 0; r < rows; r++) {
      const v0 = r / rows, v1 = (r + 1) / rows;
      const stag = (r % 2) * 0.45;
      for (let c = 0; c < cols; c++) {
        const u0 = Math.max(0, (c + stag * 0.5) / cols);
        const u1 = Math.min(1, (c + 1 + stag * 0.5) / cols);
        if (u1 - u0 < 0.02) continue;
        const p0 = lerpP(u0, v0), p1 = lerpP(u1, v0), p2 = lerpP(u1, v1), p3 = lerpP(u0, v1);
        const pm = lerpP((u0 + u1) * 0.5, Math.min(1, v1 + 0.04));
        ctx.fillStyle = palette[(r * 3 + c) % palette.length];
        ctx.strokeStyle = strokeCol || 'rgba(36,20,11,0.58)';
        ctx.lineWidth = 0.62;
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.lineTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.quadraticCurveTo(pm[0], pm[1], p3[0], p3[1]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
    drawPoly3(ctx, P, quad, null, INK, 0.95);
  }

  function drawShingledTri(ctx, P, apex, b0, b1, rows, palette, strokeCol) {
    const lerp3 = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
    drawPoly3(ctx, P, [apex, b0, b1], palette[0], INK, 0.95);
    ctx.save();
    for (let r = 1; r < rows; r++) {
      const v0 = r / rows, v1 = (r + 1) / rows;
      const segs = Math.max(2, Math.round(r * 1.4));
      for (let c = 0; c < segs; c++) {
        const u0 = c / segs, u1 = (c + 1) / segs;
        const tL = lerp3(lerp3(apex, b0, v0), lerp3(apex, b1, v0), u0);
        const tR = lerp3(lerp3(apex, b0, v0), lerp3(apex, b1, v0), u1);
        const dL = lerp3(lerp3(apex, b0, v1), lerp3(apex, b1, v1), u0);
        const dR = lerp3(lerp3(apex, b0, v1), lerp3(apex, b1, v1), u1);
        const p0 = P(tL[0], tL[1], tL[2]), p1 = P(tR[0], tR[1], tR[2]), p2 = P(dR[0], dR[1], dR[2]), p3 = P(dL[0], dL[1], dL[2]);
        ctx.fillStyle = palette[(r * 2 + c) % palette.length];
        ctx.strokeStyle = strokeCol || 'rgba(20,28,45,0.58)';
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();
    drawPoly3(ctx, P, [apex, b0, b1], null, INK, 0.95);
  }

  function drawBarrel(ctx, P, cx, cy, z, scale) {
    const s = scale || 1;
    const p = P(cx, cy, z);
    const rx = 4.4 * s, h = 9.0 * s;
    ctx.save();
    ctx.fillStyle = 'rgba(20,12,4,0.22)';
    ctx.beginPath(); ctx.ellipse(p[0], p[1] + 0.5 * s, rx * 1.15, rx * 0.45, 0, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(p[0] - rx, p[1], p[0] + rx, p[1]);
    g.addColorStop(0, '#6a3e1c'); g.addColorStop(0.38, '#a86b35'); g.addColorStop(0.75, '#864f22'); g.addColorStop(1, '#553013');
    ctx.fillStyle = g; ctx.strokeStyle = INK; ctx.lineWidth = 0.85 * s;
    ctx.beginPath();
    ctx.moveTo(p[0] - rx * 0.84, p[1] - h);
    ctx.quadraticCurveTo(p[0] - rx * 1.14, p[1] - h * 0.5, p[0] - rx * 0.86, p[1]);
    ctx.quadraticCurveTo(p[0], p[1] + rx * 0.45, p[0] + rx * 0.86, p[1]);
    ctx.quadraticCurveTo(p[0] + rx * 1.14, p[1] - h * 0.5, p[0] + rx * 0.84, p[1] - h);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#3b4147'; ctx.lineWidth = 1.2 * s;
    for (const f of [0.26, 0.72]) {
      ctx.beginPath(); ctx.ellipse(p[0], p[1] - h * f, rx * 0.96, rx * 0.34, 0, 0.1, Math.PI - 0.1); ctx.stroke();
    }
    ctx.fillStyle = '#bd8348'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7 * s;
    ctx.beginPath(); ctx.ellipse(p[0], p[1] - h, rx * 0.84, rx * 0.35, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawCrate(ctx, P, cx, cy, z, w, d, h, col) {
    const hw = w * 0.5, hd = d * 0.5;
    drawPoly3(ctx, P, [[cx - hw, cy + hd, z], [cx + hw, cy + hd, z], [cx + hw, cy + hd, z + h], [cx - hw, cy + hd, z + h]], col || '#9d6b38', INK, 0.78);
    drawPoly3(ctx, P, [[cx + hw, cy - hd, z], [cx + hw, cy + hd, z], [cx + hw, cy + hd, z + h], [cx + hw, cy - hd, z + h]], '#7e5226', INK, 0.78);
    drawPoly3(ctx, P, [[cx - hw, cy - hd, z + h], [cx + hw, cy - hd, z + h], [cx + hw, cy + hd, z + h], [cx - hw, cy + hd, z + h]], '#ba864b', INK, 0.78);
    drawLine3(ctx, P, [cx - hw + 0.02, cy + hd + 0.004, z + 0.5], [cx + hw - 0.02, cy + hd + 0.004, z + h - 0.5], '#5a3616', 0.75);
    drawLine3(ctx, P, [cx + hw + 0.004, cy - hd + 0.02, z + 0.5], [cx + hw + 0.004, cy + hd - 0.02, z + h - 0.5], '#4a2b10', 0.75);
  }

  function drawChair(ctx, P, cx, cy, z) {
    const s = 0.065;
    drawBeam3(ctx, P, [cx - s, cy - s, z], [cx - s, cy - s, z + 7.2], 0.9, '#6c4220', null);
    drawBeam3(ctx, P, [cx + s, cy - s, z], [cx + s, cy - s, z + 7.2], 0.9, '#6c4220', null);
    drawBeam3(ctx, P, [cx - s, cy + s, z], [cx - s, cy + s, z + 3.6], 0.85, '#6c4220', null);
    drawBeam3(ctx, P, [cx + s, cy + s, z], [cx + s, cy + s, z + 3.6], 0.85, '#6c4220', null);
    drawPoly3(ctx, P, [[cx - s, cy - s, z + 3.6], [cx + s, cy - s, z + 3.6], [cx + s, cy + s, z + 3.6], [cx - s, cy + s, z + 3.6]], '#9e6b38', INK, 0.65);
    drawBeam3(ctx, P, [cx - s, cy - s, z + 6.4], [cx + s, cy - s, z + 6.4], 1.1, '#7a4b24', null);
  }

  function drawQuoins(ctx, P, x, y, z0, z1, faceY, faceX) {
    const n = 5;
    const step = (z1 - z0) / n;
    for (let i = 0; i < n; i++) {
      const a = z0 + i * step, b = a + step;
      const w = i % 2 === 0 ? 0.095 : 0.062;
      const cA = i % 2 === 0 ? '#d8ccb4' : '#c4b69b';
      const cB = i % 2 === 0 ? '#c3b59b' : '#b1a389';
      if (faceY) {
        drawPoly3(ctx, P, [[x - w, y + 0.006, a], [x + 0.006, y + 0.006, a], [x + 0.006, y + 0.006, b], [x - w, y + 0.006, b]], cA, INK, 0.68);
      }
      if (faceX) {
        drawPoly3(ctx, P, [[x + 0.006, y - w, a], [x + 0.006, y + 0.006, a], [x + 0.006, y + 0.006, b], [x + 0.006, y - w, b]], cB, INK, 0.68);
      }
    }
  }

  /* ======================== статичная архитектура госпиталя ======================== */
  function buildHospital(t, m, helpers) {
    const P = helpers.P;
    const custom = helpers.custom;
    const L = getHospitalLayout(t);
    const LW = L.leftWing;
    const CT = L.center;
    const TR = L.turret;
    const RW = L.rightWing;
    const LP = L.leftPorch;
    const RP = L.rightPorch;
    const p = [];

    const RED_TILES = ['#c8432b', '#b93622', '#d45435', '#df6a3c'];
    const ORANGE_TILES = ['#e06a34', '#d45a28', '#e87e42', '#c84b24'];
    const BLUE_TILES = ['#38669e', '#2d5688', '#4676b2', '#315d91'];

    // 1. Органичный мощёно-травяной дворик госпиталя и мягкая тень
    p.push({
      d: -99, z: -2, draw: function (ctx) {
        const c = P(0.0, 0.10, 0);
        const g = ctx.createRadialGradient(c[0], c[1], 14, c[0], c[1], 84);
        g.addColorStop(0, 'rgba(164,148,112,0.82)');
        g.addColorStop(0.62, 'rgba(138,142,92,0.52)');
        g.addColorStop(1, 'rgba(104,138,68,0)');
        ctx.save();
        ctx.translate(c[0], c[1]);
        ctx.scale(1.22, 0.56);
        ctx.translate(-c[0], -c[1]);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(c[0], c[1], 84, 0, TAU); ctx.fill();
        ctx.restore();

        // падающая тень под корпусами
        drawPoly3(ctx, P, [[LW.x0 - 0.30, LW.y0 + 0.08, 0], [RW.x1 + 0.36, RW.y0 + 0.08, 0], [RW.x1 + 0.34, CT.y1 + 0.24, 0], [LW.x0 - 0.14, CT.y1 + 0.24, 0]], 'rgba(20,14,6,0.22)');
      }
    });

    // 2. Левый задний синий навес за левым крылом (со стулом)
    p.push(custom(LP.x0 + 0.14, LP.y1 - 0.04, 0, function (ctx) {
      drawChair(ctx, P, LP.x0 + 0.16, LP.y1 - 0.10, 0);
      drawBeam3(ctx, P, [LP.x0 + 0.04, LP.y1 - 0.02, 0], [LP.x0 + 0.04, LP.y1 - 0.02, LP.hFront], 1.8, '#6e4220', '#966134');
      drawBeam3(ctx, P, [LP.x0 + 0.04, LP.y0 + 0.04, 0], [LP.x0 + 0.04, LP.y0 + 0.04, LP.hFront + 1.0], 1.7, '#5c3618', '#805028');
      drawBeam3(ctx, P, [LP.x0 + 0.02, LP.y1 - 0.02, LP.hFront - 0.4], [LW.x0, LP.y1 - 0.02, LP.hBack - 0.6], 1.5, '#734520', '#9a6434');
      drawShingledQuad(ctx, P, [
        [LW.x0, LP.y0, LP.hBack],
        [LW.x0, LP.y1 + 0.06, LP.hBack - 0.4],
        [LP.x0 - 0.06, LP.y1 + 0.06, LP.hFront - 0.4],
        [LP.x0 - 0.06, LP.y0, LP.hFront + 0.6]
      ], 4, 4, BLUE_TILES, 'rgba(20,34,54,0.58)');
    }));

    // 3. Заднее правое синее крыло (-y за башенкой) + правая кирпичная труба
    p.push({
      d: RW.cx + RW.cy - 0.10, z: 1, draw: function (ctx) {
        // Стены правого крыла (+x видимая стена)
        drawPoly3(ctx, P, [[RW.x1, RW.y0, 0], [RW.x1, RW.y1, 0], [RW.x1, RW.y1, RW.wallH1], [RW.x1, RW.y0, RW.wallH1]], '#ddd2b8', INK, 0.9);
        drawPoly3(ctx, P, [[RW.x1, RW.y0, RW.wallH1], [RW.x1, RW.y1, RW.wallH1], [RW.x1, RW.y1, RW.wallTop], [RW.x1, RW.y0, RW.wallTop]], '#d9cba9', INK, 0.9);
        // фахверковые балки правого крыла
        drawBeam3(ctx, P, [RW.x1 + 0.01, RW.y0, RW.wallH1], [RW.x1 + 0.01, RW.y1, RW.wallH1], 1.8, '#663c1c', '#8e5a2e');
        drawBeam3(ctx, P, [RW.x1 + 0.01, RW.y0 + 0.02, RW.wallH1], [RW.x1 + 0.01, RW.y0 + 0.02, RW.wallTop], 1.6, '#5c3618', null);
        drawBeam3(ctx, P, [RW.x1 + 0.01, RW.cy, RW.wallH1], [RW.x1 + 0.01, RW.cy, RW.wallTop], 1.4, '#5c3618', null);
        // светящееся верхнее окно правого крыла
        drawGlowingWindow(ctx, P, 'x', RW.x1 + 0.015, RW.cy - 0.04, RW.wallH1 + 3.2, 0.11, 7.2);

        // Синяя черепичная крыша правого крыла (конёк вдоль y, скат на +x)
        const ry0 = RW.y0 - 0.06, ry1 = RW.y1 + 0.06;
        drawShingledQuad(ctx, P, [
          [RW.cx, ry0, RW.peakZ],
          [RW.cx, ry1, RW.peakZ],
          [RW.x1 + 0.08, ry1, RW.wallTop - 1.2],
          [RW.x1 + 0.08, ry0, RW.wallTop - 1.2]
        ], 5, 5, BLUE_TILES, 'rgba(18,32,52,0.62)');
        // коньковая балка правого крыла
        drawBeam3(ctx, P, [RW.cx, ry0 - 0.03, RW.peakZ + 0.4], [RW.cx, ry1 + 0.03, RW.peakZ + 0.4], 2.2, '#7a4b24', '#a8703b');

        // Правая кирпичная труба (дымит в drawAnim)
        const ch = L.chimneys[1];
        const cw = 0.068;
        drawPoly3(ctx, P, [[ch.x - cw, ch.y + cw, ch.baseZ], [ch.x + cw, ch.y + cw, ch.baseZ], [ch.x + cw, ch.y + cw, ch.topZ], [ch.x - cw, ch.y + cw, ch.topZ]], ch.col, INK, 0.8);
        drawPoly3(ctx, P, [[ch.x + cw, ch.y - cw, ch.baseZ], [ch.x + cw, ch.y + cw, ch.baseZ], [ch.x + cw, ch.y + cw, ch.topZ], [ch.x + cw, ch.y - cw, ch.topZ]], '#826b52', INK, 0.8);
        drawPoly3(ctx, P, [[ch.x - cw * 1.2, ch.y - cw * 1.2, ch.topZ], [ch.x + cw * 1.2, ch.y - cw * 1.2, ch.topZ], [ch.x + cw * 1.2, ch.y + cw * 1.2, ch.topZ], [ch.x - cw * 1.2, ch.y + cw * 1.2, ch.topZ]], ch.capCol, INK, 0.78);
      }
    });

    // 4. Левое двухэтажное крыло (-x) + левая серая труба + терракотово-оранжевая крыша
    p.push({
      d: LW.cx + LW.cy + 0.02, z: 1, draw: function (ctx) {
        const h1 = LW.wallH1, wt = LW.wallTop, pk = LW.peakZ;

        // Левая серая каменная труба за крышей
        const chL = L.chimneys[0];
        const cw = 0.065;
        drawPoly3(ctx, P, [[chL.x - cw, chL.y + cw, chL.baseZ], [chL.x + cw, chL.y + cw, chL.baseZ], [chL.x + cw, chL.y + cw, chL.topZ], [chL.x - cw, chL.y + cw, chL.topZ]], chL.col, INK, 0.8);
        drawPoly3(ctx, P, [[chL.x + cw, chL.y - cw, chL.baseZ], [chL.x + cw, chL.y + cw, chL.baseZ], [chL.x + cw, chL.y + cw, chL.topZ], [chL.x + cw, chL.y - cw, chL.topZ]], '#717a82', INK, 0.8);
        drawPoly3(ctx, P, [[chL.x - cw * 1.25, chL.y - cw * 1.25, chL.topZ], [chL.x + cw * 1.25, chL.y - cw * 1.25, chL.topZ], [chL.x + cw * 1.25, chL.y + cw * 1.25, chL.topZ], [chL.x - cw * 1.25, chL.y + cw * 1.25, chL.topZ]], chL.capCol, INK, 0.8);

        // 1 этаж: светлый каменный фасад (+y и внутренний торец +x)
        drawPoly3(ctx, P, [[LW.x0, LW.y1, 0], [LW.x1, LW.y1, 0], [LW.x1, LW.y1, h1], [LW.x0, LW.y1, h1]], '#ece2ca', INK, 0.95);
        drawPoly3(ctx, P, [[LW.x1, LW.y0, 0], [LW.x1, LW.y1, 0], [LW.x1, LW.y1, h1], [LW.x1, LW.y0, h1]], '#d8ccb0', INK, 0.9);
        // цоколь
        drawPoly3(ctx, P, [[LW.x0, LW.y1 + 0.004, 0], [LW.x1, LW.y1 + 0.004, 0], [LW.x1, LW.y1 + 0.004, 2.8], [LW.x0, LW.y1 + 0.004, 2.8]], '#bfb299', INK, 0.7);
        // угловые русты на переднем левом и внутреннем углах
        drawQuoins(ctx, P, LW.x1, LW.y1, 2.8, h1, true, true);
        for (let i = 0; i < 4; i++) {
          const za = 2.8 + i * ((h1 - 2.8) / 4), zb = za + (h1 - 2.8) / 4;
          const qw = i % 2 === 0 ? 0.085 : 0.055;
          drawPoly3(ctx, P, [[LW.x0, LW.y1 + 0.005, za], [LW.x0 + qw, LW.y1 + 0.005, za], [LW.x0 + qw, LW.y1 + 0.005, zb], [LW.x0, LW.y1 + 0.005, zb]], i % 2 === 0 ? '#d8ccb4' : '#c4b69b', INK, 0.65);
        }
        // нижнее светящееся окно левого крыла
        drawGlowingWindow(ctx, P, 'y', LW.cx, LW.y1 + 0.015, 5.2, 0.11, 7.6);

        // 2 этаж + треугольный фахверковый фронтон (+y)
        drawPoly3(ctx, P, [[LW.x0 - 0.02, LW.y1 + 0.02, h1], [LW.x1 + 0.02, LW.y1 + 0.02, h1], [LW.x1 + 0.02, LW.y1 + 0.02, wt], [LW.cx, LW.y1 + 0.02, pk], [LW.x0 - 0.02, LW.y1 + 0.02, wt]], '#f2e8d2', INK, 0.95);
        drawPoly3(ctx, P, [[LW.x1 + 0.02, LW.y0, h1], [LW.x1 + 0.02, LW.y1 + 0.02, h1], [LW.x1 + 0.02, LW.y1 + 0.02, wt], [LW.x1 + 0.02, LW.y0, wt]], '#dfd2b6', INK, 0.9);
        // фахверковый каркас
        drawBeam3(ctx, P, [LW.x0 - 0.03, LW.y1 + 0.025, h1], [LW.x1 + 0.03, LW.y1 + 0.025, h1], 2.2, '#6d411f', '#986132');
        drawBeam3(ctx, P, [LW.x0 - 0.02, LW.y1 + 0.025, wt], [LW.x1 + 0.02, LW.y1 + 0.025, wt], 1.8, '#663c1c', '#8e5a2e');
        drawBeam3(ctx, P, [LW.x0 - 0.01, LW.y1 + 0.025, h1], [LW.x0 - 0.01, LW.y1 + 0.025, wt], 2.0, '#663c1c', '#8e5a2e');
        drawBeam3(ctx, P, [LW.x1 + 0.01, LW.y1 + 0.025, h1], [LW.x1 + 0.01, LW.y1 + 0.025, wt], 2.0, '#663c1c', '#8e5a2e');
        // диагональные раскосы фронтона
        drawBeam3(ctx, P, [LW.x0 + 0.02, LW.y1 + 0.026, wt], [LW.cx, LW.y1 + 0.026, pk - 1.5], 1.4, '#5e3618', null);
        drawBeam3(ctx, P, [LW.x1 - 0.02, LW.y1 + 0.026, wt], [LW.cx, LW.y1 + 0.026, pk - 1.5], 1.4, '#5e3618', null);
        drawBeam3(ctx, P, [LW.cx, LW.y1 + 0.026, wt], [LW.cx, LW.y1 + 0.026, pk - 0.5], 1.5, '#5e3618', null);
        // верхнее светящееся окно левого крыла (травы под ним анимируются в drawAnim!)
        drawGlowingWindow(ctx, P, 'y', LW.cx, LW.y1 + 0.032, h1 + 4.4, 0.115, 8.2);

        // Двускатная терракотово-оранжевая черепичная крыша левого крыла (конёк вдоль y)
        const ry0 = LW.y0 - 0.06, ry1 = LW.y1 + 0.12;
        // правый-внутренний скат (+x — оранжево-терракотовый, ярко освещённый!)
        drawShingledQuad(ctx, P, [
          [LW.cx, ry0, pk],
          [LW.cx, ry1, pk],
          [LW.x1 + 0.12, ry1, wt - 1.8],
          [LW.x1 + 0.12, ry0, wt - 1.8]
        ], 6, 5, ORANGE_TILES, 'rgba(58,20,8,0.58)');
        // левый скат (-x — насыщенно-терракотовый)
        drawShingledQuad(ctx, P, [
          [LW.x0 - 0.12, ry0, wt - 1.8],
          [LW.x0 - 0.12, ry1, wt - 1.8],
          [LW.cx, ry1, pk],
          [LW.cx, ry0, pk]
        ], 6, 5, RED_TILES, 'rgba(52,18,8,0.62)');
        // тёплая коньковая и лобовые доски фронтона
        drawBeam3(ctx, P, [LW.cx, ry0 - 0.04, pk + 0.4], [LW.cx, ry1 + 0.04, pk + 0.4], 2.5, '#8c5628', '#bf8246');
        drawBeam3(ctx, P, [LW.x0 - 0.12, ry1 + 0.01, wt - 1.8], [LW.cx, ry1 + 0.02, pk + 0.2], 2.0, '#784822', '#a86e39');
        drawBeam3(ctx, P, [LW.x1 + 0.12, ry1 + 0.01, wt - 1.8], [LW.cx, ry1 + 0.02, pk + 0.2], 2.0, '#784822', '#a86e39');
      }
    });

    // 5. Центральный входной корпус (+y вход со ступеньками, вывеской и красным крестом; +x правый фасад) + две бочки в углу
    p.push({
      d: CT.cx + CT.cy + 0.08, z: 2, draw: function (ctx) {
        const h1 = CT.wallH1, wt = CT.wallTop, gpk = CT.gablePeakZ;
        const dr = L.door;

        // Две дубовые бочки во внутреннем углу между крыльями
        drawBarrel(ctx, P, LW.x1 - 0.06, LW.y1 + 0.15, 0, 0.88);
        drawBarrel(ctx, P, LW.x1 + 0.10, LW.y1 + 0.08, 0, 0.84);

        // 1 этаж: светлые каменные стены (+y и +x)
        drawPoly3(ctx, P, [[CT.x0, CT.y1, 0], [CT.x1, CT.y1, 0], [CT.x1, CT.y1, h1], [CT.x0, CT.y1, h1]], '#eee4cd', INK, 0.95);
        drawPoly3(ctx, P, [[CT.x1, CT.y0, 0], [CT.x1, CT.y1, 0], [CT.x1, CT.y1, h1], [CT.x1, CT.y0, h1]], '#dacdb2', INK, 0.95);
        // каменный цоколь
        drawPoly3(ctx, P, [[CT.x0, CT.y1 + 0.004, 0], [CT.x1, CT.y1 + 0.004, 0], [CT.x1, CT.y1 + 0.004, 2.8], [CT.x0, CT.y1 + 0.004, 2.8]], '#bfb299', INK, 0.72);
        drawPoly3(ctx, P, [[CT.x1 + 0.004, CT.y0, 0], [CT.x1 + 0.004, CT.y1, 0], [CT.x1 + 0.004, CT.y1, 2.8], [CT.x1 + 0.004, CT.y0, 2.8]], '#aca088', INK, 0.72);
        // угловые русты на главном переднем углу (+x, +y)
        drawQuoins(ctx, P, CT.x1, CT.y1, 2.8, h1, true, true);

        // Правое нижнее окно (+x стена)
        drawGlowingWindow(ctx, P, 'x', CT.x1 + 0.015, CT.cy + 0.02, 5.2, 0.12, 7.6);

        // Главная арочная дубовая дверь (+y стена) с железными петлями и кольцом
        drawPoly3(ctx, P, [[dr.x - dr.hw - 0.03, CT.y1 + 0.01, 0], [dr.x + dr.hw + 0.03, CT.y1 + 0.01, 0], [dr.x + dr.hw + 0.03, CT.y1 + 0.01, dr.h + 0.8], [dr.x - dr.hw - 0.03, CT.y1 + 0.01, dr.h + 0.8]], '#9e7c52', INK, 0.85);
        drawPoly3(ctx, P, [[dr.x - dr.hw, CT.y1 + 0.016, 0], [dr.x + dr.hw, CT.y1 + 0.016, 0], [dr.x + dr.hw, CT.y1 + 0.016, dr.h - 1.2], [dr.x, CT.y1 + 0.016, dr.h + 0.6], [dr.x - dr.hw, CT.y1 + 0.016, dr.h - 1.2]], '#7a4b25', INK, 0.9);
        // доски и кованые полосы двери
        for (const u of [-0.45, 0, 0.45]) {
          drawLine3(ctx, P, [dr.x + dr.hw * u, CT.y1 + 0.019, 0.4], [dr.x + dr.hw * u, CT.y1 + 0.019, dr.h - 0.6], 'rgba(36,20,11,0.55)', 0.65);
        }
        drawLine3(ctx, P, [dr.x - dr.hw + 0.01, CT.y1 + 0.021, 4.2], [dr.x + dr.hw - 0.01, CT.y1 + 0.021, 4.2], '#3f454c', 1.35);
        drawLine3(ctx, P, [dr.x - dr.hw + 0.01, CT.y1 + 0.021, 10.6], [dr.x + dr.hw - 0.01, CT.y1 + 0.021, 10.6], '#3f454c', 1.35);
        const rng = P(dr.x + dr.hw * 0.45, CT.y1 + 0.024, 7.2);
        ctx.strokeStyle = '#33383e'; ctx.lineWidth = 1.05;
        ctx.beginPath(); ctx.arc(rng[0], rng[1], 1.4, 0, TAU); ctx.stroke();

        // Трёхступенчатое крыльцо перед дверью (+y)
        for (let st = 0; st < 3; st++) {
          const sy1 = CT.y1 + 0.25 - st * 0.075;
          const sy0 = CT.y1;
          const sz0 = st * 1.45, sz1 = sz0 + 1.45;
          const sw = dr.hw + 0.06;
          const topCol = st === 0 ? '#c9c1b0' : '#a87542';
          const frCol = st === 0 ? '#9c9484' : '#7a4b24';
          drawPoly3(ctx, P, [[dr.x - sw, sy1, sz0], [dr.x + sw, sy1, sz0], [dr.x + sw, sy1, sz1], [dr.x - sw, sy1, sz1]], frCol, INK, 0.72);
          drawPoly3(ctx, P, [[dr.x + sw, sy0, sz0], [dr.x + sw, sy1, sz0], [dr.x + sw, sy1, sz1], [dr.x + sw, sy0, sz1]], '#6a401e', INK, 0.72);
          drawPoly3(ctx, P, [[dr.x - sw, sy0, sz1], [dr.x + sw, sy0, sz1], [dr.x + sw, sy1, sz1], [dr.x - sw, sy1, sz1]], topCol, INK, 0.72);
        }

        // Кронштейн факела слева от двери (живое пламя в drawAnim)
        const tr = L.torch;
        drawBeam3(ctx, P, [tr.x, tr.y, tr.z - 4.4], [tr.x, tr.y, tr.z], 1.4, '#6b3e1b', '#8e5a2e');

        // 2 этаж + центральный треугольный фахверковый фронтон с большим красным крестом (+y)
        drawPoly3(ctx, P, [[CT.x0, CT.y1 + 0.02, h1], [CT.x1 + 0.02, CT.y1 + 0.02, h1], [CT.x1 + 0.02, CT.y1 + 0.02, wt], [dr.x, CT.y1 + 0.02, gpk], [CT.x0, CT.y1 + 0.02, wt]], '#f3ead6', INK, 0.95);
        drawPoly3(ctx, P, [[CT.x1 + 0.02, CT.y0, h1], [CT.x1 + 0.02, CT.y1 + 0.02, h1], [CT.x1 + 0.02, CT.y1 + 0.02, wt], [CT.x1 + 0.02, CT.y0, wt]], '#dfd3b8', INK, 0.95);

        // Фахверковые балки 2 этажа (+y и +x)
        drawBeam3(ctx, P, [CT.x0 - 0.02, CT.y1 + 0.026, h1], [CT.x1 + 0.04, CT.y1 + 0.026, h1], 2.2, '#6d411f', '#986132');
        drawBeam3(ctx, P, [CT.x1 + 0.026, CT.y0, h1], [CT.x1 + 0.026, CT.y1 + 0.04, h1], 2.1, '#5d3719', '#825128');
        drawBeam3(ctx, P, [CT.x0, CT.y1 + 0.026, wt], [CT.x1 + 0.03, CT.y1 + 0.026, wt], 1.8, '#663c1c', '#8e5a2e');
        drawBeam3(ctx, P, [CT.x1 + 0.026, CT.y0, wt], [CT.x1 + 0.026, CT.y1 + 0.03, wt], 1.8, '#5a3417', null);
        // вертикальные стойки и раскосы
        drawBeam3(ctx, P, [CT.x1 + 0.02, CT.y1 + 0.026, h1], [CT.x1 + 0.02, CT.y1 + 0.026, wt], 2.2, '#663c1c', '#8e5a2e');
        drawBeam3(ctx, P, [dr.x - 0.18, CT.y1 + 0.026, h1], [dr.x - 0.18, CT.y1 + 0.026, wt], 1.6, '#5e3618', null);
        drawBeam3(ctx, P, [dr.x + 0.18, CT.y1 + 0.026, h1], [dr.x + 0.18, CT.y1 + 0.026, wt], 1.6, '#5e3618', null);
        drawBeam3(ctx, P, [CT.x0 + 0.02, CT.y1 + 0.026, h1 + 0.8], [dr.x - 0.18, CT.y1 + 0.026, wt - 0.8], 1.35, '#5e3618', null);
        drawBeam3(ctx, P, [CT.x1 + 0.026, CT.y0 + 0.02, h1], [CT.x1 + 0.026, CT.y0 + 0.02, wt], 1.8, '#5a3417', null);
        drawBeam3(ctx, P, [CT.x1 + 0.026, CT.y1 - 0.04, h1 + 1.0], [CT.x1 + 0.026, CT.cy + 0.12, wt - 1.0], 1.25, '#5a3417', null);
        drawBeam3(ctx, P, [CT.x1 + 0.026, CT.y0 + 0.04, h1 + 1.0], [CT.x1 + 0.026, CT.cy - 0.12, wt - 1.0], 1.25, '#5a3417', null);

        // БОЛЬШОЙ АЛЫЙ КРЕСТ на главном фронтоне 2 этажа (+y)
        drawRedCrossOnFace(ctx, P, 'y', dr.x, CT.y1 + 0.032, h1 + 11.2, 0.135, 5.2, '#d43324');

        // Подвесная деревянная вывеска с красным крестом над дверью (на верёвках)
        const sx0 = dr.x - 0.21, sx1 = dr.x + 0.21, sy = CT.y1 + 0.044, sz0 = dr.h + 2.0, sz1 = dr.h + 7.6;
        drawLine3(ctx, P, [sx0 + 0.06, sy, sz1], [sx0 + 0.06, sy, sz1 + 3.0], '#d8b678', 1.45);
        drawLine3(ctx, P, [sx1 - 0.06, sy, sz1], [sx1 - 0.06, sy, sz1 + 3.0], '#d8b678', 1.45);
        drawPoly3(ctx, P, [[sx0, sy, sz0], [sx1, sy, sz0], [sx1, sy, sz1], [sx0, sy, sz1]], '#c79658', INK, 0.95);
        drawRedCrossOnFace(ctx, P, 'y', dr.x, sy + 0.009, (sz0 + sz1) * 0.5, 0.088, 2.7, '#d63324');

        // Верхнее светящееся окно правого фасада (+x)
        drawGlowingWindow(ctx, P, 'x', CT.x1 + 0.032, CT.cy + 0.02, h1 + 4.2, 0.125, 8.2);

        // Терракотовый поперечный фронтонный козырёк над главным входом (+y)
        const gy1 = CT.y1 + 0.12;
        drawShingledQuad(ctx, P, [
          [dr.x, CT.y0 + 0.12, gpk],
          [dr.x, gy1, gpk],
          [CT.x1 + 0.10, gy1, wt - 1.6],
          [CT.x1 + 0.10, CT.y0 + 0.12, wt - 1.6]
        ], 5, 4, RED_TILES, 'rgba(54,18,8,0.60)');
        drawShingledQuad(ctx, P, [
          [CT.x0 - 0.08, CT.y0 + 0.12, wt - 1.6],
          [CT.x0 - 0.08, gy1, wt - 1.6],
          [dr.x, gy1, gpk],
          [dr.x, CT.y0 + 0.12, gpk]
        ], 5, 4, RED_TILES, 'rgba(54,18,8,0.60)');
        drawBeam3(ctx, P, [dr.x, CT.y0 + 0.10, gpk + 0.4], [dr.x, gy1 + 0.03, gpk + 0.4], 2.3, '#8c5628', '#bf8246');
        drawBeam3(ctx, P, [CT.x0 - 0.08, gy1 + 0.01, wt - 1.6], [dr.x, gy1 + 0.02, gpk + 0.2], 1.9, '#784822', '#a86e39');
        drawBeam3(ctx, P, [CT.x1 + 0.10, gy1 + 0.01, wt - 1.6], [dr.x, gy1 + 0.02, gpk + 0.2], 1.9, '#784822', '#a86e39');
      }
    });

    // 6. Знаменитая высокая синяя пирамидальная башенка со слуховым окном и металлическим колпаком
    p.push({
      d: TR.cx + TR.cy + 0.22, z: 3, draw: function (ctx) {
        const apex = [TR.cx, TR.cy, TR.spireZ];
        const c00 = [TR.x0 - 0.04, TR.y0 - 0.04, TR.baseZ];
        const c10 = [TR.x1 + 0.08, TR.y0 - 0.04, TR.baseZ];
        const c11 = [TR.x1 + 0.08, TR.y1 + 0.08, TR.baseZ];
        const c01 = [TR.x0 - 0.04, TR.y1 + 0.08, TR.baseZ];

        // Две видимые грани шатра (+y и +x) из синей чешуйчатой черепицы
        drawShingledTri(ctx, P, apex, c01, c11, 7, BLUE_TILES, 'rgba(18,30,50,0.62)');
        drawShingledTri(ctx, P, apex, c11, c10, 7, ['#2e588c', '#254a78', '#3c6aa3', '#2a5082'], 'rgba(16,26,44,0.65)');

        // Терракотово-красные угловые коньковые рёбра пирамиды (как на референсе!)
        drawBeam3(ctx, P, c01, apex, 2.2, '#c8422a', '#e66c44');
        drawBeam3(ctx, P, c11, apex, 2.5, '#cf452b', '#ee7449');
        drawBeam3(ctx, P, c10, apex, 2.1, '#b63923', '#dc5e39');

        // Миниатюрное слуховое оконце с терракотовой крышей на правом (+x) скате башенки
        const dx = TR.x1 - 0.01, dy = TR.cy - 0.01, dz = TR.baseZ + 7.2;
        drawPoly3(ctx, P, [[dx, dy - 0.09, dz], [dx, dy + 0.09, dz], [dx, dy + 0.09, dz + 5.6], [dx, dy, dz + 8.0], [dx, dy - 0.09, dz + 5.6]], '#6b4120', INK, 0.8);
        drawPoly3(ctx, P, [[dx + 0.008, dy - 0.055, dz + 0.8], [dx + 0.008, dy + 0.055, dz + 0.8], [dx + 0.008, dy + 0.055, dz + 5.0], [dx + 0.008, dy, dz + 6.4], [dx + 0.008, dy - 0.055, dz + 5.0]], '#ffd866', '#3d220e', 0.65);
        // терракотовая крыша слухового окна
        drawPoly3(ctx, P, [[dx - 0.14, dy, dz + 8.6], [dx + 0.04, dy, dz + 8.6], [dx + 0.04, dy + 0.12, dz + 5.0], [dx - 0.14, dy + 0.12, dz + 5.0]], '#cf472c', INK, 0.78);
        drawPoly3(ctx, P, [[dx - 0.14, dy - 0.12, dz + 5.0], [dx + 0.04, dy - 0.12, dz + 5.0], [dx + 0.04, dy, dz + 8.6], [dx - 0.14, dy, dz + 8.6]], '#b33822', INK, 0.78);

        // Конический серый металлический колпак на вершине шатра
        const capBase = P(TR.cx, TR.cy, TR.spireZ - 2.2);
        const capTip = P(TR.cx, TR.cy, TR.capZ);
        ctx.save();
        ctx.fillStyle = '#9aa3ad'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(capBase[0] - 4.8, capBase[1] + 1.0);
        ctx.lineTo(capTip[0], capTip[1]);
        ctx.lineTo(capBase[0] + 4.8, capBase[1] + 1.0);
        ctx.quadraticCurveTo(capBase[0], capBase[1] + 3.0, capBase[0] - 4.8, capBase[1] + 1.0);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#d4dce4'; ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.moveTo(capBase[0] - 2.0, capBase[1] + 0.8); ctx.lineTo(capTip[0] - 0.4, capTip[1] + 1.2); ctx.stroke();
        ctx.restore();
      }
    });

    // 7. Правая синяя веранда-навес (+x), стулья, бочка, ящики с зельями, носилки, клумба и скамья
    p.push({
      d: RP.x1 + RP.y1 + 0.20, z: 2, draw: function (ctx) {
        // Внутри веранды: два деревянных стула и бочка
        drawBarrel(ctx, P, RP.x0 + 0.24, RP.y0 + 0.12, 0, 0.82);
        drawChair(ctx, P, RP.x0 + 0.16, RP.y0 + 0.34, 0);
        drawChair(ctx, P, RP.x0 + 0.28, RP.y1 - 0.08, 0);

        // Опорные столбы веранды
        drawBeam3(ctx, P, [RP.x1, RP.y0 + 0.04, 0], [RP.x1, RP.y0 + 0.04, RP.hFront + 0.2], 2.0, '#6a3f1e', '#925d30');
        drawBeam3(ctx, P, [RP.x1, RP.y1 - 0.04, 0], [RP.x1, RP.y1 - 0.04, RP.hFront], 2.0, '#754621', '#9c6434');
        drawBeam3(ctx, P, [RP.x1, RP.y0 + 0.02, RP.hFront - 0.2], [RP.x1, RP.y1 - 0.02, RP.hFront - 0.2], 1.6, '#663c1c', '#8e5a2e');

        // Синяя ребристая крыша веранды
        drawShingledQuad(ctx, P, [
          [RP.x0, RP.y0 - 0.02, RP.hBack],
          [RP.x1 + 0.06, RP.y0 - 0.02, RP.hFront],
          [RP.x1 + 0.06, RP.y1 + 0.04, RP.hFront - 0.2],
          [RP.x0, RP.y1 + 0.04, RP.hBack - 0.2]
        ], 4, 6, ['#3b6a9e', '#325b8a', '#4879b0', '#2d537e'], 'rgba(18,32,52,0.58)');

        // Ящик с зелёными травами и флаконами зелий + закрытый ящик у переднего правого угла
        drawCrate(ctx, P, CT.x1 - 0.04, CT.y1 + 0.20, 0, 0.19, 0.19, 5.2, '#a3713c');
        // травы и яркие склянки зелий в ящике
        const hb = P(CT.x1 - 0.04, CT.y1 + 0.20, 5.8);
        ctx.save();
        ctx.fillStyle = '#5f9c38'; ctx.strokeStyle = INK; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.ellipse(hb[0] + 0.4, hb[1] - 0.6, 3.2, 1.8, 0, 0, TAU); ctx.fill(); ctx.stroke();
        // фиолетовый и голубой флаконы зелий
        ctx.fillStyle = '#b46be0';
        ctx.beginPath(); ctx.arc(hb[0] - 2.0, hb[1] - 1.2, 1.5, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#7ec8f2';
        ctx.beginPath(); ctx.arc(hb[0] + 2.2, hb[1] - 1.1, 1.4, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.restore();
        drawCrate(ctx, P, CT.x1 + 0.12, CT.y1 + 0.24, 0, 0.16, 0.16, 4.6, '#926232');

        // Деревянные носилки, прислонённые к правому углу стены (+x)
        const stx = CT.x1 + 0.08, sty = CT.y1 - 0.04;
        drawBeam3(ctx, P, [stx + 0.08, sty + 0.06, 0], [stx - 0.01, sty + 0.06, 11.8], 1.35, '#7c4c26', '#a46c3a');
        drawBeam3(ctx, P, [stx + 0.08, sty - 0.10, 0], [stx - 0.01, sty - 0.10, 11.8], 1.35, '#7c4c26', '#a46c3a');
        drawPoly3(ctx, P, [
          [stx + 0.065, sty + 0.05, 1.8], [stx + 0.065, sty - 0.09, 1.8],
          [stx + 0.005, sty - 0.09, 10.2], [stx + 0.005, sty + 0.05, 10.2]
        ], '#8c5e32', INK, 0.75);

        // Ящик-клумба с целебными травами и цветами вдоль правой стены
        drawCrate(ctx, P, CT.x1 + 0.18, CT.y1 - 0.24, 0, 0.16, 0.24, 3.8, '#8a5d32');
        const pl = P(CT.x1 + 0.18, CT.y1 - 0.24, 4.4);
        ctx.save();
        ctx.fillStyle = '#5c9436'; ctx.strokeStyle = INK; ctx.lineWidth = 0.55;
        ctx.beginPath(); ctx.ellipse(pl[0], pl[1], 4.2, 2.0, -0.35, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f2e8a0';
        ctx.beginPath(); ctx.arc(pl[0] - 1.5, pl[1] - 0.4, 0.9, 0, TAU); ctx.fill();
        ctx.fillStyle = '#d48de0';
        ctx.beginPath(); ctx.arc(pl[0] + 1.6, pl[1] - 0.8, 0.9, 0, TAU); ctx.fill();
        ctx.restore();

        // Деревянная скамья для раненых перед правой верандой
        const bn = L.bench;
        drawBeam3(ctx, P, [bn.x - 0.04, bn.y - 0.12, 0], [bn.x - 0.04, bn.y - 0.12, 3.8], 1.3, '#6d411f', null);
        drawBeam3(ctx, P, [bn.x - 0.04, bn.y + 0.12, 0], [bn.x - 0.04, bn.y + 0.12, 3.8], 1.3, '#6d411f', null);
        drawBeam3(ctx, P, [bn.x + 0.05, bn.y - 0.12, 0], [bn.x + 0.05, bn.y - 0.12, 3.8], 1.3, '#6d411f', null);
        drawBeam3(ctx, P, [bn.x + 0.05, bn.y + 0.12, 0], [bn.x + 0.05, bn.y + 0.12, 3.8], 1.3, '#6d411f', null);
        drawPoly3(ctx, P, [[bn.x - 0.06, bn.y - 0.16, 3.8], [bn.x + 0.08, bn.y - 0.16, 3.8], [bn.x + 0.08, bn.y + 0.16, 3.8], [bn.x - 0.06, bn.y + 0.16, 3.8]], '#b07b42', INK, 0.8);
      }
    });

    // 8. Крытая санитарная повозка с алым крестом на брезенте (слева во дворе)
    p.push(custom(L.wagon.x, L.wagon.y, 0, function (ctx) {
      const wg = L.wagon;
      const wx0 = wg.x - 0.23, wx1 = wg.x + 0.19;
      const wy0 = wg.y - 0.17, wy1 = wg.y + 0.15;
      const bedZ = 4.9, topZ = 14.4;

      // тень под повозкой
      drawPoly3(ctx, P, [[wx0 - 0.04, wy0, 0], [wx1 + 0.08, wy0, 0], [wx1 + 0.08, wy1 + 0.06, 0], [wx0 - 0.04, wy1 + 0.06, 0]], 'rgba(20,12,4,0.22)');

      // оглобли, идущие к коню (+x, +y)
      drawBeam3(ctx, P, [wx1 - 0.02, wy0 + 0.06, bedZ + 0.8], [L.horse.x - 0.02, L.horse.y - 0.06, 6.2], 1.15, '#6a401e', '#8e5a2e');
      drawBeam3(ctx, P, [wx1 - 0.02, wy1 - 0.04, bedZ + 0.8], [L.horse.x - 0.02, L.horse.y + 0.04, 6.2], 1.15, '#6a401e', '#8e5a2e');

      // деревянный кузов повозки + облучок кучера спереди (+x)
      drawPoly3(ctx, P, [[wx0, wy1, bedZ], [wx1, wy1, bedZ], [wx1, wy1, bedZ + 4.4], [wx0, wy1, bedZ + 4.4]], '#8c5a2c', INK, 0.85);
      drawPoly3(ctx, P, [[wx1, wy0, bedZ], [wx1, wy1, bedZ], [wx1, wy1, bedZ + 4.4], [wx1, wy0, bedZ + 4.4]], '#724620', INK, 0.85);
      // переднее сиденье возницы
      drawPoly3(ctx, P, [[wx1 - 0.12, wy0 + 0.02, bedZ + 4.2], [wx1 + 0.04, wy0 + 0.02, bedZ + 4.2], [wx1 + 0.04, wy1 - 0.02, bedZ + 4.2], [wx1 - 0.12, wy1 - 0.02, bedZ + 4.2]], '#a6703c', INK, 0.78);

      // Кремовый арочный тент-брезент санитарной повозки
      const midY = (wy0 + wy1) * 0.5;
      // тёмное нутро повозки со стороны возницы (+x)
      drawPoly3(ctx, P, [[wx1 - 0.10, wy0 + 0.02, bedZ + 4.2], [wx1 - 0.10, wy1 - 0.02, bedZ + 4.2], [wx1 - 0.10, midY, topZ]], '#3b2414', INK, 0.75);
      // верхняя и боковая (+y) части тента
      drawPoly3(ctx, P, [
        [wx0 - 0.02, wy0, bedZ + 5.2],
        [wx1 - 0.10, wy0, bedZ + 5.2],
        [wx1 - 0.08, midY, topZ + 1.0],
        [wx0 - 0.02, midY, topZ + 1.0]
      ], '#dfd2b4', INK, 0.85);
      drawPoly3(ctx, P, [
        [wx0 - 0.02, midY, topZ + 1.0],
        [wx1 - 0.08, midY, topZ + 1.0],
        [wx1 - 0.10, wy1 + 0.02, bedZ + 4.0],
        [wx0 - 0.02, wy1 + 0.02, bedZ + 4.0]
      ], '#efe5cc', INK, 0.9);
      // дуги тента
      drawLine3(ctx, P, [wx0 + 0.14, wy0 + 0.02, bedZ + 6.0], [wx0 + 0.14, midY, topZ + 1.0], 'rgba(105,86,60,0.45)', 0.7);
      drawLine3(ctx, P, [wx0 + 0.14, midY, topZ + 1.0], [wx0 + 0.14, wy1 + 0.01, bedZ + 4.2], 'rgba(105,86,60,0.45)', 0.7);

      // КРАСНЫЙ КРЕСТ на боку брезента (+y)
      drawRedCrossOnFace(ctx, P, 'y', (wx0 + wx1 - 0.10) * 0.5, wy1 + 0.025, bedZ + 7.2, 0.095, 3.0, '#cc3324');

      // Два спицованных деревянных колеса на передней (+y) стороне повозки
      const drawWheel = (cx, cy, rad) => {
        const w = P(cx, cy, rad);
        ctx.save();
        ctx.translate(w[0], w[1]);
        ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(0, 0, rad * 0.92, rad, -0.22, 0, TAU); ctx.stroke();
        ctx.strokeStyle = '#7e5028'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.ellipse(0, 0, rad * 0.92, rad, -0.22, 0, TAU); ctx.stroke();
        ctx.strokeStyle = '#5c381a'; ctx.lineWidth = 0.7;
        for (let k = 0; k < 4; k++) {
          const a = k * (Math.PI / 4);
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * rad * 0.82, Math.sin(a) * rad * 0.88);
          ctx.lineTo(-Math.cos(a) * rad * 0.82, -Math.sin(a) * rad * 0.88);
          ctx.stroke();
        }
        ctx.fillStyle = '#4a2e16';
        ctx.beginPath(); ctx.arc(0, 0, 1.3, 0, TAU); ctx.fill();
        ctx.restore();
      };
      drawWheel(wx0 + 0.08, wy1 + 0.04, 5.2);
      drawWheel(wx1 - 0.02, wy1 + 0.04, 4.4);
    }));

    return {
      prims: p,
      smoke: [],
      flags: [],
      fire: [],
      hospitals: [L],
      actors: []
    };
  }

  /* ======================== живые анимированные элементы ======================== */
  function drawWindowGlowAnim(ctx, P, bx, by, sc, L, tl) {
    ctx.save();
    for (const w of L.glowWindows) {
      const c = P(bx + w.x * sc, by + w.y * sc, w.z * sc);
      const r = w.r * sc * (0.94 + tl.windowGlow * 0.10);
      const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], r);
      g.addColorStop(0, 'rgba(255,222,110,' + (0.28 * tl.windowGlow).toFixed(2) + ')');
      g.addColorStop(0.55, 'rgba(255,165,45,' + (0.12 * tl.windowGlow).toFixed(2) + ')');
      g.addColorStop(1, 'rgba(255,120,20,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawChimneySmokeAnim(ctx, P, bx, by, sc, t, L) {
    const sets = computeChimneySmoke(t);
    ctx.save();
    for (let i = 0; i < L.chimneys.length; i++) {
      const ch = L.chimneys[i];
      const top = P(bx + ch.x * sc, by + ch.y * sc, (ch.topZ + 0.8) * sc);
      for (const pf of sets[i]) {
        ctx.fillStyle = 'rgba(232,226,214,' + pf.alpha.toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(top[0] + pf.dx * sc, top[1] + pf.dy * sc, pf.r * sc, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawHerbBundlesAnim(ctx, P, bx, by, sc, t, L) {
    const sways = computeHerbSway(t, L.herbBundles.length);
    for (let i = 0; i < L.herbBundles.length; i++) {
      const hb = L.herbBundles[i];
      const anchor = P(bx + hb.x * sc, by + hb.y * sc, hb.z * sc);
      ctx.save();
      ctx.translate(anchor[0], anchor[1]);
      ctx.rotate(sways[i]);
      ctx.scale(sc, sc);
      // узелок перевязки
      ctx.fillStyle = '#c89e5a'; ctx.strokeStyle = INK; ctx.lineWidth = 0.55;
      ctx.fillRect(-1.1, -0.4, 2.2, 1.0);
      // пучок сушёных трав
      ctx.fillStyle = hb.col; ctx.strokeStyle = INK; ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(-0.8, 0.5);
      ctx.lineTo(-2.5, 4.8);
      ctx.quadraticCurveTo(0, 6.2, 2.5, 4.8);
      ctx.lineTo(0.8, 0.5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // светлые кончики цветов/листьев
      ctx.fillStyle = hb.tip;
      ctx.beginPath(); ctx.arc(-1.1, 4.6, 0.9, 0, TAU); ctx.arc(1.0, 4.8, 0.85, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  function drawTorchAndLanternAnim(ctx, P, bx, by, sc, L, st) {
    // 1. Настенный факел слева от двери
    const tr = L.torch;
    const tp = P(bx + tr.x * sc, by + tr.y * sc, tr.z * sc);
    ctx.save();
    const rT = (12.0 + st.torchGlow * 3.4) * sc;
    const grT = ctx.createRadialGradient(tp[0], tp[1] - 2.5 * sc, 0.5 * sc, tp[0], tp[1] - 2.5 * sc, rT);
    grT.addColorStop(0, 'rgba(255,222,102,' + (0.58 * st.torchGlow).toFixed(2) + ')');
    grT.addColorStop(0.45, 'rgba(255,132,32,' + (0.24 * st.torchGlow).toFixed(2) + ')');
    grT.addColorStop(1, 'rgba(255,80,10,0)');
    ctx.fillStyle = grT;
    ctx.beginPath(); ctx.arc(tp[0], tp[1] - 2.5 * sc, rT, 0, TAU); ctx.fill();

    const fh = 7.4 * st.torchScale * sc;
    const lean = st.torchLean * sc;
    ctx.fillStyle = '#ff6d1a'; ctx.strokeStyle = '#8b2408'; ctx.lineWidth = 0.55 * sc;
    ctx.beginPath();
    ctx.moveTo(tp[0] - 2.3 * sc, tp[1]);
    ctx.quadraticCurveTo(tp[0] - 2.1 * sc + lean * 0.4, tp[1] - fh * 0.55, tp[0] + lean, tp[1] - fh);
    ctx.quadraticCurveTo(tp[0] + 2.1 * sc + lean * 0.4, tp[1] - fh * 0.55, tp[0] + 2.3 * sc, tp[1]);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#ffe770';
    ctx.beginPath();
    ctx.moveTo(tp[0] - 1.2 * sc, tp[1] - 0.3 * sc);
    ctx.quadraticCurveTo(tp[0] + lean * 0.5, tp[1] - fh * 0.72, tp[0] + 1.2 * sc, tp[1] - 0.3 * sc);
    ctx.closePath();
    ctx.fill();

    for (const em of st.embers) {
      ctx.fillStyle = 'rgba(255,218,105,' + em.alpha.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(tp[0] + em.dx * sc, tp[1] - 2.0 * sc + em.dy * sc, em.r * sc, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // 2. Подвесной латунный фонарь справа от двери
    const ln = L.lantern;
    const lp = P(bx + ln.x * sc, by + ln.y * sc, ln.z * sc);
    ctx.save();
    ctx.translate(lp[0], lp[1]);
    ctx.strokeStyle = '#2d3136'; ctx.lineWidth = 1.1 * sc;
    ctx.beginPath(); ctx.moveTo(-2.4 * sc, -1.2 * sc); ctx.lineTo(0, -1.2 * sc); ctx.lineTo(0, 0); ctx.stroke();

    ctx.rotate(st.lanternSway);
    const rL = (10.5 + st.lanternGlow * 2.5) * sc;
    const grL = ctx.createRadialGradient(0, 3.6 * sc, 0.4 * sc, 0, 3.6 * sc, rL);
    grL.addColorStop(0, 'rgba(255,235,128,' + (0.58 * st.lanternGlow).toFixed(2) + ')');
    grL.addColorStop(0.45, 'rgba(255,165,45,' + (0.22 * st.lanternGlow).toFixed(2) + ')');
    grL.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = grL;
    ctx.beginPath(); ctx.arc(0, 3.6 * sc, rL, 0, TAU); ctx.fill();

    ctx.fillStyle = '#434a52'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65 * sc;
    ctx.beginPath(); ctx.moveTo(-2.3 * sc, 1.5 * sc); ctx.lineTo(0, -0.3 * sc); ctx.lineTo(2.3 * sc, 1.5 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe985';
    ctx.beginPath(); ctx.roundRect(-1.8 * sc, 1.5 * sc, 3.6 * sc, 3.6 * sc, 0.6 * sc); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fffce0';
    ctx.beginPath(); ctx.arc(0, 3.3 * sc, 0.9 * sc, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3a4047';
    ctx.fillRect(-1.9 * sc, 5.0 * sc, 3.8 * sc, 0.85 * sc);
    ctx.restore();
  }

  function drawSpireWeathervaneAndCrossAnim(ctx, P, bx, by, sc, t, L) {
    const TR = L.turret;
    const st = computeWeathervaneState(t);
    const base = P(bx + TR.cx * sc, by + TR.cy * sc, TR.capZ * sc);
    const vane = P(bx + TR.cx * sc, by + TR.cy * sc, TR.vaneZ * sc);
    const cross = P(bx + TR.cx * sc, by + TR.cy * sc, TR.crossZ * sc);

    ctx.save();
    // железный шток шпиля
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4 * sc; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.lineTo(cross[0], cross[1] + 2.5 * sc); ctx.stroke();
    ctx.strokeStyle = '#7e8790'; ctx.lineWidth = 1.15 * sc;
    ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.lineTo(cross[0], cross[1] + 2.5 * sc); ctx.stroke();

    // вращающийся флюгер-стрела
    ctx.save();
    ctx.translate(vane[0], vane[1]);
    ctx.rotate(st.tilt);
    const sx = (st.scaleX >= 0 ? 1 : -1) * Math.max(0.24, Math.abs(st.scaleX)) * sc;
    ctx.scale(sx, sc);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-7.8, 0); ctx.lineTo(7.4, 0); ctx.stroke();
    ctx.strokeStyle = '#b4bec8'; ctx.lineWidth = 1.05;
    ctx.beginPath(); ctx.moveTo(-7.8, 0); ctx.lineTo(7.4, 0); ctx.stroke();
    // наконечник и оперение стрелы
    ctx.fillStyle = '#a4aeb8'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.moveTo(-9.2, 0); ctx.lineTo(-5.8, -2.2); ctx.lineTo(-6.2, 0); ctx.lineTo(-5.8, 2.2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5.2, 0); ctx.lineTo(8.4, -2.4); ctx.lineTo(7.4, 0); ctx.lineTo(8.4, 2.4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();

    // Крупный объёмный алый крест на самом верху шпиля
    ctx.save();
    ctx.translate(cross[0], cross[1]);
    ctx.scale(sc, sc);
    ctx.fillStyle = '#d63524'; ctx.strokeStyle = INK; ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-1.8, -5.6); ctx.lineTo(1.8, -5.6); ctx.lineTo(1.8, -1.8); ctx.lineTo(5.2, -1.8);
    ctx.lineTo(5.2, 1.8); ctx.lineTo(1.8, 1.8); ctx.lineTo(1.8, 5.4); ctx.lineTo(-1.8, 5.4);
    ctx.lineTo(-1.8, 1.8); ctx.lineTo(-5.2, 1.8); ctx.lineTo(-5.2, -1.8); ctx.lineTo(-1.8, -1.8);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // светлый блик
    ctx.fillStyle = 'rgba(255,190,150,0.45)';
    ctx.fillRect(-1.0, -4.6, 1.1, 8.8);
    ctx.restore();

    ctx.restore();
  }

  function drawWagonHorseAnim(ctx, P, bx, by, sc, t, L) {
    const h = L.horse;
    const idle = computeWagonHorseIdle(t);
    const p = P(bx + h.x * sc, by + h.y * sc, 0);

    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.scale(sc * 0.86, sc * 0.86);

    ctx.fillStyle = 'rgba(20,12,4,0.22)';
    ctx.beginPath(); ctx.ellipse(0, 0.8, 9.6, 3.1, 0, 0, TAU); ctx.fill();

    // 4 ноги коня
    const legs = [
      { x: -5.2, y: -0.2, lift: 0, col: '#5c2d12' },
      { x: -3.4, y: 0.4, lift: 0, col: '#85431e' },
      { x: 3.1, y: 0.4, lift: idle.hoofLift, col: '#5c2d12' },
      { x: 5.0, y: 1.0, lift: 0, col: '#85431e' }
    ];
    ctx.lineCap = 'round';
    for (const lg of legs) {
      ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(lg.x, -6.8); ctx.lineTo(lg.x + lg.lift * 0.3, lg.y - lg.lift); ctx.stroke();
      ctx.strokeStyle = lg.col; ctx.lineWidth = 1.35;
      ctx.beginPath(); ctx.moveTo(lg.x, -6.8); ctx.lineTo(lg.x + lg.lift * 0.3, lg.y - lg.lift); ctx.stroke();
      ctx.fillStyle = '#24140a';
      ctx.fillRect(lg.x - 1.0 + lg.lift * 0.3, lg.y - 1.0 - lg.lift, 2.0, 1.0);
    }

    ctx.translate(0, idle.breath);

    // хвост
    ctx.fillStyle = '#2d160b'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-6.4, -10.0);
    ctx.quadraticCurveTo(-9.6 - idle.tailSwish * 4.5, -6.5, -8.2 - idle.tailSwish * 6.5, -2.6);
    ctx.quadraticCurveTo(-6.8 - idle.tailSwish * 2.5, -5.0, -5.8, -8.8);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // корпус коня
    ctx.fillStyle = '#9c5226'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.ellipse(0, -9.2, 6.9, 3.6, -0.05, 0, TAU); ctx.fill(); ctx.stroke();

    // упряжь и седёлка
    ctx.fillStyle = '#784822'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65;
    ctx.fillRect(-1.8, -12.6, 3.4, 5.2); ctx.strokeRect(-1.8, -12.6, 3.4, 5.2);

    // шея и голова
    ctx.save();
    ctx.translate(4.8, -10.4);
    ctx.rotate(idle.headNod);
    ctx.fillStyle = '#9c5226'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-1.4, 1.6); ctx.lineTo(1.6, -5.6); ctx.lineTo(4.0, -4.8); ctx.lineTo(2.2, 2.0); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2d160b';
    ctx.beginPath();
    ctx.moveTo(-1.1, 0.2); ctx.lineTo(1.4, -5.6); ctx.lineTo(0.2, -5.8); ctx.lineTo(-2.1, -0.4); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9c5226';
    ctx.beginPath();
    ctx.moveTo(1.6, -5.8); ctx.lineTo(5.8, -3.2); ctx.lineTo(5.0, -1.6); ctx.lineTo(1.8, -3.0); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#3a2210'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(2.4, -4.6); ctx.lineTo(4.6, -2.8); ctx.moveTo(3.6, -2.5); ctx.lineTo(0.4, 0.4); ctx.stroke();
    ctx.fillStyle = '#9c5226';
    ctx.beginPath(); ctx.moveTo(1.6, -5.6); ctx.lineTo(1.8 - idle.earFlick * 2.0, -7.8); ctx.lineTo(2.8, -5.5); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#18100a';
    ctx.beginPath(); ctx.arc(3.4, -4.3, 0.55, 0, TAU); ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  function drawHospitalCharactersAnim(ctx, P, bx, by, sc, t, L) {
    const ch = computeHospitalCharacters(t);

    // 1. Бородатый лекарь-аптекарь слева (зелёный камзол, белый фартук, склянка с красным зельем)
    {
      const p = P(bx + L.healer.x * sc, by + L.healer.y * sc, 0);
      const st = ch.healer;
      ctx.save();
      ctx.translate(p[0], p[1]);
      ctx.scale(sc, sc);
      ctx.fillStyle = 'rgba(20,12,4,0.22)';
      ctx.beginPath(); ctx.ellipse(0, 0.6, 4.8, 1.8, 0, 0, TAU); ctx.fill();

      const bob = st.breath;
      // сапоги и длинный зелёный халат
      ctx.fillStyle = '#3a2515'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.ellipse(-1.4, -0.5, 1.6, 0.9, 0, 0, TAU); ctx.ellipse(1.6, -0.4, 1.6, 0.9, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4e7535'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.moveTo(-2.8, -12.6 + bob); ctx.lineTo(2.8, -12.6 + bob); ctx.lineTo(3.4, -1.4); ctx.lineTo(-3.4, -1.4); ctx.closePath(); ctx.fill(); ctx.stroke();
      // белый передник аптекаря
      ctx.fillStyle = '#f2ede0';
      ctx.beginPath(); ctx.moveTo(-2.0, -9.2 + bob); ctx.lineTo(2.2, -9.2 + bob); ctx.lineTo(2.5, -2.0); ctx.lineTo(-2.2, -2.0); ctx.closePath(); ctx.fill(); ctx.stroke();
      // голова с залысиной и каштановой бородой
      ctx.save();
      ctx.translate(0.1, -15.2 + bob);
      ctx.rotate(st.headTilt);
      ctx.fillStyle = '#f0c49a'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.arc(0, 0, 2.45, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#6d3e1e';
      ctx.beginPath(); ctx.arc(0, 0.2, 2.4, 0.2, Math.PI - 0.2); ctx.fill();
      ctx.fillStyle = '#18100a';
      ctx.fillRect(-0.8, -0.6, 0.6, 0.65); ctx.fillRect(0.6, -0.6, 0.6, 0.65);
      ctx.restore();
      // рука с баночкой красного лекарства
      const vx = 3.2, vy = -9.6 + bob - st.vialLift;
      ctx.strokeStyle = '#43662c'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(2.0, -11.4 + bob); ctx.lineTo(vx, vy); ctx.stroke();
      ctx.fillStyle = '#d64538'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65;
      ctx.beginPath(); ctx.roundRect(vx - 1.2, vy - 1.8, 2.4, 3.0, 0.7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8f0f5';
      ctx.fillRect(vx - 0.8, vy - 2.6, 1.6, 0.9);
      ctx.restore();
    }

    // 2. Медсестра в переднем дворике (терракотовое платье, белый передник, голубой флакон)
    {
      const p = P(bx + L.nurse.x * sc, by + L.nurse.y * sc, 0);
      const st = ch.nurse;
      ctx.save();
      ctx.translate(p[0] + st.stepShift * sc, p[1]);
      ctx.scale(sc, sc);
      ctx.fillStyle = 'rgba(20,12,4,0.22)';
      ctx.beginPath(); ctx.ellipse(0, 0.6, 4.6, 1.8, 0, 0, TAU); ctx.fill();

      const bob = st.breath;
      // длинное красновато-терракотовое платье
      ctx.fillStyle = '#a85042'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.moveTo(-2.4, -12.4 + bob); ctx.lineTo(2.4, -12.4 + bob); ctx.lineTo(3.4, -1.0); ctx.lineTo(-3.4, -1.0); ctx.closePath(); ctx.fill(); ctx.stroke();
      // чистый белый фартук
      ctx.fillStyle = '#f5f2e8';
      ctx.beginPath(); ctx.moveTo(-1.8, -9.0 + bob); ctx.lineTo(2.0, -9.0 + bob); ctx.lineTo(2.4, -1.6); ctx.lineTo(-2.0, -1.6); ctx.closePath(); ctx.fill(); ctx.stroke();
      // голова и пучок каштановых волос
      ctx.fillStyle = '#f3caa4'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.arc(0.1, -14.9 + bob, 2.25, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#6c3e1e';
      ctx.beginPath(); ctx.arc(-0.2, -15.4 + bob, 2.35, Math.PI * 0.9, Math.PI * 2.05); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(-2.1, -15.2 + bob, 1.15, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#18100a';
      ctx.fillRect(0.2, -15.3 + bob, 0.55, 0.6); ctx.fillRect(1.3, -15.3 + bob, 0.55, 0.6);
      // руки, держащие стеклянный голубой сосуд с лекарством
      const bxB = 2.6, byB = -9.4 + bob - st.bottleBob;
      ctx.fillStyle = '#cce7f7'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65;
      ctx.beginPath(); ctx.roundRect(bxB - 1.4, byB - 2.0, 2.8, 3.6, 0.9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8cc6eb';
      ctx.fillRect(bxB - 1.0, byB - 0.4, 2.0, 1.6);
      ctx.restore();
    }

    // 3. Раненый с повязкой на голове, сидящий на правой скамье
    {
      const p = P(bx + L.patient.x * sc, by + L.patient.y * sc, 3.8 * sc);
      const st = ch.patient;
      ctx.save();
      ctx.translate(p[0], p[1]);
      ctx.scale(sc, sc);
      const bob = st.breath;
      // согнутые ноги (одна с белой бинтовой повязкой)
      ctx.fillStyle = '#5c4b3a'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
      ctx.fillRect(-2.4, -0.4, 2.2, 4.4);
      ctx.fillRect(0.4, -0.4, 2.2, 4.4);
      ctx.fillStyle = '#f2f0e8';
      ctx.fillRect(0.4, 1.6, 2.2, 2.2);
      // коричневая туника
      ctx.fillStyle = '#925e38'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-2.8, -7.8 + bob); ctx.lineTo(2.8, -7.8 + bob); ctx.lineTo(3.0, -0.2); ctx.lineTo(-3.0, -0.2); ctx.closePath(); ctx.fill(); ctx.stroke();
      // голова с белой марлевой повязкой
      ctx.fillStyle = '#f0c49a'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.arc(st.headTurn * 0.4, -10.2 + bob, 2.35, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f5f2ea';
      ctx.beginPath(); ctx.roundRect(-2.4 + st.headTurn * 0.4, -12.4 + bob, 4.8, 2.1, 0.8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#18100a';
      ctx.fillRect(-0.8 + st.headTurn * 0.4, -10.0 + bob, 0.55, 0.6); ctx.fillRect(0.7 + st.headTurn * 0.4, -10.0 + bob, 0.55, 0.6);
      ctx.restore();
    }

    // 4. Светловолосый раненый боец на деревянных костылях справа
    {
      const p = P(bx + L.crutchSoldier.x * sc, by + L.crutchSoldier.y * sc, 0);
      const st = ch.crutchSoldier;
      ctx.save();
      ctx.translate(p[0], p[1]);
      ctx.scale(sc, sc);
      ctx.fillStyle = 'rgba(20,12,4,0.22)';
      ctx.beginPath(); ctx.ellipse(0, 0.6, 5.2, 1.8, 0, 0, TAU); ctx.fill();

      const bob = st.breath;
      ctx.save();
      ctx.rotate(st.lean);
      // две ноги (правая забинтована и слегка приподнята)
      ctx.fillStyle = '#5c4b3a'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
      ctx.fillRect(-2.0, -5.8, 1.8, 5.2);
      ctx.fillRect(0.5, -5.8 - st.footLift, 1.8, 4.6);
      ctx.fillStyle = '#f4f1e8';
      ctx.fillRect(0.4, -3.2 - st.footLift, 2.0, 2.4);
      // зелёная рубаха
      ctx.fillStyle = '#6c923e'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-2.6, -12.4 + bob); ctx.lineTo(2.6, -12.4 + bob); ctx.lineTo(2.8, -5.4); ctx.lineTo(-2.8, -5.4); ctx.closePath(); ctx.fill(); ctx.stroke();
      // светловолосая голова
      ctx.fillStyle = '#f3caa4'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.arc(0, -14.8 + bob, 2.3, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d9b24c';
      ctx.beginPath(); ctx.arc(0, -15.3 + bob, 2.4, Math.PI * 0.95, Math.PI * 2.05); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#18100a';
      ctx.fillRect(-1.0, -14.9 + bob, 0.55, 0.6); ctx.fillRect(0.4, -14.9 + bob, 0.55, 0.6);

      // парные деревянные костыли под мышками
      ctx.strokeStyle = INK; ctx.lineWidth = 2.0; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-3.4, -10.8 + bob); ctx.lineTo(-4.0, 0.2);
      ctx.moveTo(3.4, -10.8 + bob); ctx.lineTo(4.0, 0.2);
      ctx.stroke();
      ctx.strokeStyle = '#9c6b36'; ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-3.4, -10.8 + bob); ctx.lineTo(-4.0, 0.2);
      ctx.moveTo(3.4, -10.8 + bob); ctx.lineTo(4.0, 0.2);
      ctx.stroke();
      ctx.restore();
      ctx.restore();
    }
  }

  function drawAnim(ctx, L, bx, by, sc, t, P) {
    if (!L) return;
    const tl = computeTorchAndLantern(t);
    // 1. Клубы дыма из обеих труб
    drawChimneySmokeAnim(ctx, P, bx, by, sc, t, L);
    // 2. Тёплое пульсирующее свечение витражных окон
    drawWindowGlowAnim(ctx, P, bx, by, sc, L, tl);
    // 3. Покачивающиеся связки сушёных целебных трав
    drawHerbBundlesAnim(ctx, P, bx, by, sc, t, L);
    // 4. Вращающийся флюгер и алый крест на шпиле башенки
    drawSpireWeathervaneAndCrossAnim(ctx, P, bx, by, sc, t, L);
    // 5. Мерцающий факел и качающийся фонарь у входа
    drawTorchAndLanternAnim(ctx, P, bx, by, sc, L, tl);
    // 6. Живой конь в упряжке санитарной повозки
    drawWagonHorseAnim(ctx, P, bx, by, sc, t, L);
    // 7. Четыре живых персонажа (лекарь, медсестра, раненый на скамье, солдат на костылях)
    drawHospitalCharactersAnim(ctx, P, bx, by, sc, t, L);
  }

  return {
    getHospitalLayout: getHospitalLayout,
    computeWeathervaneState: computeWeathervaneState,
    computeChimneySmoke: computeChimneySmoke,
    computeTorchAndLantern: computeTorchAndLantern,
    computeHerbSway: computeHerbSway,
    computeWagonHorseIdle: computeWagonHorseIdle,
    computeHospitalCharacters: computeHospitalCharacters,
    build: buildHospital,
    drawAnim: drawAnim
  };
});
