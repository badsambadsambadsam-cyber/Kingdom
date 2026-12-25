/*
 * Королевства — детализированная и анимированная «Ратуша» (Дворец правителя).
 * Главная архитектурная доминанта города: ступенчатый каменный стилобат с парадной
 * лестницей, величественный дворцовый зал с арочными витражными окнами и гербовым
 * порталом, четыре угловые башни с островерхими шатрами и шпилями, высокая центральная
 * часовая башня с живыми идущими часами и качающимся бронзовым колоколом,
 * развевающиеся королевские знамёна, пылающие дворцовые жаровни, стражники и белые голуби.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CityHallArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#23160d';

  function getCityHallLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));
    const plinthH = 7.5 + t * 1.2;
    const hallH = 32.0 + t * 4.5;
    const roofH = 22.0 + t * 3.0;
    const towerBaseZ = plinthH + hallH - 2.0;
    const towerH = 38.0 + t * 6.0;
    const spireH = 24.0 + t * 4.0;
    const cornerH = 38.0 + t * 6.0;
    const cornerRoofH = 21.0 + t * 3.5;

    // Ступенчатый каменный стилобат
    const plinth = {
      x0: -1.36, x1: 1.36,
      y0: -1.24, y1: 1.24,
      h: plinthH
    };

    // Главный дворцовый корпус
    const hall = {
      x0: -0.96, x1: 0.96,
      y0: -0.82, y1: 0.68,
      baseZ: plinthH,
      h: hallH,
      eaveZ: plinthH + hallH,
      roofH: roofH,
      ridgeZ: plinthH + hallH + roofH
    };

    // Центральная часовая башня-ратуша
    const clockTower = {
      cx: 0.0, cy: -0.10,
      hw: 0.36, hd: 0.36,
      baseZ: towerBaseZ,
      h: towerH,
      eaveZ: towerBaseZ + towerH,
      spireH: spireH,
      peakZ: towerBaseZ + towerH + spireH,
      flagTopZ: towerBaseZ + towerH + spireH + 17.0 + t * 2.5
    };

    // Угловые башни (на T0 — 2 передние малые башни и крыло, на T1/T2 — 4 величественные башни)
    const turrets = [
      { x: -1.04, y: -0.88, r: 0.25, h: cornerH, roofH: cornerRoofH, show: t >= 1 },
      { x: 1.04, y: -0.88, r: 0.25, h: cornerH, roofH: cornerRoofH, show: t >= 1 },
      { x: -1.04, y: 0.78, r: 0.26, h: cornerH, roofH: cornerRoofH, show: true },
      { x: 1.04, y: 0.78, r: 0.26, h: cornerH + 1.5, roofH: cornerRoofH + 1.0, show: true }
    ];

    // Дворцовые жаровни у парадной лестницы
    const braziers = [
      { x: -0.58, y: 1.28, z: 9.5 },
      { x: 0.58, y: 1.28, z: 9.5 }
    ];

    // Посты дворцовой стражи
    const guards = [
      { x: -0.36, y: 1.32, dir: 1 },
      { x: 0.36, y: 1.32, dir: -1 }
    ];

    const palettes = [
      {
        plinth: '#9f988a', plinthLit: '#b9b2a4', plinthDark: '#7a7367',
        wall: '#e3d6bc', wallLit: '#f2e8d2', wallDark: '#bca98d',
        roof: '#9e5332', roofLit: '#ba663f', roofDark: '#72391f',
        trim: '#694624', gold: '#dfb242', accent: '#b8352a'
      },
      {
        plinth: '#aea89b', plinthLit: '#c9c3b6', plinthDark: '#827c71',
        wall: '#dcd5c6', wallLit: '#eee8da', wallDark: '#b3ab9c',
        roof: '#b3322c', roofLit: '#d2453d', roofDark: '#7c1e1a',
        trim: '#7d694c', gold: '#ebc04c', accent: '#c83228'
      },
      {
        plinth: '#c7c1b4', plinthLit: '#e0dad0', plinthDark: '#969083',
        wall: '#efeae0', wallLit: '#fbf7ef', wallDark: '#c9c2b4',
        roof: '#b82a2e', roofLit: '#d93f42', roofDark: '#7c181d',
        trim: '#e4b848', gold: '#ffd966', accent: '#d62d2a'
      }
    ];

    return {
      tier: t,
      pal: palettes[t],
      plinth: plinth,
      hall: hall,
      clockTower: clockTower,
      turrets: turrets,
      braziers: braziers,
      guards: guards
    };
  }

  // 1. Живые часы на башне и мерно раскачивающийся колокол
  function computeClockAndBell(t) {
    const minuteAngle = (t * 0.48) % TAU;
    const hourAngle = (t * 0.08 + 1.1) % TAU;
    const bellSwing = Math.sin(t * 2.15) * 0.24;
    return {
      minuteAngle: minuteAngle,
      hourAngle: hourAngle,
      bellSwing: bellSwing
    };
  }

  // 2. Развевающиеся королевские знамёна и вымпелы
  function computeRoyalBanners(t) {
    return {
      mainWave1: Math.sin(t * 4.2) * 2.8,
      mainWave2: Math.sin(t * 5.4 + 1.1) * 2.2,
      wallRipple: Math.sin(t * 3.1) * 1.4,
      turretWave: Math.sin(t * 4.8 + 0.7) * 2.0
    };
  }

  // 3. Жаровни у входа, стражники и белые голуби над шпилем
  function computePalaceLife(t) {
    const flames = [0, 1].map((i) => ({
      h: 7.5 + Math.sin(t * 10.5 + i * 2.3) * 2.1 + Math.sin(t * 16.0 + i) * 0.9,
      sway: Math.sin(t * 7.8 + i * 1.8) * 1.3,
      glow: 0.76 + Math.sin(t * 9.2 + i * 2.1) * 0.16
    }));
    const doves = [0, 1, 2].map((i) => {
      const a = t * (0.58 + i * 0.09) + i * 2.1;
      return {
        ox: Math.cos(a) * (0.85 + i * 0.18),
        oy: Math.sin(a) * (0.62 + i * 0.12),
        oz: Math.sin(a * 2.0 + i) * 6.0,
        flap: Math.sin(t * 13.5 + i * 2.4)
      };
    });
    return {
      flames: flames,
      doves: doves,
      guardBreath: Math.sin(t * 2.2) * 0.55,
      halberdTilt: Math.sin(t * 1.3 + 0.5) * 0.08
    };
  }

  function poly(ctx, P, pts, fill, stroke, lw) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const q = P(pts[i][0], pts[i][1], pts[i][2]);
      if (i) ctx.lineTo(q[0], q[1]);
      else ctx.moveTo(q[0], q[1]);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.lineJoin = 'round'; ctx.stroke(); }
  }

  function seg(ctx, P, a, b, col, lw) {
    const p1 = P(a[0], a[1], a[2]), p2 = P(b[0], b[1], b[2]);
    ctx.strokeStyle = col;
    ctx.lineWidth = lw || 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.stroke();
  }

  function drawArchedWindow(ctx, P, axis, fixed, pos, z, hw, hh, lit) {
    const pts = [];
    const steps = 6;
    if (axis === 'y') {
      pts.push([pos - hw, fixed, z], [pos + hw, fixed, z]);
      for (let i = 0; i <= steps; i++) {
        const a = Math.PI * i / steps;
        pts.push([pos + Math.cos(a) * hw, fixed, z + hh * 0.65 + Math.sin(a) * hh * 0.35]);
      }
    } else {
      pts.push([fixed, pos - hw, z], [fixed, pos + hw, z]);
      for (let i = 0; i <= steps; i++) {
        const a = Math.PI * i / steps;
        pts.push([fixed, pos + Math.cos(a) * hw, z + hh * 0.65 + Math.sin(a) * hh * 0.35]);
      }
    }
    poly(ctx, P, pts, lit ? '#ffe294' : '#332820', INK, 0.75);
  }

  function drawTurret(ctx, P, tu, pal, roofCol, roofLit, roofDark, tier) {
    const sides = 8;
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * TAU + Math.PI / 8;
      pts.push([tu.x + Math.cos(a) * tu.r, tu.y + Math.sin(a) * tu.r]);
    }
    // Башня цилиндр/восьмигранник (видимые передние грани)
    for (let i = 0; i < sides; i++) {
      const a = pts[i], b = pts[(i + 1) % sides];
      const mx = (a[0] + b[0]) * 0.5 - tu.x, my = (a[1] + b[1]) * 0.5 - tu.y;
      if (mx + my < -0.02) continue;
      const shadeCol = mx > my ? pal.wallDark : pal.wallLit;
      poly(ctx, P, [[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], tu.h], [a[0], a[1], tu.h]], shadeCol, INK, 0.85);
      // Каменные пояса кладки
      for (let z = 10; z < tu.h - 4; z += 11) {
        seg(ctx, P, [a[0], a[1], z], [b[0], b[1], z], 'rgba(42,32,22,0.28)', 0.6);
      }
    }
    // Карниз-пояс башни
    for (let i = 0; i < sides; i++) {
      const a = pts[i], b = pts[(i + 1) % sides];
      const mx = (a[0] + b[0]) * 0.5 - tu.x, my = (a[1] + b[1]) * 0.5 - tu.y;
      if (mx + my < -0.02) continue;
      seg(ctx, P, [a[0], a[1], tu.h], [b[0], b[1], tu.h], tier >= 2 ? pal.gold : pal.plinthDark, 1.5);
    }
    // Окно-бойница башни
    const wp = P(tu.x + tu.r * 0.45, tu.y + tu.r * 0.78, tu.h * 0.62);
    ctx.fillStyle = '#ffe18c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.7;
    ctx.fillRect(wp[0] - 1.8, wp[1] - 4.0, 3.6, 7.0);
    ctx.strokeRect(wp[0] - 1.8, wp[1] - 4.0, 3.6, 7.0);

    // Коническая крыша-шатёр
    const rRoof = tu.r * 1.24;
    const rpts = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * TAU + Math.PI / 8;
      rpts.push([tu.x + Math.cos(a) * rRoof, tu.y + Math.sin(a) * rRoof]);
    }
    for (let i = 0; i < sides; i++) {
      const a = rpts[i], b = rpts[(i + 1) % sides];
      const mx = (a[0] + b[0]) * 0.5 - tu.x, my = (a[1] + b[1]) * 0.5 - tu.y;
      if (mx + my < -0.05) continue;
      const rc = mx > my ? roofDark : roofLit;
      poly(ctx, P, [[a[0], a[1], tu.h - 1.2], [b[0], b[1], tu.h - 1.2], [tu.x, tu.y, tu.h + tu.roofH]], rc, INK, 0.85);
    }
    // Шпиль с золотым шаром
    const tipZ = tu.h + tu.roofH + 8.5;
    seg(ctx, P, [tu.x, tu.y, tu.h + tu.roofH], [tu.x, tu.y, tipZ], pal.gold, 1.4);
    const tp = P(tu.x, tu.y, tipZ);
    ctx.fillStyle = '#fff0a4';
    ctx.beginPath();
    ctx.arc(tp[0], tp[1], 1.8, 0, TAU);
    ctx.fill();
  }

  function build(tier, mats, helpers) {
    const L = getCityHallLayout(tier);
    const P = helpers.P;
    const custom = helpers.custom;
    const pal = L.pal;
    const civCol = (mats && mats.accent) || pal.accent;
    const roofCol = L.tier === 0 ? pal.roof : civCol;
    const roofLit = L.tier === 0 ? pal.roofLit : pal.roofLit;
    const roofDark = L.tier === 0 ? pal.roofDark : pal.roofDark;
    const prims = [];

    // 1. Монументальный каменный стилобат, парадная лестница и балюстрада
    prims.push({
      d: -98, z: -2,
      draw: function (ctx) {
        const pl = L.plinth;
        // Верхняя мощёная терраса стилобата
        poly(ctx, P, [[pl.x0, pl.y0, pl.h], [pl.x1, pl.y0, pl.h], [pl.x1, pl.y1, pl.h], [pl.x0, pl.y1, pl.h]], pal.plinthLit, INK, 1.1);
        // Стенки стилобата (+y и +x)
        poly(ctx, P, [[pl.x0, pl.y1, 0], [pl.x1, pl.y1, 0], [pl.x1, pl.y1, pl.h], [pl.x0, pl.y1, pl.h]], pal.plinth, INK, 1.1);
        poly(ctx, P, [[pl.x1, pl.y0, 0], [pl.x1, pl.y1, 0], [pl.x1, pl.y1, pl.h], [pl.x1, pl.y0, pl.h]], pal.plinthDark, INK, 1.1);
        // Узорная плитка террасы
        for (let x = pl.x0 + 0.34; x < pl.x1 - 0.1; x += 0.34) {
          seg(ctx, P, [x, pl.y0 + 0.05, pl.h + 0.1], [x, pl.y1 - 0.05, pl.h + 0.1], 'rgba(70,62,48,0.22)', 0.65);
        }
        // Широкая парадная лестница на передней грани (+y)
        for (let s = 0; s < 4; s++) {
          const sy0 = pl.y1 + s * 0.09, sy1 = sy0 + 0.095;
          const sz = pl.h * (1 - (s + 1) / 4.2);
          poly(ctx, P, [[-0.46, sy0, sz], [0.46, sy0, sz], [0.46, sy1, sz], [-0.46, sy1, sz]], pal.plinthLit, INK, 0.75);
          poly(ctx, P, [[-0.46, sy1, Math.max(0, sz - 2.0)], [0.46, sy1, Math.max(0, sz - 2.0)], [0.46, sy1, sz], [-0.46, sy1, sz]], pal.plinthDark, INK, 0.75);
        }
        // Красная ковровая дорожка на ступенях (T1/T2)
        if (L.tier >= 1) {
          poly(ctx, P, [[-0.22, pl.y1 - 0.12, pl.h + 0.2], [0.22, pl.y1 - 0.12, pl.h + 0.2], [0.22, pl.y1 + 0.36, 0.8], [-0.22, pl.y1 + 0.36, 0.8]], civCol, pal.gold, 0.9);
        }
        // Тумбы для жаровен по бокам лестницы
        L.braziers.forEach((br) => {
          poly(ctx, P, [[br.x - 0.12, br.y - 0.10, 0], [br.x + 0.12, br.y - 0.10, 0], [br.x + 0.12, br.y + 0.10, 0], [br.x - 0.12, br.y + 0.10, 0]], pal.plinthDark, INK, 0.8);
          poly(ctx, P, [[br.x - 0.11, br.y + 0.10, 0], [br.x + 0.11, br.y + 0.10, 0], [br.x + 0.11, br.y + 0.10, 8.2], [br.x - 0.11, br.y + 0.10, 8.2]], pal.plinth, INK, 0.8);
          poly(ctx, P, [[br.x + 0.11, br.y - 0.10, 0], [br.x + 0.11, br.y + 0.10, 0], [br.x + 0.11, br.y + 0.10, 8.2], [br.x + 0.11, br.y - 0.10, 8.2]], pal.plinthDark, INK, 0.8);
          const bp = P(br.x, br.y, 9.0);
          ctx.fillStyle = '#493c31';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.ellipse(bp[0], bp[1], 4.4, 2.4, 0, 0, TAU);
          ctx.fill();
          ctx.stroke();
        });
      }
    });

    // 2. Задние угловые башни (рисуются до главного корпуса)
    L.turrets.slice(0, 2).forEach((tu) => {
      if (!tu.show) return;
      prims.push(custom(tu.x, tu.y, 0, function (ctx) {
        drawTurret(ctx, P, tu, pal, roofCol, roofLit, roofDark, L.tier);
      }));
    });

    // 3. Главный дворцовый корпус + парадный портик + крыша + центральная часовая башня
    prims.push(custom(0, -0.08, 0, function (ctx) {
      const h = L.hall;
      const ct = L.clockTower;

      // Стены главного дворцового зала
      poly(ctx, P, [[h.x0, h.y1, h.baseZ], [h.x1, h.y1, h.baseZ], [h.x1, h.y1, h.eaveZ], [h.x0, h.y1, h.eaveZ]], pal.wallLit, INK, 1.2);
      poly(ctx, P, [[h.x1, h.y0, h.baseZ], [h.x1, h.y1, h.baseZ], [h.x1, h.y1, h.eaveZ], [h.x1, h.y0, h.eaveZ]], pal.wallDark, INK, 1.2);

      // Горизонтальный межэтажный карниз и каменная кладка
      const midZ = h.baseZ + h.h * 0.50;
      seg(ctx, P, [h.x0, h.y1, midZ], [h.x1, h.y1, midZ], L.tier >= 2 ? pal.gold : pal.plinthDark, 1.8);
      seg(ctx, P, [h.x1, h.y0, midZ], [h.x1, h.y1, midZ], L.tier >= 2 ? pal.gold : pal.plinthDark, 1.8);
      for (let z = h.baseZ + 6; z < h.eaveZ - 2; z += 7.5) {
        seg(ctx, P, [h.x0, h.y1, z], [h.x1, h.y1, z], 'rgba(55,44,30,0.22)', 0.6);
        seg(ctx, P, [h.x1, h.y0, z], [h.x1, h.y1, z], 'rgba(40,30,20,0.26)', 0.6);
      }

      // Пилястры и арочные светящиеся окна (2 яруса на переднем и правом фасадах)
      [-0.72, -0.44, 0.44, 0.72].forEach((wx) => {
        drawArchedWindow(ctx, P, 'y', h.y1 + 0.01, wx, h.baseZ + 4.5, 0.08, 9.5, true);
        drawArchedWindow(ctx, P, 'y', h.y1 + 0.01, wx, midZ + 3.5, 0.08, 10.5, true);
      });
      [-0.50, -0.10, 0.30].forEach((wy) => {
        drawArchedWindow(ctx, P, 'x', h.x1 + 0.01, wy, h.baseZ + 4.5, 0.08, 9.5, true);
        drawArchedWindow(ctx, P, 'x', h.x1 + 0.01, wy, midZ + 3.5, 0.08, 10.5, true);
      });

      // Парадный арочный портал-вход с колоннами и фронтоном
      const px0 = -0.34, px1 = 0.34, py = h.y1 + 0.12;
      poly(ctx, P, [[px0, py, h.baseZ], [px1, py, h.baseZ], [px1, py, midZ + 4.0], [px0, py, midZ + 4.0]], pal.plinthLit, INK, 1.0);
      // Бронзовые двустворчатые ворота дворца
      drawArchedWindow(ctx, P, 'y', py + 0.015, 0.0, h.baseZ, 0.19, 17.5, false);
      seg(ctx, P, [0.0, py + 0.02, h.baseZ], [0.0, py + 0.02, h.baseZ + 17.0], pal.gold, 1.1);
      // Треугольный портик-фронтон над входом
      poly(ctx, P, [[px0 - 0.06, py + 0.02, midZ + 4.0], [px1 + 0.06, py + 0.02, midZ + 4.0], [0, py + 0.02, midZ + 12.5]], roofLit, pal.gold, 1.1);
      // Золотой герб на фронтоне
      const ec = P(0, py + 0.04, midZ + 7.4);
      ctx.fillStyle = pal.gold;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(ec[0], ec[1], 3.4, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Высокая вальмовая дворцовая крыша
      const rx0 = h.x0 - 0.10, rx1 = h.x1 + 0.10, ry0 = h.y0 - 0.10, ry1 = h.y1 + 0.10;
      const rcx0 = -0.34, rcx1 = 0.34, rcy = (h.y0 + h.y1) * 0.5;
      poly(ctx, P, [[rx0, ry0, h.eaveZ - 1], [rx1, ry0, h.eaveZ - 1], [rcx1, rcy, h.ridgeZ], [rcx0, rcy, h.ridgeZ]], roofDark, INK, 1.0);
      poly(ctx, P, [[rx0, ry1, h.eaveZ - 1], [rx1, ry1, h.eaveZ - 1], [rcx1, rcy, h.ridgeZ], [rcx0, rcy, h.ridgeZ]], roofLit, INK, 1.2);
      poly(ctx, P, [[rx1, ry0, h.eaveZ - 1], [rx1, ry1, h.eaveZ - 1], [rcx1, rcy, h.ridgeZ]], roofDark, INK, 1.2);
      // Ряды черепицы на скатах
      for (let i = 1; i <= 4; i++) {
        const k = i / 5;
        const yk = ry1 + (rcy - ry1) * k;
        const zk = (h.eaveZ - 1) + (h.ridgeZ - (h.eaveZ - 1)) * k;
        seg(ctx, P, [rx0 + (rcx0 - rx0) * k, yk, zk], [rx1 + (rcx1 - rx1) * k, yk, zk], 'rgba(35,16,12,0.28)', 0.75);
      }
      seg(ctx, P, [rcx0, rcy, h.ridgeZ], [rcx1, rcy, h.ridgeZ], pal.gold, 2.2);

      // Центральная высокая часовая башня
      const bx0 = ct.cx - ct.hw, bx1 = ct.cx + ct.hw, by0 = ct.cy - ct.hd, by1 = ct.cy + ct.hd;
      poly(ctx, P, [[bx0, by1, ct.baseZ], [bx1, by1, ct.baseZ], [bx1, by1, ct.eaveZ], [bx0, by1, ct.eaveZ]], pal.wallLit, INK, 1.2);
      poly(ctx, P, [[bx1, by0, ct.baseZ], [bx1, by1, ct.baseZ], [bx1, by1, ct.eaveZ], [bx1, by0, ct.eaveZ]], pal.wallDark, INK, 1.2);
      // Арка звонницы в верхней части башни
      const bellZ = ct.eaveZ - 14.5;
      drawArchedWindow(ctx, P, 'y', by1 + 0.015, ct.cx, bellZ, 0.16, 11.5, false);
      drawArchedWindow(ctx, P, 'x', bx1 + 0.015, ct.cy, bellZ, 0.14, 11.5, false);
      // Карниз часовой башни
      seg(ctx, P, [bx0 - 0.03, by1 + 0.03, ct.eaveZ], [bx1 + 0.03, by1 + 0.03, ct.eaveZ], pal.gold, 2.0);
      seg(ctx, P, [bx1 + 0.03, by0 - 0.03, ct.eaveZ], [bx1 + 0.03, by1 + 0.03, ct.eaveZ], pal.gold, 2.0);

      // Высокий пирамидальный шпиль часовой башни
      const sx0 = bx0 - 0.08, sx1 = bx1 + 0.08, sy0 = by0 - 0.08, sy1 = by1 + 0.08;
      poly(ctx, P, [[sx0, sy1, ct.eaveZ - 1], [sx1, sy1, ct.eaveZ - 1], [ct.cx, ct.cy, ct.peakZ]], roofLit, INK, 1.15);
      poly(ctx, P, [[sx1, sy0, ct.eaveZ - 1], [sx1, sy1, ct.eaveZ - 1], [ct.cx, ct.cy, ct.peakZ]], roofDark, INK, 1.15);
      seg(ctx, P, [sx1, sy1, ct.eaveZ - 1], [ct.cx, ct.cy, ct.peakZ], pal.gold, 1.3);
      // Королевский флагшток на шпиле
      seg(ctx, P, [ct.cx, ct.cy, ct.peakZ], [ct.cx, ct.cy, ct.flagTopZ], pal.gold, 1.8);
      const top = P(ct.cx, ct.cy, ct.flagTopZ);
      ctx.fillStyle = '#fff3aa';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(top[0], top[1], 2.5, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }));

    // 4. Передние угловые башни (рисуются поверх крыльев главного корпуса)
    L.turrets.slice(2, 4).forEach((tu) => {
      prims.push(custom(tu.x, tu.y, 0, function (ctx) {
        drawTurret(ctx, P, tu, pal, roofCol, roofLit, roofDark, L.tier);
      }));
    });

    return {
      prims: prims,
      cityhalls: [{ tier: L.tier, civ: civCol, layout: L }],
      flags: [],
      smoke: [],
      actors: []
    };
  }

  function drawAnim(ctx, ch, bx, by, sc, t, P) {
    const L = ch.layout;
    const pal = L.pal;
    const civCol = ch.civ || pal.accent;
    const clk = computeClockAndBell(t);
    const bnr = computeRoyalBanners(t);
    const life = computePalaceLife(t);
    const pt = (lx, ly, lz) => P(bx + lx * sc, by + ly * sc, lz * sc);
    const ct = L.clockTower;

    // 1. Живые идущие часы на башне
    {
      const cf = pt(ct.cx, ct.cy + ct.hd + 0.025, ct.baseZ + ct.h * 0.44);
      const cr = 7.4 * sc;
      ctx.fillStyle = '#fbf3db';
      ctx.strokeStyle = pal.gold;
      ctx.lineWidth = Math.max(1.0, 1.6 * sc);
      ctx.beginPath();
      ctx.ellipse(cf[0], cf[1], cr * 0.92, cr, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      // Деления циферблата
      ctx.fillStyle = '#3a2414';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        ctx.fillRect(cf[0] + Math.cos(a) * cr * 0.72 - 0.6 * sc, cf[1] + Math.sin(a) * cr * 0.78 - 0.6 * sc, 1.2 * sc, 1.2 * sc);
      }
      // Часовая и минутная стрелки
      ctx.strokeStyle = '#24150a';
      ctx.lineWidth = Math.max(0.9, 1.4 * sc);
      ctx.beginPath();
      ctx.moveTo(cf[0], cf[1]);
      ctx.lineTo(cf[0] + Math.sin(clk.hourAngle) * cr * 0.48, cf[1] - Math.cos(clk.hourAngle) * cr * 0.52);
      ctx.stroke();
      ctx.lineWidth = Math.max(0.7, 1.0 * sc);
      ctx.beginPath();
      ctx.moveTo(cf[0], cf[1]);
      ctx.lineTo(cf[0] + Math.sin(clk.minuteAngle) * cr * 0.72, cf[1] - Math.cos(clk.minuteAngle) * cr * 0.78);
      ctx.stroke();
      ctx.fillStyle = pal.gold;
      ctx.beginPath();
      ctx.arc(cf[0], cf[1], 1.4 * sc, 0, TAU);
      ctx.fill();
    }

    // 2. Качающийся бронзовый колокол в арке звонницы
    {
      const bp = pt(ct.cx, ct.cy + ct.hd + 0.02, ct.eaveZ - 4.5);
      ctx.save();
      ctx.translate(bp[0], bp[1]);
      ctx.rotate(clk.bellSwing);
      ctx.fillStyle = '#d9a838';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.8 * sc;
      ctx.beginPath();
      ctx.moveTo(-2.0 * sc, 0);
      ctx.lineTo(2.0 * sc, 0);
      ctx.lineTo(3.4 * sc, 5.2 * sc);
      ctx.lineTo(-3.4 * sc, 5.2 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 3. Главный королевский штандарт на шпиле часовой башни
    {
      const p0 = pt(ct.cx, ct.cy, ct.flagTopZ - 1.5);
      const w = 28 * sc, fh = 9.5 * sc;
      const w1 = bnr.mainWave1 * sc, w2 = bnr.mainWave2 * sc;
      ctx.fillStyle = civCol;
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(0.8, 1.0 * sc);
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.quadraticCurveTo(p0[0] + w * 0.5, p0[1] - 2.0 * sc + w1, p0[0] + w, p0[1] + 1.2 * sc + w2);
      ctx.lineTo(p0[0] + w * 0.78, p0[1] + fh * 0.5 + w2 * 0.7);
      ctx.lineTo(p0[0] + w, p0[1] + fh + w2);
      ctx.quadraticCurveTo(p0[0] + w * 0.5, p0[1] + fh - 1.5 * sc + w1, p0[0], p0[1] + fh);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Золотая корона на знамени
      ctx.fillStyle = pal.gold;
      ctx.fillRect(p0[0] + 5.5 * sc, p0[1] + 3.0 * sc + w1 * 0.25, 6.0 * sc, 3.2 * sc);
    }

    // 4. Настенные знамёна по бокам главного входа
    [-0.56, 0.56].forEach((bxOff, idx) => {
      const sp = pt(bxOff, L.hall.y1 + 0.04, L.hall.baseZ + L.hall.h * 0.78);
      const r = (idx === 0 ? bnr.wallRipple : -bnr.wallRipple) * sc;
      ctx.fillStyle = civCol;
      ctx.strokeStyle = pal.gold;
      ctx.lineWidth = 0.85 * sc;
      ctx.beginPath();
      ctx.moveTo(sp[0] - 4.0 * sc, sp[1]);
      ctx.lineTo(sp[0] + 4.0 * sc, sp[1]);
      ctx.lineTo(sp[0] + 4.0 * sc + r, sp[1] + 15.0 * sc);
      ctx.lineTo(sp[0] + r * 0.7, sp[1] + 19.0 * sc);
      ctx.lineTo(sp[0] - 4.0 * sc + r, sp[1] + 15.0 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // 5. Пылающие дворцовые жаровни у парадной лестницы
    L.braziers.forEach((br, idx) => {
      const fl = life.flames[idx];
      const fp = pt(br.x, br.y, br.z);
      const gr = ctx.createRadialGradient(fp[0], fp[1] - 4 * sc, 0, fp[0], fp[1] - 4 * sc, 16 * sc);
      gr.addColorStop(0, 'rgba(255,190,65,' + (0.48 * fl.glow).toFixed(3) + ')');
      gr.addColorStop(1, 'rgba(255,110,20,0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(fp[0], fp[1] - 4 * sc, 16 * sc, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ff8b24';
      ctx.beginPath();
      ctx.moveTo(fp[0] - 3.2 * sc, fp[1]);
      ctx.quadraticCurveTo(fp[0] + fl.sway * sc, fp[1] - fl.h * 1.45 * sc, fp[0] + 3.2 * sc, fp[1]);
      ctx.fill();
      ctx.fillStyle = '#ffea80';
      ctx.beginPath();
      ctx.moveTo(fp[0] - 1.6 * sc, fp[1]);
      ctx.quadraticCurveTo(fp[0] + fl.sway * 0.6 * sc, fp[1] - fl.h * 0.9 * sc, fp[0] + 1.6 * sc, fp[1]);
      ctx.fill();
    });

    // 6. Дворцовые стражники с алебардами у парадной лестницы
    L.guards.forEach((gd) => {
      const gp = pt(gd.x, gd.y, 0.4);
      const s = sc * 0.92;
      const b = life.guardBreath * s;
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(gp[0], gp[1] + 0.8 * s, 3.8 * s, 1.8 * s, 0, 0, TAU);
      ctx.fill();
      // Плащ и кираса
      ctx.fillStyle = civCol;
      ctx.fillRect(gp[0] - 3.0 * s, gp[1] - 11.5 * s + b, 6.0 * s, 7.4 * s);
      ctx.fillStyle = '#cfd5db';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.8 * s;
      ctx.fillRect(gp[0] - 2.4 * s, gp[1] - 11.5 * s + b, 4.8 * s, 6.0 * s);
      ctx.strokeRect(gp[0] - 2.4 * s, gp[1] - 11.5 * s + b, 4.8 * s, 6.0 * s);
      // Шлем с гребнем
      ctx.fillStyle = '#d6dce2';
      ctx.beginPath();
      ctx.arc(gp[0], gp[1] - 14.0 * s + b, 2.5 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = civCol;
      ctx.fillRect(gp[0] - 1.4 * s, gp[1] - 17.2 * s + b, 2.8 * s, 2.0 * s);
      // Алебарда
      const hx = gp[0] + gd.dir * 3.8 * s;
      ctx.strokeStyle = '#5a3a1e';
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.moveTo(hx, gp[1]);
      ctx.lineTo(hx + Math.sin(life.halberdTilt) * 4 * s, gp[1] - 21.5 * s);
      ctx.stroke();
      ctx.fillStyle = '#e5ebf0';
      ctx.beginPath();
      ctx.moveTo(hx, gp[1] - 22.0 * s);
      ctx.lineTo(hx + gd.dir * 3.5 * s, gp[1] - 19.5 * s);
      ctx.lineTo(hx, gp[1] - 17.5 * s);
      ctx.closePath();
      ctx.fill();
    });

    // 7. Белые дворцовые голуби, парящие вокруг шпиля
    life.doves.forEach((dv) => {
      const dp = pt(ct.cx + dv.ox, ct.cy + dv.oy, ct.eaveZ + 12 + dv.oz);
      const wing = dv.flap * 3.2 * sc;
      ctx.strokeStyle = '#fffdf6';
      ctx.lineWidth = Math.max(1.0, 1.5 * sc);
      ctx.beginPath();
      ctx.moveTo(dp[0] - 3.8 * sc, dp[1] + wing);
      ctx.quadraticCurveTo(dp[0] - 1.2 * sc, dp[1] - 1.6 * sc, dp[0], dp[1]);
      ctx.quadraticCurveTo(dp[0] + 1.2 * sc, dp[1] - 1.6 * sc, dp[0] + 3.8 * sc, dp[1] + wing);
      ctx.stroke();
    });
  }

  return {
    getCityHallLayout: getCityHallLayout,
    computeClockAndBell: computeClockAndBell,
    computeRoyalBanners: computeRoyalBanners,
    computePalaceLife: computePalaceLife,
    build: build,
    drawAnim: drawAnim
  };
});
