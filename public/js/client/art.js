/*
 * Королевства — процедурная графика (всё рисуется кодом на canvas, без внешних картинок).
 * Мини-3D для изометрии: примитивы (коробки, крыши, пирамиды, цилиндры) с отсечением задних граней и освещением.
 */
(function () {
  'use strict';
  const TW = 64, TH = 32;
  const DPR = 2; // качество спрайтов

  /* ------------------------------ цвет ------------------------------ */
  function hexToRgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgb(r, g, b, a) { return a == null ? 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')' : 'rgba(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ',' + a + ')'; }
  function toHex(r, g, b) { return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
  function shade(hex, k) { // k: -1..1, возвращает hex
    const c = hexToRgb(hex);
    if (k >= 0) return toHex(c[0] + (255 - c[0]) * k, c[1] + (255 - c[1]) * k, c[2] + (255 - c[2]) * k);
    return toHex(c[0] * (1 + k), c[1] * (1 + k), c[2] * (1 + k));
  }
  function mix(a, b, t) { const x = hexToRgb(a), y = hexToRgb(b); return '#' + [0, 1, 2].map((i) => Math.round(x[i] + (y[i] - x[i]) * t).toString(16).padStart(2, '0')).join(''); }
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rnd(seed) { let s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ------------------------------ проекция ------------------------------ */
  function P(x, y, z) { return [(x - y) * TW / 2, (x + y) * TH / 2 - (z || 0)]; }
  const LIGHT = (function () { const v = [0.15, 0.55, 1]; const l = Math.hypot(v[0], v[1], v[2]); return v.map((a) => a / l); })();

  function face(ctx, pts, color, opts) {
    // pts: [[x,y,z],...] в порядке обхода; вычисляем нормаль (z переводим в «тайловые» единицы)
    const a = pts[0], b = pts[1], c = pts[2];
    const u = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) / 32];
    const v = [c[0] - a[0], c[1] - a[1], (c[2] - a[2]) / 32];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    // видимость: направление на зрителя (1,1,1) в тайловых единицах ~ (1,1,1)
    const vis = n[0] + n[1] + n[2];
    if (vis <= 1e-6 && !(opts && opts.both)) return false;
    if (vis < 0) n = n.map((q) => -q);
    const len = Math.hypot(n[0], n[1], n[2]) || 1;
    const lit = (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / len;
    ctx.beginPath();
    pts.forEach((p, i) => { const s = P(p[0], p[1], p[2]); if (i) ctx.lineTo(s[0], s[1]); else ctx.moveTo(s[0], s[1]); });
    ctx.closePath();
    ctx.fillStyle = shade(color, (lit - 0.62) * 0.75);
    ctx.fill();
    if (!opts || opts.stroke !== false) { ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 0.6; ctx.stroke(); }
    return true;
  }

  /* ------------------------------ примитивы ------------------------------ */
  // каждый примитив: {d: глубина, z, draw(ctx)}
  function boxFaces(x, y, z, w, d, h, color, top) {
    const x0 = x - w / 2, x1 = x + w / 2, y0 = y - d / 2, y1 = y + d / 2, z1 = z + h;
    return function (ctx) {
      // боковые грани (обход против часовой при взгляде снаружи)
      face(ctx, [[x1, y0, z], [x1, y1, z], [x1, y1, z1], [x1, y0, z1]], color);   // +x
      face(ctx, [[x1, y1, z], [x0, y1, z], [x0, y1, z1], [x1, y1, z1]], color);   // +y
      face(ctx, [[x0, y1, z], [x0, y0, z], [x0, y0, z1], [x0, y1, z1]], color);   // -x
      face(ctx, [[x0, y0, z], [x1, y0, z], [x1, y0, z1], [x0, y0, z1]], color);   // -y
      face(ctx, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], top || color); // верх
    };
  }
  function box(x, y, z, w, d, h, color, o) {
    o = o || {};
    const f = boxFaces(x, y, z, w, d, h, color, o.top);
    return {
      d: x + y, z: z, draw: function (ctx) {
        f(ctx);
        if (o.windows) windows(ctx, x, y, z, w, d, h, o.windows, o.winColor || '#3b2f25');
        if (o.battlements) battlements(ctx, x, y, z + h, w, d, color);
        if (o.door) door(ctx, x, y, z, w, d, o.door);
      }
    };
  }
  function windows(ctx, x, y, z, w, d, h, n, col) {
    // окна на гранях +x и +y
    const wy = z + h * 0.45, wh = Math.min(10, h * 0.32);
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / (n + 1);
      // +y грань: x от x-w/2 до x+w/2
      const gx = x - w / 2 + w * t, gy = y + d / 2;
      quad(ctx, [[gx - 0.08, gy, wy], [gx + 0.08, gy, wy], [gx + 0.08, gy, wy + wh], [gx - 0.08, gy, wy + wh]], col);
      const hy = y - d / 2 + d * t, hx = x + w / 2;
      quad(ctx, [[hx, hy - 0.08, wy], [hx, hy + 0.08, wy], [hx, hy + 0.08, wy + wh], [hx, hy - 0.08, wy + wh]], shade(col, -0.2));
    }
  }
  function door(ctx, x, y, z, w, d, col) {
    const gy = y + d / 2;
    quad(ctx, [[x - 0.14, gy, z], [x + 0.14, gy, z], [x + 0.14, gy, z + 13], [x - 0.14, gy, z + 13]], col);
  }
  function quad(ctx, pts, col) {
    ctx.beginPath();
    pts.forEach((p, i) => { const s = P(p[0], p[1], p[2]); if (i) ctx.lineTo(s[0], s[1]); else ctx.moveTo(s[0], s[1]); });
    ctx.closePath(); ctx.fillStyle = col; ctx.fill();
  }
  function battlements(ctx, x, y, z, w, d, color) {
    const n = Math.max(2, Math.round(w * 3)), m = Math.max(2, Math.round(d * 3));
    for (let i = 0; i < n; i++) if (i % 2 === 0) boxFaces(x - w / 2 + (i + 0.5) * w / n, y + d / 2 - 0.06, z, w / n, 0.12, 5, color)(ctx);
    for (let i = 0; i < m; i++) if (i % 2 === 0) boxFaces(x + w / 2 - 0.06, y - d / 2 + (i + 0.5) * d / m, z, 0.12, d / m, 5, color)(ctx);
  }
  function gable(x, y, z, w, d, h, color, axis, o) {
    o = o || {};
    const x0 = x - w / 2, x1 = x + w / 2, y0 = y - d / 2, y1 = y + d / 2, zt = z + h;
    const ov = o.overhang || 0.06;
    return {
      d: x + y, z: z, draw: function (ctx) {
        if (axis === 'x') { // конёк вдоль x
          const a0 = x0 - ov, a1 = x1 + ov, b0 = y0 - ov, b1 = y1 + ov;
          face(ctx, [[a0, y, zt], [a1, y, zt], [a1, b1, z], [a0, b1, z]], color); // скат +y
          face(ctx, [[a1, y, zt], [a0, y, zt], [a0, b0, z], [a1, b0, z]], color); // скат -y
          face(ctx, [[x1, y0, z], [x1, y1, z], [x1, y, zt]], o.gableColor || color); // фронтон +x
          face(ctx, [[x0, y1, z], [x0, y0, z], [x0, y, zt]], o.gableColor || color);
          if (o.ridge) line3(ctx, [a0, y, zt], [a1, y, zt], o.ridge, 2);
        } else {
          const a0 = y0 - ov, a1 = y1 + ov, b0 = x0 - ov, b1 = x1 + ov;
          face(ctx, [[x, a1, zt], [x, a0, zt], [b1, a0, z], [b1, a1, z]], color); // скат +x
          face(ctx, [[x, a0, zt], [x, a1, zt], [b0, a1, z], [b0, a0, z]], color); // скат -x
          face(ctx, [[x1, y1, z], [x0, y1, z], [x, y1, zt]], o.gableColor || color); // фронтон +y
          face(ctx, [[x0, y0, z], [x1, y0, z], [x, y0, zt]], o.gableColor || color);
          if (o.ridge) line3(ctx, [x, a0, zt], [x, a1, zt], o.ridge, 2);
        }
      }
    };
  }
  function pyramid(x, y, z, w, d, h, color, o) {
    o = o || {};
    const x0 = x - w / 2, x1 = x + w / 2, y0 = y - d / 2, y1 = y + d / 2, zt = z + h;
    return {
      d: x + y, z: z, draw: function (ctx) {
        face(ctx, [[x1, y0, z], [x1, y1, z], [x, y, zt]], color);
        face(ctx, [[x1, y1, z], [x0, y1, z], [x, y, zt]], color);
        face(ctx, [[x0, y1, z], [x0, y0, z], [x, y, zt]], color);
        face(ctx, [[x0, y0, z], [x1, y0, z], [x, y, zt]], color);
        if (o.tip) { const s = P(x, y, zt); ctx.fillStyle = o.tip; ctx.beginPath(); ctx.arc(s[0], s[1], 2.2, 0, 7); ctx.fill(); }
      }
    };
  }
  function cyl(x, y, z, r, h, color, o) {
    o = o || {};
    const n = o.sides || 10;
    return {
      d: x + y, z: z, draw: function (ctx) {
        const pts = [];
        for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
        for (let i = 0; i < n; i++) {
          const a = pts[i], b = pts[(i + 1) % n];
          face(ctx, [[a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], z + h], [a[0], a[1], z + h]], color, { stroke: false });
        }
        face(ctx, pts.map((p) => [p[0], p[1], z + h]).reverse(), o.top || color, { both: true });
        if (o.battlements) {
          for (let i = 0; i < n; i += 2) {
            const a = pts[i], b = pts[(i + 1) % n];
            boxFaces((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z + h, 0.1, 0.1, 5, color)(ctx);
          }
        }
        if (o.windows) {
          const s = P(x + r * 0.7, y + r * 0.7, z + h * 0.55);
          ctx.fillStyle = '#2a2018'; ctx.fillRect(s[0] - 1.5, s[1] - 4, 3, 7);
        }
      }
    };
  }
  function cone(x, y, z, r, h, color, o) {
    o = o || {};
    const n = o.sides || 10;
    return {
      d: x + y, z: z, draw: function (ctx) {
        const pts = [];
        for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
        for (let i = 0; i < n; i++) {
          const a = pts[i], b = pts[(i + 1) % n];
          face(ctx, [[a[0], a[1], z], [b[0], b[1], z], [x, y, z + h]], color, { stroke: false });
        }
        if (o.tip) { const s = P(x, y, z + h); ctx.fillStyle = o.tip; ctx.beginPath(); ctx.arc(s[0], s[1], 2, 0, 7); ctx.fill(); }
      }
    };
  }
  function dome(x, y, z, r, color) {
    return {
      d: x + y, z: z, draw: function (ctx) {
        const rings = 5, n = 12;
        for (let k = 0; k < rings; k++) {
          const a0 = k / rings * Math.PI / 2, a1 = (k + 1) / rings * Math.PI / 2;
          const r0 = Math.cos(a0) * r, r1 = Math.cos(a1) * r, z0 = z + Math.sin(a0) * r * 32, z1 = z + Math.sin(a1) * r * 32;
          for (let i = 0; i < n; i++) {
            const b0 = i / n * Math.PI * 2, b1 = (i + 1) / n * Math.PI * 2;
            face(ctx, [[x + Math.cos(b0) * r0, y + Math.sin(b0) * r0, z0], [x + Math.cos(b1) * r0, y + Math.sin(b1) * r0, z0],
              [x + Math.cos(b1) * r1, y + Math.sin(b1) * r1, z1], [x + Math.cos(b0) * r1, y + Math.sin(b0) * r1, z1]], color, { stroke: false });
          }
        }
      }
    };
  }
  function line3(ctx, a, b, color, wdt) {
    const s = P(a[0], a[1], a[2]), e = P(b[0], b[1], b[2]);
    ctx.strokeStyle = color; ctx.lineWidth = wdt || 1; ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(e[0], e[1]); ctx.stroke();
  }
  function custom(x, y, z, fn) { return { d: x + y, z: z, draw: fn }; }
  function flagStatic(x, y, z, h, color) {
    return custom(x, y, z, function (ctx) {
      line3(ctx, [x, y, z], [x, y, z + h], '#4a3a2a', 1.4);
      const s = P(x, y, z + h);
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(s[0] + 11, s[1] + 3); ctx.lineTo(s[0], s[1] + 7); ctx.closePath(); ctx.fill();
    });
  }
  function tree(x, y, z, s, color, kind) {
    color = color || '#3f7d3a';
    if (kind === 'pine') return [cyl(x, y, z, 0.05 * s, 6 * s, '#5b3b22', { sides: 5 }), cone(x, y, z + 4 * s, 0.32 * s, 20 * s, color, { sides: 7 }), cone(x, y, z + 12 * s, 0.24 * s, 16 * s, shade(color, 0.08).length ? color : color, { sides: 7 })];
    return [cyl(x, y, z, 0.05 * s, 7 * s, '#5b3b22', { sides: 5 }), custom(x, y, z + 7, function (ctx) {
      const p = P(x, y, z + 14 * s);
      ctx.fillStyle = shade(color, -0.15); ctx.beginPath(); ctx.ellipse(p[0] + 1, p[1] + 2, 10 * s, 9 * s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(p[0] - 1, p[1], 9 * s, 8 * s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = shade(color, 0.18); ctx.beginPath(); ctx.ellipse(p[0] - 3, p[1] - 3, 4 * s, 3.5 * s, 0, 0, 7); ctx.fill();
    })];
  }

  function renderPrims(ctx, prims) {
    prims.sort((a, b) => (a.d - b.d) || (a.z - b.z));
    prims.forEach((p) => p.draw(ctx));
  }

  /* ------------------------------ материалы ------------------------------ */
  function mats(tier, civColor) {
    return [
      { wall: '#c9a978', wall2: '#a7835a', roof: '#a8793e', stone: '#9b948a', trim: '#6e4f2e', accent: civColor },
      { wall: '#cfc6b4', wall2: '#a9a294', roof: civColor, stone: '#8f8a80', trim: '#5c5a55', accent: civColor },
      { wall: '#ece6da', wall2: '#cfc7b6', roof: shade(civColor, -0.15), stone: '#bdb6a7', trim: '#c9a227', accent: '#d4a017' }
    ][tier];
  }

  /* ------------------------------ здания ------------------------------ */
  const GEO = {};
  GEO.cityhall = function (t, m) {
    const p = [];
    p.push(box(0, 0, 0, 2.9, 2.9, 5, m.stone, { top: '#b9b1a3' }));
    p.push(box(0, 0, 5, 2.1, 2.1, 30 + t * 6, m.wall, { windows: 3, door: '#4a3220' }));
    p.push(pyramid(0, 0, 35 + t * 6, 2.4, 2.4, 22 + t * 4, m.roof, { tip: t === 2 ? '#ffd54a' : null }));
    p.push(box(0.2, 0.2, 57 + t * 10, 0.7, 0.7, 14, m.wall, { windows: 1 }));
    p.push(pyramid(0.2, 0.2, 71 + t * 10, 0.9, 0.9, 16, m.roof, { tip: '#ffd54a' }));
    if (t >= 1) [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15], [1.15, 1.15]].forEach((c) => {
      p.push(cyl(c[0], c[1], 5, 0.33, 34 + t * 8, m.wall2, { windows: true }));
      p.push(cone(c[0], c[1], 39 + t * 16, 0.42, 20, m.roof, { tip: t === 2 ? '#ffd54a' : null }));
    });
    if (t === 0) { p.push(box(1.1, 0.9, 5, 0.6, 0.6, 14, m.wall2)); p.push(pyramid(1.1, 0.9, 19, 0.75, 0.75, 10, m.roof)); }
    return { prims: p, flags: [[0.2, 0.2, 87 + t * 10]], smoke: [] };
  };
  GEO.barracks = function (t, m) {
    const p = [box(0, 0.15, 0, 1.7, 1.1, 18 + t * 4, m.wall, { windows: 3, door: '#4a3220' }), gable(0, 0.15, 18 + t * 4, 1.7, 1.1, 14, m.roof, 'x', { ridge: m.trim })];
    p.push(box(-0.55, -0.6, 0, 0.5, 0.5, 26 + t * 6, m.wall2, { battlements: t >= 1 }));
    for (let i = 0; i < 3; i++) p.push(box(0.9, -0.6 + i * 0.3, 0, 0.06, 0.06, 10, '#6d4c2f'));
    return { prims: p, flags: [[-0.55, -0.6, 32 + t * 6]] };
  };
  GEO.archeryrange = function (t, m) {
    const p = [box(-0.3, 0, 0, 1.1, 1.2, 16 + t * 4, m.wall, { windows: 2, door: '#4a3220' }), gable(-0.3, 0, 16 + t * 4, 1.1, 1.2, 12, m.roof, 'y', { ridge: m.trim })];
    [[0.65, -0.45], [0.65, 0.4]].forEach((c) => {
      p.push(box(c[0], c[1], 0, 0.06, 0.06, 9, '#6d4c2f'));
      p.push(custom(c[0], c[1], 9, function (ctx) {
        const s = P(c[0], c[1], 14);
        [['#f5f0e1', 6], ['#c0392b', 4.5], ['#f5f0e1', 3], ['#c0392b', 1.5]].forEach((r) => { ctx.fillStyle = r[0]; ctx.beginPath(); ctx.ellipse(s[0], s[1], r[1] * 0.75, r[1], 0, 0, 7); ctx.fill(); });
      }));
    });
    return { prims: p, flags: [[-0.3, -0.5, 30 + t * 4]] };
  };
  GEO.stable = function (t, m) {
    const p = [box(0, -0.2, 0, 1.6, 1.0, 16 + t * 3, m.t === 0 ? '#9a6b3e' : m.wall, { windows: 2, door: '#3b2614' }), gable(0, -0.2, 16 + t * 3, 1.6, 1.0, 13, m.roof === '#a8793e' ? '#7a4f2a' : m.roof, 'x', { ridge: m.trim })];
    for (let i = 0; i < 5; i++) p.push(box(-0.7 + i * 0.35, 0.75, 0, 0.05, 0.05, 6, '#7a5a3a'));
    p.push(custom(0, 0.75, 4, function (ctx) { line3(ctx, [-0.7, 0.75, 4], [0.7, 0.75, 4], '#7a5a3a', 1.2); }));
    p.push(cyl(0.6, 0.45, 0, 0.16, 6, '#e1c25a'));
    return { prims: p };
  };
  GEO.siegeworkshop = function (t, m) {
    const p = [box(-0.35, -0.2, 0, 1.0, 1.1, 16 + t * 3, m.wall2, { windows: 1, door: '#3b2614' }), gable(-0.35, -0.2, 16 + t * 3, 1.0, 1.1, 10, m.roof, 'y')];
    p.push(box(0.55, 0.45, 2, 0.6, 0.35, 4, '#7a5530'));
    p.push(cyl(0.3, 0.55, 0, 0.1, 4, '#4a3520', { sides: 6 })); p.push(cyl(0.8, 0.55, 0, 0.1, 4, '#4a3520', { sides: 6 }));
    p.push(custom(0.55, 0.45, 6, function (ctx) { line3(ctx, [0.55, 0.45, 6], [0.25, 0.3, 26], '#5d4027', 2.2); const s = P(0.25, 0.3, 26); ctx.fillStyle = '#6d6d6d'; ctx.beginPath(); ctx.arc(s[0], s[1], 2.5, 0, 7); ctx.fill(); }));
    return { prims: p, smoke: [[-0.5, -0.4, 30]] };
  };
  GEO.academy = function (t, m) {
    const p = [box(0, 0, 0, 1.8, 1.8, 4, m.stone), box(0, 0, 4, 1.4, 1.4, 22 + t * 4, m.wall, { windows: 2, door: '#3e3020' })];
    p.push(cyl(0, 0, 26 + t * 4, 0.55, 6, m.wall2));
    p.push(dome(0, 0, 32 + t * 4, 0.55, t === 2 ? '#d4a017' : '#4f7cc4'));
    for (let i = 0; i < 4; i++) p.push(cyl(-0.5 + i * 0.33, 0.85, 4, 0.06, 18, '#efe8d8', { sides: 6 }));
    return { prims: p, flags: [[0, 0, 50 + t * 4]] };
  };
  GEO.hospital = function (t, m) {
    const p = [box(0, 0, 0, 1.5, 1.3, 18 + t * 3, t === 0 ? '#e7dcc5' : '#f2ede2', { windows: 3, door: '#5a4632' }), gable(0, 0, 18 + t * 3, 1.5, 1.3, 12, t === 0 ? '#8c6a43' : '#6b8f4e', 'x', { ridge: m.trim })];
    p.push(custom(0, 0.65, 10, function (ctx) {
      const s = P(0.4, 0.66, 13);
      ctx.fillStyle = '#2e8b57'; ctx.beginPath(); ctx.ellipse(s[0], s[1], 3.5, 5, -0.5, 0, 7); ctx.fill();
      ctx.strokeStyle = '#e8f5e9'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(s[0] - 2, s[1] + 3); ctx.lineTo(s[0] + 2, s[1] - 3); ctx.stroke();
    }));
    return { prims: p };
  };
  function cropField(x, y, w, d, col, rows) {
    return custom(x, y, 1, function (ctx) {
      quad(ctx, [[x - w / 2, y - d / 2, 0], [x + w / 2, y - d / 2, 0], [x + w / 2, y + d / 2, 0], [x - w / 2, y + d / 2, 0]], '#7a5a32');
      for (let i = 0; i < rows; i++) {
        const gy = y - d / 2 + (i + 0.5) * d / rows;
        line3(ctx, [x - w / 2 + 0.05, gy, 1.5], [x + w / 2 - 0.05, gy, 1.5], col, 3.2);
        line3(ctx, [x - w / 2 + 0.05, gy, 3], [x + w / 2 - 0.05, gy, 3], shade(col, 0.2), 1.2);
      }
    });
  }
  GEO.farm = function (t, m) {
    const p = [cropField(0.2, 0.25, 1.5, 1.3, t === 2 ? '#e5c33c' : '#9cbf3c', 5)];
    p.push(box(-0.6, -0.6, 0, 0.6, 0.55, 12, m.wall, { door: '#4a3220' }));
    p.push(gable(-0.6, -0.6, 12, 0.6, 0.55, 9, m.roof, 'x'));
    if (t >= 1) { p.push(cyl(0.65, -0.65, 0, 0.18, 18, '#d8c8a8')); p.push(cone(0.65, -0.65, 18, 0.22, 8, m.roof)); }
    return { prims: p, smoke: [[-0.75, -0.7, 22]] };
  };
  GEO.lumbermill = function (t, m) {
    const p = [box(-0.3, -0.3, 0, 1.0, 0.8, 14 + t * 2, m.t === 0 ? '#93653a' : m.wall2, { door: '#3b2614', windows: 1 }), gable(-0.3, -0.3, 14 + t * 2, 1.0, 0.8, 10, m.roof, 'x')];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) {
      const lx = 0.35 + j * 0.2 + i * 0.1, ly = 0.55, lz = i * 5;
      p.push(custom(lx, ly, lz, (function (lx, ly, lz) {
        return function (ctx) {
          line3(ctx, [lx, ly - 0.35, lz + 2.5], [lx, ly + 0.35, lz + 2.5], '#8a5a2e', 5);
          const s = P(lx, ly + 0.35, lz + 2.5); ctx.fillStyle = '#d9b07a'; ctx.beginPath(); ctx.arc(s[0], s[1], 2.4, 0, 7); ctx.fill();
        };
      })(lx, ly, lz)));
    }
    p.push(...tree(-0.75, 0.6, 0, 0.8, '#3d7a3a', 'pine'));
    return { prims: p };
  };
  GEO.quarry = function (t, m) {
    const p = [pyramid(-0.2, -0.1, 0, 1.3, 1.2, 18, '#8d8a85'), pyramid(0.45, 0.35, 0, 0.8, 0.7, 10, '#a19d96'), pyramid(-0.5, 0.5, 0, 0.6, 0.6, 8, '#7f7b75')];
    p.push(box(0.55, -0.55, 0, 0.08, 0.08, 26, '#6d4c2f'));
    p.push(custom(0.55, -0.55, 26, function (ctx) { line3(ctx, [0.55, -0.55, 26], [0.1, -0.2, 26], '#6d4c2f', 2); line3(ctx, [0.1, -0.2, 26], [0.1, -0.2, 14], '#333', 0.8); }));
    p.push(box(0.6, 0.0, 0, 0.3, 0.3, 6, '#c9c4ba'));
    return { prims: p };
  };
  GEO.goldmine = function (t, m) {
    const p = [pyramid(-0.2, -0.2, 0, 1.6, 1.5, 22, '#7d6447')];
    p.push(custom(0.2, 0.5, 0, function (ctx) {
      const s = P(0.15, 0.48, 4); ctx.fillStyle = '#2a1c10'; ctx.beginPath(); ctx.ellipse(s[0], s[1], 5, 6, 0, Math.PI, 0); ctx.lineTo(s[0] + 5, s[1] + 3); ctx.lineTo(s[0] - 5, s[1] + 3); ctx.fill();
      ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 1.5; ctx.stroke();
    }));
    p.push(box(0.65, 0.55, 1, 0.35, 0.25, 5, '#6b4a2a', { top: '#f2c230' }));
    [[0.0, -0.4], [-0.5, 0.1], [0.3, -0.1]].forEach((c) => p.push(custom(c[0], c[1], 8, function (ctx) { const s = P(c[0], c[1], 9); ctx.fillStyle = '#ffd54a'; ctx.fillRect(s[0] - 1.5, s[1] - 1.5, 3, 3); })));
    return { prims: p };
  };
  GEO.storehouse = function (t, m) {
    const p = [box(0, -0.15, 0, 1.6, 1.1, 16 + t * 3, m.wall, { door: '#4a3220', windows: 2 }), gable(0, -0.15, 16 + t * 3, 1.6, 1.1, 11, m.roof, 'x', { ridge: m.trim })];
    [[0.5, 0.65], [0.15, 0.7], [0.32, 0.68]].forEach((c, i) => p.push(box(c[0], c[1], i === 2 ? 5 : 0, 0.24, 0.24, 5, '#a8793e')));
    p.push(cyl(-0.55, 0.65, 0, 0.13, 7, '#8a5a2e'));
    return { prims: p };
  };
  GEO.scoutcamp = function (t, m) {
    const p = [pyramid(-0.3, -0.2, 0, 0.8, 0.8, 18, '#d9c9a3'), pyramid(0.45, 0.35, 0, 0.6, 0.6, 13, '#cdb88c'), box(0.5, -0.5, 0, 0.07, 0.07, 26, '#6d4c2f')];
    p.push(custom(0, 0.55, 0, function (ctx) { const s = P(-0.2, 0.6, 2); ctx.fillStyle = '#ff9a2e'; ctx.beginPath(); ctx.arc(s[0], s[1], 2.5, 0, 7); ctx.fill(); }));
    return { prims: p, flags: [[0.5, -0.5, 26]], smoke: [[-0.2, 0.6, 4]] };
  };
  GEO.alliancecenter = function (t, m) {
    const p = [box(0, 0, 0, 1.7, 1.7, 4, m.stone), box(0, 0, 4, 1.3, 1.3, 20 + t * 4, m.wall, { windows: 2, door: '#3e3020' }), gable(0, 0, 24 + t * 4, 1.3, 1.3, 12, m.roof, 'y', { ridge: m.trim })];
    p.push(custom(0, 0.66, 8, function (ctx) {
      const a = P(-0.35, 0.66, 22 + t * 4), b = P(0.35, 0.66, 22 + t * 4);
      ctx.fillStyle = m.accent; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(b[0], b[1] + 14); ctx.lineTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 18); ctx.lineTo(a[0], a[1] + 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd54a'; const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 8]; ctx.beginPath(); ctx.arc(c[0], c[1], 3, 0, 7); ctx.fill();
    }));
    return { prims: p, flags: [[-0.6, -0.6, 40], [0.6, -0.6, 40]] };
  };
  GEO.tavern = function (t, m) {
    const p = [box(0, 0, 0, 1.4, 1.1, 24 + t * 3, m.wall, { windows: 2, door: '#4a3220' }), gable(0, 0, 24 + t * 3, 1.4, 1.1, 12, m.roof, 'x', { ridge: m.trim })];
    p.push(box(0.55, -0.35, 24, 0.2, 0.2, 18, '#8a6a4a'));
    p.push(custom(0.75, 0.55, 14, function (ctx) {
      line3(ctx, [0.72, 0.56, 16], [0.95, 0.56, 16], '#4a3220', 1.2);
      const s = P(0.92, 0.56, 14); ctx.fillStyle = '#d9a441'; ctx.fillRect(s[0] - 3.5, s[1] - 2, 7, 6); ctx.fillStyle = '#fff6d0'; ctx.fillRect(s[0] - 3.5, s[1] - 3, 7, 2);
    }));
    return { prims: p, smoke: [[0.55, -0.35, 44]] };
  };
  GEO.tradingpost = function (t, m) {
    const p = [box(-0.3, -0.3, 0, 1.0, 0.9, 15 + t * 2, m.wall, { door: '#4a3220', windows: 1 }), gable(-0.3, -0.3, 15 + t * 2, 1.0, 0.9, 10, m.roof, 'x')];
    p.push(box(0.45, 0.4, 0, 0.7, 0.45, 6, '#8a6a4a'));
    [[0.2, 0.2], [0.7, 0.2], [0.2, 0.62], [0.7, 0.62]].forEach((c) => p.push(box(c[0], c[1], 0, 0.04, 0.04, 14, '#6d4c2f')));
    p.push(custom(0.45, 0.4, 14, function (ctx) {
      for (let i = 0; i < 4; i++) quad(ctx, [[0.1 + i * 0.175, 0.15, 15], [0.275 + i * 0.175, 0.15, 15], [0.275 + i * 0.175, 0.7, 11], [0.1 + i * 0.175, 0.7, 11]], i % 2 ? '#f3efe2' : m.accent);
    }));
    [[0.3, 0.45], [0.55, 0.5]].forEach((c) => p.push(box(c[0], c[1], 6, 0.15, 0.15, 3, '#e8c547')));
    return { prims: p };
  };
  GEO.castle = function (t, m) {
    const p = [];
    p.push(box(0, 0, 0, 2.2, 2.2, 12 + t * 3, m.wall2, { battlements: true }));
    [[-1.0, -1.0], [1.0, -1.0], [-1.0, 1.0], [1.0, 1.0]].forEach((c) => { p.push(cyl(c[0], c[1], 0, 0.3, 22 + t * 4, m.wall, { battlements: true })); });
    p.push(box(0, 0, 12 + t * 3, 1.0, 1.0, 22 + t * 4, m.wall, { windows: 2, battlements: true }));
    return { prims: p, flags: [[0, 0, 40 + t * 7]] };
  };
  GEO.buildershut = function (t, m) {
    const p = [box(0, 0, 0, 0.8, 0.8, 11, '#9a6b3e', { door: '#3b2614' }), pyramid(0, 0, 11, 1.0, 1.0, 10, '#a8793e')];
    p.push(box(0.55, 0.45, 0, 0.3, 0.2, 3, '#c9c4ba'));
    return { prims: p, smoke: [[-0.2, -0.2, 22]] };
  };
  GEO.shop = function (t, m) {
    const p = [box(0, 0, 0, 1.0, 0.8, 7, '#8a6a4a')];
    [[-0.45, -0.35], [0.45, -0.35], [-0.45, 0.35], [0.45, 0.35]].forEach((c) => p.push(box(c[0], c[1], 7, 0.05, 0.05, 10, '#6d4c2f')));
    p.push(pyramid(0, 0, 17, 1.2, 1.0, 8, '#c0392b'));
    p.push(box(-0.2, 0.1, 7, 0.2, 0.2, 3, '#e0457b')); p.push(box(0.2, 0.1, 7, 0.2, 0.2, 3, '#4f7cc4'));
    return { prims: p };
  };
  GEO.courier = function (t, m) {
    const p = [box(-0.15, 0, 0, 0.8, 0.8, 14, m.wall, { door: '#4a3220', windows: 1 }), gable(-0.15, 0, 14, 0.8, 0.8, 9, m.roof, 'y')];
    p.push(box(0.5, -0.4, 0, 0.06, 0.06, 18, '#6d4c2f')); p.push(box(0.5, -0.4, 18, 0.3, 0.3, 6, '#d8c8a8')); p.push(pyramid(0.5, -0.4, 24, 0.36, 0.36, 5, m.roof));
    return { prims: p };
  };
  GEO.monument = function (t, m) {
    const p = [box(0, 0, 0, 1.2, 1.2, 4, m.stone), box(0, 0, 4, 0.8, 0.8, 4, shade(m.stone, 0.1)), box(0, 0, 8, 0.32, 0.32, 42, '#d8d2c4'), pyramid(0, 0, 50, 0.32, 0.32, 9, '#d4a017')];
    return { prims: p };
  };
  GEO.blacksmith = function (t, m) {
    const p = [box(-0.2, -0.15, 0, 1.1, 1.0, 15, m.wall2, { door: '#2a1c10', windows: 1 }), gable(-0.2, -0.15, 15, 1.1, 1.0, 9, '#5e5a55', 'x')];
    p.push(box(-0.55, -0.45, 15, 0.22, 0.22, 16, '#6e6a63'));
    p.push(box(0.55, 0.5, 0, 0.3, 0.18, 5, '#3c3c3c', { top: '#555' }));
    p.push(custom(0.3, 0.6, 0, function (ctx) { const s = P(0.2, 0.6, 3); const g = ctx.createRadialGradient(s[0], s[1], 0, s[0], s[1], 6); g.addColorStop(0, '#ffcf5a'); g.addColorStop(1, 'rgba(255,90,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s[0], s[1], 6, 0, 7); ctx.fill(); }));
    return { prims: p, smoke: [[-0.55, -0.45, 33]] };
  };
  GEO.lyceum = function (t, m) {
    const p = [box(0, 0, 0, 1.7, 1.4, 4, '#ddd6c6'), box(-0.1, -0.15, 4, 1.2, 0.9, 18, '#efe9dc', { door: '#5a4a32' })];
    for (let i = 0; i < 5; i++) p.push(cyl(-0.65 + i * 0.3, 0.55, 4, 0.07, 18, '#f7f3ea', { sides: 6 }));
    p.push(box(0, 0.1, 22, 1.5, 1.2, 3, '#e6dfcf'));
    p.push(gable(0, 0.1, 25, 1.5, 1.2, 9, '#c9bfa8', 'y'));
    return { prims: p };
  };
  GEO.watchtower = function (t, m) {
    const p = [box(0, 0, 0, 0.8, 0.8, 4, m.stone), cyl(0, 0, 4, 0.32, 44 + t * 8, m.wall2, { windows: true }), cyl(0, 0, 48 + t * 8, 0.42, 6, m.wall, { battlements: true })];
    if (t >= 1) p.push(cone(0, 0, 59 + t * 8, 0.42, 14, m.roof));
    return { prims: p, flags: [[0, 0, t >= 1 ? 73 + t * 8 : 54]] };
  };

  /* ------------------------------ кэш спрайтов ------------------------------ */
  const spriteCache = new Map();
  function tierOf(l) { return l >= 17 ? 2 : l >= 9 ? 1 : 0; }
  function buildingSprite(type, lvl, civColor) {
    const t = tierOf(lvl || 1);
    const key = type + '|' + t + '|' + civColor;
    if (spriteCache.has(key)) return spriteCache.get(key);
    const geoFn = GEO[type] || GEO.buildershut;
    const m = mats(t, civColor || '#b8322a'); m.t = t;
    const g = geoFn(t, m);
    const W = 260, H = 300, ox = W / 2, oy = 220;
    const c = document.createElement('canvas');
    c.width = W * DPR; c.height = H * DPR;
    const ctx = c.getContext('2d');
    ctx.scale(DPR, DPR); ctx.translate(ox, oy);
    // тень
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    const sh = type === 'cityhall' || type === 'castle' ? 1 : 0.72;
    ctx.beginPath(); ctx.ellipse(6, 5, 70 * sh, 30 * sh, 0, 0, 7); ctx.fill();
    renderPrims(ctx, g.prims);
    const spr = { canvas: c, ox: ox, oy: oy, w: W, h: H, flags: g.flags || [], smoke: g.smoke || [] };
    spriteCache.set(key, spr);
    return spr;
  }
  function drawSprite(ctx, spr, x, y, scale) {
    ctx.drawImage(spr.canvas, x - spr.ox * scale, y - spr.oy * scale, spr.w * scale, spr.h * scale);
  }
  // анимированный флаг
  function drawFlag(ctx, x, y, s, color, t, seed) {
    const h = 12 * s;
    ctx.strokeStyle = '#3d2c1c'; ctx.lineWidth = 1.2 * s; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
    ctx.fillStyle = color; ctx.beginPath();
    const fw = 11 * s, fh = 7 * s;
    ctx.moveTo(x, y - h);
    for (let i = 0; i <= 6; i++) { const k = i / 6; ctx.lineTo(x + fw * k, y - h + Math.sin(t * 4 + k * 4 + seed) * 1.6 * s * k); }
    for (let i = 6; i >= 0; i--) { const k = i / 6; ctx.lineTo(x + fw * k, y - h + fh + Math.sin(t * 4 + k * 4 + seed) * 1.6 * s * k); }
    ctx.closePath(); ctx.fill();
  }

  /* ------------------------------ стена города ------------------------------ */
  function wallSegment(x, y, axis, tier, len) {
    const m = mats(tier, '#888');
    const h = 14 + tier * 4;
    if (axis === 'x') return box(x, y, 0, len, 0.45, h, m.wall2, { battlements: true, top: shade(m.wall2, 0.1) });
    return box(x, y, 0, 0.45, len, h, m.wall2, { battlements: true, top: shade(m.wall2, 0.1) });
  }
  function wallTower(x, y, tier, civ) {
    const m = mats(tier, civ);
    const h = 26 + tier * 6;
    return [cyl(x, y, 0, 0.42, h, m.wall, { battlements: tier === 0 }), tier >= 1 ? cone(x, y, h, 0.5, 14, m.roof) : null].filter(Boolean);
  }

  /* ------------------------------ объекты карты ------------------------------ */
  const mapCache = new Map();
  function cachedPrims(key, fn, W, H, oy) {
    if (mapCache.has(key)) return mapCache.get(key);
    W = W || 160; H = H || 160; oy = oy || 110;
    const c = document.createElement('canvas'); c.width = W * DPR; c.height = H * DPR;
    const ctx = c.getContext('2d'); ctx.scale(DPR, DPR); ctx.translate(W / 2, oy);
    const r = fn(ctx);
    if (r) renderPrims(ctx, r);
    const spr = { canvas: c, ox: W / 2, oy: oy, w: W, h: H };
    mapCache.set(key, spr);
    return spr;
  }
  function barbSprite(lvl) {
    const t = lvl >= 26 ? 2 : lvl >= 11 ? 1 : 0;
    return cachedPrims('barb' + t, function (ctx) {
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(0, 4, 28, 12, 0, 0, 7); ctx.fill();
      const col = ['#8b5a2b', '#7a2e2e', '#3d2b4f'][t];
      const p = [pyramid(-0.25, -0.15, 0, 0.55, 0.55, 18, col), pyramid(0.3, 0.2, 0, 0.45, 0.45, 14, shade(col, 0.1).length ? '#a0703a' : col)];
      p.push(box(0.35, -0.35, 0, 0.05, 0.05, 22, '#3a2a1a'));
      p.push(custom(0.35, -0.35, 22, function (c2) { const s = P(0.35, -0.35, 22); c2.fillStyle = '#1b1b1b'; c2.fillRect(s[0], s[1], 9, 6); c2.fillStyle = '#e8e2d0'; c2.beginPath(); c2.arc(s[0] + 4.5, s[1] + 3, 1.8, 0, 7); c2.fill(); }));
      p.push(custom(0, 0.45, 0, function (c2) { const s = P(-0.1, 0.45, 2); c2.fillStyle = '#ff8c1a'; c2.beginPath(); c2.arc(s[0], s[1], 2.4, 0, 7); c2.fill(); }));
      return p;
    });
  }
  function fortSprite(lvl) {
    const t = lvl >= 5 ? 2 : lvl >= 3 ? 1 : 0;
    return cachedPrims('fort' + t, function (ctx) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(0, 8, 64, 28, 0, 0, 7); ctx.fill();
      const wood = ['#7a5530', '#6b4a2a', '#4e3a2a'][t], tent = ['#8b5a2b', '#7a2e2e', '#3d2b4f'][t];
      const p = [];
      const R = 0.95, n = 14;
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push(cyl(Math.cos(a) * R, Math.sin(a) * R, 0, 0.13, 16 + t * 3, wood, { sides: 6, top: '#3a2a1a' })); }
      p.push(pyramid(-0.25, -0.2, 0, 0.6, 0.6, 20, tent), pyramid(0.3, 0.15, 0, 0.5, 0.5, 16, tent));
      p.push(box(0.1, -0.45, 0, 0.35, 0.35, 30 + t * 6, wood), pyramid(0.1, -0.45, 30 + t * 6, 0.45, 0.45, 10, '#3a2a1a'));
      p.push(custom(0.1, -0.45, 40, function (c2) { const s = P(0.1, -0.45, 46 + t * 6); c2.fillStyle = '#111'; c2.fillRect(s[0], s[1] - 8, 1.5, 12); c2.fillStyle = '#1b1b1b'; c2.fillRect(s[0] + 1.5, s[1] - 8, 11, 7); c2.fillStyle = '#e8e2d0'; c2.beginPath(); c2.arc(s[0] + 7, s[1] - 4.5, 2, 0, 7); c2.fill(); }));
      return p;
    }, 180, 170, 120);
  }
  function nodeSprite(res, lvl) {
    return cachedPrims('node' + res, function (ctx) {
      ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.ellipse(0, 4, 30, 13, 0, 0, 7); ctx.fill();
      if (res === 'food') return [cropField(0, 0, 0.9, 0.8, '#d8b63a', 4), box(0.45, -0.4, 0, 0.3, 0.3, 8, '#a8793e'), pyramid(0.45, -0.4, 8, 0.36, 0.36, 7, '#8c6a43')];
      if (res === 'wood') return [].concat(tree(-0.25, -0.2, 0, 0.9, '#2f6b33', 'pine'), tree(0.25, 0.1, 0, 0.75, '#3b7d3a', 'pine'), tree(-0.2, 0.35, 0, 0.6, '#356f34', 'pine'), [custom(0.35, 0.45, 0, function (c2) { line3(c2, [0.2, 0.5, 2], [0.55, 0.5, 2], '#8a5a2e', 4); })]);
      if (res === 'stone') return [pyramid(-0.1, -0.1, 0, 0.8, 0.7, 14, '#9a958d'), pyramid(0.3, 0.25, 0, 0.5, 0.5, 9, '#b3aea5'), pyramid(-0.35, 0.3, 0, 0.35, 0.35, 6, '#86817a')];
      if (res === 'gold') return [pyramid(-0.1, -0.1, 0, 0.8, 0.7, 14, '#7d6447'), pyramid(0.3, 0.25, 0, 0.5, 0.5, 9, '#8d7454'), custom(0, 0, 6, function (c2) { [[-0.1, -0.05, 6], [0.25, 0.2, 4], [-0.25, 0.1, 3], [0.05, -0.25, 9]].forEach((q) => { const s = P(q[0], q[1], q[2]); c2.fillStyle = '#ffd54a'; c2.fillRect(s[0] - 2, s[1] - 2, 4, 4); }); })];
      return [pyramid(-0.1, -0.1, 0, 0.8, 0.7, 10, '#6d6a7a'), custom(0, 0, 4, function (c2) {
        [[-0.15, -0.1, 8, 14], [0.2, 0.1, 5, 10], [-0.3, 0.25, 3, 8]].forEach((q) => {
          const s = P(q[0], q[1], q[2]); const h = q[3];
          c2.fillStyle = '#e0457b'; c2.beginPath(); c2.moveTo(s[0], s[1] - h); c2.lineTo(s[0] + 4, s[1]); c2.lineTo(s[0], s[1] + 3); c2.lineTo(s[0] - 4, s[1]); c2.closePath(); c2.fill();
          c2.fillStyle = '#ff9ec2'; c2.beginPath(); c2.moveTo(s[0], s[1] - h); c2.lineTo(s[0] - 4, s[1]); c2.lineTo(s[0], s[1] - 2); c2.closePath(); c2.fill();
        });
      })];
    });
  }
  function citySprite(ch, civColor) {
    const t = ch >= 17 ? 2 : ch >= 9 ? 1 : 0;
    return cachedPrims('city' + t + civColor, function (ctx) {
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(0, 8, 70, 30, 0, 0, 7); ctx.fill();
      const m = mats(t, civColor);
      const p = [];
      const R = 1.1;
      p.push(box(0, -R, 0, 2 * R, 0.25, 10 + t * 3, m.wall2, { battlements: true }));
      p.push(box(-R, 0, 0, 0.25, 2 * R, 10 + t * 3, m.wall2, { battlements: true }));
      p.push(box(0, R, 0, 2 * R, 0.25, 10 + t * 3, m.wall2, { battlements: true }));
      p.push(box(R, 0, 0, 0.25, 2 * R, 10 + t * 3, m.wall2, { battlements: true }));
      [[-R, -R], [R, -R], [-R, R], [R, R]].forEach((c) => p.push(cyl(c[0], c[1], 0, 0.22, 18 + t * 4, m.wall, { battlements: t === 0 })));
      p.push(box(0, 0, 0, 0.9, 0.9, 22 + t * 5, m.wall, { windows: 1 }));
      p.push(pyramid(0, 0, 22 + t * 5, 1.05, 1.05, 16, m.roof));
      p.push(box(-0.5, 0.45, 0, 0.45, 0.4, 10, m.wall)); p.push(gable(-0.5, 0.45, 10, 0.45, 0.4, 6, m.roof, 'x'));
      p.push(box(0.5, 0.5, 0, 0.4, 0.4, 9, m.wall)); p.push(pyramid(0.5, 0.5, 9, 0.5, 0.5, 7, m.roof));
      return p;
    }, 200, 180, 120);
  }
  function mapDecor(kind, v) {
    return cachedPrims('dec' + kind + v, function (ctx) {
      if (kind === 'tree') return tree(0, 0, 0, 0.75 + v * 0.1, ['#2f6b33', '#3b7d3a', '#447f2f'][v % 3], v % 2 ? 'pine' : 'round');
      if (kind === 'mount') {
        const h = 26 + v * 8;
        return [pyramid(0, 0, 0, 1.0, 1.0, h, '#7f776b'), custom(0, 0, h - 9, function (c2) {
          const a = P(0, 0, h), b = P(0.18, 0.18, h - 9), c = P(-0.18, 0.18, h - 9), d = P(0.18, -0.18, h - 9);
          c2.fillStyle = '#f4f4f4'; c2.beginPath(); c2.moveTo(a[0], a[1]); c2.lineTo(b[0], b[1]); c2.lineTo(c[0], c[1]); c2.closePath(); c2.fill();
          c2.fillStyle = '#dedede'; c2.beginPath(); c2.moveTo(a[0], a[1]); c2.lineTo(d[0], d[1]); c2.lineTo(b[0], b[1]); c2.closePath(); c2.fill();
        })];
      }
      return null;
    }, 100, 120, 90);
  }

  /* ============================ ИКОНКИ (data URL) ============================ */
  const iconCache = new Map();
  function makeIcon(key, size, fn) {
    if (iconCache.has(key)) return iconCache.get(key);
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    fn(ctx, size);
    const url = c.toDataURL();
    iconCache.set(key, url);
    return url;
  }
  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function drawRes(ctx, k, s) {
    const c = s / 2;
    ctx.save();
    if (k === 'food') {
      ctx.strokeStyle = '#8a6d1f'; ctx.lineWidth = s * 0.06;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(c, s * 0.92); ctx.quadraticCurveTo(c + i * s * 0.05, s * 0.5, c + i * s * 0.12, s * 0.18); ctx.stroke(); }
      ctx.fillStyle = '#f0c93a';
      for (let i = -2; i <= 2; i++) for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.ellipse(c + i * s * 0.11 + (j % 2 ? 2 : -2) * s / 40, s * (0.2 + j * 0.09), s * 0.045, s * 0.07, i * 0.2, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#c0392b'; ctx.fillRect(c - s * 0.14, s * 0.6, s * 0.28, s * 0.07);
    } else if (k === 'wood') {
      ctx.fillStyle = '#8a5a2e'; roundRect(ctx, s * 0.1, s * 0.38, s * 0.8, s * 0.3, s * 0.15); ctx.fill();
      ctx.fillStyle = '#e1b77e'; ctx.beginPath(); ctx.ellipse(s * 0.8, s * 0.53, s * 0.1, s * 0.15, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#a0703a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(s * 0.8, s * 0.53, s * 0.05, s * 0.08, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = '#6d4424'; roundRect(ctx, s * 0.15, s * 0.2, s * 0.6, s * 0.22, s * 0.11); ctx.fill();
      ctx.fillStyle = '#d7a96e'; ctx.beginPath(); ctx.ellipse(s * 0.72, s * 0.31, s * 0.07, s * 0.11, 0, 0, 7); ctx.fill();
    } else if (k === 'stone') {
      ctx.fillStyle = '#8f8a82'; ctx.beginPath(); ctx.moveTo(s * 0.15, s * 0.7); ctx.lineTo(s * 0.3, s * 0.3); ctx.lineTo(s * 0.65, s * 0.2); ctx.lineTo(s * 0.88, s * 0.5); ctx.lineTo(s * 0.75, s * 0.85); ctx.lineTo(s * 0.3, s * 0.88); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b9b4ab'; ctx.beginPath(); ctx.moveTo(s * 0.3, s * 0.3); ctx.lineTo(s * 0.65, s * 0.2); ctx.lineTo(s * 0.88, s * 0.5); ctx.lineTo(s * 0.5, s * 0.5); ctx.closePath(); ctx.fill();
    } else if (k === 'gold') {
      const g = ctx.createRadialGradient(c * 0.8, c * 0.8, s * 0.05, c, c, s * 0.42); g.addColorStop(0, '#fff2a8'); g.addColorStop(0.6, '#f2b705'); g.addColorStop(1, '#a87400');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, s * 0.38, 0, 7); ctx.fill();
      ctx.strokeStyle = '#a87400'; ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.arc(c, c, s * 0.28, 0, 7); ctx.stroke();
      ctx.fillStyle = '#a87400'; ctx.font = 'bold ' + Math.round(s * 0.36) + 'px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('₵', c, c + 1);
    } else if (k === 'gems') {
      ctx.fillStyle = '#c2185b'; ctx.beginPath(); ctx.moveTo(c, s * 0.9); ctx.lineTo(s * 0.1, s * 0.38); ctx.lineTo(s * 0.28, s * 0.15); ctx.lineTo(s * 0.72, s * 0.15); ctx.lineTo(s * 0.9, s * 0.38); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f06292'; ctx.beginPath(); ctx.moveTo(c, s * 0.9); ctx.lineTo(s * 0.3, s * 0.38); ctx.lineTo(s * 0.7, s * 0.38); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f8bbd0'; ctx.beginPath(); ctx.moveTo(s * 0.28, s * 0.15); ctx.lineTo(s * 0.4, s * 0.38); ctx.lineTo(s * 0.6, s * 0.38); ctx.lineTo(s * 0.72, s * 0.15); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  function resIcon(k) { return makeIcon('res' + k, 48, (ctx, s) => drawRes(ctx, k, s)); }

  // символы для иконок войск / технологий / предметов
  function sym(ctx, kind, cx, cy, s, col) {
    ctx.save(); ctx.translate(cx, cy); ctx.fillStyle = col || '#fff'; ctx.strokeStyle = col || '#fff'; ctx.lineWidth = s * 0.08; ctx.lineCap = 'round';
    switch (kind) {
      case 'sword':
        ctx.rotate(-Math.PI / 4);
        ctx.fillRect(-s * 0.06, -s * 0.45, s * 0.12, s * 0.62); ctx.fillRect(-s * 0.22, s * 0.15, s * 0.44, s * 0.08); ctx.fillRect(-s * 0.05, s * 0.22, s * 0.1, s * 0.2);
        break;
      case 'bow':
        ctx.beginPath(); ctx.arc(-s * 0.1, 0, s * 0.4, -1.2, 1.2); ctx.stroke();
        ctx.lineWidth = s * 0.03; ctx.beginPath(); ctx.moveTo(s * 0.04, -s * 0.37); ctx.lineTo(s * 0.04, s * 0.37); ctx.stroke();
        ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.moveTo(-s * 0.35, 0); ctx.lineTo(s * 0.4, 0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(s * 0.42, 0); ctx.lineTo(s * 0.3, -s * 0.07); ctx.lineTo(s * 0.3, s * 0.07); ctx.fill();
        break;
      case 'horse':
        ctx.beginPath(); ctx.moveTo(-s * 0.25, s * 0.4); ctx.lineTo(-s * 0.2, -s * 0.05); ctx.quadraticCurveTo(-s * 0.15, -s * 0.38, s * 0.12, -s * 0.42); ctx.lineTo(s * 0.38, -s * 0.12); ctx.lineTo(s * 0.3, -s * 0.02); ctx.lineTo(s * 0.08, -s * 0.12); ctx.quadraticCurveTo(s * 0.05, s * 0.15, s * 0.2, s * 0.4); ctx.closePath(); ctx.fill();
        break;
      case 'siege':
        ctx.fillRect(-s * 0.38, s * 0.12, s * 0.76, s * 0.1);
        ctx.beginPath(); ctx.arc(-s * 0.25, s * 0.3, s * 0.1, 0, 7); ctx.arc(s * 0.25, s * 0.3, s * 0.1, 0, 7); ctx.fill();
        ctx.save(); ctx.rotate(-0.7); ctx.fillRect(-s * 0.04, -s * 0.42, s * 0.08, s * 0.55); ctx.restore();
        ctx.beginPath(); ctx.arc(-s * 0.3, -s * 0.28, s * 0.09, 0, 7); ctx.fill();
        break;
      case 'shield':
        ctx.beginPath(); ctx.moveTo(0, -s * 0.42); ctx.lineTo(s * 0.34, -s * 0.28); ctx.quadraticCurveTo(s * 0.32, s * 0.2, 0, s * 0.44); ctx.quadraticCurveTo(-s * 0.32, s * 0.2, -s * 0.34, -s * 0.28); ctx.closePath(); ctx.fill();
        break;
      case 'heart':
        ctx.beginPath(); ctx.moveTo(0, s * 0.38); ctx.bezierCurveTo(-s * 0.55, 0, -s * 0.25, -s * 0.48, 0, -s * 0.15); ctx.bezierCurveTo(s * 0.25, -s * 0.48, s * 0.55, 0, 0, s * 0.38); ctx.fill();
        break;
      case 'hammer':
        ctx.rotate(-0.6); ctx.fillRect(-s * 0.05, -s * 0.2, s * 0.1, s * 0.6); ctx.fillRect(-s * 0.25, -s * 0.38, s * 0.5, s * 0.2);
        break;
      case 'book':
        ctx.fillRect(-s * 0.36, -s * 0.28, s * 0.34, s * 0.56); ctx.fillRect(s * 0.02, -s * 0.28, s * 0.34, s * 0.56);
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(-s * 0.02, -s * 0.28, s * 0.04, s * 0.56);
        break;
      case 'boot':
        ctx.beginPath(); ctx.moveTo(-s * 0.15, -s * 0.4); ctx.lineTo(s * 0.1, -s * 0.4); ctx.lineTo(s * 0.1, s * 0.1); ctx.lineTo(s * 0.38, s * 0.2); ctx.lineTo(s * 0.38, s * 0.36); ctx.lineTo(-s * 0.18, s * 0.36); ctx.closePath(); ctx.fill();
        break;
      case 'cart':
        ctx.fillRect(-s * 0.36, -s * 0.12, s * 0.62, s * 0.28);
        ctx.beginPath(); ctx.arc(-s * 0.2, s * 0.24, s * 0.12, 0, 7); ctx.arc(s * 0.15, s * 0.24, s * 0.12, 0, 7); ctx.fill();
        ctx.fillRect(s * 0.24, -s * 0.05, s * 0.2, s * 0.05);
        break;
      case 'flag':
        ctx.fillRect(-s * 0.3, -s * 0.42, s * 0.06, s * 0.84); ctx.beginPath(); ctx.moveTo(-s * 0.24, -s * 0.4); ctx.lineTo(s * 0.36, -s * 0.25); ctx.lineTo(-s * 0.24, -s * 0.08); ctx.fill();
        break;
      case 'eye':
        ctx.beginPath(); ctx.ellipse(0, 0, s * 0.4, s * 0.22, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.arc(0, 0, s * 0.12, 0, 7); ctx.fill();
        break;
      case 'key':
        ctx.beginPath(); ctx.arc(-s * 0.2, 0, s * 0.18, 0, 7); ctx.lineWidth = s * 0.1; ctx.stroke(); ctx.fillRect(-s * 0.04, -s * 0.05, s * 0.45, s * 0.1); ctx.fillRect(s * 0.25, 0, s * 0.08, s * 0.16); ctx.fillRect(s * 0.36, 0, s * 0.06, s * 0.12);
        break;
      case 'clock':
        ctx.beginPath(); ctx.moveTo(-s * 0.28, -s * 0.4); ctx.lineTo(s * 0.28, -s * 0.4); ctx.lineTo(0, 0); ctx.lineTo(s * 0.28, s * 0.4); ctx.lineTo(-s * 0.28, s * 0.4); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-s * 0.32, -s * 0.46, s * 0.64, s * 0.07); ctx.fillRect(-s * 0.32, s * 0.39, s * 0.64, s * 0.07);
        break;
      case 'star':
        ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? s * 0.18 : s * 0.42; const a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill();
        break;
      case 'swirl':
        ctx.lineWidth = s * 0.07; ctx.beginPath(); for (let a = 0; a < 12; a += 0.2) { const r = a * s * 0.035; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.stroke();
        break;
      case 'potion':
        ctx.fillRect(-s * 0.08, -s * 0.42, s * 0.16, s * 0.18); ctx.beginPath(); ctx.arc(0, s * 0.1, s * 0.3, 0, 7); ctx.fill();
        break;
      case 'crown':
        ctx.beginPath(); ctx.moveTo(-s * 0.4, s * 0.25); ctx.lineTo(-s * 0.4, -s * 0.25); ctx.lineTo(-s * 0.2, 0); ctx.lineTo(0, -s * 0.35); ctx.lineTo(s * 0.2, 0); ctx.lineTo(s * 0.4, -s * 0.25); ctx.lineTo(s * 0.4, s * 0.25); ctx.closePath(); ctx.fill();
        break;
      case 'scroll':
        ctx.fillRect(-s * 0.3, -s * 0.3, s * 0.6, s * 0.6); ctx.beginPath(); ctx.arc(-s * 0.3, -s * 0.22, s * 0.1, 0, 7); ctx.arc(s * 0.3, s * 0.22, s * 0.1, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; for (let i = 0; i < 3; i++) ctx.fillRect(-s * 0.2, -s * 0.15 + i * s * 0.12, s * 0.4, s * 0.04);
        break;
      case 'bust':
        ctx.beginPath(); ctx.arc(0, -s * 0.12, s * 0.2, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(-s * 0.35, s * 0.42); ctx.quadraticCurveTo(0, -s * 0.05, s * 0.35, s * 0.42); ctx.closePath(); ctx.fill();
        break;
      default:
        ctx.beginPath(); ctx.arc(0, 0, s * 0.3, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  function frameBg(ctx, s, col, r) {
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, shade(col, 0.25)); g.addColorStop(1, shade(col, -0.35));
    ctx.fillStyle = g; roundRect(ctx, 2, 2, s - 4, s - 4, r || s * 0.16); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  }
  const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
  function unitIcon(id) {
    const D = window.GameData;
    const u = D.UNITS[id];
    if (!u) return makeIcon('unit?', 64, (ctx, s) => frameBg(ctx, s, '#555'));
    return makeIcon('unit' + id, 72, function (ctx, s) {
      const col = D.TROOP_TYPES[u.type].color;
      frameBg(ctx, s, u.tier >= 5 ? '#8a6d1f' : u.tier >= 4 ? '#6b3fa0' : col);
      sym(ctx, { infantry: 'sword', archer: 'bow', cavalry: 'horse', siege: 'siege' }[u.type], s / 2, s / 2 - 3, s * 0.62, '#fff');
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; roundRect(ctx, s * 0.06, s * 0.72, s * 0.36, s * 0.22, 4); ctx.fill();
      ctx.fillStyle = '#ffe082'; ctx.font = 'bold ' + Math.round(s * 0.18) + 'px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(ROMAN[u.tier - 1], s * 0.24, s * 0.835);
      if (u.civ) { ctx.fillStyle = '#ffd54a'; sym(ctx, 'star', s * 0.82, s * 0.18, s * 0.26, '#ffd54a'); }
    });
  }
  const EFFECT_SYM = {
    foodProd: ['food', '#7a9a2a'], woodProd: ['wood', '#7a5a2e'], stoneProd: ['stone', '#6f6a62'], goldProd: ['gold', '#a87400'],
    foodGather: ['cart', '#7a9a2a'], woodGather: ['cart', '#7a5a2e'], stoneGather: ['cart', '#6f6a62'], goldGather: ['cart', '#a87400'], gemGather: ['gems', '#ad1457'],
    gatherAll: ['cart', '#2e7d32'], buildSpeed: ['hammer', '#8d6e63'], researchSpeed: ['book', '#3949ab'], trainSpeed: ['clock', '#c62828'], healSpeed: ['heart', '#2e8b57'],
    trainCap: ['flag', '#c62828'], protect: ['shield', '#6d4c41'], load: ['cart', '#5d4037'], marchSpeed: ['boot', '#00838f'], scoutSpeed: ['eye', '#00838f'], barbDmg: ['sword', '#5d4037'],
    infantryAtk: ['sword', '#3f6fc1'], infantryDef: ['shield', '#3f6fc1'], archerAtk: ['bow', '#2e8b4a'], archerDef: ['shield', '#2e8b4a'],
    cavalryAtk: ['horse', '#c1442f'], cavalryDef: ['shield', '#c1442f'], siegeAtk: ['siege', '#8d6e3e'], siegeDef: ['shield', '#8d6e3e'],
    allAtk: ['sword', '#b71c1c'], allDef: ['shield', '#37474f'], allHp: ['heart', '#ad1457'], marchCap: ['flag', '#4527a0'], hospitalCap: ['heart', '#2e7d32'],
    unit: ['star', '#8a6d1f'], unlock: ['key', '#6d4c41']
  };
  function techIcon(id) {
    const D = window.GameData;
    const t = D.TECHS[id];
    return makeIcon('tech' + id, 64, function (ctx, s) {
      let e = EFFECT_SYM[t.effect] || ['star', '#555'];
      if (t.effect === 'unit') {
        const u = Object.values(D.UNITS).find((x) => x.tech === id && !x.civ);
        e = [{ infantry: 'sword', archer: 'bow', cavalry: 'horse', siege: 'siege' }[u ? u.type : 'infantry'], '#8a6d1f'];
      }
      frameBg(ctx, s, e[1]);
      if (['food', 'wood', 'stone', 'gold', 'gems'].includes(e[0])) { ctx.save(); ctx.translate(s * 0.18, s * 0.18); drawRes(ctx, e[0], s * 0.64); ctx.restore(); }
      else sym(ctx, e[0], s / 2, s / 2, s * 0.6, '#fff');
    });
  }
  const SPEED_COL = { univ: '#7e57c2', build: '#8d6e63', research: '#3949ab', train: '#c62828', heal: '#2e7d32' };
  function itemIcon(id) {
    const D = window.GameData;
    const it = D.ITEMS[id];
    if (!it) return makeIcon('item?', 64, (ctx, s) => frameBg(ctx, s, '#555'));
    return makeIcon('item' + id, 64, function (ctx, s) {
      switch (it.cat) {
        case 'speed': frameBg(ctx, s, SPEED_COL[it.kind]); sym(ctx, 'clock', s / 2, s / 2, s * 0.55, '#fff3cf'); break;
        case 'res': frameBg(ctx, s, it.res === 'gems' ? '#ad1457' : '#5d4a2e'); ctx.save(); ctx.translate(s * 0.15, s * 0.12); drawRes(ctx, it.res, s * 0.7); ctx.restore(); break;
        case 'boost': { const e = EFFECT_SYM[it.eff] || ['scroll', '#555']; frameBg(ctx, s, e[1]); sym(ctx, 'scroll', s / 2, s / 2, s * 0.62, '#f3e5c0'); if (['food', 'wood', 'stone', 'gold'].includes(e[0])) { ctx.save(); ctx.translate(s * 0.3, s * 0.3); drawRes(ctx, e[0], s * 0.4); ctx.restore(); } else sym(ctx, e[0], s / 2, s / 2, s * 0.32, '#6d4c2f'); break; }
        case 'shield': frameBg(ctx, s, '#1565c0'); sym(ctx, 'shield', s / 2, s / 2, s * 0.62, '#bbdefb'); break;
        case 'cmd':
          if (it.xp) { frameBg(ctx, s, '#4527a0'); sym(ctx, 'book', s / 2, s / 2, s * 0.6, '#d1c4e9'); }
          else if (it.sculpt) { frameBg(ctx, s, D.RARITY[it.sculpt].color); sym(ctx, 'bust', s / 2, s / 2 + 2, s * 0.62, '#fff8e1'); }
          else if (it.id === 'starlight') { frameBg(ctx, s, '#283593'); sym(ctx, 'star', s / 2, s / 2, s * 0.62, '#fff59d'); }
          else { frameBg(ctx, s, '#5d4037'); sym(ctx, 'book', s / 2, s / 2, s * 0.6, '#ffe0b2'); }
          break;
        case 'sculpt': { const c = D.COMMANDERS[it.cmd]; frameBg(ctx, s, D.RARITY[c.rarity].color); sym(ctx, 'bust', s / 2, s / 2 + 2, s * 0.62, '#fff8e1'); ctx.fillStyle = '#000a'; ctx.font = 'bold ' + (s * 0.2) + 'px Georgia'; ctx.textAlign = 'center'; ctx.fillText(c.name.charAt(0), s / 2, s * 0.5); break; }
        case 'key': frameBg(ctx, s, it.id === 'key_gold' ? '#a87400' : '#78909c'); sym(ctx, 'key', s / 2, s / 2, s * 0.62, it.id === 'key_gold' ? '#ffe082' : '#eceff1'); break;
        case 'tp': frameBg(ctx, s, '#00695c'); sym(ctx, 'swirl', s / 2, s / 2, s * 0.62, '#b2dfdb'); break;
        case 'mat': frameBg(ctx, s, '#4e342e'); sym(ctx, { mat_leather: 'scroll', mat_ironore: 'shield', mat_ebony: 'book', mat_bone: 'bust' }[it.id] || 'star', s / 2, s / 2, s * 0.55, { mat_leather: '#bcaaa4', mat_ironore: '#90a4ae', mat_ebony: '#5d4037', mat_bone: '#f5f5f5' }[it.id]); break;
        default:
          if (it.ap) { frameBg(ctx, s, '#2e7d32'); sym(ctx, 'potion', s / 2, s / 2, s * 0.6, '#c8e6c9'); }
          else if (it.vip) { frameBg(ctx, s, '#a87400'); sym(ctx, 'crown', s / 2, s / 2, s * 0.6, '#fff3cf'); }
          else if (it.id === 'blueprint') { frameBg(ctx, s, '#1565c0'); sym(ctx, 'scroll', s / 2, s / 2, s * 0.6, '#e3f2fd'); }
          else if (it.id === 'builder_2d') { frameBg(ctx, s, '#8d6e63'); sym(ctx, 'hammer', s / 2, s / 2, s * 0.6, '#fff'); }
          else { frameBg(ctx, s, '#546e7a'); sym(ctx, 'scroll', s / 2, s / 2, s * 0.6, '#eceff1'); }
      }
    });
  }
  // портрет командира
  const CIV_STYLE = {
    rome: 'helm', germany: 'helm', britain: 'crown', france: 'crown', spain: 'helm', china: 'asian', japan: 'kabuto', korea: 'asian',
    arabia: 'turban', ottoman: 'turban', byzantium: 'crown', vikings: 'norse', greece: 'helm', persia: 'turban', huns: 'fur', maurya: 'turban',
    egypt: 'nemes', mongolia: 'fur', carthage: 'helm', massagetae: 'fur', palmyra: 'crown', bohemia: 'crown', other: 'hood'
  };
  const FEMALE = { aethelflaed: 1, artemisia: 1, cleopatra: 1, mulan: 1, seondeok: 1, theodora: 1, tomyris: 1, wuzetian: 1, zenobia: 1, boudica: 1, diaochan: 1, joan: 1, keira: 1, matilda: 1, constance: 1, sarka: 1, tomoe: 1, markswoman: 1 };
  function portrait(id, size) {
    const D = window.GameData;
    const c = D.COMMANDERS[id];
    size = size || 128;
    return makeIcon('pt' + id + size, size, function (ctx, s) {
      const r = rnd(hash(id));
      const rc = D.RARITY[c.rarity].color;
      const bg = ctx.createRadialGradient(s / 2, s * 0.35, s * 0.1, s / 2, s / 2, s * 0.75);
      bg.addColorStop(0, shade(rc, 0.35)); bg.addColorStop(1, shade(rc, -0.55));
      ctx.fillStyle = bg; roundRect(ctx, 0, 0, s, s, s * 0.12); ctx.fill();
      // лучи
      ctx.save(); ctx.globalAlpha = 0.12; ctx.fillStyle = '#fff';
      for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(s / 2, s * 0.4); ctx.arc(s / 2, s * 0.4, s, i / 12 * Math.PI * 2, (i + 0.4) / 12 * Math.PI * 2); ctx.fill(); }
      ctx.restore();
      const female = !!FEMALE[id];
      const skins = ['#f1c9a5', '#e0ac85', '#c68b59', '#a8724a', '#8d5a3a', '#f5d6b8'];
      const civ = c.civ;
      let skin = skins[Math.floor(r() * 3)];
      if (['arabia', 'ottoman', 'persia', 'maurya', 'egypt', 'carthage', 'palmyra'].includes(civ)) skin = skins[2 + Math.floor(r() * 2)];
      if (['china', 'japan', 'korea', 'mongolia'].includes(civ)) skin = '#efcfa6';
      const hairs = ['#2b1d14', '#4a2f1d', '#7a4b2a', '#b5803d', '#d9b46b', '#1a1a1a'];
      const hair = hairs[Math.floor(r() * hairs.length)];
      const cx = s / 2;
      // плечи / доспех
      const armor = ['#7b7f86', '#8d6e3e', shade(D.CIVS[civ] ? D.CIVS[civ].color : '#666', -0.1), '#5d4037'][Math.floor(r() * 4)];
      ctx.fillStyle = armor; ctx.beginPath(); ctx.moveTo(s * 0.08, s); ctx.quadraticCurveTo(s * 0.12, s * 0.7, cx, s * 0.68); ctx.quadraticCurveTo(s * 0.88, s * 0.7, s * 0.92, s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = shade(armor, 0.25); ctx.beginPath(); ctx.ellipse(s * 0.24, s * 0.82, s * 0.12, s * 0.07, -0.4, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(s * 0.76, s * 0.82, s * 0.12, s * 0.07, 0.4, 0, 7); ctx.fill();
      // плащ
      ctx.fillStyle = D.CIVS[civ] ? D.CIVS[civ].color : '#7b1f1f';
      ctx.beginPath(); ctx.moveTo(s * 0.1, s); ctx.lineTo(s * 0.18, s * 0.78); ctx.lineTo(s * 0.26, s); ctx.fill(); ctx.beginPath(); ctx.moveTo(s * 0.9, s); ctx.lineTo(s * 0.82, s * 0.78); ctx.lineTo(s * 0.74, s); ctx.fill();
      // шея и голова
      // волосы сзади (до головы)
      if (female) { ctx.fillStyle = hair; ctx.beginPath(); ctx.ellipse(cx, s * 0.47, s * 0.22, s * 0.26, 0, 0, 7); ctx.fill(); ctx.fillRect(cx - s * 0.22, s * 0.47, s * 0.44, s * 0.2); }
      ctx.fillStyle = shade(skin, -0.1); ctx.fillRect(cx - s * 0.07, s * 0.55, s * 0.14, s * 0.14);
      ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(cx, s * 0.44, s * 0.17, s * 0.2, 0, 0, 7); ctx.fill();
      // глаза
      ctx.fillStyle = '#2a1a10';
      ctx.beginPath(); ctx.ellipse(cx - s * 0.065, s * 0.44, s * 0.022, s * 0.016, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + s * 0.065, s * 0.44, s * 0.022, s * 0.016, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = shade(hair, -0.2); ctx.lineWidth = s * 0.015;
      ctx.beginPath(); ctx.moveTo(cx - s * 0.1, s * 0.41); ctx.lineTo(cx - s * 0.035, s * 0.405); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + s * 0.1, s * 0.41); ctx.lineTo(cx + s * 0.035, s * 0.405); ctx.stroke();
      // нос и рот
      ctx.strokeStyle = shade(skin, -0.3); ctx.lineWidth = s * 0.012;
      ctx.beginPath(); ctx.moveTo(cx, s * 0.45); ctx.lineTo(cx - s * 0.015, s * 0.5); ctx.lineTo(cx + s * 0.01, s * 0.505); ctx.stroke();
      ctx.strokeStyle = female ? '#b0413e' : shade(skin, -0.35); ctx.lineWidth = s * 0.016;
      ctx.beginPath(); ctx.moveTo(cx - s * 0.04, s * 0.55); ctx.quadraticCurveTo(cx, s * 0.565, cx + s * 0.04, s * 0.55); ctx.stroke();
      // борода
      if (!female && r() < 0.6) {
        ctx.fillStyle = hair; ctx.globalAlpha = 0.92;
        ctx.beginPath(); ctx.moveTo(cx - s * 0.16, s * 0.47); ctx.quadraticCurveTo(cx - s * 0.12, s * 0.66, cx, s * 0.68); ctx.quadraticCurveTo(cx + s * 0.12, s * 0.66, cx + s * 0.16, s * 0.47); ctx.quadraticCurveTo(cx, s * 0.6, cx - s * 0.16, s * 0.47); ctx.fill();
        ctx.globalAlpha = 1;
      }
      // головной убор
      const st = CIV_STYLE[civ] || 'hood';
      const metal = '#b0b6bd', gold = '#e0b53a';
      ctx.lineWidth = 1;
      if (st === 'helm') {
        ctx.fillStyle = metal; ctx.beginPath(); ctx.ellipse(cx, s * 0.36, s * 0.2, s * 0.17, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(cx - s * 0.2, s * 0.35, s * 0.05, s * 0.14); ctx.fillRect(cx + s * 0.15, s * 0.35, s * 0.05, s * 0.14);
        ctx.fillStyle = D.CIVS[civ] ? D.CIVS[civ].color : '#b71c1c'; ctx.beginPath(); ctx.ellipse(cx, s * 0.16, s * 0.05, s * 0.12, 0, 0, 7); ctx.fill();
      } else if (st === 'crown') {
        ctx.fillStyle = hair; ctx.beginPath(); ctx.ellipse(cx, s * 0.32, s * 0.19, s * 0.11, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = gold; ctx.beginPath(); ctx.moveTo(cx - s * 0.17, s * 0.3); ctx.lineTo(cx - s * 0.17, s * 0.2); ctx.lineTo(cx - s * 0.09, s * 0.26); ctx.lineTo(cx, s * 0.16); ctx.lineTo(cx + s * 0.09, s * 0.26); ctx.lineTo(cx + s * 0.17, s * 0.2); ctx.lineTo(cx + s * 0.17, s * 0.3); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#c62828'; ctx.beginPath(); ctx.arc(cx, s * 0.26, s * 0.02, 0, 7); ctx.fill();
      } else if (st === 'asian') {
        ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.ellipse(cx, s * 0.31, s * 0.18, s * 0.1, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#222'; ctx.fillRect(cx - s * 0.06, s * 0.13, s * 0.12, s * 0.13); ctx.fillStyle = gold; ctx.fillRect(cx - s * 0.12, s * 0.24, s * 0.24, s * 0.03);
      } else if (st === 'kabuto') {
        ctx.fillStyle = '#2b2b2b'; ctx.beginPath(); ctx.ellipse(cx, s * 0.35, s * 0.22, s * 0.17, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = gold; ctx.beginPath(); ctx.moveTo(cx, s * 0.24); ctx.lineTo(cx - s * 0.17, s * 0.06); ctx.lineTo(cx - s * 0.06, s * 0.25); ctx.fill(); ctx.beginPath(); ctx.moveTo(cx, s * 0.24); ctx.lineTo(cx + s * 0.17, s * 0.06); ctx.lineTo(cx + s * 0.06, s * 0.25); ctx.fill();
      } else if (st === 'turban') {
        ctx.fillStyle = r() < 0.5 ? '#f5f0e6' : '#c62828'; ctx.beginPath(); ctx.ellipse(cx, s * 0.29, s * 0.22, s * 0.14, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = s * 0.02; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(cx, s * 0.29 + i * s * 0.03 - s * 0.03, s * 0.2, s * 0.06, 0, 0, Math.PI); ctx.stroke(); }
        ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(cx, s * 0.3, s * 0.025, 0, 7); ctx.fill();
      } else if (st === 'norse') {
        ctx.fillStyle = metal; ctx.beginPath(); ctx.ellipse(cx, s * 0.35, s * 0.19, s * 0.18, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(cx - s * 0.02, s * 0.35, s * 0.04, s * 0.12);
        ctx.fillStyle = hair; ctx.fillRect(cx - s * 0.22, s * 0.35, s * 0.05, s * 0.22); ctx.fillRect(cx + s * 0.17, s * 0.35, s * 0.05, s * 0.22);
      } else if (st === 'fur') {
        ctx.fillStyle = '#6d4c41'; ctx.beginPath(); ctx.ellipse(cx, s * 0.29, s * 0.22, s * 0.13, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#4e342e'; ctx.fillRect(cx - s * 0.18, s * 0.12, s * 0.36, s * 0.14);
      } else if (st === 'nemes') {
        ctx.fillStyle = '#e0b53a'; ctx.beginPath(); ctx.moveTo(cx - s * 0.2, s * 0.6); ctx.lineTo(cx - s * 0.22, s * 0.3); ctx.quadraticCurveTo(cx, s * 0.12, cx + s * 0.22, s * 0.3); ctx.lineTo(cx + s * 0.2, s * 0.6); ctx.lineTo(cx + s * 0.14, s * 0.4); ctx.lineTo(cx - s * 0.14, s * 0.4); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#1e3a8a'; ctx.lineWidth = s * 0.015; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(cx - s * 0.2, s * (0.33 + i * 0.06)); ctx.lineTo(cx - s * 0.15, s * (0.33 + i * 0.06)); ctx.moveTo(cx + s * 0.15, s * (0.33 + i * 0.06)); ctx.lineTo(cx + s * 0.2, s * (0.33 + i * 0.06)); ctx.stroke(); }
      } else {
        ctx.fillStyle = '#4e5d4f'; ctx.beginPath(); ctx.moveTo(cx - s * 0.24, s * 0.62); ctx.quadraticCurveTo(cx - s * 0.26, s * 0.18, cx, s * 0.16); ctx.quadraticCurveTo(cx + s * 0.26, s * 0.18, cx + s * 0.24, s * 0.62); ctx.lineTo(cx + s * 0.16, s * 0.45); ctx.quadraticCurveTo(cx, s * 0.22, cx - s * 0.16, s * 0.45); ctx.closePath(); ctx.fill();
      }
      if (female && st !== 'helm' && st !== 'kabuto' && st !== 'nemes' && st !== 'hood') {
        ctx.fillStyle = hair; ctx.beginPath(); ctx.ellipse(cx - s * 0.17, s * 0.42, s * 0.04, s * 0.12, 0.2, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(cx + s * 0.17, s * 0.42, s * 0.04, s * 0.12, -0.2, 0, 7); ctx.fill();
      }
      // рамка
      ctx.strokeStyle = rc; ctx.lineWidth = s * 0.05; roundRect(ctx, s * 0.025, s * 0.025, s * 0.95, s * 0.95, s * 0.1); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1; roundRect(ctx, s * 0.05, s * 0.05, s * 0.9, s * 0.9, s * 0.09); ctx.stroke();
    });
  }
  function buildingIcon(type, civColor) {
    return makeIcon('bld' + type + civColor, 96, function (ctx, s) {
      const spr = window.Art.buildingSprite(type, 5, civColor);
      ctx.fillStyle = '#3b2f22'; roundRect(ctx, 0, 0, s, s, 10); ctx.fill();
      const sc = 0.62;
      ctx.drawImage(spr.canvas, s / 2 - spr.ox * sc, s * 0.78 - spr.oy * sc, spr.w * sc, spr.h * sc);
    });
  }
  function civEmblem(civ) {
    const D = window.GameData;
    return makeIcon('civ' + civ, 72, function (ctx, s) {
      const col = D.CIVS[civ].color;
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(s * 0.15, s * 0.1); ctx.lineTo(s * 0.85, s * 0.1); ctx.lineTo(s * 0.85, s * 0.6); ctx.quadraticCurveTo(s * 0.85, s * 0.85, s * 0.5, s * 0.95); ctx.quadraticCurveTo(s * 0.15, s * 0.85, s * 0.15, s * 0.6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e0b53a'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.round(s * 0.42) + 'px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(D.CIVS[civ].name.charAt(0), s / 2, s * 0.5);
    });
  }
  function simpleIcon(kind, color) { return makeIcon('sym' + kind + color, 48, (ctx, s) => sym(ctx, kind, s / 2, s / 2, s * 0.8, color || '#fff')); }

  // внутренности для модулей детальной графики (art-city.js, art-map.js, portraits.js)
  const INTERNAL = { P: P, face: face, quad: quad, line3: line3, boxFaces: boxFaces, battlements: battlements, mats: mats, shade: shade, mix: mix, hexToRgb: hexToRgb,
    rnd: rnd, hash: hash, renderPrims: renderPrims, box: box, gable: gable, pyramid: pyramid, cyl: cyl, cone: cone, dome: dome, custom: custom, tree: tree,
    cachedPrims: cachedPrims, makeIcon: makeIcon, roundRect: roundRect, sym: sym, frameBg: frameBg, GEO: GEO, spriteCache: spriteCache, mapCache: mapCache, iconCache: iconCache, DPR: DPR };
  window.Art = {
    _: INTERNAL,
    TW: TW, TH: TH, P: P, shade: shade, mix: mix, hash: hash, rnd: rnd,
    buildingSprite: buildingSprite, drawSprite: drawSprite, drawFlag: drawFlag, wallSegment: wallSegment, wallTower: wallTower,
    renderPrims: renderPrims, box: box, cyl: cyl, cone: cone, pyramid: pyramid, gable: gable, tree: tree, custom: custom,
    barbSprite: barbSprite, fortSprite: fortSprite, nodeSprite: nodeSprite, citySprite: citySprite, mapDecor: mapDecor,
    resIcon: resIcon, unitIcon: unitIcon, techIcon: techIcon, itemIcon: itemIcon, portrait: portrait, buildingIcon: buildingIcon, civEmblem: civEmblem,
    simpleIcon: simpleIcon, drawRes: drawRes, sym: sym, roundRect: roundRect, tierOf: tierOf
  };
})();
