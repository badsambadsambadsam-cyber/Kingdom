/*
 * Королевства — детализированная и анимированная «Каменоломня».
 * Скальный склон с мшистыми выступами и валунами, тёмный портал штольни с рельсами
 * и выезжающей гружёной вагонеткой, двухъярусная каменно-фахверковая мастерская
 * с шиферной крышей, деревянными заплатами, кирпичной трубой с дымом и вывеской с кирками,
 * дощатая терраса с лестницами, бочками, ящиком и мерцающим факелом + двумя фонарями,
 * высокий деревянный кран с лебёдкой, блоками и поднимаемой корзиной с камнями,
 * каменный жёлоб с катящимися глыбами, сортировочная площадка, тачка и широкий деревянный спуск.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.QuarryArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#24150c';

  /* ======================== чистая геометрия и математика анимаций ======================== */
  function getQuarryLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));

    // Компактные пропорции (~82% от раннего эскиза), чтобы 4 соседние каменоломни
    // в слотах 3.0×2.9 свободно дышали и гармонировали по масштабу с Таверной и Госпиталем.
    const baseH = 18.2;
    const upperH = 17.5 + t * 1.4;
    const wallTop = baseH + upperH;
    const roofH = 19.0 + t * 1.2;
    const peakZ = wallTop + roofH;

    // Основное двухъярусное здание каменоломни (конёк вдоль Y, фасад +X, портал штольни +Y)
    const house = {
      x0: -0.58,
      x1: 0.06,
      y0: -0.48,
      y1: 0.34,
      baseH: baseH,
      upperH: upperH,
      wallTop: wallTop,
      roofH: roofH,
      peakZ: peakZ
    };
    house.cx = (house.x0 + house.x1) * 0.5;
    house.cy = (house.y0 + house.y1) * 0.5;

    // Портал штольни на грани +Y и рельсовый путь, уходящий вниз-влево (+Y)
    const portal = {
      cx: -0.28,
      y: house.y1,
      hw: 0.18,
      h: 12.6
    };
    const track = {
      x: portal.cx,
      yStart: house.y1 - 0.04,
      yEnd: 1.18,
      gauge: 0.112
    };

    // Кирпичная труба у левого края конька крыши
    const chimney = {
      x: house.cx - 0.10,
      y: house.y0 + 0.28,
      baseZ: peakZ - 3.2,
      topZ: peakZ + 10.6 + t * 0.9
    };

    // Деревянная вывеска с двумя скрещёнными кирками на скате крыши (+X)
    const sign = {
      x: house.x1 - 0.13,
      y: house.cy - 0.04,
      z: wallTop + 9.4
    };

    // Средняя деревянная терраса перед домом (+X) со складом под ней
    const midDeck = {
      x0: 0.05,
      x1: 0.53,
      y0: -0.22,
      y1: 0.44,
      z: 14.5
    };

    // Высокая башня крана справа-сзади (-Y) — за скатом крыши мастерской
    const craneDeck = {
      x0: -0.14,
      x1: 0.46,
      y0: -0.96,
      y1: -0.44,
      z: 27.2 + t * 1.3
    };

    // Поворотный деревянный стреловой кран с барабаном-лебёдкой и блоками
    const crane = {
      mastX: 0.06,
      mastY: -0.74,
      baseZ: craneDeck.z,
      mastTopZ: craneDeck.z + 26.8 + t * 2.0,
      winchX: -0.07,
      winchY: -0.76,
      winchZ: craneDeck.z + 20.8 + t * 1.5,
      tipX: 0.72,
      tipY: -0.84,
      tipZ: craneDeck.z + 37.8 + t * 2.5,
      basketMinZ: 20.5,
      basketMaxZ: 38.8 + t * 1.8
    };

    // Нижняя сортировочная площадка и длинный наклонный деревянный спуск (+X)
    const sortDeck = {
      x0: 0.46,
      x1: 0.92,
      y0: -0.88,
      y1: -0.34,
      z: 13.4
    };
    // Параллельные наклонные жёлоб и спуск вдоль +X (чёткий диагональный уклон вправо-вниз как на референсе)
    const upperChute = {
      x0: 0.34, y0: -0.62, z0: craneDeck.z - 0.8,
      x1: 0.70, y1: -0.62, z1: sortDeck.z + 1.2
    };
    const lowerRamp = {
      x0: sortDeck.x1 - 0.08, y0: -0.56, z0: sortDeck.z - 0.2,
      x1: 1.30, y1: -0.52, z1: 0.0,
      hw: 0.165
    };

    // Огни: факел у правого края портала + 2 подвесных фонаря (у портала и под террасой)
    const torch = {
      x: portal.cx + portal.hw + 0.11,
      y: house.y1 + 0.04,
      z: 12.2,
      phase: 0.4
    };
    const lanterns = [
      { x: portal.cx - portal.hw - 0.10, y: house.y1 + 0.05, z: 11.8, phase: 0.0 },
      { x: midDeck.x1 + 0.02, y: midDeck.y0 + 0.06, z: midDeck.z - 2.8, phase: 2.3 }
    ];

    // Тачка с камнями на переднем плане справа
    const wheelbarrow = { x: 0.88, y: 0.06, z: 0 };

    return {
      tier: t,
      house: house,
      portal: portal,
      track: track,
      chimney: chimney,
      sign: sign,
      midDeck: midDeck,
      craneDeck: craneDeck,
      crane: crane,
      sortDeck: sortDeck,
      upperChute: upperChute,
      lowerRamp: lowerRamp,
      torch: torch,
      lanterns: lanterns,
      wheelbarrow: wheelbarrow
    };
  }

  function computeCraneHoist(t) {
    // Плавный цикл работы крана: подъём (0..0.38), пауза наверху (0.38..0.52),
    // опускание (0.52..0.88), пауза при загрузке (0.88..1.0)
    const cycle = ((t * 0.19) % 1 + 1) % 1;
    let lift;
    if (cycle < 0.38) {
      const u = cycle / 0.38;
      lift = 0.5 - 0.5 * Math.cos(u * Math.PI);
    } else if (cycle < 0.52) {
      lift = 1.0;
    } else if (cycle < 0.88) {
      const u = (cycle - 0.52) / 0.36;
      lift = 0.5 + 0.5 * Math.cos(u * Math.PI);
    } else {
      lift = 0.0;
    }
    const swing = Math.sin(t * 2.15) * 1.9 + Math.sin(t * 4.3) * 0.4;
    const winchAngle = lift * TAU * 2.2;
    const pulleyAngle = lift * TAU * 3.5;
    return { lift: lift, swing: swing, winchAngle: winchAngle, pulleyAngle: pulleyAngle, cycle: cycle };
  }

  function computeMinecartState(t) {
    // Плавное движение вагонетки: выезжает из штольни, останавливается на разгрузку, уезжает обратно
    const cycle = ((t * 0.16) % 1 + 1) % 1;
    let pos;
    if (cycle < 0.36) {
      const u = cycle / 0.36;
      pos = 0.5 - 0.5 * Math.cos(u * Math.PI);
    } else if (cycle < 0.58) {
      pos = 1.0;
    } else if (cycle < 0.90) {
      const u = (cycle - 0.58) / 0.32;
      pos = 0.5 + 0.5 * Math.cos(u * Math.PI);
    } else {
      pos = 0.0;
    }
    // Диапазон вдоль рельсов: от 0.25 (сразу перед тёмным порталом) до 0.78 (наружу на рельсах)
    const trackU = 0.25 + pos * 0.53;
    const wheelAngle = pos * TAU * 3.0;
    const rattle = (cycle < 0.36 || (cycle >= 0.58 && cycle < 0.90)) ? Math.sin(t * 28.0) * 0.38 : 0;
    return { pos: pos, trackU: trackU, wheelAngle: wheelAngle, rattle: rattle };
  }

  function computeChuteStones(t) {
    // 2 камня, поочерёдно скатывающихся по верхнему жёлобу и нижнему деревянному спуску
    const stones = [];
    for (let i = 0; i < 2; i++) {
      const p = ((t * 0.28 + i * 0.5) % 1 + 1) % 1;
      let stage, u, alpha;
      if (p < 0.44) {
        stage = 'upper';
        u = p / 0.44;
        alpha = Math.min(1, u * 4.5);
      } else if (p < 0.54) {
        stage = 'deck';
        u = (p - 0.44) / 0.10;
        alpha = 1;
      } else if (p < 0.94) {
        stage = 'ramp';
        u = (p - 0.54) / 0.40;
        alpha = u > 0.85 ? (1 - u) / 0.15 : 1;
      } else {
        stage = 'hidden';
        u = 1;
        alpha = 0;
      }
      stones.push({ stage: stage, u: u, alpha: alpha, spin: p * TAU * 4.0 + i * 1.7 });
    }
    return stones;
  }

  function computeTorchAndLanterns(t) {
    const f1 = Math.sin(t * 13.0 + 0.4);
    const f2 = Math.cos(t * 19.7 + 1.2);
    const torch = {
      scale: 0.88 + f1 * 0.14 + f2 * 0.08,
      sway: Math.sin(t * 9.5 + 0.4) * 1.25,
      glowAlpha: 0.25 + (f1 * 0.5 + 0.5) * 0.10,
      embers: [0, 1].map((i) => {
        const p = ((t * (1.1 + i * 0.38) + i * 0.53) % 1 + 1) % 1;
        return {
          dx: Math.sin(p * TAU + i * 2.2) * 2.6,
          dy: -4.2 - p * 10.5,
          alpha: Math.sin(p * Math.PI) * 0.85,
          r: (1 - p * 0.45) * 0.95
        };
      })
    };
    const lanterns = [0.0, 2.3].map((ph) => ({
      sway: Math.sin(t * 2.4 + ph) * 1.25,
      glow: 0.24 + (Math.sin(t * 6.2 + ph) * 0.5 + 0.5) * 0.10
    }));
    return { torch: torch, lanterns: lanterns };
  }

  function computeChimneySmoke(t) {
    const puffs = [];
    for (let i = 0; i < 4; i++) {
      const p = ((t * 0.34 + i * 0.25) % 1 + 1) % 1;
      puffs.push({
        dx: p * 14.0 + Math.sin(p * 5.0 + i) * 2.5,
        dy: -p * 22.0,
        r: 2.9 + p * 5.8,
        alpha: Math.sin(p * Math.PI) * 0.56
      });
    }
    return puffs;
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
      ctx.lineWidth = lw || 1.05;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }

  function line3(ctx, P, a, b, col, lw) {
    const pa = P(a[0], a[1], a[2]);
    const pb = P(b[0], b[1], b[2]);
    ctx.strokeStyle = col;
    ctx.lineWidth = lw || 1.05;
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
    poly(ctx, P, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], colY, INK, lw || 1.05);
    poly(ctx, P, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], colX, INK, lw || 1.05);
    poly(ctx, P, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], colTop, INK, lw || 1.05);
  }

  function drawPost3(ctx, P, x, y, z0, z1, r, colLight, colDark) {
    const p0 = P(x, y, z0), p1 = P(x, y, z1);
    const w = r || 2.3;
    ctx.save();
    const g = ctx.createLinearGradient(p0[0] - w, 0, p0[0] + w, 0);
    g.addColorStop(0, colLight || '#a27140');
    g.addColorStop(0.55, '#7c5129');
    g.addColorStop(1, colDark || '#4f3117');
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(p0[0] - w, p0[1]);
    ctx.lineTo(p1[0] - w, p1[1]);
    ctx.lineTo(p1[0] + w, p1[1]);
    ctx.lineTo(p0[0] + w, p0[1]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawRockFacet(ctx, cx, cy, rx, ry, colTop, colSide, colShade, moss) {
    ctx.save();
    ctx.translate(cx, cy);
    // Тень под камнем
    ctx.fillStyle = 'rgba(20, 14, 10, 0.22)';
    ctx.beginPath();
    ctx.ellipse(1.2, ry * 0.45, rx * 1.04, ry * 0.46, 0, 0, TAU);
    ctx.fill();

    // Основная многогранная скала
    ctx.beginPath();
    ctx.moveTo(-rx, ry * 0.28);
    ctx.lineTo(-rx * 0.72, -ry * 0.65);
    ctx.lineTo(-rx * 0.12, -ry);
    ctx.lineTo(rx * 0.62, -ry * 0.58);
    ctx.lineTo(rx, ry * 0.22);
    ctx.lineTo(rx * 0.32, ry * 0.55);
    ctx.lineTo(-rx * 0.48, ry * 0.52);
    ctx.closePath();
    ctx.fillStyle = colSide;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.15;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Светлая верхняя грань
    ctx.beginPath();
    ctx.moveTo(-rx * 0.72, -ry * 0.65);
    ctx.lineTo(-rx * 0.12, -ry);
    ctx.lineTo(rx * 0.62, -ry * 0.58);
    ctx.lineTo(rx * 0.08, -ry * 0.18);
    ctx.closePath();
    ctx.fillStyle = colTop;
    ctx.fill();
    ctx.stroke();

    // Тёмная правая грань
    ctx.beginPath();
    ctx.moveTo(rx * 0.08, -ry * 0.18);
    ctx.lineTo(rx * 0.62, -ry * 0.58);
    ctx.lineTo(rx, ry * 0.22);
    ctx.lineTo(rx * 0.32, ry * 0.55);
    ctx.closePath();
    ctx.fillStyle = colShade;
    ctx.fill();
    ctx.stroke();

    // Моховая зелёная шапка при необходимости
    if (moss) {
      ctx.fillStyle = '#6f8f34';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.72, -ry * 0.62);
      ctx.quadraticCurveTo(-rx * 0.38, -ry * 1.14, -rx * 0.05, -ry * 0.98);
      ctx.quadraticCurveTo(rx * 0.34, -ry * 1.04, rx * 0.58, -ry * 0.55);
      ctx.quadraticCurveTo(rx * 0.18, -ry * 0.38, -rx * 0.18, -ry * 0.48);
      ctx.quadraticCurveTo(-rx * 0.48, -ry * 0.40, -rx * 0.72, -ry * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#92b644';
      ctx.beginPath();
      ctx.ellipse(-rx * 0.15, -ry * 0.78, rx * 0.28, ry * 0.14, -0.15, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawRubblePile(ctx, P, x, y, z, scale) {
    const c = P(x, y, z);
    const s = (scale || 1) * 0.84;
    ctx.save();
    ctx.translate(c[0], c[1]);
    ctx.fillStyle = 'rgba(20,14,10,0.22)';
    ctx.beginPath(); ctx.ellipse(0, 1.5 * s, 10.5 * s, 4.8 * s, 0, 0, TAU); ctx.fill();
    const rocks = [
      [-6.2, 1.0, 4.2, 3.0, '#b0aea6', '#8d8b84', '#6d6b66'],
      [4.2, 1.2, 4.5, 3.2, '#a6a49c', '#83817b', '#63615d'],
      [-0.8, -2.4, 5.1, 3.9, '#bbb9b0', '#96948c', '#73716b'],
      [3.2, -1.7, 3.4, 2.6, '#b4b2aa', '#8b8982', '#6a6863'],
      [-4.9, -1.4, 3.0, 2.3, '#c2c0b7', '#99978f', '#75736d']
    ];
    for (let i = 0; i < rocks.length; i++) {
      const r = rocks[i];
      drawRockFacet(ctx, r[0] * s, r[1] * s, r[2] * s, r[3] * s, r[4], r[5], r[6], false);
    }
    ctx.restore();
  }

  function drawBushCluster(ctx, x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#476824';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.0;
    const blobs = [[-r * 0.65, 1, r * 0.62], [r * 0.62, 1.4, r * 0.58], [0, -r * 0.35, r * 0.72]];
    for (let i = 0; i < blobs.length; i++) {
      ctx.beginPath();
      ctx.arc(blobs[i][0], blobs[i][1], blobs[i][2], 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#7da338';
    ctx.beginPath(); ctx.arc(-r * 0.15, -r * 0.52, r * 0.42, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.45, -r * 0.10, r * 0.28, 0, TAU); ctx.fill();
    ctx.restore();
  }

  /* ======================== скальные массивы и рельсы ======================== */
  function drawBackCliffs(ctx, P) {
    // Высокий утёс за левой стеной мастерской
    const pHigh = P(-0.84, 0.18, 12);
    drawRockFacet(ctx, pHigh[0], pHigh[1], 15.5, 19.5, '#a9a79d', '#8e8c83', '#6b6a63', true);
    drawBushCluster(ctx, pHigh[0] + 3, pHigh[1] - 19.5, 6.2);

    // Средний скальный уступ слева от портала
    const pMid = P(-0.92, 0.58, 6.5);
    drawRockFacet(ctx, pMid[0], pMid[1], 13.0, 14.0, '#b4b2a8', '#96948b', '#706e67', true);

    // Скальный массив справа за спуском с мхом и кустами
    const p1 = P(1.06, -0.88, 10);
    drawRockFacet(ctx, p1[0], p1[1], 13.2, 15.0, '#a7a59b', '#87857c', '#64625b', true);
    drawBushCluster(ctx, p1[0] + 2, p1[1] - 15.0, 5.4);

    const p2 = P(1.24, -0.66, 4.8);
    drawRockFacet(ctx, p2[0], p2[1], 11.0, 11.2, '#b2b0a6', '#8d8b82', '#68665f', true);
    drawBushCluster(ctx, p2[0] + 8.5, p2[1] - 1.5, 4.8);
  }

  function drawRailsAndFrontBoulder(ctx, P, L) {
    // Нижний передний валун слева от рельсов
    const pLow = P(-0.82, 1.02, 1.8);
    drawRockFacet(ctx, pLow[0], pLow[1], 9.2, 7.6, '#bab8ae', '#949289', '#6e6c65', false);

    const tr = L.track;
    const xL = tr.x - tr.gauge;
    const xR = tr.x + tr.gauge;

    // Щебёночная подсыпка под шпалами
    poly(ctx, P, [
      [xL - 0.09, tr.yStart, 0.1],
      [xR + 0.09, tr.yStart, 0.1],
      [xR + 0.09, tr.yEnd + 0.04, 0.1],
      [xL - 0.09, tr.yEnd + 0.04, 0.1]
    ], 'rgba(72, 62, 48, 0.34)', null, 0);

    // Деревянные шпалы поперёк пути
    const ties = 10;
    for (let i = 0; i < ties; i++) {
      const yy = tr.yStart + (tr.yEnd - tr.yStart) * (i / (ties - 1));
      const tw = 0.030;
      poly(ctx, P, [
        [xL - 0.055, yy - tw, 0.5],
        [xR + 0.055, yy - tw, 0.5],
        [xR + 0.055, yy + tw, 0.5],
        [xL - 0.055, yy + tw, 0.5]
      ], i % 2 === 0 ? '#8c6036' : '#7a522d', INK, 0.8);
    }

    // Две стальные рельсы с металлическим бликом
    const drawRail = (rx) => {
      line3(ctx, P, [rx, tr.yStart, 1.2], [rx, tr.yEnd, 1.2], INK, 2.8);
      line3(ctx, P, [rx, tr.yStart, 1.4], [rx, tr.yEnd, 1.4], '#9ea7b2', 1.4);
      line3(ctx, P, [rx, tr.yStart, 1.65], [rx, tr.yEnd, 1.65], '#dce3ec', 0.55);
    };
    drawRail(xL);
    drawRail(xR);
  }

  /* ======================== башня крана (задний слой, за крышей мастерской) ======================== */
  function drawPlankDeck(ctx, P, x0, x1, y0, y1, z, thick) {
    const h = thick || 2.4;
    drawIsoBox(ctx, P, x0, x1, y0, y1, z - h, z, '#b48148', '#895b2e', '#694420', 1.1);
    const planks = 5;
    for (let i = 1; i < planks; i++) {
      const xx = x0 + (x1 - x0) * (i / planks);
      line3(ctx, P, [xx, y0, z], [xx, y1, z], 'rgba(42,24,10,0.45)', 0.72);
    }
  }

  function drawCraneTowerBack(ctx, P, L) {
    const cd = L.craneDeck;
    const cr = L.crane;

    // Опорные столбы высокой башни крана
    const cPosts = [
      [cd.x0 + 0.05, cd.y0 + 0.05],
      [cd.x1 - 0.05, cd.y0 + 0.05],
      [cd.x0 + 0.05, cd.y1 - 0.05],
      [cd.x1 - 0.05, cd.y1 - 0.05]
    ];
    for (let i = 0; i < cPosts.length; i++) {
      drawPost3(ctx, P, cPosts[i][0], cPosts[i][1], 0, cd.z - 1.8, 2.2);
    }
    // Перекрёстные распорки под башней крана
    line3(ctx, P, [cd.x1 - 0.05, cd.y0 + 0.05, 5], [cd.x1 - 0.05, cd.y1 - 0.05, cd.z - 4], INK, 2.6);
    line3(ctx, P, [cd.x1 - 0.05, cd.y0 + 0.05, 5], [cd.x1 - 0.05, cd.y1 - 0.05, cd.z - 4], '#7a5028', 1.25);

    // Верхняя площадка крана
    drawPlankDeck(ctx, P, cd.x0, cd.x1, cd.y0, cd.y1, cd.z, 2.6);

    // Каменное основание поворотной тумбы
    drawIsoBox(ctx, P, cr.mastX - 0.13, cr.mastX + 0.13, cr.mastY - 0.11, cr.mastY + 0.11, cd.z, cd.z + 3.2, '#96948c', '#7c7a74', '#63615c', 1.05);

    // Задняя стойка лебёдки + основная вертикальная мачта крана
    drawPost3(ctx, P, cr.winchX, cr.winchY, cd.z + 1.6, cr.winchZ + 2.5, 2.1);
    drawPost3(ctx, P, cr.mastX, cr.mastY, cd.z + 2.4, cr.mastTopZ, 2.9);

    // Диагональная стрела крана (от вершины мачты к дальнему концу над сортировочной площадкой)
    const drawHeavyTimber = (a, b, lw) => {
      line3(ctx, P, a, b, INK, lw + 2.0);
      line3(ctx, P, a, b, '#9b6a3a', lw);
      line3(ctx, P, [a[0], a[1], a[2] + 0.65], [b[0], b[1], b[2] + 0.65], 'rgba(235,195,135,0.38)', lw * 0.35);
    };
    drawHeavyTimber([cr.winchX - 0.02, cr.winchY, cr.winchZ + 1.6], [cr.tipX + 0.05, cr.tipY - 0.02, cr.tipZ + 1.2], 3.5);
    drawHeavyTimber([cr.mastX + 0.02, cr.mastY, cr.baseZ + 10.0], [cr.tipX - 0.03, cr.tipY, cr.tipZ - 1.6], 3.2);

    // Стальной хомут на конце стрелы
    const pTip = P(cr.tipX, cr.tipY, cr.tipZ);
    ctx.fillStyle = '#5e636b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.arc(pTip[0] - 1.6, pTip[1] - 0.8, 2.8, 0, TAU); ctx.fill(); ctx.stroke();
  }

  /* ======================== двухъярусная каменно-фахверковая мастерская ======================== */
  function drawQuarryHouse(ctx, P, L) {
    const h = L.house;
    const pt = L.portal;

    // 1. Нижний грубокаменный ярус (фундамент и стена портала)
    drawIsoBox(ctx, P, h.x0, h.x1, h.y0, h.y1, 0, h.baseH, '#aba9a1', '#9e9c94', '#82807a', 1.2);

    // Крупные грубо обтёсанные каменные блоки-квадры с тёплой рельефной кладкой
    const drawRusticBlocks = (face) => {
      const rows = 4;
      const cols = face === 'y' ? 4 : 5;
      const rh = h.baseH / rows;
      for (let r = 0; r < rows; r++) {
        const z0 = r * rh;
        const z1 = z0 + rh;
        const off = (r % 2) * 0.45;
        for (let c = 0; c < cols; c++) {
          const u0 = Math.max(0, (c - off) / cols);
          const u1 = Math.min(1, (c + 1 - off) / cols);
          if (u1 - u0 < 0.06) continue;
          const pt3 = face === 'y'
            ? (u, zz) => [h.x0 + (h.x1 - h.x0) * u, h.y1 + 0.004, zz]
            : (u, zz) => [h.x1 + 0.004, h.y0 + (h.y1 - h.y0) * u, zz];
          const tone = ((r * 7 + c * 11) % 3);
          const col = face === 'y'
            ? ['#b3b0a7', '#9c9a92', '#a8a59d'][tone]
            : ['#908e87', '#7b7973', '#86847e'][tone];
          poly(ctx, P, [pt3(u0, z0), pt3(u1, z0), pt3(u1, z1), pt3(u0, z1)], col, 'rgba(34,22,14,0.62)', 0.85);
          // Светлый верхний кант камня для объёма
          line3(ctx, P, pt3(u0 + 0.015, z1 - 0.55), pt3(u1 - 0.015, z1 - 0.55), 'rgba(235,232,222,0.28)', 0.55);
        }
      }
    };
    drawRusticBlocks('y');
    drawRusticBlocks('x');

    // Мощный каменный карниз-выступ между первым и вторым этажом
    drawIsoBox(ctx, P, h.x0 - 0.035, h.x1 + 0.035, h.y0 - 0.025, h.y1 + 0.035, h.baseH - 2.2, h.baseH + 1.2, '#c2c0b7', '#aba9a1', '#8e8c85', 1.1);

    // 2. Портал штольни на грани +Y (тёмный вход + толстая деревянная крепь)
    const pL = pt.cx - pt.hw;
    const pR = pt.cx + pt.hw;
    poly(ctx, P, [
      [pL, h.y1 + 0.01, 0],
      [pR, h.y1 + 0.01, 0],
      [pR, h.y1 + 0.01, pt.h],
      [pL, h.y1 + 0.01, pt.h]
    ], '#1c120b', INK, 1.2);
    poly(ctx, P, [
      [pL + 0.05, h.y1 + 0.01, 0],
      [pL + 0.10, h.y1 + 0.01, 0],
      [pL + 0.10, h.y1 + 0.01, pt.h - 2.0],
      [pL + 0.05, h.y1 + 0.01, pt.h - 2.0]
    ], '#3d2514', null, 0);
    // Наружная мощная деревянная рама портала
    drawIsoBox(ctx, P, pL - 0.065, pL + 0.01, h.y1 - 0.02, h.y1 + 0.075, 0, pt.h + 0.8, '#9c6c3d', '#82562d', '#5d3b1d', 1.05);
    drawIsoBox(ctx, P, pR - 0.01, pR + 0.065, h.y1 - 0.02, h.y1 + 0.075, 0, pt.h + 0.8, '#9c6c3d', '#82562d', '#5d3b1d', 1.05);
    drawIsoBox(ctx, P, pL - 0.09, pR + 0.09, h.y1 - 0.02, h.y1 + 0.09, pt.h - 0.4, pt.h + 2.6, '#b37f4b', '#8d5e32', '#644020', 1.1);

    // 3. Верхний ярус мастерской (светло-серая каменная кладка + деревянный фахверк)
    const z1 = h.baseH + 1.0;
    const z2 = h.wallTop;
    poly(ctx, P, [[h.x0, h.y1, z1], [h.x1, h.y1, z1], [h.x1, h.y1, z2], [h.x0, h.y1, z2]], '#c8c5bc', INK, 1.2);
    poly(ctx, P, [[h.x1, h.y0, z1], [h.x1, h.y1, z1], [h.x1, h.y1, z2], [h.x1, h.y0, z2]], '#aba8a0', INK, 1.2);

    const drawUpperMasonry = (face) => {
      const rows = 5;
      const rh = (z2 - z1) / rows;
      for (let r = 1; r < rows; r++) {
        const zz = z1 + r * rh;
        if (face === 'y') line3(ctx, P, [h.x0, h.y1 + 0.004, zz], [h.x1, h.y1 + 0.004, zz], 'rgba(40,34,28,0.34)', 0.68);
        else line3(ctx, P, [h.x1 + 0.004, h.y0, zz], [h.x1 + 0.004, h.y1, zz], 'rgba(40,34,28,0.34)', 0.68);
      }
      for (let r = 0; r < rows; r++) {
        const za = z1 + r * rh, zb = za + rh;
        const n = face === 'y' ? 4 : 5;
        const shift = (r % 2) * 0.5;
        for (let c = 1; c <= n; c++) {
          const u = (c - shift) / n;
          if (u <= 0.05 || u >= 0.95) continue;
          if (face === 'y') {
            const xx = h.x0 + (h.x1 - h.x0) * u;
            line3(ctx, P, [xx, h.y1 + 0.004, za], [xx, h.y1 + 0.004, zb], 'rgba(40,34,28,0.32)', 0.65);
          } else {
            const yy = h.y0 + (h.y1 - h.y0) * u;
            line3(ctx, P, [h.x1 + 0.004, yy, za], [h.x1 + 0.004, yy, zb], 'rgba(40,34,28,0.32)', 0.65);
          }
        }
      }
    };
    drawUpperMasonry('y');
    drawUpperMasonry('x');

    // Треугольник фронтона (+Y)
    poly(ctx, P, [[h.x0, h.y1, z2], [h.x1, h.y1, z2], [h.cx, h.y1, h.peakZ]], '#c4c1b7', INK, 1.15);

    // Деревянные балки фахверка
    const drawBeam = (a, b, lw) => {
      line3(ctx, P, a, b, INK, lw + 1.6);
      line3(ctx, P, a, b, '#8a5c32', lw);
    };
    drawBeam([h.x0, h.y1 + 0.012, z1], [h.x0, h.y1 + 0.012, z2], 2.7);
    drawBeam([h.x1, h.y1 + 0.012, z1], [h.x1, h.y1 + 0.012, z2], 2.9);
    drawBeam([h.x1 + 0.012, h.y0, z1], [h.x1 + 0.012, h.y0, z2], 2.5);
    drawBeam([h.x0, h.y1 + 0.012, z2], [h.x1, h.y1 + 0.012, z2], 2.7);
    drawBeam([h.x1 + 0.012, h.y0, z2], [h.x1 + 0.012, h.y1, z2], 2.7);
    drawBeam([h.cx, h.y1 + 0.012, z2], [h.cx, h.y1 + 0.012, h.peakZ - 0.8], 2.1);
    const midG = z2 + (h.peakZ - z2) * 0.52;
    drawBeam([h.cx, h.y1 + 0.012, z2 + 1.0], [h.x0 + 0.13, h.y1 + 0.012, midG], 1.7);
    drawBeam([h.cx, h.y1 + 0.012, z2 + 1.0], [h.x1 - 0.13, h.y1 + 0.012, midG], 1.7);

    // 4. Деревянные окна с толстыми рамами (1 на фронтоне +Y и 2 на стене +X)
    const drawFrameWindow = (face, pos, zb, hw, hh) => {
      const ptW = face === 'y'
        ? (a, zz) => [pos + a, h.y1 + 0.015, zz]
        : (a, zz) => [h.x1 + 0.015, pos + a, zz];
      const fw = hw + 0.026;
      poly(ctx, P, [ptW(-fw, zb - 1.2), ptW(fw, zb - 1.2), ptW(fw, zb + hh + 1.2), ptW(-fw, zb + hh + 1.2)], '#8c5e34', INK, 1.05);
      poly(ctx, P, [ptW(-hw, zb), ptW(hw, zb), ptW(hw, zb + hh), ptW(-hw, zb + hh)], '#38291d', INK, 0.95);
      poly(ctx, P, [ptW(-fw - 0.016, zb - 1.9), ptW(fw + 0.016, zb - 1.9), ptW(fw + 0.016, zb - 0.7), ptW(-fw - 0.016, zb - 0.7)], '#a87444', INK, 0.85);
    };
    drawFrameWindow('y', h.cx, z1 + 4.4, 0.072, 6.8);
    drawFrameWindow('x', h.y1 - 0.23, z1 + 4.1, 0.062, 6.4);
    drawFrameWindow('x', h.y0 + 0.23, z1 + 4.1, 0.062, 6.4);

    // 5. Настенный кронштейн для факела (+Y стена справа от портала)
    const tr = L.torch;
    const tp = P(tr.x, tr.y, tr.z);
    ctx.save();
    ctx.translate(tp[0], tp[1]);
    ctx.fillStyle = '#5c544d';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(-1.5, 5.8); ctx.lineTo(-0.8, 1.0); ctx.lineTo(0.8, 1.0); ctx.lineTo(1.5, 5.8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7b7166';
    ctx.beginPath();
    ctx.moveTo(-2.7, -0.5); ctx.lineTo(2.7, -0.5); ctx.lineTo(1.5, 1.9); ctx.lineTo(-1.5, 1.9);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();

    // Кованый крюк левого подвесного фонаря у портала
    const l0 = L.lanterns[0];
    line3(ctx, P, [l0.x + 0.05, l0.y - 0.03, l0.z + 2.5], [l0.x, l0.y + 0.02, l0.z + 2.1], INK, 1.4);
  }

  /* ======================== шиферная крыша с заплатами, трубой и вывеской с кирками ======================== */
  function drawQuarryRoof(ctx, P, L) {
    const h = L.house;
    const ch = L.chimney;
    const ovX = 0.095;
    const ovY = 0.078;
    const eaveZ = h.wallTop - 1.8;

    const r0 = [h.cx, h.y0 - ovY, h.peakZ];
    const r1 = [h.cx, h.y1 + ovY, h.peakZ];
    const e1 = [h.x1 + ovX, h.y1 + ovY, eaveZ];
    const e0 = [h.x1 + ovX, h.y0 - ovY, eaveZ];
    const b1 = [h.x0 - ovX, h.y1 + ovY, eaveZ];
    const b0 = [h.x0 - ovX, h.y0 - ovY, eaveZ];

    // Задний край крыши (-X) и лобовая доска
    poly(ctx, P, [r1, b1, [b1[0], b1[1], b1[2] - 2.1], [r1[0], r1[1], r1[2] - 2.1]], '#6e4926', INK, 1.1);
    poly(ctx, P, [r0, r1, b1, b0], '#3b4859', INK, 1.15);

    // 1. Кирпичная дымовая труба на крыше
    const cw = 0.088;
    drawIsoBox(ctx, P, ch.x - cw, ch.x + cw, ch.y - cw, ch.y + cw, ch.baseZ, ch.topZ - 2.0, '#9e5a44', '#a8644c', '#824835', 1.05);
    drawIsoBox(ctx, P, ch.x - cw - 0.02, ch.x + cw + 0.02, ch.y - cw - 0.02, ch.y + cw + 0.02, ch.topZ - 2.2, ch.topZ, '#64666b', '#a8aaa6', '#858784', 1.05);
    poly(ctx, P, [
      [ch.x - cw * 0.7, ch.y - cw * 0.7, ch.topZ + 0.2],
      [ch.x + cw * 0.7, ch.y - cw * 0.7, ch.topZ + 0.2],
      [ch.x + cw * 0.7, ch.y + cw * 0.7, ch.topZ + 0.2],
      [ch.x - cw * 0.7, ch.y + cw * 0.7, ch.topZ + 0.2]
    ], '#262321', null, 0);

    // 2. Основной скат тёмно-сизой шиферной черепицы (+X)
    poly(ctx, P, [r0, r1, e1, e0], '#3e4d60', INK, 1.2);
    const rows = 6;
    const cols = 8;
    for (let r = 0; r < rows; r++) {
      const v0 = r / rows;
      const v1 = (r + 1) / rows;
      const stag = (r % 2) * 0.42;
      for (let c = 0; c < cols; c++) {
        const u0 = Math.max(0, (c - stag) / cols);
        const u1 = Math.min(1, (c + 1 - stag) / cols);
        if (u1 - u0 < 0.03) continue;
        const p00 = lerp3(lerp3(r0, e0, v0), lerp3(r1, e1, v0), u0);
        const p10 = lerp3(lerp3(r0, e0, v0), lerp3(r1, e1, v0), u1);
        const p11 = lerp3(lerp3(r0, e0, v1), lerp3(r1, e1, v1), u1);
        const p01 = lerp3(lerp3(r0, e0, v1), lerp3(r1, e1, v1), u0);

        const tone = (r * 11 + c * 5) % 4;
        const pal = ['#4d5d72', '#425164', '#56677d', '#3a4859'];
        poly(ctx, P, [p00, p10, p11, p01], pal[tone], '#1e2631', 0.72);
        line3(ctx, P, lerp3(p00, p01, 0.16), lerp3(p10, p11, 0.16), 'rgba(195,212,232,0.20)', 0.55);
      }
    }

    // Две колоритные заплаты на шиферной крыше
    const drawPatch = (uA, uB, vA, vB, col) => {
      const p00 = lerp3(lerp3(r0, e0, vA), lerp3(r1, e1, vA), uA);
      const p10 = lerp3(lerp3(r0, e0, vA), lerp3(r1, e1, vA), uB);
      const p11 = lerp3(lerp3(r0, e0, vB), lerp3(r1, e1, vB), uB);
      const p01 = lerp3(lerp3(r0, e0, vB), lerp3(r1, e1, vB), uA);
      poly(ctx, P, [p00, p10, p11, p01], col, INK, 0.9);
    };
    drawPatch(0.62, 0.78, 0.44, 0.72, '#8b684b');
    drawPatch(0.18, 0.34, 0.16, 0.40, '#6c7480');

    // Карнизная доска свеса (+X), фронтонная доска (+Y) и толстый коньковый брус
    poly(ctx, P, [e0, e1, [e1[0], e1[1], e1[2] - 2.5], [e0[0], e0[1], e0[2] - 2.5]], '#6b4523', INK, 1.1);
    poly(ctx, P, [r1, e1, [e1[0], e1[1], e1[2] - 2.5], [r1[0], r1[1], r1[2] - 2.5]], '#8c5e34', INK, 1.1);

    const rgTop0 = [r0[0], r0[1], r0[2] + 2.8];
    const rgTop1 = [r1[0], r1[1], r1[2] + 2.8];
    const rgR0 = [r0[0] + 0.046, r0[1], r0[2] + 0.7];
    const rgR1 = [r1[0] + 0.046, r1[1], r1[2] + 0.7];
    const rgL0 = [r0[0] - 0.046, r0[1], r0[2] + 0.7];
    const rgL1 = [r1[0] - 0.046, r1[1], r1[2] + 0.7];
    poly(ctx, P, [rgTop0, rgTop1, rgR1, rgR0], '#8d5f35', INK, 1.1);
    poly(ctx, P, [rgL0, rgL1, rgTop1, rgTop0], '#b3814e', INK, 1.1);
    poly(ctx, P, [rgL1, rgTop1, rgR1, [r1[0], r1[1], r1[2] - 1.0]], '#cfa06a', INK, 1.05);

    // 3. Деревянный щит-вывеска со скрещёнными кирками на крыше
    const sg = L.sign;
    const sc = P(sg.x, sg.y, sg.z);
    ctx.save();
    ctx.translate(sc[0], sc[1]);
    ctx.transform(1, -0.44, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(18, 12, 8, 0.35)';
    ctx.beginPath(); ctx.roundRect(-11.2, -6.2, 24.0, 14.5, 2.0); ctx.fill();
    const gBoard = ctx.createLinearGradient(-12, -7.5, 12, 7.5);
    gBoard.addColorStop(0, '#c08e54');
    gBoard.addColorStop(0.55, '#9d6d3b');
    gBoard.addColorStop(1, '#754d25');
    ctx.fillStyle = gBoard;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.15;
    ctx.beginPath(); ctx.roundRect(-12.0, -7.6, 24.0, 14.6, 1.8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3b332d';
    [[-9.5, -5.2], [9.5, -5.2], [-9.5, 4.6], [9.5, 4.6]].forEach((p) => {
      ctx.beginPath(); ctx.arc(p[0], p[1], 0.85, 0, TAU); ctx.fill();
    });
    for (let s = -1; s <= 1; s += 2) {
      ctx.save();
      ctx.rotate(s * 0.62);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -4.6); ctx.lineTo(0, 5.2); ctx.stroke();
      ctx.strokeStyle = '#6c421e'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(0, -4.6); ctx.lineTo(0, 5.2); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.9;
      ctx.beginPath(); ctx.moveTo(-5.2, -2.5); ctx.quadraticCurveTo(0, -5.7, 5.2, -2.5); ctx.stroke();
      ctx.strokeStyle = '#cfd8e4'; ctx.lineWidth = 1.45;
      ctx.beginPath(); ctx.moveTo(-4.8, -2.6); ctx.quadraticCurveTo(0, -5.4, 4.8, -2.6); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  /* ======================== террасы, лестницы, жёлоб и спуск (передний-правый слой) ======================== */
  function drawLadder3(ctx, P, x0, y0, z0, x1, y1, z1, hw, rungs) {
    const dy = hw || 0.072;
    const rails = [
      [[x0, y0 - dy, z0], [x1, y1 - dy, z1]],
      [[x0, y0 + dy, z0], [x1, y1 + dy, z1]]
    ];
    for (let i = 0; i < rails.length; i++) {
      line3(ctx, P, rails[i][0], rails[i][1], INK, 2.7);
      line3(ctx, P, rails[i][0], rails[i][1], '#9a6839', 1.35);
    }
    const n = rungs || 6;
    for (let k = 1; k <= n; k++) {
      const u = k / (n + 1);
      const a = lerp3(rails[0][0], rails[0][1], u);
      const b = lerp3(rails[1][0], rails[1][1], u);
      line3(ctx, P, a, b, INK, 2.1);
      line3(ctx, P, a, b, '#b07b46', 1.05);
    }
  }

  function drawBarrel(ctx, P, x, y, z, scale) {
    const c = P(x, y, z);
    const s = (scale || 1) * 0.84;
    ctx.save();
    ctx.translate(c[0], c[1]);
    ctx.scale(s, s);
    ctx.fillStyle = 'rgba(20,14,10,0.26)';
    ctx.beginPath(); ctx.ellipse(0.8, 0.8, 5.6, 2.4, 0, 0, TAU); ctx.fill();
    const bg = ctx.createLinearGradient(-5, 0, 5, 0);
    bg.addColorStop(0, '#ab7744'); bg.addColorStop(0.5, '#86572d'); bg.addColorStop(1, '#553519');
    ctx.fillStyle = bg; ctx.strokeStyle = INK; ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-4.4, -1.0);
    ctx.quadraticCurveTo(-5.8, -5.2, -4.2, -9.8);
    ctx.lineTo(4.2, -9.8);
    ctx.quadraticCurveTo(5.8, -5.2, 4.4, -1.0);
    ctx.ellipse(0, -1.0, 4.4, 2.0, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9c6a3a';
    ctx.beginPath(); ctx.ellipse(0, -9.8, 4.2, 1.9, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#3c3b3d'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(0, -3.2, 5.0, 1.9, 0, 0.1, Math.PI - 0.1); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -7.5, 4.8, 1.8, 0, 0.1, Math.PI - 0.1); ctx.stroke();
    ctx.restore();
  }

  function drawCrate(ctx, P, x, y, z, s) {
    const hs = (s || 0.15) * 0.5;
    const h = (s || 0.15) * 44;
    drawIsoBox(ctx, P, x - hs, x + hs, y - hs, y + hs, z, z + h, '#b5844c', '#986938', '#754e27', 1.0);
    line3(ctx, P, [x - hs, y + hs + 0.005, z], [x + hs, y + hs + 0.005, z + h], 'rgba(42,24,10,0.62)', 0.8);
    line3(ctx, P, [x + hs, y + hs + 0.005, z], [x - hs, y + hs + 0.005, z + h], 'rgba(42,24,10,0.62)', 0.8);
    line3(ctx, P, [x + hs + 0.005, y - hs, z], [x + hs + 0.005, y + hs, z + h], 'rgba(42,24,10,0.62)', 0.8);
  }

  function drawChutesSortAndMidDeck(ctx, P, L) {
    const sd = L.sortDeck;
    const md = L.midDeck;
    const uc = L.upperChute;
    const lr = L.lowerRamp;

    // 1. Нижняя сортировочная площадка на сваях
    const sPosts = [
      [sd.x0 + 0.05, sd.y0 + 0.05],
      [sd.x1 - 0.05, sd.y0 + 0.05],
      [sd.x0 + 0.05, sd.y1 - 0.05],
      [sd.x1 - 0.05, sd.y1 - 0.05]
    ];
    for (let i = 0; i < sPosts.length; i++) {
      drawPost3(ctx, P, sPosts[i][0], sPosts[i][1], 0, sd.z - 1.8, 2.1);
    }
    drawPlankDeck(ctx, P, sd.x0, sd.x1, sd.y0, sd.y1, sd.z, 2.4);

    // Аккуратный моток верёвки и короткая железная цепь под передним краем сортировочной площадки
    const pRope = P(sd.x0 + 0.14, sd.y1 + 0.01, sd.z - 3.0);
    ctx.save();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(pRope[0], pRope[1] + 2.2, 2.4, 3.6, 0.1, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#c59d60'; ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.ellipse(pRope[0], pRope[1] + 2.2, 2.4, 3.6, 0.1, 0, TAU); ctx.stroke();
    // Короткая цепь рядом
    ctx.strokeStyle = '#484d55'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(pRope[0] + 4.2, pRope[1] - 0.5); ctx.lineTo(pRope[0] + 4.2, pRope[1] + 5.2); ctx.stroke();
    ctx.restore();

    // 2. Верхний наклонный каменный/металлический жёлоб с бортами (параллельно +X)
    const chw = 0.095;
    const chTop = [
      [uc.x0, uc.y0 - chw, uc.z0],
      [uc.x0, uc.y0 + chw, uc.z0],
      [uc.x1, uc.y1 + chw, uc.z1],
      [uc.x1, uc.y1 - chw, uc.z1]
    ];
    // Задний борт (-Y)
    poly(ctx, P, [
      [uc.x0, uc.y0 - chw, uc.z0],
      [uc.x1, uc.y1 - chw, uc.z1],
      [uc.x1, uc.y1 - chw, uc.z1 + 3.2],
      [uc.x0, uc.y0 - chw, uc.z0 + 3.2]
    ], '#9c6b3b', INK, 0.95);
    // Стальное/каменное дно жёлоба
    poly(ctx, P, chTop, '#92979e', INK, 1.05);
    // Передний борт (+Y)
    poly(ctx, P, [
      [uc.x0, uc.y0 + chw, uc.z0],
      [uc.x1, uc.y1 + chw, uc.z1],
      [uc.x1, uc.y1 + chw, uc.z1 + 3.2],
      [uc.x0, uc.y0 + chw, uc.z0 + 3.2]
    ], '#7c522a', INK, 1.0);

    // 3. Длинный широкий наклонный деревянный спуск справа (+X)
    const rPts = [
      [lr.x0, lr.y0 - lr.hw, lr.z0],
      [lr.x0, lr.y0 + lr.hw, lr.z0],
      [lr.x1, lr.y1 + lr.hw, lr.z1],
      [lr.x1, lr.y1 - lr.hw, lr.z1]
    ];
    // Боковая толщина спуска (+Y)
    poly(ctx, P, [
      [lr.x0, lr.y0 + lr.hw, lr.z0],
      [lr.x1, lr.y1 + lr.hw, lr.z1],
      [lr.x1, lr.y1 + lr.hw, lr.z1 - 2.0],
      [lr.x0, lr.y0 + lr.hw, lr.z0 - 2.3]
    ], '#694320', INK, 1.05);
    // Дощатая поверхность спуска
    poly(ctx, P, rPts, '#a97742', INK, 1.15);
    for (let i = 1; i < 4; i++) {
      const k = i / 4;
      const a = lerp3(rPts[0], rPts[1], k);
      const b = lerp3(rPts[3], rPts[2], k);
      line3(ctx, P, a, b, 'rgba(42,24,10,0.48)', 0.72);
    }
    // Невысокие деревянные бортики по краям спуска
    line3(ctx, P, [lr.x0, lr.y0 - lr.hw, lr.z0 + 1.0], [lr.x1, lr.y1 - lr.hw, lr.z1 + 1.0], '#86592d', 1.6);
    line3(ctx, P, [lr.x0, lr.y0 + lr.hw, lr.z0 + 1.0], [lr.x1, lr.y1 + lr.hw, lr.z1 + 1.0], '#6e4722', 1.6);

    // 4. Средняя терраса перед мастерской (+X) и склад (бочки + ящик) под ней
    drawBarrel(ctx, P, md.x0 + 0.25, md.y0 + 0.20, 0, 0.96);
    drawBarrel(ctx, P, md.x0 + 0.36, md.y0 + 0.30, 0, 0.96);
    drawCrate(ctx, P, md.x0 + 0.23, md.y0 + 0.42, 0, 0.16);

    // Опорные столбы средней террасы с каменными башмаками
    const mPosts = [
      [md.x1 - 0.04, md.y0 + 0.05],
      [md.x1 - 0.04, md.y1 - 0.05],
      [md.x0 + 0.05, md.y1 - 0.05]
    ];
    for (let i = 0; i < mPosts.length; i++) {
      drawIsoBox(ctx, P, mPosts[i][0] - 0.04, mPosts[i][0] + 0.04, mPosts[i][1] - 0.04, mPosts[i][1] + 0.04, 0, 2.6, '#b2b0a8', '#8d8b84', '#72706a', 0.9);
      drawPost3(ctx, P, mPosts[i][0], mPosts[i][1], 2.0, md.z - 1.6, 2.0);
    }
    drawPlankDeck(ctx, P, md.x0, md.x1, md.y0, md.y1, md.z, 2.3);

    // На террасе: ящик, куча свежих камней и верхняя лестница к окну
    drawCrate(ctx, P, md.x0 + 0.13, md.y1 - 0.13, md.z, 0.13);
    drawRubblePile(ctx, P, md.x0 + 0.33, md.y0 + 0.18, md.z, 0.78);
    drawLadder3(ctx, P, md.x0 + 0.18, md.y0 + 0.24, md.z, md.x0 + 0.03, md.y0 + 0.24, md.z + 13.0, 0.058, 5);

    // Передняя наклонная лестница с земли на среднюю террасу
    drawLadder3(ctx, P, md.x1 - 0.10, md.y1 + 0.22, 0, md.x1 - 0.18, md.y1 + 0.01, md.z + 0.8, 0.070, 6);
  }

  /* ======================== передний реквизит: тачка, кирки, кувалда, лопата, камни ======================== */
  function drawForegroundProps(ctx, P, L) {
    // 1. Кучи щебня и камней на переднем плане
    drawRubblePile(ctx, P, -0.14, 1.12, 0, 1.0);
    drawRubblePile(ctx, P, 0.06, 0.78, 0, 0.88);
    drawRubblePile(ctx, P, 0.68, 0.08, 0, 0.72);

    // 2. Кирка и молот-кувалда, прислонённые к каменному углу у штольни
    {
      const pPick = P(-0.01, 0.46, 0);
      ctx.save();
      ctx.translate(pPick[0], pPick[1]);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-3.4, 0); ctx.lineTo(-0.8, -11.0); ctx.stroke();
      ctx.strokeStyle = '#8b5c31'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-3.4, 0); ctx.lineTo(-0.8, -11.0); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-5.0, -9.2); ctx.quadraticCurveTo(-0.8, -12.2, 3.8, -8.8); ctx.stroke();
      ctx.strokeStyle = '#cfd8e4'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-4.6, -9.4); ctx.quadraticCurveTo(-0.8, -12.0, 3.4, -9.0); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(3.4, 0.8); ctx.lineTo(5.4, -9.4); ctx.stroke();
      ctx.strokeStyle = '#7e522b'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(3.4, 0.8); ctx.lineTo(5.4, -9.4); ctx.stroke();
      ctx.fillStyle = '#8d96a2'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
      ctx.fillRect(2.6, -11.2, 5.4, 3.0); ctx.strokeRect(2.6, -11.2, 5.4, 3.0);
      ctx.restore();
    }

    // 3. Кирка, лежащая на земле перед кучей камней
    {
      const pG = P(0.16, 1.02, 0);
      ctx.save();
      ctx.translate(pG[0], pG[1]);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-5.0, 1.2); ctx.lineTo(4.6, -2.5); ctx.stroke();
      ctx.strokeStyle = '#8b5c31'; ctx.lineWidth = 1.15;
      ctx.beginPath(); ctx.moveTo(-5.0, 1.2); ctx.lineTo(4.6, -2.5); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-7.2, -1.6); ctx.quadraticCurveTo(-4.8, 1.8, -2.1, 4.0); ctx.stroke();
      ctx.strokeStyle = '#cfd8e4'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-6.9, -1.5); ctx.quadraticCurveTo(-4.8, 1.7, -2.3, 3.8); ctx.stroke();
      ctx.restore();
    }

    // 4. Лопата, прислонённая к сортировочной площадке
    {
      const pSh = P(0.75, -0.22, 0);
      ctx.save();
      ctx.translate(pSh[0], pSh[1]);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -11.8); ctx.lineTo(-1.2, -1.6); ctx.stroke();
      ctx.strokeStyle = '#8b5c31'; ctx.lineWidth = 1.15;
      ctx.beginPath(); ctx.moveTo(0, -11.8); ctx.lineTo(-1.2, -1.6); ctx.stroke();
      ctx.fillStyle = '#aeb7c2'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-3.4, -3.5); ctx.lineTo(1.0, -3.3); ctx.lineTo(0.3, 0.9); ctx.lineTo(-1.7, 2.0); ctx.lineTo(-3.5, 0.7);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // 5. Деревянная тачка, доверху нагруженная камнями
    {
      const wb = L.wheelbarrow;
      const c = P(wb.x, wb.y, wb.z);
      ctx.save();
      ctx.translate(c[0], c[1]);
      ctx.scale(0.86, 0.86);
      ctx.fillStyle = 'rgba(20,14,10,0.24)';
      ctx.beginPath(); ctx.ellipse(0, 2.5, 10.2, 3.6, 0, 0, TAU); ctx.fill();

      ctx.fillStyle = '#4e4842'; ctx.strokeStyle = INK; ctx.lineWidth = 1.15;
      ctx.beginPath(); ctx.arc(-7.2, 0.2, 3.4, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#a0a6ae';
      ctx.beginPath(); ctx.arc(-7.2, 0.2, 1.1, 0, TAU); ctx.fill();

      ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(3.4, 2.6); ctx.lineTo(3.4, -2.4);
      ctx.moveTo(-7.2, 0.0); ctx.lineTo(9.6, -6.2);
      ctx.stroke();
      ctx.strokeStyle = '#8c5d31'; ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(3.4, 2.6); ctx.lineTo(3.4, -2.4);
      ctx.moveTo(-7.2, 0.0); ctx.lineTo(9.6, -6.2);
      ctx.stroke();

      ctx.fillStyle = '#9c6a38'; ctx.strokeStyle = INK; ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-6.0, -3.4); ctx.lineTo(5.6, -6.5); ctx.lineTo(4.0, -0.8); ctx.lineTo(-4.6, 1.0);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      drawRockFacet(ctx, -1.5, -5.6, 3.2, 2.4, '#bbb9b0', '#94928a', '#706e68', false);
      drawRockFacet(ctx, 1.9, -6.5, 2.9, 2.2, '#c2c0b7', '#99978f', '#72706a', false);
      drawRockFacet(ctx, -3.6, -4.4, 2.3, 1.9, '#aeb0a8', '#878982', '#646660', false);
      ctx.restore();
    }
  }

  /* ======================== живая анимация: вагонетка, кран с корзиной, камни, дым, огни ======================== */
  function drawMinecartAnim(ctx, P, L, bx, by, sc, mc) {
    const tr = L.track;
    const yy = tr.yStart + (tr.yEnd - tr.yStart) * mc.trackU;
    const c = P(bx + tr.x * sc, by + yy * sc, (1.8 + mc.rattle) * sc);
    const fade = Math.min(1, Math.max(0.45, (mc.trackU - 0.16) / 0.15));

    ctx.save();
    ctx.translate(c[0], c[1]);
    ctx.globalAlpha = fade;
    ctx.fillStyle = 'rgba(18, 12, 8, 0.28)';
    ctx.beginPath(); ctx.ellipse(0, 1.8 * sc, 9.6 * sc, 4.4 * sc, -0.35, 0, TAU); ctx.fill();
    ctx.restore();

    const hw = 0.112 * sc;
    const hl = 0.145 * sc;
    const zB = 2.7 * sc;
    const zT = 9.4 * sc;
    const x0 = bx + tr.x * sc - hw, x1 = bx + tr.x * sc + hw;
    const y0 = by + yy * sc - hl, y1 = by + yy * sc + hl;

    ctx.save();
    ctx.globalAlpha = fade;
    poly(ctx, P, [[x0, y0, zT], [x1, y0, zT], [x1, y1, zT], [x0, y1, zT]], '#4a4f57', INK, Math.max(0.75, 1.05 * sc));

    const pLoad = P(bx + tr.x * sc, by + yy * sc, zT + 1.0 * sc);
    drawRockFacet(ctx, pLoad[0] - 3.0 * sc, pLoad[1] - 0.4 * sc, 3.7 * sc, 2.9 * sc, '#b9b7ae', '#949289', '#706e67', false);
    drawRockFacet(ctx, pLoad[0] + 2.7 * sc, pLoad[1] - 1.0 * sc, 3.5 * sc, 2.8 * sc, '#c1bfb6', '#9a9890', '#75736c', false);
    drawRockFacet(ctx, pLoad[0] - 0.2 * sc, pLoad[1] - 2.7 * sc, 4.0 * sc, 3.0 * sc, '#c8c6bd', '#9f9d95', '#78766f', false);

    poly(ctx, P, [[x0 + 0.016 * sc, y1, zB], [x1 - 0.016 * sc, y1, zB], [x1, y1, zT], [x0, y1, zT]], '#8d949e', INK, Math.max(0.75, 1.1 * sc));
    poly(ctx, P, [[x1 - 0.016 * sc, y0, zB], [x1 - 0.016 * sc, y1, zB], [x1, y1, zT], [x1, y0, zT]], '#717882', INK, Math.max(0.75, 1.1 * sc));
    for (const u of [0.33, 0.67]) {
      const sy = y0 + (y1 - y0) * u;
      line3(ctx, P, [x1 - 0.008 * sc, sy, zB], [x1, sy, zT], '#42474f', Math.max(0.7, 1.15 * sc));
    }

    for (const wyOff of [-0.08 * sc, 0.08 * sc]) {
      const wp = P(x1, by + yy * sc + wyOff, 1.8 * sc);
      ctx.save();
      ctx.translate(wp[0], wp[1]);
      ctx.fillStyle = '#484d54';
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(0.75, 1.05 * sc);
      ctx.beginPath(); ctx.ellipse(0, 0, 2.2 * sc, 2.7 * sc, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#c0c7d1';
      ctx.lineWidth = Math.max(0.55, 0.8 * sc);
      const a = mc.wheelAngle;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 1.6 * sc, Math.sin(a) * 1.9 * sc);
      ctx.lineTo(-Math.cos(a) * 1.6 * sc, -Math.sin(a) * 1.9 * sc);
      ctx.moveTo(-Math.sin(a) * 1.6 * sc, Math.cos(a) * 1.9 * sc);
      ctx.lineTo(Math.sin(a) * 1.6 * sc, -Math.cos(a) * 1.9 * sc);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawCraneAnim(ctx, P, L, bx, by, sc, hoist) {
    const cr = L.crane;
    const pWinch = P(bx + cr.winchX * sc, by + cr.winchY * sc, cr.winchZ * sc);
    const pTip = P(bx + cr.tipX * sc, by + cr.tipY * sc, cr.tipZ * sc);
    const pPulley = [pTip[0] - 3.8 * sc, pTip[1] + 7.2 * sc];
    const basketZ = cr.basketMinZ + (cr.basketMaxZ - cr.basketMinZ) * hoist.lift;
    const pHook = P(bx + cr.tipX * sc, by + cr.tipY * sc, (basketZ + 10.5) * sc);
    const sw = hoist.swing * sc;
    const hx = pHook[0] + sw * 0.6;
    const hy = pHook[1];

    ctx.save();
    // 1. Вращающийся барабан-лебёдка с намотанным канатом
    ctx.save();
    ctx.translate(pWinch[0], pWinch[1]);
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.1, 1.9 * sc);
    ctx.beginPath(); ctx.moveTo(0, -3.8 * sc); ctx.lineTo(pTip[0] - pWinch[0], pTip[1] - pWinch[1] - 1.6 * sc); ctx.stroke();
    ctx.strokeStyle = '#d3b278'; ctx.lineWidth = Math.max(0.65, 1.05 * sc);
    ctx.beginPath(); ctx.moveTo(0, -3.8 * sc); ctx.lineTo(pTip[0] - pWinch[0], pTip[1] - pWinch[1] - 1.6 * sc); ctx.stroke();

    ctx.fillStyle = '#9aa0a8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(0.8, 1.15 * sc);
    ctx.beginPath(); ctx.ellipse(0, 0, 4.4 * sc, 6.0 * sc, -0.15, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b99357';
    ctx.beginPath(); ctx.ellipse(1.0 * sc, 0, 2.5 * sc, 4.0 * sc, -0.15, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#3d3935';
    ctx.lineWidth = Math.max(0.65, 0.95 * sc);
    for (let k = 0; k < 3; k++) {
      const a = hoist.winchAngle + (k * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 3.2 * sc, Math.sin(a) * 4.4 * sc);
      ctx.lineTo(-Math.cos(a) * 3.2 * sc, -Math.sin(a) * 4.4 * sc);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Шкив-блок под кончиком стрелы и вертикальный канат
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.1, 2.0 * sc);
    ctx.beginPath();
    ctx.moveTo(pTip[0] - 4.6 * sc, pTip[1] + 0.4 * sc); ctx.lineTo(pPulley[0], pPulley[1]);
    ctx.moveTo(pTip[0] - 1.2 * sc, pTip[1] + 0.4 * sc); ctx.lineTo(pPulley[0] + 2.1 * sc, pPulley[1]);
    ctx.moveTo(pTip[0] + 0.4 * sc, pTip[1] + 0.4 * sc); ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.strokeStyle = '#d8b77c'; ctx.lineWidth = Math.max(0.65, 1.05 * sc);
    ctx.beginPath();
    ctx.moveTo(pTip[0] - 4.6 * sc, pTip[1] + 0.4 * sc); ctx.lineTo(pPulley[0], pPulley[1]);
    ctx.moveTo(pTip[0] + 0.4 * sc, pTip[1] + 0.4 * sc); ctx.lineTo(hx, hy);
    ctx.stroke();

    ctx.save();
    ctx.translate(pPulley[0] + 0.4 * sc, pPulley[1] + 1.8 * sc);
    ctx.fillStyle = '#c89b62'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(0.75, 1.0 * sc);
    ctx.beginPath(); ctx.arc(0, 0, 3.0 * sc, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#4f3b26'; ctx.lineWidth = Math.max(0.55, 0.8 * sc);
    ctx.beginPath();
    ctx.moveTo(Math.cos(hoist.pulleyAngle) * 2.2 * sc, Math.sin(hoist.pulleyAngle) * 2.2 * sc);
    ctx.lineTo(-Math.cos(hoist.pulleyAngle) * 2.2 * sc, -Math.sin(hoist.pulleyAngle) * 2.2 * sc);
    ctx.stroke();
    ctx.restore();

    // 3. Кованый стальной крюк и решётчатая корзина с камнями
    const bxC = hx + sw * 0.4;
    const byC = hy + 11.4 * sc;

    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(0.9, 1.5 * sc);
    [[-8.6, -3.0], [8.6, -3.0], [-4.0, 1.0], [4.0, 1.0]].forEach((cOff) => {
      ctx.beginPath();
      ctx.moveTo(hx, hy + 1.2 * sc);
      ctx.lineTo(bxC + cOff[0] * sc, byC + cOff[1] * sc);
      ctx.stroke();
    });
    ctx.strokeStyle = '#d4b072'; ctx.lineWidth = Math.max(0.55, 0.85 * sc);
    [[-8.6, -3.0], [8.6, -3.0], [-4.0, 1.0], [4.0, 1.0]].forEach((cOff) => {
      ctx.beginPath();
      ctx.moveTo(hx, hy + 1.2 * sc);
      ctx.lineTo(bxC + cOff[0] * sc, byC + cOff[1] * sc);
      ctx.stroke();
    });

    ctx.fillStyle = '#7e8691'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(0.75, 1.05 * sc);
    ctx.beginPath(); ctx.arc(hx, hy - 1.0 * sc, 2.0 * sc, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(hx, hy + 1.8 * sc, 2.2 * sc, -0.4, Math.PI * 1.15); ctx.stroke();

    ctx.save();
    ctx.translate(bxC, byC);
    ctx.fillStyle = '#5f462d';
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(0.8, 1.1 * sc);
    ctx.beginPath();
    ctx.moveTo(-8.8 * sc, -3.2 * sc);
    ctx.lineTo(8.8 * sc, -3.2 * sc);
    ctx.lineTo(6.6 * sc, 7.4 * sc);
    ctx.lineTo(0, 9.6 * sc);
    ctx.lineTo(-6.6 * sc, 7.4 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawRockFacet(ctx, -3.5 * sc, -2.5 * sc, 3.8 * sc, 3.2 * sc, '#b9b7ae', '#94928a', '#6e6c66', false);
    drawRockFacet(ctx, 3.4 * sc, -2.3 * sc, 3.7 * sc, 3.0 * sc, '#c1bfb6', '#98968e', '#72706a', false);
    drawRockFacet(ctx, 0.2 * sc, -4.4 * sc, 4.2 * sc, 3.4 * sc, '#cbc9c0', '#a09e96', '#797770', false);
    drawRockFacet(ctx, -1.2 * sc, 1.8 * sc, 3.5 * sc, 3.0 * sc, '#aeaca4', '#898780', '#67655f', false);
    drawRockFacet(ctx, 2.7 * sc, 2.2 * sc, 3.2 * sc, 2.7 * sc, '#b4b2aa', '#8d8b84', '#696761', false);

    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.1, 1.8 * sc);
    ctx.beginPath();
    ctx.moveTo(-8.8 * sc, -3.2 * sc); ctx.lineTo(0, -0.2 * sc); ctx.lineTo(8.8 * sc, -3.2 * sc);
    ctx.moveTo(-6.6 * sc, 7.4 * sc); ctx.lineTo(0, 9.6 * sc); ctx.lineTo(6.6 * sc, 7.4 * sc);
    ctx.moveTo(-8.8 * sc, -3.2 * sc); ctx.lineTo(-6.6 * sc, 7.4 * sc);
    ctx.moveTo(0, -0.2 * sc); ctx.lineTo(0, 9.6 * sc);
    ctx.moveTo(8.8 * sc, -3.2 * sc); ctx.lineTo(6.6 * sc, 7.4 * sc);
    ctx.moveTo(-7.7 * sc, 2.2 * sc); ctx.lineTo(0, 4.7 * sc); ctx.lineTo(7.7 * sc, 2.2 * sc);
    ctx.stroke();

    ctx.strokeStyle = '#a87b48'; ctx.lineWidth = Math.max(0.6, 0.95 * sc);
    ctx.beginPath();
    ctx.moveTo(-8.8 * sc, -3.2 * sc); ctx.lineTo(0, -0.2 * sc); ctx.lineTo(8.8 * sc, -3.2 * sc);
    ctx.moveTo(-7.7 * sc, 2.2 * sc); ctx.lineTo(0, 4.7 * sc); ctx.lineTo(7.7 * sc, 2.2 * sc);
    ctx.moveTo(-6.6 * sc, 7.4 * sc); ctx.lineTo(0, 9.6 * sc); ctx.lineTo(6.6 * sc, 7.4 * sc);
    ctx.moveTo(0, -0.2 * sc); ctx.lineTo(0, 9.6 * sc);
    ctx.stroke();

    ctx.restore();
    ctx.restore();
  }

  function drawChuteStonesAnim(ctx, P, L, bx, by, sc, stones) {
    const uc = L.upperChute;
    const lr = L.lowerRamp;
    for (let i = 0; i < stones.length; i++) {
      const st = stones[i];
      if (st.stage === 'hidden' || st.alpha <= 0.02) continue;
      let pt3;
      if (st.stage === 'upper') {
        pt3 = lerp3([uc.x0, uc.y0, uc.z0 + 2.2], [uc.x1, uc.y1, uc.z1 + 2.2], st.u);
      } else if (st.stage === 'deck') {
        pt3 = lerp3([uc.x1, uc.y1, uc.z1 + 1.2], [lr.x0, lr.y0, lr.z0 + 2.0], st.u);
      } else {
        pt3 = lerp3([lr.x0, lr.y0, lr.z0 + 2.0], [lr.x1, lr.y1, lr.z1 + 2.0], st.u);
      }
      const p = P(bx + pt3[0] * sc, by + pt3[1] * sc, pt3[2] * sc);
      ctx.save();
      ctx.globalAlpha = st.alpha;
      ctx.translate(p[0], p[1]);
      ctx.rotate(Math.sin(st.spin) * 0.25);
      drawRockFacet(ctx, 0, 0, 3.7 * sc, 3.0 * sc, '#bfbdb4', '#95938b', '#706e67', false);
      ctx.restore();
    }
  }

  function drawTorchAndLanternsAnim(ctx, P, L, bx, by, sc, lights) {
    // 1. Мерцающий факел у правого края портала
    {
      const tr = L.torch;
      const fl = lights.torch;
      const pt = P(bx + tr.x * sc, by + tr.y * sc, tr.z * sc);
      const fx = pt[0], fy = pt[1] - 0.8 * sc;
      ctx.save();
      const glowR = 15.0 * sc * (0.94 + fl.scale * 0.08);
      const grad = ctx.createRadialGradient(fx, fy - 2.5 * sc, 0, fx, fy - 2.5 * sc, glowR);
      grad.addColorStop(0, 'rgba(255, 195, 78, ' + fl.glowAlpha.toFixed(3) + ')');
      grad.addColorStop(0.55, 'rgba(255, 130, 34, ' + (fl.glowAlpha * 0.42).toFixed(3) + ')');
      grad.addColorStop(1, 'rgba(255, 95, 20, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(fx, fy - 2.5 * sc, glowR, 0, TAU); ctx.fill();

      const hOut = 8.6 * sc * fl.scale;
      const wOut = 3.0 * sc;
      const sway = fl.sway * sc;
      ctx.fillStyle = '#f26b1d';
      ctx.beginPath();
      ctx.moveTo(fx - wOut, fy + 0.4 * sc);
      ctx.quadraticCurveTo(fx - wOut * 1.15, fy - hOut * 0.45, fx + sway, fy - hOut);
      ctx.quadraticCurveTo(fx + wOut * 1.15, fy - hOut * 0.45, fx + wOut, fy + 0.4 * sc);
      ctx.closePath(); ctx.fill();

      const hMid = 6.2 * sc * fl.scale;
      const wMid = 2.0 * sc;
      ctx.fillStyle = '#ffd147';
      ctx.beginPath();
      ctx.moveTo(fx - wMid, fy + 0.2 * sc);
      ctx.quadraticCurveTo(fx - wMid * 0.9, fy - hMid * 0.45, fx + sway * 0.72, fy - hMid);
      ctx.quadraticCurveTo(fx + wMid * 0.9, fy - hMid * 0.45, fx + wMid, fy + 0.2 * sc);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = '#fff9d6';
      ctx.beginPath(); ctx.ellipse(fx + sway * 0.2, fy - 1.8 * sc, 1.05 * sc, 1.85 * sc * fl.scale, 0, 0, TAU); ctx.fill();

      for (let i = 0; i < fl.embers.length; i++) {
        const em = fl.embers[i];
        if (em.alpha <= 0.04) continue;
        ctx.fillStyle = 'rgba(255, 218, 102, ' + em.alpha.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(fx + em.dx * sc, fy + em.dy * sc, Math.max(0.55, em.r * sc), 0, TAU); ctx.fill();
      }
      ctx.restore();
    }

    // 2. Два качающихся подвесных фонаря (у портала штольни и под средней террасой)
    for (let i = 0; i < L.lanterns.length; i++) {
      const ln = L.lanterns[i];
      const st = lights.lanterns[i];
      const top = P(bx + ln.x * sc, by + ln.y * sc, (ln.z + 2.0) * sc);
      const sw = st.sway * sc;
      const lx = top[0] + sw;
      const ly = top[1] + 4.8 * sc;

      ctx.save();
      const gR = 11.5 * sc;
      const gr = ctx.createRadialGradient(lx, ly, 0, lx, ly, gR);
      gr.addColorStop(0, 'rgba(255, 210, 95, ' + st.glow.toFixed(3) + ')');
      gr.addColorStop(1, 'rgba(255, 160, 40, 0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(lx, ly, gR, 0, TAU); ctx.fill();

      ctx.strokeStyle = INK; ctx.lineWidth = Math.max(0.75, 1.05 * sc);
      ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(lx, ly - 2.5 * sc); ctx.stroke();

      ctx.fillStyle = '#ffe17a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(0.7, 1.0 * sc);
      ctx.beginPath();
      ctx.roundRect(lx - 2.2 * sc, ly - 2.3 * sc, 4.4 * sc, 5.2 * sc, 0.9 * sc);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#474340';
      ctx.fillRect(lx - 2.7 * sc, ly - 3.2 * sc, 5.4 * sc, 1.3 * sc);
      ctx.strokeRect(lx - 2.7 * sc, ly - 3.2 * sc, 5.4 * sc, 1.3 * sc);
      ctx.fillRect(lx - 2.3 * sc, ly + 2.3 * sc, 4.6 * sc, 1.1 * sc);
      ctx.strokeRect(lx - 2.3 * sc, ly + 2.3 * sc, 4.6 * sc, 1.1 * sc);
      ctx.restore();
    }
  }

  function drawSmokeAnim(ctx, P, L, bx, by, sc, puffs) {
    const ch = L.chimney;
    const base = P(bx + ch.x * sc, by + ch.y * sc, (ch.topZ + 1.2) * sc);
    ctx.save();
    for (let i = 0; i < puffs.length; i++) {
      const pf = puffs[i];
      if (pf.alpha <= 0.02) continue;
      const x = base[0] + pf.dx * sc;
      const y = base[1] + pf.dy * sc;
      const r = pf.r * sc;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(235, 232, 224, ' + pf.alpha.toFixed(3) + ')');
      g.addColorStop(0.6, 'rgba(205, 202, 195, ' + (pf.alpha * 0.6).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(180, 178, 172, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  /* ======================== публичная сборка спрайта и анимации ======================== */
  function build(tier, mat, helpers) {
    const P = helpers.P;
    const custom = helpers.custom;
    const L = getQuarryLayout(tier);
    const prims = [];

    // Строго возрастающий порядок глубины d = x + y:
    // 1. Скальные склоны на заднем плане (d = -3.2)
    prims.push(custom(-1.6, -1.6, 0, function (ctx) {
      drawBackCliffs(ctx, P);
    }));

    // 2. Высокая башня крана, мачта и стрела за крышей мастерской (d = -1.5)
    prims.push(custom(-0.6, -0.9, 4, function (ctx) {
      drawCraneTowerBack(ctx, P, L);
    }));

    // 3. Двухъярусная каменно-фахверковая мастерская и шиферная крыша (d = -0.3)
    prims.push(custom(-0.2, -0.1, 10, function (ctx) {
      drawQuarryHouse(ctx, P, L);
      drawQuarryRoof(ctx, P, L);
    }));

    // 4. Рельсы из портала штольни и передний левый валун (d = +0.1)
    prims.push(custom(-0.4, 0.5, 12, function (ctx) {
      drawRailsAndFrontBoulder(ctx, P, L);
    }));

    // 5. Жёлоб, сортировочная площадка, деревянный спуск и средняя терраса со складом (d = +0.5)
    prims.push(custom(0.45, 0.05, 16, function (ctx) {
      drawChutesSortAndMidDeck(ctx, P, L);
    }));

    // 6. Передний реквизит: щебень, кирки, кувалда, лопата и тачка с камнями (d = +1.5)
    prims.push(custom(0.85, 0.65, 22, function (ctx) {
      drawForegroundProps(ctx, P, L);
    }));

    return {
      prims: prims,
      flags: [],
      smoke: [],
      quarries: [L],
      actors: [{ x: 0.24, y: 1.02, act: 'mine' }]
    };
  }

  function drawAnim(ctx, L, bx, by, sc, t, P) {
    // Индивидуальный сдвиг фазы для каждой каменоломни в городе (0 для иконки/тестов в (0,0))
    const phase = (bx || by) ? (((bx * 1.37 + by * 2.19) % 10) + 10) % 10 : 0;
    const tp = t + phase;

    const hoist = computeCraneHoist(tp);
    const mc = computeMinecartState(tp + 0.7);
    const stones = computeChuteStones(tp + 1.3);
    const lights = computeTorchAndLanterns(tp);
    const puffs = computeChimneySmoke(tp);

    // 1. Дым из кирпичной трубы
    drawSmokeAnim(ctx, P, L, bx, by, sc, puffs);

    // 2. Катящиеся камни по верхнему жёлобу и нижнему деревянному спуску
    drawChuteStonesAnim(ctx, P, L, bx, by, sc, stones);

    // 3. Анимация крана: вращающийся барабан, шкив, трос и покачивающаяся корзина с камнями
    drawCraneAnim(ctx, P, L, bx, by, sc, hoist);

    // 4. Выезжающая и заезжающая по рельсам гружёная вагонетка
    drawMinecartAnim(ctx, P, L, bx, by, sc, mc);

    // 5. Мерцающий факел с искрами и два покачивающихся тёплых фонаря
    drawTorchAndLanternsAnim(ctx, P, L, bx, by, sc, lights);
  }

  return {
    getQuarryLayout: getQuarryLayout,
    computeCraneHoist: computeCraneHoist,
    computeMinecartState: computeMinecartState,
    computeChuteStones: computeChuteStones,
    computeTorchAndLanterns: computeTorchAndLanterns,
    computeChimneySmoke: computeChimneySmoke,
    build: build,
    drawAnim: drawAnim
  };
});
