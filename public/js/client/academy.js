/*
 * Королевства — детализированная и анимированная «Академия».
 * Трёхкрылое фахверково-каменное здание с синей черепичной крышей левого крыла,
 * королевско-фиолетовыми крышами центрального павильона и правого крыла со слуховыми окнами,
 * круглыми окнами-розетками, светящимися стрельчатыми окнами с книгами и свитками на подоконниках,
 * вьющимся цветущим плющом и стопкой фолиантов у входа,
 * арочными дубовыми дверями на каменном крыльце, двумя мерцающими факелами,
 * подвесной вывеской с сияющей книгой и пером,
 * цилиндрической башней-обсерваторией с латунно-синим куполом, тикающими бирюзовыми часами,
 * подвижным латунным телескопом, вращающимся флюгером и раскрытой книгой на шпиле.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AcademyArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#24150c';

  /* ======================== чистая геометрия и математика анимаций ======================== */
  function getAcademyLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));
    const wallH1 = 17.5 + t * 1.0;
    const wallH2 = 15.0 + t * 1.0;
    const wallTop = wallH1 + wallH2;

    // Левое крыло (-x сторона, конёк вдоль y, синяя черепица, фронтон смотрит на +y / вниз-влево)
    const leftWing = {
      x0: -1.10, x1: -0.24,
      y0: -0.34, y1: 1.00,
      wallH1: wallH1,
      wallTop: wallTop - 1.5,
      peakZ: wallTop + 16.5 + t * 1.2
    };
    leftWing.cx = (leftWing.x0 + leftWing.x1) * 0.5;
    leftWing.cy = (leftWing.y0 + leftWing.y1) * 0.5;

    // Правое библиотечное крыло (-y сторона, конёк вдоль x, фиолетовая черепица, фронтон смотрит на +x / вниз-вправо)
    const rightWing = {
      x0: -0.34, x1: 1.16,
      y0: -1.06, y1: -0.22,
      wallH1: wallH1,
      wallTop: wallTop - 1.5,
      peakZ: wallTop + 16.5 + t * 1.2
    };
    rightWing.cx = (rightWing.x0 + rightWing.x1) * 0.5;
    rightWing.cy = (rightWing.y0 + rightWing.y1) * 0.5;

    // Центральный парадный входной павильон (выступает вперёд, дверь смотрит на +x / вниз-вправо)
    const center = {
      x0: -0.28, x1: 0.52,
      y0: -0.26, y1: 0.56,
      wallH1: wallH1 + 3.0,
      wallTop: wallTop + 6.5,
      peakZ: wallTop + 21.8 + t * 1.3
    };
    center.cx = (center.x0 + center.x1) * 0.5;
    center.cy = (center.y0 + center.y1) * 0.5;

    // Цилиндрическая каменная башня-обсерватория с латунно-синим куполом и шпилем
    const tower = {
      cx: -0.26,
      cy: -0.26,
      r: 0.34,
      baseZ: wallTop + 7.5,
      corniceZ: wallTop + 27.5 + t * 1.8,
      domeH: 18.5 + t * 1.2
    };
    tower.domeTopZ = tower.corniceZ + tower.domeH;
    tower.vaneZ = tower.domeTopZ + 8.8;
    tower.bookZ = tower.domeTopZ + 16.0;

    // Парадная арочная дверь (+x фасад центрального павильона) и 2 факела по бокам
    const door = {
      x: center.x1,
      y: center.cy + 0.02,
      hw: 0.175,
      h: 17.0
    };
    const torches = [
      { x: center.x1 + 0.04, y: door.y + door.hw + 0.14, z: 12.6, phase: 0.0 },
      { x: center.x1 + 0.04, y: door.y - door.hw - 0.14, z: 12.6, phase: 1.9 }
    ];

    // Подвесная вывеска с сияющей книгой и пером над дверью
    const sign = {
      x: center.x1 + 0.07,
      y: door.y,
      z: door.h + 7.4
    };

    // Точки тёплого пульсирующего свечения окон
    const glowWindows = [
      { x: leftWing.cx, y: leftWing.y1 + 0.04, z: 9.2, r: 9.0 },
      { x: leftWing.cx, y: leftWing.y1 + 0.04, z: leftWing.wallTop + 5.5, r: 6.5 },
      { x: leftWing.cx + 0.22, y: leftWing.cy + 0.32, z: leftWing.wallTop + 8.5, r: 6.8 },
      { x: center.cx + 0.05, y: center.y1 + 0.04, z: center.wallTop + 5.0, r: 6.2 },
      { x: 0.84, y: rightWing.y1 + 0.04, z: 9.2, r: 7.5 },
      { x: 0.84, y: rightWing.y1 + 0.04, z: wallH1 + 7.2, r: 7.8 },
      { x: 0.78, y: rightWing.cy + 0.22, z: rightWing.wallTop + 8.5, r: 6.5 },
      { x: rightWing.x1 + 0.04, y: rightWing.cy, z: 9.2, r: 7.0 },
      { x: rightWing.x1 + 0.04, y: rightWing.cy, z: rightWing.wallTop + 5.2, r: 5.8 },
      { x: tower.cx + 0.18, y: tower.cy + 0.18, z: tower.baseZ + 10.5, r: 8.5 }
    ];

    // Точки цветущего плюща (левый стык стен и основание башни)
    const ivyAnchor = { x: center.x0 + 0.06, y: center.y1 + 0.06, z: 0 };

    return {
      tier: t,
      leftWing: leftWing,
      rightWing: rightWing,
      center: center,
      tower: tower,
      door: door,
      torches: torches,
      sign: sign,
      glowWindows: glowWindows,
      ivyAnchor: ivyAnchor
    };
  }

  function computeTelescopeState(t) {
    // Плавное наведение латунного телескопа на небесные светила + блик линзы
    const pitch = Math.sin(t * 0.55) * 0.12 + Math.sin(t * 1.15 + 0.6) * 0.03;
    const extend = Math.sin(t * 0.42 + 1.0) * 0.85;
    const lensGlint = 0.55 + Math.sin(t * 2.4) * 0.45;
    return { pitch: pitch, extend: extend, lensGlint: lensGlint };
  }

  function computeClockHands(t) {
    // Живые тикающие стрелки на бирюзовых часах купола
    const minuteAngle = (t * 0.45) % TAU;
    const hourAngle = (t * 0.055 + 1.1) % TAU;
    return { minuteAngle: minuteAngle, hourAngle: hourAngle };
  }

  function computeWeathervaneAndBook(t) {
    const vaneAngle = Math.sin(t * 0.72) * 0.92 + Math.sin(t * 1.6 + 0.5) * 0.25;
    const bookBob = Math.sin(t * 2.1) * 0.55;
    const pageFlutter = Math.sin(t * 3.8) * 0.35;
    const sparkles = [];
    for (let i = 0; i < 4; i++) {
      const p = (t * 0.52 + i * 0.25) % 1;
      sparkles.push({
        dx: Math.sin(t * 2.4 + i * 1.8) * (2.6 + p * 3.8),
        dy: -p * 11.5,
        alpha: Math.sin(p * Math.PI) * 0.92,
        r: 0.75 + Math.sin(p * Math.PI) * 0.75
      });
    }
    return {
      vaneAngle: vaneAngle,
      vaneScaleX: Math.cos(vaneAngle),
      vaneTilt: Math.sin(t * 1.8) * 0.04,
      bookBob: bookBob,
      pageFlutter: pageFlutter,
      sparkles: sparkles
    };
  }

  function computeTorchesAndSign(t) {
    const torches = [0.0, 1.9].map((ph, idx) => {
      const embers = [];
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.94 + i * 0.33 + idx * 0.21) % 1;
        embers.push({
          dx: Math.sin(t * 4.8 + i * 2.1 + ph) * (1.0 + p * 1.9),
          dy: -p * 11.5,
          alpha: Math.max(0, 1 - p * 1.15),
          r: Math.max(0.4, (1 - p * 0.6) * 0.95)
        });
      }
      return {
        scale: 0.88 + Math.sin(t * 11.6 + ph) * 0.14 + Math.cos(t * 19.2 + ph) * 0.06,
        lean: Math.sin(t * 8.4 + ph) * 0.95,
        glow: 0.78 + Math.sin(t * 10.2 + ph) * 0.16,
        embers: embers
      };
    });
    const signSparkles = [];
    for (let i = 0; i < 4; i++) {
      const p = (t * 0.68 + i * 0.25) % 1;
      signSparkles.push({
        dx: (i - 1.5) * 2.2 + Math.sin(t * 3.1 + i * 1.5) * 1.1,
        dy: -p * 5.8,
        alpha: Math.sin(p * Math.PI) * 0.95,
        r: 0.65 + Math.sin(p * Math.PI) * 0.65
      });
    }
    const windowGlow = 0.84 + Math.sin(t * 2.7) * 0.13;
    const quillGlow = 0.75 + Math.sin(t * 4.2) * 0.25;
    return {
      torches: torches,
      signSparkles: signSparkles,
      windowGlow: windowGlow,
      quillGlow: quillGlow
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

  function drawLine3(ctx, P, a, b, col, lw) {
    const p1 = P(a[0], a[1], a[2]), p2 = P(b[0], b[1], b[2]);
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.stroke();
  }

  function drawBeam3(ctx, P, a, b, w, col, hiCol) {
    const p1 = P(a[0], a[1], a[2]), p2 = P(b[0], b[1], b[2]);
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK; ctx.lineWidth = w + 1.45;
    ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
    if (hiCol) {
      ctx.strokeStyle = hiCol; ctx.lineWidth = Math.max(0.65, w * 0.34);
      ctx.beginPath(); ctx.moveTo(p1[0] - 0.35, p1[1] - 0.45); ctx.lineTo(p2[0] - 0.35, p2[1] - 0.45); ctx.stroke();
    }
  }

  function lerp3(a, b, u) {
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  }

  function bilerp3(p00, p10, p11, p01, u, v) {
    const a = lerp3(p00, p10, u);
    const b = lerp3(p01, p11, u);
    return lerp3(a, b, v);
  }

  // Объёмная черепичная кровля с шахматной раскладкой чешуек
  function drawShingledQuad(ctx, P, quad, rows, cols, palette, lineCol) {
    const p00 = quad[0], p10 = quad[1], p11 = quad[2], p01 = quad[3];
    drawPoly3(ctx, P, quad, palette[0], INK, 1.0);
    for (let r = 0; r < rows; r++) {
      const v0 = r / rows, v1 = (r + 1) / rows;
      for (let c = 0; c < cols; c++) {
        const shift = (r % 2) * 0.35;
        const u0 = Math.max(0, (c - shift) / cols);
        const u1 = Math.min(1, (c + 1 - shift) / cols);
        if (u1 - u0 < 0.04) continue;
        const a = bilerp3(p00, p10, p11, p01, u0, v0);
        const b = bilerp3(p00, p10, p11, p01, u1, v0);
        const d = bilerp3(p00, p10, p11, p01, u1, v1);
        const e = bilerp3(p00, p10, p11, p01, u0, v1);
        const col = palette[(r * 3 + c * 5) % palette.length];
        drawPoly3(ctx, P, [a, b, d, e], col, lineCol || 'rgba(30,18,12,0.55)', 0.58);
      }
    }
    drawPoly3(ctx, P, quad, null, INK, 1.05);
  }

  // Кладка из песчаниковых блоков на стенах первого этажа
  function drawStoneWallBlocks(ctx, P, axis, fixed, a0, a1, z0, z1, cols, rows, baseCol, darkCol) {
    for (let r = 0; r < rows; r++) {
      const za = z0 + (z1 - z0) * (r / rows);
      const zb = z0 + (z1 - z0) * ((r + 1) / rows);
      const st = (r % 2) * 0.45;
      for (let c = 0; c < cols; c++) {
        const u0 = Math.max(0, (c - st) / cols);
        const u1 = Math.min(1, (c + 1 - st) / cols);
        if (u1 - u0 < 0.08) continue;
        const p0 = a0 + (a1 - a0) * u0, p1 = a0 + (a1 - a0) * u1;
        const shade = ((r * 7 + c * 3) % 3 === 0) ? darkCol : baseCol;
        if (axis === 'y') {
          drawPoly3(ctx, P, [[p0, fixed, za], [p1, fixed, za], [p1, fixed, zb], [p0, fixed, zb]], shade, 'rgba(62,46,32,0.42)', 0.48);
        } else {
          drawPoly3(ctx, P, [[fixed, p0, za], [fixed, p1, za], [fixed, p1, zb], [fixed, p0, zb]], shade, 'rgba(62,46,32,0.42)', 0.48);
        }
      }
    }
  }

  // Тёплое арочное стрельчатое окно с витражной решёткой (и опциональным подоконником с книгами/свитками)
  function drawArchedWindow(ctx, P, axis, fixed, centerCoord, z0, hw, h, sillProp) {
    const zMid = z0 + h * 0.64;
    const zTop = z0 + h;
    const framePts = (pad, zp) => {
      const w = hw + pad;
      if (axis === 'y') {
        return [
          [centerCoord - w, fixed, z0 - zp],
          [centerCoord + w, fixed, z0 - zp],
          [centerCoord + w, fixed, zMid],
          [centerCoord, fixed, zTop + zp * 1.1],
          [centerCoord - w, fixed, zMid]
        ];
      }
      return [
        [fixed, centerCoord - w, z0 - zp],
        [fixed, centerCoord + w, z0 - zp],
        [fixed, centerCoord + w, zMid],
        [fixed, centerCoord, zTop + zp * 1.1],
        [fixed, centerCoord - w, zMid]
      ];
    };
    // деревянный наличник
    drawPoly3(ctx, P, framePts(0.028, 0.85), '#6e4220', INK, 0.82);
    // золотистое тёплое стекло
    const glassPts = framePts(-0.004, -0.2);
    const fixedGlass = axis === 'y'
      ? glassPts.map((pt) => [pt[0], fixed + 0.006, pt[2]])
      : glassPts.map((pt) => [fixed + 0.006, pt[1], pt[2]]);
    drawPoly3(ctx, P, fixedGlass, '#ffe072', '#472810', 0.65);

    // светлый внутренний блик и ромбовидный витражный переплёт
    const fg = fixed + 0.010;
    if (axis === 'y') {
      drawLine3(ctx, P, [centerCoord, fg, z0 + 0.4], [centerCoord, fg, zTop - 0.6], '#8f5920', 0.65);
      drawLine3(ctx, P, [centerCoord - hw * 0.85, fg, z0 + h * 0.36], [centerCoord + hw * 0.85, fg, z0 + h * 0.36], '#8f5920', 0.6);
      drawLine3(ctx, P, [centerCoord - hw * 0.75, fg, z0 + h * 0.66], [centerCoord + hw * 0.75, fg, z0 + h * 0.66], '#8f5920', 0.55);
    } else {
      drawLine3(ctx, P, [fg, centerCoord, z0 + 0.4], [fg, centerCoord, zTop - 0.6], '#8f5920', 0.65);
      drawLine3(ctx, P, [fg, centerCoord - hw * 0.85, z0 + h * 0.36], [fg, centerCoord + hw * 0.85, z0 + h * 0.36], '#8f5920', 0.6);
      drawLine3(ctx, P, [fg, centerCoord - hw * 0.75, z0 + h * 0.66], [fg, centerCoord + hw * 0.75, z0 + h * 0.66], '#8f5920', 0.55);
    }

    // широкий деревянный подоконник + книги/свитки
    if (sillProp) {
      const sw = hw + 0.04;
      if (axis === 'y') {
        drawPoly3(ctx, P, [[centerCoord - sw, fixed, z0 - 1.2], [centerCoord + sw, fixed, z0 - 1.2], [centerCoord + sw, fixed + 0.06, z0 - 0.3], [centerCoord - sw, fixed + 0.06, z0 - 0.3]], '#9a6432', INK, 0.72);
      } else {
        drawPoly3(ctx, P, [[fixed, centerCoord - sw, z0 - 1.2], [fixed, centerCoord + sw, z0 - 1.2], [fixed + 0.06, centerCoord + sw, z0 - 0.3], [fixed + 0.06, centerCoord - sw, z0 - 0.3]], '#8c5a2c', INK, 0.72);
      }
      const sp = axis === 'y' ? P(centerCoord, fixed + 0.035, z0 + 0.6) : P(fixed + 0.035, centerCoord, z0 + 0.6);
      ctx.save();
      ctx.translate(sp[0], sp[1]);
      if (sillProp === 'books') {
        // стопка маленьких разноцветных книжек на подоконнике
        ctx.fillStyle = '#7e48a8'; ctx.strokeStyle = INK; ctx.lineWidth = 0.55;
        ctx.fillRect(-3.0, -0.6, 6.0, 1.5); ctx.strokeRect(-3.0, -0.6, 6.0, 1.5);
        ctx.fillStyle = '#4e8a3c';
        ctx.fillRect(-2.6, -2.0, 5.2, 1.4); ctx.strokeRect(-2.6, -2.0, 5.2, 1.4);
        ctx.fillStyle = '#c44234';
        ctx.fillRect(-2.2, -3.2, 4.4, 1.2); ctx.strokeRect(-2.2, -3.2, 4.4, 1.2);
      } else if (sillProp === 'scrolls') {
        ctx.fillStyle = '#e8d7ae'; ctx.strokeStyle = INK; ctx.lineWidth = 0.55;
        ctx.fillRect(-2.2, -3.4, 1.6, 3.6); ctx.strokeRect(-2.2, -3.4, 1.6, 3.6);
        ctx.fillRect(-0.2, -2.9, 1.6, 3.1); ctx.strokeRect(-0.2, -2.9, 1.6, 3.1);
      }
      ctx.restore();
    }
  }

  // Круглое витражное окно-розетка в верхнем фронтоне
  function drawRoseWindow(ctx, P, axis, fixed, centerCoord, zc, rad) {
    const c = axis === 'y' ? P(centerCoord, fixed + 0.015, zc) : P(fixed + 0.015, centerCoord, zc);
    ctx.save();
    ctx.translate(c[0], c[1]);
    const tilt = axis === 'y' ? 0.34 : -0.34;
    ctx.fillStyle = '#6b401e'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.ellipse(0, 0, rad * 1.16, rad * 1.24, tilt, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe278'; ctx.strokeStyle = '#4f2c12'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.ellipse(0, 0, rad * 0.85, rad * 0.92, tilt, 0, TAU); ctx.fill(); ctx.stroke();
    // спицы-лепестки розетки
    ctx.strokeStyle = '#7d4a1b'; ctx.lineWidth = 0.65;
    for (let k = 0; k < 4; k++) {
      const a = k * (Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rad * 0.82, Math.sin(a) * rad * 0.88);
      ctx.lineTo(-Math.cos(a) * rad * 0.82, -Math.sin(a) * rad * 0.88);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff7c4';
    ctx.beginPath(); ctx.arc(0, 0, rad * 0.28, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // Вьющийся цветущий плющ вдоль стены (как на референсе)
  function drawIvyCluster(ctx, P, pts, scale) {
    const s = scale || 1;
    ctx.save();
    // стебель
    ctx.strokeStyle = '#2d5724'; ctx.lineWidth = 1.4 * s; ctx.lineCap = 'round';
    ctx.beginPath();
    pts.forEach((pt, i) => {
      const q = P(pt[0], pt[1], pt[2]);
      if (i === 0) ctx.moveTo(q[0], q[1]);
      else ctx.lineTo(q[0], q[1]);
    });
    ctx.stroke();
    // листья и крохотные розово-белые цветочки
    for (let i = 0; i < pts.length; i++) {
      const q = P(pts[i][0], pts[i][1], pts[i][2]);
      const cols = ['#3f7c30', '#54963c', '#2f6524', '#69ab44'];
      for (let k = 0; k < 3; k++) {
        const ang = (i * 1.7 + k * 2.1);
        const lx = q[0] + Math.cos(ang) * (2.6 * s);
        const ly = q[1] + Math.sin(ang) * (2.1 * s);
        ctx.fillStyle = cols[(i + k) % cols.length];
        ctx.strokeStyle = INK; ctx.lineWidth = 0.55;
        ctx.beginPath(); ctx.ellipse(lx, ly, 2.1 * s, 1.5 * s, ang, 0, TAU); ctx.fill(); ctx.stroke();
      }
      if (i % 2 === 1) {
        ctx.fillStyle = i % 4 === 1 ? '#f8d2ea' : '#fff8e8';
        ctx.beginPath(); ctx.arc(q[0] + 1.4 * s, q[1] - 0.8 * s, 1.05 * s, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
  }

  // Стопка трёх толстых фолиантов и два свёрнутых свитка на земле у левого угла входа
  function drawBookStackProp(ctx, P, x, y, z) {
    const base = P(x, y, z);
    ctx.save();
    ctx.translate(base[0], base[1]);
    // мягкая тень
    ctx.fillStyle = 'rgba(20,12,4,0.24)';
    ctx.beginPath(); ctx.ellipse(1.5, 1.4, 8.6, 3.6, 0, 0, TAU); ctx.fill();

    const drawBook = (dy, coverCol, pagesCol, ribbon) => {
      // нижняя корочка и страницы
      ctx.fillStyle = pagesCol; ctx.strokeStyle = INK; ctx.lineWidth = 0.72;
      ctx.beginPath();
      ctx.moveTo(-6.2, dy); ctx.lineTo(-0.2, dy + 2.8); ctx.lineTo(5.6, dy + 0.1); ctx.lineTo(5.6, dy - 2.1);
      ctx.lineTo(-0.2, dy + 0.6); ctx.lineTo(-6.2, dy - 2.2); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // верхняя обложка
      ctx.fillStyle = coverCol;
      ctx.beginPath();
      ctx.moveTo(-6.5, dy - 2.2); ctx.lineTo(-0.2, dy + 0.6); ctx.lineTo(5.9, dy - 2.1); ctx.lineTo(-0.4, dy - 4.9);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      if (ribbon) {
        ctx.fillStyle = '#4e338c';
        ctx.beginPath(); ctx.moveTo(-3.2, dy + 1.2); ctx.lineTo(-4.0, dy + 4.2); ctx.lineTo(-2.2, dy + 3.4); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    };
    drawBook(0.4, '#7a49a6', '#ece0c0', true);
    drawBook(-2.4, '#4e8c3c', '#efe4c6', false);
    drawBook(-5.1, '#b83c32', '#f2e8cc', false);
    // золотая застёжка на верхнем фолианте
    ctx.fillStyle = '#e5b94c';
    ctx.fillRect(-0.8, -8.3, 2.2, 1.2);

    // два вертикально стоящих свёрнутых пергаментных свитка справа от стопки
    ctx.fillStyle = '#e8d6a8'; ctx.strokeStyle = INK; ctx.lineWidth = 0.68;
    ctx.beginPath(); ctx.roundRect(6.2, -6.2, 2.5, 6.8, 1.0); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(8.4, -4.6, 2.3, 5.4, 0.9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#a8844c';
    ctx.beginPath(); ctx.ellipse(7.45, -6.0, 1.2, 0.55, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(9.55, -4.4, 1.1, 0.5, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }

  /* ======================== статичная геометрия (спрайт 300x330) ======================== */
  function buildAcademy(tier, mat, helpers) {
    const P = helpers.P;
    const L = getAcademyLayout(tier);
    const LW = L.leftWing;
    const RW = L.rightWing;
    const CT = L.center;
    const TW = L.tower;
    const DR = L.door;
    const p = [];

    const BLUE_TILES = ['#2d629c', '#245285', '#3b73b0', '#204875', '#4682bf'];
    const PURPLE_TILES = ['#7244ad', '#5e3594', '#8555c2', '#522c85', '#9364cf'];
    const WALL_LIGHT = '#e9d3a8';
    const WALL_SHADE = '#d4ba8b';
    const STONE_LIGHT = '#b8a894';
    const STONE_DARK = '#9b8b78';

    // 1. Тёплая тень и каменная отмостка под всем комплексом Академии
    p.push({
      d: -5.0, z: -2, draw: function (ctx) {
        const c = P(0.0, 0.0, 0);
        ctx.save();
        ctx.fillStyle = 'rgba(22,14,6,0.22)';
        ctx.beginPath();
        ctx.ellipse(c[0] + 2, c[1] + 5, 86, 42, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    });

    // 2. Правое библиотечное крыло (-y сторона, фиолетовая крыша со слуховым окном и окном-розеткой)
    p.push({
      d: RW.cx + RW.cy - 0.10, z: 1, draw: function (ctx) {
        const h1 = RW.wallH1, wt = RW.wallTop, pk = RW.peakZ;

        // 1 этаж (+y стена и +x фронтонная стена)
        drawPoly3(ctx, P, [[RW.x0, RW.y1, 0], [RW.x1, RW.y1, 0], [RW.x1, RW.y1, h1], [RW.x0, RW.y1, h1]], WALL_LIGHT, INK, 0.95);
        drawPoly3(ctx, P, [[RW.x1, RW.y0, 0], [RW.x1, RW.y1, 0], [RW.x1, RW.y1, h1], [RW.x1, RW.y0, h1]], STONE_LIGHT, INK, 0.95);
        drawStoneWallBlocks(ctx, P, 'x', RW.x1 + 0.004, RW.y0 + 0.03, RW.y1 - 0.03, 3.0, h1 - 0.8, 4, 4, '#c7b59e', '#ab9984');
        // каменный цоколь
        drawPoly3(ctx, P, [[RW.x0, RW.y1 + 0.005, 0], [RW.x1, RW.y1 + 0.005, 0], [RW.x1, RW.y1 + 0.005, 3.2], [RW.x0, RW.y1 + 0.005, 3.2]], '#9e9588', INK, 0.78);
        drawPoly3(ctx, P, [[RW.x1 + 0.005, RW.y0, 0], [RW.x1 + 0.005, RW.y1, 0], [RW.x1 + 0.005, RW.y1, 3.2], [RW.x1 + 0.005, RW.y0, 3.2]], '#8a8276', INK, 0.78);

        // 2 этаж (+y стена и +x треугольный фронтон)
        drawPoly3(ctx, P, [[RW.x0, RW.y1 + 0.015, h1], [RW.x1, RW.y1 + 0.015, h1], [RW.x1, RW.y1 + 0.015, wt], [RW.x0, RW.y1 + 0.015, wt]], '#efdcb4', INK, 0.95);
        drawPoly3(ctx, P, [[RW.x1 + 0.015, RW.y0, h1], [RW.x1 + 0.015, RW.y1, h1], [RW.x1 + 0.015, RW.y1, wt], [RW.x1 + 0.015, RW.cy, pk], [RW.x1 + 0.015, RW.y0, wt]], WALL_SHADE, INK, 0.95);

        // Фахверковые балки правого крыла
        drawBeam3(ctx, P, [RW.x0, RW.y1 + 0.022, h1], [RW.x1 + 0.02, RW.y1 + 0.022, h1], 2.2, '#7c4c24', '#a86e3b');
        drawBeam3(ctx, P, [RW.x1 + 0.022, RW.y0, h1], [RW.x1 + 0.022, RW.y1 + 0.02, h1], 2.1, '#6b401e', '#945f32');
        drawBeam3(ctx, P, [RW.x1 + 0.022, RW.y0, wt], [RW.x1 + 0.022, RW.y1 + 0.02, wt], 1.8, '#6b401e', '#945f32');
        drawBeam3(ctx, P, [RW.x1 + 0.018, RW.y1 + 0.018, 0], [RW.x1 + 0.018, RW.y1 + 0.018, wt], 2.2, '#704320', '#9a6434');
        drawBeam3(ctx, P, [RW.x1 + 0.018, RW.y0 + 0.01, 0], [RW.x1 + 0.018, RW.y0 + 0.01, wt], 2.0, '#623a1a', null);
        // диагональные раскосы на фронтоне (+x)
        drawBeam3(ctx, P, [RW.x1 + 0.024, RW.y0 + 0.04, h1 + 1.0], [RW.x1 + 0.024, RW.cy - 0.14, wt - 1.0], 1.3, '#623a1a', null);
        drawBeam3(ctx, P, [RW.x1 + 0.024, RW.y1 - 0.04, h1 + 1.0], [RW.x1 + 0.024, RW.cy + 0.14, wt - 1.0], 1.3, '#623a1a', null);

        // Светящиеся окна правого крыла
        // +y стена (передняя открытая секция правее центрального павильона): нижнее с книгами + высокое верхнее стрельчатое окно
        drawArchedWindow(ctx, P, 'y', RW.y1 + 0.022, 0.84, 5.2, 0.12, 8.6, 'books');
        drawArchedWindow(ctx, P, 'y', RW.y1 + 0.026, 0.84, h1 + 2.4, 0.11, 9.8, null);
        // +x фронтонная стена: нижнее окно со свитками + круглое окно-розетка вверху
        drawArchedWindow(ctx, P, 'x', RW.x1 + 0.022, RW.cy, 5.2, 0.11, 8.8, 'scrolls');
        drawRoseWindow(ctx, P, 'x', RW.x1 + 0.025, RW.cy, wt + 4.8, 4.5);

        // Фиолетовая чешуйчатая крыша правого крыла (конёк вдоль x)
        const rx0 = RW.x0 - 0.06, rx1 = RW.x1 + 0.14;
        // задний (-y) скат (узкая видимая полоса по коньку)
        drawShingledQuad(ctx, P, [
          [rx0, RW.y0 - 0.12, wt - 1.6],
          [rx1, RW.y0 - 0.12, wt - 1.6],
          [rx1, RW.cy, pk],
          [rx0, RW.cy, pk]
        ], 5, 6, ['#5a318e', '#4c287a', '#6b3ea6', '#522c85'], 'rgba(28,14,46,0.62)');
        // передний (+y) скат — насыщенный фиолетово-аметистовый
        drawShingledQuad(ctx, P, [
          [rx0, RW.cy, pk],
          [rx1, RW.cy, pk],
          [rx1, RW.y1 + 0.12, wt - 1.6],
          [rx0, RW.y1 + 0.12, wt - 1.6]
        ], 6, 8, PURPLE_TILES, 'rgba(32,16,52,0.62)');
        // коньковая и лобовые доски (+x фронтон)
        drawBeam3(ctx, P, [rx0 - 0.02, RW.cy, pk + 0.4], [rx1 + 0.03, RW.cy, pk + 0.4], 2.4, '#7a4b24', '#b07640');
        drawBeam3(ctx, P, [rx1 + 0.01, RW.y0 - 0.12, wt - 1.6], [rx1 + 0.02, RW.cy, pk + 0.2], 2.0, '#6e4220', '#9e6836');
        drawBeam3(ctx, P, [rx1 + 0.01, RW.y1 + 0.12, wt - 1.6], [rx1 + 0.02, RW.cy, pk + 0.2], 2.0, '#6e4220', '#9e6836');

        // Выступающее слуховое окно с фиолетовой крышей на открытом переднем (+y) скате правого крыла
        const dx = 0.78, dy = RW.cy + 0.28, dz = wt + 4.4;
        // правая (+x) боковая стенка слухового окна
        drawPoly3(ctx, P, [[dx + 0.12, dy - 0.22, dz], [dx + 0.12, dy, dz], [dx + 0.12, dy, dz + 6.8], [dx + 0.12, dy - 0.22, dz + 6.8]], '#c9b086', INK, 0.8);
        // фасад слухового окна (+y)
        drawPoly3(ctx, P, [[dx - 0.12, dy, dz], [dx + 0.12, dy, dz], [dx + 0.12, dy, dz + 6.8], [dx, dy, dz + 10.2], [dx - 0.12, dy, dz + 6.8]], '#e4cd9e', INK, 0.9);
        drawArchedWindow(ctx, P, 'y', dy + 0.012, dx, dz + 0.8, 0.076, 6.8, null);
        // двускатная фиолетовая крыша слухового окна
        drawPoly3(ctx, P, [[dx, dy - 0.26, dz + 11.0], [dx, dy + 0.07, dz + 11.0], [dx + 0.17, dy + 0.07, dz + 6.2], [dx + 0.17, dy - 0.26, dz + 6.2]], '#8d5ecc', INK, 0.85);
        drawPoly3(ctx, P, [[dx - 0.17, dy - 0.26, dz + 6.2], [dx - 0.17, dy + 0.07, dz + 6.2], [dx, dy + 0.07, dz + 11.0], [dx, dy - 0.26, dz + 11.0]], '#693ca3', INK, 0.85);
        drawBeam3(ctx, P, [dx - 0.17, dy + 0.07, dz + 6.2], [dx, dy + 0.07, dz + 11.0], 1.2, '#784822', null);
        drawBeam3(ctx, P, [dx + 0.17, dy + 0.07, dz + 6.2], [dx, dy + 0.07, dz + 11.0], 1.2, '#784822', null);
      }
    });

    // 3. Левое крыло (-x сторона, синяя черепица со слуховым окном, двойным арочным окном с книгами и окном-розеткой)
    p.push({
      d: LW.cx + LW.cy - 0.04, z: 1, draw: function (ctx) {
        const h1 = LW.wallH1, wt = LW.wallTop, pk = LW.peakZ;

        // 1 этаж: каменная кладка на передне-правой (+x) и левой фронтонной (+y) стенах
        drawPoly3(ctx, P, [[LW.x0, LW.y1, 0], [LW.x1, LW.y1, 0], [LW.x1, LW.y1, h1], [LW.x0, LW.y1, h1]], WALL_LIGHT, INK, 0.95);
        drawPoly3(ctx, P, [[LW.x1, LW.y0, 0], [LW.x1, LW.y1, 0], [LW.x1, LW.y1, h1], [LW.x1, LW.y0, h1]], STONE_LIGHT, INK, 0.95);
        drawStoneWallBlocks(ctx, P, 'x', LW.x1 + 0.004, LW.y0 + 0.12, LW.y1 - 0.04, 3.2, h1 - 0.8, 5, 4, '#c4b199', '#a99782');
        // серый каменный цоколь
        drawPoly3(ctx, P, [[LW.x0, LW.y1 + 0.005, 0], [LW.x1, LW.y1 + 0.005, 0], [LW.x1, LW.y1 + 0.005, 3.6], [LW.x0, LW.y1 + 0.005, 3.6]], '#9c9386', INK, 0.8);
        drawPoly3(ctx, P, [[LW.x1 + 0.005, LW.y0, 0], [LW.x1 + 0.005, LW.y1, 0], [LW.x1 + 0.005, LW.y1, 3.6], [LW.x1 + 0.005, LW.y0, 3.6]], '#8a8174', INK, 0.8);

        // 2 этаж + левый фахверковый фронтон (+y)
        drawPoly3(ctx, P, [[LW.x0, LW.y1 + 0.015, h1], [LW.x1, LW.y1 + 0.015, h1], [LW.x1, LW.y1 + 0.015, wt], [LW.cx, LW.y1 + 0.015, pk], [LW.x0, LW.y1 + 0.015, wt]], '#efdcb4', INK, 0.95);
        drawPoly3(ctx, P, [[LW.x1 + 0.015, LW.y0, h1], [LW.x1 + 0.015, LW.y1, h1], [LW.x1 + 0.015, LW.y1, wt], [LW.x1 + 0.015, LW.y0, wt]], WALL_SHADE, INK, 0.95);

        // Выразительный фахверковый каркас с угловыми колоннами
        drawBeam3(ctx, P, [LW.x0 - 0.02, LW.y1 + 0.022, h1], [LW.x1 + 0.03, LW.y1 + 0.022, h1], 2.4, '#7d4c24', '#ae723e');
        drawBeam3(ctx, P, [LW.x0, LW.y1 + 0.022, wt], [LW.x1 + 0.02, LW.y1 + 0.022, wt], 1.9, '#6e4220', '#9b6434');
        drawBeam3(ctx, P, [LW.x1 + 0.022, LW.y0, h1], [LW.x1 + 0.022, LW.y1 + 0.02, h1], 2.2, '#6b401e', '#945f32');
        drawBeam3(ctx, P, [LW.x0, LW.y1 + 0.018, 0], [LW.x0, LW.y1 + 0.018, wt], 2.2, '#704320', '#9a6434');
        drawBeam3(ctx, P, [LW.x1, LW.y1 + 0.018, 0], [LW.x1, LW.y1 + 0.018, wt], 2.3, '#704320', '#9a6434');
        // верхние раскосы под фронтоном
        drawBeam3(ctx, P, [LW.x0 + 0.03, LW.y1 + 0.024, h1 + 1.0], [LW.cx - 0.16, LW.y1 + 0.024, wt - 0.6], 1.35, '#663c1c', null);
        drawBeam3(ctx, P, [LW.x1 - 0.03, LW.y1 + 0.024, h1 + 1.0], [LW.cx + 0.16, LW.y1 + 0.024, wt - 0.6], 1.35, '#663c1c', null);

        // Двойное арочное светящееся окно с книгами на подоконнике (+y фронтон, 1 этаж)
        drawArchedWindow(ctx, P, 'y', LW.y1 + 0.022, LW.cx - 0.125, 4.8, 0.095, 9.2, 'books');
        drawArchedWindow(ctx, P, 'y', LW.y1 + 0.022, LW.cx + 0.125, 4.8, 0.095, 9.2, 'scrolls');
        // Круглое витражное окно-розетка в треугольном фронтоне (+y)
        drawRoseWindow(ctx, P, 'y', LW.y1 + 0.026, LW.cx, wt + 4.8, 4.8);

        // Синяя чешуйчатая черепичная крыша левого крыла (конёк вдоль y)
        const ry0 = LW.y0 - 0.06, ry1 = LW.y1 + 0.14;
        // задне-левый (-x) скат
        drawShingledQuad(ctx, P, [
          [LW.x0 - 0.14, ry0, wt - 1.6],
          [LW.x0 - 0.14, ry1, wt - 1.6],
          [LW.cx, ry1, pk],
          [LW.cx, ry0, pk]
        ], 5, 6, ['#224b7a', '#1b3e66', '#2c5d94', '#204570'], 'rgba(14,24,42,0.62)');
        // передне-правый (+x) скат — яркая кобальтово-лазурная черепица
        drawShingledQuad(ctx, P, [
          [LW.cx, ry0, pk],
          [LW.cx, ry1, pk],
          [LW.x1 + 0.12, ry1, wt - 1.6],
          [LW.x1 + 0.12, ry0, wt - 1.6]
        ], 6, 7, BLUE_TILES, 'rgba(14,28,48,0.62)');
        // деревянный конёк и лобовые доски (+y)
        drawBeam3(ctx, P, [LW.cx, ry0 - 0.02, pk + 0.4], [LW.cx, ry1 + 0.04, pk + 0.4], 2.5, '#7e4e26', '#b57b42');
        drawBeam3(ctx, P, [LW.x0 - 0.14, ry1 + 0.01, wt - 1.6], [LW.cx, ry1 + 0.02, pk + 0.2], 2.1, '#6e4220', '#9f6937');
        drawBeam3(ctx, P, [LW.x1 + 0.12, ry1 + 0.01, wt - 1.6], [LW.cx, ry1 + 0.02, pk + 0.2], 2.1, '#6e4220', '#9f6937');

        // Выступающее слуховое окно с синей крышей на открытом передне-правом (+x) скате левого крыла
        const dx = LW.cx + 0.26, dy = LW.cy + 0.36, dz = wt + 4.4;
        // передняя (+y) боковая стенка слухового окна
        drawPoly3(ctx, P, [[dx - 0.22, dy + 0.12, dz], [dx, dy + 0.12, dz], [dx, dy + 0.12, dz + 6.8], [dx - 0.22, dy + 0.12, dz + 6.8]], '#e4cd9e', INK, 0.8);
        // фасад слухового окна (+x)
        drawPoly3(ctx, P, [[dx, dy - 0.12, dz], [dx, dy + 0.12, dz], [dx, dy + 0.12, dz + 6.8], [dx, dy, dz + 10.2], [dx, dy - 0.12, dz + 6.8]], '#d6bc8c', INK, 0.9);
        drawArchedWindow(ctx, P, 'x', dx + 0.012, dy, dz + 0.8, 0.076, 6.8, null);
        // крыша синего слухового окна
        drawPoly3(ctx, P, [[dx - 0.26, dy, dz + 11.0], [dx + 0.07, dy, dz + 11.0], [dx + 0.07, dy + 0.17, dz + 6.2], [dx - 0.26, dy + 0.17, dz + 6.2]], '#437fc0', INK, 0.85);
        drawPoly3(ctx, P, [[dx - 0.26, dy - 0.17, dz + 6.2], [dx + 0.07, dy - 0.17, dz + 6.2], [dx + 0.07, dy, dz + 11.0], [dx - 0.26, dy, dz + 11.0]], '#28578c', INK, 0.85);
        drawBeam3(ctx, P, [dx + 0.07, dy - 0.17, dz + 6.2], [dx + 0.07, dy, dz + 11.0], 1.2, '#784822', null);
        drawBeam3(ctx, P, [dx + 0.07, dy + 0.17, dz + 6.2], [dx + 0.07, dy, dz + 11.0], 1.2, '#784822', null);
      }
    });

    // 4. Центральный парадный павильон (+x главный вход со ступеньками, вывеской с книгой и пером, +y боковая стена с плющом и стопкой книг)
    p.push({
      d: CT.cx + CT.cy + 0.16, z: 2, draw: function (ctx) {
        const h1 = CT.wallH1, wt = CT.wallTop, pk = CT.peakZ;

        // Стены 1 и 2 этажей (+y левая боковая с треугольным фронтоном, +x парадный входной фасад)
        drawPoly3(ctx, P, [[CT.x0, CT.y1, 0], [CT.x1, CT.y1, 0], [CT.x1, CT.y1, wt], [CT.cx, CT.y1, pk], [CT.x0, CT.y1, wt]], WALL_LIGHT, INK, 0.98);
        drawPoly3(ctx, P, [[CT.x1, CT.y0, 0], [CT.x1, CT.y1, 0], [CT.x1, CT.y1, wt], [CT.x1, CT.y0, wt]], '#e4cc9f', INK, 0.98);
        // каменный цоколь
        drawPoly3(ctx, P, [[CT.x0, CT.y1 + 0.005, 0], [CT.x1, CT.y1 + 0.005, 0], [CT.x1, CT.y1 + 0.005, 3.6], [CT.x0, CT.y1 + 0.005, 3.6]], '#9c9386', INK, 0.8);
        drawPoly3(ctx, P, [[CT.x1 + 0.005, CT.y0, 0], [CT.x1 + 0.005, CT.y1, 0], [CT.x1 + 0.005, CT.y1, 3.6], [CT.x1 + 0.005, CT.y0, 3.6]], '#8c8376', INK, 0.8);

        // Выразительный фахверк и изогнутые деревянные подкосы (+y)
        drawBeam3(ctx, P, [CT.x0, CT.y1 + 0.018, h1], [CT.x1 + 0.02, CT.y1 + 0.018, h1], 2.2, '#784822', '#a86e3b');
        drawBeam3(ctx, P, [CT.x0, CT.y1 + 0.018, wt], [CT.x1 + 0.02, CT.y1 + 0.018, wt], 1.8, '#6b401e', '#945f32');
        drawBeam3(ctx, P, [CT.x0, CT.y1 + 0.018, 0], [CT.x0, CT.y1 + 0.018, wt], 2.2, '#704320', '#9a6434');
        drawBeam3(ctx, P, [CT.x1, CT.y1 + 0.018, 0], [CT.x1, CT.y1 + 0.018, wt], 2.5, '#764722', '#a66d3a');
        drawBeam3(ctx, P, [CT.x1 + 0.018, CT.y0, 0], [CT.x1 + 0.018, CT.y0, wt], 2.3, '#6b401e', '#945f32');
        // декоративная арка-подкос на +y стене
        drawBeam3(ctx, P, [CT.x0 + 0.06, CT.y1 + 0.022, h1 - 1.5], [CT.x1 - 0.04, CT.y1 + 0.022, 9.5], 1.6, '#754621', '#9c6434');
        // маленькое светящееся фронтонное окошко на +y стороне центрального павильона (правее плюща)
        drawArchedWindow(ctx, P, 'y', CT.y1 + 0.024, CT.cx + 0.05, wt + 0.8, 0.085, 8.0, null);

        // Главный арочный вход (+x стена): серый каменный портал + двойная дубовая дверь с петлями и кольцами
        const dFrame = [
          [CT.x1 + 0.012, DR.y - DR.hw - 0.055, 0],
          [CT.x1 + 0.012, DR.y + DR.hw + 0.055, 0],
          [CT.x1 + 0.012, DR.y + DR.hw + 0.055, DR.h - 2.6],
          [CT.x1 + 0.012, DR.y + DR.hw * 0.55, DR.h + 1.6],
          [CT.x1 + 0.012, DR.y, DR.h + 2.8],
          [CT.x1 + 0.012, DR.y - DR.hw * 0.55, DR.h + 1.6],
          [CT.x1 + 0.012, DR.y - DR.hw - 0.055, DR.h - 2.6]
        ];
        drawPoly3(ctx, P, dFrame, '#9c9285', INK, 0.92);
        const dLeaf = [
          [CT.x1 + 0.018, DR.y - DR.hw, 0],
          [CT.x1 + 0.018, DR.y + DR.hw, 0],
          [CT.x1 + 0.018, DR.y + DR.hw, DR.h - 3.0],
          [CT.x1 + 0.018, DR.y + DR.hw * 0.5, DR.h + 0.5],
          [CT.x1 + 0.018, DR.y, DR.h + 1.4],
          [CT.x1 + 0.018, DR.y - DR.hw * 0.5, DR.h + 0.5],
          [CT.x1 + 0.018, DR.y - DR.hw, DR.h - 3.0]
        ];
        drawPoly3(ctx, P, dLeaf, '#7d4d25', INK, 0.92);
        // стык створок, доски и кованые петли
        drawLine3(ctx, P, [CT.x1 + 0.022, DR.y, 0.4], [CT.x1 + 0.022, DR.y, DR.h + 1.2], INK, 1.15);
        drawLine3(ctx, P, [CT.x1 + 0.021, DR.y - DR.hw * 0.52, 0.4], [CT.x1 + 0.021, DR.y - DR.hw * 0.52, DR.h - 0.4], 'rgba(36,20,11,0.52)', 0.65);
        drawLine3(ctx, P, [CT.x1 + 0.021, DR.y + DR.hw * 0.52, 0.4], [CT.x1 + 0.021, DR.y + DR.hw * 0.52, DR.h - 0.4], 'rgba(36,20,11,0.52)', 0.65);
        for (const hz of [4.8, 10.6]) {
          drawLine3(ctx, P, [CT.x1 + 0.024, DR.y - DR.hw + 0.01, hz], [CT.x1 + 0.024, DR.y - DR.hw * 0.32, hz], '#3c434a', 1.45);
          drawLine3(ctx, P, [CT.x1 + 0.024, DR.y + DR.hw * 0.32, hz], [CT.x1 + 0.024, DR.y + DR.hw - 0.01, hz], '#3c434a', 1.45);
        }
        // парные латунные кольца-ручки
        for (const sgn of [-1, 1]) {
          const rp = P(CT.x1 + 0.026, DR.y + sgn * 0.045, 7.6);
          ctx.strokeStyle = '#d9a844'; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.arc(rp[0], rp[1], 1.25, 0, TAU); ctx.stroke();
        }

        // Трёхступенчатое каменное крыльцо перед входом (+x)
        for (let st = 0; st < 3; st++) {
          const sx1 = CT.x1 + 0.27 - st * 0.082;
          const sx0 = CT.x1;
          const sz0 = st * 1.45, sz1 = sz0 + 1.45;
          const sw = DR.hw + 0.08;
          drawPoly3(ctx, P, [[sx1, DR.y - sw, sz0], [sx1, DR.y + sw, sz0], [sx1, DR.y + sw, sz1], [sx1, DR.y - sw, sz1]], '#8f877b', INK, 0.78);
          drawPoly3(ctx, P, [[sx0, DR.y + sw, sz0], [sx1, DR.y + sw, sz0], [sx1, DR.y + sw, sz1], [sx0, DR.y + sw, sz1]], '#a69d90', INK, 0.78);
          drawPoly3(ctx, P, [[sx0, DR.y - sw, sz1], [sx1, DR.y - sw, sz1], [sx1, DR.y + sw, sz1], [sx0, DR.y + sw, sz1]], '#c7bfb0', INK, 0.78);
        }

        // Кронштейны двух настенных факелов слева и справа от двери (живое пламя в drawAnim!)
        for (const tr of L.torches) {
          drawBeam3(ctx, P, [tr.x, tr.y, tr.z - 4.4], [tr.x, tr.y, tr.z], 1.45, '#595f66', '#8a929b');
          const cup = P(tr.x, tr.y, tr.z);
          ctx.fillStyle = '#4a5057'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.ellipse(cup[0], cup[1], 2.2, 1.1, 0, 0, TAU); ctx.fill(); ctx.stroke();
        }

        // Королевско-фиолетовая чешуйчатая крыша центрального павильона (конёк вдоль y, спускается вперёд на +x над вывеской)
        const cy0 = CT.y0 - 0.04, cy1 = CT.y1 + 0.14;
        // задне-левый (-x) узкий скат
        drawShingledQuad(ctx, P, [
          [CT.x0 - 0.08, cy0, wt - 1.4],
          [CT.x0 - 0.08, cy1, wt - 1.4],
          [CT.cx, cy1, pk],
          [CT.cx, cy0, pk]
        ], 5, 5, ['#5c3292', '#4c287c', '#6e40ab', '#522c85'], 'rgba(28,14,48,0.62)');
        // передне-правый (+x) парадный фиолетовый скат
        drawShingledQuad(ctx, P, [
          [CT.cx, cy0, pk],
          [CT.cx, cy1, pk],
          [CT.x1 + 0.13, cy1, wt - 1.6],
          [CT.x1 + 0.13, cy0, wt - 1.6]
        ], 6, 7, PURPLE_TILES, 'rgba(30,14,50,0.62)');
        // конёк и лобовые доски (+y фронтон)
        drawBeam3(ctx, P, [CT.cx, cy0 - 0.02, pk + 0.4], [CT.cx, cy1 + 0.04, pk + 0.4], 2.5, '#7e4e26', '#b57b42');
        drawBeam3(ctx, P, [CT.x0 - 0.08, cy1 + 0.01, wt - 1.4], [CT.cx, cy1 + 0.02, pk + 0.2], 2.1, '#6e4220', '#9f6937');
        drawBeam3(ctx, P, [CT.x1 + 0.13, cy1 + 0.01, wt - 1.6], [CT.cx, cy1 + 0.02, pk + 0.2], 2.1, '#6e4220', '#9f6937');

        // КУЛЬТОВАЯ ПОДВЕСНАЯ ВЫВЕСКА с раскрытой сияющей книгой и голубым пером на цепях над входом
        const sy0 = DR.y - 0.27, sy1 = DR.y + 0.27;
        const sx = CT.x1 + 0.085;
        const sz0 = DR.h + 2.2, sz1 = DR.h + 11.4;
        // две кованые цепи к свесу крыши
        drawLine3(ctx, P, [sx, sy0 + 0.08, sz1 - 0.4], [sx, sy0 + 0.08, wt - 1.2], '#3c434a', 1.45);
        drawLine3(ctx, P, [sx, sy1 - 0.08, sz1 - 0.4], [sx, sy1 - 0.08, wt - 1.2], '#3c434a', 1.45);
        // резная серо-стальная рама с арочным верхом
        drawPoly3(ctx, P, [
          [sx, sy0, sz0], [sx, sy1, sz0], [sx, sy1, sz1 - 1.4],
          [sx, DR.y, sz1 + 2.6], [sx, sy0, sz1 - 1.4]
        ], '#828a94', INK, 1.05);
        // тёмный внутренний фон вывески
        drawPoly3(ctx, P, [
          [sx + 0.008, sy0 + 0.032, sz0 + 1.0], [sx + 0.008, sy1 - 0.032, sz0 + 1.0], [sx + 0.008, sy1 - 0.032, sz1 - 2.0],
          [sx + 0.008, DR.y, sz1 + 1.3], [sx + 0.008, sy0 + 0.032, sz1 - 2.0]
        ], '#382a23', '#231712', 0.72);
        // раскрытая книга и голубое перо прямо на вывеске
        const sc = P(sx + 0.012, DR.y, (sz0 + sz1) * 0.5 - 0.2);
        ctx.save();
        ctx.translate(sc[0], sc[1]);
        // мягкое золотистое свечение книги на вывеске
        const sg = ctx.createRadialGradient(0, -1.5, 0.5, 0, -1.5, 10.5);
        sg.addColorStop(0, 'rgba(255,222,115,0.68)');
        sg.addColorStop(1, 'rgba(255,165,45,0)');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(0, -1.5, 10.5, 0, TAU); ctx.fill();
        // красная обложка раскрытой книги
        ctx.fillStyle = '#b8382c'; ctx.strokeStyle = INK; ctx.lineWidth = 0.75;
        ctx.beginPath(); ctx.moveTo(-7.6, 2.3); ctx.lineTo(0, 4.4); ctx.lineTo(7.4, 1.1); ctx.lineTo(6.6, -1.6); ctx.lineTo(0, 0.9); ctx.lineTo(-6.8, -0.9); ctx.closePath(); ctx.fill(); ctx.stroke();
        // светлые кремовые страницы
        ctx.fillStyle = '#f8eed4';
        ctx.beginPath(); ctx.moveTo(-6.7, 1.4); ctx.lineTo(0, 3.2); ctx.lineTo(6.4, 0.3); ctx.lineTo(5.3, -3.4); ctx.lineTo(0, -1.1); ctx.lineTo(-5.5, -2.7); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#9c7c50'; ctx.lineWidth = 0.65;
        ctx.beginPath(); ctx.moveTo(0, -1.1); ctx.lineTo(0, 3.2); ctx.stroke();
        // яркое небесно-голубое перо справа от книги
        ctx.fillStyle = '#7ec8f2'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(0.8, 0.5);
        ctx.quadraticCurveTo(3.4, -5.6, 8.2, -7.8);
        ctx.quadraticCurveTo(6.8, -2.2, 2.0, 0.9);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#eef8ff'; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(1.2, 0.6); ctx.lineTo(7.1, -6.5); ctx.stroke();
        ctx.restore();

        // Пышный цветущий плющ вдоль внутреннего стыка стен (левого крыла и центрального павильона)
        drawIvyCluster(ctx, P, [
          [CT.x0 - 0.04, CT.y1 + 0.05, 1.8],
          [CT.x0 - 0.02, CT.y1 + 0.04, 6.4],
          [CT.x0 + 0.00, CT.y1 + 0.04, 11.4],
          [CT.x0 - 0.02, CT.y1 + 0.05, 16.6],
          [CT.x0 + 0.00, CT.y1 + 0.04, 21.8],
          [CT.x0 - 0.02, CT.y1 + 0.04, 27.0]
        ], 1.05);

        // Стопка 3 красочных фолиантов и 2 пергаментных свитка на земле у плюща
        drawBookStackProp(ctx, P, CT.x0 + 0.14, CT.y1 + 0.24, 0);
      }
    });

    // 5. Цилиндрическая каменная башня-обсерватория с латунно-синим куполом и вьющимся плющом у основания
    p.push({
      d: CT.cx + CT.cy + 0.34, z: 3, draw: function (ctx) {
        const cx = TW.cx, cy = TW.cy;
        const rPx = TW.r * 36;
        const base = P(cx, cy, TW.baseZ);
        const top = P(cx, cy, TW.corniceZ);
        const domeTop = P(cx, cy, TW.domeTopZ);
        const drumH = base[1] - top[1];

        ctx.save();
        // цилиндрический каменный барабан башни
        const grad = ctx.createLinearGradient(top[0] - rPx, top[1], top[0] + rPx, top[1]);
        grad.addColorStop(0, '#c2ad8e');
        grad.addColorStop(0.42, '#ebd8b2');
        grad.addColorStop(0.78, '#d4bc96');
        grad.addColorStop(1, '#a99478');
        ctx.fillStyle = grad;
        ctx.strokeStyle = INK; ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(top[0] - rPx, top[1]);
        ctx.lineTo(base[0] - rPx, base[1]);
        ctx.ellipse(base[0], base[1], rPx, rPx * 0.42, 0, Math.PI, 0, true);
        ctx.lineTo(top[0] + rPx, top[1]);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // ряды каменных блоков на барабане
        ctx.strokeStyle = 'rgba(72,52,32,0.42)'; ctx.lineWidth = 0.65;
        for (let k = 1; k <= 3; k++) {
          const yRow = top[1] + (drumH * k) / 4;
          ctx.beginPath();
          ctx.ellipse(top[0], yRow, rPx, rPx * 0.38, 0, 0.08, Math.PI - 0.08);
          ctx.stroke();
        }

        // Светящееся арочное окно башни-обсерватории
        const wx = top[0] + rPx * 0.16, wy = top[1] + drumH * 0.56;
        ctx.fillStyle = '#6c4120'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(wx - 4.0, wy + 4.4); ctx.lineTo(wx - 4.0, wy - 1.2);
        ctx.arc(wx, wy - 1.2, 4.0, Math.PI, 0);
        ctx.lineTo(wx + 4.0, wy + 4.4); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffe374';
        ctx.beginPath();
        ctx.moveTo(wx - 2.6, wy + 3.4); ctx.lineTo(wx - 2.6, wy - 1.0);
        ctx.arc(wx, wy - 1.0, 2.6, Math.PI, 0);
        ctx.lineTo(wx + 2.6, wy + 3.4); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#925c22'; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(wx, wy - 3.6); ctx.lineTo(wx, wy + 3.4); ctx.moveTo(wx - 2.6, wy + 0.5); ctx.lineTo(wx + 2.6, wy + 0.5); ctx.stroke();

        // Цветущая веточка плюща, обвивающая основание башни
        drawIvyCluster(ctx, P, [
          [cx - 0.10, cy + 0.32, TW.baseZ + 4.5],
          [cx + 0.06, cy + 0.28, TW.baseZ + 2.6],
          [cx + 0.22, cy + 0.18, TW.baseZ + 3.2],
          [cx + 0.30, cy + 0.02, TW.baseZ + 6.5]
        ], 0.85);

        // Каменный зубчатый карниз-галерея под куполом
        const cr = rPx * 1.12;
        ctx.fillStyle = '#c8bca8'; ctx.strokeStyle = INK; ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.ellipse(top[0], top[1] + 2.4, cr, cr * 0.44, 0, 0, TAU);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#dfd5c3';
        ctx.beginPath();
        ctx.ellipse(top[0], top[1] - 0.6, cr, cr * 0.42, 0, 0, TAU);
        ctx.fill(); ctx.stroke();

        // Сферический ребристый сине-латунный купол обсерватории
        const dr = rPx * 1.04;
        const dh = top[1] - domeTop[1];
        const dGrad = ctx.createRadialGradient(top[0] - dr * 0.25, domeTop[1] + dh * 0.35, 1, top[0], top[1], dr * 1.2);
        dGrad.addColorStop(0, '#5a9be0');
        dGrad.addColorStop(0.55, '#2b61a3');
        dGrad.addColorStop(1, '#1a3b69');
        ctx.fillStyle = dGrad; ctx.strokeStyle = INK; ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(top[0] - dr, top[1] - 1.2);
        ctx.quadraticCurveTo(top[0] - dr * 1.02, domeTop[1] - 1.0, top[0], domeTop[1]);
        ctx.quadraticCurveTo(top[0] + dr * 1.02, domeTop[1] - 1.0, top[0] + dr, top[1] - 1.2);
        ctx.ellipse(top[0], top[1] - 1.2, dr, dr * 0.36, 0, 0, Math.PI, false);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Тёмный прорезной люк обсерватории на левой половине купола (откуда выходит живой телескоп)
        ctx.fillStyle = '#252c36'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(top[0] - dr * 0.88, top[1] - 1.0);
        ctx.quadraticCurveTo(top[0] - dr * 0.72, domeTop[1] + 2.5, top[0] - 2.0, domeTop[1] + 0.8);
        ctx.lineTo(top[0] - dr * 0.32, top[1] + 1.2);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Латунные дуговые рёбра и основание купола
        ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.ellipse(top[0], top[1] - 1.2, dr, dr * 0.36, 0, 0.04, Math.PI - 0.04); ctx.stroke();
        ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.ellipse(top[0], top[1] - 2.2, dr, dr * 0.36, 0, 0.04, Math.PI - 0.04); ctx.stroke();
        for (const rib of [-0.55, -0.05, 0.45]) {
          ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(top[0] + dr * rib, top[1] + 2.2 - Math.abs(rib) * 2.2);
          ctx.quadraticCurveTo(top[0] + dr * rib * 0.9, domeTop[1] + dh * 0.25, top[0], domeTop[1]);
          ctx.stroke();
          ctx.strokeStyle = '#e5b34c'; ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(top[0] + dr * rib, top[1] + 2.2 - Math.abs(rib) * 2.2);
          ctx.quadraticCurveTo(top[0] + dr * rib * 0.9, domeTop[1] + dh * 0.25, top[0], domeTop[1]);
          ctx.stroke();
        }

        // Золотистый колпачок на макушке купола
        ctx.fillStyle = '#e0ab43'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.arc(domeTop[0], domeTop[1], 2.5, 0, TAU); ctx.fill(); ctx.stroke();

        ctx.restore();
      }
    });

    return {
      prims: p,
      smoke: [],
      flags: [],
      fire: [],
      academies: [L],
      actors: []
    };
  }

  /* ======================== живые анимированные элементы ======================== */
  function drawWindowGlowAnim(ctx, P, bx, by, sc, L, st) {
    ctx.save();
    for (const w of L.glowWindows) {
      const c = P(bx + w.x * sc, by + w.y * sc, w.z * sc);
      const r = w.r * sc * (0.94 + st.windowGlow * 0.10);
      const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], r);
      g.addColorStop(0, 'rgba(255,224,112,' + (0.28 * st.windowGlow).toFixed(2) + ')');
      g.addColorStop(0.55, 'rgba(255,168,48,' + (0.12 * st.windowGlow).toFixed(2) + ')');
      g.addColorStop(1, 'rgba(255,120,20,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawTorchesAndSignAnim(ctx, P, bx, by, sc, L, st) {
    // 1. Два мерцающих настенных факела у главного входа
    for (let i = 0; i < L.torches.length; i++) {
      const tr = L.torches[i];
      const ts = st.torches[i];
      const tp = P(bx + tr.x * sc, by + tr.y * sc, tr.z * sc);
      ctx.save();
      const rT = (12.0 + ts.glow * 3.4) * sc;
      const gr = ctx.createRadialGradient(tp[0], tp[1] - 2.6 * sc, 0.5 * sc, tp[0], tp[1] - 2.6 * sc, rT);
      gr.addColorStop(0, 'rgba(255,222,102,' + (0.58 * ts.glow).toFixed(2) + ')');
      gr.addColorStop(0.45, 'rgba(255,132,32,' + (0.24 * ts.glow).toFixed(2) + ')');
      gr.addColorStop(1, 'rgba(255,80,10,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(tp[0], tp[1] - 2.6 * sc, rT, 0, TAU); ctx.fill();

      const fh = 7.6 * ts.scale * sc;
      const lean = ts.lean * sc;
      ctx.fillStyle = '#ff6d1a'; ctx.strokeStyle = '#8b2408'; ctx.lineWidth = 0.55 * sc;
      ctx.beginPath();
      ctx.moveTo(tp[0] - 2.3 * sc, tp[1]);
      ctx.quadraticCurveTo(tp[0] - 2.1 * sc + lean * 0.4, tp[1] - fh * 0.55, tp[0] + lean, tp[1] - fh);
      ctx.quadraticCurveTo(tp[0] + 2.1 * sc + lean * 0.4, tp[1] - fh * 0.55, tp[0] + 2.3 * sc, tp[1]);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#ffe875';
      ctx.beginPath();
      ctx.moveTo(tp[0] - 1.2 * sc, tp[1] - 0.3 * sc);
      ctx.quadraticCurveTo(tp[0] + lean * 0.5, tp[1] - fh * 0.72, tp[0] + 1.2 * sc, tp[1] - 0.3 * sc);
      ctx.closePath();
      ctx.fill();

      for (const em of ts.embers) {
        ctx.fillStyle = 'rgba(255,220,108,' + em.alpha.toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(tp[0] + em.dx * sc, tp[1] - 2.0 * sc + em.dy * sc, em.r * sc, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Волшебные золотистые искорки над раскрытой книгой на вывеске
    const sp = P(bx + L.sign.x * sc, by + L.sign.y * sc, L.sign.z * sc);
    ctx.save();
    for (const sk of st.signSparkles) {
      ctx.fillStyle = 'rgba(255,240,148,' + sk.alpha.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(sp[0] + sk.dx * sc, sp[1] + sk.dy * sc, sk.r * sc, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTelescopeAndClockAnim(ctx, P, bx, by, sc, t, L) {
    const TW = L.tower;
    const top = P(bx + TW.cx * sc, by + TW.cy * sc, TW.corniceZ * sc);
    const domeTop = P(bx + TW.cx * sc, by + TW.cy * sc, TW.domeTopZ * sc);
    const rPx = TW.r * 36 * sc;

    // 1. Крупный латунный телескоп, плавно сканирующий небо из прорези купола
    const tel = computeTelescopeState(t);
    ctx.save();
    ctx.translate(top[0] - rPx * 0.56, domeTop[1] + (top[1] - domeTop[1]) * 0.44);
    ctx.rotate(-2.46 + tel.pitch);
    ctx.scale(sc, sc);
    // крепление-лафет внутри купола
    ctx.fillStyle = '#5c4224'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(0, 0, 2.4, 0, TAU); ctx.fill(); ctx.stroke();
    // основная латунная труба телескопа (два телескопических колена)
    const ext = tel.extend;
    ctx.fillStyle = '#d69f3b'; ctx.strokeStyle = INK; ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-1.0, -2.6); ctx.lineTo(10.5, -3.2); ctx.lineTo(10.5, 3.2); ctx.lineTo(-1.0, 2.6);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // выдвижное переднее колено объектива
    ctx.fillStyle = '#ebb852';
    ctx.beginPath();
    ctx.moveTo(9.8, -3.7); ctx.lineTo(17.5 + ext, -4.4); ctx.lineTo(17.5 + ext, 4.4); ctx.lineTo(9.8, 3.7);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // световой блик вдоль латунной трубы
    ctx.strokeStyle = '#fff0b2'; ctx.lineWidth = 1.05;
    ctx.beginPath(); ctx.moveTo(0.8, -1.6); ctx.lineTo(16.0 + ext, -2.6); ctx.stroke();
    // сверкающая голубая линза объектива
    ctx.fillStyle = '#74c4f5'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
    ctx.beginPath(); ctx.ellipse(17.6 + ext, 0, 1.9, 4.1, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,' + (0.45 + tel.lensGlint * 0.5).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(17.4 + ext, -1.5, 1.1, 0, TAU); ctx.fill();
    ctx.restore();

    // 2. Бирюзовые часы на правой-передней стороне купола с живыми тикающими стрелками
    const ck = computeClockHands(t);
    const clkX = top[0] + rPx * 0.54;
    const clkY = domeTop[1] + (top[1] - domeTop[1]) * 0.56;
    const clkR = 5.2 * sc;
    ctx.save();
    ctx.translate(clkX, clkY);
    // латунная оправа-выступ
    ctx.fillStyle = '#d49d3a'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9 * sc;
    ctx.beginPath(); ctx.ellipse(0, 0, clkR * 1.12, clkR * 1.24, -0.15, 0, TAU); ctx.fill(); ctx.stroke();
    // бирюзово-мятный циферблат
    ctx.fillStyle = '#9ce6d6'; ctx.strokeStyle = '#334d48'; ctx.lineWidth = 0.65 * sc;
    ctx.beginPath(); ctx.ellipse(0, 0, clkR * 0.86, clkR * 0.96, -0.15, 0, TAU); ctx.fill(); ctx.stroke();
    // часовая и минутная стрелки
    ctx.strokeStyle = '#1f2b29'; ctx.lineCap = 'round';
    ctx.lineWidth = 1.05 * sc;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ck.hourAngle) * clkR * 0.48, Math.sin(ck.hourAngle) * clkR * 0.54); ctx.stroke();
    ctx.lineWidth = 0.8 * sc;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ck.minuteAngle) * clkR * 0.72, Math.sin(ck.minuteAngle) * clkR * 0.78); ctx.stroke();
    ctx.fillStyle = '#1f2b29';
    ctx.beginPath(); ctx.arc(0, 0, 0.75 * sc, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawSpireWeathervaneAndBookAnim(ctx, P, bx, by, sc, t, L) {
    const TW = L.tower;
    const st = computeWeathervaneAndBook(t);
    const base = P(bx + TW.cx * sc, by + TW.cy * sc, TW.domeTopZ * sc);
    const vane = P(bx + TW.cx * sc, by + TW.cy * sc, TW.vaneZ * sc);
    const book = P(bx + TW.cx * sc, by + TW.cy * sc, TW.bookZ * sc);

    ctx.save();
    // латунный шток шпиля
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4 * sc; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.lineTo(book[0], book[1] + 2.0 * sc); ctx.stroke();
    ctx.strokeStyle = '#e0ab43'; ctx.lineWidth = 1.2 * sc;
    ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.lineTo(book[0], book[1] + 2.0 * sc); ctx.stroke();

    // вращающийся золотой флюгер-стрела
    ctx.save();
    ctx.translate(vane[0], vane[1]);
    ctx.rotate(st.vaneTilt);
    const sx = (st.vaneScaleX >= 0 ? 1 : -1) * Math.max(0.24, Math.abs(st.vaneScaleX)) * sc;
    ctx.scale(sx, sc);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-8.2, 0); ctx.lineTo(7.8, 0); ctx.stroke();
    ctx.strokeStyle = '#ebb852'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(-8.2, 0); ctx.lineTo(7.8, 0); ctx.stroke();
    ctx.fillStyle = '#e5ad42'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.moveTo(-9.6, 0); ctx.lineTo(-6.0, -2.3); ctx.lineTo(-6.5, 0); ctx.lineTo(-6.0, 2.3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5.4, 0); ctx.lineTo(8.8, -2.5); ctx.lineTo(7.7, 0); ctx.lineTo(8.8, 2.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();

    // Раскрытая фиолетово-золотая книга на самой вершине шпиля
    ctx.save();
    ctx.translate(book[0], book[1] + st.bookBob * sc);
    ctx.scale(sc, sc);
    const fl = st.pageFlutter;
    // фиолетовая обложка
    ctx.fillStyle = '#7544ad'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-7.2, 1.4); ctx.lineTo(0, 3.4); ctx.lineTo(7.2, 1.4);
    ctx.lineTo(6.6, -4.6); ctx.lineTo(0, -2.4); ctx.lineTo(-6.6, -4.6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // кремовые раскрытые страницы
    ctx.fillStyle = '#f8eed4';
    ctx.beginPath();
    ctx.moveTo(-6.0, 0.5); ctx.lineTo(0, 2.2); ctx.lineTo(6.0, 0.5);
    ctx.lineTo(5.4, -5.2 - fl); ctx.lineTo(0, -3.2); ctx.lineTo(-5.4, -5.2 + fl);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // линии текста и корешок
    ctx.strokeStyle = '#9c7d52'; ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(0, -3.2); ctx.lineTo(0, 2.2);
    ctx.moveTo(-4.4, -2.6); ctx.lineTo(-1.4, -1.6);
    ctx.moveTo(-4.6, -0.9); ctx.lineTo(-1.4, 0.1);
    ctx.moveTo(1.4, -1.6); ctx.lineTo(4.4, -2.6);
    ctx.moveTo(1.4, 0.1); ctx.lineTo(4.6, -0.9);
    ctx.stroke();

    // золотистые искорки знаний, поднимающиеся от книги
    for (const sk of st.sparkles) {
      ctx.fillStyle = 'rgba(255,235,140,' + sk.alpha.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(sk.dx, -4.5 + sk.dy, sk.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }

  function drawAnim(ctx, L, bx, by, sc, t, P) {
    if (!L) return;
    const ts = computeTorchesAndSign(t);
    // 1. Тёплое пульсирующее свечение окон
    drawWindowGlowAnim(ctx, P, bx, by, sc, L, ts);
    // 2. Мерцающие факелы у входа и волшебные искорки над книгой вывески
    drawTorchesAndSignAnim(ctx, P, bx, by, sc, L, ts);
    // 3. Подвижный латунный телескоп и тикающие бирюзовые часы на куполе
    drawTelescopeAndClockAnim(ctx, P, bx, by, sc, t, L);
    // 4. Вращающийся золотой флюгер и раскрытая книга на шпиле
    drawSpireWeathervaneAndBookAnim(ctx, P, bx, by, sc, t, L);
  }

  return {
    getAcademyLayout: getAcademyLayout,
    computeTelescopeState: computeTelescopeState,
    computeClockHands: computeClockHands,
    computeWeathervaneAndBook: computeWeathervaneAndBook,
    computeTorchesAndSign: computeTorchesAndSign,
    build: buildAcademy,
    drawAnim: drawAnim
  };
});
