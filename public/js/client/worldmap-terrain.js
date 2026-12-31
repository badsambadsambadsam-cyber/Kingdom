/*
 * Королевства — процедурный рендер биомов карты мира и профиль производительности для мобильных.
 * Плавный непрерывный шум (без «шахматного» шума по тайлам), органичные переходы биомов,
 * барханы пустыни, плавная глубина воды без пятен, запекание в чанки — 60 FPS на телефонах.
 * UMD-модуль: window.WorldTerrain в браузере и module.exports в Node (node:test).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.WorldTerrain = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  function hash2(x, y, s) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul((s || 1337) | 0, 1442695041);
    h = (h ^ (h >>> 13)) >>> 0;
    h = Math.imul(h, 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // Непрерывный плавный 2D-шум (убирает «шахматный» контраст между соседними тайлами!)
  function smoothNoise(x, y, s) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy, s);
    const b = hash2(ix + 1, iy, s);
    const c = hash2(ix, iy + 1, s);
    const d = hash2(ix + 1, iy + 1, s);
    return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy;
  }

  function lerpHex(hexA, hexB, t) {
    const k = clamp(t, 0, 1);
    const na = parseInt(hexA.slice(1), 16);
    const nb = parseInt(hexB.slice(1), 16);
    const r = Math.round(((na >> 16) & 255) * (1 - k) + ((nb >> 16) & 255) * k);
    const g = Math.round(((na >> 8) & 255) * (1 - k) + ((nb >> 8) & 255) * k);
    const b = Math.round((na & 255) * (1 - k) + (nb & 255) * k);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  // Живописная палитра биомов (совпадает с миникартой и чанками)
  const TERR_COL = [
    '#6d9845', // 0: Равнина / луг
    '#4c7333', // 1: Лес (мшистая подстилка)
    '#7b7f76', // 2: Горы (скальное предгорье)
    '#2c6e94', // 3: Вода (реки и озёра)
    '#dbb872', // 4: Пустыня / пески
    '#e2ebf2'  // 5: Снежная равнина
  ];

  // Плавные цветовые диапазоны для непрерывного шума (от тёплого солнечного к тенистому)
  const BIOME_GRAD = {
    0: ['#618d3d', '#7aa64e'],
    1: ['#41672a', '#557d38'],
    2: ['#70756c', '#888b81'],
    3: ['#4390a8', '#2a6c92', '#1f5379'],
    4: ['#d0a960', '#e5c682'],
    5: ['#d8e4ee', '#ebf2f7']
  };

  // Адаптивный профиль производительности (автоматически бережёт FPS и память на смартфонах)
  function getPerfProfile(viewW, dpr, lowGfx) {
    const w = Number(viewW) || 1280;
    const isSmall = w <= 860;
    if (lowGfx) {
      return {
        tier: 'low',
        mobile: true,
        chunkScale: 0.56,
        maxChunksPerFrame: 2,
        maxCachedChunks: 36,
        waterGlintStep: 3,
        showCloudShadows: false,
        showAmbientActors: false,
        animMinZoom: 0.55,
        labelMinZoom: 0.45
      };
    }
    if (isSmall) {
      return {
        tier: 'mobile',
        mobile: true,
        chunkScale: 0.66,
        maxChunksPerFrame: 2,
        maxCachedChunks: 48,
        waterGlintStep: 2,
        showCloudShadows: true,
        showAmbientActors: false,
        animMinZoom: 0.46,
        labelMinZoom: 0.42
      };
    }
    return {
      tier: 'desktop',
      mobile: false,
      chunkScale: (dpr || 1) >= 1.5 ? 0.86 : 0.82,
      maxChunksPerFrame: 6,
      maxCachedChunks: 80,
      waterGlintStep: 1,
      showCloudShadows: true,
      showAmbientActors: true,
      animMinZoom: 0.34,
      labelMinZoom: 0.38
    };
  }

  // Сортировка очереди генерации чанков: сначала ближайшие к центру экрана
  function sortChunksByPriority(items, centerCx, centerCy) {
    if (!Array.isArray(items) || items.length <= 1) return items || [];
    return items.slice().sort(function (a, b) {
      const da = (a.cx - centerCx) * (a.cx - centerCx) + (a.cy - centerCy) * (a.cy - centerCy);
      const db = (b.cx - centerCx) * (b.cx - centerCx) + (b.cy - centerCy) * (b.cy - centerCy);
      return da - db;
    });
  }

  // Радиусы лесных полян вокруг построек (r — зона без деревьев, softR — мягкий переход в луг)
  const CLEARING_RADII = {
    barb: { r: 1.75, softR: 2.65 },
    node: { r: 1.75, softR: 2.65 },
    fort: { r: 2.35, softR: 3.35 },
    city: { r: 3.15, softR: 4.35 }
  };

  function buildClearings(objs, cities, ownCity) {
    const out = [];
    const listO = Array.isArray(objs) ? objs : [];
    for (let i = 0; i < listO.length; i++) {
      const o = listO[i];
      if (!o || o.x == null || o.y == null) continue;
      const spec = CLEARING_RADII[o.k] || CLEARING_RADII.barb;
      out.push({ x: o.x, y: o.y, r: spec.r, softR: spec.softR, kind: o.k || 'barb' });
    }
    const listC = Array.isArray(cities) ? cities : [];
    let hasOwn = false;
    for (let i = 0; i < listC.length; i++) {
      const ci = listC[i];
      if (!ci || ci.x == null || ci.y == null) continue;
      if (ownCity && ci.x === ownCity.x && ci.y === ownCity.y) hasOwn = true;
      out.push({ x: ci.x, y: ci.y, r: CLEARING_RADII.city.r, softR: CLEARING_RADII.city.softR, kind: 'city' });
    }
    if (ownCity && !hasOwn && ownCity.x != null && ownCity.y != null) {
      out.push({ x: ownCity.x, y: ownCity.y, r: CLEARING_RADII.city.r, softR: CLEARING_RADII.city.softR, kind: 'city' });
    }
    return out;
  }

  function computeClearingInfo(gx, gy, clearings) {
    if (!clearings || !clearings.length) {
      return { cleared: false, factor: 0, pushX: 0, pushY: 0 };
    }
    let cleared = false;
    let factor = 0;
    let pushX = 0;
    let pushY = 0;
    for (let i = 0; i < clearings.length; i++) {
      const c = clearings[i];
      const dx = gx - c.x;
      const dy = gy - c.y;
      if (Math.abs(dx) > c.softR || Math.abs(dy) > c.softR) continue;
      const d2 = dx * dx + dy * dy;
      if (d2 >= c.softR * c.softR) continue;
      const dist = Math.sqrt(d2);
      if (dist <= c.r) {
        cleared = true;
        factor = 1;
      } else {
        const t = 1 - (dist - c.r) / Math.max(0.01, c.softR - c.r);
        const f = t * t * (3 - 2 * t);
        if (f > factor) {
          factor = f;
          if (dist > 0.001) {
            pushX = (dx / dist) * f;
            pushY = (dy / dist) * f;
          }
        }
      }
    }
    return { cleared: cleared, factor: factor, pushX: pushX, pushY: pushY };
  }

  // Расчёт визуальных свойств одного тайла карты на основе биома, плавного шума, 4 соседей и лесных полян
  function computeBiomeTileStyle(terrFn, seed, gx, gy, clearings) {
    const t = terrFn(gx, gy);
    const nN = terrFn(gx, gy - 1);
    const nE = terrFn(gx + 1, gy);
    const nS = terrFn(gx, gy + 1);
    const nW = terrFn(gx - 1, gy);
    const neighbors = [nN, nE, nS, nW];

    // Плавный крупномасштабный шум для живописных солнечных полян и теней (никакой «шахматки»!)
    const macro = smoothNoise(gx * 0.14, gy * 0.14, seed + 11) * 0.72 +
                  smoothNoise(gx * 0.32, gy * 0.32, seed + 53) * 0.28;
    const h1 = hash2(gx, gy, seed + 17);
    const h2 = hash2(gx, gy, seed + 71);
    const h3 = hash2(gx, gy, seed + 193);

    const grad = BIOME_GRAD[t] || BIOME_GRAD[0];
    let baseColor = t === 3 ? grad[1] : lerpHex(grad[0], grad[1], macro);

    let waterDepth = 0;
    let shoreEdges = [false, false, false, false];
    let hasLandNeighbor = false;
    let nearWater = false;
    let nearSnow = false;
    let nearDesert = false;
    let nearForest = false;
    let nearMountain = false;

    for (let i = 0; i < 4; i++) {
      const nb = neighbors[i];
      if (nb === 3) nearWater = true;
      else hasLandNeighbor = true;
      if (nb === 5) nearSnow = true;
      if (nb === 4) nearDesert = true;
      if (nb === 1) nearForest = true;
      if (nb === 2) nearMountain = true;
      if (t === 3 && nb !== 3) shoreEdges[i] = true;
    }

    const clearing = computeClearingInfo(gx, gy, clearings);

    if (t === 3) {
      if (hasLandNeighbor) {
        waterDepth = 0;
        baseColor = lerpHex('#4897ae', '#36809e', macro);
      } else {
        const ring2 =
          terrFn(gx + 2, gy) !== 3 || terrFn(gx - 2, gy) !== 3 ||
          terrFn(gx, gy + 2) !== 3 || terrFn(gx, gy - 2) !== 3 ||
          terrFn(gx + 1, gy + 1) !== 3 || terrFn(gx - 1, gy - 1) !== 3 ||
          terrFn(gx + 1, gy - 1) !== 3 || terrFn(gx - 1, gy + 1) !== 3;
        waterDepth = ring2 ? 1 : 2;
        baseColor = waterDepth === 1
          ? lerpHex('#337a9c', '#27648a', macro)
          : lerpHex('#235a82', '#1c4a70', macro);
      }
    } else if (t === 1 && clearing.factor > 0) {
      // Солнечная зелёная поляна в лесу под постройкой — мягкий переход от лесной подстилки к лугу
      const gladeCol = clearing.cleared ? '#6f9c46' : '#5e883a';
      baseColor = lerpHex(baseColor, gladeCol, clearing.factor * 0.8);
    } else if (t === 0 && nearDesert) {
      // Мягкое высыхание травы на границе с пустыней
      baseColor = lerpHex(baseColor, '#9ba856', 0.35);
    } else if (t === 0 && nearForest) {
      // Мягкая тень опушки леса
      baseColor = lerpHex(baseColor, '#58823c', 0.3);
    } else if (t === 0 && nearSnow) {
      // Прохладная северная трава у снежной границы
      baseColor = lerpHex(baseColor, '#7e9a70', 0.35);
    }

    // Мягкие переходы границ биомов (широкие органичные перетекания)
    const edgeBlends = [];
    for (let i = 0; i < 4; i++) {
      const nb = neighbors[i];
      if (nb !== t && nb !== 3 && t !== 3) {
        if (nb > t || nb === 4 || nb === 5) {
          edgeBlends.push({ dir: i, neighbor: nb, color: TERR_COL[nb] });
        }
      }
    }

    // Детализация песков/пустыни (плавные барханы по шуму, ветровая рябь, редкие оазисы)
    const isOasis = t === 4 && !clearing.cleared && (nearWater || (h3 > 0.955 && !nearMountain));
    const duneWave = Math.sin(gx * 0.42 + gy * 0.28 + seed * 0.1);
    const duneStyle = t === 4 ? {
      drawDune: !isOasis && !clearing.cleared && (h1 > 0.28),
      ridgeOffset: duneWave * 0.22,
      amplitude: 0.15 + macro * 0.14,
      ripples: !clearing.cleared && h3 > 0.48,
      isOasis: isOasis,
      warmTone: lerpHex('#bc8d46', '#c89b54', macro),
      crestTone: '#f3dea8'
    } : null;

    // Детализация равнин (редкие нежные пучки травы и полевые цветы — никакой сетки!)
    const meadowStyle = (t === 0 || (t === 1 && clearing.factor > 0.4)) ? {
      flowers: !clearing.cleared && h2 > 0.78 && !nearMountain,
      flowerTint: h3 < 0.34 ? '#f6e784' : h3 < 0.68 ? '#f5f2e6' : '#e09bb5',
      tufts: h1 > 0.42 ? (h2 > 0.75 ? 2 : 1) : 0
    } : null;

    return {
      gx, gy, t,
      baseColor,
      macro,
      neighbors,
      edgeBlends,
      waterDepth,
      shoreEdges,
      nearWater,
      nearSnow,
      nearDesert,
      nearForest,
      nearMountain,
      duneStyle,
      meadowStyle,
      clearingFactor: clearing.factor,
      isClearing: clearing.cleared,
      h1, h2, h3
    };
  }

  // Треугольник мягкого перехода у одной из 4 кромок изометрического ромба
  function drawEdgeWedge(ctx, px, py, hw, hh, dir, color, alpha) {
    let ax, ay, bx, by;
    if (dir === 0) { ax = px; ay = py - hh; bx = px + hw; by = py; }
    else if (dir === 1) { ax = px + hw; ay = py; bx = px; by = py + hh; }
    else if (dir === 2) { ax = px; ay = py + hh; bx = px - hw; by = py; }
    else { ax = px - hw; ay = py; bx = px; by = py - hh; }
    const mx = (ax + bx) * 0.5, my = (ay + by) * 0.5;
    const cx = px + (mx - px) * 0.18, cy = py + (my - py) * 0.18;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.quadraticCurveTo(cx, cy, ax, ay);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Отрисовка одного тайла в запекаемый канвас чанка
  function drawTerrainTile(ctx, info, px, py, TW, TH) {
    const hw = TW * 0.5 + 1.15;
    const hh = TH * 0.5 + 0.75;

    // 1. Базовый изометрический ромб (цвет плавный по непрерывному шуму!)
    ctx.beginPath();
    ctx.moveTo(px, py - hh);
    ctx.lineTo(px + hw, py);
    ctx.lineTo(px, py + hh);
    ctx.lineTo(px - hw, py);
    ctx.closePath();
    ctx.fillStyle = info.baseColor;
    ctx.fill();

    // 2. Мягкое сглаживание границ между разными биомами
    for (let i = 0; i < info.edgeBlends.length; i++) {
      const eb = info.edgeBlends[i];
      drawEdgeWedge(ctx, px, py, hw, hh, eb.dir, eb.color, 0.46);
    }

    // 3. Деликатные органичные биомные штрихи (без повторяющихся овалов по центру тайлов!)
    const t = info.t;

    if (t === 0 && info.meadowStyle) {
      // Равнина: естественные редкие пучки травы и букетики полевых цветов
      if (info.meadowStyle.tufts > 0) {
        ctx.strokeStyle = 'rgba(52,92,32,0.34)';
        ctx.lineWidth = 1.0;
        for (let k = 0; k < info.meadowStyle.tufts; k++) {
          const tx = px + ((info.h1 * 17 + k * 23) % 1 - 0.5) * TW * 0.48;
          const ty = py + ((info.h2 * 13 + k * 19) % 1 - 0.5) * TH * 0.36;
          ctx.beginPath();
          ctx.moveTo(tx, ty); ctx.lineTo(tx - 2.2, ty - 3.8);
          ctx.moveTo(tx, ty); ctx.lineTo(tx + 2.0, ty - 3.3);
          ctx.stroke();
        }
      }
      if (info.meadowStyle.flowers) {
        ctx.fillStyle = info.meadowStyle.flowerTint;
        const fx = px + (info.h1 - 0.5) * TW * 0.36;
        const fy = py + (info.h3 - 0.5) * TH * 0.28;
        ctx.beginPath();
        ctx.arc(fx, fy, 1.3, 0, Math.PI * 2);
        ctx.arc(fx + 3.8, fy + 1.6, 1.1, 0, Math.PI * 2);
        ctx.arc(fx - 2.8, fy + 2.1, 1.05, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (t === 1) {
      if (info.clearingFactor > 0.35) {
        // Светлая луговая поляна в лесу: мягкий травяной штрих вместо тенистых папоротников
        if (info.meadowStyle && info.meadowStyle.tufts > 0) {
          ctx.strokeStyle = 'rgba(72,118,40,0.30)';
          ctx.lineWidth = 0.95;
          const tx = px + (info.h1 - 0.5) * TW * 0.42;
          const ty = py + (info.h2 - 0.5) * TH * 0.30;
          ctx.beginPath();
          ctx.moveTo(tx, ty); ctx.lineTo(tx - 1.8, ty - 3.0);
          ctx.moveTo(tx, ty); ctx.lineTo(tx + 1.8, ty - 2.6);
          ctx.stroke();
        }
      } else if (info.h1 > 0.45) {
        // Лес: редкие тенистые папоротники на мшистой подстилке
        ctx.strokeStyle = 'rgba(26,52,18,0.28)';
        ctx.lineWidth = 1.1;
        const fx = px + (info.h2 - 0.5) * TW * 0.38;
        const fy = py + (info.h3 - 0.5) * TH * 0.28;
        ctx.beginPath();
        ctx.moveTo(fx - 4, fy); ctx.quadraticCurveTo(fx, fy - 2.8, fx + 4, fy);
        ctx.stroke();
      }
    } else if (t === 2) {
      // Горы: каменистые россыпи предгорья
      if (info.h1 > 0.35) {
        ctx.strokeStyle = 'rgba(220,224,218,0.20)';
        ctx.lineWidth = 1.0;
        const rx = px + (info.h2 - 0.5) * TW * 0.32;
        const ry = py + (info.h3 - 0.5) * TH * 0.22;
        ctx.beginPath();
        ctx.moveTo(rx - 8, ry + 2);
        ctx.lineTo(rx + 2, ry - 4);
        ctx.lineTo(rx + 9, ry + 1);
        ctx.stroke();
      }
    } else if (t === 3) {
      // Вода: чистая, плавная водная гладь с редкими органичными волнами и песчаным берегом с пеной
      if (info.h1 > 0.68) {
        ctx.strokeStyle = info.waterDepth === 0 ? 'rgba(195,242,252,0.28)' : 'rgba(138,208,236,0.16)';
        ctx.lineWidth = 1.05;
        const rx = px + (info.h2 - 0.5) * TW * 0.32;
        const ry = py + (info.h3 - 0.5) * TH * 0.26;
        ctx.beginPath();
        ctx.moveTo(rx - 10, ry);
        ctx.quadraticCurveTo(rx - 3, ry - 2.2, rx + 2, ry);
        ctx.quadraticCurveTo(rx + 7, ry + 1.8, rx + 11, ry - 0.5);
        ctx.stroke();
      }

      // Песчаная отмель и мягкая прибойная пена по береговым кромкам
      for (let d = 0; d < 4; d++) {
        if (!info.shoreEdges[d]) continue;
        let ax, ay, bx, by;
        if (d === 0) { ax = px; ay = py - hh; bx = px + hw; by = py; }
        else if (d === 1) { ax = px + hw; ay = py; bx = px; by = py + hh; }
        else if (d === 2) { ax = px; ay = py + hh; bx = px - hw; by = py; }
        else { ax = px - hw; ay = py; bx = px; by = py - hh; }
        const nb = info.neighbors[d];
        const bankCol = nb === 5 ? '#d8e6ef' : nb === 4 ? '#e6ca8a' : '#cbb67e';
        ctx.strokeStyle = bankCol;
        ctx.lineWidth = 4.6;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();

        const inX = (px - (ax + bx) * 0.5) * 0.16;
        const inY = (py - (ay + by) * 0.5) * 0.16;
        ctx.strokeStyle = 'rgba(235,252,255,0.52)';
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(ax + inX, ay + inY);
        ctx.quadraticCurveTo((ax + bx) * 0.5 + inX * 1.4, (ay + by) * 0.5 + inY * 1.4, bx + inX, by + inY);
        ctx.stroke();
      }
    } else if (t === 4 && info.duneStyle) {
      // Пустыня / пески: плавные барханы, ветровая рябь и редкие бирюзовые оазисы
      const ds = info.duneStyle;
      if (ds.isOasis) {
        ctx.fillStyle = 'rgba(82,138,54,0.72)';
        ctx.beginPath();
        ctx.ellipse(px, py, TW * 0.34, TH * 0.25, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3896aa';
        ctx.beginPath();
        ctx.ellipse(px + 2, py + 1, TW * 0.17, TH * 0.12, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(215,248,255,0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(px + 1, py, TW * 0.11, TH * 0.06, -0.1, 0.3, Math.PI);
        ctx.stroke();
      } else if (ds.drawDune) {
        const oy = ds.ridgeOffset * TH;
        const amp = ds.amplitude * TH;
        ctx.fillStyle = ds.warmTone;
        ctx.globalAlpha = 0.42;
        ctx.beginPath();
        ctx.moveTo(px - TW * 0.42, py + oy + 2);
        ctx.quadraticCurveTo(px - TW * 0.06, py + oy - amp, px + TW * 0.40, py + oy + 1);
        ctx.quadraticCurveTo(px + TW * 0.04, py + oy + amp * 1.2, px - TW * 0.42, py + oy + 2);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.strokeStyle = ds.crestTone;
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px - TW * 0.38, py + oy + 1);
        ctx.quadraticCurveTo(px - TW * 0.05, py + oy - amp, px + TW * 0.36, py + oy);
        ctx.stroke();

        if (ds.ripples) {
          ctx.strokeStyle = 'rgba(165,120,58,0.24)';
          ctx.lineWidth = 0.85;
          const ry = py + oy + 6;
          ctx.beginPath();
          ctx.moveTo(px - TW * 0.20, ry);
          ctx.quadraticCurveTo(px, ry - 1.6, px + TW * 0.18, ry + 0.4);
          ctx.stroke();
        }
      }
    } else if (t === 5) {
      // Снежная равнина: редкие изящные ветряные перемёты (без повторяющихся пятен на каждом тайле!)
      if (info.h1 > 0.56) {
        const ox = (info.h2 - 0.5) * TW * 0.24;
        const oy = (info.h3 - 0.5) * TH * 0.22;
        ctx.strokeStyle = 'rgba(155,184,212,0.34)';
        ctx.lineWidth = 2.0;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px - TW * 0.26 + ox, py + oy + 1);
        ctx.quadraticCurveTo(px + ox, py + oy - 3.5, px + TW * 0.24 + ox, py + oy + 1.5);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.68)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px - TW * 0.24 + ox, py + oy - 0.4);
        ctx.quadraticCurveTo(px + ox, py + oy - 4.8, px + TW * 0.22 + ox, py + oy);
        ctx.stroke();
      }
    }
  }

  // Детерминированная расстановка декора биома (деревья, горные хребты, пальмы, месы пустыни, камыш)
  // Учитывает лесные поляны под постройками (clearings): внутри радиуса поляны деревья и камни не рисуются!
  function computeDecorPlacements(terrFn, seed, gx, gy, px, py, TW, TH, clearings) {
    const t = terrFn(gx, gy);
    if (t === 3) return [];
    const clearing = computeClearingInfo(gx, gy, clearings);
    if (clearing.cleared && t !== 2) return [];

    const out = [];
    const h = hash2(gx, gy, seed + 307);
    const h2 = hash2(gx, gy, seed + 619);
    const h3 = hash2(gx, gy, seed + 911);

    if (t === 1) {
      // Густой живописный лес: 2-3 разнородных дерева; по краю поляны мягко расступаются, образуя опушку
      const edgeRing = clearing.factor > 0.08;
      const n = edgeRing ? (h > 0.55 ? 2 : 1) : (2 + (h > 0.42 ? 1 : 0));
      const isoPushX = edgeRing ? (clearing.pushX - clearing.pushY) * 8 : 0;
      const isoPushY = edgeRing ? (clearing.pushX + clearing.pushY) * 4 : 0;
      for (let i = 0; i < n; i++) {
        const hi = hash2(gx * 7 + i * 3, gy * 11 + i * 5, seed + 401);
        const hj = hash2(gx * 13 + i * 5, gy * 7 + i * 3, seed + 503);
        const kind = hi < 0.42 ? 'pine' : hi < 0.78 ? 'oak' : hi < 0.91 ? 'birch' : 'autumn';
        out.push({
          kind: kind,
          x: px + (hi - 0.5) * TW * 0.58 + isoPushX,
          y: py + (hj - 0.42) * TH * 0.52 + isoPushY,
          s: (0.76 + hj * 0.34) * (edgeRing ? 0.92 : 1),
          v: Math.floor(hi * 99)
        });
      }
      if (!edgeRing && h3 > 0.72) {
        out.push({ kind: 'bush', x: px + (h2 - 0.5) * TW * 0.42, y: py + TH * 0.16, s: 0.85, v: 2 });
      }
    } else if (t === 2) {
      // Величественные горы: 4 разных силуэта хребтов + естественный разброс высоты/смещения
      const nearDesert = terrFn(gx + 1, gy) === 4 || terrFn(gx - 1, gy) === 4 || terrFn(gx, gy + 1) === 4 || terrFn(gx, gy - 1) === 4;
      const nearSnow = terrFn(gx + 1, gy) === 5 || terrFn(gx - 1, gy) === 5 || terrFn(gx, gy + 1) === 5 || terrFn(gx, gy - 1) === 5;
      const mountKind = nearDesert && !nearSnow ? 'mount_desert' : 'mount';
      out.push({
        kind: mountKind,
        x: px + (h - 0.5) * TW * 0.30,
        y: py + (h2 - 0.42) * TH * 0.28,
        s: 0.78 + h3 * 0.42,
        v: Math.floor(h * 16)
      });
      if (h2 > 0.62) {
        out.push({
          kind: nearDesert ? 'sand_rock' : 'pine',
          x: px + (h - 0.5) * TW * 0.52,
          y: py + TH * 0.22,
          s: 0.58 + h3 * 0.22,
          v: Math.floor(h3 * 8)
        });
      }
    } else if (t === 4) {
      // Пустыня: месы/скалы из песчаника, оазисные пальмы, кактусы и сухой кустарник
      const nearWater = terrFn(gx + 1, gy) === 3 || terrFn(gx - 1, gy) === 3 || terrFn(gx, gy + 1) === 3 || terrFn(gx, gy - 1) === 3;
      const isOasis = nearWater || (h3 > 0.955);
      if (isOasis) {
        out.push({ kind: 'palm', x: px - TW * 0.12 + (h - 0.5) * 10, y: py - TH * 0.04, s: 0.92 + h2 * 0.22, v: Math.floor(h * 7) });
        if (h2 > 0.4) {
          out.push({ kind: 'palm', x: px + TW * 0.14, y: py + TH * 0.06, s: 0.76 + h * 0.2, v: Math.floor(h2 * 7) + 1 });
        }
      } else if (h > 0.89) {
        out.push({ kind: 'mesa', x: px + (h2 - 0.5) * TW * 0.24, y: py + (h3 - 0.5) * TH * 0.18, s: 0.84 + h3 * 0.26, v: Math.floor(h2 * 10) });
      } else if (h > 0.76) {
        out.push({ kind: 'sand_rock', x: px + (h2 - 0.5) * TW * 0.36, y: py + (h3 - 0.5) * TH * 0.24, s: 0.82 + h3 * 0.28, v: Math.floor(h2 * 10) });
      } else if (h > 0.64) {
        out.push({ kind: h2 > 0.45 ? 'cactus' : 'desert_bush', x: px + (h2 - 0.5) * TW * 0.42, y: py + (h3 - 0.5) * TH * 0.28, s: 0.8 + h3 * 0.25, v: Math.floor(h3 * 8) });
      }
    } else if (t === 5) {
      // Снежные равнины: заснеженные ели и ледяные валуны
      if (h > 0.68) {
        out.push({ kind: 'snow_tree', x: px + (h2 - 0.5) * TW * 0.44, y: py + (h3 - 0.45) * TH * 0.34, s: 0.78 + h3 * 0.28, v: Math.floor(h * 10) });
      } else if (h < 0.09) {
        out.push({ kind: 'rock', x: px + (h2 - 0.5) * TW * 0.36, y: py + (h3 - 0.5) * TH * 0.24, s: 0.8, v: 3 });
      }
    } else {
      // Равнина (0): рощицы, полевые цветы, валуны и прибрежный камыш
      const nearWater = terrFn(gx + 1, gy) === 3 || terrFn(gx - 1, gy) === 3 || terrFn(gx, gy + 1) === 3 || terrFn(gx, gy - 1) === 3;
      if (nearWater && h > 0.48) {
        out.push({ kind: 'reeds', x: px + (h2 - 0.5) * TW * 0.36, y: py + (h3 - 0.5) * TH * 0.26, s: 0.9, v: 0 });
      } else if (h < 0.075) {
        out.push({ kind: h2 > 0.5 ? 'oak' : 'birch', x: px + (h2 - 0.5) * TW * 0.38, y: py + (h3 - 0.45) * TH * 0.28, s: 0.74 + h3 * 0.24, v: Math.floor(h2 * 12) });
      } else if (h < 0.14) {
        out.push({ kind: 'bush', x: px + (h2 - 0.5) * TW * 0.4, y: py + (h3 - 0.45) * TH * 0.26, s: 0.85, v: Math.floor(h3 * 6) });
      } else if (h < 0.20) {
        out.push({ kind: 'flowers', x: px + (h2 - 0.5) * TW * 0.42, y: py + (h3 - 0.45) * TH * 0.26, s: 0.92, v: Math.floor(h2 * 9) });
      } else if (h < 0.24) {
        out.push({ kind: 'rock', x: px + (h2 - 0.5) * TW * 0.38, y: py + (h3 - 0.45) * TH * 0.24, s: 0.82, v: Math.floor(h3 * 8) });
      }
    }

    return out;
  }

  return {
    TERR_COL,
    BIOME_GRAD,
    CLEARING_RADII,
    hash2,
    smoothNoise,
    getPerfProfile,
    sortChunksByPriority,
    buildClearings,
    computeClearingInfo,
    computeBiomeTileStyle,
    drawTerrainTile,
    computeDecorPlacements
  };
});
