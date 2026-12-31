/*
 * Королевства — детализированная графика карты мира (кэшированные спрайты).
 * Города игроков (3 тира), все 5 ресурсных объектов, лагеря и крепости варваров,
 * а также объёмный декор биомов (хвойные/лиственные леса, альпийские и пустынные горы,
 * пальмы оазисов, песчаные месы, кактусы) + оптимизированные анимации для мобильных.
 */
(function () {
  'use strict';
  const A = window.Art;
  const T = A._ || {};
  const DPR = T.DPR || (typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1);

  // Вспомогательные функции
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function shade(hex, f) {
    if (!hex || hex[0] !== '#') return hex || '#888888';
    const n = parseInt(hex.slice(1), 16);
    const r = clamp(Math.round(((n >> 16) & 255) * f), 0, 255);
    const g = clamp(Math.round(((n >> 8) & 255) * f), 0, 255);
    const b = clamp(Math.round((n & 255) * f), 0, 255);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  // Кэш радиальных пятен свечения (вместо createRadialGradient каждый кадр — критично для FPS на телефонах!)
  const glowCache = new Map();
  function getGlowStamp(rgbStr) {
    if (glowCache.has(rgbStr)) return glowCache.get(rgbStr);
    const sz = 48;
    const c = document.createElement('canvas');
    c.width = sz; c.height = sz;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(sz / 2, sz / 2, 1, sz / 2, sz / 2, sz / 2);
    gr.addColorStop(0, 'rgba(' + rgbStr + ',0.95)');
    gr.addColorStop(0.45, 'rgba(' + rgbStr + ',0.38)');
    gr.addColorStop(1, 'rgba(' + rgbStr + ',0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, sz, sz);
    glowCache.set(rgbStr, c);
    return c;
  }

  function drawGlow(ctx, x, y, r, rgbStr, alpha) {
    const stamp = getGlowStamp(rgbStr);
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.drawImage(stamp, x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }

  // Изометрический мини-блок для чёткой архитектуры карты мира
  function isoBox(ctx, cx, cy, hw, hd, h, colTop, colL, colR, stroke) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - h - hd);
    ctx.lineTo(cx + hw, cy - h);
    ctx.lineTo(cx, cy - h + hd);
    ctx.lineTo(cx - hw, cy - h);
    ctx.closePath();
    ctx.fillStyle = colTop; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 0.7; ctx.stroke(); }

    ctx.beginPath();
    ctx.moveTo(cx - hw, cy - h);
    ctx.lineTo(cx, cy - h + hd);
    ctx.lineTo(cx, cy + hd);
    ctx.lineTo(cx - hw, cy);
    ctx.closePath();
    ctx.fillStyle = colL; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 0.7; ctx.stroke(); }

    ctx.beginPath();
    ctx.moveTo(cx + hw, cy - h);
    ctx.lineTo(cx, cy - h + hd);
    ctx.lineTo(cx, cy + hd);
    ctx.lineTo(cx + hw, cy);
    ctx.closePath();
    ctx.fillStyle = colR; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 0.7; ctx.stroke(); }
  }

  // Мини-башня (цилиндр + зубцы или коническая крыша)
  function drawMiniTower(ctx, x, y, r, h, wallCol, roofCol, hasSpire) {
    const wg = ctx.createLinearGradient(x - r, y, x + r, y);
    wg.addColorStop(0, shade(wallCol, 1.12));
    wg.addColorStop(0.55, wallCol);
    wg.addColorStop(1, shade(wallCol, 0.72));
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.48, 0, 0, Math.PI);
    ctx.lineTo(x - r, y - h);
    ctx.ellipse(x, y - h, r, r * 0.48, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(32,26,20,0.45)'; ctx.lineWidth = 0.7; ctx.stroke();

    // Бойница
    ctx.fillStyle = '#2d251e';
    ctx.fillRect(x - 1, y - h * 0.65, 2, 4);

    if (roofCol) {
      const rg = ctx.createLinearGradient(x - r - 2, y - h, x + r + 2, y - h);
      rg.addColorStop(0, shade(roofCol, 1.15));
      rg.addColorStop(1, shade(roofCol, 0.72));
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(x, y - h - r * 1.85);
      ctx.lineTo(x + r + 2.2, y - h + 0.5);
      ctx.ellipse(x, y - h + 0.5, r + 2.2, (r + 2.2) * 0.46, 0, 0, Math.PI);
      ctx.lineTo(x - r - 2.2, y - h + 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(30,20,14,0.45)'; ctx.lineWidth = 0.7; ctx.stroke();
      if (hasSpire) {
        ctx.strokeStyle = '#f0cb5a'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(x, y - h - r * 1.85); ctx.lineTo(x, y - h - r * 1.85 - 5.5); ctx.stroke();
      }
    } else {
      // Зубчатый парапет
      ctx.fillStyle = shade(wallCol, 1.06);
      ctx.beginPath(); ctx.ellipse(x, y - h, r + 1.2, (r + 1.2) * 0.48, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = shade(wallCol, 0.78);
      ctx.beginPath(); ctx.ellipse(x, y - h, r - 1.2, (r - 1.2) * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Мини-домик с двускатной крышей для городских кварталов
  function drawMiniHouse(ctx, x, y, w, h, wallCol, roofCol, warmWin) {
    const hw = w * 0.5, hd = w * 0.28;
    isoBox(ctx, x, y, hw, hd, h, wallCol, shade(wallCol, 0.96), shade(wallCol, 0.78), 'rgba(38,28,18,0.35)');
    // Крыша
    const ry = y - h, rh = w * 0.46;
    ctx.beginPath();
    ctx.moveTo(x - hw * 0.45, ry - rh - hd * 0.4);
    ctx.lineTo(x + hw * 0.45, ry - rh + hd * 0.4);
    ctx.lineTo(x, ry + hd + 1.5);
    ctx.lineTo(x - hw - 1.5, ry + 0.5);
    ctx.closePath();
    ctx.fillStyle = shade(roofCol, 1.08); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - hw * 0.45, ry - rh - hd * 0.4);
    ctx.lineTo(x + hw * 0.45, ry - rh + hd * 0.4);
    ctx.lineTo(x + hw + 1.5, ry + 0.5);
    ctx.lineTo(x, ry - hd - 1);
    ctx.closePath();
    ctx.fillStyle = shade(roofCol, 0.76); ctx.fill();
    if (warmWin) {
      ctx.fillStyle = '#f8d274';
      ctx.fillRect(x - hw * 0.58, y - h * 0.55, 2.2, 2.5);
      ctx.fillRect(x + hw * 0.25, y - h * 0.52, 2.2, 2.5);
    }
  }

  /* ============================== декор биомов карты мира ============================== */
  function drawTree(ctx, x, y, s, kind, v) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // Мягкая тень на земле
    ctx.fillStyle = 'rgba(14,24,10,0.28)';
    ctx.beginPath(); ctx.ellipse(3.5, 1.5, 11.5, 4.8, 0, 0, Math.PI * 2); ctx.fill();

    if (kind === 'pine' || kind === 'snow_tree') {
      const snow = kind === 'snow_tree';
      // Ствол
      ctx.fillStyle = '#5a3a1e';
      ctx.fillRect(-2.1, -6, 4.2, 7.5);
      // 4 яруса пышной ели с освещением слева-сверху
      const cDark = snow ? '#2e5248' : (v % 2 === 0 ? '#1f4922' : '#255228');
      const cMid = snow ? '#3f6d60' : (v % 2 === 0 ? '#2f6530' : '#377035');
      const cLit = snow ? '#d8e7f0' : '#4f8b42';
      for (let i = 0; i < 4; i++) {
        const w = 13 - i * 2.5;
        const yb = -4 - i * 6.8;
        const yt = yb - 11.5 + i * 0.9;
        // Тёмная правая половина
        ctx.fillStyle = cDark;
        ctx.beginPath();
        ctx.moveTo(0, yt);
        ctx.lineTo(w, yb);
        ctx.quadraticCurveTo(w * 0.35, yb + 2.6, 0, yb + 1.8);
        ctx.closePath(); ctx.fill();
        // Светлая левая половина
        ctx.fillStyle = cMid;
        ctx.beginPath();
        ctx.moveTo(0, yt);
        ctx.lineTo(-w, yb);
        ctx.quadraticCurveTo(-w * 0.35, yb + 2.6, 0, yb + 1.8);
        ctx.closePath(); ctx.fill();
        // Солнечный край или снежная шапка
        ctx.fillStyle = cLit;
        ctx.beginPath();
        ctx.moveTo(0, yt);
        ctx.lineTo(-w * (snow ? 0.88 : 0.65), yb - (snow ? 1.5 : 1.0));
        if (snow) {
          ctx.quadraticCurveTo(0, yb - 0.2, w * 0.82, yb - 1.8);
        } else {
          ctx.lineTo(-w * 0.12, yb - 1.2);
        }
        ctx.closePath(); ctx.fill();
      }
    } else if (kind === 'palm') {
      // Изогнутый ствол финиковой пальмы оазиса
      const bend = (v % 2 === 0 ? 1 : -1) * 5.5;
      ctx.strokeStyle = '#7c5730'; ctx.lineWidth = 3.8; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 1);
      ctx.quadraticCurveTo(bend * 0.85, -13, bend, -26);
      ctx.stroke();
      // Светлые кольца коры
      ctx.strokeStyle = '#a57c4b'; ctx.lineWidth = 1.2;
      for (let k = 1; k <= 5; k++) {
        const t = k / 6;
        const px = bend * (2 * (1 - t) * t * 0.85 + t * t);
        const py = 1 * (1 - t) * (1 - t) - 26 * t * (2 - t);
        ctx.beginPath(); ctx.moveTo(px - 1.6, py); ctx.lineTo(px + 1.6, py); ctx.stroke();
      }
      // Гроздь фиников
      ctx.fillStyle = '#c8832b';
      ctx.beginPath(); ctx.arc(bend - 2, -24.5, 2.2, 0, Math.PI * 2); ctx.arc(bend + 2.2, -24.2, 2.0, 0, Math.PI * 2); ctx.fill();
      // 7 раскидистых веерных листьев пальмы
      const fronds = [-2.55, -2.05, -1.5, -0.85, -0.35, 0.25, 0.72];
      for (let i = 0; i < fronds.length; i++) {
        const a = fronds[i];
        const len = 13.5 + (i % 2) * 3.5;
        const ex = bend + Math.cos(a) * len;
        const ey = -26 + Math.sin(a) * len * 0.65 + 4.8;
        const mx = bend + Math.cos(a) * len * 0.55;
        const my = -26 + Math.sin(a) * len * 0.65 - 2.2;
        ctx.strokeStyle = i % 2 === 0 ? '#3f8334' : '#569c3e';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(bend, -26);
        ctx.quadraticCurveTo(mx, my, ex, ey);
        ctx.stroke();
        ctx.strokeStyle = '#7cc152'; ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(bend, -26);
        ctx.quadraticCurveTo(mx, my - 0.8, ex, ey - 0.5);
        ctx.stroke();
      }
    } else if (kind === 'birch') {
      // Белоствольная берёза
      ctx.fillStyle = '#e7e4dc';
      ctx.beginPath(); ctx.moveTo(-2, 1); ctx.lineTo(-1.3, -15); ctx.lineTo(1.3, -15); ctx.lineTo(2, 1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#33312c';
      ctx.fillRect(-1.5, -4, 2.4, 1); ctx.fillRect(-0.5, -9, 2.0, 1); ctx.fillRect(-1.2, -13, 1.8, 1);
      const puffs = [[-5, -18, 6.2, '#5a9136'], [5.2, -17, 5.8, '#4a7f2c'], [0, -24, 7.2, '#78b045'], [-3.5, -25, 4.5, '#99c95a']];
      for (let i = 0; i < puffs.length; i++) {
        ctx.fillStyle = puffs[i][3];
        ctx.beginPath(); ctx.arc(puffs[i][0], puffs[i][1], puffs[i][2], 0, Math.PI * 2); ctx.fill();
      }
    } else {
      // Живописный дуб или осеннее золотое дерево
      const aut = kind === 'autumn';
      ctx.fillStyle = '#5c3c20';
      ctx.beginPath(); ctx.moveTo(-3.2, 1.5); ctx.lineTo(-2.1, -13); ctx.lineTo(2.1, -13); ctx.lineTo(3.2, 1.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7b532f';
      ctx.fillRect(-2.1, -12, 1.6, 12.5);
      const c1 = aut ? '#9e4c1f' : '#2d5c24';
      const c2 = aut ? '#c86f24' : '#3f792f';
      const c3 = aut ? '#e49d34' : '#58973c';
      const c4 = aut ? '#f5c758' : '#7bb850';
      const puffs = [
        [5.5, -16, 7.6, c1], [-5.8, -16.5, 7.8, c2], [0, -14.5, 8.2, c2],
        [3.6, -22, 6.8, c2], [-3.8, -23, 7.4, c3], [0, -26.5, 6.8, c3],
        [-3.2, -26.8, 4.2, c4]
      ];
      for (let i = 0; i < puffs.length; i++) {
        ctx.fillStyle = puffs[i][3];
        ctx.beginPath(); ctx.arc(puffs[i][0], puffs[i][1], puffs[i][2], 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawMountain(ctx, x, y, s, desert, v) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    const variant = ((v || 0) % 4 + 4) % 4;

    // Глубокая тень массива
    ctx.fillStyle = 'rgba(20,22,28,0.22)';
    ctx.beginPath(); ctx.ellipse(5, 5, 35, 13, 0, 0, Math.PI * 2); ctx.fill();

    // 4 разных силуэта горных хребтов, чтобы горные цепи выглядели естественно, а не «штампом»
    const layouts = [
      // 0: Высокий центральный альпийский пик с двумя плечами
      [{ ox: -16, oy: 2, w: 19, h: 28 }, { ox: 15, oy: 3, w: 18, h: 24 }, { ox: -1, oy: 1, w: 26, h: 48 }],
      // 1: Асимметричный двуглавый гребень (левый выше, правый — утёс)
      [{ ox: 13, oy: 2, w: 22, h: 36 }, { ox: -11, oy: 1, w: 24, h: 43 }, { ox: -22, oy: 4, w: 15, h: 20 }],
      // 2: Широкий скальный массив с правым шпилем и уступом
      [{ ox: -13, oy: 2, w: 23, h: 32 }, { ox: 9, oy: 1, w: 25, h: 46 }, { ox: 23, oy: 4, w: 14, h: 21 }],
      // 3: Пологий предгорный хребет (ниже, меньше снега — создаёт глубину цепи)
      [{ ox: -14, oy: 3, w: 21, h: 24 }, { ox: 14, oy: 3, w: 20, h: 22 }, { ox: 2, oy: 2, w: 24, h: 33 }]
    ];
    const peaks = layouts[variant];
    const toneShift = variant === 1 ? 0.94 : variant === 2 ? 1.05 : variant === 3 ? 0.9 : 1.0;

    for (let i = 0; i < peaks.length; i++) {
      const pk = peaks[i];
      const px = pk.ox, py = pk.oy, w = pk.w, h = pk.h;
      const litCol = shade(desert ? '#d19a5d' : '#949b9f', toneShift);
      const midCol = shade(desert ? '#b57b42' : '#737b82', toneShift);
      const shdCol = shade(desert ? '#7d4d27' : '#4a525c', toneShift);
      const crestCol = desert ? '#f0cf95' : '#f1f6fa';
      const crestShd = desert ? '#d5a86b' : '#c6d5e3';

      // Освещённый левый склон
      ctx.fillStyle = litCol;
      ctx.beginPath();
      ctx.moveTo(px - w, py + 4);
      ctx.lineTo(px - w * 0.44, py - h * 0.56);
      ctx.lineTo(px, py - h);
      ctx.lineTo(px + w * 0.08, py + 5);
      ctx.closePath(); ctx.fill();

      // Затенённый правый склон
      ctx.fillStyle = shdCol;
      ctx.beginPath();
      ctx.moveTo(px, py - h);
      ctx.lineTo(px + w * 0.46, py - h * 0.50);
      ctx.lineTo(px + w, py + 4);
      ctx.lineTo(px + w * 0.06, py + 5);
      ctx.closePath(); ctx.fill();

      // Средняя грань гребня
      ctx.fillStyle = midCol;
      ctx.beginPath();
      ctx.moveTo(px, py - h);
      ctx.lineTo(px - w * 0.14, py - h * 0.36);
      ctx.lineTo(px + w * 0.10, py + 4);
      ctx.closePath(); ctx.fill();

      // Снежная шапка только на достаточно высоких пиках (естественная снеговая линия!)
      const hasSnow = !desert ? h >= 30 : i === 2;
      if (hasSnow) {
        const sf = desert ? 0.24 : (h > 42 ? 0.40 : 0.28);
        ctx.fillStyle = crestCol;
        ctx.beginPath();
        ctx.moveTo(px, py - h);
        ctx.lineTo(px - w * sf, py - h * (1 - sf) + 2);
        ctx.lineTo(px - w * sf * 0.32, py - h * (1 - sf) + 5.5);
        ctx.lineTo(px + w * 0.04, py - h * (1 - sf) + 1);
        ctx.closePath(); ctx.fill();

        ctx.fillStyle = crestShd;
        ctx.beginPath();
        ctx.moveTo(px, py - h);
        ctx.lineTo(px + w * sf * 0.9, py - h * (1 - sf) + 2);
        ctx.lineTo(px + w * sf * 0.32, py - h * (1 - sf) + 5.5);
        ctx.lineTo(px + w * 0.04, py - h * (1 - sf) + 1);
        ctx.closePath(); ctx.fill();
      }

      if (desert) {
        ctx.strokeStyle = 'rgba(110,60,26,0.34)'; ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(px - w * 0.65, py - h * 0.25); ctx.lineTo(px + w * 0.55, py - h * 0.22);
        ctx.moveTo(px - w * 0.45, py - h * 0.48); ctx.lineTo(px + w * 0.38, py - h * 0.46);
        ctx.stroke();
      }
    }

    // Осыпь камней у подножия
    ctx.fillStyle = desert ? '#b9854a' : '#6b7278';
    ctx.beginPath(); ctx.ellipse(-10, 5, 5, 2.5, 0.2, 0, Math.PI * 2); ctx.ellipse(12, 6, 4.5, 2.2, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawDecor(ctx, x, y, kind, s, v) {
    if (kind === 'pine' || kind === 'oak' || kind === 'birch' || kind === 'autumn' || kind === 'snow_tree' || kind === 'palm') {
      drawTree(ctx, x, y, s, kind, v || 0);
      return;
    }
    if (kind === 'mount' || kind === 'mount_desert') {
      drawMountain(ctx, x, y, s, kind === 'mount_desert', v || 0);
      return;
    }
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (kind === 'mesa') {
      // Пустынная столовая скала (меса) из красного песчаника
      ctx.fillStyle = 'rgba(72,44,18,0.26)';
      ctx.beginPath(); ctx.ellipse(3, 4, 21, 8, 0, 0, Math.PI * 2); ctx.fill();
      // Склон левый (освещённый)
      ctx.fillStyle = '#cf8f4e';
      ctx.beginPath();
      ctx.moveTo(-18, 3); ctx.lineTo(-12, -16); ctx.lineTo(4, -14); ctx.lineTo(2, 5); ctx.closePath(); ctx.fill();
      // Склон правый (в тени)
      ctx.fillStyle = '#965a2a';
      ctx.beginPath();
      ctx.moveTo(4, -14); ctx.lineTo(13, -16); ctx.lineTo(18, 3); ctx.lineTo(2, 5); ctx.closePath(); ctx.fill();
      // Плоская вершина
      ctx.fillStyle = '#e7bc7a';
      ctx.beginPath();
      ctx.moveTo(-12, -16); ctx.lineTo(0, -20); ctx.lineTo(13, -16); ctx.lineTo(4, -14); ctx.closePath(); ctx.fill();
      // Горизонтальные пласты породы
      ctx.strokeStyle = 'rgba(105,54,22,0.38)'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-15, -4); ctx.lineTo(15, -4);
      ctx.moveTo(-13, -10); ctx.lineTo(13, -10);
      ctx.stroke();
    } else if (kind === 'sand_rock') {
      ctx.fillStyle = 'rgba(80,52,22,0.24)';
      ctx.beginPath(); ctx.ellipse(2, 3, 10, 4.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c88c4c';
      ctx.beginPath(); ctx.moveTo(-9, 2); ctx.lineTo(-5, -8); ctx.lineTo(3, -10); ctx.lineTo(9, 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#935b2a';
      ctx.beginPath(); ctx.moveTo(3, -10); ctx.lineTo(9, 2); ctx.lineTo(1, 3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8c182';
      ctx.beginPath(); ctx.moveTo(-5, -8); ctx.lineTo(3, -10); ctx.lineTo(0, -4); ctx.closePath(); ctx.fill();
    } else if (kind === 'cactus') {
      ctx.fillStyle = 'rgba(70,48,20,0.24)';
      ctx.beginPath(); ctx.ellipse(1.5, 1.5, 5.5, 2.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#387638'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 1); ctx.lineTo(0, -14); ctx.stroke();
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -6); ctx.quadraticCurveTo(-5.5, -6, -5.5, -10.5);
      ctx.moveTo(0, -8.5); ctx.quadraticCurveTo(5, -8.5, 5, -12.5);
      ctx.stroke();
      ctx.strokeStyle = '#5fa450'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-0.8, -1); ctx.lineTo(-0.8, -13.5); ctx.stroke();
      // Маленький пустынный цветок на макушке
      if (v % 3 === 0) {
        ctx.fillStyle = '#f2cf4e';
        ctx.beginPath(); ctx.arc(0, -15.2, 1.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (kind === 'desert_bush') {
      ctx.fillStyle = 'rgba(72,50,20,0.2)';
      ctx.beginPath(); ctx.ellipse(1, 1.5, 6.5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7d7a42'; ctx.lineWidth = 1.4;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(0, 1); ctx.quadraticCurveTo(i * 2.2, -3, i * 3.4, -5.5 + Math.abs(i) * 0.8); ctx.stroke();
      }
      ctx.fillStyle = '#9aa057';
      ctx.beginPath(); ctx.arc(-3, -4.5, 2.2, 0, Math.PI * 2); ctx.arc(2.6, -4.8, 2.0, 0, Math.PI * 2); ctx.arc(0, -6, 2.4, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'rock') {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath(); ctx.ellipse(1.5, 2.2, 8.5, 3.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8b9092';
      ctx.beginPath(); ctx.moveTo(-7.5, 1.5); ctx.lineTo(-4.5, -5.8); ctx.lineTo(2.5, -7); ctx.lineTo(8, 1.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#62686c';
      ctx.beginPath(); ctx.moveTo(2.5, -7); ctx.lineTo(8, 1.5); ctx.lineTo(1, 2.4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b4b9bc';
      ctx.beginPath(); ctx.moveTo(-4.5, -5.8); ctx.lineTo(2.5, -7); ctx.lineTo(0, -3); ctx.closePath(); ctx.fill();
    } else if (kind === 'bush') {
      ctx.fillStyle = 'rgba(18,32,12,0.22)';
      ctx.beginPath(); ctx.ellipse(1.5, 1.8, 7.5, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2d5c24';
      ctx.beginPath(); ctx.arc(3, -2.5, 4.4, 0, Math.PI * 2); ctx.arc(-3, -2.5, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#478234';
      ctx.beginPath(); ctx.arc(0, -4.5, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6ba649';
      ctx.beginPath(); ctx.arc(-1.8, -5.6, 2.6, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'flowers') {
      const cols = ['#f4e058', '#f5f2e8', '#df7b96', '#8ec4f5'];
      ctx.fillStyle = '#4f8532';
      ctx.beginPath(); ctx.ellipse(0, 0, 7.5, 3.4, 0, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = cols[(i + (v || 0)) % cols.length];
        ctx.beginPath(); ctx.arc((i - 2.5) * 2.4, Math.sin(i * 2.1) * 2.2 - 1, 1.45, 0, Math.PI * 2); ctx.fill();
      }
    } else if (kind === 'reeds') {
      ctx.strokeStyle = '#537b30'; ctx.lineWidth = 1.25;
      for (let i = -3; i <= 3; i++) {
        const h = 8 + (Math.abs(i) % 2) * 3;
        ctx.beginPath(); ctx.moveTo(i * 2.1, 1); ctx.quadraticCurveTo(i * 2.5 + 1.2, -h * 0.5, i * 2.8 + 1.8, -h); ctx.stroke();
        if (Math.abs(i) <= 1) {
          ctx.fillStyle = '#633c1e';
          ctx.beginPath(); ctx.ellipse(i * 2.8 + 1.8, -h + 1.5, 1.3, 2.5, 0.12, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  /* ============================== кэшируемые спрайты объектов карты ============================== */
  const mapCache = new Map();
  function cachedCrop(key, w, h, ox, oy, drawFn) {
    if (mapCache.has(key)) return mapCache.get(key);
    const c = document.createElement('canvas'); c.width = w * DPR; c.height = h * DPR;
    const ctx = c.getContext('2d'); ctx.scale(DPR, DPR); ctx.translate(ox, oy);
    drawFn(ctx);
    const spr = A.cropSprite({ canvas: c, ox: ox, oy: oy, w: w, h: h });
    mapCache.set(key, spr); return spr;
  }

  const decorCache = new Map();
  A.mapDecor = function (kind, v) {
    const k = kind + '|' + ((v || 0) % 4);
    if (decorCache.has(k)) return decorCache.get(k);
    const big = kind === 'mount' || kind === 'mount_desert';
    const med = kind === 'mesa' || kind === 'palm' || kind === 'pine' || kind === 'oak' || kind === 'snow_tree' || kind === 'birch' || kind === 'autumn';
    const W = big ? 96 : med ? 54 : 36;
    const H = big ? 76 : med ? 56 : 32;
    const ox = W / 2, oy = big ? 58 : med ? 46 : 24;
    const c = document.createElement('canvas'); c.width = W * DPR; c.height = H * DPR;
    const ctx = c.getContext('2d'); ctx.scale(DPR, DPR);
    drawDecor(ctx, ox, oy, kind, 1, v || 0);
    const spr = A.cropSprite({ canvas: c, ox: ox, oy: oy, w: W, h: H });
    decorCache.set(k, spr); return spr;
  };

  /* -------------------- 1. Лагерь варваров (3 тира) -------------------- */
  function barbSprite(lvl) {
    const tier = lvl >= 26 ? 2 : lvl >= 11 ? 1 : 0;
    const spr = cachedCrop('barb|' + tier, 168, 134, 84, 96, function (ctx) {
      // Выжженная утоптанная поляна лагеря
      const bg = ctx.createRadialGradient(0, 4, 6, 0, 6, 62);
      bg.addColorStop(0, '#5a432f');
      bg.addColorStop(0.65, '#765c40');
      bg.addColorStop(1, 'rgba(92,74,48,0)');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.ellipse(0, 6, 62, 29, 0, 0, Math.PI * 2); ctx.fill();

      // Задняя дуга заострённого частокола с костяными навершиями
      const posts = tier === 0 ? 11 : tier === 1 ? 15 : 19;
      for (let i = 0; i < posts; i++) {
        const a = Math.PI * 0.96 + (i / (posts - 1)) * Math.PI * 1.08;
        const px = Math.cos(a) * (47 + tier * 3);
        const py = Math.sin(a) * (22 + tier * 1.5) + 4;
        const ph = 15 + (i % 3) * 2.5 + tier * 2;
        ctx.fillStyle = i % 2 === 0 ? '#5b3c22' : '#4a301a';
        ctx.beginPath();
        ctx.moveTo(px - 2.3, py); ctx.lineTo(px - 2.0, py - ph + 4);
        ctx.lineTo(px, py - ph); ctx.lineTo(px + 2.0, py - ph + 4);
        ctx.lineTo(px + 2.3, py); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(26,16,8,0.45)'; ctx.lineWidth = 0.6; ctx.stroke();
      }

      // Варварские шатры / кожаные юрты с племенными красными полосами
      function drawYurt(tx, ty, r, h, primary) {
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath(); ctx.ellipse(tx + 2, ty + 3, r + 3, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
        // Основание из шкур
        const bodyG = ctx.createLinearGradient(tx - r, ty, tx + r, ty);
        bodyG.addColorStop(0, primary ? '#b98f5c' : '#a88154');
        bodyG.addColorStop(0.6, '#8b653c');
        bodyG.addColorStop(1, '#5e4225');
        ctx.fillStyle = bodyG;
        ctx.beginPath();
        ctx.moveTo(tx - r, ty);
        ctx.lineTo(tx - r * 0.85, ty - h * 0.45);
        ctx.lineTo(tx, ty - h);
        ctx.lineTo(tx + r * 0.85, ty - h * 0.45);
        ctx.lineTo(tx + r, ty);
        ctx.quadraticCurveTo(tx, ty + r * 0.46, tx - r, ty);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#3c2614'; ctx.lineWidth = 0.9; ctx.stroke();
        // Багровый боевой орнамент и стяжка
        ctx.fillStyle = '#99241f';
        ctx.beginPath();
        ctx.moveTo(tx - r * 0.78, ty - h * 0.45);
        ctx.lineTo(tx, ty - h * 0.72);
        ctx.lineTo(tx + r * 0.78, ty - h * 0.45);
        ctx.lineTo(tx + r * 0.85, ty - h * 0.3);
        ctx.lineTo(tx, ty - h * 0.56);
        ctx.lineTo(tx - r * 0.85, ty - h * 0.3);
        ctx.closePath(); ctx.fill();
        // Входной полог
        ctx.fillStyle = '#24160c';
        ctx.beginPath();
        ctx.moveTo(tx - r * 0.28, ty + r * 0.18);
        ctx.lineTo(tx, ty - h * 0.34);
        ctx.lineTo(tx + r * 0.28, ty + r * 0.18);
        ctx.closePath(); ctx.fill();
        // Перекрещенные костяные рога/шесты на вершине
        ctx.strokeStyle = '#e5dcc2'; ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(tx - 4, ty - h - 4); ctx.lineTo(tx + 3, ty - h + 3);
        ctx.moveTo(tx + 4, ty - h - 4); ctx.lineTo(tx - 3, ty - h + 3);
        ctx.stroke();
      }

      drawYurt(-24, -4, 15 + tier * 1.5, 25 + tier * 3, true);
      drawYurt(23, -6, 14 + tier * 1.2, 23 + tier * 2.5, false);
      if (tier >= 1) drawYurt(1, -18, 17 + tier * 1.6, 30 + tier * 3, true);

      // Тотем с черепом и багровым знаменем
      const totX = -4, totY = 8;
      ctx.strokeStyle = '#482d16'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(totX - 28, totY + 4); ctx.lineTo(totX - 28, totY - 26); ctx.stroke();
      ctx.fillStyle = '#b4231d';
      ctx.beginPath(); ctx.moveTo(totX - 27, totY - 24); ctx.lineTo(totX - 14, totY - 20); ctx.lineTo(totX - 27, totY - 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#efe6d0';
      ctx.beginPath(); ctx.arc(totX - 28, totY - 26, 2.7, 0, Math.PI * 2); ctx.fill();

      // Оружейная стойка и награбленные бочки
      ctx.fillStyle = '#7b4f26';
      ctx.beginPath(); ctx.ellipse(24, 14, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2d1c0e'; ctx.lineWidth = 0.8; ctx.stroke();
      ctx.strokeStyle = '#8b939c'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(31, 14); ctx.lineTo(35, -2);
      ctx.moveTo(35, 14); ctx.lineTo(31, -2);
      ctx.stroke();

      // Каменное кострище и скрещенные брёвна в центре (огонь анимируется в mapAnim)
      ctx.fillStyle = '#2e2219';
      ctx.beginPath(); ctx.ellipse(0, 8, 11, 5.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5e3c1f'; ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-7, 6); ctx.lineTo(7, 10);
      ctx.moveTo(-7, 10); ctx.lineTo(7, 6);
      ctx.stroke();
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        ctx.fillStyle = i % 2 === 0 ? '#857d72' : '#6b645a';
        ctx.beginPath(); ctx.arc(Math.cos(a) * 10, 8 + Math.sin(a) * 4.8, 2.2, 0, Math.PI * 2); ctx.fill();
      }
      // Над костром — котелок на треноге (тир 1+)
      if (tier >= 1) {
        ctx.strokeStyle = '#472c15'; ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-9, 9); ctx.lineTo(0, -6); ctx.lineTo(9, 9);
        ctx.stroke();
        ctx.fillStyle = '#2d3136';
        ctx.beginPath(); ctx.arc(0, 2.5, 4.2, 0, Math.PI * 2); ctx.fill();
      }
    });
    spr.animKind = 'barb';
    return spr;
  }

  /* -------------------- 2. Крепость варваров (3 тира) -------------------- */
  function fortSprite(lvl) {
    const tier = lvl >= 5 ? 2 : lvl >= 3 ? 1 : 0;
    const spr = cachedCrop('fort|' + tier, 210, 174, 105, 124, function (ctx) {
      // Угрюмая тёмно-земляная возвышенность с рвом-кольями
      const bg = ctx.createRadialGradient(0, 4, 14, 0, 6, 84);
      bg.addColorStop(0, '#4d3928');
      bg.addColorStop(0.7, '#644d35');
      bg.addColorStop(1, 'rgba(66,50,34,0)');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.ellipse(0, 6, 84, 39, 0, 0, Math.PI * 2); ctx.fill();

      const rx = 64 + tier * 5, ry = 30 + tier * 2.5;
      // Задний ярус двойного шипастого частокола
      for (let i = 0; i < 24; i++) {
        const a = Math.PI + (i / 23) * Math.PI;
        const px = Math.cos(a) * rx, py = Math.sin(a) * ry + 2;
        const ph = 20 + (i % 3) * 3 + tier * 2;
        ctx.fillStyle = i % 2 === 0 ? '#57371d' : '#432a15';
        ctx.beginPath();
        ctx.moveTo(px - 2.6, py); ctx.lineTo(px - 2.2, py - ph + 5);
        ctx.lineTo(px, py - ph); ctx.lineTo(px + 2.2, py - ph + 5);
        ctx.lineTo(px + 2.6, py); ctx.closePath(); ctx.fill();
      }

      // Угловые деревянно-каменные дозорные башни с жаровнями
      const towers = [[-rx * 0.72, -ry * 0.42], [rx * 0.72, -ry * 0.42], [-rx * 0.68, ry * 0.46], [rx * 0.68, ry * 0.46]];
      for (let i = 0; i < 2; i++) {
        const tw = towers[i];
        isoBox(ctx, tw[0], tw[1], 11, 6, 30 + tier * 5, '#6b4725', '#58381b', '#3f2712', '#26170a');
        // Боевой настил и щиты
        isoBox(ctx, tw[0], tw[1] - 30 - tier * 5, 13, 7, 5, '#7e552d', '#684422', '#4c3017', '#26170a');
        ctx.fillStyle = '#9c251f';
        ctx.beginPath(); ctx.arc(tw[0] - 5, tw[1] - 28 - tier * 5, 3.2, 0, Math.PI * 2); ctx.arc(tw[0] + 5, tw[1] - 28 - tier * 5, 3.2, 0, Math.PI * 2); ctx.fill();
      }

      // Главный Чертог Вождя (монументальный длинный дом с резными рогами на крыше)
      const hw = 26 + tier * 3, hd = 14 + tier * 1.5, hh = 22 + tier * 4;
      isoBox(ctx, 0, -4, hw, hd, hh, '#7a522b', '#634120', '#482d15', '#251609');
      // Крутая островерхая крыша чертога из тёмной дранки и шкур
      const rh = 24 + tier * 4;
      ctx.fillStyle = '#5e231c';
      ctx.beginPath();
      ctx.moveTo(-hw * 0.52, -4 - hh - rh - hd * 0.35);
      ctx.lineTo(hw * 0.52, -4 - hh - rh + hd * 0.35);
      ctx.lineTo(0, -4 - hh + hd + 3);
      ctx.lineTo(-hw - 4, -4 - hh + 2);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#2d120c'; ctx.lineWidth = 1; ctx.stroke();

      ctx.fillStyle = '#401611';
      ctx.beginPath();
      ctx.moveTo(-hw * 0.52, -4 - hh - rh - hd * 0.35);
      ctx.lineTo(hw * 0.52, -4 - hh - rh + hd * 0.35);
      ctx.lineTo(hw + 4, -4 - hh + 2);
      ctx.lineTo(0, -4 - hh - hd - 2);
      ctx.closePath(); ctx.fill();

      // Драконьи/бычьи рога на обоих концах конька чертога
      ctx.strokeStyle = '#ece2c6'; ctx.lineWidth = 2.1;
      const g1x = -hw * 0.52, g1y = -4 - hh - rh - hd * 0.35;
      const g2x = hw * 0.52, g2y = -4 - hh - rh + hd * 0.35;
      ctx.beginPath();
      ctx.moveTo(g1x, g1y); ctx.quadraticCurveTo(g1x - 7, g1y - 8, g1x - 10, g1y - 3);
      ctx.moveTo(g1x, g1y); ctx.quadraticCurveTo(g1x + 5, g1y - 9, g1x + 8, g1y - 4);
      ctx.moveTo(g2x, g2y); ctx.quadraticCurveTo(g2x - 5, g2y - 9, g2x - 8, g2y - 4);
      ctx.moveTo(g2x, g2y); ctx.quadraticCurveTo(g2x + 7, g2y - 8, g2x + 10, g2y - 3);
      ctx.stroke();

      // Передний частокол и рогатые ворота с черепом
      for (let i = 0; i < 22; i++) {
        if (i >= 9 && i <= 12) continue; // проём для ворот
        const a = (i / 21) * Math.PI;
        const px = Math.cos(a) * rx, py = Math.sin(a) * ry + 4;
        const ph = 18 + (i % 3) * 2.5 + tier * 2;
        ctx.fillStyle = i % 2 === 0 ? '#654222' : '#4e3218';
        ctx.beginPath();
        ctx.moveTo(px - 2.6, py); ctx.lineTo(px - 2.2, py - ph + 5);
        ctx.lineTo(px, py - ph); ctx.lineTo(px + 2.2, py - ph + 5);
        ctx.lineTo(px + 2.6, py); ctx.closePath(); ctx.fill();
      }
      // Передние башни
      for (let i = 2; i < 4; i++) {
        const tw = towers[i];
        isoBox(ctx, tw[0], tw[1], 10, 5.5, 24 + tier * 4, '#6b4725', '#58381b', '#3f2712', '#26170a');
        isoBox(ctx, tw[0], tw[1] - 24 - tier * 4, 12, 6.5, 4.5, '#7e552d', '#684422', '#4c3017', '#26170a');
      }
      // Массивная балка ворот с огромным черепом
      const gy = ry + 6;
      ctx.fillStyle = '#472b13';
      ctx.fillRect(-16, gy - 26, 4.5, 26);
      ctx.fillRect(11.5, gy - 26, 4.5, 26);
      ctx.fillRect(-19, gy - 28, 38, 5.5);
      // Череп над воротами
      ctx.fillStyle = '#f0e7cf';
      ctx.beginPath(); ctx.arc(0, gy - 26, 4.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#24160c';
      ctx.beginPath(); ctx.arc(-1.8, gy - 26.5, 1.1, 0, Math.PI * 2); ctx.arc(1.8, gy - 26.5, 1.1, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#efe5ca'; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-4, gy - 28); ctx.quadraticCurveTo(-11, gy - 33, -10, gy - 24);
      ctx.moveTo(4, gy - 28); ctx.quadraticCurveTo(11, gy - 33, 10, gy - 24);
      ctx.stroke();

      // Центральное кострище
      ctx.fillStyle = '#281d14';
      ctx.beginPath(); ctx.ellipse(0, 14, 11, 5, 0, 0, Math.PI * 2); ctx.fill();
    });
    spr.animKind = 'fort';
    return spr;
  }

  /* -------------------- 3. Ресурсные объекты карты (все 5 типов) -------------------- */
  function nodeSprite(res, lvl) {
    const spr = cachedCrop('node|' + res, 162, 134, 81, 92, function (ctx) {
      if (res === 'food') {
        // Пшеничная ферма на карте: распаханные золотые террасы, мельница и стога сена
        ctx.fillStyle = 'rgba(20,16,8,0.22)';
        ctx.beginPath(); ctx.ellipse(2, 10, 58, 27, 0, 0, Math.PI * 2); ctx.fill();
        // Терраса поля
        ctx.fillStyle = '#73532d';
        ctx.beginPath();
        ctx.moveTo(0, -18); ctx.lineTo(54, 8); ctx.lineTo(0, 34); ctx.lineTo(-54, 8);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#533a1d'; ctx.lineWidth = 1.2; ctx.stroke();
        // Густые ряды золотой спелой пшеницы
        for (let r = 0; r < 6; r++) {
          const k = (r + 0.5) / 6;
          const sx = -44 + k * 42, sy = 7 + k * 21;
          const ex = 2 + k * 42, ey = -14 + k * 21;
          ctx.strokeStyle = r % 2 === 0 ? '#dfb33f' : '#edc858';
          ctx.lineWidth = 4.6; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
          ctx.strokeStyle = '#f8df7c'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(sx, sy - 2); ctx.lineTo(ex, ey - 2); ctx.stroke();
        }
        // Каменно-деревянная ветряная мельница сзади-слева
        drawMiniTower(ctx, -20, -2, 11, 28, '#e3d5b8', '#a34630', false);
        // Стога сена и заборчик
        const hs = [[24, 2, 10], [34, 9, 8]];
        for (let i = 0; i < hs.length; i++) {
          const hx = hs[i][0], hy = hs[i][1], hr = hs[i][2];
          ctx.fillStyle = '#d9ad3c';
          ctx.beginPath();
          ctx.moveTo(hx - hr, hy + 2); ctx.quadraticCurveTo(hx, hy - hr * 1.6, hx + hr, hy + 2);
          ctx.quadraticCurveTo(hx, hy + 5, hx - hr, hy + 2); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#8b681c'; ctx.lineWidth = 0.8; ctx.stroke();
        }
        // Тележка с мешками
        isoBox(ctx, 12, 16, 8, 4, 5, '#9d6e3b', '#81572b', '#5e3d1d', '#3a2410');
        ctx.fillStyle = '#e8d7ae';
        ctx.beginPath(); ctx.ellipse(12, 9.5, 4.5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      } else if (res === 'wood') {
        // Лесоповал: избушка дровосека, штабель спиленных брёвен, пень с топором и густые ели
        ctx.fillStyle = 'rgba(18,28,12,0.22)';
        ctx.beginPath(); ctx.ellipse(2, 10, 56, 26, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#7e6542';
        ctx.beginPath(); ctx.ellipse(0, 8, 48, 22, 0, 0, Math.PI * 2); ctx.fill();
        // Задние ели и дуб
        drawTree(ctx, -30, -4, 1.02, 'pine', 0);
        drawTree(ctx, 26, -6, 1.0, 'pine', 1);
        drawTree(ctx, 2, -16, 0.96, 'oak', 2);
        // Сруб лесоруба
        drawMiniHouse(ctx, -10, 4, 22, 13, '#9a6b3d', '#6e4524', true);
        // Штабель аккуратно сложенных брёвен
        for (let row = 0; row < 3; row++) {
          const cnt = 4 - row;
          for (let j = 0; j < cnt; j++) {
            const lx = 14 + j * 5.2 + row * 2.5;
            const ly = 14 - row * 4.2 + j * 1.4;
            ctx.strokeStyle = '#6f4824'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(lx - 10, ly - 5); ctx.lineTo(lx, ly); ctx.stroke();
            ctx.fillStyle = '#dfc28d';
            ctx.beginPath(); ctx.arc(lx, ly, 2.3, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#69431f'; ctx.lineWidth = 0.7; ctx.stroke();
          }
        }
        // Пень с воткнутым блестящим топором
        ctx.fillStyle = '#7b5029';
        ctx.fillRect(-16, 14, 9, 6);
        ctx.fillStyle = '#e3c794';
        ctx.beginPath(); ctx.ellipse(-11.5, 14, 4.6, 2.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-11, 13); ctx.lineTo(-4, 4); ctx.stroke();
        ctx.fillStyle = '#cbd6df';
        ctx.beginPath(); ctx.moveTo(-12.5, 13.5); ctx.lineTo(-8, 10.5); ctx.lineTo(-10, 15.5); ctx.closePath(); ctx.fill();
      } else if (res === 'stone') {
        // Каменоломня: ступенчатый мраморный утёс, деревянный кран-лебёдка и тёсаные блоки
        ctx.fillStyle = 'rgba(20,22,26,0.24)';
        ctx.beginPath(); ctx.ellipse(2, 10, 56, 26, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8b8a82';
        ctx.beginPath(); ctx.ellipse(0, 8, 49, 22, 0, 0, Math.PI * 2); ctx.fill();
        // Ступенчатый скальный разрез каменоломни
        isoBox(ctx, -14, -2, 26, 13, 28, '#c5c7c2', '#a8aba6', '#797e7d', '#484d4f');
        isoBox(ctx, 10, 4, 20, 11, 18, '#cfd1cc', '#b3b6b1', '#828786', '#484d4f');
        isoBox(ctx, -20, 10, 14, 8, 12, '#d6d8d3', '#babdb8', '#898e8d', '#484d4f');
        // Деревянный кран с подвешенным мраморным блоком
        ctx.strokeStyle = '#684523'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(8, 14); ctx.lineTo(14, -24);
        ctx.moveTo(22, 16); ctx.lineTo(14, -24);
        ctx.moveTo(14, -24); ctx.lineTo(32, -16);
        ctx.stroke();
        ctx.strokeStyle = '#d4c39e'; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(30, -16); ctx.lineTo(30, -2); ctx.stroke();
        isoBox(ctx, 30, 4, 7, 3.8, 7, '#eceee8', '#d2d5ce', '#a5a9a2', '#525759');
        // Тёсаные блоки спереди
        isoBox(ctx, -2, 19, 8, 4.2, 6, '#e2e4de', '#c7cac3', '#969a94', '#505557');
        isoBox(ctx, 13, 21, 7, 3.8, 5, '#dcdfd8', '#c0c3bc', '#90948e', '#505557');
      } else if (res === 'gold') {
        // Золотая жила: скала с укреплённой штольней, рельсы, вагонетка с золотом и блестящие жилы
        ctx.fillStyle = 'rgba(20,16,10,0.28)';
        ctx.beginPath(); ctx.ellipse(2, 11, 56, 26, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#705e42';
        ctx.beginPath(); ctx.ellipse(0, 9, 48, 22, 0, 0, Math.PI * 2); ctx.fill();
        // Скальный массив с золотыми прожилками
        ctx.fillStyle = '#6e685e';
        ctx.beginPath();
        ctx.moveTo(-44, 6); ctx.lineTo(-32, -26); ctx.lineTo(-8, -42);
        ctx.lineTo(22, -32); ctx.lineTo(42, 4); ctx.lineTo(12, 16); ctx.lineTo(-34, 14);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#4c4740';
        ctx.beginPath();
        ctx.moveTo(-8, -42); ctx.lineTo(22, -32); ctx.lineTo(42, 4); ctx.lineTo(12, 16); ctx.lineTo(-2, -8);
        ctx.closePath(); ctx.fill();
        // Сверкающие золотые жилы в скале
        ctx.strokeStyle = '#f5ca42'; ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-26, -16); ctx.lineTo(-14, -26); ctx.lineTo(-8, -20);
        ctx.moveTo(14, -22); ctx.lineTo(24, -10); ctx.lineTo(18, -4);
        ctx.stroke();
        // Вход в штольню с деревянной крепью
        ctx.fillStyle = '#18130f';
        ctx.beginPath(); ctx.moveTo(-14, 12); ctx.lineTo(-14, -10); ctx.arc(0, -10, 14, Math.PI, 0); ctx.lineTo(14, 12); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#7a4f25'; ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-14, 12); ctx.lineTo(-14, -14); ctx.lineTo(14, -14); ctx.lineTo(14, 12);
        ctx.stroke();
        // Рельсы, выходящие из штольни
        ctx.strokeStyle = '#8b959e'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-5, 8); ctx.lineTo(14, 24);
        ctx.moveTo(5, 6); ctx.lineTo(25, 21);
        ctx.stroke();
        // Вагонетка с горой золотых самородков
        isoBox(ctx, 13, 18, 10, 5.5, 8, '#6e4926', '#5a3a1c', '#3e2611', '#231509');
        const nuggets = [[10, 8, 4.2], [15, 7.5, 4.5], [13, 5.2, 4.0], [18, 9.5, 3.2], [-22, 16, 4.4], [-15, 18, 3.6]];
        for (let i = 0; i < nuggets.length; i++) {
          const ng = nuggets[i];
          ctx.fillStyle = i % 2 === 0 ? '#ffd84e' : '#e8ac22';
          ctx.beginPath(); ctx.arc(ng[0], ng[1], ng[2], 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff5b8';
          ctx.beginPath(); ctx.arc(ng[0] - 1.2, ng[1] - 1.2, ng[2] * 0.35, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        // Самоцветная жила (gem): тёмный базальтовый кратер и сверкающие кристаллы аметиста/рубина
        ctx.fillStyle = 'rgba(28,12,44,0.32)';
        ctx.beginPath(); ctx.ellipse(2, 10, 52, 24, 0, 0, Math.PI * 2); ctx.fill();
        // Тёмные базальтовые обломки
        ctx.fillStyle = '#3a3444';
        ctx.beginPath();
        ctx.moveTo(-42, 8); ctx.lineTo(-28, -10); ctx.lineTo(0, -18); ctx.lineTo(30, -8); ctx.lineTo(42, 10); ctx.lineTo(14, 22); ctx.lineTo(-20, 20);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#262030';
        ctx.beginPath(); ctx.ellipse(0, 6, 26, 12, 0, 0, Math.PI * 2); ctx.fill();

        // Гроздь многогранных полупрозрачных кристаллов
        const spires = [
          { x: -20, y: 10, w: 9, h: 28, tilt: -0.34, c1: '#e066e8', c2: '#8a22a8', c3: '#f9beff' },
          { x: 21, y: 10, w: 9, h: 26, tilt: 0.36, c1: '#d95be6', c2: '#7a1c9c', c3: '#f7b6ff' },
          { x: -10, y: 6, w: 11, h: 38, tilt: -0.16, c1: '#eb7af5', c2: '#9a2ab8', c3: '#ffe0ff' },
          { x: 11, y: 8, w: 10, h: 34, tilt: 0.18, c1: '#dc5ce8', c2: '#841ea6', c3: '#fac4ff' },
          { x: 0, y: 12, w: 13, h: 48, tilt: 0.02, c1: '#f082fa', c2: '#a42ec4', c3: '#ffffff' }
        ];
        for (let i = 0; i < spires.length; i++) {
          const sp = spires[i];
          ctx.save();
          ctx.translate(sp.x, sp.y);
          ctx.rotate(sp.tilt);
          // Левая освещённая грань
          ctx.fillStyle = sp.c1;
          ctx.beginPath();
          ctx.moveTo(-sp.w * 0.55, 0); ctx.lineTo(-sp.w * 0.45, -sp.h * 0.72);
          ctx.lineTo(0, -sp.h); ctx.lineTo(0, 2); ctx.closePath(); ctx.fill();
          // Правая глубокая грань
          ctx.fillStyle = sp.c2;
          ctx.beginPath();
          ctx.moveTo(0, -sp.h); ctx.lineTo(sp.w * 0.48, -sp.h * 0.72);
          ctx.lineTo(sp.w * 0.55, 0); ctx.lineTo(0, 2); ctx.closePath(); ctx.fill();
          // Яркий кристаллический блик
          ctx.fillStyle = sp.c3;
          ctx.globalAlpha = 0.72;
          ctx.beginPath();
          ctx.moveTo(0, -sp.h); ctx.lineTo(-sp.w * 0.25, -sp.h * 0.74); ctx.lineTo(0, -sp.h * 0.52); ctx.closePath(); ctx.fill();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = 'rgba(255,220,255,0.55)'; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(0, -sp.h); ctx.lineTo(0, 0); ctx.stroke();
          ctx.restore();
        }
      }
    });
    spr.animKind = res;
    return spr;
  }

  /* -------------------- 4. Города игроков на карте мира (3 тира) -------------------- */
  function citySprite(chLvl, civColor) {
    const tier = chLvl >= 17 ? 2 : chLvl >= 9 ? 1 : 0;
    civColor = civColor || '#b8322a';
    const spr = cachedCrop('wcity|' + tier + '|' + civColor, 224, 198, 112, 138, function (ctx) {
      const rx = 56 + tier * 13, ry = 27 + tier * 6;
      const wallCol = tier === 0 ? '#7e5a34' : tier === 1 ? '#b7b0a2' : '#d8d2c5';
      const roofCol = tier === 0 ? '#a86538' : civColor;
      const roofAlt = tier === 2 ? '#c99b32' : shade(civColor, 0.82);

      // Мягкая тень города и каменная/мощёная площадь основания
      ctx.fillStyle = 'rgba(18,16,12,0.28)';
      ctx.beginPath(); ctx.ellipse(4, 9, rx + 10, ry + 6, 0, 0, Math.PI * 2); ctx.fill();

      // Круглая каменная брусчатка / ров на тире 2
      if (tier === 2) {
        ctx.fillStyle = '#3c7a96';
        ctx.beginPath(); ctx.ellipse(0, 6, rx + 8, ry + 4.5, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = tier === 0 ? '#9e8860' : '#aba291';
      ctx.beginPath(); ctx.ellipse(0, 5, rx + 3, ry + 2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = tier === 2 ? '#e3c062' : '#6c6355';
      ctx.lineWidth = tier === 2 ? 2.0 : 1.3;
      ctx.stroke();

      // Задний сектор крепостных стен и башен
      if (tier === 0) {
        // Тир 0: деревянный частокол
        for (let i = 0; i < 19; i++) {
          const a = Math.PI + (i / 18) * Math.PI;
          const px = Math.cos(a) * rx, py = Math.sin(a) * ry + 4;
          ctx.fillStyle = i % 2 === 0 ? '#79522c' : '#634120';
          ctx.fillRect(px - 2.3, py - 15, 4.6, 15);
        }
      } else {
        // Тир 1-2: массивная каменная крепостная стена с зубцами
        const wallH = tier === 1 ? 19 : 25;
        ctx.fillStyle = shade(wallCol, 0.86);
        ctx.beginPath();
        ctx.ellipse(0, 4, rx, ry, 0, Math.PI, Math.PI * 2);
        ctx.lineTo(rx, 4 - wallH);
        ctx.ellipse(0, 4 - wallH, rx, ry, 0, 0, Math.PI, true);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(42,36,28,0.45)'; ctx.lineWidth = 1; ctx.stroke();
      }

      // Задние угловые башни
      const backTowers = tier === 0
        ? [[-rx * 0.7, -ry * 0.45], [rx * 0.7, -ry * 0.45]]
        : tier === 1
          ? [[-rx * 0.72, -ry * 0.42], [0, -ry * 0.92], [rx * 0.72, -ry * 0.42]]
          : [[-rx * 0.78, -ry * 0.36], [-rx * 0.36, -ry * 0.82], [rx * 0.36, -ry * 0.82], [rx * 0.78, -ry * 0.36]];
      for (let i = 0; i < backTowers.length; i++) {
        const bt = backTowers[i];
        drawMiniTower(ctx, bt[0], bt[1] + 4, tier === 0 ? 6.5 : 8 + tier * 1.2, tier === 0 ? 22 : 28 + tier * 7, wallCol, roofCol, tier === 2);
      }

      // Внутренние городские кварталы (домики вокруг цитадели)
      drawMiniHouse(ctx, -rx * 0.42, -2, 16, 11, '#e4d8c1', roofAlt, true);
      drawMiniHouse(ctx, rx * 0.42, -3, 16, 11, '#e0d3ba', roofCol, true);
      if (tier >= 1) {
        drawMiniHouse(ctx, -rx * 0.28, 12, 14, 10, '#ddd0b7', roofCol, true);
        drawMiniHouse(ctx, rx * 0.30, 11, 14, 10, '#e3d7be', roofAlt, true);
      }

      // Главная Цитадель / Ратуша в центре
      const khw = 18 + tier * 5.5, khd = 10 + tier * 3, kh = 24 + tier * 10;
      isoBox(ctx, 0, 2, khw, khd, kh, shade(wallCol, 1.08), wallCol, shade(wallCol, 0.78), 'rgba(38,30,22,0.45)');
      // Тёплые освещённые окна цитадели
      ctx.fillStyle = '#f9d472';
      for (let w = -1; w <= 1; w++) {
        ctx.fillRect(-khw * 0.52 + w * 4.5, -kh * 0.52 + 2, 2.4, 4.2);
        ctx.fillRect(khw * 0.36 + w * 4.2, -kh * 0.50 + 2, 2.4, 4.2);
      }
      // Верхний ярус донжона (тир 1-2)
      if (tier >= 1) {
        const uhw = khw * 0.62, uhd = khd * 0.62, uh = 15 + tier * 6;
        isoBox(ctx, 0, 2 - kh, uhw, uhd, uh, shade(wallCol, 1.12), shade(wallCol, 1.02), shade(wallCol, 0.8), 'rgba(38,30,22,0.45)');
        // Шатровая крыша или золотой купол на тире 2
        const topY = 2 - kh - uh;
        if (tier === 2) {
          // Золотой императорский купол + шпиль
          const dg = ctx.createRadialGradient(-4, topY - 12, 2, 0, topY - 8, 18);
          dg.addColorStop(0, '#fff2a6');
          dg.addColorStop(0.5, '#e8bc43');
          dg.addColorStop(1, '#9e7018');
          ctx.fillStyle = dg;
          ctx.beginPath();
          ctx.arc(0, topY - 3, uhw * 0.82, Math.PI, 0);
          ctx.ellipse(0, topY - 3, uhw * 0.82, uhd * 0.65, 0, 0, Math.PI);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#735010'; ctx.lineWidth = 0.8; ctx.stroke();
          // Шпиль
          ctx.strokeStyle = '#f8dc76'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(0, topY - 16); ctx.lineTo(0, topY - 30); ctx.stroke();
        } else {
          ctx.fillStyle = shade(roofCol, 1.08);
          ctx.beginPath();
          ctx.moveTo(0, topY - 21); ctx.lineTo(-uhw - 2, topY + 1); ctx.lineTo(0, topY + uhd + 2); ctx.closePath(); ctx.fill();
          ctx.fillStyle = shade(roofCol, 0.74);
          ctx.beginPath();
          ctx.moveTo(0, topY - 21); ctx.lineTo(uhw + 2, topY + 1); ctx.lineTo(0, topY + uhd + 2); ctx.closePath(); ctx.fill();
        }
      } else {
        // Тир 0: островерхая крыша ратуши
        const topY = 2 - kh;
        ctx.fillStyle = shade(roofCol, 1.1);
        ctx.beginPath();
        ctx.moveTo(0, topY - 18); ctx.lineTo(-khw - 2, topY + 1); ctx.lineTo(0, topY + khd + 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = shade(roofCol, 0.75);
        ctx.beginPath();
        ctx.moveTo(0, topY - 18); ctx.lineTo(khw + 2, topY + 1); ctx.lineTo(0, topY + khd + 2); ctx.closePath(); ctx.fill();
      }

      // Передняя дуга стен (с проёмом ворот по центру)
      if (tier === 0) {
        for (let i = 0; i < 18; i++) {
          if (i >= 7 && i <= 10) continue;
          const a = (i / 17) * Math.PI;
          const px = Math.cos(a) * rx, py = Math.sin(a) * ry + 5;
          ctx.fillStyle = i % 2 === 0 ? '#815931' : '#6a4724';
          ctx.fillRect(px - 2.3, py - 14, 4.6, 14);
        }
      } else {
        const wallH = tier === 1 ? 16 : 21;
        // Левое и правое крыло передней стены
        const drawWallArc = (a0, a1) => {
          ctx.fillStyle = wallCol;
          ctx.beginPath();
          ctx.ellipse(0, 5, rx, ry, 0, a0, a1);
          ctx.lineTo(Math.cos(a1) * rx, Math.sin(a1) * ry + 5 - wallH);
          ctx.ellipse(0, 5 - wallH, rx, ry, 0, a1, a0, true);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(42,36,28,0.45)'; ctx.lineWidth = 0.9; ctx.stroke();
          // Зубцы сверху стены
          const steps = 6;
          for (let s = 0; s < steps; s++) {
            const a = a0 + ((s + 0.5) / steps) * (a1 - a0);
            const mx = Math.cos(a) * rx, my = Math.sin(a) * ry + 5 - wallH;
            ctx.fillStyle = shade(wallCol, 1.12);
            ctx.fillRect(mx - 2.4, my - 3.2, 4.8, 3.6);
          }
        };
        drawWallArc(0.05, Math.PI * 0.39);
        drawWallArc(Math.PI * 0.61, Math.PI * 0.95);
      }

      // Передние угловые башни и надвратная башня (Барбакан)
      const ftL = [-rx * 0.72, ry * 0.55], ftR = [rx * 0.72, ry * 0.55];
      drawMiniTower(ctx, ftL[0], ftL[1] + 5, tier === 0 ? 6 : 7.5 + tier, tier === 0 ? 18 : 23 + tier * 5, wallCol, roofCol, tier === 2);
      drawMiniTower(ctx, ftR[0], ftR[1] + 5, tier === 0 ? 6 : 7.5 + tier, tier === 0 ? 18 : 23 + tier * 5, wallCol, roofCol, tier === 2);

      // Ворота по центру-спереди
      const gx = 0, gy = ry + 6;
      isoBox(ctx, gx, gy, 13 + tier * 2, 6, 17 + tier * 4, shade(wallCol, 1.08), wallCol, shade(wallCol, 0.78), 'rgba(35,28,20,0.5)');
      // Арочный проём ворот
      ctx.fillStyle = '#2c1e12';
      ctx.beginPath();
      ctx.moveTo(gx - 5.5, gy + 5); ctx.lineTo(gx - 5.5, gy - 5);
      ctx.arc(gx, gy - 5, 5.5, Math.PI, 0);
      ctx.lineTo(gx + 5.5, gy + 5); ctx.closePath(); ctx.fill();
      // Каменный мост через ров (тир 2)
      if (tier === 2) {
        ctx.fillStyle = '#c4baa8';
        ctx.beginPath();
        ctx.moveTo(-7, gy + 4); ctx.lineTo(7, gy + 4); ctx.lineTo(9, gy + 13); ctx.lineTo(-9, gy + 13);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#6c6355'; ctx.lineWidth = 0.8; ctx.stroke();
      }
      // Два геральдических штандарта у ворот
      const bannerH = 22 + tier * 4;
      for (let side = -1; side <= 1; side += 2) {
        const bx = side * (11 + tier * 1.5);
        ctx.strokeStyle = '#5a3b1f'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(bx, gy - 6); ctx.lineTo(bx, gy - bannerH - 6); ctx.stroke();
        ctx.fillStyle = civColor;
        ctx.beginPath();
        ctx.moveTo(bx, gy - bannerH - 5);
        ctx.lineTo(bx + side * 8, gy - bannerH - 2);
        ctx.lineTo(bx, gy - bannerH + 2);
        ctx.closePath(); ctx.fill();
      }
    });
    spr.animKind = 'city';
    return spr;
  }

  /* ============================== лёгкая анимация поверх объектов карты ============================== */
  function flame(ctx, x, y, sc, t, ph) {
    // Кэшированное мягкое свечение (без createRadialGradient!)
    const gr = (15 + Math.sin(t * 7 + ph) * 2.5) * sc;
    drawGlow(ctx, x, y - 3 * sc, gr, '255,155,48', 0.42 + Math.sin(t * 8 + ph) * 0.08);
    for (let k = 0; k < 2; k++) {
      const fh = (7.5 + Math.sin(t * 11 + ph + k * 2.4) * 2.3) * sc * (1 - k * 0.22);
      const fx = x + (k - 0.5) * 2.4 * sc;
      ctx.fillStyle = k === 1 ? 'rgba(255,232,115,0.95)' : 'rgba(255,120,28,0.88)';
      ctx.beginPath();
      ctx.moveTo(fx - 2.6 * sc, y);
      ctx.quadraticCurveTo(fx + Math.sin(t * 9 + ph + k) * 1.8 * sc, y - fh * 1.65, fx + 2.6 * sc, y);
      ctx.closePath(); ctx.fill();
    }
  }

  function mapAnim(ctx, target, cx, cy, sc, t, ph, opts) {
    const kind = typeof target === 'string' ? target : (target && target.animKind);
    if (!kind) return;
    const o = opts && typeof opts === 'object' ? opts : {};
    const col = typeof opts === 'string' ? opts : o.flagCol;
    const lowGfx = Boolean(o.lowGfx || (window.G && window.G.lowGfx));
    const showPeople = o.people !== false && !lowGfx && sc >= 0.48;
    if (kind === 'barb' || kind === 'fort') {
      flame(ctx, cx, cy + (kind === 'fort' ? 12 : 7) * sc, sc * (kind === 'fort' ? 1.05 : 0.92), t, ph);
      if (kind === 'fort' && !lowGfx) {
        // Жаровни на передних сторожевых башнях крепости
        flame(ctx, cx - 44 * sc, cy - 18 * sc, sc * 0.62, t, ph + 1.7);
        flame(ctx, cx + 44 * sc, cy - 18 * sc, sc * 0.62, t, ph + 3.4);
      }
      if (showPeople) {
        // Патрулирующий варвар у лагеря
        const a = t * 0.65 + ph;
        const px = cx + Math.cos(a) * (kind === 'fort' ? 50 : 32) * sc;
        const py = cy + Math.sin(a) * (kind === 'fort' ? 22 : 14) * sc + 8 * sc;
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath(); ctx.ellipse(px, py + 1.5 * sc, 3 * sc, 1.3 * sc, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#6c2820';
        ctx.fillRect(px - 1.8 * sc, py - 6.5 * sc, 3.6 * sc, 6.2 * sc);
        ctx.fillStyle = '#e7bd93';
        ctx.beginPath(); ctx.arc(px, py - 8.2 * sc, 1.8 * sc, 0, Math.PI * 2); ctx.fill();
      }
    } else if (kind === 'food') {
      // Вращающиеся паруса мельницы на ресурсном поле
      const mx = cx - 20 * sc, my = cy - 28 * sc;
      ctx.save();
      ctx.translate(mx, my);
      ctx.transform(0.86, 0.25, 0, 1, 0, 0);
      const a0 = t * 1.05 + ph;
      const len = 14.5 * sc;
      for (let i = 0; i < 4; i++) {
        const a = a0 + i * Math.PI * 0.5;
        ctx.save();
        ctx.rotate(a);
        ctx.strokeStyle = '#5a3b1f'; ctx.lineWidth = Math.max(1, 1.4 * sc);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
        ctx.fillStyle = 'rgba(248,240,218,0.9)';
        ctx.fillRect(3.2 * sc, 0.5 * sc, len - 3.6 * sc, 3.8 * sc);
        ctx.restore();
      }
      ctx.fillStyle = '#472d16';
      ctx.beginPath(); ctx.arc(0, 0, 2.2 * sc, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (kind === 'gem') {
      // Мягкое фиолетовое сияние и искры кристаллов (кэшированный stamp)
      const pulse = 0.42 + Math.sin(t * 3.1 + ph) * 0.14;
      drawGlow(ctx, cx, cy - 16 * sc, 34 * sc, '215,92,245', pulse);
      if (!lowGfx) {
        for (let i = 0; i < 3; i++) {
          const sp = (t * 0.9 + ph + i * 2.1) % 3;
          if (sp > 1.2) continue;
          const al = Math.sin((sp / 1.2) * Math.PI);
          const sx = cx + (i - 1) * 14 * sc;
          const sy = cy - (18 + i * 9) * sc;
          const r = 4.5 * sc * al;
          ctx.strokeStyle = 'rgba(255,244,255,' + al.toFixed(2) + ')';
          ctx.lineWidth = Math.max(1, 1.2 * sc);
          ctx.beginPath();
          ctx.moveTo(sx - r, sy); ctx.lineTo(sx + r, sy);
          ctx.moveTo(sx, sy - r); ctx.lineTo(sx, sy + r);
          ctx.stroke();
        }
      }
    } else if (kind === 'gold') {
      // Блеск золота и тёплый фонарь у входа в штольню
      drawGlow(ctx, cx, cy - 9 * sc, 13 * sc, '255,208,82', 0.35 + Math.sin(t * 5.2 + ph) * 0.1);
      if (!lowGfx && Math.sin(t * 3.5 + ph) > 0.35) {
        const sx = cx + 13 * sc, sy = cy + 6 * sc, r = 3.8 * sc;
        ctx.strokeStyle = 'rgba(255,250,190,0.9)'; ctx.lineWidth = Math.max(1, 1.1 * sc);
        ctx.beginPath();
        ctx.moveTo(sx - r, sy); ctx.lineTo(sx + r, sy);
        ctx.moveTo(sx, sy - r); ctx.lineTo(sx, sy + r);
        ctx.stroke();
      }
    } else if (kind === 'city') {
      // Развевающийся королевский флаг на вершине цитадели
      const fy = cy - 68 * sc;
      const wv = Math.sin(t * 4.4 + ph) * 2.6 * sc;
      ctx.fillStyle = col || '#c23a2b';
      ctx.beginPath();
      ctx.moveTo(cx, fy);
      ctx.quadraticCurveTo(cx + 6 * sc, fy - 2 * sc + wv, cx + 13 * sc, fy + 2 * sc + wv * 0.7);
      ctx.lineTo(cx, fy + 6 * sc);
      ctx.closePath(); ctx.fill();
      if (!lowGfx) {
        // Тёплый огонёк над воротами
        drawGlow(ctx, cx, cy + 28 * sc, 12 * sc, '255,198,92', 0.25 + Math.sin(t * 4.8 + ph) * 0.06);
      }
    }
  }

  A.barbSprite = barbSprite;
  A.fortSprite = fortSprite;
  A.nodeSprite = nodeSprite;
  A.citySprite = citySprite;
  A.mapAnim = mapAnim;
  A.drawGlow = drawGlow;
})();
