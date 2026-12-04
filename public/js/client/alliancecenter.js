/*
 * Королевства — детализированный и анимированный «Центр альянса».
 * Каменный зал совета на ступенчатом цоколе с фахверковыми балками,
 * круглой угловой каменной башней со шпилем и арочными бойницами,
 * синей черепичной крышей с алыми акцентными плитками,
 * парадным арочным входом с дубовыми воротами, коваными петлями и ступенями,
 * оружейной стойкой, алебардой, бочкой и двумя гербовыми щитами на фронтоне,
 * большим центральным щитом с золотым кулаком, скрещёнными мечами, копьями и развевающимися лентами,
 * мерцающими факелами у входа, колеблющимися настенными хоругвями
 * и пятью развевающимися на ветру геральдическими знамёнами на золочёных древках.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AllianceCenterArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#24150c';

  /* ======================== чистая геометрия и математика анимаций ======================== */
  function getAllianceCenterLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));

    const plinthH = 9.0;
    const wallH = 33.0 + t * 2.0;
    const wallTop = plinthH + wallH;
    const roofH = 30.5 + t * 2.0;
    const peakZ = wallTop + roofH;

    // Основной зал совета: конёк вдоль оси Y, фасад со входом смотрит на +X (вниз-вправо),
    // треугольный фронтон со щитами смотрит на +Y (вниз-влево).
    const hall = {
      x0: -0.58,
      x1: 0.56,
      y0: -0.82,
      y1: 0.78,
      plinthH: plinthH,
      wallH: wallH,
      wallTop: wallTop,
      roofH: roofH,
      peakZ: peakZ
    };
    hall.cx = (hall.x0 + hall.x1) * 0.5;
    hall.cy = (hall.y0 + hall.y1) * 0.5;

    // Каменный скошенный цоколь
    const plinth = {
      x0: hall.x0 - 0.10,
      x1: hall.x1 + 0.15,
      y0: hall.y0 - 0.10,
      y1: hall.y1 + 0.10,
      h: plinthH
    };

    // Ступени перед парадной аркой (+X фасад)
    const steps = {
      x0: plinth.x1 - 0.02,
      x1: plinth.x1 + 0.35,
      cy: hall.cy + 0.04,
      hw: 0.34,
      count: 3,
      topZ: plinthH
    };

    // Парадная арочная дверь (+X фасад)
    const door = {
      x: hall.x1,
      y: steps.cy,
      hw: 0.25,
      baseZ: plinthH,
      rectH: 15.5,
      archR: 8.8
    };

    // Круглая каменная угловая башня слева-сзади (примыкает к левому фронтону, оба окна чётко видны)
    const turret = {
      cx: -1.03,
      cy: 0.62,
      baseR: 0.38,
      shaftR: 0.33,
      galleryR: 0.39,
      spireR: 0.45,
      baseH: 12.5,
      shaftTopZ: wallTop + 1.5,
      galleryTopZ: wallTop + 20.5 + t * 1.5,
      spireTopZ: wallTop + 47.0 + t * 3.0,
      finialTopZ: wallTop + 55.0 + t * 3.0,
      poleTopZ: wallTop + 71.5 + t * 3.5
    };

    // Центральный гербовый щит на скате крыши (+X) над входом — высоко и чисто над аркой и факелами
    const emblem = {
      x: hall.x1 - 0.09,
      y: door.y - 0.02,
      z: wallTop + 14.8,
      r: 14.8 + t * 0.5
    };

    // Два геральдических щита на левой фронтонной стене (+Y)
    const gableShields = [
      { x: -0.37, y: hall.y1 + 0.015, z: plinthH + 15.0, kind: 'crest' },
      { x: 0.08, y: hall.y1 + 0.015, z: plinthH + 15.0, kind: 'fist' }
    ];

    // Две вертикальные настенные хоругви по бокам входа (+X фасад)
    const wallBanners = [
      { x: hall.x1 + 0.03, y: door.y + door.hw + 0.34, topZ: wallTop - 6.0, len: 18.5, color: 'blue', phase: 0.3 },
      { x: hall.x1 + 0.03, y: door.y - door.hw - 0.34, topZ: wallTop - 6.0, len: 18.5, color: 'red', phase: 2.1 }
    ];

    // Два горящих факела на каменных кронштейнах у арки
    const torches = [
      { x: hall.x1 + 0.06, y: door.y + door.hw + 0.14, z: plinthH + 15.6, phase: 0.0 },
      { x: hall.x1 + 0.06, y: door.y - door.hw - 0.14, z: plinthH + 15.6, phase: 2.2 }
    ];

    // 5 флагштоков с живыми развевающимися знамёнами
    const flagpoles = [
      {
        id: 'backLeft',
        x: -1.42,
        y: 0.96,
        baseZ: 0,
        topZ: 75.5 + t * 2.5,
        pedestal: true,
        dir: 1,
        flagLen: 26,
        flagH: 15,
        style: 'back',
        phase: 0.5,
        clipToTurret: true
      },
      {
        id: 'turret',
        x: turret.cx,
        y: turret.cy,
        baseZ: turret.finialTopZ,
        topZ: turret.poleTopZ,
        pedestal: false,
        dir: 1,
        flagLen: 28,
        flagH: 11.5,
        style: 'pennant',
        phase: 1.4,
        clipToTurret: false
      },
      {
        id: 'ridge',
        x: -0.22,
        y: -0.34,
        baseZ: peakZ - 14.0,
        topZ: peakZ + 41.5 + t * 3.5,
        pedestal: false,
        dir: 1,
        flagLen: 58,
        flagH: 20.0,
        style: 'twinTail',
        phase: 2.3,
        clipToTurret: false
      },
      {
        id: 'frontLeft',
        x: 0.20,
        y: 1.18,
        baseZ: 0,
        topZ: 77.5 + t * 2.5,
        pedestal: true,
        dir: -1,
        flagLen: 45,
        flagH: 17.0,
        style: 'swallowtail',
        phase: 3.1,
        clipToTurret: false
      },
      {
        id: 'rightFront',
        x: 1.24,
        y: -0.80,
        baseZ: 0,
        topZ: 76.5 + t * 2.5,
        pedestal: true,
        dir: 1,
        flagLen: 43,
        flagH: 16.5,
        style: 'swallowtail',
        phase: 4.2,
        clipToTurret: false
      }
    ];

    // Реквизит у входа
    const props = {
      weaponRack: { x: plinth.x1 + 0.02, y: door.y + door.hw + 0.24, z: plinthH },
      halberd: { x: hall.x1 + 0.06, y: door.y - door.hw - 0.19, z: plinthH },
      barrel: { x: plinth.x1 - 0.02, y: door.y - door.hw - 0.39, z: plinthH }
    };

    return {
      tier: t,
      plinth: plinth,
      hall: hall,
      steps: steps,
      door: door,
      turret: turret,
      emblem: emblem,
      gableShields: gableShields,
      wallBanners: wallBanners,
      torches: torches,
      flagpoles: flagpoles,
      props: props
    };
  }

  function computeFlagWave(t, phase, dir, len, h, segments) {
    const segs = Math.max(4, segments || 8);
    const d = dir < 0 ? -1 : 1;
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const amp = Math.pow(u, 1.15);
      // Основная бегущая волна ветра + быстрая мелкая рябь на кончике
      const wave1 = Math.sin(t * 4.4 - u * 4.6 + phase) * 3.8 * amp;
      const wave2 = Math.sin(t * 7.8 - u * 8.2 + phase * 1.7) * 1.1 * amp;
      // Естественный мягкий подъём и плавный изгиб полотнища как на референсе
      const arch = -Math.sin(u * Math.PI) * (h * 0.16) + u * u * (h * 0.12);
      const dx = d * (u * len - Math.abs(wave1) * 0.12 * u);
      const dy = arch + wave1 + wave2;
      const shade = Math.cos(t * 4.4 - u * 4.6 + phase) * 0.5 + 0.5;
      pts.push({ u: u, dx: dx, dy: dy, shade: shade });
    }
    return {
      dir: d,
      len: len,
      h: h,
      points: pts,
      tipWave: pts[segs].dy
    };
  }

  function computeTorchFlame(t, phase) {
    const f1 = Math.sin(t * 12.5 + phase);
    const f2 = Math.cos(t * 19.3 + phase * 1.9);
    const scale = 0.88 + f1 * 0.14 + f2 * 0.08;
    const sway = Math.sin(t * 9.8 + phase * 1.4) * 1.5;
    const glowAlpha = 0.24 + (f1 * 0.5 + 0.5) * 0.10;
    const embers = [];
    for (let i = 0; i < 2; i++) {
      const p = ((t * (1.15 + i * 0.35) + phase * 0.37 + i * 0.52) % 1 + 1) % 1;
      embers.push({
        dx: Math.sin(p * TAU + phase + i * 2.1) * 3.2,
        dy: -5.5 - p * 14.0,
        alpha: Math.sin(p * Math.PI) * 0.9,
        r: (1.0 - p * 0.5) * 1.15
      });
    }
    return { scale: scale, sway: sway, glowAlpha: glowAlpha, embers: embers };
  }

  function computeWallBannerSway(t, phase) {
    const sway = Math.sin(t * 2.9 + phase) * 1.85 + Math.sin(t * 5.2 + phase * 1.6) * 0.55;
    const ribbonL = Math.sin(t * 3.6 + phase) * 2.1;
    const ribbonR = Math.sin(t * 3.6 + phase + 1.3) * 2.1;
    const sheen = 0.5 + 0.5 * Math.sin(t * 2.2 + phase);
    return { sway: sway, ribbonL: ribbonL, ribbonR: ribbonR, sheen: sheen };
  }

  function computeShieldGleam(t) {
    const cycle = ((t * 0.38) % 1 + 1) % 1;
    // Короткий яркий солнечный блик, пробегающий по золотому щиту раз в ~2.6 сек
    const active = cycle < 0.34;
    const prog = active ? cycle / 0.34 : 0;
    const alpha = active ? Math.sin(prog * Math.PI) * 0.55 : 0;
    const offset = -1.2 + prog * 2.4;
    const twinkle = 0.5 + 0.5 * Math.sin(t * 4.1);
    return { active: active, progress: prog, alpha: alpha, offset: offset, twinkle: twinkle };
  }

  /* ======================== вспомогательные примитивы рисования ======================== */
  function poly(ctx, P, pts, fill, stroke, lw) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const s = P(pts[i][0], pts[i][1], pts[i][2]);
      if (i === 0) ctx.moveTo(s[0], s[1]);
      else ctx.lineTo(s[0], s[1]);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw || 1.1;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }

  function line3(ctx, P, a, b, col, lw) {
    const pa = P(a[0], a[1], a[2]);
    const pb = P(b[0], b[1], b[2]);
    ctx.strokeStyle = col;
    ctx.lineWidth = lw || 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pa[0], pa[1]);
    ctx.lineTo(pb[0], pb[1]);
    ctx.stroke();
  }

  function lerp3(a, b, k) {
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  }

  function drawIsoBox(ctx, P, x0, x1, y0, y1, z0, z1, colTop, colY, colX, lw) {
    // Левая видимая грань (+Y)
    poly(ctx, P, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], colY, INK, lw || 1.1);
    // Правая видимая грань (+X)
    poly(ctx, P, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], colX, INK, lw || 1.1);
    // Верхняя грань (+Z)
    poly(ctx, P, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], colTop, INK, lw || 1.1);
  }

  function drawAshlarFace(ctx, P, ptFn, wLen, z0, z1, rows, cols, seed, tintLight, tintDark) {
    const rowH = (z1 - z0) / rows;
    ctx.save();
    for (let r = 0; r < rows; r++) {
      const zb = z0 + r * rowH;
      const zt = zb + rowH;
      const off = (r % 2) * 0.5;
      for (let c = 0; c < cols; c++) {
        const u0 = Math.max(0, (c - off) / cols);
        const u1 = Math.min(1, (c + 1 - off) / cols);
        if (u1 - u0 < 0.04) continue;
        const h = ((r * 37 + c * 17 + seed) * 2654435761) >>> 24;
        if (h % 5 === 0) {
          poly(ctx, P, [ptFn(u0, zb), ptFn(u1, zb), ptFn(u1, zt), ptFn(u0, zt)], tintLight, null, 0);
        } else if (h % 6 === 1) {
          poly(ctx, P, [ptFn(u0, zb), ptFn(u1, zb), ptFn(u1, zt), ptFn(u0, zt)], tintDark, null, 0);
        }
      }
    }
    ctx.strokeStyle = 'rgba(42, 34, 28, 0.34)';
    ctx.lineWidth = 0.72;
    for (let r = 1; r < rows; r++) {
      const zz = z0 + r * rowH;
      const a = P.apply(null, ptFn(0, zz));
      const b = P.apply(null, ptFn(1, zz));
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
    for (let r = 0; r < rows; r++) {
      const zb = z0 + r * rowH;
      const zt = zb + rowH;
      const off = (r % 2) * 0.5;
      for (let c = 1; c <= cols; c++) {
        const u = (c - off) / cols;
        if (u <= 0.03 || u >= 0.97) continue;
        const a = P.apply(null, ptFn(u, zb));
        const b = P.apply(null, ptFn(u, zt));
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /* ======================== флагшток и постамент ======================== */
  function drawPedestal(ctx, P, x, y, z) {
    const c = P(x, y, z);
    ctx.save();
    ctx.translate(c[0], c[1]);
    // Мягкая тень под постаментом
    ctx.fillStyle = 'rgba(20, 14, 10, 0.26)';
    ctx.beginPath();
    ctx.ellipse(1.5, 2.0, 9.2, 4.4, 0, 0, TAU);
    ctx.fill();

    // Нижний каменный диск постамента
    const gBase = ctx.createLinearGradient(-8, 0, 8, 0);
    gBase.addColorStop(0, '#c2c5ca');
    gBase.addColorStop(0.45, '#9ea3aa');
    gBase.addColorStop(1, '#6f747d');
    ctx.fillStyle = gBase;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.6, 3.6, 0, 0, Math.PI);
    ctx.lineTo(-7.6, -4.2);
    ctx.ellipse(0, -4.2, 7.6, 3.6, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Коническое сужение постамента
    const gMid = ctx.createLinearGradient(-6, 0, 6, 0);
    gMid.addColorStop(0, '#d2d5da');
    gMid.addColorStop(0.5, '#adb2b9');
    gMid.addColorStop(1, '#7a808a');
    ctx.fillStyle = gMid;
    ctx.beginPath();
    ctx.moveTo(-6.2, -4.2);
    ctx.lineTo(-4.0, -11.2);
    ctx.lineTo(4.0, -11.2);
    ctx.lineTo(6.2, -4.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Верхняя шляпка и металлическая муфта
    ctx.fillStyle = '#c5c9cf';
    ctx.beginPath();
    ctx.ellipse(0, -11.2, 4.2, 2.0, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#60564d';
    ctx.fillRect(-2.4, -14.2, 4.8, 3.2);
    ctx.strokeRect(-2.4, -14.2, 4.8, 3.2);
    ctx.restore();
  }

  function drawPoleAndFinial(ctx, P, x, y, z0, z1, hasPedestal, thickness) {
    if (hasPedestal) drawPedestal(ctx, P, x, y, z0);
    const p0 = P(x, y, hasPedestal ? z0 + 12.5 : z0);
    const p1 = P(x, y, z1);
    const w = thickness || 3.4;

    ctx.save();
    // Древко с тёплым деревянным градиентом и контуром
    const grad = ctx.createLinearGradient(p0[0] - w, 0, p0[0] + w, 0);
    grad.addColorStop(0, '#9a6b3e');
    grad.addColorStop(0.45, '#724a27');
    grad.addColorStop(1, '#472c16');
    ctx.fillStyle = grad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(p0[0] - w * 0.56, p0[1]);
    ctx.lineTo(p1[0] - w * 0.42, p1[1]);
    ctx.lineTo(p1[0] + w * 0.42, p1[1]);
    ctx.lineTo(p0[0] + w * 0.56, p0[1]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Золотой наконечник-пика (навершие)
    const fx = p1[0], fy = p1[1];
    ctx.fillStyle = '#d9a42d';
    ctx.beginPath();
    ctx.ellipse(fx, fy + 1.0, w * 0.72, 1.5, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(fx, fy - 11.5);
    ctx.lineTo(fx + 3.4, fy - 2.6);
    ctx.lineTo(fx, fy + 0.5);
    ctx.lineTo(fx - 3.4, fy - 2.6);
    ctx.closePath();
    const fg = ctx.createLinearGradient(fx - 3.4, fy - 10, fx + 3.4, fy);
    fg.addColorStop(0, '#fff2a6');
    fg.addColorStop(0.45, '#e8b638');
    fg.addColorStop(1, '#9c6812');
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.stroke();

    // Центральное ребро блика на наконечнике
    ctx.strokeStyle = 'rgba(255,250,210,0.75)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(fx, fy - 10.2);
    ctx.lineTo(fx - 0.7, fy - 2.4);
    ctx.stroke();
    ctx.restore();
  }

  /* ======================== круглая каменная угловая башня ======================== */
  function drawTurret(ctx, P, L) {
    const tu = L.turret;
    const c0 = P(tu.cx, tu.cy, 0);
    const sx = c0[0], sy = c0[1];
    const rxBase = tu.baseR * 44;
    const ryBase = tu.baseR * 22;
    const rxShaft = tu.shaftR * 44;
    const ryShaft = tu.shaftR * 22;
    const rxGal = tu.galleryR * 44;
    const ryGal = tu.galleryR * 22;
    const rxSpire = tu.spireR * 44;
    const rySpire = tu.spireR * 22;

    ctx.save();
    // 1. Тень у подножия башни
    ctx.fillStyle = 'rgba(20, 14, 10, 0.24)';
    ctx.beginPath();
    ctx.ellipse(sx + 2, sy + 2, rxBase + 4, ryBase + 3, 0, 0, TAU);
    ctx.fill();

    // 2. Нижний каменный барабан (цоколь башни)
    const gDrum = ctx.createLinearGradient(sx - rxBase, 0, sx + rxBase, 0);
    gDrum.addColorStop(0, '#c0c3c7');
    gDrum.addColorStop(0.35, '#a8adb4');
    gDrum.addColorStop(0.75, '#868c94');
    gDrum.addColorStop(1, '#686d75');
    ctx.fillStyle = gDrum;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(sx, sy, rxBase, ryBase, 0, 0, Math.PI);
    ctx.lineTo(sx - rxBase, sy - tu.baseH);
    ctx.ellipse(sx, sy - tu.baseH, rxBase, ryBase, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Верхняя фаска цоколя
    ctx.fillStyle = '#d4d6d9';
    ctx.beginPath();
    ctx.ellipse(sx, sy - tu.baseH, rxBase, ryBase, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Швы камней на цоколе
    ctx.strokeStyle = 'rgba(38, 34, 30, 0.36)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(sx, sy - tu.baseH * 0.5, rxBase, ryBase, 0, 0.08, Math.PI - 0.08);
    ctx.stroke();
    for (let i = -2; i <= 2; i++) {
      const a = Math.PI * 0.5 + i * 0.45;
      const bx = sx + Math.cos(a) * rxBase;
      const by = sy + Math.sin(a) * ryBase;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx, by - tu.baseH);
      ctx.stroke();
    }

    // 3. Основной цилиндрический белый/светло-серый каменный ствол башни
    const gShaft = ctx.createLinearGradient(sx - rxShaft, 0, sx + rxShaft, 0);
    gShaft.addColorStop(0, '#ece9e1');
    gShaft.addColorStop(0.35, '#dcd8ce');
    gShaft.addColorStop(0.72, '#bab6ac');
    gShaft.addColorStop(1, '#939089');
    ctx.fillStyle = gShaft;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(sx, sy - tu.baseH, rxShaft, ryShaft, 0, 0, Math.PI);
    ctx.lineTo(sx - rxShaft, sy - tu.shaftTopZ);
    ctx.ellipse(sx, sy - tu.shaftTopZ, rxShaft, ryShaft, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Горизонтальные и вертикальные швы каменной кладки ствола
    ctx.strokeStyle = 'rgba(42, 36, 30, 0.28)';
    ctx.lineWidth = 0.7;
    const rows = 5;
    for (let r = 1; r < rows; r++) {
      const zz = tu.baseH + (tu.shaftTopZ - tu.baseH) * (r / rows);
      ctx.beginPath();
      ctx.ellipse(sx, sy - zz, rxShaft, ryShaft, 0, 0.1, Math.PI - 0.1);
      ctx.stroke();
    }
    for (let r = 0; r < rows; r++) {
      const z0 = tu.baseH + (tu.shaftTopZ - tu.baseH) * (r / rows);
      const z1 = tu.baseH + (tu.shaftTopZ - tu.baseH) * ((r + 1) / rows);
      const shift = (r % 2) * 0.26;
      for (let k = -2; k <= 2; k++) {
        const a = Math.PI * 0.5 + k * 0.48 + shift;
        if (a < 0.18 || a > Math.PI - 0.18) continue;
        const bx = sx + Math.cos(a) * rxShaft;
        const by = sy + Math.sin(a) * ryShaft;
        ctx.beginPath();
        ctx.moveTo(bx, by - z0);
        ctx.lineTo(bx, by - z1);
        ctx.stroke();
      }
    }

    // 4. Выступающий деревянно-каменный карниз (консольный пояс галереи)
    const corbelZ0 = tu.shaftTopZ - 3.5;
    const corbelZ1 = tu.shaftTopZ + 3.2;
    const gWood = ctx.createLinearGradient(sx - rxGal, 0, sx + rxGal, 0);
    gWood.addColorStop(0, '#c89a63');
    gWood.addColorStop(0.42, '#9c6e3d');
    gWood.addColorStop(0.85, '#6b4522');
    gWood.addColorStop(1, '#4c2f15');
    ctx.fillStyle = gWood;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(sx, sy - corbelZ0, rxShaft * 1.02, ryShaft * 1.02, 0, 0, Math.PI);
    ctx.lineTo(sx - rxGal, sy - corbelZ1);
    ctx.ellipse(sx, sy - corbelZ1, rxGal, ryGal, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Верхний деревянный поясок карниза
    ctx.fillStyle = '#b4864f';
    ctx.beginPath();
    ctx.ellipse(sx, sy - corbelZ1, rxGal, ryGal, 0, 0, Math.PI);
    ctx.lineTo(sx - rxGal, sy - corbelZ1 - 2.6);
    ctx.ellipse(sx, sy - corbelZ1 - 2.6, rxGal, ryGal, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 5. Верхний дозорный ярус башни с двумя арочными окнами
    const galZ0 = corbelZ1 + 2.4;
    const galZ1 = tu.galleryTopZ;
    const rxUp = rxShaft * 1.06;
    const ryUp = ryShaft * 1.06;
    ctx.fillStyle = gShaft;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(sx, sy - galZ0, rxUp, ryUp, 0, 0, Math.PI);
    ctx.lineTo(sx - rxUp, sy - galZ1);
    ctx.ellipse(sx, sy - galZ1, rxUp, ryUp, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Два арочных окна на дозорном ярусе (левое-фронтальное и правое-фронтальное, оба отчётливо видны)
    const winAngles = [Math.PI * 0.72, Math.PI * 0.43];
    for (let i = 0; i < winAngles.length; i++) {
      const a = winAngles[i];
      const wx = sx + Math.cos(a) * (rxUp * 0.94);
      const wy = sy + Math.sin(a) * (ryUp * 0.90) - (galZ0 + 2.4);
      const wh = 9.5;
      const ww = i === 0 ? 4.2 : 3.9;
      // Каменное обрамление
      ctx.fillStyle = '#bab4a6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(wx - ww - 1.2, wy + 0.8);
      ctx.lineTo(wx - ww - 1.2, wy - wh * 0.55);
      ctx.arc(wx, wy - wh * 0.55, ww + 1.2, Math.PI, 0, false);
      ctx.lineTo(wx + ww + 1.2, wy + 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Глубокий тёмный проём арки
      const wg = ctx.createLinearGradient(wx - ww, wy - wh, wx + ww, wy);
      wg.addColorStop(0, '#3a342e');
      wg.addColorStop(0.55, '#595047');
      wg.addColorStop(1, '#26201b');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(wx - ww * 0.72, wy);
      ctx.lineTo(wx - ww * 0.72, wy - wh * 0.55);
      ctx.arc(wx, wy - wh * 0.55, ww * 0.72, Math.PI, 0, false);
      ctx.lineTo(wx + ww * 0.72, wy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Каменный подоконник
      ctx.fillStyle = '#d5d0c4';
      ctx.fillRect(wx - ww - 1.6, wy - 0.2, (ww + 1.6) * 2, 1.8);
      ctx.strokeRect(wx - ww - 1.6, wy - 0.2, (ww + 1.6) * 2, 1.8);
    }

    // 6. Коническая синяя черепичная крыша шпиля башни
    const spireBaseY = sy - galZ1 + 1.5;
    const spireApexY = sy - tu.spireTopZ;
    const gSpire = ctx.createLinearGradient(sx - rxSpire, spireApexY, sx + rxSpire, spireBaseY);
    gSpire.addColorStop(0, '#5a8fd6');
    gSpire.addColorStop(0.35, '#3b6db3');
    gSpire.addColorStop(0.75, '#254a82');
    gSpire.addColorStop(1, '#18325c');

    ctx.fillStyle = gSpire;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(sx, spireApexY);
    ctx.lineTo(sx - rxSpire, spireBaseY);
    ctx.ellipse(sx, spireBaseY, rxSpire, rySpire, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Слоистые ряды синей черепицы на конусе шпиля
    const coneRows = 6;
    for (let r = 1; r < coneRows; r++) {
      const k = r / coneRows;
      const curRx = rxSpire * k;
      const curRy = rySpire * k;
      const cy = spireApexY + (spireBaseY - spireApexY) * k;
      ctx.strokeStyle = 'rgba(18, 28, 52, 0.55)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.ellipse(sx, cy, curRx, curRy, 0, 0.04, Math.PI - 0.04);
      ctx.stroke();

      // Светлый блик по верхнему краю черепиц слева
      ctx.strokeStyle = 'rgba(165, 206, 255, 0.28)';
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.ellipse(sx, cy - 0.9, curRx * 0.95, curRy * 0.95, 0, Math.PI * 0.58, Math.PI - 0.08);
      ctx.stroke();

      // Вертикальные стыки черепиц
      const prevK = (r - 1) / coneRows;
      const prevCy = spireApexY + (spireBaseY - spireApexY) * prevK;
      const tiles = Math.max(4, Math.round(k * 10));
      ctx.strokeStyle = 'rgba(18, 28, 52, 0.45)';
      ctx.lineWidth = 0.7;
      for (let j = 1; j < tiles; j++) {
        const a = Math.PI * (j / tiles) + (r % 2 ? 0.08 : -0.04);
        if (a <= 0.1 || a >= Math.PI - 0.1) continue;
        const x1 = sx + Math.cos(a) * curRx;
        const y1 = cy + Math.sin(a) * curRy;
        const x0 = sx + Math.cos(a) * (rxSpire * prevK);
        const y0 = prevCy + Math.sin(a) * (rySpire * prevK);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
    }

    // 7. Золотой конус навершия и флагшток на шпиле
    const finY0 = spireApexY + 1.5;
    const finY1 = sy - tu.finialTopZ;
    const gFin = ctx.createLinearGradient(sx - 5, finY0, sx + 5, finY0);
    gFin.addColorStop(0, '#fff2a4');
    gFin.addColorStop(0.5, '#e2ac2b');
    gFin.addColorStop(1, '#8c5d11');
    ctx.fillStyle = gFin;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(sx, finY1);
    ctx.lineTo(sx - 4.4, finY0);
    ctx.ellipse(sx, finY0, 4.4, 2.0, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Древко вымпела на вершине башни
    const pTop = sy - tu.poleTopZ;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(sx, finY1 + 1);
    ctx.lineTo(sx, pTop);
    ctx.stroke();
    ctx.strokeStyle = '#8b5e34';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(sx, finY1 + 1);
    ctx.lineTo(sx, pTop);
    ctx.stroke();

    // Золотой шарик-навершие на башенном флагштоке
    ctx.fillStyle = '#f5cb4c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(sx, pTop - 1.5, 2.3, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  /* ======================== главный зал: цоколь, ступени, стены, двери ======================== */
  function drawPlinthAndSteps(ctx, P, L) {
    const pl = L.plinth;
    const st = L.steps;

    // Контактная тень под цоколем
    poly(ctx, P, [
      [pl.x0 - 0.08, pl.y0 - 0.06, 0],
      [pl.x1 + 0.14, pl.y0 - 0.06, 0],
      [pl.x1 + 0.14, pl.y1 + 0.12, 0],
      [pl.x0 - 0.08, pl.y1 + 0.12, 0]
    ], 'rgba(18, 14, 10, 0.22)', null, 0);

    // Основной каменный цоколь
    drawIsoBox(ctx, P, pl.x0, pl.x1, pl.y0, pl.y1, 0, pl.h, '#d7d5ce', '#a9acb0', '#8d9198', 1.3);

    // Верхняя каменная кайма цоколя (выделенный карниз)
    poly(ctx, P, [[pl.x0, pl.y1, pl.h - 2.3], [pl.x1, pl.y1, pl.h - 2.3], [pl.x1, pl.y1, pl.h], [pl.x0, pl.y1, pl.h]], '#c4c6c9', INK, 0.9);
    poly(ctx, P, [[pl.x1, pl.y0, pl.h - 2.3], [pl.x1, pl.y1, pl.h - 2.3], [pl.x1, pl.y1, pl.h], [pl.x1, pl.y0, pl.h]], '#a8acb2', INK, 0.9);

    // Вертикальные швы блоков цоколя
    for (let i = 1; i <= 4; i++) {
      const xx = pl.x0 + (pl.x1 - pl.x0) * (i / 5);
      line3(ctx, P, [xx, pl.y1, 0], [xx, pl.y1, pl.h - 2.3], 'rgba(35,30,26,0.45)', 0.9);
    }
    for (let i = 1; i <= 5; i++) {
      const yy = pl.y0 + (pl.y1 - pl.y0) * (i / 6);
      line3(ctx, P, [pl.x1, yy, 0], [pl.x1, yy, pl.h - 2.3], 'rgba(35,30,26,0.45)', 0.9);
    }

    // 3 выступающие каменные ступени перед входом (+X)
    const stepD = (st.x1 - st.x0) / st.count;
    const stepH = st.topZ / st.count;
    for (let i = 0; i < st.count; i++) {
      const sx0 = st.x0 + i * stepD * 0.92;
      const sx1 = st.x0 + (i + 1) * stepD;
      const sz1 = st.topZ - i * stepH;
      const hw = st.hw + i * 0.015;
      drawIsoBox(ctx, P, sx0, sx1, st.cy - hw, st.cy + hw, 0, sz1, '#d8d5cc', '#a4a7ac', '#8a8e95', 1.15);
      // Средний шов плит ступени
      line3(ctx, P, [sx0, st.cy, sz1], [sx1, st.cy, sz1], 'rgba(38,34,30,0.35)', 0.7);
      line3(ctx, P, [sx1, st.cy, 0], [sx1, st.cy, sz1], 'rgba(38,34,30,0.35)', 0.7);
    }

    // Боковые каменные бортики ступеней
    const curbW = 0.07;
    drawIsoBox(ctx, P, st.x0, st.x1 + 0.02, st.cy + st.hw - 0.01, st.cy + st.hw + curbW, 0, st.topZ * 0.72, '#cac8c0', '#969a9f', '#7d8188', 1.1);
    drawIsoBox(ctx, P, st.x0, st.x1 + 0.02, st.cy - st.hw - curbW, st.cy - st.hw + 0.01, 0, st.topZ * 0.72, '#cac8c0', '#969a9f', '#7d8188', 1.1);
  }

  function drawHeaterShield(ctx, cx, cy, w, h, kind) {
    ctx.save();
    ctx.translate(cx, cy);
    // Тень под щитом на стене
    ctx.fillStyle = 'rgba(20, 14, 10, 0.30)';
    ctx.beginPath();
    ctx.moveTo(-w * 0.5 + 1.4, -h * 0.45 + 1.4);
    ctx.lineTo(w * 0.5 + 1.4, -h * 0.45 + 1.4);
    ctx.quadraticCurveTo(w * 0.55 + 1.4, h * 0.25 + 1.4, 1.4, h * 0.56 + 1.4);
    ctx.quadraticCurveTo(-w * 0.55 + 1.4, h * 0.25 + 1.4, -w * 0.5 + 1.4, -h * 0.45 + 1.4);
    ctx.closePath();
    ctx.fill();

    // Серебристо-стальная кайма щита
    const pathShield = (scale) => {
      const sw = w * scale, sh = h * scale;
      ctx.beginPath();
      ctx.moveTo(-sw * 0.5, -sh * 0.46);
      ctx.lineTo(sw * 0.5, -sh * 0.46);
      ctx.quadraticCurveTo(sw * 0.54, sh * 0.24, 0, sh * 0.56);
      ctx.quadraticCurveTo(-sw * 0.54, sh * 0.24, -sw * 0.5, -sh * 0.46);
      ctx.closePath();
    };

    pathShield(1.0);
    ctx.fillStyle = '#c8ccd2';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Внутреннее поле щита
    ctx.save();
    pathShield(0.82);
    ctx.clip();
    if (kind === 'crest') {
      // Красно-белый гербовый щит с серым шлемом/гербом (левый на референсе)
      ctx.fillStyle = '#b63932';
      ctx.fillRect(-w, -h, w, h * 2);
      ctx.fillStyle = '#ebe7dc';
      ctx.fillRect(0, -h, w, h * 2);
      // Тёмно-стальной гербовый шлем/знак в центре
      ctx.fillStyle = '#7e838a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(0, -1.2, w * 0.24, Math.PI, 0);
      ctx.lineTo(w * 0.22, h * 0.18);
      ctx.lineTo(0, h * 0.28);
      ctx.lineTo(-w * 0.22, h * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Сине-золотой щит с поднятым золотым кулаком (правый на референсе)
      ctx.fillStyle = '#efc547';
      ctx.fillRect(-w, -h, w, h * 2);
      ctx.fillStyle = '#2d63ad';
      ctx.fillRect(0, -h, w, h * 2);
      // Золотой кулак
      ctx.fillStyle = '#f2c144';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.roundRect(-w * 0.18, -h * 0.16, w * 0.36, h * 0.30, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-w * 0.10, h * 0.12, w * 0.20, h * 0.18);
      ctx.strokeRect(-w * 0.10, h * 0.12, w * 0.20, h * 0.18);
    }
    ctx.restore();

    pathShield(0.82);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.85;
    ctx.stroke();
    ctx.restore();
  }

  function drawHallWallsAndDoor(ctx, P, L) {
    const h = L.hall;
    const d = L.door;
    const z0 = h.plinthH;
    const z1 = h.wallTop;

    // 1. Левая фронтонная стена (+Y, светлая)
    poly(ctx, P, [[h.x0, h.y1, z0], [h.x1, h.y1, z0], [h.x1, h.y1, z1], [h.x0, h.y1, z1]], '#dfd9cd', INK, 1.3);
    drawAshlarFace(
      ctx, P,
      (u, zz) => [h.x0 + (h.x1 - h.x0) * u, h.y1 + 0.002, zz],
      h.x1 - h.x0, z0, z1, 6, 5, 11,
      'rgba(255,252,244,0.22)', 'rgba(95,90,82,0.14)'
    );

    // Треугольник фронтона (+Y)
    poly(ctx, P, [[h.x0, h.y1, z1], [h.x1, h.y1, z1], [h.cx, h.y1, h.peakZ]], '#dcd5c6', INK, 1.25);

    // Деревянный фахверк на треугольнике фронтона и стене (+Y)
    const beamCol = '#7a522e';
    const beamDark = '#4a2e17';
    const drawTimber3 = (a, b, lw) => {
      line3(ctx, P, a, b, INK, lw + 1.8);
      line3(ctx, P, a, b, beamCol, lw);
    };
    // Верхняя обвязка фронтона
    drawTimber3([h.x0, h.y1 + 0.01, z1], [h.x1, h.y1 + 0.01, z1], 3.2);
    // Центральная вертикальная стойка фронтона и диагональные подкосы
    drawTimber3([h.cx, h.y1 + 0.01, z1], [h.cx, h.y1 + 0.01, h.peakZ - 1.5], 2.5);
    const midZ = z1 + (h.peakZ - z1) * 0.48;
    drawTimber3([h.x0 + 0.24, h.y1 + 0.01, midZ], [h.x1 - 0.24, h.y1 + 0.01, midZ], 2.0);
    drawTimber3([h.cx, h.y1 + 0.01, z1 + 1.5], [h.x0 + 0.25, h.y1 + 0.01, midZ], 1.8);
    drawTimber3([h.cx, h.y1 + 0.01, z1 + 1.5], [h.x1 - 0.25, h.y1 + 0.01, midZ], 1.8);

    // Угловой передний мощный брус (+X, +Y) и левый брус (-X, +Y) с каменными тумбами
    const postW = 0.11;
    drawIsoBox(ctx, P, h.x1 - postW, h.x1 + 0.02, h.y1 - postW, h.y1 + 0.02, z0 + 6.5, z1 + 1.0, '#8d6138', '#7d5430', '#5a3a1e', 1.15);
    drawIsoBox(ctx, P, h.x1 - postW - 0.02, h.x1 + 0.04, h.y1 - postW - 0.02, h.y1 + 0.04, z0, z0 + 7.2, '#b9b8b2', '#8f939a', '#747880', 1.15);

    // 2. Передняя парадная стена (+X, слегка притенённая)
    poly(ctx, P, [[h.x1, h.y0, z0], [h.x1, h.y1, z0], [h.x1, h.y1, z1], [h.x1, h.y0, z1]], '#cbc6bc', INK, 1.3);
    drawAshlarFace(
      ctx, P,
      (u, zz) => [h.x1 + 0.002, h.y0 + (h.y1 - h.y0) * u, zz],
      h.y1 - h.y0, z0, z1, 6, 7, 29,
      'rgba(255,250,240,0.16)', 'rgba(65,60,55,0.16)'
    );

    // Правый угловой брус (+X, -Y) и верхняя карнизная балка (+X)
    drawIsoBox(ctx, P, h.x1 - postW, h.x1 + 0.02, h.y0 - 0.02, h.y0 + postW, z0 + 6.5, z1 + 1.0, '#8d6138', '#7d5430', '#5a3a1e', 1.15);
    drawIsoBox(ctx, P, h.x1 - postW - 0.02, h.x1 + 0.04, h.y0 - 0.04, h.y0 + postW + 0.02, z0, z0 + 7.2, '#b9b8b2', '#8f939a', '#747880', 1.15);
    drawTimber3([h.x1 + 0.02, h.y0, z1], [h.x1 + 0.02, h.y1, z1], 3.4);

    // Две каменные пилястры по краям фасада (держат настенные хоругви)
    const pilW = 0.095;
    for (let i = 0; i < L.wallBanners.length; i++) {
      const wb = L.wallBanners[i];
      drawIsoBox(ctx, P, h.x1 - 0.01, h.x1 + 0.06, wb.y - pilW, wb.y + pilW, z0, z1 - 1.2, '#d8d3c8', '#b8b4aa', '#a4a096', 1.0);
      // Тёплая капитель пилястры
      drawIsoBox(ctx, P, h.x1 - 0.02, h.x1 + 0.08, wb.y - pilW - 0.02, wb.y + pilW + 0.02, z1 - 3.6, z1 - 0.6, '#d9b56c', '#b78f46', '#947032', 0.95);
    }

    // 3. Два гербовых щита на левой фронтонной стене (+Y)
    for (let i = 0; i < L.gableShields.length; i++) {
      const sh = L.gableShields[i];
      const sp = P(sh.x, sh.y, sh.z);
      drawHeaterShield(ctx, sp[0], sp[1], 11.8, 15.2, sh.kind);
    }

    // 4. Парадная каменная арка и двойные дубовые двери (+X фасад)
    const ptDoor = (dy, zz) => [d.x + 0.008, d.y + dy, zz];
    const outerHW = d.hw + 0.085;
    const archBaseZ = d.baseZ + d.rectH;
    const outerPts = [ptDoor(outerHW, d.baseZ), ptDoor(outerHW, archBaseZ)];
    const stepsArc = 12;
    for (let i = 0; i <= stepsArc; i++) {
      const a = Math.PI * (i / stepsArc);
      outerPts.push(ptDoor(Math.cos(a) * outerHW, archBaseZ + Math.sin(a) * (d.archR + 3.2)));
    }
    outerPts.push(ptDoor(-outerHW, d.baseZ));
    poly(ctx, P, outerPts, '#a7a49c', INK, 1.3);

    // Клиновидные камни арки (вуссуары)
    for (let i = 1; i < stepsArc; i++) {
      const a = Math.PI * (i / stepsArc);
      const pIn = ptDoor(Math.cos(a) * d.hw, archBaseZ + Math.sin(a) * d.archR);
      const pOut = ptDoor(Math.cos(a) * outerHW, archBaseZ + Math.sin(a) * (d.archR + 3.2));
      line3(ctx, P, pIn, pOut, 'rgba(36,24,18,0.65)', 0.95);
    }
    // Горизонтальные швы боковых столбов арки
    for (let zz = d.baseZ + 4.5; zz < archBaseZ; zz += 4.5) {
      line3(ctx, P, ptDoor(d.hw, zz), ptDoor(outerHW, zz), 'rgba(36,24,18,0.55)', 0.85);
      line3(ctx, P, ptDoor(-d.hw, zz), ptDoor(-outerHW, zz), 'rgba(36,24,18,0.55)', 0.85);
    }

    // Дверной проём и двойные тёмно-дубовые створки
    const innerPts = [ptDoor(d.hw, d.baseZ), ptDoor(d.hw, archBaseZ)];
    for (let i = 0; i <= stepsArc; i++) {
      const a = Math.PI * (i / stepsArc);
      innerPts.push(ptDoor(Math.cos(a) * d.hw, archBaseZ + Math.sin(a) * d.archR));
    }
    innerPts.push(ptDoor(-d.hw, d.baseZ));
    poly(ctx, P, innerPts, '#5e3b20', INK, 1.25);

    // Верхняя глубокая тень внутри арки
    const shadowArc = [];
    for (let i = 0; i <= stepsArc; i++) {
      const a = Math.PI * (i / stepsArc);
      shadowArc.push(ptDoor(Math.cos(a) * d.hw, archBaseZ + Math.sin(a) * d.archR));
    }
    for (let i = stepsArc; i >= 0; i--) {
      const a = Math.PI * (i / stepsArc);
      shadowArc.push(ptDoor(Math.cos(a) * d.hw * 0.86, archBaseZ + Math.sin(a) * (d.archR - 2.3)));
    }
    poly(ctx, P, shadowArc, 'rgba(20,12,6,0.38)', null, 0);

    // Вертикальные доски и центральный стык створок
    for (let k = -3; k <= 3; k++) {
      const dy = (k / 4) * d.hw;
      const arcTop = archBaseZ + Math.sqrt(Math.max(0, 1 - (dy / d.hw) * (dy / d.hw))) * d.archR;
      line3(ctx, P, ptDoor(dy, d.baseZ), ptDoor(dy, arcTop), k === 0 ? INK : 'rgba(28,15,7,0.55)', k === 0 ? 1.45 : 0.75);
    }

    // Кованые чёрные петли-накладки (по 3 на каждую створку) и 2 дверных кольца
    const hingeZ = [d.baseZ + 3.8, d.baseZ + 9.2, d.baseZ + 14.5];
    for (let i = 0; i < hingeZ.length; i++) {
      const hz = hingeZ[i];
      // Левая створка (+dy)
      line3(ctx, P, ptDoor(d.hw * 0.94, hz), ptDoor(d.hw * 0.28, hz), '#2a2726', 1.9);
      const tipL = P.apply(null, ptDoor(d.hw * 0.25, hz));
      ctx.fillStyle = '#2a2726';
      ctx.beginPath(); ctx.arc(tipL[0], tipL[1], 1.5, 0, TAU); ctx.fill();
      // Правая створка (-dy)
      line3(ctx, P, ptDoor(-d.hw * 0.94, hz), ptDoor(-d.hw * 0.28, hz), '#2a2726', 1.9);
      const tipR = P.apply(null, ptDoor(-d.hw * 0.25, hz));
      ctx.beginPath(); ctx.arc(tipR[0], tipR[1], 1.5, 0, TAU); ctx.fill();
    }
    // Два кованых кольца-ручки
    const ringL = P.apply(null, ptDoor(d.hw * 0.16, d.baseZ + 7.5));
    const ringR = P.apply(null, ptDoor(-d.hw * 0.16, d.baseZ + 7.5));
    ctx.strokeStyle = '#1f1c1a';
    ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.arc(ringL[0], ringL[1], 1.8, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(ringR[0], ringR[1], 1.8, 0, TAU); ctx.stroke();

    // 5. Настенные каменные/кованые держатели для 2 факелов (сами огни рисуются в drawAnim)
    for (let i = 0; i < L.torches.length; i++) {
      const tr = L.torches[i];
      const pt = P(tr.x, tr.y, tr.z);
      ctx.save();
      ctx.translate(pt[0], pt[1]);
      // Кронштейн и чаша факела
      ctx.strokeStyle = INK;
      ctx.fillStyle = '#5c544d';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-2.0, 7.5);
      ctx.lineTo(-1.0, 1.5);
      ctx.lineTo(1.0, 1.5);
      ctx.lineTo(2.0, 7.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#7b7166';
      ctx.beginPath();
      ctx.moveTo(-3.4, -0.8);
      ctx.lineTo(3.4, -0.8);
      ctx.lineTo(2.0, 2.5);
      ctx.lineTo(-2.0, 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 6. Верхние перекладины настенных хоругвей (сами колеблющиеся полотнища — в drawAnim)
    for (let i = 0; i < L.wallBanners.length; i++) {
      const wb = L.wallBanners[i];
      const a = [wb.x + 0.01, wb.y - 0.11, wb.topZ];
      const b = [wb.x + 0.01, wb.y + 0.11, wb.topZ];
      line3(ctx, P, a, b, INK, 3.2);
      line3(ctx, P, a, b, '#d4a33a', 1.6);
    }

    // Подавляем неиспользованную переменную beamDark (используем для акцента нижней балки)
    line3(ctx, P, [h.x1 + 0.025, h.y0, z1 - 1.5], [h.x1 + 0.025, h.y1, z1 - 1.5], beamDark, 1.0);
  }

  /* ======================== реквизит у входа: стойка с оружием, алебарда, бочка ======================== */
  function drawEntranceProps(ctx, P, L) {
    const pr = L.props;

    // 1. Оружейная стойка слева от ступеней (меч и копьё)
    {
      const wr = pr.weaponRack;
      const x = wr.x, y = wr.y, z = wr.z;
      const dy = 0.14;
      // Деревянные стойки и перекладины
      const drawBar = (a, b, lw) => {
        line3(ctx, P, a, b, INK, lw + 1.5);
        line3(ctx, P, a, b, '#7d512a', lw);
      };
      drawBar([x, y - dy, z], [x, y - dy, z + 11.5], 2.0);
      drawBar([x, y + dy, z], [x, y + dy, z + 11.5], 2.0);
      drawBar([x, y - dy - 0.02, z + 9.2], [x, y + dy + 0.02, z + 9.2], 1.7);
      drawBar([x, y - dy - 0.02, z + 2.4], [x, y + dy + 0.02, z + 2.4], 1.5);

      // Стальной меч в стойке (рукоять сверху, лезвие вниз)
      const swTop = P(x + 0.03, y + 0.04, z + 14.5);
      const swBot = P(x + 0.03, y + 0.04, z + 1.2);
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(swTop[0], swTop[1] + 4.5); ctx.lineTo(swBot[0], swBot[1]); ctx.stroke();
      ctx.strokeStyle = '#cfd8e3';
      ctx.lineWidth = 2.3;
      ctx.beginPath(); ctx.moveTo(swTop[0], swTop[1] + 4.5); ctx.lineTo(swBot[0], swBot[1]); ctx.stroke();
      // Гарда и рукоять меча
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(swTop[0] - 4.2, swTop[1] + 4.4); ctx.lineTo(swTop[0] + 4.2, swTop[1] + 4.4); ctx.stroke();
      ctx.strokeStyle = '#d9a93b';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(swTop[0] - 4.0, swTop[1] + 4.4); ctx.lineTo(swTop[0] + 4.0, swTop[1] + 4.4); ctx.stroke();
      ctx.strokeStyle = '#5c381c';
      ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.moveTo(swTop[0], swTop[1] + 4.2); ctx.lineTo(swTop[0], swTop[1] + 0.4); ctx.stroke();
      ctx.fillStyle = '#e5b842';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(swTop[0], swTop[1], 1.6, 0, TAU); ctx.fill(); ctx.stroke();

      // Копьё в стойке (справа от меча)
      const spBot = P(x + 0.02, y - 0.06, z + 0.5);
      const spTop = P(x + 0.02, y - 0.06, z + 16.5);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(spBot[0], spBot[1]); ctx.lineTo(spTop[0], spTop[1]); ctx.stroke();
      ctx.strokeStyle = '#8b5c31'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(spBot[0], spBot[1]); ctx.lineTo(spTop[0], spTop[1]); ctx.stroke();
      ctx.fillStyle = '#dce3ec'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(spTop[0], spTop[1] - 6.0);
      ctx.lineTo(spTop[0] + 2.2, spTop[1] - 0.8);
      ctx.lineTo(spTop[0], spTop[1] + 1.0);
      ctx.lineTo(spTop[0] - 2.2, spTop[1] - 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 2. Прислонённая к стене алебарда справа от ступеней
    {
      const hb = pr.halberd;
      const a = P(hb.x + 0.05, hb.y - 0.05, hb.z);
      const b = P(hb.x - 0.01, hb.y + 0.02, hb.z + 18.5);
      ctx.save();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      ctx.strokeStyle = '#7e522b'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      // Стальной наконечник и секира алебарды
      ctx.fillStyle = '#cfd8e4'; ctx.strokeStyle = INK; ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(b[0], b[1] - 5.5);
      ctx.lineTo(b[0] + 2.0, b[1] - 0.5);
      ctx.lineTo(b[0] - 1.5, b[1] - 0.5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(b[0] + 0.5, b[1] + 0.5);
      ctx.quadraticCurveTo(b[0] + 6.0, b[1] + 2.2, b[0] + 4.4, b[1] + 6.4);
      ctx.lineTo(b[0] + 0.3, b[1] + 4.6);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // 3. Деревянная бочка с железными обручами на правом углу цоколя
    {
      const br = pr.barrel;
      const c = P(br.x, br.y, br.z);
      ctx.save();
      ctx.translate(c[0], c[1]);
      ctx.fillStyle = 'rgba(20,14,10,0.28)';
      ctx.beginPath(); ctx.ellipse(1.0, 1.0, 6.2, 2.8, 0, 0, TAU); ctx.fill();

      const bg = ctx.createLinearGradient(-5.5, 0, 5.5, 0);
      bg.addColorStop(0, '#ab7744');
      bg.addColorStop(0.5, '#86572d');
      bg.addColorStop(1, '#553519');
      ctx.fillStyle = bg;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-4.8, -1.2);
      ctx.quadraticCurveTo(-6.2, -5.8, -4.6, -10.5);
      ctx.lineTo(4.6, -10.5);
      ctx.quadraticCurveTo(6.2, -5.8, 4.8, -1.2);
      ctx.ellipse(0, -1.2, 4.8, 2.2, 0, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Крышка бочки
      ctx.fillStyle = '#9e6b3a';
      ctx.beginPath(); ctx.ellipse(0, -10.5, 4.6, 2.1, 0, 0, TAU); ctx.fill(); ctx.stroke();

      // Железные обручи
      ctx.strokeStyle = '#3c3b3d';
      ctx.lineWidth = 1.45;
      ctx.beginPath(); ctx.ellipse(0, -3.5, 5.3, 2.1, 0, 0.1, Math.PI - 0.1); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -8.1, 5.2, 2.0, 0, 0.1, Math.PI - 0.1); ctx.stroke();
      ctx.restore();
    }
  }

  /* ======================== синяя черепичная крыша с алыми плитками ======================== */
  function drawRoof(ctx, P, L) {
    const h = L.hall;
    const ovX = 0.12;
    const ovY = 0.08;
    const eaveZ = h.wallTop - 2.0;

    // 4 угла видимого парадного ската (+X)
    const r0 = [h.cx, h.y0 - ovY, h.peakZ];
    const r1 = [h.cx, h.y1 + ovY, h.peakZ];
    const e1 = [h.x1 + ovX, h.y1 + ovY, eaveZ];
    const e0 = [h.x1 + ovX, h.y0 - ovY, eaveZ];

    // Задний край ската (-X) слегка выглядывает у фронтона
    const b1 = [h.x0 - ovX, h.y1 + ovY, eaveZ];
    const b0 = [h.x0 - ovX, h.y0 - ovY, eaveZ];

    // Левый крайний свес (-X) на фронтоне (тонкая полоска кровли и стропило)
    poly(ctx, P, [r1, b1, [b1[0], b1[1], b1[2] - 2.6], [r1[0], r1[1], r1[2] - 2.6]], '#6b4523', INK, 1.2);
    poly(ctx, P, [r0, r1, b1, b0], '#264878', INK, 1.2);

    // Базовая подложка парадного ската (+X)
    poly(ctx, P, [r0, r1, e1, e0], '#274d84', INK, 1.4);

    // Плитки черепицы: 7 рядов × 11 столбцов + алые акцентные черепицы как на референсе
    const rows = 7;
    const cols = 11;
    const redTiles = new Set([
      '0:1', '0:9',
      '1:4',
      '2:6', '2:9',
      '3:2', '3:7',
      '4:1', '4:8',
      '5:2', '5:4', '5:9',
      '6:1', '6:7'
    ]);
    // На более высоких тирах добавляем чуть больше благородных алых плиток
    if (L.tier >= 1) {
      redTiles.add('1:8');
      redTiles.add('4:4');
    }
    if (L.tier >= 2) {
      redTiles.add('2:2');
      redTiles.add('5:6');
    }

    for (let r = 0; r < rows; r++) {
      const v0 = r / rows;
      const v1 = (r + 1) / rows;
      const stag = (r % 2) * 0.35;
      for (let c = 0; c < cols; c++) {
        const u0 = Math.max(0, (c - stag) / cols);
        const u1 = Math.min(1, (c + 1 - stag) / cols);
        if (u1 - u0 < 0.02) continue;

        const p00 = lerp3(lerp3(r0, e0, v0), lerp3(r1, e1, v0), u0);
        const p10 = lerp3(lerp3(r0, e0, v0), lerp3(r1, e1, v0), u1);
        const p11 = lerp3(lerp3(r0, e0, v1), lerp3(r1, e1, v1), u1);
        const p01 = lerp3(lerp3(r0, e0, v1), lerp3(r1, e1, v1), u0);

        const isRed = redTiles.has(r + ':' + c);
        const shadeVar = ((r * 13 + c * 7) % 3);
        let fill;
        if (isRed) {
          fill = shadeVar === 0 ? '#b63b34' : shadeVar === 1 ? '#9d2f29' : '#c6463d';
        } else {
          // Плавное высветление ближе к коньку и мягкий градиент тона плиток
          const bluePal = r < 2
            ? ['#3f74bd', '#3567ae', '#4980c9']
            : r < 5
              ? ['#3363a6', '#2b5896', '#3c6eb2']
              : ['#28508a', '#214579', '#315b98'];
          fill = bluePal[shadeVar];
        }
        poly(ctx, P, [p00, p10, p11, p01], fill, '#182438', 0.78);

        // Светлый верхний блик на плитке
        const hi0 = lerp3(p00, p01, 0.16);
        const hi1 = lerp3(p10, p11, 0.16);
        line3(ctx, P, hi0, hi1, isRed ? 'rgba(255,190,175,0.28)' : 'rgba(170,212,255,0.26)', 0.65);
      }
    }

    // Толстый деревянный карниз свеса (+X) и стропильная лобовая доска (+Y)
    poly(ctx, P, [e0, e1, [e1[0], e1[1], e1[2] - 3.4], [e0[0], e0[1], e0[2] - 3.4]], '#6b4523', INK, 1.3);
    poly(ctx, P, [r1, e1, [e1[0], e1[1], e1[2] - 3.4], [r1[0], r1[1], r1[2] - 3.4]], '#8c5e34', INK, 1.3);

    // Мощная деревянная коньковая балка с фаской
    const rgTop0 = [r0[0], r0[1], r0[2] + 3.8];
    const rgTop1 = [r1[0], r1[1], r1[2] + 3.8];
    const rgR0 = [r0[0] + 0.06, r0[1], r0[2] + 1.0];
    const rgR1 = [r1[0] + 0.06, r1[1], r1[2] + 1.0];
    const rgL0 = [r0[0] - 0.06, r0[1], r0[2] + 1.0];
    const rgL1 = [r1[0] - 0.06, r1[1], r1[2] + 1.0];

    poly(ctx, P, [rgTop0, rgTop1, rgR1, rgR0], '#8d5f35', INK, 1.25);
    poly(ctx, P, [rgL0, rgL1, rgTop1, rgTop0], '#b27f4d', INK, 1.25);
    // Торцевая грань коньковой балки (+Y)
    poly(ctx, P, [rgL1, rgTop1, rgR1, [r1[0], r1[1], r1[2] - 1.5]], '#cfa06a', INK, 1.2);
  }

  /* ======================== центральный гербовый щит с кулаком и копьями на крыше ======================== */
  function drawRoofCrestStatic(ctx, P, L) {
    const em = L.emblem;
    const c = P(em.x, em.y, em.z);
    const r = em.r;

    ctx.save();
    ctx.translate(c[0], c[1]);

    // 1. Два скрещённых копья за щитом (наконечники выступают сверху слева и справа)
    const spearLen = r * 1.65;
    for (let s = -1; s <= 1; s += 2) {
      ctx.save();
      ctx.rotate(s * 0.72);
      // Древко
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(0, spearLen * 0.72); ctx.lineTo(0, -spearLen * 0.82); ctx.stroke();
      ctx.strokeStyle = '#8b5c30';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, spearLen * 0.72); ctx.lineTo(0, -spearLen * 0.82); ctx.stroke();
      // Стальной ромбовидный наконечник копья
      ctx.fillStyle = '#dde5f0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(0, -spearLen * 1.18);
      ctx.lineTo(3.4, -spearLen * 0.80);
      ctx.lineTo(0, -spearLen * 0.68);
      ctx.lineTo(-3.4, -spearLen * 0.80);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 2. Тень под круглым щитом на скате крыши
    ctx.fillStyle = 'rgba(18, 12, 8, 0.34)';
    ctx.beginPath();
    ctx.ellipse(1.5, 2.8, r * 0.96, r * 1.04, 0, 0, TAU);
    ctx.fill();

    // 3. Внешнее стальное кованое кольцо щита (слегка изометрически вытянутое)
    ctx.save();
    ctx.scale(0.92, 1.02);

    const gRim = ctx.createLinearGradient(-r, -r, r, r);
    gRim.addColorStop(0, '#dde2ea');
    gRim.addColorStop(0.45, '#9ea5b0');
    gRim.addColorStop(1, '#5c626d');
    ctx.fillStyle = gRim;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Декоративные заклёпки по стальному ободу (золотые на тире 2)
    const rimR = r * 0.89;
    ctx.fillStyle = L.tier >= 2 ? '#f5cb4d' : '#cfd6df';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.15;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * rimR, Math.sin(a) * rimR, 1.15, 0, TAU);
      ctx.fill();
    }

    // 4. Внутреннее поле круглого щита: сине-красное деление на 4 сектора как на референсе
    const innerR = r * 0.78;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, TAU);
    ctx.clip();

    // Верхний-левый и нижний-правый: кобальтово-синие; верхний-правый и нижний-левый: алые
    ctx.fillStyle = '#2d66b6';
    ctx.fillRect(-innerR, -innerR, innerR, innerR);
    ctx.fillRect(0, 0, innerR, innerR);
    ctx.fillStyle = '#ba352d';
    ctx.fillRect(0, -innerR, innerR, innerR);
    ctx.fillRect(-innerR, 0, innerR, innerR);

    // Лёгкий диагональный объёмный градиент по полю щита
    const gField = ctx.createRadialGradient(-innerR * 0.3, -innerR * 0.3, 1, 0, 0, innerR * 1.15);
    gField.addColorStop(0, 'rgba(255,255,255,0.22)');
    gField.addColorStop(0.65, 'rgba(0,0,0,0)');
    gField.addColorStop(1, 'rgba(12,10,16,0.34)');
    ctx.fillStyle = gField;
    ctx.fillRect(-innerR, -innerR, innerR * 2, innerR * 2);
    ctx.restore();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, TAU);
    ctx.stroke();

    // 5. Два скрещённых золотых меча за центральным щитком
    for (let s = -1; s <= 1; s += 2) {
      ctx.save();
      ctx.rotate(s * 0.72);
      // Клинок
      ctx.fillStyle = '#f3ca4c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, -innerR * 0.92);
      ctx.lineTo(2.0, -innerR * 0.68);
      ctx.lineTo(1.6, innerR * 0.56);
      ctx.lineTo(-1.6, innerR * 0.56);
      ctx.lineTo(-2.0, -innerR * 0.68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Гарда
      ctx.fillStyle = '#d99b22';
      ctx.fillRect(-4.0, innerR * 0.42, 8.0, 2.0);
      ctx.strokeRect(-4.0, innerR * 0.42, 8.0, 2.0);
      // Навершие рукояти
      ctx.beginPath();
      ctx.arc(0, innerR * 0.74, 1.6, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 6. Центральный малый золотой щиток с поднятым золотым кулаком (символ альянса!)
    const sw = r * 0.56;
    const sh = r * 0.64;
    ctx.fillStyle = '#336db8';
    ctx.strokeStyle = '#f6cc4c';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-sw * 0.5, -sh * 0.45);
    ctx.lineTo(sw * 0.5, -sh * 0.45);
    ctx.quadraticCurveTo(sw * 0.54, sh * 0.22, 0, sh * 0.55);
    ctx.quadraticCurveTo(-sw * 0.54, sh * 0.22, -sw * 0.5, -sh * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Поднятый золотой кулак
    const gFist = ctx.createLinearGradient(-4, -5, 4, 5);
    gFist.addColorStop(0, '#fff09c');
    gFist.addColorStop(0.5, '#e8b331');
    gFist.addColorStop(1, '#a66d14');
    ctx.fillStyle = gFist;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.95;
    // Запястье
    ctx.beginPath();
    ctx.roundRect(-2.6, 1.5, 5.2, 4.4, 1.2);
    ctx.fill();
    ctx.stroke();
    // Сжатые пальцы (кулак)
    ctx.beginPath();
    ctx.roundRect(-4.4, -4.6, 8.8, 6.8, 2.4);
    ctx.fill();
    ctx.stroke();
    // Прорисовка костяшек и большого пальца
    ctx.strokeStyle = 'rgba(65,36,10,0.65)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(-1.8, -4.2); ctx.lineTo(-1.8, -1.0);
    ctx.moveTo(0.4, -4.2); ctx.lineTo(0.4, -1.0);
    ctx.moveTo(2.4, -4.0); ctx.lineTo(2.4, -1.0);
    ctx.moveTo(-4.0, -0.4); ctx.lineTo(1.5, -0.4);
    ctx.stroke();

    ctx.restore();
    ctx.restore();
  }

  /* ======================== живая анимация: знамёна, ленты, факелы, блик ======================== */
  function drawWavingFlag(ctx, anchorX, anchorY, wave, style, scale) {
    const sc = scale || 1;
    const pts = wave.points;
    const n = pts.length - 1;
    const h = wave.h * sc;
    const d = wave.dir;

    ctx.save();
    ctx.translate(anchorX, anchorY);

    // Строим верхнюю и нижнюю кромки полотнища
    const topPts = [];
    const botPts = [];
    for (let i = 0; i <= n; i++) {
      const u = pts[i].u;
      const x = pts[i].dx * sc;
      const y = pts[i].dy * sc;
      const taper = style === 'pennant' ? (1 - u * 0.62) : (1 - u * 0.10);
      topPts.push([x, y]);
      botPts.push([x, y + h * taper]);
    }

    const traceFlagPath = (inset) => {
      const ins = inset || 0;
      ctx.beginPath();
      ctx.moveTo(topPts[0][0], topPts[0][1] + ins);
      for (let i = 1; i <= n; i++) {
        ctx.lineTo(topPts[i][0] - d * ins * (i === n ? 0.8 : 0), topPts[i][1] + ins);
      }
      if (style === 'swallowtail' || style === 'twinTail') {
        const notchU = style === 'twinTail' ? 0.72 : 0.80;
        const notchIdx = Math.min(n - 1, Math.max(1, Math.round(notchU * n)));
        const nx = (topPts[notchIdx][0] + botPts[notchIdx][0]) * 0.5;
        const ny = (topPts[notchIdx][1] + botPts[notchIdx][1]) * 0.5;
        ctx.lineTo(nx - d * ins * 0.4, ny);
      }
      for (let i = n; i >= 0; i--) {
        ctx.lineTo(botPts[i][0] - d * ins * (i === n ? 0.8 : 0), botPts[i][1] - ins);
      }
      ctx.closePath();
    };

    // 1. Внешняя алая геральдическая кайма полотнища
    traceFlagPath(0);
    ctx.fillStyle = '#b4352e';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(0.85, 1.2 * sc);
    ctx.lineJoin = 'round';
    ctx.stroke();

    // 2. Внутреннее кобальтово-синее полотнище
    const borderW = Math.max(1.4, (style === 'pennant' ? 2.0 : 2.7) * sc);
    ctx.save();
    traceFlagPath(borderW);
    ctx.fillStyle = '#2d63ad';
    ctx.fill();
    ctx.clip();

    // Тонкая золотая внутренняя нить
    traceFlagPath(borderW + 0.4 * sc);
    ctx.strokeStyle = 'rgba(244, 206, 98, 0.52)';
    ctx.lineWidth = Math.max(0.5, 0.8 * sc);
    ctx.stroke();

    // 3. Золотая геральдическая эмблема (меч и звёздочка/лилия), движущаяся вместе со складкой флага
    if (style === 'swallowtail' || style === 'twinTail') {
      const midIdx = Math.round(n * 0.44);
      const ex = (topPts[midIdx][0] + botPts[midIdx][0]) * 0.5;
      const ey = (topPts[midIdx][1] + botPts[midIdx][1]) * 0.5;
      const prevIdx = Math.max(0, midIdx - 1);
      const nextIdx = Math.min(n, midIdx + 1);
      const slope = Math.atan2(
        topPts[nextIdx][1] - topPts[prevIdx][1],
        (topPts[nextIdx][0] - topPts[prevIdx][0]) * d
      ) * d;

      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(slope * 0.75 + d * 0.45);
      const sLen = h * 0.34;
      // Золотой меч
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(1.2, 2.2 * sc);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -sLen); ctx.lineTo(0, sLen); ctx.stroke();
      ctx.strokeStyle = '#f2c44a';
      ctx.lineWidth = Math.max(0.7, 1.3 * sc);
      ctx.beginPath(); ctx.moveTo(0, -sLen); ctx.lineTo(0, sLen); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-sLen * 0.45, sLen * 0.36); ctx.lineTo(sLen * 0.45, sLen * 0.36); ctx.stroke();
      ctx.restore();

      // Маленькая золотая четырёхлучевая звезда ближе к кончику
      const stIdx = Math.round(n * 0.68);
      const stX = (topPts[stIdx][0] + botPts[stIdx][0]) * 0.5;
      const stY = (topPts[stIdx][1] + botPts[stIdx][1]) * 0.5 + h * 0.08;
      ctx.fillStyle = '#f4cb54';
      const sr = Math.max(1.0, 2.0 * sc);
      ctx.beginPath();
      ctx.moveTo(stX, stY - sr);
      ctx.lineTo(stX + sr * 0.4, stY - sr * 0.4);
      ctx.lineTo(stX + sr, stY);
      ctx.lineTo(stX + sr * 0.4, stY + sr * 0.4);
      ctx.lineTo(stX, stY + sr);
      ctx.lineTo(stX - sr * 0.4, stY + sr * 0.4);
      ctx.lineTo(stX - sr, stY);
      ctx.lineTo(stX - sr * 0.4, stY - sr * 0.4);
      ctx.closePath();
      ctx.fill();
    }

    // 4. Светотеневые складки от волны ветра
    for (let i = 0; i < n; i++) {
      const sh = pts[i].shade;
      const alpha = Math.abs(sh - 0.5) * 0.42;
      if (alpha < 0.02) continue;
      ctx.fillStyle = sh > 0.5
        ? 'rgba(185, 220, 255, ' + (alpha * 0.55).toFixed(3) + ')'
        : 'rgba(12, 20, 42, ' + (alpha * 0.95).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(topPts[i][0], topPts[i][1]);
      ctx.lineTo(topPts[i + 1][0], topPts[i + 1][1]);
      ctx.lineTo(botPts[i + 1][0], botPts[i + 1][1]);
      ctx.lineTo(botPts[i][0], botPts[i][1]);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Колечки крепления ткани к древку
    ctx.strokeStyle = '#d4a33a';
    ctx.lineWidth = Math.max(0.8, 1.3 * sc);
    ctx.beginPath();
    ctx.moveTo(-1.2 * sc, 1.5 * sc); ctx.lineTo(1.2 * sc, 1.5 * sc);
    ctx.moveTo(-1.2 * sc, h - 1.8 * sc); ctx.lineTo(1.2 * sc, h - 1.8 * sc);
    ctx.stroke();

    ctx.restore();
  }

  function drawWallBannerAnim(ctx, P, wb, bx, by, sc, swayState) {
    const pTop = P(bx + wb.x * sc, by + wb.y * sc, wb.topZ * sc);
    const sw = swayState.sway * sc;
    const bw = 4.6 * sc;
    const bh = wb.len * sc;
    const isBlue = wb.color === 'blue';

    ctx.save();
    ctx.translate(pTop[0], pTop[1]);

    // Мягкая тень на стене
    ctx.fillStyle = 'rgba(20, 14, 10, 0.25)';
    ctx.beginPath();
    ctx.moveTo(-bw + 1.2 * sc, 1.2 * sc);
    ctx.lineTo(bw + 1.2 * sc, 1.2 * sc);
    ctx.quadraticCurveTo(bw + sw * 0.4 + 1.2 * sc, bh * 0.55, bw + sw + 1.2 * sc, bh);
    ctx.lineTo(sw + 1.2 * sc, bh - 4.4 * sc);
    ctx.lineTo(-bw + sw + 1.2 * sc, bh);
    ctx.quadraticCurveTo(-bw + sw * 0.4 + 1.2 * sc, bh * 0.55, -bw + 1.2 * sc, 1.2 * sc);
    ctx.closePath();
    ctx.fill();

    // Полотнище ласточкиного хвоста
    const traceVert = (shrink) => {
      const w = bw - shrink;
      const topY = shrink * 0.6;
      const botY = bh - shrink * 1.1;
      ctx.beginPath();
      ctx.moveTo(-w, topY);
      ctx.lineTo(w, topY);
      ctx.quadraticCurveTo(w + sw * 0.42, bh * 0.55, w + sw, botY);
      ctx.lineTo(sw, botY - 4.2 * sc);
      ctx.lineTo(-w + sw, botY);
      ctx.quadraticCurveTo(-w + sw * 0.42, bh * 0.55, -w, topY);
      ctx.closePath();
    };

    traceVert(0);
    ctx.fillStyle = '#d9ae42';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(0.75, 1.1 * sc);
    ctx.stroke();

    traceVert(1.15 * sc);
    ctx.fillStyle = isBlue ? '#2f65b0' : '#b2332c';
    ctx.fill();

    // Блик ткани
    ctx.fillStyle = 'rgba(255,255,255,' + (0.08 + swayState.sheen * 0.12).toFixed(3) + ')';
    ctx.beginPath();
    ctx.moveTo(-bw * 0.45, 2 * sc);
    ctx.lineTo(-bw * 0.05, 2 * sc);
    ctx.lineTo(-bw * 0.05 + sw * 0.7, bh * 0.72);
    ctx.lineTo(-bw * 0.45 + sw * 0.7, bh * 0.72);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawMantlingRibbonsAndGleam(ctx, P, L, bx, by, sc, swayState, gleam) {
    const em = L.emblem;
    const c = P(bx + em.x * sc, by + em.y * sc, em.z * sc);
    const r = em.r * sc;

    ctx.save();
    ctx.translate(c[0], c[1]);

    // Две симметричные красно-синие развевающиеся геральдические ленты по бокам круглого щита
    // Компактно обрамляют щит над карнизом, оставляя факелы и настенные хоругви полностью открытыми
    for (let side = -1; side <= 1; side += 2) {
      const fl = (side < 0 ? swayState.ribbonL : swayState.ribbonR) * sc;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(side * r * 0.84, -r * 0.56);
      ctx.quadraticCurveTo(side * (r * 1.32 + fl * 0.35), -r * 0.28, side * (r * 1.18) + fl * 0.6, r * 0.25);
      ctx.quadraticCurveTo(side * (r * 1.08) + fl * 0.85, r * 0.72, side * (r * 0.86) + fl * 0.95, r * 1.05);
      ctx.lineTo(side * (r * 0.66) + fl * 0.78, r * 0.82);
      ctx.lineTo(side * (r * 0.54) + fl * 0.62, r * 0.98);
      ctx.quadraticCurveTo(side * (r * 0.78) + fl * 0.30, r * 0.45, side * r * 0.78, -r * 0.18);
      ctx.closePath();
      ctx.fillStyle = '#b9362e';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(0.8, 1.15 * sc);
      ctx.stroke();

      // Внутренняя кобальтово-синяя полоса ленты
      ctx.beginPath();
      ctx.moveTo(side * r * 0.86, -r * 0.44);
      ctx.quadraticCurveTo(side * (r * 1.18 + fl * 0.30), -r * 0.16, side * (r * 1.04) + fl * 0.55, r * 0.28);
      ctx.quadraticCurveTo(side * (r * 0.94) + fl * 0.72, r * 0.65, side * (r * 0.78) + fl * 0.82, r * 0.86);
      ctx.lineTo(side * (r * 0.68) + fl * 0.52, r * 0.70);
      ctx.quadraticCurveTo(side * (r * 0.84) + fl * 0.30, r * 0.34, side * r * 0.82, -r * 0.18);
      ctx.closePath();
      ctx.fillStyle = '#2d66b6';
      ctx.fill();
      ctx.restore();
    }

    // Солнечный металлический блик, пробегающий по центральному щиту
    if (gleam.active && gleam.alpha > 0.01) {
      ctx.save();
      ctx.scale(0.92, 1.02);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, TAU);
      ctx.clip();

      const gx = gleam.offset * r;
      const grad = ctx.createLinearGradient(gx - r * 0.38, -r, gx + r * 0.38, r);
      grad.addColorStop(0, 'rgba(255,248,200,0)');
      grad.addColorStop(0.5, 'rgba(255,250,215,' + gleam.alpha.toFixed(3) + ')');
      grad.addColorStop(1, 'rgba(255,248,200,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawTorchAnim(ctx, P, tr, bx, by, sc, fl) {
    const pt = P(bx + tr.x * sc, by + tr.y * sc, tr.z * sc);
    const fx = pt[0], fy = pt[1] - 1.2 * sc;

    ctx.save();
    // Тёплое пульсирующее освещение каменной арки и стен
    const glowR = 19.5 * sc * (0.94 + fl.scale * 0.08);
    const grad = ctx.createRadialGradient(fx, fy - 3 * sc, 0, fx, fy - 3 * sc, glowR);
    grad.addColorStop(0, 'rgba(255, 195, 78, ' + fl.glowAlpha.toFixed(3) + ')');
    grad.addColorStop(0.55, 'rgba(255, 130, 34, ' + (fl.glowAlpha * 0.42).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(255, 95, 20, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(fx, fy - 3 * sc, glowR, 0, TAU);
    ctx.fill();

    // Внешний оранжево-красный язык пламени
    const hOut = 10.8 * sc * fl.scale;
    const wOut = 3.9 * sc;
    const sway = fl.sway * sc;
    ctx.fillStyle = '#f26b1d';
    ctx.beginPath();
    ctx.moveTo(fx - wOut, fy + 0.5 * sc);
    ctx.quadraticCurveTo(fx - wOut * 1.15, fy - hOut * 0.45, fx + sway, fy - hOut);
    ctx.quadraticCurveTo(fx + wOut * 1.15, fy - hOut * 0.45, fx + wOut, fy + 0.5 * sc);
    ctx.closePath();
    ctx.fill();

    // Средний золотисто-жёлтый язык
    const hMid = 7.8 * sc * fl.scale;
    const wMid = 2.6 * sc;
    ctx.fillStyle = '#ffd147';
    ctx.beginPath();
    ctx.moveTo(fx - wMid, fy + 0.2 * sc);
    ctx.quadraticCurveTo(fx - wMid * 0.9, fy - hMid * 0.45, fx + sway * 0.72, fy - hMid);
    ctx.quadraticCurveTo(fx + wMid * 0.9, fy - hMid * 0.45, fx + wMid, fy + 0.2 * sc);
    ctx.closePath();
    ctx.fill();

    // Белое горячее ядро
    ctx.fillStyle = '#fff9d6';
    ctx.beginPath();
    ctx.ellipse(fx + sway * 0.2, fy - 2.4 * sc, 1.35 * sc, 2.4 * sc * fl.scale, 0, 0, TAU);
    ctx.fill();

    // Взлетающие искорки
    for (let i = 0; i < fl.embers.length; i++) {
      const em = fl.embers[i];
      if (em.alpha <= 0.04) continue;
      ctx.fillStyle = 'rgba(255, 218, 102, ' + em.alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(fx + em.dx * sc, fy + em.dy * sc, Math.max(0.6, em.r * sc), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSparkleTwinkle(ctx, x, y, r, alpha) {
    if (alpha < 0.08) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(255, 250, 210, ' + alpha.toFixed(3) + ')';
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.24, -r * 0.24);
    ctx.lineTo(r, 0);
    ctx.lineTo(r * 0.24, r * 0.24);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.24, r * 0.24);
    ctx.lineTo(-r, 0);
    ctx.lineTo(-r * 0.24, -r * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* ======================== публичная сборка спрайта и анимации ======================== */
  function build(tier, mat, helpers) {
    const P = helpers.P;
    const custom = helpers.custom;
    const L = getAllianceCenterLayout(tier);
    const prims = [];

    // 1. Задний левый флагшток и задняя мачта конька (рисуются за башней и крышей)
    prims.push(custom(-1.6, -1.6, 0, function (ctx) {
      const fpBack = L.flagpoles[0];
      drawPoleAndFinial(ctx, P, fpBack.x, fpBack.y, fpBack.baseZ, fpBack.topZ, true, 3.3);
      const fpRidge = L.flagpoles[2];
      drawPoleAndFinial(ctx, P, fpRidge.x, fpRidge.y, fpRidge.baseZ, fpRidge.topZ, false, 3.8);
    }));

    // 2. Круглая угловая каменная башня слева-сзади
    prims.push(custom(-0.85, 0.35, 1, function (ctx) {
      drawTurret(ctx, P, L);
    }));

    // 3. Каменный цоколь и ступени основного зала
    prims.push(custom(-0.2, 0.0, 2, function (ctx) {
      drawPlinthAndSteps(ctx, P, L);
    }));

    // 4. Основной зал: каменные стены, фахверк, фронтонные щиты, арка, дубовые двери
    prims.push(custom(0.05, 0.05, 10, function (ctx) {
      drawHallWallsAndDoor(ctx, P, L);
    }));

    // 5. Синяя черепичная крыша с алыми плитками и центральным гербовым щитом
    prims.push(custom(0.25, 0.10, 38, function (ctx) {
      drawRoof(ctx, P, L);
      drawRoofCrestStatic(ctx, P, L);
    }));

    // 6. Реквизит у входа (оружейная стойка, алебарда, бочка)
    prims.push(custom(0.82, 0.35, 12, function (ctx) {
      drawEntranceProps(ctx, P, L);
    }));

    // 7. Передний левый и правый флагштоки на каменных постаментах
    prims.push(custom(1.25, 1.25, 42, function (ctx) {
      const fpFrontLeft = L.flagpoles[3];
      const fpRight = L.flagpoles[4];
      drawPoleAndFinial(ctx, P, fpFrontLeft.x, fpFrontLeft.y, fpFrontLeft.baseZ, fpFrontLeft.topZ, true, 3.5);
      drawPoleAndFinial(ctx, P, fpRight.x, fpRight.y, fpRight.baseZ, fpRight.topZ, true, 3.5);
    }));

    return {
      prims: prims,
      flags: [],
      smoke: [],
      alliancecenters: [L],
      actors: [{ x: 0.92, y: 0.95, act: 'guard' }]
    };
  }

  function drawAnim(ctx, L, bx, by, sc, t, P) {
    const swayL = computeWallBannerSway(t, L.wallBanners[0].phase);
    const swayR = computeWallBannerSway(t, L.wallBanners[1].phase);
    const gleam = computeShieldGleam(t);

    // 1. Задний левый флаг — обрезается строго по левому краю круглой башни,
    //    чтобы полотнище реалистично развевалось ЗА башней!
    {
      const fp = L.flagpoles[0];
      const anchor = P(bx + fp.x * sc, by + fp.y * sc, (fp.topZ - 5.0) * sc);
      const turretCenter = P(bx + L.turret.cx * sc, by + L.turret.cy * sc, 0);
      const turretLeftX = turretCenter[0] - L.turret.shaftR * 44 * sc;
      const wave = computeFlagWave(t, fp.phase, fp.dir, fp.flagLen, fp.flagH, 6);
      ctx.save();
      ctx.beginPath();
      ctx.rect(anchor[0] - 8 * sc, anchor[1] - 20 * sc, Math.max(2, turretLeftX - anchor[0] + 10 * sc), 55 * sc);
      ctx.clip();
      drawWavingFlag(ctx, anchor[0] + 1.5 * sc, anchor[1], wave, fp.style, sc);
      ctx.restore();
    }

    // 2. Две вертикальные настенные хоругви у входа (синяя слева, алая справа)
    drawWallBannerAnim(ctx, P, L.wallBanners[0], bx, by, sc, swayL);
    drawWallBannerAnim(ctx, P, L.wallBanners[1], bx, by, sc, swayR);

    // 3. Два горящих факела с живым пламенем, искрами и тёплой подсветкой арки
    for (let i = 0; i < L.torches.length; i++) {
      const tr = L.torches[i];
      const fl = computeTorchFlame(t, tr.phase);
      drawTorchAnim(ctx, P, tr, bx, by, sc, fl);
    }

    // 4. Развевающиеся красно-синие ленты по бокам щита крыши + солнечный блик на щите
    drawMantlingRibbonsAndGleam(ctx, P, L, bx, by, sc, swayL, gleam);

    // 5. Вымпел на шпиле башни и главное большое знамя на коньке крыши
    for (const idx of [1, 2, 3, 4]) {
      const fp = L.flagpoles[idx];
      const topOffset = fp.style === 'pennant' ? 2.5 : fp.style === 'twinTail' ? 5.2 : 5.0;
      const anchor = P(bx + fp.x * sc, by + fp.y * sc, (fp.topZ - topOffset) * sc);
      const wave = computeFlagWave(t, fp.phase, fp.dir, fp.flagLen, fp.flagH, fp.style === 'twinTail' ? 9 : 7);
      drawWavingFlag(ctx, anchor[0] + fp.dir * 1.4 * sc, anchor[1], wave, fp.style, sc);
    }

    // 6. Лёгкий солнечный блеск на золотом навершии шпиля башни и главной мачты
    const spireTip = P(bx + L.turret.cx * sc, by + L.turret.cy * sc, (L.turret.finialTopZ - 2.0) * sc);
    drawSparkleTwinkle(ctx, spireTip[0], spireTip[1], 4.2 * sc, gleam.twinkle * 0.65);

    const ridgeTip = P(bx + L.flagpoles[2].x * sc, by + L.flagpoles[2].y * sc, (L.flagpoles[2].topZ + 6.5) * sc);
    drawSparkleTwinkle(ctx, ridgeTip[0], ridgeTip[1], 4.6 * sc, (1 - gleam.twinkle) * 0.6);
  }

  return {
    getAllianceCenterLayout: getAllianceCenterLayout,
    computeFlagWave: computeFlagWave,
    computeTorchFlame: computeTorchFlame,
    computeWallBannerSway: computeWallBannerSway,
    computeShieldGleam: computeShieldGleam,
    build: build,
    drawAnim: drawAnim
  };
});
