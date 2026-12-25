/*
 * Королевства — детализированный и анимированный «Лицей мудрости».
 * Античный мраморный храм с колоннадой, позолоченным фронтоном с совой,
 * действующим фонтаном с дугами струй и кругами на воде, вращающейся золотой армиллярной сферой,
 * спорящими философами со свитками, мерцающими жаровнями и покачивающимися кипарисами.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.LyceumArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#2a221a';

  function getLyceumLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));
    const baseH = 6.2 + t * 0.7;
    const colH = 24.5 + t * 2.8;
    const entabH = 5.0 + t * 0.5;
    const roofBase = baseH + colH + entabH;
    const roofH = 14.5 + t * 2.0;
    const peakZ = roofBase + roofH;

    // Главный храм (задняя и центральная часть)
    const temple = {
      x0: -0.94, x1: 0.72,
      y0: -0.96, y1: -0.04,
      baseH: baseH,
      colH: colH,
      entabH: entabH,
      roofBase: roofBase,
      roofH: roofH,
      peakZ: peakZ
    };
    temple.cx = (temple.x0 + temple.x1) * 0.5;
    temple.cy = (temple.y0 + temple.y1) * 0.5;

    // Мраморный фонтан в правой передней части двора
    const fountain = {
      x: 0.46,
      y: 0.58,
      baseZ: 0.5,
      basinZ: 4.8,
      spoutZ: 12.2 + t * 1.0
    };

    // Вращающаяся золотая армиллярная сфера на пьедестале слева спереди
    const sphere = {
      x: -0.66,
      y: 0.54,
      pedestalZ: 10.5,
      centerZ: 18.8 + t * 1.2,
      radius: 6.4 + t * 0.5
    };

    // Два спорящих философа у ступеней храма
    const scholars = [
      { x: -0.14, y: 0.48, robe: '#f4efe2', trim: '#c99a2e', dir: 1, hasScroll: true },
      { x: 0.14, y: 0.54, robe: t >= 2 ? '#5c3c8a' : '#4a6b94', trim: '#e0bc5c', dir: -1, hasScroll: false }
    ];

    // Две бронзовые жаровни мудрости по бокам лестницы
    const braziers = [
      { x: -0.44, y: 0.16, z: baseH + 5.8 },
      { x: 0.24, y: 0.16, z: baseH + 5.8 }
    ];

    // Кипарисы / оливы по углам участка
    const trees = [
      { x: -1.08, y: 0.16, h: 24 + t * 2, kind: 'cypress' },
      { x: 0.94, y: -0.20, h: 22 + t * 2, kind: 'cypress' },
      { x: 0.96, y: 0.52, h: 17 + t * 1.5, kind: 'olive' }
    ];

    const palettes = [
      {
        marble: '#e7e0d0', marbleSide: '#cfc6b3', marbleTop: '#f4efe3',
        roofMain: '#b8764a', roofDark: '#8b5330', roofTrim: '#d8a642',
        gold: '#d8a334', water: '#58b3c7', waterHi: '#b4f0fa', accent: '#3c6b94'
      },
      {
        marble: '#eee8da', marbleSide: '#d6cebc', marbleTop: '#f9f5eb',
        roofMain: '#527396', roofDark: '#38526e', roofTrim: '#e4b84a',
        gold: '#e6b742', water: '#4db8d4', waterHi: '#c4f6ff', accent: '#48609c'
      },
      {
        marble: '#f5f1e6', marbleSide: '#ded7c7', marbleTop: '#ffffff',
        roofMain: '#c89b32', roofDark: '#946e1c', roofTrim: '#fae088',
        gold: '#f5cb54', water: '#46c4e2', waterHi: '#d4fbff', accent: '#6b3fa0'
      }
    ];

    return {
      tier: t,
      pal: palettes[t],
      temple: temple,
      fountain: fountain,
      sphere: sphere,
      scholars: scholars,
      braziers: braziers,
      trees: trees
    };
  }

  // 1. Фонтан (струи + рябь) и вращение колец армиллярной сферы
  function computeFountainAndSphere(t) {
    const jets = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.35;
      const pulse = 0.85 + Math.sin(t * 5.6 + i * 1.4) * 0.15;
      jets.push({
        dx: Math.cos(a) * 6.8 * pulse,
        dy: Math.sin(a) * 3.4 * pulse,
        arcH: 7.5 + Math.sin(t * 6.2 + i) * 1.4,
        dropPhase: ((t * 1.8 + i * 0.25) % 1 + 1) % 1
      });
    }
    const ripples = [0, 1].map((i) => {
      const ph = (((t * 0.72 + i * 0.5) % 1) + 1) % 1;
      return {
        rx: 2.2 + ph * 8.2,
        ry: 1.1 + ph * 4.1,
        alpha: (1 - ph) * 0.65
      };
    });
    return {
      jets: jets,
      ripples: ripples,
      sphereOuter: t * 0.95,
      sphereInner: -t * 1.45,
      orbPulse: 0.55 + Math.sin(t * 4.2) * 0.25
    };
  }

  // 2. Философы, колыхание деревьев и пламя жаровен
  function computeScholarsAndFoliage(t) {
    const scholars = [0, 1].map((i) => {
      const ph = t * 2.2 + i * 2.4;
      return {
        gesture: Math.sin(ph) * 0.55,
        headNod: Math.sin(ph * 1.4) * 0.55,
        scrollWave: Math.sin(t * 3.6 + i) * 0.9
      };
    });
    const treeSway = Math.sin(t * 1.65) * 2.1;
    const flames = [0, 1].map((i) => ({
      h: 5.5 + Math.sin(t * 11.4 + i * 2.7) * 1.6,
      lean: Math.sin(t * 7.8 + i * 1.9) * 1.4,
      glow: 0.42 + Math.sin(t * 8.5 + i) * 0.12
    }));
    return {
      scholars: scholars,
      treeSway: treeSway,
      flames: flames
    };
  }

  /* ======================== примитивы ======================== */
  function poly(ctx, pts, fill, stroke, lw) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.05; ctx.lineJoin = 'round'; ctx.stroke(); }
  }

  function seg(ctx, a, b, col, lw) {
    ctx.strokeStyle = col || INK;
    ctx.lineWidth = lw || 1.05;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  }

  function drawIsoBox(ctx, P, x0, x1, y0, y1, z0, z1, colTop, colRight, colLeft, lw) {
    const w = lw || 1.05;
    if (colLeft) poly(ctx, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], colLeft, INK, w);
    if (colRight) poly(ctx, [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], colRight, INK, w);
    if (colTop) poly(ctx, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], colTop, INK, w);
  }

  /* ======================== статические слои ======================== */
  function drawCourtyard(ctx, P, L) {
    const pal = L.pal;
    // Мраморная мостовая двора с газонной окантовкой
    poly(ctx, [
      P(-1.24, -1.06, 0), P(1.06, -1.06, 0), P(1.14, 0.94, 0), P(-1.14, 0.98, 0)
    ], '#98aa6b', 'rgba(48, 60, 32, 0.4)', 1.0);
    // Внутренний вымощенный мрамором дворик
    poly(ctx, [
      P(-1.04, -0.98, 0.3), P(0.86, -0.98, 0.3), P(0.92, 0.86, 0.3), P(-0.98, 0.88, 0.3)
    ], '#d9d0be', 'rgba(84, 72, 54, 0.45)', 0.95);
    // Декоративная полоса мозаики к фонтану и ступеням
    poly(ctx, [
      P(-0.34, 0.08, 0.45), P(0.18, 0.08, 0.45), P(0.18, 0.84, 0.45), P(-0.34, 0.84, 0.45)
    ], '#e8e1d2', 'rgba(130, 110, 80, 0.45)', 0.8);
    // Клумбы с зеленью и цветами
    [[-0.90, 0.72], [0.76, 0.74]].forEach((fb) => {
      const c = P(fb[0], fb[1], 1.2);
      ctx.fillStyle = '#4e7e3c'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.ellipse(c[0], c[1], 7.5, 4.0, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.gold;
      ctx.beginPath(); ctx.arc(c[0] - 2.5, c[1] - 0.8, 1.2, 0, TAU); ctx.arc(c[0] + 2.2, c[1] + 0.5, 1.2, 0, TAU); ctx.fill();
    });
  }

  function drawTemple(ctx, P, L) {
    const tp = L.temple;
    const pal = L.pal;

    // 1. Двухступенчатый мраморный стилобат
    drawIsoBox(ctx, P, tp.x0 - 0.14, tp.x1 + 0.14, tp.y0 - 0.10, tp.y1 + 0.16, 0, tp.baseH * 0.52, pal.marbleTop, pal.marbleSide, pal.marble, 1.05);
    drawIsoBox(ctx, P, tp.x0 - 0.06, tp.x1 + 0.06, tp.y0 - 0.04, tp.y1 + 0.08, tp.baseH * 0.52, tp.baseH, pal.marbleTop, pal.marbleSide, pal.marble, 1.05);
    // Парадная лестница (+y)
    for (let s = 0; s < 3; s++) {
      const stY = tp.y1 + 0.14 + s * 0.07;
      const stZ = tp.baseH * (1 - s * 0.30);
      drawIsoBox(ctx, P, tp.cx - 0.24, tp.cx + 0.24, stY - 0.05, stY + 0.04, 0, stZ, pal.marbleTop, pal.marbleSide, pal.marble, 0.85);
    }

    // 2. Внутренняя целла храма (в глубине за колоннадой)
    const cx0 = tp.x0 + 0.18, cx1 = tp.x1 - 0.18, cy0 = tp.y0 + 0.14, cy1 = tp.y1 - 0.18;
    drawIsoBox(ctx, P, cx0, cx1, cy0, cy1, tp.baseH, tp.baseH + tp.colH, pal.marbleTop, '#c9bfa9', '#e3dac6', 1.1);
    // Бронзовые врата храма мудрости
    poly(ctx, [
      P(tp.cx - 0.15, cy1 + 0.01, tp.baseH + 0.3), P(tp.cx + 0.15, cy1 + 0.01, tp.baseH + 0.3),
      P(tp.cx + 0.15, cy1 + 0.01, tp.baseH + 14.5), P(tp.cx - 0.15, cy1 + 0.01, tp.baseH + 14.5)
    ], '#5c4128', INK, 1.05);
    seg(ctx, P(tp.cx, cy1 + 0.015, tp.baseH + 0.4), P(tp.cx, cy1 + 0.015, tp.baseH + 14.4), pal.gold, 1.1);
    // Светящиеся арочные окна библиотеки на боковой (+x) стене целлы
    for (let w = 0; w < 2; w++) {
      const wy = cy0 + 0.18 + w * 0.26;
      poly(ctx, [
        P(cx1 + 0.01, wy - 0.06, tp.baseH + 7.5), P(cx1 + 0.01, wy + 0.06, tp.baseH + 7.5),
        P(cx1 + 0.01, wy + 0.06, tp.baseH + 15.5), P(cx1 + 0.01, wy - 0.06, tp.baseH + 15.5)
      ], '#f7d87c', INK, 0.85);
    }

    // 3. Каннелированные мраморные колонны (передний и боковой портики)
    function drawColumn(gx, gy) {
      const bot = P(gx, gy, tp.baseH);
      const top = P(gx, gy, tp.baseH + tp.colH);
      // База колонны
      ctx.fillStyle = pal.marbleSide; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.ellipse(bot[0], bot[1], 3.4, 1.9, 0, 0, TAU); ctx.fill(); ctx.stroke();
      // Ствол
      ctx.fillStyle = pal.marbleTop;
      ctx.fillRect(top[0] - 2.3, top[1], 4.6, bot[1] - top[1]);
      seg(ctx, [top[0] - 2.3, top[1]], [bot[0] - 2.3, bot[1]], INK, 0.85);
      seg(ctx, [top[0] + 2.3, top[1]], [bot[0] + 2.3, bot[1]], INK, 0.85);
      seg(ctx, [top[0] + 0.6, top[1] + 1], [bot[0] + 0.6, bot[1] - 1], 'rgba(130,115,90,0.4)', 0.8);
      // Капитель (ионические завитки / золото на тире 2)
      ctx.fillStyle = L.tier >= 2 ? pal.gold : pal.marble;
      ctx.fillRect(top[0] - 3.4, top[1] - 1.6, 6.8, 2.8);
      ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
      ctx.strokeRect(top[0] - 3.4, top[1] - 1.6, 6.8, 2.8);
    }
    // Боковые колонны (+x, от дальних к ближним)
    for (let i = 0; i < 4; i++) {
      const gy = tp.y0 + 0.04 + (tp.y1 - tp.y0 - 0.08) * (i / 3);
      drawColumn(tp.x1 - 0.04, gy);
    }
    // Фронтальные колонны (+y, 5 штук)
    for (let i = 0; i < 5; i++) {
      const gx = tp.x0 + 0.04 + (tp.x1 - tp.x0 - 0.08) * (i / 4);
      drawColumn(gx, tp.y1 - 0.02);
    }

    // 4. Антаблемент и фриз
    drawIsoBox(ctx, P, tp.x0 - 0.04, tp.x1 + 0.04, tp.y0 - 0.04, tp.y1 + 0.04, tp.baseH + tp.colH, tp.roofBase, pal.marbleTop, pal.marbleSide, pal.marble, 1.1);
    // Золотой орнамент фриза на +y
    seg(ctx, P(tp.x0, tp.y1 + 0.045, tp.baseH + tp.colH + tp.entabH * 0.5), P(tp.x1, tp.y1 + 0.045, tp.baseH + tp.colH + tp.entabH * 0.5), pal.roofTrim, 1.8);

    // 5. Двускатная крыша с античным треугольным фронтоном
    const ov = 0.07;
    // Задний скат
    poly(ctx, [
      P(tp.x0 - ov, tp.y0 - ov, tp.roofBase - 0.5), P(tp.x1 + ov, tp.y0 - ov, tp.roofBase - 0.5),
      P(tp.x1 + ov, tp.cy, tp.peakZ), P(tp.x0 - ov, tp.cy, tp.peakZ)
    ], pal.roofDark, INK, 1.15);
    // Передний скат (+y)
    poly(ctx, [
      P(tp.x0 - ov, tp.cy, tp.peakZ), P(tp.x1 + ov, tp.cy, tp.peakZ),
      P(tp.x1 + ov, tp.y1 + ov, tp.roofBase - 0.6), P(tp.x0 - ov, tp.y1 + ov, tp.roofBase - 0.6)
    ], pal.roofMain, INK, 1.25);
    // Ребра черепицы на скате
    for (let r = 1; r <= 5; r++) {
      const f = r / 6;
      const rx = tp.x0 - ov + (tp.x1 - tp.x0 + ov * 2) * f;
      seg(ctx, P(rx, tp.cy, tp.peakZ), P(rx, tp.y1 + ov, tp.roofBase - 0.6), 'rgba(42,24,12,0.32)', 0.9);
    }
    // Античный треугольный фронтон на +x стороне
    poly(ctx, [
      P(tp.x1 + 0.03, tp.y0 - 0.02, tp.roofBase), P(tp.x1 + 0.03, tp.y1 + 0.02, tp.roofBase),
      P(tp.x1 + 0.03, tp.cy, tp.peakZ - 0.6)
    ], pal.marbleSide, INK, 1.1);
    // Внутренний тимпан фронтона и золотой символ совы/солнца
    poly(ctx, [
      P(tp.x1 + 0.04, tp.y0 + 0.12, tp.roofBase + 1.4), P(tp.x1 + 0.04, tp.y1 - 0.12, tp.roofBase + 1.4),
      P(tp.x1 + 0.04, tp.cy, tp.peakZ - 2.6)
    ], pal.accent, pal.roofTrim, 0.85);
    const em = P(tp.x1 + 0.045, tp.cy, tp.roofBase + (tp.roofH * 0.42));
    ctx.fillStyle = pal.gold;
    ctx.beginPath(); ctx.arc(em[0], em[1], 2.8, 0, TAU); ctx.fill();
    // Коньковая балка и акротерии на вершине
    seg(ctx, P(tp.x0 - ov, tp.cy, tp.peakZ + 0.4), P(tp.x1 + ov, tp.cy, tp.peakZ + 0.4), pal.roofTrim, 2.2);
    const apex = P(tp.x1 + 0.04, tp.cy, tp.peakZ + 2.4);
    ctx.fillStyle = pal.gold; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(apex[0], apex[1], 2.6, 0, TAU); ctx.fill(); ctx.stroke();

    // 6. Статичные стойки двух бронзовых жаровен у ступеней
    for (let i = 0; i < L.braziers.length; i++) {
      const br = L.braziers[i];
      const b0 = P(br.x, br.y, tp.baseH * 0.5);
      const b1 = P(br.x, br.y, br.z);
      seg(ctx, b0, b1, '#584432', 2.4);
      ctx.fillStyle = '#6c5234'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.ellipse(b1[0], b1[1], 4.2, 2.2, 0, 0, TAU); ctx.fill(); ctx.stroke();
    }
  }

  function drawCourtyardFixtures(ctx, P, L) {
    const pal = L.pal;
    // 1. Пьедестал армиллярной сферы слева
    const sp = L.sphere;
    drawIsoBox(ctx, P, sp.x - 0.16, sp.x + 0.16, sp.y - 0.16, sp.y + 0.16, 0, 3.0, pal.marbleTop, pal.marbleSide, pal.marble, 1.0);
    drawIsoBox(ctx, P, sp.x - 0.11, sp.x + 0.11, sp.y - 0.11, sp.y + 0.11, 3.0, sp.pedestalZ, pal.marbleTop, pal.marbleSide, pal.marble, 1.0);
    // Опора сферы
    seg(ctx, P(sp.x, sp.y, sp.pedestalZ), P(sp.x, sp.y, sp.centerZ - sp.radius * 0.75), pal.gold, 2.0);

    // 2. Мраморная чаша фонтана справа
    const fn = L.fountain;
    const fc = P(fn.x, fn.y, fn.baseZ);
    const ft = P(fn.x, fn.y, fn.basinZ);
    // Основание и стенка чаши
    ctx.fillStyle = pal.marbleSide; ctx.strokeStyle = INK; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.ellipse(fc[0], fc[1], 14.5, 7.6, 0, 0, TAU); ctx.fill(); ctx.stroke();
    poly(ctx, [
      [fc[0] - 14.5, fc[1]], [fc[0] - 14.5, ft[1]], [fc[0] + 14.5, ft[1]], [fc[0] + 14.5, fc[1]]
    ], pal.marble, null);
    seg(ctx, [fc[0] - 14.5, fc[1]], [fc[0] - 14.5, ft[1]], INK, 1.0);
    seg(ctx, [fc[0] + 14.5, fc[1]], [fc[0] + 14.5, ft[1]], INK, 1.0);
    // Верхний обод чаши и водная гладь
    ctx.fillStyle = pal.marbleTop; ctx.strokeStyle = INK; ctx.lineWidth = 1.05;
    ctx.beginPath(); ctx.ellipse(ft[0], ft[1], 14.8, 7.8, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = pal.water; ctx.strokeStyle = '#2f6d80'; ctx.lineWidth = 0.85;
    ctx.beginPath(); ctx.ellipse(ft[0], ft[1] + 0.4, 11.8, 5.8, 0, 0, TAU); ctx.fill(); ctx.stroke();
    // Центральная мраморная тумба фонтана
    const spTop = P(fn.x, fn.y, fn.spoutZ);
    seg(ctx, [ft[0], ft[1] + 0.5], spTop, pal.marble, 4.2);
    seg(ctx, [ft[0] - 2.1, ft[1] + 0.5], [spTop[0] - 2.1, spTop[1]], INK, 0.8);
    seg(ctx, [ft[0] + 2.1, ft[1] + 0.5], [spTop[0] + 2.1, spTop[1]], INK, 0.8);
    ctx.fillStyle = pal.gold; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.ellipse(spTop[0], spTop[1], 3.8, 2.0, 0, 0, TAU); ctx.fill(); ctx.stroke();
  }

  /* ======================== живые анимированные слои ======================== */
  function drawSphereAnim(ctx, P, L, bx, by, sc, fs) {
    const sp = L.sphere;
    const pal = L.pal;
    const c = P(bx + sp.x * sc, by + sp.y * sc, sp.centerZ * sc);
    const r = sp.radius * sc;

    ctx.save();
    ctx.translate(c[0], c[1]);
    // Мягкое сияние небесного ядра
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.45);
    gr.addColorStop(0, 'rgba(255, 224, 115, ' + (fs.orbPulse * 0.55).toFixed(3) + ')');
    gr.addColorStop(1, 'rgba(255, 200, 70, 0)');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.45, 0, TAU); ctx.fill();

    // Внешнее меридианное кольцо (статичный наклон)
    ctx.strokeStyle = pal.gold; ctx.lineWidth = Math.max(1.0, 1.5 * sc);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();

    // Вращающееся кольцо 1 (эклиптика)
    const rx1 = Math.max(1.2 * sc, Math.abs(Math.cos(fs.sphereOuter)) * r);
    ctx.save();
    ctx.rotate(0.42);
    ctx.strokeStyle = '#f8df86'; ctx.lineWidth = Math.max(0.9, 1.35 * sc);
    ctx.beginPath(); ctx.ellipse(0, 0, rx1, r * 0.94, 0, 0, TAU); ctx.stroke();
    ctx.restore();

    // Вращающееся кольцо 2 (экваториальное)
    const ry2 = Math.max(1.0 * sc, Math.abs(Math.sin(fs.sphereInner)) * r * 0.85);
    ctx.save();
    ctx.rotate(-0.35);
    ctx.strokeStyle = '#d49a2a'; ctx.lineWidth = Math.max(0.85, 1.2 * sc);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.88, ry2, 0, 0, TAU); ctx.stroke();
    ctx.restore();

    // Центральная сфера знаний
    ctx.fillStyle = '#4e9be6'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(0.6, 0.8 * sc);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff5bd';
    ctx.beginPath(); ctx.arc(-r * 0.11, -r * 0.11, r * 0.12, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawFountainAnim(ctx, P, L, bx, by, sc, fs) {
    const fn = L.fountain;
    const pal = L.pal;
    const waterC = P(bx + fn.x * sc, by + fn.y * sc, fn.basinZ * sc);
    const spout = P(bx + fn.x * sc, by + fn.y * sc, fn.spoutZ * sc);

    // Расходящиеся круги на воде
    for (let i = 0; i < fs.ripples.length; i++) {
      const rp = fs.ripples[i];
      ctx.strokeStyle = 'rgba(225, 250, 255, ' + rp.alpha.toFixed(3) + ')';
      ctx.lineWidth = Math.max(0.7, 1.0 * sc);
      ctx.beginPath();
      ctx.ellipse(waterC[0], waterC[1] + 0.4 * sc, rp.rx * sc, rp.ry * sc, 0, 0, TAU);
      ctx.stroke();
    }

    // 4 дуги струй из чаши фонтана
    for (let i = 0; i < fs.jets.length; i++) {
      const jt = fs.jets[i];
      const ex = waterC[0] + jt.dx * sc;
      const ey = waterC[1] + jt.dy * sc;
      const mx = (spout[0] + ex) * 0.5;
      const my = Math.min(spout[1], ey) - jt.arcH * sc;

      ctx.strokeStyle = 'rgba(186, 242, 255, 0.88)';
      ctx.lineWidth = Math.max(1.0, 1.55 * sc);
      ctx.beginPath();
      ctx.moveTo(spout[0], spout[1]);
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.stroke();

      // Капля-искра, скользящая вдоль дуги
      const u = jt.dropPhase;
      const omt = 1 - u;
      const dx = omt * omt * spout[0] + 2 * omt * u * mx + u * u * ex;
      const dy = omt * omt * spout[1] + 2 * omt * u * my + u * u * ey;
      ctx.fillStyle = pal.waterHi;
      ctx.beginPath(); ctx.arc(dx, dy, 1.35 * sc, 0, TAU); ctx.fill();
    }
    // Водяная корона на вершине
    ctx.fillStyle = pal.waterHi;
    ctx.beginPath(); ctx.arc(spout[0], spout[1] - 1.5 * sc, 2.2 * sc, 0, TAU); ctx.fill();
  }

  function drawScholarsAndNatureAnim(ctx, P, L, bx, by, sc, sf, env) {
    const nightBoost = (env && env.night) ? 0.28 : 0;

    // 1. Пламя двух жаровен мудрости
    for (let i = 0; i < L.braziers.length; i++) {
      const br = L.braziers[i];
      const fl = sf.flames[i];
      const p = P(bx + br.x * sc, by + br.y * sc, (br.z + 0.6) * sc);
      const gr = ctx.createRadialGradient(p[0], p[1] - 2 * sc, 0, p[0], p[1] - 2 * sc, 12.5 * sc);
      gr.addColorStop(0, 'rgba(255, 195, 70, ' + Math.min(0.88, fl.glow + nightBoost).toFixed(3) + ')');
      gr.addColorStop(1, 'rgba(255, 110, 20, 0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p[0], p[1] - 2 * sc, 12.5 * sc, 0, TAU); ctx.fill();

      ctx.fillStyle = '#ff8c28';
      ctx.beginPath();
      ctx.moveTo(p[0] - 2.6 * sc, p[1]);
      ctx.quadraticCurveTo(p[0] + fl.lean * sc, p[1] - fl.h * 1.5 * sc, p[0] + 2.6 * sc, p[1]);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff098';
      ctx.beginPath();
      ctx.moveTo(p[0] - 1.3 * sc, p[1]);
      ctx.quadraticCurveTo(p[0] + fl.lean * 0.6 * sc, p[1] - fl.h * 0.9 * sc, p[0] + 1.3 * sc, p[1]);
      ctx.closePath(); ctx.fill();
    }

    // 2. Покачивающиеся античные кипарисы и олива
    for (let i = 0; i < L.trees.length; i++) {
      const tr = L.trees[i];
      const base = P(bx + tr.x * sc, by + tr.y * sc, 0);
      const sw = sf.treeSway * (i % 2 === 0 ? 1 : -0.85) * sc;
      const h = tr.h * sc;
      ctx.save();
      ctx.translate(base[0], base[1]);
      // Тень и ствол
      ctx.fillStyle = 'rgba(24,32,14,0.22)';
      ctx.beginPath(); ctx.ellipse(0, 0.8 * sc, 4.6 * sc, 2.2 * sc, 0, 0, TAU); ctx.fill();
      seg(ctx, [0, 0], [sw * 0.2, -h * 0.35], '#5c4028', Math.max(1.4, 2.2 * sc));
      if (tr.kind === 'cypress') {
        ctx.fillStyle = '#365f32'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(0.7, 0.95 * sc);
        ctx.beginPath();
        ctx.moveTo(-4.4 * sc, -h * 0.25);
        ctx.quadraticCurveTo(-5.0 * sc + sw * 0.4, -h * 0.72, sw, -h);
        ctx.quadraticCurveTo(5.0 * sc + sw * 0.4, -h * 0.72, 4.4 * sc, -h * 0.25);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#4c7c42';
        ctx.beginPath();
        ctx.ellipse(-1.2 * sc + sw * 0.35, -h * 0.58, 1.8 * sc, h * 0.24, 0, 0, TAU); ctx.fill();
      } else {
        ctx.fillStyle = '#6b8c4e'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(0.7, 0.95 * sc);
        ctx.beginPath(); ctx.arc(sw * 0.55, -h * 0.72, 6.4 * sc, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#85a664';
        ctx.beginPath(); ctx.arc(-2.0 * sc + sw * 0.55, -h * 0.82, 3.6 * sc, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }

    // 3. Два спорящих философа в тогах со свитком
    for (let i = 0; i < L.scholars.length; i++) {
      const scDef = L.scholars[i];
      const st = sf.scholars[i];
      const pos = P(bx + scDef.x * sc, by + scDef.y * sc, 0.4 * sc);
      ctx.save();
      ctx.translate(pos[0], pos[1]);
      ctx.scale(sc * scDef.dir, sc);
      ctx.fillStyle = 'rgba(24,18,12,0.22)';
      ctx.beginPath(); ctx.ellipse(0, 0.6, 3.8, 1.8, 0, 0, TAU); ctx.fill();
      // Тога
      poly(ctx, [[-2.9, 0.3], [2.9, 0.3], [2.2, -10.5], [-2.2, -10.5]], scDef.robe, INK, 0.85);
      // Золотая перевязь тоги
      seg(ctx, [-2.0, -9.8], [2.4, -2.5], scDef.trim, 1.3);
      // Голова
      ctx.fillStyle = '#ecc49c'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(0, -12.4 + st.headNod, 2.2, 0, TAU); ctx.fill(); ctx.stroke();
      // Венок / волосы
      ctx.strokeStyle = i === 0 ? '#d8d2c6' : '#584030'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(0, -13.0 + st.headNod, 2.0, Math.PI, TAU); ctx.stroke();
      // Жестикулирующая рука
      ctx.save();
      ctx.translate(1.8, -8.8);
      ctx.rotate(-0.4 + st.gesture);
      seg(ctx, [0, 0], [4.2, -1.6], scDef.robe, 1.8);
      if (scDef.hasScroll) {
        ctx.fillStyle = '#fbf0d0'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65;
        ctx.fillRect(3.4, -4.4 + st.scrollWave * 0.4, 3.2, 4.4);
        ctx.strokeRect(3.4, -4.4 + st.scrollWave * 0.4, 3.2, 4.4);
      }
      ctx.restore();
      ctx.restore();
    }
  }

  function build(tier, mat, helpers) {
    const P = helpers.P;
    const custom = helpers.custom;
    const L = getLyceumLayout(tier);
    const prims = [
      custom(-1.2, -1.2, 0, function (ctx) { drawCourtyard(ctx, P, L); }),
      custom(-0.2, -0.5, 8, function (ctx) { drawTemple(ctx, P, L); }),
      custom(0.3, 0.6, 16, function (ctx) { drawCourtyardFixtures(ctx, P, L); })
    ];
    return { prims: prims, flags: [], smoke: [], lyceums: [L], actors: [] };
  }

  function drawAnim(ctx, L, bx, by, sc, t, P, env) {
    const phase = (bx || by) ? (((bx * 1.43 + by * 2.11) % 10) + 10) % 10 : 0;
    const tp = t + phase;
    const fs = computeFountainAndSphere(tp);
    const sf = computeScholarsAndFoliage(tp + 0.3);
    drawScholarsAndNatureAnim(ctx, P, L, bx, by, sc, sf, env);
    drawSphereAnim(ctx, P, L, bx, by, sc, fs);
    drawFountainAnim(ctx, P, L, bx, by, sc, fs);
  }

  return {
    getLyceumLayout: getLyceumLayout,
    computeFountainAndSphere: computeFountainAndSphere,
    computeScholarsAndFoliage: computeScholarsAndFoliage,
    build: build,
    drawAnim: drawAnim
  };
});
