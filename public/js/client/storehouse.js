/*
 * Королевства — детализированный и анимированный «Склад».
 * Добротный купеческо-гарнизонный амбар и хранилище на каменном цоколе:
 * массивный складской зал с двускатной кровлей и чердачным люком,
 * работающий поворотный кран-подъёмник, поднимающий мешки и ящики на чердак,
 * тяжёлые кованые двустворчатые ворота, мерцающий фонарь, качающаяся вывеска,
 * развевающийся вымпел, повозка с живой лошадью и занятый кладовщик-носильщик.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.StorehouseArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#23160d';

  function getStorehouseLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));
    const plinthH = 7.5 + t * 1.4;
    const upperH = 19.5 + t * 2.8;
    const roofH = 19.0 + t * 2.4;

    // Основной корпус склада (вдоль оси X, фронтон +x с подъёмником)
    const hall = {
      x0: -0.92, x1: 0.62,
      y0: -0.82, y1: 0.14,
      plinthH: plinthH,
      upperH: upperH,
      eaveZ: plinthH + upperH,
      roofH: roofH,
      ridgeZ: plinthH + upperH + roofH
    };

    // Боковая крытая пристройка-навес с мешками и бочками
    const annex = {
      x0: -0.94, x1: -0.26,
      y0: 0.14, y1: 0.62,
      h: 13.5 + t * 1.2
    };

    // Чердачный подъёмный кран-балка на фронтоне +x
    const hoist = {
      x: hall.x1 + 0.30,
      y: (hall.y0 + hall.y1) * 0.5,
      beamZ: hall.eaveZ + roofH * 0.62,
      minZ: 5.5,
      maxZ: hall.eaveZ + roofH * 0.28
    };

    // Флюгер/вымпел на коньке
    const pennant = {
      x: hall.x0 + 0.16,
      y: (hall.y0 + hall.y1) * 0.5,
      baseZ: hall.ridgeZ,
      topZ: hall.ridgeZ + 17.5 + t * 2.0
    };

    // Дворовый фонарь у главных ворот
    const lantern = {
      x: 0.44,
      y: hall.y1 + 0.08,
      z: plinthH + 9.2
    };

    // Вывеска с ящиком/колосом на передней стене
    const sign = {
      x: -0.44,
      y: hall.y1 + 0.08,
      z: plinthH + 11.5
    };

    // Стоящая во дворе телега с живой лошадью
    const cart = {
      x: 0.72,
      y: 0.56
    };

    // Двор-кладовщик, носящий мешки от крыльца к телеге
    const worker = {
      x0: 0.06, y0: 0.36,
      x1: 0.46, y1: 0.64
    };

    const palettes = [
      {
        stone: '#938b7d', stoneLit: '#aba395', stoneDark: '#70695d',
        wall: '#b28352', wallLit: '#c99966', wallDark: '#886036',
        roof: '#7e522e', roofLit: '#9a683d', roofDark: '#5b391e',
        trim: '#5a3a1e', accent: '#b8462c', gold: '#d7a83c'
      },
      {
        stone: '#9c9689', stoneLit: '#b6b0a3', stoneDark: '#767166',
        wall: '#dfd3bc', wallLit: '#efe6d2', wallDark: '#b8ab92',
        roof: '#9e3e2c', roofLit: '#bc513c', roofDark: '#71291b',
        trim: '#5a3b22', accent: '#c43b2b', gold: '#e5b948'
      },
      {
        stone: '#b4afa3', stoneLit: '#cdc8bc', stoneDark: '#878277',
        wall: '#ede4d2', wallLit: '#faf3e4', wallDark: '#c7bda8',
        roof: '#2d5784', roofLit: '#4273a8', roofDark: '#1d3c5e',
        trim: '#d4a63a', accent: '#c9332a', gold: '#f5cc58'
      }
    ];

    return {
      tier: t,
      pal: palettes[t],
      hall: hall,
      annex: annex,
      hoist: hoist,
      pennant: pennant,
      lantern: lantern,
      sign: sign,
      cart: cart,
      worker: worker
    };
  }

  // 1. Цикл чердачного подъёмника (подъём ящика, пауза на разгрузку, спуск)
  function computeHoistState(t) {
    const cyc = ((t * 0.24) % 1 + 1) % 1;
    let lift;
    if (cyc < 0.42) {
      const u = cyc / 0.42;
      lift = u * u * (3 - 2 * u);
    } else if (cyc < 0.56) {
      lift = 1;
    } else if (cyc < 0.90) {
      const u = (cyc - 0.56) / 0.34;
      lift = 1 - u * u * (3 - 2 * u);
    } else {
      lift = 0;
    }
    const sway = Math.sin(t * 2.4) * (0.45 + lift * 0.85);
    const wheelAngle = lift * TAU * 3.5;
    return { lift: lift, sway: sway, wheelAngle: wheelAngle, phase: cyc };
  }

  // 2. Живой кладовщик: ходит с мешком между дверями склада и телегой
  function computePorterState(t) {
    const cyc = ((t * 0.28) % 1 + 1) % 1;
    let u, carrying, dir;
    if (cyc < 0.45) {
      u = cyc / 0.45;
      carrying = true;
      dir = 1;
    } else if (cyc < 0.55) {
      u = 1;
      carrying = false;
      dir = 1;
    } else if (cyc < 0.92) {
      u = 1 - (cyc - 0.55) / 0.37;
      carrying = false;
      dir = -1;
    } else {
      u = 0;
      carrying = true;
      dir = 1;
    }
    const stride = (cyc >= 0.45 && cyc < 0.55) || cyc >= 0.92 ? 0 : Math.sin(t * 9.5);
    return { u: u, carrying: carrying, dir: dir, stride: stride };
  }

  // 3. Повозка с тягловой лошадью, фонарь, вывеска и вымпел
  function computeCourtyardLife(t) {
    return {
      horseHead: Math.sin(t * 1.65) * 1.4,
      horseTail: Math.sin(t * 2.9 + 0.6) * 2.2,
      signSwing: Math.sin(t * 2.1 + 0.4) * 1.6,
      lanternGlow: 0.78 + Math.sin(t * 8.4) * 0.14 + Math.sin(t * 14.1) * 0.08,
      pennantWave: Math.sin(t * 4.4) * 2.4,
      pennantWave2: Math.sin(t * 5.6 + 1.2) * 1.8
    };
  }

  function poly(ctx, P, pts, fill, stroke, lw) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const q = P(pts[i][0], pts[i][1], pts[i][2]);
      if (i) ctx.lineTo(q[0], q[1]);
      else ctx.moveTo(q[0], q[1]);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.lineJoin = 'round'; ctx.stroke(); }
  }

  function seg(ctx, P, a, b, col, lw) {
    const p1 = P(a[0], a[1], a[2]), p2 = P(b[0], b[1], b[2]);
    ctx.strokeStyle = col;
    ctx.lineWidth = lw || 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.stroke();
  }

  function drawCrate3D(ctx, P, x, y, z, s, col, colLit, colDark) {
    const h = s * 28;
    const x0 = x - s, x1 = x + s, y0 = y - s, y1 = y + s;
    poly(ctx, P, [[x0, y0, z + h], [x1, y0, z + h], [x1, y1, z + h], [x0, y1, z + h]], colLit, INK, 0.8);
    poly(ctx, P, [[x0, y1, z], [x1, y1, z], [x1, y1, z + h], [x0, y1, z + h]], col, INK, 0.8);
    poly(ctx, P, [[x1, y0, z], [x1, y1, z], [x1, y1, z + h], [x1, y0, z + h]], colDark, INK, 0.8);
    seg(ctx, P, [x0, y1, z], [x1, y1, z + h], 'rgba(55,34,16,0.55)', 0.7);
    seg(ctx, P, [x1, y0, z], [x1, y1, z + h], 'rgba(40,24,12,0.55)', 0.7);
  }

  function drawBarrel(ctx, P, x, y, z, sc) {
    const c = P(x, y, z);
    const r = 4.2 * (sc || 1), h = 8.2 * (sc || 1);
    ctx.fillStyle = '#7c4c26';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.ellipse(c[0], c[1] - h * 0.5, r, h * 0.55, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9c673a';
    ctx.beginPath();
    ctx.ellipse(c[0], c[1] - h, r * 0.88, r * 0.42, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#3b3733';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(c[0] - r * 0.94, c[1] - h * 0.72);
    ctx.quadraticCurveTo(c[0], c[1] - h * 0.54, c[0] + r * 0.94, c[1] - h * 0.72);
    ctx.moveTo(c[0] - r * 0.94, c[1] - h * 0.28);
    ctx.quadraticCurveTo(c[0], c[1] - h * 0.12, c[0] + r * 0.94, c[1] - h * 0.28);
    ctx.stroke();
  }

  function drawSack(ctx, P, x, y, z, col) {
    const c = P(x, y, z);
    ctx.fillStyle = col || '#d4be8e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(c[0], c[1] - 3.6, 4.4, 3.8, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b49862';
    ctx.beginPath();
    ctx.arc(c[0], c[1] - 7.1, 1.7, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }

  function build(tier, mats, helpers) {
    const L = getStorehouseLayout(tier);
    const P = helpers.P;
    const custom = helpers.custom;
    const pal = L.pal;
    const civCol = (mats && mats.accent) || pal.accent;
    const prims = [];

    // 1. Каменно-грунтовый двор склада с брусчаткой и отмосткой
    prims.push({
      d: -99, z: -2,
      draw: function (ctx) {
        poly(ctx, P, [[-1.12, -1.00, 0], [1.14, -1.00, 0], [1.14, 1.06, 0], [-1.12, 1.06, 0]], '#a99972', 'rgba(72,56,36,0.45)', 0.9);
        // Мощёный проезд к главным воротам
        poly(ctx, P, [[-0.22, 0.14, 0.2], [1.06, 0.14, 0.2], [1.06, 0.96, 0.2], [-0.22, 0.96, 0.2]], '#b8ad94', 'rgba(80,72,56,0.4)', 0.8);
        // Швы плит на подъезде
        for (let k = 0.30; k < 0.92; k += 0.22) {
          seg(ctx, P, [-0.18, k, 0.3], [1.02, k, 0.3], 'rgba(84,74,56,0.28)', 0.7);
        }
        // Деревянный помост под боковым навесом
        poly(ctx, P, [[L.annex.x0 - 0.04, L.annex.y0, 0.5], [L.annex.x1 + 0.06, L.annex.y0, 0.5], [L.annex.x1 + 0.06, L.annex.y1 + 0.06, 0.5], [L.annex.x0 - 0.04, L.annex.y1 + 0.06, 0.5]], '#8e6338', INK, 0.8);
      }
    });

    // 2. Главный корпус склада: каменный цоколь + фахверковый/каменный верх + крыша
    prims.push(custom(-0.15, -0.34, 0, function (ctx) {
      const h = L.hall;
      const midY = (h.y0 + h.y1) * 0.5;

      // Каменный цокольный этаж
      poly(ctx, P, [[h.x0, h.y1, 0], [h.x1, h.y1, 0], [h.x1, h.y1, h.plinthH], [h.x0, h.y1, h.plinthH]], pal.stone, INK, 1.1);
      poly(ctx, P, [[h.x1, h.y0, 0], [h.x1, h.y1, 0], [h.x1, h.y1, h.plinthH], [h.x1, h.y0, h.plinthH]], pal.stoneDark, INK, 1.1);
      // Кладка цоколя
      for (let z = 2.8; z < h.plinthH - 1; z += 3.0) {
        seg(ctx, P, [h.x0, h.y1, z], [h.x1, h.y1, z], 'rgba(42,32,20,0.34)', 0.65);
        seg(ctx, P, [h.x1, h.y0, z], [h.x1, h.y1, z], 'rgba(30,22,14,0.38)', 0.65);
      }

      // Верхний этаж склада (чуть выступает на консолях)
      const ox0 = h.x0 - 0.03, ox1 = h.x1 + 0.03, oy0 = h.y0 - 0.03, oy1 = h.y1 + 0.03;
      poly(ctx, P, [[ox0, oy1, h.plinthH], [ox1, oy1, h.plinthH], [ox1, oy1, h.eaveZ], [ox0, oy1, h.eaveZ]], pal.wall, INK, 1.15);
      poly(ctx, P, [[ox1, oy0, h.plinthH], [ox1, oy1, h.plinthH], [ox1, oy1, h.eaveZ], [ox1, oy0, h.eaveZ]], pal.wallDark, INK, 1.15);

      // Фахверковые стойки, пояса и раскосы
      const beamCol = pal.trim;
      seg(ctx, P, [ox0, oy1, h.plinthH], [ox1, oy1, h.plinthH], beamCol, 2.0);
      seg(ctx, P, [ox1, oy0, h.plinthH], [ox1, oy1, h.plinthH], beamCol, 2.0);
      seg(ctx, P, [ox0, oy1, h.eaveZ], [ox1, oy1, h.eaveZ], beamCol, 1.7);
      for (let i = 0; i <= 4; i++) {
        const bx = ox0 + (ox1 - ox0) * i / 4;
        seg(ctx, P, [bx, oy1, h.plinthH], [bx, oy1, h.eaveZ], beamCol, 1.35);
      }
      seg(ctx, P, [ox0, oy1, h.plinthH], [ox0 + 0.36, oy1, h.eaveZ], beamCol, 1.05);
      seg(ctx, P, [ox1, oy1, h.plinthH], [ox1 - 0.36, oy1, h.eaveZ], beamCol, 1.05);
      // Средняя горизонтальная балка
      const midZ = h.plinthH + h.upperH * 0.52;
      seg(ctx, P, [ox0, oy1, midZ], [ox1, oy1, midZ], beamCol, 1.1);
      seg(ctx, P, [ox1, oy0, midZ], [ox1, oy1, midZ], beamCol, 1.1);

      // Двойные массивные кованые ворота на передней стене (+y)
      const dx0 = -0.10, dx1 = 0.34, dh = h.plinthH + 10.5;
      poly(ctx, P, [[dx0 - 0.04, oy1 + 0.01, 0], [dx1 + 0.04, oy1 + 0.01, 0], [dx1 + 0.04, oy1 + 0.01, dh + 1.8], [dx0 - 0.04, oy1 + 0.01, dh + 1.8]], '#4d311a', INK, 1.0);
      poly(ctx, P, [[dx0, oy1 + 0.015, 0], [dx1, oy1 + 0.015, 0], [dx1, oy1 + 0.015, dh], [dx0, oy1 + 0.015, dh]], '#714724', INK, 0.9);
      const dmx = (dx0 + dx1) * 0.5;
      seg(ctx, P, [dmx, oy1 + 0.02, 0], [dmx, oy1 + 0.02, dh], '#2d1a0d', 1.2);
      // Железные петли и X-стяжки на створках
      [dh * 0.25, dh * 0.72].forEach((hz) => {
        seg(ctx, P, [dx0 + 0.01, oy1 + 0.02, hz], [dx0 + 0.14, oy1 + 0.02, hz], '#30343a', 1.4);
        seg(ctx, P, [dx1 - 0.14, oy1 + 0.02, hz], [dx1 - 0.01, oy1 + 0.02, hz], '#30343a', 1.4);
      });
      seg(ctx, P, [dx0 + 0.02, oy1 + 0.02, 1.5], [dmx - 0.02, oy1 + 0.02, dh - 1.5], '#4d2e16', 0.9);
      seg(ctx, P, [dmx + 0.02, oy1 + 0.02, 1.5], [dx1 - 0.02, oy1 + 0.02, dh - 1.5], '#4d2e16', 0.9);

      // Верхние окна с деревянными ставнями / тёплым светом
      [-0.66, -0.26, 0.12, 0.44].forEach((wx) => {
        const wz = midZ + 2.0, wh = 5.4;
        poly(ctx, P, [[wx - 0.08, oy1 + 0.01, wz], [wx + 0.08, oy1 + 0.01, wz], [wx + 0.08, oy1 + 0.01, wz + wh], [wx - 0.08, oy1 + 0.01, wz + wh]], '#ffe29c', INK, 0.8);
        seg(ctx, P, [wx, oy1 + 0.015, wz], [wx, oy1 + 0.015, wz + wh], '#5a3a1e', 0.75);
        seg(ctx, P, [wx - 0.08, oy1 + 0.015, wz + wh * 0.5], [wx + 0.08, oy1 + 0.015, wz + wh * 0.5], '#5a3a1e', 0.75);
      });

      // Двускатная крыша с выносом
      const rx0 = ox0 - 0.09, rx1 = ox1 + 0.10, ry0 = oy0 - 0.08, ry1 = oy1 + 0.08;
      // Задний скат
      poly(ctx, P, [[rx0, ry0, h.eaveZ - 1.0], [rx1, ry0, h.eaveZ - 1.0], [rx1, midY, h.ridgeZ], [rx0, midY, h.ridgeZ]], pal.roofDark, INK, 1.0);
      // Передний освещённый скат (+y)
      poly(ctx, P, [[rx0, ry1, h.eaveZ - 1.0], [rx1, ry1, h.eaveZ - 1.0], [rx1, midY, h.ridgeZ], [rx0, midY, h.ridgeZ]], pal.roofLit, INK, 1.2);
      // Черепичные ряды на скате
      for (let i = 1; i <= 5; i++) {
        const k = i / 6;
        const ry = ry1 + (midY - ry1) * k;
        const rz = (h.eaveZ - 1.0) + (h.ridgeZ - (h.eaveZ - 1.0)) * k;
        seg(ctx, P, [rx0 + 0.02, ry, rz], [rx1 - 0.02, ry, rz], 'rgba(35,20,10,0.28)', 0.75);
      }
      // Фронтон со стороны +x (видимый правый торец с погрузочным чердачным люком)
      poly(ctx, P, [[ox1, oy0, h.eaveZ], [ox1, oy1, h.eaveZ], [ox1, midY, h.ridgeZ]], pal.wallDark, INK, 1.15);
      // Стропильные накладки торца
      seg(ctx, P, [rx1, ry0, h.eaveZ - 1.0], [rx1, midY, h.ridgeZ], pal.trim, 2.1);
      seg(ctx, P, [rx1, ry1, h.eaveZ - 1.0], [rx1, midY, h.ridgeZ], pal.trim, 2.1);
      // Конёк крыши + золочёный гребень на T2
      seg(ctx, P, [rx0, midY, h.ridgeZ], [rx1, midY, h.ridgeZ], L.tier >= 2 ? pal.gold : pal.trim, 2.2);

      // Открытый чердачный люк на фронтоне +x (куда кран поднимает груз)
      const ly0 = midY - 0.16, ly1 = midY + 0.16, lz0 = h.eaveZ + 1.5, lz1 = h.eaveZ + 10.5;
      poly(ctx, P, [[ox1 + 0.01, ly0, lz0], [ox1 + 0.01, ly1, lz0], [ox1 + 0.01, ly1, lz1], [ox1 + 0.01, ly0, lz1]], '#2b1b10', INK, 0.95);
      // Распахнутая ставня люка
      poly(ctx, P, [[ox1 + 0.02, ly1, lz0], [ox1 + 0.14, ly1 + 0.06, lz0], [ox1 + 0.14, ly1 + 0.06, lz1], [ox1 + 0.02, ly1, lz1]], '#7c5028', INK, 0.8);
      // Выступающая балка-кран из-под конька
      seg(ctx, P, [ox1 - 0.05, midY, L.hoist.beamZ], [L.hoist.x + 0.04, midY, L.hoist.beamZ], '#54351c', 2.8);
      seg(ctx, P, [ox1, midY, L.hoist.beamZ - 5.5], [L.hoist.x - 0.06, midY, L.hoist.beamZ], '#6d4726', 1.6);

      // Золотой герб-медальон на T1/T2 над воротами
      if (L.tier >= 1) {
        const mc = P((dx0 + dx1) * 0.5, oy1 + 0.03, dh + 5.2);
        ctx.fillStyle = civCol;
        ctx.strokeStyle = pal.gold;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(mc[0], mc[1], 4.4, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff0b2';
        ctx.fillRect(mc[0] - 2.0, mc[1] - 1.4, 4.0, 2.8);
      }

      // Слуховое окно на крыше (T1/T2)
      if (L.tier >= 1) {
        const dcx = -0.32, dcy = oy1 - 0.16, dz = h.eaveZ + 5.5;
        poly(ctx, P, [[dcx - 0.18, dcy, dz], [dcx + 0.18, dcy, dz], [dcx + 0.18, dcy, dz + 7], [dcx - 0.18, dcy, dz + 7]], pal.wallLit, INK, 0.9);
        poly(ctx, P, [[dcx - 0.22, dcy + 0.04, dz + 6.5], [dcx + 0.22, dcy + 0.04, dz + 6.5], [dcx, dcy - 0.10, dz + 11.5]], pal.roof, INK, 0.95);
        poly(ctx, P, [[dcx - 0.08, dcy + 0.01, dz + 1.2], [dcx + 0.08, dcy + 0.01, dz + 1.2], [dcx + 0.08, dcy + 0.01, dz + 5.2], [dcx - 0.08, dcy + 0.01, dz + 5.2]], '#ffe399', INK, 0.7);
      }

      // Флагшток на коньке
      seg(ctx, P, [L.pennant.x, L.pennant.y, L.pennant.baseZ], [L.pennant.x, L.pennant.y, L.pennant.topZ], '#4c341d', 1.6);
      const fp = P(L.pennant.x, L.pennant.y, L.pennant.topZ);
      ctx.fillStyle = pal.gold;
      ctx.beginPath();
      ctx.arc(fp[0], fp[1], 2.1, 0, TAU);
      ctx.fill();
    }));

    // 3. Боковой крытый навес с запасами (бочки, мешки с зерном, ящики)
    prims.push(custom(-0.60, 0.40, 0, function (ctx) {
      const a = L.annex;
      // Стойки навеса
      [[a.x0, a.y1], [a.x1, a.y1], [(a.x0 + a.x1) * 0.5, a.y1]].forEach((pt) => {
        seg(ctx, P, [pt[0], pt[1], 0.5], [pt[0], pt[1], a.h], '#5a3a1e', 2.0);
      });
      // Бочки, мешки и ящики под навесом
      drawBarrel(ctx, P, -0.82, 0.34, 0.5, 1.0);
      drawBarrel(ctx, P, -0.66, 0.42, 0.5, 1.0);
      drawCrate3D(ctx, P, -0.44, 0.34, 0.5, 0.11, '#b5844c', '#cf9d62', '#8a6032');
      drawSack(ctx, P, -0.78, 0.56, 0.5, '#dcc593');
      drawSack(ctx, P, -0.62, 0.58, 0.5, '#cfb47c');
      drawSack(ctx, P, -0.46, 0.55, 0.5, '#e2cd9d');

      // Скатная крыша навеса
      poly(ctx, P, [[a.x0 - 0.05, a.y0, a.h + 4.5], [a.x1 + 0.06, a.y0, a.h + 4.5], [a.x1 + 0.06, a.y1 + 0.07, a.h - 1.2], [a.x0 - 0.05, a.y1 + 0.07, a.h - 1.2]], pal.roof, INK, 1.05);
      // Полосы досок/черепицы на навесе
      for (let k = 0.25; k < 0.9; k += 0.25) {
        const yy = a.y0 + (a.y1 + 0.07 - a.y0) * k;
        const zz = a.h + 4.5 + (a.h - 1.2 - (a.h + 4.5)) * k;
        seg(ctx, P, [a.x0 - 0.03, yy, zz], [a.x1 + 0.04, yy, zz], 'rgba(35,20,10,0.32)', 0.7);
      }
    }));

    // 4. Штабеля товаров во дворе
    prims.push(custom(0.32, 0.72, 0, function (ctx) {
      drawCrate3D(ctx, P, -0.14, 0.72, 0.2, 0.12, '#be8d54', '#d9a76a', '#936634');
      drawCrate3D(ctx, P, 0.08, 0.78, 0.2, 0.11, '#aa7a42', '#c79558', '#80572c');
      drawCrate3D(ctx, P, -0.04, 0.74, 7.0, 0.095, '#c8985d', '#e1b174', '#9a6d3a');
      drawBarrel(ctx, P, -0.34, 0.80, 0.2, 0.95);
      drawSack(ctx, P, 0.28, 0.82, 0.2, '#e0ca98');
    }));

    // 5. Кузов грузовой повозки во дворе (лошадь анимируется поверх)
    prims.push(custom(L.cart.x, L.cart.y, 0, function (ctx) {
      const cx = L.cart.x, cy = L.cart.y;
      // Колёса повозки
      [[-0.14, 0.14], [0.16, 0.14], [-0.14, -0.10]].forEach((w) => {
        const wp = P(cx + w[0], cy + w[1], 3.2);
        ctx.strokeStyle = '#3f2713';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(wp[0], wp[1], 4.2, 5.2, 0, 0, TAU);
        ctx.stroke();
        ctx.lineWidth = 0.7;
        for (let a = 0; a < 4; a++) {
          const ang = a * Math.PI / 4;
          ctx.beginPath();
          ctx.moveTo(wp[0] - Math.cos(ang) * 3.8, wp[1] - Math.sin(ang) * 4.8);
          ctx.lineTo(wp[0] + Math.cos(ang) * 3.8, wp[1] + Math.sin(ang) * 4.8);
          ctx.stroke();
        }
      });
      // Кузов и груз мешков
      poly(ctx, P, [[cx - 0.22, cy - 0.14, 4.5], [cx + 0.22, cy - 0.14, 4.5], [cx + 0.22, cy + 0.14, 4.5], [cx - 0.22, cy + 0.14, 4.5]], '#8b5d32', INK, 0.9);
      poly(ctx, P, [[cx - 0.22, cy + 0.14, 4.5], [cx + 0.22, cy + 0.14, 4.5], [cx + 0.22, cy + 0.14, 10.0], [cx - 0.22, cy + 0.14, 10.0]], '#754b25', INK, 0.9);
      poly(ctx, P, [[cx + 0.22, cy - 0.14, 4.5], [cx + 0.22, cy + 0.14, 4.5], [cx + 0.22, cy + 0.14, 10.0], [cx + 0.22, cy - 0.14, 10.0]], '#5e3a1c', INK, 0.9);
      drawSack(ctx, P, cx - 0.06, cy, 8.2, '#e2cd9d');
      drawSack(ctx, P, cx + 0.08, cy + 0.02, 8.2, '#d1b780');
      // Оглобли к лошади
      seg(ctx, P, [cx + 0.18, cy + 0.08, 6.2], [cx + 0.44, cy + 0.08, 6.8], '#5c3b1e', 1.2);
      seg(ctx, P, [cx + 0.18, cy - 0.08, 6.2], [cx + 0.44, cy - 0.08, 6.8], '#5c3b1e', 1.2);
    }));

    return {
      prims: prims,
      storehouses: [{ tier: L.tier, civ: civCol, layout: L }],
      flags: [],
      smoke: [],
      actors: []
    };
  }

  function drawAnim(ctx, sh, bx, by, sc, t, P) {
    const L = sh.layout;
    const pal = L.pal;
    const civCol = sh.civ || pal.accent;
    const hoistState = computeHoistState(t);
    const porter = computePorterState(t);
    const life = computeCourtyardLife(t);
    const pt = (lx, ly, lz) => P(bx + lx * sc, by + ly * sc, lz * sc);

    // 1. Развевающийся вымпел на коньке
    {
      const p0 = pt(L.pennant.x, L.pennant.y, L.pennant.topZ - 1.0);
      const w = 22 * sc, fh = 7.5 * sc;
      const w1 = life.pennantWave * sc, w2 = life.pennantWave2 * sc;
      ctx.fillStyle = civCol;
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(0.8, 1.0 * sc);
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.quadraticCurveTo(p0[0] + w * 0.5, p0[1] - 1.5 * sc + w1, p0[0] + w, p0[1] + 1.0 * sc + w2);
      ctx.lineTo(p0[0] + w * 0.80, p0[1] + fh * 0.5 + w2 * 0.7);
      ctx.lineTo(p0[0] + w, p0[1] + fh + w2);
      ctx.quadraticCurveTo(p0[0] + w * 0.5, p0[1] + fh - 1.2 * sc + w1, p0[0], p0[1] + fh);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = pal.gold;
      ctx.lineWidth = Math.max(0.6, 0.9 * sc);
      ctx.beginPath();
      ctx.moveTo(p0[0] + 2 * sc, p0[1] + fh * 0.5);
      ctx.quadraticCurveTo(p0[0] + w * 0.45, p0[1] + fh * 0.45 + w1 * 0.7, p0[0] + w * 0.74, p0[1] + fh * 0.5 + w2 * 0.6);
      ctx.stroke();
    }

    // 2. Чердачный кран: вращающийся блок + трос + качающийся поднимаемый ящик
    {
      const top = pt(L.hoist.x, L.hoist.y, L.hoist.beamZ);
      const crateZ = L.hoist.minZ + (L.hoist.maxZ - L.hoist.minZ) * hoistState.lift;
      const bot = pt(L.hoist.x, L.hoist.y, crateZ);
      const sx = hoistState.sway * sc;

      // Блок-колесо под балкой
      ctx.fillStyle = '#4e331b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.0 * sc;
      ctx.beginPath();
      ctx.arc(top[0], top[1] + 3.2 * sc, 3.6 * sc, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#c9a66b';
      ctx.lineWidth = 0.75 * sc;
      for (let k = 0; k < 2; k++) {
        const a = hoistState.wheelAngle + k * Math.PI * 0.5;
        ctx.beginPath();
        ctx.moveTo(top[0] - Math.cos(a) * 3.0 * sc, top[1] + 3.2 * sc - Math.sin(a) * 3.0 * sc);
        ctx.lineTo(top[0] + Math.cos(a) * 3.0 * sc, top[1] + 3.2 * sc + Math.sin(a) * 3.0 * sc);
        ctx.stroke();
      }

      // Канат
      ctx.strokeStyle = '#362618';
      ctx.lineWidth = Math.max(0.8, 1.1 * sc);
      ctx.beginPath();
      ctx.moveTo(top[0], top[1] + 5.5 * sc);
      ctx.lineTo(bot[0] + sx, bot[1]);
      ctx.stroke();

      // Подвешенный деревянный ящик/тюк
      const cw = 9.5 * sc, ch = 8.2 * sc;
      const cx = bot[0] + sx, cy = bot[1];
      ctx.fillStyle = '#c89454';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.9 * sc;
      ctx.fillRect(cx - cw * 0.5, cy, cw, ch);
      ctx.strokeRect(cx - cw * 0.5, cy, cw, ch);
      ctx.strokeStyle = '#6f4820';
      ctx.lineWidth = 0.8 * sc;
      ctx.beginPath();
      ctx.moveTo(cx - cw * 0.5, cy);
      ctx.lineTo(cx + cw * 0.5, cy + ch);
      ctx.moveTo(cx + cw * 0.5, cy);
      ctx.lineTo(cx - cw * 0.5, cy + ch);
      ctx.stroke();
    }

    // 3. Качающаяся деревянная вывеска склада (эмблема амбара)
    {
      const sp = pt(L.sign.x, L.sign.y, L.sign.z);
      ctx.strokeStyle = '#3f2a16';
      ctx.lineWidth = 1.3 * sc;
      ctx.beginPath();
      ctx.moveTo(sp[0] - 4 * sc, sp[1]);
      ctx.lineTo(sp[0] + 6 * sc, sp[1] + 1.5 * sc);
      ctx.stroke();

      ctx.save();
      ctx.translate(sp[0] + 2 * sc, sp[1] + 1.2 * sc);
      ctx.rotate(life.signSwing * 0.055);
      ctx.fillStyle = '#e7cf98';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.9 * sc;
      ctx.fillRect(-5.2 * sc, 1.5 * sc, 10.4 * sc, 8.6 * sc);
      ctx.strokeRect(-5.2 * sc, 1.5 * sc, 10.4 * sc, 8.6 * sc);
      // Рисунок ящика/колоса на вывеске
      ctx.fillStyle = '#8b5727';
      ctx.fillRect(-3.0 * sc, 3.6 * sc, 6.0 * sc, 4.4 * sc);
      ctx.restore();
    }

    // 4. Мерцающий тёплый фонарь у ворот
    {
      const lp = pt(L.lantern.x, L.lantern.y, L.lantern.z);
      const r = (12.0 + life.lanternGlow * 4.0) * sc;
      const gr = ctx.createRadialGradient(lp[0], lp[1] + 2 * sc, 0, lp[0], lp[1] + 2 * sc, r);
      gr.addColorStop(0, 'rgba(255,212,110,' + (0.45 * life.lanternGlow).toFixed(3) + ')');
      gr.addColorStop(1, 'rgba(255,160,50,0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(lp[0], lp[1] + 2 * sc, r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ffe594';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.8 * sc;
      ctx.fillRect(lp[0] - 2.0 * sc, lp[1], 4.0 * sc, 5.2 * sc);
      ctx.strokeRect(lp[0] - 2.0 * sc, lp[1], 4.0 * sc, 5.2 * sc);
    }

    // 5. Живая тягловая лошадь в упряжи у телеги
    {
      const hp = pt(L.cart.x + 0.42, L.cart.y + 0.02, 0.4);
      const s = sc * 0.92;
      // Тень
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(hp[0], hp[1] + 1 * s, 9 * s, 4 * s, 0, 0, TAU);
      ctx.fill();
      // Ноги
      ctx.strokeStyle = '#4e2f19';
      ctx.lineWidth = 1.6 * s;
      [-4.2, -1.6, 2.2, 4.5].forEach((lx) => {
        ctx.beginPath();
        ctx.moveTo(hp[0] + lx * s, hp[1] - 6 * s);
        ctx.lineTo(hp[0] + lx * s, hp[1]);
        ctx.stroke();
      });
      // Корпус
      ctx.fillStyle = '#7c4c28';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.85 * s;
      ctx.beginPath();
      ctx.ellipse(hp[0], hp[1] - 8.5 * s, 7.6 * s, 4.2 * s, -0.06, 0, TAU);
      ctx.fill();
      ctx.stroke();
      // Хвост (машет)
      ctx.strokeStyle = '#2d1c10';
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath();
      ctx.moveTo(hp[0] - 7.0 * s, hp[1] - 9.0 * s);
      ctx.quadraticCurveTo(hp[0] - 10.2 * s, hp[1] - 6.0 * s, hp[0] - (8.8 - life.horseTail * 0.7) * s, hp[1] - 2.5 * s);
      ctx.stroke();
      // Шея и кивающая голова
      const nod = life.horseHead * s;
      ctx.fillStyle = '#7c4c28';
      ctx.beginPath();
      ctx.moveTo(hp[0] + 4.5 * s, hp[1] - 10.5 * s);
      ctx.lineTo(hp[0] + 8.5 * s, hp[1] - 15.8 * s + nod);
      ctx.lineTo(hp[0] + 11.8 * s, hp[1] - 13.0 * s + nod);
      ctx.lineTo(hp[0] + 7.2 * s, hp[1] - 7.4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 6. Кладовщик-носильщик с мешком
    {
      const wx = L.worker.x0 + (L.worker.x1 - L.worker.x0) * porter.u;
      const wy = L.worker.y0 + (L.worker.y1 - L.worker.y0) * porter.u;
      const wp = pt(wx, wy, 0.4);
      const s = sc * 0.92;
      const stp = porter.stride * 2.2 * s;
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(wp[0], wp[1] + 0.8 * s, 4.2 * s, 2.0 * s, 0, 0, TAU);
      ctx.fill();
      // Ноги
      ctx.strokeStyle = '#3a2b1d';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(wp[0] - 1.2 * s, wp[1] - 5.5 * s);
      ctx.lineTo(wp[0] - 1.6 * s + stp, wp[1]);
      ctx.moveTo(wp[0] + 1.2 * s, wp[1] - 5.5 * s);
      ctx.lineTo(wp[0] + 1.6 * s - stp, wp[1]);
      ctx.stroke();
      // Туника и фартук
      ctx.fillStyle = '#4e6b8a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.8 * s;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(wp[0] - 3.0 * s, wp[1] - 12.2 * s, 6.0 * s, 7.2 * s, 1.5 * s) : ctx.rect(wp[0] - 3.0 * s, wp[1] - 12.2 * s, 6.0 * s, 7.2 * s);
      ctx.fill();
      ctx.stroke();
      // Голова
      ctx.fillStyle = '#f0c49a';
      ctx.beginPath();
      ctx.arc(wp[0], wp[1] - 14.4 * s, 2.4 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
      // Мешок на плече при переноске
      if (porter.carrying) {
        ctx.fillStyle = '#e0c994';
        ctx.beginPath();
        ctx.ellipse(wp[0] + 2.4 * porter.dir * s, wp[1] - 12.6 * s, 3.8 * s, 2.7 * s, 0.25 * porter.dir, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  return {
    getStorehouseLayout: getStorehouseLayout,
    computeHoistState: computeHoistState,
    computePorterState: computePorterState,
    computeCourtyardLife: computeCourtyardLife,
    build: build,
    drawAnim: drawAnim
  };
});
