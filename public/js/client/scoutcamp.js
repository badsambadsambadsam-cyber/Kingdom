/*
 * Королевства — детализированный и анимированный «Лагерь разведчиков».
 * Бревенчатый штаб разведчиков под соломенной крышей с камуфляжными накидками,
 * сеткой и ветками, левый навес с картой и сидящим картографом, доска снаряжения,
 * резная вывеска с компасом и подзорной трубой, горящий факел и фонарь у полога входа,
 * костёр с котелком на треноге, верхняя дозорная вышка с часовым у подзорной трубы,
 * качающимися колоколами и знаменем с крылатым оком, правый навес с палаткой,
 * клетками с почтовыми голубями, двумя оседланными конями и сокольничим с соколом.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ScoutcampArt = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const INK = '#24140b';

  /* ======================== чистая геометрия и математика анимаций ======================== */
  function getScoutcampLayout(tier) {
    const t = Math.max(0, Math.min(2, tier || 0));
    const wallH = 25.0 + t * 1.4;
    const roofH = 14.5 + t * 1.0;

    // Основной бревенчатый штаб: длинный фасад смотрит на +y (вниз-влево), правое крыло на +x (вниз-вправо)
    const lodge = {
      x0: -0.78, x1: 0.42,
      y0: -0.48, y1: 0.42,
      wallH: wallH,
      roofH: roofH,
      peakZ: wallH + roofH,
      thatchX1: -0.02,
      deckX0: -0.10
    };
    lodge.cx = (lodge.x0 + lodge.x1) * 0.5;
    lodge.cy = (lodge.y0 + lodge.y1) * 0.5;

    // Левый картографический навес (-x сторона) — выше, чтобы полностью открывать настенную карту и стол
    const mapAwning = {
      x0: -1.52, x1: lodge.x0,
      y0: -0.10, y1: 0.52,
      postZ: 18.8 + t * 0.6,
      eaveZ: wallH - 0.6,
      tableX: -1.14, tableY: 0.30
    };

    // Верхняя дозорная вышка на правой половине крыши (+x, -y)
    const towerBaseZ = wallH + 0.5;
    const towerPlatZ = towerBaseZ + 17.0 + t * 1.4;
    const tower = {
      x0: -0.02, x1: 0.38,
      y0: -0.44, y1: -0.02,
      baseZ: towerBaseZ,
      platZ: towerPlatZ,
      railZ: towerPlatZ + 6.8,
      canopyZ: towerPlatZ + 22.0 + t * 0.8,
      flagX: 0.00, flagY: -0.42,
      flagBaseZ: towerPlatZ + 6.8,
      flagTopZ: towerPlatZ + 38.5 + t * 1.6
    };
    tower.cx = (tower.x0 + tower.x1) * 0.5;
    tower.cy = (tower.y0 + tower.y1) * 0.5;

    // Два колокола на дозорной вышке (бронзовый слева снаружи, железный справа)
    const bells = [
      { id: 'brass', x: tower.x0 - 0.16, y: tower.y0 - 0.02, z: tower.canopyZ - 1.5, col: '#d8a238', hi: '#f7d87c', rim: '#8f5f16' },
      { id: 'iron', x: tower.x1 + 0.11, y: tower.y0 + 0.14, z: tower.railZ + 4.8, col: '#848b92', hi: '#bcc4cc', rim: '#484e54' }
    ];

    // Правое лагерное крыло (+x сторона): высокий навес, оливковая палатка и клетки с голубями
    const rightWing = {
      x0: lodge.x1, x1: 0.98,
      y0: -0.34, y1: 0.34,
      hBack: wallH - 1.0,
      hFront: 17.6 + t * 0.5,
      tentX: 0.72, tentY: 0.24
    };

    // Две деревянные клетки с почтовыми голубями перед палаткой
    const cages = [
      { x: 0.72, y: 0.56, birdCol: '#f2f5f8', wingCol: '#cfd8e2', phase: 0.0 },
      { x: 0.92, y: 0.45, birdCol: '#b7c7dc', wingCol: '#8fa5c0', phase: 1.9 }
    ];

    // Вход, факел и подвесной фонарь (+y фасад)
    const door = { x: 0.11, y: lodge.y1, hw: 0.14, h: 13.8 };
    const torch = { x: door.x - door.hw - 0.08, y: lodge.y1 + 0.04, z: 11.4 };
    const lantern = { x: door.x + door.hw + 0.08, y: lodge.y1 + 0.04, z: 12.2 };

    // Костёр с треногой и котелком выдвинут вперёд, чтобы не перекрывать вход и фонарь
    const campfire = {
      x: 0.44, y: 0.78, z: 0,
      potZ: 5.0,
      apexZ: 15.6
    };

    // Два оседланных коня справа-сзади (+x, -y) — чётко разнесены
    const horses = [
      { id: 'chestnut', x: 1.28, y: -0.24, coat: '#9e5125', mane: '#2b160b', saddle: '#754624', blanket: '#5d6b38', phase: 0.0 },
      { id: 'dapple', x: 1.14, y: -0.58, coat: '#cfc3b0', mane: '#544a40', saddle: '#6b4222', blanket: '#6b5336', phase: 2.1 }
    ];

    // Три живых персонажа (как на референсе)
    const cartographer = { x: -1.14, y: 0.50, z: 0 };
    const lookout = { x: tower.cx + 0.04, y: tower.cy + 0.01, z: tower.platZ };
    const falconer = { x: 1.16, y: 0.36, z: 0 };

    return {
      tier: t,
      lodge: lodge,
      mapAwning: mapAwning,
      tower: tower,
      bells: bells,
      rightWing: rightWing,
      cages: cages,
      door: door,
      torch: torch,
      lantern: lantern,
      campfire: campfire,
      horses: horses,
      cartographer: cartographer,
      lookout: lookout,
      falconer: falconer
    };
  }

  function computeEyeFlagWave(t) {
    const samples = [];
    for (let i = 0; i <= 4; i++) {
      const u = i / 4;
      const dy = Math.sin(t * 4.4 - u * 3.1) * (2.3 * u) + Math.sin(t * 8.1 - u * 5.0) * (0.55 * u);
      const dx = -Math.abs(Math.sin(t * 2.7 - u * 2.0)) * (0.9 * u);
      samples.push({ u: u, dx: dx, dy: dy });
    }
    return {
      samples: samples,
      flutter: 0.5 + 0.5 * Math.sin(t * 4.6)
    };
  }

  function computeLookoutScan(t) {
    const pan = Math.sin(t * 0.72) * 0.42 + Math.sin(t * 1.55) * 0.08;
    const tilt = Math.sin(t * 0.48 + 0.7) * 0.10;
    const breath = Math.sin(t * 2.3) * 0.28;
    return { pan: pan, tilt: tilt, breath: breath };
  }

  function computeBellsSway(t) {
    // Лёгкий ветер + периодический короткий перезвон бронзового колокола
    const cycle = (t * 0.14) % 1;
    const chime = cycle > 0.78 ? Math.sin(((cycle - 0.78) / 0.22) * Math.PI) : 0;
    const brassAngle = Math.sin(t * 2.0) * 0.06 + Math.sin(t * 11.5) * 0.22 * chime;
    const ironAngle = Math.sin(t * 1.65 + 1.4) * 0.055 + Math.sin(t * 9.0 + 0.5) * 0.06 * chime;
    return { brassAngle: brassAngle, ironAngle: ironAngle, ringing: chime > 0.15 };
  }

  function computeTorchAndLantern(t) {
    const torchScale = 0.88 + Math.sin(t * 12.2) * 0.15 + Math.cos(t * 20.4) * 0.07;
    const torchLean = Math.sin(t * 8.4) * 0.95;
    const torchGlow = 0.78 + Math.sin(t * 10.6) * 0.18;
    const embers = [];
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.95 + i * 0.34) % 1;
      embers.push({
        dx: Math.sin(t * 4.2 + i * 2.1) * (1.2 + p * 2.0),
        dy: -p * 11.5,
        alpha: Math.max(0, 1 - p * 1.15),
        r: Math.max(0.4, (1 - p * 0.65) * 0.95)
      });
    }
    const lanternSway = Math.sin(t * 2.1 + 0.8) * 0.085;
    const lanternGlow = 0.84 + Math.sin(t * 6.5 + 1.2) * 0.13;
    return {
      torchScale: torchScale,
      torchLean: torchLean,
      torchGlow: torchGlow,
      embers: embers,
      lanternSway: lanternSway,
      lanternGlow: lanternGlow
    };
  }

  function computeCampfireState(t) {
    const flames = [];
    for (let i = 0; i < 3; i++) {
      flames.push({
        offset: (i - 1) * 1.8,
        height: 4.5 + Math.sin(t * 11.5 + i * 2.1) * 1.3 + Math.cos(t * 18.2 + i) * 0.45,
        lean: Math.sin(t * 7.8 + i * 1.7) * 0.9
      });
    }
    const steamPuffs = [];
    for (let i = 0; i < 4; i++) {
      const p = (t * 0.42 + i * 0.25) % 1;
      steamPuffs.push({
        dx: Math.sin(p * 4.5 + i * 1.6) * (1.2 + p * 2.6) + p * 1.8,
        dy: -p * 15.5,
        r: 1.4 + p * 3.1,
        alpha: Math.sin(p * Math.PI) * 0.46
      });
    }
    return {
      flames: flames,
      glow: 0.80 + Math.sin(t * 9.8) * 0.16,
      potSway: Math.sin(t * 1.9) * 0.045,
      steamPuffs: steamPuffs
    };
  }

  function computePigeonsState(t) {
    const makeBird = (ph) => {
      const flutterCycle = (t * 0.55 + ph) % 1;
      const flutter = flutterCycle > 0.72 ? Math.sin(((flutterCycle - 0.72) / 0.28) * Math.PI) : 0;
      const peck = Math.max(0, Math.sin(t * 3.2 + ph * 2.1));
      return {
        hop: Math.abs(Math.sin(t * 2.8 + ph)) * 0.55 + flutter * 0.9,
        headBob: peck * 0.8,
        wingLift: flutter * (0.6 + 0.4 * Math.abs(Math.sin(t * 26.0 + ph))),
        turn: Math.sin(t * 0.85 + ph) >= 0 ? 1 : -1
      };
    };
    return { cageA: makeBird(0.0), cageB: makeBird(1.9) };
  }

  function computeScoutHorsesIdle(t) {
    const one = (ph) => {
      const breath = Math.sin(t * 1.9 + ph) * 0.34;
      const headNod = Math.sin(t * 1.15 + ph) * 0.11 + Math.sin(t * 2.6 + ph) * 0.035;
      const tailSwish = Math.sin(t * 2.8 + ph * 1.4) * 0.24 + Math.sin(t * 6.2 + ph) * 0.06;
      const earFlick = Math.sin(t * 3.7 + ph * 2.3) > 0.82 ? 0.28 : 0;
      const hoofPhase = (t * 0.36 + ph * 0.3) % 1;
      const hoofLift = hoofPhase > 0.84 ? Math.sin(((hoofPhase - 0.84) / 0.16) * Math.PI) * 1.25 : 0;
      return { breath: breath, headNod: headNod, tailSwish: tailSwish, earFlick: earFlick, hoofLift: hoofLift };
    };
    return [one(0.0), one(2.1)];
  }

  function computeFalconerState(t) {
    const breath = Math.sin(t * 2.0) * 0.30;
    const armLift = Math.sin(t * 1.1) * 0.45;
    const capeSway = Math.sin(t * 2.4 + 0.6) * 0.75;
    const ruffleCycle = (t * 0.32) % 1;
    const wingSpread = ruffleCycle > 0.74 ? Math.sin(((ruffleCycle - 0.74) / 0.26) * Math.PI) : 0;
    const hawkHead = Math.sin(t * 1.85) * 0.35;
    return {
      breath: breath,
      armLift: armLift,
      capeSway: capeSway,
      wingSpread: wingSpread,
      hawkHead: hawkHead
    };
  }

  function computeCartographerState(t) {
    const breath = Math.sin(t * 2.1 + 1.1) * 0.25;
    const headScan = Math.sin(t * 1.25) * 0.65;
    const handWrite = Math.sin(t * 3.6) * 1.1;
    return { breath: breath, headScan: headScan, handWrite: handWrite };
  }

  function computeAwningFlutter(t) {
    return {
      leftWave: Math.sin(t * 2.9) * 0.85,
      rightWave: Math.sin(t * 3.3 + 1.2) * 0.95
    };
  }

  /* ======================== примитивы рисования ======================== */
  function drawPoly3(ctx, P, pts, fill, stroke, lw) {
    ctx.beginPath();
    pts.forEach((pt, i) => {
      const q = P(pt[0], pt[1], pt[2]);
      if (i === 0) ctx.moveTo(q[0], q[1]);
      else ctx.lineTo(q[0], q[1]);
    });
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 0.85; ctx.lineJoin = 'round'; ctx.stroke(); }
  }

  function drawLine3(ctx, P, a, b, stroke, lw) {
    const pa = P(a[0], a[1], a[2]);
    const pb = P(b[0], b[1], b[2]);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pa[0], pa[1]);
    ctx.lineTo(pb[0], pb[1]);
    ctx.stroke();
  }

  function drawLogPost3(ctx, P, a, b, width, colMain, colLight) {
    const pa = P(a[0], a[1], a[2]);
    const pb = P(b[0], b[1], b[2]);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK; ctx.lineWidth = width + 1.5;
    ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
    ctx.strokeStyle = colMain || '#7c4c26'; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
    ctx.strokeStyle = colLight || '#a46c3a'; ctx.lineWidth = Math.max(0.6, width * 0.35);
    ctx.beginPath(); ctx.moveTo(pa[0] - 0.5, pa[1]); ctx.lineTo(pb[0] - 0.5, pb[1]); ctx.stroke();
    ctx.restore();
  }

  function drawRopeLashing(ctx, P, x, y, z, r) {
    const q = P(x, y, z);
    const rr = r || 2.2;
    ctx.save();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.9; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(q[0] - rr, q[1] - rr * 0.65); ctx.lineTo(q[0] + rr, q[1] + rr * 0.65);
    ctx.moveTo(q[0] - rr, q[1] + rr * 0.65); ctx.lineTo(q[0] + rr, q[1] - rr * 0.65);
    ctx.stroke();
    ctx.strokeStyle = '#d3b074'; ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(q[0] - rr, q[1] - rr * 0.65); ctx.lineTo(q[0] + rr, q[1] + rr * 0.65);
    ctx.moveTo(q[0] - rr, q[1] + rr * 0.65); ctx.lineTo(q[0] + rr, q[1] - rr * 0.65);
    ctx.stroke();
    ctx.restore();
  }

  function drawCrate(ctx, P, cx, cy, z, w, d, h, col) {
    const hw = w * 0.5, hd = d * 0.5;
    const base = col || '#9d6b38';
    const side = '#7e5226';
    const top = '#ba864b';
    drawPoly3(ctx, P, [[cx - hw, cy + hd, z], [cx + hw, cy + hd, z], [cx + hw, cy + hd, z + h], [cx - hw, cy + hd, z + h]], base, INK, 0.78);
    drawPoly3(ctx, P, [[cx + hw, cy - hd, z], [cx + hw, cy + hd, z], [cx + hw, cy + hd, z + h], [cx + hw, cy - hd, z + h]], side, INK, 0.78);
    drawPoly3(ctx, P, [[cx - hw, cy - hd, z + h], [cx + hw, cy - hd, z + h], [cx + hw, cy + hd, z + h], [cx - hw, cy + hd, z + h]], top, INK, 0.78);
    // диагональные планки ящика
    drawLine3(ctx, P, [cx - hw + 0.02, cy + hd + 0.004, z + 0.6], [cx + hw - 0.02, cy + hd + 0.004, z + h - 0.6], '#5a3616', 0.8);
    drawLine3(ctx, P, [cx + hw + 0.004, cy - hd + 0.02, z + 0.6], [cx + hw + 0.004, cy + hd - 0.02, z + h - 0.6], '#4a2b10', 0.8);
    drawLine3(ctx, P, [cx - hw, cy, z + h + 0.02], [cx + hw, cy, z + h + 0.02], '#6d441e', 0.65);
  }

  function drawBarrel(ctx, P, cx, cy, z, scale) {
    const s = scale || 1;
    const p = P(cx, cy, z);
    const rx = 4.6 * s, h = 9.4 * s;
    ctx.save();
    ctx.fillStyle = 'rgba(20,12,4,0.22)';
    ctx.beginPath(); ctx.ellipse(p[0], p[1] + 0.6 * s, rx * 1.15, rx * 0.48, 0, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(p[0] - rx, p[1], p[0] + rx, p[1]);
    g.addColorStop(0, '#6a3e1c');
    g.addColorStop(0.35, '#a86b35');
    g.addColorStop(0.75, '#864f22');
    g.addColorStop(1, '#553013');
    ctx.fillStyle = g; ctx.strokeStyle = INK; ctx.lineWidth = 0.85 * s;
    ctx.beginPath();
    ctx.moveTo(p[0] - rx * 0.84, p[1] - h);
    ctx.quadraticCurveTo(p[0] - rx * 1.14, p[1] - h * 0.5, p[0] - rx * 0.86, p[1]);
    ctx.quadraticCurveTo(p[0], p[1] + rx * 0.45, p[0] + rx * 0.86, p[1]);
    ctx.quadraticCurveTo(p[0] + rx * 1.14, p[1] - h * 0.5, p[0] + rx * 0.84, p[1] - h);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // железные обручи
    ctx.strokeStyle = '#3b4147'; ctx.lineWidth = 1.25 * s;
    for (const f of [0.24, 0.72]) {
      ctx.beginPath();
      ctx.ellipse(p[0], p[1] - h * f, rx * 0.96, rx * 0.34, 0, 0.1, Math.PI - 0.1);
      ctx.stroke();
    }
    // крышка бочки
    ctx.fillStyle = '#bd8348'; ctx.strokeStyle = INK; ctx.lineWidth = 0.75 * s;
    ctx.beginPath(); ctx.ellipse(p[0], p[1] - h, rx * 0.84, rx * 0.35, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawRoundShield(ctx, P, x, y, z, scale) {
    const s = scale || 1;
    const c = P(x, y, z);
    ctx.save();
    ctx.translate(c[0], c[1]);
    ctx.scale(s, s);
    // деревянный овал с зелёной окраской и железным ободом
    ctx.fillStyle = '#5c7a38'; ctx.strokeStyle = INK; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.ellipse(0, 0, 4.6, 6.2, -0.16, 0, TAU); ctx.fill(); ctx.stroke();
    // широкая окантовка из светлого дерева/железа
    ctx.strokeStyle = '#b4925e'; ctx.lineWidth = 1.15;
    ctx.beginPath(); ctx.ellipse(0, 0, 3.6, 5.2, -0.16, 0, TAU); ctx.stroke();
    // декоративная полоса и умбон
    ctx.strokeStyle = '#8b6a3b'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(-3.2, -1.2); ctx.lineTo(3.2, 1.2); ctx.stroke();
    ctx.fillStyle = '#9aa4ad'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.arc(0, 0, 1.45, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawPlankWall(ctx, P, face, x0, x1, y0, y1, z0, z1, baseCol, plankCount) {
    const pts = face === 'y'
      ? [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]
      : [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]];
    drawPoly3(ctx, P, pts, baseCol, INK, 0.95);
    const tones = ['rgba(42,22,8,0.14)', 'rgba(255,220,165,0.08)', 'rgba(30,15,5,0.10)'];
    for (let i = 0; i < plankCount; i++) {
      const u0 = i / plankCount;
      const u1 = (i + 1) / plankCount;
      const tint = tones[i % tones.length];
      if (face === 'y') {
        const px0 = x0 + (x1 - x0) * u0, px1 = x0 + (x1 - x0) * u1;
        drawPoly3(ctx, P, [[px0, y1 + 0.002, z0], [px1, y1 + 0.002, z0], [px1, y1 + 0.002, z1], [px0, y1 + 0.002, z1]], tint, null, 0);
        if (i > 0) drawLine3(ctx, P, [px0, y1 + 0.004, z0], [px0, y1 + 0.004, z1], 'rgba(36,20,11,0.58)', 0.75);
      } else {
        const py0 = y0 + (y1 - y0) * u0, py1 = y0 + (y1 - y0) * u1;
        drawPoly3(ctx, P, [[x1 + 0.002, py0, z0], [x1 + 0.002, py1, z0], [x1 + 0.002, py1, z1], [x1 + 0.002, py0, z1]], tint, null, 0);
        if (i > 0) drawLine3(ctx, P, [x1 + 0.004, py0, z0], [x1 + 0.004, py0, z1], 'rgba(36,20,11,0.58)', 0.75);
      }
    }
  }

  function drawCamoTarp3(ctx, P, quad, baseCol, patchCol1, patchCol2) {
    drawPoly3(ctx, P, quad, baseCol, INK, 0.95);
    // Рисуем выразительные камуфляжные пятна внутри четырёхугольника через билинейную интерполяцию
    const lerpP = (u, v) => {
      const a0 = quad[0], a1 = quad[1], a2 = quad[2], a3 = quad[3];
      const bx0 = a0[0] + (a1[0] - a0[0]) * u, by0 = a0[1] + (a1[1] - a0[1]) * u, bz0 = a0[2] + (a1[2] - a0[2]) * u;
      const bx1 = a3[0] + (a2[0] - a3[0]) * u, by1 = a3[1] + (a2[1] - a3[1]) * u, bz1 = a3[2] + (a2[2] - a3[2]) * u;
      return P(bx0 + (bx1 - bx0) * v, by0 + (by1 - by0) * v, bz0 + (bz1 - bz0) * v);
    };
    const patches = [
      { col: patchCol1, pts: [[0.08, 0.18], [0.34, 0.10], [0.42, 0.42], [0.22, 0.56], [0.06, 0.44]] },
      { col: patchCol2, pts: [[0.46, 0.14], [0.76, 0.08], [0.84, 0.36], [0.64, 0.48], [0.48, 0.34]] },
      { col: patchCol1, pts: [[0.54, 0.54], [0.88, 0.46], [0.92, 0.80], [0.68, 0.88], [0.48, 0.74]] },
      { col: patchCol2, pts: [[0.14, 0.62], [0.42, 0.58], [0.46, 0.86], [0.18, 0.90]] }
    ];
    ctx.save();
    for (const pt of patches) {
      ctx.fillStyle = pt.col;
      ctx.beginPath();
      pt.pts.forEach((uv, idx) => {
        const q = lerpP(uv[0], uv[1]);
        if (idx === 0) ctx.moveTo(q[0], q[1]);
        else ctx.lineTo(q[0], q[1]);
      });
      ctx.closePath();
      ctx.fill();
    }
    // складки ткани и тёмная обводка
    ctx.strokeStyle = 'rgba(26,40,14,0.35)'; ctx.lineWidth = 0.75;
    for (const u of [0.32, 0.68]) {
      const q0 = lerpP(u, 0.05), q1 = lerpP(u, 0.95);
      ctx.beginPath(); ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q1[0], q1[1]); ctx.stroke();
    }
    ctx.restore();
    // Повторная обводка контура тента
    drawPoly3(ctx, P, quad, null, INK, 0.95);
  }

  function drawCargoNet3(ctx, P, quad, cols, rows) {
    const lerpP = (u, v) => {
      const a0 = quad[0], a1 = quad[1], a2 = quad[2], a3 = quad[3];
      const bx0 = a0[0] + (a1[0] - a0[0]) * u, by0 = a0[1] + (a1[1] - a0[1]) * u, bz0 = a0[2] + (a1[2] - a0[2]) * u;
      const bx1 = a3[0] + (a2[0] - a3[0]) * u, by1 = a3[1] + (a2[1] - a3[1]) * u, bz1 = a3[2] + (a2[2] - a3[2]) * u;
      return P(bx0 + (bx1 - bx0) * v, by0 + (by1 - by0) * v, bz0 + (bz1 - bz0) * v);
    };
    ctx.save();
    ctx.strokeStyle = '#3b2412';
    ctx.lineWidth = 0.85;
    for (let i = 0; i <= cols; i++) {
      const u = i / cols;
      const p0 = lerpP(u, 0), p1 = lerpP(u, 1);
      ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
    }
    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      const p0 = lerpP(0, v), p1 = lerpP(1, v);
      ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
    }
    ctx.restore();
  }

  function drawSignboard(ctx, P, x0, x1, y, z0, z1) {
    // деревянная вывеска над входом с компасом, подзорной трубой и отпечатками лап
    drawPoly3(ctx, P, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], '#c7975c', INK, 0.95);
    drawLine3(ctx, P, [x0 + 0.02, y + 0.005, (z0 + z1) * 0.5], [x1 - 0.02, y + 0.005, (z0 + z1) * 0.5], 'rgba(72,42,18,0.45)', 0.65);

    // 1. Компас слева
    const cmp = P(x0 + (x1 - x0) * 0.28, y + 0.015, (z0 + z1) * 0.50);
    ctx.save();
    ctx.fillStyle = '#e7cf9c'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(cmp[0], cmp[1], 3.3, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#7a4d1e'; ctx.lineWidth = 0.55;
    ctx.beginPath(); ctx.arc(cmp[0], cmp[1], 2.5, 0, TAU); ctx.stroke();
    // стрелка компаса (красно-синяя)
    ctx.fillStyle = '#c83424';
    ctx.beginPath(); ctx.moveTo(cmp[0], cmp[1] - 2.3); ctx.lineTo(cmp[0] + 0.9, cmp[1]); ctx.lineTo(cmp[0] - 0.9, cmp[1]); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2d4b73';
    ctx.beginPath(); ctx.moveTo(cmp[0], cmp[1] + 2.3); ctx.lineTo(cmp[0] + 0.9, cmp[1]); ctx.lineTo(cmp[0] - 0.9, cmp[1]); ctx.closePath(); ctx.fill();

    // 2. Подзорная труба справа (наклонно)
    const sp0 = P(x0 + (x1 - x0) * 0.52, y + 0.015, z0 + (z1 - z0) * 0.28);
    const sp1 = P(x0 + (x1 - x0) * 0.86, y + 0.015, z0 + (z1 - z0) * 0.72);
    ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sp0[0], sp0[1]); ctx.lineTo(sp1[0], sp1[1]); ctx.stroke();
    ctx.strokeStyle = '#b97b38'; ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.moveTo(sp0[0], sp0[1]); ctx.lineTo(sp1[0], sp1[1]); ctx.stroke();
    ctx.strokeStyle = '#e8c468'; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(sp0[0] + (sp1[0] - sp0[0]) * 0.6, sp0[1] + (sp1[1] - sp0[1]) * 0.6); ctx.lineTo(sp1[0], sp1[1]); ctx.stroke();

    // 3. Два тёмных отпечатка волчьих лап
    const paws = [
      P(x0 + (x1 - x0) * 0.56, y + 0.015, z0 + (z1 - z0) * 0.78),
      P(x0 + (x1 - x0) * 0.76, y + 0.015, z0 + (z1 - z0) * 0.22)
    ];
    ctx.fillStyle = '#4a2a12';
    for (const pw of paws) {
      ctx.beginPath(); ctx.arc(pw[0], pw[1], 0.9, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(pw[0] - 0.9, pw[1] - 1.0, 0.42, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(pw[0], pw[1] - 1.3, 0.42, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(pw[0] + 0.9, pw[1] - 1.0, 0.42, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  /* ======================== статичная архитектура лагеря ======================== */
  function buildScoutcamp(t, m, helpers) {
    const P = helpers.P;
    const custom = helpers.custom;
    const L = getScoutcampLayout(t);
    const B = L.lodge;
    const MA = L.mapAwning;
    const TW = L.tower;
    const RW = L.rightWing;
    const p = [];

    // 1. Органичная лесная поляна лагеря и падающая тень
    p.push({
      d: -99, z: -2, draw: function (ctx) {
        const c = P(0.02, 0.08, 0);
        const g = ctx.createRadialGradient(c[0], c[1], 16, c[0], c[1], 88);
        g.addColorStop(0, 'rgba(138,118,78,0.82)');
        g.addColorStop(0.62, 'rgba(118,128,74,0.52)');
        g.addColorStop(1, 'rgba(98,136,64,0)');
        ctx.save();
        ctx.translate(c[0], c[1]);
        ctx.scale(1.22, 0.56);
        ctx.translate(-c[0], -c[1]);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(c[0], c[1], 88, 0, TAU); ctx.fill();
        ctx.restore();

        // Мягкая тень под основным штабом и палаткой
        drawPoly3(ctx, P, [[B.x0 - 0.58, B.y0 + 0.10, 0], [B.x1 + 0.52, B.y0 + 0.06, 0], [B.x1 + 0.56, B.y1 + 0.24, 0], [B.x0 - 0.52, B.y1 + 0.24, 0]], 'rgba(18,14,6,0.22)');
      }
    });

    // 2. Левый картографический уголок под навесом: карта на стене, стол с картой, табурет, ящики
    p.push(custom(MA.x0 + 0.22, MA.y1 - 0.14, 0, function (ctx) {
      // Деревянный щит-стенка за картографическим столом
      drawPlankWall(ctx, P, 'y', MA.x0 + 0.08, B.x0 + 0.02, MA.y0, MA.y0 + 0.12, 0, MA.postZ + 1.0, '#78502e', 5);
      // Большая карта в деревянной раме
      const mx0 = MA.x0 + 0.14, mx1 = B.x0 - 0.06, my = MA.y0 + 0.135;
      drawPoly3(ctx, P, [[mx0, my, 4.5], [mx1, my, 4.5], [mx1, my, 14.5], [mx0, my, 14.5]], '#6e4522', INK, 0.9);
      drawPoly3(ctx, P, [[mx0 + 0.03, my + 0.005, 5.3], [mx1 - 0.03, my + 0.005, 5.3], [mx1 - 0.03, my + 0.005, 13.7], [mx0 + 0.03, my + 0.005, 13.7]], '#e7d5a8', '#5c3b1c', 0.65);
      // Зелёные леса и пунктирный красный маршрут на карте
      drawPoly3(ctx, P, [[mx0 + 0.08, my + 0.01, 6.2], [mx0 + 0.24, my + 0.01, 6.5], [mx0 + 0.22, my + 0.01, 9.8], [mx0 + 0.09, my + 0.01, 9.2]], 'rgba(122,158,82,0.72)', null, 0);
      drawPoly3(ctx, P, [[mx0 + 0.30, my + 0.01, 9.2], [mx1 - 0.08, my + 0.01, 9.5], [mx1 - 0.10, my + 0.01, 12.6], [mx0 + 0.32, my + 0.01, 12.0]], 'rgba(116,148,76,0.68)', null, 0);
      ctx.save();
      ctx.strokeStyle = '#b93224'; ctx.lineWidth = 0.85; ctx.setLineDash([2.0, 1.5]);
      const mp0 = P(mx0 + 0.10, my + 0.012, 7.2);
      const mp1 = P(mx0 + 0.28, my + 0.012, 10.6);
      const mp2 = P(mx1 - 0.10, my + 0.012, 8.6);
      ctx.beginPath(); ctx.moveTo(mp0[0], mp0[1]); ctx.quadraticCurveTo(mp1[0], mp1[1], mp2[0], mp2[1]); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Стол картографа с развёрнутой картой, книгами и компасом
      const tx0 = MA.x0 + 0.16, tx1 = B.x0 - 0.10, ty0 = 0.16, ty1 = 0.42, th = 6.0;
      // 4 ножки стола
      for (const lx of [tx0 + 0.04, tx1 - 0.04]) {
        for (const ly of [ty0 + 0.03, ty1 - 0.03]) {
          drawLogPost3(ctx, P, [lx, ly, 0], [lx, ly, th], 1.35, '#6e431f', '#925d30');
        }
      }
      // столешница
      drawPoly3(ctx, P, [[tx0, ty1, th - 1.1], [tx1, ty1, th - 1.1], [tx1, ty1, th], [tx0, ty1, th]], '#7a4b24', INK, 0.75);
      drawPoly3(ctx, P, [[tx1, ty0, th - 1.1], [tx1, ty1, th - 1.1], [tx1, ty1, th], [tx1, ty0, th]], '#643c1c', INK, 0.75);
      drawPoly3(ctx, P, [[tx0, ty0, th], [tx1, ty0, th], [tx1, ty1, th], [tx0, ty1, th]], '#ab7641', INK, 0.85);
      // развёрнутый свиток карты на столе
      drawPoly3(ctx, P, [[tx0 + 0.08, ty0 + 0.05, th + 0.25], [tx1 - 0.12, ty0 + 0.05, th + 0.25], [tx1 - 0.12, ty1 - 0.04, th + 0.25], [tx0 + 0.08, ty1 - 0.04, th + 0.25]], '#efe0b8', '#6a4823', 0.65);
      drawLine3(ctx, P, [tx0 + 0.12, ty0 + 0.11, th + 0.3], [tx1 - 0.18, ty1 - 0.10, th + 0.3], '#c43a2b', 0.65);
      // стопка книг справа на столе
      drawPoly3(ctx, P, [[tx1 - 0.11, ty0 + 0.05, th + 0.2], [tx1 - 0.02, ty0 + 0.05, th + 0.2], [tx1 - 0.02, ty0 + 0.14, th + 0.2], [tx1 - 0.11, ty0 + 0.14, th + 0.2]], '#8c2d24', INK, 0.55);
      drawPoly3(ctx, P, [[tx1 - 0.10, ty0 + 0.06, th + 1.3], [tx1 - 0.03, ty0 + 0.06, th + 1.3], [tx1 - 0.03, ty0 + 0.13, th + 1.3], [tx1 - 0.10, ty0 + 0.13, th + 1.3]], '#3b6a42', INK, 0.55);

      // Деревянный табурет картографа (перед столом)
      const sx = L.cartographer.x, sy = L.cartographer.y;
      drawLogPost3(ctx, P, [sx - 0.04, sy + 0.03, 0], [sx - 0.03, sy + 0.02, 3.6], 1.0, '#6a401e', '#8e5a2e');
      drawLogPost3(ctx, P, [sx + 0.04, sy + 0.02, 0], [sx + 0.03, sy + 0.01, 3.6], 1.0, '#6a401e', '#8e5a2e');
      const seat = P(sx, sy, 3.8);
      ctx.fillStyle = '#9c6736'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.ellipse(seat[0], seat[1], 3.3, 1.7, 0, 0, TAU); ctx.fill(); ctx.stroke();

      // Два ящика слева у опорного столба
      drawCrate(ctx, P, MA.x0 - 0.08, MA.y1 - 0.12, 0, 0.22, 0.22, 6.2, '#a3713c');
      drawCrate(ctx, P, MA.x0 + 0.06, MA.y1 + 0.06, 0, 0.18, 0.18, 5.2, '#966534');
    }));

    // 3. Основной бревенчатый корпус штаба (+y и +x стены, доска снаряжения, вход, вывеска, снаряжение)
    p.push({
      d: B.cx + B.cy, z: 1, draw: function (ctx) {
        // Стены из грубых вертикальных досок
        drawPlankWall(ctx, P, 'y', B.x0, B.x1, B.y0, B.y1, 0, B.wallH, '#8b5d36', 11);
        drawPlankWall(ctx, P, 'x', B.x0, B.x1, B.y0, B.y1, 0, B.wallH, '#724927', 8);

        // Тёмный каменный/бревенчатый венец у земли
        drawPoly3(ctx, P, [[B.x0, B.y1 + 0.005, 0], [B.x1, B.y1 + 0.005, 0], [B.x1, B.y1 + 0.005, 2.2], [B.x0, B.y1 + 0.005, 2.2]], '#58371c', INK, 0.75);
        drawPoly3(ctx, P, [[B.x1 + 0.005, B.y0, 0], [B.x1 + 0.005, B.y1, 0], [B.x1 + 0.005, B.y1, 2.2], [B.x1 + 0.005, B.y0, 2.2]], '#472c15', INK, 0.75);

        // Мощный бревенчатый каркас фасада (+y) с верёвочными узлами
        drawLogPost3(ctx, P, [B.x0, B.y1 + 0.02, 0], [B.x0, B.y1 + 0.02, B.wallH + 0.5], 2.5, '#7c4c26', '#a46c3a');
        drawLogPost3(ctx, P, [-0.18, B.y1 + 0.02, 0], [-0.18, B.y1 + 0.02, B.wallH + 0.5], 2.4, '#7c4c26', '#a46c3a');
        drawLogPost3(ctx, P, [B.x1, B.y1 + 0.02, 0], [B.x1, B.y1 + 0.02, B.wallH + 0.5], 2.6, '#754621', '#9c6434');
        drawLogPost3(ctx, P, [B.x1 + 0.02, B.y0, 0], [B.x1 + 0.02, B.y0, B.wallH + 0.5], 2.3, '#693d1d', '#8c562c');
        // верхняя обвязка брёвен
        drawLogPost3(ctx, P, [B.x0 - 0.05, B.y1 + 0.025, B.wallH - 1.2], [B.x1 + 0.06, B.y1 + 0.025, B.wallH - 1.2], 2.4, '#835128', '#ab713d');
        drawLogPost3(ctx, P, [B.x1 + 0.025, B.y0 - 0.04, B.wallH - 1.2], [B.x1 + 0.025, B.y1 + 0.05, B.wallH - 1.2], 2.2, '#6d411f', '#925d30');
        // промежуточный брус над дверью и доской
        drawLogPost3(ctx, P, [B.x0, B.y1 + 0.02, 15.2], [B.x1, B.y1 + 0.02, 15.2], 1.7, '#754621', '#9c6434');
        drawRopeLashing(ctx, P, B.x0, B.y1 + 0.03, B.wallH - 1.2, 2.3);
        drawRopeLashing(ctx, P, -0.18, B.y1 + 0.03, B.wallH - 1.2, 2.3);
        drawRopeLashing(ctx, P, B.x1, B.y1 + 0.03, B.wallH - 1.2, 2.5);

        // -- Левый пролёт (+y): доска снаряжения, подзорная труба, верёвка, щит и две бочки --
        const gx0 = B.x0 + 0.08, gx1 = -0.26, gy = B.y1 + 0.015;
        drawPoly3(ctx, P, [[gx0, gy, 5.2], [gx1, gy, 5.2], [gx1, gy, 13.6], [gx0, gy, 13.6]], '#6b4221', INK, 0.85);
        drawPoly3(ctx, P, [[gx0 + 0.025, gy + 0.004, 5.9], [gx1 - 0.025, gy + 0.004, 5.9], [gx1 - 0.025, gy + 0.004, 12.9], [gx0 + 0.025, gy + 0.004, 12.9]], '#d8be92', '#5b391a', 0.6);
        // мини-снаряжение на доске (мешочек, кошка, схема узла)
        const gp1 = P(gx0 + 0.09, gy + 0.01, 8.8), gp2 = P(gx0 + 0.21, gy + 0.01, 9.6), gp3 = P(gx1 - 0.08, gy + 0.01, 8.6);
        ctx.fillStyle = '#8b5e34'; ctx.strokeStyle = INK; ctx.lineWidth = 0.55;
        ctx.beginPath(); ctx.arc(gp1[0], gp1[1], 1.8, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#4e545b'; ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.moveTo(gp2[0] - 2.0, gp2[1] - 1.4); ctx.lineTo(gp2[0] + 2.2, gp2[1] + 1.4); ctx.moveTo(gp2[0], gp2[1]); ctx.lineTo(gp2[0] - 1.2, gp2[1] + 2.2); ctx.stroke();
        ctx.fillStyle = '#5c6670';
        ctx.beginPath(); ctx.arc(gp3[0], gp3[1], 1.4, 0, TAU); ctx.fill();

        // Моток верёвки, висящий на столбе (-0.18)
        const rp = P(-0.20, B.y1 + 0.035, 11.4);
        ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(rp[0], rp[1], 2.1, 3.8, 0.1, 0, TAU); ctx.stroke();
        ctx.strokeStyle = '#cfa96c'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(rp[0], rp[1], 2.1, 3.8, 0.1, 0, TAU); ctx.stroke();

        // -- Входной пролёт (+y): полог из парусины и деревянная вывеска --
        const dr = L.door;
        // тёмный уютный проём двери
        drawPoly3(ctx, P, [[dr.x - dr.hw, B.y1 + 0.01, 0], [dr.x + dr.hw, B.y1 + 0.01, 0], [dr.x + dr.hw, B.y1 + 0.01, dr.h], [dr.x - dr.hw, B.y1 + 0.01, dr.h]], '#2c190d', INK, 0.9);
        // дощатый порог внутри
        drawPoly3(ctx, P, [[dr.x - dr.hw + 0.02, B.y1 + 0.012, 0], [dr.x + dr.hw - 0.02, B.y1 + 0.012, 0], [dr.x + dr.hw - 0.02, B.y1 + 0.012, 2.2], [dr.x - dr.hw + 0.02, B.y1 + 0.012, 2.2]], '#744b27', null, 0);
        // раздвинутые занавески-полог палаточного входа (левая и правая)
        drawPoly3(ctx, P, [
          [dr.x - dr.hw, B.y1 + 0.018, dr.h],
          [dr.x - 0.01, B.y1 + 0.018, dr.h],
          [dr.x - dr.hw + 0.06, B.y1 + 0.02, dr.h * 0.45],
          [dr.x - dr.hw + 0.03, B.y1 + 0.018, 0.4],
          [dr.x - dr.hw, B.y1 + 0.018, 0.2]
        ], '#b7986e', INK, 0.78);
        drawPoly3(ctx, P, [
          [dr.x + 0.01, B.y1 + 0.018, dr.h],
          [dr.x + dr.hw, B.y1 + 0.018, dr.h],
          [dr.x + dr.hw, B.y1 + 0.018, 0.2],
          [dr.x + dr.hw - 0.03, B.y1 + 0.018, 0.4],
          [dr.x + dr.hw - 0.06, B.y1 + 0.02, dr.h * 0.45]
        ], '#a88960', INK, 0.78);
        // перевязки полога
        drawLine3(ctx, P, [dr.x - dr.hw, B.y1 + 0.024, dr.h * 0.46], [dr.x - dr.hw + 0.07, B.y1 + 0.024, dr.h * 0.46], '#4d2e14', 1.1);
        drawLine3(ctx, P, [dr.x + dr.hw - 0.07, B.y1 + 0.024, dr.h * 0.46], [dr.x + dr.hw, B.y1 + 0.024, dr.h * 0.46], '#4d2e14', 1.1);

        // Деревянная вывеска над входом (компас + подзорная труба + лапы) — чётко видна под карнизом
        drawSignboard(ctx, P, dr.x - 0.22, dr.x + 0.22, B.y1 + 0.035, dr.h + 1.2, dr.h + 8.6);

        // Кронштейн факела слева от двери (живое пламя в drawAnim)
        const tr = L.torch;
        drawLogPost3(ctx, P, [tr.x, tr.y, tr.z - 4.4], [tr.x, tr.y, tr.z], 1.45, '#6b3e1b', '#8d582c');
        drawLine3(ctx, P, [tr.x, tr.y - 0.04, tr.z - 2.2], [tr.x, tr.y, tr.z - 2.2], '#2c3035', 1.2);

        // Щит и две дубовые бочки слева от входа
        drawRoundShield(ctx, P, -0.14, B.y1 + 0.06, 6.2, 0.92);
        drawBarrel(ctx, P, -0.34, B.y1 + 0.14, 0, 0.92);
        drawBarrel(ctx, P, -0.20, B.y1 + 0.10, 0, 0.84);

        // Второй круглый щит у правого угла входа (у костра)
        drawRoundShield(ctx, P, B.x1 - 0.04, B.y1 + 0.10, 6.6, 0.96);

        // -- Правая стена (+x): колчан со стрелами, сумка, бинокль и моток верёвки --
        const qv = P(B.x1 + 0.025, 0.28, 10.2);
        ctx.save();
        ctx.fillStyle = '#754422'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.roundRect(qv[0] - 1.6, qv[1] - 3.0, 3.2, 6.2, 0.8); ctx.fill(); ctx.stroke();
        // оперение стрел
        ctx.strokeStyle = '#efe5cf'; ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(qv[0] - 1.0, qv[1] - 3.0); ctx.lineTo(qv[0] - 1.4, qv[1] - 5.2);
        ctx.moveTo(qv[0], qv[1] - 3.0); ctx.lineTo(qv[0], qv[1] - 5.6);
        ctx.moveTo(qv[0] + 1.0, qv[1] - 3.0); ctx.lineTo(qv[0] + 1.3, qv[1] - 5.1);
        ctx.stroke();
        // кожаная сумка
        const bg = P(B.x1 + 0.025, 0.14, 9.6);
        ctx.fillStyle = '#8b5b2e'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.roundRect(bg[0] - 1.8, bg[1] - 2.0, 3.6, 4.2, 1.0); ctx.fill(); ctx.stroke();
        // бинокль
        const bn = P(B.x1 + 0.025, -0.02, 10.6);
        ctx.fillStyle = '#3a4046'; ctx.strokeStyle = INK; ctx.lineWidth = 0.6;
        ctx.fillRect(bn[0] - 1.8, bn[1] - 1.4, 1.5, 3.2);
        ctx.fillRect(bn[0] + 0.3, bn[1] - 1.4, 1.5, 3.2);
        ctx.strokeRect(bn[0] - 1.8, bn[1] - 1.4, 1.5, 3.2);
        ctx.strokeRect(bn[0] + 0.3, bn[1] - 1.4, 1.5, 3.2);
        ctx.restore();
      }
    });

    // 4. Правая дощатая площадка крыши + соломенная крыша с камуфляжем, сеткой и ветками
    p.push({
      d: B.cx + B.cy + 0.04, z: 2, draw: function (ctx) {
        const zDeck = B.wallH;
        // 4a. Дощатый настил крыши (правая половина под вышкой)
        drawPoly3(ctx, P, [[B.deckX0, B.y0 - 0.04, zDeck], [B.x1 + 0.06, B.y0 - 0.04, zDeck], [B.x1 + 0.06, B.y1 + 0.06, zDeck], [B.deckX0, B.y1 + 0.06, zDeck]], '#a87540', INK, 0.95);
        // доски настила
        for (let i = 1; i <= 5; i++) {
          const yy = B.y0 - 0.04 + (B.y1 + 0.06 - (B.y0 - 0.04)) * (i / 6);
          drawLine3(ctx, P, [B.deckX0, yy, zDeck + 0.03], [B.x1 + 0.06, yy, zDeck + 0.03], 'rgba(56,32,12,0.55)', 0.7);
        }
        // торец настила (+y и +x)
        drawPoly3(ctx, P, [[B.deckX0, B.y1 + 0.06, zDeck - 1.8], [B.x1 + 0.06, B.y1 + 0.06, zDeck - 1.8], [B.x1 + 0.06, B.y1 + 0.06, zDeck], [B.deckX0, B.y1 + 0.06, zDeck]], '#7d4f25', INK, 0.85);
        drawPoly3(ctx, P, [[B.x1 + 0.06, B.y0 - 0.04, zDeck - 1.8], [B.x1 + 0.06, B.y1 + 0.06, zDeck - 1.8], [B.x1 + 0.06, B.y1 + 0.06, zDeck], [B.x1 + 0.06, B.y0 - 0.04, zDeck]], '#683f1d', INK, 0.85);

        // 4b. Левая массивная соломенная крыша штаба (конёк вдоль x, передний скат на +y)
        const rx0 = B.x0 - 0.12, rx1 = B.thatchX1 + 0.06;
        const ry0 = B.y0 - 0.08, ry1 = B.y1 + 0.10, ryMid = (ry0 + ry1) * 0.5 - 0.04;
        const zEave = zDeck - 1.5, zRidge = B.peakZ;

        // Скрещённые рогатки конька на дальнем левом фронтоне (-x)
        drawLogPost3(ctx, P, [rx0 + 0.02, ryMid - 0.05, zRidge - 3.5], [rx0 - 0.03, ryMid + 0.10, zRidge + 6.5], 2.0, '#724420', '#9a6334');
        drawLogPost3(ctx, P, [rx0 + 0.02, ryMid + 0.05, zRidge - 3.5], [rx0 - 0.03, ryMid - 0.10, zRidge + 6.5], 2.0, '#724420', '#9a6334');

        // Задний скат соломы (-y)
        drawPoly3(ctx, P, [[rx0, ry0, zEave + 2.0], [rx1, ry0, zEave + 2.0], [rx1, ryMid, zRidge], [rx0, ryMid, zRidge]], '#b89448', INK, 0.9);
        // Правый треугольный фронтон соломы (+x)
        drawPoly3(ctx, P, [[rx1, ry0, zEave + 1.0], [rx1, ry1, zEave], [rx1, ryMid, zRidge]], '#8f6934', INK, 0.9);
        // Передний скат густой золотистой соломы (+y)
        drawPoly3(ctx, P, [[rx0, ryMid, zRidge], [rx1, ryMid, zRidge], [rx1, ry1, zEave], [rx0, ry1, zEave]], '#dfb960', INK, 0.95);

        // Лохматая бахрома соломы вдоль нижнего свеса и штрихи соломинок
        for (let i = 0; i < 14; i++) {
          const u = (i + 0.4) / 14;
          const sx = rx0 + (rx1 - rx0) * u;
          const jag = (i % 2 === 0 ? 1.6 : 0.7);
          drawLine3(ctx, P, [sx, ryMid + 0.06, zRidge - 1.2], [sx + 0.02, ry1 + 0.03, zEave - jag], i % 3 === 0 ? '#a87d2e' : '#c69a3f', 0.95);
        }
        // Тёмный срез толщины соломенного настила по краю
        for (let i = 0; i < 9; i++) {
          const u = i / 9;
          const sx = rx0 + (rx1 - rx0) * u;
          const q = P(sx, ry1 + 0.02, zEave - 0.6);
          ctx.fillStyle = '#c89e44'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.moveTo(q[0] - 2.6, q[1] - 1.2);
          ctx.lineTo(q[0] + 2.8, q[1] + 0.2);
          ctx.lineTo(q[0] + 0.4, q[1] + 2.6);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        }

        // Камуфляжная накидка поверх правой части соломенного ската
        drawCamoTarp3(ctx, P, [
          [rx0 + (rx1 - rx0) * 0.46, ryMid + 0.03, zRidge - 0.6],
          [rx1 - 0.04, ryMid + 0.02, zRidge - 0.5],
          [rx1 - 0.02, ry1 - 0.08, zEave + 2.2],
          [rx0 + (rx1 - rx0) * 0.52, ry1 - 0.14, zEave + 3.2]
        ], '#6c913b', '#4d6f28', '#83a948');

        // Коричневая маскировочная сетка поверх левой и правой частей крыши
        drawCargoNet3(ctx, P, [
          [rx0 + 0.04, ryMid - 0.02, zRidge + 0.2],
          [rx0 + (rx1 - rx0) * 0.44, ryMid - 0.02, zRidge + 0.2],
          [rx0 + (rx1 - rx0) * 0.40, ry1 - 0.14, zEave + 3.4],
          [rx0 + 0.02, ry1 - 0.10, zEave + 2.6]
        ], 5, 4);
        drawCargoNet3(ctx, P, [
          [rx0 + (rx1 - rx0) * 0.74, ryMid + 0.14, zRidge - 4.0],
          [rx1 + 0.01, ryMid + 0.12, zRidge - 3.6],
          [rx1 + 0.02, ry1 - 0.02, zEave + 0.6],
          [rx0 + (rx1 - rx0) * 0.72, ry1 - 0.02, zEave + 0.6]
        ], 4, 3);

        // Ветки и зелёные листья, воткнутые в солому для маскировки
        drawLine3(ctx, P, [rx0 + 0.34, ryMid - 0.02, zRidge + 0.6], [rx0 + 0.52, ryMid - 0.08, zRidge + 4.4], '#533318', 1.3);
        const leafPts = [
          [rx0 + 0.16, ryMid + 0.08, zRidge - 2.2],
          [rx0 + 0.30, ryMid + 0.14, zRidge - 3.4],
          [rx0 + 0.44, ryMid + 0.06, zRidge - 1.4],
          [rx0 + 0.58, ryMid + 0.18, zRidge - 4.2],
          [rx0 + 0.68, ryMid + 0.10, zRidge - 2.4]
        ];
        for (const lp of leafPts) {
          const q = P(lp[0], lp[1], lp[2]);
          ctx.fillStyle = '#5e8c32'; ctx.strokeStyle = INK; ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.ellipse(q[0] - 1.8, q[1], 2.4, 1.3, -0.4, 0, TAU); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#79a841';
          ctx.beginPath(); ctx.ellipse(q[0] + 1.8, q[1] - 0.6, 2.2, 1.2, 0.5, 0, TAU); ctx.fill(); ctx.stroke();
        }
      }
    });

    // 5. Левый камуфляжный навес над столом картографа (опорный столб с сумкой, полотнище, сетка)
    p.push({
      d: MA.x0 + MA.y1 + 0.7, z: 3, draw: function (ctx) {
        // Опорный столб слева с укосиной и кожаной сумкой
        const px = MA.x0 + 0.02, py = MA.y1 - 0.04;
        drawLogPost3(ctx, P, [px, py, 0], [px, py, MA.postZ + 1.5], 2.3, '#7c4c26', '#a46c3a');
        drawLogPost3(ctx, P, [px, py, MA.postZ - 3.8], [px + 0.18, py - 0.12, MA.postZ + 0.5], 1.4, '#6e421f', '#925d30');
        drawRopeLashing(ctx, P, px, py, MA.postZ + 0.4, 2.2);
        // Повешенная на столб кожаная сумка-планшетка
        const st = P(px - 0.02, py + 0.02, 7.6);
        ctx.save();
        ctx.strokeStyle = '#4e2f16'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(st[0] + 0.5, st[1] - 5.2); ctx.lineTo(st[0] - 1.2, st[1] - 1.2); ctx.stroke();
        ctx.fillStyle = '#996432'; ctx.strokeStyle = INK; ctx.lineWidth = 0.75;
        ctx.beginPath(); ctx.roundRect(st[0] - 3.0, st[1] - 1.4, 4.4, 4.6, 1.1); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#b47d44';
        ctx.beginPath(); ctx.roundRect(st[0] - 3.0, st[1] - 1.4, 4.4, 1.8, 0.8); ctx.fill(); ctx.stroke();
        ctx.restore();

        // Наклонный камуфляжный тент от свеса соломенной крыши к левому столбу
        const tarp = [
          [B.x0 - 0.04, MA.y0 - 0.02, MA.eaveZ - 0.2],
          [B.x0 - 0.02, B.y1 + 0.06, MA.eaveZ - 1.2],
          [px - 0.04, py + 0.06, MA.postZ - 0.4],
          [MA.x0 + 0.06, MA.y0 - 0.02, MA.postZ + 1.4]
        ];
        drawCamoTarp3(ctx, P, tarp, '#658c38', '#486a24', '#82aa49');
        // Маскировочная сетка поверх левого тента
        drawCargoNet3(ctx, P, [
          [B.x0 - 0.04, MA.y0 + 0.04, MA.eaveZ - 0.4],
          [B.x0 - 0.14, B.y1 - 0.06, MA.eaveZ - 1.8],
          [px + 0.22, py - 0.10, MA.postZ + 1.6],
          [MA.x0 + 0.28, MA.y0 + 0.04, MA.postZ + 2.8]
        ], 4, 3);
      }
    });

    // 6. Несущий бревенчатый каркас верхней дозорной вышки, лестница, настил и задние перила
    p.push({
      d: TW.cx + TW.cy + 0.20, z: 4, draw: function (ctx) {
        const z0 = TW.baseZ, zp = TW.platZ, zr = TW.railZ;
        // 4 несущих столба вышки
        const legs = [
          [TW.x0, TW.y0], [TW.x1, TW.y0], [TW.x0, TW.y1], [TW.x1, TW.y1]
        ];
        // Задние столбы и X-раскосы
        drawLogPost3(ctx, P, [legs[0][0], legs[0][1], z0], [legs[0][0], legs[0][1], TW.canopyZ], 2.0, '#6e421f', '#8e5a2e');
        drawLogPost3(ctx, P, [legs[1][0], legs[1][1], z0], [legs[1][0], legs[1][1], TW.canopyZ], 2.0, '#6e421f', '#8e5a2e');

        // X-раскосы на передней (+y) и правой (+x) гранях каркаса
        drawLogPost3(ctx, P, [TW.x0, TW.y1, z0 + 1.2], [TW.x1, TW.y1, zp - 1.5], 1.3, '#6d411f', '#925d30');
        drawLogPost3(ctx, P, [TW.x1, TW.y1, z0 + 1.2], [TW.x0, TW.y1, zp - 1.5], 1.3, '#6d411f', '#925d30');
        drawLogPost3(ctx, P, [TW.x1, TW.y0, z0 + 1.2], [TW.x1, TW.y1, zp - 1.5], 1.25, '#623a1a', '#855228');
        drawLogPost3(ctx, P, [TW.x1, TW.y1, z0 + 1.2], [TW.x1, TW.y0, zp - 1.5], 1.25, '#623a1a', '#855228');

        // Передние столбы вышки
        drawLogPost3(ctx, P, [legs[2][0], legs[2][1], z0], [legs[2][0], legs[2][1], zr + 1.5], 2.1, '#7c4c26', '#a46c3a');
        drawLogPost3(ctx, P, [legs[3][0], legs[3][1], z0], [legs[3][0], legs[3][1], TW.canopyZ - 1.5], 2.1, '#754621', '#9c6434');

        // Верёвочные узлы у основания
        drawRopeLashing(ctx, P, TW.x0, TW.y1, z0 + 1.2, 1.9);
        drawRopeLashing(ctx, P, TW.x1, TW.y1, z0 + 1.2, 1.9);
        drawRopeLashing(ctx, P, TW.x1, TW.y0, z0 + 1.2, 1.9);

        // Приставная верёвочно-деревянная лестница с правой стороны (+x)
        const ly0 = TW.cy - 0.08, ly1 = TW.cy + 0.08;
        const lxBot = TW.x1 + 0.07, lxTop = TW.x1 + 0.02;
        drawLogPost3(ctx, P, [lxBot, ly0, z0], [lxTop, ly0, zp + 0.5], 1.15, '#7a4b24', '#a06a38');
        drawLogPost3(ctx, P, [lxBot, ly1, z0], [lxTop, ly1, zp + 0.5], 1.15, '#7a4b24', '#a06a38');
        for (let r = 1; r <= 6; r++) {
          const u = r / 7;
          const rx = lxBot + (lxTop - lxBot) * u;
          const rz = z0 + (zp - z0) * u;
          drawLine3(ctx, P, [rx, ly0, rz], [rx, ly1, rz], '#a87542', 1.3);
        }

        // Верхняя дощатая площадка вышки
        drawPoly3(ctx, P, [[TW.x0 - 0.05, TW.y0 - 0.05, zp], [TW.x1 + 0.05, TW.y0 - 0.05, zp], [TW.x1 + 0.05, TW.y1 + 0.05, zp], [TW.x0 - 0.05, TW.y1 + 0.05, zp]], '#ad7a43', INK, 0.9);
        drawPoly3(ctx, P, [[TW.x0 - 0.05, TW.y1 + 0.05, zp - 1.8], [TW.x1 + 0.05, TW.y1 + 0.05, zp - 1.8], [TW.x1 + 0.05, TW.y1 + 0.05, zp], [TW.x0 - 0.05, TW.y1 + 0.05, zp]], '#7c4c26', INK, 0.85);
        drawPoly3(ctx, P, [[TW.x1 + 0.05, TW.y0 - 0.05, zp - 1.8], [TW.x1 + 0.05, TW.y1 + 0.05, zp - 1.8], [TW.x1 + 0.05, TW.y1 + 0.05, zp], [TW.x1 + 0.05, TW.y0 - 0.05, zp]], '#683f1d', INK, 0.85);

        // Задние перила вышки (-y и -x стороны — позади часового)
        drawLogPost3(ctx, P, [TW.x0 - 0.05, TW.y0 - 0.03, zr], [TW.x1 + 0.05, TW.y0 - 0.03, zr], 1.6, '#754621', '#9c6434');
        drawLogPost3(ctx, P, [TW.x0 - 0.05, TW.y0 - 0.03, zp + 3.6], [TW.x1 + 0.05, TW.y0 - 0.03, zp + 3.6], 1.2, '#6d411f', '#8e5a2e');
        drawLogPost3(ctx, P, [TW.x0 - 0.03, TW.y0 - 0.05, zr], [TW.x0 - 0.03, TW.y1 + 0.05, zr], 1.6, '#754621', '#9c6434');
        drawLogPost3(ctx, P, [TW.x0 - 0.03, TW.y0 - 0.05, zp + 3.6], [TW.x0 - 0.03, TW.y1 + 0.05, zp + 3.6], 1.2, '#6d411f', '#8e5a2e');
      }
    });

    // 7. Правое лагерное крыло: ящики, оливковая палатка, камуфляжный навес и коновязь
    p.push({
      d: RW.tentX + RW.tentY + 0.15, z: 2, draw: function (ctx) {
        // Ящик со скаткой спальника слева от палатки и ящик с припасами справа
        drawCrate(ctx, P, B.x1 + 0.12, 0.24, 0, 0.20, 0.18, 5.8, '#9b6a38');
        // свёрнутый спальный мешок
        const br = P(B.x1 + 0.24, 0.06, 6.2);
        ctx.fillStyle = '#5c6b3a'; ctx.strokeStyle = INK; ctx.lineWidth = 0.75;
        ctx.beginPath(); ctx.ellipse(br[0], br[1], 4.8, 2.2, -0.35, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#3b2511'; ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.moveTo(br[0] - 1.5, br[1] - 1.6); ctx.lineTo(br[0] - 0.5, br[1] + 1.8); ctx.moveTo(br[0] + 1.5, br[1] - 1.6); ctx.lineTo(br[0] + 2.4, br[1] + 1.6); ctx.stroke();

        // Ящик справа с припасами/камнями
        drawCrate(ctx, P, RW.x1 - 0.06, 0.04, 0, 0.20, 0.20, 5.2, '#966334');
        const stBox = P(RW.x1 - 0.06, 0.04, 5.6);
        ctx.fillStyle = '#8b8373'; ctx.strokeStyle = INK; ctx.lineWidth = 0.55;
        for (const ox of [-2.0, 0.2, 2.0]) {
          ctx.beginPath(); ctx.arc(stBox[0] + ox, stBox[1] - 0.5, 1.35, 0, TAU); ctx.fill(); ctx.stroke();
        }

        // Оливковая двускатная армейская палатка-шалаш (чётко видна под высоким правым навесом)
        const tx0 = RW.tentX - 0.22, tx1 = RW.tentX + 0.20;
        const ty0 = RW.tentY - 0.16, ty1 = RW.tentY + 0.20;
        const tRidge = 12.2;
        const tyMid = (ty0 + ty1) * 0.5;
        // правый скат палатки
        drawPoly3(ctx, P, [[tx0, tyMid, tRidge], [tx1, tyMid, tRidge], [tx1, ty1, 0], [tx0, ty1, 0]], '#b4b274', INK, 0.92);
        // левый/задний скат
        drawPoly3(ctx, P, [[tx0, ty0, 0], [tx1, ty0, 0], [tx1, tyMid, tRidge], [tx0, tyMid, tRidge]], '#93915a', INK, 0.88);
        // передний треугольный вход (+x сторона, направленный вперёд-влево)
        drawPoly3(ctx, P, [[tx0, ty0, 0], [tx0, ty1, 0], [tx0, tyMid, tRidge]], '#9fa065', INK, 0.88);
        // тёмный распахнутый вход в палатку на фронтоне (-x)
        drawPoly3(ctx, P, [[tx0 - 0.006, tyMid - 0.10, 0], [tx0 - 0.006, tyMid + 0.10, 0], [tx0 - 0.006, tyMid, tRidge - 1.6]], '#332e1e', INK, 0.72);
        // коньковый шест
        drawLine3(ctx, P, [tx0 - 0.04, tyMid, tRidge + 0.2], [tx1 + 0.04, tyMid, tRidge + 0.2], '#5e3b1b', 1.3);

        // Опорные шесты правого камуфляжного навеса
        drawLogPost3(ctx, P, [RW.x1 - 0.06, RW.y1 - 0.02, 0], [RW.x1 - 0.06, RW.y1 - 0.02, RW.hFront + 1.0], 1.9, '#7a4b24', '#a06a38');
        drawLogPost3(ctx, P, [RW.x1 - 0.04, RW.y0 + 0.04, 0], [RW.x1 - 0.04, RW.y0 + 0.04, RW.hFront + 1.8], 1.8, '#6e421f', '#925d30');
        drawRopeLashing(ctx, P, RW.x1 - 0.06, RW.y1 - 0.02, RW.hFront + 0.2, 1.8);

        // Наклонное камуфляжное полотнище правого навеса
        drawCamoTarp3(ctx, P, [
          [B.x1 + 0.02, RW.y0, RW.hBack],
          [RW.x1 + 0.04, RW.y0 - 0.02, RW.hFront + 1.4],
          [RW.x1 + 0.02, RW.y1 + 0.04, RW.hFront - 0.2],
          [B.x1 + 0.02, RW.y1 + 0.02, RW.hBack - 0.6]
        ], '#668d39', '#496b25', '#82aa49');

        // Коновязь справа у правого шеста (не перегораживает коней)
        drawLogPost3(ctx, P, [1.02, -0.26, 0], [1.02, -0.26, 9.2], 1.6, '#754621', '#9c6434');
        drawLogPost3(ctx, P, [1.02, -0.52, 0], [1.02, -0.52, 9.2], 1.6, '#754621', '#9c6434');
        drawLogPost3(ctx, P, [1.02, -0.54, 8.0], [1.02, -0.24, 8.0], 1.35, '#835128', '#ab713d');
        const hpRope = P(1.02, -0.28, 5.2);
        ctx.strokeStyle = INK; ctx.lineWidth = 1.9;
        ctx.beginPath(); ctx.ellipse(hpRope[0], hpRope[1], 1.7, 3.0, 0.15, 0, TAU); ctx.stroke();
        ctx.strokeStyle = '#d3b074'; ctx.lineWidth = 0.95;
        ctx.beginPath(); ctx.ellipse(hpRope[0], hpRope[1], 1.7, 3.0, 0.15, 0, TAU); ctx.stroke();
      }
    });

    // 8. Каменное кольцо кострища и обугленные поленья на земле (тренога, пламя и котелок — в drawAnim)
    p.push(custom(L.campfire.x, L.campfire.y, 0, function (ctx) {
      const cf = L.campfire;
      const c = P(cf.x, cf.y, 0);
      ctx.save();
      ctx.fillStyle = 'rgba(20,12,4,0.28)';
      ctx.beginPath(); ctx.ellipse(c[0], c[1] + 0.5, 9.0, 4.4, 0, 0, TAU); ctx.fill();
      // кольцо камней
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU;
        const sx = c[0] + Math.cos(a) * 6.8;
        const sy = c[1] + Math.sin(a) * 3.1;
        ctx.fillStyle = i % 2 === 0 ? '#8a8279' : '#736c64';
        ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.ellipse(sx, sy, 2.2, 1.45, a * 0.3, 0, TAU); ctx.fill(); ctx.stroke();
      }
      // дрова в центре
      ctx.strokeStyle = '#4e2f16'; ctx.lineWidth = 2.0; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(c[0] - 4.2, c[1] + 0.8); ctx.lineTo(c[0] + 4.2, c[1] - 0.8);
      ctx.moveTo(c[0] - 3.8, c[1] - 1.0); ctx.lineTo(c[0] + 3.8, c[1] + 1.0);
      ctx.stroke();
      ctx.restore();
    }));

    return {
      prims: p,
      smoke: [],
      flags: [],
      fire: [],
      scoutcamps: [L],
      actors: []
    };
  }

  /* ======================== живые анимированные элементы ======================== */
  function drawScoutHorsesAnim(ctx, P, bx, by, sc, t, L) {
    const idles = computeScoutHorsesIdle(t);
    // Сначала дальний серый конь (индекс 1), затем ближний гнедой (индекс 0)
    const order = [1, 0];
    for (const idx of order) {
      const h = L.horses[idx];
      const idle = idles[idx];
      const p = P(bx + h.x * sc, by + h.y * sc, 0);

      ctx.save();
      ctx.translate(p[0], p[1]);
      ctx.scale(sc * 0.88, sc * 0.88);

      // тень под конём
      ctx.fillStyle = 'rgba(20,12,4,0.22)';
      ctx.beginPath(); ctx.ellipse(0, 0.8, 9.6, 3.1, 0, 0, TAU); ctx.fill();

      // 4 ноги
      const legDark = idx === 0 ? '#5c2d12' : '#786e62';
      const legMain = idx === 0 ? '#85431e' : '#9c907f';
      const legs = [
        { x: -5.2, y: -0.2, lift: 0, col: legDark },
        { x: -3.4, y: 0.4, lift: 0, col: legMain },
        { x: 3.1, y: 0.4, lift: idle.hoofLift, col: legDark },
        { x: 5.0, y: 1.0, lift: 0, col: legMain }
      ];
      ctx.lineCap = 'round';
      for (const lg of legs) {
        ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(lg.x, -6.8); ctx.lineTo(lg.x + lg.lift * 0.3, lg.y - lg.lift); ctx.stroke();
        ctx.strokeStyle = lg.col; ctx.lineWidth = 1.35;
        ctx.beginPath(); ctx.moveTo(lg.x, -6.8); ctx.lineTo(lg.x + lg.lift * 0.3, lg.y - lg.lift); ctx.stroke();
        ctx.fillStyle = '#24140a';
        ctx.fillRect(lg.x - 1.0 + lg.lift * 0.3, lg.y - 1.0 - lg.lift, 2.0, 1.0);
      }

      ctx.translate(0, idle.breath);

      // хвост
      ctx.fillStyle = h.mane; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-6.4, -10.0);
      ctx.quadraticCurveTo(-9.6 - idle.tailSwish * 4.5, -6.5, -8.2 - idle.tailSwish * 6.5, -2.6);
      ctx.quadraticCurveTo(-6.8 - idle.tailSwish * 2.5, -5.0, -5.8, -8.8);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // корпус коня
      ctx.fillStyle = h.coat; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(0, -9.2, 6.9, 3.6, -0.05, 0, TAU);
      ctx.fill(); ctx.stroke();

      // попона и кожаное седло
      ctx.fillStyle = h.blanket; ctx.strokeStyle = INK; ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(-3.2, -12.2); ctx.lineTo(2.4, -12.4); ctx.lineTo(2.0, -7.8); ctx.lineTo(-2.8, -7.8); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = h.saddle;
      ctx.beginPath();
      ctx.moveTo(-2.4, -12.8); ctx.quadraticCurveTo(0, -11.4, 2.2, -12.9); ctx.lineTo(1.8, -10.0); ctx.lineTo(-2.0, -10.0); ctx.closePath();
      ctx.fill(); ctx.stroke();

      // шея и голова (кивают в такт дыханию)
      ctx.save();
      ctx.translate(4.8, -10.4);
      ctx.rotate(idle.headNod);
      ctx.fillStyle = h.coat; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-1.4, 1.6);
      ctx.lineTo(1.6, -5.6);
      ctx.lineTo(4.0, -4.8);
      ctx.lineTo(2.2, 2.0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // грива
      ctx.fillStyle = h.mane;
      ctx.beginPath();
      ctx.moveTo(-1.1, 0.2); ctx.lineTo(1.4, -5.6); ctx.lineTo(0.2, -5.8); ctx.lineTo(-2.1, -0.4); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // морда
      ctx.fillStyle = h.coat;
      ctx.beginPath();
      ctx.moveTo(1.6, -5.8); ctx.lineTo(5.8, -3.2); ctx.lineTo(5.0, -1.6); ctx.lineTo(1.8, -3.0); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // уздечка
      ctx.strokeStyle = '#3a2210'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(2.4, -4.6); ctx.lineTo(4.6, -2.8); ctx.moveTo(3.6, -2.5); ctx.lineTo(0.5, 0.4); ctx.stroke();
      // уши (подёргиваются)
      ctx.fillStyle = h.coat;
      ctx.beginPath();
      ctx.moveTo(1.6, -5.6); ctx.lineTo(1.8 - idle.earFlick * 2.0, -7.8); ctx.lineTo(2.8, -5.5); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // глаз
      ctx.fillStyle = '#18100a';
      ctx.beginPath(); ctx.arc(3.4, -4.3, 0.55, 0, TAU); ctx.fill();
      ctx.restore();

      ctx.restore();
    }
  }

  function drawCartographerAnim(ctx, P, bx, by, sc, t, L) {
    const cg = L.cartographer;
    const st = computeCartographerState(t);
    const p = P(bx + cg.x * sc, by + cg.y * sc, 0);

    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.scale(sc, sc);

    // сидящий вполоборота спиной к зрителю разведчик в зелёном плаще с капюшоном
    const bob = st.breath;
    // сапоги у ножек табурета
    ctx.fillStyle = '#4e311a'; ctx.strokeStyle = INK; ctx.lineWidth = 0.75;
    ctx.beginPath(); ctx.ellipse(-2.4, -0.8, 1.8, 1.1, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0.6, -0.4, 1.8, 1.1, 0, 0, TAU); ctx.fill(); ctx.stroke();
    // штаны
    ctx.fillStyle = '#6b5539';
    ctx.fillRect(-2.6, -4.6, 3.6, 3.8);

    // плащ драпируется с плеч до земли
    ctx.fillStyle = '#56782d'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-2.6, -11.4 + bob);
    ctx.quadraticCurveTo(2.8, -11.2 + bob, 4.6, -4.2);
    ctx.quadraticCurveTo(5.6, -1.2, 3.6, 0.4);
    ctx.quadraticCurveTo(0.8, 1.2, -1.2, -1.4);
    ctx.quadraticCurveTo(-3.4, -5.8, -2.6, -11.4 + bob);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // складка плаща
    ctx.strokeStyle = '#365018'; ctx.lineWidth = 0.75;
    ctx.beginPath(); ctx.moveTo(0.6, -9.8 + bob); ctx.quadraticCurveTo(2.2, -5.0, 2.8, -0.4); ctx.stroke();

    // рука на столе, водящая по карте
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-1.8, -9.2 + bob); ctx.lineTo(-5.0 + st.handWrite * 0.4, -8.4 + bob * 0.5); ctx.stroke();
    ctx.strokeStyle = '#4d6c26'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-1.8, -9.2 + bob); ctx.lineTo(-5.0 + st.handWrite * 0.4, -8.4 + bob * 0.5); ctx.stroke();
    // ладонь и уголок свитка
    ctx.fillStyle = '#f0c49a'; ctx.strokeStyle = INK; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.arc(-5.3 + st.handWrite * 0.4, -8.3 + bob * 0.5, 1.0, 0, TAU); ctx.fill(); ctx.stroke();

    // капюшон разведчика (слегка поворачивается, изучая карту)
    ctx.save();
    ctx.translate(-0.6 + st.headScan * 0.35, -13.2 + bob);
    ctx.fillStyle = '#5e8431'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-2.6, 1.6);
    ctx.quadraticCurveTo(-3.2, -2.8, 0.2, -3.0);
    ctx.quadraticCurveTo(3.2, -2.6, 3.6, 1.4);
    ctx.quadraticCurveTo(0.6, 2.4, -2.6, 1.6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  function drawTorchAndLanternAnim(ctx, P, bx, by, sc, t, L) {
    const st = computeTorchAndLantern(t);

    // 1. Настенный факел слева от двери
    const tr = L.torch;
    const tp = P(bx + tr.x * sc, by + tr.y * sc, tr.z * sc);
    ctx.save();
    // мягкое тёплое сияние факела
    const rT = (12.0 + st.torchGlow * 3.5) * sc;
    const grT = ctx.createRadialGradient(tp[0], tp[1] - 2.5 * sc, 0.5 * sc, tp[0], tp[1] - 2.5 * sc, rT);
    grT.addColorStop(0, 'rgba(255,220,100,' + (0.58 * st.torchGlow).toFixed(2) + ')');
    grT.addColorStop(0.45, 'rgba(255,130,30,' + (0.24 * st.torchGlow).toFixed(2) + ')');
    grT.addColorStop(1, 'rgba(255,80,10,0)');
    ctx.fillStyle = grT;
    ctx.beginPath(); ctx.arc(tp[0], tp[1] - 2.5 * sc, rT, 0, TAU); ctx.fill();

    // пламя (2 слоя)
    const fh = 7.4 * st.torchScale * sc;
    const lean = st.torchLean * sc;
    ctx.fillStyle = '#ff6a18'; ctx.strokeStyle = '#8b2408'; ctx.lineWidth = 0.55 * sc;
    ctx.beginPath();
    ctx.moveTo(tp[0] - 2.4 * sc, tp[1]);
    ctx.quadraticCurveTo(tp[0] - 2.2 * sc + lean * 0.4, tp[1] - fh * 0.55, tp[0] + lean, tp[1] - fh);
    ctx.quadraticCurveTo(tp[0] + 2.2 * sc + lean * 0.4, tp[1] - fh * 0.55, tp[0] + 2.4 * sc, tp[1]);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#ffe56e';
    ctx.beginPath();
    ctx.moveTo(tp[0] - 1.3 * sc, tp[1] - 0.3 * sc);
    ctx.quadraticCurveTo(tp[0] + lean * 0.5, tp[1] - fh * 0.72, tp[0] + 1.3 * sc, tp[1] - 0.3 * sc);
    ctx.closePath();
    ctx.fill();

    // взлетающие искры
    for (const em of st.embers) {
      ctx.fillStyle = 'rgba(255,215,100,' + em.alpha.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(tp[0] + em.dx * sc, tp[1] - 2.0 * sc + em.dy * sc, em.r * sc, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // 2. Подвесной латунный фонарь справа от двери
    const ln = L.lantern;
    const lp = P(bx + ln.x * sc, by + ln.y * sc, ln.z * sc);
    ctx.save();
    ctx.translate(lp[0], lp[1]);
    // кронштейн
    ctx.strokeStyle = '#2d3136'; ctx.lineWidth = 1.1 * sc;
    ctx.beginPath(); ctx.moveTo(-2.4 * sc, -1.2 * sc); ctx.lineTo(0, -1.2 * sc); ctx.lineTo(0, 0); ctx.stroke();

    ctx.rotate(st.lanternSway);
    const rL = (10.5 + st.lanternGlow * 2.6) * sc;
    const grL = ctx.createRadialGradient(0, 3.6 * sc, 0.4 * sc, 0, 3.6 * sc, rL);
    grL.addColorStop(0, 'rgba(255,232,126,' + (0.58 * st.lanternGlow).toFixed(2) + ')');
    grL.addColorStop(0.45, 'rgba(255,165,45,' + (0.22 * st.lanternGlow).toFixed(2) + ')');
    grL.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = grL;
    ctx.beginPath(); ctx.arc(0, 3.6 * sc, rL, 0, TAU); ctx.fill();

    // колпак фонаря
    ctx.fillStyle = '#434a52'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65 * sc;
    ctx.beginPath(); ctx.moveTo(-2.3 * sc, 1.5 * sc); ctx.lineTo(0, -0.3 * sc); ctx.lineTo(2.3 * sc, 1.5 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
    // светящееся стекло
    ctx.fillStyle = '#ffe985';
    ctx.beginPath(); ctx.roundRect(-1.8 * sc, 1.5 * sc, 3.6 * sc, 3.6 * sc, 0.6 * sc); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fffce0';
    ctx.beginPath(); ctx.arc(0, 3.3 * sc, 0.9 * sc, 0, TAU); ctx.fill();
    // дно фонаря
    ctx.fillStyle = '#3a4047';
    ctx.fillRect(-1.9 * sc, 5.0 * sc, 3.8 * sc, 0.85 * sc);
    ctx.restore();
  }

  function drawPigeonCagesAnim(ctx, P, bx, by, sc, t, L) {
    const pSt = computePigeonsState(t);
    const states = [pSt.cageB, pSt.cageA];
    const order = [1, 0]; // сначала дальняя правая, потом ближняя левая
    for (let k = 0; k < order.length; k++) {
      const idx = order[k];
      const cg = L.cages[idx];
      const st = states[k];
      const p = P(bx + cg.x * sc, by + cg.y * sc, 0);

      ctx.save();
      ctx.translate(p[0], p[1]);
      ctx.scale(sc * 0.84, sc * 0.84);

      // тень
      ctx.fillStyle = 'rgba(18,12,4,0.22)';
      ctx.beginPath(); ctx.ellipse(0, 0.6, 5.6, 2.4, 0, 0, TAU); ctx.fill();

      // основание клетки (деревянный ящичек)
      ctx.fillStyle = '#8b5a2c'; ctx.strokeStyle = INK; ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(-4.6, -0.6); ctx.lineTo(0, 1.6); ctx.lineTo(4.6, -0.6); ctx.lineTo(4.6, -2.2); ctx.lineTo(0, 0); ctx.lineTo(-4.6, -2.2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // внутренний пол клетки
      ctx.fillStyle = '#5c3c1e';
      ctx.beginPath();
      ctx.moveTo(-4.4, -2.2); ctx.lineTo(0, -4.2); ctx.lineTo(4.4, -2.2); ctx.lineTo(0, -0.1); ctx.closePath();
      ctx.fill();

      // задние прутья клетки
      ctx.strokeStyle = '#6d441e'; ctx.lineWidth = 0.65;
      for (const bxBar of [-3.6, -1.6, 0.4, 2.4, 3.8]) {
        ctx.beginPath(); ctx.moveTo(bxBar, -3.2); ctx.lineTo(bxBar, -9.2); ctx.stroke();
      }

      // ПОЧТОВЫЙ ГОЛУБЬ ВНУТРИ КЛЕТКИ (живой!)
      ctx.save();
      ctx.translate(0.2, -2.4 - st.hop);
      ctx.scale(st.turn, 1);
      // туловище голубя
      ctx.fillStyle = cg.birdCol; ctx.strokeStyle = INK; ctx.lineWidth = 0.65;
      ctx.beginPath(); ctx.ellipse(0, -1.4, 2.5, 1.7, -0.2, 0, TAU); ctx.fill(); ctx.stroke();
      // крыло (поднимается при взмахе)
      ctx.fillStyle = cg.wingCol;
      ctx.beginPath();
      ctx.ellipse(-0.5, -1.8 - st.wingLift * 1.4, 1.9, 1.0 + st.wingLift * 0.6, -0.45 - st.wingLift * 0.5, 0, TAU);
      ctx.fill(); ctx.stroke();
      // головка и клюв
      ctx.fillStyle = cg.birdCol;
      ctx.beginPath(); ctx.arc(2.0, -2.9 + st.headBob * 0.8, 1.15, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d99834';
      ctx.beginPath(); ctx.moveTo(2.9, -2.9 + st.headBob * 0.8); ctx.lineTo(4.1, -2.5 + st.headBob * 0.8); ctx.lineTo(2.9, -2.2 + st.headBob * 0.8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#18100a';
      ctx.beginPath(); ctx.arc(2.3, -3.1 + st.headBob * 0.8, 0.35, 0, TAU); ctx.fill();
      ctx.restore();

      // передние деревянные прутья и рама клетки
      ctx.strokeStyle = '#a8743e'; ctx.lineWidth = 0.85;
      for (const fxBar of [-4.4, -2.8, -1.2, 0, 1.4, 2.9, 4.4]) {
        const yBot = -2.2 + (1 - Math.abs(fxBar) / 4.4) * 2.1;
        ctx.beginPath(); ctx.moveTo(fxBar, yBot); ctx.lineTo(fxBar, yBot - 6.8); ctx.stroke();
      }
      // верхняя двускатная крышка клетки
      ctx.fillStyle = '#9e6b38'; ctx.strokeStyle = INK; ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(-4.8, -8.8); ctx.lineTo(0, -11.4); ctx.lineTo(4.8, -8.8); ctx.lineTo(0, -6.6); ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.restore();
    }
  }

  function drawCampfireAnim(ctx, P, bx, by, sc, t, L) {
    const cf = L.campfire;
    const st = computeCampfireState(t);
    const c = P(bx + cf.x * sc, by + cf.y * sc, 0);
    const apex = P(bx + cf.x * sc, by + cf.y * sc, cf.apexZ * sc);
    const legBack = P(bx + (cf.x - 0.14) * sc, by + (cf.y - 0.14) * sc, 0);
    const legL = P(bx + (cf.x - 0.18) * sc, by + (cf.y + 0.14) * sc, 0);
    const legR = P(bx + (cf.x + 0.20) * sc, by + (cf.y + 0.08) * sc, 0);

    ctx.save();
    // задняя жердь треноги
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6 * sc;
    ctx.beginPath(); ctx.moveTo(legBack[0], legBack[1]); ctx.lineTo(apex[0], apex[1]); ctx.stroke();
    ctx.strokeStyle = '#734520'; ctx.lineWidth = 1.4 * sc;
    ctx.beginPath(); ctx.moveTo(legBack[0], legBack[1]); ctx.lineTo(apex[0], apex[1]); ctx.stroke();

    // тёплое зарево костра
    const rF = (14.5 + st.glow * 3.0) * sc;
    const gr = ctx.createRadialGradient(c[0], c[1] - 2.0 * sc, 0.5 * sc, c[0], c[1] - 2.0 * sc, rF);
    gr.addColorStop(0, 'rgba(255,210,80,' + (0.55 * st.glow).toFixed(2) + ')');
    gr.addColorStop(0.5, 'rgba(255,115,25,' + (0.24 * st.glow).toFixed(2) + ')');
    gr.addColorStop(1, 'rgba(255,70,10,0)');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(c[0], c[1] - 2.0 * sc, rF, 0, TAU); ctx.fill();

    // языки пламени
    for (let i = 0; i < st.flames.length; i++) {
      const fl = st.flames[i];
      const fx = c[0] + fl.offset * sc;
      const fh = fl.height * sc;
      ctx.fillStyle = i === 1 ? '#ffe368' : '#ff6f1c';
      ctx.beginPath();
      ctx.moveTo(fx - 2.1 * sc, c[1]);
      ctx.quadraticCurveTo(fx + fl.lean * sc, c[1] - fh * 1.35, fx + 2.1 * sc, c[1]);
      ctx.closePath();
      ctx.fill();
    }

    // подвешенный чугунный котелок (легко покачивается)
    ctx.save();
    ctx.translate(apex[0], apex[1]);
    ctx.rotate(st.potSway);
    const potDrop = (cf.apexZ - cf.potZ) * sc;
    // верёвка/цепь подвеса
    ctx.strokeStyle = '#363b40'; ctx.lineWidth = 0.9 * sc;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, potDrop - 2.8 * sc); ctx.stroke();
    // дужка котелка
    ctx.beginPath(); ctx.arc(0, potDrop - 1.2 * sc, 3.2 * sc, Math.PI, 0); ctx.stroke();
    // котелок
    ctx.fillStyle = '#484f57'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85 * sc;
    ctx.beginPath();
    ctx.moveTo(-3.6 * sc, potDrop - 1.0 * sc);
    ctx.quadraticCurveTo(-4.0 * sc, potDrop + 3.6 * sc, 0, potDrop + 3.8 * sc);
    ctx.quadraticCurveTo(4.0 * sc, potDrop + 3.6 * sc, 3.6 * sc, potDrop - 1.0 * sc);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // варево внутри котелка
    ctx.fillStyle = '#9aa8b2';
    ctx.beginPath(); ctx.ellipse(0, potDrop - 1.0 * sc, 3.2 * sc, 1.15 * sc, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();

    // поднимающиеся клубы пара из котелка
    const potTop = P(bx + cf.x * sc, by + cf.y * sc, (cf.potZ + 2.0) * sc);
    for (const pf of st.steamPuffs) {
      ctx.fillStyle = 'rgba(242,240,234,' + pf.alpha.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(potTop[0] + pf.dx * sc, potTop[1] + pf.dy * sc, pf.r * sc, 0, TAU);
      ctx.fill();
    }

    // две передние жерди треноги + верёвочная перевязка на вершине
    for (const leg of [legL, legR]) {
      ctx.strokeStyle = INK; ctx.lineWidth = 2.7 * sc;
      ctx.beginPath(); ctx.moveTo(leg[0], leg[1]); ctx.lineTo(apex[0], apex[1]); ctx.stroke();
      ctx.strokeStyle = '#855228'; ctx.lineWidth = 1.45 * sc;
      ctx.beginPath(); ctx.moveTo(leg[0], leg[1]); ctx.lineTo(apex[0], apex[1]); ctx.stroke();
    }
    ctx.strokeStyle = '#d3b074'; ctx.lineWidth = 1.3 * sc;
    ctx.beginPath(); ctx.moveTo(apex[0] - 2.0 * sc, apex[1] + 0.5 * sc); ctx.lineTo(apex[0] + 2.0 * sc, apex[1] + 0.5 * sc); ctx.stroke();

    ctx.restore();
  }

  function drawLookoutTowerTopAnim(ctx, P, bx, by, sc, t, L) {
    const TW = L.tower;
    const scan = computeLookoutScan(t);
    const bellSt = computeBellsSway(t);
    const flagSt = computeEyeFlagWave(t);
    const Ps = (x, y, z) => P(bx + x * sc, by + y * sc, z * sc);

    // 1. Часовой разведчик и латунная подзорная труба на треноге внутри вышки
    const lk = L.lookout;
    const lp = Ps(lk.x, lk.y, lk.z);
    ctx.save();
    ctx.translate(lp[0], lp[1]);
    ctx.scale(sc, sc);

    const bob = scan.breath;
    // Ноги и туловище часового в зелёном плаще
    ctx.fillStyle = '#4a3520';
    ctx.fillRect(-1.8, -5.2, 3.6, 5.2);
    ctx.fillStyle = '#5a7d30'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-3.0, -11.4 + bob);
    ctx.lineTo(3.2, -11.4 + bob);
    ctx.lineTo(4.0, -4.0);
    ctx.lineTo(-3.4, -4.0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // ремень и плечевой ремень
    ctx.strokeStyle = '#4b2d14'; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.moveTo(-2.2, -10.8 + bob); ctx.lineTo(2.4, -5.8); ctx.stroke();

    // Голова и зелёный капюшон (смотрят влево-вниз в подзорную трубу)
    ctx.fillStyle = '#f0c49a'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.arc(-0.4, -13.2 + bob, 2.2, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#18100a';
    ctx.beginPath(); ctx.arc(-1.5, -13.4 + bob, 0.45, 0, TAU); ctx.fill();
    // капюшон поверх головы
    ctx.fillStyle = '#53772a'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-2.2, -14.8 + bob);
    ctx.quadraticCurveTo(1.2, -17.2 + bob, 3.4, -13.4 + bob);
    ctx.lineTo(3.2, -10.2 + bob);
    ctx.lineTo(0.2, -11.2 + bob);
    ctx.quadraticCurveTo(0.8, -13.4 + bob, -2.2, -14.8 + bob);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Тренога и поворотная латунная подзорная труба слева от часового
    const tx = -6.2, ty = -11.6;
    ctx.strokeStyle = '#5c381a'; ctx.lineWidth = 1.25; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx, ty); ctx.lineTo(tx - 3.4, -1.2);
    ctx.moveTo(tx, ty); ctx.lineTo(tx + 2.8, -1.0);
    ctx.moveTo(tx, ty); ctx.lineTo(tx + 0.2, -2.6);
    ctx.stroke();

    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(-0.18 + scan.tilt + scan.pan * 0.22);
    // корпус трубы (сужается к глазу часового, расширяется к объективу)
    ctx.fillStyle = '#b97e38'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-5.8, -1.8);
    ctx.lineTo(4.2, -0.9);
    ctx.lineTo(4.2, 0.9);
    ctx.lineTo(-5.8, 1.8);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // латунные кольца и линза
    ctx.strokeStyle = '#f0cc6c'; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.moveTo(-3.4, -1.5); ctx.lineTo(-3.4, 1.5); ctx.moveTo(0.2, -1.2); ctx.lineTo(0.2, 1.2); ctx.stroke();
    ctx.fillStyle = '#8cc2e8'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.ellipse(-5.8, 0, 0.9, 1.7, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();

    // руки часового, удерживающие подзорную трубу
    ctx.strokeStyle = '#4c6d26'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-1.4, -10.0 + bob); ctx.lineTo(tx + 2.4, ty + 0.4); ctx.stroke();
    ctx.restore();

    // 2. Передние бревенчатые перила вышки (+y и +x стороны — поверх ног часового)
    const zp = TW.platZ, zr = TW.railZ;
    drawLogPost3(ctx, Ps, [TW.x0 - 0.05, TW.y1 + 0.03, zr], [TW.x1 + 0.06, TW.y1 + 0.03, zr], 1.75 * sc, '#845229', '#ad733e');
    drawLogPost3(ctx, Ps, [TW.x0 - 0.05, TW.y1 + 0.03, zp + 3.6], [TW.x1 + 0.06, TW.y1 + 0.03, zp + 3.6], 1.3 * sc, '#754621', '#9c6434');
    drawLogPost3(ctx, Ps, [TW.x1 + 0.03, TW.y0 - 0.05, zr], [TW.x1 + 0.03, TW.y1 + 0.05, zr], 1.7 * sc, '#754621', '#9c6434');
    drawLogPost3(ctx, Ps, [TW.x1 + 0.03, TW.y0 - 0.05, zp + 3.6], [TW.x1 + 0.03, TW.y1 + 0.05, zp + 3.6], 1.25 * sc, '#683f1d', '#8e5a2e');
    drawRopeLashing(ctx, Ps, TW.x0, TW.y1 + 0.03, zr, 1.8 * sc);
    drawRopeLashing(ctx, Ps, TW.x1, TW.y1 + 0.03, zr, 1.8 * sc);

    // 3. Камуфляжный козырёк над дозорной вышкой (высоко и приподнят спереди, чтобы часовой и труба были полностью видны!)
    const zc = TW.canopyZ;
    drawCamoTarp3(ctx, Ps, [
      [TW.x0 - 0.10, TW.y0 - 0.08, zc + 1.8],
      [TW.x1 + 0.10, TW.y0 - 0.06, zc - 1.2],
      [TW.x1 + 0.12, TW.y1 + 0.08, zc - 2.4],
      [TW.x0 - 0.10, TW.y1 + 0.08, zc + 1.2]
    ], '#5c8432', '#426421', '#779f42');

    // 4. Два качающихся колокола на вышке (бронзовый слева и железный справа)
    const angles = [bellSt.brassAngle, bellSt.ironAngle];
    for (let i = 0; i < L.bells.length; i++) {
      const bl = L.bells[i];
      const bp = Ps(bl.x, bl.y, bl.z);
      ctx.save();
      ctx.translate(bp[0], bp[1]);
      // кронштейн колокола
      ctx.strokeStyle = '#5c381a'; ctx.lineWidth = 1.4 * sc;
      ctx.beginPath(); ctx.moveTo(i === 0 ? 4.5 * sc : -4.5 * sc, 0); ctx.lineTo(0, 0); ctx.stroke();

      ctx.rotate(angles[i]);
      ctx.scale(sc, sc);
      // ушко и тело колокола
      ctx.fillStyle = bl.col; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-1.2, 0.8);
      ctx.quadraticCurveTo(-2.8, 3.8, -4.0, 6.2);
      ctx.quadraticCurveTo(0, 7.2, 4.0, 6.2);
      ctx.quadraticCurveTo(2.8, 3.8, 1.2, 0.8);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // блик на колоколе
      ctx.strokeStyle = bl.hi; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(-1.4, 2.0); ctx.quadraticCurveTo(-2.1, 4.0, -2.6, 5.5); ctx.stroke();
      // язычок
      ctx.fillStyle = bl.rim;
      ctx.beginPath(); ctx.arc(0, 6.8, 1.0, 0, TAU); ctx.fill();
      ctx.restore();
    }

    // 5. Флагшток и развевающееся оливковое знамя с крылатым оком разведчика
    const fBot = Ps(TW.flagX, TW.flagY, TW.flagBaseZ);
    const fTop = Ps(TW.flagX, TW.flagY, TW.flagTopZ);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK; ctx.lineWidth = 2.8 * sc;
    ctx.beginPath(); ctx.moveTo(fBot[0], fBot[1]); ctx.lineTo(fTop[0], fTop[1]); ctx.stroke();
    ctx.strokeStyle = '#7e5028'; ctx.lineWidth = 1.45 * sc;
    ctx.beginPath(); ctx.moveTo(fBot[0], fBot[1]); ctx.lineTo(fTop[0], fTop[1]); ctx.stroke();
    // навершие флагштока
    ctx.fillStyle = '#c89e4c'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7 * sc;
    ctx.beginPath(); ctx.arc(fTop[0], fTop[1] - 0.8 * sc, 1.4 * sc, 0, TAU); ctx.fill(); ctx.stroke();

    // Волнистое полотнище знамени (развевается вправо от древка)
    const fw = 17.5 * sc, fh = 10.0 * sc;
    const fx0 = fTop[0] + 0.8 * sc, fy0 = fTop[1] + 1.2 * sc;
    const sm = flagSt.samples;
    ctx.fillStyle = '#8b9d5e'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9 * sc;
    ctx.beginPath();
    ctx.moveTo(fx0, fy0);
    for (let i = 1; i < sm.length; i++) {
      ctx.lineTo(fx0 + sm[i].u * fw + sm[i].dx * sc, fy0 + sm[i].dy * sc);
    }
    // рваный вырез на правом конце знамени (как на картинке)
    const tip = sm[sm.length - 1];
    ctx.lineTo(fx0 + fw * 0.88 + tip.dx * sc, fy0 + fh * 0.52 + tip.dy * sc);
    ctx.lineTo(fx0 + fw + tip.dx * sc, fy0 + fh + tip.dy * sc);
    for (let i = sm.length - 2; i >= 0; i--) {
      ctx.lineTo(fx0 + sm[i].u * fw + sm[i].dx * sc, fy0 + fh + sm[i].dy * sc);
    }
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Внутреннее светлое оливковое поле + эмблема крылатого ока
    const mid = sm[2];
    const ex = fx0 + fw * 0.46 + mid.dx * sc;
    const ey = fy0 + fh * 0.50 + mid.dy * sc;
    // стилизованное крыло
    ctx.fillStyle = '#6c5838'; ctx.strokeStyle = INK; ctx.lineWidth = 0.6 * sc;
    ctx.beginPath();
    ctx.moveTo(ex - 5.2 * sc, ey - 1.2 * sc);
    ctx.quadraticCurveTo(ex - 2.0 * sc, ey - 2.8 * sc, ex + 4.8 * sc, ey + 1.8 * sc);
    ctx.quadraticCurveTo(ex + 1.0 * sc, ey + 2.8 * sc, ex - 5.2 * sc, ey - 1.2 * sc);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // миндалевидный глаз
    ctx.fillStyle = '#efe7cc'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7 * sc;
    ctx.beginPath();
    ctx.moveTo(ex - 3.6 * sc, ey);
    ctx.quadraticCurveTo(ex, ey - 2.8 * sc, ex + 3.6 * sc, ey);
    ctx.quadraticCurveTo(ex, ey + 2.8 * sc, ex - 3.6 * sc, ey);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // радужка и зрачок
    ctx.fillStyle = '#4e7328';
    ctx.beginPath(); ctx.arc(ex, ey, 1.55 * sc, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1b140d';
    ctx.beginPath(); ctx.arc(ex, ey, 0.75 * sc, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawFalconerAnim(ctx, P, bx, by, sc, t, L) {
    const fc = L.falconer;
    const st = computeFalconerState(t);
    const p = P(bx + fc.x * sc, by + fc.y * sc, 0);

    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.scale(sc, sc);

    // тень под сокольничим
    ctx.fillStyle = 'rgba(20,12,4,0.24)';
    ctx.beginPath(); ctx.ellipse(0, 0.7, 5.2, 2.0, 0, 0, TAU); ctx.fill();

    const bob = st.breath;
    // сапоги и ноги
    ctx.fillStyle = '#5c3c22'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
    ctx.fillRect(-2.6, -5.6, 2.0, 4.6);
    ctx.fillRect(0.6, -5.6, 2.0, 4.6);
    ctx.fillStyle = '#3b2412';
    ctx.beginPath(); ctx.ellipse(-1.8, -0.6, 1.8, 1.0, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(1.7, -0.4, 1.8, 1.0, 0, 0, TAU); ctx.fill(); ctx.stroke();

    // плащ с камуфляжным узором за спиной (колышется на ветру)
    ctx.fillStyle = '#53732c'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-3.2, -13.2 + bob);
    ctx.quadraticCurveTo(-5.8 - st.capeSway * 0.7, -7.2, -4.8 - st.capeSway, -1.6);
    ctx.lineTo(-1.8, -2.4);
    ctx.lineTo(3.4, -3.2);
    ctx.lineTo(3.2, -13.2 + bob);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // туника, ремень и поясная сумка
    ctx.fillStyle = '#738c42'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-2.8, -13.0 + bob); ctx.lineTo(2.8, -13.0 + bob); ctx.lineTo(3.2, -5.2); ctx.lineTo(-3.2, -5.2); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // камуфляжное пятно на груди
    ctx.fillStyle = '#4e6825';
    ctx.beginPath(); ctx.ellipse(-0.8, -9.6 + bob, 1.4, 1.0, 0.3, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(1.2, -7.2 + bob, 1.3, 0.9, -0.2, 0, TAU); ctx.fill();
    // ремень и подсумок
    ctx.fillStyle = '#4c2e16';
    ctx.fillRect(-3.0, -7.8 + bob * 0.5, 6.0, 1.2);
    ctx.fillStyle = '#8b5b2e'; ctx.strokeStyle = INK; ctx.lineWidth = 0.6;
    ctx.fillRect(-2.6, -7.4 + bob * 0.5, 2.2, 2.2); ctx.strokeRect(-2.6, -7.4 + bob * 0.5, 2.2, 2.2);

    // голова, густая каштановая борода и зелёный капюшон
    ctx.fillStyle = '#f0c49a'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.arc(0.3, -15.4 + bob, 2.4, 0, TAU); ctx.fill(); ctx.stroke();
    // борода
    ctx.fillStyle = '#754120';
    ctx.beginPath();
    ctx.moveTo(-1.4, -14.6 + bob);
    ctx.quadraticCurveTo(0.4, -11.6 + bob, 2.4, -14.4 + bob);
    ctx.quadraticCurveTo(0.5, -13.6 + bob, -1.4, -14.6 + bob);
    ctx.closePath();
    ctx.fill();
    // глаза
    ctx.fillStyle = '#18100a';
    ctx.fillRect(0.2, -15.9 + bob, 0.65, 0.7);
    ctx.fillRect(1.5, -15.9 + bob, 0.65, 0.7);
    // капюшон разведчика
    ctx.fillStyle = '#5a7f2e'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(-2.6, -13.4 + bob);
    ctx.quadraticCurveTo(-3.4, -18.2 + bob, 0.2, -18.6 + bob);
    ctx.quadraticCurveTo(3.2, -18.2 + bob, 2.8, -14.4 + bob);
    ctx.quadraticCurveTo(0.8, -17.0 + bob, -1.2, -15.2 + bob);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // вытянутая правая рука в кожаной соколиной перчатке
    const gx = 5.4, gy = -10.8 + bob - st.armLift;
    ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(2.4, -11.6 + bob); ctx.lineTo(gx, gy); ctx.stroke();
    ctx.strokeStyle = '#7d4d25'; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(2.4, -11.6 + bob); ctx.lineTo(gx, gy); ctx.stroke();

    // СОКОЛ НА РУКЕ (живо вертит головой и периодически расправляет крылья!)
    ctx.save();
    ctx.translate(gx + 0.6, gy - 1.2);
    // хвост сокола
    ctx.fillStyle = '#6f7882'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.moveTo(0.4, 0.4); ctx.lineTo(3.6, 3.6); ctx.lineTo(2.0, 4.0); ctx.lineTo(-0.4, 1.2); ctx.closePath(); ctx.fill(); ctx.stroke();
    // расправляемое заднее крыло при взмахе
    if (st.wingSpread > 0.05) {
      ctx.fillStyle = '#8b949e';
      ctx.beginPath();
      ctx.moveTo(0.2, -1.6);
      ctx.quadraticCurveTo(4.2 * st.wingSpread + 1.5, -5.8 * st.wingSpread - 1.4, 5.2 * st.wingSpread + 1.0, -1.2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    // корпус сокола (светлая грудка + серо-коричневое крыло)
    ctx.fillStyle = '#e8e4da'; ctx.strokeStyle = INK; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.ellipse(0, -1.6, 2.0, 2.6, -0.35, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7b838c';
    ctx.beginPath(); ctx.ellipse(0.9, -1.4 - st.wingSpread * 0.8, 1.5, 2.3, -0.45 - st.wingSpread * 0.4, 0, TAU); ctx.fill(); ctx.stroke();
    // голова и загнутый клюв сокола
    ctx.save();
    ctx.translate(-0.8, -4.4);
    ctx.rotate(st.hawkHead * 0.3);
    ctx.fillStyle = '#ece9e0'; ctx.strokeStyle = INK; ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.arc(0, 0, 1.45, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d9a432';
    ctx.beginPath(); ctx.moveTo(-1.3, -0.2); ctx.lineTo(-2.6, 0.5); ctx.lineTo(-1.2, 0.8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#18100a';
    ctx.beginPath(); ctx.arc(-0.5, -0.3, 0.38, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.restore();

    ctx.restore();
  }

  function drawAwningFlutterAnim(ctx, P, bx, by, sc, t, L) {
    const fl = computeAwningFlutter(t);
    const MA = L.mapAwning;
    const RW = L.rightWing;
    const B = L.lodge;
    const Ps = (x, y, z) => P(bx + x * sc, by + y * sc, z * sc);

    // Лёгкая живая кайма на передних краях обоих камуфляжных тентов
    ctx.save();
    const l0 = Ps(MA.x0 - 0.02, MA.y1 + 0.02, MA.postZ - 0.4);
    const l1 = Ps(B.x0 - 0.02, B.y1 + 0.06, MA.eaveZ - 1.2);
    ctx.fillStyle = '#4e7226'; ctx.strokeStyle = INK; ctx.lineWidth = 0.75 * sc;
    ctx.beginPath();
    ctx.moveTo(l0[0], l0[1]);
    ctx.quadraticCurveTo((l0[0] + l1[0]) * 0.5, (l0[1] + l1[1]) * 0.5 + (2.0 + fl.leftWave) * sc, l1[0], l1[1]);
    ctx.lineTo(l1[0], l1[1] - 0.6 * sc);
    ctx.lineTo(l0[0], l0[1] - 0.6 * sc);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    const r0 = Ps(RW.x1 + 0.02, RW.y1 + 0.04, RW.hFront - 0.2);
    const r1 = Ps(RW.x1 + 0.04, RW.y0 - 0.02, RW.hFront + 1.4);
    ctx.fillStyle = '#486a23';
    ctx.beginPath();
    ctx.moveTo(r0[0], r0[1]);
    ctx.quadraticCurveTo((r0[0] + r1[0]) * 0.5 + (1.4 + fl.rightWave * 0.6) * sc, (r0[1] + r1[1]) * 0.5 + (1.6 + fl.rightWave) * sc, r1[0], r1[1]);
    ctx.lineTo(r1[0] - 0.5 * sc, r1[1] - 0.5 * sc);
    ctx.lineTo(r0[0] - 0.5 * sc, r0[1] - 0.5 * sc);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawAnim(ctx, L, bx, by, sc, t, P) {
    if (!L) return;
    // Порядок слоёв (от дальних к ближним):
    // 1. Два оседланных коня справа-сзади
    drawScoutHorsesAnim(ctx, P, bx, by, sc, t, L);
    // 2. Колышущиеся края камуфляжных тентов
    drawAwningFlutterAnim(ctx, P, bx, by, sc, t, L);
    // 3. Сидящий картограф у левого стола
    drawCartographerAnim(ctx, P, bx, by, sc, t, L);
    // 4. Горящий настенный факел и качающийся латунный фонарь
    drawTorchAndLanternAnim(ctx, P, bx, by, sc, t, L);
    // 5. Две клетки с живыми почтовыми голубями
    drawPigeonCagesAnim(ctx, P, bx, by, sc, t, L);
    // 6. Костёр с треногой, котелком и паром на переднем углу
    drawCampfireAnim(ctx, P, bx, by, sc, t, L);
    // 7. Дозорная вышка: часовой с подзорной трубой, передние перила, навес, колокола и знамя с оком
    drawLookoutTowerTopAnim(ctx, P, bx, by, sc, t, L);
    // 8. Сокольничий с живым соколом на правом переднем плане
    drawFalconerAnim(ctx, P, bx, by, sc, t, L);
  }

  return {
    getScoutcampLayout: getScoutcampLayout,
    computeEyeFlagWave: computeEyeFlagWave,
    computeLookoutScan: computeLookoutScan,
    computeBellsSway: computeBellsSway,
    computeTorchAndLantern: computeTorchAndLantern,
    computeCampfireState: computeCampfireState,
    computePigeonsState: computePigeonsState,
    computeScoutHorsesIdle: computeScoutHorsesIdle,
    computeFalconerState: computeFalconerState,
    computeCartographerState: computeCartographerState,
    computeAwningFlutter: computeAwningFlutter,
    build: buildScoutcamp,
    drawAnim: drawAnim
  };
});
