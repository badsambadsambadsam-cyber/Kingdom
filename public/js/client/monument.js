/*
 * Королевства — детализированный и анимированный «Монумент» (Памятник славы).
 * Величественный ступенчатый мраморный подиум с мозаикой и лавровыми клумбами,
 * резной постамент с золотой скрижалью хроник и скульптурой героя-победителя с мечом
 * и знаменем, обрамлённый триумфальными колоннами на высших эпохах, четырьмя вечными
 * огнями в бронзовых чашах с живым пламенем, восходящим золотым сиянием и летописцем.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MonumentArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#23160d';

  function getMonumentLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));
    const step1H = 4.2;
    const step2H = 4.2 + t * 0.8;
    const pedH = 22.0 + t * 3.8;
    const statueBaseZ = step1H + step2H + pedH;
    const statueH = 33.0 + t * 4.0;

    // Ступенчатый мемориальный подиум
    const dais = {
      outer: 0.94,
      inner: 0.68,
      step1H: step1H,
      step2H: step2H,
      topZ: step1H + step2H
    };

    // Центральный резной пьедестал
    const pedestal = {
      hw: 0.30,
      baseZ: dais.topZ,
      h: pedH,
      topZ: statueBaseZ
    };

    // Героическая статуя на вершине
    const statue = {
      baseZ: statueBaseZ,
      h: statueH,
      peakZ: statueBaseZ + statueH
    };

    // 4 бронзовые чаши вечного огня по углам верхней террасы
    const braziers = [
      { x: -0.58, y: 0.58, z: dais.topZ + 9.2 },
      { x: 0.58, y: 0.58, z: dais.topZ + 9.2 },
      { x: 0.58, y: -0.58, z: dais.topZ + 9.2 },
      { x: -0.58, y: -0.58, z: dais.topZ + 9.2 }
    ];

    // Триумфальные колонны позади памятника (T1/T2)
    const columns = t >= 1 ? [
      { x: -0.58, y: -0.44, h: 30 + t * 6 },
      { x: 0.58, y: -0.44, h: 30 + t * 6 }
    ] : [];

    // Церемониальные штандарты-ленты
    const standards = [
      { x: -0.78, y: 0.10, topZ: dais.step1H + 30 + t * 4 },
      { x: 0.78, y: 0.10, topZ: dais.step1H + 30 + t * 4 }
    ];

    const palettes = [
      {
        marble: '#c8c1b2', marbleLit: '#dfd8ca', marbleDark: '#999284',
        statue: '#8c7e6a', statueLit: '#b0a18a', statueDark: '#5f5446',
        bronze: '#7c5d33', gold: '#d8aa3d', accent: '#a8342a', laurel: '#4d7f3e'
      },
      {
        marble: '#dbd5c7', marbleLit: '#efeae0', marbleDark: '#aba496',
        statue: '#c5a552', statueLit: '#e3c774', statueDark: '#876d2d',
        bronze: '#8a6838', gold: '#ecc04c', accent: '#be302a', laurel: '#4b8a42'
      },
      {
        marble: '#ebe6da', marbleLit: '#fbf8f0', marbleDark: '#bab4a6',
        statue: '#e7bc42', statueLit: '#ffe27c', statueDark: '#9e781d',
        bronze: '#9c7838', gold: '#ffda62', accent: '#cf2b2e', laurel: '#4d9646'
      }
    ];

    return {
      tier: t,
      pal: palettes[t],
      dais: dais,
      pedestal: pedestal,
      statue: statue,
      braziers: braziers,
      columns: columns,
      standards: standards
    };
  }

  // 1. Четыре вечных огня + искры
  function computeEternalFlames(t) {
    return [0, 1, 2, 3].map((i) => ({
      h: 7.2 + Math.sin(t * 10.2 + i * 1.9) * 2.1 + Math.sin(t * 15.8 + i * 3.1) * 0.9,
      sway: Math.sin(t * 6.8 + i * 1.6) * 1.4,
      glow: 0.75 + Math.sin(t * 8.6 + i * 2.2) * 0.18
    }));
  }

  // 2. Золотые лучи и восходящие частицы сияния вокруг статуи
  function computeRadianceMotes(t) {
    const motes = [];
    for (let i = 0; i < 6; i++) {
      const u = ((t * 0.32 + i / 6) % 1 + 1) % 1;
      const angle = i * 1.05 + t * 0.55;
      motes.push({
        u: u,
        ox: Math.cos(angle) * (0.34 + Math.sin(u * Math.PI) * 0.14),
        oy: Math.sin(angle) * 0.24,
        rise: u * 34,
        alpha: Math.sin(u * Math.PI) * 0.85,
        r: 1.4 + (1 - u) * 1.3
      });
    }
    return {
      haloPulse: 0.78 + Math.sin(t * 2.4) * 0.22,
      motes: motes
    };
  }

  // 3. Церемониальные штандарты и летописец у монумента
  function computeCeremonyMotion(t) {
    return {
      ribbonWave1: Math.sin(t * 3.6) * 2.2,
      ribbonWave2: Math.sin(t * 4.4 + 1.4) * 1.9,
      scholarBob: Math.sin(t * 2.0) * 0.65,
      scrollTilt: Math.sin(t * 1.6 + 0.4) * 1.1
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

  function drawBrazierStand(ctx, P, br, baseZ, pal) {
    const b0 = P(br.x, br.y, baseZ), b1 = P(br.x, br.y, br.z);
    ctx.strokeStyle = pal.bronze;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(b0[0] - 3.6, b0[1]); ctx.lineTo(b1[0], b1[1] + 2);
    ctx.moveTo(b0[0] + 3.6, b0[1]); ctx.lineTo(b1[0], b1[1] + 2);
    ctx.moveTo(b0[0], b0[1] + 1.4); ctx.lineTo(b1[0], b1[1] + 2);
    ctx.stroke();
    ctx.fillStyle = '#4e3b25';
    ctx.strokeStyle = pal.gold;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(b1[0], b1[1], 4.4, 2.4, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }

  function build(tier, mats, helpers) {
    const L = getMonumentLayout(tier);
    const P = helpers.P;
    const custom = helpers.custom;
    const pal = L.pal;
    const civCol = (mats && mats.accent) || pal.accent;
    const prims = [];

    // 1. Ступенчатый мраморный подиум с мозаикой и клумбами
    prims.push({
      d: -98, z: -2,
      draw: function (ctx) {
        const d = L.dais;
        // Внешний каменный цоколь
        poly(ctx, P, [[-d.outer, -d.outer, d.step1H], [d.outer, -d.outer, d.step1H], [d.outer, d.outer, d.step1H], [-d.outer, d.outer, d.step1H]], pal.marbleLit, INK, 1.05);
        poly(ctx, P, [[-d.outer, d.outer, 0], [d.outer, d.outer, 0], [d.outer, d.outer, d.step1H], [-d.outer, d.outer, d.step1H]], pal.marble, INK, 1.05);
        poly(ctx, P, [[d.outer, -d.outer, 0], [d.outer, d.outer, 0], [d.outer, d.outer, d.step1H], [d.outer, -d.outer, d.step1H]], pal.marbleDark, INK, 1.05);

        // Вторая ступень (верхняя терраса)
        poly(ctx, P, [[-d.inner, -d.inner, d.topZ], [d.inner, -d.inner, d.topZ], [d.inner, d.inner, d.topZ], [-d.inner, d.inner, d.topZ]], pal.marbleLit, INK, 1.05);
        poly(ctx, P, [[-d.inner, d.inner, d.step1H], [d.inner, d.inner, d.step1H], [d.inner, d.inner, d.topZ], [-d.inner, d.inner, d.topZ]], pal.marble, INK, 1.05);
        poly(ctx, P, [[d.inner, -d.inner, d.step1H], [d.inner, d.inner, d.step1H], [d.inner, d.inner, d.topZ], [d.inner, -d.inner, d.topZ]], pal.marbleDark, INK, 1.05);

        // Геометрическая золотая инкрустация на верхней террасе
        poly(ctx, P, [[0, -0.54, d.topZ + 0.15], [0.54, 0, d.topZ + 0.15], [0, 0.54, d.topZ + 0.15], [-0.54, 0, d.topZ + 0.15]], null, pal.gold, 1.25);

        // Парадные ступеньки спереди (+y)
        for (let s = 0; s < 3; s++) {
          const sy = d.outer + s * 0.08;
          const sz = d.step1H * (1 - (s + 1) / 3.4);
          poly(ctx, P, [[-0.32, sy, sz], [0.32, sy, sz], [0.32, sy + 0.08, sz], [-0.32, sy + 0.08, sz]], pal.marbleLit, INK, 0.7);
        }

        // Лавровые клумбы с цветами по бокам нижней террасы
        [[-0.78, -0.78], [0.78, -0.78], [-0.78, 0.78], [0.78, 0.78]].forEach((fl) => {
          const fc = P(fl[0], fl[1], d.step1H + 1.0);
          ctx.fillStyle = pal.laurel;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.ellipse(fc[0], fc[1], 7.0, 4.2, 0, 0, TAU);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffe56b';
          ctx.fillRect(fc[0] - 3, fc[1] - 1.5, 2, 2);
          ctx.fillStyle = '#e85b6d';
          ctx.fillRect(fc[0] + 1.5, fc[1] - 0.5, 2, 2);
        });
      }
    });

    // 2. Триумфальные задние колонны и лавровая арка (T1/T2)
    if (L.columns.length) {
      prims.push(custom(0, -0.44, 0, function (ctx) {
        const z0 = L.dais.topZ;
        L.columns.forEach((col) => {
          const r = 0.095;
          poly(ctx, P, [[col.x - r, col.y + r, z0], [col.x + r, col.y + r, z0], [col.x + r, col.y + r, z0 + col.h], [col.x - r, col.y + r, z0 + col.h]], pal.marbleLit, INK, 0.9);
          poly(ctx, P, [[col.x + r, col.y - r, z0], [col.x + r, col.y + r, z0], [col.x + r, col.y + r, z0 + col.h], [col.x + r, col.y - r, z0 + col.h]], pal.marbleDark, INK, 0.9);
          // Золотая капитель
          poly(ctx, P, [[col.x - r * 1.4, col.y - r * 1.4, z0 + col.h], [col.x + r * 1.4, col.y - r * 1.4, z0 + col.h], [col.x + r * 1.4, col.y + r * 1.4, z0 + col.h], [col.x - r * 1.4, col.y + r * 1.4, z0 + col.h]], pal.gold, INK, 0.85);
        });
        // На T2 — золочёная триумфальная перемычка-арка между колоннами
        if (L.tier >= 2) {
          const zTop = z0 + L.columns[0].h + 2;
          const a = P(L.columns[0].x, L.columns[0].y, zTop);
          const b = P(L.columns[1].x, L.columns[1].y, zTop);
          const midX = (a[0] + b[0]) * 0.5, midY = (a[1] + b[1]) * 0.5 - 14;
          ctx.strokeStyle = pal.marbleLit;
          ctx.lineWidth = 4.6;
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.quadraticCurveTo(midX, midY, b[0], b[1]);
          ctx.stroke();
          ctx.strokeStyle = pal.gold;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }));
    }

    // 3. Центральный постамент, золотая скрижаль и героическая статуя
    prims.push(custom(0, 0, 0, function (ctx) {
      const pd = L.pedestal;
      const st = L.statue;

      // Задние чаши огня
      drawBrazierStand(ctx, P, L.braziers[2], L.dais.topZ, pal);
      drawBrazierStand(ctx, P, L.braziers[3], L.dais.topZ, pal);

      // База постамента
      const bw = pd.hw + 0.08;
      poly(ctx, P, [[-bw, bw, pd.baseZ], [bw, bw, pd.baseZ], [bw, bw, pd.baseZ + 4.5], [-bw, bw, pd.baseZ + 4.5]], pal.marble, INK, 1.0);
      poly(ctx, P, [[bw, -bw, pd.baseZ], [bw, bw, pd.baseZ], [bw, bw, pd.baseZ + 4.5], [bw, -bw, pd.baseZ + 4.5]], pal.marbleDark, INK, 1.0);

      // Тело постамента
      poly(ctx, P, [[-pd.hw, -pd.hw, pd.topZ], [pd.hw, -pd.hw, pd.topZ], [pd.hw, pd.hw, pd.topZ], [-pd.hw, pd.hw, pd.topZ]], pal.marbleLit, INK, 1.0);
      poly(ctx, P, [[-pd.hw, pd.hw, pd.baseZ + 4.5], [pd.hw, pd.hw, pd.baseZ + 4.5], [pd.hw, pd.hw, pd.topZ], [-pd.hw, pd.hw, pd.topZ]], pal.marbleLit, INK, 1.1);
      poly(ctx, P, [[pd.hw, -pd.hw, pd.baseZ + 4.5], [pd.hw, pd.hw, pd.baseZ + 4.5], [pd.hw, pd.hw, pd.topZ], [pd.hw, -pd.hw, pd.topZ]], pal.marbleDark, INK, 1.1);

      // Золотая скрижаль хроник на передней грани постамента
      poly(ctx, P, [[-0.18, pd.hw + 0.015, pd.baseZ + 8.5], [0.18, pd.hw + 0.015, pd.baseZ + 8.5], [0.18, pd.hw + 0.015, pd.topZ - 4.0], [-0.18, pd.hw + 0.015, pd.topZ - 4.0]], pal.gold, INK, 0.85);
      // Карниз постамента
      seg(ctx, P, [-bw, bw, pd.topZ], [bw, bw, pd.topZ], pal.gold, 1.8);
      seg(ctx, P, [bw, -bw, pd.topZ], [bw, bw, pd.topZ], pal.gold, 1.8);

      // Скульптура героя-победителя с поднятым мечом и щитом
      const s0 = P(0, 0, st.baseZ);
      const sx = s0[0], sy = s0[1];
      // Развевающийся каменный/золотой плащ за спиной статуи
      ctx.fillStyle = pal.statueDark;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(sx - 2, sy - 24);
      ctx.quadraticCurveTo(sx - 15, sy - 14, sx - 12, sy - 2);
      ctx.lineTo(sx - 1, sy - 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Ноги и поножи
      ctx.fillStyle = pal.statue;
      ctx.beginPath();
      ctx.moveTo(sx - 5.5, sy - 1); ctx.lineTo(sx - 3.5, sy - 13); ctx.lineTo(sx - 0.5, sy - 13); ctx.lineTo(sx - 1.5, sy - 1);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sx + 1.5, sy - 1); ctx.lineTo(sx + 0.5, sy - 13); ctx.lineTo(sx + 3.8, sy - 13); ctx.lineTo(sx + 5.6, sy - 1);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Торс в доспехах
      ctx.fillStyle = pal.statueLit;
      ctx.beginPath();
      ctx.moveTo(sx - 6.2, sy - 24);
      ctx.lineTo(sx + 6.2, sy - 24);
      ctx.lineTo(sx + 4.2, sy - 12);
      ctx.lineTo(sx - 4.2, sy - 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Героический щит у левой руки
      ctx.fillStyle = pal.statue;
      ctx.beginPath();
      ctx.moveTo(sx - 11.0, sy - 20);
      ctx.lineTo(sx - 4.5, sy - 20);
      ctx.lineTo(sx - 4.5, sy - 11);
      ctx.quadraticCurveTo(sx - 7.8, sy - 7, sx - 11.0, sy - 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Голова в шлеме с гребнем
      ctx.fillStyle = pal.statueLit;
      ctx.beginPath();
      ctx.arc(sx, sy - 28.0, 4.0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = L.tier >= 1 ? civCol : pal.statueDark;
      ctx.beginPath();
      ctx.moveTo(sx - 2.0, sy - 32.0);
      ctx.quadraticCurveTo(sx - 7.5, sy - 35.5, sx - 9.0, sy - 28.0);
      ctx.quadraticCurveTo(sx - 4.0, sy - 30.0, sx + 2.0, sy - 31.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Поднятая правая рука с победным мечом к небу
      ctx.strokeStyle = pal.statueLit;
      ctx.lineWidth = 3.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx + 5.2, sy - 22.5);
      ctx.lineTo(sx + 10.2, sy - 31.0);
      ctx.stroke();
      // Клинок меча
      ctx.strokeStyle = '#fff5be';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(sx + 10.2, sy - 31.0);
      ctx.lineTo(sx + 12.8, sy - 46.0);
      ctx.stroke();
      ctx.strokeStyle = pal.gold;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx + 7.2, sy - 31.0);
      ctx.lineTo(sx + 13.4, sy - 31.4);
      ctx.stroke();

      // Флагштоки церемониальных штандартов
      L.standards.forEach((sd) => {
        seg(ctx, P, [sd.x, sd.y, L.dais.step1H], [sd.x, sd.y, sd.topZ], pal.gold, 1.5);
        const tp = P(sd.x, sd.y, sd.topZ);
        ctx.fillStyle = '#fff0a4';
        ctx.beginPath();
        ctx.arc(tp[0], tp[1], 1.8, 0, TAU);
        ctx.fill();
      });

      // Передние чаши огня
      drawBrazierStand(ctx, P, L.braziers[0], L.dais.topZ, pal);
      drawBrazierStand(ctx, P, L.braziers[1], L.dais.topZ, pal);
    }));

    return {
      prims: prims,
      monuments: [{ tier: L.tier, civ: civCol, layout: L }],
      flags: [],
      smoke: [],
      actors: []
    };
  }

  function drawAnim(ctx, mn, bx, by, sc, t, P) {
    const L = mn.layout;
    const pal = L.pal;
    const civCol = mn.civ || pal.accent;
    const flames = computeEternalFlames(t);
    const rad = computeRadianceMotes(t);
    const cer = computeCeremonyMotion(t);
    const pt = (lx, ly, lz) => P(bx + lx * sc, by + ly * sc, lz * sc);

    // 1. Тёплое золотое сияние и восходящие искорки вокруг статуи
    {
      const scPt = pt(0, 0, L.statue.baseZ + 22);
      const r = (24 + rad.haloPulse * 8) * sc;
      const gr = ctx.createRadialGradient(scPt[0], scPt[1], 0, scPt[0], scPt[1], r);
      gr.addColorStop(0, 'rgba(255,228,120,' + (0.28 * rad.haloPulse).toFixed(3) + ')');
      gr.addColorStop(1, 'rgba(255,200,70,0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(scPt[0], scPt[1], r, 0, TAU);
      ctx.fill();

      rad.motes.forEach((m) => {
        const mp = pt(m.ox, m.oy, L.statue.baseZ + 4 + m.rise);
        ctx.fillStyle = 'rgba(255,244,172,' + m.alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(mp[0], mp[1], m.r * sc, 0, TAU);
        ctx.fill();
      });
    }

    // 2. Развевающиеся церемониальные штандарты по бокам
    L.standards.forEach((sd, idx) => {
      const p0 = pt(sd.x, sd.y, sd.topZ - 2.0);
      const wv = (idx === 0 ? cer.ribbonWave1 : cer.ribbonWave2) * sc;
      ctx.fillStyle = civCol;
      ctx.strokeStyle = pal.gold;
      ctx.lineWidth = 0.85 * sc;
      ctx.beginPath();
      ctx.moveTo(p0[0] - 2.4 * sc, p0[1]);
      ctx.lineTo(p0[0] + 2.4 * sc, p0[1]);
      ctx.quadraticCurveTo(p0[0] + 2.4 * sc + wv, p0[1] + 9.0 * sc, p0[0] + 1.8 * sc + wv * 1.2, p0[1] + 17.0 * sc);
      ctx.lineTo(p0[0] + wv * 0.9, p0[1] + 20.5 * sc);
      ctx.lineTo(p0[0] - 1.8 * sc + wv * 1.2, p0[1] + 17.0 * sc);
      ctx.quadraticCurveTo(p0[0] - 2.4 * sc + wv, p0[1] + 9.0 * sc, p0[0] - 2.4 * sc, p0[1]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // 3. Четыре вечных огня в бронзовых чашах
    L.braziers.forEach((br, idx) => {
      const fl = flames[idx];
      const fp = pt(br.x, br.y, br.z);
      const gr = ctx.createRadialGradient(fp[0], fp[1] - 4 * sc, 0, fp[0], fp[1] - 4 * sc, 15 * sc);
      gr.addColorStop(0, 'rgba(255,190,70,' + (0.46 * fl.glow).toFixed(3) + ')');
      gr.addColorStop(1, 'rgba(255,120,25,0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(fp[0], fp[1] - 4 * sc, 15 * sc, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ff8a20';
      ctx.beginPath();
      ctx.moveTo(fp[0] - 3.0 * sc, fp[1]);
      ctx.quadraticCurveTo(fp[0] + fl.sway * sc, fp[1] - fl.h * 1.45 * sc, fp[0] + 3.0 * sc, fp[1]);
      ctx.fill();
      ctx.fillStyle = '#ffec85';
      ctx.beginPath();
      ctx.moveTo(fp[0] - 1.5 * sc, fp[1]);
      ctx.quadraticCurveTo(fp[0] + fl.sway * 0.6 * sc, fp[1] - fl.h * 0.9 * sc, fp[0] + 1.5 * sc, fp[1]);
      ctx.fill();
    });

    // 4. Летописец со свитком у подножия монумента
    {
      const sp = pt(0.24, 0.92, 0.4);
      const s = sc * 0.92;
      const b = cer.scholarBob * s;
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(sp[0], sp[1] + 0.8 * s, 3.8 * s, 1.8 * s, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#f2ece0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.8 * s;
      ctx.beginPath();
      ctx.moveTo(sp[0] - 3.2 * s, sp[1]);
      ctx.lineTo(sp[0] - 2.2 * s, sp[1] - 11.5 * s + b);
      ctx.lineTo(sp[0] + 2.2 * s, sp[1] - 11.5 * s + b);
      ctx.lineTo(sp[0] + 3.2 * s, sp[1]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Голова
      ctx.fillStyle = '#f0c49a';
      ctx.beginPath();
      ctx.arc(sp[0], sp[1] - 13.8 * s + b, 2.3 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
      // Свиток в руках
      ctx.fillStyle = '#f7e4b0';
      ctx.fillRect(sp[0] - 5.2 * s, sp[1] - 10.2 * s + cer.scrollTilt * s * 0.5, 4.0 * s, 2.4 * s);
    }
  }

  return {
    getMonumentLayout: getMonumentLayout,
    computeEternalFlames: computeEternalFlames,
    computeRadianceMotes: computeRadianceMotes,
    computeCeremonyMotion: computeCeremonyMotion,
    build: build,
    drawAnim: drawAnim
  };
});
