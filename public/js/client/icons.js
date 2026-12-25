/*
 * Королевства — нарисованные иконки: ресурсы, предметы, кнопки меню.
 * Всё рисуется на canvas в координатах 100×100 и кэшируется как картинка в двойном разрешении.
 */
(function () {
  'use strict';
  const A = window.Art;
  const T = A._;
  const shade = A.shade;
  const TAU = Math.PI * 2;

  const cache = new Map();
  function icon(key, px, fn) {
    if (cache.has(key)) return cache.get(key);
    const c = document.createElement('canvas'); c.width = px; c.height = px;
    const ctx = c.getContext('2d');
    ctx.scale(px / 100, px / 100);
    try { fn(ctx); } catch (e) { console.error(e); }
    const url = c.toDataURL();
    cache.set(key, url);
    return url;
  }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function lin(ctx, x0, y0, x1, y1, st) { const g = ctx.createLinearGradient(x0, y0, x1, y1); st.forEach((s) => g.addColorStop(s[0], s[1])); return g; }
  function rad(ctx, x, y, r0, r1, st) { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); st.forEach((s) => g.addColorStop(s[0], s[1])); return g; }
  function ell(ctx, x, y, rx, ry, col, rot) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU); ctx.fill(); }
  function shadowOn(ctx, b, y, a) { ctx.shadowColor = 'rgba(0,0,0,' + (a || 0.45) + ')'; ctx.shadowBlur = b || 6; ctx.shadowOffsetY = y == null ? 3 : y; ctx.shadowOffsetX = 0; }
  function shadowOff(ctx) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }
  function sparkle(ctx, x, y, r, col) {
    ctx.fillStyle = col || 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
  }
  function label(ctx, text, x, y, size, col) {
    ctx.font = '800 ' + size + 'px "Trebuchet MS", Verdana, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(30,18,6,0.95)'; ctx.lineWidth = size * 0.28; ctx.strokeText(text, x, y);
    ctx.fillStyle = col || '#fff6dc'; ctx.fillText(text, x, y);
  }

  /* ============================== рамки ============================== */
  const RAR = [['#9aa0a6', '#4b5057'], ['#7cc35f', '#2c6b24'], ['#5aa0e8', '#1e4b8a'], ['#b07ef0', '#4a2588'], ['#ffd66b', '#a2600e']];
  function frame(ctx, r) {
    const c = RAR[r] || RAR[0];
    shadowOn(ctx, 4, 2, 0.5);
    rr(ctx, 3, 3, 94, 94, 16); ctx.fillStyle = '#1a120b'; ctx.fill();
    shadowOff(ctx);
    rr(ctx, 6, 6, 88, 88, 13);
    ctx.fillStyle = rad(ctx, 50, 38, 6, 70, [[0, shade(c[0], 0.35)], [0.55, c[0]], [1, c[1]]]); ctx.fill();
    // световые лучи
    ctx.save(); rr(ctx, 6, 6, 88, 88, 13); ctx.clip();
    ctx.globalAlpha = 0.12; ctx.fillStyle = '#fff';
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; ctx.beginPath(); ctx.moveTo(50, 46); ctx.arc(50, 46, 80, a, a + 0.25); ctx.fill(); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = lin(ctx, 0, 6, 0, 40, [[0, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]); ctx.fillRect(6, 6, 88, 34);
    ctx.fillStyle = rad(ctx, 50, 50, 30, 62, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.35)']]); ctx.fillRect(6, 6, 88, 88);
    ctx.restore();
    rr(ctx, 7, 7, 86, 86, 12); ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
    if (r >= 3) {
      [[12, 12], [88, 12], [12, 88], [88, 88]].forEach((q) => { ell(ctx, q[0], q[1], 3.6, 3.6, '#f6d36a'); ell(ctx, q[0] - 0.8, q[1] - 0.8, 1.3, 1.3, '#fff8d8'); });
    }
  }
  function rarityOf(price) { return price >= 1500 ? 4 : price >= 400 ? 3 : price >= 80 ? 2 : price >= 15 ? 1 : 0; }

  /* ============================== ресурсы ============================== */
  function wheat(ctx, cx, cy, s) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    const N = 9;
    // стебли (короткие, сходятся к перевязи)
    for (let i = 0; i < N; i++) {
      const k = i - (N - 1) / 2, a = k * 0.13;
      ctx.strokeStyle = i % 2 ? '#b8862a' : '#d8a640'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(k * 2.2, 36); ctx.quadraticCurveTo(k * 0.6, 14, Math.sin(a) * 30, -Math.cos(a) * 14); ctx.stroke();
    }
    // листья
    ctx.fillStyle = '#9ab83a';
    ctx.beginPath(); ctx.moveTo(-2, 18); ctx.quadraticCurveTo(-22, 6, -30, 14); ctx.quadraticCurveTo(-16, 10, -2, 22); ctx.fill();
    ctx.beginPath(); ctx.moveTo(2, 16); ctx.quadraticCurveTo(22, 2, 30, 8); ctx.quadraticCurveTo(16, 6, 2, 20); ctx.fill();
    // колосья
    for (let i = 0; i < N; i++) {
      const k = i - (N - 1) / 2, a = k * 0.13;
      const tx = Math.sin(a) * 30, ty = -Math.cos(a) * 14;
      for (let j = 0; j < 7; j++) {
        const d = j * 4.6;
        const x = tx + Math.sin(a) * d, y = ty - Math.cos(a) * d;
        [-1, 1].forEach((sd) => {
          ctx.fillStyle = lin(ctx, x - 3, y - 5, x + 3, y + 5, [[0, '#fff0a0'], [0.55, '#f2bd3e'], [1, '#b07410']]);
          ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * sd * 2.6, y + Math.sin(a) * sd * 2.6, 2.7, 4.6, a + sd * 0.5, 0, TAU); ctx.fill();
        });
      }
      const ex = tx + Math.sin(a) * 30, ey = ty - Math.cos(a) * 30;
      ctx.fillStyle = '#ffe58a'; ctx.beginPath(); ctx.ellipse(ex, ey + 1, 2.4, 3.8, a, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(245,210,120,0.85)'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex + Math.sin(a) * 9 + (k % 2) * 2, ey - Math.cos(a) * 9); ctx.stroke();
    }
    // перевязь
    ctx.fillStyle = lin(ctx, -10, 20, 10, 28, [[0, '#8a3b1f'], [0.5, '#d0603f'], [1, '#6a2a14']]);
    rr(ctx, -11, 20, 22, 8, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 0.8; for (let i = -8; i < 11; i += 4) { ctx.beginPath(); ctx.moveTo(i, 20); ctx.lineTo(i + 3, 28); ctx.stroke(); }
    ctx.restore();
  }
  function logs(ctx, cx, cy, s) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    const log = (x, y, len, r) => {
      ctx.fillStyle = lin(ctx, 0, y - r, 0, y + r, [[0, '#a8743e'], [0.35, '#7a4a22'], [1, '#4a2c12']]);
      ctx.beginPath(); ctx.moveTo(x - len, y - r); ctx.lineTo(x, y - r); ctx.lineTo(x, y + r); ctx.lineTo(x - len, y + r); ctx.ellipse(x - len, y, r * 0.55, r, 0, Math.PI / 2, Math.PI * 1.5); ctx.fill();
      ctx.strokeStyle = 'rgba(40,20,5,0.45)'; ctx.lineWidth = 1;
      for (let k = 0; k < 4; k++) { const yy = y - r * 0.7 + k * r * 0.45; ctx.beginPath(); ctx.moveTo(x - len + 4, yy); ctx.bezierCurveTo(x - len * 0.6, yy + 1.5, x - len * 0.3, yy - 1.5, x - 3, yy + 0.8); ctx.stroke(); }
      ctx.fillStyle = rad(ctx, x - r * 0.15, y - r * 0.2, 1, r * 1.1, [[0, '#f6d8a6'], [0.7, '#dcae6e'], [1, '#a8743e']]);
      ctx.beginPath(); ctx.ellipse(x, y, r * 0.55, r, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(140,90,40,0.6)'; ctx.lineWidth = 0.8;
      for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.ellipse(x, y, r * 0.55 * k / 4, r * k / 4, 0, 0, TAU); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(90,50,20,0.6)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + r * 0.35, y - r * 0.6); ctx.stroke();
    };
    log(28, 14, 50, 12); log(32, -10, 52, 12); log(10, 26, 0.01, 0.01);
    log(36, 24, 42, 11);
    ctx.restore();
  }
  function stones(ctx, cx, cy, s) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    const block = (x, y, w, d, h, col) => {
      const P = (a, b, c) => [x + (a - b) * 0.9, y + (a + b) * 0.45 - c];
      const face = (pts, c2) => { ctx.fillStyle = c2; ctx.beginPath(); pts.forEach((q, i) => { const p = P(q[0], q[1], q[2]); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(30,25,20,0.35)'; ctx.lineWidth = 0.8; ctx.stroke(); };
      face([[0, d, 0], [w, d, 0], [w, d, h], [0, d, h]], lin(ctx, 0, y - h, 0, y + 20, [[0, shade(col, 0.05)], [1, shade(col, -0.15)]]));
      face([[w, 0, 0], [w, d, 0], [w, d, h], [w, 0, h]], shade(col, -0.32));
      face([[0, 0, h], [w, 0, h], [w, d, h], [0, d, h]], shade(col, 0.22));
      const rnd = T.rnd(T.hash('st' + x + y));
      for (let i = 0; i < 9; i++) { const p = P(rnd() * w, d, rnd() * h); ell(ctx, p[0], p[1], 0.9, 0.6, rnd() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.25)'); }
      const p0 = P(w * 0.3, d, h * 0.9), p1 = P(w * 0.45, d, h * 0.5), p2 = P(w * 0.4, d, h * 0.15);
      ctx.strokeStyle = 'rgba(40,30,25,0.45)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
    };
    block(-30, 6, 22, 16, 18, '#a7a29a');
    block(-8, 14, 22, 16, 18, '#b3aea4');
    block(-20, -10, 22, 16, 18, '#bdb8ae');
    ell(ctx, 30, 30, 5, 3, '#8f8a82'); ell(ctx, 24, 33, 3.4, 2.2, '#a39d94');
    ctx.restore();
  }
  function coin(ctx, x, y, r, tilt) {
    tilt = tilt || 0.42;
    ctx.fillStyle = lin(ctx, x - r, y, x + r, y, [[0, '#8a5a06'], [0.5, '#c88c12'], [1, '#7a4a04']]);
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.16, r, r * tilt, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = rad(ctx, x - r * 0.35, y - r * tilt * 0.4, 1, r * 1.1, [[0, '#fff3b0'], [0.45, '#f6c43a'], [1, '#b37a0a']]);
    ctx.beginPath(); ctx.ellipse(x, y, r, r * tilt, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(140,90,10,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y, r * 0.75, r * tilt * 0.75, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,250,210,0.7)'; ctx.beginPath(); ctx.ellipse(x, y, r * 0.75, r * tilt * 0.75, 0, Math.PI * 1.1, Math.PI * 1.7); ctx.stroke();
  }
  function goldPile(ctx, cx, cy, s) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    // стопка монет
    for (let i = 0; i < 6; i++) coin(ctx, 12, 26 - i * 5.2, 18, 0.4);
    for (let i = 0; i < 3; i++) coin(ctx, -16, 30 - i * 5.2, 16, 0.4);
    // монета стоймя
    ctx.save(); ctx.translate(-8, 2);
    ctx.fillStyle = lin(ctx, -14, 0, 14, 0, [[0, '#8a5a06'], [1, '#6a4004']]); ctx.beginPath(); ctx.ellipse(2.5, 0, 6, 20, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = rad(ctx, -5, -6, 1, 22, [[0, '#fff3b0'], [0.45, '#f6c43a'], [1, '#b37a0a']]); ctx.beginPath(); ctx.ellipse(0, 0, 18, 20, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(140,90,10,0.85)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(0, 0, 14, 16, 0, 0, TAU); ctx.stroke();
    // корона на монете
    ctx.fillStyle = '#b07a0c'; ctx.beginPath(); ctx.moveTo(-8, 5); ctx.lineTo(-8, -5); ctx.lineTo(-4, -1); ctx.lineTo(0, -8); ctx.lineTo(4, -1); ctx.lineTo(8, -5); ctx.lineTo(8, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,248,200,0.6)'; ctx.fillRect(-8, 3, 16, 1.4);
    ctx.restore();
    sparkle(ctx, 22, -2, 6); sparkle(ctx, -24, 14, 4);
    ctx.restore();
  }
  function gem(ctx, cx, cy, s, c1, c2) {
    c1 = c1 || '#e8459a'; c2 = c2 || '#8a1a5a';
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    const top = [[-30, -10], [-16, -26], [16, -26], [30, -10]], bot = [0, 32];
    // павильон
    const facets = [
      [[-30, -10], [-12, -10], bot], [[-12, -10], [12, -10], bot], [[12, -10], [30, -10], bot]
    ];
    const shades = [shade(c1, -0.05), shade(c1, 0.25), shade(c1, -0.35)];
    facets.forEach((f, i) => { ctx.fillStyle = shades[i]; ctx.beginPath(); ctx.moveTo(f[0][0], f[0][1]); ctx.lineTo(f[1][0], f[1][1]); ctx.lineTo(f[2][0], f[2][1]); ctx.closePath(); ctx.fill(); });
    // корона
    const crown = [[[-30, -10], [-16, -26], [-8, -10]], [[-16, -26], [0, -26], [-8, -10]], [[0, -26], [16, -26], [8, -10]], [[16, -26], [30, -10], [8, -10]], [[-8, -10], [0, -26], [8, -10]]];
    const cs = [shade(c1, 0.2), shade(c1, 0.45), shade(c1, 0.3), shade(c1, -0.2), shade(c1, 0.6)];
    crown.forEach((f, i) => { ctx.fillStyle = cs[i]; ctx.beginPath(); ctx.moveTo(f[0][0], f[0][1]); ctx.lineTo(f[1][0], f[1][1]); ctx.lineTo(f[2][0], f[2][1]); ctx.closePath(); ctx.fill(); });
    ctx.strokeStyle = shade(c2, -0.2); ctx.lineWidth = 1.2; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(top[0][0], top[0][1]); top.forEach((q) => ctx.lineTo(q[0], q[1])); ctx.lineTo(bot[0], bot[1]); ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-30, -10); ctx.lineTo(30, -10); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.moveTo(-14, -22); ctx.lineTo(-6, -22); ctx.lineTo(-12, -12); ctx.closePath(); ctx.fill();
    sparkle(ctx, 22, -22, 7); sparkle(ctx, -18, 6, 4);
    ctx.restore();
  }
  function drawRes(ctx, k, cx, cy, s) {
    if (k === 'food') wheat(ctx, cx, cy + 4 * s, s * 1.05);
    else if (k === 'wood') logs(ctx, cx, cy, s);
    else if (k === 'stone') stones(ctx, cx + 4 * s, cy + 5 * s, s * 1.12);
    else if (k === 'gold') goldPile(ctx, cx, cy, s);
    else if (k === 'gems') gem(ctx, cx, cy, s);
  }
  function resIcon(k) {
    return icon('r2' + k, 96, (ctx) => { shadowOn(ctx, 5, 3, 0.45); drawRes(ctx, k, 50, 52, 1.12); shadowOff(ctx); });
  }

  /* ============================== объекты для предметов ============================== */
  function hourglass(ctx, col, emblem) {
    ctx.save(); ctx.translate(50, 50);
    const wood = '#7a4a22';
    // стекло
    ctx.fillStyle = 'rgba(220,240,255,0.35)';
    ctx.beginPath(); ctx.moveTo(-17, -26); ctx.bezierCurveTo(-17, -6, -4, -6, -3, 0); ctx.bezierCurveTo(-4, 6, -17, 6, -17, 26); ctx.lineTo(17, 26); ctx.bezierCurveTo(17, 6, 4, 6, 3, 0); ctx.bezierCurveTo(4, -6, 17, -6, 17, -26); ctx.closePath(); ctx.fill();
    // песок
    ctx.fillStyle = lin(ctx, 0, -20, 0, 26, [[0, '#ffe08a'], [1, '#d49a2a']]);
    ctx.beginPath(); ctx.moveTo(-11, -14); ctx.quadraticCurveTo(0, -10, 11, -14); ctx.bezierCurveTo(10, -6, 3, -4, 2, 0); ctx.lineTo(-2, 0); ctx.bezierCurveTo(-3, -4, -10, -6, -11, -14); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-16, 25); ctx.quadraticCurveTo(0, 8, 16, 25); ctx.closePath(); ctx.fill();
    ctx.fillRect(-0.8, 0, 1.6, 16);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-13, -22); ctx.bezierCurveTo(-13, -10, -8, -8, -6, -4); ctx.stroke();
    // рамка
    [[-29], [26]].forEach((q) => { ctx.fillStyle = lin(ctx, 0, q[0], 0, q[0] + 6, [[0, shade(col, 0.4)], [1, shade(col, -0.3)]]); rr(ctx, -22, q[0], 44, 6, 2.5); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 0.8; ctx.stroke(); });
    [[-20], [17]].forEach((q) => { ctx.fillStyle = lin(ctx, q[0], 0, q[0] + 3, 0, [[0, shade(wood, 0.3)], [1, shade(wood, -0.3)]]); ctx.fillRect(q[0], -24, 3, 50); });
    ctx.restore();
    if (emblem) {
      ell(ctx, 74, 70, 13, 13, '#1a120b');
      ctx.fillStyle = rad(ctx, 71, 66, 2, 13, [[0, shade(col, 0.45)], [1, shade(col, -0.25)]]); ctx.beginPath(); ctx.arc(74, 70, 11.5, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#f6d36a'; ctx.lineWidth = 1.4; ctx.stroke();
      A.sym(ctx, emblem, 74, 70, 15, '#fff8e6');
    }
  }
  function sack(ctx, res) {
    ctx.save(); ctx.translate(50, 54);
    ctx.fillStyle = lin(ctx, -26, -10, 26, 30, [[0, '#d8bf8a'], [0.6, '#b8995e'], [1, '#7a5e30']]);
    ctx.beginPath(); ctx.moveTo(-8, -18); ctx.bezierCurveTo(-30, -10, -32, 22, -16, 28); ctx.quadraticCurveTo(0, 32, 16, 28); ctx.bezierCurveTo(32, 22, 30, -10, 8, -18); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,25,0.35)'; ctx.lineWidth = 0.8;
    for (let i = -20; i <= 20; i += 5) { ctx.beginPath(); ctx.moveTo(i, -8); ctx.quadraticCurveTo(i * 1.2, 10, i * 1.05, 26); ctx.stroke(); }
    ctx.fillStyle = '#b8995e'; ctx.beginPath(); ctx.moveTo(-8, -18); ctx.lineTo(-12, -28); ctx.lineTo(-2, -24); ctx.lineTo(4, -30); ctx.lineTo(8, -22); ctx.lineTo(13, -27); ctx.lineTo(8, -18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a3b1f'; rr(ctx, -10, -21, 20, 5, 2); ctx.fill();
    ctx.restore();
    // ресурс из мешка
    drawRes(ctx, res, 50, 56, 0.55);
  }
  function chest(ctx, col) {
    if (window.ChestArt && window.ChestArt.drawChest) {
      const c = String(col || '').toLowerCase();
      const kind = (c.includes('e06') || c.includes('e46') || c.includes('ff5') || c.includes('c13')) ? 'gems'
        : (c.includes('c8c') || c.includes('9aa') || c.includes('8d9') || c.includes('8fb')) ? 'silver'
        : 'gold';
      window.ChestArt.drawChest(ctx, 50, 56, 86, kind, null);
      return;
    }
    ctx.save(); ctx.translate(50, 56);
    ctx.fillStyle = lin(ctx, 0, -6, 0, 28, [[0, '#9a6a34'], [1, '#5a3a18']]); rr(ctx, -30, -4, 60, 32, 4); ctx.fill();
    ctx.fillStyle = lin(ctx, 0, -28, 0, -2, [[0, '#b07a40'], [1, '#6a4420']]); ctx.beginPath(); ctx.moveTo(-30, -2); ctx.bezierCurveTo(-30, -26, 30, -26, 30, -2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = col || '#d9a92e'; [-30, 26].forEach((x) => { ctx.fillRect(x, -16, 4, 44); }); ctx.fillRect(-30, -4, 60, 4);
    ctx.fillStyle = '#e8c35a'; rr(ctx, -6, -6, 12, 12, 2); ctx.fill(); ell(ctx, 0, 1, 1.8, 2.6, '#3a2208');
    ctx.restore();
  }
  function flask(ctx, liquid, emblem) {
    ctx.save(); ctx.translate(50, 54);
    ctx.fillStyle = 'rgba(220,240,255,0.35)'; ctx.beginPath(); ctx.arc(0, 8, 24, 0, TAU); ctx.fill(); ctx.fillRect(-7, -28, 14, 22);
    ctx.save(); ctx.beginPath(); ctx.arc(0, 8, 23, 0, TAU); ctx.clip();
    ctx.fillStyle = lin(ctx, 0, 0, 0, 32, [[0, shade(liquid, 0.25)], [1, shade(liquid, -0.35)]]); ctx.fillRect(-25, -2, 50, 36);
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.ellipse(0, -2, 23, 4, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 5; i++) ell(ctx, -10 + i * 5, 8 + (i % 2) * 8, 1.6, 1.6, 'rgba(255,255,255,0.5)');
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 8, 18, Math.PI * 1.15, Math.PI * 1.5); ctx.stroke();
    ctx.fillStyle = '#8a5a2e'; rr(ctx, -8, -34, 16, 9, 2); ctx.fill();
    ctx.fillStyle = '#d9a92e'; ctx.fillRect(-9, -27, 18, 3);
    ctx.restore();
    if (emblem) A.sym(ctx, emblem, 50, 63, 18, 'rgba(255,255,255,0.85)');
  }
  function book(ctx, col, gemCol) {
    ctx.save(); ctx.translate(50, 52); ctx.rotate(-0.12);
    ctx.fillStyle = '#efe3c2'; rr(ctx, -24, -28, 50, 58, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(120,100,60,0.5)'; ctx.lineWidth = 0.6; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(22, -24 + i * 9); ctx.lineTo(26, -24 + i * 9); ctx.stroke(); }
    ctx.fillStyle = lin(ctx, -28, -30, 22, 30, [[0, shade(col, 0.3)], [1, shade(col, -0.35)]]); rr(ctx, -28, -30, 50, 58, 5); ctx.fill();
    ctx.fillStyle = shade(col, -0.45); ctx.fillRect(-28, -30, 8, 58);
    ctx.strokeStyle = '#e8c35a'; ctx.lineWidth = 1.6; rr(ctx, -16, -22, 32, 42, 3); ctx.stroke();
    [[-16, -22], [16, -22], [-16, 20], [16, 20]].forEach((q) => ell(ctx, q[0], q[1], 2.4, 2.4, '#e8c35a'));
    ell(ctx, 0, -1, 7, 8, '#1a120b'); ctx.fillStyle = rad(ctx, -2, -4, 1, 8, [[0, '#fff'], [0.3, gemCol || '#7ad0ff'], [1, shade(gemCol || '#2a6aa0', -0.3)]]); ctx.beginPath(); ctx.ellipse(0, -1, 5.6, 6.6, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function shieldBubble(ctx) {
    ctx.fillStyle = rad(ctx, 50, 50, 10, 42, [[0, 'rgba(160,220,255,0.0)'], [0.75, 'rgba(160,220,255,0.25)'], [1, 'rgba(200,240,255,0.7)']]);
    ctx.beginPath(); ctx.arc(50, 52, 38, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(50, 52);
    ctx.fillStyle = lin(ctx, -22, -26, 22, 30, [[0, '#6fb0f0'], [1, '#1d4f96']]);
    ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(22, -20); ctx.quadraticCurveTo(22, 14, 0, 30); ctx.quadraticCurveTo(-22, 14, -22, -20); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e8c35a'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#e8c35a'; ctx.fillRect(-2, -20, 4, 40); ctx.fillRect(-15, -6, 30, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(-20, -18); ctx.quadraticCurveTo(-20, 0, -10, 14); ctx.lineTo(0, -26); ctx.fill();
    ctx.restore();
    sparkle(ctx, 76, 26, 6);
  }
  function key(ctx, gold) {
    const c = gold ? '#e8b923' : '#c8ccd2', d = gold ? '#9a6a08' : '#6a7078';
    ctx.save(); ctx.translate(50, 50); ctx.rotate(-0.75);
    ctx.lineCap = 'round';
    ctx.strokeStyle = d; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(34, 0); ctx.stroke();
    ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(34, 0); ctx.stroke();
    ctx.fillStyle = c; ctx.fillRect(22, 0, 6, 12); ctx.fillRect(31, 0, 5, 9);
    ctx.fillStyle = rad(ctx, -20, -4, 2, 16, [[0, '#fff'], [0.3, c], [1, d]]);
    ctx.beginPath(); ctx.arc(-18, 0, 15, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(-18, 0, 6, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ell(ctx, -18 + Math.cos(a) * 11, Math.sin(a) * 11, 2, 2, d); }
    ctx.restore();
  }
  function scrollIco(ctx, paper, deco) {
    ctx.save(); ctx.translate(50, 50); ctx.rotate(-0.2);
    ctx.fillStyle = lin(ctx, -24, 0, 24, 0, [[0, shade(paper, -0.2)], [0.5, paper], [1, shade(paper, -0.25)]]); ctx.fillRect(-22, -24, 44, 48);
    [[-26], [26]].forEach((q) => { ctx.fillStyle = lin(ctx, 0, q[0] - 5, 0, q[0] + 5, [[0, shade(paper, 0.1)], [1, shade(paper, -0.4)]]); rr(ctx, -26, q[0] - 5, 52, 10, 5); ctx.fill(); ell(ctx, -26, q[0], 3, 5, '#7a4a22'); ell(ctx, 26, q[0], 3, 5, '#7a4a22'); });
    if (deco) deco(ctx);
    else { ctx.strokeStyle = 'rgba(80,50,20,0.5)'; ctx.lineWidth = 1.4; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-15, -14 + i * 7); ctx.lineTo(15 - (i % 2) * 6, -14 + i * 7); ctx.stroke(); } }
    ctx.restore();
  }
  function bust(ctx, tint) {
    ctx.save(); ctx.translate(50, 54);
    const m = tint || '#e8e4dc';
    ctx.fillStyle = lin(ctx, -20, 20, 20, 34, [[0, shade(m, -0.1)], [1, shade(m, -0.4)]]); rr(ctx, -18, 22, 36, 10, 2); ctx.fill(); rr(ctx, -12, 16, 24, 7, 2); ctx.fill();
    ctx.fillStyle = lin(ctx, -26, -10, 26, 20, [[0, shade(m, 0.2)], [1, shade(m, -0.3)]]);
    ctx.beginPath(); ctx.moveTo(-26, 17); ctx.quadraticCurveTo(-24, 0, -8, -2); ctx.lineTo(8, -2); ctx.quadraticCurveTo(24, 0, 26, 17); ctx.closePath(); ctx.fill();
    ctx.fillRect(-6, -10, 12, 10);
    ctx.beginPath(); ctx.ellipse(0, -18, 11, 13, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.ellipse(4, -16, 6, 10, 0, -1.4, 1.5); ctx.fill();
    ctx.fillStyle = shade(m, 0.25); ctx.beginPath(); ctx.ellipse(0, -28, 11, 6, 0, Math.PI, 0); ctx.fill();
    ctx.restore();
  }
  // мраморный бюст конкретного командира — по его портрету
  function commanderBust(ctx, cmd) {
    if (!window.Portraits) { bust(ctx); return; }
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const x = c.getContext('2d');
    try { window.Portraits.draw(x, cmd, 128, { t: 0, smile: 0.2 }); } catch (e) { bust(ctx); return; }
    // в мрамор: обесцветить и осветлить
    const im = x.getImageData(0, 0, 128, 128), d = im.data;
    for (let i = 0; i < d.length; i += 4) { const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; const v = 70 + l * 0.75; d[i] = v * 1.02; d[i + 1] = v * 0.99; d[i + 2] = v * 0.93; }
    x.putImageData(im, 0, 0);
    ctx.save(); rr(ctx, 14, 12, 72, 72, 10); ctx.clip(); ctx.drawImage(c, 14, 12, 72, 72); ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.2; rr(ctx, 14, 12, 72, 72, 10); ctx.stroke();
  }

  /* ============================== иконки предметов ============================== */
  const SPEED = { univ: ['#8a63d2', 'clock'], build: ['#a0714a', 'hammer'], research: ['#3f63c9', 'book'], train: ['#c83a2a', 'sword'], heal: ['#2e8b57', 'heart'] };
  function durLabel(secs) {
    if (secs >= 86400) return Math.round(secs / 86400) + 'д';
    if (secs >= 3600) return Math.round(secs / 3600) + 'ч';
    return Math.round(secs / 60) + 'м';
  }
  const BOOST = {
    foodProd: ['food'], woodProd: ['wood'], stoneProd: ['stone'], goldProd: ['gold'], gatherAll: ['cart', '#3f8f3a'],
    allAtk: ['sword', '#c83a2a'], allDef: ['shield', '#3f63c9'], allHp: ['heart', '#2e8b57'], marchSpeed: ['boot', '#1a8a8a'], trainSpeed: ['clock', '#c83a2a'], trainCap: ['flag', '#c83a2a'], marchCap: ['flag', '#6a3aa0']
  };
  function itemIcon(id) {
    const D = window.GameData, it = D.ITEMS[id];
    if (!it) return icon('i2?', 96, (ctx) => frame(ctx, 0));
    return icon('i2' + id, 96, function (ctx) {
      let r = rarityOf(it.price || 0);
      if (it.cat === 'sculpt') r = { legendary: 4, epic: 3, elite: 2, advanced: 1 }[D.COMMANDERS[it.cmd].rarity] || 2;
      if (it.cat === 'cmd' && it.sculpt) r = { legendary: 4, epic: 3, elite: 2, advanced: 1 }[it.sculpt] || 2;
      frame(ctx, r);
      ctx.save(); rr(ctx, 6, 6, 88, 88, 13); ctx.clip();
      shadowOn(ctx, 4, 2, 0.45);
      switch (it.cat) {
        case 'speed': { const s = SPEED[it.kind] || SPEED.univ; shadowOff(ctx); hourglass(ctx, s[0], it.kind === 'univ' ? null : s[1]); label(ctx, durLabel(it.secs), 28, 80, 15); break; }
        case 'res':
          if (/^gems/.test(id)) { shadowOff(ctx); chest(ctx); gem(ctx, 50, 38, 0.55); gem(ctx, 34, 44, 0.35); gem(ctx, 66, 44, 0.38, '#7a5af0', '#3a1a8a'); }
          else { shadowOff(ctx); sack(ctx, it.res); }
          if (it.amount) label(ctx, A.fmtShort ? A.fmtShort(it.amount) : String(it.amount), 50, 84, 15);
          break;
        case 'boost': {
          shadowOff(ctx);
          const b = BOOST[it.eff];
          if (b && b.length === 1) { scrollIco(ctx, '#efe3c2', (c2) => { drawRes(c2, b[0], 0, 2, 0.48); }); label(ctx, '+' + (it.val || '') + '%', 70, 80, 13, '#bff5a0'); }
          else if (b) flask(ctx, b[1], b[0]);
          else scrollIco(ctx, '#efe3c2');
          if (it.secs) label(ctx, durLabel(it.secs), 26, 80, 13);
          break;
        }
        case 'shield': shadowOff(ctx); shieldBubble(ctx); if (it.secs) label(ctx, durLabel(it.secs), 28, 82, 14); break;
        case 'cmd':
          shadowOff(ctx);
          if (it.xp) { book(ctx, ['#6a3aa0', '#3a5aa0', '#2a7a5a', '#a03a3a', '#a07a1a'][Math.min(4, Math.floor(Math.log10(it.xp) - 2))] || '#6a3aa0'); label(ctx, (A.fmtShort ? A.fmtShort(it.xp) : it.xp) + ' оп.', 50, 84, 12); }
          else if (it.sculpt) { bust(ctx); }
          else if (id === 'starlight') { ctx.fillStyle = rad(ctx, 50, 48, 2, 34, [[0, '#fffbe0'], [0.3, '#ffd84a'], [1, 'rgba(255,200,60,0)']]); ctx.fillRect(10, 10, 80, 80); A.sym(ctx, 'star', 50, 48, 44, '#fff3a0'); sparkle(ctx, 26, 26, 6); sparkle(ctx, 74, 70, 5); }
          else { scrollIco(ctx, '#f3e6c4', (c2) => { c2.fillStyle = '#b8322a'; c2.beginPath(); c2.arc(0, 4, 8, 0, TAU); c2.fill(); A.sym(c2, 'star', 0, 4, 10, '#ffe08a'); }); }
          break;
        case 'sculpt': shadowOff(ctx); commanderBust(ctx, it.cmd); break;
        case 'key': shadowOff(ctx); key(ctx, id === 'key_gold'); break;
        case 'tp': shadowOff(ctx); scrollIco(ctx, '#e6f3ee', (c2) => { for (let i = 0; i < 3; i++) { c2.strokeStyle = ['#2a9a8a', '#6a3aa0', '#2a6aa0'][i]; c2.lineWidth = 2; c2.beginPath(); for (let a = 0; a < 9; a += 0.25) { const rr2 = a * 1.6 + i; c2.lineTo(Math.cos(a + i * 2) * rr2, Math.sin(a + i * 2) * rr2 * 0.9); } c2.stroke(); } }); break;
        case 'mat': {
          shadowOff(ctx);
          if (id === 'mat_leather') { ctx.fillStyle = lin(ctx, 20, 20, 80, 80, [[0, '#b8875a'], [1, '#6a4422']]); ctx.beginPath(); ctx.moveTo(24, 30); ctx.quadraticCurveTo(50, 18, 76, 30); ctx.quadraticCurveTo(84, 52, 74, 74); ctx.quadraticCurveTo(50, 84, 26, 74); ctx.quadraticCurveTo(16, 52, 24, 30); ctx.fill(); ctx.strokeStyle = '#f0d0a0'; ctx.setLineDash([3, 3]); ctx.lineWidth = 1.4; ctx.stroke(); ctx.setLineDash([]); }
          else if (id === 'mat_ironore') { stones(ctx, 52, 52, 0.85); [[40, 44], [56, 50], [46, 58]].forEach((q) => sparkle(ctx, q[0], q[1], 4, '#d8e8ff')); }
          else if (id === 'mat_ebony') logs(ctx, 50, 52, 0.8);
          else { ctx.strokeStyle = '#f2ece0'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(30, 70); ctx.lineTo(70, 30); ctx.stroke(); [[30, 70], [70, 30]].forEach((q) => { ell(ctx, q[0] - 4, q[1] - 4, 6, 6, '#f2ece0'); ell(ctx, q[0] + 4, q[1] + 4, 6, 6, '#f2ece0'); }); }
          break;
        }
        default:
          shadowOff(ctx);
          if (it.ap) { flask(ctx, '#3fbf4a', null); A.sym(ctx, 'boot', 50, 62, 16, '#ffffffcc'); label(ctx, '+' + it.ap, 50, 84, 14); }
          else if (it.vip) { ctx.fillStyle = rad(ctx, 50, 50, 4, 34, [[0, '#fff3c0'], [0.5, '#e8b923'], [1, '#9a6a08']]); ctx.beginPath(); ctx.arc(50, 48, 28, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff3c0'; ctx.lineWidth = 2; ctx.stroke(); label(ctx, 'VIP', 50, 44, 17, '#fff'); label(ctx, '+' + it.vip, 50, 82, 14); }
          else if (id === 'blueprint') scrollIco(ctx, '#3a72c0', (c2) => { c2.strokeStyle = 'rgba(255,255,255,0.8)'; c2.lineWidth = 1.2; c2.strokeRect(-14, -14, 28, 26); c2.beginPath(); c2.moveTo(-14, -2); c2.lineTo(14, -2); c2.moveTo(0, -14); c2.lineTo(0, 12); c2.moveTo(-8, -8); c2.lineTo(-2, -8); c2.stroke(); });
          else if (id === 'builder_2d') { A.sym(ctx, 'hammer', 44, 50, 52, '#e8e2d6'); A.sym(ctx, 'hammer', 44, 50, 46, '#8a5a2e'); label(ctx, '2д', 72, 78, 15); }
          else if (id === 'civ_change') { ctx.fillStyle = rad(ctx, 44, 44, 4, 30, [[0, '#9ad0f0'], [1, '#1d5a96']]); ctx.beginPath(); ctx.arc(50, 50, 28, 0, TAU); ctx.fill(); ctx.fillStyle = '#4f9a4a'; ctx.beginPath(); ctx.ellipse(42, 42, 10, 7, 0.5, 0, TAU); ctx.ellipse(60, 60, 9, 6, 0.2, 0, TAU); ctx.fill(); }
          else if (id === 'name_change') scrollIco(ctx, '#f3e6c4', (c2) => { c2.strokeStyle = '#3a2a1a'; c2.lineWidth = 1.2; c2.beginPath(); c2.moveTo(-14, 8); c2.bezierCurveTo(-6, -6, 2, 14, 12, 0); c2.stroke(); c2.fillStyle = '#f2ece0'; c2.beginPath(); c2.moveTo(10, 4); c2.quadraticCurveTo(28, -24, 22, -30); c2.quadraticCurveTo(14, -12, 8, 2); c2.fill(); });
          else scrollIco(ctx, '#efe3c2');
      }
      shadowOff(ctx);
      ctx.restore();
    });
  }

  /* ============================== иконки меню ============================== */
  const NAV = {
    map: function (ctx) { scrollIco(ctx, '#efe0b8', (c2) => { c2.fillStyle = '#7ab0d0'; c2.beginPath(); c2.ellipse(8, 6, 10, 8, 0, 0, TAU); c2.fill(); c2.fillStyle = '#7aa653'; c2.beginPath(); c2.ellipse(-8, -6, 10, 7, 0.4, 0, TAU); c2.fill(); c2.strokeStyle = '#b8322a'; c2.lineWidth = 2; c2.setLineDash([3, 2.5]); c2.beginPath(); c2.moveTo(-14, 12); c2.quadraticCurveTo(-4, -2, 10, -12); c2.stroke(); c2.setLineDash([]); c2.strokeStyle = '#b8322a'; c2.lineWidth = 2.4; c2.beginPath(); c2.moveTo(8, -16); c2.lineTo(14, -10); c2.moveTo(14, -16); c2.lineTo(8, -10); c2.stroke(); }); },
    city: function (ctx) { ctx.save(); ctx.translate(50, 52); ctx.fillStyle = lin(ctx, 0, -10, 0, 30, [[0, '#d8d0c0'], [1, '#8a8478']]); ctx.fillRect(-28, -2, 56, 30); ctx.fillRect(-32, -16, 14, 44); ctx.fillRect(18, -16, 14, 44); ctx.fillRect(-10, -22, 20, 22); ctx.fillStyle = '#c0392b'; [[-25, -16], [25, -16], [0, -22]].forEach((q) => { ctx.beginPath(); ctx.moveTo(q[0] - 9, q[1]); ctx.lineTo(q[0], q[1] - 16); ctx.lineTo(q[0] + 9, q[1]); ctx.fill(); }); ctx.fillStyle = '#4a2c12'; ctx.beginPath(); ctx.moveTo(-7, 28); ctx.lineTo(-7, 14); ctx.quadraticCurveTo(0, 6, 7, 14); ctx.lineTo(7, 28); ctx.fill(); ctx.fillStyle = '#2a3140'; [-27, 23].forEach((x) => ctx.fillRect(x, -4, 4, 7)); ctx.restore(); },
    cmds: function (ctx) { ctx.save(); ctx.translate(50, 54); ctx.fillStyle = lin(ctx, -24, -24, 24, 24, [[0, '#e8ecf0'], [0.5, '#9aa3ad'], [1, '#5a626c']]); ctx.beginPath(); ctx.moveTo(-24, 22); ctx.lineTo(-24, -4); ctx.bezierCurveTo(-24, -30, 24, -30, 24, -4); ctx.lineTo(24, 22); ctx.lineTo(10, 22); ctx.lineTo(10, 4); ctx.lineTo(-10, 4); ctx.lineTo(-10, 22); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#1a120b'; ctx.fillRect(-14, -4, 28, 5); ctx.fillStyle = '#c8a24a'; ctx.fillRect(-2, -30, 4, 30); ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(0, -28); ctx.bezierCurveTo(18, -46, 34, -30, 30, -10); ctx.bezierCurveTo(24, -26, 12, -28, 2, -22); ctx.fill(); ctx.restore(); },
    bag: function (ctx) { ctx.save(); ctx.translate(50, 54); ctx.fillStyle = lin(ctx, -26, -20, 26, 30, [[0, '#b8875a'], [1, '#5a3a1c']]); ctx.beginPath(); ctx.moveTo(-26, -6); ctx.quadraticCurveTo(-30, 30, 0, 30); ctx.quadraticCurveTo(30, 30, 26, -6); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#8a5a30'; ctx.beginPath(); ctx.moveTo(-26, -6); ctx.lineTo(26, -6); ctx.lineTo(18, -18); ctx.lineTo(-18, -18); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#4a2c12'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -18, 12, Math.PI, 0); ctx.stroke(); ctx.fillStyle = '#e8c35a'; rr(ctx, -6, 0, 12, 10, 2); ctx.fill(); ctx.restore(); },
    mug: function (ctx) { ctx.save(); ctx.translate(46, 54); ctx.fillStyle = lin(ctx, -18, 0, 18, 0, [[0, '#9a6a34'], [0.5, '#c08a4a'], [1, '#6a4420']]); rr(ctx, -18, -16, 36, 44, 4); ctx.fill(); ctx.strokeStyle = '#4a2c12'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(20, 6, 10, -1.3, 1.3); ctx.stroke(); ctx.fillStyle = '#b8b0a0'; [-12, 22].forEach((y) => ctx.fillRect(-18, y, 36, 4)); ctx.fillStyle = '#fffaf0'; [[-12, -18], [-2, -22], [8, -20], [16, -16], [-16, -14]].forEach((q) => { ctx.beginPath(); ctx.arc(q[0], q[1], 7, 0, TAU); ctx.fill(); }); ctx.restore(); },
    market: function (ctx) { ctx.save(); ctx.translate(50, 50); ctx.strokeStyle = '#c8a24a'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, 28); ctx.moveTo(-14, 30); ctx.lineTo(14, 30); ctx.moveTo(-30, -18); ctx.lineTo(30, -18); ctx.stroke(); ctx.lineWidth = 1.4; [[-26], [26]].forEach((q) => { ctx.beginPath(); ctx.moveTo(q[0], -18); ctx.lineTo(q[0] - 12, 8); ctx.moveTo(q[0], -18); ctx.lineTo(q[0] + 12, 8); ctx.stroke(); ctx.fillStyle = lin(ctx, 0, 6, 0, 16, [[0, '#f6d36a'], [1, '#9a6a08']]); ctx.beginPath(); ctx.ellipse(q[0], 8, 14, 5, 0, 0, Math.PI); ctx.fill(); }); coin(ctx, -26, 2, 7, 0.45); gem(ctx, 26, 0, 0.22); ell(ctx, 0, -32, 5, 5, '#e8c35a'); ctx.restore(); },
    shield: function (ctx) { ctx.save(); ctx.translate(50, 52); ctx.fillStyle = lin(ctx, -24, -28, 24, 30, [[0, '#4f8fd6'], [1, '#1d3f7a']]); ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(26, -20); ctx.quadraticCurveTo(26, 16, 0, 32); ctx.quadraticCurveTo(-26, 16, -26, -20); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#e8c35a'; ctx.lineWidth = 3.4; ctx.stroke(); ctx.fillStyle = '#e8c35a'; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, 32); ctx.quadraticCurveTo(-26, 16, -26, -20); ctx.closePath(); ctx.globalAlpha = 0.25; ctx.fill(); ctx.globalAlpha = 1; A.sym(ctx, 'flag', 2, 0, 30, '#fff3d0'); ctx.restore(); },
    mail: function (ctx) { ctx.save(); ctx.translate(50, 52); ctx.fillStyle = lin(ctx, 0, -20, 0, 22, [[0, '#f8eed6'], [1, '#d8c49a']]); rr(ctx, -30, -20, 60, 42, 4); ctx.fill(); ctx.strokeStyle = 'rgba(120,90,50,0.6)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-30, -20); ctx.lineTo(0, 4); ctx.lineTo(30, -20); ctx.moveTo(-30, 22); ctx.lineTo(-8, 0); ctx.moveTo(30, 22); ctx.lineTo(8, 0); ctx.stroke(); ctx.fillStyle = rad(ctx, -2, 0, 1, 10, [[0, '#e85a4a'], [1, '#8a1a10']]); ctx.beginPath(); ctx.arc(0, 4, 9, 0, TAU); ctx.fill(); A.sym(ctx, 'crown', 0, 4, 10, '#ffd0c0'); ctx.restore(); },
    scroll: function (ctx) { scrollIco(ctx, '#f3e6c4', (c2) => { c2.strokeStyle = '#2e7d32'; c2.lineWidth = 3; c2.lineCap = 'round'; for (let i = 0; i < 3; i++) { c2.beginPath(); c2.moveTo(-14, -12 + i * 11); c2.lineTo(-10, -8 + i * 11); c2.lineTo(-4, -16 + i * 11); c2.stroke(); c2.strokeStyle = 'rgba(80,50,20,0.55)'; c2.lineWidth = 1.6; c2.beginPath(); c2.moveTo(0, -12 + i * 11); c2.lineTo(14, -12 + i * 11); c2.stroke(); c2.strokeStyle = '#2e7d32'; c2.lineWidth = 3; } }); },
    chat: function (ctx) { ctx.save(); ctx.translate(50, 50); ctx.fillStyle = lin(ctx, 0, -26, 0, 24, [[0, '#fffaf0'], [1, '#d8c49a']]); ctx.beginPath(); ctx.ellipse(0, -4, 32, 22, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-14, 12); ctx.lineTo(-20, 30); ctx.lineTo(2, 16); ctx.fill(); [-12, 0, 12].forEach((x) => ell(ctx, x, -4, 4, 4, '#6b5a43')); ctx.restore(); },
    menu: function (ctx) { ctx.save(); ctx.translate(50, 50); [-14, 0, 14].forEach((y) => { ctx.fillStyle = lin(ctx, 0, y - 4, 0, y + 4, [[0, '#f6d36a'], [1, '#9a6a08']]); rr(ctx, -26, y - 4, 52, 8, 4); ctx.fill(); }); ctx.restore(); },
    crown: function (ctx) { NAV.cmds(ctx); }
  };
  function navIcon(k) {
    return icon('nav' + k, 80, (ctx) => { shadowOn(ctx, 4, 2, 0.55); (NAV[k] || NAV.menu)(ctx); shadowOff(ctx); });
  }

  /* ============================== экспорт ============================== */
  A.fmtShort = function (n) { return n >= 1e6 ? (n / 1e6).toFixed(n % 1e6 ? 1 : 0) + 'M' : n >= 1000 ? Math.round(n / 1000) + 'K' : String(n); };
  A.resIcon = resIcon;
  A.itemIcon = itemIcon;
  A.navIcon = navIcon;
  A.iconFrame = frame;
  A.drawResIcon = drawRes;
  A.icons = { coin: coin, gem: gem, wheat: wheat, logs: logs, stones: stones, goldPile: goldPile, rr: rr, frame: frame, sparkle: sparkle, label: label, lin: lin, rad: rad, ell: ell, shadowOn: shadowOn, shadowOff: shadowOff, icon: icon };
})();
