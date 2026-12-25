/*
 * Королевства — живая природа города: сочный живописный луг,
 * крупные многослойные деревья в масштабе зданий с плавным качанием на ветру,
 * падающие лепестки/листья, колышущиеся травинки и блики на реке.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.NatureArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#231c12';

  // Характеристики пород деревьев (в пикселях, соизмеримо с новыми зданиями 115–165 px)
  const TREE_SPECS = {
    oak: { baseW: 168, baseH: 168, nominalH: 136, swayAmp: 3.8, crownPivotY: 108 },
    pine: { baseW: 146, baseH: 186, nominalH: 158, swayAmp: 3.1, crownPivotY: 132 },
    birch: { baseW: 154, baseH: 174, nominalH: 142, swayAmp: 4.5, crownPivotY: 114 },
    blossom: { baseW: 160, baseH: 164, nominalH: 130, swayAmp: 4.1, crownPivotY: 104 }
  };

  function hashStr(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h;
  }

  function makeRnd(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Пространственная волна ветра по карте (деревья качаются волной, а не синхронно)
  function computeWindSway(gx, gy, t, kind) {
    const spec = TREE_SPECS[kind] || TREE_SPECS.oak;
    const phase = gx * 0.27 + gy * 0.19;
    const gust = 0.68 + 0.32 * Math.sin(t * 0.55 + phase * 0.35);
    const wave = Math.sin(t * 1.45 + phase) + 0.38 * Math.sin(t * 2.65 + phase * 1.7);
    const swayX = wave * spec.swayAmp * gust;
    const swayAngle = swayX * 0.0085;
    const topShift = swayX * 0.55 + Math.sin(t * 3.1 + phase * 2.1) * 1.15;
    const rustle = Math.sin(t * 4.2 + phase * 1.3) * 0.9;
    return {
      swayX: swayX,
      swayAngle: swayAngle,
      topShift: topShift,
      rustle: rustle
    };
  }

  // Анимация падающего листа / лепестка в кроне дерева
  function computeDriftingLeaf(seed, t) {
    const cyc = ((t * 0.22 + (seed % 97) * 0.013) % 1 + 1) % 1;
    const dx = -12 + cyc * 34 + Math.sin(cyc * TAU * 1.5 + seed) * 9;
    const dy = -92 + cyc * 88 + Math.cos(cyc * TAU + seed) * 4;
    const rot = cyc * TAU * 2.2 + seed;
    const alpha = Math.sin(cyc * Math.PI) * 0.85;
    return { dx: dx, dy: dy, rot: rot, alpha: alpha, size: 2.6 + (seed % 3) * 0.6 };
  }

  // Анимация солнечных бликов на воде реки
  function computeWaterShimmer(idx, t) {
    const phase = t * 1.85 + idx * 1.37;
    return {
      offset: Math.sin(phase) * 7.5,
      alpha: 0.14 + Math.pow((Math.sin(phase * 1.2 + idx) + 1) * 0.5, 2) * 0.32,
      len: 10 + (idx % 4) * 4
    };
  }

  // Плавное колыхание пучков травы и прибрежного камыша
  function computeGrassSway(gx, gy, t) {
    const ph = gx * 0.42 + gy * 0.31;
    return Math.sin(t * 2.2 + ph) * 2.6 + Math.sin(t * 3.8 + ph * 1.5) * 0.9;
  }

  // Бесшовная богатая живописная текстура луговой травы (для внутри города и диких лугов)
  function createGrassTile(kind) {
    const S = 256;
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const g = c.getContext('2d');
    const r = makeRnd(hashStr('meadow_v2_' + kind));
    const isLawn = kind === 'lawn';
    const base = isLawn ? '#6ea149' : '#5f913d';
    g.fillStyle = base;
    g.fillRect(0, 0, S, S);

    const wrap = (x, y, fn) => {
      for (const dx of [0, -S, S]) {
        for (const dy of [0, -S, S]) fn(x + dx, y + dy);
      }
    };

    // 1. Крупные мягкие солнечные и теневые переливы луга (убирает плоскую зелёнку)
    const patchCols = isLawn
      ? ['rgba(148,194,88,0.34)', 'rgba(84,132,52,0.30)', 'rgba(174,205,96,0.22)', 'rgba(66,114,44,0.24)']
      : ['rgba(128,176,74,0.32)', 'rgba(62,108,42,0.34)', 'rgba(154,182,82,0.22)', 'rgba(48,92,36,0.28)'];
    for (let i = 0; i < 34; i++) {
      const x = r() * S, y = r() * S;
      const rx = 24 + r() * 44, ry = rx * (0.52 + r() * 0.25);
      const col = patchCols[Math.floor(r() * patchCols.length)];
      wrap(x, y, (xx, yy) => {
        const gr = g.createRadialGradient(xx, yy, 0, xx, yy, rx);
        gr.addColorStop(0, col);
        gr.addColorStop(1, 'rgba(90,140,55,0)');
        g.save();
        g.translate(xx, yy);
        g.scale(1, ry / rx);
        g.fillStyle = gr;
        g.beginPath();
        g.arc(0, 0, rx, 0, TAU);
        g.fill();
        g.restore();
      });
    }

    // 2. Тонкие живописные пучки травы (изогнутые травинки с тенью и солнечным кончиком)
    const tuftCount = isLawn ? 145 : 195;
    for (let i = 0; i < tuftCount; i++) {
      const x = r() * S, y = r() * S;
      const blades = 3 + Math.floor(r() * 3);
      const scale = isLawn ? (0.85 + r() * 0.45) : (1.0 + r() * 0.65);
      const darkCol = isLawn ? 'rgba(54,96,34,0.52)' : 'rgba(40,80,26,0.58)';
      const midCol = isLawn ? 'rgba(102,154,58,0.62)' : 'rgba(84,136,48,0.66)';
      const hiCol = isLawn ? 'rgba(176,214,104,0.58)' : 'rgba(152,196,86,0.52)';
      const lean = (r() - 0.4) * 3.0;
      wrap(x, y, (xx, yy) => {
        // Небольшая тень у корней пучка
        g.fillStyle = 'rgba(38,72,22,0.16)';
        g.beginPath();
        g.ellipse(xx, yy + 0.5, 4.2 * scale, 1.8 * scale, 0, 0, TAU);
        g.fill();
        for (let b = 0; b < blades; b++) {
          const spread = (b - (blades - 1) * 0.5) * 2.2 * scale;
          const bh = (4.2 + ((b * 17 + i) % 4) * 1.1) * scale;
          g.strokeStyle = b === 0 ? darkCol : b === blades - 1 ? hiCol : midCol;
          g.lineWidth = 1.05;
          g.beginPath();
          g.moveTo(xx + spread * 0.35, yy);
          g.quadraticCurveTo(xx + spread * 0.75 + lean * 0.4, yy - bh * 0.55, xx + spread + lean, yy - bh);
          g.stroke();
        }
      });
    }

    // 3. Куртинки клевера и мелких полевых цветов (ромашки, лютики, колокольчики)
    const flowerGroups = isLawn ? 12 : 20;
    const flCols = ['#faf7ec', '#fae064', '#f2a4b6', '#c2a6f5'];
    for (let i = 0; i < flowerGroups; i++) {
      const gx = r() * S, gy = r() * S;
      const col = flCols[Math.floor(r() * flCols.length)];
      const n = 2 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++) {
        const fx = gx + (r() - 0.5) * 14, fy = gy + (r() - 0.5) * 8;
        wrap(fx, fy, (xx, yy) => {
          g.fillStyle = 'rgba(48,88,28,0.45)';
          g.beginPath();
          g.ellipse(xx, yy + 1.2, 2.2, 1.1, 0, 0, TAU);
          g.fill();
          g.fillStyle = col;
          g.beginPath();
          g.arc(xx, yy, 1.45, 0, TAU);
          g.fill();
          if (col === '#faf7ec') {
            g.fillStyle = '#e5b930';
            g.beginPath();
            g.arc(xx, yy, 0.55, 0, TAU);
            g.fill();
          }
        });
      }
    }

    return g.createPattern(c, 'repeat');
  }

  // Вспомогательная рисовалка живописного облака листвы
  function drawLeafCluster(ctx, cx, cy, rx, ry, colDark, colMid, colLit, seed) {
    const r = makeRnd(seed);
    // Нижний тёмный объём
    ctx.fillStyle = colDark;
    ctx.beginPath();
    ctx.ellipse(cx + 2.5, cy + 4.5, rx * 1.02, ry * 0.94, 0, 0, TAU);
    ctx.fill();

    // Органический силуэт из перекрывающихся долей листвы
    const lobes = 7;
    ctx.fillStyle = colMid;
    ctx.beginPath();
    for (let i = 0; i < lobes; i++) {
      const a = (i / lobes) * TAU;
      const lx = cx + Math.cos(a) * rx * (0.48 + r() * 0.16);
      const ly = cy + Math.sin(a) * ry * (0.44 + r() * 0.16);
      const lr = (rx * 0.50 + ry * 0.42) * 0.5 * (0.82 + r() * 0.25);
      ctx.moveTo(lx + lr, ly);
      ctx.arc(lx, ly, lr, 0, TAU);
    }
    ctx.fill();

    // Тёплый солнечный блик в верхней-левой части кроны
    ctx.fillStyle = colLit;
    for (let i = 0; i < 4; i++) {
      const lx = cx - rx * 0.28 + (r() - 0.35) * rx * 0.65;
      const ly = cy - ry * 0.28 + (r() - 0.35) * ry * 0.48;
      ctx.beginPath();
      ctx.ellipse(lx, ly, rx * (0.28 + r() * 0.14), ry * (0.24 + r() * 0.12), -0.25, 0, TAU);
      ctx.fill();
    }

    // Нежный живописный контур и фактурные мазки листьев
    ctx.strokeStyle = 'rgba(26,38,16,0.52)';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.98, ry * 0.90, 0, 0, TAU);
    ctx.stroke();

    // Тонкие штрихи отдельных листиков по краю
    ctx.fillStyle = colLit;
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * 0.9 + (i / 9) * Math.PI * 1.25;
      const lx = cx + Math.cos(a) * rx * 0.72;
      const ly = cy + Math.sin(a) * ry * 0.68;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 3.8, 2.2, a, 0, TAU);
      ctx.fill();
    }
  }

  // Кэш многослойных спрайтов деревьев (ствол отдельно, крона и верхушка отдельно для плавного качания)
  const treeCache = new Map();

  function buildTreeLayers(kind, variant) {
    const key = kind + ':' + variant;
    if (treeCache.has(key)) return treeCache.get(key);

    const spec = TREE_SPECS[kind] || TREE_SPECS.oak;
    const W = spec.baseW, H = spec.baseH;
    const ox = W * 0.5, oy = H - 22;
    const pivotY = spec.crownPivotY;

    const baseC = document.createElement('canvas'); baseC.width = W; baseC.height = H;
    const canC = document.createElement('canvas'); canC.width = W; canC.height = H;
    const topC = document.createElement('canvas'); topC.width = W; topC.height = H;
    const bctx = baseC.getContext('2d');
    const cctx = canC.getContext('2d');
    const tctx = topC.getContext('2d');
    const seed = hashStr('tree_v2_' + kind + '_' + variant);
    const r = makeRnd(seed);

    // 1. Земляная мягкая тень и травинки у корней (на базовом слое)
    const shRx = kind === 'pine' ? 38 : 48;
    const shRy = kind === 'pine' ? 17 : 22;
    const shGr = bctx.createRadialGradient(ox + 10, oy + 4, 4, ox + 10, oy + 4, shRx);
    shGr.addColorStop(0, 'rgba(22,42,14,0.34)');
    shGr.addColorStop(0.65, 'rgba(24,46,16,0.18)');
    shGr.addColorStop(1, 'rgba(24,46,16,0)');
    bctx.fillStyle = shGr;
    bctx.beginPath();
    bctx.ellipse(ox + 10, oy + 4, shRx, shRy, 0, 0, TAU);
    bctx.fill();

    if (kind === 'pine') {
      // Стройная высокая ель/сосна с 4 ярусами пушистых ветвей
      const trunkTop = oy - 54;
      // Ствол с корнями
      bctx.fillStyle = '#5a3a22';
      bctx.strokeStyle = INK;
      bctx.lineWidth = 1.4;
      bctx.beginPath();
      bctx.moveTo(ox - 9, oy + 2);
      bctx.quadraticCurveTo(ox - 6, oy - 12, ox - 5.5, trunkTop);
      bctx.lineTo(ox + 5.5, trunkTop);
      bctx.quadraticCurveTo(ox + 6, oy - 12, ox + 10, oy + 2);
      bctx.closePath();
      bctx.fill();
      bctx.stroke();
      // Блик на коре
      bctx.fillStyle = '#7d5434';
      bctx.fillRect(ox - 3.5, trunkTop + 4, 2.8, oy - trunkTop - 6);

      const palettes = [
        ['#1e4b28', '#2d6c37', '#4e964b'],
        ['#1c462b', '#2a653c', '#4b8e4f'],
        ['#235227', '#357436', '#5ea14c']
      ];
      const pal = palettes[variant % palettes.length];
      const tiers = [
        { y: oy - 34, w: 48, h: 42, ctx: cctx },
        { y: oy - 64, w: 40, h: 40, ctx: cctx },
        { y: oy - 94, w: 30, h: 38, ctx: tctx },
        { y: oy - 120, w: 20, h: 36, ctx: tctx }
      ];
      tiers.forEach((tr, ti) => {
        const g = tr.ctx;
        // Тёмная тень яруса
        g.fillStyle = pal[0];
        g.strokeStyle = INK;
        g.lineWidth = 1.3;
        g.beginPath();
        g.moveTo(ox, tr.y - tr.h);
        g.quadraticCurveTo(ox + tr.w * 0.55, tr.y - tr.h * 0.25, ox + tr.w, tr.y + 4);
        g.quadraticCurveTo(ox + tr.w * 0.45, tr.y + 11, ox, tr.y + 7);
        g.quadraticCurveTo(ox - tr.w * 0.45, tr.y + 11, ox - tr.w, tr.y + 4);
        g.quadraticCurveTo(ox - tr.w * 0.55, tr.y - tr.h * 0.25, ox, tr.y - tr.h);
        g.closePath();
        g.fill();
        g.stroke();

        // Освещённые хвойные лапы слева и сверху
        g.fillStyle = pal[1];
        g.beginPath();
        g.moveTo(ox, tr.y - tr.h + 2);
        g.quadraticCurveTo(ox + tr.w * 0.26, tr.y - tr.h * 0.25, ox + tr.w * 0.45, tr.y + 4);
        g.quadraticCurveTo(ox - tr.w * 0.2, tr.y + 8, ox - tr.w * 0.88, tr.y + 3);
        g.quadraticCurveTo(ox - tr.w * 0.5, tr.y - tr.h * 0.25, ox, tr.y - tr.h + 2);
        g.closePath();
        g.fill();

        // Солнечные мазки на концах лап
        g.fillStyle = pal[2];
        for (let k = -2; k <= 1; k++) {
          const bx = ox + k * tr.w * 0.28 - 4;
          const by = tr.y - 4 + Math.abs(k) * 3;
          g.beginPath();
          g.ellipse(bx, by, 7.5 - ti * 0.8, 3.8, -0.35 + k * 0.15, 0, TAU);
          g.fill();
        }
      });
    } else if (kind === 'birch') {
      // Стройная белоствольная берёза с воздушной золотисто-зелёной кроной
      const trunkTop = oy - 72;
      bctx.fillStyle = '#ece6d8';
      bctx.strokeStyle = INK;
      bctx.lineWidth = 1.3;
      bctx.beginPath();
      bctx.moveTo(ox - 7.5, oy + 2);
      bctx.quadraticCurveTo(ox - 5, oy - 24, ox - 4, trunkTop);
      bctx.lineTo(ox + 4, trunkTop);
      bctx.quadraticCurveTo(ox + 5, oy - 24, ox + 8, oy + 2);
      bctx.closePath();
      bctx.fill();
      bctx.stroke();
      // Тёмные берёзовые полоски на коре
      bctx.strokeStyle = '#3c352d';
      bctx.lineWidth = 1.4;
      for (let y = oy - 8; y > trunkTop + 6; y -= 8) {
        const side = ((y * 7) % 3) - 1;
        bctx.beginPath();
        bctx.moveTo(ox + side * 2 - 2.5, y);
        bctx.lineTo(ox + side * 2 + 2.5, y - 1);
        bctx.stroke();
      }
      // Разветвлённые тонкие ветви
      bctx.strokeStyle = '#c8beaa';
      bctx.lineWidth = 2.4;
      bctx.beginPath();
      bctx.moveTo(ox, trunkTop + 14); bctx.lineTo(ox - 20, trunkTop - 10);
      bctx.moveTo(ox, trunkTop + 10); bctx.lineTo(ox + 18, trunkTop - 12);
      bctx.stroke();

      drawLeafCluster(cctx, ox - 20, oy - 74, 28, 22, '#3c772e', '#5ca23d', '#98d256', seed + 1);
      drawLeafCluster(cctx, ox + 20, oy - 72, 27, 22, '#37702b', '#569939', '#8eca50', seed + 2);
      drawLeafCluster(cctx, ox, oy - 84, 34, 26, '#3e7b30', '#63ab42', '#a6dc60', seed + 3);
      drawLeafCluster(tctx, ox - 6, oy - 110, 29, 23, '#478634', '#72ba4a', '#bae66c', seed + 4);
      drawLeafCluster(tctx, ox + 12, oy - 102, 22, 18, '#417e30', '#67b044', '#aee064', seed + 5);
    } else if (kind === 'blossom') {
      // Цветущее садовое дерево (вишня / яблоня) с раскидистой розово-кремовой кроной
      const trunkTop = oy - 62;
      bctx.fillStyle = '#5c3c28';
      bctx.strokeStyle = INK;
      bctx.lineWidth = 1.4;
      bctx.beginPath();
      bctx.moveTo(ox - 10, oy + 2);
      bctx.quadraticCurveTo(ox - 6, oy - 22, ox - 5.5, trunkTop);
      bctx.lineTo(ox + 5.5, trunkTop);
      bctx.quadraticCurveTo(ox + 6, oy - 22, ox + 11, oy + 2);
      bctx.closePath();
      bctx.fill();
      bctx.stroke();
      bctx.strokeStyle = '#5c3c28';
      bctx.lineWidth = 4.2;
      bctx.beginPath();
      bctx.moveTo(ox - 2, trunkTop + 8); bctx.lineTo(ox - 24, trunkTop - 14);
      bctx.moveTo(ox + 2, trunkTop + 8); bctx.lineTo(ox + 24, trunkTop - 12);
      bctx.stroke();

      drawLeafCluster(cctx, ox - 25, oy - 68, 30, 23, '#b85b74', '#e48da6', '#ffd6e2', seed + 11);
      drawLeafCluster(cctx, ox + 24, oy - 66, 29, 22, '#ad516b', '#dc829d', '#ffcedd', seed + 12);
      drawLeafCluster(cctx, ox, oy - 78, 36, 26, '#b85a74', '#ea96ae', '#ffe3ec', seed + 13);
      drawLeafCluster(tctx, ox - 4, oy - 102, 30, 23, '#c46881', '#f2a7bc', '#fff0f5', seed + 14);
    } else {
      // Могучий раскидистый дуб / липа (основная порода в масштабе зданий!)
      const trunkTop = oy - 62;
      bctx.fillStyle = '#634125';
      bctx.strokeStyle = INK;
      bctx.lineWidth = 1.5;
      bctx.beginPath();
      bctx.moveTo(ox - 14, oy + 3);
      bctx.quadraticCurveTo(ox - 8, oy - 16, ox - 7, trunkTop);
      bctx.lineTo(ox + 7, trunkTop);
      bctx.quadraticCurveTo(ox + 8, oy - 16, ox + 15, oy + 3);
      bctx.closePath();
      bctx.fill();
      bctx.stroke();
      // Светлая кора и бороздки ствола
      bctx.fillStyle = '#825836';
      bctx.fillRect(ox - 5, trunkTop + 4, 3.8, oy - trunkTop - 5);
      // Мощные нижние ветви
      bctx.strokeStyle = '#5c3c22';
      bctx.lineWidth = 5.2;
      bctx.lineCap = 'round';
      bctx.beginPath();
      bctx.moveTo(ox - 3, trunkTop + 10); bctx.lineTo(ox - 26, trunkTop - 12);
      bctx.moveTo(ox + 3, trunkTop + 8); bctx.lineTo(ox + 26, trunkTop - 10);
      bctx.stroke();

      const oakPals = [
        ['#265824', '#3f8433', '#78ba4a'],
        ['#2c5f24', '#4a8e36', '#8ac450'],
        ['#225229', '#387d39', '#6eb44f']
      ];
      const op = oakPals[variant % oakPals.length];
      drawLeafCluster(cctx, ox - 28, oy - 70, 32, 24, op[0], op[1], op[2], seed + 21);
      drawLeafCluster(cctx, ox + 28, oy - 68, 31, 24, op[0], op[1], op[2], seed + 22);
      drawLeafCluster(cctx, ox, oy - 78, 38, 28, op[0], op[1], op[2], seed + 23);
      drawLeafCluster(tctx, ox - 10, oy - 104, 33, 25, op[0], op[1], op[2], seed + 24);
      drawLeafCluster(tctx, ox + 16, oy - 98, 27, 22, op[0], op[1], op[2], seed + 25);
    }

    // Маленькие травинки у самого подножия ствола
    bctx.strokeStyle = '#3f7628';
    bctx.lineWidth = 1.2;
    for (let i = -3; i <= 3; i++) {
      const gx = ox + i * 4.5;
      bctx.beginPath();
      bctx.moveTo(gx, oy + 2);
      bctx.lineTo(gx + (r() - 0.5) * 4, oy - 4 - r() * 4);
      bctx.stroke();
    }

    const entry = {
      baseCanvas: baseC,
      canopyCanvas: canC,
      topCanvas: topC,
      w: W,
      h: H,
      ox: ox,
      oy: oy,
      pivotY: pivotY,
      kind: kind,
      leafCol: kind === 'blossom' ? '#ffb7cc' : kind === 'birch' ? '#b8e066' : kind === 'pine' ? '#498b47' : '#80c24e'
    };
    treeCache.set(key, entry);
    return entry;
  }

  // Отрисовка крупного анимированного дерева с плавным 2-ярусным качанием на ветру
  function drawAnimatedTree(ctx, px, py, tree, t, lowGfx) {
    const kind = tree.kind || 'oak';
    const variant = tree.variant || 0;
    const sc = tree.s || 1.0;
    const spr = buildTreeLayers(kind, variant);

    // 1. Тень и ствол (неподвижно стоят на земле)
    ctx.drawImage(spr.baseCanvas, px - spr.ox * sc, py - spr.oy * sc, spr.w * sc, spr.h * sc);

    const wind = lowGfx ? { swayX: 0, swayAngle: 0, topShift: 0, rustle: 0 } : computeWindSway(tree.x, tree.y, t, kind);
    const pivotWorldY = py - (spr.oy - spr.pivotY) * sc;

    // 2. Основной ярус кроны с мягким наклоном и сдвигом на ветру
    ctx.save();
    ctx.translate(px, pivotWorldY);
    ctx.transform(1, 0, wind.swayAngle * 1.15, 1, wind.swayX * 0.45 * sc, 0);
    ctx.drawImage(spr.canopyCanvas, -spr.ox * sc, -spr.pivotY * sc, spr.w * sc, spr.h * sc);
    ctx.restore();

    // 3. Верхний ярус кроны качается чуть сильнее и с лёгким запаздыванием
    ctx.save();
    ctx.translate(px, pivotWorldY);
    ctx.transform(1, 0, wind.swayAngle * 1.65, 1, (wind.swayX * 0.72 + wind.topShift * 0.4) * sc, wind.rustle * 0.25 * sc);
    ctx.drawImage(spr.topCanvas, -spr.ox * sc, -spr.pivotY * sc, spr.w * sc, spr.h * sc);
    ctx.restore();

    // 4. Редкий падающий лист / лепесток в воздухе (для цветущих и части лиственных деревьев)
    if (!lowGfx && (kind === 'blossom' || (tree.seed && tree.seed % 3 === 0))) {
      const lf = computeDriftingLeaf(tree.seed || 7, t);
      if (lf.alpha > 0.08) {
        ctx.save();
        ctx.translate(px + lf.dx * sc, py + lf.dy * sc);
        ctx.rotate(lf.rot);
        ctx.globalAlpha = lf.alpha;
        ctx.fillStyle = spr.leafCol;
        ctx.beginPath();
        ctx.ellipse(0, 0, lf.size * sc, lf.size * 0.55 * sc, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  return {
    TREE_SPECS: TREE_SPECS,
    computeWindSway: computeWindSway,
    computeDriftingLeaf: computeDriftingLeaf,
    computeWaterShimmer: computeWaterShimmer,
    computeGrassSway: computeGrassSway,
    createGrassTile: createGrassTile,
    buildTreeLayers: buildTreeLayers,
    drawAnimatedTree: drawAnimatedTree
  };
});
