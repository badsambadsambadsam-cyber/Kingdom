/*
 * Королевства — система времён суток (день, сумерки, ночь) и уникальной ночной подсветки.
 * Управляет плавным циклом смены освещения, атмосферной тонировкой города,
 * ночными светлячками, факелами на стенах, фонарями ночных стражников
 * и индивидуальным световым рисунком для каждого из 24 типов зданий.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.DayNight = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TAU = Math.PI * 2;
  const CYCLE_SEC = 86400; // 24 часа — привязка к системному времени устройства

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function smoothstep(e0, e1, x) {
    const k = clamp01((x - e0) / (e1 - e0 || 1));
    return k * k * (3 - 2 * k);
  }
  function lerp(a, b, k) { return a + (b - a) * k; }

  /**
   * Вычисляет фазу суток по локальному часу (0..24).
   * - 00:00..05:00 — глубокая ночь
   * - 05:00..07:30 — рассвет и утренние сумерки
   * - 07:30..17:30 — яркий солнечный день
   * - 17:30..20:30 — закат и вечерние сумерки
   * - 20:30..24:00 — глубокая ночь
   */
  function evaluateHour(rawHour, modeLabel) {
    const h = ((Number(rawHour) || 0) % 24 + 24) % 24;
    let duskFactor = 0;
    let nightFactor = 0;

    if (h < 5.0) {
      duskFactor = 0;
      nightFactor = 1.0;
    } else if (h < 6.25) {
      const k = smoothstep(5.0, 6.25, h);
      duskFactor = k * 0.85;
      nightFactor = lerp(1.0, 0.30, k);
    } else if (h < 7.5) {
      const k = smoothstep(6.25, 7.5, h);
      duskFactor = (1 - k) * 0.85;
      nightFactor = (1 - k) * 0.30;
    } else if (h < 17.5) {
      duskFactor = 0;
      nightFactor = 0;
    } else if (h < 19.0) {
      const k = smoothstep(17.5, 19.0, h);
      duskFactor = k;
      nightFactor = k * 0.34;
    } else if (h < 20.5) {
      const k = smoothstep(19.0, 20.5, h);
      duskFactor = 1 - k;
      nightFactor = lerp(0.34, 1.0, k);
    } else {
      duskFactor = 0;
      nightFactor = 1.0;
    }

    const phase = nightFactor >= 0.72 ? 'night' : (duskFactor >= 0.22 || nightFactor >= 0.20 ? 'dusk' : 'day');
    const label = phase === 'night' ? 'Ночь' : phase === 'dusk' ? 'Сумерки' : 'День';
    const lampAlpha = clamp01(duskFactor * 0.72 + nightFactor * 1.05);
    const onlyWallGuards = nightFactor >= 0.72;

    const tintR = Math.round(lerp(220, 12, nightFactor));
    const tintG = Math.round(lerp(116, 22, nightFactor));
    const tintB = Math.round(lerp(72, 62, nightFactor));
    const tintA = clamp01(duskFactor * 0.26 + nightFactor * 0.54);

    return {
      mode: modeLabel || 'auto',
      phase: phase,
      label: label,
      hour: h,
      cyclePos: h / 24,
      duskFactor: duskFactor,
      nightFactor: nightFactor,
      lampAlpha: lampAlpha,
      onlyWallGuards: onlyWallGuards,
      tint: { r: tintR, g: tintG, b: tintB, a: tintA }
    };
  }

  /**
   * Вычисляет текущую фазу суток и световые коэффициенты по системному времени.
   * @param {number} [nowMs] - время в миллисекундах (по умолчанию Date.now())
   * @param {'auto'|'day'|'dusk'|'night'} [mode='auto']
   */
  function evaluateCycle(nowMs, mode) {
    const m = (mode === 'day' || mode === 'dusk' || mode === 'night') ? mode : 'auto';
    if (m === 'day') return evaluateHour(12.0, 'day');
    if (m === 'dusk') return evaluateHour(18.9, 'dusk');
    if (m === 'night') return evaluateHour(23.0, 'night');
    const d = new Date(nowMs != null ? nowMs : Date.now());
    const h = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
    return evaluateHour(h, 'auto');
  }

  /* ---------------- Уникальные световые профили всех 24 зданий ---------------- */
  // Каждый источник: { dx, dy, z, r, col: 'R,G,B', a, kind: 'glow'|'flame'|'beam'|'spire'|'sparkle', speed?, phase? }
  const BUILDING_PROFILES = {
    cityhall: {
      signature: 'royal-palace-clock-braziers',
      sources: [
        // Главный золотой портал и окна дворца
        { dx: 0.0, dy: 0.92, z: 22, r: 46, col: '255,212,115', a: 0.62, kind: 'glow' },
        { dx: -0.68, dy: 0.78, z: 28, r: 30, col: '255,198,92', a: 0.54, kind: 'glow' },
        { dx: 0.68, dy: 0.78, z: 28, r: 30, col: '255,198,92', a: 0.54, kind: 'glow' },
        // Подсвеченный циферблат королевских часов
        { dx: 0.08, dy: 0.10, z: 68, r: 24, col: '255,244,195', a: 0.75, kind: 'glow' },
        // Парные парадные жаровни у ступеней
        { dx: -0.62, dy: 1.32, z: 14, r: 28, col: '255,142,42', a: 0.78, kind: 'flame', phase: 0.4 },
        { dx: 0.74, dy: 1.32, z: 14, r: 28, col: '255,142,42', a: 0.78, kind: 'flame', phase: 2.1 },
        // Золотая подсветка центрального шпиля
        { dx: 0.08, dy: -0.25, z: 96, r: 34, col: '255,216,105', a: 0.42, kind: 'spire' }
      ]
    },
    castle: {
      signature: 'fortress-crimson-torches',
      sources: [
        { dx: 0.0, dy: 0.0, z: 48, r: 38, col: '255,176,82', a: 0.52, kind: 'glow' },
        { dx: -0.92, dy: 0.92, z: 36, r: 24, col: '255,122,40', a: 0.74, kind: 'flame', phase: 0.2 },
        { dx: 0.92, dy: 0.92, z: 36, r: 24, col: '255,122,40', a: 0.74, kind: 'flame', phase: 1.5 },
        { dx: 0.92, dy: -0.92, z: 36, r: 22, col: '255,122,40', a: 0.68, kind: 'flame', phase: 2.9 },
        { dx: 0.18, dy: 1.12, z: 14, r: 26, col: '255,165,70', a: 0.66, kind: 'flame', phase: 4.1 }
      ]
    },
    watchtower: {
      signature: 'rotating-lighthouse-beacon',
      sources: [
        // Вращающийся луч прожектора-маяка с вершины башни
        { dx: 0.0, dy: 0.0, z: 76, r: 88, col: '255,222,126', a: 0.52, kind: 'beam', speed: 0.95 },
        { dx: 0.0, dy: 0.0, z: 72, r: 34, col: '255,165,48', a: 0.82, kind: 'flame', phase: 0.7 },
        { dx: 0.22, dy: 0.22, z: 42, r: 18, col: '255,205,112', a: 0.48, kind: 'glow' }
      ]
    },
    academy: {
      signature: 'astral-sapphire-observatory',
      sources: [
        // Магический сапфирово-лазурный купол обсерватории
        { dx: 0.05, dy: -0.10, z: 62, r: 46, col: '105,196,255', a: 0.72, kind: 'spire', phase: 0.5 },
        { dx: 0.05, dy: -0.10, z: 78, r: 30, col: '176,142,255', a: 0.58, kind: 'sparkle', phase: 1.8 },
        // Тёплые окна читального зала внизу
        { dx: -0.35, dy: 0.62, z: 18, r: 28, col: '255,204,108', a: 0.58, kind: 'glow' },
        { dx: 0.45, dy: 0.42, z: 18, r: 26, col: '255,204,108', a: 0.54, kind: 'glow' }
      ]
    },
    lyceum: {
      signature: 'classical-ivory-cyan-fountain',
      sources: [
        // Подсвеченный античный фонтан с бирюзовым свечением
        { dx: -0.12, dy: 0.62, z: 10, r: 32, col: '126,232,248', a: 0.62, kind: 'glow' },
        // Тёплая архитектурная подсветка мраморной колоннады
        { dx: 0.0, dy: 0.15, z: 24, r: 40, col: '255,232,168', a: 0.56, kind: 'glow' },
        { dx: 0.48, dy: 0.12, z: 20, r: 24, col: '255,220,145', a: 0.48, kind: 'glow' }
      ]
    },
    alliancecenter: {
      signature: 'heraldic-azure-gold-hall',
      sources: [
        { dx: 0.0, dy: 0.42, z: 32, r: 38, col: '128,184,255', a: 0.58, kind: 'glow' },
        { dx: -0.56, dy: 0.68, z: 18, r: 26, col: '255,178,66', a: 0.72, kind: 'flame', phase: 0.6 },
        { dx: 0.56, dy: 0.68, z: 18, r: 26, col: '255,178,66', a: 0.72, kind: 'flame', phase: 2.3 },
        { dx: 0.0, dy: 0.12, z: 54, r: 28, col: '255,214,102', a: 0.48, kind: 'spire' }
      ]
    },
    monument: {
      signature: 'eternal-golden-radiance',
      sources: [
        // Вертикальный торжественный луч золотого сияния вокруг статуи героя
        { dx: 0.0, dy: 0.0, z: 40, r: 44, col: '255,224,116', a: 0.68, kind: 'spire', phase: 0.0 },
        { dx: 0.0, dy: 0.0, z: 58, r: 30, col: '255,244,175', a: 0.62, kind: 'sparkle', phase: 1.2 },
        // Четыре вечных огня по углам мраморного постамента
        { dx: -0.54, dy: 0.54, z: 16, r: 22, col: '255,148,42', a: 0.78, kind: 'flame', phase: 0.3 },
        { dx: 0.54, dy: 0.54, z: 16, r: 22, col: '255,148,42', a: 0.78, kind: 'flame', phase: 1.9 },
        { dx: 0.54, dy: -0.54, z: 16, r: 20, col: '255,148,42', a: 0.70, kind: 'flame', phase: 3.1 }
      ]
    },
    tavern: {
      signature: 'cozy-honey-orange-pub',
      sources: [
        // Уютный медово-оранжевый свет из всех окон таверны
        { dx: -0.22, dy: 0.44, z: 14, r: 36, col: '255,178,66', a: 0.76, kind: 'glow' },
        { dx: 0.34, dy: 0.32, z: 18, r: 32, col: '255,162,54', a: 0.72, kind: 'glow' },
        // Тёплый фонарь под вывеской с кружкой
        { dx: 0.48, dy: 0.56, z: 16, r: 24, col: '255,204,96', a: 0.74, kind: 'flame', phase: 1.1 },
        { dx: -0.10, dy: 0.78, z: 8, r: 28, col: '255,156,52', a: 0.52, kind: 'glow' }
      ]
    },
    shop: {
      signature: 'jewel-multicolor-bazaar',
      sources: [
        // Самоцветные разноцветные фонарики восточной лавки
        { dx: -0.42, dy: 0.38, z: 20, r: 24, col: '255,102,168', a: 0.70, kind: 'sparkle', phase: 0.2 },
        { dx: 0.42, dy: 0.38, z: 20, r: 24, col: '84,232,224', a: 0.70, kind: 'sparkle', phase: 1.7 },
        { dx: 0.36, dy: -0.34, z: 20, r: 22, col: '188,122,255', a: 0.66, kind: 'sparkle', phase: 3.1 },
        { dx: 0.0, dy: 0.08, z: 14, r: 34, col: '255,212,102', a: 0.62, kind: 'glow' }
      ]
    },
    tradingpost: {
      signature: 'amber-emerald-market-stalls',
      sources: [
        { dx: -0.36, dy: 0.38, z: 16, r: 28, col: '255,198,88', a: 0.68, kind: 'glow' },
        { dx: 0.38, dy: 0.32, z: 14, r: 26, col: '116,228,158', a: 0.58, kind: 'glow' },
        { dx: 0.14, dy: -0.22, z: 18, r: 26, col: '255,184,78', a: 0.62, kind: 'flame', phase: 2.0 }
      ]
    },
    storehouse: {
      signature: 'warm-hoist-porch-lantern',
      sources: [
        { dx: 0.44, dy: 0.22, z: 18, r: 30, col: '255,196,92', a: 0.70, kind: 'flame', phase: 0.8 },
        { dx: 0.62, dy: -0.30, z: 32, r: 26, col: '255,214,124', a: 0.58, kind: 'glow' },
        { dx: -0.32, dy: 0.26, z: 14, r: 24, col: '255,186,84', a: 0.48, kind: 'glow' }
      ]
    },
    courier: {
      signature: 'golden-post-dovecote-lamp',
      sources: [
        // Золотое окно выдачи депеш и фонарь у коновязи
        { dx: 0.08, dy: 0.46, z: 17, r: 30, col: '255,210,104', a: 0.74, kind: 'flame', phase: 1.4 },
        { dx: -0.42, dy: 0.42, z: 16, r: 24, col: '255,192,88', a: 0.60, kind: 'glow' },
        // Мягкий серебристо-золотой свет у башни-голубятни
        { dx: 0.50, dy: -0.46, z: 42, r: 26, col: '220,236,255', a: 0.52, kind: 'glow' }
      ]
    },
    buildershut: {
      signature: 'workshop-hearth-blueprint-lamp',
      sources: [
        // Лампа чертёжного стола зодчего
        { dx: -0.46, dy: 0.44, z: 12, r: 28, col: '255,224,132', a: 0.68, kind: 'glow' },
        // Тёплый фонарь мастерской у строительного крана
        { dx: 0.10, dy: 0.34, z: 16, r: 30, col: '255,172,62', a: 0.74, kind: 'flame', phase: 0.5 },
        { dx: 0.52, dy: 0.14, z: 26, r: 24, col: '255,194,96', a: 0.50, kind: 'glow' }
      ]
    },
    barracks: {
      signature: 'garrison-crimson-campfire',
      sources: [
        { dx: 0.34, dy: 0.64, z: 10, r: 32, col: '255,126,38', a: 0.76, kind: 'flame', phase: 0.9 },
        { dx: -0.28, dy: 0.18, z: 18, r: 28, col: '255,176,72', a: 0.60, kind: 'glow' },
        { dx: 0.58, dy: -0.18, z: 26, r: 24, col: '255,134,48', a: 0.62, kind: 'flame', phase: 2.7 }
      ]
    },
    archeryrange: {
      signature: 'torchlit-target-lane',
      sources: [
        { dx: -0.35, dy: 0.25, z: 16, r: 28, col: '255,192,84', a: 0.64, kind: 'glow' },
        { dx: 0.68, dy: -0.20, z: 14, r: 24, col: '255,142,46', a: 0.72, kind: 'flame', phase: 1.3 },
        { dx: 0.68, dy: 0.48, z: 14, r: 24, col: '255,142,46', a: 0.72, kind: 'flame', phase: 3.0 }
      ]
    },
    stable: {
      signature: 'warm-hayloft-paddock-lantern',
      sources: [
        { dx: 0.0, dy: -0.15, z: 22, r: 32, col: '255,198,94', a: 0.64, kind: 'glow' },
        { dx: -0.45, dy: 0.58, z: 12, r: 24, col: '255,178,68', a: 0.68, kind: 'flame', phase: 1.6 },
        { dx: 0.55, dy: 0.52, z: 12, r: 24, col: '255,178,68', a: 0.64, kind: 'flame', phase: 3.4 }
      ]
    },
    siegeworkshop: {
      signature: 'smoldering-trebuchet-yard',
      sources: [
        { dx: -0.38, dy: 0.08, z: 16, r: 32, col: '255,138,44', a: 0.72, kind: 'flame', phase: 0.4 },
        { dx: 0.42, dy: 0.36, z: 22, r: 30, col: '255,192,88', a: 0.58, kind: 'glow' }
      ]
    },
    blacksmith: {
      signature: 'molten-crimson-forge-fire',
      sources: [
        // Яркое пульсирующее горнило кузницы — самый насыщенный красно-оранжевый огонь!
        { dx: -0.22, dy: 0.24, z: 8, r: 44, col: '255,96,24', a: 0.88, kind: 'flame', phase: 0.1 },
        { dx: 0.24, dy: 0.54, z: 10, r: 26, col: '255,168,54', a: 0.72, kind: 'sparkle', phase: 2.2 }
      ]
    },
    hospital: {
      signature: 'soothing-emerald-sanctuary',
      sources: [
        // Успокаивающее тёпло-белое и мягкое изумрудно-травяное свечение лечебницы
        { dx: 0.0, dy: 0.28, z: 20, r: 38, col: '255,244,205', a: 0.64, kind: 'glow' },
        { dx: -0.48, dy: 0.48, z: 14, r: 28, col: '112,238,186', a: 0.58, kind: 'glow' },
        { dx: 0.48, dy: 0.42, z: 14, r: 26, col: '112,238,186', a: 0.54, kind: 'glow' }
      ]
    },
    scoutcamp: {
      signature: 'crackling-camp-bonfire',
      sources: [
        { dx: 0.08, dy: 0.42, z: 8, r: 36, col: '255,134,36', a: 0.84, kind: 'flame', phase: 0.7 },
        { dx: -0.45, dy: -0.15, z: 12, r: 24, col: '255,188,88', a: 0.52, kind: 'glow' },
        { dx: 0.46, dy: -0.32, z: 34, r: 24, col: '255,152,48', a: 0.72, kind: 'flame', phase: 2.5 }
      ]
    },
    farm: {
      signature: 'homestead-cottage-windmill-lamp',
      sources: [
        { dx: -0.32, dy: -0.18, z: 16, r: 28, col: '255,208,104', a: 0.64, kind: 'glow' },
        { dx: 0.26, dy: 0.16, z: 12, r: 24, col: '255,186,84', a: 0.52, kind: 'glow' }
      ]
    },
    lumbermill: {
      signature: 'sawmill-lantern-moonlit-wheel',
      sources: [
        { dx: -0.16, dy: 0.22, z: 16, r: 30, col: '255,190,82', a: 0.66, kind: 'flame', phase: 1.2 },
        { dx: 0.48, dy: 0.14, z: 10, r: 24, col: '142,216,255', a: 0.46, kind: 'glow' }
      ]
    },
    quarry: {
      signature: 'tunnel-portal-miner-lamps',
      sources: [
        { dx: -0.18, dy: 0.16, z: 16, r: 34, col: '255,176,68', a: 0.72, kind: 'flame', phase: 0.5 },
        { dx: 0.44, dy: -0.16, z: 28, r: 26, col: '255,212,118', a: 0.58, kind: 'glow' }
      ]
    },
    goldmine: {
      signature: 'molten-gold-ore-glint',
      sources: [
        // Сверкающее золотое сияние из шахтного портала и россыпи руды
        { dx: 0.0, dy: 0.24, z: 14, r: 38, col: '255,214,68', a: 0.80, kind: 'flame', phase: 0.9 },
        { dx: 0.42, dy: 0.46, z: 10, r: 24, col: '255,238,118', a: 0.72, kind: 'sparkle', phase: 1.9 },
        { dx: -0.34, dy: -0.22, z: 32, r: 26, col: '255,188,64', a: 0.58, kind: 'glow' }
      ]
    }
  };

  function getBuildingLightProfile(type, tier) {
    const base = BUILDING_PROFILES[type] || {
      signature: 'default-warm-lantern',
      sources: [{ dx: 0, dy: 0.3, z: 16, r: 28, col: '255,200,100', a: 0.60, kind: 'glow' }]
    };
    const boost = 1 + Math.max(0, Math.min(2, tier || 0)) * 0.12;
    return {
      type: type,
      signature: base.signature,
      boost: boost,
      sources: base.sources
    };
  }

  /* ---------------- Кэш световых ореолов для мгновенного 60 FPS ---------------- */
  const GLOW_CACHE = {};
  function getGlowStamp(col) {
    if (GLOW_CACHE[col]) return GLOW_CACHE[col];
    if (typeof document === 'undefined' || !document.createElement) return null;
    const S = 64, c = document.createElement('canvas');
    c.width = S; c.height = S;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    gr.addColorStop(0, 'rgba(' + col + ',1)');
    gr.addColorStop(0.42, 'rgba(' + col + ',0.42)');
    gr.addColorStop(1, 'rgba(' + col + ',0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, S, S);
    GLOW_CACHE[col] = c;
    return c;
  }
  function drawGlow(ctx, x, y, rad, col, alpha) {
    if (alpha <= 0.01 || rad <= 0.5) return;
    const stamp = getGlowStamp(col);
    if (stamp && ctx.drawImage) {
      const prev = ctx.globalAlpha;
      ctx.globalAlpha = clamp01(alpha);
      ctx.drawImage(stamp, x - rad, y - rad, rad * 2, rad * 2);
      ctx.globalAlpha = prev;
      return;
    }
    const grad = ctx.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, 'rgba(' + col + ',' + alpha.toFixed(3) + ')');
    grad.addColorStop(0.42, 'rgba(' + col + ',' + (alpha * 0.42).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(' + col + ',0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill();
  }

  /* ---------------- Отрисовка уникальной подсветки каждого здания ---------------- */
  function drawBuildingNightLights(ctx, b, t, lampAlpha, P) {
    if (lampAlpha <= 0.02 || !b || b.empty) return;
    const tier = b.l >= 17 ? 2 : b.l >= 9 ? 1 : 0;
    const prof = getBuildingLightProfile(b.t, tier);
    const sc = b.t === 'cityhall' ? 1.15 : 1.0;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < prof.sources.length; i++) {
      const s = prof.sources[i];
      const p = P(b.x + s.dx * sc, b.y + s.dy * sc, s.z);
      const ph = (s.phase || 0) + (b.x * 0.7 + b.y * 0.3);
      let pulse = 1;
      if (s.kind === 'flame') {
        pulse = 0.86 + Math.sin(t * 9.5 + ph) * 0.10 + Math.sin(t * 16.3 + ph * 1.7) * 0.06;
      } else if (s.kind === 'sparkle') {
        pulse = 0.68 + Math.sin(t * 4.2 + ph) * 0.32;
      } else if (s.kind === 'spire') {
        pulse = 0.85 + Math.sin(t * 2.1 + ph) * 0.15;
      } else {
        pulse = 0.94 + Math.sin(t * 2.6 + ph) * 0.06;
      }

      const alpha = clamp01(s.a * lampAlpha * pulse);
      const rad = s.r * prof.boost * (s.kind === 'flame' ? (0.94 + pulse * 0.08) : 1);

      if (s.kind === 'beam') {
        // Вращающийся конус прожектора сторожевой башни
        const ang = t * (s.speed || 0.9) + ph;
        const len = rad * 1.45;
        const spread = 0.28;
        ctx.save();
        ctx.translate(p[0], p[1]);
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, len);
        grad.addColorStop(0, 'rgba(' + s.col + ',' + (alpha * 0.95).toFixed(3) + ')');
        grad.addColorStop(0.55, 'rgba(' + s.col + ',' + (alpha * 0.32).toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(' + s.col + ',0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, len, ang - spread, ang + spread);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (s.kind === 'spire') {
        // Вытянутый вертикальный ореол-луч (Ратуша, Академия, Монумент)
        ctx.save();
        ctx.translate(p[0], p[1]);
        ctx.scale(0.75, 1.38);
        drawGlow(ctx, 0, 0, rad, s.col, alpha);
        ctx.restore();
      } else {
        drawGlow(ctx, p[0], p[1], rad, s.col, alpha);

        if (s.kind === 'sparkle' && alpha > 0.25) {
          const sr = 4.5 + pulse * 3.5;
          ctx.strokeStyle = 'rgba(' + s.col + ',' + Math.min(1, alpha * 1.2).toFixed(3) + ')';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(p[0] - sr, p[1]); ctx.lineTo(p[0] + sr, p[1]);
          ctx.moveTo(p[0], p[1] - sr); ctx.lineTo(p[0], p[1] + sr);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  /* ---------------- Ночная подсветка крепостных стен и башен ---------------- */
  function drawWallNightLights(ctx, towers, wallH, t, lampAlpha, P, vis) {
    if (lampAlpha <= 0.02) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < towers.length; i++) {
      const tw = towers[i];
      if (vis && !vis(tw[0], tw[1])) continue;
      const p = P(tw[0], tw[1], wallH + 14);
      const fl = 0.85 + Math.sin(t * 8.4 + i * 1.9) * 0.15;
      drawGlow(ctx, p[0], p[1], 30 * fl, '255,162,56', 0.56 * lampAlpha * fl);
    }
    // Яркие факельные костры у главных ворот
    if (!vis || vis(42, 21)) {
      [19.95, 22.05].forEach(function (gy, idx) {
        const p = P(42.5, gy, wallH - 6);
        const fl = 0.88 + Math.sin(t * 11.0 + idx * 2.5) * 0.14;
        drawGlow(ctx, p[0], p[1] - 4, 42 * fl, '255,184,72', 0.78 * lampAlpha * fl);
      });
    }
    ctx.restore();
  }

  /* ---------------- Световое пятно от фонаря ночного стражника ---------------- */
  function drawGuardLanternHalo(ctx, x, y, t, lampAlpha, seed) {
    if (lampAlpha <= 0.02) return;
    const fl = 0.88 + Math.sin(t * 10.4 + (seed || 0) * 2.1) * 0.12;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // Пятно света на земле под стражником
    ctx.save();
    ctx.translate(x, y + 1);
    ctx.scale(1, 0.55);
    drawGlow(ctx, 0, 0, 34 * fl, '255,188,78', 0.52 * lampAlpha * fl);
    ctx.restore();
    // Ореол вокруг самого фонаря в руке
    drawGlow(ctx, x, y - 9, 22 * fl, '255,224,126', 0.86 * lampAlpha * fl);
    ctx.restore();
  }

  /* ---------------- Атмосферная заливка суток и ночные светлячки ---------------- */
  let nightVignette = null, nightVigKey = '';
  function getNightVignette(W, H) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const key = W + 'x' + H;
    if (nightVignette && nightVigKey === key) return nightVignette;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const cg = c.getContext('2d');
    const g = cg.createRadialGradient(W * 0.5, H * 0.45, Math.min(W, H) * 0.15, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
    g.addColorStop(0, 'rgba(14,24,58,0.48)');
    g.addColorStop(1, 'rgba(6,11,32,0.66)');
    cg.fillStyle = g;
    cg.fillRect(0, 0, W, H);
    nightVignette = c; nightVigKey = key;
    return c;
  }
  function drawAtmosphereTint(ctx, W, H, cycle) {
    if (!cycle) return;
    if (cycle.duskFactor > 0.01) {
      // Тёплое закатное зарево на горизонте и мягкая янтарно-фиолетовая дымка
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(92,42,102,' + (0.28 * cycle.duskFactor).toFixed(3) + ')');
      g.addColorStop(0.55, 'rgba(218,112,56,' + (0.22 * cycle.duskFactor).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(130,54,48,' + (0.18 * cycle.duskFactor).toFixed(3) + ')');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    if (cycle.nightFactor > 0.01) {
      // Глубокий лунный сине-индиговый полумрак (сохраняет читаемость архитектуры)
      const vig = getNightVignette(W, H);
      if (vig && ctx.drawImage) {
        ctx.save();
        ctx.globalAlpha = clamp01(cycle.nightFactor);
        ctx.drawImage(vig, 0, 0, W, H);
        ctx.restore();
      } else {
        const g = ctx.createRadialGradient(W * 0.5, H * 0.45, Math.min(W, H) * 0.15, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
        g.addColorStop(0, 'rgba(14,24,58,' + (0.48 * cycle.nightFactor).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(6,11,32,' + (0.66 * cycle.nightFactor).toFixed(3) + ')');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
    }
  }

  function drawNightFireflies(ctx, t, nightFactor, iso, vis) {
    if (nightFactor < 0.35) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 24; i++) {
      const gx = ((i * 19.7 + 3.5) % 44) - 1;
      const gy = ((i * 29.3 + 5.1) % 44) - 1;
      if (vis && !vis(gx, gy)) continue;
      const p = iso(gx, gy);
      const fx = p[0] + Math.sin(t * (0.9 + (i % 5) * 0.18) + i * 2.1) * 14;
      const fy = p[1] - 12 - Math.cos(t * (1.1 + (i % 4) * 0.2) + i) * 9;
      const blink = Math.max(0, Math.sin(t * (2.6 + (i % 3) * 0.8) + i * 3.1));
      if (blink < 0.15) continue;
      drawGlow(ctx, fx, fy, 7, '200,255,125', blink * nightFactor * 0.78);
    }
    ctx.restore();
  }

  return {
    CYCLE_SEC: CYCLE_SEC,
    BUILDING_PROFILES: BUILDING_PROFILES,
    evaluateHour: evaluateHour,
    evaluateCycle: evaluateCycle,
    getBuildingLightProfile: getBuildingLightProfile,
    drawBuildingNightLights: drawBuildingNightLights,
    drawWallNightLights: drawWallNightLights,
    drawGuardLanternHalo: drawGuardLanternHalo,
    drawAtmosphereTint: drawAtmosphereTint,
    drawNightFireflies: drawNightFireflies
  };
});
