/*
 * Королевства — вид города (изометрия, canvas).
 */
(function () {
  'use strict';
  const D = window.GameData;
  const A = window.Art;
  const TW = 64, TH = 32;
  const G0 = -8, G1 = 50; // диапазон клеток земли

  // расположение зданий (центр в клетках сетки 42×42, стена по периметру 0..42, ворота (42,21))
  const SLOTS = {
    cityhall: [21, 21],
    lyceum: [5.2, 5.2], alliancecenter: [13.8, 4.8], tavern: [4.8, 11.2], academy: [11.8, 10.6],
    monument: [5.6, 16.8], courier: [12.0, 16.6], buildershut: [17.4, 14.4],
    castle: [28.4, 5.2], barracks: [35.8, 5.0], stable: [28.2, 11.4], blacksmith: [33.6, 11.4],
    archeryrange: [38.6, 10.8], shop: [27.8, 16.6], siegeworkshop: [36.8, 16.6],
    storehouse: [28.2, 24.8], tradingpost: [33.6, 24.8], watchtower: [38.6, 24.8], scoutcamp: [39.0, 32.8],
    hospital: [[29.2, 31.4], [34.4, 31.4], [29.2, 36.8], [34.4, 36.8]],
    farm: [[4.4, 24.4], [9.2, 24.4], [4.4, 29.0], [9.2, 29.0]],
    lumbermill: [[14.0, 24.4], [14.0, 29.0], [4.4, 33.6], [9.2, 33.6]],
    quarry: [[14.0, 33.6], [4.4, 38.2], [9.2, 38.2], [14.0, 38.2]],
    goldmine: [[18.8, 29.4], [23.6, 29.4], [18.8, 34.8], [23.6, 34.8]]
  };
  const SIZE = { cityhall: 3.2, castle: 2.8, monument: 1.4, courier: 1.3, shop: 1.4, buildershut: 1.2, watchtower: 1.2, blacksmith: 1.6, scoutcamp: 1.8 };
  const HEIGHT = { cityhall: 158, castle: 112, watchtower: 136, academy: 134, monument: 92, alliancecenter: 130, lumbermill: 68, quarry: 92, stable: 92, tavern: 86, barracks: 92, scoutcamp: 88, hospital: 94, siegeworkshop: 90, archeryrange: 86, lyceum: 90, goldmine: 92, tradingpost: 88, storehouse: 118, shop: 86, courier: 84, buildershut: 76, farm: 94 };
  function sizeOf(t) { return SIZE[t] || 2; }
  function slotPos(t, n) { const s = SLOTS[t]; if (!s) return null; return Array.isArray(s[0]) ? s[(n || 1) - 1] : s; }

  // главные каменные проспекты
  const ROAD = new Set(), ROADSEG = [];
  function road(x0, y0, x1, y1) { ROADSEG.push([x0, y0, x1, y1]); for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) ROAD.add(x + ',' + y); }
  road(24, 21, 42, 21); road(2, 21, 18, 21); road(21, 2, 21, 18); road(21, 24, 21, 27);
  road(18, 18, 24, 18); road(18, 24, 24, 24); road(18, 18, 18, 24); road(24, 18, 24, 24);
  road(2, 21, 2, 40); road(2, 40, 26, 40); road(21, 27, 26, 27); road(26, 27, 26, 40); road(26, 28, 40, 28);
  road(42, 21, 50, 21); // дорога от ворот

  // второстепенные каменные квартальные дорожки во всех 4 районах города
  const DIST_ROADS = [
    // СЗ квартал (Лицей, Альянс, Таверна, Академия, Монумент, Курьер, Строитель)
    [8.4, 5.2, 8.4, 21], [4.8, 8.0, 21, 8.0], [8.4, 14.0, 21, 14.0],
    // СВ квартал (Замок, Казармы, Конюшня, Кузница, Стрельбище, Лавка, Осадная)
    [31.0, 5.2, 31.0, 21], [21, 8.2, 38.6, 8.2], [21, 14.0, 38.6, 14.0],
    // ЮВ квартал (Склад, Торговый пост, Сторожевая башня, Лагерь, Лазареты)
    [31.8, 21, 31.8, 36.8], [26, 34.0, 39.0, 34.0],
    // ЮЗ квартал (Фермы, Лесопилки, Каменоломни, Золотые рудники)
    [11.6, 21, 11.6, 40], [2, 26.8, 21, 26.8], [2, 31.4, 26, 31.4], [2, 36.0, 16, 36.0], [21.2, 27, 21.2, 40]
  ];
  const ALL_ROADS = ROADSEG.concat(DIST_ROADS);

  function nearestOnSeg(px, py, seg) {
    const dx = seg[2] - seg[0], dy = seg[3] - seg[1];
    const l2 = dx * dx + dy * dy || 1;
    const k = Math.max(0, Math.min(1, ((px - seg[0]) * dx + (py - seg[1]) * dy) / l2));
    const rx = seg[0] + dx * k, ry = seg[1] + dy * k;
    return { x: rx, y: ry, d: Math.hypot(px - rx, py - ry) };
  }

  // круглые каменные фундаменты и каменные подъездные дорожки к КАЖДОМУ из 39 строений
  const FOUNDATIONS = [];
  const BUILDING_PATHS = [];
  (function buildSlotStoneNetwork() {
    for (const t in SLOTS) {
      const s = SLOTS[t];
      const arr = Array.isArray(s[0]) ? s : [s];
      arr.forEach((pos, idx) => {
        const bx = pos[0], by = pos[1];
        const sz = sizeOf(t);
        const radius = t === 'cityhall' ? 2.45 : Math.max(1.18, sz * 0.72);
        FOUNDATIONS.push({ t: t, n: idx + 1, x: bx, y: by, radius: radius });
        if (t === 'cityhall') {
          // 4 парадные каменные дорожки от Ратуши к площади
          BUILDING_PATHS.push(
            { t: t, n: 1, x0: bx, y0: by, x1: 21, y1: 18 },
            { t: t, n: 1, x0: bx, y0: by, x1: 21, y1: 24 },
            { t: t, n: 1, x0: bx, y0: by, x1: 18, y1: 21 },
            { t: t, n: 1, x0: bx, y0: by, x1: 24, y1: 21 }
          );
          return;
        }
        let best = null;
        for (let i = 0; i < ALL_ROADS.length; i++) {
          const hit = nearestOnSeg(bx, by, ALL_ROADS[i]);
          if (!best || hit.d < best.d) best = hit;
        }
        if (best) {
          BUILDING_PATHS.push({ t: t, n: idx + 1, x0: bx, y0: by, x1: best.x, y1: best.y });
        }
      });
    }
  })();

  // маршруты прохожих (по главным проспектам и новым каменным дорожкам всех кварталов)
  const WALKPATHS = [
    [[42, 21], [24, 21], [24, 18], [21, 18], [21, 2]],
    [[2, 21], [18, 21], [18, 24], [21, 24], [21, 27], [26, 27], [26, 28], [40, 28]],
    [[2, 40], [2, 21], [18, 21], [18, 18], [24, 18], [24, 21], [42, 21]],
    [[24, 40], [2, 40], [2, 21]],
    [[26, 40], [26, 27], [21, 27], [21, 24], [24, 24], [24, 21], [42, 21]],
    [[21, 2], [21, 18], [18, 18], [18, 21], [2, 21], [2, 34]],
    [[40, 28], [26, 28], [26, 27], [21, 27], [21, 24], [18, 24], [18, 18], [21, 18], [21, 6]],
    // СЗ каменные дорожки (Лицей, Таверна, Академия, Курьер, Хижина строителя)
    [[4.8, 8.0], [8.4, 8.0], [21, 8.0], [21, 14.0], [8.4, 14.0], [8.4, 21], [18, 21]],
    [[8.4, 5.2], [8.4, 14.0], [21, 14.0], [21, 18], [24, 18], [24, 21], [31.0, 21]],
    // СВ каменные дорожки (Замок, Казармы, Конюшня, Кузница, Лавка, Осадная)
    [[21, 8.2], [31.0, 8.2], [38.6, 8.2], [31.0, 8.2], [31.0, 14.0], [38.6, 14.0]],
    [[31.0, 5.2], [31.0, 14.0], [21, 14.0], [21, 18], [24, 18], [24, 21], [42, 21]],
    // ЮВ каменные дорожки (Склад, Торговый пост, Лазареты, Лагерь разведчиков)
    [[31.8, 21], [31.8, 28], [31.8, 34.0], [39.0, 34.0]],
    [[26, 34.0], [31.8, 34.0], [31.8, 21], [42, 21]],
    // ЮЗ каменные дорожки (Фермы, Лесопилки, Каменоломни, Золотые рудники)
    [[2, 26.8], [11.6, 26.8], [11.6, 31.4], [21.2, 31.4], [21.2, 40], [26, 40]],
    [[11.6, 21], [11.6, 36.0], [2, 36.0], [2, 26.8], [11.6, 26.8], [21, 26.8]]
  ];
  const CARTPATHS = [
    [[50.5, 21], [24, 21], [24, 24], [21, 24], [21, 27], [26, 27], [26, 28], [35, 28]],
    [[50.5, 21], [24, 21], [24, 18], [18, 18], [18, 21], [2, 21], [2, 30]],
    [[50.5, 21], [24, 21], [24, 24], [21, 24], [21, 27], [26, 27], [26, 36]],
    [[35, 28], [26, 28], [26, 27], [21, 27], [21, 24], [24, 24], [24, 21], [50.5, 21]],
    [[2, 30], [2, 21], [18, 21], [18, 18], [24, 18], [24, 21], [50.5, 21]],
    [[8, 40], [2, 40], [2, 21], [18, 21], [18, 24], [24, 24], [24, 21], [50.5, 21]],
    // Телеги с припасами и ресурсами по новым квартальным каменным дорожкам
    [[50.5, 21], [31.0, 21], [31.0, 14.0], [21, 14.0], [21, 8.0], [8.4, 8.0], [8.4, 21], [18, 21]],
    [[50.5, 21], [31.8, 21], [31.8, 34.0], [26, 34.0], [26, 31.4], [11.6, 31.4], [11.6, 21], [2, 21]],
    [[2, 31.4], [11.6, 31.4], [21.2, 31.4], [21.2, 27], [26, 27], [26, 28], [31.8, 28], [31.8, 21], [50.5, 21]],
    [[38.6, 14.0], [31.0, 14.0], [31.0, 21], [50.5, 21]]
  ];
  const RIDERPATHS = [
    [[50.5, 21], [31.0, 21], [31.0, 8.2], [21, 8.2], [21, 14.0], [8.4, 14.0], [8.4, 21], [18, 21], [24, 21], [50.5, 21]],
    [[8.4, 5.2], [8.4, 14.0], [21, 14.0], [31.0, 14.0], [31.0, 21], [31.8, 21], [31.8, 34.0], [39.0, 34.0]],
    [[2, 21], [11.6, 21], [11.6, 31.4], [26, 31.4], [26, 28], [31.8, 28], [31.8, 21], [42, 21]],
    [[21, 2], [21, 8.2], [38.6, 8.2], [31.0, 8.2], [31.0, 21], [24, 21], [24, 18], [18, 18], [18, 21], [2, 21]]
  ];
  const PATROLS = [
    [[42, 21], [24, 21], [24, 18], [18, 18], [18, 24], [24, 24], [24, 21], [42, 21]],
    [[21, 2], [21, 18], [24, 18], [24, 24], [21, 24], [21, 27], [26, 27], [26, 28], [40, 28]],
    [[40, 28], [26, 28], [26, 27], [21, 27], [21, 24], [24, 24], [24, 21], [42, 21]],
    [[2, 40], [2, 21], [18, 21], [18, 18], [21, 18], [21, 2]],
    [[21, 8.2], [31.0, 8.2], [31.0, 21], [31.8, 21], [31.8, 34.0], [26, 34.0], [26, 27], [21, 27]]
  ];
  // Ночные патрули стражников с фонарями — строго вдоль всех 4 крепостных стен и у ворот
  const WALL_NIGHT_PATROLS = [
    [[1.4, 2.0], [1.4, 19.6], [1.4, 2.0]],
    [[1.4, 22.4], [1.4, 40.4], [1.4, 22.4]],
    [[2.0, 1.4], [20.0, 1.4], [2.0, 1.4]],
    [[22.0, 1.4], [40.4, 1.4], [22.0, 1.4]],
    [[2.0, 40.6], [20.5, 40.6], [2.0, 40.6]],
    [[21.5, 40.6], [40.4, 40.6], [21.5, 40.6]],
    [[40.6, 2.0], [40.6, 19.5], [40.6, 2.0]],
    [[40.6, 22.5], [40.6, 40.4], [40.6, 22.5]]
  ];

  const City = {
    cam: { x: 0, y: 672, z: 0.84 },
    ground: null, wallBack: null, wallFront: null, wallTier: -1, civColor: null,
    particles: [], walkers: [], clouds: [], sparks: [], birds: [],
    hover: null,
    bubbles: [],
    effects: [],
    timeMode: 'auto',
    _t: 0
  };
  City.setTimeOfDay = function (mode) {
    const m = (mode === 'day' || mode === 'dusk' || mode === 'night') ? mode : 'auto';
    City.timeMode = m;
    return m;
  };
  City.getTimeOfDay = function (now) {
    if (window.DayNight && window.DayNight.evaluateCycle) {
      return window.DayNight.evaluateCycle(now != null ? now : Date.now(), City.timeMode);
    }
    return { mode: City.timeMode, phase: 'day', label: 'День', cyclePos: 0.5, duskFactor: 0, nightFactor: 0, lampAlpha: 0, onlyWallGuards: false, tint: { r: 0, g: 0, b: 0, a: 0 } };
  };
  const PE = window.People;
  let SEQ = 1;

  function iso(gx, gy) { return [(gx - gy) * TW / 2, (gx + gy) * TH / 2]; }
  City.iso = iso;

  /* ---------------------- земля и стена (кэш) ---------------------- */
  const ORX = (G1 - G0) * TW / 2 + 40, ORY = -G0 * 2 * TH / 2 + 120; // смещение начала координат в кэше
  const CW = (G1 - G0) * TW + 80, CH = (G1 - G0) * TH + 240;
  function riverX(gy) { return -5 - Math.sin(gy * 0.5) * 1.1 - Math.sin(gy * 0.17) * 0.8; }
  function isRiver(gx, gy) { return gx < -2 && Math.abs(gx - riverX(gy)) < 1.7; }
  // бесшовные фактуры травы и грунта
  function texTile(kind) {
    if ((kind === 'lawn' || kind === 'wild') && window.NatureArt && window.NatureArt.createGrassTile) {
      return window.NatureArt.createGrassTile(kind);
    }
    const S = 192, c = document.createElement('canvas'); c.width = S; c.height = S;
    const g = c.getContext('2d');
    const r = A.rnd(A.hash('tex' + kind));
    const base = { lawn: '#6ea149', wild: '#5f913d', dirt: '#cfb47e', stone: '#b7b0a0', cobble: '#a9a192', field: '#8a6a3c' }[kind];
    g.fillStyle = base; g.fillRect(0, 0, S, S);
    const dot = (x, y, f) => { for (const dx of [0, -S, S]) for (const dy of [0, -S, S]) f(x + dx, y + dy); };
    for (let i = 0; i < 26; i++) {
      const x = r() * S, y = r() * S, rr = 10 + r() * 30, k = (r() - 0.5) * 0.16;
      dot(x, y, (xx, yy) => { const gr = g.createRadialGradient(xx, yy, 0, xx, yy, rr); gr.addColorStop(0, A.shade(base, k) + 'aa'); gr.addColorStop(1, A.shade(base, k) + '00'); g.fillStyle = gr; g.fillRect(xx - rr, yy - rr, rr * 2, rr * 2); });
    }
    if (kind === 'dirt') {
      for (let i = 0; i < 260; i++) { const x = r() * S, y = r() * S, rr = 0.6 + r() * 1.8; g.fillStyle = r() < 0.5 ? 'rgba(110,85,50,0.35)' : 'rgba(255,245,215,0.35)'; dot(x, y, (xx, yy) => { g.beginPath(); g.ellipse(xx, yy, rr * 1.4, rr, 0, 0, 7); g.fill(); }); }
    } else if (kind === 'stone') {
      g.strokeStyle = 'rgba(70,65,55,0.45)'; g.lineWidth = 1;
      for (let i = -S; i < S * 2; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S / 2); g.stroke(); g.beginPath(); g.moveTo(i, S); g.lineTo(i + S, S / 2); g.stroke(); }
      for (let i = 0; i < 160; i++) { const x = r() * S, y = r() * S; g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)'; dot(x, y, (xx, yy) => g.fillRect(xx, yy, 6, 3)); }
    } else if (kind === 'cobble') {
      // Средневековая каменная брусчатка из тёплого и прохладного булыжника
      g.fillStyle = '#736c60';
      g.fillRect(0, 0, S, S);
      const tones = ['#c5bcab', '#b8af9e', '#aba291', '#9e9686', '#cfc7b8', '#968f80'];
      const rowH = 12;
      const drawCobble = (xx, yy, w, h, col) => {
        g.fillStyle = col;
        g.beginPath();
        g.ellipse(xx + w * 0.5, yy + h * 0.5, w * 0.48, h * 0.44, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = 'rgba(255,250,235,0.22)';
        g.beginPath();
        g.ellipse(xx + w * 0.44, yy + h * 0.34, w * 0.30, h * 0.20, 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = 'rgba(56,50,42,0.52)';
        g.lineWidth = 0.85;
        g.beginPath();
        g.ellipse(xx + w * 0.5, yy + h * 0.5, w * 0.48, h * 0.44, 0, 0, Math.PI * 2);
        g.stroke();
      };
      for (let ry = 0; ry < S; ry += rowH) {
        const stagger = ((ry / rowH) % 2) * 10;
        for (let rx = 0; rx < S; rx += 20) {
          const sx = rx + stagger + (r() - 0.5) * 2.0;
          const sy = ry + (r() - 0.5) * 1.2;
          const w = 16.5 + (r() - 0.5) * 2.2;
          const h = 9.2 + (r() - 0.5) * 1.1;
          const col = tones[Math.floor(r() * tones.length)];
          const xs = sx + w > S ? [sx, sx - S] : (sx < 0 ? [sx, sx + S] : [sx]);
          const ys = sy + h > S ? [sy, sy - S] : (sy < 0 ? [sy, sy + S] : [sy]);
          for (let xi = 0; xi < xs.length; xi++) {
            for (let yi = 0; yi < ys.length; yi++) drawCobble(xs[xi], ys[yi], w, h, col);
          }
        }
      }
      // лёгкие вкрапления мха между камнями
      g.fillStyle = 'rgba(84,116,52,0.26)';
      for (let i = 0; i < 28; i++) {
        const mx = r() * S, my = r() * S;
        g.beginPath(); g.ellipse(mx, my, 2.4, 1.4, 0, 0, 7); g.fill();
      }
    }
    return g.createPattern(c, 'repeat');
  }
  function gpoly(ctx, pts) { ctx.beginPath(); pts.forEach((q, i) => { const p = iso(q[0], q[1]); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath(); }
  function grect(ctx, x0, y0, x1, y1) { gpoly(ctx, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]); }
  function drawStoneSegment(ctx, x0, y0, x1, y1, halfW, cobblePat) {
    const a = iso(x0, y0), b = iso(x1, y1);
    const wPx = halfW * 38;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // мягкая травяно-земляная кромка вдоль каменной дорожки
    ctx.strokeStyle = 'rgba(54,66,34,0.34)';
    ctx.lineWidth = wPx + 10;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    // каменный бордюр
    ctx.strokeStyle = '#6c6558';
    ctx.lineWidth = wPx + 4.5;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    // полотно из брусчатки
    ctx.strokeStyle = cobblePat;
    ctx.lineWidth = wPx;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    // светлый бордюрный кант
    ctx.strokeStyle = 'rgba(242,235,218,0.22)';
    ctx.lineWidth = Math.max(1.2, wPx * 0.22);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    ctx.restore();
  }
  function drawCircularFoundation(ctx, f, cobblePat) {
    const p = iso(f.x, f.y);
    const rx = f.radius * TW * 0.56;
    const ry = rx * 0.50;
    ctx.save();
    // мягкая тень фундамента на траве
    ctx.fillStyle = 'rgba(32,48,20,0.34)';
    ctx.beginPath();
    ctx.ellipse(p[0], p[1] + 2.5, rx + 6, ry + 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // внешний каменный бордюр
    ctx.fillStyle = '#797164';
    ctx.beginPath();
    ctx.ellipse(p[0], p[1], rx + 2.5, ry + 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#534c42';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // основная круглая выкладка камнем (брусчатка)
    ctx.fillStyle = cobblePat;
    ctx.beginPath();
    ctx.ellipse(p[0], p[1], rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    // концентрические круги и радиальные швы каменной кладки
    ctx.strokeStyle = 'rgba(66,58,48,0.48)';
    ctx.lineWidth = 1.15;
    const rings = f.t === 'cityhall' ? [0.84, 0.62, 0.38] : [0.76, 0.46];
    rings.forEach((rk) => {
      ctx.beginPath();
      ctx.ellipse(p[0], p[1], rx * rk, ry * rk, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    // радиальные бордюрные плиты по окружности (эффект веерной каменной кладки)
    const stones = Math.max(14, Math.min(32, Math.round(rx / 3.4)));
    for (let i = 0; i < stones; i++) {
      const ang = (i / stones) * Math.PI * 2;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      ctx.strokeStyle = 'rgba(58,52,44,0.46)';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(p[0] + ca * rx * 0.76, p[1] + sa * ry * 0.76);
      ctx.lineTo(p[0] + ca * (rx + 2), p[1] + sa * (ry + 1.2));
      ctx.stroke();
      // тёплый блик на каждом втором бордюрном камне
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(248,242,226,0.18)';
        ctx.beginPath();
        ctx.ellipse(p[0] + ca * rx * 0.88, p[1] + sa * ry * 0.88, 3.0, 1.5, ang, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // внутренний светлый ободок и декоративный медальон у Ратуши/Монумента
    ctx.strokeStyle = 'rgba(255,248,230,0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(p[0], p[1] - 0.6, rx * 0.96, ry * 0.96, 0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    if (f.t === 'cityhall' || f.t === 'monument') {
      ctx.strokeStyle = 'rgba(218,184,108,0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(p[0], p[1], rx * 0.62, ry * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  function buildGround(tier, civColor, builtSet) {
    const c = document.createElement('canvas'); c.width = CW; c.height = CH;
    const ctx = c.getContext('2d');
    ctx.translate(ORX, ORY);
    const r = A.rnd(A.hash('ground_v2'));
    ctx.fillStyle = texTile('wild'); ctx.fillRect(-ORX, -ORY, CW, CH);
    // живописные солнечные луга, мягкие склоны и затенённые рощи вокруг города
    for (let i = 0; i < 110; i++) {
      const gx = G0 + r() * (G1 - G0), gy = G0 + r() * (G1 - G0);
      if (gx > -0.5 && gx < 42.5 && gy > -0.5 && gy < 42.5) continue;
      const p = iso(gx, gy), rr = 75 + r() * 165, k = r();
      const col = k < 0.42 ? '142,188,76' : k < 0.76 ? '56,102,40' : '188,184,96';
      const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], rr); g.addColorStop(0, 'rgba(' + col + ',0.30)'); g.addColorStop(1, 'rgba(' + col + ',0)');
      ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(1, 0.54); ctx.translate(-p[0], -p[1]); ctx.fillStyle = g; ctx.fillRect(p[0] - rr, p[1] - rr, rr * 2, rr * 2); ctx.restore();
    }
    // поля за стеной
    [[44.5, 4, 49, 12.5, '#c9a64a'], [44.5, 25, 49.5, 34, '#8aa24a'], [10, 44.5, 18, 49.5, '#d8b85a'], [25, 44.5, 35, 49, '#a0a84a'], [-3, 44.0, 4, 49, '#c9a64a']].forEach((f, i) => {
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
    // сочный ухоженный луг внутри стен
    ctx.fillStyle = texTile('lawn'); grect(ctx, 0, 0, 42, 42); ctx.fill();
    // мягкие солнечные пятна на городском газоне для глубины и объёма
    for (let i = 0; i < 42; i++) {
      const gx = 1.5 + r() * 39, gy = 1.5 + r() * 39;
      const p = iso(gx, gy), rr = 70 + r() * 125;
      const warm = i % 2 === 0;
      const col = warm ? '168,208,98' : '64,112,44';
      const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], rr);
      g.addColorStop(0, 'rgba(' + col + ',' + (warm ? '0.20' : '0.16') + ')');
      g.addColorStop(1, 'rgba(' + col + ',0)');
      ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(1, 0.55); ctx.translate(-p[0], -p[1]);
      ctx.fillStyle = g; ctx.fillRect(p[0] - rr, p[1] - rr, rr * 2, rr * 2);
      ctx.restore();
    }
    // река с песчаной отмелью, зелёной береговой каймой и глубиной
    const pts = []; for (let gy = G0 - 2; gy <= G1 + 2; gy += 0.5) pts.push(iso(riverX(gy), gy));
    const stroke = (w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath(); pts.forEach((p, i) => { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke(); };
    stroke(164, 'rgba(66,108,42,0.40)'); stroke(134, '#c7ba88'); stroke(112, '#5998c9'); stroke(86, '#3d7db4'); stroke(48, '#2d6296');
    for (let i = 0; i < 120; i++) { const k = Math.floor(r() * pts.length), p = pts[k]; ctx.strokeStyle = 'rgba(255,255,255,' + (0.12 + r() * 0.18) + ')'; ctx.lineWidth = 1.4; const ox = (r() - 0.5) * 68; ctx.beginPath(); ctx.moveTo(p[0] + ox - 8, p[1] + (r() - 0.5) * 28); ctx.quadraticCurveTo(p[0] + ox, p[1] - 3 + (r() - 0.5) * 28, p[0] + ox + 8, p[1] + (r() - 0.5) * 28); ctx.stroke(); }
    // каменные дороги и дорожки ко всем строениям из средневековой брусчатки
    const cobble = texTile('cobble');
    const hasBuilt = function (t, n) { return !builtSet || builtSet.has(t + ':' + n); };
    // 1. Второстепенные каменные дорожки в кварталах
    DIST_ROADS.forEach((sg) => drawStoneSegment(ctx, sg[0], sg[1], sg[2], sg[3], 0.42, cobble));
    // 2. Подъездные каменные дорожки к каждому построенному строению
    BUILDING_PATHS.forEach((bp) => { if (hasBuilt(bp.t, bp.n)) drawStoneSegment(ctx, bp.x0, bp.y0, bp.x1, bp.y1, 0.34, cobble); });
    // 3. Главные каменные проспекты города
    ROADSEG.forEach((sg) => {
      ctx.fillStyle = 'rgba(54,66,34,0.34)';
      grect(ctx, Math.min(sg[0], sg[2]) - 0.72, Math.min(sg[1], sg[3]) - 0.72, Math.max(sg[0], sg[2]) + 0.72, Math.max(sg[1], sg[3]) + 0.72);
      ctx.fill();
      ctx.fillStyle = '#6c6558';
      grect(ctx, Math.min(sg[0], sg[2]) - 0.62, Math.min(sg[1], sg[3]) - 0.62, Math.max(sg[0], sg[2]) + 0.62, Math.max(sg[1], sg[3]) + 0.62);
      ctx.fill();
    });
    ROADSEG.forEach((sg) => {
      ctx.fillStyle = cobble;
      grect(ctx, Math.min(sg[0], sg[2]) - 0.52, Math.min(sg[1], sg[3]) - 0.52, Math.max(sg[0], sg[2]) + 0.52, Math.max(sg[1], sg[3]) + 0.52);
      ctx.fill();
    });
    // парадная каменная тропа вдоль внутренней стороны крепостных стен (для ночного караула)
    [[1.4, 1.4, 40.6, 1.4], [1.4, 1.4, 1.4, 40.6], [1.4, 40.6, 40.6, 40.6], [40.6, 1.4, 40.6, 40.6]].forEach((sg) => {
      drawStoneSegment(ctx, sg[0], sg[1], sg[2], sg[3], 0.24, cobble);
    });
    // площадь у ратуши — декоративная брусчатка с бордюром
    ctx.fillStyle = 'rgba(54,48,38,0.42)'; grect(ctx, 17.2, 17.2, 24.8, 24.8); ctx.fill();
    ctx.fillStyle = texTile('stone'); grect(ctx, 17.4, 17.4, 24.6, 24.6); ctx.fill();
    ctx.strokeStyle = '#8b8374'; ctx.lineWidth = 3.2; grect(ctx, 17.4, 17.4, 24.6, 24.6); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,245,220,0.30)'; ctx.lineWidth = 1.2; grect(ctx, 17.6, 17.6, 24.4, 24.4); ctx.stroke();
    // 4. Круглая каменная выкладка (фундамент) под КАЖДЫМ построенным строением (у Склада свой мощёный дворик с травяной кромкой)
    FOUNDATIONS.forEach((f) => { if (f.t !== 'storehouse' && hasBuilt(f.t, f.n)) drawCircularFoundation(ctx, f, cobble); });
    // тень у подножия стен (изнутри и снаружи)
    const wallShadow = (x0, y0, x1, y1, al) => { ctx.fillStyle = 'rgba(24,38,16,' + (al || 0.22) + ')'; grect(ctx, x0, y0, x1, y1); ctx.fill(); };
    wallShadow(0, 0, 42, 1.15, 0.22); wallShadow(0, 0, 1.15, 42, 0.22);
    wallShadow(0, 42, 42.9, 43.1, 0.20); wallShadow(42, 0, 43.1, 42.9, 0.20);
    return c;
  }
  /* ---------------------- стены и ворота ---------------------- */
  const CP = A.cityProps;
  const WALL_TOWERS = [[0, 0], [42, 0], [0, 42], [42, 42], [0, 14], [0, 28], [14, 0], [28, 0], [42, 11], [42, 31], [14, 42], [28, 42]];
  function wallHeightForTier(tier) { return tier === 0 ? 20 : 20 + tier * 5; }
  function stakeRun(x0, y0, x1, y1, h, col) {
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    return { d: mx + my, z: 0, draw: function (ctx) {
      const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 0.15));
      for (let i = 0; i <= n; i++) {
        const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
        const hh = h + ((i * 37) % 5) - 2;
        const a = A.P(x, y, 0), b = A.P(x, y, hh);
        ctx.strokeStyle = '#331f10'; ctx.lineWidth = 6.2; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1] + 3); ctx.stroke();
        ctx.strokeStyle = A.shade(col, -0.18); ctx.lineWidth = 4.6; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1] + 3); ctx.stroke();
        ctx.strokeStyle = A.shade(col, 0.14); ctx.lineWidth = 2.0; ctx.beginPath(); ctx.moveTo(a[0] - 1, a[1]); ctx.lineTo(b[0] - 1, b[1] + 3); ctx.stroke();
        ctx.fillStyle = A.shade(col, 0.30); ctx.beginPath(); ctx.moveTo(b[0] - 2.6, b[1] + 3); ctx.lineTo(b[0], b[1] - 4.5); ctx.lineTo(b[0] + 2.6, b[1] + 3); ctx.closePath(); ctx.fill();
      }
      // Перекладины частокола и деревянные укосины
      ctx.strokeStyle = '#472a14'; ctx.lineWidth = 2.6;
      [h * 0.28, h * 0.72].forEach((z) => { const a = A.P(x0, y0, z), b = A.P(x1, y1, z); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
    } };
  }
  function woodTower(x, y, h, civ) {
    return { d: x + y, z: 0, draw: function (ctx) {
      // Каменное основание деревянной сторожевой башни
      CP.tbox(x, y, 0, 0.92, 0.92, 5, '#8a8274', { tex: 'stone', plinth: false }).draw(ctx);
      ctx.strokeStyle = '#4f321b'; ctx.lineWidth = 3.4;
      [[-0.36, -0.36], [0.36, -0.36], [0.36, 0.36], [-0.36, 0.36]].forEach((c) => { const a = A.P(x + c[0], y + c[1], 4), b = A.P(x + c[0] * 0.85, y + c[1] * 0.85, h); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
      ctx.lineWidth = 1.6;
      [[-0.36, 0.36, 0.36, 0.36], [0.36, -0.36, 0.36, 0.36]].forEach((q) => {
        const a = A.P(x + q[0], y + q[1], 6), b = A.P(x + q[2] * 0.85, y + q[3] * 0.85, h * 0.72);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      });
      // Боевая площадка с бруствером и шатровой крышей
      CP.tbox(x, y, h, 0.92, 0.92, 9, '#8c5a30', { tex: 'plank', plinth: false }).draw(ctx);
      A.pyramid(x, y, h + 16, 1.12, 1.12, 16, A.shade(civ, -0.15), { tip: '#d8aa3c' }).draw(ctx);
      ctx.strokeStyle = '#362111'; ctx.lineWidth = 1.8;
      [[-0.42, 0.42], [0.42, 0.42], [0.42, -0.42]].forEach((c) => { const a = A.P(x + c[0], y + c[1], h + 9), b = A.P(x + c[0], y + c[1], h + 16); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
    } };
  }
  function stoneTower(x, y, h, tier, civ, r) {
    const rad = r || 0.60;
    const col = tier === 2 ? '#cfc5b2' : '#a1998a';
    const baseCol = tier === 2 ? '#a59b88' : '#7f786a';
    const roofCol = tier === 2 ? A.shade(civ, -0.06) : A.shade(civ, -0.15);
    const out = [
      // Массивный цоколь бастиона с тёмным каменным фундаментом
      { d: x + y - 0.01, z: 0, draw: function (ctx) {
        CP.ttower(x, y, 0, rad * 1.20, 9.5, baseCol, { battle: false, win: false }).draw(ctx);
        CP.ttower(x, y, 8.5, rad, h - 8.5, col, { battle: false, win: true }).draw(ctx);
        // Выступающий пояс-машикули с зубцами под крышей
        CP.ttower(x, y, h - 4.5, rad * 1.18, 6.2, A.shade(col, 0.11), { battle: true, win: false }).draw(ctx);
        if (tier >= 2) {
          const c = A.P(x, y, h - 4.5);
          ctx.strokeStyle = '#e5b942'; ctx.lineWidth = 2.0;
          ctx.beginPath(); ctx.ellipse(c[0], c[1] + 2, rad * 38, rad * 17, 0, 0.15, Math.PI - 0.15); ctx.stroke();
        }
      } },
      A.cone(x, y, h + 1.8, rad * 1.28, 26 + tier * 5, roofCol, { tip: '#ffd966' })
    ];
    out[1].d = x + y + 0.01; out[1].z = 55;
    return out;
  }
  function wallPrims(tier, civ, part) {
    const out = [];
    const L = 0, R = 42;
    const isFront = (x, y) => x >= R - 0.01 || y >= R - 0.01;
    const want = (x, y) => (part === 'front') === isFront(x, y);
    const H = wallHeightForTier(tier);
    const col = tier === 2 ? '#cec4b0' : '#a1998a';
    const trimCol = tier === 2 ? '#e0b33e' : '#787163';
    const seg = (x0, y0, x1, y1, idx) => {
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      if (!want(mx, my)) return;
      if (tier === 0) out.push(stakeRun(x0, y0, x1, y1, H, '#8a5a30'));
      else {
        const ax = y0 === y1;
        const w = ax ? Math.abs(x1 - x0) + 0.03 : 0.68;
        const d = ax ? 0.68 : Math.abs(y1 - y0) + 0.03;
        const b = CP.tbox(mx, my, 0, w, d, H, col, { tex: 'stone', battle: true, plinth: true, top: A.shade(col, 0.15), trim: trimCol });
        out.push(b);
        // Каменные контрфорсы и бойницы через каждые 3 секции
        if (idx % 3 === 1) {
          out.push({ d: mx + my + 0.02, z: 2, draw: function (ctx) {
            const bw = ax ? 0.24 : 0.78, bd = ax ? 0.78 : 0.24;
            CP.tbox(mx, my, 0, bw, bd, H - 3, A.shade(col, -0.06), { tex: 'stone', plinth: false }).draw(ctx);
            // Узкая бойница в стене
            const ap = ax ? A.P(mx + 0.36, my + 0.33, H * 0.56) : A.P(mx + 0.33, my + 0.36, H * 0.56);
            ctx.fillStyle = '#251c14'; ctx.fillRect(ap[0] - 1.1, ap[1] - 3.6, 2.2, 7.0);
          } });
        }
        // Настенные гербовые знамёна на передних стенах (T1/T2)
        if (part === 'front' && idx % 6 === 3) {
          out.push({ d: mx + my + 0.05, z: 4, draw: function (ctx) {
            const bx = ax ? mx : mx + 0.36, by = ax ? my + 0.36 : my;
            const p = A.P(bx, by, H - 3);
            ctx.fillStyle = civ; ctx.strokeStyle = '#e5b942'; ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(p[0] - 4.5, p[1]); ctx.lineTo(p[0] + 4.5, p[1]);
            ctx.lineTo(p[0] + 4.5, p[1] + 12); ctx.lineTo(p[0], p[1] + 15.5); ctx.lineTo(p[0] - 4.5, p[1] + 12);
            ctx.closePath(); ctx.fill(); ctx.stroke();
          } });
        }
      }
    };
    for (let i = L; i < R; i++) {
      seg(i, L, i + 1, L, i); seg(L, i, L, i + 1, i);
      seg(i, R, i + 1, R, i);
      if (!(i >= 20 && i <= 21)) seg(R, i, R, i + 1, i);
    }
    WALL_TOWERS.forEach((t) => {
      if (!want(t[0], t[1])) return;
      if (tier === 0) out.push(woodTower(t[0], t[1], 29, civ));
      else stoneTower(t[0], t[1], H + 18, tier, civ).forEach((q) => out.push(q));
    });
    if (part === 'front') gatePrims(tier, civ, H).forEach((q) => out.push(q));
    return out;
  }
  // парадная надвратная крепость-барбакан: две мощные башни, сводчатая арка, решётка, герб и створки
  function gatePrims(tier, civ, H) {
    const out = [];
    const x = 42, cy = 21;
    if (tier === 0) {
      out.push(woodTower(x, cy - 1.5, 34, civ), woodTower(x, cy + 1.5, 34, civ));
      out.push({ d: x + cy + 0.25, z: 32, draw: function (ctx) {
        CP.tbox(x, cy, 26, 0.65, 2.3, 8, '#8a5a30', { tex: 'plank', plinth: false }).draw(ctx);
        doors(ctx, x, cy, 26, '#7a4a22');
        bannerAt(ctx, x + 0.34, cy, 25, civ);
      } });
      return out;
    }
    const col = tier === 2 ? '#d4cab6' : '#a49c8d';
    stoneTower(x, cy - 1.65, H + 30, tier, civ, 0.74).forEach((q) => out.push(q));
    stoneTower(x, cy + 1.65, H + 30, tier, civ, 0.74).forEach((q) => out.push(q));
    out.push({ d: x + cy + 0.35, z: 42, draw: function (ctx) {
      // Надвратный барбакан с зубцами и золотым карнизом
      CP.tbox(x, cy, H - 1, 0.92, 2.35, 16, col, { tex: 'stone', battle: true, plinth: false, trim: tier === 2 ? '#e5b942' : '#787163' }).draw(ctx);
      // Каменный свод арки с замковым камнем
      const pt = (a, z) => [x + 0.445, cy + a, z];
      const arc = [];
      for (let i = 0; i <= 14; i++) { const k = Math.PI * i / 14; arc.push(pt(Math.cos(k) * 1.02, H - 1 + Math.sin(k) * 7.5)); }
      CP.poly(ctx, [pt(1.02, H - 1), pt(1.18, H - 1), pt(1.18, H + 9)].concat(arc.reverse()).concat([pt(-1.18, H + 9), pt(-1.18, H - 1), pt(-1.02, H - 1)]), A.shade(col, -0.10));
      // Кованая железная решётка-герса с зубьями
      ctx.strokeStyle = '#252629'; ctx.lineWidth = 1.6;
      for (let k = -0.88; k <= 0.88; k += 0.22) {
        const a = A.P(x + 0.45, cy + k, H + 6), b = A.P(x + 0.45, cy + k, H - 3);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        const tip = A.P(x + 0.45, cy + k, H - 5.5);
        ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(tip[0], tip[1]); ctx.stroke();
      }
      [H + 3, H - 0.5].forEach((hz) => {
        const hb = A.P(x + 0.45, cy - 0.96, hz), hc = A.P(x + 0.45, cy + 0.96, hz);
        ctx.beginPath(); ctx.moveTo(hb[0], hb[1]); ctx.lineTo(hc[0], hc[1]); ctx.stroke();
      });
      doors(ctx, x, cy, H - 1, '#68411f');
      // Гербовый щит и парадное знамя над воротами
      bannerAt(ctx, x + 0.46, cy, H + 12, civ);
      // Кронштейны для анимированных факелов по бокам арки
      [cy - 1.05, cy + 1.05].forEach((y) => {
        const p = A.P(x + 0.50, y, H - 6);
        ctx.fillStyle = '#3a2416'; ctx.fillRect(p[0] - 1.4, p[1] - 4, 2.8, 9);
      });
    } });
    return out;
  }
  function doors(ctx, x, cy, h, col) {
    [[cy - 1.0, -1], [cy + 1.0, 1]].forEach((d) => {
      const y = d[0];
      CP.poly(ctx, [[x + 0.42, y, 0], [x - 0.38, y - d[1] * 0.05, 0], [x - 0.38, y - d[1] * 0.05, h - 2], [x + 0.42, y, h - 2]], A.shade(col, d[1] > 0 ? -0.2 : 0.05));
      ctx.strokeStyle = 'rgba(28,18,10,0.65)'; ctx.lineWidth = 0.9;
      for (let k = 0.18; k < 0.72; k += 0.16) { const a = A.P(x + 0.40 - k, y, 0), b = A.P(x + 0.40 - k, y, h - 2); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    });
  }
  function bannerAt(ctx, x, y, z, civ) {
    const a = A.P(x, y - 0.34, z), b = A.P(x, y + 0.34, z);
    ctx.fillStyle = civ; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(b[0], b[1] + 24); ctx.lineTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 31); ctx.lineTo(a[0], a[1] + 24); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e5b942'; ctx.lineWidth = 1.4; ctx.stroke();
    A.sym(ctx, 'crown', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 12, 12, '#ffe182');
  }
  function buildWallBack(tier, civColor) {
    const c = document.createElement('canvas'); c.width = CW; c.height = CH;
    const ctx = c.getContext('2d');
    ctx.translate(ORX, ORY);
    A.renderPrims(ctx, wallPrims(tier, civColor, 'back'));
    return c;
  }
  function buildWallFront(tier, civColor) {
    const c = document.createElement('canvas'); c.width = CW; c.height = CH;
    const ctx = c.getContext('2d');
    ctx.translate(ORX, ORY);
    A.renderPrims(ctx, wallPrims(tier, civColor, 'front'));
    return c;
  }

  // Живые анимации поверх стен: факелы на воротах и развевающиеся вымпелы на башнях
  function drawWallAnimations(ctx, tier, civColor, t, vis) {
    const H = wallHeightForTier(tier);
    const towerTopZ = tier === 0 ? 61 : H + 46 + tier * 5;
    WALL_TOWERS.forEach((tw, idx) => {
      if (!vis(tw[0], tw[1])) return;
      const p = A.P(tw[0], tw[1], towerTopZ);
      A.drawFlag(ctx, p[0], p[1], 0.94, civColor, t, idx * 1.7 + 0.5);
    });
    // Вымпелы на двух башнях главных ворот
    const gateTopZ = tier === 0 ? 66 : H + 58 + tier * 5;
    [[42, 19.35], [42, 22.65]].forEach((gt, idx) => {
      if (!vis(gt[0], gt[1])) return;
      const p = A.P(gt[0], gt[1], gateTopZ);
      A.drawFlag(ctx, p[0], p[1], 1.08, civColor, t, 20 + idx * 1.9);
    });
    // Мерцающие факелы по бокам арки ворот
    if (tier >= 1 && vis(42, 21)) {
      [19.95, 22.05].forEach((gy, idx) => {
        const p = A.P(42.50, gy, H - 6);
        const fl = 6.5 + Math.sin(t * 11.2 + idx * 2.4) * 2.0;
        const sway = Math.sin(t * 8.1 + idx * 1.7) * 1.3;
        const gr = ctx.createRadialGradient(p[0], p[1] - 6, 0, p[0], p[1] - 6, 17);
        gr.addColorStop(0, 'rgba(255,185,65,0.52)');
        gr.addColorStop(1, 'rgba(255,110,20,0)');
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.arc(p[0], p[1] - 6, 17, 0, 7); ctx.fill();
        ctx.fillStyle = '#ff8b20';
        ctx.beginPath(); ctx.moveTo(p[0] - 2.6, p[1] - 3); ctx.quadraticCurveTo(p[0] + sway, p[1] - 3 - fl * 1.5, p[0] + 2.6, p[1] - 3); ctx.fill();
        ctx.fillStyle = '#ffec84';
        ctx.beginPath(); ctx.moveTo(p[0] - 1.3, p[1] - 3); ctx.quadraticCurveTo(p[0] + sway * 0.5, p[1] - 3 - fl * 0.9, p[0] + 1.3, p[1] - 3); ctx.fill();
      });
    }
  }

  /* ---------------------- живые крупные деревья и травы ---------------------- */
  // Внутренние парковые деревья — БЕЗ некликабельных жилых домиков, с безопасным экранным и тайловым отступом от всех 39 слотов
  function insideTrees() {
    const out = [];
    const slotBoxes = [];
    for (const t in SLOTS) {
      const list = Array.isArray(SLOTS[t][0]) ? SLOTS[t] : [SLOTS[t]];
      const pad = Math.max(2.45, sizeOf(t) * 0.5 + 1.85);
      const bh = (HEIGHT[t] || 65) + 18;
      const bw = Math.max(58, sizeOf(t) * 20 + 22);
      for (const q of list) {
        const bp = iso(q[0], q[1]);
        slotBoxes.push({ gx: q[0], gy: q[1], pad: pad, x0: bp[0] - bw, x1: bp[0] + bw, y0: bp[1] - bh, y1: bp[1] + 40 });
      }
    }
    const occupied = (gx, gy) => {
      if (gx < 2.0 || gx > 40.0 || gy < 2.0 || gy > 40.0) return true;
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          if (ROAD.has(Math.round(gx + dx) + ',' + Math.round(gy + dy))) return true;
        }
      }
      // Площадь вокруг Ратуши должна оставаться открытой
      if (gx >= 15.8 && gx <= 26.2 && gy >= 15.8 && gy <= 26.2) return true;
      const tp = iso(gx, gy);
      const tx0 = tp[0] - 48, tx1 = tp[0] + 48, ty0 = tp[1] - 130, ty1 = tp[1] + 10;
      for (let i = 0; i < slotBoxes.length; i++) {
        const sb = slotBoxes[i];
        if (Math.hypot(sb.gx - gx, sb.gy - gy) < sb.pad) return true;
        // Крона крупного дерева не должна перекрывать ни одно здание или его табличку в экранных координатах
        if (tx1 > sb.x0 && tx0 < sb.x1 && ty1 > sb.y0 && ty0 < sb.y1) return true;
      }
      return false;
    };
    const taken = [];
    for (let gx = 2.2; gx <= 39.8; gx += 1.4) {
      for (let gy = 2.2; gy <= 39.8; gy += 1.4) {
        const h = A.hash('parktree_v3_' + gx + ':' + gy);
        const n = h / 4294967296;
        if (n > 0.72) continue;
        const x = gx + ((h % 100) / 100 - 0.5) * 0.65;
        const y = gy + (((h >>> 8) % 100) / 100 - 0.5) * 0.65;
        if (occupied(x, y)) continue;
        if (taken.some((q) => Math.hypot(q[0] - x, q[1] - y) < 3.2)) continue;
        const kPick = (h >>> 16) % 100;
        const kind = kPick < 46 ? 'oak' : kPick < 70 ? 'pine' : kPick < 88 ? 'birch' : 'blossom';
        out.push({
          x: x, y: y,
          kind: kind,
          variant: (h >>> 24) % 3,
          s: 0.86 + (n / 0.72) * 0.22,
          seed: h % 1000
        });
        taken.push([x, y]);
      }
    }
    return out;
  }

  // Крупные живые рощи и леса за стенами города и вдоль реки
  function outsideTrees() {
    const back = [], front = [];
    const taken = [];
    for (let gx = G0 + 1; gx <= G1 - 1; gx += 1.5) {
      for (let gy = G0 + 1; gy <= G1 - 1; gy += 1.5) {
        const inside = gx >= -1.4 && gx <= 43.4 && gy >= -1.4 && gy <= 43.4;
        if (inside || isRiver(gx, gy) || Math.abs(gx - riverX(gy)) < 2.5) continue;
        if (ROAD.has(Math.round(gx) + ',' + Math.round(gy)) || (gy >= 18.0 && gy <= 24.4 && gx > 41.2)) continue;
        if ((gx >= 43.8 && gx <= 49.8 && ((gy >= 3.2 && gy <= 13.2) || (gy >= 24.2 && gy <= 34.8))) || (gy >= 43.8 && ((gx >= 9.2 && gx <= 18.8) || (gx >= 24.2 && gx <= 35.8) || (gx >= -3.8 && gx <= 4.8)))) continue;
        const h = A.hash('outtree_v2_' + gx + ':' + gy);
        const n = h / 4294967296;
        const grove = Math.sin(gx * 0.21 + 0.9) * Math.cos(gy * 0.18) > -0.05;
        if (n > (grove ? 0.58 : 0.22)) continue;
        const tx = gx + ((h % 100) / 100 - 0.5) * 0.9;
        const ty = gy + (((h >>> 8) % 100) / 100 - 0.5) * 0.9;
        if (taken.some((q) => Math.hypot(q[0] - tx, q[1] - ty) < 2.35)) continue;
        const kPick = (h >>> 16) % 100;
        const kind = kPick < 44 ? 'oak' : kPick < 78 ? 'pine' : kPick < 93 ? 'birch' : 'blossom';
        const tr = {
          x: tx, y: ty,
          kind: kind,
          variant: (h >>> 24) % 3,
          s: 0.92 + ((h >>> 4) % 30) * 0.011,
          seed: h % 1000
        };
        taken.push([tx, ty]);
        if (tx > 42.2 || ty > 42.2) front.push(tr);
        else back.push(tr);
      }
    }
    back.sort((a, b) => (a.x + a.y) - (b.x + b.y));
    front.sort((a, b) => (a.x + a.y) - (b.x + b.y));
    return { back: back, front: front };
  }

  // Солнечные блики на реке и живые колышущиеся пучки луговой травы
  function buildMeadowAccents() {
    const tufts = [], shimmers = [];
    for (let gy = G0; gy <= G1; gy += 1.4) {
      const rx = riverX(gy);
      shimmers.push({ x: rx + ((A.hash('sh' + gy) % 100) / 100 - 0.5) * 1.2, y: gy, idx: shimmers.length });
    }
    for (let gx = 1; gx <= 41; gx += 3) {
      for (let gy = 1; gy <= 41; gy += 3) {
        if (ROAD.has(gx + ',' + gy) || (gx >= 17 && gx <= 25 && gy >= 17 && gy <= 25)) continue;
        const h = A.hash('tuft_' + gx + ':' + gy);
        if ((h % 100) > 36) continue;
        tufts.push({
          x: gx + ((h % 50) / 50 - 0.5) * 1.6,
          y: gy + (((h >>> 8) % 50) / 50 - 0.5) * 1.6,
          flower: (h >>> 16) % 5 === 0 ? ['#fff8e0', '#ffe060', '#f4a2b8'][h % 3] : null
        });
      }
    }
    return { tufts: tufts, shimmers: shimmers };
  }

  let TREES = null;
  let OUT_TREES = null;
  let MEADOW_ACCENTS = null;
  function drawTreeItem(ctx, tr, t) {
    const p = iso(tr.x, tr.y);
    const low = !!(window.G && window.G.lowGfx);
    if (window.NatureArt && window.NatureArt.drawAnimatedTree) {
      window.NatureArt.drawAnimatedTree(ctx, p[0], p[1], tr, t, low);
      return;
    }
    A.mapTree(ctx, p[0], p[1], 1.6 * (tr.s || 1), '#3f8433', tr.kind === 'pine' ? 'pine' : 'round', A.rnd(tr.seed || 1));
  }
  function drawAnimatedMeadow(ctx, t, vis) {
    if (!MEADOW_ACCENTS || !window.NatureArt) return;
    const low = !!(window.G && window.G.lowGfx);
    if (low) return;
    // Живые блики на воде реки
    MEADOW_ACCENTS.shimmers.forEach((sh) => {
      if (!vis(sh.x, sh.y)) return;
      const p = iso(sh.x, sh.y);
      const w = window.NatureArt.computeWaterShimmer(sh.idx, t);
      ctx.strokeStyle = 'rgba(230,248,255,' + w.alpha.toFixed(3) + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(p[0] + w.offset - w.len * 0.5, p[1]);
      ctx.quadraticCurveTo(p[0] + w.offset, p[1] - 2.2, p[0] + w.offset + w.len * 0.5, p[1]);
      ctx.stroke();
    });
    // Живые колышущиеся пучки травы и полевых цветов внутри луга
    if (City.cam.z > 0.42) {
      MEADOW_ACCENTS.tufts.forEach((tf) => {
        if (!vis(tf.x, tf.y)) return;
        const p = iso(tf.x, tf.y);
        const sw = window.NatureArt.computeGrassSway(tf.x, tf.y, t);
        ctx.strokeStyle = 'rgba(58,108,34,0.68)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(p[0] - 2.5, p[1]); ctx.quadraticCurveTo(p[0] - 3 + sw * 0.4, p[1] - 4, p[0] - 4 + sw, p[1] - 7.5);
        ctx.moveTo(p[0], p[1]); ctx.quadraticCurveTo(p[0] + sw * 0.5, p[1] - 5, p[0] + sw * 1.1, p[1] - 9.0);
        ctx.moveTo(p[0] + 2.5, p[1]); ctx.quadraticCurveTo(p[0] + 3 + sw * 0.4, p[1] - 4, p[0] + 4 + sw, p[1] - 7.0);
        ctx.stroke();
        if (tf.flower) {
          ctx.fillStyle = tf.flower;
          ctx.beginPath();
          ctx.arc(p[0] + sw * 1.1, p[1] - 9.2, 1.8, 0, 7);
          ctx.fill();
        }
      });
    }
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
    const builtSet = new Set();
    for (const k in st.b) {
      const b = st.b[k];
      if (b && b.t && b.t !== 'wall') builtSet.add(b.t + ':' + (b.n || 1));
    }
    const builtKey = Array.from(builtSet).sort().join('|');
    if (!City.ground || City.wallTier !== tier || City.civColor !== civColor || City._builtKey !== builtKey) {
      City.ground = buildGround(tier, civColor, builtSet);
      City._builtKey = builtKey;
      if (City.wallTier !== tier || City.civColor !== civColor || !City.wallBack) {
        City.wallBack = buildWallBack(tier, civColor);
        City.wallFront = buildWallFront(tier, civColor);
        City.wallTier = tier; City.civColor = civColor;
        TREES = insideTrees();
        OUT_TREES = outsideTrees();
        MEADOW_ACCENTS = buildMeadowAccents();
      }
    }
    const dt = Math.max(0, Math.min(0.1, t - (City._t || t)));
    City._t = t;
    const cycle = City.getTimeOfDay(Date.now());
    const isNightOnly = !!cycle.onlyWallGuards;
    const c = City.cam;
    ctx.fillStyle = '#5a8a3a'; ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2); ctx.scale(c.z, c.z); ctx.translate(-c.x, -c.y);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(City.ground, -ORX, -ORY);
    // видимая область (в мировых пикселях) — для отсечения
    const vx0 = c.x - W / 2 / c.z - 220, vx1 = c.x + W / 2 / c.z + 220, vy0 = c.y - H / 2 / c.z - 90, vy1 = c.y + H / 2 / c.z + 300;
    const vis = (gx, gy) => { const p = iso(gx, gy); return p[0] > vx0 && p[0] < vx1 && p[1] > vy0 && p[1] < vy1; };
    drawAnimatedMeadow(ctx, t, vis);
    // крупные анимированные рощи за задними стенами и вдоль реки (строго за задней стеной)
    if (OUT_TREES && OUT_TREES.back) {
      OUT_TREES.back.forEach((tr) => { if (vis(tr.x, tr.y)) drawTreeItem(ctx, tr, t); });
    }
    ctx.drawImage(City.wallBack, -ORX, -ORY);
    const env = { P: A.P, spark: addSpark };
    // список объектов с глубиной
    const items = [], late = [], guardLanterns = [];
    const list = City.buildingsList(st);
    City._list = list;
    const upg = {};
    st.bq.forEach((q) => { upg[q.bid] = q; });
    list.forEach((b) => items.push({ d: b.x + b.y, b: b }));
    TREES.forEach((tr) => { if (vis(tr.x, tr.y)) items.push({ d: tr.x + tr.y, tree: tr }); });
    // прохожие, всадники, повозки днём и ночные стражники с фонарями вдоль стен ночью
    updateWalkers(dt, t, isNightOnly);
    City.walkers.forEach((wk) => walkerItems(wk).forEach((it) => {
      if (!vis(it.x, it.y)) return;
      if (it.part === 'wallguard') {
        const gp = iso(it.x, it.y);
        guardLanterns.push({ x: gp[0], y: gp[1], id: wk.id });
      }
      (it.x > 42.4 || it.y > 42.4 ? late : items).push(it);
    }));
    // куры у ферм (только днём и в сумерках)
    if (!isNightOnly) {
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
    }
    items.sort((a, b) => a.d - b.d);
    for (const it of items) {
      if (it.tree) {
        drawTreeItem(ctx, it.tree, t);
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
      if (b.t === 'storehouse' && window.StorehouseArt && window.StorehouseArt.hasIllustratedSprite && window.StorehouseArt.hasIllustratedSprite()) {
        const sc = 1.22;
        const hov = isHover(b);
        const shEnv = {
          P: A.P,
          spark: addSpark,
          night: cycle.nightFactor || 0,
          sunset: cycle.duskFactor || 0,
          lamp: cycle.lampAlpha || 0
        };
        if (hov) { ctx.save(); ctx.filter = 'brightness(1.12)'; }
        window.StorehouseArt.drawIllustratedSprite(ctx, p[0], p[1], sc, t, shEnv, {
          lowGfx: !!(window.G && window.G.lowGfx),
          tier: b.l >= 17 ? 2 : b.l >= 9 ? 1 : 0
        });
        if (hov) ctx.restore();
        if (q) drawScaffold(ctx, b, p, t, env);
        continue;
      }
      const spr = A.buildingSprite(b.t, b.l, civColor);
      const sc = b.t === 'cityhall' ? 1.3 : 1.22;
      const hov = isHover(b);
      if (hov) { ctx.save(); ctx.filter = 'brightness(1.15)'; }
      A.drawSprite(ctx, spr, p[0], p[1], sc);
      if (hov) ctx.restore();
      if (A.drawBuildingAnim) A.drawBuildingAnim(ctx, spr, b.x, b.y, sc, t, env);
      spr.flags.forEach((f, i) => { const fp = A.P(b.x + f[0] * sc, b.y + f[1] * sc, f[2] * sc); A.drawFlag(ctx, fp[0], fp[1], 1, civColor, t, i + b.x); });
      if (!(window.G && window.G.lowGfx) || Math.random() < 0.5) spr.smoke.forEach((s) => { if (Math.random() < 0.04) City.particles.push({ x: b.x + s[0] * sc, y: b.y + s[1] * sc, z: s[2] * sc, life: 0, max: 2.5 + Math.random() * 1.5, r: 2 + Math.random() * 2, vx: 0.1 + Math.random() * 0.1 }); });
      // работники у здания (ночью отдыхают — на улице остаются только стражники у стен)
      if (!isNightOnly && spr.actors && spr.actors.length && c.z > 0.42) {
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
    drawWallAnimations(ctx, tier, civColor, t, vis);
    // подсветка стены при наведении
    if (City.hover && City.hover.wall) {
      const h = wallHeightForTier(tier) + 2, a = 0.75 + Math.sin(t * 5) * 0.25;
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const ring = (z) => { ctx.beginPath(); [[0, 0], [42, 0], [42, 42], [0, 42], [0, 0]].forEach((q, i) => { const p = A.P(q[0], q[1], z); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); };
      ctx.globalCompositeOperation = 'lighter';
      ring(h * 0.5); ctx.strokeStyle = 'rgba(255,190,40,' + (0.28 * a) + ')'; ctx.lineWidth = h + 10; ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      ring(h); ctx.strokeStyle = 'rgba(120,70,0,' + (0.5 * a) + ')'; ctx.lineWidth = 6; ctx.stroke();
      ring(h); ctx.strokeStyle = 'rgba(255,214,64,' + a + ')'; ctx.lineWidth = 3.4; ctx.stroke();
      ring(0); ctx.strokeStyle = 'rgba(255,214,64,' + (0.7 * a) + ')'; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.restore();
    }
    // то, что снаружи перед стеной (прохожие, повозки и крупные живые деревья)
    if (OUT_TREES && OUT_TREES.front) {
      OUT_TREES.front.forEach((tr) => { if (vis(tr.x, tr.y)) late.push({ d: tr.x + tr.y, tree: tr }); });
    }
    late.sort((a, b) => a.d - b.d).forEach((it) => {
      if (it.tree) drawTreeItem(ctx, it.tree, t);
      else drawWalkerItem(ctx, it, t);
    });
    // эффекты (вспышки)
    City.effects = City.effects.filter((e) => t - e.t0 < 1.2);
    City.effects.forEach((e) => {
      const k = (t - e.t0) / 1.2; const p = iso(e.x, e.y);
      ctx.strokeStyle = 'rgba(255,230,120,' + (1 - k) + ')'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(p[0], p[1], 30 + k * 60, (30 + k * 60) / 2, 0, 0, 7); ctx.stroke();
    });
    // птицы (днём и в сумерках)
    if (!isNightOnly) drawBirds(ctx, dt, t);
    ctx.restore();
    // облака (экранные, мягко приглушаются ночью)
    drawClouds(ctx, W, H, t, dt, 1 - (cycle.nightFactor || 0) * 0.65);
    // атмосферная тонировка суток и уникальная подсветка всех зданий, стен и фонарей стражников
    if (window.DayNight) {
      window.DayNight.drawAtmosphereTint(ctx, W, H, cycle);
      if (cycle.lampAlpha > 0.02 || cycle.nightFactor > 0.35 || guardLanterns.length) {
        ctx.save();
        ctx.translate(W / 2, H / 2); ctx.scale(c.z, c.z); ctx.translate(-c.x, -c.y);
        window.DayNight.drawNightFireflies(ctx, t, cycle.nightFactor || 0, iso, vis);
        if (cycle.lampAlpha > 0.02) {
          for (let i = 0; i < list.length; i++) {
            const b = list[i];
            if (!b.empty && b.l > 0 && vis(b.x, b.y)) {
              if (b.t === 'storehouse' && window.StorehouseArt && window.StorehouseArt.drawIllustratedNightLights && window.StorehouseArt.hasIllustratedSprite && window.StorehouseArt.hasIllustratedSprite()) {
                const sp = iso(b.x, b.y);
                window.StorehouseArt.drawIllustratedNightLights(ctx, sp[0], sp[1], 1.22, t, cycle.lampAlpha, { lowGfx: !!(window.G && window.G.lowGfx) });
              } else {
                window.DayNight.drawBuildingNightLights(ctx, b, t, cycle.lampAlpha, A.P);
              }
            }
          }
          window.DayNight.drawWallNightLights(ctx, WALL_TOWERS, wallHeightForTier(tier), t, cycle.lampAlpha, A.P, vis);
        }
        const glAlpha = Math.max(0.75, cycle.lampAlpha || 0);
        for (let i = 0; i < guardLanterns.length; i++) {
          const gl = guardLanterns[i];
          window.DayNight.drawGuardLanternHalo(ctx, gl.x, gl.y, t, glAlpha, gl.id);
        }
        ctx.restore();
      }
    }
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
  function spawnWallGuard(slotIdx) {
    const civ = City.civColor || '#8d3b2f';
    const pts = WALL_NIGHT_PATROLS[slotIdx % WALL_NIGHT_PATROLS.length];
    const path = makePath(pts);
    const look = PE.look('soldier', (slotIdx + 1) * 41 + 7, civ);
    look.cape = civ;
    look.plume = slotIdx % 2 === 0 ? '#e0b33e' : null;
    const w = {
      id: SEQ++,
      kind: 'wallguard',
      wallSlot: slotIdx,
      path: path,
      dist: ((slotIdx * 0.27 + 0.13) % 1) * path.total,
      wait: 0,
      spd: 0.48,
      look: look,
      civ: civ
    };
    City.walkers.push(w);
  }
  function spawnWalker(t) {
    const civ = City.civColor || '#8d3b2f';
    const r = Math.random();
    const kinds = City.walkers.reduce((m, w) => { m[w.kind] = (m[w.kind] || 0) + 1; return m; }, {});
    let kind = 'person';
    if (r < 0.09 && (kinds.patrol || 0) < 2) kind = 'patrol';
    else if (r < 0.28 && (kinds.cart || 0) < 4) kind = 'cart';
    else if (r < 0.42 && (kinds.rider || 0) < 3) kind = 'rider';
    else if (r < 0.49 && (kinds.kids || 0) < 2) kind = 'kids';
    let pts;
    if (kind === 'patrol') pts = PATROLS[Math.floor(Math.random() * PATROLS.length)];
    else if (kind === 'cart') pts = CARTPATHS[Math.floor(Math.random() * CARTPATHS.length)];
    else if (kind === 'rider') pts = RIDERPATHS[Math.floor(Math.random() * RIDERPATHS.length)];
    else { pts = WALKPATHS[Math.floor(Math.random() * WALKPATHS.length)]; if (Math.random() < 0.5) pts = pts.slice().reverse(); }
    const w = { id: SEQ++, kind: kind, path: makePath(pts), dist: 0, wait: 0, civ: civ };
    if (kind === 'person') {
      w.role = pickRole(); w.look = PE.look(w.role, w.id * 17 + 3, civ);
      w.spd = w.role === 'child' ? 1.05 : w.role === 'noble' ? 0.5 : 0.55 + Math.random() * 0.25;
      if (Math.random() < 0.18) w.dog = '#' + ['8a6a3a', '3a2a1a', 'd8c8a8', 'a07a4a'][Math.floor(Math.random() * 4)];
      // иногда останавливается поговорить/посмотреть
      w.stops = Math.random() < 0.45 ? [w.path.total * (0.3 + Math.random() * 0.4)] : [];
    } else if (kind === 'patrol') {
      w.n = 3 + Math.floor(Math.random() * 3); w.spd = 0.55;
      w.looks = []; for (let i = 0; i < w.n; i++) { const o = PE.look('soldier', w.id * 31 + i, civ); if (i === 0) { o.plume = '#d4a017'; o.cape = civ; } w.looks.push(o); }
    } else if (kind === 'cart') {
      w.spd = 0.65; w.load = ['hay', 'barrels', 'logs', 'stone', 'sacks', 'gold'][Math.floor(Math.random() * 6)];
      w.horse = ['#7a4a26', '#5a3a22', '#e8e2d6', '#3a2a1e', '#a0703e'][Math.floor(Math.random() * 5)];
      w.driver = PE.look(Math.random() < 0.7 ? 'farmer' : 'peasant', w.id * 13, civ); w.driver.carry = null;
    } else if (kind === 'rider') {
      w.spd = 1.15; w.horse = ['#3a2a1e', '#e8e2d6', '#7a4a26', '#5c3b20'][Math.floor(Math.random() * 4)];
      w.rider = PE.look(Math.random() < 0.5 ? 'noble' : 'soldier', w.id * 7, civ); w.rider.carry = null;
    } else if (kind === 'kids') {
      w.spd = 1.15; w.looks = [PE.look('child', w.id * 3, civ), PE.look('child', w.id * 3 + 1, civ)];
    }
    // начать не с края, а где-то на пути (чтобы сразу было оживлённо)
    if (t < 4 || City.walkers.length < 12) w.dist = Math.random() * w.path.total * 0.78;
    City.walkers.push(w);
  }
  function updateWalkers(dt, t, onlyWallGuards) {
    if (onlyWallGuards) {
      // Ночью все горожане, повозки и всадники уходят с улиц — остаются ТОЛЬКО стражники с фонарями вдоль стен
      City.walkers = City.walkers.filter((w) => w.kind === 'wallguard');
      const haveSlots = new Set(City.walkers.map((w) => w.wallSlot));
      for (let i = 0; i < WALL_NIGHT_PATROLS.length; i++) {
        if (!haveSlots.has(i)) spawnWallGuard(i);
      }
      City.walkers.forEach((w) => {
        w.dist = (w.dist + w.spd * (dt || 0)) % (w.path.total || 1);
      });
      return;
    }
    // Днём и в сумерках ночной караул сменяется оживлённым движением горожан, всадников и телег
    if (City.walkers.some((w) => w.kind === 'wallguard')) {
      City.walkers = City.walkers.filter((w) => w.kind !== 'wallguard');
    }
    const target = (window.G && window.G.lowGfx) ? 14 : 26;
    while (City.walkers.length < Math.min(target, 12)) spawnWalker(t);
    if (City.walkers.length < target && Math.random() < 0.06) spawnWalker(t);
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
    if (w.kind === 'wallguard') {
      const p = pathAt(w.path, w.dist);
      out.push({ wk: w, part: 'wallguard', x: p.x, y: p.y, dir: p, moving: true, d: p.x + p.y });
    } else if (w.kind === 'patrol') {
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
      case 'wallguard': {
        PE.person(ctx, p[0], p[1], w.look, { fx: f.fx, back: f.back, ph: step != null ? step * 10 : null, tool: 'lantern', armF: 1.05 + Math.sin(t * 2.5 + w.id) * 0.06, breath: t * 2 + w.id });
        break;
      }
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
  function drawClouds(ctx, W, H, t, dt, alphaMul) {
    if (!cloudSpr) cloudSpr = makeCloud();
    if (!City.clouds.length) for (let i = 0; i < 3; i++) City.clouds.push({ x: Math.random() * 1.5 - 0.3, y: Math.random() * 0.8, s: 0.8 + Math.random() * 0.8, v: 0.004 + Math.random() * 0.004 });
    ctx.save();
    ctx.globalAlpha = 0.35 * (alphaMul != null ? alphaMul : 1);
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
      const gp = City.toScreen(43.0, 21.9, 0, W, H);
      if (gp[0] > -200 && gp[0] < W + 200 && gp[1] > -100 && gp[1] < H + 100) {
        const wq = upg.wall;
        if (labelsOn() || hov || z >= 0.45) City._wallTag = drawNameTag(ctx, gp[0], gp[1], (D.BUILDINGS.wall && D.BUILDINGS.wall.name) || 'Стена', wi.l, hov, !!wq);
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
        const isIllusSh = b.t === 'storehouse' && window.StorehouseArt && window.StorehouseArt.hasIllustratedSprite && window.StorehouseArt.hasIllustratedSprite();
        const sz = sizeOf(b.t) * (b.t === 'cityhall' ? 0.62 : isIllusSh ? 1.02 : 0.55);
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
    return { key: 'wall', t: 'wall', l: l, n: 1, x: 42, y: 21, wall: true };
  }
  function wallH() { return wallHeightForTier(Math.max(0, City.wallTier)); }
  function distSeg(px, py, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const k = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(px - a[0] - dx * k, py - a[1] - dy * k);
  }
  function hitWall(sx, sy, W, H) {
    const z = City.cam.z, h = wallH();
    const sides = [[[0, 0], [42, 0]], [[0, 0], [0, 42]], [[0, 42], [42, 42]], [[42, 0], [42, 42]]];
    for (const sd of sides) {
      for (const zz of [h * 0.3, h * 0.8]) {
        const a = City.toScreen(sd[0][0], sd[0][1], zz, W, H), b = City.toScreen(sd[1][0], sd[1][1], zz, W, H);
        if (distSeg(sx, sy, a, b) < Math.max(9, 13 * z)) return wallItem();
      }
    }
    // ворота и табличка
    const g = City.toScreen(42, 21, h + 6, W, H);
    if (Math.abs(sx - g[0]) < 40 * z && Math.abs(sy - g[1]) < 34 * z) return wallItem();
    if (City._wallTag && sx >= City._wallTag[0] && sx <= City._wallTag[2] && sy >= City._wallTag[1] && sy <= City._wallTag[3]) return wallItem();
    return null;
  }
  City.wallItem = wallItem;

  City.focus = function (t) {
    const pos = t === 'wall' ? [42, 21] : slotPos(t, 1);
    if (!pos) return;
    const p = iso(pos[0], pos[1]);
    City.cam.x = p[0]; City.cam.y = p[1] - 30;
  };
  City.clampCam = function () {
    const c = City.cam;
    c.z = Math.max(0.28, Math.min(1.8, c.z));
    c.x = Math.max(-1650, Math.min(1650, c.x));
    c.y = Math.max(-150, Math.min(1550, c.y));
  };
  City.flash = function (gx, gy, t) { City.effects.push({ x: gx, y: gy, t0: t }); };
  City.slotPos = slotPos;
  City.SLOTS = SLOTS;
  City.WALL_BOUNDS = { L: 0, R: 42 };
  City.getInsideTrees = insideTrees;
  City.getOutsideTrees = outsideTrees;
  City.getFoundations = function () { return FOUNDATIONS.slice(); };
  City.getBuildingPaths = function () { return BUILDING_PATHS.slice(); };
  City.getDistrictRoads = function () { return DIST_ROADS.slice(); };
  City.getWallNightPatrols = function () { return WALL_NIGHT_PATROLS.slice(); };
  City.getWalkers = function () { return City.walkers.slice(); };
  City.stepWalkersForTest = function (onlyWallGuards, dt, t) {
    updateWalkers(dt != null ? dt : 0.1, t != null ? t : 1, !!onlyWallGuards);
    return City.walkers.slice();
  };

  window.City = City;
})();
