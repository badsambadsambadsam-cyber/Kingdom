/*
 * Королевства — детализированные здания города.
 * Фактуры стен и крыш, окна со ставнями, арочные двери, вывески с эмблемами, реквизит
 * и уникальный силуэт у каждого здания, чтобы их было легко различать.
 * Возвращает также «якоря» анимации: флаги, дым, мельницы, огни, работников.
 */
(function () {
  'use strict';
  const A = window.Art;
  const T = A._;
  const P = T.P, face = T.face, shade = T.shade;
  const box = T.box, gable = T.gable, pyramid = T.pyramid, cyl = T.cyl, cone = T.cone, dome = T.dome, custom = T.custom;

  /* ============================== низкоуровневое ============================== */
  function vis(pts) {
    const a = pts[0], b = pts[1], c = pts[2];
    const u = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) / 32], v = [c[0] - a[0], c[1] - a[1], (c[2] - a[2]) / 32];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    return n[0] + n[1] + n[2] > 1e-6;
  }
  function seg(ctx, list) {
    ctx.beginPath();
    for (const s of list) { const p = P(s[0][0], s[0][1], s[0][2]), q = P(s[1][0], s[1][1], s[1][2]); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }
    ctx.stroke();
  }
  function poly(ctx, pts, fill, stroke, lw) {
    ctx.beginPath();
    pts.forEach((p, i) => { const s = P(p[0], p[1], p[2]); if (i) ctx.lineTo(s[0], s[1]); else ctx.moveTo(s[0], s[1]); });
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 0.6; ctx.stroke(); }
  }
  const lerp3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

  /* ============================== фактуры ============================== */
  function wallTex(ctx, x, y, z, w, d, h, kind) {
    if (!kind) return;
    const x0 = x - w / 2, x1 = x + w / 2, y0 = y - d / 2, y1 = y + d / 2, z1 = z + h;
    ctx.save();
    if (kind === 'stone' || kind === 'brick' || kind === 'marble') {
      const c = kind === 'brick' ? 3.4 : kind === 'marble' ? 7 : 4.6;
      const st = kind === 'brick' ? 0.1 : kind === 'marble' ? 0.32 : 0.16;
      ctx.strokeStyle = kind === 'marble' ? 'rgba(110,100,80,0.16)' : 'rgba(35,25,15,0.24)';
      ctx.lineWidth = 0.5;
      const L = [];
      let row = 0;
      for (let zz = z; zz < z1 - 0.8; zz += c, row++) {
        const zt = Math.min(z1, zz + c);
        if (zz > z) { L.push([[x0, y1, zz], [x1, y1, zz]]); L.push([[x1, y0, zz], [x1, y1, zz]]); }
        const off = row % 2 ? st / 2 : 0;
        for (let s = off || st; s < w - 0.02; s += st) L.push([[x0 + s, y1, zz], [x0 + s, y1, zt]]);
        for (let s = off || st; s < d - 0.02; s += st) L.push([[x1, y0 + s, zz], [x1, y0 + s, zt]]);
      }
      seg(ctx, L);
      // светлые камни
      const r = T.rnd(T.hash(x + ':' + y + ':' + z + kind));
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      for (let i = 0; i < Math.round((w + d) * h / 6); i++) {
        const onY = r() < w / (w + d);
        const zz = z + r() * (h - c);
        const p = onY ? P(x0 + r() * w, y1, zz) : P(x1, y0 + r() * d, zz);
        ctx.fillRect(p[0] - 2, p[1] - c * 0.8, 4, c * 0.7);
      }
    } else if (kind === 'plank') {
      ctx.strokeStyle = 'rgba(40,25,10,0.3)'; ctx.lineWidth = 0.5;
      const L = [];
      for (let s = 0.07; s < w; s += 0.07) L.push([[x0 + s, y1, z], [x0 + s, y1, z1]]);
      for (let s = 0.07; s < d; s += 0.07) L.push([[x1, y0 + s, z], [x1, y0 + s, z1]]);
      seg(ctx, L);
    } else if (kind === 'timber') {
      ctx.strokeStyle = '#5b3b22'; ctx.lineWidth = 1.7; ctx.lineCap = 'square';
      const L = [];
      [z + 0.6, z + h * 0.52, z1 - 0.7].forEach((zz) => { L.push([[x0, y1, zz], [x1, y1, zz]]); L.push([[x1, y0, zz], [x1, y1, zz]]); });
      const nx = Math.max(2, Math.round(w / 0.32)), ny = Math.max(2, Math.round(d / 0.32));
      for (let i = 0; i <= nx; i++) { const xx = x0 + w * i / nx; L.push([[xx, y1, z], [xx, y1, z1]]); }
      for (let i = 1; i <= ny; i++) { const yy = y0 + d * i / ny; L.push([[x1, yy, z], [x1, yy, z1]]); }
      seg(ctx, L);
      ctx.lineWidth = 1.2;
      const D = [];
      for (let i = 0; i < nx; i++) { const a = x0 + w * i / nx, b = x0 + w * (i + 1) / nx; D.push(i % 2 ? [[b, y1, z + h * 0.52], [a, y1, z1 - 0.7]] : [[a, y1, z + h * 0.52], [b, y1, z1 - 0.7]]); }
      for (let i = 0; i < ny; i++) { const a = y0 + d * i / ny, b = y0 + d * (i + 1) / ny; D.push(i % 2 ? [[x1, b, z + h * 0.52], [x1, a, z1 - 0.7]] : [[x1, a, z + h * 0.52], [x1, b, z1 - 0.7]]); }
      seg(ctx, D);
    }
    ctx.restore();
  }
  function roofRows(ctx, slopes, kind, col) {
    ctx.save();
    for (const s of slopes) {
      if (!vis(s.pts)) continue;
      const r0 = s.pts[0], r1 = s.pts[1], e1 = s.pts[2], e0 = s.pts[3];
      const len = Math.hypot(r1[0] - r0[0], r1[1] - r0[1]) || 0.5;
      if (kind === 'thatch') {
        const rr = T.rnd(T.hash(r0.join(',') + kind));
        ctx.lineWidth = 0.8;
        for (let i = 0; i < 70 * len; i++) {
          const a = rr(), k = rr();
          const p = lerp3(lerp3(r0, e0, k), lerp3(r1, e1, k), a);
          const q = lerp3(lerp3(r0, e0, Math.min(1, k + 0.12)), lerp3(r1, e1, Math.min(1, k + 0.12)), a);
          ctx.strokeStyle = rr() < 0.5 ? 'rgba(80,55,20,0.35)' : 'rgba(255,230,160,0.25)';
          seg(ctx, [[p, q]]);
        }
        ctx.strokeStyle = 'rgba(70,45,15,0.5)'; ctx.lineWidth = 1;
        seg(ctx, [[lerp3(r0, e0, 0.98), lerp3(r1, e1, 0.98)]]);
      } else {
        const rows = kind === 'shingle' ? 7 : 6;
        ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 0.7;
        const L = [], V = [];
        for (let i = 1; i <= rows; i++) {
          const k = i / rows;
          L.push([lerp3(r0, e0, k), lerp3(r1, e1, k)]);
          const k0 = (i - 1) / rows;
          const n = Math.max(3, Math.round(len / (kind === 'shingle' ? 0.12 : 0.1)));
          for (let j = (i % 2 ? 0.5 : 1); j < n; j++) {
            const a = j / n;
            V.push([lerp3(lerp3(r0, e0, k0), lerp3(r1, e1, k0), a), lerp3(lerp3(r0, e0, k), lerp3(r1, e1, k), a)]);
          }
        }
        seg(ctx, L);
        ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 0.5;
        seg(ctx, V);
        // блик
        ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 0.6;
        seg(ctx, [[lerp3(r0, e0, 0.04), lerp3(r1, e1, 0.04)]]);
      }
    }
    ctx.restore();
  }

  /* ============================== окна, двери, вывески ============================== */
  function windowAt(ctx, fc, x, y, z, w, d, cx, zb, hh, o) {
    o = o || {};
    const ww = o.ww || 0.065;
    const x1 = x + w / 2, y1 = y + d / 2;
    const pt = fc === 'y' ? (a, zz) => [cx + a, y1 + 0.003, zz] : (a, zz) => [x1 + 0.003, cx + a, zz];
    const glass = fc === 'y' ? '#2b3140' : '#22262f';
    const frame = o.frame || '#e3d8bf';
    const fw = ww + 0.022;
    poly(ctx, [pt(-fw, zb - 1.2), pt(fw, zb - 1.2), pt(fw, zb + hh + 1.2), pt(-fw, zb + hh + 1.2)], frame);
    if (o.arch) {
      const arc = [];
      for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; arc.push(pt(Math.cos(a) * fw, zb + hh + Math.sin(a) * fw * 40)); }
      poly(ctx, arc, frame);
      const arc2 = [];
      for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; arc2.push(pt(Math.cos(a) * ww, zb + hh + Math.sin(a) * ww * 40)); }
      poly(ctx, arc2, glass);
    }
    poly(ctx, [pt(-ww, zb), pt(ww, zb), pt(ww, zb + hh), pt(-ww, zb + hh)], glass);
    // тёплый свет в окне
    if (o.lit) { const c = P.apply(null, pt(0, zb + hh * 0.5)); const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], 5); g.addColorStop(0, 'rgba(255,200,100,0.55)'); g.addColorStop(1, 'rgba(255,200,100,0)'); ctx.fillStyle = g; ctx.fillRect(c[0] - 5, c[1] - 5, 10, 10); }
    ctx.strokeStyle = frame; ctx.lineWidth = 0.7;
    seg(ctx, [[pt(0, zb), pt(0, zb + hh)], [pt(-ww, zb + hh * 0.5), pt(ww, zb + hh * 0.5)]]);
    ctx.strokeStyle = 'rgba(160,200,255,0.35)'; ctx.lineWidth = 0.6;
    seg(ctx, [[pt(-ww * 0.7, zb + hh * 0.2), pt(-ww * 0.2, zb + hh * 0.8)]]);
    if (o.shutter) {
      poly(ctx, [pt(-fw - ww * 0.9, zb - 0.5), pt(-fw, zb - 0.5), pt(-fw, zb + hh + 0.5), pt(-fw - ww * 0.9, zb + hh + 0.5)], o.shutter, 'rgba(0,0,0,0.3)', 0.5);
      poly(ctx, [pt(fw, zb - 0.5), pt(fw + ww * 0.9, zb - 0.5), pt(fw + ww * 0.9, zb + hh + 0.5), pt(fw, zb + hh + 0.5)], o.shutter, 'rgba(0,0,0,0.3)', 0.5);
    }
    if (o.flowers) {
      poly(ctx, [pt(-fw, zb - 2.6), pt(fw, zb - 2.6), pt(fw, zb - 1.2), pt(-fw, zb - 1.2)], '#6b4423');
      const r = T.rnd(T.hash(cx + ':' + zb));
      for (let i = 0; i < 5; i++) { const p = P.apply(null, pt(-fw + r() * fw * 2, zb - 1)); ctx.fillStyle = ['#e74c3c', '#f1c40f', '#ecf0f1', '#e84393'][i % 4]; ctx.beginPath(); ctx.arc(p[0], p[1] - 1, 1.1, 0, 7); ctx.fill(); }
    }
  }
  function windows(ctx, x, y, z, w, d, h, o) {
    // o: {n, nx (на грани +x), rows, zb, hh, shutter, arch, lit, flowers, frame, ww}
    const rows = o.rows || 1;
    const hh = o.hh || Math.min(9, h * 0.3);
    for (let r = 0; r < rows; r++) {
      const zb = z + (o.zb != null ? o.zb : h * 0.35) + r * (h / (rows + 0.6));
      const n = o.n == null ? 2 : o.n, nx = o.nx == null ? n : o.nx;
      for (let i = 0; i < n; i++) {
        const t = (i + 1) / (n + 1);
        if (o.skip && o.skip(r, i)) continue;
        windowAt(ctx, 'y', x, y, z, w, d, x - w / 2 + w * t, zb, hh, o);
      }
      for (let i = 0; i < nx; i++) windowAt(ctx, 'x', x, y, z, w, d, y - d / 2 + d * (i + 1) / (nx + 1), zb, hh, o);
    }
  }
  function doorAt(ctx, fc, x, y, z, w, d, o) {
    o = o || {};
    const pos = o.pos == null ? 0.5 : o.pos;
    const ww = o.ww || 0.1, hh = o.hh || 12;
    const x1 = x + w / 2, y1 = y + d / 2;
    const c = fc === 'y' ? x - w / 2 + w * pos : y - d / 2 + d * pos;
    const pt = fc === 'y' ? (a, zz) => [c + a, y1 + 0.004, zz] : (a, zz) => [x1 + 0.004, c + a, zz];
    const fr = o.frame || '#cbbf9f';
    const fw = ww + 0.025;
    const arc = (r, base) => { const out = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; out.push(pt(Math.cos(a) * r, base + Math.sin(a) * r * (o.flat ? 8 : 40))); } return out; };
    poly(ctx, [pt(fw, z), pt(fw, z + hh)].concat(arc(fw, z + hh)).concat([pt(-fw, z + hh), pt(-fw, z)]), fr);
    const col = o.col || '#6b4423';
    poly(ctx, [pt(ww, z), pt(ww, z + hh)].concat(arc(ww, z + hh)).concat([pt(-ww, z + hh), pt(-ww, z)]), col);
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 0.5;
    const L = [];
    for (let a = -ww + 0.04; a < ww; a += 0.04) L.push([pt(a, z), pt(a, z + hh + Math.sqrt(Math.max(0, ww * ww - a * a)) * (o.flat ? 8 : 40))]);
    seg(ctx, L);
    if (o.double) { ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 0.8; seg(ctx, [[pt(0, z), pt(0, z + hh + ww * (o.flat ? 8 : 40))]]); }
    if (o.braces) { ctx.strokeStyle = 'rgba(255,240,200,0.6)'; ctx.lineWidth = 1; seg(ctx, [[pt(-ww, z), pt(0, z + hh)], [pt(0, z), pt(-ww, z + hh)], [pt(0, z), pt(ww, z + hh)], [pt(ww, z), pt(0, z + hh)]]); }
    const hp = P.apply(null, pt(ww * 0.55, z + hh * 0.5));
    ctx.fillStyle = '#d4a017'; ctx.beginPath(); ctx.arc(hp[0], hp[1], 0.9, 0, 7); ctx.fill();
    if (o.step !== false) {
      const s0 = fc === 'y' ? [[c - fw - 0.03, y1, z], [c + fw + 0.03, y1, z], [c + fw + 0.03, y1 + 0.1, z], [c - fw - 0.03, y1 + 0.1, z]] : [[x1, c - fw - 0.03, z], [x1 + 0.1, c - fw - 0.03, z], [x1 + 0.1, c + fw + 0.03, z], [x1, c + fw + 0.03, z]];
      poly(ctx, s0, '#a39a88');
    }
  }
  // эмблемы для вывесок
  function emblem(ctx, kind, cx, cy, s, col) {
    ctx.save(); ctx.translate(cx, cy); ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const lw = s * 0.12;
    switch (kind) {
      case 'swords':
        ctx.lineWidth = lw;
        [-1, 1].forEach((k) => { ctx.save(); ctx.rotate(k * 0.75); ctx.beginPath(); ctx.moveTo(0, -s * 0.45); ctx.lineTo(0, s * 0.3); ctx.stroke(); ctx.fillRect(-s * 0.18, s * 0.18, s * 0.36, lw); ctx.restore(); });
        break;
      case 'target':
        [[0.42, col], [0.3, '#fff'], [0.18, col], [0.07, '#fff']].forEach((r) => { ctx.fillStyle = r[1]; ctx.beginPath(); ctx.arc(0, 0, s * r[0], 0, 7); ctx.fill(); });
        ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = lw * 0.6; ctx.beginPath(); ctx.moveTo(s * 0.5, -s * 0.4); ctx.lineTo(0, 0); ctx.stroke();
        break;
      case 'mug':
        ctx.fillRect(-s * 0.28, -s * 0.25, s * 0.4, s * 0.55);
        ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(s * 0.16, s * 0.03, s * 0.15, -1.3, 1.3); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-s * 0.08, -s * 0.27, s * 0.24, s * 0.1, 0, 0, 7); ctx.fill();
        break;
      case 'anvil':
        ctx.beginPath(); ctx.moveTo(-s * 0.42, -s * 0.12); ctx.lineTo(s * 0.4, -s * 0.12); ctx.lineTo(s * 0.25, s * 0.02); ctx.lineTo(s * 0.1, s * 0.05); ctx.lineTo(s * 0.18, s * 0.3); ctx.lineTo(-s * 0.22, s * 0.3); ctx.lineTo(-s * 0.12, s * 0.05); ctx.lineTo(-s * 0.3, 0); ctx.closePath(); ctx.fill();
        ctx.lineWidth = lw * 0.8; ctx.beginPath(); ctx.moveTo(s * 0.05, -s * 0.45); ctx.lineTo(s * 0.32, -s * 0.22); ctx.stroke();
        break;
      case 'pick':
        ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(-s * 0.3, s * 0.38); ctx.lineTo(s * 0.18, -s * 0.2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-s * 0.15, -s * 0.38); ctx.quadraticCurveTo(s * 0.2, -s * 0.38, s * 0.42, -s * 0.05); ctx.stroke();
        break;
      case 'axe':
        ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(-s * 0.25, s * 0.4); ctx.lineTo(s * 0.15, -s * 0.35); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(s * 0.08, -s * 0.22); ctx.quadraticCurveTo(s * 0.48, -s * 0.3, s * 0.38, s * 0.05); ctx.lineTo(s * 0.0, -s * 0.05); ctx.closePath(); ctx.fill();
        break;
      case 'coin':
        ctx.beginPath(); ctx.arc(0, 0, s * 0.38, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff3c0'; ctx.font = 'bold ' + Math.round(s * 0.5) + 'px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', 0, 1);
        break;
      case 'crate':
        ctx.lineWidth = lw * 0.8; ctx.strokeRect(-s * 0.32, -s * 0.3, s * 0.64, s * 0.6);
        ctx.beginPath(); ctx.moveTo(-s * 0.32, -s * 0.3); ctx.lineTo(s * 0.32, s * 0.3); ctx.moveTo(s * 0.32, -s * 0.3); ctx.lineTo(-s * 0.32, s * 0.3); ctx.stroke();
        break;
      case 'scales':
        ctx.lineWidth = lw * 0.7; ctx.beginPath(); ctx.moveTo(0, -s * 0.38); ctx.lineTo(0, s * 0.35); ctx.moveTo(-s * 0.35, -s * 0.25); ctx.lineTo(s * 0.35, -s * 0.25); ctx.moveTo(-s * 0.2, s * 0.35); ctx.lineTo(s * 0.2, s * 0.35); ctx.stroke();
        [-1, 1].forEach((k) => { ctx.beginPath(); ctx.moveTo(k * s * 0.35, -s * 0.25); ctx.lineTo(k * s * 0.48, s * 0.05); ctx.lineTo(k * s * 0.22, s * 0.05); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(k * s * 0.35, s * 0.06, s * 0.14, s * 0.05, 0, 0, Math.PI); ctx.fill(); });
        break;
      case 'wheat':
        ctx.lineWidth = lw * 0.6; ctx.beginPath(); ctx.moveTo(0, s * 0.42); ctx.lineTo(0, -s * 0.4); ctx.stroke();
        for (let i = 0; i < 4; i++) { const yy = -s * 0.3 + i * s * 0.13; ctx.beginPath(); ctx.ellipse(-s * 0.08, yy, s * 0.06, s * 0.1, -0.5, 0, 7); ctx.ellipse(s * 0.08, yy, s * 0.06, s * 0.1, 0.5, 0, 7); ctx.fill(); }
        break;
      case 'bag':
        ctx.beginPath(); ctx.moveTo(-s * 0.1, -s * 0.28); ctx.quadraticCurveTo(-s * 0.4, s * 0.0, -s * 0.3, s * 0.32); ctx.lineTo(s * 0.3, s * 0.32); ctx.quadraticCurveTo(s * 0.4, 0, s * 0.1, -s * 0.28); ctx.closePath(); ctx.fill();
        ctx.fillRect(-s * 0.14, -s * 0.38, s * 0.28, s * 0.1);
        ctx.fillStyle = '#fff3c0'; ctx.font = 'bold ' + Math.round(s * 0.36) + 'px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', 0, s * 0.08);
        break;
      case 'envelope':
        ctx.lineWidth = lw * 0.7; ctx.strokeRect(-s * 0.38, -s * 0.24, s * 0.76, s * 0.5);
        ctx.beginPath(); ctx.moveTo(-s * 0.38, -s * 0.24); ctx.lineTo(0, s * 0.06); ctx.lineTo(s * 0.38, -s * 0.24); ctx.stroke();
        break;
      case 'herb':
        ctx.beginPath(); ctx.ellipse(-s * 0.12, -s * 0.05, s * 0.14, s * 0.3, -0.5, 0, 7); ctx.ellipse(s * 0.12, -s * 0.05, s * 0.14, s * 0.3, 0.5, 0, 7); ctx.fill();
        ctx.lineWidth = lw * 0.6; ctx.beginPath(); ctx.moveTo(0, s * 0.4); ctx.lineTo(0, -s * 0.1); ctx.stroke();
        break;
      default:
        T.sym(ctx, kind, 0, 0, s, col);
    }
    ctx.restore();
  }
  // вывеска на кронштейне у грани +y (fc='y') или +x
  function sign(fc, x, y, z, kind, o) {
    o = o || {};
    return custom(fc === 'y' ? x : x + 0.05, fc === 'y' ? y + 0.05 : y, z, function (ctx) {
      const out = fc === 'y' ? [x, y + 0.22, z] : [x + 0.22, y, z];
      const a = P(x, y, z), b = P(out[0], out[1], out[2]);
      ctx.strokeStyle = '#2d2014'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(a[0], a[1] + 4); ctx.lineTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); ctx.stroke();
      const sw = o.w || 15, sh = o.h || 13;
      const bx = b[0] - sw / 2, by = b[1] + 3;
      ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(b[0] - sw * 0.3, b[1]); ctx.lineTo(b[0] - sw * 0.3, by); ctx.moveTo(b[0] + sw * 0.3, b[1]); ctx.lineTo(b[0] + sw * 0.3, by); ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; T.roundRect(ctx, bx + 1, by + 1.5, sw, sh, 2); ctx.fill();
      ctx.fillStyle = o.board || '#7a4f2a'; T.roundRect(ctx, bx, by, sw, sh, 2); ctx.fill();
      ctx.fillStyle = o.panel || '#f1dfb1'; T.roundRect(ctx, bx + 1.3, by + 1.3, sw - 2.6, sh - 2.6, 1.5); ctx.fill();
      emblem(ctx, kind, b[0], by + sh / 2, Math.min(sw, sh) * 0.8, o.col || '#5a2d10');
    });
  }
  // полотнище флага на стене
  function banner(fc, x, y, z, w, h, color, mark) {
    return custom(fc === 'y' ? x : x + 0.01, fc === 'y' ? y + 0.01 : y, z, function (ctx) {
      const pt = fc === 'y' ? (a, zz) => [x + a, y + 0.005, zz] : (a, zz) => [x + 0.005, y + a, zz];
      ctx.strokeStyle = '#3a2716'; ctx.lineWidth = 1.2;
      seg(ctx, [[pt(-w / 2 - 0.02, z), pt(w / 2 + 0.02, z)]]);
      poly(ctx, [pt(-w / 2, z), pt(w / 2, z), pt(w / 2, z - h), pt(0, z - h + 4), pt(-w / 2, z - h)], color, 'rgba(0,0,0,0.35)', 0.5);
      ctx.strokeStyle = '#e0b53a'; ctx.lineWidth = 0.7;
      seg(ctx, [[pt(-w / 2 + 0.015, z - 1), pt(-w / 2 + 0.015, z - h + 1)], [pt(w / 2 - 0.015, z - 1), pt(w / 2 - 0.015, z - h + 1)]]);
      const c = P.apply(null, pt(0, z - h * 0.45));
      emblem(ctx, mark || 'star', c[0], c[1], Math.min(9, h * 0.4), '#f3d27a');
    });
  }

  /* ============================== примитивы с фактурой ============================== */
  function tbox(x, y, z, w, d, h, color, o) {
    o = o || {};
    const base = box(x, y, z, w, d, h, color, { top: o.top, battlements: o.battle });
    // широкий низкий цоколь рисуется раньше всего, что на нём стоит
    const plinth = o.plinth != null ? o.plinth : (z <= 5 && h <= 6 && w * d >= 1.0);
    return {
      d: plinth ? -60 + z * 0.1 : x + y, z: z, draw: function (ctx) {
        base.draw(ctx);
        wallTex(ctx, x, y, z, w, d, h, o.tex);
        if (o.trim) { ctx.strokeStyle = o.trim; ctx.lineWidth = 1.4; seg(ctx, [[[x - w / 2, y + d / 2, z + h - 0.5], [x + w / 2, y + d / 2, z + h - 0.5]], [[x + w / 2, y - d / 2, z + h - 0.5], [x + w / 2, y + d / 2, z + h - 0.5]], [[x - w / 2, y + d / 2, z + 1], [x + w / 2, y + d / 2, z + 1]], [[x + w / 2, y - d / 2, z + 1], [x + w / 2, y + d / 2, z + 1]]]); }
        if (o.win) windows(ctx, x, y, z, w, d, h, o.win);
        if (o.door) doorAt(ctx, o.door.fc || 'y', x, y, z, w, d, o.door);
        if (o.door2) doorAt(ctx, o.door2.fc || 'x', x, y, z, w, d, o.door2);
      }
    };
  }
  function tgable(x, y, z, w, d, h, color, axis, o) {
    o = o || {};
    const g = gable(x, y, z, w, d, h, color, axis, { ridge: o.ridge, overhang: o.ov, gableColor: o.gableColor });
    const ov = o.ov || 0.06;
    return {
      d: x + y, z: z, draw: function (ctx) {
        g.draw(ctx);
        const x0 = x - w / 2, x1 = x + w / 2, y0 = y - d / 2, y1 = y + d / 2, zt = z + h;
        let slopes;
        if (axis === 'x') {
          const a0 = x0 - ov, a1 = x1 + ov, b0 = y0 - ov, b1 = y1 + ov;
          slopes = [{ pts: [[a0, y, zt], [a1, y, zt], [a1, b1, z], [a0, b1, z]] }, { pts: [[a1, y, zt], [a0, y, zt], [a0, b0, z], [a1, b0, z]] }];
        } else {
          const a0 = y0 - ov, a1 = y1 + ov, b0 = x0 - ov, b1 = x1 + ov;
          slopes = [{ pts: [[x, a1, zt], [x, a0, zt], [b1, a0, z], [b1, a1, z]] }, { pts: [[x, a0, zt], [x, a1, zt], [b0, a1, z], [b0, a0, z]] }];
        }
        roofRows(ctx, slopes, o.tex || 'tile', color);
        // фронтон: балки/окошко
        if (o.gableWin) {
          const pt = axis === 'x' ? (a, zz) => [x1 + 0.004, y + a, zz] : (a, zz) => [x + a, y1 + 0.004, zz];
          poly(ctx, [pt(-0.05, z + h * 0.25), pt(0.05, z + h * 0.25), pt(0.05, z + h * 0.55), pt(-0.05, z + h * 0.55)], '#2b3140', '#e3d8bf', 0.8);
        }
      }
    };
  }
  function tpyramid(x, y, z, w, d, h, color, o) {
    o = o || {};
    const p = pyramid(x, y, z, w, d, h, color, { tip: o.tip });
    return {
      d: x + y, z: z, draw: function (ctx) {
        p.draw(ctx);
        const x0 = x - w / 2, x1 = x + w / 2, y0 = y - d / 2, y1 = y + d / 2, zt = z + h, ap = [x, y, zt];
        const faces = [[[x1, y0, z], [x1, y1, z]], [[x1, y1, z], [x0, y1, z]], [[x0, y1, z], [x0, y0, z]], [[x0, y0, z], [x1, y0, z]]];
        ctx.save();
        for (const f of faces) {
          if (!vis([f[0], f[1], ap])) continue;
          ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 0.6;
          const L = [];
          for (let k = 0.18; k < 0.95; k += 0.16) L.push([lerp3(f[0], ap, k), lerp3(f[1], ap, k)]);
          seg(ctx, L);
        }
        ctx.restore();
      }
    };
  }
  // круглая башня с кладкой
  function ttower(x, y, z, r, h, color, o) {
    o = o || {};
    const c = cyl(x, y, z, r, h, color, { battlements: o.battle, sides: 12 });
    return {
      d: x + y, z: z, draw: function (ctx) {
        c.draw(ctx);
        ctx.save(); ctx.strokeStyle = 'rgba(30,20,10,0.22)'; ctx.lineWidth = 0.5;
        const L = [];
        for (let zz = z + 4.6; zz < z + h - 1; zz += 4.6) {
          for (let i = -3; i <= 3; i++) { const a0 = Math.PI / 4 + i * 0.22, a1 = a0 + 0.22; L.push([[x + Math.cos(a0) * r, y + Math.sin(a0) * r, zz], [x + Math.cos(a1) * r, y + Math.sin(a1) * r, zz]]); }
        }
        seg(ctx, L);
        ctx.restore();
        if (o.win) {
          for (let zz = z + h * 0.35; zz < z + h - 8; zz += 16) {
            const p = P(x + r * 0.72, y + r * 0.72, zz);
            ctx.fillStyle = '#e3d8bf'; ctx.fillRect(p[0] - 2.2, p[1] - 6.5, 4.4, 8);
            ctx.fillStyle = '#2b3140'; ctx.fillRect(p[0] - 1.4, p[1] - 5.6, 2.8, 6.4);
          }
        }
      }
    };
  }

  /* ============================== реквизит ============================== */
  function barrel(x, y, z) {
    return custom(x, y, z || 0, function (ctx) {
      cyl(x, y, z || 0, 0.075, 8, '#8a5a2e', { sides: 8 }).draw(ctx);
      const a = P(x, y, (z || 0) + 8);
      ctx.fillStyle = '#6d4424'; ctx.beginPath(); ctx.ellipse(a[0], a[1], 3.4, 1.7, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 0.8;
      [2, 6].forEach((zz) => { const p = P(x, y, (z || 0) + zz); ctx.beginPath(); ctx.ellipse(p[0], p[1], 3.5, 1.6, 0, 0, Math.PI); ctx.stroke(); });
    });
  }
  function crate(x, y, z, s, col) {
    s = s || 0.16;
    return custom(x, y, z || 0, function (ctx) {
      box(x, y, z || 0, s, s, s * 32, col || '#b98a4e').draw(ctx);
      ctx.strokeStyle = 'rgba(60,35,10,0.6)'; ctx.lineWidth = 0.6;
      const z0 = z || 0, z1 = z0 + s * 32, x1 = x + s / 2, y1 = y + s / 2, x0 = x - s / 2, y0 = y - s / 2;
      seg(ctx, [[[x0, y1, z0], [x1, y1, z1]], [[x1, y1, z0], [x0, y1, z1]], [[x1, y0, z0], [x1, y1, z1]], [[x1, y1, z0], [x1, y0, z1]]]);
    });
  }
  function sack(x, y, z, col) {
    return custom(x, y, z || 0, function (ctx) {
      const p = P(x, y, z || 0);
      ctx.fillStyle = shade(col || '#d8c08a', -0.2); ctx.beginPath(); ctx.ellipse(p[0] + 0.5, p[1] - 3, 4, 3.5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = col || '#d8c08a'; ctx.beginPath(); ctx.ellipse(p[0] - 0.4, p[1] - 3.6, 3.5, 3.2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = shade(col || '#d8c08a', -0.35); ctx.fillRect(p[0] - 1.2, p[1] - 7.5, 2.4, 1.5);
    });
  }
  function hay(x, y) {
    return custom(x, y, 0, function (ctx) {
      const p = P(x, y, 0);
      ctx.fillStyle = '#b8932f'; ctx.beginPath(); ctx.ellipse(p[0], p[1] - 4, 7, 5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#e6c25a'; ctx.beginPath(); ctx.ellipse(p[0] - 1, p[1] - 5, 6.2, 4.4, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(120,80,20,0.6)'; ctx.lineWidth = 0.6;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(p[0] - 5, p[1] - 5 + i * 1.5); ctx.lineTo(p[0] + 4, p[1] - 5 + i * 1.5); ctx.stroke(); }
    });
  }
  function haystack(x, y, s) {
    s = s || 1;
    return custom(x, y, 0, function (ctx) {
      const p = P(x, y, 0);
      ctx.fillStyle = '#c99a32'; ctx.beginPath(); ctx.moveTo(p[0] - 8 * s, p[1]); ctx.quadraticCurveTo(p[0] - 7 * s, p[1] - 16 * s, p[0], p[1] - 17 * s); ctx.quadraticCurveTo(p[0] + 7 * s, p[1] - 16 * s, p[0] + 8 * s, p[1]); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,230,140,0.45)'; ctx.beginPath(); ctx.moveTo(p[0] - 6 * s, p[1] - 2); ctx.quadraticCurveTo(p[0] - 5 * s, p[1] - 14 * s, p[0], p[1] - 16 * s); ctx.lineTo(p[0] - 2 * s, p[1] - 2); ctx.closePath(); ctx.fill();
    });
  }
  function fence(pts, col) {
    const mx = (pts[0][0] + pts[pts.length - 1][0]) / 2, my = (pts[0][1] + pts[pts.length - 1][1]) / 2;
    return custom(mx, my, 0, function (ctx) {
      ctx.strokeStyle = col || '#7a5a3a'; ctx.lineWidth = 1.3;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.18));
        const L = [];
        for (let k = 0; k <= n; k++) { const q = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]; L.push([[q[0], q[1], 0], [q[0], q[1], 6]]); }
        L.push([[a[0], a[1], 4.5], [b[0], b[1], 4.5]], [[a[0], a[1], 2], [b[0], b[1], 2]]);
        seg(ctx, L);
      }
    });
  }
  function dummy(x, y) {
    return custom(x, y, 0, function (ctx) {
      ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 1.6;
      seg(ctx, [[[x, y, 0], [x, y, 15]], [[x - 0.08, y + 0.08, 11], [x + 0.08, y - 0.08, 11]]]);
      const h = P(x, y, 17);
      ctx.fillStyle = '#d9c27a'; ctx.beginPath(); ctx.arc(h[0], h[1], 2.6, 0, 7); ctx.fill();
      const b = P(x, y, 9);
      ctx.fillStyle = '#c7a65a'; ctx.beginPath(); ctx.ellipse(b[0], b[1], 2.6, 4, 0, 0, 7); ctx.fill();
    });
  }
  function rack(x, y, axis) {
    return custom(x, y, 0, function (ctx) {
      const dx = axis === 'x' ? 0.18 : 0, dy = axis === 'x' ? 0 : 0.18;
      ctx.strokeStyle = '#5d4027'; ctx.lineWidth = 1.3;
      seg(ctx, [[[x - dx, y - dy, 0], [x - dx, y - dy, 10]], [[x + dx, y + dy, 0], [x + dx, y + dy, 10]], [[x - dx, y - dy, 8], [x + dx, y + dy, 8]]]);
      ctx.strokeStyle = '#8d8d8d'; ctx.lineWidth = 0.8;
      for (let k = -2; k <= 2; k++) { const px = x + dx * k / 2.5, py = y + dy * k / 2.5; seg(ctx, [[[px, py, 0], [px, py, 16]]]); const tp = P(px, py, 16); ctx.fillStyle = '#cfd4d8'; ctx.beginPath(); ctx.moveTo(tp[0], tp[1] - 3); ctx.lineTo(tp[0] + 1.2, tp[1]); ctx.lineTo(tp[0] - 1.2, tp[1]); ctx.fill(); }
    });
  }
  function shieldOnWall(fc, x, y, z, col) {
    return custom(x, y + 0.01, z, function (ctx) {
      const p = fc === 'y' ? P(x, y + 0.004, z) : P(x + 0.004, y, z);
      ctx.fillStyle = '#5a3b22'; ctx.beginPath(); ctx.arc(p[0], p[1], 4.2, 0, 7); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p[0], p[1], 3.4, 0, 7); ctx.fill();
      ctx.fillStyle = '#d6d6d6'; ctx.beginPath(); ctx.arc(p[0], p[1], 1.1, 0, 7); ctx.fill();
    });
  }
  function anvil(x, y) {
    return custom(x, y, 0, function (ctx) {
      box(x, y, 0, 0.12, 0.12, 4, '#5b4a3a').draw(ctx);
      const p = P(x, y, 7);
      ctx.fillStyle = '#3d3d42'; ctx.beginPath(); ctx.moveTo(p[0] - 7, p[1] - 2); ctx.lineTo(p[0] + 6, p[1] - 2); ctx.lineTo(p[0] + 4, p[1] + 1); ctx.lineTo(p[0] + 2, p[1] + 1); ctx.lineTo(p[0] + 3, p[1] + 4); ctx.lineTo(p[0] - 3, p[1] + 4); ctx.lineTo(p[0] - 2, p[1] + 1); ctx.lineTo(p[0] - 5, p[1]); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6a6a72'; ctx.fillRect(p[0] - 6, p[1] - 2.5, 11, 1);
    });
  }
  function cartProp(x, y, cargo, axis) {
    return custom(x, y, 0, function (ctx) {
      const w = axis === 'y' ? 0.18 : 0.3, d = axis === 'y' ? 0.3 : 0.18;
      box(x, y, 3, w, d, 4, '#7a5530').draw(ctx);
      if (cargo) cargo(ctx);
      const wl = axis === 'y' ? [[x + w / 2 + 0.01, y - 0.07], [x + w / 2 + 0.01, y + 0.07]] : [[x - 0.07, y + d / 2 + 0.01], [x + 0.07, y + d / 2 + 0.01]];
      wl.forEach((q) => { const p = P(q[0], q[1], 3); ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.ellipse(p[0], p[1], 3.2, 3.5, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(p[0] - 3, p[1]); ctx.lineTo(p[0] + 3, p[1]); ctx.moveTo(p[0], p[1] - 3.3); ctx.lineTo(p[0], p[1] + 3.3); ctx.lineWidth = 0.6; ctx.stroke(); });
    });
  }
  function well(x, y) {
    return custom(x, y, 0, function (ctx) {
      cyl(x, y, 0, 0.14, 7, '#9a948a', { sides: 10, top: '#2a3a4a' }).draw(ctx);
      ctx.strokeStyle = '#5d4027'; ctx.lineWidth = 1.3;
      seg(ctx, [[[x - 0.12, y, 7], [x - 0.12, y, 19]], [[x + 0.12, y, 7], [x + 0.12, y, 19]]]);
      gable(x, y, 18, 0.34, 0.2, 6, '#8a5a2e', 'x').draw(ctx);
    });
  }
  function stall(x, y, col1, col2, goods) {
    return custom(x, y, 0, function (ctx) {
      box(x, y, 0, 0.32, 0.2, 6, '#8a6a4a').draw(ctx);
      (goods || ['#e8c547', '#c0392b', '#2e86c1']).forEach((g, i) => { const p = P(x - 0.1 + i * 0.1, y + 0.02, 6); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1] - 1.5, 1.8, 0, 7); ctx.fill(); });
      ctx.strokeStyle = '#5d4027'; ctx.lineWidth = 1;
      [[-0.16, -0.1], [0.16, -0.1], [-0.16, 0.12], [0.16, 0.12]].forEach((c) => seg(ctx, [[[x + c[0], y + c[1], 0], [x + c[0], y + c[1], 15]]]));
      for (let i = 0; i < 4; i++) poly(ctx, [[x - 0.18 + i * 0.09, y - 0.12, 16], [x - 0.09 + i * 0.09, y - 0.12, 16], [x - 0.09 + i * 0.09, y + 0.17, 12], [x - 0.18 + i * 0.09, y + 0.17, 12]], i % 2 ? col2 : col1);
    });
  }
  function tent(x, y, s, col, stripe) {
    return custom(x, y, 0, function (ctx) {
      pyramid(x, y, 0, 0.5 * s, 0.5 * s, 20 * s, col).draw(ctx);
      if (stripe) {
        ctx.strokeStyle = stripe; ctx.lineWidth = 1.4;
        const ap = [x, y, 20 * s];
        seg(ctx, [[ap, [x + 0.25 * s, y + 0.25 * s, 0]], [ap, [x + 0.25 * s, y - 0.25 * s, 0]], [ap, [x - 0.25 * s, y + 0.25 * s, 0]]]);
      }
      const d = P(x + 0.1 * s, y + 0.25 * s, 0);
      ctx.fillStyle = 'rgba(30,20,10,0.75)'; ctx.beginPath(); ctx.moveTo(d[0] - 3 * s, d[1]); ctx.lineTo(d[0] + 0.5, d[1] - 9 * s); ctx.lineTo(d[0] + 3 * s, d[1]); ctx.fill();
    });
  }
  function lamp(x, y) {
    return custom(x, y, 0, function (ctx) {
      ctx.strokeStyle = '#2d2d2d'; ctx.lineWidth = 1.2; seg(ctx, [[[x, y, 0], [x, y, 16]]]);
      const p = P(x, y, 17);
      ctx.fillStyle = '#ffcf6a'; ctx.fillRect(p[0] - 1.6, p[1] - 2.5, 3.2, 4);
      ctx.strokeStyle = '#2d2d2d'; ctx.lineWidth = 0.6; ctx.strokeRect(p[0] - 1.6, p[1] - 2.5, 3.2, 4);
    });
  }
  function flowerbed(x, y, w, d) {
    return custom(x, y, 0, function (ctx) {
      poly(ctx, [[x - w / 2, y - d / 2, 0.5], [x + w / 2, y - d / 2, 0.5], [x + w / 2, y + d / 2, 0.5], [x - w / 2, y + d / 2, 0.5]], '#5d3f24');
      const r = T.rnd(T.hash('fb' + x + y));
      for (let i = 0; i < 18 * w * d * 10; i++) {
        const p = P(x - w / 2 + r() * w, y - d / 2 + r() * d, 1);
        ctx.fillStyle = '#3f7d2a'; ctx.fillRect(p[0] - 0.5, p[1] - 3, 1, 3);
        ctx.fillStyle = ['#e74c3c', '#f1c40f', '#ecf0f1', '#9b59b6', '#e84393'][Math.floor(r() * 5)];
        ctx.beginPath(); ctx.arc(p[0], p[1] - 3.2, 1.2, 0, 7); ctx.fill();
      }
    });
  }
  function logpile(x, y, n, axis) {
    return custom(x, y, 0, function (ctx) {
      let k = 0;
      for (let row = 0; row < n; row++) for (let i = 0; i < n - row; i++) {
        const off = (i - (n - row - 1) / 2) * 0.09;
        const lx = axis === 'y' ? x + off : x, ly = axis === 'y' ? y : y + off, lz = row * 5.2 + 2.6;
        const a = axis === 'y' ? [lx, ly - 0.22, lz] : [lx - 0.22, ly, lz], b = axis === 'y' ? [lx, ly + 0.22, lz] : [lx + 0.22, ly, lz];
        const pa = P(a[0], a[1], a[2]), pb = P(b[0], b[1], b[2]);
        ctx.strokeStyle = '#6d4424'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
        ctx.strokeStyle = '#8f5f33'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(pa[0], pa[1] - 1.2); ctx.lineTo(pb[0], pb[1] - 1.2); ctx.stroke();
        ctx.fillStyle = '#e1b77e'; ctx.beginPath(); ctx.ellipse(pb[0], pb[1], 2.6, 2.6, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = '#a77845'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(pb[0], pb[1], 1.3, 0, 7); ctx.stroke();
        k++;
      }
      ctx.lineCap = 'butt';
    });
  }
  function stoneblocks(x, y, n) {
    return custom(x, y, 0, function (ctx) {
      const r = T.rnd(T.hash('sb' + x + y));
      const pos = [[0, 0, 0], [0.13, 0, 0], [0, 0.13, 0], [0.065, 0.065, 5]].slice(0, n || 4);
      pos.forEach((q) => box(x + q[0], y + q[1], q[2], 0.12, 0.12, 5, ['#b8b2a7', '#a8a297', '#c4beb3'][Math.floor(r() * 3)]).draw(ctx));
    });
  }
  function stump(x, y) {
    return custom(x, y, 0, function (ctx) {
      cyl(x, y, 0, 0.07, 4, '#6d4424', { sides: 8, top: '#d9b07a' }).draw(ctx);
    });
  }
  function horse(x, y, col, flip) {
    return custom(x, y, 0, function (ctx) {
      const p = P(x, y, 0);
      ctx.save(); ctx.translate(p[0], p[1]); if (flip) ctx.scale(-1, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(0, 0, 8, 2.5, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = shade(col, -0.3); ctx.lineWidth = 1.4;
      [[-4, 0], [-2.5, 0], [3, 0], [4.5, 0]].forEach((l) => { ctx.beginPath(); ctx.moveTo(l[0], -6); ctx.lineTo(l[0], 0); ctx.stroke(); });
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, -8, 6.5, 3.4, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(4, -9.5); ctx.lineTo(7, -15); ctx.lineTo(9.5, -14); ctx.lineTo(7.5, -8.5); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.ellipse(9.3, -13.6, 2.4, 1.4, 0.4, 0, 7); ctx.fill();
      ctx.fillStyle = shade(col, -0.45); ctx.beginPath(); ctx.moveTo(5, -10); ctx.lineTo(7.4, -15.5); ctx.lineTo(6.2, -15.8); ctx.lineTo(3.8, -10.5); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-6.3, -9); ctx.quadraticCurveTo(-9, -6, -8, -3); ctx.lineTo(-7, -4); ctx.quadraticCurveTo(-7.8, -6.5, -5.8, -8); ctx.fill();
      ctx.restore();
    });
  }
  function statue(x, y, z, col) {
    return custom(x, y, z, function (ctx) {
      const p = P(x, y, z);
      ctx.fillStyle = shade(col, -0.15);
      ctx.beginPath(); ctx.moveTo(p[0] - 4, p[1]); ctx.lineTo(p[0] - 3, p[1] - 14); ctx.lineTo(p[0] + 3, p[1] - 14); ctx.lineTo(p[0] + 4, p[1]); ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(p[0] - 3.5, p[1] - 13); ctx.lineTo(p[0] - 5.5, p[1] - 4); ctx.lineTo(p[0] - 1, p[1] - 4); ctx.fill();
      ctx.fillRect(p[0] - 3, p[1] - 22, 6, 9);
      ctx.beginPath(); ctx.arc(p[0], p[1] - 25, 2.8, 0, 7); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(p[0] + 3, p[1] - 20); ctx.lineTo(p[0] + 6, p[1] - 30); ctx.stroke();
      ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(p[0] + 6, p[1] - 30); ctx.lineTo(p[0] + 7, p[1] - 36); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(p[0] - 2.5, p[1] - 21, 1.5, 7);
    });
  }
  function scaffold(x, y, w, d, h) {
    return custom(x, y, 0, function (ctx) {
      ctx.strokeStyle = '#8b6a3e'; ctx.lineWidth = 1.1;
      const x0 = x - w / 2, x1 = x + w / 2, y0 = y - d / 2, y1 = y + d / 2;
      const L = [[[x1, y0, 0], [x1, y0, h]], [[x1, y1, 0], [x1, y1, h]], [[x0, y1, 0], [x0, y1, h]]];
      for (let z = 8; z <= h; z += 9) L.push([[x1, y0, z], [x1, y1, z]], [[x0, y1, z], [x1, y1, z]]);
      L.push([[x1, y0, 0], [x1, y1, h]], [[x0, y1, 0], [x1, y1, h * 0.7]]);
      seg(ctx, L);
    });
  }
  function trees(list) { const out = []; list.forEach((t) => T.tree(t[0], t[1], 0, t[2] || 0.7, t[3] || '#3b7d3a', t[4] || 'round').forEach((q) => out.push(q))); return out; }
  function ground(x, y, w, d, col) { return { d: -99, z: -1, draw: function (ctx) { poly(ctx, [[x - w / 2, y - d / 2, 0], [x + w / 2, y - d / 2, 0], [x + w / 2, y + d / 2, 0], [x - w / 2, y + d / 2, 0]], col); } }; }
  function fieldRows(x, y, w, d, col, rows, axis) {
    return { d: -98, z: -1, draw: function (ctx) {
      poly(ctx, [[x - w / 2, y - d / 2, 0], [x + w / 2, y - d / 2, 0], [x + w / 2, y + d / 2, 0], [x - w / 2, y + d / 2, 0]], '#6e5030');
      for (let i = 0; i < rows; i++) {
        const k = (i + 0.5) / rows;
        const a = axis === 'y' ? [x - w / 2 + w * k, y - d / 2 + 0.04, 1.4] : [x - w / 2 + 0.04, y - d / 2 + d * k, 1.4];
        const b = axis === 'y' ? [x - w / 2 + w * k, y + d / 2 - 0.04, 1.4] : [x + w / 2 - 0.04, y - d / 2 + d * k, 1.4];
        const pa = P(a[0], a[1], a[2]), pb = P(b[0], b[1], b[2]);
        ctx.strokeStyle = shade(col, -0.25); ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
        ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(pa[0], pa[1] - 1.6); ctx.lineTo(pb[0], pb[1] - 1.6); ctx.stroke();
        ctx.strokeStyle = shade(col, 0.3); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(pa[0], pa[1] - 2.6); ctx.lineTo(pb[0], pb[1] - 2.6); ctx.stroke();
      }
    } };
  }
  function chimney(x, y, z, h, col) { return tbox(x, y, z, 0.13, 0.13, h, col || '#8a8278', { tex: 'brick', top: '#2a2420' }); }

  /* ============================== материалы ============================== */
  function M(t, civ) {
    const base = T.mats(t, civ);
    return Object.assign(base, {
      t: t, civ: civ,
      wtex: t === 0 ? 'timber' : t === 1 ? 'stone' : 'marble',
      plaster: ['#e7dcc2', '#d8cfbd', '#efe9dd'][t],
      stoneW: ['#a59d90', '#b3ab9d', '#ddd6c8'][t],
      roofT: t === 0 ? 'thatch' : 'tile',
      roofC: t === 0 ? '#b08a48' : civ,
      wood: '#8a5a2e',
      shutter: t === 0 ? '#5f7f3a' : t === 1 ? shade(civ, -0.2) : '#2f5f8f',
      gold: '#d4a017'
    });
  }

  /* ============================== здания ============================== */
  const GEO = {};
  GEO.cityhall = function (t, m) {
    if (window.CityHallArt && window.CityHallArt.build) {
      return window.CityHallArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [], fl = [], sm = [];
    const wall = t === 0 ? m.plaster : m.stoneW;
    p.push(tbox(0, 0, 0, 3.0, 3.0, 5, '#9d968a', { tex: 'stone', top: '#c0b9ac' }));
    for (let i = 0; i < 3; i++) p.push(box(0.15, 1.55 + i * 0.1, 0, 1.1, 0.12, 4 - i * 1.3, '#b5ae9f'));
    p.push(tbox(0, -0.15, 5, 2.1, 1.7, 30 + t * 6, wall, { tex: m.wtex, trim: t === 2 ? m.gold : null, win: { n: 4, nx: 3, rows: 2, shutter: t === 0 ? m.shutter : null, arch: t > 0, lit: true, ww: 0.07 }, door: { pos: 0.55, ww: 0.16, hh: 16, col: '#5a3820', double: true } }));
    p.push(tpyramid(0, -0.15, 35 + t * 6, 2.35, 1.95, 22 + t * 4, m.roofC === '#b08a48' ? '#9c6b3c' : m.roofC, { tip: t === 2 ? '#ffd54a' : null }));
    // центральная башня с часами
    p.push(tbox(0.15, -0.35, 30 + t * 6, 0.72, 0.72, 34 + t * 6, wall, { tex: m.wtex, win: { n: 1, nx: 1, zb: 22, hh: 8, arch: true } }));
    p.push(custom(0.15, 0.1, 50, function (ctx) {
      const c = P(0.15, 0.015, 50 + t * 9);
      ctx.fillStyle = '#f5ecd6'; ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(c[0], c[1], 5.5, 6, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(c[0], c[1] - 4); ctx.moveTo(c[0], c[1]); ctx.lineTo(c[0] + 3, c[1] + 1); ctx.stroke();
    }));
    p.push(tpyramid(0.15, -0.35, 64 + t * 12, 0.9, 0.9, 22, m.roofC === '#b08a48' ? '#9c6b3c' : m.roofC, { tip: '#ffd54a' }));
    fl.push([0.15, -0.35, 86 + t * 12]);
    // знамёна у входа
    p.push(banner('y', -0.45, 0.701, 30 + t * 4, 0.2, 18, m.accent, 'crown'));
    p.push(banner('y', 0.95, 0.701, 30 + t * 4, 0.2, 18, m.accent, 'crown'));
    if (t >= 1) {
      [[-1.25, -1.25], [1.25, -1.25], [-1.25, 1.25], [1.25, 1.25]].forEach((c) => {
        p.push(ttower(c[0], c[1], 0, 0.32, 40 + t * 8, m.stoneW, { win: true }));
        p.push(cone(c[0], c[1], 40 + t * 8, 0.42, 22, m.roofC, { tip: t === 2 ? '#ffd54a' : null }));
        if (c[0] > 0 && c[1] > 0) fl.push([c[0], c[1], 62 + t * 8]);
      });
    } else {
      p.push(tbox(1.1, 0.95, 5, 0.6, 0.55, 16, m.plaster, { tex: 'timber', win: { n: 1, nx: 1, shutter: m.shutter } }));
      p.push(tgable(1.1, 0.95, 21, 0.6, 0.55, 10, '#9c6b3c', 'x', { tex: 'thatch' }));
      sm.push([1.0, 0.85, 34]);
    }
    p.push(lamp(-0.6, 1.55), lamp(0.9, 1.55));
    return { prims: p, flags: fl, smoke: sm, sign: null, actors: [{ x: 0.9, y: 1.7, act: 'guard' }, { x: -0.4, y: 1.7, act: 'guard' }] };
  };
  GEO.barracks = function (t, m) {
    if (window.BarracksArt && window.BarracksArt.build) {
      return window.BarracksArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    p.push(ground(0.1, 0.55, 1.7, 0.9, '#c9ad78'));
    p.push(tbox(-0.1, -0.35, 0, 1.6, 0.85, 18 + t * 3, t === 0 ? m.plaster : m.stoneW, { tex: m.wtex, win: { n: 3, nx: 1, shutter: m.shutter, hh: 6 }, door: { pos: 0.72, ww: 0.11, hh: 12 } }));
    p.push(tgable(-0.1, -0.35, 18 + t * 3, 1.6, 0.85, 13, m.roofC, 'x', { tex: m.roofT, ridge: m.trim }));
    return { prims: p, flags: [[-0.8, -0.7, 38 + t * 6]], actors: [{ x: 0.25, y: 0.75, act: 'train', dir: 1 }, { x: 0.62, y: 0.55, act: 'train', dir: -1 }] };
  };
  GEO.archeryrange = function (t, m) {
    if (window.ArcheryRangeArt && window.ArcheryRangeArt.build) {
      return window.ArcheryRangeArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    p.push(ground(0.25, 0.25, 1.4, 1.4, '#a9c77a'));
    p.push(tbox(-0.55, -0.45, 0, 0.8, 0.8, 16 + t * 3, t === 0 ? m.plaster : m.stoneW, { tex: m.wtex, win: { n: 1, nx: 1, shutter: m.shutter }, door: { pos: 0.5 } }));
    p.push(tgable(-0.55, -0.45, 16 + t * 3, 0.8, 0.8, 11, m.roofC, 'y', { tex: m.roofT }));
    p.push(sign('y', -0.3, -0.05, 14, 'target'));
    // навес для стрелков
    p.push(custom(-0.25, 0.45, 0, function (ctx) {
      ctx.strokeStyle = '#5d4027'; ctx.lineWidth = 1.2;
      [[-0.5, 0.25], [-0.5, 0.65], [0, 0.25], [0, 0.65]].forEach((c) => seg(ctx, [[[c[0], c[1], 0], [c[0], c[1], 14]]]));
      poly(ctx, [[-0.55, 0.2, 14], [0.05, 0.2, 14], [0.05, 0.7, 12], [-0.55, 0.7, 12]], m.accent, 'rgba(0,0,0,0.3)');
    }));
    [[0.85, -0.35], [0.85, 0.1], [0.85, 0.55]].forEach((c) => p.push(custom(c[0], c[1], 0, function (ctx) {
      ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 1.2; seg(ctx, [[[c[0] - 0.04, c[1], 0], [c[0], c[1], 13]], [[c[0] + 0.04, c[1], 0], [c[0], c[1], 13]]]);
      const s = P(c[0], c[1], 13);
      [['#f5f0e1', 6.5], ['#c0392b', 5], ['#f5f0e1', 3.4], ['#c0392b', 1.8]].forEach((r) => { ctx.fillStyle = r[0]; ctx.beginPath(); ctx.ellipse(s[0], s[1], r[1] * 0.7, r[1], 0, 0, 7); ctx.fill(); });
    })));
    p.push(rack(-0.75, 0.55, 'y'), hay(0.6, 0.85));
    return { prims: p, flags: [[-0.55, -0.45, 32 + t * 3]], actors: [{ x: -0.35, y: 0.4, act: 'shoot', tx: 0.85, ty: -0.35 }, { x: -0.15, y: 0.6, act: 'shoot', tx: 0.85, ty: 0.55 }] };
  };
  GEO.stable = function (t, m) {
    if (window.StableArt && window.StableArt.build) {
      return window.StableArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    p.push(ground(0.2, 0.55, 1.5, 0.75, '#b9a26c'));
    const wcol = t === 0 ? '#9a6b3e' : '#b88a5a';
    p.push(tbox(0, -0.4, 0, 1.55, 0.8, 16 + t * 3, wcol, { tex: 'plank', win: { n: 0, nx: 1, hh: 5, zb: 9 }, door: { pos: 0.3, ww: 0.17, hh: 13, double: true, braces: true, col: '#6d4424', flat: true }, door2: { fc: 'y', pos: 0.75, ww: 0.17, hh: 13, double: true, braces: true, col: '#6d4424', flat: true } }));
    p.push(tgable(0, -0.4, 16 + t * 3, 1.55, 0.8, 14, t === 0 ? '#7a4f2a' : m.roofC, 'x', { tex: 'shingle', gableWin: true }));
    p.push(sign('y', -0.75, 0.0, 15, 'horse'));
    p.push(fence([[-0.6, 0.2], [-0.6, 0.95], [0.95, 0.95], [0.95, 0.2]]));
    p.push(horse(0.0, 0.55, '#8b5a2b'), horse(0.55, 0.45, '#e8e0d0', true), horse(0.35, 0.8, '#3a2a1e'));
    p.push(hay(-0.35, 0.55), custom(0.75, 0.3, 0, function (ctx) { box(0.75, 0.3, 0, 0.12, 0.3, 3, '#7a5530', { top: '#5c8fbf' }).draw(ctx); }));
    return { prims: p, actors: [{ x: -0.3, y: 0.85, act: 'idle' }] };
  };
  GEO.siegeworkshop = function (t, m) {
    if (window.SiegeWorkshopArt && window.SiegeWorkshopArt.build) {
      return window.SiegeWorkshopArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    p.push(ground(0.1, 0.1, 1.8, 1.8, '#b59c70'));
    p.push(tbox(-0.6, -0.6, 0, 0.7, 0.7, 15 + t * 3, m.stoneW, { tex: 'stone', win: { n: 1, nx: 0 }, door: { pos: 0.5 } }));
    p.push(tgable(-0.6, -0.6, 15 + t * 3, 0.7, 0.7, 9, m.roofC, 'y', { tex: m.roofT }));
    // открытый навес
    p.push(custom(0.2, -0.2, 0, function (ctx) {
      ctx.strokeStyle = '#5d4027'; ctx.lineWidth = 1.5;
      [[-0.2, -0.75], [0.75, -0.75], [-0.2, 0.25], [0.75, 0.25]].forEach((c) => seg(ctx, [[[c[0], c[1], 0], [c[0], c[1], 22]]]));
      tgable(0.27, -0.25, 22, 1.05, 1.05, 10, t === 0 ? '#8a6a3a' : m.roofC, 'x', { tex: 'shingle' }).draw(ctx);
    }));
    // требушет
    p.push(custom(0.65, 0.55, 0, function (ctx) {
      ctx.strokeStyle = '#6d4424'; ctx.lineWidth = 2;
      seg(ctx, [[[0.4, 0.4, 2], [0.95, 0.4, 2]], [[0.4, 0.7, 2], [0.95, 0.7, 2]], [[0.67, 0.4, 2], [0.67, 0.55, 26]], [[0.67, 0.7, 2], [0.67, 0.55, 26]]]);
      ctx.lineWidth = 2.4; seg(ctx, [[[0.4, 0.55, 12], [0.95, 0.55, 40]]]);
      const cw = P(0.4, 0.55, 8); ctx.fillStyle = '#4a4a4a'; ctx.fillRect(cw[0] - 4, cw[1] - 4, 8, 7);
      ctx.strokeStyle = '#333'; ctx.lineWidth = 0.6; seg(ctx, [[[0.95, 0.55, 40], [0.95, 0.55, 30]]]);
      [[0.4, 0.4], [0.95, 0.4], [0.4, 0.7], [0.95, 0.7]].forEach((w) => { const q = P(w[0], w[1] + 0.02, 3); ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(q[0], q[1], 3, 0, 7); ctx.stroke(); });
    }));
    p.push(logpile(-0.45, 0.6, 3, 'y'), sign('y', -0.4, -0.25, 13, 'siege'));
    return { prims: p, smoke: [[-0.75, -0.75, 30]], actors: [{ x: 0.15, y: 0.45, act: 'hammer' }] };
  };
  GEO.academy = function (t, m) {
    if (window.AcademyArt && window.AcademyArt.build) {
      return window.AcademyArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    const wall = t === 0 ? m.plaster : '#e9e2d2';
    p.push(tbox(0, 0, 0, 1.9, 1.9, 4, '#b8b0a0', { tex: 'stone' }));
    for (let i = 0; i < 2; i++) p.push(box(0.15, 1.0 + i * 0.1, 0, 0.8, 0.12, 3 - i * 1.5, '#c9c2b4'));
    p.push(tbox(0, -0.1, 4, 1.4, 1.2, 24 + t * 4, wall, { tex: t === 0 ? 'timber' : 'marble', win: { n: 3, nx: 2, arch: true, hh: 8 }, door: { pos: 0.55, ww: 0.12, hh: 13, col: '#4a3220' } }));
    for (let i = 0; i < 5; i++) p.push(cyl(-0.55 + i * 0.3, 0.67, 4, 0.055, 22 + t * 4, '#f4efe4', { sides: 8 }));
    p.push(box(0, 0.67, 26 + t * 4, 1.45, 0.16, 3, '#ece6da'));
    p.push(cyl(0, -0.1, 28 + t * 4, 0.52, 7, wall, { sides: 12 }));
    p.push(dome(0, -0.1, 35 + t * 4, 0.52, t === 2 ? '#d4a017' : '#4f7cc4'));
    // обсерватория с телескопом
    p.push(ttower(-0.75, -0.75, 4, 0.22, 30 + t * 4, m.stoneW));
    p.push(custom(-0.75, -0.75, 40, function (ctx) {
      dome(-0.75, -0.75, 34 + t * 4, 0.24, '#6d7f99').draw(ctx);
      const a = P(-0.7, -0.7, 40 + t * 4), b = P(-0.5, -0.55, 50 + t * 4);
      ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }));
    p.push(sign('y', 0.55, 0.51, 14, 'book'), flowerbed(-0.6, 0.85, 0.35, 0.18), flowerbed(0.85, 0.85, 0.2, 0.18));
    return { prims: p, flags: [[0, -0.1, 58 + t * 4]], actors: [{ x: 0.75, y: 1.0, act: 'idle', robe: '#3f51b5' }] };
  };
  GEO.hospital = function (t, m) {
    if (window.HospitalArt && window.HospitalArt.build) {
      return window.HospitalArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    p.push(tbox(-0.2, -0.3, 0, 1.4, 1.0, 18 + t * 3, t === 0 ? '#ede3cc' : '#f4efe4', { tex: t === 0 ? 'timber' : 'marble', win: { n: 3, nx: 2, shutter: '#4f8a5a', hh: 7 }, door: { pos: 0.7, ww: 0.11 } }));
    p.push(tgable(-0.2, -0.3, 18 + t * 3, 1.4, 1.0, 12, '#5f8f4e', 'x', { tex: 'tile', ridge: '#e8e0c8' }));
    p.push(custom(-0.65, 0.21, 12, function (ctx) {
      const c = P(-0.7, 0.205, 14); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(c[0], c[1], 5.5, 0, 7); ctx.fill();
      emblem(ctx, 'herb', c[0], c[1], 8, '#2e8b57');
    }));
    p.push(tent(0.6, 0.55, 0.9, '#f2efe6', '#4f8a5a'), sign('y', 0.25, 0.21, 14, 'herb', { col: '#2e7d32' }));
    p.push(custom(0, 0.65, 0, function (ctx) { for (let i = 0; i < 3; i++) fieldRows(-0.55 + i * 0.22, 0.65, 0.16, 0.45, '#4caf50', 1, 'y').draw(ctx); }));
    return { prims: p, actors: [{ x: 0.1, y: 0.8, act: 'idle', robe: '#e8e4d8' }] };
  };
  GEO.farm = function (t, m) {
    if (window.FarmArt && window.FarmArt.build) {
      return window.FarmArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    p.push(fieldRows(0.25, 0.3, 1.4, 1.3, t === 2 ? '#e5c33c' : t === 1 ? '#bcd24a' : '#9cbf3c', 6, 'x'));
    p.push(tbox(-0.68, -0.68, 0, 0.6, 0.5, 13, m.plaster, { tex: 'timber', win: { n: 1, nx: 1, shutter: m.shutter, flowers: true, hh: 5 }, door: { pos: 0.5, ww: 0.08, hh: 10 } }));
    p.push(tgable(-0.68, -0.68, 13, 0.6, 0.5, 10, '#b08a48', 'x', { tex: 'thatch' }));
    p.push(chimney(-0.85, -0.78, 18, 9));
    p.push(haystack(0.85, -0.6, 1), haystack(0.62, -0.75, 0.8), sign('y', -0.5, -0.43, 9, 'wheat', { w: 12, h: 11 }));
    p.push(fence([[-0.45, -0.38], [0.95, -0.38]]));
    return { prims: p, smoke: [[-0.85, -0.78, 28]], mill: [], actors: [] };
  };
  GEO.lumbermill = function (t, m) {
    if (window.LumbermillArt && window.LumbermillArt.build) {
      return window.LumbermillArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    p.push(ground(0.1, 0.1, 1.8, 1.8, '#9a8a5a'));
    p.push(tbox(-0.45, -0.55, 0, 0.95, 0.65, 14 + t * 2, '#93653a', { tex: 'plank', win: { n: 1, nx: 1 }, door: { pos: 0.3, ww: 0.13, hh: 11, double: true, flat: true } }));
    p.push(tgable(-0.45, -0.55, 14 + t * 2, 0.95, 0.65, 10, t === 0 ? '#7a5a3a' : m.roofC, 'x', { tex: 'shingle' }));
    return { prims: p, actors: [{ x: 0.0, y: 0.3, act: 'chop' }] };
  };
  GEO.quarry = function (t, m) {
    if (window.QuarryArt && window.QuarryArt.build) {
      return window.QuarryArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    p.push(ground(0, 0, 1.9, 1.9, '#a09a8c'));
    // скальная стена
    p.push(custom(-0.4, -0.5, 0, function (ctx) {
      const layers = [['#8d887f', 0], ['#9d978d', 8], ['#7f7a72', 16], ['#a8a297', 24]];
      layers.forEach((l, i) => {
        tbox(-0.45 + i * 0.05, -0.55 + i * 0.05, l[1], 1.5 - i * 0.25, 0.7 - i * 0.12, 8, l[0], { tex: 'stone' }).draw(ctx);
      });
    }));
    p.push(stoneblocks(0.55, 0.35, 4), stoneblocks(0.15, 0.7, 3));
    // кран
    p.push(custom(0.7, -0.45, 0, function (ctx) {
      ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 1.8;
      seg(ctx, [[[0.7, -0.45, 0], [0.7, -0.45, 34]], [[0.7, -0.45, 32], [0.15, -0.3, 32]], [[0.7, -0.45, 20], [0.4, -0.38, 32]]]);
      ctx.strokeStyle = '#333'; ctx.lineWidth = 0.6; seg(ctx, [[[0.2, -0.31, 32], [0.2, -0.31, 18]]]);
      box(0.2, -0.31, 14, 0.11, 0.11, 4, '#b8b2a7').draw(ctx);
    }));
    p.push(cartProp(-0.3, 0.55, function (ctx) { box(-0.3, 0.55, 7, 0.2, 0.12, 3, '#b8b2a7').draw(ctx); }, 'x'));
    p.push(sign('y', -0.1, -0.15, 12, 'pick'));
    return { prims: p, actors: [{ x: 0.0, y: 0.15, act: 'mine' }, { x: 0.45, y: 0.05, act: 'mine', dir: -1 }] };
  };
  GEO.goldmine = function (t, m) {
    if (window.GoldmineArt && window.GoldmineArt.build) {
      return window.GoldmineArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    p.push(ground(0.1, 0.1, 1.8, 1.8, '#8d7a5e'));
    p.push(tpyramid(-0.25, -0.3, 0, 1.6, 1.4, 26, '#6f6457'));
    p.push(tpyramid(0.45, -0.6, 0, 0.8, 0.7, 14, '#7d7062'));
    p.push(tpyramid(-0.75, 0.05, 0, 0.6, 0.6, 11, '#81756a'));
    // золотые жилы на склоне
    p.push(custom(-0.2, -0.2, 1, function (ctx) {
      const v = [[-0.35, 0.15, 9], [-0.1, 0.3, 6], [0.15, 0.12, 12], [-0.5, -0.05, 15], [0.25, 0.3, 4]];
      v.forEach((q, i) => {
        const c = P(-0.25 + q[0] * 0.9, -0.3 + q[1] * 0.9 + 0.35, q[2]);
        ctx.strokeStyle = '#d4a017'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(c[0] - 3, c[1]); ctx.lineTo(c[0], c[1] - 2); ctx.lineTo(c[0] + 3, c[1] - 1); ctx.stroke();
        ctx.fillStyle = '#ffe680'; ctx.fillRect(c[0] - 0.5, c[1] - 2.5, 1.4, 1.4);
      });
    }));
    // копёр над стволом шахты
    p.push(custom(0.55, -0.05, 0, function (ctx) {
      const x = 0.55, y = -0.05, H = 30 + t * 4;
      tbox(x, y, 0, 0.36, 0.36, 3, '#6d4c2f', { tex: 'plank', plinth: false }).draw(ctx);
      ctx.strokeStyle = '#7a5530'; ctx.lineWidth = 2;
      const L = [[[x - 0.16, y - 0.16, 3], [x - 0.04, y - 0.04, H]], [[x + 0.16, y - 0.16, 3], [x + 0.04, y - 0.04, H]], [[x + 0.16, y + 0.16, 3], [x + 0.04, y + 0.04, H]], [[x - 0.16, y + 0.16, 3], [x - 0.04, y + 0.04, H]]];
      seg(ctx, L);
      ctx.lineWidth = 1; seg(ctx, [[[x - 0.13, y + 0.13, 12], [x + 0.13, y + 0.13, 12]], [[x + 0.13, y - 0.13, 12], [x + 0.13, y + 0.13, 12]], [[x - 0.1, y + 0.1, 22], [x + 0.1, y + 0.1, 22]], [[x + 0.1, y - 0.1, 22], [x + 0.1, y + 0.1, 22]], [[x + 0.16, y + 0.16, 3], [x - 0.1, y + 0.1, 22]]]);
      const w = P(x, y + 0.05, H + 2);
      ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(w[0], w[1], 4.2, 5.5, 0, 0, 7); ctx.stroke();
      ctx.lineWidth = 0.7; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; ctx.beginPath(); ctx.moveTo(w[0] - Math.cos(a) * 4.2, w[1] - Math.sin(a) * 5.5); ctx.lineTo(w[0] + Math.cos(a) * 4.2, w[1] + Math.sin(a) * 5.5); ctx.stroke(); }
      const r0 = P(x, y + 0.05, H - 3), r1 = P(x, y + 0.05, 4);
      ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(r0[0] + 4, r0[1]); ctx.lineTo(r1[0] + 4, r1[1]); ctx.stroke();
    }));
    // вход в шахту с крепью
    p.push(custom(0.0, 0.4, 0, function (ctx) {
      const pt = (a, zz) => [-0.1 + a, 0.38, zz];
      poly(ctx, [pt(-0.16, 0), pt(0.16, 0), pt(0.16, 13), pt(-0.16, 13)], '#1d140c');
      ctx.strokeStyle = '#7a5530'; ctx.lineWidth = 2.4;
      seg(ctx, [[pt(-0.17, 0), pt(-0.17, 14)], [pt(0.17, 0), pt(0.17, 14)], [pt(-0.22, 14), pt(0.22, 14)]]);
      // рельсы
      ctx.strokeStyle = '#555'; ctx.lineWidth = 0.9;
      seg(ctx, [[[-0.17, 0.38, 0.3], [-0.17, 0.95, 0.3]], [[-0.03, 0.38, 0.3], [-0.03, 0.95, 0.3]]]);
      ctx.strokeStyle = '#6d4424'; ctx.lineWidth = 1;
      for (let yy = 0.45; yy < 0.95; yy += 0.08) seg(ctx, [[[-0.2, yy, 0.2], [0.0, yy, 0.2]]]);
      const lp = P.apply(null, pt(0.24, 12)); ctx.fillStyle = '#ffcf6a'; ctx.fillRect(lp[0] - 1.5, lp[1] - 2, 3, 3.5);
    }));
    p.push(cartProp(-0.1, 0.75, function (ctx) {
      const c = P(-0.1, 0.75, 8);
      ctx.fillStyle = '#e8b923'; ctx.beginPath(); ctx.ellipse(c[0], c[1] - 1, 5, 2.6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff2a0'; ctx.fillRect(c[0] - 2, c[1] - 3, 1.5, 1.5); ctx.fillRect(c[0] + 1.5, c[1] - 2, 1.2, 1.2);
    }, 'y'));
    p.push(custom(0.6, 0.45, 0, function (ctx) {
      const c = P(0.6, 0.45, 0);
      ctx.fillStyle = '#8a7a5a'; ctx.beginPath(); ctx.ellipse(c[0], c[1] - 3, 9, 5, 0, 0, 7); ctx.fill();
      for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? '#ffd54a' : '#e8a917'; ctx.beginPath(); ctx.arc(c[0] - 6 + (i * 37 % 12), c[1] - 4 - (i * 13 % 5), 1.6, 0, 7); ctx.fill(); }
    }));
    p.push(sign('y', 0.35, 0.38, 12, 'coin', { col: '#a87400' }), barrel(-0.7, 0.55));
    return { prims: p, glow: [{ x: 0.6, y: 0.45, z: 3, r: 10, col: '255,215,80' }], actors: [{ x: 0.35, y: 0.75, act: 'mine', dir: -1 }] };
  };
  GEO.storehouse = function (t, m) {
    if (window.StorehouseArt && window.StorehouseArt.build) {
      return window.StorehouseArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    p.push(tbox(-0.1, -0.35, 0, 1.6, 0.95, 7, m.stoneW, { tex: 'stone' }));
    p.push(tbox(-0.1, -0.35, 7, 1.6, 0.95, 13 + t * 3, t === 0 ? '#a07040' : m.plaster, { tex: t === 0 ? 'plank' : m.wtex, win: { n: 2, nx: 1, zb: 5, hh: 5 } }));
    p.push(custom(0.3, 0.13, 0, function (ctx) { doorAt(ctx, 'y', -0.1, -0.35, 0, 1.6, 0.95, { pos: 0.65, ww: 0.17, hh: 14, double: true, braces: true, flat: true, col: '#6d4424' }); }));
    p.push(tgable(-0.1, -0.35, 20 + t * 3, 1.6, 0.95, 14, m.roofC, 'x', { tex: m.roofT, gableWin: true }));
    // подъёмник
    p.push(custom(0.75, -0.35, 0, function (ctx) {
      ctx.strokeStyle = '#5d4027'; ctx.lineWidth = 1.6; seg(ctx, [[[0.7, -0.35, 28], [0.95, -0.35, 28]]]);
      ctx.strokeStyle = '#333'; ctx.lineWidth = 0.6; seg(ctx, [[[0.93, -0.35, 28], [0.93, -0.35, 16]]]);
      crate(0.93, -0.35, 12, 0.1).draw(ctx);
    }));
    p.push(crate(0.55, 0.45), crate(0.38, 0.5), crate(0.47, 0.47, 5.2), barrel(-0.55, 0.45), barrel(-0.4, 0.55), sack(0.1, 0.55), sack(0.2, 0.62, '#c9b07a'), sack(0.0, 0.62));
    p.push(sign('y', -0.75, 0.13, 15, 'crate'));
    return { prims: p, actors: [{ x: 0.2, y: 0.4, act: 'carry' }] };
  };
  GEO.scoutcamp = function (t, m) {
    if (window.ScoutcampArt && window.ScoutcampArt.build) {
      return window.ScoutcampArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    p.push(ground(0, 0, 1.8, 1.8, '#9aa86a'));
    p.push(tent(-0.45, -0.3, 1.35, '#d9c9a3', m.accent), tent(0.35, -0.55, 1.0, '#cdb88c', '#7a5530'), tent(-0.55, 0.45, 0.9, '#cdb88c', m.accent));
    // вышка
    p.push(custom(0.55, 0.35, 0, function (ctx) {
      ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 1.6;
      [[0.45, 0.25], [0.65, 0.25], [0.45, 0.45], [0.65, 0.45]].forEach((c) => seg(ctx, [[[c[0], c[1], 0], [c[0], c[1], 34]]]));
      ctx.lineWidth = 0.8; seg(ctx, [[[0.45, 0.45, 4], [0.65, 0.45, 20]], [[0.65, 0.45, 4], [0.45, 0.45, 20]], [[0.65, 0.25, 4], [0.65, 0.45, 20]]]);
      box(0.55, 0.35, 34, 0.28, 0.28, 3, '#7a5530').draw(ctx);
      pyramid(0.55, 0.35, 44, 0.3, 0.3, 9, '#7a5a3a').draw(ctx);
      ctx.lineWidth = 1; seg(ctx, [[[0.43, 0.23, 37], [0.43, 0.23, 44]], [[0.67, 0.47, 37], [0.67, 0.47, 44]], [[0.43, 0.47, 37], [0.43, 0.47, 44]], [[0.67, 0.23, 37], [0.67, 0.23, 44]]]);
    }));
    p.push(custom(0.0, 0.15, 0, function (ctx) {
      const c = P(0.0, 0.15, 0);
      ctx.fillStyle = '#6b6158'; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; ctx.beginPath(); ctx.arc(c[0] + Math.cos(a) * 6, c[1] + Math.sin(a) * 3, 1.6, 0, 7); ctx.fill(); }
      ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(c[0] - 4, c[1] + 1); ctx.lineTo(c[0] + 4, c[1] - 1); ctx.moveTo(c[0] - 4, c[1] - 1); ctx.lineTo(c[0] + 4, c[1] + 1); ctx.stroke();
    }));
    p.push(sign('y', -0.2, -0.05, 10, 'eye'));
    return { prims: p, flags: [[0.55, 0.35, 53]], fire: [[0.0, 0.15, 1]], smoke: [[0.0, 0.15, 8]], actors: [{ x: 0.25, y: 0.1, act: 'idle' }, { x: -0.2, y: 0.3, act: 'idle', dir: -1 }] };
  };
  GEO.alliancecenter = function (t, m) {
    if (window.AllianceCenterArt && window.AllianceCenterArt.build) {
      return window.AllianceCenterArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    const wall = t === 0 ? m.plaster : '#e6dfcf';
    p.push(tbox(0, 0, 0, 1.8, 1.8, 4, '#b5ae9f', { tex: 'stone' }));
    p.push(tbox(0, -0.15, 4, 1.35, 1.15, 22 + t * 4, wall, { tex: m.wtex, win: { n: 2, nx: 2, arch: true, hh: 9 }, door: { pos: 0.5, ww: 0.15, hh: 15, double: true, col: '#5a3820' } }));
    p.push(tgable(0, -0.15, 26 + t * 4, 1.35, 1.15, 14, m.roofC, 'y', { tex: m.roofT, ridge: m.trim }));
    p.push(custom(0, 0.43, 26, function (ctx) {
      const c = P(0, 0.43, 32 + t * 4); ctx.fillStyle = m.accent; ctx.strokeStyle = '#e0b53a'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(c[0] - 6, c[1] - 6); ctx.lineTo(c[0] + 6, c[1] - 6); ctx.lineTo(c[0] + 6, c[1] + 1); ctx.quadraticCurveTo(c[0] + 6, c[1] + 6, c[0], c[1] + 8); ctx.quadraticCurveTo(c[0] - 6, c[1] + 6, c[0] - 6, c[1] + 1); ctx.closePath(); ctx.fill(); ctx.stroke();
      emblem(ctx, 'flag', c[0], c[1], 7, '#f3d27a');
    }));
    p.push(banner('y', -0.42, 0.43, 22 + t * 4, 0.18, 16, m.accent, 'flag'), banner('y', 0.42, 0.43, 22 + t * 4, 0.18, 16, m.accent, 'flag'));
    [[-0.75, 0.75], [0.75, 0.75], [0.75, -0.75]].forEach((c) => p.push(custom(c[0], c[1], 0, function (ctx) { ctx.strokeStyle = '#d0c8b8'; ctx.lineWidth = 1.4; seg(ctx, [[[c[0], c[1], 4], [c[0], c[1], 46]]]); })));
    return { prims: p, flags: [[-0.75, 0.75, 46], [0.75, 0.75, 46], [0.75, -0.75, 46]], actors: [{ x: 0.3, y: 1.0, act: 'guard' }] };
  };
  GEO.tavern = function (t, m) {
    if (window.TavernArt && window.TavernArt.build) {
      return window.TavernArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    const wall = t === 0 ? m.plaster : '#e5dccb';
    p.push(tbox(-0.1, -0.2, 0, 1.3, 1.0, 12, t === 0 ? m.plaster : m.stoneW, { tex: t === 0 ? 'timber' : 'stone', win: { n: 2, nx: 2, lit: true, hh: 6, zb: 3.5, skip: (r, i) => i === 1 }, door: { pos: 0.7, ww: 0.1, hh: 10, col: '#7a2e1e' } }));
    p.push(tbox(-0.1, -0.2, 12, 1.4, 1.1, 12, wall, { tex: 'timber', win: { n: 3, nx: 2, shutter: m.shutter, flowers: true, hh: 5, zb: 3 } }));
    p.push(tgable(-0.1, -0.2, 24, 1.4, 1.1, 14, t === 0 ? '#b08a48' : m.roofC, 'x', { tex: m.roofT, gableWin: true }));
    p.push(chimney(-0.55, -0.55, 26, 14));
    p.push(sign('y', 0.45, 0.35, 15, 'mug', { col: '#7a3b10' }));
    return { prims: p, smoke: [[-0.55, -0.55, 42]], actors: [{ x: -0.25, y: 0.95, act: 'drink' }, { x: 0.3, y: 0.98, act: 'drink', dir: -1 }] };
  };
  GEO.tradingpost = function (t, m) {
    if (window.TradingPostArt && window.TradingPostArt.build) {
      return window.TradingPostArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    p.push(ground(0.15, 0.25, 1.6, 1.4, '#cdb27c'));
    p.push(tbox(-0.5, -0.55, 0, 0.8, 0.7, 15 + t * 2, m.plaster, { tex: m.wtex, win: { n: 1, nx: 1, shutter: m.shutter }, door: { pos: 0.5, ww: 0.13, hh: 11, double: true } }));
    p.push(tgable(-0.5, -0.55, 15 + t * 2, 0.8, 0.7, 10, m.roofC, 'x', { tex: m.roofT }));
    p.push(stall(0.35, -0.25, m.accent, '#f3efe2', ['#e8c547', '#c0392b', '#7d3c98']), stall(0.55, 0.45, '#2e86c1', '#f3efe2', ['#27ae60', '#f39c12', '#ecf0f1']), stall(-0.35, 0.5, '#8e44ad', '#f3efe2', ['#e67e22', '#bdc3c7', '#c0392b']));
    p.push(crate(0.0, 0.05), sack(-0.05, 0.2), sign('y', -0.3, -0.2, 13, 'scales'));
    p.push(cartProp(0.85, -0.6, function (ctx) { sack(0.85, -0.6, 7).draw(ctx); }, 'y'));
    return { prims: p, actors: [{ x: 0.35, y: -0.05, act: 'sell' }, { x: 0.55, y: 0.65, act: 'sell', dir: -1 }, { x: 0.1, y: 0.55, act: 'idle' }] };
  };
  GEO.castle = function (t, m) {
    if (window.CastleArt && window.CastleArt.build) {
      return window.CastleArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    const sw = m.stoneW;
    p.push(tbox(0, -1.05, 0, 2.1, 0.22, 14 + t * 3, sw, { tex: 'stone', battle: true }), tbox(-1.05, 0, 0, 0.22, 2.1, 14 + t * 3, sw, { tex: 'stone', battle: true }));
    p.push(tbox(0, 0, 0, 1.0, 1.0, 26 + t * 5, sw, { tex: 'stone', battle: true, win: { n: 2, nx: 2, rows: 2, arch: true, hh: 6 } }));
    if (t >= 1) p.push(tpyramid(0, 0, 26 + t * 5, 0.8, 0.8, 16, m.roofC));
    p.push(tbox(0, 1.05, 0, 2.1, 0.22, 14 + t * 3, sw, { tex: 'stone', battle: true }), tbox(1.05, 0, 0, 0.22, 2.1, 14 + t * 3, sw, { tex: 'stone', battle: true }));
    // ворота
    p.push(custom(0.3, 1.17, 0, function (ctx) { doorAt(ctx, 'y', 0.3, 1.05, 0, 0.4, 0.22, { pos: 0.5, ww: 0.13, hh: 10, col: '#4a3220', braces: true }); }));
    [[-1.0, -1.0], [1.0, -1.0], [-1.0, 1.0], [1.0, 1.0]].forEach((c) => {
      p.push(ttower(c[0], c[1], 0, 0.27, 24 + t * 5, sw, { battle: t === 0, win: true }));
      if (t >= 1) p.push(cone(c[0], c[1], 24 + t * 5, 0.34, 16, m.roofC));
    });
    p.push(banner('y', -0.5, 1.165, 13 + t * 3, 0.16, 12, m.accent, 'shield'), banner('y', 0.75, 1.165, 13 + t * 3, 0.16, 12, m.accent, 'shield'));
    return { prims: p, flags: [[0, 0, (t >= 1 ? 58 : 34) + t * 5]], actors: [{ x: 0.3, y: 1.35, act: 'guard' }, { x: 0.65, y: 1.35, act: 'guard', dir: -1 }] };
  };
  GEO.buildershut = function (t, m) {
    if (window.BuildersHutArt && window.BuildersHutArt.build) {
      return window.BuildersHutArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    p.push(tbox(-0.1, -0.15, 0, 0.7, 0.6, 11, '#9a6b3e', { tex: 'plank', win: { n: 1, nx: 0, hh: 4 }, door: { pos: 0.7, ww: 0.08, hh: 9 } }));
    p.push(tpyramid(-0.1, -0.15, 11, 0.85, 0.75, 10, '#a8793e'));
    p.push(scaffold(0.45, -0.25, 0.25, 0.4, 20), stoneblocks(0.45, 0.35, 4), logpile(-0.35, 0.4, 2, 'x'));
    p.push(sign('y', -0.4, 0.15, 9, 'hammer', { w: 11, h: 10 }));
    return { prims: p, smoke: [[-0.25, -0.25, 22]], actors: [{ x: 0.2, y: 0.25, act: 'hammer' }] };
  };
  GEO.shop = function (t, m) {
    if (window.ShopArt && window.ShopArt.build) {
      return window.ShopArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    p.push(custom(0, 0, 0, function (ctx) {
      poly(ctx, [[-0.5, -0.4, 0.5], [0.5, -0.4, 0.5], [0.5, 0.4, 0.5], [-0.5, 0.4, 0.5]], '#8e2a2a');
      ctx.strokeStyle = '#e0b53a'; ctx.lineWidth = 1; seg(ctx, [[[-0.45, -0.35, 0.6], [0.45, -0.35, 0.6]], [[0.45, -0.35, 0.6], [0.45, 0.35, 0.6]]]);
    }));
    p.push(box(0, -0.1, 0, 0.8, 0.3, 7, '#7a5530'));
    p.push(custom(0, 0, 7, function (ctx) {
      [['#e0457b', -0.3], ['#4f7cc4', -0.1], ['#2ecc71', 0.1], ['#f1c40f', 0.3]].forEach((g) => { const q = P(g[1], 0.0, 9); ctx.fillStyle = g[0]; ctx.beginPath(); ctx.moveTo(q[0], q[1] - 4); ctx.lineTo(q[0] + 2.2, q[1]); ctx.lineTo(q[0], q[1] + 1.5); ctx.lineTo(q[0] - 2.2, q[1]); ctx.fill(); });
      ctx.strokeStyle = '#5d4027'; ctx.lineWidth = 1.2;
      [[-0.45, -0.35], [0.45, -0.35], [-0.45, 0.35], [0.45, 0.35]].forEach((c) => seg(ctx, [[[c[0], c[1], 0], [c[0], c[1], 22]]]));
    }));
    p.push(custom(0, 0, 22, function (ctx) {
      for (let i = 0; i < 6; i++) {
        const x0 = -0.5 + i / 6, x1 = x0 + 1 / 6;
        poly(ctx, [[x0, -0.42, 30], [x1, -0.42, 30], [x1, 0.45, 20], [x0, 0.45, 20]], i % 2 ? '#f3efe2' : '#7d3c98');
      }
      ctx.strokeStyle = '#4a2a5a'; ctx.lineWidth = 0.8; seg(ctx, [[[-0.5, 0.45, 20], [0.5, 0.45, 20]]]);
    }));
    p.push(sign('x', 0.52, 0.2, 14, 'bag', { col: '#6a3a8a' }), crate(-0.35, 0.55, 0, 0.14, '#9b6b3b'));
    return { prims: p, actors: [{ x: 0.0, y: 0.25, act: 'sell' }] };
  };
  GEO.courier = function (t, m) {
    if (window.CourierArt && window.CourierArt.build) {
      return window.CourierArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    p.push(tbox(-0.15, -0.1, 0, 0.75, 0.7, 14, m.plaster, { tex: m.wtex, win: { n: 1, nx: 1, shutter: m.shutter }, door: { pos: 0.6, ww: 0.09, hh: 10 } }));
    p.push(tgable(-0.15, -0.1, 14, 0.75, 0.7, 9, m.roofC, 'y', { tex: m.roofT }));
    p.push(custom(0.42, -0.42, 0, function (ctx) {
      ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 1.6; seg(ctx, [[[0.42, -0.42, 0], [0.42, -0.42, 20]]]);
      box(0.42, -0.42, 20, 0.28, 0.28, 9, '#e8dcc0').draw(ctx);
      pyramid(0.42, -0.42, 29, 0.34, 0.34, 7, m.roofC === '#b08a48' ? '#9c6b3c' : m.roofC).draw(ctx);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const q = P(0.47 - 0.1 + j * 0.1, -0.28, 22 + i * 4); ctx.fillStyle = '#2a1e14'; ctx.beginPath(); ctx.arc(q[0], q[1], 1.2, 0, Math.PI, true); ctx.fill(); }
      [[0.35, -0.3, 30], [0.55, -0.5, 33]].forEach((b) => { const q = P(b[0], b[1], b[2]); ctx.fillStyle = '#f5f5f5'; ctx.beginPath(); ctx.ellipse(q[0], q[1], 2, 1.3, 0, 0, 7); ctx.fill(); });
    }));
    p.push(sign('y', -0.4, 0.25, 11, 'envelope', { w: 13, h: 10 }));
    return { prims: p, actors: [{ x: 0.3, y: 0.45, act: 'carry' }] };
  };
  GEO.monument = function (t, m) {
    if (window.MonumentArt && window.MonumentArt.build) {
      return window.MonumentArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    p.push(tbox(0, 0, 0, 1.2, 1.2, 3, '#b5ae9f', { tex: 'stone' }), tbox(0, 0, 3, 0.85, 0.85, 3, '#c4bdb0', { tex: 'stone' }), tbox(0, 0, 6, 0.4, 0.4, 14, '#d8d2c4', { tex: 'marble', trim: '#d4a017' }));
    p.push(statue(0, 0, 20, t === 2 ? '#d4a017' : '#9fa7a9'));
    [[-0.5, 0.5], [0.5, 0.5]].forEach((c) => p.push(custom(c[0], c[1], 3, function (ctx) { cyl(c[0], c[1], 3, 0.06, 8, '#555', { sides: 6 }).draw(ctx); const q = P(c[0], c[1], 11); ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.ellipse(q[0], q[1], 3, 1.5, 0, 0, 7); ctx.fill(); })));
    p.push(flowerbed(-0.5, -0.5, 0.22, 0.22), flowerbed(0.5, -0.5, 0.22, 0.22));
    return { prims: p, fire: [[-0.5, 0.5, 11], [0.5, 0.5, 11]] };
  };
  GEO.blacksmith = function (t, m) {
    const p = [];
    p.push(tbox(-0.25, -0.25, 0, 1.0, 0.9, 15, m.stoneW, { tex: 'stone', win: { n: 0, nx: 1, hh: 5 } }));
    // открытая кузня
    p.push(custom(-0.25, 0.2, 0, function (ctx) {
      const pt = (a, zz) => [-0.25 + a, 0.205, zz];
      poly(ctx, [pt(-0.3, 0), pt(0.3, 0), pt(0.3, 11), pt(-0.3, 11)], '#2a1d14');
      const g = P.apply(null, pt(0, 4));
      const gr = ctx.createRadialGradient(g[0], g[1], 0, g[0], g[1], 12); gr.addColorStop(0, 'rgba(255,170,60,0.95)'); gr.addColorStop(1, 'rgba(255,80,0,0)');
      ctx.fillStyle = gr; ctx.fillRect(g[0] - 12, g[1] - 10, 24, 18);
      ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 2; seg(ctx, [[pt(-0.32, 11.5), pt(0.32, 11.5)]]);
    }));
    p.push(tgable(-0.25, -0.25, 15, 1.0, 0.9, 9, '#5e5a55', 'x', { tex: 'tile' }));
    p.push(chimney(-0.6, -0.55, 15, 20));
    p.push(anvil(0.3, 0.5), barrel(0.65, 0.2), rack(0.75, 0.6, 'y'), sign('x', 0.25, -0.5, 13, 'anvil', { col: '#2a2a2a' }));
    p.push(custom(-0.55, 0.55, 0, function (ctx) { const c = P(-0.55, 0.55, 0); ctx.fillStyle = '#2a2622'; ctx.beginPath(); ctx.ellipse(c[0], c[1] - 2, 7, 3.5, 0, 0, 7); ctx.fill(); }));
    return { prims: p, smoke: [[-0.6, -0.55, 37]], glow: [{ x: -0.25, y: 0.21, z: 4, r: 14, col: '255,140,40' }], actors: [{ x: 0.25, y: 0.62, act: 'hammer', smith: true }] };
  };
  GEO.lyceum = function (t, m) {
    if (window.LyceumArt && window.LyceumArt.build) {
      return window.LyceumArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    p.push(tbox(0, 0, 0, 1.8, 1.5, 3, '#ddd6c6', { tex: 'marble' }), tbox(0, 0, 3, 1.6, 1.3, 2, '#e6dfcf', { tex: 'marble' }));
    p.push(tbox(-0.05, -0.15, 5, 1.1, 0.8, 17, '#efe9dc', { tex: 'marble', door: { pos: 0.5, ww: 0.12, hh: 13, col: '#5a4a32' } }));
    for (let i = 0; i < 6; i++) p.push(cyl(-0.65 + i * 0.26, 0.55, 5, 0.06, 17, '#f7f3ea', { sides: 8 }));
    for (let i = 0; i < 4; i++) p.push(cyl(0.68, -0.5 + i * 0.3, 5, 0.06, 17, '#f7f3ea', { sides: 8 }));
    p.push(box(0, 0, 22, 1.5, 1.25, 3, '#e6dfcf'));
    p.push(tgable(0, 0, 25, 1.5, 1.25, 9, t === 2 ? '#c9a227' : '#c9bfa8', 'y', { tex: 'tile' }));
    p.push(statue(-0.65, 0.85, 0, '#d8d2c4'), T.tree(0.8, 0.85, 0, 0.6, '#7d8f4a', 'round')[0], T.tree(0.8, 0.85, 0, 0.6, '#7d8f4a', 'round')[1], sign('y', 0.35, 0.26, 12, 'scroll', { col: '#6a4a2a' }));
    return { prims: p, actors: [{ x: 0.2, y: 0.95, act: 'idle', robe: '#ecf0f1' }, { x: 0.45, y: 0.9, act: 'idle', robe: '#c39bd3', dir: -1 }] };
  };
  GEO.watchtower = function (t, m) {
    if (window.WatchtowerArt && window.WatchtowerArt.build) {
      return window.WatchtowerArt.build(t, m, { P: P, custom: custom, rnd: T.rnd, hash: T.hash });
    }
    const p = [];
    p.push(tbox(0, 0, 0, 0.8, 0.8, 5, '#9d968a', { tex: 'stone' }));
    p.push(ttower(0, 0, 5, 0.32, 46 + t * 8, m.stoneW, { win: true }));
    p.push(tpyramid(0, 0, 66 + t * 8, 0.85, 0.85, 14, t === 0 ? '#7a5a3a' : m.roofC));
    return { prims: p, flags: [[0, 0, 80 + t * 8]], fire: [[0.25, 0.25, 60 + t * 8]], actors: [] };
  };

  /* ============================== спрайты ============================== */
  const cache = new Map();
  function tierOf(l) { return l >= 17 ? 2 : l >= 9 ? 1 : 0; }
  function buildingSprite(type, lvl, civColor) {
    const t = tierOf(lvl || 1);
    civColor = civColor || '#b8322a';
    const key = type + '|' + t + '|' + civColor;
    if (cache.has(key)) return cache.get(key);
    const fn = GEO[type] || GEO.buildershut;
    const g = fn(t, M(t, civColor));
    const W = 300, H = 330, ox = W / 2, oy = 240, DPR = T.DPR;
    const c = document.createElement('canvas');
    c.width = W * DPR; c.height = H * DPR;
    const ctx = c.getContext('2d');
    ctx.scale(DPR, DPR); ctx.translate(ox, oy);
    ctx.fillStyle = 'rgba(0,0,0,0.13)';
    const sh = type === 'cityhall' || type === 'castle' ? 1 : type === 'watchtower' ? 0.46 : 0.75;
    ctx.beginPath(); ctx.ellipse(6, 6, 72 * sh, 31 * sh, 0, 0, 7); ctx.fill();
    T.renderPrims(ctx, g.prims);
    const spr = cropSprite({ canvas: c, ox: ox, oy: oy, w: W, h: H, flags: g.flags || [], smoke: g.smoke || [], mill: g.mill || [], sawmills: g.sawmills || [], taverns: g.taverns || [], watchtowers: g.watchtowers || [], barracks: g.barracks || [], scoutcamps: g.scoutcamps || [], hospitals: g.hospitals || [], academies: g.academies || [], alliancecenters: g.alliancecenters || [], quarries: g.quarries || [], stables: g.stables || [], siegeworkshops: g.siegeworkshops || [], archeryranges: g.archeryranges || [], castles: g.castles || [], lyceums: g.lyceums || [], goldmines: g.goldmines || [], tradingposts: g.tradingposts || [], storehouses: g.storehouses || [], shops: g.shops || [], cityhalls: g.cityhalls || [], monuments: g.monuments || [], couriers: g.couriers || [], buildershuts: g.buildershuts || [], farms: g.farms || [], glow: g.glow || [], fire: g.fire || [], actors: g.actors || [] });
    cache.set(key, spr);
    return spr;
  }
  // обрезка прозрачных полей спрайта: меньше пикселей при каждом drawImage (заметно быстрее на слабых ПК)
  function cropSprite(spr) {
    try {
      const c = spr.canvas, W = c.width, H = c.height;
      const d = c.getContext('2d').getImageData(0, 0, W, H).data;
      let x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (let y = 0; y < H; y++) {
        const row = y * W * 4;
        for (let x = 0; x < W; x++) if (d[row + x * 4 + 3] > 2) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
      }
      if (x1 < 0) return spr;
      x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(W - 1, x1 + 2); y1 = Math.min(H - 1, y1 + 2);
      const k = W / spr.w; // пикселей на логическую единицу
      const nc = document.createElement('canvas'); nc.width = x1 - x0 + 1; nc.height = y1 - y0 + 1;
      nc.getContext('2d').drawImage(c, -x0, -y0);
      spr.canvas = nc; spr.ox = spr.ox - x0 / k; spr.oy = spr.oy - y0 / k; spr.w = nc.width / k; spr.h = nc.height / k;
    } catch (e) { /* холст недоступен для чтения — оставляем как есть */ }
    return spr;
  }

  // анимированные детали поверх спрайта: мельница, лесопилка, огонь, свечение
  function drawAnimated(ctx, spr, bx, by, sc, t, env) {
    if (spr.sawmills && spr.sawmills.length && window.LumbermillArt && window.LumbermillArt.drawAnim) {
      spr.sawmills.forEach((sm) => {
        window.LumbermillArt.drawAnim(ctx, sm, bx, by, sc, t, P, env);
      });
    }
    if (spr.taverns && spr.taverns.length && window.TavernArt && window.TavernArt.drawAnim) {
      spr.taverns.forEach((tv) => {
        window.TavernArt.drawAnim(ctx, tv, bx, by, sc, t, P, env);
      });
    }
    if (spr.watchtowers && spr.watchtowers.length && window.WatchtowerArt && window.WatchtowerArt.drawAnim) {
      spr.watchtowers.forEach((wt) => {
        window.WatchtowerArt.drawAnim(ctx, wt, bx, by, sc, t, P, env);
      });
    }
    if (spr.barracks && spr.barracks.length && window.BarracksArt && window.BarracksArt.drawAnim) {
      spr.barracks.forEach((br) => {
        window.BarracksArt.drawAnim(ctx, br, bx, by, sc, t, P, env);
      });
    }
    if (spr.scoutcamps && spr.scoutcamps.length && window.ScoutcampArt && window.ScoutcampArt.drawAnim) {
      spr.scoutcamps.forEach((scmp) => {
        window.ScoutcampArt.drawAnim(ctx, scmp, bx, by, sc, t, P, env);
      });
    }
    if (spr.hospitals && spr.hospitals.length && window.HospitalArt && window.HospitalArt.drawAnim) {
      spr.hospitals.forEach((hp) => {
        window.HospitalArt.drawAnim(ctx, hp, bx, by, sc, t, P, env);
      });
    }
    if (spr.academies && spr.academies.length && window.AcademyArt && window.AcademyArt.drawAnim) {
      spr.academies.forEach((ac) => {
        window.AcademyArt.drawAnim(ctx, ac, bx, by, sc, t, P, env);
      });
    }
    if (spr.alliancecenters && spr.alliancecenters.length && window.AllianceCenterArt && window.AllianceCenterArt.drawAnim) {
      spr.alliancecenters.forEach((alc) => {
        window.AllianceCenterArt.drawAnim(ctx, alc, bx, by, sc, t, P, env);
      });
    }
    if (spr.quarries && spr.quarries.length && window.QuarryArt && window.QuarryArt.drawAnim) {
      spr.quarries.forEach((qr) => {
        window.QuarryArt.drawAnim(ctx, qr, bx, by, sc, t, P, env);
      });
    }
    if (spr.stables && spr.stables.length && window.StableArt && window.StableArt.drawAnim) {
      spr.stables.forEach((stb) => {
        window.StableArt.drawAnim(ctx, stb, bx, by, sc, t, P, env);
      });
    }
    if (spr.siegeworkshops && spr.siegeworkshops.length && window.SiegeWorkshopArt && window.SiegeWorkshopArt.drawAnim) {
      spr.siegeworkshops.forEach((sw) => {
        window.SiegeWorkshopArt.drawAnim(ctx, sw, bx, by, sc, t, P, env);
      });
    }
    if (spr.archeryranges && spr.archeryranges.length && window.ArcheryRangeArt && window.ArcheryRangeArt.drawAnim) {
      spr.archeryranges.forEach((ar) => {
        window.ArcheryRangeArt.drawAnim(ctx, ar, bx, by, sc, t, P, env);
      });
    }
    if (spr.castles && spr.castles.length && window.CastleArt && window.CastleArt.drawAnim) {
      spr.castles.forEach((cs) => {
        window.CastleArt.drawAnim(ctx, cs, bx, by, sc, t, P, env);
      });
    }
    if (spr.lyceums && spr.lyceums.length && window.LyceumArt && window.LyceumArt.drawAnim) {
      spr.lyceums.forEach((ly) => {
        window.LyceumArt.drawAnim(ctx, ly, bx, by, sc, t, P, env);
      });
    }
    if (spr.goldmines && spr.goldmines.length && window.GoldmineArt && window.GoldmineArt.drawAnim) {
      spr.goldmines.forEach((gm) => {
        window.GoldmineArt.drawAnim(ctx, gm, bx, by, sc, t, P, env);
      });
    }
    if (spr.tradingposts && spr.tradingposts.length && window.TradingPostArt && window.TradingPostArt.drawAnim) {
      spr.tradingposts.forEach((tp) => {
        window.TradingPostArt.drawAnim(ctx, tp, bx, by, sc, t, P, env);
      });
    }
    if (spr.storehouses && spr.storehouses.length && window.StorehouseArt && window.StorehouseArt.drawAnim) {
      spr.storehouses.forEach((sh) => {
        window.StorehouseArt.drawAnim(ctx, sh, bx, by, sc, t, P, env);
      });
    }
    if (spr.shops && spr.shops.length && window.ShopArt && window.ShopArt.drawAnim) {
      spr.shops.forEach((sp) => {
        window.ShopArt.drawAnim(ctx, sp, bx, by, sc, t, P, env);
      });
    }
    if (spr.cityhalls && spr.cityhalls.length && window.CityHallArt && window.CityHallArt.drawAnim) {
      spr.cityhalls.forEach((ch) => {
        window.CityHallArt.drawAnim(ctx, ch, bx, by, sc, t, P, env);
      });
    }
    if (spr.monuments && spr.monuments.length && window.MonumentArt && window.MonumentArt.drawAnim) {
      spr.monuments.forEach((mn) => {
        window.MonumentArt.drawAnim(ctx, mn, bx, by, sc, t, P, env);
      });
    }
    if (spr.couriers && spr.couriers.length && window.CourierArt && window.CourierArt.drawAnim) {
      spr.couriers.forEach((cr) => {
        window.CourierArt.drawAnim(ctx, cr, bx, by, sc, t, P, env);
      });
    }
    if (spr.buildershuts && spr.buildershuts.length && window.BuildersHutArt && window.BuildersHutArt.drawAnim) {
      spr.buildershuts.forEach((bh) => {
        window.BuildersHutArt.drawAnim(ctx, bh, bx, by, sc, t, P, env);
      });
    }
    if (spr.farms && spr.farms.length && window.FarmArt && window.FarmArt.drawAnim) {
      spr.farms.forEach((fm) => {
        window.FarmArt.drawAnim(ctx, fm, bx, by, sc, t, P, env);
      });
    }
    spr.mill.forEach((mm) => {
      const c = P(bx + mm[0] * sc, by + mm[1] * sc, mm[2] * sc);
      ctx.save(); ctx.translate(c[0], c[1]);
      const a0 = t * 1.2;
      for (let i = 0; i < 4; i++) {
        const a = a0 + i * Math.PI / 2;
        const ex = Math.cos(a) * 24 * sc * 0.75, ey = Math.sin(a) * 24 * sc;
        ctx.strokeStyle = '#5d4027'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(ex, ey); ctx.stroke();
        const px = -Math.sin(a) * 4 * sc * 0.75, py = Math.cos(a) * 4 * sc;
        ctx.fillStyle = 'rgba(245,238,220,0.92)';
        ctx.beginPath(); ctx.moveTo(ex * 0.25, ey * 0.25); ctx.lineTo(ex, ey); ctx.lineTo(ex + px, ey + py); ctx.lineTo(ex * 0.25 + px, ey * 0.25 + py); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(90,60,30,0.5)'; ctx.lineWidth = 0.5; ctx.stroke();
      }
      ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, 7); ctx.fill();
      ctx.restore();
    });
    spr.fire.forEach((f, i) => {
      const c = P(bx + f[0] * sc, by + f[1] * sc, f[2] * sc);
      for (let k = 0; k < 3; k++) {
        const fh = (8 + Math.sin(t * 11 + i * 3 + k * 2) * 2.5) * (1 - k * 0.25);
        const fx = c[0] + (k - 1) * 2.2;
        ctx.fillStyle = k === 1 ? 'rgba(255,220,90,0.95)' : 'rgba(255,120,30,0.85)';
        ctx.beginPath(); ctx.moveTo(fx - 2.5, c[1]); ctx.quadraticCurveTo(fx + Math.sin(t * 7 + k) * 1.5, c[1] - fh * 1.6, fx + 2.5, c[1]); ctx.fill();
      }
      const g = ctx.createRadialGradient(c[0], c[1] - 3, 0, c[0], c[1] - 3, 18);
      g.addColorStop(0, 'rgba(255,170,60,' + (0.28 + Math.sin(t * 9 + i) * 0.06) + ')'); g.addColorStop(1, 'rgba(255,120,30,0)');
      ctx.fillStyle = g; ctx.fillRect(c[0] - 18, c[1] - 21, 36, 36);
    });
    spr.glow.forEach((gl, i) => {
      const c = P(bx + gl.x * sc, by + gl.y * sc, gl.z * sc);
      const r = gl.r * (1 + Math.sin(t * 6 + i) * 0.12);
      const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], r);
      g.addColorStop(0, 'rgba(' + gl.col + ',0.45)'); g.addColorStop(1, 'rgba(' + gl.col + ',0)');
      ctx.fillStyle = g; ctx.fillRect(c[0] - r, c[1] - r, r * 2, r * 2);
    });
  }

  A.buildingSprite = buildingSprite;
  A.cropSprite = cropSprite;
  A.drawBuildingAnim = drawAnimated;
  A.invalidateBuildingIcon = function (type) {
    const pref = 'bld' + (type || '');
    for (const k of Array.from(T.iconCache.keys())) if (k.indexOf(pref) === 0) T.iconCache.delete(k);
  };
  A.buildingIcon = function (type, civColor) {
    return T.makeIcon('bld' + type + civColor, 96, function (ctx, s) {
      ctx.fillStyle = '#3b2f22'; T.roundRect(ctx, 0, 0, s, s, 10); ctx.fill();
      if (type === 'storehouse' && window.StorehouseArt && window.StorehouseArt.drawSpriteIcon && window.StorehouseArt.hasIllustratedSprite && window.StorehouseArt.hasIllustratedSprite()) {
        if (window.StorehouseArt.drawSpriteIcon(ctx, s)) return;
      }
      const spr = buildingSprite(type, 5, civColor);
      const sc = type === 'cityhall' ? 0.44 : type === 'castle' ? 0.56 : type === 'monument' ? 0.68 : type === 'storehouse' ? 0.65 : type === 'shop' ? 0.68 : type === 'courier' ? 0.66 : type === 'buildershut' ? 0.68 : type === 'farm' ? 0.43 : type === 'goldmine' ? 0.65 : type === 'siegeworkshop' ? 0.64 : type === 'archeryrange' ? 0.65 : type === 'lyceum' ? 0.66 : type === 'tradingpost' ? 0.64 : type === 'stable' ? 0.56 : type === 'quarry' ? 0.56 : type === 'alliancecenter' ? 0.45 : type === 'academy' ? 0.54 : type === 'hospital' ? 0.54 : type === 'scoutcamp' ? 0.49 : type === 'barracks' ? 0.44 : type === 'watchtower' ? 0.49 : type === 'tavern' ? 0.45 : type === 'lumbermill' ? 0.56 : 0.62;
      const oxShift = type === 'alliancecenter' ? -4.5 : type === 'quarry' ? -1.5 : type === 'stable' ? 1.0 : type === 'goldmine' ? 1.0 : type === 'farm' ? 0 : 0;
      const oy = type === 'cityhall' ? s * 0.80 : type === 'castle' ? s * 0.80 : type === 'monument' ? s * 0.80 : type === 'storehouse' ? s * 0.77 : type === 'shop' ? s * 0.78 : type === 'courier' ? s * 0.78 : type === 'buildershut' ? s * 0.77 : type === 'farm' ? s * 0.73 : type === 'goldmine' ? s * 0.78 : type === 'siegeworkshop' ? s * 0.77 : type === 'archeryrange' ? s * 0.77 : type === 'lyceum' ? s * 0.76 : type === 'tradingpost' ? s * 0.77 : type === 'stable' ? s * 0.79 : type === 'quarry' ? s * 0.77 : type === 'alliancecenter' ? s * 0.82 : type === 'academy' ? s * 0.81 : type === 'hospital' ? s * 0.80 : type === 'scoutcamp' ? s * 0.78 : type === 'barracks' ? s * 0.78 : type === 'watchtower' ? s * 0.87 : type === 'tavern' ? s * 0.77 : type === 'lumbermill' ? s * 0.74 : s * 0.78;
      ctx.drawImage(spr.canvas, s / 2 + oxShift - spr.ox * sc, oy - spr.oy * sc, spr.w * sc, spr.h * sc);
      if ((spr.sawmills && spr.sawmills.length) || (spr.taverns && spr.taverns.length) || (spr.watchtowers && spr.watchtowers.length) || (spr.barracks && spr.barracks.length) || (spr.scoutcamps && spr.scoutcamps.length) || (spr.hospitals && spr.hospitals.length) || (spr.academies && spr.academies.length) || (spr.alliancecenters && spr.alliancecenters.length) || (spr.quarries && spr.quarries.length) || (spr.stables && spr.stables.length) || (spr.siegeworkshops && spr.siegeworkshops.length) || (spr.archeryranges && spr.archeryranges.length) || (spr.castles && spr.castles.length) || (spr.lyceums && spr.lyceums.length) || (spr.goldmines && spr.goldmines.length) || (spr.tradingposts && spr.tradingposts.length) || (spr.storehouses && spr.storehouses.length) || (spr.shops && spr.shops.length) || (spr.cityhalls && spr.cityhalls.length) || (spr.monuments && spr.monuments.length) || (spr.couriers && spr.couriers.length) || (spr.buildershuts && spr.buildershuts.length) || (spr.farms && spr.farms.length) || (spr.mill && spr.mill.length)) {
        ctx.save();
        ctx.translate(s / 2 + oxShift, oy);
        drawAnimated(ctx, spr, 0, 0, sc, 0.35);
        ctx.restore();
      }
    });
  };
  A.emblem = emblem;
  A.cityProps = { tbox: tbox, tgable: tgable, tpyramid: tpyramid, ttower: ttower, sign: sign, banner: banner, barrel: barrel, crate: crate, sack: sack, tent: tent, horse: horse, fence: fence, stall: stall, logpile: logpile, stoneblocks: stoneblocks, well: well, lamp: lamp, flowerbed: flowerbed, haystack: haystack, cartProp: cartProp, M: M, wallTex: wallTex, poly: poly, seg: seg };
  // иконки зданий пересчитать с новой графикой
  for (const k of Array.from(T.iconCache.keys())) if (k.indexOf('bld') === 0) T.iconCache.delete(k);
})();
