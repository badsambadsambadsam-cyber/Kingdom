/*
 * Королевства — высокодетализированная графика сундуков и анимация их вскрытия.
 * Поддерживает сундуки таверны (серебряный, золотой), ежедневные, VIP и самоцветные.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ChestArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;

  const CHEST_STYLES = {
    silver: {
      name: 'Серебряный сундук',
      woodTop: '#765c47',
      woodMid: '#564131',
      woodDark: '#36271c',
      woodPlank: 'rgba(26,18,12,0.42)',
      metalLight: '#f4f8fc',
      metalMid: '#b8c6d6',
      metalDark: '#5b6a7c',
      metalRim: '#323c48',
      gemLight: '#ccf0ff',
      gemMid: '#4aa8ff',
      gemDark: '#164d8f',
      velvet: '#1e3252',
      glowCol: '150,218,255',
      rayCol: '198,236,255',
      sparkCols: ['#ffffff', '#bde8ff', '#7ac8ff', '#e4eef8'],
      coinCol: '#d9e4f0'
    },
    gold: {
      name: 'Золотой сундук',
      woodTop: '#8c4422',
      woodMid: '#632b12',
      woodDark: '#3b1507',
      woodPlank: 'rgba(32,10,4,0.45)',
      metalLight: '#fff8cb',
      metalMid: '#f2bd3f',
      metalDark: '#9c640d',
      metalRim: '#4a2b04',
      gemLight: '#ffc4cf',
      gemMid: '#f03452',
      gemDark: '#7a0c20',
      velvet: '#6b121c',
      glowCol: '255,214,88',
      rayCol: '255,234,148',
      sparkCols: ['#ffffff', '#fff2a6', '#ffd24c', '#ff9b42'],
      coinCol: '#ffd85c'
    },
    daily: {
      name: 'Сундук активности',
      woodTop: '#966134',
      woodMid: '#6d411d',
      woodDark: '#42250e',
      woodPlank: 'rgba(36,18,6,0.40)',
      metalLight: '#ffecb8',
      metalMid: '#dba03c',
      metalDark: '#7e5010',
      metalRim: '#3d2405',
      gemLight: '#c8ffe6',
      gemMid: '#2ecc84',
      gemDark: '#0f6a40',
      velvet: '#1c4d34',
      glowCol: '255,222,118',
      rayCol: '185,255,205',
      sparkCols: ['#ffffff', '#fff0a8', '#7ef7be', '#ffd15c'],
      coinCol: '#f5ca52'
    },
    vip: {
      name: 'Королевский сундук VIP',
      woodTop: '#6b3275',
      woodMid: '#481c52',
      woodDark: '#290d30',
      woodPlank: 'rgba(20,5,26,0.46)',
      metalLight: '#fff7c4',
      metalMid: '#f2be40',
      metalDark: '#99600c',
      metalRim: '#452604',
      gemLight: '#f8d4ff',
      gemMid: '#d35cff',
      gemDark: '#69148f',
      velvet: '#4d1460',
      glowCol: '240,170,255',
      rayCol: '255,226,148',
      sparkCols: ['#ffffff', '#f5b8ff', '#ffe278', '#c678ff'],
      coinCol: '#ffd85c'
    },
    gems: {
      name: 'Ларец самоцветов',
      woodTop: '#843150',
      woodMid: '#5d1d36',
      woodDark: '#360d1e',
      woodPlank: 'rgba(28,6,15,0.44)',
      metalLight: '#fff0cc',
      metalMid: '#e8aa46',
      metalDark: '#8c5514',
      metalRim: '#402205',
      gemLight: '#ffd1ea',
      gemMid: '#ff4b9b',
      gemDark: '#8f124c',
      velvet: '#5e1438',
      glowCol: '255,132,198',
      rayCol: '255,200,230',
      sparkCols: ['#ffffff', '#ffb8de', '#ff64ad', '#ffe699'],
      coinCol: '#ff7eb8'
    }
  };

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function easeOutBack(t) {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

  function styleOf(kind) {
    return CHEST_STYLES[kind] || CHEST_STYLES.gold;
  }

  /**
   * Детерминированная генерация частиц-искр и монет при открытии сундука.
   */
  function computeParticles(progress, kind, count) {
    const p = clamp01(progress);
    if (p <= 0.34) return [];
    const st = styleOf(kind);
    const n = count || 26;
    const t = (p - 0.34) / 0.66; // 0..1 после взрыва крышки
    const out = [];
    for (let i = 0; i < n; i++) {
      // Детерминированные псевдослучайные углы и скорости
      const s1 = Math.sin(i * 12.9898 + 1.3) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const s2 = Math.sin(i * 78.233 + 4.7) * 43758.5453;
      const r2 = s2 - Math.floor(s2);
      const s3 = Math.sin(i * 39.425 + 9.1) * 43758.5453;
      const r3 = s3 - Math.floor(s3);

      const angle = -Math.PI * (0.14 + r1 * 0.72); // веером вверх
      const speed = 0.42 + r2 * 0.78;
      const delay = r3 * 0.16;
      const lt = clamp01((t - delay) / (1 - delay));
      if (lt <= 0) continue;

      const dist = easeOutCubic(lt) * speed;
      const gravity = lt * lt * 0.36;
      const x = Math.cos(angle) * dist;
      const y = Math.sin(angle) * dist + gravity;
      const fade = lt < 0.15 ? lt / 0.15 : 1 - Math.pow((lt - 0.15) / 0.85, 1.7);
      const pKind = i % 5 === 0 ? 'coin' : (i % 2 === 0 ? 'star' : 'spark');

      out.push({
        x: x,
        y: y,
        r: (pKind === 'coin' ? 0.055 : pKind === 'star' ? 0.065 : 0.036) * (0.7 + r2 * 0.65),
        alpha: clamp01(fade),
        kind: pKind,
        rot: r3 * TAU + lt * (3.5 + r1 * 4),
        col: pKind === 'coin' ? st.coinCol : st.sparkCols[i % st.sparkCols.length]
      });
    }
    return out;
  }

  /**
   * Чистое вычисление кинематического состояния анимации открытия сундука.
   * @param {number} progress - 0..1 (0..0.34 дрожь, 0.34..0.64 вспышка/открытие, 0.64..1.0 сияние)
   * @param {string} [kind='gold']
   * @param {number} [idleTime=0] - время непрерывного мерцания после открытия (сек)
   */
  function computeOpenState(progress, kind, idleTime) {
    const p = clamp01(progress);
    const it = Number(idleTime) || 0;
    let phase = 'shake';
    let shakeX = 0, shakeY = 0, tilt = 0;
    let scaleX = 1, scaleY = 1;
    let lidOpen = 0;
    let seamGlow = 0;
    let rayAlpha = 0;
    let glowAlpha = 0;
    let burstRing = 0;

    if (p < 0.34) {
      phase = 'shake';
      const k = p / 0.34;
      const amp = Math.pow(k, 1.35);
      const osc = Math.sin(k * Math.PI * 10);
      shakeX = osc * 0.045 * amp;
      shakeY = -Math.abs(osc) * 0.028 * amp;
      tilt = osc * 0.095 * amp;
      // Напряжённое сжатие перед рывком
      const sq = Math.max(0, (k - 0.55) / 0.45);
      scaleX = 1 + sq * 0.09;
      scaleY = 1 - sq * 0.08;
      seamGlow = clamp01(k * 1.15);
      glowAlpha = k * 0.28;
    } else if (p < 0.64) {
      phase = 'burst';
      const k = (p - 0.34) / 0.30;
      lidOpen = Math.min(1.08, easeOutBack(k));
      const pop = Math.sin(k * Math.PI);
      scaleX = 1 - pop * 0.07;
      scaleY = 1 + pop * 0.11;
      shakeY = -pop * 0.06;
      seamGlow = 1 - k * 0.6;
      rayAlpha = easeOutCubic(Math.min(1, k * 1.35));
      glowAlpha = 0.28 + Math.sin(Math.min(1, k * 1.1) * Math.PI * 0.5) * 0.72;
      burstRing = easeOutCubic(k);
    } else {
      phase = 'open';
      const k = (p - 0.64) / 0.36;
      lidOpen = lerp(1.04, 1.0, easeOutCubic(k));
      const breathe = Math.sin((k * 2.2 + it * 2.4));
      scaleX = 1 + breathe * 0.014;
      scaleY = 1 - breathe * 0.014;
      seamGlow = 0.35 + breathe * 0.1;
      rayAlpha = 0.78 + breathe * 0.12;
      glowAlpha = 0.72 + breathe * 0.10;
      burstRing = 1;
    }

    return {
      progress: p,
      phase: phase,
      shakeX: shakeX,
      shakeY: shakeY,
      tilt: tilt,
      scaleX: scaleX,
      scaleY: scaleY,
      lidOpen: Math.max(0, lidOpen),
      seamGlow: clamp01(seamGlow),
      rayAlpha: clamp01(rayAlpha),
      glowAlpha: clamp01(glowAlpha),
      burstRing: clamp01(burstRing),
      rayAngle: p * 1.2 + it * 0.55,
      showLoot: p >= 0.54,
      particles: computeParticles(p, kind, 26)
    };
  }

  /* ------------------------------ вспомогательное рисование ------------------------------ */
  function rr(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawStar(ctx, x, y, r, rot, col, alpha) {
    if (alpha <= 0.02 || r <= 0.4) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.globalAlpha = clamp01(alpha);
    ctx.fillStyle = col;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r : r * 0.32;
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawRivet(ctx, x, y, r, st) {
    ctx.fillStyle = st.metalRim;
    ctx.beginPath(); ctx.arc(x, y + r * 0.25, r * 1.1, 0, TAU); ctx.fill();
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, st.metalLight);
    g.addColorStop(0.55, st.metalMid);
    g.addColorStop(1, st.metalDark);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }

  function drawRays(ctx, cx, cy, rad, rayAngle, alpha, st) {
    if (alpha <= 0.02) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rayAngle);
    const rays = 12;
    for (let i = 0; i < rays; i++) {
      const a0 = (i / rays) * TAU;
      const spread = (i % 2 === 0 ? 0.15 : 0.09);
      const len = rad * (i % 2 === 0 ? 1.15 : 0.88);
      const g = ctx.createRadialGradient(0, 0, rad * 0.05, 0, 0, len);
      g.addColorStop(0, 'rgba(' + st.rayCol + ',' + (alpha * 0.72).toFixed(3) + ')');
      g.addColorStop(0.55, 'rgba(' + st.glowCol + ',' + (alpha * 0.24).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + st.glowCol + ',0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, len, a0 - spread, a0 + spread);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Рисует детализированный средневековый сундук в точке (cx, cy).
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} cx - центр X
   * @param {number} cy - центр Y
   * @param {number} size - базовый размер (ширина ~ size * 0.86)
   * @param {'silver'|'gold'|'daily'|'vip'|'gems'} [kind='gold']
   * @param {object} [anim] - состояние из computeOpenState (опционально)
   */
  function drawChest(ctx, cx, cy, size, kind, anim) {
    const st = styleOf(kind);
    const s = size || 100;
    const a = anim || {
      shakeX: 0, shakeY: 0, tilt: 0, scaleX: 1, scaleY: 1,
      lidOpen: 0, seamGlow: 0, rayAlpha: 0, glowAlpha: 0, burstRing: 0, rayAngle: 0, particles: []
    };
    const open = clamp01(a.lidOpen || 0);
    const w = s * 0.78;
    const bodyH = s * 0.36;
    const lidH = s * 0.25;
    const halfW = w * 0.5;
    const botW = halfW * 0.90;

    ctx.save();
    ctx.translate(cx, cy);

    // 1. Задние лучи и свечение (при открытии / в статике лёгкий ореол)
    if (a.rayAlpha > 0.01) {
      drawRays(ctx, 0, -s * 0.06, s * 0.88, a.rayAngle || 0, a.rayAlpha, st);
    }
    const baseAura = Math.max(a.glowAlpha || 0, 0.16);
    if (baseAura > 0.01) {
      const ag = ctx.createRadialGradient(0, -s * 0.04, s * 0.06, 0, -s * 0.04, s * 0.62);
      ag.addColorStop(0, 'rgba(' + st.glowCol + ',' + (baseAura * 0.72).toFixed(3) + ')');
      ag.addColorStop(0.55, 'rgba(' + st.glowCol + ',' + (baseAura * 0.24).toFixed(3) + ')');
      ag.addColorStop(1, 'rgba(' + st.glowCol + ',0)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(0, -s * 0.04, s * 0.62, 0, TAU);
      ctx.fill();
    }

    // Расходящееся кольцо вспышки
    if (a.burstRing > 0.02 && a.burstRing < 0.98) {
      const rrRad = s * (0.20 + a.burstRing * 0.58);
      const rAlpha = (1 - a.burstRing) * 0.75;
      ctx.strokeStyle = 'rgba(' + st.rayCol + ',' + rAlpha.toFixed(3) + ')';
      ctx.lineWidth = Math.max(1.5, s * 0.035 * (1 - a.burstRing));
      ctx.beginPath();
      ctx.arc(0, -s * 0.04, rrRad, 0, TAU);
      ctx.stroke();
    }

    // 2. Тень под сундуком
    ctx.fillStyle = 'rgba(18,10,4,0.34)';
    ctx.beginPath();
    ctx.ellipse(0, bodyH * 0.92, halfW * 1.02 * (a.scaleX || 1), s * 0.095, 0, 0, TAU);
    ctx.fill();

    // Трансформация дрожи / прыжка вокруг основания
    ctx.save();
    ctx.translate((a.shakeX || 0) * s, (a.shakeY || 0) * s + bodyH * 0.72);
    ctx.rotate(a.tilt || 0);
    ctx.scale(a.scaleX || 1, a.scaleY || 1);
    ctx.translate(0, -bodyH * 0.72);

    const lipY = -s * 0.02; // линия стыка крышки и корпуса

    // 3. Раскрытая крышка (уходит вверх и назад, рисуем ДО содержимого и передней стенки)
    if (open > 0.02) {
      const lift = open * lidH * 1.15;
      const backLidH = lidH * lerp(1.0, 0.78, open);
      const lidTopY = lipY - lift - backLidH;

      // Внешняя арка откинутой крышки
      const lg = ctx.createLinearGradient(0, lidTopY, 0, lipY - lift * 0.25);
      lg.addColorStop(0, st.woodTop);
      lg.addColorStop(0.6, st.woodMid);
      lg.addColorStop(1, st.woodDark);
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(-halfW * 0.96, lipY - lift * 0.15);
      ctx.bezierCurveTo(-halfW * 0.96, lidTopY - s * 0.05, halfW * 0.96, lidTopY - s * 0.05, halfW * 0.96, lipY - lift * 0.15);
      ctx.closePath();
      ctx.fill();

      // Бархатная внутренняя подкладка откинутой крышки
      ctx.fillStyle = st.velvet;
      ctx.beginPath();
      ctx.moveTo(-halfW * 0.84, lipY - lift * 0.08);
      ctx.bezierCurveTo(-halfW * 0.80, lidTopY + backLidH * 0.22, halfW * 0.80, lidTopY + backLidH * 0.22, halfW * 0.84, lipY - lift * 0.08);
      ctx.closePath();
      ctx.fill();

      // Золотая/серебряная окантовка открытой крышки
      ctx.strokeStyle = st.metalMid;
      ctx.lineWidth = Math.max(1.8, s * 0.032);
      ctx.beginPath();
      ctx.moveTo(-halfW * 0.96, lipY - lift * 0.14);
      ctx.bezierCurveTo(-halfW * 0.96, lidTopY - s * 0.05, halfW * 0.96, lidTopY - s * 0.05, halfW * 0.96, lipY - lift * 0.14);
      ctx.stroke();

      // Внутренняя полость сундука и горка сокровищ + луч света вверх
      const cavH = s * 0.12 * open;
      ctx.fillStyle = st.velvet;
      ctx.beginPath();
      ctx.ellipse(0, lipY, halfW * 0.92, cavH, 0, 0, TAU);
      ctx.fill();

      // Сверкающая россыпь монет внутри
      for (let i = -3; i <= 3; i++) {
        const cxm = i * halfW * 0.20;
        const cym = lipY - Math.cos(i * 0.45) * cavH * 0.35;
        ctx.fillStyle = st.coinCol;
        ctx.beginPath();
        ctx.ellipse(cxm, cym, s * 0.065, s * 0.034, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#fff9d6';
        ctx.beginPath();
        ctx.ellipse(cxm - s * 0.015, cym - s * 0.008, s * 0.028, s * 0.012, 0, 0, TAU);
        ctx.fill();
      }

      // Столб сияющего света, вырывающийся из сундука вверх
      const cg = ctx.createLinearGradient(0, lipY + s * 0.02, 0, lipY - s * 0.68);
      cg.addColorStop(0, 'rgba(255,255,245,' + (0.85 * open).toFixed(3) + ')');
      cg.addColorStop(0.35, 'rgba(' + st.glowCol + ',' + (0.58 * open).toFixed(3) + ')');
      cg.addColorStop(1, 'rgba(' + st.glowCol + ',0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(-halfW * 0.78, lipY);
      ctx.lineTo(-halfW * 1.25, lipY - s * 0.65);
      ctx.lineTo(halfW * 1.25, lipY - s * 0.65);
      ctx.lineTo(halfW * 0.78, lipY);
      ctx.closePath();
      ctx.fill();
    }

    // 4. Нижний корпус сундука (трапециевидный дубовый/краснодеревный короб)
    const bodyBot = lipY + bodyH;
    const bg = ctx.createLinearGradient(0, lipY, 0, bodyBot);
    bg.addColorStop(0, st.woodTop);
    bg.addColorStop(0.42, st.woodMid);
    bg.addColorStop(1, st.woodDark);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-halfW, lipY);
    ctx.lineTo(halfW, lipY);
    ctx.lineTo(botW, bodyBot - s * 0.03);
    ctx.quadraticCurveTo(botW, bodyBot, botW - s * 0.04, bodyBot);
    ctx.lineTo(-botW + s * 0.04, bodyBot);
    ctx.quadraticCurveTo(-botW, bodyBot, -botW, bodyBot - s * 0.03);
    ctx.closePath();
    ctx.fill();

    // Горизонтальные доски и фактура дерева на корпусе
    ctx.strokeStyle = st.woodPlank;
    ctx.lineWidth = Math.max(1, s * 0.012);
    for (let i = 1; i <= 2; i++) {
      const py = lipY + (bodyH * i) / 3;
      const pw = lerp(halfW, botW, i / 3);
      ctx.beginPath(); ctx.moveTo(-pw + 2, py); ctx.lineTo(pw - 2, py); ctx.stroke();
    }
    // Вертикальные стыки досок
    [-0.42, 0, 0.42].forEach(function (f) {
      ctx.beginPath();
      ctx.moveTo(halfW * f, lipY + 2);
      ctx.lineTo(botW * f, bodyBot - 2);
      ctx.stroke();
    });

    // Металлические ленты корпуса (2 боковые + 2 внутренние полосы)
    const metalGrad = ctx.createLinearGradient(-halfW, lipY, halfW, bodyBot);
    metalGrad.addColorStop(0, st.metalDark);
    metalGrad.addColorStop(0.22, st.metalLight);
    metalGrad.addColorStop(0.48, st.metalMid);
    metalGrad.addColorStop(0.75, st.metalLight);
    metalGrad.addColorStop(1, st.metalDark);

    const strapW = s * 0.068;
    // Боковые оковки
    [-1, 1].forEach(function (side) {
      ctx.fillStyle = metalGrad;
      ctx.beginPath();
      ctx.moveTo(side * halfW, lipY);
      ctx.lineTo(side * (halfW - strapW), lipY);
      ctx.lineTo(side * (botW - strapW), bodyBot);
      ctx.lineTo(side * botW, bodyBot);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = st.metalRim;
      ctx.lineWidth = Math.max(0.8, s * 0.01);
      ctx.stroke();
    });
    // Внутренние вертикальные стяжки
    [-0.46, 0.46].forEach(function (f) {
      ctx.fillStyle = metalGrad;
      ctx.beginPath();
      ctx.moveTo(halfW * f - strapW * 0.42, lipY);
      ctx.lineTo(halfW * f + strapW * 0.42, lipY);
      ctx.lineTo(botW * f + strapW * 0.42, bodyBot);
      ctx.lineTo(botW * f - strapW * 0.42, bodyBot);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = st.metalRim;
      ctx.lineWidth = Math.max(0.7, s * 0.009);
      ctx.stroke();
    });

    // Нижний металлический плинтус
    ctx.fillStyle = metalGrad;
    rr(ctx, -botW - s * 0.01, bodyBot - s * 0.052, botW * 2 + s * 0.02, s * 0.056, s * 0.02);
    ctx.fill();
    ctx.strokeStyle = st.metalRim;
    ctx.lineWidth = Math.max(0.9, s * 0.011);
    ctx.stroke();

    // Верхний обод корпуса
    ctx.fillStyle = metalGrad;
    rr(ctx, -halfW - s * 0.015, lipY - s * 0.02, w + s * 0.03, s * 0.055, s * 0.016);
    ctx.fill();
    ctx.strokeStyle = st.metalRim;
    ctx.lineWidth = Math.max(0.9, s * 0.011);
    ctx.stroke();

    // Заклёпки на нижних стяжках
    const rivR = Math.max(1.2, s * 0.016);
    [-0.46, 0.46].forEach(function (f) {
      drawRivet(ctx, lerp(halfW, botW, 0.32) * f, lipY + bodyH * 0.34, rivR, st);
      drawRivet(ctx, lerp(halfW, botW, 0.72) * f, lipY + bodyH * 0.72, rivR, st);
    });

    // 5. Закрытая / приоткрывающаяся сводчатая крышка (плавно исчезает по мере откидывания назад)
    if (open < 0.42) {
      const lidLift = open * s * 0.16;
      const lidTop = lipY - lidH - lidLift;
      const lidGrad = ctx.createLinearGradient(0, lidTop, 0, lipY - lidLift);
      lidGrad.addColorStop(0, st.woodTop);
      lidGrad.addColorStop(0.5, st.woodMid);
      lidGrad.addColorStop(1, st.woodDark);

      ctx.fillStyle = lidGrad;
      ctx.beginPath();
      ctx.moveTo(-halfW * 1.02, lipY - lidLift);
      ctx.bezierCurveTo(-halfW * 1.02, lidTop - s * 0.05, halfW * 1.02, lidTop - s * 0.05, halfW * 1.02, lipY - lidLift);
      ctx.closePath();
      ctx.fill();

      // Доски и блик на своде крышки
      ctx.strokeStyle = st.woodPlank;
      ctx.lineWidth = Math.max(1, s * 0.012);
      ctx.beginPath();
      ctx.moveTo(-halfW * 0.90, lipY - lidH * 0.52 - lidLift);
      ctx.quadraticCurveTo(0, lidTop + lidH * 0.25, halfW * 0.90, lipY - lidH * 0.52 - lidLift);
      ctx.stroke();

      // Верхний блик дерева
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.ellipse(0, lidTop + lidH * 0.24, halfW * 0.62, lidH * 0.14, 0, 0, TAU);
      ctx.fill();

      // Изогнутые металлические полосы через свод крышки
      [-0.46, 0.46].forEach(function (f) {
        const bx = halfW * f;
        ctx.strokeStyle = st.metalRim;
        ctx.lineWidth = strapW * 0.96;
        ctx.beginPath();
        ctx.moveTo(bx, lipY - lidLift);
        ctx.quadraticCurveTo(bx * 0.92, lidTop + s * 0.01, bx * 0.80, lidTop + lidH * 0.08);
        ctx.stroke();

        ctx.strokeStyle = metalGrad;
        ctx.lineWidth = strapW * 0.76;
        ctx.beginPath();
        ctx.moveTo(bx, lipY - lidLift);
        ctx.quadraticCurveTo(bx * 0.92, lidTop + s * 0.01, bx * 0.80, lidTop + lidH * 0.08);
        ctx.stroke();

        drawRivet(ctx, bx * 0.94, lipY - lidH * 0.44 - lidLift, rivR, st);
      });

      // Краевые металлические дуги и передний обод крышки
      ctx.strokeStyle = st.metalRim;
      ctx.lineWidth = Math.max(2.6, s * 0.044);
      ctx.beginPath();
      ctx.moveTo(-halfW * 1.02, lipY - lidLift);
      ctx.bezierCurveTo(-halfW * 1.02, lidTop - s * 0.05, halfW * 1.02, lidTop - s * 0.05, halfW * 1.02, lipY - lidLift);
      ctx.stroke();

      ctx.strokeStyle = metalGrad;
      ctx.lineWidth = Math.max(1.8, s * 0.028);
      ctx.stroke();

      // Световая щель перед взрывом крышки!
      if (a.seamGlow > 0.04) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const sg = ctx.createLinearGradient(-halfW, lipY, halfW, lipY);
        sg.addColorStop(0, 'rgba(' + st.glowCol + ',0)');
        sg.addColorStop(0.5, 'rgba(255,255,240,' + (a.seamGlow * 0.95).toFixed(3) + ')');
        sg.addColorStop(1, 'rgba(' + st.glowCol + ',0)');
        ctx.fillStyle = sg;
        ctx.fillRect(-halfW, lipY - s * 0.035, w, s * 0.07);
        ctx.restore();
      }
    }

    // 6. Центральный геральдический замок со сверкающим самоцветом
    const lockW = s * 0.18;
    const lockH = s * 0.21;
    const lockY = lipY - s * 0.045;
    ctx.fillStyle = metalGrad;
    ctx.beginPath();
    ctx.moveTo(-lockW * 0.5, lockY);
    ctx.lineTo(lockW * 0.5, lockY);
    ctx.lineTo(lockW * 0.46, lockY + lockH * 0.62);
    ctx.quadraticCurveTo(0, lockY + lockH * 1.08, 0, lockY + lockH * 1.08);
    ctx.quadraticCurveTo(0, lockY + lockH * 1.08, -lockW * 0.46, lockY + lockH * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = st.metalRim;
    ctx.lineWidth = Math.max(1.1, s * 0.015);
    ctx.stroke();

    // Самоцвет в верхней части замка
    const gemR = s * 0.052;
    const gemY = lockY + lockH * 0.42;
    const gg = ctx.createRadialGradient(-gemR * 0.3, gemY - gemR * 0.35, gemR * 0.1, 0, gemY, gemR);
    gg.addColorStop(0, st.gemLight);
    gg.addColorStop(0.45, st.gemMid);
    gg.addColorStop(1, st.gemDark);
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.moveTo(0, gemY - gemR);
    ctx.lineTo(gemR * 0.85, gemY);
    ctx.lineTo(0, gemY + gemR);
    ctx.lineTo(-gemR * 0.85, gemY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = st.metalRim;
    ctx.lineWidth = Math.max(0.7, s * 0.008);
    ctx.stroke();

    // Яркий блик на самоцвете
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(-gemR * 0.22, gemY - gemR * 0.28, gemR * 0.24, 0, TAU);
    ctx.fill();

    // Замочная скважина под самоцветом
    ctx.fillStyle = '#1b1108';
    ctx.beginPath();
    ctx.arc(0, lockY + lockH * 0.74, s * 0.016, 0, TAU);
    ctx.fill();
    ctx.fillRect(-s * 0.009, lockY + lockH * 0.74, s * 0.018, s * 0.036);

    ctx.restore(); // конец трансформации сундука

    // 7. Декоративные звёздные блики на закрытом сундуке + взрывные частицы при открытии
    if (!a.particles || !a.particles.length) {
      drawStar(ctx, -halfW * 0.56, -lidH * 0.78, s * 0.068, 0.2, '#fffef5', 0.82);
      drawStar(ctx, halfW * 0.64, -s * 0.04, s * 0.046, 0.5, st.sparkCols[1], 0.72);
    } else {
      for (let i = 0; i < a.particles.length; i++) {
        const pt = a.particles[i];
        const px = pt.x * s * 0.95;
        const py = pt.y * s * 0.95 - s * 0.06;
        const pr = pt.r * s;
        if (pt.kind === 'star') {
          drawStar(ctx, px, py, pr, pt.rot, pt.col, pt.alpha);
        } else if (pt.kind === 'coin') {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(pt.rot);
          ctx.globalAlpha = pt.alpha;
          ctx.fillStyle = pt.col;
          ctx.beginPath();
          ctx.ellipse(0, 0, pr, pr * Math.max(0.32, Math.abs(Math.cos(pt.rot * 1.4))), 0, 0, TAU);
          ctx.fill();
          ctx.strokeStyle = 'rgba(120,75,10,0.65)';
          ctx.lineWidth = Math.max(0.8, pr * 0.16);
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.save();
          ctx.globalAlpha = pt.alpha;
          ctx.fillStyle = pt.col;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, TAU);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    ctx.restore();
  }

  /* ------------------------------ кэш картинок сундуков ------------------------------ */
  const URL_CACHE = {};
  function chestDataUrl(kind, w, h, opts) {
    const W = w || 168, H = h || 128;
    const opened = opts && opts.open ? 1 : 0;
    const key = (kind || 'gold') + ':' + W + 'x' + H + ':' + opened;
    if (URL_CACHE[key]) return URL_CACHE[key];
    if (typeof document === 'undefined' || !document.createElement) return '';
    const dpr = 2;
    const c = document.createElement('canvas');
    c.width = W * dpr;
    c.height = H * dpr;
    const ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    const anim = opened ? computeOpenState(0.88, kind, 0) : null;
    drawChest(ctx, W * 0.5, H * 0.58, Math.min(W, H) * 0.94, kind, anim);
    const url = c.toDataURL('image/png');
    URL_CACHE[key] = url;
    return url;
  }

  /* ------------------------------ живая анимация открытия сундука ------------------------------ */
  let activeRaf = 0;
  function closeAnimation() {
    if (activeRaf) { cancelAnimationFrame(activeRaf); activeRaf = 0; }
    const ov = typeof document !== 'undefined' && document.getElementById('chest-anim-ov');
    if (ov) ov.classList.remove('show');
  }

  function ensureOverlay() {
    let ov = document.getElementById('chest-anim-ov');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'chest-anim-ov';
    ov.innerHTML =
      '<div class="ca-box">' +
        '<h3 class="ca-title"></h3>' +
        '<div class="ca-stage"><canvas class="ca-cv" width="680" height="460"></canvas><div class="ca-hint">Нажмите, чтобы пропустить</div></div>' +
        '<div class="ca-loot"></div>' +
        '<div class="ca-actions"><button type="button" class="btn gold big ca-done">Забрать награду</button></div>' +
      '</div>';
    document.body.appendChild(ov);
    return ov;
  }

  /**
   * Запускает полноэкранную анимацию открытия сундука поверх текущего окна.
   * @param {{ kind?: string, title?: string, count?: number, lootHtml?: string, onClose?: Function }} opts
   */
  function openAnimation(opts) {
    if (typeof document === 'undefined') return;
    const o = opts || {};
    const kind = o.kind || 'gold';
    const st = styleOf(kind);
    const ov = ensureOverlay();
    const titleEl = ov.querySelector('.ca-title');
    const cv = ov.querySelector('.ca-cv');
    const hintEl = ov.querySelector('.ca-hint');
    const lootEl = ov.querySelector('.ca-loot');
    const doneBtn = ov.querySelector('.ca-done');

    const baseTitle = o.title || st.name;
    titleEl.textContent = o.count && o.count > 1 ? (baseTitle + ' ×' + o.count) : baseTitle;
    lootEl.innerHTML = o.lootHtml || '';
    lootEl.classList.remove('show');
    doneBtn.style.visibility = 'hidden';
    hintEl.style.opacity = '1';

    ov.dataset.kind = kind;
    ov.classList.add('show');

    const ctx = cv.getContext('2d');
    const W = 340, H = 230;
    const dpr = 2;
    cv.width = W * dpr;
    cv.height = H * dpr;

    const DUR = 1280; // мс до полного раскрытия
    let startTs = performance.now();
    let skipped = false;
    let lootShown = false;

    const revealLoot = function () {
      if (lootShown) return;
      lootShown = true;
      lootEl.classList.add('show');
      doneBtn.style.visibility = 'visible';
      hintEl.style.opacity = '0';
      if (window.Warriors && window.Warriors.mount) window.Warriors.mount(lootEl);
    };

    const finish = function () {
      closeAnimation();
      if (typeof o.onClose === 'function') o.onClose();
    };

    doneBtn.onclick = finish;
    ov.onclick = function (e) {
      if (e.target === ov) {
        if (lootShown) finish();
        else { skipped = true; startTs = performance.now() - DUR; revealLoot(); }
      }
    };
    cv.onclick = function () {
      if (!lootShown) {
        skipped = true;
        startTs = performance.now() - DUR;
        revealLoot();
      }
    };

    if (activeRaf) cancelAnimationFrame(activeRaf);
    const frame = function (now) {
      if (!ov.classList.contains('show')) { activeRaf = 0; return; }
      const elapsed = now - startTs;
      const progress = skipped ? 1 : Math.min(1, elapsed / DUR);
      const idleSec = elapsed > DUR ? (elapsed - DUR) / 1000 : 0;
      const state = computeOpenState(progress, kind, idleSec);
      if (state.showLoot) revealLoot();

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      drawChest(ctx, W * 0.5, H * 0.60, 152, kind, state);

      activeRaf = requestAnimationFrame(frame);
    };
    activeRaf = requestAnimationFrame(frame);
  }

  return {
    CHEST_STYLES: CHEST_STYLES,
    styleOf: styleOf,
    computeParticles: computeParticles,
    computeOpenState: computeOpenState,
    drawChest: drawChest,
    chestDataUrl: chestDataUrl,
    openAnimation: openAnimation,
    closeAnimation: closeAnimation
  };
});
