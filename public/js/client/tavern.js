/*
 * Королевства — детализированная и анимированная «Таверна».
 * Двухэтажная Г-образная фахверковая таверна на каменном фундаменте с угловыми рустами,
 * двухцветной красно-синей черепичной крышей, слуховыми окнами, башенкой-фонарём с флюгером-драконом,
 * двумя кривыми кирпичными трубами, гербовой вывеской со скрещёнными мечами, шлемом и кубком,
 * светящимися витражными окнами и качающимися фонарями, верандой со знамёнами,
 * телегой с парой лошадей и четвёркой героев у входа.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TavernArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#24140b';

  /* ======================== чистая математика анимаций ======================== */
  function getTavernLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));
    const wallH1 = 13.5 + t * 0.8;
    const wallH2 = 11.5 + t * 1.1;
    const wallTop = wallH1 + wallH2;
    const roofH = 18.5 + t * 1.5;
    const peakZ = wallTop + roofH;

    // Главный корпус (вытянут вдоль y: фронтон смотрит на +y / вниз-влево, главный вход смотрит на +x / вниз-вправо)
    const main = { cx: -0.22, cy: -0.06, w: 0.90, d: 1.38, wallH1: wallH1, wallH2: wallH2, wallTop: wallTop, roofH: roofH, peakZ: peakZ };
    // Правое крыло (Г-образный пристрой к +x от задней части главного корпуса, с крытой верандой внизу)
    const wing = { x0: main.cx + main.w / 2 - 0.04, x1: 0.78, y0: main.cy - main.d / 2 + 0.02, y1: main.cy + 0.14, wallH1: wallH1, wallTop: wallTop - 1.5, roofH: 13.5 + t * 1.0 };
    wing.cx = (wing.x0 + wing.x1) / 2;
    wing.cy = (wing.y0 + wing.y1) / 2;
    wing.peakZ = wing.wallTop + wing.roofH;

    // Башенка-бельведер на стыке крыш с флюгером-драконом
    const cupola = {
      x: wing.x0 + 0.14,
      y: wing.y0 + 0.20,
      w: 0.24,
      d: 0.24,
      baseZ: wallTop + 5.0,
      roofZ: wallTop + 17.5 + t * 1.5,
      spireZ: wallTop + 31.0 + t * 2.0,
      vaneZ: wallTop + 37.5 + t * 2.0
    };

    // Две кривые кирпичные трубы (сзади-слева и сзади-справа)
    const chimneys = [
      { x: main.cx - 0.34, y: main.cy - 0.24, baseZ: wallTop + 5.5, topZ: peakZ + 7.0, tiltX: -0.03, tiltY: -0.03 },
      { x: wing.x1 - 0.10, y: wing.y0 - 0.02, baseZ: wing.wallTop + 4.5, topZ: wing.peakZ + 8.5, tiltX: 0.04, tiltY: -0.04 }
    ];

    // Входной портал на правой стене (+x) главного корпуса
    const porchX = main.cx + main.w / 2;
    const porchY = main.cy + 0.36;
    const lanterns = [
      { x: porchX + 0.13, y: porchY + 0.22, z: wallH1 - 0.5 },
      { x: porchX + 0.13, y: porchY - 0.22, z: wallH1 - 0.5 }
    ];

    // Два висячих знамени под правым фронтоном крыла
    const banners = [
      { x: wing.x1 + 0.05, y: wing.y1 - 0.08, z: wallTop - 4.0, col: '#b83226', trim: '#e6b84c', emblem: 'cup' },
      { x: wing.x1 + 0.05, y: wing.y0 + 0.12, z: wallTop - 4.0, col: '#355685', trim: '#e6b84c', emblem: 'shield' }
    ];

    // Телега и пара упряжных лошадей справа-сзади (+x, -y)
    const cart = { x: wing.x1 + 0.28, y: wing.y0 - 0.16 };
    const horses = [
      { x: wing.x1 + 0.68, y: wing.y0 - 0.04, coat: '#8b4e24', phase: 0.0 },
      { x: wing.x1 + 0.56, y: wing.y0 - 0.22, coat: '#723e1b', phase: 1.7 }
    ];

    // Координаты светящихся окон (для мягкой пульсации тёплого света очага)
    const glowWindows = [
      // +y стена (главный фасад влево-вниз)
      { x: main.cx - 0.18, y: main.cy + main.d / 2 + 0.02, z: 7.2, r: 9.5 },
      { x: main.cx + 0.18, y: main.cy + main.d / 2 + 0.02, z: 7.2, r: 9.5 },
      // +x стена (правее входа)
      { x: porchX + 0.02, y: main.cy + 0.62, z: 7.2, r: 8.5 },
      // слуховые окна на крыше
      { x: main.cx + 0.26, y: main.cy + 0.34, z: wallTop + 6.5, r: 6.5 },
      { x: main.cx + 0.26, y: main.cy - 0.06, z: wallTop + 6.5, r: 6.5 },
      { x: wing.cx + 0.06, y: wing.y1 - 0.12, z: wing.wallTop + 5.0, r: 5.5 }
    ];

    return {
      tier: t,
      main: main,
      wing: wing,
      cupola: cupola,
      chimneys: chimneys,
      porch: { x: porchX, y: porchY, z: wallH1 + 1.0 },
      lanterns: lanterns,
      banners: banners,
      cart: cart,
      horses: horses,
      glowWindows: glowWindows
    };
  }

  function computeWeathervaneState(t) {
    // Плавный поворот флюгера-дракона на ветру с лёгкими порывами
    const yaw = Math.sin(t * 0.72) * 0.58 + Math.sin(t * 1.85) * 0.16;
    const scaleX = Math.cos(yaw);
    return { yaw: yaw, scaleX: scaleX, tilt: Math.sin(t * 1.45) * 0.04 };
  }

  function computeLanternState(t) {
    const swayL = Math.sin(t * 2.1) * 0.11 + Math.sin(t * 3.7) * 0.03;
    const swayR = Math.sin(t * 2.1 + 1.3) * 0.11 + Math.sin(t * 3.5 + 0.7) * 0.03;
    const glowL = 0.78 + Math.sin(t * 7.5) * 0.12 + Math.sin(t * 13.3) * 0.07;
    const glowR = 0.78 + Math.sin(t * 7.1 + 1.9) * 0.12 + Math.sin(t * 12.7 + 0.5) * 0.07;
    const windowGlow = 0.85 + Math.sin(t * 4.2) * 0.10 + Math.sin(t * 9.1) * 0.05;
    return { swayL: swayL, swayR: swayR, glowL: glowL, glowR: glowR, windowGlow: windowGlow };
  }

  function computeBannerWave(t) {
    return {
      waveA: Math.sin(t * 2.8) * 1.65 + Math.sin(t * 5.2) * 0.45,
      waveB: Math.sin(t * 2.6 + 1.4) * 1.55 + Math.sin(t * 4.9 + 0.8) * 0.4
    };
  }

  function computeTeamHorsesIdle(t) {
    const one = (phase) => {
      const tt = t + phase;
      const breath = Math.sin(tt * 2.0) * 0.30;
      const headNod = Math.sin(tt * 1.1) * 0.85 + Math.max(0, Math.sin(tt * 0.48)) * 0.95;
      const tailSwish = Math.sin(tt * 3.3) * 1.5;
      const earTwitch = Math.sin(tt * 5.0) > 0.84 ? 0.8 : 0;
      const hc = (tt * 0.32) % 1;
      const hoofLift = hc > 0.87 ? Math.sin(((hc - 0.87) / 0.13) * Math.PI) * 1.5 : 0;
      return { breath: breath, headNod: headNod, tailSwish: tailSwish, earTwitch: earTwitch, hoofLift: hoofLift };
    };
    return [one(0.0), one(1.7)];
  }

  function computeChimneyWisps(t, seed) {
    const s = seed || 0;
    const wisps = [];
    for (let i = 0; i < 6; i++) {
      const ph = (t * 0.34 + i / 6 + s * 0.31) % 1;
      wisps.push({
        phase: ph,
        ox: (s % 2 ? 1 : -0.6) * ph * 12 + Math.sin(ph * 5.2 + i + s) * 2.6,
        oy: -ph * 22 - ph * ph * 4.5,
        r: 2.1 + ph * 4.8,
        alpha: Math.sin(ph * Math.PI) * 0.46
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
    drawPoly2(ctx, pts3.map((q) => P(q[0], q[1], q[2])), fill, stroke, lw);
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

  // Тёплое светящееся ромбическое окно в деревянной раме
  function drawLitWindow(ctx, P, face, x, y, z0, hw, hh) {
    const pt = (u, z) => face === 'y' ? [x + u, y, z] : [x, y + u, z];
    const fw = hw + 0.032, fz0 = z0 - 0.9, fz1 = z0 + hh + 0.9;
    // наружная рама
    drawPoly3(ctx, P, [pt(-fw, fz0), pt(fw, fz0), pt(fw, fz1), pt(-fw, fz1)], '#5c3416', INK, 0.85);
    // светящееся стекло
    const c = P.apply(null, pt(0, z0 + hh * 0.5));
    const gr = ctx.createRadialGradient(c[0], c[1], 1, c[0], c[1], Math.max(6, hh * 0.95));
    gr.addColorStop(0, '#fff2a6');
    gr.addColorStop(0.55, '#f4b53c');
    gr.addColorStop(1, '#c96f1e');
    drawPoly3(ctx, P, [pt(-hw, z0), pt(hw, z0), pt(hw, z0 + hh), pt(-hw, z0 + hh)], gr, INK, 0.65);
    // переплёт крест-накрест (витражная решётка)
    for (let k = -0.6; k <= 0.61; k += 0.6) {
      drawLine3(ctx, P, pt(hw * k, z0), pt(hw * k, z0 + hh), 'rgba(72,38,14,0.68)', 0.65);
    }
    drawLine3(ctx, P, pt(-hw, z0 + hh * 0.5), pt(hw, z0 + hh * 0.5), 'rgba(72,38,14,0.72)', 0.7);
    drawLine3(ctx, P, pt(-hw, z0), pt(hw, z0 + hh), 'rgba(72,38,14,0.38)', 0.45);
    drawLine3(ctx, P, pt(hw, z0), pt(-hw, z0 + hh), 'rgba(72,38,14,0.38)', 0.45);
    // подоконник
    const sillOff = face === 'y' ? [0, 0.035] : [0.035, 0];
    drawPoly3(ctx, P, [
      pt(-fw - 0.015, fz0 - 0.2),
      pt(fw + 0.015, fz0 - 0.2),
      [pt(fw + 0.015, fz0 - 0.2)[0] + sillOff[0], pt(fw + 0.015, fz0 - 0.2)[1] + sillOff[1], fz0 - 0.2],
      [pt(-fw - 0.015, fz0 - 0.2)[0] + sillOff[0], pt(-fw - 0.015, fz0 - 0.2)[1] + sillOff[1], fz0 - 0.2]
    ], '#8c5628', INK, 0.7);
  }

  // Геральдический щит на стене
  function drawWallShield(ctx, P, x, y, z, colA, colB, size) {
    const c = P(x, y, z);
    const s = size || 5.2;
    ctx.save();
    ctx.translate(c[0], c[1]);
    ctx.beginPath();
    ctx.moveTo(-s * 0.75, -s * 0.85);
    ctx.lineTo(s * 0.75, -s * 0.85);
    ctx.lineTo(s * 0.75, s * 0.1);
    ctx.quadraticCurveTo(s * 0.65, s * 0.8, 0, s * 1.05);
    ctx.quadraticCurveTo(-s * 0.65, s * 0.8, -s * 0.75, s * 0.1);
    ctx.closePath();
    ctx.fillStyle = colA;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = colB;
    ctx.fillRect(0, -s, s, s);
    ctx.fillRect(-s, 0, s, s * 1.2);
    ctx.restore();
    ctx.strokeStyle = '#9ea6ae';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.restore();
  }

  // Дубовая бочка
  function drawBarrel(ctx, P, x, y, z, sc) {
    const s = sc || 1;
    const c = P(x, y, z);
    ctx.save();
    ctx.translate(c[0], c[1]);
    ctx.fillStyle = 'rgba(20,12,4,0.24)';
    ctx.beginPath(); ctx.ellipse(0.6 * s, 0.6 * s, 4.4 * s, 2.0 * s, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#824e24'; ctx.strokeStyle = INK; ctx.lineWidth = 0.75 * s;
    ctx.beginPath();
    ctx.moveTo(-3.2 * s, -7.2 * s);
    ctx.quadraticCurveTo(-4.4 * s, -3.6 * s, -3.1 * s, 0);
    ctx.quadraticCurveTo(0, 1.4 * s, 3.1 * s, 0);
    ctx.quadraticCurveTo(4.4 * s, -3.6 * s, 3.2 * s, -7.2 * s);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // блик
    ctx.fillStyle = 'rgba(220,165,95,0.28)';
    ctx.fillRect(-1.8 * s, -6.5 * s, 1.3 * s, 6.2 * s);
    // железные обручи
    ctx.strokeStyle = '#3d444c'; ctx.lineWidth = 1.0 * s;
    ctx.beginPath();
    ctx.moveTo(-3.6 * s, -5.2 * s); ctx.quadraticCurveTo(0, -4.1 * s, 3.6 * s, -5.2 * s);
    ctx.moveTo(-3.5 * s, -2.0 * s); ctx.quadraticCurveTo(0, -0.9 * s, 3.5 * s, -2.0 * s);
    ctx.stroke();
    // верхняя крышка
    ctx.fillStyle = '#a86e38'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7 * s;
    ctx.beginPath(); ctx.ellipse(0, -7.2 * s, 3.2 * s, 1.4 * s, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // Деревянный ящик с диагональной планкой
  function drawCrate(ctx, P, x, y, w, h) {
    const hw = w / 2;
    drawPoly3(ctx, P, [[x - hw, y + hw, 0], [x + hw, y + hw, 0], [x + hw, y + hw, h], [x - hw, y + hw, h]], '#a86d35', INK, 0.75);
    drawPoly3(ctx, P, [[x + hw, y - hw, 0], [x + hw, y + hw, 0], [x + hw, y + hw, h], [x + hw, y - hw, h]], '#855124', INK, 0.75);
    drawPoly3(ctx, P, [[x - hw, y - hw, h], [x + hw, y - hw, h], [x + hw, y + hw, h], [x - hw, y + hw, h]], '#c78a4a', INK, 0.75);
    drawLine3(ctx, P, [x - hw + 0.015, y + hw + 0.004, 0.7], [x + hw - 0.015, y + hw + 0.004, h - 0.7], '#6d3f1a', 1.2);
    drawLine3(ctx, P, [x + hw + 0.004, y - hw + 0.015, 0.7], [x + hw + 0.004, y + hw - 0.015, h - 0.7], '#593214', 1.1);
  }

  // Деревянная скамейка
  function drawBench(ctx, P, x, y, axis) {
    const lx = axis === 'x' ? 0.16 : 0.06;
    const ly = axis === 'y' ? 0.16 : 0.06;
    const z = 3.2;
    // тень
    drawPoly3(ctx, P, [[x - lx, y - ly, 0], [x + lx, y - ly, 0], [x + lx, y + ly, 0], [x - lx, y + ly, 0]], 'rgba(20,12,4,0.24)');
    // ножки
    const legs = axis === 'y'
      ? [[x, y - ly * 0.7], [x, y + ly * 0.7]]
      : [[x - lx * 0.7, y], [x + lx * 0.7, y]];
    for (const lg of legs) {
      drawLine3(ctx, P, [lg[0], lg[1], 0], [lg[0], lg[1], z], INK, 2.5);
      drawLine3(ctx, P, [lg[0], lg[1], 0], [lg[0], lg[1], z], '#6f401d', 1.4);
    }
    // сиденье
    drawPoly3(ctx, P, [[x - lx, y - ly, z], [x + lx, y - ly, z], [x + lx, y + ly, z], [x - lx, y + ly, z]], '#ba7a3c', INK, 0.75);
    drawPoly3(ctx, P, [[x - lx, y + ly, z - 1.1], [x + lx, y + ly, z - 1.1], [x + lx, y + ly, z], [x - lx, y + ly, z]], '#854e20', INK, 0.7);
    drawPoly3(ctx, P, [[x + lx, y - ly, z - 1.1], [x + lx, y + ly, z - 1.1], [x + lx, y + ly, z], [x + lx, y - ly, z]], '#6d3e18', INK, 0.7);
  }

  // Слуховое окно на крыше (дормер) с тёплым светом и двухскатным козырьком
  function drawDormer(ctx, P, x, y, z, face) {
    const w = 0.14, d = 0.16, h = 5.4, rh = 3.8;
    if (face === 'x') {
      // боковина +y и фасад +x
      drawPoly3(ctx, P, [[x - d, y + w / 2, z - 1.5], [x, y + w / 2, z], [x, y + w / 2, z + h], [x - d, y + w / 2, z + h]], '#7c4c24', INK, 0.75);
      drawPoly3(ctx, P, [[x, y - w / 2, z], [x, y + w / 2, z], [x, y + w / 2, z + h], [x, y, z + h + rh], [x, y - w / 2, z + h]], '#a06733', INK, 0.78);
      drawLitWindow(ctx, P, 'x', x + 0.006, y, z + 0.7, w * 0.34, h * 0.76);
      // двухскатный козырёк
      drawPoly3(ctx, P, [[x - d - 0.02, y, z + h + rh], [x + 0.04, y, z + h + rh], [x + 0.04, y + w / 2 + 0.04, z + h - 0.5], [x - d - 0.02, y + w / 2 + 0.04, z + h - 0.5]], '#8d2a3a', INK, 0.78);
      drawPoly3(ctx, P, [[x - d - 0.02, y, z + h + rh], [x + 0.04, y, z + h + rh], [x + 0.04, y - w / 2 - 0.04, z + h - 0.5], [x - d - 0.02, y - w / 2 - 0.04, z + h - 0.5]], '#3c5a7e', INK, 0.75);
      drawLine3(ctx, P, [x - d - 0.02, y, z + h + rh + 0.4], [x + 0.05, y, z + h + rh + 0.4], '#c98540', 1.7);
    } else {
      // фасад +y
      drawPoly3(ctx, P, [[x + w / 2, y - d, z - 1.5], [x + w / 2, y, z], [x + w / 2, y, z + h], [x + w / 2, y - d, z + h]], '#6e421e', INK, 0.75);
      drawPoly3(ctx, P, [[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y, z + h], [x, y, z + h + rh], [x - w / 2, y, z + h]], '#b3763b', INK, 0.78);
      drawLitWindow(ctx, P, 'y', x, y + 0.006, z + 0.7, w * 0.34, h * 0.76);
      drawPoly3(ctx, P, [[x, y - d - 0.02, z + h + rh], [x, y + 0.04, z + h + rh], [x + w / 2 + 0.04, y + 0.04, z + h - 0.5], [x + w / 2 + 0.04, y - d - 0.02, z + h - 0.5]], '#3c5a7e', INK, 0.78);
      drawPoly3(ctx, P, [[x, y - d - 0.02, z + h + rh], [x, y + 0.04, z + h + rh], [x - w / 2 - 0.04, y + 0.04, z + h - 0.5], [x - w / 2 - 0.04, y - d - 0.02, z + h - 0.5]], '#8d2a3a', INK, 0.75);
      drawLine3(ctx, P, [x, y - d - 0.02, z + h + rh + 0.4], [x, y + 0.05, z + h + rh + 0.4], '#c98540', 1.7);
    }
  }

  // Кирпичная труба с лёгким живописным изгибом
  function drawChimney(ctx, P, ch) {
    const cw = 0.11, cd = 0.11;
    const z0 = ch.baseZ - 2.0;
    const zMid = ch.baseZ + 4.0;
    const zTop = ch.topZ;
    const bx = ch.x, by = ch.y;
    const tx = ch.x + ch.tiltX, ty = ch.y + ch.tiltY;

    drawPoly3(ctx, P, [[bx + cw / 2, by - cd / 2, z0], [bx + cw / 2, by + cd / 2, z0], [tx + cw / 2, ty + cd / 2, zMid], [tx + cw / 2, ty - cd / 2, zMid]], '#a33c22', INK, 0.8);
    drawPoly3(ctx, P, [[bx - cw / 2, by + cd / 2, z0], [bx + cw / 2, by + cd / 2, z0], [tx + cw / 2, ty + cd / 2, zMid], [tx - cw / 2, ty + cd / 2, zMid]], '#c85432', INK, 0.8);
    drawPoly3(ctx, P, [[tx + cw / 2, ty - cd / 2, zMid], [tx + cw / 2, ty + cd / 2, zMid], [tx + cw / 2, ty + cd / 2, zTop - 1.8], [tx + cw / 2, ty - cd / 2, zTop - 1.8]], '#ae4226', INK, 0.8);
    drawPoly3(ctx, P, [[tx - cw / 2, ty + cd / 2, zMid], [tx + cw / 2, ty + cd / 2, zMid], [tx + cw / 2, ty + cd / 2, zTop - 1.8], [tx - cw / 2, ty + cd / 2, zTop - 1.8]], '#d66038', INK, 0.8);
    for (let zz = z0 + 2.2; zz < zTop - 2.0; zz += 2.2) {
      const k = zz < zMid ? (zz - z0) / (zMid - z0) : 1;
      const xx = bx + (tx - bx) * k, yy = by + (ty - by) * k;
      drawLine3(ctx, P, [xx - cw / 2, yy + cd / 2, zz], [xx + cw / 2, yy + cd / 2, zz], 'rgba(42,16,8,0.52)', 0.5);
      drawLine3(ctx, P, [xx + cw / 2, yy - cd / 2, zz], [xx + cw / 2, yy + cd / 2, zz], 'rgba(42,16,8,0.52)', 0.5);
    }
    const lw = cw * 0.68, ld = cd * 0.68;
    drawPoly3(ctx, P, [[tx + lw, ty - ld, zTop - 1.8], [tx + lw, ty + ld, zTop - 1.8], [tx + lw, ty + ld, zTop], [tx + lw, ty - ld, zTop]], '#94351c', INK, 0.78);
    drawPoly3(ctx, P, [[tx - lw, ty + ld, zTop - 1.8], [tx + lw, ty + ld, zTop - 1.8], [tx + lw, ty + ld, zTop], [tx - lw, ty + ld, zTop]], '#db6c3e', INK, 0.78);
    drawPoly3(ctx, P, [[tx - lw, ty - ld, zTop], [tx + lw, ty - ld, zTop], [tx + lw, ty + ld, zTop], [tx - lw, ty + ld, zTop]], '#d26234', INK, 0.78);
    drawPoly3(ctx, P, [[tx - lw * 0.52, ty - ld * 0.52, zTop + 0.15], [tx + lw * 0.52, ty - ld * 0.52, zTop + 0.15], [tx + lw * 0.52, ty + ld * 0.52, zTop + 0.15], [tx - lw * 0.52, ty + ld * 0.52, zTop + 0.15]], '#261810');
  }

  // Вьющийся зелёный плющ на стене
  function drawIvyCluster(ctx, P, pts) {
    for (let i = 0; i < pts.length; i++) {
      const c = P(pts[i][0], pts[i][1], pts[i][2]);
      const r = pts[i][3] || 2.1;
      ctx.fillStyle = i % 3 === 0 ? '#5c9338' : i % 3 === 1 ? '#417026' : '#73aa44';
      ctx.strokeStyle = '#203812';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.arc(c[0], c[1], r, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Черепичная крыша с чередованием бордово-красных и сине-сланцевых полос/плиток (как на иллюстрации!)
  function drawCheckeredRoofSlope(ctx, P, ridgeFn, eaveFn, rows, cols, seed, rnd, hash) {
    const rr = rnd(hash(seed));
    const reds = ['#962b3d', '#842334', '#ab3547', '#731e2c'];
    const blues = ['#416288', '#335072', '#52759c', '#2b4361'];
    for (let r = rows - 1; r >= 0; r--) {
      const k0 = r / rows;
      const k1 = (r + 1.06) / rows;
      const stagger = (r % 2) * 0.45;
      for (let c = -1; c <= cols; c++) {
        const c0 = Math.max(0, (c + stagger) / cols);
        const c1 = Math.min(1, (c + 1 + stagger) / cols);
        if (c1 - c0 < 0.02) continue;
        const interp = (ku, kr) => {
          const rp = ridgeFn(ku), ep = eaveFn(ku);
          return [rp[0] + (ep[0] - rp[0]) * kr, rp[1] + (ep[1] - rp[1]) * kr, rp[2] + (ep[2] - rp[2]) * kr];
        };
        // чередование столбцов: 2 красных, 1 синий (создаёт узнаваемый ритм иллюстрации!)
        const isBlue = ((c + 12) % 3 === 1) || (rr() < 0.12 && ((c + r) % 2 === 0));
        const pal = isBlue ? blues : reds;
        const col = pal[Math.floor(rr() * pal.length)];
        drawPoly3(ctx, P, [
          interp(c0, k0),
          interp(c1, k0),
          interp(c1, Math.min(1.03, k1)),
          interp(c0, Math.min(1.03, k1))
        ], col, INK, 0.7);
        if (rr() > 0.35) {
          drawLine3(ctx, P, interp(c0 + 0.01, k0 + 0.015), interp(c1 - 0.01, k0 + 0.015), isBlue ? 'rgba(180,215,250,0.28)' : 'rgba(255,190,190,0.22)', 0.55);
        }
      }
    }
  }

  // Большая геральдическая вывеска над входом (скрещённые мечи, шлем с плюмажем, золотой кубок, рыцарский шлем)
  function drawTavernSignboard(ctx, P, bx, by, sc, L) {
    const px = bx + (L.porch.x + 0.14) * sc;
    const py = by + L.porch.y * sc;
    const z0 = (L.porch.z + 1.2) * sc;
    const z1 = z0 + 11.5 * sc;
    const hw = 0.25 * sc;

    // толстая деревянная консоль под вывеской
    drawPoly3(ctx, P, [
      [px - 0.05 * sc, py + hw + 0.02 * sc, z0 - 1.5 * sc],
      [px + 0.02 * sc, py + hw + 0.02 * sc, z0 - 1.5 * sc],
      [px + 0.02 * sc, py + hw + 0.02 * sc, z0 + 0.4 * sc],
      [px - 0.05 * sc, py + hw + 0.02 * sc, z0 + 0.4 * sc]
    ], '#6b3e1b', INK, 0.8 * sc);

    // скрещённые мечи за щитом-вывеской
    const center = P(px + 0.02 * sc, py, (z0 + z1) * 0.52);
    const tl = P(px + 0.01 * sc, py + hw * 0.85, z1 + 3.2 * sc);
    const br = P(px + 0.01 * sc, py - hw * 0.55, z0 - 0.5 * sc);
    const tr = P(px + 0.01 * sc, py - hw * 0.85, z1 + 3.2 * sc);
    const bl = P(px + 0.01 * sc, py + hw * 0.55, z0 - 0.5 * sc);
    const drawSwordStick = (a, b) => {
      ctx.strokeStyle = INK; ctx.lineWidth = 3.1 * sc; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      ctx.strokeStyle = '#d5dfe8'; ctx.lineWidth = 1.6 * sc;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      // рукоять и перекрестие у верхнего конца
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len, uy = dy / len;
      const gx = a[0] + ux * 3.8 * sc, gy = a[1] + uy * 3.8 * sc;
      ctx.strokeStyle = '#b93622'; ctx.lineWidth = 1.8 * sc;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(gx, gy); ctx.stroke();
      ctx.strokeStyle = '#e3b344'; ctx.lineWidth = 1.6 * sc;
      ctx.beginPath(); ctx.moveTo(gx - uy * 3.0 * sc, gy + ux * 3.0 * sc); ctx.lineTo(gx + uy * 3.0 * sc, gy - ux * 3.0 * sc); ctx.stroke();
    };
    drawSwordStick(tl, br);
    drawSwordStick(tr, bl);

    // металлическая фигурная рама вывески
    const p0 = P(px + 0.02 * sc, py - hw, z0);
    const p1 = P(px + 0.02 * sc, py + hw, z0);
    const p2 = P(px + 0.02 * sc, py + hw, z1);
    const pMid = P(px + 0.02 * sc, py, z1 + 3.2 * sc);
    const p3 = P(px + 0.02 * sc, py - hw, z1);

    ctx.fillStyle = '#adb7c0'; ctx.strokeStyle = INK; ctx.lineWidth = 1.0 * sc;
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.lineTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.quadraticCurveTo(pMid[0], pMid[1], p3[0], p3[1]);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // тёплое янтарно-оранжевое поле внутри вывески
    const q0 = P(px + 0.025 * sc, py - hw * 0.86, z0 + 1.1 * sc);
    const q1 = P(px + 0.025 * sc, py + hw * 0.86, z0 + 1.1 * sc);
    const q2 = P(px + 0.025 * sc, py + hw * 0.86, z1 - 1.0 * sc);
    const qMid = P(px + 0.025 * sc, py, z1 + 1.5 * sc);
    const q3 = P(px + 0.025 * sc, py - hw * 0.86, z1 - 1.0 * sc);
    const sg = ctx.createLinearGradient(q1[0], q2[1], q0[0], q0[1]);
    sg.addColorStop(0, '#e58a2c');
    sg.addColorStop(0.55, '#c96b24');
    sg.addColorStop(1, '#9c4b1a');
    ctx.fillStyle = sg; ctx.strokeStyle = '#5c3012'; ctx.lineWidth = 0.7 * sc;
    ctx.beginPath();
    ctx.moveTo(q0[0], q0[1]);
    ctx.lineTo(q1[0], q1[1]);
    ctx.lineTo(q2[0], q2[1]);
    ctx.quadraticCurveTo(qMid[0], qMid[1], q3[0], q3[1]);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // левый символ: золотой кубок
    const cup = P(px + 0.03 * sc, py + hw * 0.44, (z0 + z1) * 0.48);
    ctx.fillStyle = '#f5c23b'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65 * sc;
    ctx.beginPath();
    ctx.moveTo(cup[0] - 2.3 * sc, cup[1] - 2.4 * sc);
    ctx.lineTo(cup[0] + 2.3 * sc, cup[1] - 2.4 * sc);
    ctx.quadraticCurveTo(cup[0] + 1.6 * sc, cup[1] + 0.8 * sc, cup[0], cup[1] + 1.2 * sc);
    ctx.quadraticCurveTo(cup[0] - 1.6 * sc, cup[1] + 0.8 * sc, cup[0] - 2.3 * sc, cup[1] - 2.4 * sc);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillRect(cup[0] - 0.6 * sc, cup[1] + 1.0 * sc, 1.2 * sc, 2.0 * sc);
    ctx.fillRect(cup[0] - 1.8 * sc, cup[1] + 2.6 * sc, 3.6 * sc, 0.9 * sc);

    // правый символ: рыцарский шлем в профиль
    const h2 = P(px + 0.03 * sc, py - hw * 0.46, (z0 + z1) * 0.50);
    ctx.fillStyle = '#c5cfd8'; ctx.strokeStyle = INK; ctx.lineWidth = 0.6 * sc;
    ctx.beginPath(); ctx.arc(h2[0], h2[1] - 0.5 * sc, 2.3 * sc, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#cf3b26';
    ctx.beginPath(); ctx.arc(h2[0] - 0.6 * sc, h2[1] - 2.4 * sc, 1.2 * sc, Math.PI, 0); ctx.fill();

    // центральный символ: большой рыцарский шлем с красным гребнем поверх скрещённых клинков
    ctx.fillStyle = '#d4dce3'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8 * sc;
    ctx.beginPath();
    ctx.moveTo(center[0] - 3.0 * sc, center[1] - 2.0 * sc);
    ctx.quadraticCurveTo(center[0], center[1] - 5.2 * sc, center[0] + 3.0 * sc, center[1] - 2.0 * sc);
    ctx.lineTo(center[0] + 2.6 * sc, center[1] + 2.2 * sc);
    ctx.lineTo(center[0], center[1] + 3.4 * sc);
    ctx.lineTo(center[0] - 2.6 * sc, center[1] + 2.2 * sc);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // прорезь забрала
    ctx.strokeStyle = '#24140b'; ctx.lineWidth = 0.9 * sc;
    ctx.beginPath();
    ctx.moveTo(center[0] - 1.8 * sc, center[1] - 0.4 * sc);
    ctx.lineTo(center[0] + 1.8 * sc, center[1] - 0.4 * sc);
    ctx.moveTo(center[0], center[1] - 0.4 * sc);
    ctx.lineTo(center[0], center[1] + 2.2 * sc);
    ctx.stroke();
    // красный султан/плюмаж
    ctx.fillStyle = '#d63924'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65 * sc;
    ctx.beginPath();
    ctx.moveTo(center[0] - 0.8 * sc, center[1] - 4.0 * sc);
    ctx.quadraticCurveTo(center[0] - 3.6 * sc, center[1] - 6.8 * sc, center[0] - 2.2 * sc, center[1] - 2.2 * sc);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  /* ======================== статичная архитектура таверны ======================== */
  function buildTavern(t, m, helpers) {
    const P = helpers.P;
    const custom = helpers.custom;
    const rnd = helpers.rnd;
    const hash = helpers.hash;
    const L = getTavernLayout(t);
    const M = L.main;
    const W = L.wing;
    const mx0 = M.cx - M.w / 2, mx1 = M.cx + M.w / 2;
    const my0 = M.cy - M.d / 2, my1 = M.cy + M.d / 2;
    const p = [];

    // 1. Органичная дворовая площадка таверны + тени
    p.push({
      d: -99, z: -2, draw: function (ctx) {
        const c = P(0.08, 0.06, 0);
        const g = ctx.createRadialGradient(c[0], c[1], 14, c[0], c[1], 80);
        g.addColorStop(0, 'rgba(154,132,92,0.82)');
        g.addColorStop(0.62, 'rgba(136,120,82,0.52)');
        g.addColorStop(1, 'rgba(124,148,76,0)');
        ctx.save();
        ctx.translate(c[0], c[1]);
        ctx.scale(1.16, 0.56);
        ctx.translate(-c[0], -c[1]);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(c[0], c[1], 80, 0, TAU); ctx.fill();
        ctx.restore();

        // падающая тень под зданием
        drawPoly3(ctx, P, [[mx0 - 0.25, my0 + 0.06, 0], [W.x1 + 0.22, W.y0 + 0.06, 0], [W.x1 + 0.24, my1 + 0.26, 0], [mx0 - 0.14, my1 + 0.28, 0]], 'rgba(20,14,6,0.22)');
      }
    });

    // 2. Маленькая пристройка слева-сзади (-x) с синим шиферным козырьком, светящимся окном и 2 бочками
    p.push(custom(mx0 - 0.22, M.cy + 0.26, 0, function (ctx) {
      const sx0 = mx0 - 0.34, sx1 = mx0 + 0.02;
      const sy0 = M.cy - 0.06, sy1 = my1 - 0.06;
      const sh = 10.0;
      drawPoly3(ctx, P, [[sx0, sy1, 0], [sx1, sy1, 0], [sx1, sy1, sh], [sx0, sy1, sh]], '#b9a684', INK, 0.85);
      // каменный цоколь
      drawPoly3(ctx, P, [[sx0, sy1 + 0.004, 0], [sx1, sy1 + 0.004, 0], [sx1, sy1 + 0.004, 3.0], [sx0, sy1 + 0.004, 3.0]], '#747c84', INK, 0.7);
      // фахверк стойки
      drawLine3(ctx, P, [sx0 + 0.02, sy1 + 0.005, 0], [sx0 + 0.02, sy1 + 0.005, sh], '#5c3618', 2.0);
      drawLitWindow(ctx, P, 'y', (sx0 + sx1) * 0.5, sy1 + 0.01, 3.8, 0.075, 4.8);
      // синяя козырьковая крыша пристройки
      const zE = sh - 0.8, zW = sh + 5.8;
      drawPoly3(ctx, P, [[sx0 - 0.06, sy0, zE], [sx1, sy0, zW], [sx1, sy1 + 0.08, zW], [sx0 - 0.06, sy1 + 0.08, zE]], '#3f6387', INK, 0.85);
      for (let i = 1; i <= 4; i++) {
        const k = i / 5;
        const yy = sy0 + (sy1 + 0.08 - sy0) * k;
        drawLine3(ctx, P, [sx1, yy, zW], [sx0 - 0.06, yy, zE], 'rgba(20,30,45,0.55)', 0.7);
      }
      drawPoly3(ctx, P, [[sx0 - 0.06, sy1 + 0.08, zE], [sx1, sy1 + 0.08, zW], [sx1, sy1 + 0.08, zW - 1.5], [sx0 - 0.06, sy1 + 0.08, zE - 1.5]], '#6e421e', INK, 0.75);
      // две бочки слева от пристройки
      drawBarrel(ctx, P, sx0 - 0.14, sy1 + 0.02, 0, 0.88);
      drawBarrel(ctx, P, sx0 - 0.02, sy1 + 0.16, 0, 0.82);
    }));

    // 3. Основной двухэтажный фахверковый корпус (+y и +x стены, каменный 1 этаж с рустами, фронтон, плющ)
    p.push({
      d: M.cx + M.cy, z: 1, draw: function (ctx) {
        const h1 = M.wallH1, wt = M.wallTop, pk = M.peakZ;

        // -- 1 этаж: каменная штукатурка с рустами на углах --
        drawPoly3(ctx, P, [[mx0, my1, 0], [mx1, my1, 0], [mx1, my1, h1], [mx0, my1, h1]], '#989a9b', INK, 0.95);
        drawPoly3(ctx, P, [[mx1, my0, 0], [mx1, my1, 0], [mx1, my1, h1], [mx1, my0, h1]], '#848789', INK, 0.95);
        // каменный цоколь внизу
        drawPoly3(ctx, P, [[mx0, my1 + 0.004, 0], [mx1, my1 + 0.004, 0], [mx1, my1 + 0.004, 3.0], [mx0, my1 + 0.004, 3.0]], '#6c7278', INK, 0.75);
        drawPoly3(ctx, P, [[mx1 + 0.004, my0, 0], [mx1 + 0.004, my1, 0], [mx1 + 0.004, my1, 3.0], [mx1 + 0.004, my0, 3.0]], '#5e646a', INK, 0.75);

        // крупные каменные угловые русты на углу (+x, +y) и (-x, +y)
        const qCount = 5;
        const qStep = h1 / qCount;
        for (let i = 0; i < qCount; i++) {
          const z0 = i * qStep, z1 = z0 + qStep;
          const qW = (i % 2 === 0) ? 0.11 : 0.075;
          const colA = i % 2 === 0 ? '#7f878f' : '#6c747c';
          const colB = i % 2 === 0 ? '#6a727a' : '#5b636b';
          // передний угол (+x, +y)
          drawPoly3(ctx, P, [[mx1 - qW, my1 + 0.006, z0], [mx1 + 0.006, my1 + 0.006, z0], [mx1 + 0.006, my1 + 0.006, z1], [mx1 - qW, my1 + 0.006, z1]], colA, INK, 0.72);
          drawPoly3(ctx, P, [[mx1 + 0.006, my1 - qW, z0], [mx1 + 0.006, my1 + 0.006, z0], [mx1 + 0.006, my1 + 0.006, z1], [mx1 + 0.006, my1 - qW, z1]], colB, INK, 0.72);
          // левый угол (-x, +y)
          drawPoly3(ctx, P, [[mx0, my1 + 0.006, z0], [mx0 + qW, my1 + 0.006, z0], [mx0 + qW, my1 + 0.006, z1], [mx0, my1 + 0.006, z1]], colA, INK, 0.7);
        }

        // -- Межэтажная массивная деревянная балка с консолями --
        drawPoly3(ctx, P, [[mx0 - 0.03, my1 + 0.015, h1 - 0.6], [mx1 + 0.03, my1 + 0.015, h1 - 0.6], [mx1 + 0.03, my1 + 0.015, h1 + 1.8], [mx0 - 0.03, my1 + 0.015, h1 + 1.8]], '#8b5426', INK, 0.85);
        drawPoly3(ctx, P, [[mx1 + 0.015, my0, h1 - 0.6], [mx1 + 0.015, my1 + 0.03, h1 - 0.6], [mx1 + 0.015, my1 + 0.03, h1 + 1.8], [mx1 + 0.015, my0, h1 + 1.8]], '#73441e', INK, 0.85);

        // -- 2 этаж: тёплая кремовая штукатурка + фахверковый брус + высокий треугольный фронтон (+y) --
        drawPoly3(ctx, P, [[mx0, my1, h1 + 1.4], [mx1, my1, h1 + 1.4], [mx1, my1, wt], [M.cx, my1, pk], [mx0, my1, wt]], '#dec89b', INK, 0.95);
        drawPoly3(ctx, P, [[mx1, my0, h1 + 1.4], [mx1, my1, h1 + 1.4], [mx1, my1, wt], [mx1, my0, wt]], '#c7b084', INK, 0.95);

        // фахверковые балки на фасаде +y
        const bCol = '#75441e';
        drawLine3(ctx, P, [mx0 + 0.02, my1 + 0.008, h1 + 1.4], [mx0 + 0.02, my1 + 0.008, wt], bCol, 2.4);
        drawLine3(ctx, P, [mx1 - 0.02, my1 + 0.008, h1 + 1.4], [mx1 - 0.02, my1 + 0.008, wt], bCol, 2.4);
        drawLine3(ctx, P, [M.cx, my1 + 0.008, h1 + 1.4], [M.cx, my1 + 0.008, pk], bCol, 2.2);
        drawLine3(ctx, P, [mx0, my1 + 0.008, wt], [mx1, my1 + 0.008, wt], bCol, 2.4);
        // диагональные раскосы фронтона
        drawLine3(ctx, P, [M.cx, my1 + 0.008, wt], [mx0 + 0.22, my1 + 0.008, wt + M.roofH * 0.52], bCol, 1.8);
        drawLine3(ctx, P, [M.cx, my1 + 0.008, wt], [mx1 - 0.22, my1 + 0.008, wt + M.roofH * 0.52], bCol, 1.8);
        // фахверк на +x стене
        drawLine3(ctx, P, [mx1 + 0.008, my1 - 0.02, h1 + 1.4], [mx1 + 0.008, my1 - 0.02, wt], '#613716', 2.4);
        drawLine3(ctx, P, [mx1 + 0.008, my1 - 0.34, h1 + 1.4], [mx1 + 0.008, my1 - 0.34, wt], '#613716', 2.0);
        drawLine3(ctx, P, [mx1 + 0.008, my1 - 0.02, h1 + 1.4], [mx1 + 0.008, my1 - 0.34, wt - 1], '#613716', 1.6);

        // -- Светящиеся окна 1-го и 2-го этажа --
        drawLitWindow(ctx, P, 'y', M.cx - 0.20, my1 + 0.012, 4.0, 0.11, 6.8);
        drawLitWindow(ctx, P, 'y', M.cx + 0.17, my1 + 0.012, 4.0, 0.11, 6.8);
        drawLitWindow(ctx, P, 'y', M.cx - 0.21, my1 + 0.012, h1 + 3.2, 0.085, 5.2);
        drawLitWindow(ctx, P, 'y', M.cx + 0.21, my1 + 0.012, h1 + 3.2, 0.085, 5.2);
        // светящееся окно на +x стене (левее входа)
        drawLitWindow(ctx, P, 'x', mx1 + 0.012, my1 - 0.18, 4.2, 0.095, 6.5);

        // -- Щит (сине-золотой) на 2 этаже фасада +y и щит + охотничий рог на +x --
        drawWallShield(ctx, P, M.cx, my1 + 0.022, h1 + 7.2, '#3d699e', '#e8b944', 5.2);
        drawWallShield(ctx, P, mx1 + 0.022, my1 - 0.16, h1 + 6.6, '#b83226', '#456a96', 4.0);
        // изогнутый рог на стене +x рядом с вывеской
        const hrn = P(mx1 + 0.03, my1 - 0.16, h1 + 4.4);
        ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(hrn[0], hrn[1]); ctx.quadraticCurveTo(hrn[0] + 4, hrn[1] + 2.5, hrn[0] + 7, hrn[1] - 1.5); ctx.stroke();
        ctx.strokeStyle = '#d6b482'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(hrn[0], hrn[1]); ctx.quadraticCurveTo(hrn[0] + 4, hrn[1] + 2.5, hrn[0] + 7, hrn[1] - 1.5); ctx.stroke();

        // -- Вьющийся зелёный плющ на углах и под окнами --
        drawIvyCluster(ctx, P, [
          [mx0 + 0.06, my1 + 0.02, h1 + 5.0, 2.2],
          [mx0 + 0.09, my1 + 0.02, h1 + 2.2, 2.6],
          [mx0 + 0.04, my1 + 0.02, h1 - 0.5, 2.3],
          [mx0 + 0.07, my1 + 0.02, h1 - 3.2, 2.0],
          [mx1 - 0.10, my1 + 0.02, h1 + 1.8, 2.2],
          [mx1 - 0.02, my1 + 0.02, h1 + 0.6, 2.0],
          [mx1 + 0.02, my1 - 0.06, h1 + 3.8, 2.4],
          [mx1 + 0.02, my1 - 0.10, h1 + 1.2, 2.2]
        ]);
      }
    });

    // 4. Правое Г-образное крыло (+x, -y): крытая деревянная веранда внизу + фахверковый 2-й этаж + перила и стол
    p.push({
      d: W.cx + W.cy + 0.06, z: 1, draw: function (ctx) {
        const h1 = W.wallH1, wt = W.wallTop, pk = W.peakZ;

        // каменный фундамент-цоколь веранды
        drawPoly3(ctx, P, [[W.x0, W.y1, 0], [W.x1, W.y1, 0], [W.x1, W.y1, 2.4], [W.x0, W.y1, 2.4]], '#6f7780', INK, 0.8);
        drawPoly3(ctx, P, [[W.x1, W.y0, 0], [W.x1, W.y1, 0], [W.x1, W.y1, 2.4], [W.x1, W.y0, 2.4]], '#5e656e', INK, 0.8);
        // дощатый пол веранды
        drawPoly3(ctx, P, [[W.x0, W.y0, 2.4], [W.x1, W.y0, 2.4], [W.x1, W.y1, 2.4], [W.x0, W.y1, 2.4]], '#7c4d24', INK, 0.75);
        // тёмный уютный интерьер под верандой
        drawPoly3(ctx, P, [[W.x0 + 0.04, W.y0 + 0.04, 2.4], [W.x1 - 0.04, W.y0 + 0.04, 2.4], [W.x1 - 0.04, W.y0 + 0.04, h1], [W.x0 + 0.04, W.y0 + 0.04, h1]], '#3a2210', INK, 0.7);
        drawPoly3(ctx, P, [[W.x0 + 0.04, W.y0 + 0.04, 2.4], [W.x0 + 0.04, W.y1 - 0.04, 2.4], [W.x0 + 0.04, W.y1 - 0.04, h1], [W.x0 + 0.04, W.y0 + 0.04, h1]], '#4a2c16', INK, 0.7);
        // круглый стол внутри веранды
        const tbl = P(W.cx + 0.04, W.cy + 0.06, 6.2);
        ctx.fillStyle = '#9c6230'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.ellipse(tbl[0], tbl[1], 5.6, 2.8, 0, 0, TAU); ctx.fill(); ctx.stroke();

        // деревянные столбы веранды
        const posts = [[W.x1 - 0.03, W.y0 + 0.03], [W.x1 - 0.03, W.y1 - 0.03], [W.x0 + 0.14, W.y1 - 0.03]];
        for (const ps of posts) {
          drawLine3(ctx, P, [ps[0], ps[1], 2.4], [ps[0], ps[1], h1 + 0.6], INK, 3.6);
          drawLine3(ctx, P, [ps[0], ps[1], 2.4], [ps[0], ps[1], h1 + 0.6], '#875024', 2.2);
        }
        // деревянные перила веранды (+y и +x)
        drawLine3(ctx, P, [W.x0 + 0.05, W.y1 - 0.02, 6.8], [W.x1 - 0.02, W.y1 - 0.02, 6.8], INK, 2.4);
        drawLine3(ctx, P, [W.x0 + 0.05, W.y1 - 0.02, 6.8], [W.x1 - 0.02, W.y1 - 0.02, 6.8], '#9e622e', 1.3);
        drawLine3(ctx, P, [W.x1 - 0.02, W.y0 + 0.04, 6.8], [W.x1 - 0.02, W.y1 - 0.02, 6.8], INK, 2.4);
        drawLine3(ctx, P, [W.x1 - 0.02, W.y0 + 0.04, 6.8], [W.x1 - 0.02, W.y1 - 0.02, 6.8], '#8c5324', 1.3);
        for (let k = 1; k <= 4; k++) {
          const xx = W.x0 + 0.05 + ((W.x1 - W.x0 - 0.08) * k) / 5;
          drawLine3(ctx, P, [xx, W.y1 - 0.02, 2.5], [xx, W.y1 - 0.02, 6.6], '#6d3e19', 1.1);
        }

        // -- 2 этаж крыла (выступающий эркер/фронтон над верандой) --
        drawPoly3(ctx, P, [[W.x0, W.y1, h1], [W.x1, W.y1, h1], [W.x1, W.y1, wt], [W.x0, W.y1, wt]], '#c7a474', INK, 0.9);
        drawPoly3(ctx, P, [[W.x1, W.y0, h1], [W.x1, W.y1, h1], [W.x1, W.y1, wt], [W.x1, W.cy, pk], [W.x1, W.y0, wt]], '#b08b5a', INK, 0.9);
        // межэтажная балка крыла
        drawPoly3(ctx, P, [[W.x0, W.y1 + 0.01, h1 - 0.5], [W.x1 + 0.02, W.y1 + 0.01, h1 - 0.5], [W.x1 + 0.02, W.y1 + 0.01, h1 + 1.5], [W.x0, W.y1 + 0.01, h1 + 1.5]], '#804c22', INK, 0.8);
        drawPoly3(ctx, P, [[W.x1 + 0.01, W.y0 - 0.02, h1 - 0.5], [W.x1 + 0.01, W.y1 + 0.02, h1 - 0.5], [W.x1 + 0.01, W.y1 + 0.02, h1 + 1.5], [W.x1 + 0.01, W.y0 - 0.02, h1 + 1.5]], '#6e401c', INK, 0.8);
        // фахверк на крыле
        drawLine3(ctx, P, [W.x1 + 0.008, W.y0, wt], [W.x1 + 0.008, W.y1, wt], '#5e3618', 2.2);
        drawLine3(ctx, P, [W.x1 + 0.008, W.cy, h1 + 1.5], [W.x1 + 0.008, W.cy, pk], '#5e3618', 2.0);
        // светящееся окошко на +y стене крыла + рог
        drawLitWindow(ctx, P, 'y', W.cx + 0.02, W.y1 + 0.012, h1 + 2.2, 0.09, 4.8);
        // красно-белый щит на фронтоне крыла (+x)
        drawWallShield(ctx, P, W.x1 + 0.022, W.cy, wt + 4.0, '#c23a2c', '#e6dfd0', 4.6);
      }
    });

    // 5. Крыши обоих корпусов (узнаваемая бордово-красная и сине-сланцевая черепица!), коньки, дормеры, 2 трубы и башенка-бельведер
    p.push({
      d: M.cx + M.cy + 0.08, z: M.wallTop, draw: function (ctx) {
        const wt = M.wallTop, pk = M.peakZ;
        const ovX = 0.11, ovY = 0.09;
        const ry0 = my0 - ovY, ry1 = my1 + ovY;
        const eaveZ = wt - 2.4;
        const rxL = mx0 - ovX, rxR = mx1 + ovX;

        // лёгкий прогиб конька главного корпуса
        const sag = (k) => Math.sin(k * Math.PI) * -1.7;
        const ridgeM = (k) => [M.cx, ry0 + (ry1 - ry0) * k, pk + sag(k)];
        const eaveMR = (k) => [rxR, ry0 + (ry1 - ry0) * k, eaveZ + sag(k) * 0.45];
        const eaveML = (k) => [rxL, ry0 + (ry1 - ry0) * k, eaveZ + sag(k) * 0.45];

        // Задняя кирпичная труба слева (-x, -y) — рисуется до левого ската
        drawChimney(ctx, P, L.chimneys[0]);

        // Левый скат главного корпуса (-x)
        const leftM = [];
        for (let i = 0; i <= 6; i++) leftM.push(ridgeM(i / 6));
        for (let i = 6; i >= 0; i--) leftM.push(eaveML(i / 6));
        drawPoly3(ctx, P, leftM, '#6f1f2e', INK, 1.0);
        drawCheckeredRoofSlope(ctx, P, ridgeM, eaveML, 5, 7, 'tav-main-L-' + t, rnd, hash);
        // ветровая доска левого ската (+y)
        drawPoly3(ctx, P, [eaveML(1), ridgeM(1), [M.cx, ry1, pk - 2.2], [rxL, ry1, eaveZ - 2.2]], '#7c4820', INK, 0.85);

        // Правый широкий скат главного корпуса (+x)
        const rightM = [];
        for (let i = 0; i <= 6; i++) rightM.push(ridgeM(i / 6));
        for (let i = 6; i >= 0; i--) rightM.push(eaveMR(i / 6));
        drawPoly3(ctx, P, rightM, '#731e2c', INK, 1.05);
        drawCheckeredRoofSlope(ctx, P, ridgeM, eaveMR, 7, 10, 'tav-main-R-' + t, rnd, hash);
        // ветровая доска и карниз главного корпуса
        drawPoly3(ctx, P, [ridgeM(1), eaveMR(1), [rxR, ry1, eaveZ - 2.2], [M.cx, ry1, pk - 2.2]], '#6d3e1a', INK, 0.85);
        drawPoly3(ctx, P, [eaveMR(0), eaveMR(1), [rxR, ry1, eaveZ - 1.8], [rxR, ry0, eaveZ - 1.8]], '#5e3415', INK, 0.78);

        // Массивный изогнутый коньковый брус главного корпуса
        const bW = 0.042, bH = 2.9;
        const ryA = ry0 - 0.04, ryB = ry1 + 0.05;
        const rTopM = (k, dx, dz) => [M.cx + dx, ryA + (ryB - ryA) * k, pk + sag(k) + dz];
        const bSide = [], bTop = [];
        for (let i = 0; i <= 6; i++) bSide.push(rTopM(i / 6, bW, bH));
        for (let i = 6; i >= 0; i--) bSide.push(rTopM(i / 6, bW, -0.4));
        drawPoly3(ctx, P, bSide, '#9c6028', INK, 0.85);
        for (let i = 0; i <= 6; i++) bTop.push(rTopM(i / 6, -bW, bH));
        for (let i = 6; i >= 0; i--) bTop.push(rTopM(i / 6, bW, bH));
        drawPoly3(ctx, P, bTop, '#dfa150', INK, 0.85);
        drawPoly3(ctx, P, [rTopM(1, -bW, -0.4), rTopM(1, bW, -0.4), rTopM(1, bW, bH), rTopM(1, -bW, bH)], '#bf7e38', INK, 0.85);

        // Два светящихся слуховых окна (дормера) на правом скате главного корпуса
        drawDormer(ctx, P, M.cx + 0.30, M.cy - 0.14, wt + 4.2, 'x');
        drawDormer(ctx, P, M.cx + 0.30, M.cy + 0.28, wt + 4.2, 'x');

        // -- Вторая кирпичная труба справа-сзади (за крышей правого крыла) --
        drawChimney(ctx, P, L.chimneys[1]);

        // -- Крыша правого Г-образного крыла (конёк идёт вдоль оси x!) --
        const wx0 = W.x0 - 0.12, wx1 = W.x1 + 0.09;
        const wy0 = W.y0 - 0.09, wy1 = W.y1 + 0.09;
        const wEave = W.wallTop - 2.0;
        const ridgeW = (k) => [wx0 + (wx1 - wx0) * k, W.cy, W.peakZ];
        const eaveWF = (k) => [wx0 + (wx1 - wx0) * k, wy1, wEave];
        const eaveWB = (k) => [wx0 + (wx1 - wx0) * k, wy0, wEave];

        // задний скат крыла (-y)
        drawPoly3(ctx, P, [ridgeW(0), ridgeW(1), eaveWB(1), eaveWB(0)], '#334d6e', INK, 0.9);
        drawCheckeredRoofSlope(ctx, P, ridgeW, eaveWB, 5, 6, 'tav-wing-B-' + t, rnd, hash);
        // передний скат крыла (+y)
        drawPoly3(ctx, P, [ridgeW(0), ridgeW(1), eaveWF(1), eaveWF(0)], '#7d2434', INK, 0.95);
        drawCheckeredRoofSlope(ctx, P, ridgeW, eaveWF, 5, 6, 'tav-wing-F-' + t, rnd, hash);
        // ветровые доски правого крыла
        drawPoly3(ctx, P, [eaveWB(1), ridgeW(1), [wx1, W.cy, W.peakZ - 2.0], [wx1, wy0, wEave - 2.0]], '#6d3e1a', INK, 0.8);
        drawPoly3(ctx, P, [ridgeW(1), eaveWF(1), [wx1, wy1, wEave - 2.0], [wx1, W.cy, W.peakZ - 2.0]], '#7f4a20', INK, 0.8);
        // коньковый брус правого крыла
        drawPoly3(ctx, P, [[wx0, W.cy - 0.04, W.peakZ + 2.4], [wx1 + 0.04, W.cy - 0.04, W.peakZ + 2.4], [wx1 + 0.04, W.cy + 0.04, W.peakZ + 2.4], [wx0, W.cy + 0.04, W.peakZ + 2.4]], '#dfa150', INK, 0.8);
        drawPoly3(ctx, P, [[wx0, W.cy + 0.04, W.peakZ - 0.2], [wx1 + 0.04, W.cy + 0.04, W.peakZ - 0.2], [wx1 + 0.04, W.cy + 0.04, W.peakZ + 2.4], [wx0, W.cy + 0.04, W.peakZ + 2.4]], '#9c6028', INK, 0.8);

        // Третий дормер на переднем скате правого крыла
        drawDormer(ctx, P, W.cx - 0.02, W.y1 - 0.04, W.wallTop + 2.0, 'y');

        // -- Деревянная башенка-бельведер (купола) на стыке крыш --
        const cp = L.cupola;
        const cw = cp.w / 2, cd = cp.d / 2;
        const zB = cp.baseZ, zMid = cp.baseZ + 7.2, zR = cp.roofZ, zS = cp.spireZ;
        // нижняя дощатая тумба башенки
        drawPoly3(ctx, P, [[cp.x - cw, cp.y + cd, zB], [cp.x + cw, cp.y + cd, zB], [cp.x + cw, cp.y + cd, zMid], [cp.x - cw, cp.y + cd, zMid]], '#b57b3d', INK, 0.85);
        drawPoly3(ctx, P, [[cp.x + cw, cp.y - cd, zB], [cp.x + cw, cp.y + cd, zB], [cp.x + cw, cp.y + cd, zMid], [cp.x + cw, cp.y - cd, zMid]], '#945f2c', INK, 0.85);
        // доски
        for (let k = -1; k <= 1; k++) {
          drawLine3(ctx, P, [cp.x + k * cw * 0.48, cp.y + cd + 0.004, zB], [cp.x + k * cw * 0.48, cp.y + cd + 0.004, zMid], 'rgba(42,20,8,0.55)', 0.6);
          drawLine3(ctx, P, [cp.x + cw + 0.004, cp.y + k * cd * 0.48, zB], [cp.x + cw + 0.004, cp.y + k * cd * 0.48, zMid], 'rgba(42,20,8,0.55)', 0.6);
        }
        // тёмный открытый проём фонаря и 4 угловых столбика
        drawPoly3(ctx, P, [[cp.x - cw * 0.82, cp.y - cd * 0.82, zMid], [cp.x + cw * 0.82, cp.y - cd * 0.82, zMid], [cp.x + cw * 0.82, cp.y - cd * 0.82, zR], [cp.x - cw * 0.82, cp.y - cd * 0.82, zR]], '#321c0e');
        drawPoly3(ctx, P, [[cp.x - cw * 0.82, cp.y - cd * 0.82, zMid], [cp.x - cw * 0.82, cp.y + cd * 0.82, zMid], [cp.x - cw * 0.82, cp.y + cd * 0.82, zR], [cp.x - cw * 0.82, cp.y - cd * 0.82, zR]], '#452814');
        // опоры
        [[-cw, -cd], [cw, -cd], [cw, cd], [-cw, cd]].forEach((q) => {
          drawLine3(ctx, P, [cp.x + q[0], cp.y + q[1], zMid], [cp.x + q[0], cp.y + q[1], zR], INK, 2.5);
          drawLine3(ctx, P, [cp.x + q[0], cp.y + q[1], zMid], [cp.x + q[0], cp.y + q[1], zR], '#8f5928', 1.4);
        });
        // поясок
        drawPoly3(ctx, P, [[cp.x - cw - 0.025, cp.y + cd + 0.025, zMid - 0.4], [cp.x + cw + 0.025, cp.y + cd + 0.025, zMid - 0.4], [cp.x + cw + 0.025, cp.y + cd + 0.025, zMid + 1.2], [cp.x - cw - 0.025, cp.y + cd + 0.025, zMid + 1.2]], '#7d4a20', INK, 0.75);
        drawPoly3(ctx, P, [[cp.x + cw + 0.025, cp.y - cd - 0.025, zMid - 0.4], [cp.x + cw + 0.025, cp.y + cd + 0.025, zMid - 0.4], [cp.x + cw + 0.025, cp.y + cd + 0.025, zMid + 1.2], [cp.x + cw + 0.025, cp.y - cd - 0.025, zMid + 1.2]], '#693c18', INK, 0.75);

        // пирамидальный деревянный шатёр башенки с фактурой гонта
        const rw = cw + 0.06, rd = cd + 0.06;
        drawPoly3(ctx, P, [[cp.x - rw, cp.y + rd, zR], [cp.x + rw, cp.y + rd, zR], [cp.x, cp.y, zS]], '#ad6d34', INK, 0.9);
        drawPoly3(ctx, P, [[cp.x + rw, cp.y - rd, zR], [cp.x + rw, cp.y + rd, zR], [cp.x, cp.y, zS]], '#875024', INK, 0.9);
        drawPoly3(ctx, P, [[cp.x - rw, cp.y - rd, zR], [cp.x + rw, cp.y - rd, zR], [cp.x, cp.y, zS]], '#6d3e1a', INK, 0.85);
        // горизонтальные линии гонта
        for (let r = 1; r <= 3; r++) {
          const k = r / 4;
          const zr = zR + (zS - zR) * k;
          const rx = rw * (1 - k), ry = rd * (1 - k);
          drawLine3(ctx, P, [cp.x - rx, cp.y + ry, zr], [cp.x + rx, cp.y + ry, zr], 'rgba(40,18,8,0.55)', 0.65);
          drawLine3(ctx, P, [cp.x + rx, cp.y - ry, zr], [cp.x + rx, cp.y + ry, zr], 'rgba(40,18,8,0.55)', 0.65);
        }
        // металлический колпачок шпиля
        drawPoly3(ctx, P, [[cp.x - 0.03, cp.y + 0.03, zS - 1.4], [cp.x + 0.03, cp.y + 0.03, zS - 1.4], [cp.x, cp.y, zS + 1.4]], '#606b76', INK, 0.75);
      }
    });

    // 6. Главный входной портал на правой стене (+x): ступеньки, окованная дверь, навес и гербовая вывеска
    p.push({
      d: L.porch.x + L.porch.y + 0.25, z: 2, draw: function (ctx) {
        const px = L.porch.x, py = L.porch.y, pz = L.porch.z;
        const hw = 0.22, dep = 0.14;

        // полукруглые деревянные ступеньки входа
        drawPoly3(ctx, P, [[px, py - hw, 0], [px + dep + 0.08, py - hw, 0], [px + dep + 0.08, py + hw, 0], [px, py + hw, 0]], '#8c5626', INK, 0.75);
        drawPoly3(ctx, P, [[px, py - hw * 0.88, 1.4], [px + dep + 0.04, py - hw * 0.88, 1.4], [px + dep + 0.04, py + hw * 0.88, 1.4], [px, py + hw * 0.88, 1.4]], '#b5763a', INK, 0.75);
        drawPoly3(ctx, P, [[px + dep + 0.04, py - hw * 0.88, 0], [px + dep + 0.04, py + hw * 0.88, 0], [px + dep + 0.04, py + hw * 0.88, 1.4], [px + dep + 0.04, py - hw * 0.88, 1.4]], '#75441c', INK, 0.7);

        // тёмный портал и массивная дубовая дверь с железными полосами и кольцом
        drawPoly3(ctx, P, [[px + 0.01, py - hw * 0.74, 1.4], [px + 0.01, py + hw * 0.74, 1.4], [px + 0.01, py + hw * 0.74, pz - 1.0], [px + 0.01, py - hw * 0.74, pz - 1.0]], '#5c3416', INK, 0.85);
        drawPoly3(ctx, P, [[px + 0.02, py - hw * 0.62, 1.4], [px + 0.02, py + hw * 0.62, 1.4], [px + 0.02, py + hw * 0.62, pz - 1.8], [px + 0.02, py - hw * 0.62, pz - 1.8]], '#8f5728', INK, 0.8);
        // доски двери
        for (let k = -0.35; k <= 0.36; k += 0.35) {
          drawLine3(ctx, P, [px + 0.024, py + hw * k, 1.5], [px + 0.024, py + hw * k, pz - 1.9], 'rgba(38,18,8,0.55)', 0.65);
        }
        // железные петли-полосы
        [4.5, 9.2].forEach((hz) => {
          drawLine3(ctx, P, [px + 0.028, py - hw * 0.6, hz], [px + 0.028, py + hw * 0.6, hz], '#3a4148', 1.8);
        });
        // дверное кольцо
        const rng = P(px + 0.03, py - hw * 0.28, 7.2);
        ctx.strokeStyle = '#c9d2da'; ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.arc(rng[0], rng[1], 1.5, 0, TAU); ctx.stroke();

        // выступающие столбы и карниз входного портала
        drawPoly3(ctx, P, [[px, py + hw, 0], [px + dep, py + hw, 0], [px + dep, py + hw, pz], [px, py + hw, pz]], '#854e22', INK, 0.85);
        drawPoly3(ctx, P, [[px + dep, py + hw - 0.06, 0], [px + dep, py + hw, 0], [px + dep, py + hw, pz], [px + dep, py + hw - 0.06, pz]], '#6e3e19', INK, 0.8);
        drawPoly3(ctx, P, [[px + dep, py - hw, 0], [px + dep, py - hw + 0.06, 0], [px + dep, py - hw + 0.06, pz], [px + dep, py - hw, pz]], '#6e3e19', INK, 0.8);
        // балка козырька над дверью
        drawPoly3(ctx, P, [[px, py + hw + 0.04, pz - 1.4], [px + dep + 0.04, py + hw + 0.04, pz - 1.4], [px + dep + 0.04, py + hw + 0.04, pz + 1.0], [px, py + hw + 0.04, pz + 1.0]], '#965a28', INK, 0.85);
        drawPoly3(ctx, P, [[px + dep + 0.04, py - hw - 0.04, pz - 1.4], [px + dep + 0.04, py + hw + 0.04, pz - 1.4], [px + dep + 0.04, py + hw + 0.04, pz + 1.0], [px + dep + 0.04, py - hw - 0.04, pz + 1.0]], '#7d491f', INK, 0.85);
        drawPoly3(ctx, P, [[px, py - hw - 0.04, pz + 1.0], [px + dep + 0.04, py - hw - 0.04, pz + 1.0], [px + dep + 0.04, py + hw + 0.04, pz + 1.0], [px, py + hw + 0.04, pz + 1.0]], '#b07238', INK, 0.85);

        // бочка справа от входа
        drawBarrel(ctx, P, px + 0.14, py - hw - 0.12, 0, 0.9);

        // большая гербовая вывеска поверх козырька
        drawTavernSignboard(ctx, P, 0, 0, 1, L);
      }
    });

    // 7. Телега справа-сзади (+x, -y) — запряжена парой лошадей
    p.push(custom(L.cart.x, L.cart.y, 0, function (ctx) {
      const cx = L.cart.x, cy = L.cart.y;
      const cw = 0.34, cd = 0.24, z0 = 3.8, bh = 5.0;
      drawPoly3(ctx, P, [[cx - cw * 0.6, cy - cd * 0.6, 0], [cx + cw * 0.6, cy - cd * 0.6, 0], [cx + cw * 0.6, cy + cd * 0.6, 0], [cx - cw * 0.6, cy + cd * 0.6, 0]], 'rgba(20,12,4,0.22)');

      // дальнее колесо
      const wb = P(cx, cy - cd / 2 - 0.02, 3.8);
      ctx.strokeStyle = '#3a2210'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(wb[0], wb[1], 4.2, 5.4, 0.22, 0, TAU); ctx.stroke();

      // кузов телеги
      drawPoly3(ctx, P, [[cx - cw / 2, cy - cd / 2, z0], [cx + cw / 2, cy - cd / 2, z0], [cx + cw / 2, cy + cd / 2, z0], [cx - cw / 2, cy + cd / 2, z0]], '#633b1c', INK, 0.75);
      drawPoly3(ctx, P, [[cx - cw / 2, cy - cd / 2, z0], [cx + cw / 2, cy - cd / 2, z0], [cx + cw / 2, cy - cd / 2, z0 + bh], [cx - cw / 2, cy - cd / 2, z0 + bh]], '#754722', INK, 0.75);
      drawPoly3(ctx, P, [[cx - cw / 2, cy - cd / 2, z0], [cx - cw / 2, cy + cd / 2, z0], [cx - cw / 2, cy + cd / 2, z0 + bh], [cx - cw / 2, cy - cd / 2, z0 + bh]], '#875329', INK, 0.75);
      drawPoly3(ctx, P, [[cx - cw / 2, cy + cd / 2, z0], [cx + cw / 2, cy + cd / 2, z0], [cx + cw / 2, cy + cd / 2, z0 + bh], [cx - cw / 2, cy + cd / 2, z0 + bh]], '#9c6230', INK, 0.8);
      drawPoly3(ctx, P, [[cx + cw / 2, cy - cd / 2, z0], [cx + cw / 2, cy + cd / 2, z0], [cx + cw / 2, cy + cd / 2, z0 + bh], [cx + cw / 2, cy - cd / 2, z0 + bh]], '#855125', INK, 0.8);
      // горизонтальная планка борта
      drawLine3(ctx, P, [cx - cw / 2, cy + cd / 2 + 0.005, z0 + bh * 0.5], [cx + cw / 2, cy + cd / 2 + 0.005, z0 + bh * 0.5], 'rgba(42,20,8,0.6)', 0.7);

      // оглобли к паре лошадей (+x)
      drawLine3(ctx, P, [cx + cw / 2, cy + 0.08, z0 + 1.2], [L.horses[0].x - 0.06, L.horses[0].y + 0.02, 5.2], '#4d2d14', 1.25);
      drawLine3(ctx, P, [cx + cw / 2, cy - 0.06, z0 + 1.2], [L.horses[1].x - 0.06, L.horses[1].y, 5.2], '#4d2d14', 1.25);

      // ближнее спицованное колесо телеги
      const wf = P(cx, cy + cd / 2 + 0.03, 3.9);
      ctx.save();
      ctx.translate(wf[0], wf[1]);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(0, 0, 4.5, 5.8, 0.22, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#9c6634'; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.ellipse(0, 0, 3.7, 4.9, 0.22, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#4e2d14'; ctx.lineWidth = 0.75;
      for (let s = 0; s < 4; s++) {
        const a = s * Math.PI / 4 + 0.15;
        ctx.beginPath(); ctx.moveTo(-Math.cos(a) * 3.7, -Math.sin(a) * 4.9); ctx.lineTo(Math.cos(a) * 3.7, Math.sin(a) * 4.9); ctx.stroke();
      }
      ctx.fillStyle = '#c48b48'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.arc(0, 0, 1.3, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.restore();
    }));

    // 8. Передние пропсы вдоль левого фасада (+y): прислонённое колесо телеги, 2 ящика, бочка и скамейки
    p.push(custom(M.cx, my1 + 0.18, 0, function (ctx) {
      // прислонённое колесо телеги слева от ящиков
      const wl = P(mx0 + 0.04, my1 + 0.08, 4.5);
      ctx.save();
      ctx.translate(wl[0], wl[1]);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(0, 0, 4.6, 5.8, 0.24, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#9a6232'; ctx.lineWidth = 0.95;
      ctx.beginPath(); ctx.ellipse(0, 0, 3.8, 4.9, 0.24, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#523015'; ctx.lineWidth = 0.75;
      for (let s = 0; s < 4; s++) {
        const a = s * Math.PI / 4 + 0.25;
        ctx.beginPath(); ctx.moveTo(-Math.cos(a) * 3.8, -Math.sin(a) * 4.9); ctx.lineTo(Math.cos(a) * 3.8, Math.sin(a) * 4.9); ctx.stroke();
      }
      ctx.fillStyle = '#b57b3d'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65;
      ctx.beginPath(); ctx.arc(0, 0, 1.2, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.restore();

      // два деревянных ящика + бочка у угла
      drawCrate(ctx, P, M.cx - 0.18, my1 + 0.14, 0.17, 5.2);
      drawCrate(ctx, P, M.cx + 0.02, my1 + 0.14, 0.17, 5.2);
      drawBarrel(ctx, P, M.cx + 0.22, my1 + 0.15, 0, 0.92);
    }));

    // 9. Три деревянные скамейки перед таверной и верандой
    p.push(custom(mx1 + 0.26, my1 - 0.10, 0, function (ctx) {
      drawBench(ctx, P, mx1 + 0.18, my1 - 0.14, 'y');
      drawBench(ctx, P, W.x1 + 0.06, W.y1 + 0.14, 'y');
      drawBench(ctx, P, W.x1 + 0.28, W.y1 - 0.16, 'y');
    }));

    return {
      prims: p,
      smoke: L.chimneys.map((ch) => [ch.x + ch.tiltX, ch.y + ch.tiltY, ch.topZ + 1.4]),
      taverns: [L],
      actors: [
        { x: mx1 + 0.34, y: my1 + 0.12, act: 'heroTalk', dir: 1, tavernHero: 'warrior' },
        { x: mx1 + 0.56, y: my1 - 0.06, act: 'heroTalk', dir: -1, tavernHero: 'wizard' },
        { x: W.cx + 0.16, y: W.y1 + 0.22, act: 'chat', dir: 1, tavernHero: 'adventurer' },
        { x: W.cx + 0.36, y: W.y1 + 0.16, act: 'chat', dir: -1, tavernHero: 'townsman' }
      ]
    };
  }

  /* ======================== живая анимация таверны ======================== */
  function drawWindowGlowAnim(ctx, P, bx, by, sc, L, lanState) {
    ctx.save();
    for (const w of L.glowWindows) {
      const c = P(bx + w.x * sc, by + w.y * sc, w.z * sc);
      const r = w.r * sc * (0.94 + lanState.windowGlow * 0.10);
      const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], r);
      g.addColorStop(0, 'rgba(255,215,105,' + (0.28 * lanState.windowGlow).toFixed(2) + ')');
      g.addColorStop(0.55, 'rgba(255,155,45,' + (0.14 * lanState.windowGlow).toFixed(2) + ')');
      g.addColorStop(1, 'rgba(255,120,20,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawLanternsAnim(ctx, P, bx, by, sc, L, lanState) {
    const sways = [lanState.swayL, lanState.swayR];
    const glows = [lanState.glowL, lanState.glowR];
    for (let i = 0; i < L.lanterns.length; i++) {
      const ln = L.lanterns[i];
      const anchor = P(bx + ln.x * sc, by + ln.y * sc, ln.z * sc);
      const sway = sways[i];
      const glow = glows[i];

      ctx.save();
      ctx.translate(anchor[0], anchor[1]);
      // кованый кронштейн
      ctx.strokeStyle = '#2a2e33'; ctx.lineWidth = 1.2 * sc; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-2.4 * sc, -1.5 * sc); ctx.lineTo(0, -1.5 * sc); ctx.lineTo(0, 0); ctx.stroke();

      // качающийся фонарик
      ctx.rotate(sway);
      // мягкий золотистый ореол света
      const r = (12.5 + glow * 3.0) * sc;
      const gr = ctx.createRadialGradient(0, 4.2 * sc, 0.5 * sc, 0, 4.2 * sc, r);
      gr.addColorStop(0, 'rgba(255,236,130,' + (0.62 * glow).toFixed(2) + ')');
      gr.addColorStop(0.4, 'rgba(255,168,52,' + (0.26 * glow).toFixed(2) + ')');
      gr.addColorStop(1, 'rgba(255,130,25,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(0, 4.2 * sc, r, 0, TAU); ctx.fill();

      // крышка фонаря
      ctx.fillStyle = '#333a42'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65 * sc;
      ctx.beginPath(); ctx.moveTo(-2.6 * sc, 1.8 * sc); ctx.lineTo(0, -0.2 * sc); ctx.lineTo(2.6 * sc, 1.8 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
      // тёплое светящееся стекло
      ctx.fillStyle = '#ffe57a';
      ctx.beginPath(); ctx.moveTo(-2.0 * sc, 1.8 * sc); ctx.lineTo(2.0 * sc, 1.8 * sc); ctx.lineTo(1.5 * sc, 5.4 * sc); ctx.lineTo(-1.5 * sc, 5.4 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff9d6';
      ctx.beginPath(); ctx.arc(0, 3.6 * sc, 1.0 * sc, 0, TAU); ctx.fill();
      // нижняя оправа
      ctx.fillStyle = '#2d333a';
      ctx.fillRect(-1.7 * sc, 5.3 * sc, 3.4 * sc, 0.9 * sc);
      ctx.restore();
    }
  }

  function drawBannersAnim(ctx, P, bx, by, sc, L, wave) {
    const waves = [wave.waveA, wave.waveB];
    for (let i = 0; i < L.banners.length; i++) {
      const bn = L.banners[i];
      const top = P(bx + bn.x * sc, by + bn.y * sc, bn.z * sc);
      const wv = waves[i] * sc;
      const bw = 3.2 * sc, bh = 10.5 * sc;

      ctx.save();
      ctx.translate(top[0], top[1]);
      // перекладина
      ctx.strokeStyle = '#4a2a12'; ctx.lineWidth = 1.2 * sc;
      ctx.beginPath(); ctx.moveTo(-bw - 1.2 * sc, 0); ctx.lineTo(bw + 1.2 * sc, 0); ctx.stroke();

      // развевающееся полотнище с раздвоенным хвостом
      ctx.fillStyle = bn.col;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.75 * sc;
      ctx.beginPath();
      ctx.moveTo(-bw, 0.5 * sc);
      ctx.lineTo(bw, 0.5 * sc);
      ctx.quadraticCurveTo(bw + wv * 0.5, bh * 0.52, bw + wv, bh);
      ctx.lineTo(wv * 0.85, bh * 0.78);
      ctx.lineTo(-bw + wv, bh);
      ctx.quadraticCurveTo(-bw + wv * 0.5, bh * 0.52, -bw, 0.5 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // золотой гербовый значок по центру полотнища
      ctx.fillStyle = bn.trim;
      ctx.beginPath();
      ctx.arc(wv * 0.42, bh * 0.42, 1.45 * sc, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawWeathervaneAnim(ctx, P, bx, by, sc, t, L) {
    const cp = L.cupola;
    const st = computeWeathervaneState(t);
    const base = P(bx + cp.x * sc, by + cp.y * sc, cp.spireZ * sc);
    const top = P(bx + cp.x * sc, by + cp.y * sc, cp.vaneZ * sc);

    ctx.save();
    // вертикальный железный стержень флюгера
    ctx.strokeStyle = '#2c3238'; ctx.lineWidth = 1.35 * sc; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.lineTo(top[0], top[1] - 4.0 * sc); ctx.stroke();

    // вращающаяся фигура дракона на мече (перспективное сжатие по scaleX имитирует поворот на 360°!)
    ctx.translate(top[0], top[1]);
    ctx.rotate(st.tilt);
    const sx = (st.scaleX >= 0 ? 1 : -1) * Math.max(0.28, Math.abs(st.scaleX)) * sc;
    ctx.scale(sx, sc);

    // стрела-меч флюгера
    ctx.strokeStyle = INK; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(-8.5, 0); ctx.lineTo(7.5, 0); ctx.stroke();
    ctx.strokeStyle = '#6c7782'; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.moveTo(-8.5, 0); ctx.lineTo(7.5, 0); ctx.stroke();
    // гарда и наконечник меча
    ctx.fillStyle = '#4f5861'; ctx.strokeStyle = INK; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(-9.5, 0); ctx.lineTo(-6.5, -1.8); ctx.lineTo(-6.5, 1.8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillRect(4.5, -2.2, 1.2, 4.4);

    // силуэт крылатого дракона поверх стрелы
    ctx.fillStyle = '#3c434a'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-5.0, -0.5);
    ctx.quadraticCurveTo(-2.5, -2.6, 0.5, -2.2);
    ctx.lineTo(3.4, -4.6); // шея и голова
    ctx.lineTo(5.0, -3.6);
    ctx.lineTo(2.4, -1.6);
    ctx.lineTo(1.2, -0.5);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // расправленные крылья дракона
    ctx.beginPath();
    ctx.moveTo(-1.0, -2.2);
    ctx.quadraticCurveTo(-5.5, -7.8, -8.0, -5.0);
    ctx.quadraticCurveTo(-4.8, -4.4, -3.2, -2.0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0.2, -2.2);
    ctx.quadraticCurveTo(1.2, -8.2, -1.6, -7.4);
    ctx.quadraticCurveTo(-0.4, -4.5, -0.8, -2.0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.restore();
  }

  function drawTeamHorsesAnim(ctx, P, bx, by, sc, t, L) {
    const idles = computeTeamHorsesIdle(t);
    // сначала дальняя лошадь (индекс 1), затем ближняя (индекс 0)
    const order = [1, 0];
    for (const idx of order) {
      const h = L.horses[idx];
      const idle = idles[idx];
      const p = P(bx + h.x * sc, by + h.y * sc, 0);

      ctx.save();
      ctx.translate(p[0], p[1]);
      // лошади стоят справа и смотрят вправо-вниз (+x -> вправо на экране)
      ctx.scale(sc * 0.76, sc * 0.76);

      // тень
      ctx.fillStyle = 'rgba(20,12,4,0.22)';
      ctx.beginPath(); ctx.ellipse(0, 0.8, 9.5, 3.0, 0, 0, TAU); ctx.fill();

      // ноги
      const legs = [
        { x: -5.4, y: -0.2, lift: 0, col: '#4a2810' },
        { x: -3.6, y: 0.4, lift: 0, col: '#693a19' },
        { x: 3.2, y: 0.4, lift: idle.hoofLift, col: '#4a2810' },
        { x: 5.2, y: 1.0, lift: 0, col: '#693a19' }
      ];
      ctx.lineCap = 'round';
      for (const lg of legs) {
        ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(lg.x, -6.8); ctx.lineTo(lg.x + lg.lift * 0.35, lg.y - lg.lift); ctx.stroke();
        ctx.strokeStyle = lg.col; ctx.lineWidth = 1.35;
        ctx.beginPath(); ctx.moveTo(lg.x, -6.8); ctx.lineTo(lg.x + lg.lift * 0.35, lg.y - lg.lift); ctx.stroke();
        ctx.fillStyle = '#24140a';
        ctx.fillRect(lg.x - 1.0 + lg.lift * 0.35, lg.y - 1.0 - lg.lift, 2.0, 1.0);
      }

      ctx.translate(0, idle.breath);

      // хвост
      ctx.fillStyle = '#2e180a'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-6.4, -9.6);
      ctx.quadraticCurveTo(-9.6 - idle.tailSwish * 0.6, -6.8, -8.8 - idle.tailSwish, -3.0);
      ctx.lineTo(-7.5 - idle.tailSwish * 0.7, -3.6);
      ctx.quadraticCurveTo(-8.0 - idle.tailSwish * 0.4, -6.6, -5.8, -8.4);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // туловище
      ctx.fillStyle = h.coat; ctx.strokeStyle = INK; ctx.lineWidth = 0.88;
      ctx.beginPath(); ctx.ellipse(-0.4, -8.8, 7.0, 3.6, 0.06, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,215,160,0.16)';
      ctx.beginPath(); ctx.ellipse(-0.6, -10.4, 5.0, 1.4, 0.06, 0, TAU); ctx.fill();

      // хомут и постромки
      ctx.strokeStyle = '#3b210e'; ctx.lineWidth = 1.45;
      ctx.beginPath(); ctx.moveTo(4.4, -11.6); ctx.quadraticCurveTo(3.2, -9.0, 4.2, -6.0); ctx.stroke();
      ctx.strokeStyle = '#c89642'; ctx.lineWidth = 0.55;
      ctx.beginPath(); ctx.moveTo(4.2, -9.6); ctx.lineTo(-3.4, -8.6); ctx.stroke();

      // шея и кивающая голова (вправо-вниз)
      ctx.save();
      ctx.translate(4.2, -9.8);
      ctx.rotate(-idle.headNod * 0.045);
      ctx.fillStyle = h.coat; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-0.8, 1.4); ctx.lineTo(2.4, -4.6); ctx.lineTo(4.8, -3.4); ctx.lineTo(2.5, 2.0); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // морда
      ctx.beginPath(); ctx.ellipse(5.0, -2.5, 2.8, 1.6, 0.72, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#180e08';
      ctx.beginPath(); ctx.arc(4.4, -3.5, 0.55, 0, TAU); ctx.fill();
      // уши
      ctx.fillStyle = h.coat; ctx.strokeStyle = INK; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(2.8, -4.6); ctx.lineTo(3.4 + idle.earTwitch * 0.4, -6.9); ctx.lineTo(1.8, -5.0); ctx.closePath(); ctx.fill(); ctx.stroke();
      // грива
      ctx.fillStyle = '#2e180a';
      ctx.beginPath(); ctx.moveTo(2.0, -4.8); ctx.lineTo(-0.8, 0.2); ctx.lineTo(-1.9, -0.4); ctx.lineTo(1.0, -5.2); ctx.closePath(); ctx.fill();
      ctx.restore();

      ctx.restore();
    }
  }

  function drawChimneysSmokeAnim(ctx, P, bx, by, sc, t, L) {
    for (let i = 0; i < L.chimneys.length; i++) {
      const ch = L.chimneys[i];
      const mouth = P(bx + (ch.x + ch.tiltX) * sc, by + (ch.y + ch.tiltY) * sc, (ch.topZ + 0.8) * sc);
      const wisps = computeChimneyWisps(t, i);
      for (const w of wisps) {
        const x = mouth[0] + w.ox * sc;
        const y = mouth[1] + w.oy * sc;
        const r = w.r * sc;
        const g = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, 0, x, y, r);
        g.addColorStop(0, 'rgba(246,242,234,' + (w.alpha * 1.1).toFixed(2) + ')');
        g.addColorStop(0.65, 'rgba(216,210,200,' + (w.alpha * 0.72).toFixed(2) + ')');
        g.addColorStop(1, 'rgba(196,190,182,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      }
    }
  }

  function drawTavernAnim(ctx, L, bx, by, sc, t, P) {
    const lanState = computeLanternState(t);
    const wave = computeBannerWave(t);
    drawTeamHorsesAnim(ctx, P, bx, by, sc, t, L);
    drawWindowGlowAnim(ctx, P, bx, by, sc, L, lanState);
    drawLanternsAnim(ctx, P, bx, by, sc, L, lanState);
    drawBannersAnim(ctx, P, bx, by, sc, L, wave);
    drawWeathervaneAnim(ctx, P, bx, by, sc, t, L);
    drawChimneysSmokeAnim(ctx, P, bx, by, sc, t, L);
  }

  return {
    getTavernLayout: getTavernLayout,
    computeWeathervaneState: computeWeathervaneState,
    computeLanternState: computeLanternState,
    computeBannerWave: computeBannerWave,
    computeTeamHorsesIdle: computeTeamHorsesIdle,
    computeChimneyWisps: computeChimneyWisps,
    build: buildTavern,
    drawAnim: drawTavernAnim
  };
});
