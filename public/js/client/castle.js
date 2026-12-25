/*
 * Королевства — детализированный и анимированный «Замок».
 * Монументальная каменная крепость с зубчатыми стенами, четырьмя угловыми башнями
 * с бойницами и островерхими шатрами, высокой центральной цитаделью-донжоном,
 * надвратной башней с опущенной решёткой и мостом, живыми патрулирующими стражниками,
 * мерцающими факелами и жаровнями, развевающимися королевскими штандартами и парящими соколами.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CastleArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#23160d';

  function getCastleLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));
    const wallH = 18.5 + t * 2.4;
    const towerH = 29.5 + t * 4.2;
    const roofH = 18.0 + t * 2.8;
    const keepH = 44.0 + t * 5.5;
    const keepRoofH = 22.0 + t * 3.2;

    // Внешний периметр стен замка
    const wall = {
      x0: -0.96, x1: 0.96,
      y0: -0.96, y1: 0.96,
      h: wallH
    };

    // 4 угловые круглые/восьмигранные башни
    const towers = [
      { x: -0.94, y: -0.94, r: 0.25, h: towerH, roofH: roofH },
      { x: 0.94, y: -0.94, r: 0.25, h: towerH, roofH: roofH },
      { x: -0.94, y: 0.94, r: 0.26, h: towerH, roofH: roofH },
      { x: 0.94, y: 0.94, r: 0.27, h: towerH + 1.5, roofH: roofH + 1.0 }
    ];

    // Центральный высокий донжон
    const keep = {
      x0: -0.46, x1: 0.46,
      y0: -0.46, y1: 0.46,
      h: keepH,
      roofH: keepRoofH,
      peakZ: keepH + keepRoofH,
      flagTopZ: keepH + keepRoofH + 22.0 + t * 3.0
    };

    // Надвратная башня на передней (+y) стене
    const gate = {
      cx: 0.08,
      y: wall.y1,
      hw: 0.28,
      h: wallH + 6.5 + t * 1.5
    };

    // Жаровни/факелы по бокам ворот и на вершинах передних башен
    const braziers = [
      { x: gate.cx - gate.hw - 0.10, y: wall.y1 + 0.08, z: 12.0 },
      { x: gate.cx + gate.hw + 0.10, y: wall.y1 + 0.08, z: 12.0 },
      { x: -0.94, y: 0.94, z: towerH + (t >= 1 ? 2.0 : 3.5) }
    ];

    // Знамёна на башнях и стенах
    const wallBanners = [
      { x: gate.cx - 0.50, y: wall.y1 + 0.04, z: wallH - 1.2 },
      { x: gate.cx + 0.50, y: wall.y1 + 0.04, z: wallH - 1.2 }
    ];

    const palettes = [
      {
        stone: '#9c9689', stoneLit: '#b3ada0', stoneDark: '#787266',
        roof: '#7a4b2d', roofLit: '#965e39', roofDark: '#58341e',
        accent: '#b63428', trim: '#c9a04a', gold: '#dfb047'
      },
      {
        stone: '#aba598', stoneLit: '#c4beb0', stoneDark: '#827c70',
        roof: '#3a5d96', roofLit: '#4d77ba', roofDark: '#26416d',
        accent: '#c23128', trim: '#ddb24b', gold: '#ecc150'
      },
      {
        stone: '#c2bcb0', stoneLit: '#dad4c8', stoneDark: '#928c7f',
        roof: '#2d4f8a', roofLit: '#426db5', roofDark: '#1d3662',
        accent: '#cf2d26', trim: '#f2ca58', gold: '#f8d76c'
      }
    ];

    return {
      tier: t,
      pal: palettes[t],
      wall: wall,
      towers: towers,
      keep: keep,
      gate: gate,
      braziers: braziers,
      wallBanners: wallBanners
    };
  }

  // 1. Патрульные рыцари на стене и у ворот
  function computePatrolState(t) {
    const p1 = (Math.sin(t * 0.72) + 1) * 0.5; // 0..1 вдоль стены +x
    const facing1 = Math.cos(t * 0.72) >= 0 ? 1 : -1;
    const guardBreath = Math.sin(t * 2.4) * 0.6;
    const spearBob = Math.sin(t * 1.7 + 0.8) * 1.1;
    return {
      wallU: p1,
      wallFacing: facing1,
      walkPhase: t * 5.2,
      guardBreath: guardBreath,
      spearBob: spearBob
    };
  }

  // 2. Развевающиеся королевские флаги и настенные знамёна
  function computeCastleFlags(t) {
    return {
      mainWave: t * 5.5,
      sideWave: t * 5.0 + 1.1,
      bannerSway: Math.sin(t * 2.9) * 1.6
    };
  }

  // 3. Мерцающие жаровни и парящие вокруг цитадели соколы
  function computeFlamesAndHawks(t) {
    const flames = [0, 1, 2].map((i) => ({
      scale: 0.88 + Math.sin(t * 10.5 + i * 2.3) * 0.16,
      sway: Math.sin(t * 7.8 + i * 1.9) * 1.0,
      glow: 0.36 + Math.sin(t * 8.4 + i) * 0.08
    }));
    const hawks = [0, 1].map((i) => {
      const a = t * (0.68 + i * 0.12) + i * Math.PI;
      return {
        angle: a,
        x: Math.cos(a) * (0.78 + i * 0.18),
        y: Math.sin(a) * (0.62 + i * 0.14),
        z: 66.0 + i * 12.0 + Math.sin(t * 1.8 + i) * 4.0,
        wing: Math.sin(t * 7.5 + i * 2.1)
      };
    });
    return { flames: flames, hawks: hawks };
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

  function drawTower(ctx, P, tw, pal, tier) {
    const r = tw.r;
    drawIsoBox(ctx, P, tw.x - r, tw.x + r, tw.y - r, tw.y + r, 0, tw.h, pal.stoneLit, pal.stoneDark, pal.stone, 1.15);
    // Горизонтальные швы каменной кладки башни
    for (let z = 7; z < tw.h - 4; z += 7.5) {
      seg(ctx, P(tw.x - r, tw.y + r, z), P(tw.x + r, tw.y + r, z), 'rgba(42,30,18,0.28)', 0.75);
      seg(ctx, P(tw.x + r, tw.y - r, z), P(tw.x + r, tw.y + r, z), 'rgba(32,22,12,0.32)', 0.75);
    }
    // Каменный пояс-машикули наверху башни
    const mr = r + 0.04;
    drawIsoBox(ctx, P, tw.x - mr, tw.x + mr, tw.y - mr, tw.y + mr, tw.h - 3.0, tw.h + 1.0, pal.stoneLit, pal.stoneDark, pal.stone, 1.0);
    // Бойница
    poly(ctx, [
      P(tw.x - 0.04, tw.y + r + 0.01, tw.h * 0.45), P(tw.x + 0.04, tw.y + r + 0.01, tw.h * 0.45),
      P(tw.x + 0.04, tw.y + r + 0.01, tw.h * 0.70), P(tw.x - 0.04, tw.y + r + 0.01, tw.h * 0.70)
    ], '#221810', null);
    poly(ctx, [
      P(tw.x + r + 0.01, tw.y - 0.04, tw.h * 0.45), P(tw.x + r + 0.01, tw.y + 0.04, tw.h * 0.45),
      P(tw.x + r + 0.01, tw.y + 0.04, tw.h * 0.70), P(tw.x + r + 0.01, tw.y - 0.04, tw.h * 0.70)
    ], '#1c140d', null);

    if (tier >= 1) {
      // Шатровый конус-крыша
      const cr = mr + 0.05;
      const tip = P(tw.x, tw.y, tw.h + 1.0 + tw.roofH);
      const bBL = P(tw.x - cr, tw.y + cr, tw.h + 0.8);
      const bBR = P(tw.x + cr, tw.y + cr, tw.h + 0.8);
      const bTR = P(tw.x + cr, tw.y - cr, tw.h + 0.8);
      const bTL = P(tw.x - cr, tw.y - cr, tw.h + 0.8);
      poly(ctx, [bTL, bBL, tip], pal.roofLit, INK, 1.0);
      poly(ctx, [bBL, bBR, tip], pal.roof, INK, 1.15);
      poly(ctx, [bBR, bTR, tip], pal.roofDark, INK, 1.15);
      if (tier >= 2) {
        seg(ctx, bBL, bBR, pal.gold, 1.8);
        seg(ctx, bBR, bTR, pal.gold, 1.8);
        seg(ctx, tip, P(tw.x, tw.y, tw.h + 1.0 + tw.roofH + 8.5), pal.gold, 1.5);
      }
    } else {
      // Зубцы на 0-м уровне
      for (let i = -1; i <= 1; i += 2) {
        drawIsoBox(ctx, P, tw.x + i * 0.16 - 0.06, tw.x + i * 0.16 + 0.06, tw.y + mr - 0.08, tw.y + mr, tw.h + 1.0, tw.h + 4.2, pal.stoneLit, pal.stoneDark, pal.stone, 0.85);
      }
    }
  }

  /* ======================== статические слои ======================== */
  function drawBaseAndBackWalls(ctx, P, L) {
    const w = L.wall;
    const pal = L.pal;
    // Каменный мощёный двор замка
    poly(ctx, [
      P(w.x0 - 0.24, w.y0 - 0.24, 0), P(w.x1 + 0.24, w.y0 - 0.24, 0),
      P(w.x1 + 0.24, w.y1 + 0.34, 0), P(w.x0 - 0.24, w.y1 + 0.34, 0)
    ], '#8d8678', 'rgba(42,36,28,0.55)', 1.1);
    // Задняя башня (-x, -y) и задние стены
    drawTower(ctx, P, L.towers[0], pal, L.tier);
    drawIsoBox(ctx, P, w.x0, w.x1, w.y0 - 0.12, w.y0 + 0.12, 0, w.h, pal.stoneLit, pal.stoneDark, pal.stone, 1.1);
    drawIsoBox(ctx, P, w.x0 - 0.12, w.x0 + 0.12, w.y0, w.y1, 0, w.h, pal.stoneLit, pal.stoneDark, pal.stone, 1.1);
    drawTower(ctx, P, L.towers[1], pal, L.tier);
    drawTower(ctx, P, L.towers[2], pal, L.tier);
  }

  function drawKeep(ctx, P, L) {
    const k = L.keep;
    const pal = L.pal;

    // Основной массивный донжон
    drawIsoBox(ctx, P, k.x0, k.x1, k.y0, k.y1, 0, k.h, pal.stoneLit, pal.stoneDark, pal.stone, 1.25);
    for (let z = 8; z < k.h - 4; z += 8) {
      seg(ctx, P(k.x0, k.y1, z), P(k.x1, k.y1, z), 'rgba(42,30,18,0.26)', 0.8);
      seg(ctx, P(k.x1, k.y0, z), P(k.x1, k.y1, z), 'rgba(30,20,10,0.32)', 0.8);
    }
    // Горизонтальная каменная тяга посередине и карниз
    seg(ctx, P(k.x0, k.y1, k.h * 0.52), P(k.x1, k.y1, k.h * 0.52), pal.trim, 1.9);
    seg(ctx, P(k.x1, k.y0, k.h * 0.52), P(k.x1, k.y1, k.h * 0.52), pal.trim, 1.7);
    drawIsoBox(ctx, P, k.x0 - 0.05, k.x1 + 0.05, k.y0 - 0.05, k.y1 + 0.05, k.h - 2.6, k.h + 1.2, pal.stoneLit, pal.stoneDark, pal.stone, 1.05);

    // Арочные окна донжона (2 ряда)
    for (let row = 0; row < 2; row++) {
      const wz = 15.0 + row * 14.5;
      [-0.20, 0.20].forEach((o) => {
        poly(ctx, [
          P(o - 0.07, k.y1 + 0.01, wz), P(o + 0.07, k.y1 + 0.01, wz),
          P(o + 0.07, k.y1 + 0.01, wz + 6.5), P(o, k.y1 + 0.01, wz + 8.5), P(o - 0.07, k.y1 + 0.01, wz + 6.5)
        ], row === 1 ? '#f5d276' : '#3a2b1d', INK, 0.8);
        poly(ctx, [
          P(k.x1 + 0.01, o - 0.07, wz), P(k.x1 + 0.01, o + 0.07, wz),
          P(k.x1 + 0.01, o + 0.07, wz + 6.5), P(k.x1 + 0.01, o, wz + 8.5), P(k.x1 + 0.01, o - 0.07, wz + 6.5)
        ], row === 1 ? '#e2b95c' : '#2d2116', INK, 0.8);
      });
    }

    // Величественная шатровая крыша донжона с рядами черепицы
    const rr = 0.54;
    const tip = P(0, 0, k.peakZ);
    const rBL = P(-rr, rr, k.h + 1.0), rBR = P(rr, rr, k.h + 1.0), rTR = P(rr, -rr, k.h + 1.0), rTL = P(-rr, -rr, k.h + 1.0);
    poly(ctx, [rTL, rBL, tip], pal.roofLit, INK, 1.1);
    poly(ctx, [rBL, rBR, tip], pal.roof, INK, 1.25);
    poly(ctx, [rBR, rTR, tip], pal.roofDark, INK, 1.25);
    for (let f = 0.28; f < 0.82; f += 0.25) {
      const a = [rBL[0] + (tip[0] - rBL[0]) * f, rBL[1] + (tip[1] - rBL[1]) * f];
      const b = [rBR[0] + (tip[0] - rBR[0]) * f, rBR[1] + (tip[1] - rBR[1]) * f];
      const c = [rTR[0] + (tip[0] - rTR[0]) * f, rTR[1] + (tip[1] - rTR[1]) * f];
      seg(ctx, a, b, 'rgba(20,16,28,0.28)', 0.9);
      seg(ctx, b, c, 'rgba(15,12,24,0.34)', 0.9);
    }
    if (L.tier >= 2) {
      seg(ctx, rBL, rBR, pal.gold, 2.2);
      seg(ctx, rBR, rTR, pal.gold, 2.2);
    }
    // Главный флагшток замка
    seg(ctx, tip, P(0, 0, k.flagTopZ), '#2d251e', 2.0);
    const orb = P(0, 0, k.peakZ + 2.5);
    ctx.fillStyle = pal.gold; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(orb[0], orb[1], 2.6, 0, TAU); ctx.fill(); ctx.stroke();
  }

  function drawFrontWallsAndGate(ctx, P, L) {
    const w = L.wall;
    const g = L.gate;
    const pal = L.pal;

    // Передние стены (+y и +x) с каменной кладкой
    drawIsoBox(ctx, P, w.x0, w.x1, w.y1 - 0.12, w.y1 + 0.12, 0, w.h, pal.stoneLit, pal.stoneDark, pal.stone, 1.15);
    drawIsoBox(ctx, P, w.x1 - 0.12, w.x1 + 0.12, w.y0, w.y1, 0, w.h, pal.stoneLit, pal.stoneDark, pal.stone, 1.15);
    for (let z = 6; z < w.h - 2; z += 6) {
      seg(ctx, P(w.x0, w.y1 + 0.12, z), P(w.x1, w.y1 + 0.12, z), 'rgba(42,30,18,0.28)', 0.75);
      seg(ctx, P(w.x1 + 0.12, w.y0, z), P(w.x1 + 0.12, w.y1, z), 'rgba(32,22,12,0.32)', 0.75);
    }

    // Зубцы на передних стенах
    for (let i = -3; i <= 3; i++) {
      const cx = i * 0.24;
      if (Math.abs(cx - g.cx) < 0.30) continue;
      drawIsoBox(ctx, P, cx - 0.06, cx + 0.06, w.y1 - 0.02, w.y1 + 0.12, w.h, w.h + 3.6, pal.stoneLit, pal.stoneDark, pal.stone, 0.85);
    }
    for (let i = -3; i <= 3; i++) {
      const cy = i * 0.24;
      drawIsoBox(ctx, P, w.x1 - 0.02, w.x1 + 0.12, cy - 0.06, cy + 0.06, w.h, w.h + 3.6, pal.stoneLit, pal.stoneDark, pal.stone, 0.85);
    }

    // Надвратная башня (барбакан) + королевский гербовый щит над аркой
    drawIsoBox(ctx, P, g.cx - g.hw, g.cx + g.hw, w.y1 - 0.16, w.y1 + 0.18, 0, g.h, pal.stoneLit, pal.stoneDark, pal.stone, 1.2);
    const sh = P(g.cx, w.y1 + 0.19, g.h - 3.6);
    poly(ctx, [[sh[0] - 4.2, sh[1] - 3.6], [sh[0] + 4.2, sh[1] - 3.6], [sh[0] + 4.2, sh[1] + 0.8], [sh[0], sh[1] + 4.4], [sh[0] - 4.2, sh[1] + 0.8]], pal.accent, pal.gold, 1.15);
    seg(ctx, [sh[0], sh[1] - 2.6], [sh[0], sh[1] + 3.2], pal.gold, 1.0);
    seg(ctx, [sh[0] - 2.6, sh[1] - 0.6], [sh[0] + 2.6, sh[1] - 0.6], pal.gold, 1.0);
    // Арочный проём ворот с железной решёткой (герсой)
    poly(ctx, [
      P(g.cx - 0.17, w.y1 + 0.19, 0.2), P(g.cx + 0.17, w.y1 + 0.19, 0.2),
      P(g.cx + 0.17, w.y1 + 0.19, 10.8), P(g.cx, w.y1 + 0.19, 14.5), P(g.cx - 0.17, w.y1 + 0.19, 10.8)
    ], '#22170f', INK, 1.15);
    for (let r = -2; r <= 2; r++) {
      const rx = g.cx + r * 0.06;
      seg(ctx, P(rx, w.y1 + 0.20, 4.5), P(rx, w.y1 + 0.20, 12.6), '#4e5258', 0.9);
    }
    seg(ctx, P(g.cx - 0.15, w.y1 + 0.20, 7.8), P(g.cx + 0.15, w.y1 + 0.20, 7.8), '#4e5258', 0.9);
    // Откидной деревянный мост перед воротами
    poly(ctx, [
      P(g.cx - 0.20, w.y1 + 0.18, 0.4), P(g.cx + 0.20, w.y1 + 0.18, 0.4),
      P(g.cx + 0.22, w.y1 + 0.56, 0.2), P(g.cx - 0.22, w.y1 + 0.56, 0.2)
    ], '#85582e', INK, 1.0);
    seg(ctx, P(g.cx - 0.18, w.y1 + 0.18, 13.5), P(g.cx - 0.20, w.y1 + 0.48, 0.6), '#353538', 0.9);
    seg(ctx, P(g.cx + 0.18, w.y1 + 0.18, 13.5), P(g.cx + 0.20, w.y1 + 0.48, 0.6), '#353538', 0.9);

    // Передняя правая угловая башня (+x, +y)
    drawTower(ctx, P, L.towers[3], pal, L.tier);
  }

  /* ======================== живые анимированные слои ======================== */
  function drawKnight(ctx, x, y, sc, opts) {
    const dir = opts.dir || 1;
    const walk = opts.walk || 0;
    const bob = opts.bob || 0;
    const accent = opts.accent || '#c23128';
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * sc, sc);
    ctx.fillStyle = 'rgba(20,14,8,0.25)';
    ctx.beginPath(); ctx.ellipse(0, 0.7, 3.6, 1.6, 0, 0, TAU); ctx.fill();
    const legA = opts.walking ? Math.sin(walk) * 2.0 : 0;
    seg(ctx, [-1.2, -4.0], [-1.4 + legA, 0.5], '#4b5058', 1.8);
    seg(ctx, [1.2, -4.0], [1.4 - legA, 0.5], '#4b5058', 1.8);
    poly(ctx, [[-2.4, -3.8], [2.4, -3.8], [2.2, -10.2 + bob], [-2.2, -10.2 + bob]], accent, INK, 0.85);
    // Рыцарский шлем
    ctx.fillStyle = '#bcc4cc'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(0, -12.0 + bob, 2.2, 0, TAU); ctx.fill(); ctx.stroke();
    // Копьё-алебарда
    seg(ctx, [3.0, 0.2], [3.2, -16.8 + bob], '#5c3c1e', 1.2);
    poly(ctx, [[2.0, -16.0 + bob], [4.4, -16.0 + bob], [3.2, -19.5 + bob]], '#dbe2e8', INK, 0.65);
    ctx.restore();
  }

  function drawCastleAnim(ctx, P, L, bx, by, sc, pat, flg, fh, env) {
    const pal = L.pal;
    const nightBoost = (env && env.night) ? 0.26 : 0;
    const Pp = function (x, y, z) { return P(bx + x * sc, by + y * sc, (z || 0) * sc); };

    // 1. Патрульный стражник на правой стене (+x) и двое часовых у ворот
    const wy = -0.55 + pat.wallU * 1.10;
    const wp = Pp(L.wall.x1 - 0.02, wy, L.wall.h + 0.5);
    drawKnight(ctx, wp[0], wp[1], sc * 0.82, {
      dir: pat.wallFacing, walking: true, walk: pat.walkPhase, accent: pal.accent
    });
    const g1 = Pp(L.gate.cx - 0.34, L.wall.y1 + 0.38, 0.3);
    const g2 = Pp(L.gate.cx + 0.34, L.wall.y1 + 0.38, 0.3);
    drawKnight(ctx, g1[0], g1[1], sc * 0.90, { dir: 1, bob: pat.guardBreath * 0.4, accent: pal.accent });
    drawKnight(ctx, g2[0], g2[1], sc * 0.90, { dir: -1, bob: -pat.guardBreath * 0.4, accent: pal.accent });

    // 2. Мерцающие жаровни у ворот и на башне
    for (let i = 0; i < L.braziers.length; i++) {
      const br = L.braziers[i];
      const fm = fh.flames[i];
      const p = Pp(br.x, br.y, br.z);
      const r = 13.5 * sc * fm.scale;
      const gr = ctx.createRadialGradient(p[0], p[1] - 2 * sc, 0, p[0], p[1] - 2 * sc, r);
      gr.addColorStop(0, 'rgba(255, 185, 65, ' + Math.min(0.88, fm.glow + nightBoost).toFixed(3) + ')');
      gr.addColorStop(1, 'rgba(255, 95, 20, 0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p[0], p[1] - 2 * sc, r, 0, TAU); ctx.fill();
      // Чаша жаровни
      poly(ctx, [[p[0] - 2.6 * sc, p[1]], [p[0] + 2.6 * sc, p[1]], [p[0] + 1.8 * sc, p[1] + 2.2 * sc], [p[0] - 1.8 * sc, p[1] + 2.2 * sc]], '#34302d', INK, Math.max(0.6, 0.8 * sc));
      // Язык пламени
      ctx.fillStyle = '#ff9824';
      ctx.beginPath();
      ctx.moveTo(p[0] - 2.2 * sc, p[1]);
      ctx.quadraticCurveTo(p[0] + fm.sway * sc, p[1] - 8.5 * sc * fm.scale, p[0] + 2.2 * sc, p[1]);
      ctx.fill();
      ctx.fillStyle = '#ffe77a';
      ctx.beginPath();
      ctx.moveTo(p[0] - 1.2 * sc, p[1]);
      ctx.quadraticCurveTo(p[0] + fm.sway * 0.5 * sc, p[1] - 5.2 * sc * fm.scale, p[0] + 1.2 * sc, p[1]);
      ctx.fill();
    }

    // 3. Настенные знамёна у ворот
    for (let i = 0; i < L.wallBanners.length; i++) {
      const wb = L.wallBanners[i];
      const bp = Pp(wb.x, wb.y, wb.z);
      const sw = flg.bannerSway * (i === 0 ? 1 : -0.8) * sc;
      poly(ctx, [
        [bp[0] - 3.0 * sc, bp[1]], [bp[0] + 3.0 * sc, bp[1]],
        [bp[0] + 3.0 * sc + sw, bp[1] + 10.5 * sc],
        [bp[0] + sw, bp[1] + 13.0 * sc],
        [bp[0] - 3.0 * sc + sw, bp[1] + 10.5 * sc]
      ], pal.accent, pal.gold, Math.max(0.75, 1.0 * sc));
    }

    // 4. Главный королевский штандарт на донжоне
    const kp = Pp(0, 0, L.keep.flagTopZ);
    ctx.save();
    ctx.translate(kp[0], kp[1]); ctx.scale(sc, sc);
    const len = 21.0 + L.tier * 3.5, h = 7.4 + L.tier * 0.7;
    const w1 = Math.sin(flg.mainWave) * 2.2, w2 = Math.sin(flg.mainWave - 1.3) * 3.0;
    ctx.fillStyle = pal.accent; ctx.strokeStyle = INK; ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.45, w1, len, w2);
    ctx.lineTo(len * 0.80, h * 0.5 + w2 * 0.7); ctx.lineTo(len, h + w2);
    ctx.quadraticCurveTo(len * 0.45, h + w1, 0, h); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Золотая корона/крест на штандарте
    ctx.strokeStyle = pal.gold; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(2.0, h * 0.5); ctx.quadraticCurveTo(len * 0.45, h * 0.5 + w1, len * 0.76, h * 0.5 + w2 * 0.7); ctx.stroke();
    ctx.restore();

    // 5. Парящие вокруг цитадели соколы
    for (let i = 0; i < fh.hawks.length; i++) {
      const hk = fh.hawks[i];
      const hp = Pp(hk.x, hk.y, hk.z);
      const wy = hk.wing * 2.6 * sc;
      ctx.strokeStyle = '#332418'; ctx.lineWidth = Math.max(0.9, 1.35 * sc);
      ctx.beginPath();
      ctx.moveTo(hp[0] - 4.2 * sc, hp[1] + wy);
      ctx.quadraticCurveTo(hp[0] - 1.8 * sc, hp[1] - 1.8 * sc, hp[0], hp[1]);
      ctx.quadraticCurveTo(hp[0] + 1.8 * sc, hp[1] - 1.8 * sc, hp[0] + 4.2 * sc, hp[1] + wy);
      ctx.stroke();
    }
  }

  function build(tier, mat, helpers) {
    const P = helpers.P;
    const custom = helpers.custom;
    const L = getCastleLayout(tier);
    const prims = [
      custom(-0.8, -0.8, 0, function (ctx) { drawBaseAndBackWalls(ctx, P, L); }),
      custom(0.0, 0.0, 12, function (ctx) { drawKeep(ctx, P, L); }),
      custom(0.9, 0.9, 20, function (ctx) { drawFrontWallsAndGate(ctx, P, L); })
    ];
    return { prims: prims, flags: [], smoke: [], castles: [L], actors: [] };
  }

  function drawAnim(ctx, L, bx, by, sc, t, P, env) {
    const phase = (bx || by) ? (((bx * 1.13 + by * 2.33) % 10) + 10) % 10 : 0;
    const tp = t + phase;
    drawCastleAnim(ctx, P, L, bx, by, sc, computePatrolState(tp), computeCastleFlags(tp), computeFlamesAndHawks(tp), env);
  }

  return {
    getCastleLayout: getCastleLayout,
    computePatrolState: computePatrolState,
    computeCastleFlags: computeCastleFlags,
    computeFlamesAndHawks: computeFlamesAndHawks,
    build: build,
    drawAnim: drawAnim
  };
});
