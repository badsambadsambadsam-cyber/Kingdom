/*
 * Королевства — детализированная и анимированная «Осадная мастерская».
 * Каменно-фахверковый цех инженеров с дымящей кузней, крытой сборочной площадкой,
 * действующим противовесным требушетом (плавный взвод, покачивание противовеса и взмах рычага),
 * вращающимся воротом, сложенными каменными ядрами, запасными колёсами, брёвнами и знамёнами.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SiegeWorkshopArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#24140b';

  function getSiegeLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));
    const wallH1 = 19.5 + t * 1.5;
    const wallH2 = 12.0 + t * 1.4;
    const wallTop = wallH1 + wallH2;
    const roofH = 17.5 + t * 1.8;
    const peakZ = wallTop + roofH;

    // Главный цех (задне-левая часть)
    const hall = {
      x0: -1.16, x1: -0.18,
      y0: -1.04, y1: -0.22,
      wallH1: wallH1, wallH2: wallH2, wallTop: wallTop,
      roofH: roofH, peakZ: peakZ
    };
    hall.cx = (hall.x0 + hall.x1) * 0.5;
    hall.cy = (hall.y0 + hall.y1) * 0.5;

    // Кузнечная труба на заднем скате цеха
    const chimney = {
      x: -0.94, y: -0.84,
      baseZ: wallTop + 5.0,
      topZ: peakZ + 13.5 + t * 2.5
    };

    // Открытый сборочный навес справа-сзади от цеха
    const gantry = {
      x0: -0.14, x1: 0.88,
      y0: -0.98, y1: -0.16,
      hFront: 23.5 + t * 1.5,
      hBack: 29.5 + t * 1.8
    };

    // Боевой требушет на передней платформе двора
    const trebuchet = {
      cx: 0.42,
      cy: 0.48,
      baseZ: 2.2,
      pivotZ: 31.0 + t * 2.6,
      armBackLen: 16.0 + t * 1.1,
      armFrontLen: 29.0 + t * 2.2,
      armored: t >= 2
    };

    // Плотник-инженер у заготовки тарана слева на переднем плане
    const carpenter = {
      x: -0.58,
      y: 0.52
    };

    // Очаг ковки металлических деталей + 2 фонаря
    const forge = { x: -0.18, y: -0.44, z: 6.0 };
    const lanterns = [
      { x: -0.14, y: -0.22, z: wallH1 - 1.5 },
      { x: 0.86, y: -0.16, z: gantry.hFront - 2.5 }
    ];

    // Флагшток мастерской
    const banner = {
      x: hall.x1 - 0.06,
      y: hall.cy,
      baseZ: peakZ + 0.5,
      topZ: peakZ + 22.0 + t * 3.0
    };

    const palettes = [
      {
        roofMain: '#7d5636', roofLit: '#996c45', roofDark: '#5b3c22',
        stone: '#918a7e', stoneDark: '#726b60', plaster: '#dfd2b8',
        timber: '#5a3a1e', timberLight: '#855830', accent: '#b83c28', gold: '#d8a53d'
      },
      {
        roofMain: '#8f472e', roofLit: '#ae5c3e', roofDark: '#69311e',
        stone: '#9e978a', stoneDark: '#7a7367', plaster: '#ebe0c8',
        timber: '#503218', timberLight: '#7b502a', accent: '#c43528', gold: '#e5b84b'
      },
      {
        roofMain: '#5d4a5c', roofLit: '#786277', roofDark: '#423342',
        stone: '#ada698', stoneDark: '#827b6e', plaster: '#f2ead6',
        timber: '#462a14', timberLight: '#744a26', accent: '#cf2f27', gold: '#f2ca58'
      }
    ];

    return {
      tier: t,
      pal: palettes[t],
      hall: hall,
      chimney: chimney,
      gantry: gantry,
      trebuchet: trebuchet,
      carpenter: carpenter,
      forge: forge,
      lanterns: lanterns,
      banner: banner
    };
  }

  function smoothstep(u) {
    const c = Math.max(0, Math.min(1, u));
    return c * c * (3 - 2 * c);
  }

  // 1. Цикл работы требушета: медленный взвод воротом -> пауза -> энергичный взмах -> затухающее покачивание
  function computeTrebuchetState(t) {
    const period = 7.6;
    const p = ((t % period) + period) % period;
    let armAngle = -0.35; // -0.58 (взведён) .. +0.62 (выстрел)
    let winchAngle = 0;
    let cwSwing = 0;
    let slingWhip = 0;
    let firing = false;

    if (p < 3.4) {
      // Плавный взвод рычага вниз (подъём противовеса)
      const u = smoothstep(p / 3.4);
      armAngle = 0.42 - u * 0.98;
      winchAngle = p * 3.4;
      cwSwing = Math.sin(p * 3.2) * 0.05;
    } else if (p < 4.3) {
      // Натянутая пауза перед пуском
      armAngle = -0.56 + Math.sin((p - 3.4) * 14) * 0.012;
      winchAngle = 3.4 * 3.4;
      cwSwing = Math.sin(p * 4.0) * 0.04;
    } else if (p < 5.0) {
      // Резкий силовой взмах рычага вверх
      const u = smoothstep((p - 4.3) / 0.7);
      armAngle = -0.56 + u * 1.18;
      winchAngle = 3.4 * 3.4;
      cwSwing = Math.sin(u * Math.PI) * 0.34;
      slingWhip = Math.sin(u * Math.PI);
      firing = true;
    } else {
      // Затухающее качание коромысла и тяжёлого противовеса
      const dp = p - 5.0;
      const damp = Math.exp(-dp * 1.15);
      armAngle = 0.42 + Math.cos(dp * 4.5) * 0.20 * damp;
      cwSwing = Math.sin(dp * 5.2) * 0.28 * damp;
      winchAngle = 3.4 * 3.4;
    }

    return {
      armAngle: armAngle,
      winchAngle: winchAngle,
      cwSwing: cwSwing,
      slingWhip: slingWhip,
      firing: firing
    };
  }

  // 2. Инженер-плотник, ритмично стучащий молотом по брусу тарана
  function computeCarpenterState(t) {
    const ph = ((t * 2.6) % 1 + 1) % 1;
    const strike = ph < 0.22 ? smoothstep(ph / 0.22) : 1.0 - smoothstep((ph - 0.22) / 0.78);
    const armAngle = -0.9 + strike * 1.35;
    const chipAlpha = ph > 0.18 && ph < 0.42 ? Math.sin(((ph - 0.18) / 0.24) * Math.PI) * 0.8 : 0;
    return {
      armAngle: armAngle,
      lean: strike * 1.4,
      chipAlpha: chipAlpha,
      chipPhase: ph
    };
  }

  // 3. Кузнечный очаг, дым из трубы, искры и фонари + знамя
  function computeWorkshopEffects(t) {
    const smoke = [];
    for (let i = 0; i < 4; i++) {
      const ph = (((t * 0.35 + i * 0.25) % 1) + 1) % 1;
      smoke.push({
        dx: ph * 11.5 + Math.sin(t * 1.9 + i * 1.5) * 2.5,
        dy: -ph * 26.0,
        r: 2.6 + ph * 5.2,
        alpha: Math.sin(ph * Math.PI) * 0.42
      });
    }
    const forgeGlow = 0.48 + Math.sin(t * 9.2) * 0.14;
    const sparks = [0, 1].map((i) => {
      const ph = (((t * 0.95 + i * 0.5) % 1) + 1) % 1;
      return {
        dx: (i === 0 ? -1 : 1) * ph * 5.5 + Math.sin(t * 8 + i) * 1.2,
        dy: -ph * 13.0,
        alpha: (1 - ph) * 0.9
      };
    });
    const bannerWave = t * 5.4;
    const lanternSway = Math.sin(t * 2.2) * 0.9;
    return {
      smoke: smoke,
      forgeGlow: forgeGlow,
      sparks: sparks,
      bannerWave: bannerWave,
      lanternSway: lanternSway
    };
  }

  /* ======================== примитивы ======================== */
  function poly(ctx, pts, fill, stroke, lw) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.1; ctx.lineJoin = 'round'; ctx.stroke(); }
  }

  function seg(ctx, a, b, col, lw) {
    ctx.strokeStyle = col || INK;
    ctx.lineWidth = lw || 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  }

  function drawIsoBox(ctx, P, x0, x1, y0, y1, z0, z1, colTop, colRight, colLeft, lw) {
    const w = lw || 1.1;
    if (colLeft) poly(ctx, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], colLeft, INK, w);
    if (colRight) poly(ctx, [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], colRight, INK, w);
    if (colTop) poly(ctx, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], colTop, INK, w);
  }

  /* ======================== статические слои ======================== */
  function drawYard(ctx, P) {
    poly(ctx, [
      P(-1.26, -1.08, 0), P(0.96, -1.04, 0), P(1.16, 0.24, 0),
      P(0.96, 1.06, 0), P(-0.98, 1.08, 0), P(-1.28, 0.10, 0)
    ], '#a48c62', 'rgba(62, 44, 24, 0.45)', 1.0);
    // Каменная площадка под требушетом
    poly(ctx, [
      P(-0.08, 0.04, 0.3), P(0.94, 0.04, 0.3), P(0.94, 0.94, 0.3), P(-0.08, 0.94, 0.3)
    ], '#9c9486', 'rgba(52, 42, 30, 0.5)', 0.95);
    // Колеи и опилки
    const chips = [[-0.62, 0.35], [-0.45, 0.65], [-0.72, 0.60], [-0.25, 0.55]];
    ctx.fillStyle = '#d7b574';
    for (let i = 0; i < chips.length; i++) {
      const p = P(chips[i][0], chips[i][1], 0.4);
      ctx.fillRect(p[0] - 2.5, p[1] - 1, 5, 2.2);
    }
  }

  function drawHallAndChimney(ctx, P, L) {
    const h = L.hall;
    const ch = L.chimney;
    const pal = L.pal;

    // Труба позади крыши
    drawIsoBox(ctx, P, ch.x - 0.11, ch.x + 0.11, ch.y - 0.11, ch.y + 0.11, ch.baseZ, ch.topZ, '#5b534b', '#7b7166', '#948a7e', 1.05);
    drawIsoBox(ctx, P, ch.x - 0.14, ch.x + 0.14, ch.y - 0.14, ch.y + 0.14, ch.topZ - 2.4, ch.topZ + 0.6, '#4d463f', '#6b6258', '#837a6e', 0.95);

    // Нижний каменный этаж (+y и +x стены)
    poly(ctx, [P(h.x0, h.y1, 0), P(h.x1, h.y1, 0), P(h.x1, h.y1, h.wallH1), P(h.x0, h.y1, h.wallH1)], pal.stone, INK, 1.15);
    poly(ctx, [P(h.x1, h.y0, 0), P(h.x1, h.y1, 0), P(h.x1, h.y1, h.wallH1), P(h.x1, h.y0, h.wallH1)], pal.stoneDark, INK, 1.15);

    // Второй фахверковый этаж + фронтон (+x)
    poly(ctx, [P(h.x0, h.y1, h.wallH1), P(h.x1, h.y1, h.wallH1), P(h.x1, h.y1, h.wallTop), P(h.x0, h.y1, h.wallTop)], pal.plaster, INK, 1.15);
    poly(ctx, [
      P(h.x1, h.y0, h.wallH1), P(h.x1, h.y1, h.wallH1),
      P(h.x1, h.y1, h.wallTop), P(h.x1, h.cy, h.peakZ), P(h.x1, h.y0, h.wallTop)
    ], '#d4c6ab', INK, 1.15);

    // Фахверк
    seg(ctx, P(h.x0, h.y1, h.wallH1), P(h.x1, h.y1, h.wallH1), pal.timber, 2.2);
    seg(ctx, P(h.x1, h.y0, h.wallH1), P(h.x1, h.y1, h.wallH1), pal.timber, 2.2);
    for (let i = 0; i <= 3; i++) {
      const fx = h.x0 + (h.x1 - h.x0) * (i / 3);
      seg(ctx, P(fx, h.y1, h.wallH1), P(fx, h.y1, h.wallTop), pal.timber, 1.6);
    }
    seg(ctx, P(h.x0, h.y1, h.wallH1), P(h.cx, h.y1, h.wallTop), pal.timber, 1.2);
    seg(ctx, P(h.x1, h.y1, h.wallH1), P(h.cx, h.y1, h.wallTop), pal.timber, 1.2);

    // Деревянные ворота мастерской на +y стене
    poly(ctx, [
      P(h.cx - 0.18, h.y1 + 0.01, 0.3), P(h.cx + 0.18, h.y1 + 0.01, 0.3),
      P(h.cx + 0.18, h.y1 + 0.01, 13.5), P(h.cx - 0.18, h.y1 + 0.01, 13.5)
    ], '#694323', INK, 1.1);
    seg(ctx, P(h.cx, h.y1 + 0.015, 0.4), P(h.cx, h.y1 + 0.015, 13.4), INK, 1.0);
    seg(ctx, P(h.cx - 0.16, h.y1 + 0.015, 1.0), P(h.cx - 0.02, h.y1 + 0.015, 12.8), '#4c2e16', 1.1);
    seg(ctx, P(h.cx + 0.16, h.y1 + 0.015, 1.0), P(h.cx + 0.02, h.y1 + 0.015, 12.8), '#4c2e16', 1.1);

    // Открытый кузнечный горн на +x стене (смотрит на сборочный навес)
    poly(ctx, [
      P(h.x1 + 0.01, h.cy - 0.14, 1.5), P(h.x1 + 0.01, h.cy + 0.14, 1.5),
      P(h.x1 + 0.01, h.cy + 0.14, 9.5), P(h.x1 + 0.01, h.cy - 0.14, 9.5)
    ], '#2a160c', INK, 1.0);
    poly(ctx, [
      P(h.x1 + 0.015, h.cy - 0.10, 2.2), P(h.x1 + 0.015, h.cy + 0.10, 2.2),
      P(h.x1 + 0.015, h.cy + 0.08, 6.2), P(h.x1 + 0.015, h.cy - 0.08, 6.2)
    ], '#e55e1c', null);

    // Окно чердака на +x фронтоне
    poly(ctx, [
      P(h.x1 + 0.01, h.cy - 0.09, h.wallH1 + 3.0), P(h.x1 + 0.01, h.cy + 0.09, h.wallH1 + 3.0),
      P(h.x1 + 0.01, h.cy + 0.09, h.wallTop - 1.5), P(h.x1 + 0.01, h.cy - 0.09, h.wallTop - 1.5)
    ], '#f2cb72', INK, 0.9);

    // Крыша цеха
    const ov = 0.08;
    poly(ctx, [
      P(h.x0 - ov, h.y0 - ov, h.wallTop - 1.2), P(h.x1 + ov, h.y0 - ov, h.wallTop - 1.2),
      P(h.x1 + ov, h.cy, h.peakZ + 0.6), P(h.x0 - ov, h.cy, h.peakZ + 0.6)
    ], pal.roofDark, INK, 1.15);
    poly(ctx, [
      P(h.x0 - ov, h.cy, h.peakZ + 0.6), P(h.x1 + ov, h.cy, h.peakZ + 0.6),
      P(h.x1 + ov, h.y1 + ov, h.wallTop - 1.5), P(h.x0 - ov, h.y1 + ov, h.wallTop - 1.5)
    ], pal.roofMain, INK, 1.25);
    for (let r = 1; r <= 4; r++) {
      const f = r / 5;
      const ry = h.cy + (h.y1 + ov - h.cy) * f;
      const rz = h.peakZ + 0.6 + (h.wallTop - 1.5 - (h.peakZ + 0.6)) * f;
      seg(ctx, P(h.x0 - ov + 0.02, ry, rz), P(h.x1 + ov - 0.02, ry, rz), 'rgba(38,18,10,0.34)', 0.9);
    }
    // Коньковая балка и флагшток
    seg(ctx, P(h.x0 - ov, h.cy, h.peakZ + 1.0), P(h.x1 + ov, h.cy, h.peakZ + 1.0), L.tier >= 2 ? pal.gold : pal.timberLight, 2.5);
    seg(ctx, P(L.banner.x, L.banner.y, L.banner.baseZ), P(L.banner.x, L.banner.y, L.banner.topZ), '#3d2c1c', 1.8);
  }

  function drawGantryShed(ctx, P, L) {
    const g = L.gantry;
    const pal = L.pal;
    // Опорные столбы открытого навеса сборки
    const posts = [
      [g.x0 + 0.06, g.y0 + 0.06, g.hBack], [g.x1 - 0.04, g.y0 + 0.06, g.hBack],
      [g.x0 + 0.06, g.y1 - 0.04, g.hFront], [g.x1 - 0.04, g.y1 - 0.04, g.hFront]
    ];
    for (let i = 0; i < posts.length; i++) {
      seg(ctx, P(posts[i][0], posts[i][1], 0), P(posts[i][0], posts[i][1], posts[i][2]), pal.timber, 2.5);
    }
    // Стол чертежей / верстак с инструментами под навесом
    drawIsoBox(ctx, P, g.x0 + 0.18, g.x1 - 0.16, g.y0 + 0.22, g.y1 - 0.22, 0, 6.2, '#a87d4b', '#734d28', '#8a5f34', 1.0);
    // Свиток чертежа требушета на верстаке
    poly(ctx, [
      P(g.x0 + 0.26, g.y0 + 0.30, 6.5), P(g.x0 + 0.54, g.y0 + 0.30, 6.5),
      P(g.x0 + 0.54, g.y0 + 0.52, 6.5), P(g.x0 + 0.26, g.y0 + 0.52, 6.5)
    ], '#f5ecd4', INK, 0.7);
    // Железные шестерни/балки на верстаке
    const gp = P(g.x1 - 0.30, g.y0 + 0.42, 7.2);
    ctx.strokeStyle = '#4c4f54'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(gp[0], gp[1], 3.2, 0, TAU); ctx.stroke();

    // Односкатная крыша сборочного навеса
    poly(ctx, [
      P(g.x0 - 0.04, g.y0 - 0.04, g.hBack + 1.0), P(g.x1 + 0.08, g.y0 - 0.04, g.hBack + 1.0),
      P(g.x1 + 0.08, g.y1 + 0.08, g.hFront - 0.5), P(g.x0 - 0.04, g.y1 + 0.08, g.hFront - 0.5)
    ], pal.roofLit, INK, 1.25);
    for (let r = 1; r <= 3; r++) {
      const f = r / 4;
      const ry = g.y0 + (g.y1 + 0.08 - g.y0) * f;
      const rz = g.hBack + 1.0 + (g.hFront - 0.5 - (g.hBack + 1.0)) * f;
      seg(ctx, P(g.x0 - 0.02, ry, rz), P(g.x1 + 0.06, ry, rz), 'rgba(38,18,10,0.3)', 0.9);
    }
    // Лобовая доска навеса
    poly(ctx, [
      P(g.x0 - 0.04, g.y1 + 0.08, g.hFront - 0.5), P(g.x1 + 0.08, g.y1 + 0.08, g.hFront - 0.5),
      P(g.x1 + 0.08, g.y1 + 0.08, g.hFront - 2.4), P(g.x0 - 0.04, g.y1 + 0.08, g.hFront - 2.4)
    ], pal.timber, INK, 0.9);
  }

  function drawYardProps(ctx, P, L) {
    const pal = L.pal;
    // Заготовка окованного тарана на козлах слева
    const rx0 = -0.94, rx1 = -0.26, ry = 0.34;
    seg(ctx, P(rx0 + 0.10, ry, 0), P(rx0 + 0.10, ry, 6.2), pal.timber, 2.0);
    seg(ctx, P(rx1 - 0.10, ry, 0), P(rx1 - 0.10, ry, 6.2), pal.timber, 2.0);
    seg(ctx, P(rx0, ry, 6.8), P(rx1, ry, 6.8), '#8a5d32', 5.2);
    seg(ctx, P(rx0, ry, 6.8), P(rx1, ry, 6.8), INK, 0.8);
    // Железные обручи на таране
    for (let k = 0; k < 3; k++) {
      const bx = rx0 + 0.14 + k * 0.20;
      const bp = P(bx, ry, 6.8);
      seg(ctx, [bp[0], bp[1] - 2.4], [bp[0], bp[1] + 2.4], L.tier >= 2 ? pal.gold : '#3a3d42', 1.6);
    }

    // Пирамида каменных ядер перед требушетом
    const balls = [
      [-0.14, 0.78, 2.4], [-0.02, 0.84, 2.4], [0.10, 0.80, 2.4],
      [-0.08, 0.72, 2.4], [0.04, 0.74, 2.4], [-0.02, 0.78, 5.6]
    ];
    for (let i = 0; i < balls.length; i++) {
      const bp = P(balls[i][0], balls[i][1], balls[i][2]);
      ctx.fillStyle = i % 2 === 0 ? '#8c8882' : '#736f6a';
      ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(bp[0], bp[1], 3.3, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath(); ctx.arc(bp[0] - 1.1, bp[1] - 1.1, 1.0, 0, TAU); ctx.fill();
    }

    // Запасные окованные осадные колёса справа
    const wp = P(0.92, 0.22, 5.5);
    ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(wp[0], wp[1], 5.4, 6.0, -0.2, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#383a3e'; ctx.lineWidth = 1.0; ctx.stroke();
    for (let s = 0; s < 4; s++) {
      const a = s * Math.PI * 0.25;
      seg(ctx, [wp[0] - Math.cos(a) * 4.6, wp[1] - Math.sin(a) * 5.0], [wp[0] + Math.cos(a) * 4.6, wp[1] + Math.sin(a) * 5.0], '#7d522c', 1.0);
    }

    // Статичная рама-основание требушета (салазки и 4 окованных колеса)
    const tr = L.trebuchet;
    const x0 = tr.cx - 0.36, x1 = tr.cx + 0.36, y0 = tr.cy - 0.20, y1 = tr.cy + 0.20;
    drawIsoBox(ctx, P, x0, x1, y0, y1, 1.5, 4.2, '#8b6036', '#613f20', '#774f29', 1.05);
    // 4 колеса требушета
    [[x0 + 0.08, y1 + 0.03], [x1 - 0.08, y1 + 0.03], [x1 + 0.03, y0 + 0.06]].forEach((wc) => {
      const q = P(wc[0], wc[1], 2.5);
      ctx.fillStyle = '#4e3118'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.ellipse(q[0], q[1], 3.8, 3.4, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c8a66a'; ctx.beginPath(); ctx.arc(q[0], q[1], 1.1, 0, TAU); ctx.fill();
    });
    // Задняя А-образная стойка требушета
    seg(ctx, P(x0 + 0.06, y0 + 0.03, 4.0), P(tr.cx, y0 + 0.03, tr.pivotZ), pal.timber, 2.4);
    seg(ctx, P(x1 - 0.06, y0 + 0.03, 4.0), P(tr.cx, y0 + 0.03, tr.pivotZ), pal.timber, 2.4);
  }

  /* ======================== живые анимированные слои ======================== */
  function drawTrebuchetAnim(ctx, P, L, bx, by, sc, ts) {
    const tr = L.trebuchet;
    const pal = L.pal;
    const Pp = function (x, y, z) { return P(bx + x * sc, by + y * sc, (z || 0) * sc); };

    const piv = Pp(tr.cx, tr.cy, tr.pivotZ);
    const cosA = Math.cos(ts.armAngle);
    const sinA = Math.sin(ts.armAngle);

    // Короткий конец (противовес, влево-вверх) и длинный метательный рычаг (вправо-вверх)
    const cwEndX = piv[0] - cosA * tr.armBackLen * sc;
    const cwEndY = piv[1] + sinA * tr.armBackLen * sc;
    const tipX = piv[0] + cosA * tr.armFrontLen * sc;
    const tipY = piv[1] - sinA * tr.armFrontLen * sc;

    // 1. Тяжёлый подвесной противовес (качается на шарнире)
    ctx.save();
    ctx.translate(cwEndX, cwEndY);
    ctx.rotate(ts.cwSwing);
    ctx.scale(sc, sc);
    seg(ctx, [0, 0], [0, 4.5], '#3d3a37', 1.4);
    poly(ctx, [[-4.8, 4.2], [4.8, 4.2], [6.0, 12.2], [-6.0, 12.2]], '#6b4928', INK, 1.0);
    // Железные/золотые полосы на коробе противовеса
    seg(ctx, [-5.2, 6.8], [5.2, 6.8], tr.armored ? pal.gold : '#3c3e42', 1.5);
    seg(ctx, [-5.6, 10.0], [5.6, 10.0], tr.armored ? pal.gold : '#3c3e42', 1.5);
    ctx.restore();

    // 2. Длинная дубовая стрела-коромысло требушета
    seg(ctx, [cwEndX, cwEndY], [tipX, tipY], '#7b4f26', Math.max(1.8, 3.2 * sc));
    seg(ctx, [cwEndX, cwEndY], [tipX, tipY], INK, Math.max(0.55, 0.85 * sc));

    // Праща на конце рычага (при выстреле взлетает и хлещет вперёд)
    const slingDropX = tipX + (ts.firing ? 9.5 * ts.slingWhip : -2.5) * sc;
    const slingDropY = tipY + (ts.firing ? -8.5 * ts.slingWhip : 11.5) * sc;
    seg(ctx, [tipX, tipY], [slingDropX, slingDropY], '#9b7b48', Math.max(0.8, 1.2 * sc));
    ctx.fillStyle = '#5a3a1e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(0.65, 0.85 * sc);
    ctx.beginPath();
    ctx.arc(slingDropX, slingDropY, 2.4 * sc, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // 3. Передняя А-образная стойка (перекрывает ось коромысла для объёма)
    const x0 = tr.cx - 0.36, x1 = tr.cx + 0.36, y1 = tr.cy + 0.20;
    seg(ctx, Pp(x0 + 0.06, y1 - 0.03, 4.0), Pp(tr.cx, y1 - 0.03, tr.pivotZ), pal.timberLight, Math.max(1.6, 2.6 * sc));
    seg(ctx, Pp(x1 - 0.06, y1 - 0.03, 4.0), Pp(tr.cx, y1 - 0.03, tr.pivotZ), pal.timberLight, Math.max(1.6, 2.6 * sc));
    seg(ctx, Pp(tr.cx, tr.cy - 0.17, tr.pivotZ), Pp(tr.cx, y1 - 0.03, tr.pivotZ), '#32302d', Math.max(1.4, 2.2 * sc));
    // Вращающееся колесо ворота у основания
    const wh = Pp(x1 - 0.04, y1 + 0.03, 7.5);
    const wr = 4.2 * sc;
    ctx.strokeStyle = '#5c3c1e'; ctx.lineWidth = Math.max(1.1, 1.8 * sc);
    ctx.beginPath(); ctx.arc(wh[0], wh[1], wr, 0, TAU); ctx.stroke();
    for (let k = 0; k < 4; k++) {
      const a = ts.winchAngle + k * Math.PI * 0.5;
      seg(ctx, [wh[0], wh[1]], [wh[0] + Math.cos(a) * wr, wh[1] + Math.sin(a) * wr], '#996d3c', Math.max(0.7, 1.0 * sc));
    }
    // Ось-шарнир
    const pFront = Pp(tr.cx, y1 - 0.03, tr.pivotZ);
    ctx.fillStyle = tr.armored ? pal.gold : '#4a4b4f';
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(0.65, 0.85 * sc);
    ctx.beginPath(); ctx.arc(pFront[0], pFront[1], 2.2 * sc, 0, TAU); ctx.fill(); ctx.stroke();
  }

  function drawCarpenterAnim(ctx, P, L, bx, by, sc, cp) {
    const pos = P(bx + L.carpenter.x * sc, by + L.carpenter.y * sc, 0);
    ctx.save();
    ctx.translate(pos[0], pos[1]);
    ctx.scale(sc, sc);
    ctx.fillStyle = 'rgba(24,15,8,0.24)';
    ctx.beginPath(); ctx.ellipse(0, 0.8, 4.2, 2.0, 0, 0, TAU); ctx.fill();
    seg(ctx, [-1.4, -4.5], [-1.8, 0.6], '#402b19', 2.0);
    seg(ctx, [1.4, -4.5], [1.8, 0.6], '#402b19', 2.0);
    const ln = cp.lean;
    poly(ctx, [[-2.6, -4.2], [2.6, -4.2], [2.4 + ln, -10.8], [-2.4 + ln, -10.8]], '#7b4f2f', INK, 0.9);
    poly(ctx, [[-1.6, -4.2], [1.6, -4.2], [1.4 + ln, -9.2], [-1.4 + ln, -9.2]], '#b59262', INK, 0.7);
    ctx.fillStyle = '#e7bd94'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
    ctx.beginPath(); ctx.arc(ln, -12.6, 2.3, 0, TAU); ctx.fill(); ctx.stroke();
    // Рука с молотом
    ctx.save();
    ctx.translate(1.5 + ln, -9.8);
    ctx.rotate(cp.armAngle);
    seg(ctx, [0, 0], [0, -5.2], '#7b4f2f', 1.8);
    seg(ctx, [0, -5.2], [3.6, -7.2], '#5c3b1e', 1.4);
    ctx.fillStyle = '#474a4f'; ctx.strokeStyle = INK; ctx.lineWidth = 0.75;
    ctx.fillRect(2.6, -9.0, 3.0, 2.4); ctx.strokeRect(2.6, -9.0, 3.0, 2.4);
    ctx.restore();
    // Щепки при ударе
    if (cp.chipAlpha > 0.05) {
      ctx.fillStyle = 'rgba(235, 200, 120, ' + cp.chipAlpha.toFixed(3) + ')';
      const u = cp.chipPhase;
      ctx.fillRect(4.5 + u * 5, -7.5 - u * 4, 1.8, 1.4);
      ctx.fillRect(3.2 - u * 3, -8.5 - u * 5, 1.4, 1.4);
    }
    ctx.restore();
  }

  function drawEffectsAnim(ctx, P, L, bx, by, sc, fx, env) {
    const nightBoost = (env && env.night) ? 0.25 : 0;
    const pal = L.pal;

    // 1. Дым из трубы кузни
    const sb = P(bx + L.chimney.x * sc, by + L.chimney.y * sc, (L.chimney.topZ + 1.0) * sc);
    for (let i = 0; i < fx.smoke.length; i++) {
      const pf = fx.smoke[i];
      if (pf.alpha <= 0.02) continue;
      const sx = sb[0] + pf.dx * sc, sy = sb[1] + pf.dy * sc, sr = pf.r * sc;
      const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
      sg.addColorStop(0, 'rgba(222, 218, 212, ' + pf.alpha.toFixed(3) + ')');
      sg.addColorStop(1, 'rgba(180, 176, 170, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill();
    }

    // 2. Свечение кузнечного горна и искры
    const fp = P(bx + L.forge.x * sc, by + L.forge.y * sc, L.forge.z * sc);
    const fr = 13.5 * sc;
    const fg = ctx.createRadialGradient(fp[0], fp[1], 0, fp[0], fp[1], fr);
    fg.addColorStop(0, 'rgba(255, 145, 42, ' + Math.min(0.88, fx.forgeGlow + nightBoost).toFixed(3) + ')');
    fg.addColorStop(1, 'rgba(255, 80, 15, 0)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(fp[0], fp[1], fr, 0, TAU); ctx.fill();
    for (let i = 0; i < fx.sparks.length; i++) {
      const sp = fx.sparks[i];
      ctx.fillStyle = 'rgba(255, 224, 110, ' + sp.alpha.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(fp[0] + sp.dx * sc, fp[1] + sp.dy * sc, 1.1 * sc, 0, TAU); ctx.fill();
    }

    // 3. Развевающееся знамя осадной мастерской
    const bp = P(bx + L.banner.x * sc, by + L.banner.y * sc, L.banner.topZ * sc);
    ctx.save();
    ctx.translate(bp[0], bp[1]);
    ctx.scale(sc, sc);
    const len = 17.0 + L.tier * 3.0;
    const h = 5.6 + L.tier * 0.5;
    const w1 = Math.sin(fx.bannerWave) * 2.0;
    const w2 = Math.sin(fx.bannerWave - 1.3) * 2.6;
    ctx.fillStyle = pal.accent; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.45, w1, len, w2);
    ctx.lineTo(len * 0.80, h * 0.5 + w2 * 0.7);
    ctx.lineTo(len, h + w2);
    ctx.quadraticCurveTo(len * 0.45, h + w1, 0, h);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = pal.gold; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(1.5, h * 0.5); ctx.quadraticCurveTo(len * 0.45, h * 0.5 + w1, len * 0.75, h * 0.5 + w2 * 0.75); ctx.stroke();
    ctx.restore();

    // 4. Тёплые фонари
    for (let i = 0; i < L.lanterns.length; i++) {
      const ln = L.lanterns[i];
      const top = P(bx + ln.x * sc, by + ln.y * sc, ln.z * sc);
      const lx = top[0] + fx.lanternSway * (i === 0 ? 1 : -0.8) * sc;
      const ly = top[1] + 3.2 * sc;
      const gr = ctx.createRadialGradient(lx, ly, 0, lx, ly, 11 * sc);
      gr.addColorStop(0, 'rgba(255, 210, 95, ' + Math.min(0.82, 0.32 + nightBoost).toFixed(3) + ')');
      gr.addColorStop(1, 'rgba(255, 150, 35, 0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(lx, ly, 11 * sc, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffe582'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(0.6, 0.85 * sc);
      ctx.beginPath(); ctx.roundRect(lx - 1.7 * sc, ly - 1.9 * sc, 3.4 * sc, 4.0 * sc, 0.7 * sc); ctx.fill(); ctx.stroke();
    }
  }

  function build(tier, mat, helpers) {
    const P = helpers.P;
    const custom = helpers.custom;
    const L = getSiegeLayout(tier);
    const prims = [
      custom(-1.2, -1.2, 0, function (ctx) { drawYard(ctx, P, L); }),
      custom(-0.8, -0.7, 6, function (ctx) { drawHallAndChimney(ctx, P, L); }),
      custom(0.1, -0.5, 10, function (ctx) { drawGantryShed(ctx, P, L); }),
      custom(0.4, 0.6, 16, function (ctx) { drawYardProps(ctx, P, L); })
    ];
    return { prims: prims, flags: [], smoke: [], siegeworkshops: [L], actors: [] };
  }

  function drawAnim(ctx, L, bx, by, sc, t, P, env) {
    const phase = (bx || by) ? (((bx * 1.31 + by * 2.27) % 10) + 10) % 10 : 0;
    const tp = t + phase;
    drawEffectsAnim(ctx, P, L, bx, by, sc, computeWorkshopEffects(tp), env);
    drawCarpenterAnim(ctx, P, L, bx, by, sc, computeCarpenterState(tp + 0.4));
    drawTrebuchetAnim(ctx, P, L, bx, by, sc, computeTrebuchetState(tp + 0.8));
  }

  return {
    getSiegeLayout: getSiegeLayout,
    computeTrebuchetState: computeTrebuchetState,
    computeCarpenterState: computeCarpenterState,
    computeWorkshopEffects: computeWorkshopEffects,
    build: build,
    drawAnim: drawAnim
  };
});
