/*
 * Королевства — объекты карты королевства: лагеря и крепости варваров, ресурсные точки,
 * города, деревья и горы. Плюс «якоря» анимации (костры, факелы, флаги, блеск золота и самоцветов).
 */
(function () {
  'use strict';
  const A = window.Art;
  const T = A._;
  const CP = A.cityProps;
  const P = T.P, shade = T.shade, mix = T.mix;
  const box = T.box, pyramid = T.pyramid, cyl = T.cyl, cone = T.cone, custom = T.custom, gable = T.gable;
  const tbox = CP.tbox, tgable = CP.tgable, tpyramid = CP.tpyramid, ttower = CP.ttower, poly = CP.poly, seg = CP.seg;
  const TAU = Math.PI * 2;
  const R2 = Math.SQRT2;

  // кэш спрайтов объектов с обрезкой прозрачных полей
  const cropped = new Set();
  function cachedCrop(key, fn, W, H, oy) {
    const spr = T.cachedPrims(key, fn, W, H, oy);
    if (!cropped.has(key) && A.cropSprite) { cropped.add(key); A.cropSprite(spr); }
    return spr;
  }

  /* ============================== помощники ============================== */
  function rgba(hex, a) { const c = T.hexToRgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  // мягкое пятно земли в начале координат
  function patch(ctx, rx, ry, col, a) {
    ctx.save(); ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx);
    g.addColorStop(0, rgba(col, a)); g.addColorStop(0.65, rgba(col, a * 0.85)); g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function shadowEll(ctx, x, y, rx, ry, a) { ctx.fillStyle = 'rgba(0,0,0,' + (a || 0.2) + ')'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); }
  // кольцо на высоте z вокруг конуса (видимая передняя половина)
  function ring(ctx, x, y, z, r, col, lw) {
    const c = P(x, y, z);
    ctx.strokeStyle = col; ctx.lineWidth = lw || 0.8;
    ctx.beginPath(); ctx.ellipse(c[0], c[1], r * 32 * R2, r * 16 * R2, 0, 0.05, Math.PI - 0.05); ctx.stroke();
  }
  function bones(ctx, rr, n, spread) {
    ctx.strokeStyle = '#ece6d6'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = (rr() - 0.5) * spread, y = (rr() - 0.5) * spread * 0.5, a = rr() * Math.PI;
      ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * 3, y - Math.sin(a) * 1.5); ctx.lineTo(x + Math.cos(a) * 3, y + Math.sin(a) * 1.5); ctx.stroke();
      ctx.fillStyle = '#ece6d6'; ctx.beginPath(); ctx.arc(x - Math.cos(a) * 3, y - Math.sin(a) * 1.5, 0.9, 0, TAU); ctx.arc(x + Math.cos(a) * 3, y + Math.sin(a) * 1.5, 0.9, 0, TAU); ctx.fill();
    }
    ctx.lineCap = 'butt';
  }
  function pebbles(ctx, rr, n, spread, col) {
    for (let i = 0; i < n; i++) {
      const x = (rr() - 0.5) * spread, y = (rr() - 0.5) * spread * 0.5, s = 1 + rr() * 2;
      ctx.fillStyle = shade(col, (rr() - 0.5) * 0.3); ctx.beginPath(); ctx.ellipse(x, y, s * 1.3, s * 0.8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.ellipse(x - s * 0.3, y - s * 0.3, s * 0.6, s * 0.35, 0, 0, TAU); ctx.fill();
    }
  }
  function grassTufts(ctx, rr, n, spread, col) {
    ctx.lineWidth = 0.8;
    for (let i = 0; i < n; i++) {
      const x = (rr() - 0.5) * spread, y = (rr() - 0.5) * spread * 0.5;
      ctx.strokeStyle = shade(col, (rr() - 0.5) * 0.3);
      ctx.beginPath(); ctx.moveTo(x - 1.5, y); ctx.lineTo(x - 2.2, y - 3); ctx.moveTo(x, y); ctx.lineTo(x, y - 4); ctx.moveTo(x + 1.5, y); ctx.lineTo(x + 2.4, y - 3); ctx.stroke();
    }
  }

  /* ============================== деревья ============================== */
  // painterly-дерево в экранных координатах (низ ствола в 0,0)
  function drawTree(ctx, x, y, s, col, kind, rr) {
    shadowEll(ctx, x + 5 * s, y + 1, 11 * s, 4.5 * s, 0.18);
    if (kind === 'pine' || kind === 'snowpine') {
      ctx.fillStyle = '#5b3b22'; ctx.fillRect(x - 1.2 * s, y - 7 * s, 2.4 * s, 7 * s);
      const tiers = 4;
      for (let i = 0; i < tiers; i++) {
        const w = (13 - i * 2.6) * s, yb = y - (5 + i * 7) * s, h = 13 * s;
        ctx.fillStyle = shade(col, -0.12 + i * 0.04);
        ctx.beginPath(); ctx.moveTo(x - w, yb); ctx.quadraticCurveTo(x - w * 0.3, yb - h * 0.45, x, yb - h); ctx.quadraticCurveTo(x + w * 0.3, yb - h * 0.45, x + w, yb); ctx.quadraticCurveTo(x, yb + 2.5 * s, x - w, yb); ctx.fill();
        // свет слева
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.moveTo(x - w * 0.95, yb - 0.5); ctx.quadraticCurveTo(x - w * 0.3, yb - h * 0.45, x, yb - h); ctx.lineTo(x - w * 0.15, yb - 1); ctx.fill();
        if (kind === 'snowpine') { ctx.fillStyle = 'rgba(250,252,255,0.92)'; ctx.beginPath(); ctx.moveTo(x - w * 0.55, yb - h * 0.35); ctx.quadraticCurveTo(x - w * 0.2, yb - h * 0.7, x, yb - h); ctx.quadraticCurveTo(x + w * 0.2, yb - h * 0.7, x + w * 0.5, yb - h * 0.4); ctx.quadraticCurveTo(x, yb - h * 0.5, x - w * 0.55, yb - h * 0.35); ctx.fill(); }
      }
      return;
    }
    if (kind === 'birch') {
      ctx.fillStyle = '#ece8df'; ctx.fillRect(x - 1.1 * s, y - 16 * s, 2.2 * s, 16 * s);
      ctx.fillStyle = '#3a3a3a'; for (let i = 0; i < 4; i++) ctx.fillRect(x - 1.1 * s, y - (3 + i * 3.6) * s, 1.4 * s, 0.7 * s);
      const blobs = [[0, -22, 7], [-4.5, -18, 5.5], [4.5, -19, 5.5], [0, -27, 5]];
      blobs.forEach((b, i) => { ctx.fillStyle = shade(col, 0.12 - i * 0.04); ctx.beginPath(); ctx.ellipse(x + b[0] * s, y + b[1] * s, b[2] * s, b[2] * s * 1.1, 0, 0, TAU); ctx.fill(); });
      return;
    }
    // круглое лиственное
    ctx.fillStyle = '#5d3f24'; ctx.beginPath(); ctx.moveTo(x - 1.8 * s, y); ctx.lineTo(x - 1 * s, y - 11 * s); ctx.lineTo(x + 1 * s, y - 11 * s); ctx.lineTo(x + 1.8 * s, y); ctx.fill();
    const blobs = [[0, -17, 9.5], [-6.5, -13, 6.5], [6.5, -13.5, 6.8], [-3.5, -22, 6.5], [4, -22, 6]];
    blobs.forEach((b) => { ctx.fillStyle = shade(col, -0.18); ctx.beginPath(); ctx.arc(x + b[0] * s + 1, y + b[1] * s + 1.2, b[2] * s, 0, TAU); ctx.fill(); });
    blobs.forEach((b) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + b[0] * s, y + b[1] * s, b[2] * s, 0, TAU); ctx.fill(); });
    ctx.fillStyle = 'rgba(255,255,230,0.18)';
    blobs.forEach((b) => { ctx.beginPath(); ctx.arc(x + b[0] * s - b[2] * s * 0.3, y + b[1] * s - b[2] * s * 0.35, b[2] * s * 0.5, 0, TAU); ctx.fill(); });
    if (rr && rr() < 0.4) { // плоды/цветы
      ctx.fillStyle = rr() < 0.5 ? '#d84a3a' : '#f3e6a8';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + (rr() - 0.5) * 16 * s, y - (12 + rr() * 12) * s, 1 * s, 0, TAU); ctx.fill(); }
    }
  }

  /* ============================== горы ============================== */
  function drawPeak(ctx, x, y, w, h, base, snow, rr) {
    // гранёная вершина: левая грань светлее, правая темнее
    const tipx = x + (rr() - 0.5) * w * 0.25, tipy = y - h;
    const l = [x - w, y], r = [x + w, y], m = [x + (rr() - 0.4) * w * 0.3, y + 3];
    const ridge = [tipx + w * 0.1, y - h * 0.45];
    ctx.fillStyle = shade(base, 0.12); ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.lineTo(tipx, tipy); ctx.lineTo(ridge[0], ridge[1]); ctx.lineTo(m[0], m[1]); ctx.closePath(); ctx.fill();
    ctx.fillStyle = shade(base, -0.22); ctx.beginPath(); ctx.moveTo(r[0], r[1]); ctx.lineTo(tipx, tipy); ctx.lineTo(ridge[0], ridge[1]); ctx.lineTo(m[0], m[1]); ctx.closePath(); ctx.fill();
    // трещины
    ctx.strokeStyle = 'rgba(40,30,25,0.25)'; ctx.lineWidth = 0.8;
    for (let i = 0; i < 3; i++) { const k = 0.3 + rr() * 0.5; ctx.beginPath(); ctx.moveTo(tipx + (l[0] - tipx) * k, tipy + (l[1] - tipy) * k); ctx.lineTo(tipx + (l[0] - tipx) * k + 4 + rr() * 4, tipy + (l[1] - tipy) * k + 5); ctx.stroke(); }
    if (snow) {
      const k = 0.32;
      ctx.fillStyle = '#f6f8fa';
      ctx.beginPath(); ctx.moveTo(tipx, tipy); ctx.lineTo(tipx + (l[0] - tipx) * k, tipy + (l[1] - tipy) * k);
      ctx.lineTo(tipx + (l[0] - tipx) * k * 0.6 + 2, tipy + (l[1] - tipy) * k * 0.8); ctx.lineTo(tipx - 1, tipy + h * k * 0.75);
      ctx.lineTo(tipx + (r[0] - tipx) * k * 0.5, tipy + (r[1] - tipy) * k * 0.85); ctx.lineTo(tipx + (r[0] - tipx) * k, tipy + (r[1] - tipy) * k); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(160,180,210,0.5)'; ctx.beginPath(); ctx.moveTo(tipx, tipy); ctx.lineTo(tipx + (r[0] - tipx) * k, tipy + (r[1] - tipy) * k); ctx.lineTo(tipx + (r[0] - tipx) * k * 0.5, tipy + (r[1] - tipy) * k * 0.85); ctx.lineTo(tipx - 1, tipy + h * k * 0.75); ctx.closePath(); ctx.fill();
    }
  }
  function drawMountain(ctx, v) {
    const rr = T.rnd(T.hash('mnt' + v));
    shadowEll(ctx, 4, 4, 44, 16, 0.2);
    patch(ctx, 46, 20, '#6f6a5c', 0.55);
    const peaks = v === 0 ? [[-10, 2, 22, 36], [12, 6, 18, 26]] : v === 1 ? [[0, 2, 26, 48], [-20, 8, 16, 22], [18, 8, 15, 20]] : [[-6, 0, 22, 40], [14, 4, 20, 34], [-22, 9, 13, 16]];
    peaks.sort((a, b) => a[1] - b[1]).forEach((p, i) => drawPeak(ctx, p[0], p[1], p[2], p[3], ['#857c6e', '#7a7266', '#8d8476'][i % 3], p[3] > 30, rr));
    pebbles(ctx, rr, 6, 70, '#7d766a');
    grassTufts(ctx, rr, 5, 80, '#4f7f3a');
  }

  /* ============================== мелкий декор ============================== */
  function drawDecor(ctx, kind, v) {
    const rr = T.rnd(T.hash('dec2' + kind + v));
    switch (kind) {
      case 'tree': drawTree(ctx, 0, 0, 0.95 + (v % 3) * 0.12, ['#2f6b33', '#3b7d3a', '#447f2f', '#4f8a3a'][v % 4], v % 3 === 1 ? 'pine' : v % 5 === 4 ? 'birch' : 'round', rr); break;
      case 'snowpine': drawTree(ctx, 0, 0, 0.9 + v * 0.1, '#2f5a3a', 'snowpine', rr); break;
      case 'mount': drawMountain(ctx, v % 3); break;
      case 'rock': {
        shadowEll(ctx, 3, 1, 10, 3.5, 0.18);
        const c = ['#8f897d', '#a39d90', '#7d776b'][v % 3];
        ctx.fillStyle = shade(c, -0.2); ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-6, -7); ctx.lineTo(1, -10); ctx.lineTo(8, -5); ctx.lineTo(9, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = shade(c, 0.1); ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-6, -7); ctx.lineTo(1, -10); ctx.lineTo(0, -2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#5d8a3e'; ctx.beginPath(); ctx.ellipse(-3, -8, 3, 1.2, -0.3, 0, TAU); ctx.fill();
        break;
      }
      case 'bush': {
        shadowEll(ctx, 2, 1, 9, 3, 0.16);
        const c = ['#4f8a3a', '#5a9440', '#3f7a33'][v % 3];
        [[-4, -4, 5], [3, -4, 5], [0, -7, 5.5]].forEach((b) => { ctx.fillStyle = shade(c, -0.15); ctx.beginPath(); ctx.arc(b[0] + 0.8, b[1] + 0.8, b[2], 0, TAU); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(b[0], b[1], b[2], 0, TAU); ctx.fill(); });
        if (v % 2) { ctx.fillStyle = ['#e74c3c', '#f1c40f', '#ecf0f1'][v % 3]; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc((rr() - 0.5) * 12, -3 - rr() * 7, 0.9, 0, TAU); ctx.fill(); } }
        break;
      }
      case 'flowers': {
        for (let i = 0; i < 14; i++) {
          const x = (rr() - 0.5) * 26, y = (rr() - 0.5) * 12;
          ctx.strokeStyle = '#4f7f3a'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 3); ctx.stroke();
          ctx.fillStyle = ['#e74c3c', '#f1c40f', '#ecf0f1', '#9b59b6', '#e84393'][(v + i) % 5]; ctx.beginPath(); ctx.arc(x, y - 3.4, 1.2, 0, TAU); ctx.fill();
        }
        break;
      }
      case 'reeds': {
        ctx.lineWidth = 0.9;
        for (let i = 0; i < 9; i++) { const x = (rr() - 0.5) * 18, h = 7 + rr() * 6; ctx.strokeStyle = shade('#6f8a3a', (rr() - 0.5) * 0.3); ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + 1, -h * 0.6, x + (rr() - 0.5) * 3, -h); ctx.stroke(); if (rr() < 0.4) { ctx.fillStyle = '#6d4424'; ctx.fillRect(x - 0.8, -h - 3, 1.6, 3.5); } }
        break;
      }
      case 'dry': {
        shadowEll(ctx, 2, 1, 7, 2.5, 0.14);
        ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 0.9;
        for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (rr() - 0.5) * 1.8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 8, Math.sin(a) * 8); ctx.stroke(); }
        ctx.fillStyle = '#a89a5a'; ctx.beginPath(); ctx.ellipse(0, -2, 5, 2.5, 0, 0, TAU); ctx.fill();
        break;
      }
    }
  }
  function mapDecor(kind, v) {
    const big = kind === 'mount';
    return T.cachedPrims('d2' + kind + v, function (ctx) { drawDecor(ctx, kind, v); return null; }, big ? 130 : 70, big ? 110 : 80, big ? 70 : 64);
  }

  /* ============================== варвары ============================== */
  function tipi(x, y, s, col, paint) {
    return custom(x, y, 0, function (ctx) {
      const h = 26 * s, r = 0.27 * s;
      cone(x, y, 0, r, h, col, { sides: 10 }).draw(ctx);
      ring(ctx, x, y, h * 0.3, r * 0.7, 'rgba(50,30,15,0.45)', 0.8);
      if (paint) { ring(ctx, x, y, h * 0.18, r * 0.82, paint, 1.6); ring(ctx, x, y, h * 0.5, r * 0.5, paint, 1.2); }
      // шесты
      const ap = P(x, y, h);
      ctx.strokeStyle = '#3d2b1c'; ctx.lineWidth = 1.1;
      [[-4, -6], [-1.2, -8], [2.4, -7.4], [4.6, -5]].forEach((d) => { ctx.beginPath(); ctx.moveTo(ap[0] + d[0] * 0.2, ap[1] + 2); ctx.lineTo(ap[0] + d[0] * s, ap[1] + d[1] * s); ctx.stroke(); });
      // вход
      const dp = P(x + r * 0.72, y + r * 0.72, 0);
      ctx.fillStyle = 'rgba(25,15,8,0.85)'; ctx.beginPath(); ctx.moveTo(dp[0] - 3.5 * s, dp[1]); ctx.lineTo(dp[0] - 0.6 * s, dp[1] - 11 * s); ctx.lineTo(dp[0] + 2.6 * s, dp[1]); ctx.closePath(); ctx.fill();
      ctx.fillStyle = shade(col, 0.15); ctx.beginPath(); ctx.moveTo(dp[0] + 2.6 * s, dp[1]); ctx.lineTo(dp[0] - 0.6 * s, dp[1] - 11 * s); ctx.lineTo(dp[0] + 4.6 * s, dp[1] - 1); ctx.closePath(); ctx.fill();
    });
  }
  function hut(x, y, w, d, wall, roof) {
    return [tbox(x, y, 0, w, d, 9, wall, { tex: 'plank', plinth: false, door: { pos: 0.5, ww: 0.07, hh: 7, col: '#2a1a10' } }), tgable(x, y, 9, w, d, 10, roof, 'x', { tex: 'thatch', ov: 0.08 })];
  }
  function totem(x, y, h, skull, horns) {
    return custom(x, y, 0, function (ctx) {
      cyl(x, y, 0, 0.05, h, '#5d4027', { sides: 6 }).draw(ctx);
      [h * 0.3, h * 0.55].forEach((zz, i) => { const p = P(x, y, zz); ctx.fillStyle = i ? '#a33b2f' : '#2f5f8a'; ctx.fillRect(p[0] - 2.4, p[1] - 2, 4.8, 2); });
      const s = P(x, y, h + 3);
      if (horns) { ctx.strokeStyle = '#efe6cf'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(s[0] - 3, s[1] - 1); ctx.quadraticCurveTo(s[0] - 9, s[1] - 2, s[0] - 8, s[1] - 9); ctx.moveTo(s[0] + 3, s[1] - 1); ctx.quadraticCurveTo(s[0] + 9, s[1] - 2, s[0] + 8, s[1] - 9); ctx.stroke(); ctx.lineCap = 'butt'; }
      if (skull) {
        ctx.fillStyle = '#efe9da'; ctx.beginPath(); ctx.arc(s[0], s[1] - 1, 3.4, 0, TAU); ctx.fill(); ctx.fillRect(s[0] - 2, s[1] + 1, 4, 2.6);
        ctx.fillStyle = '#1d140c'; ctx.beginPath(); ctx.arc(s[0] - 1.2, s[1] - 1, 0.9, 0, TAU); ctx.arc(s[0] + 1.2, s[1] - 1, 0.9, 0, TAU); ctx.fill();
      }
    });
  }
  function stakes(x, y, list, h, col, d) {
    // list: [[x,y],...] — заострённые колья
    const o = custom(x, y, 0, function (ctx) {
      list.forEach((q) => {
        const a = P(q[0], q[1], 0), b = P(q[0], q[1], h);
        ctx.strokeStyle = shade(col, -0.2); ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1] + 2); ctx.stroke();
        ctx.strokeStyle = shade(col, 0.12); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(a[0] - 0.8, a[1]); ctx.lineTo(b[0] - 0.8, b[1] + 2); ctx.stroke();
        ctx.fillStyle = shade(col, 0.25); ctx.beginPath(); ctx.moveTo(b[0] - 1.7, b[1] + 2); ctx.lineTo(b[0], b[1] - 3); ctx.lineTo(b[0] + 1.7, b[1] + 2); ctx.closePath(); ctx.fill();
      });
      // перекладины
      ctx.strokeStyle = 'rgba(40,25,10,0.55)'; ctx.lineWidth = 1;
      for (let i = 0; i < list.length - 1; i++) { const a = P(list[i][0], list[i][1], h * 0.35), b = P(list[i + 1][0], list[i + 1][1], h * 0.35); if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 14) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } }
    });
    if (d != null) o.d = d;
    return o;
  }
  function campfireBase(x, y) {
    return custom(x, y, 0, function (ctx) {
      const c = P(x, y, 0);
      ctx.fillStyle = 'rgba(30,20,10,0.5)'; ctx.beginPath(); ctx.ellipse(c[0], c[1], 7, 3.5, 0, 0, TAU); ctx.fill();
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ctx.fillStyle = i % 2 ? '#8f897d' : '#a39d90'; ctx.beginPath(); ctx.ellipse(c[0] + Math.cos(a) * 7, c[1] + Math.sin(a) * 3.6, 2, 1.4, 0, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = '#4a2e1a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(c[0] - 4, c[1] + 1); ctx.lineTo(c[0] + 4, c[1] - 1); ctx.moveTo(c[0] - 3, c[1] - 1.5); ctx.lineTo(c[0] + 3, c[1] + 1.5); ctx.stroke();
    });
  }
  function hideRack(x, y) {
    return custom(x, y, 0, function (ctx) {
      ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 1.2;
      seg(ctx, [[[x - 0.15, y, 0], [x - 0.15, y, 15]], [[x + 0.15, y, 0], [x + 0.15, y, 15]], [[x - 0.17, y, 14], [x + 0.17, y, 14]]]);
      poly(ctx, [[x - 0.12, y + 0.004, 13.5], [x + 0.12, y + 0.004, 13.5], [x + 0.1, y + 0.004, 5], [x - 0.1, y + 0.004, 4]], '#b08860', 'rgba(60,35,15,0.6)', 0.6);
    });
  }
  function warBanner(x, y, h, col) {
    return custom(x, y, 0, function (ctx) {
      const a = P(x, y, 0), b = P(x, y, h);
      ctx.strokeStyle = '#2a1d14'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(b[0] - 5, b[1] + 2); ctx.lineTo(b[0] + 5, b[1] + 2); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(b[0] - 4.5, b[1] + 2); ctx.lineTo(b[0] + 4.5, b[1] + 2); ctx.lineTo(b[0] + 4.5, b[1] + 15); ctx.lineTo(b[0] + 2, b[1] + 12); ctx.lineTo(b[0], b[1] + 16); ctx.lineTo(b[0] - 2, b[1] + 12); ctx.lineTo(b[0] - 4.5, b[1] + 15); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#efe9da'; ctx.beginPath(); ctx.arc(b[0], b[1] + 7, 2.2, 0, TAU); ctx.fill(); ctx.fillRect(b[0] - 1.3, b[1] + 8.4, 2.6, 1.8);
      ctx.fillStyle = '#1d140c'; ctx.fillRect(b[0] - 1.3, b[1] + 6.4, 0.9, 0.9); ctx.fillRect(b[0] + 0.4, b[1] + 6.4, 0.9, 0.9);
    });
  }
  const BARB = [
    { hide: '#a07a52', paint: '#8a2f22', wood: '#6d4c2f', ground: '#8a6f4e', banner: '#5a1d16' },
    { hide: '#8e5a3e', paint: '#e0b53a', wood: '#5d3f26', ground: '#7d6146', banner: '#7a1f1f' },
    { hide: '#4e3a52', paint: '#c0392b', wood: '#3e2e24', ground: '#5e5048', banner: '#2a1a2e' }
  ];
  function barbTier(lvl) { return lvl >= 26 ? 2 : lvl >= 11 ? 1 : 0; }
  function barbSprite(lvl) {
    const t = barbTier(lvl), c = BARB[t];
    const spr = cachedCrop('b2barb' + t, function (ctx) {
      const rr = T.rnd(T.hash('barb' + t));
      shadowEll(ctx, 4, 6, 40, 15, 0.16);
      patch(ctx, 46, 22, c.ground, 0.8);
      bones(ctx, rr, 3 + t * 2, 50);
      pebbles(ctx, rr, 5, 70, '#8a8274');
      const p = [];
      p.push(stakes(0, 0, [[-0.75, -0.2], [-0.7, -0.38], [-0.6, -0.55], [-0.45, -0.68], [-0.28, -0.76]], 13 + t * 2, c.wood, -5));
      p.push(tipi(-0.3, -0.25, 1.0 + t * 0.12, c.hide, c.paint));
      p.push(tipi(0.35, -0.05, 0.85 + t * 0.1, shade(c.hide, -0.08), t > 0 ? c.paint : null));
      if (t >= 1) p.push(tipi(-0.45, 0.32, 0.7, shade(c.hide, 0.06), null));
      p.push(campfireBase(0.05, 0.3));
      p.push(totem(0.5, -0.5, 26 + t * 6, true, t >= 1));
      p.push(hideRack(-0.65, 0.05));
      if (t >= 1) p.push(warBanner(0.62, 0.35, 30, c.banner));
      if (t >= 2) p.push(stakes(0, 0, [[0.75, 0.15], [0.7, 0.3], [0.55, 0.5]], 16, '#d8cfbd'));
      p.push(CP.barrel(0.62, -0.05), CP.logpile(-0.15, 0.6, 2, 'x'));
      return p;
    }, 140, 130, 90);
    spr.fire = [[0.05, 0.3, 1]];
    spr.flags = t >= 1 ? [] : [];
    spr.actors = [{ x: -0.12, y: 0.48, a: 'warm' }, { x: 0.32, y: 0.45, a: 'guard', fx: -1 }].concat(t >= 1 ? [{ x: -0.25, y: 0.12, a: 'guard', fx: 1 }] : []);
    return spr;
  }

  /* ============================== крепость варваров ============================== */
  function fortSprite(lvl) {
    const t = lvl >= 5 ? 2 : lvl >= 3 ? 1 : 0, c = BARB[t];
    const spr = cachedCrop('b2fort' + t, function (ctx) {
      const rr = T.rnd(T.hash('fort' + t));
      shadowEll(ctx, 6, 10, 84, 34, 0.2);
      patch(ctx, 92, 44, c.ground, 0.85);
      bones(ctx, rr, 6, 110);
      const p = [];
      const R = 1.15, n = 34, gate = Math.PI / 4;
      const back = [], front = [];
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU;
        let da = Math.abs(((a - gate + Math.PI) % TAU + TAU) % TAU - Math.PI);
        if (da < 0.2) continue;
        const q = [Math.cos(a) * R, Math.sin(a) * R];
        (Math.cos(a) + Math.sin(a) > 0.15 ? front : back).push(q);
      }
      const order = (arr) => arr.sort((u, v) => Math.atan2(u[1], u[0]) - Math.atan2(v[1], v[0]));
      p.push(stakes(0, 0, order(back), 20 + t * 3, c.wood, -20));
      const fr = order(front);
      // передняя часть частокола — после всего остального
      const frontStakes = stakes(0, 0, fr, 20 + t * 3, c.wood, 50);
      p.push(frontStakes);
      // длинный дом вождя
      p.push(tbox(-0.15, -0.2, 0, 1.0, 0.55, 14 + t * 2, shade(c.wood, 0.15), { tex: 'plank', plinth: false, door: { fc: 'x', pos: 0.5, ww: 0.08, hh: 10, col: '#1d140c' } }));
      p.push(tgable(-0.15, -0.2, 14 + t * 2, 1.0, 0.55, 15, t === 2 ? '#3e3346' : '#8a6a3a', 'y', { tex: 'thatch', ov: 0.1 }));
      p.push(custom(0.36, -0.2, 30, function (cx) {
        // рога на коньке
        const s = P(0.38, -0.2, 29 + t * 2 + 2);
        cx.strokeStyle = '#efe6cf'; cx.lineWidth = 1.6; cx.lineCap = 'round';
        cx.beginPath(); cx.moveTo(s[0], s[1]); cx.quadraticCurveTo(s[0] + 6, s[1] - 2, s[0] + 7, s[1] - 9); cx.moveTo(s[0], s[1]); cx.quadraticCurveTo(s[0] - 4, s[1] - 4, s[0] - 2, s[1] - 10); cx.stroke(); cx.lineCap = 'butt';
      }));
      p.push(tipi(-0.65, 0.35, 0.95, c.hide, c.paint), tipi(0.2, 0.55, 0.8, shade(c.hide, -0.1), null), tipi(0.6, -0.65, 0.8, c.hide, c.paint));
      // вышка на сваях
      p.push(custom(-0.75, -0.6, 0, function (cx) {
        const x = -0.75, y = -0.6, H = 30 + t * 4;
        cx.strokeStyle = shade(c.wood, -0.1); cx.lineWidth = 1.8;
        seg(cx, [[[x - 0.12, y - 0.12, 0], [x - 0.08, y - 0.08, H]], [[x + 0.12, y - 0.12, 0], [x + 0.08, y - 0.08, H]], [[x + 0.12, y + 0.12, 0], [x + 0.08, y + 0.08, H]], [[x - 0.12, y + 0.12, 0], [x - 0.08, y + 0.08, H]]]);
        cx.lineWidth = 0.9; seg(cx, [[[x - 0.12, y + 0.12, 4], [x + 0.1, y + 0.1, H * 0.6]], [[x + 0.12, y - 0.12, 4], [x + 0.1, y + 0.1, H * 0.6]]]);
        box(x, y, H, 0.3, 0.3, 6, shade(c.wood, 0.1)).draw(cx);
        pyramid(x, y, H + 10, 0.36, 0.36, 9, t === 2 ? '#3e3346' : '#8a6a3a').draw(cx);
        cx.strokeStyle = '#3d2b1c'; cx.lineWidth = 1; seg(cx, [[[x - 0.14, y + 0.14, H + 6], [x - 0.14, y + 0.14, H + 10]], [[x + 0.14, y + 0.14, H + 6], [x + 0.14, y + 0.14, H + 10]], [[x + 0.14, y - 0.14, H + 6], [x + 0.14, y - 0.14, H + 10]]]);
      }));
      p.push(campfireBase(0.25, 0.15));
      p.push(totem(-0.25, 0.55, 30 + t * 5, true, true));
      // ворота
      const gx = Math.cos(gate) * R, gy = Math.sin(gate) * R;
      const gateO = custom(gx, gy, 0, function (cx) {
        const h = 26 + t * 3, a = [gx - 0.17, gy + 0.17], b = [gx + 0.17, gy - 0.17];
        cyl(a[0], a[1], 0, 0.07, h, shade(c.wood, -0.05), { sides: 6 }).draw(cx);
        cyl(b[0], b[1], 0, 0.07, h, shade(c.wood, -0.05), { sides: 6 }).draw(cx);
        const l0 = P(a[0], a[1], h - 3), l1 = P(b[0], b[1], h - 3);
        cx.strokeStyle = shade(c.wood, 0.1); cx.lineWidth = 3.4; cx.beginPath(); cx.moveTo(l0[0] - 3, l0[1] + 1.5); cx.lineTo(l1[0] + 3, l1[1] - 1.5); cx.stroke();
        const m = P(gx, gy, h);
        cx.fillStyle = '#efe9da'; cx.beginPath(); cx.arc(m[0], m[1], 3.6, 0, TAU); cx.fill(); cx.fillRect(m[0] - 2.2, m[1] + 2, 4.4, 2.4);
        cx.fillStyle = '#1d140c'; cx.beginPath(); cx.arc(m[0] - 1.3, m[1] - 0.2, 1, 0, TAU); cx.arc(m[0] + 1.3, m[1] - 0.2, 1, 0, TAU); cx.fill();
        cx.strokeStyle = '#efe6cf'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(m[0] - 3, m[1] - 1); cx.quadraticCurveTo(m[0] - 10, m[1] - 2, m[0] - 9, m[1] - 10); cx.moveTo(m[0] + 3, m[1] - 1); cx.quadraticCurveTo(m[0] + 10, m[1] - 2, m[0] + 9, m[1] - 10); cx.stroke();
      });
      gateO.d = 51;
      p.push(gateO);
      p.push(warBanner(-0.1, 0.05, 40 + t * 6, c.banner));
      return p;
    }, 240, 220, 150);
    const gx = Math.cos(Math.PI / 4) * 1.15, gy = Math.sin(Math.PI / 4) * 1.15;
    spr.fire = [[0.25, 0.15, 1.2], [gx - 0.17, gy + 0.17, 0.7, 27 + t * 3], [gx + 0.17, gy - 0.17, 0.7, 27 + t * 3]];
    spr.actors = [{ x: 0.05, y: 0.32, a: 'warm' }, { x: 0.45, y: 0.25, a: 'guard', fx: -1 }, { x: gx + 0.1, y: gy + 0.25, a: 'guard', fx: 1 }, { x: gx + 0.3, y: gy + 0.05, a: 'guard', fx: -1 }];
    return spr;
  }

  /* ============================== ресурсные точки ============================== */
  function wheatField(x, y, w, d, rows, col) {
    return { d: -40, z: 0, draw: function (ctx) {
      poly(ctx, [[x - w / 2, y - d / 2, 0], [x + w / 2, y - d / 2, 0], [x + w / 2, y + d / 2, 0], [x - w / 2, y + d / 2, 0]], '#7a5a32');
      for (let i = 0; i < rows; i++) {
        const k = (i + 0.5) / rows;
        const a = P(x - w / 2 + 0.03, y - d / 2 + d * k, 0), b = P(x + w / 2 - 0.03, y - d / 2 + d * k, 0);
        const n = Math.round(w / 0.045);
        for (let j = 0; j <= n; j++) {
          const px = a[0] + (b[0] - a[0]) * j / n, py = a[1] + (b[1] - a[1]) * j / n;
          const hh = 5 + ((i * 7 + j * 3) % 4);
          ctx.strokeStyle = shade(col, -0.25); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 0.6, py - hh); ctx.stroke();
          ctx.fillStyle = (i + j) % 3 ? col : shade(col, 0.15); ctx.beginPath(); ctx.ellipse(px + 0.7, py - hh - 1, 0.9, 2, 0.2, 0, TAU); ctx.fill();
        }
      }
    } };
  }
  function scarecrow(x, y) {
    return custom(x, y, 0, function (ctx) {
      ctx.strokeStyle = '#5d4027'; ctx.lineWidth = 1.2; seg(ctx, [[[x, y, 0], [x, y, 16]], [[x - 0.1, y + 0.1, 12], [x + 0.1, y - 0.1, 12]]]);
      const b = P(x, y, 10); ctx.fillStyle = '#8a3b2f'; ctx.fillRect(b[0] - 2.5, b[1] - 3, 5, 6);
      const h = P(x, y, 17); ctx.fillStyle = '#d8b65a'; ctx.beginPath(); ctx.arc(h[0], h[1], 2.2, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7a5a2a'; ctx.beginPath(); ctx.ellipse(h[0], h[1] - 2, 4, 1.2, 0, 0, TAU); ctx.fill(); ctx.fillRect(h[0] - 1.8, h[1] - 4.5, 3.6, 2.6);
    });
  }
  function rockLump(x, y, w, h, col, seed) {
    return custom(x, y, 0, function (ctx) {
      const rr = T.rnd(T.hash('rk' + seed));
      const c = P(x, y, 0);
      const sx = w * 45, pts = [];
      const n = 7;
      for (let i = 0; i <= n; i++) { const a = Math.PI + i / n * Math.PI; const rad = 0.75 + rr() * 0.35; pts.push([c[0] + Math.cos(a) * sx * rad, c[1] + Math.sin(a) * h * rad]); }
      ctx.fillStyle = shade(col, -0.22); ctx.beginPath(); ctx.moveTo(c[0] - sx, c[1]); pts.forEach((q) => ctx.lineTo(q[0], q[1])); ctx.lineTo(c[0] + sx, c[1]); ctx.quadraticCurveTo(c[0], c[1] + sx * 0.35, c[0] - sx, c[1]); ctx.fill();
      ctx.fillStyle = shade(col, 0.06); ctx.beginPath(); ctx.moveTo(c[0] - sx, c[1]); pts.slice(0, 5).forEach((q) => ctx.lineTo(q[0], q[1])); ctx.lineTo(c[0] - sx * 0.05, c[1] + 1); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(30,25,20,0.3)'; ctx.lineWidth = 0.7;
      for (let i = 0; i < 3; i++) { const q = pts[1 + Math.floor(rr() * 5)]; ctx.beginPath(); ctx.moveTo(q[0], q[1] + 2); ctx.lineTo(q[0] + (rr() - 0.5) * 8, q[1] + h * 0.5); ctx.stroke(); }
    });
  }
  function crystal(ctx, x, y, h, w, a, col) {
    const tx = x + Math.sin(a) * h, ty = y - Math.cos(a) * h;
    const nx = Math.cos(a) * w, ny = Math.sin(a) * w;
    const sx = x + Math.sin(a) * h * 0.78, sy = y - Math.cos(a) * h * 0.78;
    ctx.fillStyle = shade(col, 0.18); ctx.beginPath(); ctx.moveTo(x - nx, y - ny); ctx.lineTo(sx - nx, sy - ny); ctx.lineTo(tx, ty); ctx.lineTo(sx, sy); ctx.lineTo(x, y + 1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = shade(col, -0.2); ctx.beginPath(); ctx.moveTo(x + nx, y + ny); ctx.lineTo(sx + nx, sy + ny); ctx.lineTo(tx, ty); ctx.lineTo(sx, sy); ctx.lineTo(x, y + 1); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x - nx * 0.4, y - ny * 0.4); ctx.lineTo(sx - nx * 0.4, sy - ny * 0.4); ctx.stroke();
  }
  function nodeSprite(res, lvl) {
    const spr = cachedCrop('n2' + res, function (ctx) {
      const rr = T.rnd(T.hash('node' + res));
      shadowEll(ctx, 3, 5, 38, 14, 0.14);
      if (res === 'food') {
        patch(ctx, 44, 22, '#7a8a3e', 0.55);
        return [wheatField(-0.05, 0.05, 1.0, 0.9, 6, '#e3c25a'), scarecrow(0.1, 0.05), CP.haystack(0.62, 0.3, 0.9), CP.haystack(0.5, 0.58, 0.7),
          tbox(-0.55, -0.55, 0, 0.42, 0.32, 10, '#c9a978', { tex: 'plank', plinth: false, door: { pos: 0.5, ww: 0.08, hh: 7, col: '#5a3b22' } }), tgable(-0.55, -0.55, 10, 0.42, 0.32, 9, '#b08a48', 'x', { tex: 'thatch' })];
      }
      if (res === 'wood') {
        patch(ctx, 44, 22, '#4f6f34', 0.6);
        grassTufts(ctx, rr, 8, 70, '#3f6a2a');
        const pr = [];
        [[-0.35, -0.35, 'pine', 1.15], [0.15, -0.5, 'round', 1.0], [-0.55, 0.1, 'round', 0.9], [0.45, -0.1, 'pine', 0.95], [-0.1, -0.05, 'pine', 1.25]].forEach((q, i) => {
          pr.push(custom(q[0], q[1], 0, function (cx) { const p = P(q[0], q[1], 0); drawTree(cx, p[0], p[1], q[3] * 0.85, ['#2f6b33', '#3b7d3a', '#447f2f'][i % 3], q[2], null); }));
        });
        pr.push(CP.logpile(0.35, 0.45, 3, 'x'));
        pr.push(custom(-0.3, 0.5, 0, function (cx) { cyl(-0.3, 0.5, 0, 0.08, 4, '#6d4424', { sides: 8, top: '#d9b07a' }).draw(cx); const p = P(-0.3, 0.5, 4); cx.strokeStyle = '#6d4c2f'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(p[0], p[1] - 1); cx.lineTo(p[0] + 5, p[1] - 8); cx.stroke(); cx.fillStyle = '#9aa3a8'; cx.fillRect(p[0] - 1, p[1] - 3, 3, 2.4); }));
        return pr;
      }
      if (res === 'stone') {
        patch(ctx, 44, 22, '#8a8476', 0.6);
        pebbles(ctx, rr, 10, 70, '#9a948a');
        return [rockLump(-0.25, -0.3, 0.55, 26, '#a39d90', 1), rockLump(0.35, -0.2, 0.38, 18, '#958f83', 2), rockLump(-0.5, 0.2, 0.3, 12, '#b0aa9d', 3),
          CP.stoneblocks(0.25, 0.35, 4),
          custom(0.0, 0.1, 0, function (cx) { // ворот-кран
            cx.strokeStyle = '#6d4c2f'; cx.lineWidth = 1.4;
            seg(cx, [[[-0.05, 0.25, 0], [0.05, 0.05, 24]], [[0.2, 0.15, 0], [0.05, 0.05, 24]], [[0.05, -0.05, 0], [0.05, 0.05, 24]], [[0.05, 0.05, 24], [0.35, 0.3, 26]]]);
            const r0 = P(0.35, 0.3, 26), r1 = P(0.35, 0.3, 10); cx.strokeStyle = '#3a2a1a'; cx.lineWidth = 0.6; cx.beginPath(); cx.moveTo(r0[0], r0[1]); cx.lineTo(r1[0], r1[1]); cx.stroke();
            box(0.35, 0.3, 4, 0.1, 0.1, 5, '#c9c2b4').draw(cx);
          })];
      }
      if (res === 'gold') {
        patch(ctx, 44, 22, '#7d6a50', 0.6);
        pebbles(ctx, rr, 8, 70, '#8d7a5e');
        return [rockLump(-0.2, -0.25, 0.6, 28, '#7a6a58', 4), rockLump(0.4, -0.3, 0.32, 16, '#8a7a62', 5),
          custom(0.0, 0.0, 1, function (cx) { // вход в шахту
            const pt = (a, zz) => [-0.05 + a, 0.06, zz];
            poly(cx, [pt(-0.12, 0), pt(0.12, 0), pt(0.12, 12), pt(-0.12, 12)], '#140d08');
            cx.strokeStyle = '#7a5530'; cx.lineWidth = 2.2; seg(cx, [[pt(-0.13, 0), pt(-0.13, 13)], [pt(0.13, 0), pt(0.13, 13)], [pt(-0.17, 13), pt(0.17, 13)]]);
            cx.strokeStyle = '#555'; cx.lineWidth = 0.8; seg(cx, [[[-0.1, 0.06, 0.3], [-0.1, 0.6, 0.3]], [[0.0, 0.06, 0.3], [0.0, 0.6, 0.3]]]);
            [[-0.12, -0.15, 16], [0.15, -0.35, 12], [-0.4, -0.2, 9], [0.3, -0.1, 7]].forEach((q) => { const s = P(q[0], q[1], q[2]); cx.strokeStyle = '#d4a017'; cx.lineWidth = 1.4; cx.beginPath(); cx.moveTo(s[0] - 3, s[1]); cx.lineTo(s[0], s[1] - 2); cx.lineTo(s[0] + 3, s[1] - 1); cx.stroke(); });
          }),
          CP.cartProp(-0.05, 0.45, function (cx) { const c = P(-0.05, 0.45, 8); cx.fillStyle = '#e8b923'; cx.beginPath(); cx.ellipse(c[0], c[1] - 1, 5, 2.6, 0, 0, TAU); cx.fill(); cx.fillStyle = '#fff2a0'; cx.fillRect(c[0] - 2, c[1] - 3, 1.5, 1.5); }, 'y'),
          custom(0.45, 0.35, 0, function (cx) { const c = P(0.45, 0.35, 0); cx.fillStyle = '#6a5a42'; cx.beginPath(); cx.ellipse(c[0], c[1] - 2, 8, 4, 0, 0, TAU); cx.fill(); for (let i = 0; i < 8; i++) { cx.fillStyle = i % 2 ? '#ffd54a' : '#e8a917'; cx.beginPath(); cx.arc(c[0] - 5 + (i * 37 % 10), c[1] - 3 - (i * 13 % 4), 1.5, 0, TAU); cx.fill(); } })];
      }
      // самоцветы
      patch(ctx, 44, 22, '#4a4258', 0.65);
      pebbles(ctx, rr, 8, 70, '#5e566e');
      return [rockLump(-0.1, -0.15, 0.6, 18, '#5a5468', 6), rockLump(0.4, 0.2, 0.3, 10, '#625a72', 7),
        custom(0, 0, 8, function (cx) {
          const cl = [[-0.2, -0.15, 30, 5, -0.15, '#b04ad8'], [0.0, -0.1, 38, 6, 0.08, '#d65ae8'], [0.15, -0.2, 24, 4.5, 0.4, '#9a3cc8'], [-0.4, 0.05, 18, 4, -0.5, '#c05ae0'], [0.35, 0.15, 16, 3.6, 0.35, '#e05aa8'], [-0.05, 0.25, 14, 3.4, -0.2, '#d070f0'], [0.25, 0.05, 20, 4, 0.2, '#b54ae0']];
          cl.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1])).forEach((q) => { const p = P(q[0], q[1], 4); crystal(cx, p[0], p[1], q[2], q[3], q[4], q[5]); });
        })];
    }, 130, 120, 82);
    spr.glint = { food: null, wood: null, stone: null, gold: [[-0.12, -0.15, 16], [0.45, 0.35, 3], [0.15, -0.35, 12], [-0.05, 0.45, 9]], gem: [[0, -0.1, 44], [-0.2, -0.15, 36], [0.15, -0.2, 30], [0.35, 0.15, 20], [-0.4, 0.05, 22]] }[res];
    spr.glow = res === 'gem' ? { x: 0, y: -0.05, z: 22, r: 34, col: '200,90,240' } : res === 'gold' ? { x: 0.45, y: 0.35, z: 3, r: 14, col: '255,215,80' } : null;
    spr.mill = null;
    spr.actors = res === 'food' ? [] : [];
    return spr;
  }

  /* ============================== город на карте ============================== */
  function citySprite(ch, civColor) {
    const t = ch >= 17 ? 2 : ch >= 9 ? 1 : 0;
    const spr = cachedCrop('c2city' + t + civColor, function (ctx) {
      const rr = T.rnd(T.hash('city' + t));
      const M = CP.M(t, civColor);
      shadowEll(ctx, 6, 12, 92, 38, 0.2);
      patch(ctx, 100, 48, t === 0 ? '#9a8a5e' : '#a8a08a', 0.55);
      const p = [];
      const R = 1.25;
      const wallC = t === 0 ? '#7a5530' : M.stoneW;
      const wh = 12 + t * 4;
      const roofC = M.roofC;
      // стены
      if (t === 0) {
        const pts = [];
        for (let i = 0; i <= 12; i++) { const k = i / 12; pts.push([-R + 2 * R * k, -R]); }
        for (let i = 1; i <= 12; i++) { const k = i / 12; pts.push([-R, -R + 2 * R * k]); }
        p.push(stakes(0, 0, pts, 14, '#7a5530', -30));
        const fr = [];
        for (let i = 1; i <= 12; i++) { const k = i / 12; if (Math.abs(-R + 2 * R * k) > 0.2) fr.push([-R + 2 * R * k, R]); }
        const fr2 = [];
        for (let i = 1; i < 12; i++) { const k = i / 12; if (Math.abs(-R + 2 * R * k) > 0.2) fr2.push([R, -R + 2 * R * k]); }
        p.push(stakes(0, 0, fr, 14, '#7a5530', 60), stakes(0, 0, fr2, 14, '#7a5530', 60));
      } else {
        const back1 = tbox(0, -R, 0, 2 * R, 0.2, wh, wallC, { tex: 'stone', battle: true, plinth: false }); back1.d = -30;
        const back2 = tbox(-R, 0, 0, 0.2, 2 * R, wh, wallC, { tex: 'stone', battle: true, plinth: false }); back2.d = -30;
        const f1 = tbox(-R / 2 - 0.15, R, 0, R - 0.3, 0.2, wh, wallC, { tex: 'stone', battle: true, plinth: false }); f1.d = 60;
        const f2 = tbox(R / 2 + 0.15, R, 0, R - 0.3, 0.2, wh, wallC, { tex: 'stone', battle: true, plinth: false }); f2.d = 60;
        const f3 = tbox(R, -R / 2 - 0.15, 0, 0.2, R - 0.3, wh, wallC, { tex: 'stone', battle: true, plinth: false }); f3.d = 60;
        const f4 = tbox(R, R / 2 + 0.15, 0, 0.2, R - 0.3, wh, wallC, { tex: 'stone', battle: true, plinth: false }); f4.d = 60;
        p.push(back1, back2, f1, f2, f3, f4);
        [[-R, -R], [R, -R], [-R, R], [R, R]].forEach((q) => {
          const tw = ttower(q[0], q[1], 0, 0.24, wh + 12, M.stoneW, { win: true }); const rf = cone(q[0], q[1], wh + 12, 0.32, 16, roofC, { tip: t === 2 ? '#ffd54a' : null });
          const front = q[0] + q[1] > 0 || (q[0] > 0 && q[1] < 0) || (q[0] < 0 && q[1] > 0);
          tw.d = front ? 61 + q[0] + q[1] : -31; rf.d = tw.d; rf.z = 100; p.push(tw, rf);
        });
      }
      // ворота
      const g = custom(0, R, 0, function (cx) {
        const gw = 0.18;
        if (t === 0) { cyl(-gw, R, 0, 0.06, 18, '#6d4c2f', { sides: 6 }).draw(cx); cyl(gw, R, 0, 0.06, 18, '#6d4c2f', { sides: 6 }).draw(cx); box(0, R, 16, 0.5, 0.12, 3, '#7a5530').draw(cx); return; }
        tbox(0, R, 0, 0.5, 0.3, wh + 8, M.stoneW, { tex: 'stone', battle: true, plinth: false, door: { pos: 0.5, ww: 0.1, hh: 12, col: '#3a2416', double: true } }).draw(cx);
      });
      g.d = 62; p.push(g);
      // донжон / ратуша
      const keepW = t === 0 ? M.plaster : M.stoneW;
      p.push(tbox(-0.2, -0.3, 0, 0.75, 0.65, 26 + t * 6, keepW, { tex: t === 0 ? 'timber' : 'stone', win: { n: 2, nx: 2, rows: 2, arch: t > 0, lit: true, hh: 5, ww: 0.05 }, door: { pos: 0.5, ww: 0.08, hh: 9, col: '#4a3220' } }));
      p.push(t === 0 ? tgable(-0.2, -0.3, 26, 0.75, 0.65, 15, '#9c6b3c', 'x', { tex: 'thatch' }) : tpyramid(-0.2, -0.3, 26 + t * 6, 0.85, 0.75, 20 + t * 2, roofC, { tip: t === 2 ? '#ffd54a' : null }));
      if (t >= 1) { p.push(ttower(0.25, -0.65, 0, 0.16, 40 + t * 8, keepW, { win: true }), cone(0.25, -0.65, 40 + t * 8, 0.22, 14, roofC, { tip: '#ffd54a' })); }
      // дома
      const houses = [[0.55, -0.15, 'x'], [0.6, 0.45, 'y'], [-0.65, 0.5, 'x'], [-0.7, -0.15, 'y'], [0.05, 0.55, 'x'], [0.75, -0.7, 'y']];
      houses.forEach((h, i) => {
        if (t === 0 && i > 3) return;
        const w = h[2] === 'x' ? 0.42 : 0.3, d = h[2] === 'x' ? 0.3 : 0.42;
        const wc = [M.plaster, '#d9c7a0', '#e3d6bb', '#c9c2b4'][i % 4];
        p.push(tbox(h[0], h[1], 0, w, d, 10, wc, { tex: i % 2 ? 'timber' : (t === 0 ? 'plank' : 'stone'), plinth: false, win: { n: 1, nx: 1, hh: 3.5, ww: 0.04 } }));
        p.push(tgable(h[0], h[1], 10, w, d, 8, t === 0 ? '#9c6b3c' : [roofC, '#9c5b33', '#7a4a2a'][i % 3], h[2], { tex: t === 0 ? 'thatch' : 'tile' }));
      });
      // деревья во дворе
      [[-0.35, 0.95], [0.95, 0.05]].forEach((q, i) => p.push(custom(q[0], q[1], 0, function (cx) { const s = P(q[0], q[1], 0); drawTree(cx, s[0], s[1], 0.55, '#3b7d3a', i ? 'pine' : 'round', null); })));
      p.push(CP.banner('y', -0.35, 0.026, 20 + t * 4, 0.12, 12, civColor, 'crown'));
      return p;
    }, 260, 240, 160);
    const R = 1.25, wh = 12 + t * 4;
    spr.flags = t >= 1 ? [[-0.2, -0.3, 48 + t * 8], [R, R, wh + 28], [-R, R, wh + 28], [R, -R, wh + 28]] : [[-0.2, -0.3, 44]];
    spr.smoke = [[0.55, -0.15, 22], [-0.65, 0.5, 22]];
    return spr;
  }

  /* ============================== анимация поверх спрайтов ============================== */
  // огонь костра/факела в точке экрана
  function flame(ctx, x, y, s, t, seed) {
    const g = ctx.createRadialGradient(x, y - 3 * s, 0, x, y - 3 * s, 20 * s);
    g.addColorStop(0, 'rgba(255,170,60,' + (0.32 + Math.sin(t * 9 + seed) * 0.07) + ')'); g.addColorStop(1, 'rgba(255,120,30,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 20 * s, y - 23 * s, 40 * s, 40 * s);
    for (let k = 0; k < 3; k++) {
      const fh = (8 + Math.sin(t * 11 + seed + k * 2) * 2.5) * (1 - k * 0.22) * s;
      const fx = x + (k - 1) * 2.2 * s;
      ctx.fillStyle = k === 1 ? 'rgba(255,225,100,0.95)' : 'rgba(255,120,30,0.88)';
      ctx.beginPath(); ctx.moveTo(fx - 2.6 * s, y); ctx.quadraticCurveTo(fx + Math.sin(t * 7 + k + seed) * 1.6 * s, y - fh * 1.6, fx + 2.6 * s, y); ctx.fill();
    }
    // искры
    for (let i = 0; i < 2; i++) {
      const k = ((t * 0.9 + seed * 0.37 + i * 0.5) % 1);
      ctx.fillStyle = 'rgba(255,200,90,' + (1 - k) + ')';
      ctx.fillRect(x + Math.sin(seed + i * 3 + k * 4) * 4 * s, y - 8 * s - k * 22 * s, 1.2, 1.2);
    }
  }
  function smokePuff(ctx, x, y, t, seed, s) {
    for (let i = 0; i < 4; i++) {
      const k = ((t * 0.25 + seed * 0.13 + i * 0.25) % 1);
      ctx.fillStyle = 'rgba(210,210,210,' + (0.35 * (1 - k)) + ')';
      ctx.beginPath(); ctx.arc(x + k * 10 * s + Math.sin(k * 6 + seed) * 2, y - k * 30 * s, (2.5 + k * 6) * s, 0, TAU); ctx.fill();
    }
  }
  function sparkle(ctx, x, y, t, seed, col, s) {
    const k = Math.sin(t * 3 + seed * 2.3);
    if (k < 0.55) return;
    const a = (k - 0.55) / 0.45, r = (2 + a * 4) * s;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col || '#fffbe0';
    ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.22, y - r * 0.22); ctx.lineTo(x + r, y); ctx.lineTo(x + r * 0.22, y + r * 0.22); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.22, y + r * 0.22); ctx.lineTo(x - r, y); ctx.lineTo(x - r * 0.22, y - r * 0.22); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // анимация объекта карты: px,py — экранная точка основания (в мировых пикселях), sc — масштаб спрайта
  function mapAnim(ctx, spr, px, py, sc, t, seed, o) {
    const at = (q) => { const s = P(q[0], q[1], q[2] || 0); return [px + s[0] * sc, py + s[1] * sc]; };
    if (spr.glow) {
      const c = at([spr.glow.x, spr.glow.y, spr.glow.z]);
      const r = spr.glow.r * sc * (1 + Math.sin(t * 2.4 + seed) * 0.15);
      const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], r);
      g.addColorStop(0, 'rgba(' + spr.glow.col + ',0.42)'); g.addColorStop(1, 'rgba(' + spr.glow.col + ',0)');
      ctx.fillStyle = g; ctx.fillRect(c[0] - r, c[1] - r, r * 2, r * 2);
    }
    if (spr.glint) spr.glint.forEach((q, i) => { const c = at(q); sparkle(ctx, c[0], c[1], t, seed + i * 1.7, q[2] > 20 ? '#ffe6ff' : '#fffbe0', sc * 1.3); });
    if (spr.fire) spr.fire.forEach((f, i) => {
      if (f[3]) { const c = at([f[0], f[1], f[3]]); flame(ctx, c[0], c[1], f[2] * sc * 1.2, t, seed + i); }
      else { const c = at(f); flame(ctx, c[0], c[1], f[2] * sc * 1.4, t, seed + i); }
    });
    if (spr.smoke) spr.smoke.forEach((s, i) => { const c = at(s); smokePuff(ctx, c[0], c[1], t, seed + i * 3, sc); });
    if (spr.flags && o && o.flagCol) spr.flags.forEach((f, i) => { const c = at(f); A.drawFlag(ctx, c[0], c[1], sc * 1.4, o.flagCol, t, seed + i); });
    if (spr.actors && window.People && (!o || o.people !== false)) {
      spr.actors.forEach((a, i) => {
        const c = at([a.x, a.y, 0]);
        const look = barbLook(Math.floor(seed * 7) + i, (o && o.tier) || 0);
        const ph = seed * 1.3 + i;
        if (a.a === 'warm') window.People.person(ctx, c[0], c[1], look, { fx: a.fx || 1, scale: sc * 1.15, armF: 1.3 + Math.sin(t * 1.5 + ph) * 0.15, armB: 1.2, breath: t * 2 + ph, tool: null });
        else window.People.person(ctx, c[0], c[1], look, { fx: (Math.floor((t + ph) / 4) % 2 ? -1 : 1) * (a.fx || 1), scale: sc * 1.15, armF: 0.4, tool: 'axe', toolA: -0.4, breath: t * 2 + ph });
      });
    }
  }
  const barbLooks = new Map();
  function barbLook(seed, tier) {
    const k = seed % 12 + '|' + tier;
    if (barbLooks.has(k)) return barbLooks.get(k);
    const o = window.People.look('barbarian', seed, '#5a1d16');
    if (tier === 2) { o.tunic = '#3e3346'; o.hatCol = '#6a6a72'; }
    barbLooks.set(k, o);
    return o;
  }

  A.barbSprite = barbSprite;
  A.fortSprite = fortSprite;
  A.nodeSprite = nodeSprite;
  A.citySprite = citySprite;
  A.mapDecor = mapDecor;
  A.mapAnim = mapAnim;
  A.mapTree = drawTree;
  A.mapFlame = flame;
  A.mapSparkle = sparkle;
})();
