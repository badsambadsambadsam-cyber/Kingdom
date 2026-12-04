/*
 * Королевства — вид города (изометрия, canvas).
 */
(function () {
  'use strict';
  const D = window.GameData;
  const A = window.Art;
  const TW = 64, TH = 32;
  const G0 = -6, G1 = 38; // диапазон клеток земли

  // расположение зданий (центр в клетках сетки 32×32, стена по периметру 2..30, ворота (30,16))
  const SLOTS = {
    cityhall: [16, 16], academy: [10.5, 9], alliancecenter: [14.5, 6.5], tavern: [7, 12.5], lyceum: [6.5, 6.5],
    monument: [8.5, 15], courier: [12.2, 11.2], castle: [21, 6], barracks: [24.5, 6.2], archeryrange: [27.2, 9.2], stable: [21.2, 10],
    siegeworkshop: [27.2, 12.6], blacksmith: [24.3, 10.4], shop: [21.6, 13.6], watchtower: [27.6, 18.8], storehouse: [22.5, 21.3],
    tradingpost: [26.4, 22], scoutcamp: [27.2, 26.6], buildershut: [12.4, 20.3],
    hospital: [[20.6, 25.2], [23.6, 25.2], [20.6, 28.1], [23.6, 28.1]],
    farm: [[4.6, 19.2], [7.6, 19.2], [4.6, 22.2], [7.6, 22.2]],
    lumbermill: [[10.6, 19.2], [10.6, 22.2], [4.6, 25.2], [7.6, 25.2]],
    quarry: [[10.6, 25.2], [4.6, 28.1], [7.6, 28.1], [10.6, 28.1]],
    goldmine: [[14, 24.2], [17.6, 24.2], [14, 27.6], [17.6, 27.6]]
  };
  const SIZE = { cityhall: 3.2, castle: 2.8, monument: 1.4, courier: 1.3, shop: 1.4, buildershut: 1.2, watchtower: 1.2, blacksmith: 1.6, scoutcamp: 1.8 };
  const HEIGHT = { cityhall: 140, castle: 85, watchtower: 136, academy: 134, monument: 85, alliancecenter: 130, lumbermill: 68, quarry: 92, tavern: 86, barracks: 92, scoutcamp: 88, hospital: 94 };
  function sizeOf(t) { return SIZE[t] || 2; }
  function slotPos(t, n) { const s = SLOTS[t]; if (!s) return null; return Array.isArray(s[0]) ? s[(n || 1) - 1] : s; }

  // дороги
  const ROAD = new Set(), ROADSEG = [];
  function road(x0, y0, x1, y1) { ROADSEG.push([x0, y0, x1, y1]); for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) ROAD.add(x + ',' + y); }
  road(19, 16, 31, 16); road(3, 16, 13, 16); road(16, 3, 16, 13); road(16, 19, 16, 22);
  road(13, 13, 19, 13); road(13, 19, 19, 19); road(13, 13, 13, 19); road(19, 13, 19, 19);
  road(3, 16, 3, 29); road(3, 29, 15, 29); road(19, 22, 19, 29); road(19, 22, 29, 22);
  road(31, 16, 38, 16); // дорога от ворот
  // маршруты прохожих (по дорогам), повозки въезжают снаружи через ворота
  const WALKPATHS = [
    [[31, 16], [19, 16], [19, 13], [16, 13], [16, 3]],
    [[3, 16], [13, 16], [13, 19], [16, 19], [16, 22], [19, 22], [29, 22]],
    [[3, 29], [3, 16], [13, 16], [13, 13], [19, 13], [19, 16], [31, 16]],
    [[15, 29], [3, 29], [3, 16]],
    [[19, 29], [19, 22], [16, 22], [16, 19], [19, 19], [19, 16], [31, 16]],
    [[16, 3], [16, 13], [13, 13], [13, 16], [3, 16], [3, 24]],
    [[29, 22], [19, 22], [19, 19], [13, 19], [13, 13], [16, 13], [16, 6]]
  ];
  const CARTPATHS = [
    [[38.5, 16], [19, 16], [19, 22], [24, 22]],
    [[38.5, 16], [19, 16], [19, 13], [13, 13], [13, 16], [3, 16], [3, 22]],
    [[38.5, 16], [19, 16], [19, 22], [19, 27]],
    [[24, 22], [19, 22], [19, 16], [38.5, 16]],
    [[3, 22], [3, 16], [13, 16], [13, 13], [19, 13], [19, 16], [38.5, 16]],
    [[5, 29], [3, 29], [3, 16], [13, 16], [13, 19], [19, 19], [19, 16], [38.5, 16]]
  ];
  const PATROLS = [
    [[31, 16], [19, 16], [19, 13], [13, 13], [13, 19], [19, 19], [19, 16], [31, 16]],
    [[16, 3], [16, 13], [19, 13], [19, 22], [29, 22]],
    [[29, 22], [19, 22], [19, 16], [31, 16]],
    [[3, 29], [3, 16], [13, 16], [13, 13], [16, 13], [16, 3]]
  ];

  const City = {
    cam: { x: 0, y: 560, z: 1 },
    ground: null, wallFront: null, wallTier: -1, civColor: null,
    particles: [], walkers: [], clouds: [], sparks: [], birds: [],
    hover: null,
    bubbles: [],
    effects: [],
    _t: 0
  };
  const PE = window.People;
  let SEQ = 1;

  function iso(gx, gy) { return [(gx - gy) * TW / 2, (gx + gy) * TH / 2]; }
  City.iso = iso;

  /* ---------------------- земля и стена (кэш) ---------------------- */
  const ORX = (G1 - G0) * TW / 2 + 40, ORY = -G0 * 2 * TH / 2 + 120; // смещение начала координат в кэше
  const CW = (G1 - G0) * TW + 80, CH = (G1 - G0) * TH + 240;
  function riverX(gy) { return -3 - Math.sin(gy * 0.5) * 1.1 - Math.sin(gy * 0.17) * 0.8; }
  function isRiver(gx, gy) { return gx < 0 && Math.abs(gx - riverX(gy)) < 1.7; }
  // бесшовные фактуры травы и грунта
  function texTile(kind) {
    const S = 192, c = document.createElement('canvas'); c.width = S; c.height = S;
    const g = c.getContext('2d');
    const r = A.rnd(A.hash('tex' + kind));
    const base = { lawn: '#7cab55', wild: '#6b9a46', dirt: '#cfb47e', stone: '#b7b0a0', field: '#8a6a3c' }[kind];
    g.fillStyle = base; g.fillRect(0, 0, S, S);
    const dot = (x, y, f) => { for (const dx of [0, -S, S]) for (const dy of [0, -S, S]) f(x + dx, y + dy); };
    // мягкие пятна
    for (let i = 0; i < 26; i++) {
      const x = r() * S, y = r() * S, rr = 10 + r() * 30, k = (r() - 0.5) * 0.16;
      dot(x, y, (xx, yy) => { const gr = g.createRadialGradient(xx, yy, 0, xx, yy, rr); gr.addColorStop(0, A.shade(base, k) + 'aa'); gr.addColorStop(1, A.shade(base, k) + '00'); g.fillStyle = gr; g.fillRect(xx - rr, yy - rr, rr * 2, rr * 2); });
    }
    if (kind === 'lawn' || kind === 'wild') {
      for (let i = 0; i < (kind === 'wild' ? 520 : 380); i++) {
        const x = r() * S, y = r() * S, h = 2 + r() * 4, k = (r() - 0.45) * 0.4;
        g.strokeStyle = A.shade(base, k); g.lineWidth = 0.9;
        dot(x, y, (xx, yy) => { g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + (r() - 0.5) * 2, yy - h); g.stroke(); });
      }
      for (let i = 0; i < (kind === 'wild' ? 10 : 5); i++) { const x = r() * S, y = r() * S; g.fillStyle = ['#f3efe4', '#f1d24a', '#e8869a', '#b58ae8'][Math.floor(r() * 4)]; dot(x, y, (xx, yy) => { g.beginPath(); g.arc(xx, yy, 1.1, 0, 7); g.fill(); }); }
    } else if (kind === 'dirt') {
      for (let i = 0; i < 260; i++) { const x = r() * S, y = r() * S, rr = 0.6 + r() * 1.8; g.fillStyle = r() < 0.5 ? 'rgba(110,85,50,0.35)' : 'rgba(255,245,215,0.35)'; dot(x, y, (xx, yy) => { g.beginPath(); g.ellipse(xx, yy, rr * 1.4, rr, 0, 0, 7); g.fill(); }); }
    } else if (kind === 'stone') {
      // брусчатка в изометрии
      g.strokeStyle = 'rgba(70,65,55,0.45)'; g.lineWidth = 1;
      for (let i = -S; i < S * 2; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S / 2); g.stroke(); g.beginPath(); g.moveTo(i, S); g.lineTo(i + S, S / 2); g.stroke(); }
      for (let i = 0; i < 160; i++) { const x = r() * S, y = r() * S; g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)'; dot(x, y, (xx, yy) => g.fillRect(xx, yy, 6, 3)); }
    }
    return g.createPattern(c, 'repeat');
  }
  function gpoly(ctx, pts) { ctx.beginPath(); pts.forEach((q, i) => { const p = iso(q[0], q[1]); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath(); }
  function grect(ctx, x0, y0, x1, y1) { gpoly(ctx, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]); }
  function buildGround(tier, civColor) {
    const c = document.createElement('canvas'); c.width = CW; c.height = CH;
    const ctx = c.getContext('2d');
    ctx.translate(ORX, ORY);
    const r = A.rnd(A.hash('ground'));
    ctx.fillStyle = texTile('wild'); ctx.fillRect(-ORX, -ORY, CW, CH);
    // крупные пятна: луга, кусты, тень холмов
    for (let i = 0; i < 90; i++) {
      const gx = G0 + r() * (G1 - G0), gy = G0 + r() * (G1 - G0);
      if (gx > 1 && gx < 31 && gy > 1 && gy < 31) continue;
      const p = iso(gx, gy), rr = 60 + r() * 140, k = r();
      const col = k < 0.4 ? '120,150,60' : k < 0.75 ? '70,110,45' : '180,165,90';
      const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], rr); g.addColorStop(0, 'rgba(' + col + ',0.28)'); g.addColorStop(1, 'rgba(' + col + ',0)');
      ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(1, 0.55); ctx.translate(-p[0], -p[1]); ctx.fillStyle = g; ctx.fillRect(p[0] - rr, p[1] - rr, rr * 2, rr * 2); ctx.restore();
    }
    // поля за стеной
    [[32.5, 3, 37, 9.5, '#c9a64a'], [32.5, 20, 37.5, 27, '#8aa24a'], [8, 32.5, 14, 37.5, '#d8b85a'], [20, 32.5, 28, 37, '#a0a84a'], [-5, 31.5, 0, 37, '#c9a64a']].forEach((f, i) => {
      ctx.fillStyle = texTile('field'); grect(ctx, f[0], f[1], f[2], f[3]); ctx.fill();
      const along = i % 2 ? 'x' : 'y';
      for (let k = 0.3; k < (along === 'x' ? f[3] - f[1] : f[2] - f[0]); k += 0.42) {
        const a = along === 'x' ? iso(f[0] + 0.15, f[1] + k) : iso(f[0] + k, f[1] + 0.15), b = along === 'x' ? iso(f[2] - 0.15, f[1] + k) : iso(f[0] + k, f[3] - 0.15);
        ctx.strokeStyle = A.shade(f[4], -0.25); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        ctx.strokeStyle = f[4]; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(a[0], a[1] - 2); ctx.lineTo(b[0], b[1] - 2); ctx.stroke();
        ctx.strokeStyle = A.shade(f[4], 0.3); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(a[0], a[1] - 3.5); ctx.lineTo(b[0], b[1] - 3.5); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(90,70,40,0.6)'; ctx.lineWidth = 2; grect(ctx, f[0], f[1], f[2], f[3]); ctx.stroke();
    });
    // газон внутри стен
    ctx.fillStyle = texTile('lawn'); grect(ctx, 2, 2, 30, 30); ctx.fill();
    // река
    const pts = []; for (let gy = G0 - 2; gy <= G1 + 2; gy += 0.5) pts.push(iso(riverX(gy), gy));
    const stroke = (w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath(); pts.forEach((p, i) => { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke(); };
    stroke(150, 'rgba(90,120,60,0.35)'); stroke(122, '#d8c690'); stroke(104, '#4f8ec2'); stroke(80, '#3f7bb3'); stroke(46, '#356aa0');
    ctx.globalAlpha = 0.5; stroke(108, 'rgba(255,255,255,0)'); ctx.globalAlpha = 1;
    for (let i = 0; i < 140; i++) { const k = Math.floor(r() * pts.length), p = pts[k]; ctx.strokeStyle = 'rgba(255,255,255,' + (0.1 + r() * 0.2) + ')'; ctx.lineWidth = 1.4; const ox = (r() - 0.5) * 70; ctx.beginPath(); ctx.moveTo(p[0] + ox - 8, p[1] + (r() - 0.5) * 30); ctx.quadraticCurveTo(p[0] + ox, p[1] - 3 + (r() - 0.5) * 30, p[0] + ox + 8, p[1] + (r() - 0.5) * 30); ctx.stroke(); }
    // дороги: обочина, полотно, колеи
    const dirt = texTile('dirt');
    ROADSEG.forEach((sg) => { ctx.fillStyle = 'rgba(80,65,35,0.32)'; grect(ctx, Math.min(sg[0], sg[2]) - 0.72, Math.min(sg[1], sg[3]) - 0.72, Math.max(sg[0], sg[2]) + 0.72, Math.max(sg[1], sg[3]) + 0.72); ctx.fill(); });
    ROADSEG.forEach((sg) => { ctx.fillStyle = dirt; grect(ctx, Math.min(sg[0], sg[2]) - 0.56, Math.min(sg[1], sg[3]) - 0.56, Math.max(sg[0], sg[2]) + 0.56, Math.max(sg[1], sg[3]) + 0.56); ctx.fill(); });
    ROADSEG.forEach((sg) => {
      const ax = sg[0] !== sg[2];
      [-0.2, 0.2].forEach((o) => {
        const a = ax ? iso(Math.min(sg[0], sg[2]), sg[1] + o) : iso(sg[0] + o, Math.min(sg[1], sg[3])), b = ax ? iso(Math.max(sg[0], sg[2]), sg[1] + o) : iso(sg[0] + o, Math.max(sg[1], sg[3]));
        ctx.strokeStyle = 'rgba(110,85,50,0.22)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      });
    });
    // площадь у ратуши — брусчатка с бордюром
    ctx.fillStyle = 'rgba(60,55,45,0.4)'; grect(ctx, 12.2, 12.2, 19.8, 19.8); ctx.fill();
    ctx.fillStyle = texTile('stone'); grect(ctx, 12.4, 12.4, 19.6, 19.6); ctx.fill();
    ctx.strokeStyle = '#8f887a'; ctx.lineWidth = 3; grect(ctx, 12.4, 12.4, 19.6, 19.6); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1; grect(ctx, 12.6, 12.6, 19.4, 19.4); ctx.stroke();
    // тень у подножия стен (изнутри)
    const wallShadow = (x0, y0, x1, y1) => { ctx.fillStyle = 'rgba(30,40,20,0.18)'; grect(ctx, x0, y0, x1, y1); ctx.fill(); };
    wallShadow(2, 2, 30, 2.9); wallShadow(2, 2, 2.9, 30);
    // деревья снаружи
    const prims = [];
    for (let gx = G0; gx <= G1; gx++) for (let gy = G0; gy <= G1; gy++) {
      const inside = gx >= 1 && gx <= 31 && gy >= 1 && gy <= 31;
      if (inside || isRiver(gx, gy) || Math.abs(gx - riverX(gy)) < 2.6) continue;
      if (ROAD.has(gx + ',' + gy) || (gy >= 15 && gy <= 17 && gx > 30)) continue;
      if ((gx >= 32 && gx <= 37.5 && ((gy >= 3 && gy <= 9.5) || (gy >= 20 && gy <= 27))) || (gy >= 32 && ((gx >= 8 && gx <= 14) || (gx >= 20 && gx <= 28) || (gx >= -5 && gx <= 0)))) continue;
      const n = A.hash('t' + gx + ':' + gy) / 4294967296;
      const dense = Math.sin(gx * 0.23 + 1) * Math.cos(gy * 0.19) > 0.2;
      if (n < (dense ? 0.5 : 0.08)) {
        const tx = gx + (n - 0.2) * 0.6, ty = gy + (n * 3 % 1 - 0.5) * 0.6;
        const kind = n * 10 % 3 < 1.2 ? 'pine' : n * 10 % 3 < 1.5 ? 'birch' : 'round';
        prims.push({ d: tx + ty, z: 0, draw: function (cx) { const p = iso(tx, ty); A.mapTree(cx, p[0], p[1], 1.15 + n * 0.8, ['#2f6b33', '#3b7d3a', '#447f2f', '#4f8a3a'][Math.floor(n * 40) % 4], kind, A.rnd(A.hash('tr' + tx))); } });
      }
    }
    // задняя стена
    wallPrims(tier, civColor, 'back').forEach((q) => prims.push(q));
    A.renderPrims(ctx, prims);
    return c;
  }
  /* ---------------------- стены и ворота ---------------------- */
  const CP = A.cityProps;
  function stakeRun(x0, y0, x1, y1, h, col) {
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    return { d: mx + my, z: 0, draw: function (ctx) {
      const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 0.16));
      for (let i = 0; i <= n; i++) {
        const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
        const hh = h + ((i * 37) % 5) - 2;
        const a = A.P(x, y, 0), b = A.P(x, y, hh);
        ctx.strokeStyle = A.shade(col, -0.25); ctx.lineWidth = 5.2; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1] + 3); ctx.stroke();
        ctx.strokeStyle = A.shade(col, 0.08); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(a[0] - 1, a[1]); ctx.lineTo(b[0] - 1, b[1] + 3); ctx.stroke();
        ctx.fillStyle = A.shade(col, 0.28); ctx.beginPath(); ctx.moveTo(b[0] - 2.6, b[1] + 3); ctx.lineTo(b[0], b[1] - 4); ctx.lineTo(b[0] + 2.6, b[1] + 3); ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(50,30,12,0.7)'; ctx.lineWidth = 2;
      [h * 0.3, h * 0.72].forEach((z) => { const a = A.P(x0, y0, z), b = A.P(x1, y1, z); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
    } };
  }
  function woodTower(x, y, h, civ) {
    return { d: x + y, z: 0, draw: function (ctx) {
      ctx.strokeStyle = '#5d4027'; ctx.lineWidth = 3;
      [[-0.3, -0.3], [0.3, -0.3], [0.3, 0.3], [-0.3, 0.3]].forEach((c) => { const a = A.P(x + c[0], y + c[1], 0), b = A.P(x + c[0] * 0.8, y + c[1] * 0.8, h); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
      ctx.lineWidth = 1.4; [[-0.3, 0.3, 0.3, 0.3], [0.3, -0.3, 0.3, 0.3]].forEach((q) => { const a = A.P(x + q[0], y + q[1], 4), b = A.P(x + q[2] * 0.85, y + q[3] * 0.85, h * 0.6); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
      CP.tbox(x, y, h, 0.7, 0.7, 7, '#8a5a30', { tex: 'plank', plinth: false }).draw(ctx);
      A.pyramid(x, y, h + 14, 0.86, 0.86, 13, '#7a4a2a').draw(ctx);
      ctx.strokeStyle = '#3a2416'; ctx.lineWidth = 1.6; [[-0.34, 0.34], [0.34, 0.34], [0.34, -0.34]].forEach((c) => { const a = A.P(x + c[0], y + c[1], h + 7), b = A.P(x + c[0], y + c[1], h + 14); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
    } };
  }
  function stoneTower(x, y, h, tier, civ, r) {
    const col = tier === 2 ? '#d8d0c0' : '#a7a092';
    const out = [CP.ttower(x, y, 0, r || 0.46, h, col, { battle: false, win: true }), A.cone(x, y, h, (r || 0.46) + 0.1, 20 + tier * 4, A.shade(civ, -0.1), { tip: tier === 2 ? '#ffd54a' : null })];
    out[1].d = out[0].d; out[1].z = 50;
    return out;
  }
  function wallPrims(tier, civ, part) {
    const out = [];
    const L = 2, R = 30;
    const isFront = (x, y) => x >= R - 0.01 || y >= R - 0.01;
    const want = (x, y) => (part === 'front') === isFront(x, y);
    const H = tier === 0 ? 17 : 15 + tier * 4;
    const col = tier === 2 ? '#d8d0c0' : '#a7a092';
    const seg = (x0, y0, x1, y1) => {
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      if (!want(mx, my)) return;
      if (tier === 0) out.push(stakeRun(x0, y0, x1, y1, H, '#8a5a30'));
      else {
        const ax = y0 === y1;
        const b = CP.tbox(mx, my, 0, ax ? Math.abs(x1 - x0) + 0.02 : 0.5, ax ? 0.5 : Math.abs(y1 - y0) + 0.02, H, col, { tex: 'stone', battle: true, plinth: false, top: A.shade(col, 0.15), trim: tier === 2 ? '#d4a017' : null });
        out.push(b);
      }
    };
    for (let i = L; i < R; i++) {
      seg(i, L, i + 1, L); seg(L, i, L, i + 1);
      seg(i, R, i + 1, R);
      if (!(i >= 15 && i <= 16)) seg(R, i, R, i + 1);
    }
    const towers = [[L, L], [R, L], [L, R], [R, R], [L, 9], [L, 23], [9, L], [23, L], [R, 9], [R, 23], [9, R], [23, R]];
    towers.forEach((t) => {
      if (!want(t[0], t[1])) return;
      if (tier === 0) out.push(woodTower(t[0], t[1], 26, civ));
      else stoneTower(t[0], t[1], H + 14, tier, civ).forEach((q) => out.push(q));
    });
    if (part === 'front') gatePrims(tier, civ, H).forEach((q) => out.push(q));
    return out;
  }
  // надвратная башня: две башни, арка с решёткой, открытые створки, знамя
  function gatePrims(tier, civ, H) {
    const out = [];
    const x = 30;
    if (tier === 0) {
      out.push(woodTower(x, 14.6, 30, civ), woodTower(x, 17.4, 30, civ));
      out.push({ d: x + 16 + 0.2, z: 30, draw: function (ctx) {
        CP.tbox(x, 16, 24, 0.5, 2.1, 6, '#8a5a30', { tex: 'plank', plinth: false }).draw(ctx);
        doors(ctx, x, 24, '#7a4a22');
        bannerAt(ctx, x + 0.26, 16, 22, civ);
      } });
      return out;
    }
    const col = tier === 2 ? '#d8d0c0' : '#a7a092';
    stoneTower(x, 14.5, H + 22, tier, civ, 0.56).forEach((q) => out.push(q));
    stoneTower(x, 17.5, H + 22, tier, civ, 0.56).forEach((q) => out.push(q));
    out.push({ d: x + 16 + 0.3, z: 40, draw: function (ctx) {
      CP.tbox(x, 16, H - 2, 0.7, 2.1, 12, col, { tex: 'stone', battle: true, plinth: false, trim: tier === 2 ? '#d4a017' : null }).draw(ctx);
      // свод арки
      const pt = (a, z) => [x + 0.351, 16 + a, z];
      const arc = []; for (let i = 0; i <= 12; i++) { const k = Math.PI * i / 12; arc.push(pt(Math.cos(k) * 0.95, H - 2 + Math.sin(k) * 6)); }
      CP.poly(ctx, [pt(0.95, H - 2), pt(1.05, H - 2), pt(1.05, H + 7)].concat(arc.reverse()).concat([pt(-1.05, H + 7), pt(-1.05, H - 2), pt(-0.95, H - 2)]), A.shade(col, -0.1));
      // решётка
      ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 1.4;
      for (let k = -0.8; k <= 0.8; k += 0.2) { const a = A.P(x + 0.36, 16 + k, H + 4), b = A.P(x + 0.36, 16 + k, H - 3); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); const tip = A.P(x + 0.36, 16 + k, H - 5); ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(tip[0], tip[1]); ctx.stroke(); }
      const hb = A.P(x + 0.36, 15.1, H + 1), hc = A.P(x + 0.36, 16.9, H + 1); ctx.beginPath(); ctx.moveTo(hb[0], hb[1]); ctx.lineTo(hc[0], hc[1]); ctx.stroke();
      doors(ctx, x, H - 2, '#6a4420');
      bannerAt(ctx, x + 0.36, 16, H + 9, civ);
      // факелы
      [15.05, 16.95].forEach((y) => { const p = A.P(x + 0.4, y, H - 6); ctx.fillStyle = '#3a2416'; ctx.fillRect(p[0] - 1, p[1] - 4, 2, 8); ctx.fillStyle = '#ffb040'; ctx.beginPath(); ctx.ellipse(p[0], p[1] - 6, 2.4, 3.6, 0, 0, 7); ctx.fill(); });
    } });
    return out;
  }
  function doors(ctx, x, h, col) {
    // створки распахнуты внутрь (к городу): видны вдоль боковых стен прохода
    [[15.05, -1], [16.95, 1]].forEach((d) => {
      const y = d[0];
      CP.poly(ctx, [[x + 0.35, y, 0], [x - 0.35, y - d[1] * 0.05, 0], [x - 0.35, y - d[1] * 0.05, h - 2], [x + 0.35, y, h - 2]], A.shade(col, d[1] > 0 ? -0.2 : 0.05));
      ctx.strokeStyle = 'rgba(30,20,10,0.6)'; ctx.lineWidth = 0.8;
      for (let k = 0.2; k < 0.7; k += 0.17) { const a = A.P(x + 0.35 - k, y, 0), b = A.P(x + 0.35 - k, y, h - 2); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    });
  }
  function bannerAt(ctx, x, y, z, civ) {
    const a = A.P(x, y - 0.3, z), b = A.P(x, y + 0.3, z);
    ctx.fillStyle = civ; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(b[0], b[1] + 22); ctx.lineTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 28); ctx.lineTo(a[0], a[1] + 22); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#d4a017'; ctx.lineWidth = 1.2; ctx.stroke();
    A.sym(ctx, 'crown', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 11, 11, '#f3d27a');
  }
  function buildWallFront(tier, civColor) {
    const c = document.createElement('canvas'); c.width = CW; c.height = CH;
    const ctx = c.getContext('2d');
    ctx.translate(ORX, ORY);
    A.renderPrims(ctx, wallPrims(tier, civColor, 'front'));
    return c;
  }
  function insideTrees() {
    const out = [];
    const occupied = (gx, gy) => {
      if (ROAD.has(Math.round(gx) + ',' + Math.round(gy))) return true;
      for (const t in SLOTS) {
        const list = Array.isArray(SLOTS[t][0]) ? SLOTS[t] : [SLOTS[t]];
        const s = sizeOf(t) / 2 + 1.0;
        for (const q of list) if (Math.abs(q[0] - gx) < s && Math.abs(q[1] - gy) < s) return true;
      }
      return false;
    };
    const nearRoad = (gx, gy) => ROAD.has((gx + 1) + ',' + gy) || ROAD.has((gx - 1) + ',' + gy) || ROAD.has(gx + ',' + (gy + 1)) || ROAD.has(gx + ',' + (gy - 1));
    const taken = [];
    for (let gx = 3; gx < 30; gx++) for (let gy = 3; gy < 30; gy++) {
      const n = A.hash('in' + gx + ':' + gy) / 4294967296;
      if (occupied(gx, gy)) continue;
      if (taken.some((q) => Math.abs(q[0] - gx) < 1.2 && Math.abs(q[1] - gy) < 1.2)) continue;
      if (nearRoad(gx, gy) && n < 0.55) {
        out.push({ x: gx, y: gy, cottage: Math.floor(n * 40) % 4, axis: ROAD.has((gx + 1) + ',' + gy) || ROAD.has((gx - 1) + ',' + gy) ? 'y' : 'x' });
        taken.push([gx, gy]);
        continue;
      }
      if (n > 0.2) continue;
      const x = gx + (n * 7 % 1 - 0.5) * 0.5, y = gy + (n * 13 % 1 - 0.5) * 0.5;
      out.push({ x: x, y: y, kind: n < 0.09 ? 'pine' : 'round', s: 0.6 + n * 2 });
    }
    return out;
  }
  const cottageSprites = {};
  function cottageSprite(v, axis) {
    const k = v + axis;
    if (cottageSprites[k]) return cottageSprites[k];
    const c = document.createElement('canvas'); c.width = 140; c.height = 130;
    const ctx = c.getContext('2d'); ctx.translate(70, 95);
    ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.ellipse(4, 3, 30, 13, 0, 0, 7); ctx.fill();
    const CP = A.cityProps;
    const walls = ['#e3d6bb', '#cdb48a', '#efe6d2', '#c9c2b4'][v];
    const roofs = ['#9c5b33', '#b08a48', '#7a4a2a', '#5e6e7e'][v];
    const tex = ['timber', 'plank', 'timber', 'stone'][v];
    const rtex = ['tile', 'thatch', 'shingle', 'tile'][v];
    const w = axis === 'x' ? 0.8 : 0.62, d = axis === 'x' ? 0.62 : 0.8;
    const prims = [
      CP.tbox(0, 0, 0, w, d, 12, walls, { tex: tex, plinth: false, win: { n: 1, nx: 1, hh: 4.5, shutter: ['#5f7f3a', '#8a3b2f', '#3f5f8a', '#6d4c2f'][v], flowers: v === 2, ww: 0.06 }, door: { fc: axis === 'x' ? 'x' : 'y', pos: 0.3, ww: 0.07, hh: 8, col: '#5a3b22' } }),
      CP.tgable(0, 0, 12, w, d, 9, roofs, axis, { tex: rtex })
    ];
    if (v !== 1) prims.push(A.box(-0.18, -0.14, 17, 0.11, 0.11, 9, '#7a6f66', { top: '#2a2420' }));
    if (v === 0) prims.push(CP.barrel(w / 2 + 0.12, d / 2 - 0.05));
    if (v === 1) prims.push(CP.logpile(-w / 2 - 0.05, d / 2 + 0.12, 2, axis === 'x' ? 'x' : 'y'));
    if (v === 2) prims.push(CP.flowerbed(0.1, d / 2 + 0.12, 0.4, 0.12));
    if (v === 3) prims.push(CP.crate(w / 2 + 0.1, 0.1));
    A.renderPrims(ctx, prims);
    cottageSprites[k] = { canvas: c, ox: 70, oy: 95 };
    return cottageSprites[k];
  }
  let TREES = null;
  const treeSprites = {};
  function treeSprite(kind, sKey) {
    const k = kind + sKey;
    if (treeSprites[k]) return treeSprites[k];
    const c = document.createElement('canvas'); c.width = 120; c.height = 140;
    const ctx = c.getContext('2d'); ctx.translate(60, 110);
    ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.ellipse(4, 3, 16, 7, 0, 0, 7); ctx.fill();
    A.renderPrims(ctx, A.tree(0, 0, 0, sKey / 10, kind === 'pine' ? '#2f6b33' : '#4c8a3a', kind));
    treeSprites[k] = { canvas: c, ox: 60, oy: 110 };
    return treeSprites[k];
  }

  /* ---------------------- состояние ---------------------- */
  City.buildingsList = function (st) {
    const list = [];
    if (!st) return list;
    for (const key in st.b) {
      const b = st.b[key];
      if (b.t === 'wall') continue;
      const pos = slotPos(b.t, b.n);
      if (!pos) continue;
      list.push({ key: key, t: b.t, l: b.l, n: b.n, x: pos[0], y: pos[1] });
    }
    // свободные места для постройки
    const pl = Object.assign({}, st, { alliance: st.alliance ? st.alliance.id : null });
    for (const t of D.BUILD_ORDER) {
      const allowed = window.Engine.allowedCount(pl, t);
      let have = window.Engine.countOf(pl, t);
      for (let n = have + 1; n <= allowed; n++) {
        const pos = slotPos(t, n);
        if (pos) list.push({ key: null, t: t, l: 0, n: n, x: pos[0], y: pos[1], empty: true });
      }
    }
    return list;
  };

  /* ---------------------- отрисовка ---------------------- */
  City.toScreen = function (gx, gy, z, W, H) {
    const p = iso(gx, gy);
    const c = City.cam;
    return [(p[0] - c.x) * c.z + W / 2, (p[1] - (z || 0) - c.y) * c.z + H / 2];
  };
  City.toGrid = function (sx, sy, W, H) {
    const c = City.cam;
    const px = (sx - W / 2) / c.z + c.x, py = (sy - H / 2) / c.z + c.y;
    const gx = (py / (TH / 2) + px / (TW / 2)) / 2, gy = (py / (TH / 2) - px / (TW / 2)) / 2;
    return [gx, gy];
  };

  City.render = function (ctx, W, H, t, st, now) {
    if (!st) return;
    const wl = st.b.wall ? st.b.wall.l : 1;
    const tier = A.tierOf(wl);
    const civColor = D.CIVS[st.civ].color;
    if (!City.ground || City.wallTier !== tier || City.civColor !== civColor) {
      City.ground = buildGround(tier, civColor);
      City.wallFront = buildWallFront(tier, civColor);
      City.wallTier = tier; City.civColor = civColor;
      TREES = insideTrees();
    }
    const dt = Math.max(0, Math.min(0.1, t - (City._t || t)));
    City._t = t;
    const c = City.cam;
    ctx.fillStyle = '#5f8a40'; ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2); ctx.scale(c.z, c.z); ctx.translate(-c.x, -c.y);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(City.ground, -ORX, -ORY);
    // видимая область (в мировых пикселях) — для отсечения
    const vx0 = c.x - W / 2 / c.z - 160, vx1 = c.x + W / 2 / c.z + 160, vy0 = c.y - H / 2 / c.z - 60, vy1 = c.y + H / 2 / c.z + 260;
    const vis = (gx, gy) => { const p = iso(gx, gy); return p[0] > vx0 && p[0] < vx1 && p[1] > vy0 && p[1] < vy1; };
    const env = { P: A.P, spark: addSpark };
    // список объектов с глубиной
    const items = [], late = [];
    const list = City.buildingsList(st);
    City._list = list;
    const upg = {};
    st.bq.forEach((q) => { upg[q.bid] = q; });
    list.forEach((b) => items.push({ d: b.x + b.y, b: b }));
    TREES.forEach((tr) => { if (vis(tr.x, tr.y)) items.push({ d: tr.x + tr.y, tree: tr }); });
    // прохожие, патрули, повозки
    updateWalkers(dt, t);
    City.walkers.forEach((wk) => walkerItems(wk).forEach((it) => { if (!vis(it.x, it.y)) return; (it.x > 30.4 || it.y > 30.4 ? late : items).push(it); }));
    // куры у ферм
    list.forEach((b) => {
      if (b.t !== 'farm' || b.empty || !b.l) return;
      for (let i = 0; i < 3; i++) {
        const seed = b.n * 7 + i * 3;
        const cx = b.x + 0.75 + i * 0.22, cy = b.y + 1.05 - i * 0.25;
        const x = cx + Math.sin(t * 0.21 + seed) * 0.22, y = cy + Math.cos(t * 0.17 + seed * 2) * 0.16;
        const vxx = Math.cos(t * 0.21 + seed) * 0.21 * 0.22 - (-Math.sin(t * 0.17 + seed * 2) * 0.17 * 0.16);
        items.push({ d: x + y, x: x, y: y, critter: 'chicken', fx: vxx >= 0 ? 1 : -1, seed: seed });
      }
    });
    items.sort((a, b) => a.d - b.d);
    for (const it of items) {
      if (it.tree && it.tree.cottage != null) {
        const p = iso(it.tree.x, it.tree.y);
        const spr = cottageSprite(it.tree.cottage, it.tree.axis);
        ctx.drawImage(spr.canvas, p[0] - spr.ox, p[1] - spr.oy);
        continue;
      }
      if (it.tree) {
        const p = iso(it.tree.x, it.tree.y);
        const spr = treeSprite(it.tree.kind, Math.round(it.tree.s * 10));
        ctx.drawImage(spr.canvas, p[0] - spr.ox, p[1] - spr.oy);
        continue;
      }
      if (it.critter) { const p = iso(it.x, it.y); PE.chicken(ctx, p[0], p[1], it.fx, t, it.seed); continue; }
      if (it.wk) { drawWalkerItem(ctx, it, t); continue; }
      const b = it.b;
      if (!vis(b.x, b.y)) continue;
      const p = iso(b.x, b.y);
      const q = b.key ? upg[b.key] : null;
      if (b.empty) { drawPlot(ctx, b, p, t, isHover(b)); continue; }
      if (b.l === 0) { drawFoundation(ctx, b, p); drawScaffold(ctx, b, p, t, env); continue; }
      const spr = A.buildingSprite(b.t, b.l, civColor);
      const sc = b.t === 'cityhall' ? 1.3 : 1.22;
      const hov = isHover(b);
      if (hov) { ctx.save(); ctx.filter = 'brightness(1.15)'; }
      A.drawSprite(ctx, spr, p[0], p[1], sc);
      if (hov) ctx.restore();
      if (A.drawBuildingAnim) A.drawBuildingAnim(ctx, spr, b.x, b.y, sc, t, env);
      spr.flags.forEach((f, i) => { const fp = A.P(b.x + f[0] * sc, b.y + f[1] * sc, f[2] * sc); A.drawFlag(ctx, fp[0], fp[1], 1, civColor, t, i + b.x); });
      if (!(window.G && window.G.lowGfx) || Math.random() < 0.5) spr.smoke.forEach((s) => { if (Math.random() < 0.04) City.particles.push({ x: b.x + s[0] * sc, y: b.y + s[1] * sc, z: s[2] * sc, life: 0, max: 2.5 + Math.random() * 1.5, r: 2 + Math.random() * 2, vx: 0.1 + Math.random() * 0.1 }); });
      // работники у здания
      if (spr.actors && spr.actors.length && c.z > 0.42) {
        spr.actors.forEach((a, i) => {
          const ap = A.P(b.x + a.x * sc, b.y + a.y * sc, 0);
          const look = PE.actorLook(a, b.t + b.n + ':' + i, civColor, b.t);
          PE.actor(ctx, a, ap[0], ap[1], 1, t, i + b.n * 3 + b.x, look, a.dir || 1, env);
        });
      }
      if (q) drawScaffold(ctx, b, p, t, env);
    }
    // искры, щепки
    drawSparks(ctx, dt);
    // дым
    City.particles = City.particles.filter((pt) => pt.life < pt.max);
    City.particles.forEach((pt) => {
      pt.life += dt || 1 / 60;
      const k = pt.life / pt.max;
      const sp = A.P(pt.x + pt.vx * pt.life, pt.y - pt.vx * pt.life * 0.3, pt.z + pt.life * 14);
      ctx.fillStyle = 'rgba(230,230,230,' + (0.45 * (1 - k)) + ')';
      ctx.beginPath(); ctx.arc(sp[0], sp[1], pt.r + k * 6, 0, 7); ctx.fill();
    });
    ctx.drawImage(City.wallFront, -ORX, -ORY);
    // подсветка стены при наведении
    if (City.hover && City.hover.wall) {
      const h = (tier === 0 ? 17 : 15 + tier * 4) + 1, a = 0.75 + Math.sin(t * 5) * 0.25;
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const ring = (z) => { ctx.beginPath(); [[2, 2], [30, 2], [30, 30], [2, 30], [2, 2]].forEach((q, i) => { const p = A.P(q[0], q[1], z); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); };
      ctx.globalCompositeOperation = 'lighter';
      ring(h * 0.5); ctx.strokeStyle = 'rgba(255,190,40,' + (0.28 * a) + ')'; ctx.lineWidth = h + 10; ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      ring(h); ctx.strokeStyle = 'rgba(120,70,0,' + (0.5 * a) + ')'; ctx.lineWidth = 6; ctx.stroke();
      ring(h); ctx.strokeStyle = 'rgba(255,214,64,' + a + ')'; ctx.lineWidth = 3.4; ctx.stroke();
      ring(0); ctx.strokeStyle = 'rgba(255,214,64,' + (0.7 * a) + ')'; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.restore();
    }
    // то, что снаружи перед стеной (дорога за воротами)
    late.sort((a, b) => a.d - b.d).forEach((it) => drawWalkerItem(ctx, it, t));
    // эффекты (вспышки)
    City.effects = City.effects.filter((e) => t - e.t0 < 1.2);
    City.effects.forEach((e) => {
      const k = (t - e.t0) / 1.2; const p = iso(e.x, e.y);
      ctx.strokeStyle = 'rgba(255,230,120,' + (1 - k) + ')'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(p[0], p[1], 30 + k * 60, (30 + k * 60) / 2, 0, 0, 7); ctx.stroke();
    });
    // птицы
    drawBirds(ctx, dt, t);
    ctx.restore();
    // облака (экранные)
    drawClouds(ctx, W, H, t, dt);
    // оверлеи
    drawOverlays(ctx, W, H, t, st, now, list, upg);
  };

  /* ---------------------- искры ---------------------- */
  function addSpark(x, y, col, n) {
    if (City.sparks.length > 160) return;
    for (let i = 0; i < n; i++) City.sparks.push({ x: x, y: y, vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 30, life: 0, max: 0.35 + Math.random() * 0.3, col: col });
  }
  function drawSparks(ctx, dt) {
    City.sparks = City.sparks.filter((s) => s.life < s.max);
    City.sparks.forEach((s) => {
      s.life += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 120 * dt;
      ctx.globalAlpha = Math.max(0, 1 - s.life / s.max);
      ctx.fillStyle = s.col; ctx.fillRect(s.x - 0.8, s.y - 0.8, 1.6, 1.6);
    });
    ctx.globalAlpha = 1;
  }

  function drawPlot(ctx, b, p, t, hov) {
    const s = sizeOf(b.t);
    ctx.fillStyle = hov ? 'rgba(255,240,180,0.55)' : 'rgba(120,100,70,0.45)';
    ctx.strokeStyle = 'rgba(255,240,200,0.8)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(p[0], p[1] - s * TH / 2); ctx.lineTo(p[0] + s * TW / 2, p[1]); ctx.lineTo(p[0], p[1] + s * TH / 2); ctx.lineTo(p[0] - s * TW / 2, p[1]); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
    const bob = Math.sin(t * 3 + b.x) * 3;
    ctx.fillStyle = '#f6e7b8'; ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p[0], p[1] - 22 + bob, 13, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#6d4c2f'; ctx.fillRect(p[0] - 7, p[1] - 24 + bob, 14, 4); ctx.fillRect(p[0] - 2, p[1] - 29 + bob, 4, 14);
  }
  function drawFoundation(ctx, b, p) {
    const s = sizeOf(b.t) * 0.9;
    ctx.fillStyle = '#9c8f7a';
    ctx.beginPath(); ctx.moveTo(p[0], p[1] - s * TH / 2); ctx.lineTo(p[0] + s * TW / 2, p[1]); ctx.lineTo(p[0], p[1] + s * TH / 2); ctx.lineTo(p[0] - s * TW / 2, p[1]); ctx.closePath(); ctx.fill();
  }
  function drawScaffold(ctx, b, p, t, env) {
    const s = sizeOf(b.t) * 0.48;
    const h = Math.min(60, (HEIGHT[b.t] || 45) * 0.7);
    ctx.strokeStyle = '#8b6a3e'; ctx.lineWidth = 2;
    const corners = [[s, -s], [s, s], [-s, s]];
    corners.forEach((c) => { const a = A.P(b.x + c[0], b.y + c[1], 0), q = A.P(b.x + c[0], b.y + c[1], h); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); });
    for (let z = 15; z <= h; z += 18) {
      ctx.beginPath();
      corners.forEach((c, i) => { const q = A.P(b.x + c[0], b.y + c[1], z); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
      ctx.stroke();
      // настил
      const a1 = A.P(b.x + s, b.y - s, z), a2 = A.P(b.x + s, b.y + s, z), a3 = A.P(b.x - s, b.y + s, z);
      ctx.strokeStyle = 'rgba(160,120,70,0.9)'; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(a1[0], a1[1] + 1); ctx.lineTo(a2[0], a2[1] + 1); ctx.lineTo(a3[0], a3[1] + 1); ctx.stroke();
      ctx.strokeStyle = '#8b6a3e'; ctx.lineWidth = 2;
    }
    // диагональные связи
    ctx.lineWidth = 1; ctx.beginPath();
    const d1 = A.P(b.x + s, b.y - s, 0), d2 = A.P(b.x + s, b.y + s, Math.min(h, 33)), d3 = A.P(b.x - s, b.y + s, 0);
    ctx.moveTo(d1[0], d1[1]); ctx.lineTo(d2[0], d2[1]); ctx.lineTo(d3[0], d3[1]); ctx.stroke();
    // строители: один на лесах, двое внизу носят и стучат
    if (env && City.cam.z > 0.42) {
      const look1 = PE.actorLook({ act: 'hammer' }, 'bld1' + b.t, City.civColor, 'builder');
      const look2 = PE.actorLook({ act: 'carry' }, 'bld2' + b.t, City.civColor, 'builder');
      look1.hat = look1.hat || 'cap'; look1.hatCol = look1.hatCol || '#8a6a3a';
      const top = A.P(b.x + s * 0.2, b.y + s, 15);
      PE.actor(ctx, { act: 'hammer' }, top[0], top[1], 1, t, b.x + 1, look1, 1, env);
      const g1 = A.P(b.x + s + 0.25, b.y + s * 0.2, 0);
      PE.actor(ctx, { act: 'hammer' }, g1[0], g1[1], 1, t + 0.4, b.x + 2, look1, -1, env);
      const g2 = A.P(b.x - s * 0.2, b.y + s + 0.3, 0);
      PE.actor(ctx, { act: 'carry' }, g2[0], g2[1], 1, t, b.y + 3, look2, 1, env);
    } else {
      const hp = A.P(b.x + s, b.y + s, h + 8);
      ctx.save(); ctx.translate(hp[0], hp[1]); ctx.rotate(Math.sin(t * 8) * 0.6 - 0.3);
      ctx.fillStyle = '#6d4c2f'; ctx.fillRect(-1.5, -2, 3, 14); ctx.fillStyle = '#9e9e9e'; ctx.fillRect(-6, -5, 12, 5);
      ctx.restore();
    }
  }

  /* ---------------------- прохожие, патрули, повозки ---------------------- */
  function makePath(pts) {
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts: pts, cum: cum, total: cum[cum.length - 1] };
  }
  // точка пути на расстоянии d: позиция и направление сегмента
  function pathAt(path, d) {
    d = Math.max(0, Math.min(path.total, d));
    let i = 1;
    while (i < path.cum.length - 1 && path.cum[i] < d) i++;
    const a = path.pts[i - 1], b = path.pts[i];
    const len = path.cum[i] - path.cum[i - 1] || 1;
    const k = (d - path.cum[i - 1]) / len;
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, dx: (b[0] - a[0]) / len, dy: (b[1] - a[1]) / len };
  }
  function facing(dx, dy) { const sx = dx - dy, sy = dx + dy; return { fx: sx >= 0 ? 1 : -1, back: sy < -0.01 }; }
  const ROLES = [['peasant', 30], ['woman', 24], ['farmer', 10], ['merchant', 7], ['child', 8], ['monk', 4], ['scholar', 4], ['noble', 3], ['miner', 4], ['smith', 3]];
  function pickRole() { let r = Math.random() * 97, acc = 0; for (const q of ROLES) { acc += q[1]; if (r < acc) return q[0]; } return 'peasant'; }
  function spawnWalker(t) {
    const civ = City.civColor || '#8d3b2f';
    const r = Math.random();
    const kinds = City.walkers.reduce((m, w) => { m[w.kind] = (m[w.kind] || 0) + 1; return m; }, {});
    let kind = 'person';
    if (r < 0.1 && !kinds.patrol) kind = 'patrol';
    else if (r < 0.24 && (kinds.cart || 0) < 2) kind = 'cart';
    else if (r < 0.3 && !kinds.rider) kind = 'rider';
    else if (r < 0.36 && !kinds.kids) kind = 'kids';
    let pts;
    if (kind === 'patrol') pts = PATROLS[Math.floor(Math.random() * PATROLS.length)];
    else if (kind === 'cart' || kind === 'rider') pts = CARTPATHS[Math.floor(Math.random() * CARTPATHS.length)];
    else { pts = WALKPATHS[Math.floor(Math.random() * WALKPATHS.length)]; if (Math.random() < 0.5) pts = pts.slice().reverse(); }
    const w = { id: SEQ++, kind: kind, path: makePath(pts), dist: 0, wait: 0, civ: civ };
    if (kind === 'person') {
      w.role = pickRole(); w.look = PE.look(w.role, w.id * 17 + 3, civ);
      w.spd = w.role === 'child' ? 1.05 : w.role === 'noble' ? 0.5 : 0.55 + Math.random() * 0.25;
      if (Math.random() < 0.18) w.dog = '#' + ['8a6a3a', '3a2a1a', 'd8c8a8', 'a07a4a'][Math.floor(Math.random() * 4)];
      // иногда останавливается поговорить/посмотреть
      w.stops = Math.random() < 0.5 ? [w.path.total * (0.3 + Math.random() * 0.4)] : [];
    } else if (kind === 'patrol') {
      w.n = 3 + Math.floor(Math.random() * 3); w.spd = 0.55;
      w.looks = []; for (let i = 0; i < w.n; i++) { const o = PE.look('soldier', w.id * 31 + i, civ); if (i === 0) { o.plume = '#d4a017'; o.cape = civ; } w.looks.push(o); }
    } else if (kind === 'cart') {
      w.spd = 0.65; w.load = ['hay', 'barrels', 'logs', 'stone', 'sacks', 'gold'][Math.floor(Math.random() * 6)];
      w.horse = ['#7a4a26', '#5a3a22', '#e8e2d6', '#3a2a1e', '#a0703e'][Math.floor(Math.random() * 5)];
      w.driver = PE.look(Math.random() < 0.7 ? 'farmer' : 'peasant', w.id * 13, civ); w.driver.carry = null;
    } else if (kind === 'rider') {
      w.spd = 1.15; w.horse = ['#3a2a1e', '#e8e2d6', '#7a4a26'][Math.floor(Math.random() * 3)];
      w.rider = PE.look(Math.random() < 0.5 ? 'noble' : 'soldier', w.id * 7, civ); w.rider.carry = null;
    } else if (kind === 'kids') {
      w.spd = 1.15; w.looks = [PE.look('child', w.id * 3, civ), PE.look('child', w.id * 3 + 1, civ)];
    }
    // начать не с края, а где-то на пути (чтобы сразу было оживлённо)
    if (t < 3 || City.walkers.length < 6) w.dist = Math.random() * w.path.total * 0.7;
    City.walkers.push(w);
  }
  function updateWalkers(dt, t) {
    const target = (window.G && window.G.lowGfx) ? 10 : 18;
    if (City.walkers.length < target && Math.random() < (City.walkers.length < 6 ? 0.25 : 0.03)) spawnWalker(t);
    City.walkers = City.walkers.filter((w) => {
      if (w.wait > 0) { w.wait -= dt; return true; }
      const before = w.dist;
      w.dist += w.spd * dt;
      if (w.stops) for (const s of w.stops) if (before < s && w.dist >= s) { w.wait = 2 + Math.random() * 4; w.stops = []; }
      const tail = w.kind === 'patrol' ? (w.n - 1) * 0.42 : w.kind === 'cart' ? 0.7 : w.kind === 'kids' ? 0.5 : 0;
      return w.dist - tail < w.path.total;
    });
    if (!City.walkers.length) spawnWalker(t);
  }
  // объекты для сортировки по глубине: у патруля — каждый солдат отдельно
  function walkerItems(w) {
    const out = [];
    const moving = w.wait <= 0;
    if (w.kind === 'patrol') {
      for (let i = 0; i < w.n; i++) {
        const d = w.dist - i * 0.42;
        if (d < 0 || d > w.path.total) continue;
        const p = pathAt(w.path, d);
        out.push({ wk: w, part: 'soldier', i: i, x: p.x + p.dy * 0.08 * (i % 2 ? 1 : -1), y: p.y - p.dx * 0.08 * (i % 2 ? 1 : -1), dir: p, moving: moving, d: p.x + p.y });
      }
    } else if (w.kind === 'cart') {
      const ph = pathAt(w.path, w.dist), pc = pathAt(w.path, w.dist - 0.62);
      if (w.dist <= w.path.total) out.push({ wk: w, part: 'horse', x: ph.x, y: ph.y, dir: ph, moving: moving, d: ph.x + ph.y });
      if (w.dist - 0.62 >= 0 && w.dist - 0.62 <= w.path.total) out.push({ wk: w, part: 'cart', x: pc.x, y: pc.y, dir: pc, moving: moving, d: pc.x + pc.y });
      const pd = pathAt(w.path, w.dist - 0.25);
      if (w.dist - 0.25 >= 0 && w.dist - 0.25 <= w.path.total) out.push({ wk: w, part: 'driver', x: pd.x - pd.dy * 0.22, y: pd.y + pd.dx * 0.22, dir: pd, moving: moving, d: pd.x + pd.y + 0.01 });
    } else if (w.kind === 'kids') {
      for (let i = 0; i < 2; i++) {
        const d = w.dist - i * 0.5;
        if (d < 0 || d > w.path.total) continue;
        const p = pathAt(w.path, d);
        const off = Math.sin((w.dist + i) * 3) * 0.12;
        out.push({ wk: w, part: 'kid', i: i, x: p.x - p.dy * off, y: p.y + p.dx * off, dir: p, moving: moving, d: p.x + p.y });
      }
    } else {
      const p = pathAt(w.path, w.dist);
      const side = (w.id % 2 ? 0.18 : -0.18);
      out.push({ wk: w, part: w.kind === 'rider' ? 'rider' : 'person', x: p.x - p.dy * side, y: p.y + p.dx * side, dir: p, moving: moving, d: p.x + p.y });
      if (w.dog) { const q = pathAt(w.path, Math.max(0, w.dist - 0.3)); out.push({ wk: w, part: 'dog', x: q.x - q.dy * side * 1.6, y: q.y + q.dx * side * 1.6, dir: q, moving: moving, d: q.x + q.y }); }
    }
    return out;
  }
  function drawWalkerItem(ctx, it, t) {
    const w = it.wk, p = iso(it.x, it.y), f = facing(it.dir.dx, it.dir.dy);
    const step = it.moving ? w.dist : null;
    switch (it.part) {
      case 'person': {
        const o = w.look;
        PE.person(ctx, p[0], p[1], o, { fx: f.fx, back: f.back, ph: step != null ? step * (w.role === 'child' ? 13 : 10) : null, breath: t * 2 + w.id, blink: ((t + w.id) % 4) < 0.12, armF: step == null && (t + w.id) % 3 < 1.2 ? 0.9 + Math.sin(t * 6) * 0.3 : undefined, mouth: step == null && Math.sin(t * 12 + w.id) > 0.3 });
        break;
      }
      case 'soldier': {
        const o = w.looks[it.i];
        PE.person(ctx, p[0], p[1], o, { fx: f.fx, back: f.back, ph: step != null ? step * 10 : null, tool: 'spear', armF: 0.5, breath: t * 2 + it.i });
        break;
      }
      case 'kid': {
        PE.person(ctx, p[0], p[1], w.looks[it.i], { fx: f.fx, back: f.back, ph: step != null ? step * 14 + it.i * 2 : null, armF: step != null ? Math.sin(step * 14) * 1.0 + 0.4 : 0.2, armB: step != null ? -Math.sin(step * 14) * 1.0 + 0.4 : 0.2 });
        break;
      }
      case 'dog': PE.dog(ctx, p[0], p[1], f.fx, step != null ? step * 16 : null, w.dog); break;
      case 'rider': PE.horse(ctx, p[0], p[1], w.horse, f.fx, step != null ? step * 7 : null, 1, true, w.rider); break;
      case 'horse': PE.horse(ctx, p[0], p[1], w.horse, f.fx, step != null ? step * 7 : null, 1, false); break;
      case 'cart': {
        const ax = Math.abs(it.dir.dx) >= Math.abs(it.dir.dy) ? 'x' : 'y';
        const dir = ax === 'x' ? Math.sign(it.dir.dx) || 1 : Math.sign(it.dir.dy) || 1;
        PE.cart(ctx, A.P, it.x, it.y, ax, dir, w.load, w.dist);
        break;
      }
      case 'driver': PE.person(ctx, p[0], p[1], w.driver, { fx: f.fx, back: f.back, ph: step != null ? step * 10 : null, armF: 1.2, breath: t * 2 }); break;
    }
  }

  /* ---------------------- птицы ---------------------- */
  function drawBirds(ctx, dt, t) {
    if (City.birds.length < 1 && Math.random() < 0.004) {
      const left = Math.random() < 0.5;
      const c = City.cam;
      City.birds.push({ x: c.x + (left ? -900 : 900), y: c.y - 200 + Math.random() * 400, vx: (left ? 1 : -1) * (55 + Math.random() * 25), vy: (Math.random() - 0.5) * 18, n: 3 + Math.floor(Math.random() * 5), life: 0, seed: Math.random() * 10 });
    }
    City.birds = City.birds.filter((f) => f.life < 40);
    City.birds.forEach((f) => {
      f.life += dt; f.x += f.vx * dt; f.y += f.vy * dt;
      for (let i = 0; i < f.n; i++) {
        const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1;
        const bx = f.x - Math.sign(f.vx) * row * 14, by = f.y + side * row * 9 + Math.sin(t * 2 + i) * 2;
        // тень на земле
        ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.beginPath(); ctx.ellipse(bx + 40, by + 110, 3, 1.2, 0, 0, 7); ctx.fill();
        PE.bird(ctx, bx, by, t, f.seed + i * 1.3, 1);
      }
    });
  }

  let cloudSpr = null;
  function makeCloud() {
    const c = document.createElement('canvas'); c.width = 360; c.height = 160;
    const g = c.getContext('2d');
    [[110, 90, 80], [190, 70, 90], [260, 95, 70], [160, 105, 75]].forEach((b) => {
      const gr = g.createRadialGradient(b[0], b[1], 0, b[0], b[1], b[2]);
      gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(b[0], b[1], b[2], b[2] * 0.6, 0, 0, 7); g.fill();
    });
    return c;
  }
  function drawClouds(ctx, W, H, t, dt) {
    if (!cloudSpr) cloudSpr = makeCloud();
    if (!City.clouds.length) for (let i = 0; i < 3; i++) City.clouds.push({ x: Math.random() * 1.5 - 0.3, y: Math.random() * 0.8, s: 0.8 + Math.random() * 0.8, v: 0.004 + Math.random() * 0.004 });
    ctx.save();
    ctx.globalAlpha = 0.35;
    City.clouds.forEach((cl) => {
      cl.x += cl.v * (dt || 1 / 60);
      if (cl.x > 1.3) { cl.x = -0.5; cl.y = Math.random() * 0.8; }
      ctx.drawImage(cloudSpr, cl.x * W, cl.y * H, 360 * cl.s, 160 * cl.s);
    });
    ctx.restore();
  }

  /* ---------------------- оверлеи ---------------------- */
  function drawOverlays(ctx, W, H, t, st, now, list, upg) {
    City.bubbles = [];
    const pl = Object.assign({}, st, { alliance: st.alliance ? st.alliance.id : null });
    const bon = window.Engine.bonuses({ alliances: st.alliance ? { [st.alliance.id]: {} } : {} }, pl, now);
    const z = City.cam.z;
    const ups = upgradable(st, now, upg);
    // табличка стены у ворот
    {
      const wi = wallItem();
      const hov = isHover(wi);
      const gp = City.toScreen(31.0, 16.9, 0, W, H);
      if (gp[0] > -200 && gp[0] < W + 200 && gp[1] > -100 && gp[1] < H + 100) {
        const wq = upg.wall;
        if (labelsOn() || hov || z >= 0.45) City._wallTag = drawNameTag(ctx, gp[0], gp[1], 'Стена', wi.l, hov, !!wq);
        else City._wallTag = null;
        if (wq) drawProgress(ctx, gp[0], gp[1] - 26, wq, now);
        else if (ups.wall && City._wallTag) drawUpArrow(ctx, City._wallTag[2] + 9, gp[1], t);
      } else City._wallTag = null;
    }
    list.forEach((b) => {
      if (b.empty && isHover(b)) {
        const p0 = City.toScreen(b.x, b.y, 0, W, H);
        drawNameTag(ctx, p0[0], p0[1] + sizeOf(b.t) * 8 * z + 8, 'Построить: ' + D.BUILDINGS[b.t].name, '+', true, false);
      }
      if (b.empty || !b.key) return;
      const h = (HEIGHT[b.t] || 50) * (b.t === 'cityhall' ? 1 : 0.9);
      const top = City.toScreen(b.x, b.y, h, W, H);
      const base = City.toScreen(b.x, b.y, 0, W, H);
      if (base[0] < -100 || base[0] > W + 100 || base[1] < -150 || base[1] > H + 150) return;
      const q = upg[b.key];
      // табличка с названием и уровнем (или только уровень)
      const hov = isHover(b);
      const showName = hov || (labelsOn() && z >= 0.55);
      if (b.l > 0 && (z > 0.45 || hov)) {
        const sz = sizeOf(b.t) * (b.t === 'cityhall' ? 0.62 : 0.55);
        const lp = City.toScreen(b.x + sz, b.y + sz, 0, W, H);
        if (showName) { const r = drawNameTag(ctx, lp[0], lp[1] + 4, D.BUILDINGS[b.t].name, b.l, hov, !!q); if (ups[b.key] && !q) drawUpArrow(ctx, r[2] + 9, lp[1] + 4, t); }
        else {
          ctx.fillStyle = 'rgba(40,30,20,0.85)'; ctx.strokeStyle = '#e0b53a'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(lp[0], lp[1] - 4, 9, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 10px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(b.l, lp[0], lp[1] - 3.5);
          if (ups[b.key] && !q) drawUpArrow(ctx, lp[0] + 15, lp[1] - 4, t);
        }
      }
      if (q) {
        // прогресс
        const k = Math.max(0, Math.min(1, (now - q.start) / Math.max(1, q.end - q.start)));
        const bw = 86, bx = top[0] - bw / 2, by = top[1] - 30;
        ctx.fillStyle = 'rgba(20,15,10,0.8)'; A.roundRect(ctx, bx - 2, by - 2, bw + 4, 18, 6); ctx.fill();
        ctx.fillStyle = '#4caf50'; A.roundRect(ctx, bx, by, bw * k, 14, 5); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(window.Engine.fmtTime((q.end - now) / 1000), top[0], by + 7);
        return;
      }
      // пузырь сбора
      const def = D.BUILDINGS[b.t];
      if (def.res) {
        const bb = st.b[b.key];
        const v = window.Engine.stored(pl, bb, bon, now);
        const cap = window.Engine.rateOf(pl, bb, bon) * 10;
        if (v >= Math.max(10, cap * 0.08)) {
          const bob = Math.sin(t * 3 + b.x) * 3;
          const bp = [top[0], top[1] - 6 + bob];
          ctx.fillStyle = v >= cap ? '#ffe9a8' : '#fffaf0'; ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(bp[0], bp[1], 16, 0, 7); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(bp[0] - 5, bp[1] + 14); ctx.lineTo(bp[0], bp[1] + 22); ctx.lineTo(bp[0] + 5, bp[1] + 14); ctx.fill();
          const img = iconImg(def.res);
          if (img.complete) ctx.drawImage(img, bp[0] - 11, bp[1] - 11, 22, 22);
          City.bubbles.push({ x: bp[0], y: bp[1], r: 18, key: b.key, kind: 'collect' });
        }
      }
      // простаивающие здания
      let idle = null;
      if (def.troop && !st.tq[b.t]) idle = 'train';
      if (b.t === 'academy' && !st.rq) idle = 'research';
      if (b.t === 'hospital' && b.n === 1 && !st.hq && Object.keys(st.wounded).length) idle = 'heal';
      if (b.t === 'tavern' && st.tavern.silver <= now) idle = 'tavern';
      if (idle) {
        const bob = Math.sin(t * 2.5 + b.y) * 2;
        const bp = [top[0] + 22, top[1] - 4 + bob];
        ctx.fillStyle = idle === 'tavern' ? '#ffd54a' : '#fff1d6'; ctx.strokeStyle = '#8a3b1f'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(bp[0], bp[1], 12, 0, 7); ctx.fill(); ctx.stroke();
        A.sym(ctx, { train: 'sword', research: 'book', heal: 'heart', tavern: 'key' }[idle], bp[0], bp[1], 15, '#8a3b1f');
        City.bubbles.push({ x: bp[0], y: bp[1], r: 14, key: b.key, kind: idle });
      }
    });
  }
  function isHover(b) { const h = City.hover; return !!h && (b.key ? h.key === b.key : (!h.key && h.t === b.t && h.n === b.n)); }
  function labelsOn() { return !(window.G && window.G.labels === false); }
  const tagW = {};
  function drawNameTag(ctx, x, y, name, lvl, hov, building) {
    ctx.font = '600 11px "Trebuchet MS", Verdana, sans-serif';
    const tw = tagW[name] || (tagW[name] = ctx.measureText(name).width);
    const w = tw + 30, h = 18, x0 = x - w / 2, y0 = y - h / 2;
    ctx.fillStyle = hov ? 'rgba(70,50,25,0.95)' : 'rgba(30,22,14,0.72)';
    A.roundRect(ctx, x0, y0, w, h, 9); ctx.fill();
    ctx.strokeStyle = hov ? '#ffd76a' : 'rgba(224,181,58,0.75)'; ctx.lineWidth = 1; ctx.stroke();
    // кружок уровня
    ctx.fillStyle = building ? '#4caf50' : '#e0b53a';
    ctx.beginPath(); ctx.arc(x0 + 9, y, 7.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#2a1d10'; ctx.font = 'bold 9px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(lvl, x0 + 9, y + 0.5);
    ctx.fillStyle = '#fff4d6'; ctx.font = '600 11px "Trebuchet MS", Verdana, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(name, x0 + 20, y + 0.5);
    return [x0, y0, x0 + w, y0 + h];
  }
  // зелёная стрелка «можно улучшить»
  function drawUpArrow(ctx, x, y, t) {
    const b = Math.sin(t * 4) * 1.5;
    ctx.save(); ctx.translate(x, y + b);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(0.8, 1.2, 8.5, 0, 7); ctx.fill();
    const g = ctx.createLinearGradient(0, -8, 0, 8); g.addColorStop(0, '#8be05a'); g.addColorStop(1, '#2e8b2e');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.fill();
    ctx.strokeStyle = '#e8ffd0'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -5.2); ctx.lineTo(4.6, 0); ctx.lineTo(1.8, 0); ctx.lineTo(1.8, 4.6); ctx.lineTo(-1.8, 4.6); ctx.lineTo(-1.8, 0); ctx.lineTo(-4.6, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawProgress(ctx, x, y, q, now) {
    const k = Math.max(0, Math.min(1, (now - q.start) / Math.max(1, q.end - q.start)));
    const bw = 86, bx = x - bw / 2;
    ctx.fillStyle = 'rgba(20,15,10,0.8)'; A.roundRect(ctx, bx - 2, y - 2, bw + 4, 18, 6); ctx.fill();
    ctx.fillStyle = '#4caf50'; A.roundRect(ctx, bx, y, bw * k, 14, 5); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(window.Engine.fmtTime((q.end - now) / 1000), x, y + 7);
  }
  // какие здания можно улучшить прямо сейчас (кэш раз в секунду)
  let upCache = { st: null, t: 0, v: {} };
  function upgradable(st, now, upg) {
    if (upCache.st === st && now - upCache.t < 1500) return upCache.v;
    const v = {};
    try {
      const UI = window.UI, E = window.Engine;
      if (UI && UI.fw && st.bq.length < st.builders) {
        const fw = UI.fw(), pl = UI.pl();
        for (const key in st.b) {
          if (upg[key]) continue;
          const b = st.b[key];
          const chk = E.buildCheck(fw, pl, key, b.t, now);
          if (chk.ok && !E.missingRes(st, chk.cost)) v[key] = true;
        }
      }
    } catch (e) { /* */ }
    upCache = { st: st, t: now, v: v };
    return v;
  }
  const imgCache = {};
  function iconImg(res) { if (!imgCache[res]) { imgCache[res] = new Image(); imgCache[res].src = A.resIcon(res); } return imgCache[res]; }

  /* ---------------------- попадание ---------------------- */
  City.hit = function (sx, sy, W, H) {
    for (const b of City.bubbles) if (Math.hypot(sx - b.x, sy - b.y) <= b.r) return { bubble: b };
    const list = City._list || [];
    let best = null;
    for (const b of list) {
      const s = sizeOf(b.t);
      const base = City.toScreen(b.x, b.y, 0, W, H);
      const z = City.cam.z;
      const hw = s * TW / 2 * z * 0.8;
      const top = base[1] - (b.empty ? 30 : (HEIGHT[b.t] || 50)) * z;
      const bottom = base[1] + s * TH / 2 * z * 0.8;
      if (sx >= base[0] - hw && sx <= base[0] + hw && sy >= top && sy <= bottom) {
        // ромб основания или тело
        const g = City.toGrid(sx, sy, W, H);
        const inFoot = Math.abs(g[0] - b.x) <= s / 2 && Math.abs(g[1] - b.y) <= s / 2;
        const score = (inFoot ? 1000 : 0) + b.x + b.y;
        if (!best || score > best.score) best = { b: b, score: score };
      }
    }
    if (best && best.score >= 1000) return { building: best.b };
    const wh = hitWall(sx, sy, W, H);
    if (wh) return { building: wh };
    return best ? { building: best.b } : null;
  };
  // стена: попадание по любому участку стены или по воротам
  function wallItem() {
    const st = window.G && window.G.st;
    const l = st && st.b.wall ? st.b.wall.l : 1;
    return { key: 'wall', t: 'wall', l: l, n: 1, x: 30, y: 16, wall: true };
  }
  function wallH() { return 14 + City.wallTier * 4; }
  function distSeg(px, py, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const k = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(px - a[0] - dx * k, py - a[1] - dy * k);
  }
  function hitWall(sx, sy, W, H) {
    const z = City.cam.z, h = wallH();
    const sides = [[[2, 2], [30, 2]], [[2, 2], [2, 30]], [[2, 30], [30, 30]], [[30, 2], [30, 30]]];
    for (const sd of sides) {
      for (const zz of [h * 0.3, h * 0.8]) {
        const a = City.toScreen(sd[0][0], sd[0][1], zz, W, H), b = City.toScreen(sd[1][0], sd[1][1], zz, W, H);
        if (distSeg(sx, sy, a, b) < Math.max(9, 13 * z)) return wallItem();
      }
    }
    // ворота и табличка
    const g = City.toScreen(30, 16, h + 6, W, H);
    if (Math.abs(sx - g[0]) < 40 * z && Math.abs(sy - g[1]) < 34 * z) return wallItem();
    if (City._wallTag && sx >= City._wallTag[0] && sx <= City._wallTag[2] && sy >= City._wallTag[1] && sy <= City._wallTag[3]) return wallItem();
    return null;
  }
  City.wallItem = wallItem;

  City.focus = function (t) {
    const pos = t === 'wall' ? [30, 16] : slotPos(t, 1);
    if (!pos) return;
    const p = iso(pos[0], pos[1]);
    City.cam.x = p[0]; City.cam.y = p[1] - 30;
  };
  City.clampCam = function () {
    const c = City.cam;
    c.z = Math.max(0.35, Math.min(1.8, c.z));
    c.x = Math.max(-1100, Math.min(1100, c.x));
    c.y = Math.max(-100, Math.min(1150, c.y));
  };
  City.flash = function (gx, gy, t) { City.effects.push({ x: gx, y: gy, t0: t }); };
  City.slotPos = slotPos;

  window.City = City;
})();
