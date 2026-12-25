/*
 * Королевства — детализированная и анимированная «Хижина строителя».
 * Мастерская главного зодчего на каменном цоколе:
 * бревенчато-фахверковая или каменная артель с навесом-верстаком,
 * работающий строительный кран-лебёдка с поднимающимся каменным блоком,
 * строительные леса, плотник с молотком и разлетающимися щепками,
 * зодчий у чертёжного стола со свитком плана, тёплый очаг с дымом,
 * мерцающий фонарь и качающаяся вывеска с молотком.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BuildersHutArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#23160d';

  function getBuildersHutLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));
    const plinthH = 6.0 + t * 1.2;
    const wallH = 15.5 + t * 2.4;
    const roofH = 14.0 + t * 2.0;

    // Основной дом мастерской
    const hall = {
      x0: -0.78, x1: 0.14,
      y0: -0.72, y1: 0.24,
      plinthH: plinthH,
      wallH: wallH,
      eaveZ: plinthH + wallH,
      roofH: roofH,
      ridgeZ: plinthH + wallH + roofH
    };

    // Открытый крытый навес-верстак с чертежами спереди-слева
    const shed = {
      x0: -0.82, x1: -0.18,
      y0: 0.24, y1: 0.68,
      h: 13.0 + t * 1.0
    };

    // Рабочий строительный кран-стрела и леса справа
    const crane = {
      baseX: 0.50,
      baseY: -0.34,
      topZ: 34 + t * 4,
      hookX: 0.66,
      hookY: 0.14,
      minZ: 5.5,
      maxZ: 24 + t * 3
    };

    // Печная труба
    const chimney = {
      x: -0.56,
      y: -0.54,
      baseZ: hall.eaveZ + 1,
      topZ: hall.ridgeZ + 7.5
    };

    // Фонарь мастерской
    const lantern = {
      x: 0.08,
      y: hall.y1 + 0.08,
      z: plinthH + 9.2
    };

    // Вывеска с молотком
    const sign = {
      x: -0.44,
      y: hall.y1 + 0.08,
      z: plinthH + 11.2
    };

    // Плотник у козел с балкой
    const carpenter = {
      x: 0.34,
      y: 0.56
    };

    // Зодчий у чертёжного стола
    const architect = {
      x: -0.44,
      y: 0.54
    };

    const palettes = [
      {
        stone: '#91897b', stoneLit: '#aba395', stoneDark: '#6f685c',
        wall: '#b78652', wallLit: '#cd9b65', wallDark: '#8b6236',
        roof: '#8c562c', roofLit: '#a86b3a', roofDark: '#633a1b',
        trim: '#56371d', accent: '#b84b2a', gold: '#dfb242'
      },
      {
        stone: '#9d9688', stoneLit: '#b6afa2', stoneDark: '#777064',
        wall: '#e4d8c1', wallLit: '#f3e9d6', wallDark: '#bfb198',
        roof: '#9e3e2a', roofLit: '#bc523c', roofDark: '#712819',
        trim: '#5b3c22', accent: '#c9412b', gold: '#ecc048'
      },
      {
        stone: '#b6b0a3', stoneLit: '#d0cabd', stoneDark: '#8a8477',
        wall: '#f2ead9', wallLit: '#fcf6ea', wallDark: '#cac0ac',
        roof: '#355e82', roofLit: '#4b7ba4', roofDark: '#23415c',
        trim: '#d4a63a', accent: '#c9332a', gold: '#f6cf5d'
      }
    ];

    return {
      tier: t,
      pal: palettes[t],
      hall: hall,
      shed: shed,
      crane: crane,
      chimney: chimney,
      lantern: lantern,
      sign: sign,
      carpenter: carpenter,
      architect: architect
    };
  }

  /* ---------------------- Чистые функции анимации ---------------------- */
  function computeCraneHoistState(t, layout) {
    const cycle = (Math.sin(t * 0.95) + 1) * 0.5; // 0..1 плавный подъём/опускание
    const loadZ = layout.crane.minZ + cycle * (layout.crane.maxZ - layout.crane.minZ);
    const swing = Math.sin(t * 1.9) * 1.6;
    const wheelAngle = t * 1.8 * Math.cos(t * 0.95);
    return {
      cycle: cycle,
      loadZ: loadZ,
      swing: swing,
      wheelAngle: wheelAngle
    };
  }

  function computeCarpenterState(t) {
    const ph = (t * 2.8) % 1;
    // Быстрый удар молотком вниз в конце фазы
    const strike = ph < 0.72 ? Math.sin((ph / 0.72) * Math.PI * 0.5) : Math.cos(((ph - 0.72) / 0.28) * Math.PI * 0.5);
    const impact = ph > 0.82 && ph < 0.96 ? (ph - 0.82) / 0.14 : 0;
    return {
      armAngle: -0.9 + strike * 1.65,
      bodyLean: strike * 0.14,
      impact: impact
    };
  }

  function computeArchitectState(t) {
    return {
      headTilt: Math.sin(t * 1.6 + 0.5) * 0.12,
      handPoint: Math.sin(t * 2.4) * 2.2
    };
  }

  function computeSignAndLanternState(t) {
    return {
      signSway: Math.sin(t * 2.1 + 1.1) * 0.10,
      lanternGlow: 0.78 + Math.sin(t * 7.2 + 0.9) * 0.15 + Math.sin(t * 12.6) * 0.07,
      pennantWave: Math.sin(t * 4.8 + 0.4) * 2.4
    };
  }

  function computeChimneyWisps(t) {
    const out = [];
    for (let i = 0; i < 4; i++) {
      const k = ((t * 0.36 + i * 0.25) % 1 + 1) % 1;
      out.push({
        dx: Math.sin(t * 1.5 + i * 2.0) * 3.2 + k * 7.0,
        dy: -k * 23,
        r: 2.1 + k * 4.8,
        alpha: Math.sin(k * Math.PI) * 0.36
      });
    }
    return out;
  }

  /* ---------------------- Вспомогательные примитивы ---------------------- */
  function poly(ctx, P, pts, fill, stroke, lw) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const s = P(pts[i][0], pts[i][1], pts[i][2]);
      if (i === 0) ctx.moveTo(s[0], s[1]);
      else ctx.lineTo(s[0], s[1]);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 0.8; ctx.stroke(); }
  }

  function isoBox(ctx, P, x0, y0, z0, x1, y1, z1, topC, leftC, rightC, stroke) {
    const st = stroke || INK;
    poly(ctx, P, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], topC, st, 0.75);
    poly(ctx, P, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], leftC, st, 0.8);
    poly(ctx, P, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], rightC, st, 0.8);
  }

  function drawRoofRows(ctx, P, r0, r1, e1, e0, rows, col) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 0.65;
    for (let i = 1; i < rows; i++) {
      const k = i / rows;
      const a = [r0[0] + (e0[0] - r0[0]) * k, r0[1] + (e0[1] - r0[1]) * k, r0[2] + (e0[2] - r0[2]) * k];
      const b = [r1[0] + (e1[0] - r1[0]) * k, r1[1] + (e1[1] - r1[1]) * k, r1[2] + (e1[2] - r1[2]) * k];
      const pa = P(a[0], a[1], a[2]), pb = P(b[0], b[1], b[2]);
      ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
    }
  }

  /* ---------------------- Статичный рендер спрайта ---------------------- */
  function build(tier, mats, api) {
    const L = getBuildersHutLayout(tier);
    const P = api.P;
    const custom = api.custom;
    const pal = L.pal;
    const h = L.hall;
    const sh = L.shed;
    const cr = L.crane;
    const prims = [];

    // 1. Строительный дворик и каменный цоколь
    prims.push({
      d: -50, z: -2,
      draw: function (ctx) {
        poly(ctx, P, [[-0.96, -0.84, 0], [0.90, -0.84, 0], [0.90, 0.84, 0], [-0.96, 0.84, 0]], 'rgba(136,118,88,0.52)', 'rgba(65,52,36,0.45)', 0.9);
        isoBox(ctx, P, h.x0 - 0.08, h.y0 - 0.08, 0, h.x1 + 0.08, h.y1 + 0.08, h.plinthH, pal.stoneLit, pal.stone, pal.stoneDark);
      }
    });

    // 2. Главный корпус мастерской строителей
    prims.push(custom((h.x0 + h.x1) * 0.5, (h.y0 + h.y1) * 0.5, h.plinthH, function (ctx) {
      isoBox(ctx, P, h.x0, h.y0, h.plinthH, h.x1, h.y1, h.eaveZ, pal.wallLit, pal.wall, pal.wallDark);

      // Брёвна / фахверковые балки
      ctx.strokeStyle = pal.trim;
      ctx.lineWidth = 1.6;
      const segs = [
        [[h.x0, h.y1, h.plinthH + 0.6], [h.x1, h.y1, h.plinthH + 0.6]],
        [[h.x0, h.y1, h.eaveZ - 0.7], [h.x1, h.y1, h.eaveZ - 0.7]],
        [[h.x1, h.y0, h.plinthH + 0.6], [h.x1, h.y1, h.plinthH + 0.6]],
        [[h.x1, h.y0, h.eaveZ - 0.7], [h.x1, h.y1, h.eaveZ - 0.7]],
        [[h.x0 + 0.04, h.y1, h.plinthH], [h.x0 + 0.04, h.y1, h.eaveZ]],
        [[h.x1 - 0.04, h.y1, h.plinthH], [h.x1 - 0.04, h.y1, h.eaveZ]],
        [[h.x1, h.y0 + 0.04, h.plinthH], [h.x1, h.y0 + 0.04, h.eaveZ]]
      ];
      for (let i = 0; i < segs.length; i++) {
        const a = P(segs[i][0][0], segs[i][0][1], segs[i][0][2]);
        const b = P(segs[i][1][0], segs[i][1][1], segs[i][1][2]);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }

      // Дверь мастерской и светящиеся окошки
      poly(ctx, P, [[-0.24, h.y1 + 0.01, h.plinthH], [0.02, h.y1 + 0.01, h.plinthH], [0.02, h.y1 + 0.01, h.plinthH + 11.2], [-0.24, h.y1 + 0.01, h.plinthH + 11.2]], '#643c1d', INK, 0.75);
      poly(ctx, P, [[-0.66, h.y1 + 0.01, h.plinthH + 4.8], [-0.42, h.y1 + 0.01, h.plinthH + 4.8], [-0.42, h.y1 + 0.01, h.plinthH + 11.4], [-0.66, h.y1 + 0.01, h.plinthH + 11.4]], '#ffcf72', '#4a2d17', 0.85);
      poly(ctx, P, [[h.x1 + 0.01, -0.36, h.plinthH + 5.0], [h.x1 + 0.01, -0.06, h.plinthH + 5.0], [h.x1 + 0.01, -0.06, h.plinthH + 11.4], [h.x1 + 0.01, -0.36, h.plinthH + 11.4]], '#ffca6b', '#4a2d17', 0.85);

      // Двускатная кровля (конёк вдоль X)
      const my = (h.y0 + h.y1) * 0.5;
      const ov = 0.09;
      const rL = [h.x0 - ov, my, h.ridgeZ];
      const rR = [h.x1 + ov, my, h.ridgeZ];
      poly(ctx, P, [rL, rR, [h.x1 + ov, h.y1 + ov, h.eaveZ - 1.2], [h.x0 - ov, h.y1 + ov, h.eaveZ - 1.2]], pal.roofLit, INK, 0.9);
      drawRoofRows(ctx, P, rL, rR, [h.x1 + ov, h.y1 + ov, h.eaveZ - 1.2], [h.x0 - ov, h.y1 + ov, h.eaveZ - 1.2], 6, 'rgba(30,15,8,0.28)');
      poly(ctx, P, [rR, rL, [h.x0 - ov, h.y0 - ov, h.eaveZ - 1.2], [h.x1 + ov, h.y0 - ov, h.eaveZ - 1.2]], pal.roofDark, INK, 0.8);
      // Фронтон (+x) с балкой
      poly(ctx, P, [[h.x1 + 0.01, h.y0, h.eaveZ], [h.x1 + 0.01, h.y1, h.eaveZ], [h.x1 + 0.01, my, h.ridgeZ - 0.6]], pal.wallDark, INK, 0.8);
      // Конёк
      const ra = P(rL[0], rL[1], rL[2]), rb = P(rR[0], rR[1], rR[2]);
      ctx.strokeStyle = pal.gold; ctx.lineWidth = 1.9;
      ctx.beginPath(); ctx.moveTo(ra[0], ra[1]); ctx.lineTo(rb[0], rb[1]); ctx.stroke();
    }));

    // 3. Труба очага
    prims.push(custom(L.chimney.x, L.chimney.y, L.chimney.baseZ, function (ctx) {
      isoBox(ctx, P, L.chimney.x - 0.09, L.chimney.y - 0.09, L.chimney.baseZ, L.chimney.x + 0.09, L.chimney.y + 0.09, L.chimney.topZ, '#332820', '#8d8073', '#6b6055');
    }));

    // 4. Навес-верстак с чертёжным столом (спереди-слева)
    prims.push(custom((sh.x0 + sh.x1) * 0.5, (sh.y0 + sh.y1) * 0.5, 0, function (ctx) {
      // Стол зодчего с развёрнутым сине-белым чертежом замка
      isoBox(ctx, P, -0.74, 0.34, 0, -0.32, 0.58, 6.2, '#a3713c', '#7c5228', '#5b3a1b');
      poly(ctx, P, [[-0.70, 0.38, 6.5], [-0.36, 0.38, 6.5], [-0.36, 0.54, 6.5], [-0.70, 0.54, 6.5]], '#f5eccd', '#44688f', 0.8);
      // Опорные столбы и односкатный навес
      ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 1.7;
      [[sh.x0 + 0.04, sh.y1 - 0.03], [sh.x1 - 0.04, sh.y1 - 0.03]].forEach(function (c) {
        const a = P(c[0], c[1], 0), b = P(c[0], c[1], sh.h - 2);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      });
      poly(ctx, P, [[sh.x0, sh.y0, sh.h + 2.5], [sh.x1, sh.y0, sh.h + 2.5], [sh.x1, sh.y1 + 0.04, sh.h - 2.2], [sh.x0, sh.y1 + 0.04, sh.h - 2.2]], pal.roof, INK, 0.85);
    }));

    // 5. Строительные леса, башня крана, штабель брёвен и тёсаных каменных блоков
    prims.push(custom(cr.baseX, cr.baseY, 0, function (ctx) {
      // Деревянные леса с настилом
      ctx.strokeStyle = '#754e28'; ctx.lineWidth = 1.8;
      [[0.26, -0.58], [0.68, -0.58], [0.68, -0.14], [0.26, -0.14]].forEach(function (c) {
        const a = P(c[0], c[1], 0), b = P(c[0], c[1], cr.topZ - 8);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      });
      // Настил на середине высоты
      poly(ctx, P, [[0.24, -0.60, 14], [0.70, -0.60, 14], [0.70, -0.12, 14], [0.24, -0.12, 14]], '#b6864c', INK, 0.75);
      // Мачта и наклонная стрела крана
      ctx.strokeStyle = '#4f3218'; ctx.lineWidth = 2.6;
      const m0 = P(cr.baseX, cr.baseY, 0), m1 = P(cr.baseX, cr.baseY, cr.topZ);
      const tip = P(cr.hookX, cr.hookY, cr.topZ + 4);
      ctx.beginPath(); ctx.moveTo(m0[0], m0[1]); ctx.lineTo(m1[0], m1[1]); ctx.stroke();
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(m1[0], m1[1] + 5); ctx.lineTo(tip[0], tip[1]); ctx.stroke();
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(m1[0], m1[1]); ctx.lineTo(tip[0], tip[1]); ctx.stroke();

      // Штабель тёсаных каменных блоков и брёвен у плотника
      isoBox(ctx, P, 0.44, 0.36, 0, 0.66, 0.56, 5.2, pal.stoneLit, pal.stone, pal.stoneDark);
      isoBox(ctx, P, 0.66, 0.38, 0, 0.84, 0.56, 4.8, pal.stoneLit, pal.stone, pal.stoneDark);
      isoBox(ctx, P, 0.54, 0.40, 5.2, 0.74, 0.54, 9.6, pal.stoneLit, pal.stone, pal.stoneDark);
      // Козлы с бревном для плотника
      isoBox(ctx, P, 0.08, 0.46, 3.2, 0.46, 0.58, 6.2, '#d9aa6e', '#a9753c', '#7b5225');
    }));

    return {
      prims: prims,
      flags: [],
      smoke: [],
      buildershuts: [{ tier: L.tier, layout: L, civ: mats ? mats.civ : '#b8322a' }],
      actors: []
    };
  }

  /* ---------------------- Живые анимации поверх спрайта ---------------------- */
  function drawAnim(ctx, item, bx, by, sc, t, P) {
    const L = item.layout;
    const pal = L.pal;
    const lp = function (x, y, z) { return P(bx + x * sc, by + y * sc, z * sc); };

    // 1. Работающий кран-лебёдка: шкив, трос и поднимающийся каменный блок
    const ch = computeCraneHoistState(t, L);
    const tip = lp(L.crane.hookX, L.crane.hookY, L.crane.topZ + 4);
    const loadPos = lp(L.crane.hookX, L.crane.hookY, ch.loadZ);
    const lx = loadPos[0] + ch.swing * sc;
    const ly = loadPos[1];
    // Колесо шкива на конце стрелы
    ctx.fillStyle = '#5c3c1e'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8 * sc;
    ctx.beginPath(); ctx.arc(tip[0], tip[1], 3.0 * sc, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#d4a63a'; ctx.lineWidth = 0.7 * sc;
    ctx.beginPath();
    ctx.moveTo(tip[0] + Math.cos(ch.wheelAngle) * 2.5 * sc, tip[1] + Math.sin(ch.wheelAngle) * 2.5 * sc);
    ctx.lineTo(tip[0] - Math.cos(ch.wheelAngle) * 2.5 * sc, tip[1] - Math.sin(ch.wheelAngle) * 2.5 * sc);
    ctx.stroke();
    // Трос
    ctx.strokeStyle = '#cbb48a'; ctx.lineWidth = 1.1 * sc;
    ctx.beginPath(); ctx.moveTo(tip[0], tip[1]); ctx.lineTo(lx, ly - 5 * sc); ctx.stroke();
    // Подвешенный каменный блок в стропах
    ctx.fillStyle = pal.stoneLit; ctx.strokeStyle = INK; ctx.lineWidth = 0.8 * sc;
    ctx.fillRect(lx - 5.2 * sc, ly - 4.5 * sc, 10.4 * sc, 6.8 * sc);
    ctx.strokeRect(lx - 5.2 * sc, ly - 4.5 * sc, 10.4 * sc, 6.8 * sc);
    ctx.strokeStyle = '#8b683b'; ctx.lineWidth = 0.9 * sc;
    ctx.beginPath(); ctx.moveTo(lx - 3 * sc, ly - 4.5 * sc); ctx.lineTo(lx - 3 * sc, ly + 2.3 * sc); ctx.moveTo(lx + 3 * sc, ly - 4.5 * sc); ctx.lineTo(lx + 3 * sc, ly + 2.3 * sc); ctx.stroke();

    // 2. Развевающийся вымпел артели на коньке крыши
    const sl = computeSignAndLanternState(t);
    const flBase = lp(L.hall.x0 + 0.14, (L.hall.y0 + L.hall.y1) * 0.5, L.hall.ridgeZ);
    const flTop = lp(L.hall.x0 + 0.14, (L.hall.y0 + L.hall.y1) * 0.5, L.hall.ridgeZ + 14);
    ctx.strokeStyle = '#3a2414'; ctx.lineWidth = 1.3 * sc;
    ctx.beginPath(); ctx.moveTo(flBase[0], flBase[1]); ctx.lineTo(flTop[0], flTop[1]); ctx.stroke();
    ctx.fillStyle = item.civ || pal.accent; ctx.strokeStyle = pal.gold; ctx.lineWidth = 0.7 * sc;
    ctx.beginPath();
    ctx.moveTo(flTop[0], flTop[1]);
    ctx.quadraticCurveTo(flTop[0] + 6 * sc, flTop[1] + sl.pennantWave * 0.5 * sc, flTop[0] + 12.5 * sc, flTop[1] + 2 * sc + sl.pennantWave * sc);
    ctx.lineTo(flTop[0] + 9.5 * sc, flTop[1] + 4.5 * sc + sl.pennantWave * 0.7 * sc);
    ctx.lineTo(flTop[0], flTop[1] + 5.2 * sc);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // 3. Качающаяся вывеска с молотком
    const sa = lp(L.sign.x, L.sign.y - 0.08, L.sign.z);
    const sb = lp(L.sign.x, L.sign.y + 0.14, L.sign.z);
    ctx.strokeStyle = '#2d1e12'; ctx.lineWidth = 1.3 * sc;
    ctx.beginPath(); ctx.moveTo(sa[0], sa[1]); ctx.lineTo(sb[0], sb[1]); ctx.stroke();
    ctx.save();
    ctx.translate(sb[0], sb[1]);
    ctx.rotate(sl.signSway);
    const sw = 12 * sc, sh = 10 * sc;
    ctx.fillStyle = '#734822'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8 * sc;
    ctx.fillRect(-sw / 2, 2 * sc, sw, sh); ctx.strokeRect(-sw / 2, 2 * sc, sw, sh);
    ctx.fillStyle = '#f5e5bd';
    ctx.fillRect(-sw / 2 + 1.3 * sc, 3.3 * sc, sw - 2.6 * sc, sh - 2.6 * sc);
    // Символ молотка
    ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 1.3 * sc;
    ctx.beginPath(); ctx.moveTo(-2.2 * sc, 9.6 * sc); ctx.lineTo(1.5 * sc, 5.8 * sc); ctx.stroke();
    ctx.fillStyle = '#4e555d'; ctx.fillRect(0.2 * sc, 4.4 * sc, 3.8 * sc, 2.2 * sc);
    ctx.restore();

    // 4. Мерцающий фонарь у крыльца
    const lPos = lp(L.lantern.x, L.lantern.y, L.lantern.z);
    const gr = ctx.createRadialGradient(lPos[0], lPos[1] + 2 * sc, 0, lPos[0], lPos[1] + 2 * sc, 12 * sc);
    gr.addColorStop(0, 'rgba(255,205,95,' + (0.46 * sl.lanternGlow).toFixed(3) + ')');
    gr.addColorStop(1, 'rgba(255,140,35,0)');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(lPos[0], lPos[1] + 2 * sc, 12 * sc, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffdf85'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7 * sc;
    ctx.fillRect(lPos[0] - 1.8 * sc, lPos[1] - 0.5 * sc, 3.6 * sc, 4.6 * sc);
    ctx.strokeRect(lPos[0] - 1.8 * sc, lPos[1] - 0.5 * sc, 3.6 * sc, 4.6 * sc);

    // 5. Мастер-плотник с молотком и разлетающимися щепками
    const carp = computeCarpenterState(t);
    const cp = lp(L.carpenter.x, L.carpenter.y, 0);
    ctx.save();
    ctx.translate(cp[0], cp[1]);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(0, 0, 4.4 * sc, 1.7 * sc, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3e2a18'; ctx.lineWidth = 1.6 * sc;
    ctx.beginPath(); ctx.moveTo(-1.4 * sc, -4 * sc); ctx.lineTo(-1.4 * sc, 0); ctx.moveTo(1.4 * sc, -4 * sc); ctx.lineTo(1.4 * sc, 0); ctx.stroke();
    ctx.save(); ctx.rotate(-carp.bodyLean);
    ctx.fillStyle = '#8b5e34'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7 * sc;
    ctx.fillRect(-2.8 * sc, -11.5 * sc, 5.6 * sc, 7.8 * sc); ctx.strokeRect(-2.8 * sc, -11.5 * sc, 5.6 * sc, 7.8 * sc);
    ctx.fillStyle = '#d6c198'; ctx.fillRect(-1.8 * sc, -9.2 * sc, 3.6 * sc, 5.2 * sc); // фартук
    ctx.fillStyle = '#ecc095'; ctx.beginPath(); ctx.arc(0, -14.0 * sc, 2.4 * sc, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9a713c'; ctx.beginPath(); ctx.ellipse(0, -16.0 * sc, 3.0 * sc, 1.2 * sc, 0, 0, TAU); ctx.fill();
    // Рука с молотком
    ctx.save(); ctx.translate(-2.2 * sc, -10.5 * sc); ctx.rotate(carp.armAngle);
    ctx.strokeStyle = '#8b5e34'; ctx.lineWidth = 1.5 * sc;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-4.8 * sc, 0); ctx.stroke();
    ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 1.1 * sc;
    ctx.beginPath(); ctx.moveTo(-4.8 * sc, 0); ctx.lineTo(-4.8 * sc, -4.5 * sc); ctx.stroke();
    ctx.fillStyle = '#5a626b'; ctx.fillRect(-6.8 * sc, -5.8 * sc, 4.0 * sc, 2.1 * sc);
    ctx.restore();
    ctx.restore();
    // Щепки при ударе молотка
    if (carp.impact > 0) {
      for (let i = 0; i < 3; i++) {
        const k = carp.impact;
        ctx.fillStyle = 'rgba(240,206,132,' + (1 - k).toFixed(2) + ')';
        ctx.fillRect((-7 - i * 2.5 - k * 5) * sc, (-7 - k * (4 + i * 2) + k * k * 6) * sc, 1.6 * sc, 1.6 * sc);
      }
    }
    ctx.restore();

    // 6. Зодчий у чертёжного стола
    const arch = computeArchitectState(t);
    const ap = lp(L.architect.x, L.architect.y, 0);
    ctx.save();
    ctx.translate(ap[0], ap[1]);
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.beginPath(); ctx.ellipse(0, 0, 4.0 * sc, 1.6 * sc, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3b5978'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7 * sc;
    ctx.beginPath(); ctx.moveTo(-2.8 * sc, -11.4 * sc); ctx.lineTo(2.8 * sc, -11.4 * sc); ctx.lineTo(3.4 * sc, -1.0 * sc); ctx.lineTo(-3.4 * sc, -1.0 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2c89e'; ctx.beginPath(); ctx.arc(arch.headTilt * 4 * sc, -13.8 * sc, 2.3 * sc, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#3b5978'; ctx.lineWidth = 1.4 * sc;
    ctx.beginPath(); ctx.moveTo(2.0 * sc, -10.2 * sc); ctx.lineTo((4.2 + arch.handPoint * 0.4) * sc, -8.8 * sc); ctx.stroke();
    ctx.restore();

    // 7. Дым из очага
    const wisps = computeChimneyWisps(t);
    const chTop = lp(L.chimney.x, L.chimney.y, L.chimney.topZ + 1);
    for (let i = 0; i < wisps.length; i++) {
      const w = wisps[i];
      ctx.fillStyle = 'rgba(232,228,220,' + w.alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(chTop[0] + w.dx * sc, chTop[1] + w.dy * sc, w.r * sc, 0, TAU);
      ctx.fill();
    }
  }

  return {
    getBuildersHutLayout: getBuildersHutLayout,
    computeCraneHoistState: computeCraneHoistState,
    computeCarpenterState: computeCarpenterState,
    computeArchitectState: computeArchitectState,
    computeSignAndLanternState: computeSignAndLanternState,
    computeChimneyWisps: computeChimneyWisps,
    build: build,
    drawAnim: drawAnim
  };
});
