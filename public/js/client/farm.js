/*
 * Королевства — детализированная анимированная Ферма (3 тира улучшения).
 * UMD-модуль: window.FarmArt в браузере и module.exports в Node (node:test).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.FarmArt = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rgba(hex, a) {
    if (!hex || hex[0] !== '#') return 'rgba(180,140,80,' + a + ')';
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  function shadeHex(hex, f) {
    if (!hex || hex[0] !== '#') return hex || '#888888';
    const n = parseInt(hex.slice(1), 16);
    const r = clamp(Math.round(((n >> 16) & 255) * f), 0, 255);
    const g = clamp(Math.round(((n >> 8) & 255) * f), 0, 255);
    const b = clamp(Math.round((n & 255) * f), 0, 255);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  // Детерминированная планировка фермы по тиру (0..2), строго в пределах [-142..142] x [-230..82]
  function getFarmLayout(tier) {
    const t = clamp(Math.floor(tier || 0), 0, 2);
    const house = {
      x: -42,
      y: -24,
      w: 56 + t * 5,
      d: 42 + t * 4,
      h: 42 + t * 6,
      roofH: 26 + t * 5
    };
    const mill = {
      x: 42,
      y: -34,
      rBase: 16.5 + t * 2.4,
      rTop: 10.5 + t * 1.4,
      h: 64 + t * 14,
      capH: 18 + t * 4,
      hubX: 46 + t * 1.2,
      hubY: -34 - (64 + t * 14) + 12,
      bladeLen: 36 + t * 7
    };
    const field = {
      cx: -10,
      cy: 20,
      rows: 4 + t,
      stalksPerRow: 10 + t * 2
    };
    const chimney = {
      x: house.x - 16,
      y: house.y - house.h - house.roofH + 8
    };
    const lantern = {
      x: house.x + 20,
      y: house.y - 16
    };
    const sign = {
      x: -72,
      y: 13
    };
    const scarecrow = {
      x: -54,
      y: 20
    };
    const cart = {
      x: 54,
      y: 14
    };
    const well = {
      x: 8,
      y: -35
    };
    const hay = {
      x: 74,
      y: -8
    };
    const farmerHarvester = {
      x: -24,
      y: 22
    };
    const farmerLoader = {
      x: 34,
      y: 11
    };
    return {
      tier: t,
      house,
      mill,
      field,
      chimney,
      lantern,
      sign,
      scarecrow,
      cart,
      well,
      hay,
      farmerHarvester,
      farmerLoader
    };
  }

  // Чистые расчёты анимации (тестируемы через node:test)
  function computeWindmillState(t, tier) {
    const ti = clamp(Math.floor(tier || 0), 0, 2);
    const speed = 0.72 + ti * 0.14;
    const angle = (t * speed) % (Math.PI * 2);
    const vaneTilt = Math.sin(t * 0.55) * 0.14;
    return { angle, speed, vaneTilt, blades: 4 };
  }

  function computeWheatWaveState(t) {
    const breeze = Math.sin(t * 1.9);
    const gust = Math.sin(t * 0.75 + 1.1) * 0.45 + 0.55;
    const swayAmp = 3.2 + gust * 2.4;
    return {
      phase: t * 2.2,
      breeze,
      gust,
      swayAmp
    };
  }

  function computeFarmerState(t) {
    const cycle = (t * 0.85) % 1;
    const scytheSwing = Math.sin(cycle * Math.PI * 2);
    const torsoLean = 0.14 + Math.max(0, scytheSwing) * 0.22;
    const step = Math.sin(t * 2.6) * 2.4;
    const loadLift = Math.sin(t * 1.55 + 0.7) * 0.5 + 0.5;
    return {
      cycle,
      scytheSwing,
      torsoLean,
      step,
      loadLift
    };
  }

  function computeSignLanternSmoke(t) {
    const signSwing = Math.sin(t * 1.7 + 0.4) * 0.11;
    const lanternFlicker = 0.78 + Math.sin(t * 8.4) * 0.12 + Math.sin(t * 14.3) * 0.08;
    const puffs = [];
    for (let i = 0; i < 4; i++) {
      const p = (t * 0.34 + i * 0.25) % 1;
      puffs.push({
        dx: Math.sin(p * 5 + i) * (5 + p * 8) + p * 12,
        dy: -p * 42,
        r: 3.2 + p * 6.5,
        alpha: (1 - p) * 0.34
      });
    }
    return { signSwing, lanternFlicker, puffs };
  }

  // Вспомогательные изометрические фигуры в локальных экранных координатах (x, y)
  function drawIsoDiamond(ctx, cx, cy, rx, ry, fill, stroke, lw) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - ry);
    ctx.lineTo(cx + rx, cy);
    ctx.lineTo(cx, cy + ry);
    ctx.lineTo(cx - rx, cy);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }

  function drawIsoBlock(ctx, cx, cy, hw, hd, h, colTop, colL, colR, stroke) {
    // Верхняя грань
    ctx.beginPath();
    ctx.moveTo(cx, cy - h - hd);
    ctx.lineTo(cx + hw, cy - h);
    ctx.lineTo(cx, cy - h + hd);
    ctx.lineTo(cx - hw, cy - h);
    ctx.closePath();
    ctx.fillStyle = colTop; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 0.8; ctx.stroke(); }
    // Левая грань
    ctx.beginPath();
    ctx.moveTo(cx - hw, cy - h);
    ctx.lineTo(cx, cy - h + hd);
    ctx.lineTo(cx, cy + hd);
    ctx.lineTo(cx - hw, cy);
    ctx.closePath();
    ctx.fillStyle = colL; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 0.8; ctx.stroke(); }
    // Правая грань
    ctx.beginPath();
    ctx.moveTo(cx + hw, cy - h);
    ctx.lineTo(cx, cy - h + hd);
    ctx.lineTo(cx, cy + hd);
    ctx.lineTo(cx + hw, cy);
    ctx.closePath();
    ctx.fillStyle = colR; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 0.8; ctx.stroke(); }
  }

  function drawBaseYard(ctx, layout, m) {
    const t = layout.tier;
    // Мягкий утоптанный двор с аккуратной границей, чтобы каменный фундамент города был виден по краям
    ctx.save();
    // Подложка тени
    ctx.fillStyle = 'rgba(24,18,10,0.20)';
    ctx.beginPath();
    ctx.ellipse(2, 4, 100, 44, 0, 0, Math.PI * 2);
    ctx.fill();

    // Основной двор — тёплый золотисто-травянистый овал
    const yardGrad = ctx.createRadialGradient(-8, -4, 10, 0, 2, 96);
    yardGrad.addColorStop(0, '#8ba04c');
    yardGrad.addColorStop(0.55, '#6e873c');
    yardGrad.addColorStop(1, '#526d2d');
    ctx.fillStyle = yardGrad;
    ctx.beginPath();
    ctx.ellipse(0, 1, 95, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = t >= 1 ? '#8b816e' : '#6b5538';
    ctx.lineWidth = t >= 1 ? 2.2 : 1.6;
    ctx.stroke();

    // Утоптанный двор между домом и мельницей
    const dirtGrad = ctx.createRadialGradient(14, -8, 6, 14, -6, 54);
    dirtGrad.addColorStop(0, '#c2a472');
    dirtGrad.addColorStop(0.7, '#a88755');
    dirtGrad.addColorStop(1, 'rgba(130,104,64,0)');
    ctx.fillStyle = dirtGrad;
    ctx.beginPath();
    ctx.ellipse(16, -6, 54, 23, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Каменные плитки двора на тирах 1-2
    if (t >= 1) {
      const stones = [
        [-8, -12, 9, 4.5], [10, -8, 10, 4.5], [26, -4, 9, 4],
        [-22, -2, 8.5, 3.8], [4, 2, 9.5, 4.2], [22, -16, 8.5, 3.8]
      ];
      for (let i = 0; i < stones.length; i++) {
        const s = stones[i];
        ctx.fillStyle = i % 2 === 0 ? '#b7ad9a' : '#a19784';
        ctx.beginPath();
        ctx.ellipse(s[0], s[1], s[2], s[3], 0.08 * (i % 3 - 1), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(65,55,42,0.38)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }

    // Деревянный плетень / изгородь по задней кромке двора
    const fencePts = [
      [-86, -6], [-72, -22], [-50, -34], [-18, -42], [16, -44], [50, -38], [80, -24], [88, -6]
    ];
    ctx.strokeStyle = '#6d4b2b';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < fencePts.length - 1; i++) {
      const a = fencePts[i], b = fencePts[i + 1];
      ctx.beginPath();
      ctx.moveTo(a[0], a[1] - 5); ctx.lineTo(b[0], b[1] - 5);
      ctx.moveTo(a[0], a[1] - 11); ctx.lineTo(b[0], b[1] - 11);
      ctx.stroke();
    }
    for (let i = 0; i < fencePts.length; i++) {
      const p = fencePts[i];
      ctx.fillStyle = t >= 2 ? '#989083' : '#573a1f';
      ctx.fillRect(p[0] - 2.2, p[1] - 15, 4.4, 16);
      if (t >= 2) {
        ctx.fillStyle = '#c4baaa';
        ctx.fillRect(p[0] - 2.8, p[1] - 16.5, 5.6, 2.6);
      }
    }
    ctx.restore();
  }

  function drawWell(ctx, layout) {
    const wx = layout.well.x, wy = layout.well.y;
    const t = layout.tier;
    ctx.save();
    ctx.translate(wx, wy);
    // Тень
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(2, 4, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
    // Каменный сруб колодца
    ctx.fillStyle = '#8b8375';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 5.2, 0, 0, Math.PI);
    ctx.lineTo(-10, -8);
    ctx.ellipse(0, -8, 10, 5.2, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#4e473d'; ctx.lineWidth = 0.9; ctx.stroke();
    // Вода внутри
    ctx.fillStyle = '#3b7391';
    ctx.beginPath(); ctx.ellipse(0, -8, 7.6, 3.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(180,235,255,0.45)';
    ctx.beginPath(); ctx.ellipse(-2, -8.5, 3, 1.2, -0.2, 0, Math.PI * 2); ctx.fill();
    // Стойки и навес на тире 1+
    if (t >= 1) {
      ctx.fillStyle = '#5e3d21';
      ctx.fillRect(-8.5, -24, 2.4, 17);
      ctx.fillRect(6.1, -24, 2.4, 17);
      // Ворот
      ctx.strokeStyle = '#8c6239'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-7, -17); ctx.lineTo(7, -17); ctx.stroke();
      // Крыша навеса
      ctx.fillStyle = t === 2 ? '#4d5d73' : '#9c4c33';
      ctx.beginPath();
      ctx.moveTo(0, -31); ctx.lineTo(13, -22); ctx.lineTo(0, -19); ctx.lineTo(-13, -22);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#3e2715'; ctx.lineWidth = 0.8; ctx.stroke();
    }
    ctx.restore();
  }

  function drawFarmhouse(ctx, layout, m) {
    const h = layout.house;
    const t = layout.tier;
    const cx = h.x, cy = h.y;
    const hw = h.w * 0.5, hd = h.d * 0.34;
    const wallTop = '#e8dcc3';
    const wallL = t === 0 ? '#d8c5a0' : t === 1 ? '#e2d4b8' : '#dcd5c7';
    const wallR = t === 0 ? '#b7a17b' : t === 1 ? '#c0b092' : '#b7afa1';
    const stoneBaseL = '#8c8373', stoneBaseR = '#6f675a';
    const roofL = t === 0 ? '#c9a34e' : t === 1 ? '#a94832' : shadeHex(m.roof || '#3f5a78', 1.06);
    const roofR = t === 0 ? '#9e7c33' : t === 1 ? '#7d3322' : shadeHex(m.roof || '#3f5a78', 0.78);
    const timber = '#5a3b20';

    ctx.save();
    // Тень дома
    ctx.fillStyle = 'rgba(20,14,8,0.28)';
    ctx.beginPath();
    ctx.ellipse(cx + 6, cy + 12, hw + 10, hd + 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Каменный цоколь
    const baseH = 9 + t * 3;
    drawIsoBlock(ctx, cx, cy + 4, hw + 1.5, hd + 1, baseH, '#9b9282', stoneBaseL, stoneBaseR, 'rgba(40,34,26,0.45)');

    // Основной сруб / стены
    const bodyH = h.h - baseH;
    drawIsoBlock(ctx, cx, cy + 4 - baseH, hw, hd, bodyH, wallTop, wallL, wallR, 'rgba(60,44,26,0.42)');

    // Фахверковые балки на левой и правой стенах
    ctx.strokeStyle = timber;
    ctx.lineWidth = 2.0;
    const yTopL = cy + 4 - h.h;
    const yBotL = cy + 4 - baseH;
    // Левая стена (передне-левая)
    ctx.beginPath();
    ctx.moveTo(cx - hw, yTopL); ctx.lineTo(cx, yTopL + hd);
    ctx.moveTo(cx - hw, yBotL); ctx.lineTo(cx, yBotL + hd);
    ctx.moveTo(cx - hw + 1, yTopL); ctx.lineTo(cx - hw + 1, yBotL);
    ctx.moveTo(cx - hw * 0.5, yTopL + hd * 0.5); ctx.lineTo(cx - hw * 0.5, yBotL + hd * 0.5);
    ctx.moveTo(cx, yTopL + hd); ctx.lineTo(cx, yBotL + hd);
    // Диагональный раскос
    ctx.moveTo(cx - hw, yBotL); ctx.lineTo(cx - hw * 0.5, yTopL + hd * 0.5);
    ctx.stroke();

    // Правая стена (передне-правая, с дверью)
    ctx.beginPath();
    ctx.moveTo(cx, yTopL + hd); ctx.lineTo(cx + hw, yTopL);
    ctx.moveTo(cx, yBotL + hd); ctx.lineTo(cx + hw, yBotL);
    ctx.moveTo(cx + hw - 1, yTopL); ctx.lineTo(cx + hw - 1, yBotL);
    ctx.moveTo(cx + hw * 0.52, yTopL + hd * 0.48); ctx.lineTo(cx + hw * 0.52, yBotL + hd * 0.48);
    ctx.stroke();

    // Деревянная арочная дверь на правой стене
    const dx = cx + hw * 0.34, dy = cy + 3 + hd * 0.65;
    ctx.fillStyle = '#4a2e17';
    ctx.beginPath();
    ctx.moveTo(dx - 6, dy - 1);
    ctx.lineTo(dx - 6, dy - 16);
    ctx.quadraticCurveTo(dx, dy - 22, dx + 6, dy - 18);
    ctx.lineTo(dx + 6, dy - 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7b522c'; ctx.lineWidth = 1.2; ctx.stroke();
    // Порожек
    ctx.fillStyle = '#99907f';
    ctx.beginPath();
    ctx.moveTo(dx - 7, dy); ctx.lineTo(dx + 7, dy - 4); ctx.lineTo(dx + 11, dy - 2); ctx.lineTo(dx - 3, dy + 2);
    ctx.closePath(); ctx.fill();

    // Окна с тёплым светом и ящиками с цветами на левой стене
    const wins = t >= 1 ? [0.3, 0.72] : [0.5];
    for (let i = 0; i < wins.length; i++) {
      const f = wins[i];
      const wx = cx - hw + hw * f;
      const wy = yBotL + hd * f - bodyH * 0.48;
      // Рама
      ctx.fillStyle = '#53351c';
      ctx.fillRect(wx - 5, wy - 6, 10, 11);
      // Тёплое стекло
      ctx.fillStyle = '#f5ca6b';
      ctx.fillRect(wx - 3.6, wy - 4.6, 7.2, 8.2);
      // Переплёт
      ctx.strokeStyle = '#53351c'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(wx, wy - 5); ctx.lineTo(wx, wy + 4);
      ctx.moveTo(wx - 4, wy - 0.5); ctx.lineTo(wx + 4, wy - 0.5);
      ctx.stroke();
      // Ящик с зеленью и цветами
      ctx.fillStyle = '#6f4824';
      ctx.fillRect(wx - 5.5, wy + 4.5, 11, 3.2);
      ctx.fillStyle = '#4f8c36';
      ctx.beginPath(); ctx.arc(wx - 2.5, wy + 4.2, 2.2, 0, Math.PI * 2); ctx.arc(wx + 2.2, wy + 4.2, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e55c4a';
      ctx.beginPath(); ctx.arc(wx - 2.5, wy + 3.4, 1.1, 0, Math.PI * 2); ctx.arc(wx + 2.4, wy + 3.5, 1.1, 0, Math.PI * 2); ctx.fill();
    }

    // Двускатная крыша с выступающими карнизами
    const rTopY = yTopL - h.roofH;
    const ov = 5;
    // Задний/правый скат (от конька к правому краю)
    ctx.beginPath();
    ctx.moveTo(cx - hw * 0.5, rTopY - hd * 0.5);
    ctx.lineTo(cx + hw * 0.5, rTopY + hd * 0.5);
    ctx.lineTo(cx + hw + ov, yTopL + 2);
    ctx.lineTo(cx, yTopL - hd - 2);
    ctx.closePath();
    ctx.fillStyle = roofR; ctx.fill();
    ctx.strokeStyle = 'rgba(42,28,16,0.5)'; ctx.lineWidth = 1; ctx.stroke();

    // Левый освещённый скат (от конька к передне-левому краю)
    ctx.beginPath();
    ctx.moveTo(cx - hw * 0.5, rTopY - hd * 0.5);
    ctx.lineTo(cx + hw * 0.5, rTopY + hd * 0.5);
    ctx.lineTo(cx, yTopL + hd + ov * 0.7);
    ctx.lineTo(cx - hw - ov, yTopL + 2);
    ctx.closePath();
    ctx.fillStyle = roofL; ctx.fill();
    ctx.strokeStyle = 'rgba(42,28,16,0.5)'; ctx.lineWidth = 1; ctx.stroke();

    // Фронтон (треугольник справа-спереди)
    ctx.beginPath();
    ctx.moveTo(cx + hw * 0.5, rTopY + hd * 0.5);
    ctx.lineTo(cx + hw + 2, yTopL + 1);
    ctx.lineTo(cx, yTopL + hd + 2);
    ctx.closePath();
    ctx.fillStyle = wallR; ctx.fill();
    ctx.strokeStyle = timber; ctx.lineWidth = 1.6; ctx.stroke();

    // Текстура кровли (солома на тире 0, черепица/сланец на 1-2)
    ctx.strokeStyle = t === 0 ? 'rgba(110,80,22,0.38)' : 'rgba(30,18,12,0.28)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      const f = i / 5;
      const sx = (cx - hw * 0.5) * (1 - f) + (cx - hw - ov) * f;
      const sy = (rTopY - hd * 0.5) * (1 - f) + (yTopL + 2) * f;
      const ex = (cx + hw * 0.5) * (1 - f) + cx * f;
      const ey = (rTopY + hd * 0.5) * (1 - f) + (yTopL + hd + ov * 0.7) * f;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    }

    // Чердачный люк для сена на фронтоне (тир 1+)
    const gx = cx + hw * 0.5, gy = (rTopY + hd * 0.5 + yTopL + hd * 0.5) * 0.52;
    ctx.fillStyle = '#4c3018';
    ctx.fillRect(gx - 4.5, gy - 4, 9, 9);
    ctx.fillStyle = '#e5be58';
    ctx.fillRect(gx - 3.2, gy - 2.5, 6.4, 6.2);
    if (t >= 1) {
      // Балка лебёдки
      ctx.strokeStyle = '#5a3b20'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(gx, gy - 7); ctx.lineTo(gx + 9, gy - 4); ctx.stroke();
    }
    if (t === 2) {
      // Позолоченный коньковый гребень на тире 2
      ctx.strokeStyle = '#e5bd53'; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - hw * 0.5, rTopY - hd * 0.5);
      ctx.lineTo(cx + hw * 0.5, rTopY + hd * 0.5);
      ctx.stroke();
    }

    // Кирпично-каменная дымовая труба
    const chX = layout.chimney.x, chY = layout.chimney.y;
    ctx.fillStyle = '#92533f';
    ctx.fillRect(chX - 4.5, chY, 9, 17);
    ctx.fillStyle = '#6f3c2c';
    ctx.fillRect(chX + 0.5, chY, 4, 17);
    ctx.fillStyle = '#a89f90';
    ctx.fillRect(chX - 5.8, chY - 2.5, 11.6, 3.2);
    ctx.restore();
  }

  function drawWindmillTower(ctx, layout, m) {
    const ml = layout.mill;
    const t = layout.tier;
    const cx = ml.x, cy = ml.y;
    ctx.save();
    // Тень башни
    ctx.fillStyle = 'rgba(18,14,8,0.28)';
    ctx.beginPath();
    ctx.ellipse(cx + 8, cy + 5, ml.rBase + 8, ml.rBase * 0.5 + 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Каменное основание башни
    const baseH = 12 + t * 5;
    const baseGrad = ctx.createLinearGradient(cx - ml.rBase, cy, cx + ml.rBase, cy);
    baseGrad.addColorStop(0, '#9e9584');
    baseGrad.addColorStop(0.55, '#867d6d');
    baseGrad.addColorStop(1, '#645d50');
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, ml.rBase + 2, (ml.rBase + 2) * 0.48, 0, 0, Math.PI);
    ctx.lineTo(cx - ml.rBase, cy - baseH);
    ctx.ellipse(cx, cy - baseH, ml.rBase, ml.rBase * 0.46, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(42,35,28,0.5)'; ctx.lineWidth = 1; ctx.stroke();

    // Коническое тело ветряной мельницы
    const topY = cy - ml.h;
    const bodyGrad = ctx.createLinearGradient(cx - ml.rBase, topY, cx + ml.rBase, topY);
    if (t === 0) {
      bodyGrad.addColorStop(0, '#b98952');
      bodyGrad.addColorStop(0.55, '#996c3c');
      bodyGrad.addColorStop(1, '#704c27');
    } else if (t === 1) {
      bodyGrad.addColorStop(0, '#ebe0ca');
      bodyGrad.addColorStop(0.55, '#d3c4a6');
      bodyGrad.addColorStop(1, '#a9997b');
    } else {
      bodyGrad.addColorStop(0, '#d8d2c6');
      bodyGrad.addColorStop(0.55, '#b8b0a1');
      bodyGrad.addColorStop(1, '#8c8476');
    }
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(cx - ml.rBase, cy - baseH + 1);
    ctx.lineTo(cx - ml.rTop, topY);
    ctx.ellipse(cx, topY, ml.rTop, ml.rTop * 0.46, 0, Math.PI, 0, true);
    ctx.lineTo(cx + ml.rBase, cy - baseH + 1);
    ctx.ellipse(cx, cy - baseH + 1, ml.rBase, ml.rBase * 0.46, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(48,36,24,0.45)'; ctx.lineWidth = 1; ctx.stroke();

    // Деревянные пояса / каменные кольца и галерея
    const rings = t === 0 ? [0.4, 0.72] : [0.35, 0.68, 0.94];
    ctx.strokeStyle = t === 2 ? '#787166' : '#5e3d21';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < rings.length; i++) {
      const f = rings[i];
      const ry = (cy - baseH) * (1 - f) + topY * f;
      const rr = ml.rBase * (1 - f) + ml.rTop * f;
      ctx.beginPath();
      ctx.ellipse(cx, ry, rr, rr * 0.44, 0, 0.12, Math.PI - 0.12);
      ctx.stroke();
    }

    // Галерея-балкон на тире 2
    if (t === 2) {
      const gy = cy - ml.h * 0.44;
      const gr = ml.rBase * 0.95;
      ctx.strokeStyle = '#6c4927'; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(cx, gy, gr + 3, gr * 0.46, 0, 0, Math.PI);
      ctx.stroke();
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(cx, gy - 6, gr + 3, gr * 0.46, 0, 0, Math.PI);
      ctx.stroke();
    }

    // Дверца мельницы и окошки
    ctx.fillStyle = '#472c15';
    ctx.beginPath();
    ctx.moveTo(cx - 4.5, cy + 1); ctx.lineTo(cx - 4.5, cy - 12);
    ctx.arc(cx, cy - 12, 4.5, Math.PI, 0);
    ctx.lineTo(cx + 4.5, cy + 1); ctx.closePath(); ctx.fill();
    // Тёплое окошко наверху башни
    ctx.fillStyle = '#53351c';
    ctx.fillRect(cx - 3.6, topY + 18, 7.2, 8.5);
    ctx.fillStyle = '#f5ca6b';
    ctx.fillRect(cx - 2.4, topY + 19.2, 4.8, 6);

    // Коническая крыша-колпак мельницы
    const capColL = t === 0 ? '#8c5d33' : t === 1 ? '#a94832' : shadeHex(m.roof || '#3c5a78', 1.1);
    const capColR = t === 0 ? '#654020' : t === 1 ? '#7d3322' : shadeHex(m.roof || '#3c5a78', 0.76);
    const capGrad = ctx.createLinearGradient(cx - ml.rTop - 4, topY, cx + ml.rTop + 4, topY);
    capGrad.addColorStop(0, capColL);
    capGrad.addColorStop(1, capColR);
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.moveTo(cx, topY - ml.capH);
    ctx.lineTo(cx + ml.rTop + 4, topY + 2);
    ctx.ellipse(cx, topY + 2, ml.rTop + 4, (ml.rTop + 4) * 0.44, 0, 0, Math.PI);
    ctx.lineTo(cx - ml.rTop - 4, topY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(35,24,14,0.5)'; ctx.lineWidth = 1; ctx.stroke();

    // Шпиль / золотой флюгер на тире 1-2
    ctx.strokeStyle = t === 2 ? '#e9c457' : '#53381e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, topY - ml.capH);
    ctx.lineTo(cx, topY - ml.capH - (6 + t * 4));
    ctx.stroke();
    if (t === 2) {
      ctx.fillStyle = '#f0cc5c';
      ctx.beginPath(); ctx.arc(cx, topY - ml.capH - 12, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawFieldBase(ctx, layout) {
    const f = layout.field;
    ctx.save();
    // Распаханные борозды пшеничного поля в передне-левой части двора
    drawIsoDiamond(ctx, f.cx, f.cy, 62, 28, '#6f4f2b', '#4d351b', 1.2);

    // Борозды тёмной земли
    ctx.strokeStyle = '#51371a';
    ctx.lineWidth = 2.4;
    for (let r = 0; r < f.rows; r++) {
      const k = (r + 0.5) / f.rows;
      const sx = f.cx - 52 + k * 48;
      const sy = f.cy - 2 + k * 23;
      const ex = f.cx + 4 + k * 48;
      const ey = f.cy - 24 + k * 23;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    }

    // Небольшая грядка с тыквами и капустой у самого края поля
    const veggies = [
      [-64, f.cy - 10, '#de7a22', 4.2],
      [-55, f.cy - 5, '#e78b2a', 4.8],
      [-46, f.cy - 1, '#5ea13c', 4.0],
      [-37, f.cy + 3, '#6ab346', 4.3]
    ];
    for (let i = 0; i < veggies.length; i++) {
      const v = veggies[i];
      ctx.fillStyle = '#3f6e27';
      ctx.beginPath(); ctx.ellipse(v[0], v[1] + 1.5, v[3] + 2, v[3] * 0.65, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = v[2];
      ctx.beginPath(); ctx.ellipse(v[0], v[1], v[3], v[3] * 0.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath(); ctx.arc(v[0] - 1.2, v[1] - 1.2, v[3] * 0.34, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawProps(ctx, layout) {
    const t = layout.tier;
    ctx.save();

    // 1. Стог сена и снопы справа
    const hx = layout.hay.x, hy = layout.hay.y;
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(hx + 2, hy + 6, 18, 9, 0, 0, Math.PI * 2); ctx.fill();
    const hayGrad = ctx.createLinearGradient(hx - 14, hy - 20, hx + 14, hy + 4);
    hayGrad.addColorStop(0, '#f0cc64');
    hayGrad.addColorStop(0.55, '#cfa23a');
    hayGrad.addColorStop(1, '#9b7322');
    ctx.fillStyle = hayGrad;
    ctx.beginPath();
    ctx.moveTo(hx - 15, hy + 4);
    ctx.quadraticCurveTo(hx - 16, hy - 14, hx, hy - 23);
    ctx.quadraticCurveTo(hx + 16, hy - 14, hx + 15, hy + 4);
    ctx.quadraticCurveTo(hx, hy + 10, hx - 15, hy + 4);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#805c18'; ctx.lineWidth = 0.9; ctx.stroke();
    // Текстура соломинок
    ctx.strokeStyle = 'rgba(255,240,170,0.45)'; ctx.lineWidth = 0.9;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(hx + i * 4, hy - 16 + Math.abs(i) * 2);
      ctx.lineTo(hx + i * 5.5, hy + 3);
      ctx.stroke();
    }

    // 2. Деревянная телега с мешками зерна (справа-спереди)
    const cx = layout.cart.x, cy = layout.cart.y;
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(cx + 2, cy + 7, 17, 7, 0, 0, Math.PI * 2); ctx.fill();
    // Кузов телеги
    drawIsoBlock(ctx, cx, cy, 13, 6.5, 8, '#a0723e', '#845a2d', '#63411e', '#3d2712');
    // Пузатые мешки с мукой/зерном в кузове
    const sacks = [[-4, -9], [3, -8], [0, -12.5]];
    for (let i = 0; i < sacks.length; i++) {
      const sx = cx + sacks[i][0], sy = cy + sacks[i][1];
      ctx.fillStyle = i === 2 ? '#e7d5ad' : '#d8c397';
      ctx.beginPath(); ctx.ellipse(sx, sy, 5.2, 3.8, 0.15 * (i - 1), 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#8b734b'; ctx.lineWidth = 0.8; ctx.stroke();
    }
    // Колёса телеги
    ctx.strokeStyle = '#4f3218'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx - 5, cy + 4, 5.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 7, cy + 1, 5.2, 0, Math.PI * 2); ctx.stroke();
    // Оглобли
    ctx.strokeStyle = '#6f4824'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 11, cy + 1); ctx.lineTo(cx - 21, cy + 6);
    ctx.moveTo(cx - 8, cy + 4); ctx.lineTo(cx - 18, cy + 9);
    ctx.stroke();

    // 3. Пугало со шляпой на краю поля
    const sx = layout.scarecrow.x, sy = layout.scarecrow.y;
    ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy + 2); ctx.lineTo(sx, sy - 22);
    ctx.moveTo(sx - 9, sy - 14); ctx.lineTo(sx + 9, sy - 15);
    ctx.stroke();
    // Рубаха пугала
    ctx.fillStyle = t >= 1 ? '#50729e' : '#b25838';
    ctx.beginPath();
    ctx.moveTo(sx - 5, sy - 15); ctx.lineTo(sx + 5, sy - 15);
    ctx.lineTo(sx + 4, sy - 5); ctx.lineTo(sx - 4, sy - 5);
    ctx.closePath(); ctx.fill();
    // Голова и соломенная шляпа
    ctx.fillStyle = '#e1c58e';
    ctx.beginPath(); ctx.arc(sx, sy - 19, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9b24e';
    ctx.beginPath(); ctx.ellipse(sx, sy - 21.5, 6.2, 2.1, -0.08, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sx, sy - 22.5, 3.2, Math.PI, 0); ctx.fill();

    // 4. Столб указателя фермы слева-спереди (сама качающаяся табличка в drawAnim)
    const sgx = layout.sign.x, sgy = layout.sign.y;
    ctx.fillStyle = '#57381d';
    ctx.fillRect(sgx - 1.6, sgy - 22, 3.2, 23);
    ctx.fillRect(sgx - 1.6, sgy - 22, 13, 2.4);

    // 5. Ящики с урожаем у крыльца на тирах 1-2
    if (t >= 1) {
      drawIsoBlock(ctx, -10, 8, 6.5, 3.5, 6, '#b5844a', '#8f6331', '#6e4a22', '#3d2712');
      ctx.fillStyle = '#e7b944';
      ctx.beginPath(); ctx.ellipse(-10, 1.5, 4.5, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function build(tier, mats, api) {
    const layout = getFarmLayout(tier);
    const m = mats || {};
    const custom = api && api.custom
      ? api.custom
      : function (x, y, z, draw) { return { d: x + y + z * 0.001, draw }; };
    const prims = [
      custom(-2, -2, 0, (ctx) => drawBaseYard(ctx, layout, m)),
      custom(-0.8, -0.8, 1, (ctx) => drawWell(ctx, layout)),
      custom(-0.2, -0.2, 2, (ctx) => drawWindmillTower(ctx, layout, m)),
      custom(0.3, 0.3, 3, (ctx) => drawFarmhouse(ctx, layout, m)),
      custom(0.9, 0.9, 4, (ctx) => drawFieldBase(ctx, layout)),
      custom(1.4, 1.4, 5, (ctx) => drawProps(ctx, layout))
    ];
    return {
      prims,
      flags: [],
      smoke: [],
      farms: [{ tier: layout.tier, layout, civ: m.civ || '#c23a2b' }],
      actors: []
    };
  }

  // Анимация живой фермы: лопасти мельницы, волны золотой пшеницы, фермеры, дымок, вывеска и фонарь
  function drawAnim(ctx, item, bx, by, sc, t, P) {
    if (!item || !item.layout) return;
    const layout = item.layout;
    const ti = layout.tier;
    const millSt = computeWindmillState(t, ti);
    const waveSt = computeWheatWaveState(t);
    const farmSt = computeFarmerState(t);
    const envSt = computeSignLanternSmoke(t);
    const origin = typeof P === 'function' ? P(bx, by, 0) : [bx, by];

    ctx.save();
    ctx.translate(origin[0], origin[1]);
    ctx.scale(sc, sc);

    // 1. Дымок из трубы фермерского дома
    const ch = layout.chimney;
    for (let i = 0; i < envSt.puffs.length; i++) {
      const p = envSt.puffs[i];
      ctx.fillStyle = 'rgba(232,230,224,' + p.alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(ch.x + p.dx, ch.y - 3 + p.dy, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Колышущееся золотое пшеничное поле
    const f = layout.field;
    for (let r = 0; r < f.rows; r++) {
      const k = (r + 0.5) / f.rows;
      const sx = f.cx - 48 + k * 46;
      const sy = f.cy - 2 + k * 22;
      const ex = f.cx + 4 + k * 46;
      const ey = f.cy - 23 + k * 22;
      for (let s = 0; s < f.stalksPerRow; s++) {
        const u = (s + 0.4) / f.stalksPerRow;
        const px = sx + (ex - sx) * u;
        const py = sy + (ey - sy) * u;
        const sway = Math.sin(waveSt.phase + r * 0.75 + s * 0.48) * waveSt.swayAmp;
        const sh = 10.5 + ((r * 7 + s * 3) % 4) * 1.1;
        // Стебель
        ctx.strokeStyle = (r + s) % 2 === 0 ? '#b79033' : '#9c7b27';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.quadraticCurveTo(px + sway * 0.45, py - sh * 0.55, px + sway, py - sh);
        ctx.stroke();
        // Золотой колосок
        ctx.fillStyle = (r + s) % 3 === 0 ? '#f6d66c' : '#e4b847';
        ctx.beginPath();
        ctx.ellipse(px + sway, py - sh - 1.4, 2.3, 1.35, 0.25 + sway * 0.05, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Фермер 1 (жнец с косой в поле)
    const fh = layout.farmerHarvester;
    const swing = farmSt.scytheSwing;
    ctx.save();
    ctx.translate(fh.x + farmSt.step * 0.35, fh.y);
    // Тень
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(0, 2, 5.5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    // Ноги
    ctx.strokeStyle = '#4e3c2b'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-1.8, 1); ctx.lineTo(-2.2, -5); ctx.moveTo(1.8, 1); ctx.lineTo(2.0, -5); ctx.stroke();
    // Туловище (льняная рубаха)
    ctx.fillStyle = '#e7ddc2';
    ctx.beginPath();
    ctx.ellipse(swing * 1.2, -9.5, 3.6, 5.2, farmSt.torsoLean * 0.6, 0, Math.PI * 2);
    ctx.fill();
    // Голова и соломенная шляпа
    ctx.fillStyle = '#f0c599';
    ctx.beginPath(); ctx.arc(swing * 1.5, -16, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ddb34c';
    ctx.beginPath(); ctx.ellipse(swing * 1.5, -17.8, 5.2, 1.7, 0.06, 0, Math.PI * 2); ctx.fill();
    // Коса
    ctx.strokeStyle = '#6b4523'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(swing * 1.5 - 1, -10.5);
    ctx.lineTo(swing * 6.5 + 5, -2.5);
    ctx.stroke();
    ctx.strokeStyle = '#cfd8e0'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(swing * 6.5 + 5, -2.5);
    ctx.quadraticCurveTo(swing * 6.5 + 10, -4.5, swing * 6.5 + 11.5, -1);
    ctx.stroke();
    ctx.restore();

    // 4. Фермер 2 (переносит мешок с зерном к телеге)
    const fl = layout.farmerLoader;
    const lift = farmSt.loadLift;
    ctx.save();
    ctx.translate(fl.x + (lift - 0.5) * 6, fl.y + (lift - 0.5) * 2.2);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(0, 2, 5, 2.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#473626'; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(-1.5, 1); ctx.lineTo(-1.5, -5); ctx.moveTo(1.5, 1); ctx.lineTo(1.5, -5); ctx.stroke();
    ctx.fillStyle = item.civ || '#a94832';
    ctx.beginPath(); ctx.ellipse(0, -9.2, 3.3, 4.8, -0.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#efc396';
    ctx.beginPath(); ctx.arc(0, -15.4, 2.3, 0, Math.PI * 2); ctx.fill();
    // Мешок на плече
    ctx.fillStyle = '#e5d1a3';
    ctx.beginPath(); ctx.ellipse(-3.6, -12.8 - lift * 1.2, 4.2, 3.0, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8b734b'; ctx.lineWidth = 0.7; ctx.stroke();
    ctx.restore();

    // 5. Тёплый мерцающий фонарь у крыльца
    const ln = layout.lantern;
    const glowR = 8 + envSt.lanternFlicker * 4;
    const lg = ctx.createRadialGradient(ln.x, ln.y, 1, ln.x, ln.y, glowR);
    lg.addColorStop(0, 'rgba(255,222,120,' + (0.55 * envSt.lanternFlicker).toFixed(3) + ')');
    lg.addColorStop(1, 'rgba(255,160,40,0)');
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.arc(ln.x, ln.y, glowR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff0b2';
    ctx.beginPath(); ctx.arc(ln.x, ln.y, 2.0, 0, Math.PI * 2); ctx.fill();

    // 6. Качающаяся деревянная вывеска с колоском слева-спереди
    const sg = layout.sign;
    ctx.save();
    ctx.translate(sg.x + 7, sg.y - 20);
    ctx.rotate(envSt.signSwing);
    ctx.fillStyle = '#c89b5b';
    ctx.strokeStyle = '#57381d'; ctx.lineWidth = 1.1;
    ctx.fillRect(-6, 1, 12, 9);
    ctx.strokeRect(-6, 1, 12, 9);
    // Символ золотого колоса на вывеске
    ctx.strokeStyle = '#f8da72'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, 8.2); ctx.lineTo(0, 2.6); ctx.stroke();
    ctx.fillStyle = '#f8da72';
    ctx.beginPath(); ctx.arc(-1.8, 4.4, 1.1, 0, Math.PI * 2); ctx.arc(1.8, 4.4, 1.1, 0, Math.PI * 2); ctx.arc(0, 2.8, 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 7. Вращающиеся 4 лопасти ветряной мельницы (с изометрическим перспективным сокращением!)
    const ml = layout.mill;
    ctx.save();
    ctx.translate(ml.hubX, ml.hubY);
    // Изометрический разворот плоскости вращения крыльев (смотрят на ЮВ)
    ctx.transform(0.84, 0.28, 0, 1, 0, 0);
    const bl = ml.bladeLen;
    for (let i = 0; i < 4; i++) {
      const a = millSt.angle + i * (Math.PI * 0.5);
      ctx.save();
      ctx.rotate(a);
      // Основной брус (мах)
      ctx.strokeStyle = '#4f3218';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(bl, 0); ctx.stroke();
      // Парус из льняной ткани (светлее на тире 2)
      ctx.fillStyle = ti === 2 ? 'rgba(250,244,226,0.92)' : 'rgba(239,226,194,0.88)';
      ctx.strokeStyle = '#7b552c'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(8, 1);
      ctx.lineTo(bl - 1, 1);
      ctx.lineTo(bl - 2, 10.5 + ti * 1.1);
      ctx.lineTo(9, 8.2 + ti * 0.8);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Поперечные рейки решётки крыла
      ctx.strokeStyle = 'rgba(92,62,30,0.65)'; ctx.lineWidth = 0.85;
      for (let r = 13; r < bl - 3; r += 6) {
        ctx.beginPath(); ctx.moveTo(r, 0); ctx.lineTo(r, 9.2 + ti * 0.9); ctx.stroke();
      }
      ctx.restore();
    }
    // Центральная ступица ротора
    ctx.fillStyle = '#4e3117';
    ctx.beginPath(); ctx.arc(0, 0, 4.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = ti === 2 ? '#e8c152' : '#967954';
    ctx.beginPath(); ctx.arc(0, 0, 2.0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  return {
    getFarmLayout,
    computeWindmillState,
    computeWheatWaveState,
    computeFarmerState,
    computeSignLanternSmoke,
    build,
    drawAnim,
    rgba
  };
});
