/*
 * Королевства — объёмные 3D-иконки технологий Академии в стиле Rise of Kingdoms.
 * Все 71 исследование (28 экономика + 43 военное дело) имеют уникальные иллюстрации,
 * объёмные металлические рамки по тиру (бронза / серебро / золото / имперское золото),
 * светотень, блики, фактуру материалов и кэширование в высоком разрешении (160×160).
 */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const PI = Math.PI;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hexToRgb(h) {
    h = String(h || '#888888').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function shade(hex, k) {
    const c = hexToRgb(hex);
    const f = (v) => clamp(Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)), 0, 255);
    return 'rgb(' + f(c[0]) + ',' + f(c[1]) + ',' + f(c[2]) + ')';
  }

  /* ============================== Градиенты и примитивы ============================== */
  function lin(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (let i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  }
  function rad(ctx, x, y, r0, r1, stops) {
    const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
    for (let i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function poly(ctx, pts) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
      else ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();
  }
  function ell(ctx, x, y, rx, ry, col, rot) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
    ctx.fill();
  }
  function shOn(ctx, blur, oy, alpha) {
    ctx.shadowColor = 'rgba(12,6,2,' + (alpha == null ? 0.52 : alpha) + ')';
    ctx.shadowBlur = blur == null ? 6 : blur;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = oy == null ? 3.2 : oy;
  }
  function shOff(ctx) {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  }
  function glint(ctx, x, y, r, col) {
    ctx.save();
    ctx.fillStyle = col || 'rgba(255,252,224,0.95)';
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + r * 0.14, y - r * 0.14, x + r, y);
    ctx.quadraticCurveTo(x + r * 0.14, y + r * 0.14, x, y + r);
    ctx.quadraticCurveTo(x - r * 0.14, y + r * 0.14, x - r, y);
    ctx.quadraticCurveTo(x - r * 0.14, y - r * 0.14, x, y - r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  function outline(ctx, col, w) {
    ctx.strokeStyle = col || 'rgba(24,13,5,0.75)';
    ctx.lineWidth = w || 1.5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Материалы (многослойные 3D-градиенты с рефлексом)
  const M = {
    steel: (ctx, x0, y0, x1, y1) => lin(ctx, x0, y0, x1, y1, [
      [0, '#f4f8fc'], [0.25, '#cfd8e4'], [0.55, '#8694a6'], [0.82, '#4b5563'], [1, '#98a6b8']
    ]),
    darkSteel: (ctx, x0, y0, x1, y1) => lin(ctx, x0, y0, x1, y1, [
      [0, '#c8d2de'], [0.3, '#7b8796'], [0.68, '#3f4752'], [1, '#687484']
    ]),
    gold: (ctx, x0, y0, x1, y1) => lin(ctx, x0, y0, x1, y1, [
      [0, '#fff6c4'], [0.25, '#f6cb52'], [0.58, '#c68416'], [0.85, '#7c4b08'], [1, '#e8b43a']
    ]),
    bronze: (ctx, x0, y0, x1, y1) => lin(ctx, x0, y0, x1, y1, [
      [0, '#f5d2a0'], [0.3, '#c88842'], [0.65, '#844e1d'], [0.9, '#4c2a0d'], [1, '#a96c30']
    ]),
    wood: (ctx, x0, y0, x1, y1) => lin(ctx, x0, y0, x1, y1, [
      [0, '#dda66a'], [0.35, '#a46630'], [0.75, '#6a3c16'], [1, '#42220a']
    ]),
    stone: (ctx, x0, y0, x1, y1) => lin(ctx, x0, y0, x1, y1, [
      [0, '#ece8df'], [0.35, '#bcb6aa'], [0.72, '#7d776d'], [1, '#504b44']
    ]),
    leather: (ctx, x0, y0, x1, y1) => lin(ctx, x0, y0, x1, y1, [
      [0, '#cc8e56'], [0.4, '#8f5528'], [0.8, '#552f12'], [1, '#3a1d09']
    ]),
    crimson: (ctx, x0, y0, x1, y1) => lin(ctx, x0, y0, x1, y1, [
      [0, '#f56856'], [0.35, '#c62820'], [0.75, '#7a120e'], [1, '#4d0a08']
    ]),
    emerald: (ctx, x0, y0, x1, y1) => lin(ctx, x0, y0, x1, y1, [
      [0, '#9cf078'], [0.4, '#3fa844'], [0.8, '#1b6424'], [1, '#103f16']
    ]),
    water: (ctx, x0, y0, x1, y1) => lin(ctx, x0, y0, x1, y1, [
      [0, '#def8ff'], [0.35, '#59bef4'], [0.75, '#1c72b8'], [1, '#104476']
    ]),
    parchment: (ctx, x0, y0, x1, y1) => lin(ctx, x0, y0, x1, y1, [
      [0, '#fff9e6'], [0.45, '#f0dca8'], [0.85, '#c8a666'], [1, '#9c7a40']
    ]),
    blue: (ctx, x0, y0, x1, y1) => lin(ctx, x0, y0, x1, y1, [
      [0, '#8cc8ff'], [0.4, '#3b7ad4'], [0.8, '#1d448a'], [1, '#112958']
    ])
  };

  /* ============================== Палитры фонов и тиры рамок ============================== */
  const DISH_PALETTES = {
    emerald:  ['#4ec45a', '#247533', '#103a19'], // еда, травы, маскировка
    timber:   ['#c98a42', '#7d4a1d', '#3d200a'], // дерево, телеги, осада, инструменты
    stone:    ['#8ea4b8', '#4d6175', '#24313f'], // камень, кладка, карьеры
    gold:     ['#eab742', '#9c6614', '#4a2b06'], // золото, монеты, ювелирка
    sapphire: ['#5394e8', '#25509c', '#122854'], // наука, письмо, математика, картография, защита
    crimson:  ['#e05545', '#96221c', '#4a0d0b'], // атака, оружие, огонь, война
    teal:     ['#3eb8a8', '#1b6d68', '#0d3838'], // марш, разведка, скорость, инженерия
    amethyst: ['#a86ee8', '#5e2d9c', '#2b124f'], // элита, самоцветы, T4
    imperial: ['#f4c24e', '#a85a16', '#4a1c08']  // высшие технологии и T5
  };

  // Материалы 3D-рамок по уровню Академии (как в Rise of Kingdoms)
  const FRAME_TIERS = [
    // 0: Античная бронза (Академия 1–9)
    { outer: '#2c190a', hi: '#f4d29e', mid: '#ba7c38', lo: '#6d3e14', rim: '#ffe7be', rivets: false, crown: false },
    // 1: Закалённое серебро (Академия 10–16)
    { outer: '#1a2029', hi: '#ffffff', mid: '#b7c4d4', lo: '#576475', rim: '#e9f2fc', rivets: true, crown: false },
    // 2: Имперское золото (Академия 17–22)
    { outer: '#2c1805', hi: '#fff7c8', mid: '#e8b338', lo: '#8c530a', rim: '#fff2b0', rivets: true, crown: false },
    // 3: Королевское золото с орнаментом (Академия 23–25 / T4–T5)
    { outer: '#2a1204', hi: '#fffbe0', mid: '#ffd257', lo: '#9c5206', rim: '#fff8d4', rivets: true, crown: true }
  ];

  const TECH_DISH = {
    // Экономика
    quarrying: 'stone', irrigation: 'emerald', handsaw: 'timber', sickle: 'emerald',
    masonry: 'stone', handaxe: 'timber', metallurgy: 'gold', chisel: 'stone',
    writing: 'sapphire', metalworking: 'crimson', multilayer: 'stone', handcart: 'timber',
    placer: 'gold', wheel: 'timber', jewelry: 'amethyst', plow: 'emerald',
    sawmill: 'timber', scythe: 'emerald', whipsaw: 'timber', engineering: 'teal',
    mathematics: 'sapphire', openpit: 'stone', coinage: 'gold', stonesaw: 'stone',
    shaftmining: 'gold', machinery: 'teal', carriage: 'emerald', cutting: 'amethyst',
    // Военное дело
    discipline: 'crimson', ironworking: 'crimson', fletching: 'emerald', horsemanship: 'crimson',
    flaming: 'crimson', swordsman: 'sapphire', bowman: 'emerald', lightcavalry: 'crimson',
    arcuballista: 'timber', tracking: 'teal', pathfinding: 'teal', buckler: 'sapphire',
    leatherarmor: 'emerald', scalearmor: 'crimson', axle: 'timber', spearman: 'sapphire',
    compositebowman: 'emerald', heavycavalry: 'crimson', mangonel: 'timber', camouflage: 'emerald',
    combattactics: 'crimson', defformation: 'sapphire', herbal: 'emerald', cartography: 'teal',
    longswordsman: 'amethyst', crossbowman: 'amethyst', knight: 'amethyst', ballista: 'amethyst',
    wootz: 'crimson', bodkin: 'emerald', stirrups: 'crimson', ballistics: 'timber',
    scutum: 'sapphire', pavise: 'emerald', platearmor: 'sapphire', heavyframe: 'timber',
    medical: 'emerald', combinedarms: 'imperial', encampment: 'sapphire',
    royalguard: 'imperial', royalcrossbowman: 'imperial', royalknight: 'imperial', trebuchet: 'imperial'
  };

  function getTechTier(tech) {
    if (!tech) return 0;
    const acad = tech.levels && tech.levels[0] ? tech.levels[0].acad : 1;
    if (acad >= 23) return 3;
    if (acad >= 17) return 2;
    if (acad >= 10) return 1;
    return 0;
  }

  function getTechMeta(id, tech) {
    const dishKey = TECH_DISH[id] || (tech && tech.tree === 'mil' ? 'crimson' : 'gold');
    return {
      id: id,
      dishKey: dishKey,
      dish: DISH_PALETTES[dishKey] || DISH_PALETTES.gold,
      tier: getTechTier(tech)
    };
  }

  /* ============================== Объёмная 3D-плашка (Rise of Kingdoms) ============================== */
  function plaquePath(ctx, x, y, w, h, c) {
    // Скруглённо-скошенный геральдический восьмиугольник-щиток
    ctx.beginPath();
    ctx.moveTo(x + c, y);
    ctx.lineTo(x + w - c, y);
    ctx.quadraticCurveTo(x + w - c * 0.35, y + c * 0.35, x + w, y + c);
    ctx.lineTo(x + w, y + h - c);
    ctx.quadraticCurveTo(x + w - c * 0.35, y + h - c * 0.35, x + w - c, y + h);
    ctx.lineTo(x + c, y + h);
    ctx.quadraticCurveTo(x + c * 0.35, y + h - c * 0.35, x, y + h - c);
    ctx.lineTo(x, y + c);
    ctx.quadraticCurveTo(x + c * 0.35, y + c * 0.35, x + c, y);
    ctx.closePath();
  }

  function drawTechPlaque(ctx, meta) {
    const ft = FRAME_TIERS[meta.tier] || FRAME_TIERS[0];
    const dish = meta.dish;

    // 1. Внешняя тень и тёмный контур
    shOn(ctx, 5, 3, 0.55);
    plaquePath(ctx, 2.5, 2.5, 95, 95, 13);
    ctx.fillStyle = ft.outer;
    ctx.fill();
    shOff(ctx);

    // 2. Внешний объёмный металлический борт (скос сверху-слева вниз-вправо)
    plaquePath(ctx, 4.5, 4.5, 91, 91, 12);
    ctx.fillStyle = lin(ctx, 8, 6, 92, 94, [
      [0, ft.hi], [0.28, ft.mid], [0.58, ft.lo], [0.85, ft.mid], [1, ft.lo]
    ]);
    ctx.fill();

    // Тонкий верхний specular-блик на фаске рамки
    plaquePath(ctx, 5.2, 5.2, 89.6, 89.6, 11.5);
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 3. Внутренняя углублённая канавка между рамкой и чашей
    plaquePath(ctx, 10, 10, 80, 80, 9.5);
    ctx.fillStyle = '#140c06';
    ctx.fill();

    // 4. Внутренняя рельефная чаша-медальон с подсветкой
    ctx.save();
    plaquePath(ctx, 11.5, 11.5, 77, 77, 8.8);
    ctx.clip();

    ctx.fillStyle = rad(ctx, 44, 34, 4, 62, [
      [0, shade(dish[0], 0.25)], [0.48, dish[0]], [0.82, dish[1]], [1, dish[2]]
    ]);
    ctx.fillRect(10, 10, 80, 80);

    // Мягкие геральдические лучи из центра (как в иконках RoK)
    ctx.save();
    ctx.globalAlpha = 0.13;
    ctx.fillStyle = '#fff9df';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + 0.12;
      ctx.beginPath();
      ctx.moveTo(50, 48);
      ctx.arc(50, 48, 60, a, a + 0.22);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Центральное мягкое свечение за объектом
    ctx.fillStyle = rad(ctx, 50, 48, 2, 34, [
      [0, 'rgba(255,248,215,0.28)'], [0.65, 'rgba(255,235,175,0.06)'], [1, 'rgba(0,0,0,0)']
    ]);
    ctx.fillRect(10, 10, 80, 80);

    // Верхний стеклянный/глянцевый купольный блик
    ctx.fillStyle = lin(ctx, 0, 11, 0, 42, [
      [0, 'rgba(255,255,255,0.34)'], [0.6, 'rgba(255,255,255,0.06)'], [1, 'rgba(255,255,255,0)']
    ]);
    ctx.beginPath();
    ctx.ellipse(50, 18, 42, 20, 0, 0, TAU);
    ctx.fill();

    // Глубокая внутренняя тень по краям чаши для 3D-объёма
    ctx.strokeStyle = 'rgba(10,5,2,0.52)';
    ctx.lineWidth = 4.5;
    plaquePath(ctx, 11.5, 11.5, 77, 77, 8.8);
    ctx.stroke();

    ctx.restore();

    // Внутренний золотой/металлический кантик чаши
    plaquePath(ctx, 11.5, 11.5, 77, 77, 8.8);
    ctx.strokeStyle = ft.rim;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Угловые заклёпки и имперские накладки для высоких тиров
    if (ft.rivets) {
      const pts = [[11.5, 11.5], [88.5, 11.5], [11.5, 88.5], [88.5, 88.5]];
      for (let i = 0; i < pts.length; i++) {
        const px = pts[i][0], py = pts[i][1];
        ell(ctx, px, py + 0.6, 3.6, 3.6, 'rgba(18,8,2,0.65)');
        ctx.fillStyle = rad(ctx, px - 1, py - 1, 0.4, 3.4, [
          [0, ft.hi], [0.55, ft.mid], [1, ft.lo]
        ]);
        ctx.beginPath(); ctx.arc(px, py, 3.1, 0, TAU); ctx.fill();
      }
    }
    if (ft.crown) {
      // Королевские золотые защипы по серединам граней
      [[50, 7.2, 0], [50, 92.8, PI], [7.2, 50, -PI / 2], [92.8, 50, PI / 2]].forEach((p) => {
        ctx.save();
        ctx.translate(p[0], p[1]);
        ctx.rotate(p[2]);
        poly(ctx, [[-6.5, -2.5], [6.5, -2.5], [4, 2.8], [-4, 2.8]]);
        ctx.fillStyle = M.gold(ctx, -6, -2, 6, 3);
        ctx.fill();
        outline(ctx, 'rgba(40,18,4,0.65)', 0.9);
        ctx.restore();
      });
    }
  }

  /* ============================== Вспомогательные 3D-детали ============================== */
  function drawWheatStalk(ctx, x, y, ang, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.scale(scale, scale);
    ctx.strokeStyle = '#c88e24'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 18); ctx.quadraticCurveTo(2, 4, 0, -14); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const gy = -2 - i * 3.8;
      [-1, 1].forEach((sd) => {
        ctx.fillStyle = lin(ctx, sd * 1, gy - 3, sd * 5, gy + 3, [[0, '#fff2a6'], [0.55, '#eab334'], [1, '#a66d10']]);
        ctx.beginPath();
        ctx.ellipse(sd * 3.2, gy, 2.2, 3.8, sd * 0.55, 0, TAU);
        ctx.fill();
      });
    }
    ctx.fillStyle = '#ffe994';
    ctx.beginPath(); ctx.ellipse(0, -24, 2.1, 3.4, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawGemFaceted(ctx, cx, cy, s, cHi, cMid, cLo) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    // павильон
    const bot = [0, 26];
    const p1 = [[-22, -6], [-9, -6], bot];
    const p2 = [[-9, -6], [9, -6], bot];
    const p3 = [[9, -6], [22, -6], bot];
    poly(ctx, p1); ctx.fillStyle = cMid; ctx.fill();
    poly(ctx, p2); ctx.fillStyle = cHi; ctx.fill();
    poly(ctx, p3); ctx.fillStyle = cLo; ctx.fill();
    // корона
    const k1 = [[-22, -6], [-12, -20], [-7, -6]];
    const k2 = [[-12, -20], [12, -20], [7, -6], [-7, -6]];
    const k3 = [[12, -20], [22, -6], [7, -6]];
    poly(ctx, k1); ctx.fillStyle = shade(cHi, 0.15); ctx.fill();
    poly(ctx, k2); ctx.fillStyle = shade(cHi, 0.42); ctx.fill();
    poly(ctx, k3); ctx.fillStyle = cMid; ctx.fill();
    // грани и контур
    poly(ctx, [[-22, -6], [-12, -20], [12, -20], [22, -6], bot]);
    outline(ctx, 'rgba(30,8,20,0.75)', 1.6 / s);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1 / s;
    ctx.beginPath(); ctx.moveTo(-22, -6); ctx.lineTo(22, -6); ctx.moveTo(-9, -6); ctx.lineTo(0, 26); ctx.lineTo(9, -6); ctx.stroke();
    // блик
    poly(ctx, [[-10, -17], [-2, -17], [-6, -9]]);
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill();
    ctx.restore();
  }

  function drawGear(ctx, cx, cy, rOut, rIn, teeth, gradFn) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    const step = TAU / teeth;
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.18;
      const a2 = a0 + step * 0.46;
      const a3 = a0 + step * 0.64;
      const rM = (rOut + rIn) * 0.52;
      if (i === 0) ctx.moveTo(Math.cos(a0) * rM, Math.sin(a0) * rM);
      else ctx.lineTo(Math.cos(a0) * rM, Math.sin(a0) * rM);
      ctx.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
      ctx.lineTo(Math.cos(a2) * rOut, Math.sin(a2) * rOut);
      ctx.lineTo(Math.cos(a3) * rM, Math.sin(a3) * rM);
    }
    ctx.closePath();
    ctx.fillStyle = gradFn(ctx, -rOut, -rOut, rOut, rOut);
    ctx.fill();
    outline(ctx, 'rgba(26,14,4,0.78)', 1.5);
    // внутренний обод
    ctx.beginPath(); ctx.arc(0, 0, rIn * 0.92, 0, TAU);
    ctx.strokeStyle = 'rgba(255,248,215,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
    // отверстие с глубиной
    ctx.beginPath(); ctx.arc(0, 0, rIn * 0.46, 0, TAU);
    ctx.fillStyle = '#20140a'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,235,180,0.5)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
  }

  function drawSpokedWheel(ctx, cx, cy, r, tiltY) {
    ctx.save();
    ctx.translate(cx, cy);
    if (tiltY) ctx.scale(1, tiltY);
    // внешняя железная шина
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU);
    ctx.strokeStyle = M.darkSteel(ctx, -r, -r, r, r);
    ctx.lineWidth = r * 0.22;
    ctx.stroke();
    // деревянный обод
    ctx.beginPath(); ctx.arc(0, 0, r * 0.85, 0, TAU);
    ctx.strokeStyle = M.wood(ctx, -r, -r, r, r);
    ctx.lineWidth = r * 0.16;
    ctx.stroke();
    // спицы
    ctx.strokeStyle = M.wood(ctx, -r, 0, r, 0);
    ctx.lineWidth = Math.max(2, r * 0.13);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2);
      ctx.lineTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82);
      ctx.stroke();
    }
    // стальная ступица
    ctx.beginPath(); ctx.arc(0, 0, r * 0.26, 0, TAU);
    ctx.fillStyle = M.steel(ctx, -r * 0.25, -r * 0.25, r * 0.25, r * 0.25);
    ctx.fill();
    outline(ctx, 'rgba(20,12,6,0.8)', 1.2);
    ell(ctx, 0, 0, r * 0.1, r * 0.1, '#2a1c10');
    // контур шины
    ctx.beginPath(); ctx.arc(0, 0, r * 1.09, 0, TAU);
    outline(ctx, 'rgba(20,12,6,0.72)', 1.3);
    ctx.restore();
  }

  function drawIsoBlock(ctx, x, y, w, d, h, col) {
    const P = (a, b, c) => [x + (a - b) * 0.86, y + (a + b) * 0.44 - c];
    const face = (pts, fill) => {
      poly(ctx, pts.map((q) => P(q[0], q[1], q[2])));
      ctx.fillStyle = fill;
      ctx.fill();
      outline(ctx, 'rgba(28,22,18,0.55)', 1.1);
    };
    face([[0, d, 0], [w, d, 0], [w, d, h], [0, d, h]], shade(col, -0.06));
    face([[w, 0, 0], [w, d, 0], [w, d, h], [w, 0, h]], shade(col, -0.34));
    face([[0, 0, h], [w, 0, h], [w, d, h], [0, d, h]], shade(col, 0.26));
  }

  function drawRomanBadge(ctx, text, isGold) {
    ctx.save();
    shOn(ctx, 3, 2, 0.55);
    rr(ctx, 59, 69, 28, 19, 5.5);
    ctx.fillStyle = isGold
      ? lin(ctx, 59, 69, 87, 88, [[0, '#5a2d06'], [0.5, '#331703'], [1, '#1b0b02']])
      : lin(ctx, 59, 69, 87, 88, [[0, '#2a3342'], [0.5, '#171d26'], [1, '#0c1016']]);
    ctx.fill();
    shOff(ctx);
    ctx.strokeStyle = isGold
      ? lin(ctx, 59, 69, 87, 88, [[0, '#fff7c4'], [0.45, '#f2bd3a'], [1, '#8c5308']])
      : lin(ctx, 59, 69, 87, 88, [[0, '#f4f8ff'], [0.5, '#b7c4d4'], [1, '#5d6b7c']]);
    ctx.lineWidth = 1.9;
    ctx.stroke();
    // тонкий верхний блик на плашке тира
    ctx.strokeStyle = 'rgba(255,255,255,0.32)';
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(63, 71); ctx.lineTo(83, 71); ctx.stroke();
    ctx.font = '900 12.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillText(text, 73.2, 79.8);
    ctx.fillStyle = isGold ? '#fff4b0' : '#f7ecce';
    ctx.fillText(text, 73, 78.8);
    ctx.restore();
  }

  /* ============================== УНИКАЛЬНЫЕ РЕНДЕРЕРЫ ВСЕХ 71 ТЕХНОЛОГИЙ ============================== */
  const RENDERERS = {
    /* -------------------- ЭКОНОМИКА (28) -------------------- */
    quarrying: function (ctx) {
      // Фактурная гранитная глыба + воткнутая 3D-кирка
      shOn(ctx, 5, 3, 0.5);
      poly(ctx, [[22, 74], [18, 56], [30, 42], [52, 38], [76, 46], [82, 64], [70, 78], [38, 80]]);
      ctx.fillStyle = M.stone(ctx, 20, 38, 80, 78); ctx.fill(); outline(ctx, '#26221e', 1.6);
      shOff(ctx);
      // светлые сколы-грани камня
      poly(ctx, [[30, 42], [52, 38], [58, 52], [36, 56]]); ctx.fillStyle = 'rgba(255,252,242,0.34)'; ctx.fill();
      poly(ctx, [[58, 52], [76, 46], [82, 64], [64, 68]]); ctx.fillStyle = 'rgba(20,18,16,0.28)'; ctx.fill();
      // рукоять кирки
      ctx.save(); ctx.translate(50, 48); ctx.rotate(-0.55);
      shOn(ctx, 4, 2, 0.45);
      rr(ctx, -3.5, -26, 7, 50, 3); ctx.fillStyle = M.wood(ctx, -4, 0, 4, 0); ctx.fill(); outline(ctx, '#2a1608', 1.3);
      // изогнутая стальная голова кирки
      ctx.beginPath();
      ctx.moveTo(-26, -12); ctx.quadraticCurveTo(0, -28, 26, -10);
      ctx.quadraticCurveTo(4, -17, -26, -12);
      ctx.closePath();
      ctx.fillStyle = M.steel(ctx, -26, -24, 26, -10); ctx.fill(); outline(ctx, '#1e242c', 1.4);
      // крепление-обойма
      rr(ctx, -6, -23, 12, 9, 2); ctx.fillStyle = M.darkSteel(ctx, -6, -23, 6, -14); ctx.fill(); outline(ctx, '#1a1e24', 1.2);
      shOff(ctx);
      ctx.restore();
      glint(ctx, 32, 34, 5.5); glint(ctx, 64, 54, 3.8);
    },

    irrigation: function (ctx) {
      // Каменный акведук / желоб + хрустальный поток воды + золотые ростки
      shOn(ctx, 5, 3, 0.45);
      // каменная арка акведука сверху-слева
      poly(ctx, [[16, 26], [56, 36], [56, 48], [16, 40]]);
      ctx.fillStyle = M.stone(ctx, 16, 26, 56, 48); ctx.fill(); outline(ctx, '#2c2620', 1.4);
      // водопад хрустальной воды
      ctx.beginPath();
      ctx.moveTo(46, 36); ctx.bezierCurveTo(64, 38, 72, 52, 68, 72);
      ctx.lineTo(48, 72); ctx.bezierCurveTo(54, 54, 50, 44, 42, 42);
      ctx.closePath();
      ctx.fillStyle = M.water(ctx, 44, 36, 70, 72); ctx.fill(); outline(ctx, '#0e3c68', 1.3);
      shOff(ctx);
      // чаша воды внизу
      ell(ctx, 56, 74, 25, 8.5, M.water(ctx, 32, 68, 80, 80));
      ctx.strokeStyle = 'rgba(230,252,255,0.7)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(56, 74, 17, 4.5, 0, 0.2, PI - 0.2); ctx.stroke();
      // капли воды
      [[74, 48, 3.5], [78, 58, 2.8], [44, 58, 2.6]].forEach((d) => {
        ctx.beginPath(); ctx.moveTo(d[0], d[1] - d[2] * 1.6);
        ctx.quadraticCurveTo(d[0] + d[2], d[1], d[0], d[1] + d[2]);
        ctx.quadraticCurveTo(d[0] - d[2], d[1], d[0], d[1] - d[2] * 1.6);
        ctx.fillStyle = '#c8f4ff'; ctx.fill();
      });
      // сочные колосья слева
      drawWheatStalk(ctx, 29, 62, -0.22, 0.78);
      drawWheatStalk(ctx, 38, 66, 0.08, 0.72);
      glint(ctx, 60, 46, 5);
    },

    handsaw: function (ctx) {
      // Объёмное бревно снизу + стальная зубчатая ножовка с деревянной рукоятью
      shOn(ctx, 4, 3, 0.45);
      // распиливаемый брус
      poly(ctx, [[18, 68], [76, 56], [82, 68], [24, 80]]);
      ctx.fillStyle = M.wood(ctx, 20, 56, 80, 78); ctx.fill(); outline(ctx, '#2b1608', 1.4);
      // срез дерева
      ell(ctx, 79, 62, 4.5, 7, '#f2cfa0', -0.2);
      // полотно ножовки под углом
      ctx.save(); ctx.translate(50, 46); ctx.rotate(-0.46);
      ctx.beginPath();
      ctx.moveTo(-30, -9); ctx.lineTo(14, -12); ctx.lineTo(14, 10);
      for (let i = 12; i >= -28; i -= 5.5) {
        ctx.lineTo(i - 2.5, 13.5);
        ctx.lineTo(i - 5.5, 8.5);
      }
      ctx.closePath();
      ctx.fillStyle = M.steel(ctx, -28, -12, 14, 14); ctx.fill(); outline(ctx, '#1e2530', 1.4);
      // блик по обуху
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-26, -7); ctx.lineTo(11, -9.5); ctx.stroke();
      // пистолетная деревянная рукоять с вырезом и латунными заклёпками
      rr(ctx, 11, -15, 20, 27, 6);
      ctx.fillStyle = M.wood(ctx, 11, -15, 31, 12); ctx.fill(); outline(ctx, '#2b1608', 1.5);
      rr(ctx, 17, -9, 9, 14, 3.5); ctx.fillStyle = '#3d200a'; ctx.fill();
      [[14.5, -10], [14.5, 0], [14.5, 8]].forEach((r) => ell(ctx, r[0], r[1], 1.8, 1.8, '#f6cb52'));
      ctx.restore();
      shOff(ctx);
      glint(ctx, 30, 42, 4.5);
    },

    sickle: function (ctx) {
      // Серп + пучок золотых колосьев
      drawWheatStalk(ctx, 38, 60, -0.35, 0.85);
      drawWheatStalk(ctx, 48, 62, -0.05, 0.9);
      drawWheatStalk(ctx, 58, 64, 0.25, 0.8);
      shOn(ctx, 5, 3, 0.52);
      // изогнутый стальной клинок серпа
      ctx.beginPath();
      ctx.moveTo(64, 62);
      ctx.bezierCurveTo(84, 38, 68, 15, 32, 20);
      ctx.bezierCurveTo(22, 22, 18, 28, 20, 32);
      ctx.bezierCurveTo(32, 26, 62, 26, 62, 48);
      ctx.bezierCurveTo(62, 54, 58, 58, 56, 60);
      ctx.closePath();
      ctx.fillStyle = M.steel(ctx, 20, 18, 76, 62); ctx.fill(); outline(ctx, '#1c242c', 1.5);
      // режущая светлая кромка
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(25, 29); ctx.bezierCurveTo(44, 24, 64, 30, 62, 50); ctx.stroke();
      // латунное кольцо + точеная деревянная ручка
      ctx.save(); ctx.translate(58, 61); ctx.rotate(0.68);
      rr(ctx, -4.5, -2, 9, 5, 1.5); ctx.fillStyle = M.gold(ctx, -5, 0, 5, 0); ctx.fill();
      rr(ctx, -5, 3, 10, 22, 4); ctx.fillStyle = M.wood(ctx, -5, 0, 5, 0); ctx.fill(); outline(ctx, '#2a1508', 1.4);
      ctx.restore();
      shOff(ctx);
      glint(ctx, 64, 25, 5);
    },

    masonry: function (ctx) {
      // Классическая каменная кладка из тёсаных блоков + мастерок каменщика
      shOn(ctx, 5, 3, 0.48);
      drawIsoBlock(ctx, 26, 62, 18, 12, 14, '#c4bdb0');
      drawIsoBlock(ctx, 44, 70, 18, 12, 14, '#b3aca0');
      drawIsoBlock(ctx, 58, 56, 18, 12, 14, '#aba498');
      drawIsoBlock(ctx, 35, 48, 18, 12, 14, '#d2cbc0');
      drawIsoBlock(ctx, 52, 42, 18, 12, 14, '#c4bdb0');
      // мастерок (кельма) поверх стены
      ctx.save(); ctx.translate(64, 34); ctx.rotate(-0.62);
      poly(ctx, [[-14, 0], [0, -18], [14, 0], [0, 10]]);
      ctx.fillStyle = M.steel(ctx, -14, -18, 14, 10); ctx.fill(); outline(ctx, '#1e242c', 1.5);
      // светлая грань кельмы
      poly(ctx, [[0, -16], [11, 0], [0, 8]]); ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fill();
      // шейка и рукоять
      ctx.strokeStyle = '#6f7984'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 9); ctx.lineTo(0, 17); ctx.stroke();
      rr(ctx, -4, 16, 8, 16, 3.5); ctx.fillStyle = M.wood(ctx, -4, 16, 4, 32); ctx.fill(); outline(ctx, '#2a1608', 1.3);
      ctx.restore();
      shOff(ctx);
      glint(ctx, 62, 26, 4.5);
    },

    handaxe: function (ctx) {
      // Деревянный пень + воткнутый кованый бородатый топор
      shOn(ctx, 5, 3, 0.5);
      // пень внизу
      poly(ctx, [[22, 62], [22, 78], [76, 78], [76, 62]]);
      ctx.fillStyle = M.wood(ctx, 22, 62, 76, 78); ctx.fill(); outline(ctx, '#281408', 1.4);
      ell(ctx, 49, 62, 27, 9, '#e9c48c');
      ctx.strokeStyle = '#9c6630'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(49, 62, 27, 9, 0, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(49, 62, 16, 5, 0, 0, TAU); ctx.stroke();
      // топор под углом
      ctx.save(); ctx.translate(48, 44); ctx.rotate(-0.42);
      // изогнутое топорище
      ctx.beginPath();
      ctx.moveTo(-4, -24); ctx.quadraticCurveTo(0, 2, 5, 28);
      ctx.lineTo(12, 26); ctx.quadraticCurveTo(6, 0, 4, -24);
      ctx.closePath();
      ctx.fillStyle = M.wood(ctx, -4, -20, 12, 24); ctx.fill(); outline(ctx, '#2a1508', 1.4);
      // кожаная обмотка
      rr(ctx, 1, 10, 9.5, 11, 2); ctx.fillStyle = M.leather(ctx, 1, 10, 10, 21); ctx.fill();
      // кованое лезвие
      ctx.beginPath();
      ctx.moveTo(4, -22); ctx.lineTo(-14, -26);
      ctx.quadraticCurveTo(-26, -12, -19, 4);
      ctx.quadraticCurveTo(-8, -2, 3, -9);
      ctx.closePath();
      ctx.fillStyle = M.steel(ctx, -24, -24, 6, 2); ctx.fill(); outline(ctx, '#1c242c', 1.5);
      // сияющая заточка
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-14, -24); ctx.quadraticCurveTo(-23, -12, -18, 2); ctx.stroke();
      ctx.restore();
      shOff(ctx);
      glint(ctx, 29, 42, 5);
    },

    metallurgy: function (ctx) {
      // Раскалённый тигель, льющий расплавленное золото в слиток
      shOn(ctx, 5, 3, 0.5);
      // золотой слиток внизу
      poly(ctx, [[22, 74], [32, 62], [74, 62], [82, 74]]);
      ctx.fillStyle = M.gold(ctx, 22, 62, 82, 74); ctx.fill(); outline(ctx, '#3e2204', 1.5);
      poly(ctx, [[32, 62], [74, 62], [68, 67], [38, 67]]); ctx.fillStyle = '#fff5b8'; ctx.fill();
      // поток расплавленного металла
      ctx.beginPath();
      ctx.moveTo(52, 38); ctx.quadraticCurveTo(58, 50, 54, 64);
      ctx.lineTo(48, 64); ctx.quadraticCurveTo(50, 50, 46, 40);
      ctx.closePath();
      ctx.fillStyle = lin(ctx, 48, 38, 54, 64, [[0, '#fff9c0'], [0.4, '#ffae24'], [1, '#ff5a10']]); ctx.fill();
      // наклонённый графитовый тигель
      ctx.save(); ctx.translate(38, 36); ctx.rotate(0.62);
      poly(ctx, [[-14, -14], [14, -14], [10, 14], [-10, 14]]);
      ctx.fillStyle = M.darkSteel(ctx, -14, -14, 14, 14); ctx.fill(); outline(ctx, '#181412', 1.5);
      ell(ctx, 0, -14, 14, 5, '#ffbe30');
      ell(ctx, 0, -14, 9, 3, '#fff6be');
      ctx.restore();
      shOff(ctx);
      // искры
      glint(ctx, 52, 62, 6, '#fff3a0');
      glint(ctx, 64, 54, 4, '#ffb838');
      glint(ctx, 38, 56, 3.5, '#ff9020');
    },

    chisel: function (ctx) {
      // Резное каменное основание + стальное долото и деревянная киянка
      shOn(ctx, 5, 3, 0.48);
      drawIsoBlock(ctx, 26, 68, 28, 16, 16, '#cbc5b8');
      // стальное долото под углом
      ctx.save(); ctx.translate(46, 48); ctx.rotate(0.45);
      rr(ctx, -3.5, -24, 7, 34, 2); ctx.fillStyle = M.steel(ctx, -4, -24, 4, 10); ctx.fill(); outline(ctx, '#1c242c', 1.4);
      poly(ctx, [[-3.5, 8], [3.5, 8], [0, 18]]); ctx.fillStyle = '#f2f7fc'; ctx.fill(); outline(ctx, '#1c242c', 1.2);
      rr(ctx, -5, -27, 10, 5, 2); ctx.fillStyle = M.gold(ctx, -5, -27, 5, -22); ctx.fill();
      ctx.restore();
      // киянка резчика
      ctx.save(); ctx.translate(64, 34); ctx.rotate(-0.68);
      rr(ctx, -11, -12, 22, 14, 4); ctx.fillStyle = M.wood(ctx, -11, -12, 11, 2); ctx.fill(); outline(ctx, '#2a1608', 1.4);
      rr(ctx, -3, 2, 6, 22, 2.5); ctx.fillStyle = M.wood(ctx, -3, 2, 3, 24); ctx.fill(); outline(ctx, '#2a1608', 1.2);
      ctx.restore();
      shOff(ctx);
      glint(ctx, 39, 60, 5.5, '#fff6cc');
    },

    writing: function (ctx) {
      // Пергаментный свиток с каллиграфией + хрустальная чернильница и гусиное перо
      shOn(ctx, 5, 3, 0.45);
      ctx.save(); ctx.translate(46, 52); ctx.rotate(-0.14);
      rr(ctx, -22, -24, 42, 48, 4); ctx.fillStyle = M.parchment(ctx, -22, -24, 20, 24); ctx.fill(); outline(ctx, '#5c3c16', 1.4);
      // валики свитка
      [-24, 24].forEach((y) => {
        rr(ctx, -26, y - 4.5, 50, 9, 4.5); ctx.fillStyle = M.parchment(ctx, 0, y - 4.5, 0, y + 4.5); ctx.fill(); outline(ctx, '#5c3c16', 1.3);
        ell(ctx, -26, y, 2.5, 4.2, '#d49a28'); ell(ctx, 24, y, 2.5, 4.2, '#d49a28');
      });
      // строки текста
      ctx.strokeStyle = 'rgba(72,42,16,0.72)'; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(-14, -12 + i * 8); ctx.lineTo(12 - (i % 2) * 5, -12 + i * 8); ctx.stroke();
      }
      ctx.restore();
      // чернильница
      rr(ctx, 62, 62, 16, 16, 5); ctx.fillStyle = M.blue(ctx, 62, 62, 78, 78); ctx.fill(); outline(ctx, '#14223a', 1.4);
      rr(ctx, 65, 58, 10, 5, 2); ctx.fillStyle = M.gold(ctx, 65, 58, 75, 63); ctx.fill();
      // объёмное гусиное перо
      ctx.beginPath();
      ctx.moveTo(56, 62);
      ctx.bezierCurveTo(60, 42, 76, 20, 82, 18);
      ctx.bezierCurveTo(84, 32, 72, 50, 59, 60);
      ctx.closePath();
      ctx.fillStyle = lin(ctx, 56, 60, 82, 18, [[0, '#d2c2a2'], [0.4, '#fffdf6'], [1, '#e8edf4']]); ctx.fill(); outline(ctx, '#3e2c1a', 1.3);
      ctx.strokeStyle = '#c89a4a'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(54, 66); ctx.quadraticCurveTo(66, 44, 79, 22); ctx.stroke();
      shOff(ctx);
      glint(ctx, 76, 24, 4.5);
    },

    metalworking: function (ctx) {
      // Массивная кузнечная наковальня + раскалённая заготовка + молот с искрами
      shOn(ctx, 5, 3, 0.52);
      // основание и рог наковальни
      ctx.beginPath();
      ctx.moveTo(16, 52); ctx.quadraticCurveTo(28, 46, 36, 46);
      ctx.lineTo(76, 46); ctx.lineTo(76, 56); ctx.lineTo(64, 60);
      ctx.lineTo(68, 74); ctx.lineTo(74, 78); ctx.lineTo(30, 78);
      ctx.lineTo(36, 74); ctx.lineTo(40, 60); ctx.quadraticCurveTo(28, 60, 16, 52);
      ctx.closePath();
      ctx.fillStyle = M.darkSteel(ctx, 16, 46, 76, 78); ctx.fill(); outline(ctx, '#12151a', 1.6);
      // полированный верх наковальни
      ctx.fillStyle = 'rgba(240,248,255,0.45)'; ctx.fillRect(36, 46.5, 39, 3.5);
      // раскалённая полоса железа
      rr(ctx, 40, 41, 26, 6, 2.5);
      ctx.fillStyle = lin(ctx, 40, 41, 66, 47, [[0, '#fff6a6'], [0.45, '#ff8e1c'], [1, '#b82410']]); ctx.fill();
      // молот кузнеца в замахе
      ctx.save(); ctx.translate(58, 30); ctx.rotate(-0.55);
      rr(ctx, -11, -10, 22, 13, 3); ctx.fillStyle = M.steel(ctx, -11, -10, 11, 3); ctx.fill(); outline(ctx, '#1a2028', 1.5);
      rr(ctx, -3, 3, 6, 22, 2.5); ctx.fillStyle = M.wood(ctx, -3, 3, 3, 25); ctx.fill(); outline(ctx, '#2a1508', 1.3);
      ctx.restore();
      shOff(ctx);
      glint(ctx, 48, 40, 6, '#fff29c'); glint(ctx, 36, 36, 4, '#ff9824'); glint(ctx, 64, 38, 3.5, '#ffae30');
    },

    multilayer: function (ctx) {
      // Многоярусная средневековая башня-склад с арками и терракотовыми крышами
      shOn(ctx, 5, 3, 0.48);
      // 1-й широкий ярус
      rr(ctx, 20, 56, 60, 24, 3); ctx.fillStyle = M.stone(ctx, 20, 56, 80, 80); ctx.fill(); outline(ctx, '#28221c', 1.4);
      // арочные ворота
      ctx.fillStyle = '#3c2210'; ctx.beginPath(); ctx.moveTo(43, 80); ctx.lineTo(43, 67); ctx.arc(50, 67, 7, PI, 0); ctx.lineTo(57, 80); ctx.closePath(); ctx.fill();
      // карниз 1-го яруса
      poly(ctx, [[16, 57], [24, 49], [76, 49], [84, 57]]); ctx.fillStyle = M.crimson(ctx, 16, 49, 84, 57); ctx.fill(); outline(ctx, '#38120c', 1.3);
      // 2-й ярус
      rr(ctx, 28, 36, 44, 15, 2); ctx.fillStyle = M.stone(ctx, 28, 36, 72, 51); ctx.fill(); outline(ctx, '#28221c', 1.3);
      // 2-я крыша
      poly(ctx, [[23, 37], [32, 29], [68, 29], [77, 37]]); ctx.fillStyle = M.crimson(ctx, 23, 29, 77, 37); ctx.fill(); outline(ctx, '#38120c', 1.3);
      // 3-й верхний ярус и шпиль
      rr(ctx, 37, 22, 26, 9, 2); ctx.fillStyle = M.stone(ctx, 37, 22, 63, 31); ctx.fill(); outline(ctx, '#28221c', 1.2);
      poly(ctx, [[33, 23], [50, 14], [67, 23]]); ctx.fillStyle = M.gold(ctx, 33, 14, 67, 23); ctx.fill(); outline(ctx, '#422408', 1.3);
      // окна
      ctx.fillStyle = '#ffe590';
      [[34, 40], [48, 40], [62, 40]].forEach((w) => ctx.fillRect(w[0], w[1], 4, 6));
      shOff(ctx);
      glint(ctx, 50, 15, 4.5);
    },

    handcart: function (ctx) {
      // Двухколёсная деревянная тележка, гружённая мешками зерна и ящиками
      shOn(ctx, 5, 3, 0.5);
      // мешки в кузове
      ell(ctx, 40, 42, 13, 11, M.parchment(ctx, 28, 32, 52, 52));
      ell(ctx, 56, 40, 12, 12, M.gold(ctx, 44, 30, 68, 52));
      // деревянный кузов
      poly(ctx, [[24, 42], [72, 42], [66, 62], [30, 62]]);
      ctx.fillStyle = M.wood(ctx, 24, 42, 72, 62); ctx.fill(); outline(ctx, '#2a1608', 1.5);
      // вертикальные стойки кузова
      ctx.strokeStyle = '#4a280e'; ctx.lineWidth = 2;
      [34, 48, 62].forEach((x) => { ctx.beginPath(); ctx.moveTo(x, 42); ctx.lineTo(x, 62); ctx.stroke(); });
      // оглобли
      ctx.strokeStyle = '#8a5222'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(68, 54); ctx.lineTo(84, 46); ctx.stroke();
      // упорная ножка
      ctx.beginPath(); ctx.moveTo(66, 62); ctx.lineTo(72, 76); ctx.stroke();
      shOff(ctx);
      // крупное объёмное колесо
      drawSpokedWheel(ctx, 42, 65, 14.5, 1);
    },

    placer: function (ctx) {
      // Медный лоток старателя с закрученной голубой водой и золотыми самородками
      shOn(ctx, 5, 3, 0.5);
      // дно лотка
      ell(ctx, 50, 56, 33, 21, M.bronze(ctx, 18, 38, 82, 76));
      ctx.beginPath(); ctx.ellipse(50, 56, 33, 21, 0, 0, TAU); outline(ctx, '#381e08', 1.6);
      // внутренний конус
      ell(ctx, 50, 52, 28, 16, M.bronze(ctx, 22, 68, 78, 36));
      // сверкающая вода в лотке
      ell(ctx, 50, 53, 23, 12.5, M.water(ctx, 28, 42, 72, 64));
      ctx.strokeStyle = 'rgba(235,252,255,0.75)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(50, 53, 18, 9, 0, 0.3, PI * 1.15); ctx.stroke();
      shOff(ctx);
      // объёмные золотые самородки
      [[42, 54, 6.2], [55, 51, 7.2], [49, 59, 5.4], [62, 56, 4.6], [37, 50, 4]].forEach((n) => {
        ctx.fillStyle = rad(ctx, n[0] - 2, n[1] - 2, 0.5, n[2], [[0, '#fff7c2'], [0.45, '#f6c43a'], [1, '#9c620a']]);
        ctx.beginPath(); ctx.arc(n[0], n[1], n[2], 0, TAU); ctx.fill();
        outline(ctx, '#5a3204', 0.9);
      });
      glint(ctx, 56, 46, 6); glint(ctx, 41, 52, 4);
    },

    wheel: function (ctx) {
      // Героическое 3D-колесо с дубовыми спицами, кованым ободом и линиями скорости
      ctx.strokeStyle = 'rgba(255,244,200,0.45)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      [[16, 36, 28, 36], [14, 50, 24, 50], [18, 64, 29, 64]].forEach((l) => {
        ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.lineTo(l[2], l[3]); ctx.stroke();
      });
      shOn(ctx, 6, 4, 0.55);
      drawSpokedWheel(ctx, 53, 50, 28, 1);
      shOff(ctx);
      glint(ctx, 66, 28, 5.5);
    },

    jewelry: function (ctx) {
      // Золотой королевский перстень с крупным огранённым рубином/аметистом
      shOn(ctx, 5, 3, 0.5);
      // объёмное золотое кольцо
      ctx.beginPath(); ctx.ellipse(50, 58, 22, 18, 0, 0, TAU);
      ctx.strokeStyle = M.gold(ctx, 28, 40, 72, 76); ctx.lineWidth = 8.5; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(50, 58, 26, 22, 0, 0, TAU); outline(ctx, '#462604', 1.3);
      ctx.beginPath(); ctx.ellipse(50, 58, 18, 14, 0, 0, TAU); outline(ctx, '#462604', 1.1);
      // золотая оправа (лапки)
      poly(ctx, [[34, 42], [66, 42], [58, 52], [42, 52]]);
      ctx.fillStyle = M.gold(ctx, 34, 42, 66, 52); ctx.fill(); outline(ctx, '#4a2604', 1.2);
      // сияющий огранённый самоцвет
      drawGemFaceted(ctx, 50, 34, 0.92, '#ff78c8', '#d92886', '#720e48');
      shOff(ctx);
      glint(ctx, 65, 22, 6.5); glint(ctx, 34, 40, 4);
    },

    plow: function (ctx) {
      // 3D-плуг с изогнутым стальным лемехом, деревянным грядилем и бороздой земли
      shOn(ctx, 5, 3, 0.48);
      // вспаханная земля
      ell(ctx, 50, 74, 32, 9, '#4c2d14');
      ell(ctx, 48, 72, 26, 6, '#6e421e');
      // деревянная рама и двойные рукояти
      ctx.strokeStyle = M.wood(ctx, 20, 30, 80, 70); ctx.lineWidth = 5.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(18, 50); ctx.lineTo(66, 56); ctx.stroke();
      ctx.lineWidth = 4.2;
      ctx.beginPath(); ctx.moveTo(56, 54); ctx.quadraticCurveTo(70, 44, 78, 30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(62, 58); ctx.quadraticCurveTo(74, 50, 82, 38); ctx.stroke();
      // изогнутый стальной лемех и отвал
      ctx.beginPath();
      ctx.moveTo(26, 72); ctx.quadraticCurveTo(38, 52, 56, 54);
      ctx.quadraticCurveTo(60, 68, 48, 74); ctx.closePath();
      ctx.fillStyle = M.steel(ctx, 26, 52, 58, 74); ctx.fill(); outline(ctx, '#1c242c', 1.6);
      // переднее колесо плуга
      shOff(ctx);
      drawSpokedWheel(ctx, 25, 62, 9, 1);
      glint(ctx, 42, 60, 4.5);
    },

    sawmill: function (ctx) {
      // Циркулярная пила в дубовой станине + штабель досок
      shOn(ctx, 5, 3, 0.5);
      // пильный диск с зубьями
      drawGear(ctx, 52, 46, 25, 16, 14, M.steel);
      // деревянная станина-козлы поверх нижней части
      rr(ctx, 18, 58, 64, 10, 3); ctx.fillStyle = M.wood(ctx, 18, 58, 82, 68); ctx.fill(); outline(ctx, '#2a1508', 1.4);
      // распиливаемая доска
      poly(ctx, [[16, 56], [48, 50], [50, 58], [18, 64]]);
      ctx.fillStyle = '#e8ba78'; ctx.fill(); outline(ctx, '#4a280e', 1.3);
      // ножки станины
      ctx.fillStyle = M.wood(ctx, 24, 68, 76, 80);
      ctx.fillRect(24, 68, 8, 12); ctx.fillRect(68, 68, 8, 12);
      shOff(ctx);
      glint(ctx, 44, 34, 5.5); glint(ctx, 54, 54, 4, '#ffe696');
    },

    scythe: function (ctx) {
      // Длинная изогнутая коса со стальным лезвием и снопом пшеницы
      drawWheatStalk(ctx, 64, 62, 0.14, 0.88);
      drawWheatStalk(ctx, 72, 65, 0.32, 0.78);
      shOn(ctx, 5, 3, 0.52);
      // длинное лезвие косы
      ctx.beginPath();
      ctx.moveTo(28, 26); ctx.quadraticCurveTo(54, 14, 80, 28);
      ctx.quadraticCurveTo(58, 26, 36, 36); ctx.closePath();
      ctx.fillStyle = M.steel(ctx, 28, 16, 80, 36); ctx.fill(); outline(ctx, '#1c242c', 1.5);
      // изогнутое косовище
      ctx.strokeStyle = M.wood(ctx, 22, 24, 46, 80); ctx.lineWidth = 5.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(30, 26); ctx.bezierCurveTo(22, 46, 40, 62, 34, 80); ctx.stroke();
      // боковая ручка (лучок)
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(32, 54); ctx.lineTo(48, 50); ctx.stroke();
      // металлическое крепление
      rr(ctx, 25, 23, 10, 8, 2); ctx.fillStyle = M.gold(ctx, 25, 23, 35, 31); ctx.fill();
      shOff(ctx);
      glint(ctx, 64, 21, 5.5);
    },

    whipsaw: function (ctx) {
      // Двуручная пила «Дружба» с двумя точёными ручками поверх спила бревна
      shOn(ctx, 5, 3, 0.5);
      // бревно
      rr(ctx, 26, 56, 48, 22, 9); ctx.fillStyle = M.wood(ctx, 26, 56, 74, 78); ctx.fill(); outline(ctx, '#2a1508', 1.4);
      ell(ctx, 71, 67, 6, 11, '#f0cb90');
      // длинная изогнутая двуручная пила
      ctx.save(); ctx.translate(50, 44); ctx.rotate(-0.18);
      ctx.beginPath();
      ctx.moveTo(-34, -8); ctx.quadraticCurveTo(0, -14, 34, -8);
      ctx.lineTo(34, 6);
      for (let i = 30; i >= -30; i -= 6) {
        ctx.lineTo(i - 3, 12);
        ctx.lineTo(i - 6, 5);
      }
      ctx.closePath();
      ctx.fillStyle = M.steel(ctx, -34, -14, 34, 12); ctx.fill(); outline(ctx, '#1c242c', 1.4);
      // две вертикальные ручки по краям
      [-34, 34].forEach((rx) => {
        rr(ctx, rx - 3.5, -22, 7, 22, 3);
        ctx.fillStyle = M.wood(ctx, rx - 4, -22, rx + 4, 0); ctx.fill(); outline(ctx, '#2a1508', 1.3);
        rr(ctx, rx - 4, -6, 8, 4, 1.5); ctx.fillStyle = M.gold(ctx, rx - 4, -6, rx + 4, -2); ctx.fill();
      });
      ctx.restore();
      shOff(ctx);
      glint(ctx, 48, 36, 5);
    },

    engineering: function (ctx) {
      // Синий чертёж + латунный циркуль + угольник + шестерёнка
      shOn(ctx, 5, 3, 0.48);
      // синий чертёж
      rr(ctx, 18, 22, 64, 56, 5); ctx.fillStyle = M.blue(ctx, 18, 22, 82, 78); ctx.fill(); outline(ctx, '#102446', 1.5);
      // белые линии чертежа
      ctx.strokeStyle = 'rgba(220,244,255,0.55)'; ctx.lineWidth = 1.1;
      ctx.strokeRect(24, 28, 52, 44);
      ctx.beginPath(); ctx.moveTo(24, 50); ctx.lineTo(76, 50); ctx.moveTo(50, 28); ctx.lineTo(50, 72); ctx.stroke();
      ctx.beginPath(); ctx.arc(38, 50, 10, 0, TAU); ctx.stroke();
      // золотая шестерёнка
      drawGear(ctx, 64, 60, 14, 8, 8, M.gold);
      // золотой циркуль
      ctx.strokeStyle = M.gold(ctx, 28, 20, 62, 74); ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(46, 22); ctx.lineTo(28, 70); ctx.moveTo(46, 22); ctx.lineTo(62, 70); ctx.stroke();
      // головка циркуля и дуга
      ctx.beginPath(); ctx.arc(46, 24, 5.5, 0, TAU); ctx.fillStyle = M.gold(ctx, 40, 18, 52, 30); ctx.fill(); outline(ctx, '#3e2204', 1.2);
      ctx.strokeStyle = '#fff3b8'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(46, 24, 26, 1.15, 2.0); ctx.stroke();
      shOff(ctx);
      glint(ctx, 46, 22, 5);
    },

    mathematics: function (ctx) {
      // Объёмные золотые счёты (абак) + геометрическая золотая спираль/треугольник
      shOn(ctx, 5, 3, 0.5);
      // рама абака
      rr(ctx, 18, 22, 64, 56, 6); ctx.fillStyle = M.wood(ctx, 18, 22, 82, 78); ctx.fill(); outline(ctx, '#2a1508', 1.6);
      rr(ctx, 24, 28, 52, 44, 3); ctx.fillStyle = '#182b4d'; ctx.fill();
      // горизонтальные спицы и костяшки
      const rows = [36, 50, 64];
      const beads = [[31, 40, 64], [34, 56, 65], [30, 39, 48, 66]];
      const cols = ['#f6cb52', '#64d2ff', '#ff7a5a'];
      for (let r = 0; r < 3; r++) {
        ctx.strokeStyle = '#c8d2de'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(24, rows[r]); ctx.lineTo(76, rows[r]); ctx.stroke();
        for (let b = 0; b < beads[r].length; b++) {
          const bx = beads[r][b], by = rows[r];
          ctx.fillStyle = rad(ctx, bx - 1.5, by - 2, 0.5, 5.5, [[0, '#ffffff'], [0.4, cols[r]], [1, shade(cols[r], -0.45)]]);
          ctx.beginPath(); ctx.ellipse(bx, by, 4.2, 5.4, 0, 0, TAU); ctx.fill();
          outline(ctx, '#1c1208', 0.9);
        }
      }
      // золотой угольник-символ поверх правого нижнего угла
      poly(ctx, [[54, 78], [82, 78], [82, 48]]);
      ctx.fillStyle = M.gold(ctx, 54, 48, 82, 78); ctx.fill(); outline(ctx, '#422204', 1.4);
      poly(ctx, [[64, 73], [77, 73], [77, 59]]); ctx.fillStyle = '#182b4d'; ctx.fill();
      shOff(ctx);
      glint(ctx, 79, 52, 5);
    },

    openpit: function (ctx) {
      // Ступенчатый каменный карьер + мощный деревянный кран со шкивом и поднятым блоком
      shOn(ctx, 5, 3, 0.5);
      // дальние и ближние террасы карьера
      poly(ctx, [[15, 79], [15, 58], [46, 58], [56, 67], [85, 67], [85, 79]]);
      ctx.fillStyle = M.stone(ctx, 15, 58, 85, 79); ctx.fill(); outline(ctx, '#24201c', 1.4);
      poly(ctx, [[15, 69], [36, 69], [46, 79], [15, 79]]);
      ctx.fillStyle = '#5a544c'; ctx.fill(); outline(ctx, '#24201c', 1.1);
      // тень под поднятым блоком
      ell(ctx, 38, 66, 13, 3.8, 'rgba(20,16,12,0.45)');
      // прочная А-образная деревянная балка крана справа
      ctx.strokeStyle = '#2a1508'; ctx.lineWidth = 7.4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(73, 72); ctx.lineTo(73, 24);
      ctx.moveTo(75, 25); ctx.lineTo(31, 22);
      ctx.moveTo(73, 45); ctx.lineTo(52, 24);
      ctx.moveTo(62, 72); ctx.lineTo(73, 52);
      ctx.stroke();
      ctx.strokeStyle = M.wood(ctx, 30, 20, 78, 72); ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(73, 72); ctx.lineTo(73, 24);
      ctx.moveTo(75, 25); ctx.lineTo(31, 22);
      ctx.moveTo(73, 45); ctx.lineTo(52, 24);
      ctx.moveTo(62, 72); ctx.lineTo(73, 52);
      ctx.stroke();
      // кованый железный блок-шкив
      ell(ctx, 38, 25, 4.5, 4.5, M.steel(ctx, 34, 21, 42, 29)); outline(ctx, '#182028', 1.1);
      // канаты и подвешенный 3D-блок мрамора
      ctx.strokeStyle = '#ebd4a2'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(38, 29); ctx.lineTo(38, 42); ctx.moveTo(38, 42); ctx.lineTo(28, 49); ctx.moveTo(38, 42); ctx.lineTo(48, 49); ctx.stroke();
      drawIsoBlock(ctx, 24, 56, 17, 13, 13, '#e4ddd0');
      shOff(ctx);
      glint(ctx, 38, 42, 5);
    },

    coinage: function (ctx) {
      // Стопка золотых монет + чеканная монета с короной на переднем плане
      shOn(ctx, 5, 3, 0.5);
      // стопка монет сзади
      for (let i = 0; i < 5; i++) {
        const y = 66 - i * 6.5;
        ell(ctx, 62, y + 2.5, 16, 7, '#824d08');
        ell(ctx, 62, y, 16, 7, M.gold(ctx, 46, y - 6, 78, y + 6));
        ctx.strokeStyle = 'rgba(90,48,6,0.6)'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.ellipse(62, y, 16, 7, 0, 0, TAU); ctx.stroke();
      }
      // крупная монета ребром/фасом спереди
      ell(ctx, 41, 56, 22, 22, '#7d4a06');
      ctx.fillStyle = rad(ctx, 33, 46, 2, 24, [[0, '#fff9c4'], [0.45, '#f6c43a'], [0.82, '#c07e12'], [1, '#7a4806']]);
      ctx.beginPath(); ctx.arc(38, 54, 21, 0, TAU); ctx.fill(); outline(ctx, '#462604', 1.5);
      ctx.strokeStyle = 'rgba(130,76,8,0.8)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(38, 54, 16, 0, TAU); ctx.stroke();
      // тисненая корона в центре монеты
      poly(ctx, [[28, 60], [28, 48], [33, 53], [38, 44], [43, 53], [48, 48], [48, 60]]);
      ctx.fillStyle = '#9c6008'; ctx.fill();
      poly(ctx, [[29, 59], [29, 49.5], [33.5, 54], [38, 46], [42.5, 54], [47, 49.5], [47, 59]]);
      ctx.fillStyle = '#ffe994'; ctx.fill();
      shOff(ctx);
      glint(ctx, 26, 40, 6); glint(ctx, 68, 36, 4.5);
    },

    stonesaw: function (ctx) {
      // Тяжёлая дубовая лучковая пила со стальным алмазным полотном, режущая каменную глыбу
      shOn(ctx, 5, 3, 0.52);
      // тёплый песчаниково-мраморный блок с чётким пропилом
      drawIsoBlock(ctx, 21, 70, 32, 19, 21, '#d8c9b0');
      // тёмная прорезь на верхней грани блока
      ctx.strokeStyle = '#2c231c'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(34, 52); ctx.lineTo(63, 45); ctx.stroke();
      // тяжёлая лучковая рама пилы с тёмным дубом и золотыми хомутами
      ctx.save(); ctx.translate(51, 41); ctx.rotate(-0.2);
      ctx.strokeStyle = '#261206'; ctx.lineWidth = 7.6; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-27, 9); ctx.lineTo(-27, -18); ctx.lineTo(27, -18); ctx.lineTo(27, 9); ctx.stroke();
      ctx.strokeStyle = M.wood(ctx, -28, -20, 28, 10); ctx.lineWidth = 4.8;
      ctx.beginPath(); ctx.moveTo(-27, 9); ctx.lineTo(-27, -18); ctx.lineTo(27, -18); ctx.lineTo(27, 9); ctx.stroke();
      // золотой натяжной винт
      ctx.strokeStyle = M.gold(ctx, -26, -12, 26, -8); ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-26, -10); ctx.lineTo(26, -10); ctx.stroke();
      // стальное полотно с контрастными острыми зубьями
      ctx.fillStyle = M.darkSteel(ctx, -27, 3, 27, 11);
      ctx.fillRect(-27, 3, 54, 7.5); outline(ctx, '#121820', 1.4);
      ctx.fillStyle = '#e8f4ff';
      ctx.fillRect(-25, 4.2, 50, 2.2);
      for (let x = -22; x <= 22; x += 5.5) {
        poly(ctx, [[x - 2, 10.5], [x + 2, 10.5], [x, 14.5]]);
        ctx.fillStyle = '#8ef0ff'; ctx.fill();
      }
      ctx.restore();
      shOff(ctx);
      glint(ctx, 48, 51, 6, '#e0fbff');
      glint(ctx, 60, 47, 4, '#ffe896');
    },

    shaftmining: function (ctx) {
      // Креплённый брёвнами вход в шахту + рельсы + вагонетка с золотой рудой и фонарём
      shOn(ctx, 5, 3, 0.5);
      // арка штольни
      ctx.fillStyle = '#18100a';
      ctx.beginPath(); ctx.moveTo(20, 76); ctx.lineTo(20, 32); ctx.quadraticCurveTo(50, 14, 80, 32); ctx.lineTo(80, 76); ctx.closePath(); ctx.fill();
      // деревянная крепь (стойки и перекладина)
      ctx.fillStyle = M.wood(ctx, 18, 24, 82, 78);
      rr(ctx, 18, 28, 9, 48, 2); ctx.fill(); outline(ctx, '#281408', 1.3);
      rr(ctx, 73, 28, 9, 48, 2); ctx.fill(); outline(ctx, '#281408', 1.3);
      rr(ctx, 15, 22, 70, 10, 3); ctx.fill(); outline(ctx, '#281408', 1.4);
      // тёплый свет шахтёрского фонаря
      ell(ctx, 50, 39, 13, 10, rad(ctx, 50, 39, 1, 13, [[0, 'rgba(255,240,150,0.9)'], [1, 'rgba(255,180,40,0)']]));
      rr(ctx, 46.5, 34, 7, 9, 2); ctx.fillStyle = '#fff3a0'; ctx.fill(); outline(ctx, '#6e4208', 1.1);
      // вагонетка с золотой рудой
      poly(ctx, [[30, 54], [70, 54], [65, 72], [35, 72]]);
      ctx.fillStyle = M.darkSteel(ctx, 30, 54, 70, 72); ctx.fill(); outline(ctx, '#14181e', 1.4);
      // куча золотой руды
      [[39, 53, 6], [49, 49, 7], [60, 53, 6], [54, 54, 5]].forEach((g) => {
        ell(ctx, g[0], g[1], g[2], g[2] * 0.85, M.gold(ctx, g[0] - 5, g[1] - 5, g[0] + 5, g[1] + 5));
      });
      // колёса вагонетки
      [39, 61].forEach((wx) => { ell(ctx, wx, 74, 5.5, 5.5, M.steel(ctx, wx - 5, 69, wx + 5, 79)); outline(ctx, '#14181e', 1.1); });
      shOff(ctx);
      glint(ctx, 50, 46, 5);
    },

    machinery: function (ctx) {
      // Три сцеплённые 3D-шестерни из полированной латуни и стали
      shOn(ctx, 5, 3, 0.52);
      drawGear(ctx, 38, 42, 22, 13, 10, M.gold);
      drawGear(ctx, 66, 58, 17, 10, 8, M.steel);
      drawGear(ctx, 63, 29, 12, 7, 7, M.bronze);
      shOff(ctx);
      glint(ctx, 30, 32, 5.5); glint(ctx, 68, 52, 4);
    },

    carriage: function (ctx) {
      // Крытая средневековая обозная повозка с рельефным парусиновым тентом и коваными колёсами
      ell(ctx, 50, 79, 32, 5.5, 'rgba(12,24,10,0.48)');
      shOn(ctx, 5, 3, 0.52);
      // дугообразный светлый тент с глубоким объёмом
      ctx.beginPath();
      ctx.moveTo(20, 50); ctx.bezierCurveTo(20, 18, 76, 18, 76, 50); ctx.closePath();
      ctx.fillStyle = lin(ctx, 48, 20, 48, 52, [[0, '#fffdf5'], [0.45, '#f4e4c2'], [1, '#b8945e']]);
      ctx.fill(); outline(ctx, '#3c240c', 1.6);
      // глубокие складки дуг тента
      ctx.strokeStyle = 'rgba(92,60,24,0.52)'; ctx.lineWidth = 2;
      [34, 48, 62].forEach((x) => { ctx.beginPath(); ctx.moveTo(x, 24); ctx.quadraticCurveTo(x - 2, 38, x, 50); ctx.stroke(); });
      // передний тёмный проём тента
      poly(ctx, [[70, 32], [76, 50], [66, 50]]); ctx.fillStyle = '#362010'; ctx.fill();
      // деревянный кузов с золотыми накладками
      rr(ctx, 18, 49, 60, 18, 3); ctx.fillStyle = M.wood(ctx, 18, 49, 78, 67); ctx.fill(); outline(ctx, '#241206', 1.6);
      ctx.fillStyle = M.gold(ctx, 18, 56, 78, 60); ctx.fillRect(19, 56, 58, 3.5);
      // дышло с кованым кольцом
      ctx.strokeStyle = '#5c3214'; ctx.lineWidth = 3.8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(78, 60); ctx.lineTo(86, 57); ctx.stroke();
      shOff(ctx);
      drawSpokedWheel(ctx, 31, 68, 12, 1);
      drawSpokedWheel(ctx, 65, 68, 12, 1);
      glint(ctx, 44, 28, 4.5);
    },

    cutting: function (ctx) {
      // Королевский огранённый алмаз-самоцвет с лучами света и ювелирным диском
      // лучи сияния
      ctx.save();
      ctx.strokeStyle = 'rgba(255,244,200,0.65)'; ctx.lineWidth = 1.8;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        ctx.beginPath();
        ctx.moveTo(50 + Math.cos(a) * 26, 48 + Math.sin(a) * 26);
        ctx.lineTo(50 + Math.cos(a) * 35, 48 + Math.sin(a) * 35);
        ctx.stroke();
      }
      ctx.restore();
      shOn(ctx, 6, 4, 0.55);
      drawGemFaceted(ctx, 50, 48, 1.32, '#88f4ff', '#2ea8e8', '#144c9c');
      // дополнительный маленький рубин сбоку
      drawGemFaceted(ctx, 72, 68, 0.45, '#ff8ad4', '#d4227e', '#6c0c42');
      shOff(ctx);
      glint(ctx, 32, 26, 7); glint(ctx, 70, 32, 5.5); glint(ctx, 50, 42, 4.5);
    },

    /* -------------------- ВОЕННОЕ ДЕЛО (43) -------------------- */
    discipline: function (ctx) {
      // Имперский боевой штандарт с золотым орлом/короной, лавровым венком и алым знаменем
      shOn(ctx, 5, 3, 0.52);
      // древко и перекладина
      rr(ctx, 47.5, 18, 5, 64, 2); ctx.fillStyle = M.gold(ctx, 47, 18, 53, 82); ctx.fill(); outline(ctx, '#422204', 1.3);
      rr(ctx, 25, 29, 50, 4.5, 2); ctx.fillStyle = M.gold(ctx, 25, 29, 75, 34); ctx.fill(); outline(ctx, '#422204', 1.2);
      // алое полотнище с золотой каймой и зубцами
      poly(ctx, [[30, 33.5], [70, 33.5], [70, 68], [50, 78], [30, 68]]);
      ctx.fillStyle = M.crimson(ctx, 30, 33, 70, 78); ctx.fill(); outline(ctx, '#380a08', 1.5);
      poly(ctx, [[34, 37], [66, 37], [66, 65], [50, 73], [34, 65]]);
      ctx.strokeStyle = '#f6cb52'; ctx.lineWidth = 1.6; ctx.stroke();
      // золотая звезда/медальон на знамени
      ell(ctx, 50, 52, 8.5, 8.5, M.gold(ctx, 42, 44, 58, 60)); outline(ctx, '#4a2604', 1);
      // навершие-крылья орла сверху
      ctx.beginPath();
      ctx.moveTo(50, 15); ctx.quadraticCurveTo(38, 12, 32, 23); ctx.quadraticCurveTo(42, 22, 50, 26);
      ctx.quadraticCurveTo(58, 22, 68, 23); ctx.quadraticCurveTo(62, 12, 50, 15);
      ctx.fillStyle = M.gold(ctx, 32, 13, 68, 26); ctx.fill(); outline(ctx, '#422204', 1.3);
      shOff(ctx);
      glint(ctx, 50, 18, 5);
    },

    ironworking: function (ctx) {
      // Кованый рыцарский меч по диагонали + стальной слиток с отблеском кузни
      shOn(ctx, 5, 3, 0.52);
      ctx.save(); ctx.translate(50, 50); ctx.rotate(-0.78);
      // лезвие меча (две продольные грани для 3D-ребра!)
      poly(ctx, [[0, -37], [7.5, -24], [6.5, 14], [0, 14]]);
      ctx.fillStyle = '#edf3fa'; ctx.fill();
      poly(ctx, [[0, -37], [-7.5, -24], [-6.5, 14], [0, 14]]);
      ctx.fillStyle = '#7e8c9e'; ctx.fill();
      poly(ctx, [[0, -37], [7.5, -24], [6.5, 14], [-6.5, 14], [-7.5, -24]]);
      outline(ctx, '#1a2028', 1.5);
      // гарда
      rr(ctx, -17, 12, 34, 6.5, 3); ctx.fillStyle = M.gold(ctx, -17, 12, 17, 19); ctx.fill(); outline(ctx, '#422204', 1.4);
      // рукоять и навершие
      rr(ctx, -3.5, 18.5, 7, 14, 2); ctx.fillStyle = M.leather(ctx, -4, 18, 4, 32); ctx.fill(); outline(ctx, '#281408', 1.2);
      ell(ctx, 0, 35, 5.5, 5.5, M.gold(ctx, -5, 30, 5, 40)); outline(ctx, '#422204', 1.2);
      ctx.restore();
      shOff(ctx);
      glint(ctx, 68, 30, 6);
    },

    fletching: function (ctx) {
      // Веер из 3 боевых стрел с ярким полосатым оперением и стальными наконечниками
      shOn(ctx, 4, 3, 0.5);
      [-0.24, 0, 0.24].forEach((rot, idx) => {
        ctx.save(); ctx.translate(50, 52); ctx.rotate(rot - 0.72);
        // древко
        rr(ctx, -1.8, -28, 3.6, 56, 1.5); ctx.fillStyle = M.wood(ctx, -2, -28, 2, 28); ctx.fill(); outline(ctx, '#2a1508', 0.9);
        // наконечник
        poly(ctx, [[0, -37], [6.5, -23], [0, -26], [-6.5, -23]]);
        ctx.fillStyle = M.steel(ctx, -6, -37, 6, -23); ctx.fill(); outline(ctx, '#1a2028', 1.2);
        // пышное оперение
        poly(ctx, [[-1.8, 12], [-9.5, 22], [-8, 31], [-1.8, 26]]);
        ctx.fillStyle = idx === 1 ? '#fff7e0' : M.crimson(ctx, -10, 12, -2, 31); ctx.fill(); outline(ctx, '#3a100c', 1);
        poly(ctx, [[1.8, 12], [9.5, 22], [8, 31], [1.8, 26]]);
        ctx.fillStyle = idx === 1 ? '#f56856' : '#fff7e0'; ctx.fill(); outline(ctx, '#3a100c', 1);
        ctx.restore();
      });
      shOff(ctx);
      glint(ctx, 72, 28, 5);
    },

    horsemanship: function (ctx) {
      // Героический скульптурный профиль боевого коня с развевающейся гривой и золотой уздечкой
      shOn(ctx, 5, 3, 0.54);
      // пышная многослойная грива
      ctx.beginPath();
      ctx.moveTo(45, 20);
      ctx.bezierCurveTo(22, 24, 15, 48, 22, 78);
      ctx.lineTo(38, 78);
      ctx.bezierCurveTo(32, 54, 36, 36, 48, 27);
      ctx.closePath();
      ctx.fillStyle = lin(ctx, 18, 22, 42, 78, [[0, '#5a3118'], [0.5, '#33190a'], [1, '#180b04']]);
      ctx.fill(); outline(ctx, '#140903', 1.5);
      // пряди гривы
      ctx.strokeStyle = 'rgba(214,154,96,0.42)'; ctx.lineWidth = 1.6;
      [[38, 28, 24, 48], [35, 40, 23, 62], [35, 54, 27, 74]].forEach((s) => {
        ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.quadraticCurveTo(s[0] - 8, (s[1] + s[3]) * 0.5, s[2], s[3]); ctx.stroke();
      });
      // благородная голова и изогнутая шея скакуна
      ctx.beginPath();
      ctx.moveTo(31, 80);
      ctx.quadraticCurveTo(32, 50, 41, 31);
      ctx.lineTo(44, 17); ctx.lineTo(52, 25); ctx.lineTo(59, 18); ctx.lineTo(61, 29);
      ctx.bezierCurveTo(70, 38, 77, 48, 81, 57);
      ctx.quadraticCurveTo(80, 65, 71, 67);
      ctx.quadraticCurveTo(64, 66, 61, 61);
      ctx.quadraticCurveTo(54, 62, 52, 58);
      ctx.quadraticCurveTo(57, 68, 56, 80);
      ctx.closePath();
      ctx.fillStyle = lin(ctx, 32, 20, 80, 78, [[0, '#e0a268'], [0.42, '#a86230'], [0.85, '#683614'], [1, '#3e1e0a']]);
      ctx.fill(); outline(ctx, '#1c0c04', 1.7);
      // объёмный свет по переносице и скуле
      ctx.fillStyle = 'rgba(255,232,192,0.28)';
      poly(ctx, [[56, 30], [74, 48], [71, 55], [54, 39]]); ctx.fill();
      // выразительная ноздря и гордый глаз
      ell(ctx, 74, 59, 2.2, 1.5, '#240f05', -0.4);
      ell(ctx, 56, 39, 3.3, 2.6, '#1a0c05', -0.15);
      ell(ctx, 55.2, 38.2, 1.1, 1.1, '#ffffff');
      // кожаная уздечка с золотыми пряжками и поводом
      ctx.strokeStyle = '#2d1408'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(49, 27); ctx.lineTo(69, 57);
      ctx.moveTo(43, 44); ctx.lineTo(72, 59);
      ctx.moveTo(68, 59); ctx.quadraticCurveTo(55, 70, 38, 76);
      ctx.stroke();
      ctx.strokeStyle = '#f2c144'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(50, 29); ctx.lineTo(67, 55); ctx.stroke();
      // золотое трензельное кольцо и бляха на лбу
      ell(ctx, 68, 58, 4.8, 4.8, M.gold(ctx, 63, 53, 73, 63)); outline(ctx, '#3e1e04', 1.2);
      ell(ctx, 68, 58, 2.1, 2.1, '#4a240a');
      ell(ctx, 53, 30, 3, 3, M.gold(ctx, 50, 27, 56, 33));
      shOff(ctx);
      glint(ctx, 68, 56, 4.5);
    },

    flaming: function (ctx) {
      // Пылающий осадный огненный снаряд с многослойным пламенем и искрами
      shOn(ctx, 6, 3, 0.55);
      // хвост пламени (красный -> оранжевый -> жёлтый)
      ctx.beginPath();
      ctx.moveTo(44, 72); ctx.bezierCurveTo(18, 62, 18, 30, 42, 16);
      ctx.quadraticCurveTo(44, 28, 56, 18); ctx.bezierCurveTo(78, 28, 84, 54, 62, 74); ctx.closePath();
      ctx.fillStyle = lin(ctx, 50, 16, 50, 76, [[0, '#ff3a14'], [0.5, '#ff8e1c'], [1, '#ffe44a']]); ctx.fill();
      outline(ctx, '#6a1206', 1.4);
      // внутренний яркий огонь
      ctx.beginPath();
      ctx.moveTo(48, 66); ctx.bezierCurveTo(28, 58, 32, 34, 50, 26);
      ctx.bezierCurveTo(68, 34, 72, 56, 54, 68); ctx.closePath();
      ctx.fillStyle = lin(ctx, 50, 26, 50, 68, [[0, '#fff7b0'], [0.6, '#ffbb28'], [1, '#ff6a14']]); ctx.fill();
      // раскалённое каменное/чугунное ядро в центре
      ctx.fillStyle = rad(ctx, 45, 52, 2, 17, [[0, '#ffd478'], [0.35, '#8a3418'], [0.85, '#3b241c'], [1, '#1e120e']]);
      ctx.beginPath(); ctx.arc(50, 56, 15.5, 0, TAU); ctx.fill(); outline(ctx, '#280e08', 1.5);
      // раскалённые трещины на ядре
      ctx.strokeStyle = '#ffda66'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(42, 52); ctx.lineTo(50, 57); ctx.lineTo(58, 51); ctx.moveTo(50, 57); ctx.lineTo(53, 66); ctx.stroke();
      shOff(ctx);
      glint(ctx, 30, 24, 5, '#ffe888'); glint(ctx, 74, 28, 4, '#ffae30');
    },

    tracking: function (ctx) {
      // Крупная латунная лупа следопыта с выпуклой линзой поверх чёткой тропы следов
      shOn(ctx, 5, 3, 0.5);
      // цепочка следов по диагонали
      [[25, 72, -0.4], [41, 56, -0.35], [58, 40, -0.3]].forEach((p, idx) => {
        ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(p[2]);
        const s = idx === 2 ? 1.25 : 0.92;
        ctx.scale(s, s);
        const c = idx === 2 ? '#ffe588' : 'rgba(246,232,196,0.72)';
        ell(ctx, 0, 3.5, 5.5, 4.5, c); outline(ctx, 'rgba(30,22,12,0.55)', 0.9);
        [[-5.2, -3.5], [-1.8, -6.5], [2, -6.5], [5.4, -3.5]].forEach((t) => ell(ctx, t[0], t[1], 1.9, 2.3, c));
        ctx.restore();
      });
      // точёная деревянная рукоять лупы с золотым кольцом
      ctx.save(); ctx.translate(45, 55); ctx.rotate(0.76);
      rr(ctx, -4.5, 2, 9, 26, 4); ctx.fillStyle = M.wood(ctx, -5, 2, 5, 28); ctx.fill(); outline(ctx, '#261206', 1.5);
      rr(ctx, -5.2, 0, 10.4, 6, 2); ctx.fillStyle = M.gold(ctx, -5, 0, 5, 6); ctx.fill(); outline(ctx, '#3e2004', 1.2);
      ctx.restore();
      // выпуклая линза с прозрачным бирюзовым отливом
      ctx.beginPath(); ctx.arc(59, 41, 20.5, 0, TAU);
      ctx.fillStyle = rad(ctx, 53, 35, 2, 21, [[0, 'rgba(230,255,255,0.45)'], [0.65, 'rgba(110,210,225,0.22)'], [1, 'rgba(16,58,74,0.42)']]);
      ctx.fill();
      // тонкое красное перекрестие внутри линзы
      ctx.strokeStyle = 'rgba(255,90,74,0.85)'; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(59, 23); ctx.lineTo(59, 30); ctx.moveTo(59, 52); ctx.lineTo(59, 59);
      ctx.moveTo(41, 41); ctx.lineTo(48, 41); ctx.moveTo(70, 41); ctx.lineTo(77, 41);
      ctx.stroke();
      // массивная золотая оправа лупы
      ctx.beginPath(); ctx.arc(59, 41, 21, 0, TAU);
      ctx.strokeStyle = M.gold(ctx, 37, 19, 81, 63); ctx.lineWidth = 5.4; ctx.stroke();
      ctx.beginPath(); ctx.arc(59, 41, 23.6, 0, TAU); outline(ctx, '#3d2004', 1.3);
      ctx.beginPath(); ctx.arc(59, 41, 18.2, 0, TAU); outline(ctx, '#3d2004', 1.1);
      // дуговой блик на стекле
      ctx.strokeStyle = 'rgba(255,255,255,0.78)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(59, 41, 14, -2.5, -1.6); ctx.stroke();
      shOff(ctx);
      glint(ctx, 73, 27, 5);
    },

    pathfinding: function (ctx) {
      // Крылатый походный сапог с золотыми крыльями скорости
      shOn(ctx, 5, 3, 0.5);
      // золотое крыло сзади сапога
      ctx.beginPath();
      ctx.moveTo(42, 42); ctx.bezierCurveTo(18, 20, 14, 32, 22, 44);
      ctx.quadraticCurveTo(15, 48, 26, 54); ctx.quadraticCurveTo(22, 60, 38, 56); ctx.closePath();
      ctx.fillStyle = M.gold(ctx, 16, 22, 44, 58); ctx.fill(); outline(ctx, '#462604', 1.4);
      // кожаный сапог
      ctx.beginPath();
      ctx.moveTo(38, 24); ctx.lineTo(58, 24); ctx.lineTo(58, 56);
      ctx.quadraticCurveTo(76, 60, 80, 72); ctx.lineTo(78, 78);
      ctx.lineTo(34, 78); ctx.lineTo(36, 54); ctx.closePath();
      ctx.fillStyle = M.leather(ctx, 34, 24, 80, 78); ctx.fill(); outline(ctx, '#241206', 1.6);
      // отворот и золотая пряжка
      rr(ctx, 36, 22, 24, 9, 3); ctx.fillStyle = M.gold(ctx, 36, 22, 60, 31); ctx.fill(); outline(ctx, '#422204', 1.3);
      rr(ctx, 50, 56, 10, 7, 2); ctx.fillStyle = M.gold(ctx, 50, 56, 60, 63); ctx.fill();
      // прочная подошва
      rr(ctx, 33, 74, 47, 5, 2); ctx.fillStyle = '#2a160a'; ctx.fill();
      shOff(ctx);
      glint(ctx, 26, 30, 5);
    },

    buckler: function (ctx) {
      // Круглый выпуклый щит-баклер с бронзовым ободом, заклёпками и стальным шипом-умбоном
      shOn(ctx, 6, 4, 0.55);
      // внешний кованый бронзовый обод
      ctx.beginPath(); ctx.arc(50, 50, 31, 0, TAU);
      ctx.fillStyle = M.bronze(ctx, 20, 20, 80, 80); ctx.fill(); outline(ctx, '#261408', 1.7);
      // выпуклое тело щита
      ctx.beginPath(); ctx.arc(50, 50, 25.5, 0, TAU);
      ctx.fillStyle = rad(ctx, 42, 38, 2, 28, [[0, '#d8e4f0'], [0.45, '#7e90a6'], [0.85, '#3b4a5e'], [1, '#243040']]);
      ctx.fill(); outline(ctx, '#1b2430', 1.3);
      // декоративные клёпки по окружности
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        ell(ctx, 50 + Math.cos(a) * 28.2, 50 + Math.sin(a) * 28.2, 2, 2, '#fff0b8');
      }
      // радиальные рёбра жёсткости
      ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + PI / 4;
        ctx.beginPath(); ctx.moveTo(50, 50); ctx.lineTo(50 + Math.cos(a) * 24, 50 + Math.sin(a) * 24); ctx.stroke();
      }
      // центральный выпуклый умбон
      ctx.beginPath(); ctx.arc(50, 50, 10.5, 0, TAU);
      ctx.fillStyle = rad(ctx, 46, 45, 1, 11, [[0, '#ffffff'], [0.35, '#f6cb52'], [0.8, '#9c6210'], [1, '#4c2c06']]);
      ctx.fill(); outline(ctx, '#381e04', 1.4);
      shOff(ctx);
      glint(ctx, 45, 44, 5);
    },

    leatherarmor: function (ctx) {
      // Стёганый кожаный доспех с наплечниками, прошивкой и латунными ремнями
      shOn(ctx, 5, 3, 0.52);
      // наплечники
      ell(ctx, 27, 37, 11, 9, M.leather(ctx, 16, 28, 38, 46), -0.4); outline(ctx, '#241206', 1.4);
      ell(ctx, 73, 37, 11, 9, M.leather(ctx, 62, 28, 84, 46), 0.4); outline(ctx, '#241206', 1.4);
      // торс-кираса
      ctx.beginPath();
      ctx.moveTo(32, 26); ctx.quadraticCurveTo(50, 34, 68, 26);
      ctx.lineTo(74, 44); ctx.lineTo(67, 76); ctx.quadraticCurveTo(50, 82, 33, 76);
      ctx.lineTo(26, 44); ctx.closePath();
      ctx.fillStyle = M.leather(ctx, 26, 26, 74, 80); ctx.fill(); outline(ctx, '#241206', 1.6);
      // кожаная диагональная перевязь и пояс
      poly(ctx, [[32, 28], [41, 30], [68, 66], [62, 72]]);
      ctx.fillStyle = '#4e2810'; ctx.fill();
      rr(ctx, 31, 60, 38, 7, 2); ctx.fillStyle = '#46220c'; ctx.fill();
      rr(ctx, 45, 59, 10, 9, 2); ctx.fillStyle = M.gold(ctx, 45, 59, 55, 68); ctx.fill(); outline(ctx, '#3a1e04', 1.1);
      // латунные клёпки
      [[38, 42], [62, 42], [40, 52], [60, 52]].forEach((p) => ell(ctx, p[0], p[1], 2.2, 2.2, '#f6cb52'));
      shOff(ctx);
      glint(ctx, 50, 62, 4);
    },

    scalearmor: function (ctx) {
      // Объёмный чешуйчатый доспех с рядами переливающихся металлических чешуек
      shOn(ctx, 5, 3, 0.52);
      ctx.beginPath();
      ctx.moveTo(30, 22); ctx.quadraticCurveTo(50, 30, 70, 22);
      ctx.lineTo(78, 44); ctx.lineTo(70, 78); ctx.quadraticCurveTo(50, 84, 30, 78);
      ctx.lineTo(22, 44); ctx.closePath();
      ctx.fillStyle = M.bronze(ctx, 22, 22, 78, 82); ctx.fill();
      ctx.save(); ctx.clip();
      // ряды чешуи с 3D-градиентом
      for (let row = 0; row < 6; row++) {
        const y = 26 + row * 9.5;
        const off = (row % 2) * 6;
        for (let col = -1; col < 7; col++) {
          const x = 22 + col * 12 + off;
          ctx.beginPath();
          ctx.moveTo(x - 6, y); ctx.lineTo(x + 6, y);
          ctx.quadraticCurveTo(x + 6, y + 10, x, y + 12);
          ctx.quadraticCurveTo(x - 6, y + 10, x - 6, y);
          ctx.fillStyle = lin(ctx, x - 5, y, x + 5, y + 12, [[0, '#fff0c4'], [0.45, '#d49a48'], [1, '#683a10']]);
          ctx.fill();
          outline(ctx, 'rgba(34,16,4,0.65)', 0.9);
        }
      }
      ctx.restore();
      outline(ctx, '#281406', 1.7);
      // золотая окантовка горловины
      ctx.strokeStyle = '#ffe594'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(31, 23); ctx.quadraticCurveTo(50, 31, 69, 23); ctx.stroke();
      shOff(ctx);
      glint(ctx, 42, 40, 5);
    },

    axle: function (ctx) {
      // Массивная окованная железом осадная ось с двумя усиленными колёсами
      shOn(ctx, 5, 3, 0.52);
      drawSpokedWheel(ctx, 28, 56, 15, 1);
      // толстая дубовая балка-ось со стальными хомутами
      ctx.save(); ctx.translate(50, 50); ctx.rotate(-0.26);
      rr(ctx, -28, -6.5, 56, 13, 3); ctx.fillStyle = M.wood(ctx, 0, -7, 0, 7); ctx.fill(); outline(ctx, '#281408', 1.5);
      [-16, 0, 16].forEach((x) => {
        rr(ctx, x - 4.5, -8, 9, 16, 2); ctx.fillStyle = M.steel(ctx, x - 4, -8, x + 4, 8); ctx.fill(); outline(ctx, '#1a2028', 1.2);
        ell(ctx, x, -4, 1.5, 1.5, '#fff6d0'); ell(ctx, x, 4, 1.5, 1.5, '#fff6d0');
      });
      ctx.restore();
      drawSpokedWheel(ctx, 72, 44, 15, 1);
      shOff(ctx);
      glint(ctx, 50, 44, 4.5);
    },

    camouflage: function (ctx) {
      // Серьёзный плащ и капюшон лесного следопыта с бронзовой фибулой и ветвями дуба (стиль RoK)
      shOn(ctx, 5, 3, 0.54);
      // широкие плечи маскировочного плаща
      ctx.beginPath();
      ctx.moveTo(16, 80);
      ctx.quadraticCurveTo(20, 54, 36, 46);
      ctx.lineTo(64, 46);
      ctx.quadraticCurveTo(80, 54, 84, 80);
      ctx.closePath();
      ctx.fillStyle = lin(ctx, 18, 46, 82, 80, [[0, '#5a8f48'], [0.45, '#2b5924'], [1, '#122b12']]);
      ctx.fill(); outline(ctx, '#0b1e0c', 1.6);
      // глубокие драпированные складки накидки
      ctx.strokeStyle = 'rgba(10,24,10,0.52)'; ctx.lineWidth = 2.2;
      [[35, 52, 28, 79], [65, 52, 72, 79], [50, 58, 50, 80]].forEach((f) => {
        ctx.beginPath(); ctx.moveTo(f[0], f[1]); ctx.lineTo(f[2], f[3]); ctx.stroke();
      });
      // скульптурный остроконечный капюшон
      ctx.beginPath();
      ctx.moveTo(50, 16);
      ctx.bezierCurveTo(68, 22, 74, 42, 65, 55);
      ctx.quadraticCurveTo(50, 62, 35, 55);
      ctx.bezierCurveTo(26, 42, 32, 22, 50, 16);
      ctx.closePath();
      ctx.fillStyle = lin(ctx, 30, 16, 70, 58, [[0, '#78b85c'], [0.4, '#366f2c'], [1, '#143214']]);
      ctx.fill(); outline(ctx, '#0b1e0c', 1.6);
      // тень внутри капюшона (без мультяшных глаз — суровый силуэт)
      ctx.beginPath();
      ctx.moveTo(50, 24);
      ctx.bezierCurveTo(61, 29, 63, 44, 57, 53);
      ctx.quadraticCurveTo(50, 56, 43, 53);
      ctx.bezierCurveTo(37, 44, 39, 29, 50, 24);
      ctx.closePath();
      ctx.fillStyle = rad(ctx, 50, 38, 2, 18, [[0, '#1e2c1e'], [0.6, '#0d160e'], [1, '#050a06']]);
      ctx.fill();
      // светлая оторочка края капюшона
      ctx.strokeStyle = 'rgba(196,232,160,0.45)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(39, 51); ctx.bezierCurveTo(35, 38, 40, 25, 50, 21); ctx.stroke();
      // кованая бронзовая фибула-застёжка на вороте
      ell(ctx, 50, 56, 5.5, 5.5, M.gold(ctx, 44, 50, 56, 62)); outline(ctx, '#3a1e04', 1.2);
      ell(ctx, 50, 56, 2.2, 2.2, '#4a2608');
      // веточки и листья маскировки на плечах
      [[26, 64, -0.55, 1.05], [34, 72, -0.25, 0.85], [74, 64, 0.55, 1.05], [66, 72, 0.25, 0.85]].forEach((l) => {
        ctx.save(); ctx.translate(l[0], l[1]); ctx.rotate(l[2]); ctx.scale(l[3], l[3]);
        ctx.beginPath(); ctx.moveTo(0, -10); ctx.quadraticCurveTo(7.5, -1, 0, 10); ctx.quadraticCurveTo(-7.5, -1, 0, -10);
        ctx.fillStyle = lin(ctx, -6, -10, 6, 10, [[0, '#b2e872'], [0.5, '#4c9e34'], [1, '#1c4d18']]);
        ctx.fill(); outline(ctx, '#0c240c', 1.1);
        ctx.strokeStyle = 'rgba(220,255,180,0.5)'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(0, 7); ctx.stroke();
        ctx.restore();
      });
      shOff(ctx);
      glint(ctx, 50, 54, 4.5);
    },

    combattactics: function (ctx) {
      // Военный штабной стол: пергаментная карта, красные стрелы манёвра и золотой конь-фигура
      shOn(ctx, 5, 3, 0.52);
      // развёрнутый пергаментный свиток с закрученными краями
      poly(ctx, [[16, 25], [84, 21], [80, 77], [20, 79]]);
      ctx.fillStyle = M.parchment(ctx, 18, 22, 82, 78); ctx.fill(); outline(ctx, '#462a0e', 1.6);
      // скрученные деревянные валики сверху и снизу карты
      rr(ctx, 14, 20, 72, 6.5, 3); ctx.fillStyle = M.wood(ctx, 14, 20, 86, 26); ctx.fill(); outline(ctx, '#281408', 1.2);
      // топографическая сетка и холмы на карте
      ctx.strokeStyle = 'rgba(130,96,52,0.34)'; ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(22, 42); ctx.lineTo(78, 40);
      ctx.moveTo(21, 58); ctx.lineTo(78, 56);
      ctx.moveTo(38, 27); ctx.lineTo(36, 76);
      ctx.moveTo(62, 26); ctx.lineTo(60, 76);
      ctx.stroke();
      // жирные красные стрелы флангового удара
      ctx.strokeStyle = '#c41e16'; ctx.lineWidth = 3.8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(25, 68); ctx.quadraticCurveTo(28, 40, 56, 33); ctx.stroke();
      poly(ctx, [[62, 32], [50, 27], [52, 39]]); ctx.fillStyle = '#c41e16'; ctx.fill();
      ctx.strokeStyle = '#c41e16'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(74, 67); ctx.quadraticCurveTo(72, 49, 60, 42); ctx.stroke();
      // синяя цель врага
      ctx.strokeStyle = '#20488e'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(66, 29); ctx.lineTo(74, 37); ctx.moveTo(74, 29); ctx.lineTo(66, 37); ctx.stroke();
      // тень и массивная 3D золотая тактическая фигура коня
      ell(ctx, 51, 72, 13, 4, 'rgba(54,32,12,0.42)');
      ctx.beginPath();
      ctx.moveTo(37, 72); ctx.lineTo(63, 72); ctx.lineTo(61, 66); ctx.lineTo(57, 63);
      ctx.lineTo(56, 51); ctx.quadraticCurveTo(64, 45, 57, 36);
      ctx.lineTo(48, 34); ctx.lineTo(39, 43); ctx.lineTo(43, 49); ctx.lineTo(45, 50);
      ctx.lineTo(43, 63); ctx.lineTo(39, 66); ctx.closePath();
      ctx.fillStyle = M.gold(ctx, 37, 34, 63, 72); ctx.fill(); outline(ctx, '#3e1e04', 1.6);
      shOff(ctx);
      glint(ctx, 52, 39, 5);
    },

    defformation: function (ctx) {
      // Сомкнутая фаланга: три перекрывающихся щита + строй стальных копий
      shOn(ctx, 5, 3, 0.5);
      // лес стальных копий за щитами
      [28, 42, 58, 72].forEach((x) => {
        ctx.strokeStyle = '#7a4a20'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, 22); ctx.stroke();
        poly(ctx, [[x, 14], [x + 4, 25], [x - 4, 25]]);
        ctx.fillStyle = M.steel(ctx, x - 4, 14, x + 4, 25); ctx.fill(); outline(ctx, '#1c242c', 1);
      });
      // три сомкнутых объёмных щита
      const drawShield = (cx, cy, s, colFn) => {
        ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
        ctx.beginPath();
        ctx.moveTo(0, -22); ctx.lineTo(18, -15); ctx.quadraticCurveTo(18, 10, 0, 24);
        ctx.quadraticCurveTo(-18, 10, -18, -15); ctx.closePath();
        ctx.fillStyle = colFn(ctx, -18, -22, 18, 24); ctx.fill();
        ctx.strokeStyle = '#f6cb52'; ctx.lineWidth = 2.8; ctx.stroke();
        outline(ctx, '#241406', 1.2);
        // умбон
        ell(ctx, 0, -2, 4.5, 4.5, M.gold(ctx, -4, -6, 4, 2));
        ctx.restore();
      };
      drawShield(28, 57, 0.78, M.blue);
      drawShield(72, 57, 0.78, M.blue);
      drawShield(50, 59, 0.94, M.crimson);
      shOff(ctx);
      glint(ctx, 50, 46, 5);
    },

    herbal: function (ctx) {
      // Резная тёмно-гранитная ступка с деревянным пестиком, целебными листьями, ягодами и эликсиром
      shOn(ctx, 5, 3, 0.54);
      // пышные целебные листья с прожилками
      [[-15, -13, -0.62], [0, -18, 0], [14, -12, 0.55]].forEach((lf) => {
        ctx.save(); ctx.translate(44 + lf[0], 48 + lf[1]); ctx.rotate(lf[2]);
        ctx.beginPath(); ctx.moveTo(0, 12); ctx.quadraticCurveTo(10, -2, 0, -15); ctx.quadraticCurveTo(-10, -2, 0, 12);
        ctx.fillStyle = lin(ctx, -8, -14, 8, 12, [[0, '#b8f878'], [0.45, '#46b842'], [1, '#145a1e']]);
        ctx.fill(); outline(ctx, '#0c2c10', 1.3);
        ctx.strokeStyle = 'rgba(230,255,190,0.65)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, 8); ctx.stroke();
        ctx.restore();
      });
      // точёный деревянный пестик под углом
      ctx.save(); ctx.translate(54, 33); ctx.rotate(0.5);
      rr(ctx, -4.2, -15, 8.4, 30, 4); ctx.fillStyle = M.wood(ctx, -4, -15, 4, 15); ctx.fill(); outline(ctx, '#261206', 1.4);
      ctx.restore();
      // массивная тёмно-гранитная чаша-ступка с рельефным основанием
      ctx.beginPath();
      ctx.moveTo(19, 48); ctx.lineTo(69, 48);
      ctx.quadraticCurveTo(67, 74, 54, 78); ctx.lineTo(34, 78);
      ctx.quadraticCurveTo(21, 74, 19, 48); ctx.closePath();
      ctx.fillStyle = lin(ctx, 19, 48, 69, 78, [[0, '#a6a098'], [0.42, '#6a645d'], [1, '#322f2b']]);
      ctx.fill(); outline(ctx, '#1c1916', 1.7);
      // ножка ступки и золотая окантовка
      rr(ctx, 30, 75, 28, 5, 2); ctx.fillStyle = '#3c3834'; ctx.fill(); outline(ctx, '#1c1916', 1.2);
      ell(ctx, 44, 48, 25, 6.8, '#8a847b'); outline(ctx, '#1c1916', 1.3);
      ell(ctx, 44, 49, 20, 4.6, '#3bc24a');
      // яркие алые лечебные ягоды у края
      [[31, 47], [36, 49], [34, 45]].forEach((b) => { ell(ctx, b[0], b[1], 3.1, 3.1, '#e83428'); ell(ctx, b[0] - 1, b[1] - 1, 1, 1, '#ffc4b8'); });
      // сияющий стеклянный флакон эликсира справа
      ctx.fillStyle = rad(ctx, 70, 64, 1.5, 12, [[0, '#e8ffbe'], [0.45, '#4ae058'], [0.85, '#18882c'], [1, '#0c4016']]);
      ctx.beginPath(); ctx.arc(73, 68, 11, 0, TAU); ctx.fill(); outline(ctx, '#0d2e14', 1.5);
      rr(ctx, 69.5, 52, 7, 7.5, 2); ctx.fillStyle = M.wood(ctx, 69, 52, 76, 59); ctx.fill(); outline(ctx, '#261206', 1.1);
      shOff(ctx);
      glint(ctx, 69, 63, 4.5);
    },

    cartography: function (ctx) {
      // Старинная карта королевства + полированный латунный компас с розой ветров
      shOn(ctx, 5, 3, 0.5);
      // свиток-карта на фоне
      rr(ctx, 18, 22, 64, 56, 5); ctx.fillStyle = M.parchment(ctx, 18, 22, 82, 78); ctx.fill(); outline(ctx, '#5a3a14', 1.4);
      // река и пунктирный маршрут
      ctx.strokeStyle = '#4e96cc'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(22, 34); ctx.quadraticCurveTo(42, 42, 36, 74); ctx.stroke();
      ctx.strokeStyle = '#b8281c'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(26, 66); ctx.quadraticCurveTo(50, 56, 74, 30); ctx.stroke();
      ctx.setLineDash([]);
      // 3D латунный компас в центре
      ctx.beginPath(); ctx.arc(52, 52, 23, 0, TAU);
      ctx.fillStyle = M.gold(ctx, 29, 29, 75, 75); ctx.fill(); outline(ctx, '#422204', 1.6);
      ctx.beginPath(); ctx.arc(52, 52, 18, 0, TAU);
      ctx.fillStyle = rad(ctx, 48, 46, 2, 18, [[0, '#fffdf4'], [0.7, '#e8d8b0'], [1, '#b89e6a']]); ctx.fill();
      // 4-лучевая роза ветров
      poly(ctx, [[52, 35], [56, 48], [52, 52], [48, 48]]); ctx.fillStyle = '#c8241c'; ctx.fill();
      poly(ctx, [[52, 69], [56, 56], [52, 52], [48, 56]]); ctx.fillStyle = '#2a3c58'; ctx.fill();
      poly(ctx, [[69, 52], [56, 56], [52, 52], [56, 48]]); ctx.fillStyle = '#c88c24'; ctx.fill();
      poly(ctx, [[35, 52], [48, 56], [52, 52], [48, 48]]); ctx.fillStyle = '#c88c24'; ctx.fill();
      ell(ctx, 52, 52, 3.2, 3.2, M.gold(ctx, 49, 49, 55, 55));
      shOff(ctx);
      glint(ctx, 42, 40, 4.5);
    },

    wootz: function (ctx) {
      // Изогнутая булатная сабля с волнистым дамасским узором и золотым эфесом
      shOn(ctx, 6, 4, 0.55);
      // широкий изогнутый клинок булатной стали
      ctx.beginPath();
      ctx.moveTo(76, 20);
      ctx.bezierCurveTo(64, 18, 40, 34, 30, 58);
      ctx.lineTo(39, 64);
      ctx.bezierCurveTo(56, 48, 76, 36, 76, 20);
      ctx.closePath();
      ctx.fillStyle = M.steel(ctx, 30, 20, 76, 64); ctx.fill();
      // характерные дамасские волны булата
      ctx.save(); ctx.clip();
      ctx.strokeStyle = 'rgba(40,54,74,0.45)'; ctx.lineWidth = 1.4;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(32 + i * 7, 62 - i * 6);
        ctx.quadraticCurveTo(42 + i * 7, 50 - i * 6, 48 + i * 7, 54 - i * 6);
        ctx.stroke();
      }
      ctx.restore();
      outline(ctx, '#18202c', 1.6);
      // золотая изогнутая гарда и эфес
      ctx.save(); ctx.translate(34, 61); ctx.rotate(0.75);
      rr(ctx, -15, -3.5, 30, 7, 3); ctx.fillStyle = M.gold(ctx, -15, -3, 15, 3); ctx.fill(); outline(ctx, '#422204', 1.4);
      rr(ctx, -3.5, 3.5, 7, 15, 2.5); ctx.fillStyle = M.crimson(ctx, -4, 4, 4, 18); ctx.fill(); outline(ctx, '#380a08', 1.2);
      ell(ctx, 0, 20, 5, 5, M.gold(ctx, -5, 15, 5, 25)); outline(ctx, '#422204', 1.2);
      ctx.restore();
      shOff(ctx);
      glint(ctx, 68, 25, 6.5); glint(ctx, 48, 44, 4);
    },

    bodkin: function (ctx) {
      // Три бронебойных гранёных стальных наконечника, пробивающих железную пластину
      shOn(ctx, 5, 3, 0.5);
      // треснувшая броневая пластина в правом нижнем углу
      poly(ctx, [[46, 52], [80, 46], [84, 76], [48, 80]]);
      ctx.fillStyle = M.darkSteel(ctx, 46, 46, 84, 80); ctx.fill(); outline(ctx, '#141a22', 1.5);
      // трещины от пробития
      ctx.strokeStyle = '#ffda78'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(58, 62); ctx.lineTo(72, 54); ctx.moveTo(58, 62); ctx.lineTo(74, 70); ctx.moveTo(58, 62); ctx.lineTo(54, 74); ctx.stroke();
      // 3 бронебойных стрелы с гранёными пиками-бодкинами
      [[-12, -10], [0, 0], [-14, 10]].forEach((off) => {
        ctx.save(); ctx.translate(46 + off[0], 46 + off[1]); ctx.rotate(0.65);
        rr(ctx, -2, -26, 4, 24, 1.5); ctx.fillStyle = M.wood(ctx, -2, -26, 2, -2); ctx.fill();
        poly(ctx, [[0, 20], [5.5, -2], [0, -5], [-5.5, -2]]);
        ctx.fillStyle = M.steel(ctx, -5, -4, 5, 20); ctx.fill(); outline(ctx, '#182028', 1.3);
        ctx.restore();
      });
      shOff(ctx);
      glint(ctx, 58, 62, 6.5, '#fff3a8');
    },

    stirrups: function (ctx) {
      // Полированное стальное рыцарское стремя на тиснёном кожаном путлище с золотой пряжкой
      shOn(ctx, 5, 3, 0.52);
      // кожаный ремень сверху
      rr(ctx, 44, 16, 12, 22, 2); ctx.fillStyle = M.leather(ctx, 44, 16, 56, 38); ctx.fill(); outline(ctx, '#241206', 1.4);
      rr(ctx, 42, 22, 16, 8, 2); ctx.fillStyle = M.gold(ctx, 42, 22, 58, 30); ctx.fill(); outline(ctx, '#422204', 1.2);
      // арка стремени
      ctx.beginPath();
      ctx.moveTo(26, 70);
      ctx.bezierCurveTo(22, 42, 36, 32, 50, 32);
      ctx.bezierCurveTo(64, 32, 78, 42, 74, 70);
      ctx.lineTo(66, 70);
      ctx.bezierCurveTo(68, 48, 59, 40, 50, 40);
      ctx.bezierCurveTo(41, 40, 32, 48, 34, 70);
      ctx.closePath();
      ctx.fillStyle = M.steel(ctx, 24, 32, 76, 72); ctx.fill(); outline(ctx, '#1a2028', 1.6);
      // ушко сверху
      rr(ctx, 43, 30, 14, 7, 2); ctx.fillStyle = M.gold(ctx, 43, 30, 57, 37); ctx.fill(); outline(ctx, '#422204', 1.2);
      // рифлёная подошва стремени
      ell(ctx, 50, 72, 25, 6.5, M.steel(ctx, 25, 66, 75, 78)); outline(ctx, '#1a2028', 1.5);
      ell(ctx, 50, 71, 18, 3.5, '#3b4450');
      shOff(ctx);
      glint(ctx, 36, 42, 5);
    },

    ballistics: function (ctx) {
      // Латунный квадрант артиллериста + золотая параболическая траектория полёта снаряда
      shOn(ctx, 5, 3, 0.5);
      // каменная башня-цель справа
      rr(ctx, 64, 52, 18, 28, 2); ctx.fillStyle = M.stone(ctx, 64, 52, 82, 80); ctx.fill(); outline(ctx, '#282420', 1.3);
      ctx.fillRect(63, 47, 5, 6); ctx.fillRect(71, 47, 5, 6); ctx.fillRect(78, 47, 5, 6);
      // светящаяся параболическая траектория
      ctx.strokeStyle = '#ffe588'; ctx.lineWidth = 2.6; ctx.setLineDash([4, 3.5]);
      ctx.beginPath(); ctx.moveTo(24, 68); ctx.quadraticCurveTo(46, 12, 72, 46); ctx.stroke();
      ctx.setLineDash([]);
      // летящий снаряд в вершине дуги
      ell(ctx, 52, 31, 6, 6, rad(ctx, 50, 29, 1, 6, [[0, '#fff'], [0.4, '#ffae24'], [1, '#6a2410']]));
      // латунный угломер-квадрант внизу слева
      ctx.beginPath(); ctx.moveTo(22, 74); ctx.lineTo(22, 44); ctx.arc(22, 74, 30, -PI / 2, 0); ctx.closePath();
      ctx.fillStyle = M.gold(ctx, 22, 44, 52, 74); ctx.fill(); outline(ctx, '#422204', 1.5);
      ctx.beginPath(); ctx.moveTo(27, 69); ctx.lineTo(27, 52); ctx.arc(27, 69, 17, -PI / 2, 0); ctx.closePath();
      ctx.fillStyle = '#3d200a'; ctx.fill();
      shOff(ctx);
      glint(ctx, 73, 46, 6, '#fff29c');
    },

    scutum: function (ctx) {
      // Знаменитый римский прямоугольный выпуклый скутум с золотыми молниями и умбоном
      shOn(ctx, 6, 4, 0.55);
      // изогнутая форма скутума (перспективный цилиндр)
      ctx.beginPath();
      ctx.moveTo(24, 22); ctx.quadraticCurveTo(50, 16, 76, 22);
      ctx.lineTo(74, 78); ctx.quadraticCurveTo(50, 84, 26, 78);
      ctx.closePath();
      ctx.fillStyle = lin(ctx, 24, 50, 76, 50, [[0, '#72100c'], [0.35, '#e84838'], [0.65, '#c4221a'], [1, '#5c0c08']]);
      ctx.fill();
      // широкая золотая окантовка по краю
      ctx.strokeStyle = M.gold(ctx, 24, 20, 76, 80); ctx.lineWidth = 4.2; ctx.stroke();
      outline(ctx, '#381604', 1.4);
      // золотые крылья и молнии по диагоналям
      ctx.strokeStyle = '#ffd864'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((d) => {
        ctx.beginPath();
        ctx.moveTo(50 + d[0] * 7, 50 + d[1] * 7);
        ctx.lineTo(50 + d[0] * 14, 50 + d[1] * 17);
        ctx.lineTo(50 + d[0] * 19, 50 + d[1] * 22);
        ctx.stroke();
      });
      // центральный выпуклый золотой умбон
      ctx.beginPath(); ctx.arc(50, 50, 10, 0, TAU);
      ctx.fillStyle = rad(ctx, 46, 46, 1, 10, [[0, '#fffbe0'], [0.4, '#f6cb52'], [1, '#844e08']]);
      ctx.fill(); outline(ctx, '#422204', 1.4);
      shOff(ctx);
      glint(ctx, 46, 45, 5);
    },

    pavise: function (ctx) {
      // Высокая средневековая павеза арбалетчика с центральным ребром и геральдикой
      shOn(ctx, 6, 4, 0.55);
      ctx.beginPath();
      ctx.moveTo(26, 20); ctx.quadraticCurveTo(50, 15, 74, 20);
      ctx.lineTo(70, 76); ctx.quadraticCurveTo(50, 84, 30, 76);
      ctx.closePath();
      ctx.fillStyle = lin(ctx, 26, 50, 74, 50, [[0, '#1e4e26'], [0.46, '#58c062'], [0.52, '#2c7e38'], [1, '#14381a']]);
      ctx.fill();
      ctx.strokeStyle = M.steel(ctx, 26, 18, 74, 82); ctx.lineWidth = 4; ctx.stroke();
      outline(ctx, '#142018', 1.4);
      // центральное выпуклое ребро павезы
      poly(ctx, [[45, 19], [50, 18], [50, 80], [45, 79]]); ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fill();
      poly(ctx, [[50, 18], [55, 19], [55, 79], [50, 80]]); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fill();
      // золотой шеврон-герб
      ctx.strokeStyle = '#ffd864'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(32, 46); ctx.lineTo(50, 34); ctx.lineTo(68, 46); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(33, 60); ctx.lineTo(50, 48); ctx.lineTo(67, 60); ctx.stroke();
      shOff(ctx);
      glint(ctx, 50, 34, 4.5);
    },

    platearmor: function (ctx) {
      // Сияющий готический латный доспех с рифлёной кирасой, наплечниками и золотой гравировкой
      shOn(ctx, 6, 4, 0.55);
      // наплечники-паульдроны
      ctx.beginPath(); ctx.ellipse(25, 39, 13, 10, -0.45, 0, TAU);
      ctx.fillStyle = M.steel(ctx, 12, 29, 38, 49); ctx.fill(); outline(ctx, '#1a2028', 1.5);
      ctx.beginPath(); ctx.ellipse(75, 39, 13, 10, 0.45, 0, TAU);
      ctx.fillStyle = M.steel(ctx, 62, 29, 88, 49); ctx.fill(); outline(ctx, '#1a2028', 1.5);
      // латная кираса с центральным ребром
      ctx.beginPath();
      ctx.moveTo(32, 23); ctx.quadraticCurveTo(50, 30, 68, 23);
      ctx.lineTo(74, 44); ctx.lineTo(66, 70); ctx.lineTo(50, 82); ctx.lineTo(34, 70); ctx.lineTo(26, 44);
      ctx.closePath();
      ctx.fillStyle = M.steel(ctx, 26, 23, 74, 82); ctx.fill(); outline(ctx, '#18202c', 1.7);
      // правая теневая грань кирасы для резкого 3D-ребра
      poly(ctx, [[50, 29], [68, 23], [74, 44], [66, 70], [50, 81]]);
      ctx.fillStyle = 'rgba(20,30,48,0.22)'; ctx.fill();
      // сегментные пластины юбки (тассеты)
      ctx.strokeStyle = 'rgba(30,40,56,0.65)'; ctx.lineWidth = 1.6;
      [58, 66].forEach((y) => { ctx.beginPath(); ctx.moveTo(33, y); ctx.quadraticCurveTo(50, y + 6, 67, y); ctx.stroke(); });
      // золотая гравировка и горжет
      ctx.strokeStyle = '#ffd864'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(32, 24); ctx.quadraticCurveTo(50, 32, 68, 24); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(50, 32); ctx.lineTo(50, 76); ctx.stroke();
      shOff(ctx);
      glint(ctx, 41, 38, 6); glint(ctx, 25, 35, 3.5);
    },

    heavyframe: function (ctx) {
      // Усиленная осадная ферма из мощных дубовых балок со стальными косынками и болтами
      shOn(ctx, 5, 3, 0.52);
      // диагональные раскосы
      ctx.strokeStyle = M.wood(ctx, 20, 20, 80, 80); ctx.lineWidth = 7.5; ctx.lineCap = 'square';
      ctx.beginPath(); ctx.moveTo(24, 74); ctx.lineTo(76, 26); ctx.moveTo(24, 26); ctx.lineTo(76, 74); ctx.stroke();
      // внешняя рама из бруса
      ctx.strokeStyle = M.wood(ctx, 18, 18, 82, 82); ctx.lineWidth = 9;
      ctx.strokeRect(23, 23, 54, 54);
      ctx.strokeStyle = '#281408'; ctx.lineWidth = 1.4;
      ctx.strokeRect(18.5, 18.5, 63, 63);
      ctx.strokeRect(27.5, 27.5, 45, 45);
      // кованые стальные угловые накладки с заклёпками
      [[23, 23], [77, 23], [23, 77], [77, 77]].forEach((c) => {
        rr(ctx, c[0] - 8, c[1] - 8, 16, 16, 3);
        ctx.fillStyle = M.steel(ctx, c[0] - 8, c[1] - 8, c[0] + 8, c[1] + 8); ctx.fill(); outline(ctx, '#182028', 1.4);
        ell(ctx, c[0], c[1], 2.5, 2.5, '#f6cb52');
      });
      // центральный стальной узел
      rr(ctx, 41, 41, 18, 18, 4); ctx.fillStyle = M.steel(ctx, 41, 41, 59, 59); ctx.fill(); outline(ctx, '#182028', 1.4);
      ell(ctx, 50, 50, 3.2, 3.2, '#f6cb52');
      shOff(ctx);
      glint(ctx, 50, 48, 4.5);
    },

    medical: function (ctx) {
      // Королевский полевой лазарет-шатёр с ярким алым крестом и золотым шпилем
      shOn(ctx, 5, 3, 0.5);
      // шатёр
      poly(ctx, [[18, 76], [24, 46], [50, 22], [76, 46], [82, 76]]);
      ctx.fillStyle = lin(ctx, 18, 22, 82, 76, [[0, '#ffffff'], [0.5, '#efe8d8'], [1, '#b8ae9c']]); ctx.fill();
      outline(ctx, '#382a1c', 1.5);
      // алая полоса по скату крыши
      poly(ctx, [[22, 46], [50, 22], [78, 46], [74, 50], [50, 30], [26, 50]]);
      ctx.fillStyle = M.crimson(ctx, 22, 22, 78, 50); ctx.fill();
      // входной полог
      poly(ctx, [[41, 76], [50, 56], [59, 76]]); ctx.fillStyle = '#3a2416'; ctx.fill();
      // объёмный медальон с медицинским крестом
      ctx.beginPath(); ctx.arc(50, 44, 13, 0, TAU);
      ctx.fillStyle = '#fffdf8'; ctx.fill();
      ctx.strokeStyle = M.gold(ctx, 37, 31, 63, 57); ctx.lineWidth = 2.6; ctx.stroke();
      ctx.fillStyle = M.crimson(ctx, 42, 36, 58, 52);
      rr(ctx, 46.5, 35.5, 7, 17, 1.5); ctx.fill();
      rr(ctx, 41.5, 40.5, 17, 7, 1.5); ctx.fill();
      // флаг на вершине
      ctx.strokeStyle = '#d49a28'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(50, 22); ctx.lineTo(50, 14); ctx.stroke();
      poly(ctx, [[50, 14], [62, 17.5], [50, 21]]); ctx.fillStyle = '#d82e24'; ctx.fill();
      shOff(ctx);
      glint(ctx, 50, 38, 4.5);
    },

    combinedarms: function (ctx) {
      // Триединый королевский герб: скрещённый двуручный меч и копьё с алым вымпелом за золотым щитом
      shOn(ctx, 6, 4, 0.58);
      // скрещённый двуручный меч (слева вверх -> вниз направо)
      ctx.save(); ctx.translate(50, 50); ctx.rotate(-0.76);
      poly(ctx, [[0, -42], [6.5, -28], [5.2, 26], [0, 26]]); ctx.fillStyle = '#f2f7ff'; ctx.fill();
      poly(ctx, [[0, -42], [-6.5, -28], [-5.2, 26], [0, 26]]); ctx.fillStyle = '#8b99ac'; ctx.fill();
      poly(ctx, [[0, -42], [6.5, -28], [5.2, 26], [-5.2, 26], [-6.5, -28]]); outline(ctx, '#161d26', 1.5);
      rr(ctx, -14, 23, 28, 5.5, 2.5); ctx.fillStyle = M.gold(ctx, -14, 23, 14, 29); ctx.fill(); outline(ctx, '#3e1e04', 1.3);
      rr(ctx, -3, 28.5, 6, 10, 2); ctx.fillStyle = M.leather(ctx, -3, 28, 3, 38); ctx.fill();
      ell(ctx, 0, 39.5, 4.5, 4.5, M.gold(ctx, -4, 35, 4, 44)); outline(ctx, '#3e1e04', 1.1);
      ctx.restore();
      // скрещённое кавалерийское копьё (справа вверх -> вниз налево)
      ctx.save(); ctx.translate(50, 50); ctx.rotate(0.76);
      rr(ctx, -2.8, -28, 5.6, 68, 2); ctx.fillStyle = M.wood(ctx, -3, 0, 3, 0); ctx.fill(); outline(ctx, '#281408', 1.2);
      poly(ctx, [[0, -43], [7.5, -24], [0, -27], [-7.5, -24]]);
      ctx.fillStyle = M.steel(ctx, -7, -43, 7, -24); ctx.fill(); outline(ctx, '#161d26', 1.5);
      ctx.restore();
      // центральный королевский геральдический щит
      ctx.beginPath();
      ctx.moveTo(50, 25); ctx.lineTo(71, 33); ctx.quadraticCurveTo(71, 62, 50, 77);
      ctx.quadraticCurveTo(29, 62, 29, 33); ctx.closePath();
      ctx.fillStyle = M.crimson(ctx, 29, 25, 71, 77); ctx.fill();
      ctx.strokeStyle = M.gold(ctx, 29, 25, 71, 77); ctx.lineWidth = 4; ctx.stroke();
      outline(ctx, '#381404', 1.3);
      // объёмная корона на щите
      poly(ctx, [[38, 58], [38, 43], [44, 49], [50, 39], [56, 49], [62, 43], [62, 58]]);
      ctx.fillStyle = M.gold(ctx, 38, 39, 62, 58); ctx.fill(); outline(ctx, '#422004', 1.4);
      shOff(ctx);
      glint(ctx, 50, 41, 6.5);
    },

    encampment: function (ctx) {
      // Ночной военный лагерь на сапфировом фоне: частокол, ало-белый шатёр и яркий походный костёр
      ell(ctx, 50, 77, 36, 7, 'rgba(8,14,26,0.52)');
      shOn(ctx, 5, 3, 0.54);
      // прочный заострённый деревянный частокол позади
      for (let i = 0; i < 7; i++) {
        const px = 19 + i * 10.3;
        poly(ctx, [[px - 3.8, 75], [px - 3.8, 45], [px, 36], [px + 3.8, 45], [px + 3.8, 75]]);
        ctx.fillStyle = M.wood(ctx, px - 4, 36, px + 4, 75); ctx.fill(); outline(ctx, '#1e0e06', 1.1);
      }
      // командирский шатёр
      poly(ctx, [[22, 75], [27, 45], [52, 23], [77, 45], [82, 75]]);
      ctx.fillStyle = lin(ctx, 22, 23, 82, 75, [[0, '#fffdf5'], [0.55, '#f2e0ba'], [1, '#b59460']]);
      ctx.fill(); outline(ctx, '#2c1608', 1.6);
      // контрастные алые полосы на крыше шатра
      poly(ctx, [[27, 45], [52, 23], [41, 45]]); ctx.fillStyle = M.crimson(ctx, 27, 23, 52, 45); ctx.fill();
      poly(ctx, [[63, 45], [52, 23], [77, 45]]); ctx.fillStyle = M.crimson(ctx, 52, 23, 77, 45); ctx.fill();
      // золотая кайма козырька шатра
      ctx.strokeStyle = '#f6cb52'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(27, 45); ctx.lineTo(77, 45); ctx.stroke();
      // полог входа с тёплым отблеском изнутри
      poly(ctx, [[43, 75], [52, 51], [61, 75]]);
      ctx.fillStyle = lin(ctx, 52, 51, 52, 75, [[0, '#1e1008'], [0.7, '#4d260c'], [1, '#8c4414']]); ctx.fill();
      // развевающийся вымпел на вершине
      ctx.strokeStyle = '#f6cb52'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(52, 23); ctx.lineTo(52, 13); ctx.stroke();
      poly(ctx, [[52, 13], [70, 17.5], [52, 22]]); ctx.fillStyle = '#e83428'; ctx.fill(); outline(ctx, '#4a0c08', 1);
      // тёплое зарево и костёр перед шатром
      ell(ctx, 30, 68, 16, 12, rad(ctx, 30, 68, 1, 16, [[0, 'rgba(255,220,100,0.65)'], [1, 'rgba(255,120,20,0)']]));
      // поленья костра
      ctx.strokeStyle = '#4a2610'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(22, 76); ctx.lineTo(38, 72); ctx.moveTo(22, 72); ctx.lineTo(38, 76); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(23, 74); ctx.quadraticCurveTo(21, 60, 30, 54); ctx.quadraticCurveTo(39, 60, 37, 74); ctx.closePath();
      ctx.fillStyle = lin(ctx, 30, 54, 30, 74, [[0, '#fff9c0'], [0.45, '#ff981e'], [1, '#cc2610']]); ctx.fill();
      shOff(ctx);
      glint(ctx, 30, 58, 5, '#fff6b0');
    }
  };

  /* -------------------- 16 ОТРЯДОВ-ТЕХНОЛОГИЙ (Тиры II–V) -------------------- */
  // Используем живую прорисовку воинов и осадных машин из Warriors (если загружен),
  // с изящным фолбэком для headless/тестов, плюс объёмный римский шильдик тира II–V.
  const UNIT_TECH_SPEC = {
    swordsman:        { unit: 'swordsman',        type: 'infantry', tier: 2, roman: 'II' },
    bowman:           { unit: 'bowman',           type: 'archer',   tier: 2, roman: 'II' },
    lightcavalry:     { unit: 'lightcavalry',     type: 'cavalry',  tier: 2, roman: 'II' },
    arcuballista:     { unit: 'arcuballista',     type: 'siege',    tier: 2, roman: 'II' },
    spearman:         { unit: 'spearman',         type: 'infantry', tier: 3, roman: 'III' },
    compositebowman:  { unit: 'compositebowman',  type: 'archer',   tier: 3, roman: 'III' },
    heavycavalry:     { unit: 'heavycavalry',     type: 'cavalry',  tier: 3, roman: 'III' },
    mangonel:         { unit: 'mangonel',         type: 'siege',    tier: 3, roman: 'III' },
    longswordsman:    { unit: 'longswordsman',    type: 'infantry', tier: 4, roman: 'IV' },
    crossbowman:      { unit: 'crossbowman',      type: 'archer',   tier: 4, roman: 'IV' },
    knight:           { unit: 'knight',           type: 'cavalry',  tier: 4, roman: 'IV' },
    ballista:         { unit: 'ballista',         type: 'siege',    tier: 4, roman: 'IV' },
    royalguard:       { unit: 'royalguard',       type: 'infantry', tier: 5, roman: 'V' },
    royalcrossbowman: { unit: 'royalcrossbowman', type: 'archer',   tier: 5, roman: 'V' },
    royalknight:      { unit: 'royalknight',      type: 'cavalry',  tier: 5, roman: 'V' },
    trebuchet:        { unit: 'trebuchet',        type: 'siege',    tier: 5, roman: 'V' }
  };

  function drawUnitTechFallback(ctx, spec) {
    shOn(ctx, 5, 3, 0.5);
    if (spec.type === 'infantry') {
      // Рыцарский шлем и скрещённый клинок
      ctx.beginPath();
      ctx.moveTo(32, 72); ctx.lineTo(32, 42); ctx.bezierCurveTo(32, 18, 68, 18, 68, 42);
      ctx.lineTo(68, 72); ctx.lineTo(57, 72); ctx.lineTo(57, 52); ctx.lineTo(43, 52); ctx.lineTo(43, 72); ctx.closePath();
      ctx.fillStyle = spec.tier >= 5 ? M.gold(ctx, 32, 20, 68, 72) : M.steel(ctx, 32, 20, 68, 72);
      ctx.fill(); outline(ctx, '#1a2028', 1.6);
      ctx.fillStyle = '#18100c'; ctx.fillRect(38, 44, 24, 5);
    } else if (spec.type === 'archer') {
      // Боевой лук с тетивой и стрелой
      ctx.strokeStyle = M.wood(ctx, 24, 20, 60, 80); ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(38, 20); ctx.bezierCurveTo(72, 34, 72, 66, 38, 80); ctx.stroke();
      ctx.strokeStyle = '#efe0c0'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(38, 20); ctx.lineTo(28, 50); ctx.lineTo(38, 80); ctx.stroke();
      ctx.strokeStyle = '#e8ecf2'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(28, 50); ctx.lineTo(76, 50); ctx.stroke();
    } else if (spec.type === 'cavalry') {
      RENDERERS.horsemanship(ctx);
    } else {
      drawSpokedWheel(ctx, 50, 64, 15, 1);
      ctx.strokeStyle = M.wood(ctx, 24, 20, 76, 70); ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(30, 62); ctx.lineTo(70, 26); ctx.stroke();
    }
    shOff(ctx);
  }

  Object.keys(UNIT_TECH_SPEC).forEach(function (techId) {
    const spec = UNIT_TECH_SPEC[techId];
    RENDERERS[techId] = function (ctx) {
      const D = root.GameData;
      const W = root.Warriors;
      const u = D && D.UNITS ? D.UNITS[spec.unit] : null;
      const civCol = (root.G && root.G.st && D && D.CIVS && D.CIVS[root.G.st.civ])
        ? D.CIVS[root.G.st.civ].color
        : (spec.tier >= 5 ? '#c62820' : spec.tier === 4 ? '#6e32a8' : '#b8322a');
      if (W && u) {
        ctx.save();
        plaquePath(ctx, 11.5, 11.5, 77, 77, 8.8);
        ctx.clip();
        // контрастная тёмная нижняя земля-подиум, чтобы силуэт бойца/осадки читался с объёмом
        ctx.fillStyle = lin(ctx, 50, 62, 50, 90, [[0, 'rgba(12,8,4,0)'], [0.55, 'rgba(14,9,5,0.44)'], [1, 'rgba(10,6,3,0.72)']]);
        ctx.fillRect(10, 60, 80, 30);
        // мягкий световой ореол за фигурой
        ell(ctx, 48, 44, 28, 28, rad(ctx, 48, 44, 2, 28, [[0, 'rgba(255,248,215,0.28)'], [1, 'rgba(255,248,215,0)']]));
        ell(ctx, 48, 82, 30, 7.5, 'rgba(8,4,2,0.48)');
        const o = W.cfg(u, civCol);
        shOn(ctx, 4, 2.5, 0.52);
        if (u.type === 'cavalry') {
          const hs = 0.65;
          W.horse(ctx, o, 46, 95, hs, 0);
          W.soldier(ctx, o, 45, 95 - 58 * hs + 48 * hs * 0.94, hs * 0.94, 0, 'ride');
        } else if (u.type === 'siege') {
          const sc = u.id === 'trebuchet' ? 0.80 : 0.96;
          const sy = u.id === 'trebuchet' ? 84 : 78;
          W.siege(ctx, u, 49, sy, sc, 0.6);
        } else {
          W.soldier(ctx, o, 47, 108, 0.94, 0.35, 'stand');
        }
        shOff(ctx);
        ctx.restore();
      } else {
        drawUnitTechFallback(ctx, spec);
      }
      if (spec.tier >= 4) glint(ctx, 22, 22, 5.5);
    };
  });

  /* ============================== Главная функция рендера и кэш ============================== */
  const cache = new Map();

  function drawTechIcon(ctx, id, tech) {
    const meta = getTechMeta(id, tech);
    drawTechPlaque(ctx, meta);
    ctx.save();
    plaquePath(ctx, 11.5, 11.5, 77, 77, 8.8);
    ctx.clip();
    const fn = RENDERERS[id];
    if (fn) {
      fn(ctx, meta, tech);
    } else {
      // защитный фолбэк (не должен срабатывать для штатных 71 технологий)
      ell(ctx, 50, 50, 20, 20, M.gold(ctx, 30, 30, 70, 70));
    }
    ctx.restore();
    // Повторная прорисовка шильдика тира для отрядов (поверх клипа, если нужно)
    const us = UNIT_TECH_SPEC[id];
    if (us) drawRomanBadge(ctx, us.roman, us.tier >= 4);
  }

  function techIcon(id) {
    const D = root.GameData;
    const t = D && D.TECHS ? D.TECHS[id] : null;
    const civKey = (UNIT_TECH_SPEC[id] && root.G && root.G.st) ? ('|' + root.G.st.civ) : '';
    const key = 'tech3d|' + id + civKey;
    if (cache.has(key)) return cache.get(key);
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    const ctx = c.getContext('2d');
    ctx.scale(1.6, 1.6);
    try {
      drawTechIcon(ctx, id, t);
    } catch (e) {
      console.error('[TechIcons] render error for ' + id, e);
    }
    const url = c.toDataURL();
    cache.set(key, url);
    return url;
  }

  const api = {
    techIcon: techIcon,
    drawTechIcon: drawTechIcon,
    drawTechPlaque: drawTechPlaque,
    getTechMeta: getTechMeta,
    getTechTier: getTechTier,
    RENDERERS: RENDERERS,
    TECH_DISH: TECH_DISH,
    DISH_PALETTES: DISH_PALETTES,
    FRAME_TIERS: FRAME_TIERS,
    UNIT_TECH_SPEC: UNIT_TECH_SPEC
  };

  if (root && typeof root === 'object') {
    root.TechIcons = api;
    if (root.Art) root.Art.techIcon = techIcon;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
