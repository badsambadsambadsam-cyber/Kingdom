/*
 * Королевства — детализированная и анимированная «Конюшня».
 * Двухэтажная каменно-фахверковая средневековая конюшня с черепичной крышей,
 * коньками-головами, башенкой-фонарём с флюгером-конём и вымпелом кавалерии,
 * тремя стойлами под деревянным навесом с выглядывающими лошадьми,
 * сеновалом с открытыми ставнями и анимированной лебёдкой, поднимающей тюк сена,
 * кузнечным навесом с очагом и седлами, огороженным загоном с поилкой,
 * прогуливающимся боевым конём, а также конюхом, чистящим белого скакуна.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.StableArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#24140b';

  /* ======================== чистая геометрия и раскладка ======================== */
  function getStableLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));

    const wallH1 = 19.0 + t * 1.5;
    const wallH2 = 11.5 + t * 1.5;
    const wallTop = wallH1 + wallH2;
    const roofH = 18.5 + t * 1.8;
    const peakZ = wallTop + roofH;

    // Главный двухэтажный корпус конюшни (длинная стена со стойлами смотрит на +y, фронтон с воротами и сеновалом на +x)
    const barn = {
      x0: -1.02, x1: 0.44,
      y0: -0.96, y1: -0.10,
      wallH1: wallH1,
      wallH2: wallH2,
      wallTop: wallTop,
      roofH: roofH,
      peakZ: peakZ
    };
    barn.cx = (barn.x0 + barn.x1) * 0.5;
    barn.cy = (barn.y0 + barn.y1) * 0.5;

    // Деревянный навес над стойлами вдоль передней (+y) стены
    const porch = {
      x0: barn.x0 - 0.02,
      x1: barn.x1 + 0.02,
      y0: barn.y1,
      y1: 0.08,
      hFront: 16.0 + t * 0.6,
      hBack: wallH1 + 2.4
    };

    // Три стойла вдоль стены y = barn.y1
    const stalls = [
      { bayIndex: 0, x: -0.78, y: barn.y1, coat: '#8a4c28', mane: '#2b190f', blaze: true, occupied: true },
      { bayIndex: 1, x: -0.30, y: barn.y1, coat: '#d9d3c7', mane: '#696259', blaze: false, occupied: t >= 1 },
      { bayIndex: 2, x: 0.18, y: barn.y1, coat: '#4a2e1d', mane: '#1c110a', blaze: true, occupied: true }
    ];

    // Левый шорно-кузнечный навес (сёдла, подковы, очаг кузнеца)
    const tackShed = {
      x0: -1.50,
      x1: barn.x0,
      y0: -0.82,
      y1: -0.06,
      hFront: 14.5 + t * 0.5,
      hBack: wallH1 + 1.8
    };

    // Малая каменная труба кузнечного очага у левого навеса
    const chimney = {
      x: -1.28,
      y: -0.72,
      baseZ: tackShed.hBack - 2.0,
      topZ: tackShed.hBack + 14.0 + t * 2.5
    };

    // Главные двустворчатые арочные ворота конюшни на +x стене
    const gate = {
      x: barn.x1,
      y: barn.cy + 0.02,
      hw: 0.22,
      h: 16.5 + t * 0.8
    };

    // Слуховая башенка-фонарь на коньке крыши + флюгер-конь + кавалерийский вымпел
    const cupola = {
      cx: barn.cx - 0.02,
      cy: barn.cy,
      hw: 0.17 + t * 0.015,
      baseZ: peakZ - 4.0,
      wallTopZ: peakZ + 7.5 + t * 1.8,
      spireZ: peakZ + 17.5 + t * 2.5,
      vaneZ: peakZ + 24.5 + t * 2.8,
      flagTopZ: peakZ + 33.0 + t * 3.0
    };

    // Выносная балка лебёдки сеновала на правом фронтоне (+x)
    const hoist = {
      xBase: barn.x1,
      xTip: barn.x1 + 0.36,
      y: barn.cy,
      beamZ: wallTop + 11.5 + t * 1.2,
      pulleyX: barn.x1 + 0.28,
      pulleyZ: wallTop + 9.2 + t * 1.2,
      loftZ: wallH1 + 5.5,
      baleMinZ: 4.5,
      baleMaxZ: wallH1 + 8.5 + t * 0.6
    };

    // Деревянный огороженный загон перед конюшней
    const paddock = {
      x0: -1.04,
      x1: 1.06,
      y0: 0.08,
      y1: 1.06,
      postH: 8.2 + t * 0.4,
      gateY0: 0.36,
      gateY1: 0.78
    };

    // Деревянная поилка с водой внутри загона
    const trough = {
      x: 0.30,
      y: 0.24,
      w: 0.36,
      d: 0.16,
      h: 4.5
    };

    // Зона прогулки боевого коня в загоне
    const paddockHorse = {
      xStart: -0.56,
      xEnd: 0.06,
      yMid: 0.64,
      yArc: 0.08,
      barded: t >= 2,
      saddleBlanket: t >= 1
    };

    // Привязанный белый скакун и конюх справа у входа в загон
    const tetheredSteed = {
      x: 0.84,
      y: 0.44,
      coat: '#ebe5d8',
      mane: '#8f8474'
    };
    const groom = {
      x: 0.60,
      y: 0.64
    };

    // Висячие тёплые фонари
    const lanterns = [
      { x: barn.x1 + 0.09, y: barn.cy + 0.30, z: wallH1 - 1.2, armDx: -0.09 },
      { x: paddock.x1 + 0.04, y: paddock.gateY0 - 0.02, z: paddock.postH + 4.0, armDx: -0.04 }
    ];

    // Настенные кавалерийские знамёна (с 1-го яруса и выше)
    const wallBanners = t >= 1 ? [
      { x: barn.x1 + 0.03, y: barn.y0 + 0.12, z: wallH1 - 0.5, col: '#b62d26', trim: '#e6b84c' },
      { x: barn.x1 + 0.03, y: barn.y1 - 0.10, z: wallH1 - 0.5, col: '#b62d26', trim: '#e6b84c' }
    ] : [];

    // Палитра по уровням развития конюшни
    const palettes = [
      {
        roofMain: '#8c5832', roofLit: '#a86d40', roofDark: '#673d20',
        shingleLine: 'rgba(42, 22, 10, 0.36)',
        ridge: '#b78a52',
        wallLower: '#9b7b56', wallPlaster: '#e2d5b8',
        stone: '#9c9385', stoneDark: '#7c7468',
        timber: '#5c3b20', timberLight: '#7c5330',
        accent: '#b63529', gold: '#d8a641'
      },
      {
        roofMain: '#a14330', roofLit: '#bf5740', roofDark: '#782e20',
        shingleLine: 'rgba(48, 18, 12, 0.36)',
        ridge: '#d2a24c',
        wallLower: '#a88760', wallPlaster: '#ece2cb',
        stone: '#a79e90', stoneDark: '#827a6d',
        timber: '#53331b', timberLight: '#754c2a',
        accent: '#c23329', gold: '#e5b84b'
      },
      {
        roofMain: '#8e2c2b', roofLit: '#b03c39', roofDark: '#631d1d',
        shingleLine: 'rgba(38, 12, 12, 0.40)',
        ridge: '#ecc054',
        wallLower: '#b2936b', wallPlaster: '#f4ecd8',
        stone: '#b6aea0', stoneDark: '#8b8375',
        timber: '#492b16', timberLight: '#6e4526',
        accent: '#d03028', gold: '#f3cb5c'
      }
    ];

    return {
      tier: t,
      pal: palettes[t],
      barn: barn,
      porch: porch,
      stalls: stalls,
      tackShed: tackShed,
      chimney: chimney,
      gate: gate,
      cupola: cupola,
      hoist: hoist,
      paddock: paddock,
      trough: trough,
      paddockHorse: paddockHorse,
      tetheredSteed: tetheredSteed,
      groom: groom,
      lanterns: lanterns,
      wallBanners: wallBanners
    };
  }

  /* ======================== чистая математика анимаций ======================== */
  function smoothstep(u) {
    const c = Math.max(0, Math.min(1, u));
    return c * c * (3 - 2 * c);
  }

  // 1. Лебёдка сеновала: подъём тюка сена, выгрузка, спуск
  function computeHoistState(t) {
    const period = 8.4;
    const p = ((t % period) + period) % period;
    let lift = 0;
    let hasBale = true;
    if (p < 3.0) {
      lift = smoothstep(p / 3.0);
      hasBale = true;
    } else if (p < 4.2) {
      lift = 1.0;
      hasBale = p < 3.7;
    } else if (p < 7.0) {
      lift = 1.0 - smoothstep((p - 4.2) / 2.8);
      hasBale = false;
    } else {
      lift = 0.0;
      hasBale = p >= 7.5;
    }
    const pulleyAngle = lift * Math.PI * 5.0;
    const ropeSway = Math.sin(t * 2.4) * (0.65 + (1 - lift) * 0.85);
    const baleTilt = Math.sin(t * 2.4 + 0.5) * 0.09;
    return {
      lift: lift,
      pulleyAngle: pulleyAngle,
      ropeSway: ropeSway,
      baleTilt: baleTilt,
      hasBale: hasBale
    };
  }

  // 2. Боевой конь в загоне: плавная прогулка, остановка, наклон к сену, удар копытом, возврат
  function computePaddockHorseState(t) {
    const period = 10.0;
    const p = ((t % period) + period) % period;
    let u = 0;
    let facing = 1;
    let isWalking = false;
    let headNod = 0;
    let hoofPaw = 0;

    if (p < 2.8) {
      // Шагает вправо по загону
      u = smoothstep(p / 2.8);
      facing = 1;
      isWalking = true;
      headNod = Math.sin(p * 6.5) * 0.14;
    } else if (p < 5.0) {
      // Стоит справа, опускает голову пощипать сено/попить
      u = 1.0;
      facing = 1;
      isWalking = false;
      const gp = (p - 2.8) / 2.2;
      headNod = Math.sin(gp * Math.PI) * 0.85 + Math.sin(p * 7.0) * 0.08;
    } else if (p < 6.2) {
      // Поднимает голову и бьёт передним копытом
      u = 1.0;
      facing = 1;
      isWalking = false;
      const pp = (p - 5.0) / 1.2;
      headNod = -Math.sin(pp * Math.PI) * 0.25;
      hoofPaw = Math.max(0, Math.sin(pp * Math.PI * 2));
    } else if (p < 9.0) {
      // Разворачивается и идёт обратно влево
      u = 1.0 - smoothstep((p - 6.2) / 2.8);
      facing = -1;
      isWalking = true;
      headNod = Math.sin(p * 6.5) * 0.14;
    } else {
      // Короткая пауза слева с покачиванием головы
      u = 0.0;
      facing = -1;
      isWalking = false;
      headNod = Math.sin((p - 9.0) * Math.PI) * 0.35;
    }

    const walkPhase = isWalking ? p * 6.8 : 0;
    const bodyBob = isWalking ? Math.abs(Math.sin(walkPhase)) * 1.45 : Math.sin(t * 2.2) * 0.25;
    const tailSwing = Math.sin(t * 3.6 + 0.4) * 0.35 + (isWalking ? 0.15 : 0);
    const earTwitch = Math.sin(t * 5.2) > 0.78 ? 0.24 : 0;

    return {
      u: u,
      facing: facing,
      isWalking: isWalking,
      walkPhase: walkPhase,
      bodyBob: bodyBob,
      headNod: headNod,
      hoofPaw: hoofPaw,
      tailSwing: tailSwing,
      earTwitch: earTwitch
    };
  }

  // 3. Лошади в стойлах под навесом: выглядывают и жуют сено из кормушек
  function computeStallHorsesState(t, tier) {
    const ti = Math.max(0, Math.min(2, tier || 0));
    const indices = ti >= 1 ? [0, 1, 2] : [0, 2];
    const out = [];
    for (let i = 0; i < indices.length; i++) {
      const idx = indices[i];
      const tp = t + idx * 1.85;
      const cycle = ((tp % 5.2) + 5.2) % 5.2;
      let headDip = 0;
      if (cycle < 1.8) {
        headDip = Math.sin((cycle / 1.8) * Math.PI) * 0.85;
      } else {
        headDip = Math.sin(tp * 2.6) * 0.14;
      }
      const munch = cycle < 1.8 ? Math.sin(tp * 13.0) * 0.5 : 0;
      const earFlick = Math.sin(tp * 4.7 + idx) > 0.82 ? 0.25 : 0;
      const breathPhase = ((tp * 0.55) % 1 + 1) % 1;
      const breathAlpha = breathPhase < 0.38 ? Math.sin((breathPhase / 0.38) * Math.PI) * 0.36 : 0;
      out.push({
        bayIndex: idx,
        headDip: headDip,
        munch: munch,
        earFlick: earFlick,
        breathPhase: breathPhase,
        breathAlpha: breathAlpha
      });
    }
    return out;
  }

  // 4. Белый скакун на привязи и конюх, чистящий его щёткой
  function computeGroomAndSteedState(t) {
    const brushCycle = t * 5.4;
    const groomArm = Math.sin(brushCycle);
    const groomLean = Math.sin(brushCycle * 0.5) * 0.5;
    const steedHeadNod = Math.sin(t * 1.9 + 0.6) * 0.32;
    const steedTailSwing = Math.sin(t * 3.1 + 1.2) * 0.38;
    const pawWave = ((t % 6.0) + 6.0) % 6.0;
    const steedHoofLift = (pawWave > 4.2 && pawWave < 5.1) ? Math.sin(((pawWave - 4.2) / 0.9) * Math.PI) : 0;
    const dustAlpha = 0.22 + Math.abs(groomArm) * 0.25;
    return {
      groomArm: groomArm,
      groomLean: groomLean,
      steedHeadNod: steedHeadNod,
      steedTailSwing: steedTailSwing,
      steedHoofLift: steedHoofLift,
      dustAlpha: dustAlpha
    };
  }

  // 5. Флюгер-конь на куполе и развевающиеся кавалерийские знамёна
  function computeVaneAndBannersState(t) {
    const vaneTurn = Math.sin(t * 0.95) * 0.52 + Math.sin(t * 2.1) * 0.12;
    const pennantWave = t * 5.8;
    const pennantLift = Math.sin(t * 2.7) * 1.4;
    const wallBannerSway = Math.sin(t * 3.1 + 0.5) * 1.5;
    return {
      vaneTurn: vaneTurn,
      pennantWave: pennantWave,
      pennantLift: pennantLift,
      wallBannerSway: wallBannerSway
    };
  }

  // 6. Фонари, водная гладь в поилке, тлеющий кузнечный очаг и дымок
  function computeLanternsAndTroughState(t) {
    const lanterns = [0, 1].map((i) => ({
      sway: Math.sin(t * 2.1 + i * 1.9) * 0.9,
      glow: 0.34 + Math.sin(t * 6.8 + i * 2.4) * 0.08,
      flicker: 0.92 + Math.sin(t * 11.5 + i * 3.1) * 0.08
    }));
    const ripples = [0, 1].map((i) => {
      const ph = (((t * 0.42 + i * 0.5) % 1) + 1) % 1;
      return {
        phase: ph,
        scale: 0.25 + ph * 0.75,
        alpha: Math.sin(ph * Math.PI) * 0.58
      };
    });
    const hearthGlow = 0.45 + Math.sin(t * 8.5) * 0.14;
    const smokePuffs = [];
    for (let i = 0; i < 4; i++) {
      const ph = (((t * 0.36 + i * 0.25) % 1) + 1) % 1;
      smokePuffs.push({
        dx: ph * 9.5 + Math.sin(t * 1.8 + i * 1.7) * 2.2,
        dy: -ph * 22.0,
        r: 2.2 + ph * 4.4,
        alpha: Math.sin(ph * Math.PI) * 0.38
      });
    }
    return {
      lanterns: lanterns,
      ripples: ripples,
      hearthGlow: hearthGlow,
      smokePuffs: smokePuffs
    };
  }

  /* ======================== вспомогательные примитивы рисования ======================== */
  function poly(ctx, pts, fill, stroke, lw) {
    if (!pts || pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw || 1.1;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }

  function seg(ctx, a, b, col, lw) {
    ctx.strokeStyle = col || INK;
    ctx.lineWidth = lw || 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }

  function drawIsoBox(ctx, P, x0, x1, y0, y1, z0, z1, colTop, colRight, colLeft, lw) {
    const strokeW = lw || 1.1;
    const top = [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)];
    const right = [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)];
    const left = [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)];
    if (colLeft) poly(ctx, left, colLeft, INK, strokeW);
    if (colRight) poly(ctx, right, colRight, INK, strokeW);
    if (colTop) poly(ctx, top, colTop, INK, strokeW);
  }

  /* ======================== статические слои конюшни ======================== */

  // 1. Земля, утоптанный загон, каменная мостовая у ворот, солома и трава
  function drawCourtyard(ctx, P, L) {
    const pad = L.paddock;
    const b = L.barn;

    // Тёплый песчано-земляной двор под всей конюшней и загоном
    const yard = [
      P(-1.50, -0.88, 0),
      P(0.70, -1.04, 0),
      P(1.16, -0.26, 0),
      P(1.12, 1.08, 0),
      P(-0.98, 1.12, 0),
      P(-1.46, 0.14, 0)
    ];
    poly(ctx, yard, '#a88c58', 'rgba(65, 44, 22, 0.45)', 1.0);

    // Внутренний вытоптанный грунт загона
    const dirt = [
      P(pad.x0 + 0.04, pad.y0 + 0.04, 0.2),
      P(pad.x1 - 0.04, pad.y0 + 0.04, 0.2),
      P(pad.x1 - 0.04, pad.y1 - 0.04, 0.2),
      P(pad.x0 + 0.04, pad.y1 - 0.04, 0.2)
    ];
    poly(ctx, dirt, '#b99b62', null);

    // Мощёный булыжником подъезд перед главными воротами (+x сторона)
    const apron = [
      P(b.x1 - 0.04, b.y0 + 0.08, 0.3),
      P(b.x1 + 0.56, b.y0 + 0.04, 0.3),
      P(b.x1 + 0.58, b.y1 + 0.30, 0.3),
      P(b.x1 - 0.04, b.y1 + 0.26, 0.3)
    ];
    poly(ctx, apron, '#a79e8d', 'rgba(54, 42, 30, 0.5)', 0.9);
    // Камешки мостовой
    const stones = [
      [0.54, -0.66], [0.70, -0.56], [0.84, -0.44], [0.62, -0.34],
      [0.78, -0.24], [0.56, -0.14], [0.72, -0.06], [0.86, -0.62],
      [0.64, -0.78], [0.82, -0.10]
    ];
    for (let i = 0; i < stones.length; i++) {
      const s = P(stones[i][0], stones[i][1], 0.4);
      ctx.fillStyle = i % 2 === 0 ? '#bab1a0' : '#948b7a';
      ctx.strokeStyle = 'rgba(46, 36, 26, 0.45)';
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.ellipse(s[0], s[1], 4.2, 2.2, 0.2, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // Следы подков на земле загона
    const hoofs = [[-0.50, 0.56], [-0.28, 0.66], [-0.04, 0.68], [0.18, 0.60], [0.40, 0.52]];
    ctx.strokeStyle = 'rgba(84, 58, 30, 0.42)';
    ctx.lineWidth = 1.0;
    for (let i = 0; i < hoofs.length; i++) {
      const hp = P(hoofs[i][0], hoofs[i][1], 0.4);
      ctx.beginPath();
      ctx.arc(hp[0], hp[1], 2.2, 0.3, Math.PI * 1.4);
      ctx.stroke();
    }

    // Рассыпанная золотистая солома у стойл и стогов
    const straws = [
      [-0.86, 0.24], [-0.52, 0.22], [-0.14, 0.25], [0.18, 0.22],
      [-0.68, 0.72], [-0.56, 0.80], [0.58, -0.42]
    ];
    ctx.strokeStyle = '#d9b54c';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < straws.length; i++) {
      const p0 = P(straws[i][0], straws[i][1], 0.5);
      ctx.beginPath();
      ctx.moveTo(p0[0] - 4, p0[1] + 1);
      ctx.lineTo(p0[0] + 4, p0[1] - 1.5);
      ctx.moveTo(p0[0] - 2, p0[1] - 2);
      ctx.lineTo(p0[0] + 3, p0[1] + 2);
      ctx.stroke();
    }

    // Пучки сочной луговой травы по периметру
    const tufts = [
      [-1.44, -0.10], [-1.36, 0.24], [-1.06, 0.88], [-0.88, 1.08],
      [-0.20, 1.08], [0.54, 1.08], [1.06, 0.96], [1.08, 0.14], [0.98, -0.68]
    ];
    for (let i = 0; i < tufts.length; i++) {
      const tp = P(tufts[i][0], tufts[i][1], 0.5);
      ctx.strokeStyle = i % 2 === 0 ? '#5c7c34' : '#70933f';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(tp[0], tp[1]); ctx.lineTo(tp[0] - 3, tp[1] - 4.5);
      ctx.moveTo(tp[0], tp[1]); ctx.lineTo(tp[0] + 0.5, tp[1] - 5.5);
      ctx.moveTo(tp[0], tp[1]); ctx.lineTo(tp[0] + 3.5, tp[1] - 4.0);
      ctx.stroke();
    }
  }

  // 2. Левый шорно-кузнечный навес: каменная труба очага, стойка с седлом, подковы, бочка овса
  function drawTackShed(ctx, P, L) {
    const sh = L.tackShed;
    const ch = L.chimney;
    const pal = L.pal;

    // Задняя каменная стена кузнечного навеса (y = sh.y0)
    poly(ctx, [
      P(sh.x0, sh.y0, 0), P(sh.x1, sh.y0, 0),
      P(sh.x1, sh.y0, sh.hBack), P(sh.x0, sh.y0, sh.hBack)
    ], pal.stoneDark, INK, 1.1);

    // Каменный горн / очаг под навесом
    drawIsoBox(ctx, P, ch.x - 0.14, ch.x + 0.14, ch.y - 0.08, ch.y + 0.16, 0, 9.5, '#6e655a', '#7c7367', '#948a7c', 1.0);
    // Угли в очаге
    const coal = [
      P(ch.x - 0.09, ch.y + 0.14, 5.2),
      P(ch.x + 0.09, ch.y + 0.14, 5.2),
      P(ch.x + 0.09, ch.y + 0.14, 8.2),
      P(ch.x - 0.09, ch.y + 0.14, 8.2)
    ];
    poly(ctx, coal, '#d9571e', INK, 0.8);

    // Кирпично-каменная труба очага, уходящая выше крыши навеса
    drawIsoBox(ctx, P, ch.x - 0.09, ch.x + 0.09, ch.y - 0.09, ch.y + 0.09, 9.5, ch.topZ, '#7c7469', '#8a8073', '#a29889', 1.0);
    // Каменный венец трубы
    drawIsoBox(ctx, P, ch.x - 0.12, ch.x + 0.12, ch.y - 0.12, ch.y + 0.12, ch.topZ - 2.2, ch.topZ + 0.6, '#585148', '#756b5e', '#8e8476', 0.9);

    // Стойка с кавалерийским седлом под навесом
    const sx = sh.x0 + 0.18, sy = sh.y1 - 0.16;
    seg(ctx, P(sx - 0.10, sy, 0), P(sx - 0.06, sy, 7.5), pal.timber, 1.6);
    seg(ctx, P(sx + 0.10, sy, 0), P(sx + 0.06, sy, 7.5), pal.timber, 1.6);
    seg(ctx, P(sx - 0.10, sy, 7.5), P(sx + 0.10, sy, 7.5), pal.timberLight, 2.2);
    // Алое седло со стременем
    const sd = P(sx, sy, 8.5);
    ctx.fillStyle = pal.accent;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(sd[0], sd[1], 5.4, 3.6, -0.2, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // Позолоченная лука седла
    ctx.fillStyle = pal.gold;
    ctx.beginPath();
    ctx.arc(sd[0] - 2.4, sd[1] - 1.5, 1.6, 0, TAU);
    ctx.fill();

    // Деревянная бочка овса рядом с навесом
    const bx = sh.x0 + 0.34, by = sh.y1 - 0.04;
    const bp = P(bx, by, 4.2);
    ctx.fillStyle = '#8b5c34';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.ellipse(bp[0], bp[1], 4.6, 5.8, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e5c873';
    ctx.beginPath();
    ctx.ellipse(bp[0], bp[1] - 4.2, 3.8, 2.0, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Передние опорные столбы навеса
    seg(ctx, P(sh.x0 + 0.04, sh.y1, 0), P(sh.x0 + 0.04, sh.y1, sh.hFront), pal.timber, 2.2);
    seg(ctx, P(sh.x0 + 0.04, sh.y0 + 0.04, 0), P(sh.x0 + 0.04, sh.y0 + 0.04, sh.hBack), pal.timber, 2.0);
    // Укосины
    seg(ctx, P(sh.x0 + 0.04, sh.y1, sh.hFront - 4.5), P(sh.x0 + 0.16, sh.y1, sh.hFront), pal.timberLight, 1.3);

    // Односкатная крыша навеса с черепицей
    const roofPts = [
      P(sh.x0 - 0.06, sh.y0 - 0.04, sh.hBack + 1.0),
      P(sh.x1 + 0.02, sh.y0 - 0.04, sh.hBack + 1.5),
      P(sh.x1 + 0.02, sh.y1 + 0.08, sh.hFront - 0.5),
      P(sh.x0 - 0.06, sh.y1 + 0.08, sh.hFront - 0.5)
    ];
    poly(ctx, roofPts, pal.roofMain, INK, 1.2);
    // Линии черепицы на скате
    for (let r = 1; r <= 3; r++) {
      const f = r / 4;
      const ry = sh.y0 + (sh.y1 - sh.y0) * f;
      const rz = sh.hBack + (sh.hFront - sh.hBack) * f;
      seg(ctx, P(sh.x0 - 0.04, ry, rz + 0.5), P(sh.x1, ry, rz + 0.8), pal.shingleLine, 0.9);
    }
    // Торец крыши навеса
    poly(ctx, [
      P(sh.x0 - 0.06, sh.y1 + 0.08, sh.hFront - 0.5),
      P(sh.x1 + 0.02, sh.y1 + 0.08, sh.hFront - 0.5),
      P(sh.x1 + 0.02, sh.y1 + 0.08, sh.hFront - 2.4),
      P(sh.x0 - 0.06, sh.y1 + 0.08, sh.hFront - 2.4)
    ], pal.timber, INK, 0.9);
  }

  // 3. Главный корпус конюшни: каменный цоколь, фахверковый второй этаж, стойла с полудверцами и арочные ворота
  function drawBarnWalls(ctx, P, L) {
    const b = L.barn;
    const pal = L.pal;
    const g = L.gate;
    const plinthH = 6.2 + L.tier * 0.8;

    // --- ЛЕВАЯ/ПЕРЕДНЯЯ ДЛИННАЯ СТЕНА (+y, смотрит вниз-влево) ---
    // Нижний каменный цоколь
    poly(ctx, [
      P(b.x0, b.y1, 0), P(b.x1, b.y1, 0),
      P(b.x1, b.y1, plinthH), P(b.x0, b.y1, plinthH)
    ], pal.stone, INK, 1.15);

    // Первый этаж над цоколем (тёплое дерево/камень)
    poly(ctx, [
      P(b.x0, b.y1, plinthH), P(b.x1, b.y1, plinthH),
      P(b.x1, b.y1, b.wallH1), P(b.x0, b.y1, b.wallH1)
    ], pal.wallLower, INK, 1.15);

    // Второй этаж — фахверк (светлая штукатурка + дубовые балки)
    poly(ctx, [
      P(b.x0, b.y1, b.wallH1), P(b.x1, b.y1, b.wallH1),
      P(b.x1, b.y1, b.wallTop), P(b.x0, b.y1, b.wallTop)
    ], pal.wallPlaster, INK, 1.2);

    // Межэтажная и карнизная балки
    seg(ctx, P(b.x0, b.y1, b.wallH1), P(b.x1, b.y1, b.wallH1), pal.timber, 2.4);
    seg(ctx, P(b.x0, b.y1, b.wallTop), P(b.x1, b.y1, b.wallTop), pal.timber, 2.0);
    // Вертикальные и диагональные стойки фахверка
    const bays = 4;
    for (let i = 0; i <= bays; i++) {
      const fx = b.x0 + (b.x1 - b.x0) * (i / bays);
      seg(ctx, P(fx, b.y1, b.wallH1), P(fx, b.y1, b.wallTop), pal.timber, 1.7);
      if (i < bays) {
        const fx2 = b.x0 + (b.x1 - b.x0) * ((i + 1) / bays);
        if (i % 2 === 0) {
          seg(ctx, P(fx, b.y1, b.wallH1), P(fx2, b.y1, b.wallTop), pal.timber, 1.2);
        } else {
          seg(ctx, P(fx2, b.y1, b.wallH1), P(fx, b.y1, b.wallTop), pal.timber, 1.2);
        }
      }
    }

    // Небольшие окна сеновала на 2-м этаже (+y стена)
    const upperWins = [-0.66, -0.02];
    for (let i = 0; i < upperWins.length; i++) {
      const wx = upperWins[i];
      poly(ctx, [
        P(wx - 0.10, b.y1 + 0.005, b.wallH1 + 2.4),
        P(wx + 0.10, b.y1 + 0.005, b.wallH1 + 2.4),
        P(wx + 0.10, b.y1 + 0.005, b.wallTop - 2.2),
        P(wx - 0.10, b.y1 + 0.005, b.wallTop - 2.2)
      ], '#4c3824', INK, 1.0);
      // Тёплое стекло и переплёт
      poly(ctx, [
        P(wx - 0.07, b.y1 + 0.01, b.wallH1 + 3.2),
        P(wx + 0.07, b.y1 + 0.01, b.wallH1 + 3.2),
        P(wx + 0.07, b.y1 + 0.01, b.wallTop - 3.0),
        P(wx - 0.07, b.y1 + 0.01, b.wallTop - 3.0)
      ], '#e7c677', INK, 0.7);
      seg(ctx, P(wx, b.y1 + 0.01, b.wallH1 + 3.2), P(wx, b.y1 + 0.01, b.wallTop - 3.0), pal.timber, 0.9);
    }

    // --- ТРИ ОТКРЫТЫХ СТОЙЛА С ПОЛУДВЕРЦАМИ НА +y СТЕНЕ ---
    for (let i = 0; i < L.stalls.length; i++) {
      const st = L.stalls[i];
      const hw = 0.18;
      // Тёмный интерьер стойла
      poly(ctx, [
        P(st.x - hw, b.y1 + 0.006, 0.4),
        P(st.x + hw, b.y1 + 0.006, 0.4),
        P(st.x + hw, b.y1 + 0.006, 13.8),
        P(st.x - hw, b.y1 + 0.006, 13.8)
      ], '#26170e', INK, 1.1);
      // Деревянная рама стойла
      seg(ctx, P(st.x - hw, b.y1 + 0.01, 0.4), P(st.x - hw, b.y1 + 0.01, 13.8), pal.timber, 2.0);
      seg(ctx, P(st.x + hw, b.y1 + 0.01, 0.4), P(st.x + hw, b.y1 + 0.01, 13.8), pal.timber, 2.0);
      seg(ctx, P(st.x - hw - 0.02, b.y1 + 0.01, 14.0), P(st.x + hw + 0.02, b.y1 + 0.01, 14.0), pal.timber, 2.2);

      // Золотистое сено в пустом стойле (на 0-м уровне) или на полу кормушки
      poly(ctx, [
        P(st.x - hw + 0.03, b.y1 + 0.015, 7.6),
        P(st.x + hw - 0.03, b.y1 + 0.015, 7.6),
        P(st.x + hw - 0.05, b.y1 + 0.015, st.occupied ? 9.2 : 10.6),
        P(st.x - hw + 0.05, b.y1 + 0.015, st.occupied ? 9.0 : 10.4)
      ], '#dfb84b', INK, 0.7);

      // Нижняя створка («голландская» полудверца) с диагональной доской и железными петлями
      poly(ctx, [
        P(st.x - hw + 0.015, b.y1 + 0.02, 0.6),
        P(st.x + hw - 0.015, b.y1 + 0.02, 0.6),
        P(st.x + hw - 0.015, b.y1 + 0.02, 8.2),
        P(st.x - hw + 0.015, b.y1 + 0.02, 8.2)
      ], '#784c27', INK, 1.0);
      seg(ctx, P(st.x - hw + 0.02, b.y1 + 0.025, 1.0), P(st.x + hw - 0.02, b.y1 + 0.025, 7.8), '#5a361a', 1.1);
      seg(ctx, P(st.x - hw + 0.02, b.y1 + 0.025, 7.8), P(st.x + hw - 0.02, b.y1 + 0.025, 7.8), '#a67442', 1.1);
      // Железная петля
      seg(ctx, P(st.x - hw + 0.02, b.y1 + 0.028, 6.2), P(st.x - hw + 0.11, b.y1 + 0.028, 6.2), '#33302d', 1.3);
    }

    // --- ПРАВАЯ ФРОНТОННАЯ СТЕНА (+x, смотрит вниз-вправо) ---
    // Каменный цоколь
    poly(ctx, [
      P(b.x1, b.y0, 0), P(b.x1, b.y1, 0),
      P(b.x1, b.y1, plinthH), P(b.x1, b.y0, plinthH)
    ], pal.stoneDark, INK, 1.15);

    // Первый этаж
    poly(ctx, [
      P(b.x1, b.y0, plinthH), P(b.x1, b.y1, plinthH),
      P(b.x1, b.y1, b.wallH1), P(b.x1, b.y0, b.wallH1)
    ], '#856544', INK, 1.15);

    // Второй этаж + треугольный щипец фронтона
    poly(ctx, [
      P(b.x1, b.y0, b.wallH1),
      P(b.x1, b.y1, b.wallH1),
      P(b.x1, b.y1, b.wallTop),
      P(b.x1, b.cy, b.peakZ),
      P(b.x1, b.y0, b.wallTop)
    ], '#d8cbb0', INK, 1.2);

    // Каменные угловые русты на +x/+y углу (особенно выразительны на ярусах 1–2)
    for (let k = 0; k < 4; k++) {
      const kz = 1.5 + k * 4.2;
      poly(ctx, [
        P(b.x1 - 0.08, b.y1 + 0.008, kz), P(b.x1 + 0.008, b.y1 + 0.008, kz),
        P(b.x1 + 0.008, b.y1 + 0.008, kz + 2.4), P(b.x1 - 0.08, b.y1 + 0.008, kz + 2.4)
      ], pal.stone, INK, 0.75);
    }

    // Фахверк на фронтоне
    seg(ctx, P(b.x1, b.y0, b.wallH1), P(b.x1, b.y1, b.wallH1), pal.timber, 2.3);
    seg(ctx, P(b.x1, b.y0, b.wallTop), P(b.x1, b.y1, b.wallTop), pal.timber, 2.1);
    seg(ctx, P(b.x1, b.y0 + 0.16, b.wallH1), P(b.x1, b.y0 + 0.16, b.wallTop + 6.5), pal.timber, 1.5);
    seg(ctx, P(b.x1, b.y1 - 0.16, b.wallH1), P(b.x1, b.y1 - 0.16, b.wallTop + 6.5), pal.timber, 1.5);
    seg(ctx, P(b.x1, b.y0, b.wallH1), P(b.x1, b.y0 + 0.16, b.wallTop), pal.timber, 1.2);
    seg(ctx, P(b.x1, b.y1, b.wallH1), P(b.x1, b.y1 - 0.16, b.wallTop), pal.timber, 1.2);

    // Главные двустворчатые арочные ворота конюшни (+x)
    const archH = g.h;
    const archPts = [
      P(g.x + 0.01, g.y - g.hw, 0.2),
      P(g.x + 0.01, g.y + g.hw, 0.2),
      P(g.x + 0.01, g.y + g.hw, archH - 4.2),
      P(g.x + 0.01, g.y + g.hw * 0.55, archH - 0.8),
      P(g.x + 0.01, g.y, archH + 0.4),
      P(g.x + 0.01, g.y - g.hw * 0.55, archH - 0.8),
      P(g.x + 0.01, g.y - g.hw, archH - 4.2)
    ];
    // Каменный арочный портал
    poly(ctx, archPts, '#5a3a1f', INK, 1.3);
    // Приоткрытая правая створка — тёплая тень и свет внутри конюшни
    poly(ctx, [
      P(g.x + 0.015, g.y - 0.01, 0.4),
      P(g.x + 0.015, g.y + g.hw - 0.04, 0.4),
      P(g.x + 0.015, g.y + g.hw - 0.04, archH - 3.6),
      P(g.x + 0.015, g.y - 0.01, archH - 1.2)
    ], '#2a1a0e', INK, 0.9);
    // Диагональный брус и петли на закрытой левой створке
    seg(ctx, P(g.x + 0.018, g.y - g.hw + 0.03, 1.2), P(g.x + 0.018, g.y - 0.02, archH - 4.2), '#3e2512', 1.3);
    seg(ctx, P(g.x + 0.018, g.y - g.hw + 0.02, 5.0), P(g.x + 0.018, g.y - g.hw + 0.11, 5.0), '#2d2a27', 1.5);
    seg(ctx, P(g.x + 0.018, g.y - g.hw + 0.02, 11.5), P(g.x + 0.018, g.y - g.hw + 0.11, 11.5), '#2d2a27', 1.5);
    // Распахнутая правая створка (выступает наружу)
    poly(ctx, [
      P(g.x + 0.02, g.y + g.hw - 0.02, 0.5),
      P(g.x + 0.18, g.y + g.hw + 0.08, 0.5),
      P(g.x + 0.18, g.y + g.hw + 0.08, archH - 3.8),
      P(g.x + 0.02, g.y + g.hw - 0.02, archH - 3.8)
    ], '#6e4725', INK, 1.0);

    // Резной щиток с золотой подковой над воротами
    const crestP = P(g.x + 0.03, g.y, archH + 3.8);
    ctx.fillStyle = L.tier >= 2 ? pal.accent : '#5c3b20';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(crestP[0], crestP[1], 4.6, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // Подкова внутри щитка
    ctx.strokeStyle = L.tier >= 1 ? pal.gold : '#c8c0b0';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(crestP[0], crestP[1] + 0.3, 2.6, Math.PI * 0.78, Math.PI * 2.22);
    ctx.stroke();

    // Открытое окно-люк сеновала на втором этаже фронтона (под лебёдкой)
    const lh0 = b.wallH1 + 2.2;
    const lh1 = b.wallTop + 4.8;
    const ly = b.cy;
    const lhw = 0.14;
    // Тёмный проём сеновала
    poly(ctx, [
      P(b.x1 + 0.01, ly - lhw, lh0), P(b.x1 + 0.01, ly + lhw, lh0),
      P(b.x1 + 0.01, ly + lhw, lh1), P(b.x1 + 0.01, ly - lhw, lh1)
    ], '#28190f', INK, 1.1);
    // Золотистое сено, выглядывающее из проёма сеновала
    poly(ctx, [
      P(b.x1 + 0.015, ly - lhw + 0.02, lh0 + 0.4),
      P(b.x1 + 0.015, ly + lhw - 0.02, lh0 + 0.4),
      P(b.x1 + 0.05, ly + lhw - 0.03, lh0 + 4.2),
      P(b.x1 + 0.04, ly - lhw + 0.03, lh0 + 3.6)
    ], '#e0b94b', INK, 0.8);
    // Распахнутые деревянные ставни сеновала
    poly(ctx, [
      P(b.x1 + 0.015, ly - lhw, lh0), P(b.x1 + 0.08, ly - lhw - 0.12, lh0),
      P(b.x1 + 0.08, ly - lhw - 0.12, lh1), P(b.x1 + 0.015, ly - lhw, lh1)
    ], '#7c4f29', INK, 0.9);
    poly(ctx, [
      P(b.x1 + 0.015, ly + lhw, lh0), P(b.x1 + 0.08, ly + lhw + 0.12, lh0),
      P(b.x1 + 0.08, ly + lhw + 0.12, lh1), P(b.x1 + 0.015, ly + lhw, lh1)
    ], '#7c4f29', INK, 0.9);

    // Выносная дубовая балка лебёдки, выступающая из щипца крыши
    const h = L.hoist;
    seg(ctx, P(h.xBase - 0.04, h.y, h.beamZ), P(h.xTip, h.y, h.beamZ), pal.timber, 3.0);
    seg(ctx, P(h.xBase - 0.04, h.y, h.beamZ + 0.7), P(h.xTip, h.y, h.beamZ + 0.7), pal.timberLight, 1.1);
    // Диагональный подкос балки
    seg(ctx, P(h.xBase + 0.01, h.y, h.beamZ - 5.2), P(h.xBase + 0.18, h.y, h.beamZ - 0.4), pal.timber, 1.8);
  }

  // 4. Черепичная двускатная крыша, слуховое окно, коньки-украшения и башенка-фонарь
  function drawBarnRoofAndCupola(ctx, P, L) {
    const b = L.barn;
    const pal = L.pal;
    const ovX = 0.09;
    const ovY = 0.08;

    // Задний видимый край ската (тонкая кромка)
    poly(ctx, [
      P(b.x0 - ovX, b.y0 - ovY, b.wallTop - 1.5),
      P(b.x1 + ovX, b.y0 - ovY, b.wallTop - 1.5),
      P(b.x1 + ovX, b.cy, b.peakZ + 0.5),
      P(b.x0 - ovX, b.cy, b.peakZ + 0.5)
    ], pal.roofDark, INK, 1.15);

    // Передний (+y) широкий скат черепичной крыши
    const frontSlope = [
      P(b.x0 - ovX, b.cy, b.peakZ + 0.5),
      P(b.x1 + ovX, b.cy, b.peakZ + 0.5),
      P(b.x1 + ovX, b.y1 + ovY, b.wallTop - 1.8),
      P(b.x0 - ovX, b.y1 + ovY, b.wallTop - 1.8)
    ];
    poly(ctx, frontSlope, pal.roofMain, INK, 1.3);

    // Освещённая верхняя полоса и ряды черепицы на переднем скате
    const rows = 5;
    for (let r = 1; r <= rows; r++) {
      const f = r / (rows + 1);
      const ry = b.cy + (b.y1 + ovY - b.cy) * f;
      const rz = b.peakZ + 0.5 + (b.wallTop - 1.8 - (b.peakZ + 0.5)) * f;
      seg(ctx, P(b.x0 - ovX + 0.02, ry, rz), P(b.x1 + ovX - 0.02, ry, rz), pal.shingleLine, 1.0);
      // Вертикальные стыки черепичин
      const cols = 7;
      for (let c = 1; c < cols; c++) {
        const cf = (c + (r % 2) * 0.45) / cols;
        if (cf >= 0.96) continue;
        const rx = b.x0 - ovX + (b.x1 - b.x0 + ovX * 2) * cf;
        const ry2 = b.cy + (b.y1 + ovY - b.cy) * Math.min(1, f + 1 / (rows + 1));
        const rz2 = b.peakZ + 0.5 + (b.wallTop - 1.8 - (b.peakZ + 0.5)) * Math.min(1, f + 1 / (rows + 1));
        seg(ctx, P(rx, ry, rz), P(rx, ry2, rz2), 'rgba(38, 18, 10, 0.25)', 0.75);
      }
    }

    // Деревянная/золочёная коньковая балка и резные лобовые доски (+x фронтон)
    seg(ctx, P(b.x0 - ovX, b.cy, b.peakZ + 1.0), P(b.x1 + ovX, b.cy, b.peakZ + 1.0), pal.ridge, 2.8);
    seg(ctx, P(b.x0 - ovX, b.cy, b.peakZ + 1.0), P(b.x1 + ovX, b.cy, b.peakZ + 1.0), INK, 0.8);
    seg(ctx, P(b.x1 + ovX, b.cy, b.peakZ + 0.5), P(b.x1 + ovX, b.y1 + ovY, b.wallTop - 1.8), pal.timber, 2.3);
    seg(ctx, P(b.x1 + ovX, b.cy, b.peakZ + 0.5), P(b.x1 + ovX, b.y0 - ovY, b.wallTop - 1.5), pal.timber, 2.1);

    // Резной конёк (скрещённые конские головы) на переднем щипце крыши
    const fin = P(b.x1 + ovX, b.cy, b.peakZ + 1.5);
    ctx.strokeStyle = L.tier >= 2 ? pal.gold : pal.ridge;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(fin[0] - 4, fin[1] + 2);
    ctx.lineTo(fin[0] + 4, fin[1] - 5.5);
    ctx.moveTo(fin[0] + 4, fin[1] + 2);
    ctx.lineTo(fin[0] - 4, fin[1] - 5.5);
    ctx.stroke();

    // Слуховое окошко-дормер на переднем скате крыши (уровни 1 и 2)
    if (L.tier >= 1) {
      const dormers = L.tier >= 2 ? [b.x0 + 0.34, b.x1 - 0.32] : [b.cx + 0.16];
      for (let i = 0; i < dormers.length; i++) {
        const dx = dormers[i];
        const dy = b.cy + 0.24;
        const dz = b.wallTop + 6.0;
        // Боковая правая (+x) затенённая щёчка дормера для объёма
        poly(ctx, [
          P(dx + 0.12, dy + 0.12, dz), P(dx + 0.12, dy - 0.12, dz + 2.0),
          P(dx + 0.12, dy - 0.12, dz + 6.0), P(dx + 0.12, dy + 0.12, dz + 6.0)
        ], '#c2b396', INK, 0.9);
        // Фасад дормера
        poly(ctx, [
          P(dx - 0.12, dy + 0.12, dz), P(dx + 0.12, dy + 0.12, dz),
          P(dx + 0.12, dy + 0.12, dz + 6.0), P(dx, dy + 0.12, dz + 9.4), P(dx - 0.12, dy + 0.12, dz + 6.0)
        ], pal.wallPlaster, INK, 1.0);
        // Окно дормера с переплётом
        poly(ctx, [
          P(dx - 0.065, dy + 0.13, dz + 1.2), P(dx + 0.065, dy + 0.13, dz + 1.2),
          P(dx + 0.065, dy + 0.13, dz + 5.2), P(dx - 0.065, dy + 0.13, dz + 5.2)
        ], '#f0cf7b', INK, 0.8);
        seg(ctx, P(dx, dy + 0.13, dz + 1.2), P(dx, dy + 0.13, dz + 5.2), pal.timber, 0.8);
        // Мини-крыша дормера
        poly(ctx, [
          P(dx - 0.16, dy + 0.15, dz + 5.8), P(dx, dy + 0.15, dz + 9.8),
          P(dx, dy - 0.13, dz + 9.8), P(dx - 0.16, dy - 0.13, dz + 5.8)
        ], pal.roofLit, INK, 0.9);
        poly(ctx, [
          P(dx + 0.16, dy + 0.15, dz + 5.8), P(dx, dy + 0.15, dz + 9.8),
          P(dx, dy - 0.13, dz + 9.8), P(dx + 0.16, dy - 0.13, dz + 5.8)
        ], pal.roofDark, INK, 0.9);
      }
    }

    // --- СЛУХОВАЯ БАШЕНКА-КУПОЛ НА КОНЬКЕ КРЫШИ ---
    const cp = L.cupola;
    const hw = cp.hw;
    // Квадратный деревянный/фахверковый барабан
    drawIsoBox(
      ctx, P,
      cp.cx - hw, cp.cx + hw, cp.cy - hw, cp.cy + hw,
      cp.baseZ, cp.wallTopZ,
      null, '#cfc2a6', pal.wallPlaster, 1.1
    );
    // Жалюзийные слуховые проёмы башенки
    poly(ctx, [
      P(cp.cx - hw * 0.58, cp.cy + hw + 0.01, cp.baseZ + 4.8),
      P(cp.cx + hw * 0.58, cp.cy + hw + 0.01, cp.baseZ + 4.8),
      P(cp.cx + hw * 0.58, cp.cy + hw + 0.01, cp.wallTopZ - 1.4),
      P(cp.cx - hw * 0.58, cp.cy + hw + 0.01, cp.wallTopZ - 1.4)
    ], '#3a2717', INK, 0.85);
    poly(ctx, [
      P(cp.cx + hw + 0.01, cp.cy - hw * 0.58, cp.baseZ + 4.8),
      P(cp.cx + hw + 0.01, cp.cy + hw * 0.58, cp.baseZ + 4.8),
      P(cp.cx + hw + 0.01, cp.cy + hw * 0.58, cp.wallTopZ - 1.4),
      P(cp.cx + hw + 0.01, cp.cy - hw * 0.58, cp.wallTopZ - 1.4)
    ], '#2b1c10', INK, 0.85);

    // Шатровая крыша башенки
    const cap = hw + 0.05;
    const tip = P(cp.cx, cp.cy, cp.spireZ);
    const cBL = P(cp.cx - cap, cp.cy + cap, cp.wallTopZ - 0.5);
    const cBR = P(cp.cx + cap, cp.cy + cap, cp.wallTopZ - 0.5);
    const cTR = P(cp.cx + cap, cp.cy - cap, cp.wallTopZ - 0.5);
    const cTL = P(cp.cx - cap, cp.cy - cap, cp.wallTopZ - 0.5);
    poly(ctx, [cTL, cBL, tip], pal.roofLit, INK, 1.0);
    poly(ctx, [cBL, cBR, tip], pal.roofLit, INK, 1.1);
    poly(ctx, [cBR, cTR, tip], pal.roofDark, INK, 1.1);

    // Позолоченный обруч/корона купола на 2-м уровне
    if (L.tier >= 2) {
      seg(ctx, cBL, cBR, pal.gold, 2.0);
      seg(ctx, cBR, cTR, pal.gold, 2.0);
    }

    // Кованый шпиль башенки (на нём вращается флюгер-конь и реет вымпел)
    seg(ctx, tip, P(cp.cx, cp.cy, cp.flagTopZ), '#322b26', 1.7);
    const orb = P(cp.cx, cp.cy, cp.spireZ + 2.5);
    ctx.fillStyle = pal.gold;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(orb[0], orb[1], 2.5, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }

  // 5. Передний навес над стойлами (+y): деревянные столбы, кормушки и черепичный козырёк
  function drawStallPorch(ctx, P, L) {
    const pr = L.porch;
    const pal = L.pal;

    // 4 дубовых столба, поддерживающих навес стойл
    const postXs = [pr.x0 + 0.04, -0.54, -0.06, pr.x1 - 0.04];
    for (let i = 0; i < postXs.length; i++) {
      const px = postXs[i];
      seg(ctx, P(px, pr.y1, 0), P(px, pr.y1, pr.hFront), pal.timber, 2.3);
      // Косые подкосы к балке
      seg(ctx, P(px, pr.y1, pr.hFront - 3.6), P(px, pr.y1 - 0.12, pr.hFront + 1.0), pal.timberLight, 1.2);
    }
    // Горизонтальная балка по краю навеса
    seg(ctx, P(pr.x0, pr.y1, pr.hFront), P(pr.x1, pr.y1, pr.hFront), pal.timber, 2.4);

    // Черепичный козырёк навеса над стойлами
    poly(ctx, [
      P(pr.x0 - 0.02, pr.y0, pr.hBack),
      P(pr.x1 + 0.04, pr.y0, pr.hBack),
      P(pr.x1 + 0.04, pr.y1 + 0.05, pr.hFront - 0.6),
      P(pr.x0 - 0.02, pr.y1 + 0.05, pr.hFront - 0.6)
    ], pal.roofLit, INK, 1.2);

    // Ряды дранки на козырьке
    for (let r = 1; r <= 2; r++) {
      const f = r / 3;
      const ry = pr.y0 + (pr.y1 + 0.05 - pr.y0) * f;
      const rz = pr.hBack + (pr.hFront - 0.6 - pr.hBack) * f;
      seg(ctx, P(pr.x0, ry, rz), P(pr.x1 + 0.02, ry, rz), pal.shingleLine, 0.9);
    }

    // Лобовая доска навеса
    poly(ctx, [
      P(pr.x0 - 0.02, pr.y1 + 0.05, pr.hFront - 0.6),
      P(pr.x1 + 0.04, pr.y1 + 0.05, pr.hFront - 0.6),
      P(pr.x1 + 0.04, pr.y1 + 0.05, pr.hFront - 2.3),
      P(pr.x0 - 0.02, pr.y1 + 0.05, pr.hFront - 2.3)
    ], pal.timber, INK, 0.85);
  }

  // 6. Реквизит внутри загона: поилка с водой, стог сена, вилы, тележное колесо, коновязь
  function drawPaddockInteriorProps(ctx, P, L) {
    const tr = L.trough;
    const pal = L.pal;

    // --- ДЕРЕВЯННАЯ ПОИЛКА С ВОДОЙ ---
    const hw = tr.w * 0.5, hd = tr.d * 0.5;
    drawIsoBox(
      ctx, P,
      tr.x - hw, tr.x + hw, tr.y - hd, tr.y + hd,
      0, tr.h,
      '#4a3019', '#6e4724', '#85582e', 1.1
    );
    // Голубая вода внутри поилки
    poly(ctx, [
      P(tr.x - hw + 0.035, tr.y - hd + 0.028, tr.h - 0.4),
      P(tr.x + hw - 0.035, tr.y - hd + 0.028, tr.h - 0.4),
      P(tr.x + hw - 0.035, tr.y + hd - 0.028, tr.h - 0.4),
      P(tr.x - hw + 0.035, tr.y + hd - 0.028, tr.h - 0.4)
    ], '#4d8ec2', '#2f5f87', 0.8);

    // --- СТОГ СЕНА И ТЮКИ В ЛЕВОМ УГЛУ ЗАГОНА ---
    const hx = -0.82, hy = 0.70;
    const hp = P(hx, hy, 0);
    // Основание стога
    ctx.fillStyle = '#cfa23a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(hp[0], hp[1] - 2, 13.5, 7.2, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // Конус стога
    ctx.fillStyle = '#e5be54';
    ctx.beginPath();
    ctx.moveTo(hp[0] - 12.5, hp[1] - 2);
    ctx.quadraticCurveTo(hp[0] - 8, hp[1] - 16, hp[0], hp[1] - 18.5);
    ctx.quadraticCurveTo(hp[0] + 9, hp[1] - 15, hp[0] + 12.5, hp[1] - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Штрихи соломы
    seg(ctx, [hp[0] - 5, hp[1] - 11], [hp[0] - 8, hp[1] - 4], '#b88928', 0.9);
    seg(ctx, [hp[0] + 1, hp[1] - 13], [hp[0] + 3, hp[1] - 4], '#b88928', 0.9);
    seg(ctx, [hp[0] + 6, hp[1] - 9], [hp[0] + 8, hp[1] - 3], '#b88928', 0.9);

    // Прислонённые деревянные вилы
    seg(ctx, P(hx + 0.18, hy + 0.10, 0.5), P(hx + 0.04, hy + 0.02, 15.0), '#6b4725', 1.4);
    const ft = P(hx + 0.04, hy + 0.02, 15.0);
    ctx.strokeStyle = '#4a4a4d';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(ft[0] - 3, ft[1] - 3); ctx.lineTo(ft[0] - 1, ft[1] + 0.5);
    ctx.moveTo(ft[0], ft[1] - 3.6); ctx.lineTo(ft[0], ft[1] + 0.5);
    ctx.moveTo(ft[0] + 3, ft[1] - 3); ctx.lineTo(ft[0] + 1, ft[1] + 0.5);
    ctx.stroke();

    // Коновязь справа рядом с белым скакуном
    const tp = { x: L.tetheredSteed.x + 0.14, y: L.tetheredSteed.y - 0.16 };
    seg(ctx, P(tp.x, tp.y, 0), P(tp.x, tp.y, 9.5), pal.timber, 2.2);
    seg(ctx, P(tp.x - 0.10, tp.y - 0.05, 7.8), P(tp.x + 0.08, tp.y + 0.05, 7.8), pal.timberLight, 1.8);

    // Под стогом у подножия лебёдки — запасные тюки сена у +x стены
    drawIsoBox(ctx, P, L.barn.x1 + 0.16, L.barn.x1 + 0.36, L.barn.cy - 0.12, L.barn.cy + 0.08, 0, 4.8, '#ecc85d', '#c69834', '#dcb347', 0.95);
    seg(ctx, P(L.barn.x1 + 0.26, L.barn.cy - 0.12, 4.8), P(L.barn.x1 + 0.26, L.barn.cy + 0.08, 4.8), '#8a5d22', 0.9);
  }

  // Вспомогательный рисовальщик секции изгороди
  function drawFenceRunScaled(ctx, Pp, pal, xA, yA, xB, yB, posts, h, sc) {
    const s = sc || 1;
    for (let i = 0; i < posts; i++) {
      const f0 = i / posts;
      const f1 = (i + 1) / posts;
      const xa = xA + (xB - xA) * f0, ya = yA + (yB - yA) * f0;
      const xb = xA + (xB - xA) * f1, yb = yA + (yB - yA) * f1;
      seg(ctx, Pp(xa, ya, h * 0.42), Pp(xb, yb, h * 0.42), '#916439', 2.0 * s);
      seg(ctx, Pp(xa, ya, h * 0.42), Pp(xb, yb, h * 0.42), INK, Math.max(0.45, 0.55 * s));
      seg(ctx, Pp(xa, ya, h * 0.80), Pp(xb, yb, h * 0.80), '#9c6e40', 2.1 * s);
      seg(ctx, Pp(xa, ya, h * 0.80), Pp(xb, yb, h * 0.80), INK, Math.max(0.45, 0.55 * s));
    }
    for (let i = 0; i <= posts; i++) {
      const f = i / posts;
      const px = xA + (xB - xA) * f;
      const py = yA + (yB - yA) * f;
      seg(ctx, Pp(px, py, 0), Pp(px, py, h + 0.8), pal.timber, 2.7 * s);
      const topP = Pp(px, py, h + 1.0);
      ctx.fillStyle = '#a67646';
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(0.55, 0.7 * s);
      ctx.beginPath();
      ctx.arc(topP[0], topP[1], 1.5 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
  }

  // 7a. Задние секции изгороди загона (в статическом спрайте — позади лошадей)
  function drawPaddockBackFence(ctx, P, L) {
    const pad = L.paddock;
    const pal = L.pal;
    const h = pad.postH;

    // Левая боковая изгородь (x = pad.x0)
    drawFenceRunScaled(ctx, P, pal, pad.x0, pad.y0 + 0.04, pad.x0, pad.y1, 3, h, 1);
    // Правая изгородь — дальняя секция до ворот
    drawFenceRunScaled(ctx, P, pal, pad.x1, pad.y0 + 0.02, pad.x1, pad.gateY0, 1, h, 1);
    // Высокий воротный столб с кронштейном для фонаря
    seg(ctx, P(pad.x1, pad.gateY0, 0), P(pad.x1, pad.gateY0, h + 5.6), pal.timber, 3.0);
    seg(ctx, P(pad.x1, pad.gateY0, h + 4.8), P(pad.x1 + 0.08, pad.gateY0 - 0.02, h + 4.8), '#34302c', 1.4);
  }

  // 7b. Передняя изгородь, колесо и рыцарский щит (рисуются в drawAnim ПОВЕРХ лошадей в загоне)
  function drawPaddockFrontFenceAnim(ctx, P, L, bx, by, sc) {
    const pad = L.paddock;
    const pal = L.pal;
    const h = pad.postH;
    const Pp = function (x, y, z) { return P(bx + x * sc, by + y * sc, (z || 0) * sc); };

    // Передняя длинная изгородь (y = pad.y1)
    drawFenceRunScaled(ctx, Pp, pal, pad.x0, pad.y1, pad.x1, pad.y1, 5, h, sc);
    // Правая изгородь — ближняя секция после ворот
    drawFenceRunScaled(ctx, Pp, pal, pad.x1, pad.gateY1, pad.x1, pad.y1, 1, h, sc);

    // Прислонённое тележное колесо у передней изгороди
    const wp = Pp(-0.46, pad.y1 + 0.05, 4.4);
    ctx.strokeStyle = '#6c4524';
    ctx.lineWidth = Math.max(1.2, 1.9 * sc);
    ctx.beginPath();
    ctx.ellipse(wp[0], wp[1], 4.8 * sc, 5.4 * sc, 0.25, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(0.55, 0.7 * sc);
    ctx.stroke();
    for (let s = 0; s < 4; s++) {
      const a = s * Math.PI * 0.25 + 0.2;
      seg(
        ctx,
        [wp[0] - Math.cos(a) * 4.2 * sc, wp[1] - Math.sin(a) * 4.6 * sc],
        [wp[0] + Math.cos(a) * 4.2 * sc, wp[1] + Math.sin(a) * 4.6 * sc],
        '#7a502c',
        Math.max(0.65, 0.9 * sc)
      );
    }

    // На 2-м уровне — кавалерийский щит и турнирное копьё у входа в загон
    if (L.tier >= 2) {
      const lx = pad.x1 - 0.01, ly = pad.gateY1 + 0.06;
      seg(ctx, Pp(lx, ly, 0), Pp(lx + 0.06, ly - 0.04, 21.5), '#d8cfc0', Math.max(1.2, 2.0 * sc));
      seg(ctx, Pp(lx + 0.01, ly - 0.01, 4), Pp(lx + 0.05, ly - 0.03, 16), pal.accent, Math.max(0.85, 1.2 * sc));
      const tip = Pp(lx + 0.06, ly - 0.04, 24.0);
      const base = Pp(lx + 0.06, ly - 0.04, 20.5);
      poly(ctx, [[base[0] - 2 * sc, base[1]], [base[0] + 2 * sc, base[1]], tip], '#d7dfe6', INK, Math.max(0.65, 0.8 * sc));
      const sp = Pp(lx, ly, 7.2);
      poly(ctx, [
        [sp[0] - 4.2 * sc, sp[1] - 4.4 * sc],
        [sp[0] + 4.2 * sc, sp[1] - 4.4 * sc],
        [sp[0] + 3.6 * sc, sp[1] + 1.2 * sc],
        [sp[0], sp[1] + 5.2 * sc],
        [sp[0] - 3.6 * sc, sp[1] + 1.2 * sc]
      ], pal.accent, pal.gold, Math.max(0.85, 1.3 * sc));
      seg(ctx, [sp[0] - 2.6 * sc, sp[1] - 1.2 * sc], [sp[0], sp[1] + 1.5 * sc], pal.gold, Math.max(0.8, 1.2 * sc));
      seg(ctx, [sp[0] + 2.6 * sc, sp[1] - 1.2 * sc], [sp[0], sp[1] + 1.5 * sc], pal.gold, Math.max(0.8, 1.2 * sc));
    }
  }

  /* ======================== живые анимированные слои ======================== */

  // Хелпер: нарисовать выразительного изометрического коня в полный рост
  function drawAnimatedHorse(ctx, x, y, sc, opts) {
    const dir = opts.facing || 1;
    const coat = opts.coat || '#8c4e27';
    const mane = opts.mane || '#28170d';
    const walk = opts.walkPhase || 0;
    const isWalking = !!opts.isWalking;
    const bob = (opts.bodyBob || 0) * sc;
    const nod = opts.headNod || 0;
    const paw = opts.hoofPaw || 0;
    const tailSwing = opts.tailSwing || 0;
    const earTwitch = opts.earTwitch || 0;
    const barded = !!opts.barded;
    const blanket = !!opts.blanket;
    const accent = opts.accent || '#c23329';
    const gold = opts.gold || '#eab949';

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * sc, sc);

    // Мягкая тень под копытами
    ctx.fillStyle = 'rgba(26, 16, 8, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 1.2, 10.5, 4.2, 0, 0, TAU);
    ctx.fill();

    // Ноги (4 ноги с живым шагом или ударом переднего копыта)
    const swingA = isWalking ? Math.sin(walk) * 3.6 : 0;
    const swingB = isWalking ? Math.sin(walk + Math.PI) * 3.6 : 0;
    const liftA = isWalking ? Math.max(0, -Math.cos(walk)) * 2.1 : 0;
    const liftB = isWalking ? Math.max(0, -Math.cos(walk + Math.PI)) * 2.1 : 0;

    function drawLeg(hipX, hipY, footX, footY, dark) {
      ctx.strokeStyle = dark ? '#4d2b15' : coat;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo((hipX + footX) * 0.5 + 0.6, (hipY + footY) * 0.55);
      ctx.lineTo(footX, footY);
      ctx.stroke();
      // Копыто
      ctx.fillStyle = '#22150d';
      ctx.beginPath();
      ctx.ellipse(footX + 0.4, footY + 0.3, 1.5, 1.0, 0, 0, TAU);
      ctx.fill();
    }

    const by = -9.0 - bob;
    // Дальние ноги
    drawLeg(-5.2, by + 2.5, -5.8 + swingB, 0.5 - liftB, true);
    drawLeg(5.2, by + 2.2, 5.6 + swingA, 0.5 - liftA, true);

    // Развевающийся хвост
    ctx.strokeStyle = mane;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8.2, by - 0.5);
    ctx.quadraticCurveTo(
      -12.5 - tailSwing * 3.5, by + 2.2,
      -11.2 - tailSwing * 6.5, by + 7.2
    );
    ctx.stroke();

    // Туловище (круп и грудь)
    ctx.fillStyle = coat;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.ellipse(0, by, 8.6, 4.6, -0.05, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Ближние ноги
    drawLeg(-4.2, by + 2.8, -4.6 + swingA, 1.2 - liftA, false);
    const frontFootX = 6.2 + swingB + paw * 3.2;
    const frontFootY = 1.2 - liftB - paw * 3.4;
    drawLeg(5.8, by + 2.5, frontFootX, frontFootY, false);

    // Попона или рыцарский доспех-бардинг на 1–2 уровне
    if (barded) {
      poly(ctx, [
        [-8.2, by - 3.6], [7.8, by - 3.4], [8.5, by + 4.4],
        [4.2, by + 5.2], [0, by + 3.6], [-4.5, by + 5.2], [-8.8, by + 4.2]
      ], accent, gold, 1.05);
      // Золотой щиток на боку попоны
      ctx.fillStyle = gold;
      ctx.beginPath();
      ctx.arc(0, by + 0.6, 2.0, 0, TAU);
      ctx.fill();
    } else if (blanket) {
      poly(ctx, [
        [-4.2, by - 4.2], [4.2, by - 4.0], [3.6, by + 1.8], [-3.8, by + 1.8]
      ], accent, gold, 0.9);
    }

    // Шея и голова (поворачиваются по nod: > 0 — наклон вниз щипать сено/пить)
    ctx.save();
    ctx.translate(6.6, by - 1.6);
    ctx.rotate(nod * 0.72);

    // Шея
    poly(ctx, [
      [-1.8, 2.4], [1.6, 1.6], [4.2, -6.2], [1.0, -7.2]
    ], coat, INK, 0.95);

    // Грива вдоль гребня шеи
    ctx.strokeStyle = mane;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(0.8, -6.8);
    ctx.quadraticCurveTo(-1.2, -2.5, -1.6, 1.6);
    ctx.stroke();

    // Голова и морда
    poly(ctx, [
      [1.2, -7.4], [4.4, -7.6], [7.8, -4.2], [6.6, -2.4], [3.2, -3.6], [1.0, -5.2]
    ], coat, INK, 0.95);

    // Белая проточина на морде и глаз
    ctx.fillStyle = '#1d120a';
    ctx.beginPath();
    ctx.arc(4.2, -5.8, 0.85, 0, TAU);
    ctx.fill();
    // Уздечка
    ctx.strokeStyle = barded ? gold : '#4a2b14';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(6.6, -3.4);
    ctx.lineTo(3.0, -6.8);
    ctx.stroke();

    // Уши (шевелятся от earTwitch)
    ctx.fillStyle = coat;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(1.8, -7.3);
    ctx.lineTo(1.2 - earTwitch * 2.0, -10.4);
    ctx.lineTo(3.1, -7.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Султан из перьев на боевом коне 2-го уровня
    if (barded) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.ellipse(2.6, -10.5, 2.8, 1.6, -0.4, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
    ctx.restore();
  }

  // Анимация 1: Лошади, выглядывающие из стойл строго ПОД передним навесом
  function drawStallHorsesAnim(ctx, P, L, bx, by, sc, stallStates) {
    const pr = L.porch;
    const pal = L.pal;
    const Pp = function (x, y, z) { return P(bx + x * sc, by + y * sc, (z || 0) * sc); };

    for (let i = 0; i < stallStates.length; i++) {
      const stState = stallStates[i];
      const st = L.stalls[stState.bayIndex];
      if (!st) continue;
      const base = Pp(st.x, st.y + 0.03, 8.2);

      ctx.save();
      ctx.translate(base[0], base[1]);
      ctx.scale(sc * 0.86, sc * 0.86);

      const dip = stState.headDip * 3.8;
      const munch = stState.munch;

      // Шея, выглядывающая из тёмного стойла
      poly(ctx, [
        [-3.0, 2.2], [2.2, 2.2], [1.4, -3.0 + dip * 0.45], [-2.5, -3.0 + dip * 0.45]
      ], st.coat, INK, 0.9);

      // Чёлка и грива
      ctx.strokeStyle = st.mane;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-2.4, -3.2 + dip * 0.5);
      ctx.lineTo(-3.2, 1.2);
      ctx.stroke();

      // Голова, вытянутая наружу (вниз-влево по +y)
      ctx.save();
      ctx.translate(-0.2, -3.0 + dip * 0.55);
      ctx.rotate(0.32 + stState.headDip * 0.36);

      poly(ctx, [
        [-2.0, -1.8], [2.0, -1.4], [4.9, 2.0 + munch * 0.35], [3.4, 3.6 + munch * 0.35], [-1.0, 1.8]
      ], st.coat, INK, 0.9);

      if (st.blaze) {
        seg(ctx, [1.0, -0.7], [3.8, 2.0], '#f2eadb', 1.1);
      }
      // Глаз
      ctx.fillStyle = '#1b1109';
      ctx.beginPath();
      ctx.arc(0.8, -0.2, 0.72, 0, TAU);
      ctx.fill();

      // Ухо
      ctx.fillStyle = st.coat;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(-1.3, -1.6); ctx.lineTo(-2.0 - stState.earFlick * 1.8, -4.0); ctx.lineTo(-0.2, -1.8);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Лёгкое облачко пара/дыхания из ноздрей
      if (stState.breathAlpha > 0.04) {
        const bp = stState.breathPhase;
        ctx.fillStyle = 'rgba(244, 240, 230, ' + stState.breathAlpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(5.5 + bp * 3.8, 3.0 - bp * 2.2, 1.2 + bp * 1.5, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();
    }

    // Передняя балка и черепичный край навеса — перекрывают верх стойл для честной глубины
    poly(ctx, [
      Pp(pr.x0 - 0.02, pr.y1 + 0.05, pr.hFront - 0.5),
      Pp(pr.x1 + 0.04, pr.y1 + 0.05, pr.hFront - 0.5),
      Pp(pr.x1 + 0.04, pr.y1 + 0.05, pr.hFront - 2.3),
      Pp(pr.x0 - 0.02, pr.y1 + 0.05, pr.hFront - 2.3)
    ], pal.timber, INK, Math.max(0.65, 0.85 * sc));
  }

  // Анимация 2: Лебёдка сеновала (вращающийся блок, канат и поднимаемый тюк сена)
  function drawHoistAnim(ctx, P, L, bx, by, sc, hst) {
    const h = L.hoist;
    const pulley = P(bx + h.pulleyX * sc, by + h.y * sc, h.pulleyZ * sc);
    const baleZ = h.baleMinZ + (h.baleMaxZ - h.baleMinZ) * hst.lift;
    const baleBase = P(bx + h.pulleyX * sc, by + h.y * sc, baleZ * sc);
    const swayPx = hst.ropeSway * sc;

    ctx.save();
    // Железная скоба и вращающееся колесо шкива
    const r = 3.2 * sc;
    ctx.fillStyle = '#5c4a38';
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(0.8, 1.05 * sc);
    ctx.beginPath();
    ctx.arc(pulley[0], pulley[1], r, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // Спицы колеса (вращаются по pulleyAngle)
    ctx.strokeStyle = '#d4b47c';
    ctx.lineWidth = Math.max(0.7, 0.95 * sc);
    for (let s = 0; s < 2; s++) {
      const a = hst.pulleyAngle + s * Math.PI * 0.5;
      ctx.beginPath();
      ctx.moveTo(pulley[0] - Math.cos(a) * r * 0.85, pulley[1] - Math.sin(a) * r * 0.85);
      ctx.lineTo(pulley[0] + Math.cos(a) * r * 0.85, pulley[1] + Math.sin(a) * r * 0.85);
      ctx.stroke();
    }

    // Трос от шкива вниз к крюку
    const hookX = baleBase[0] + swayPx;
    const hookY = baleBase[1] - 4.0 * sc;
    ctx.strokeStyle = '#8b6e42';
    ctx.lineWidth = Math.max(0.85, 1.2 * sc);
    ctx.beginPath();
    ctx.moveTo(pulley[0], pulley[1] + r * 0.6);
    ctx.lineTo(hookX, hookY);
    ctx.stroke();

    // Крюк лебёдки
    ctx.strokeStyle = '#2d2b2a';
    ctx.lineWidth = Math.max(0.9, 1.3 * sc);
    ctx.beginPath();
    ctx.arc(hookX, hookY + 1.5 * sc, 1.6 * sc, -0.4, Math.PI * 1.15);
    ctx.stroke();

    // Подвешенный золотистый тюк сена (когда поднимается)
    if (hst.hasBale) {
      ctx.save();
      ctx.translate(hookX, hookY + 5.0 * sc);
      ctx.rotate(hst.baleTilt);
      ctx.scale(sc, sc);
      // Основной объём тюка
      poly(ctx, [[-6.5, -2.8], [6.5, -2.8], [7.0, 3.2], [-7.0, 3.2]], '#e5be4f', INK, 1.0);
      poly(ctx, [[-6.5, -2.8], [-3.8, -5.2], [8.4, -5.2], [6.5, -2.8]], '#f2d26d', INK, 0.9);
      // Обвязка верёвкой
      seg(ctx, [-2.4, -4.6], [-2.4, 3.2], '#7c5324', 1.1);
      seg(ctx, [2.8, -4.6], [2.8, 3.2], '#7c5324', 1.1);
      ctx.restore();
    }
    ctx.restore();
  }

  // Анимация 3: Прогулка боевого коня в загоне
  function drawPaddockHorseAnim(ctx, P, L, bx, by, sc, hs) {
    const ph = L.paddockHorse;
    const hx = ph.xStart + (ph.xEnd - ph.xStart) * hs.u;
    const hy = ph.yMid + Math.sin(hs.u * Math.PI) * ph.yArc;
    const pt = P(bx + hx * sc, by + hy * sc, 0);
    drawAnimatedHorse(ctx, pt[0], pt[1], sc, {
      facing: hs.facing,
      coat: L.tier >= 2 ? '#783a1d' : '#95532a',
      mane: '#231309',
      walkPhase: hs.walkPhase,
      isWalking: hs.isWalking,
      bodyBob: hs.bodyBob,
      headNod: hs.headNod,
      hoofPaw: hs.hoofPaw,
      tailSwing: hs.tailSwing,
      earTwitch: hs.earTwitch,
      barded: ph.barded,
      blanket: ph.saddleBlanket,
      accent: L.pal.accent,
      gold: L.pal.gold
    });
  }

  // Анимация 4: Белый скакун на привязи и конюх, чистящий его щёткой
  function drawGroomAndSteedAnim(ctx, P, L, bx, by, sc, gs) {
    const st = L.tetheredSteed;
    const gr = L.groom;
    const sp = P(bx + st.x * sc, by + st.y * sc, 0);
    const gp = P(bx + gr.x * sc, by + gr.y * sc, 0);

    // Повод к коновязи
    const post = P(bx + (st.x + 0.14) * sc, by + (st.y - 0.16) * sc, 7.6 * sc);
    ctx.strokeStyle = '#6c4928';
    ctx.lineWidth = Math.max(0.75, 1.0 * sc);
    ctx.beginPath();
    ctx.moveTo(post[0], post[1]);
    ctx.quadraticCurveTo((post[0] + sp[0]) * 0.5, post[1] + 4.0 * sc, sp[0] - 6.0 * sc, sp[1] - 11.5 * sc);
    ctx.stroke();

    // Белый/серый скакун (стоит лицом влево к конюху)
    drawAnimatedHorse(ctx, sp[0], sp[1], sc * 0.94, {
      facing: -1,
      coat: st.coat,
      mane: st.mane,
      isWalking: false,
      bodyBob: Math.sin(gs.steedHeadNod * 2) * 0.25,
      headNod: gs.steedHeadNod,
      hoofPaw: gs.steedHoofLift,
      tailSwing: gs.steedTailSwing,
      blanket: L.tier >= 1,
      accent: '#345d9c',
      gold: L.pal.gold
    });

    // Конюх рядом со скакуном (ритмично чистит бок щёткой)
    ctx.save();
    ctx.translate(gp[0], gp[1]);
    ctx.scale(sc, sc);
    // Тень
    ctx.fillStyle = 'rgba(24, 15, 8, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 0.8, 4.2, 2.0, 0, 0, TAU);
    ctx.fill();
    // Ноги в сапогах
    seg(ctx, [-1.4, -4.5], [-1.8, 0.5], '#422c1b', 2.0);
    seg(ctx, [1.4, -4.5], [1.8, 0.5], '#422c1b', 2.0);
    // Туника и кожаный фартук
    const lean = gs.groomLean * 0.8;
    poly(ctx, [[-2.6, -4.2], [2.6, -4.2], [2.4 + lean, -10.8], [-2.4 + lean, -10.8]], '#52704a', INK, 0.9);
    poly(ctx, [[-1.6, -4.2], [1.6, -4.2], [1.4 + lean, -9.0], [-1.4 + lean, -9.0]], '#8c6137', INK, 0.7);
    // Голова и берет/шапка
    ctx.fillStyle = '#e7bd94';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(lean, -12.6, 2.3, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7c4824';
    ctx.beginPath();
    ctx.ellipse(lean, -14.2, 2.9, 1.3, -0.1, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // Рука со щёткой, движущаяся по боку коня
    const handX = 4.6 + gs.groomArm * 2.2;
    const handY = -9.6 + Math.abs(gs.groomArm) * 1.1;
    seg(ctx, [1.6 + lean, -9.8], [handX, handY], '#52704a', 1.8);
    ctx.fillStyle = '#b48042';
    ctx.fillRect(handX - 1.2, handY - 1.0, 2.6, 1.8);

    // Искорки/пылинки от чистки
    ctx.fillStyle = 'rgba(246, 232, 184, ' + gs.dustAlpha.toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(handX + 2.2, handY - 2.4, 1.1, 0, TAU);
    ctx.arc(handX + 0.5, handY - 3.6, 0.8, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Анимация 5: Флюгер-конь на куполе, развевающийся вымпел и настенные знамёна
  function drawVaneAndBannersAnim(ctx, P, L, bx, by, sc, vb) {
    const cp = L.cupola;
    const pal = L.pal;

    // 1. Вращающийся флюгер с силуэтом вздыбленного коня
    const vp = P(bx + cp.cx * sc, by + cp.cy * sc, cp.vaneZ * sc);
    ctx.save();
    ctx.translate(vp[0], vp[1]);
    const cosV = Math.cos(vb.vaneTurn);
    const dirScale = (cosV >= 0 ? 1 : -1) * Math.max(0.32, Math.abs(cosV));
    ctx.scale(dirScale * sc, sc);
    // Стрела флюгера
    seg(ctx, [-9.0, 0], [9.0, 0], '#2c241e', 1.5);
    poly(ctx, [[8.2, -2.0], [11.5, 0], [8.2, 2.0]], pal.gold, INK, 0.75);
    // Силуэт скачущего коня над стрелой
    poly(ctx, [
      [-5.5, -1.0], [-1.0, -3.5], [3.5, -3.2], [6.2, -6.5],
      [7.8, -5.8], [5.2, -1.2], [2.2, -0.6], [-2.5, -0.8]
    ], '#2f2722', pal.gold, 0.7);
    ctx.restore();

    // 2. Развевающийся кавалерийский вымпел (ласточкин хвост) на вершине шпиля
    const fp = P(bx + cp.cx * sc, by + cp.cy * sc, cp.flagTopZ * sc);
    ctx.save();
    ctx.translate(fp[0], fp[1]);
    ctx.scale(sc, sc);
    const len = 18.0 + L.tier * 3.5;
    const h = 5.4 + L.tier * 0.6;
    const w1 = Math.sin(vb.pennantWave) * 2.1;
    const w2 = Math.sin(vb.pennantWave - 1.3) * 2.8;
    const lift = vb.pennantLift * 0.45;
    ctx.fillStyle = pal.accent;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.45, w1 - lift, len, w2 - lift);
    ctx.lineTo(len * 0.78, h * 0.5 + w2 * 0.7 - lift);
    ctx.lineTo(len, h + w2 - lift);
    ctx.quadraticCurveTo(len * 0.45, h + w1 - lift, 0, h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Золотая полоса вдоль вымпела
    ctx.strokeStyle = pal.gold;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(1.2, h * 0.5);
    ctx.quadraticCurveTo(len * 0.42, h * 0.5 + w1 - lift, len * 0.72, h * 0.5 + w2 * 0.75 - lift);
    ctx.stroke();
    ctx.restore();

    // 3. Настенные знамёна у главных ворот (ярусы 1–2)
    for (let i = 0; i < L.wallBanners.length; i++) {
      const wb = L.wallBanners[i];
      const bp = P(bx + wb.x * sc, by + wb.y * sc, wb.z * sc);
      const sway = vb.wallBannerSway * (i === 0 ? 1 : -0.8) * sc;
      ctx.save();
      ctx.translate(bp[0], bp[1]);
      // Перекладина
      seg(ctx, [-3.4 * sc, 0], [3.4 * sc, 0], pal.gold, Math.max(0.9, 1.3 * sc));
      // Полотнище знамени
      poly(ctx, [
        [-2.8 * sc, 0.4 * sc],
        [2.8 * sc, 0.4 * sc],
        [2.8 * sc + sway, 9.8 * sc],
        [sway, 12.2 * sc],
        [-2.8 * sc + sway, 9.8 * sc]
      ], wb.col, INK, Math.max(0.75, 0.95 * sc));
      // Золотой знак подковы на знамени
      ctx.strokeStyle = wb.trim;
      ctx.lineWidth = Math.max(0.75, 1.0 * sc);
      ctx.beginPath();
      ctx.arc(sway * 0.45, 5.6 * sc, 1.6 * sc, Math.PI * 0.8, Math.PI * 2.2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Анимация 6: Фонари, мерцающий очаг кузнеца, дым из трубы и рябь на воде в поилке
  function drawLanternsTroughAndSmokeAnim(ctx, P, L, bx, by, sc, lts, env) {
    const nightBoost = (env && env.night) ? 0.25 : 0;

    // 1. Рябь и блики на воде в деревянной поилке
    const tr = L.trough;
    const wp = P(bx + tr.x * sc, by + tr.y * sc, (tr.h - 0.3) * sc);
    ctx.save();
    for (let i = 0; i < lts.ripples.length; i++) {
      const rp = lts.ripples[i];
      ctx.strokeStyle = 'rgba(225, 245, 255, ' + rp.alpha.toFixed(3) + ')';
      ctx.lineWidth = Math.max(0.65, 0.9 * sc);
      ctx.beginPath();
      ctx.ellipse(
        wp[0] + (i === 0 ? -2.2 : 2.5) * sc,
        wp[1] + (i === 0 ? -0.4 : 0.6) * sc,
        5.5 * rp.scale * sc,
        2.3 * rp.scale * sc,
        0.15, 0, TAU
      );
      ctx.stroke();
    }
    ctx.restore();

    // 2. Тлеющий отблеск кузнечного очага под левым навесом
    const ch = L.chimney;
    const hp = P(bx + ch.x * sc, by + (ch.y + 0.16) * sc, 6.8 * sc);
    const hr = 11.5 * sc;
    const hg = ctx.createRadialGradient(hp[0], hp[1], 0, hp[0], hp[1], hr);
    hg.addColorStop(0, 'rgba(255, 140, 40, ' + Math.min(0.85, lts.hearthGlow + nightBoost).toFixed(3) + ')');
    hg.addColorStop(1, 'rgba(255, 90, 20, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(hp[0], hp[1], hr, 0, TAU);
    ctx.fill();

    // 3. Лёгкий дымок из трубы кузнечного очага
    const smokeBase = P(bx + ch.x * sc, by + ch.y * sc, (ch.topZ + 1.0) * sc);
    ctx.save();
    for (let i = 0; i < lts.smokePuffs.length; i++) {
      const pf = lts.smokePuffs[i];
      if (pf.alpha <= 0.02) continue;
      const sx = smokeBase[0] + pf.dx * sc;
      const sy = smokeBase[1] + pf.dy * sc;
      const sr = pf.r * sc;
      const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
      sg.addColorStop(0, 'rgba(232, 228, 218, ' + pf.alpha.toFixed(3) + ')');
      sg.addColorStop(1, 'rgba(200, 196, 188, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // 4. Покачивающиеся тёплые кованые фонари у ворот конюшни и входа в загон
    for (let i = 0; i < L.lanterns.length; i++) {
      const ln = L.lanterns[i];
      const st = lts.lanterns[i];
      const top = P(bx + ln.x * sc, by + ln.y * sc, ln.z * sc);
      const lx = top[0] + st.sway * sc;
      const ly = top[1] + 3.6 * sc;

      ctx.save();
      // Кронштейн на стене
      const wall = P(bx + (ln.x + ln.armDx) * sc, by + ln.y * sc, ln.z * sc);
      seg(ctx, wall, top, '#312c28', Math.max(0.8, 1.2 * sc));
      // Тёплый ореол
      const grR = 12.5 * sc * st.flicker;
      const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, grR);
      lg.addColorStop(0, 'rgba(255, 212, 98, ' + Math.min(0.85, st.glow + nightBoost).toFixed(3) + ')');
      lg.addColorStop(1, 'rgba(255, 155, 35, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, grR, 0, TAU);
      ctx.fill();
      // Цепочка и корпус фонаря
      seg(ctx, top, [lx, ly - 2.2 * sc], INK, Math.max(0.7, 0.95 * sc));
      ctx.fillStyle = '#ffe582';
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(0.65, 0.9 * sc);
      ctx.beginPath();
      ctx.roundRect(lx - 1.9 * sc, ly - 2.1 * sc, 3.8 * sc, 4.5 * sc, 0.8 * sc);
      ctx.fill();
      ctx.stroke();
      // Крышечка и донышко
      ctx.fillStyle = '#3b3632';
      ctx.fillRect(lx - 2.4 * sc, ly - 2.9 * sc, 4.8 * sc, 1.1 * sc);
      ctx.fillRect(lx - 2.0 * sc, ly + 2.2 * sc, 4.0 * sc, 0.9 * sc);
      ctx.restore();
    }
  }

  /* ======================== публичная сборка спрайта и анимации ======================== */
  function build(tier, mat, helpers) {
    const P = helpers.P;
    const custom = helpers.custom;
    const L = getStableLayout(tier);
    const prims = [];

    // Строго возрастающий порядок глубины d = x + y:
    // 1. Земляной двор, мостовая, солома и трава (d = -2.4)
    prims.push(custom(-1.2, -1.2, 0, function (ctx) {
      drawCourtyard(ctx, P, L);
    }));

    // 2. Левый шорно-кузнечный навес с очагом и трубой (d = -1.7)
    prims.push(custom(-1.2, -0.5, 4, function (ctx) {
      drawTackShed(ctx, P, L);
    }));

    // 3. Главный корпус конюшни, стойла, крыша и башенка-фонарь (d = -0.6)
    prims.push(custom(-0.3, -0.3, 10, function (ctx) {
      drawBarnWalls(ctx, P, L);
      drawBarnRoofAndCupola(ctx, P, L);
    }));

    // 4. Передний навес над стойлами (d = +0.1)
    prims.push(custom(-0.1, 0.2, 14, function (ctx) {
      drawStallPorch(ctx, P, L);
    }));

    // 5. Внутренний реквизит загона: поилка, стог сена, вилы, коновязь (d = +0.8)
    prims.push(custom(0.3, 0.5, 16, function (ctx) {
      drawPaddockInteriorProps(ctx, P, L);
    }));

    // 6. Задние секции изгороди загона и высокий воротный столб (d = +1.7)
    prims.push(custom(0.8, 0.9, 20, function (ctx) {
      drawPaddockBackFence(ctx, P, L);
    }));

    return {
      prims: prims,
      flags: [],
      smoke: [],
      stables: [L],
      actors: []
    };
  }

  function drawAnim(ctx, L, bx, by, sc, t, P, env) {
    const phase = (bx || by) ? (((bx * 1.43 + by * 2.11) % 10) + 10) % 10 : 0;
    const tp = t + phase;

    const hoist = computeHoistState(tp);
    const pHorse = computePaddockHorseState(tp + 0.6);
    const stallHorses = computeStallHorsesState(tp + 0.3, L.tier);
    const groomSteed = computeGroomAndSteedState(tp + 1.1);
    const vaneBanners = computeVaneAndBannersState(tp);
    const lightsTrough = computeLanternsAndTroughState(tp);

    // 1. Лошади в стойлах строго под передним навесом
    drawStallHorsesAnim(ctx, P, L, bx, by, sc, stallHorses);

    // 2. Вода в поилке, дым и отблеск очага, фонари
    drawLanternsTroughAndSmokeAnim(ctx, P, L, bx, by, sc, lightsTrough, env);

    // 3. Боевой конь, прогуливающийся в загоне
    drawPaddockHorseAnim(ctx, P, L, bx, by, sc, pHorse);

    // 4. Привязанный белый скакун и конюх со щёткой
    drawGroomAndSteedAnim(ctx, P, L, bx, by, sc, groomSteed);

    // 5. Передняя деревянная изгородь, колесо и кавалерийский щит (поверх лошадей внутри загона)
    drawPaddockFrontFenceAnim(ctx, P, L, bx, by, sc);

    // 6. Лебёдка сеновала с поднимающимся тюком сена
    drawHoistAnim(ctx, P, L, bx, by, sc, hoist);

    // 7. Флюгер-конь на куполе, развевающийся вымпел и настенные знамёна
    drawVaneAndBannersAnim(ctx, P, L, bx, by, sc, vaneBanners);
  }

  return {
    getStableLayout: getStableLayout,
    computeHoistState: computeHoistState,
    computePaddockHorseState: computePaddockHorseState,
    computeStallHorsesState: computeStallHorsesState,
    computeGroomAndSteedState: computeGroomAndSteedState,
    computeVaneAndBannersState: computeVaneAndBannersState,
    computeLanternsAndTroughState: computeLanternsAndTroughState,
    build: build,
    drawAnim: drawAnim
  };
});
