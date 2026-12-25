/*
 * Королевства — детализированное и анимированное «Стрельбище».
 * Двухэтажный павильон лучников с черепичной крышей и флюгером-стрелой,
 * крытая галерея стрелков с полосатым навесом, колчанами и стойками луков,
 * три соломенные мишени на треногах, двое живых лучников, натягивающих тетиву
 * и выпускающих летящие по дуге стрелы с попаданием и содроганием мишеней,
 * развевающиеся флажки ветроуказателя и тёплые фонари.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ArcheryRangeArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#24140b';

  function getArcheryLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));
    const wallH1 = 18.5 + t * 1.5;
    const wallH2 = 12.0 + t * 1.5;
    const wallTop = wallH1 + wallH2;
    const roofH = 18.5 + t * 1.8;
    const peakZ = wallTop + roofH;

    // Павильон лучников и мастерская стрел слева-сзади
    const lodge = {
      x0: -1.16, x1: -0.22,
      y0: -0.98, y1: -0.06,
      wallH1: wallH1, wallH2: wallH2, wallTop: wallTop,
      roofH: roofH, peakZ: peakZ
    };
    lodge.cx = (lodge.x0 + lodge.x1) * 0.5;
    lodge.cy = (lodge.y0 + lodge.y1) * 0.5;

    // Крытая галерея-навес стрелков на передне-левой стороне
    const gallery = {
      x0: -1.04, x1: -0.24,
      y0: 0.04, y1: 0.88,
      hBack: 17.5 + t * 0.8,
      hFront: 14.2 + t * 0.6
    };

    // Три мишени вдоль правого края полигона (+x)
    const targets = [
      { x: 0.84, y: -0.44, z: 12.5 },
      { x: 0.88, y: 0.06, z: 12.5 },
      { x: 0.84, y: 0.56, z: 12.5 }
    ];

    // Двое анимированных лучников в галерее
    const archers = [
      { x: -0.42, y: 0.24, targetIdx: 0, phase: 0.0 },
      { x: -0.40, y: 0.66, targetIdx: 2, phase: 1.55 }
    ];

    // Высокий флагшток-ветроуказатель на коньке павильона и правый флажок у мишеней
    const mainFlag = { x: lodge.cx, y: lodge.y0 + 0.14, baseZ: peakZ + 0.5, topZ: peakZ + 22.0 + t * 3.0 };
    const windSock = { x: 0.94, y: -0.78, baseZ: 0, topZ: 24.0 + t * 2.0 };
    const lanterns = [
      { x: lodge.x1 + 0.06, y: lodge.y1 - 0.16, z: wallH1 - 1.5 },
      { x: gallery.x1 + 0.04, y: gallery.y1 - 0.06, z: gallery.hFront - 1.5 }
    ];

    const palettes = [
      {
        roofMain: '#47723e', roofLit: '#5c8f50', roofDark: '#31522b',
        stripeA: '#b83c2a', stripeB: '#f2e8cf',
        stone: '#9a9285', plaster: '#e4d8be', timber: '#5c3b20',
        accent: '#b83c2a', gold: '#dca840'
      },
      {
        roofMain: '#386842', roofLit: '#4c8457', roofDark: '#26492d',
        stripeA: '#c23429', stripeB: '#f6eed9',
        stone: '#a59e90', plaster: '#eee4cd', timber: '#52331a',
        accent: '#c43429', gold: '#e8bb4c'
      },
      {
        roofMain: '#285a4a', roofLit: '#3a7864', roofDark: '#1c3f34',
        stripeA: '#cf2f27', stripeB: '#fbf3de',
        stone: '#b4aca0', plaster: '#f5eedc', timber: '#482b15',
        accent: '#d02d26', gold: '#f4cc5a'
      }
    ];

    return {
      tier: t,
      pal: palettes[t],
      lodge: lodge,
      gallery: gallery,
      targets: targets,
      archers: archers,
      mainFlag: mainFlag,
      windSock: windSock,
      lanterns: lanterns
    };
  }

  // 1. Цикл стрельбы лучников: натяжение лука -> выстрел -> полёт стрелы по параболе -> удар в мишень
  function computeArcheryShots(t) {
    const period = 3.2;
    const out = [];
    for (let i = 0; i < 2; i++) {
      const tp = t + i * 1.55;
      const p = ((tp % period) + period) % period;
      let draw = 0;
      let arrowU = -1; // -1 = нет летящей стрелы
      let impactShake = 0;

      if (p < 1.15) {
        draw = Math.min(1, p / 0.85);
      } else if (p < 1.80) {
        draw = Math.max(0, 1 - (p - 1.15) * 6.0);
        arrowU = (p - 1.15) / 0.65;
      } else if (p < 2.35) {
        const dp = p - 1.80;
        impactShake = Math.sin(dp * 28.0) * Math.exp(-dp * 5.0);
      }
      out.push({
        archerIdx: i,
        draw: draw,
        arrowU: arrowU,
        impactShake: impactShake
      });
    }
    return out;
  }

  // 2. Флаг ветра, ветроуказатель и фонари
  function computeWindAndLights(t) {
    return {
      flagWave: t * 5.6,
      sockWave: t * 6.2 + 0.8,
      lanternSway: Math.sin(t * 2.3) * 0.85,
      glowPulse: 0.34 + Math.sin(t * 7.2) * 0.08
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

  /* ======================== статические слои ======================== */
  function drawRangeGround(ctx, P) {
    poly(ctx, [
      P(-1.26, -1.04, 0), P(1.06, -0.96, 0), P(1.14, 0.86, 0),
      P(-0.34, 1.08, 0), P(-1.24, 0.94, 0)
    ], '#9f935e', 'rgba(60, 48, 22, 0.45)', 1.0);
    // Стрелковая дорожка
    poly(ctx, [
      P(-0.22, -0.58, 0.3), P(0.76, -0.58, 0.3), P(0.76, 0.72, 0.3), P(-0.22, 0.72, 0.3)
    ], '#b89e68', null);
    // Отметки дистанции
    for (let d = 0; d < 2; d++) {
      const lx = 0.08 + d * 0.32;
      seg(ctx, P(lx, -0.50, 0.4), P(lx, 0.66, 0.4), 'rgba(245, 238, 215, 0.55)', 1.2);
    }
    // Защитный земляной вал и тын позади мишеней (+x)
    poly(ctx, [
      P(0.96, -0.78, 0), P(1.12, -0.78, 0), P(1.12, 0.80, 0), P(0.96, 0.80, 0)
    ], '#7a6946', INK, 0.9);
    for (let i = 0; i <= 7; i++) {
      const py = -0.72 + i * 0.21;
      seg(ctx, P(1.04, py, 0), P(1.04, py, 14.5), '#684423', 2.4);
    }
    seg(ctx, P(1.04, -0.72, 5.5), P(1.04, 0.75, 5.5), '#8c6136', 1.6);
    seg(ctx, P(1.04, -0.72, 11.5), P(1.04, 0.75, 11.5), '#8c6136', 1.6);
  }

  function drawLodge(ctx, P, L) {
    const ld = L.lodge;
    const pal = L.pal;
    const plinth = 5.5 + L.tier * 0.6;

    // Каменный цоколь и первый этаж (+y и +x стены)
    poly(ctx, [P(ld.x0, ld.y1, 0), P(ld.x1, ld.y1, 0), P(ld.x1, ld.y1, plinth), P(ld.x0, ld.y1, plinth)], pal.stone, INK, 1.1);
    poly(ctx, [P(ld.x0, ld.y1, plinth), P(ld.x1, ld.y1, plinth), P(ld.x1, ld.y1, ld.wallH1), P(ld.x0, ld.y1, ld.wallH1)], '#9e7c56', INK, 1.1);
    poly(ctx, [P(ld.x1, ld.y0, 0), P(ld.x1, ld.y1, 0), P(ld.x1, ld.y1, plinth), P(ld.x1, ld.y0, plinth)], '#7d7569', INK, 1.1);
    poly(ctx, [P(ld.x1, ld.y0, plinth), P(ld.x1, ld.y1, plinth), P(ld.x1, ld.y1, ld.wallH1), P(ld.x1, ld.y0, ld.wallH1)], '#866644', INK, 1.1);

    // Второй фахверковый этаж (+y фронтон, конёк вдоль y!)
    poly(ctx, [
      P(ld.x0, ld.y1, ld.wallH1), P(ld.x1, ld.y1, ld.wallH1),
      P(ld.x1, ld.y1, ld.wallTop), P(ld.cx, ld.y1, ld.peakZ), P(ld.x0, ld.y1, ld.wallTop)
    ], pal.plaster, INK, 1.2);
    poly(ctx, [
      P(ld.x1, ld.y0, ld.wallH1), P(ld.x1, ld.y1, ld.wallH1),
      P(ld.x1, ld.y1, ld.wallTop), P(ld.x1, ld.y0, ld.wallTop)
    ], '#d8cbb0', INK, 1.15);

    // Фахверковые балки
    seg(ctx, P(ld.x0, ld.y1, ld.wallH1), P(ld.x1, ld.y1, ld.wallH1), pal.timber, 2.2);
    seg(ctx, P(ld.x0, ld.y1, ld.wallTop), P(ld.x1, ld.y1, ld.wallTop), pal.timber, 2.0);
    seg(ctx, P(ld.x1, ld.y0, ld.wallH1), P(ld.x1, ld.y1, ld.wallH1), pal.timber, 2.1);
    seg(ctx, P(ld.x0 + 0.16, ld.y1, ld.wallH1), P(ld.x0 + 0.16, ld.y1, ld.wallTop + 6.0), pal.timber, 1.4);
    seg(ctx, P(ld.x1 - 0.16, ld.y1, ld.wallH1), P(ld.x1 - 0.16, ld.y1, ld.wallTop + 6.0), pal.timber, 1.4);

    // Входная дверь на +x стене и окна с тёплым светом
    poly(ctx, [
      P(ld.x1 + 0.01, ld.cy - 0.14, 0.3), P(ld.x1 + 0.01, ld.cy + 0.14, 0.3),
      P(ld.x1 + 0.01, ld.cy + 0.14, 13.0), P(ld.x1 + 0.01, ld.cy - 0.14, 13.0)
    ], '#5e3c1f', INK, 1.1);
    poly(ctx, [
      P(ld.x1 + 0.01, ld.cy - 0.12, ld.wallH1 + 2.5), P(ld.x1 + 0.01, ld.cy + 0.12, ld.wallH1 + 2.5),
      P(ld.x1 + 0.01, ld.cy + 0.12, ld.wallTop - 2.0), P(ld.x1 + 0.01, ld.cy - 0.12, ld.wallTop - 2.0)
    ], '#f2cf78', INK, 0.85);
    // Круглая мишень-герб на фронтоне (+y)
    const em = P(ld.cx, ld.y1 + 0.02, ld.wallTop + 4.5);
    [['#f5eedc', 5.2], [pal.accent, 3.8], ['#f5eedc', 2.4], [pal.gold, 1.2]].forEach((r) => {
      ctx.fillStyle = r[0]; ctx.strokeStyle = INK; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.arc(em[0], em[1], r[1], 0, TAU); ctx.fill(); ctx.stroke();
    });

    // Двускатная крыша (конёк вдоль y)
    const ov = 0.08;
    poly(ctx, [
      P(ld.x0 - ov, ld.y0 - ov, ld.wallTop - 1.5), P(ld.x0 - ov, ld.y1 + ov, ld.wallTop - 1.5),
      P(ld.cx, ld.y1 + ov, ld.peakZ + 0.5), P(ld.cx, ld.y0 - ov, ld.peakZ + 0.5)
    ], pal.roofLit, INK, 1.2);
    poly(ctx, [
      P(ld.cx, ld.y0 - ov, ld.peakZ + 0.5), P(ld.cx, ld.y1 + ov, ld.peakZ + 0.5),
      P(ld.x1 + ov, ld.y1 + ov, ld.wallTop - 1.5), P(ld.x1 + ov, ld.y0 - ov, ld.wallTop - 1.5)
    ], pal.roofMain, INK, 1.25);
    for (let r = 1; r <= 4; r++) {
      const f = r / 5;
      const rx = ld.cx + (ld.x1 + ov - ld.cx) * f;
      const rz = ld.peakZ + 0.5 + (ld.wallTop - 1.5 - (ld.peakZ + 0.5)) * f;
      seg(ctx, P(rx, ld.y0 - ov + 0.02, rz), P(rx, ld.y1 + ov - 0.02, rz), 'rgba(20, 38, 20, 0.34)', 0.9);
    }
    seg(ctx, P(ld.cx, ld.y0 - ov, ld.peakZ + 1.0), P(ld.cx, ld.y1 + ov, ld.peakZ + 1.0), L.tier >= 2 ? pal.gold : '#a8844c', 2.6);
    // Флагштоки
    seg(ctx, P(L.mainFlag.x, L.mainFlag.y, L.mainFlag.baseZ), P(L.mainFlag.x, L.mainFlag.y, L.mainFlag.topZ), '#3e2c1b', 1.8);
    seg(ctx, P(L.windSock.x, L.windSock.y, 0), P(L.windSock.x, L.windSock.y, L.windSock.topZ), '#5a3b20', 1.7);
  }

  function drawGalleryBackAndRacks(ctx, P, L) {
    const g = L.gallery;
    const pal = L.pal;
    // Задние столбы галереи (-x) и стойка с луками/колчанами
    seg(ctx, P(g.x0, g.y0, 0), P(g.x0, g.y0, g.hBack), pal.timber, 2.3);
    seg(ctx, P(g.x0, g.y1, 0), P(g.x0, g.y1, g.hBack), pal.timber, 2.3);
    // Стойка с длинными луками вдоль заднего края галереи
    seg(ctx, P(g.x0 + 0.06, g.y0 + 0.12, 0), P(g.x0 + 0.06, g.y0 + 0.12, 10.5), '#754d29', 1.7);
    seg(ctx, P(g.x0 + 0.06, g.y1 - 0.14, 0), P(g.x0 + 0.06, g.y1 - 0.14, 10.5), '#754d29', 1.7);
    seg(ctx, P(g.x0 + 0.06, g.y0 + 0.12, 9.5), P(g.x0 + 0.06, g.y1 - 0.14, 9.5), '#8c6036', 1.5);
    // Бочка с колчанами стрел
    const bp = P(g.x1 - 0.08, g.y1 + 0.08, 4.0);
    ctx.fillStyle = '#7e522b'; ctx.strokeStyle = INK; ctx.lineWidth = 0.95;
    ctx.beginPath(); ctx.ellipse(bp[0], bp[1], 4.2, 5.2, 0, 0, TAU); ctx.fill(); ctx.stroke();
    for (let k = -2; k <= 2; k++) {
      seg(ctx, [bp[0] + k * 1.1, bp[1] - 3.5], [bp[0] + k * 1.6, bp[1] - 9.0], '#c9a66b', 0.9);
      ctx.fillStyle = pal.accent; ctx.fillRect(bp[0] + k * 1.6 - 0.8, bp[1] - 10.2, 1.8, 1.8);
    }
    // Передние столбы галереи (+x)
    seg(ctx, P(g.x1, g.y0, 0), P(g.x1, g.y0, g.hFront), pal.timber, 2.2);
    seg(ctx, P(g.x1, g.y1, 0), P(g.x1, g.y1, g.hFront), pal.timber, 2.2);
    // Барьер-стойка для стрелков
    seg(ctx, P(g.x1, g.y0, 6.2), P(g.x1, g.y1, 6.2), '#8c5e34', 2.1);
  }

  function drawGalleryAwning(ctx, P, L, bx, by, sc) {
    const g = L.gallery;
    const pal = L.pal;
    const Pp = function (x, y, z) { return P(bx + x * sc, by + y * sc, (z || 0) * sc); };
    const stripes = 6;
    for (let i = 0; i < stripes; i++) {
      const yA = g.y0 - 0.04 + (g.y1 - g.y0 + 0.10) * (i / stripes);
      const yB = g.y0 - 0.04 + (g.y1 - g.y0 + 0.10) * ((i + 1) / stripes);
      poly(ctx, [
        Pp(g.x0 - 0.05, yA, g.hBack + 0.5), Pp(g.x1 + 0.08, yA, g.hFront - 0.5),
        Pp(g.x1 + 0.08, yB, g.hFront - 0.5), Pp(g.x0 - 0.05, yB, g.hBack + 0.5)
      ], i % 2 === 0 ? pal.stripeA : pal.stripeB, INK, Math.max(0.6, 0.85 * sc));
    }
    // Золотая кайма навеса на 2-м уровне
    if (L.tier >= 2) {
      seg(ctx, Pp(g.x1 + 0.08, g.y0 - 0.04, g.hFront - 0.6), Pp(g.x1 + 0.08, g.y1 + 0.06, g.hFront - 0.6), pal.gold, Math.max(1.2, 1.8 * sc));
    }
  }

  /* ======================== живые анимированные слои ======================== */
  function drawTargetsAndArrowsAnim(ctx, P, L, bx, by, sc, shots) {
    const Pp = function (x, y, z) { return P(bx + x * sc, by + y * sc, (z || 0) * sc); };

    // 1. Три мишени (дрожат при попадании стрелы)
    for (let i = 0; i < L.targets.length; i++) {
      const tg = L.targets[i];
      let shake = 0;
      for (let s = 0; s < shots.length; s++) {
        if (L.archers[s].targetIdx === i) shake += shots[s].impactShake;
      }
      const base = Pp(tg.x, tg.y, 0);
      const ctr = Pp(tg.x, tg.y, tg.z);
      const sx = shake * 2.2 * sc;

      // Тренога
      seg(ctx, Pp(tg.x - 0.06, tg.y - 0.05, 0), [ctr[0] + sx, ctr[1]], '#6a4626', Math.max(1.0, 1.6 * sc));
      seg(ctx, Pp(tg.x - 0.04, tg.y + 0.06, 0), [ctr[0] + sx, ctr[1]], '#6a4626', Math.max(1.0, 1.6 * sc));
      seg(ctx, Pp(tg.x + 0.10, tg.y, 0), [ctr[0] + sx, ctr[1]], '#4f3219', Math.max(1.0, 1.5 * sc));
      // Соломенный щит мишени (ориентирован к стрелкам)
      const rings = [
        ['#d9b355', 7.4], ['#f6f0de', 6.2], ['#c63428', 4.6], ['#f6f0de', 3.0], ['#c63428', 1.6]
      ];
      for (let r = 0; r < rings.length; r++) {
        ctx.fillStyle = rings[r][0];
        ctx.strokeStyle = r === 0 ? INK : 'rgba(40,20,10,0.35)';
        ctx.lineWidth = Math.max(0.5, 0.8 * sc);
        ctx.beginPath();
        ctx.ellipse(ctr[0] + sx, ctr[1], rings[r][1] * 0.65 * sc, rings[r][1] * sc, 0, 0, TAU);
        ctx.fill();
        if (r === 0) ctx.stroke();
      }
      // Воткнутая стрела в центре мишени
      seg(ctx, [ctr[0] + sx - 1.5 * sc, ctr[1]], [ctr[0] + sx - 8.5 * sc, ctr[1] - 1.8 * sc], '#c89e5a', Math.max(0.75, 1.0 * sc));
      ctx.fillStyle = L.pal.accent;
      ctx.fillRect(ctr[0] + sx - 9.2 * sc, ctr[1] - 2.6 * sc, 2.0 * sc, 1.8 * sc);
      void base;
    }

    // 2. Двое живых лучников в галерее + летящие стрелы
    for (let i = 0; i < L.archers.length; i++) {
      const ar = L.archers[i];
      const sh = shots[i];
      const tg = L.targets[ar.targetIdx];
      const pos = Pp(ar.x, ar.y, 0);

      ctx.save();
      ctx.translate(pos[0], pos[1]);
      ctx.scale(sc, sc);
      ctx.fillStyle = 'rgba(20,14,8,0.24)';
      ctx.beginPath(); ctx.ellipse(0, 0.8, 4.0, 1.8, 0, 0, TAU); ctx.fill();
      // Ноги и туника лучника
      seg(ctx, [-1.4, -4.4], [-1.8, 0.6], '#3a2a1a', 1.9);
      seg(ctx, [1.4, -4.4], [1.8, 0.6], '#3a2a1a', 1.9);
      poly(ctx, [[-2.5, -4.2], [2.5, -4.2], [2.3, -10.8], [-2.3, -10.8]], '#3c6e3b', INK, 0.9);
      // Голова и капюшон/шлем
      ctx.fillStyle = '#e7bd94'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(0, -12.6, 2.2, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = L.tier >= 2 ? '#8f98a2' : '#2e572d';
      ctx.beginPath(); ctx.arc(0, -13.4, 2.5, Math.PI, TAU); ctx.fill(); ctx.stroke();
      // Лук и натягиваемая тетива (нацелен вверх-вправо к мишени)
      const bowX = 5.4, bowY = -10.2;
      ctx.strokeStyle = '#754920'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(bowX - 2.2, bowY, 5.2, -0.95, 0.95); ctx.stroke();
      const pullX = bowX - 1.5 - sh.draw * 3.8;
      ctx.strokeStyle = '#e8dfc8'; ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(bowX + 0.8, bowY - 4.3);
      ctx.lineTo(pullX, bowY);
      ctx.lineTo(bowX + 0.8, bowY + 4.3);
      ctx.stroke();
      // Стрела на тетиве при натяжении
      if (sh.draw > 0.1) {
        seg(ctx, [pullX, bowY], [bowX + 5.2 - sh.draw * 2.2, bowY - 1.2], '#d2a862', 1.0);
      }
      ctx.restore();

      // Летящая стрела по параболической дуге
      if (sh.arrowU >= 0 && sh.arrowU <= 1) {
        const u = sh.arrowU;
        const ax = ar.x + 0.14 + (tg.x - 0.08 - (ar.x + 0.14)) * u;
        const ay = ar.y + (tg.y - ar.y) * u;
        const az = 11.5 + (tg.z - 11.5) * u + Math.sin(u * Math.PI) * 9.5;
        const uPrev = Math.max(0, u - 0.11);
        const px = ar.x + 0.14 + (tg.x - 0.08 - (ar.x + 0.14)) * uPrev;
        const py = ar.y + (tg.y - ar.y) * uPrev;
        const pz = 11.5 + (tg.z - 11.5) * uPrev + Math.sin(uPrev * Math.PI) * 9.5;
        const p0 = Pp(px, py, pz), p1 = Pp(ax, ay, az);
        seg(ctx, p0, p1, '#f3d485', Math.max(1.1, 1.6 * sc));
        ctx.fillStyle = L.pal.accent;
        ctx.beginPath(); ctx.arc(p0[0], p0[1], 1.2 * sc, 0, TAU); ctx.fill();
      }
    }
  }

  function drawWindAndLightsAnim(ctx, P, L, bx, by, sc, wl, env) {
    const pal = L.pal;
    const nightBoost = (env && env.night) ? 0.25 : 0;

    // 1. Главный флаг на павильоне
    const fp = P(bx + L.mainFlag.x * sc, by + L.mainFlag.y * sc, L.mainFlag.topZ * sc);
    ctx.save();
    ctx.translate(fp[0], fp[1]); ctx.scale(sc, sc);
    const len = 17.5 + L.tier * 3.0, h = 5.4 + L.tier * 0.5;
    const w1 = Math.sin(wl.flagWave) * 2.0, w2 = Math.sin(wl.flagWave - 1.3) * 2.6;
    ctx.fillStyle = pal.accent; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.45, w1, len, w2);
    ctx.lineTo(len * 0.78, h * 0.5 + w2 * 0.7); ctx.lineTo(len, h + w2);
    ctx.quadraticCurveTo(len * 0.45, h + w1, 0, h); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = pal.gold; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(1.5, h * 0.5); ctx.quadraticCurveTo(len * 0.45, h * 0.5 + w1, len * 0.72, h * 0.5 + w2 * 0.7); ctx.stroke();
    ctx.restore();

    // 2. Полосатый ветроуказатель у мишеней
    const wp = P(bx + L.windSock.x * sc, by + L.windSock.y * sc, L.windSock.topZ * sc);
    ctx.save();
    ctx.translate(wp[0], wp[1]); ctx.scale(sc, sc);
    const sw = Math.sin(wl.sockWave) * 2.0;
    poly(ctx, [[0, -1.6], [11.5, -0.6 + sw], [11.5, 1.4 + sw], [0, 2.0]], pal.stripeA, INK, 0.8);
    poly(ctx, [[3.8, -1.3 + sw * 0.3], [7.2, -0.9 + sw * 0.6], [7.2, 1.6 + sw * 0.6], [3.8, 1.8 + sw * 0.3]], pal.stripeB, null);
    ctx.restore();

    // 3. Фонари
    for (let i = 0; i < L.lanterns.length; i++) {
      const ln = L.lanterns[i];
      const top = P(bx + ln.x * sc, by + ln.y * sc, ln.z * sc);
      const lx = top[0] + wl.lanternSway * (i === 0 ? 1 : -1) * sc;
      const ly = top[1] + 3.2 * sc;
      const gr = ctx.createRadialGradient(lx, ly, 0, lx, ly, 11 * sc);
      gr.addColorStop(0, 'rgba(255, 212, 96, ' + Math.min(0.85, wl.glowPulse + nightBoost).toFixed(3) + ')');
      gr.addColorStop(1, 'rgba(255, 150, 35, 0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(lx, ly, 11 * sc, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffe582'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(0.6, 0.85 * sc);
      ctx.beginPath(); ctx.roundRect(lx - 1.7 * sc, ly - 1.9 * sc, 3.4 * sc, 4.0 * sc, 0.7 * sc); ctx.fill(); ctx.stroke();
    }
  }

  function build(tier, mat, helpers) {
    const P = helpers.P;
    const custom = helpers.custom;
    const L = getArcheryLayout(tier);
    const prims = [
      custom(-1.2, -1.1, 0, function (ctx) { drawRangeGround(ctx, P, L); }),
      custom(-0.7, -0.5, 8, function (ctx) { drawLodge(ctx, P, L); }),
      custom(-0.6, 0.5, 14, function (ctx) { drawGalleryBackAndRacks(ctx, P, L); })
    ];
    return { prims: prims, flags: [], smoke: [], archeryranges: [L], actors: [] };
  }

  function drawAnim(ctx, L, bx, by, sc, t, P, env) {
    const phase = (bx || by) ? (((bx * 1.19 + by * 2.41) % 10) + 10) % 10 : 0;
    const tp = t + phase;
    drawTargetsAndArrowsAnim(ctx, P, L, bx, by, sc, computeArcheryShots(tp));
    // Полосатый навес галереи поверх лучников для честной глубины
    drawGalleryAwning(ctx, P, L, bx, by, sc);
    drawWindAndLightsAnim(ctx, P, L, bx, by, sc, computeWindAndLights(tp), env);
  }

  return {
    getArcheryLayout: getArcheryLayout,
    computeArcheryShots: computeArcheryShots,
    computeWindAndLights: computeWindAndLights,
    build: build,
    drawAnim: drawAnim
  };
});
