'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const BarracksArt = require('../public/js/client/barracks.js');

function P(x, y, z) {
  return [(x - y) * 32, (x + y) * 16 - (z || 0)];
}

function makeMockCtx() {
  const calls = { drawOps: 0, minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  const stack = [];
  let tx = 0, ty = 0, sx = 1, sy = 1;
  const track = (x, y) => {
    const gx = tx + x * sx;
    const gy = ty + y * sy;
    if (Number.isFinite(gx) && Number.isFinite(gy)) {
      if (gx < calls.minX) calls.minX = gx;
      if (gx > calls.maxX) calls.maxX = gx;
      if (gy < calls.minY) calls.minY = gy;
      if (gy > calls.maxY) calls.maxY = gy;
    }
  };
  const noop = () => {};
  const grad = { addColorStop: noop };
  return {
    calls,
    save: () => { stack.push([tx, ty, sx, sy]); },
    restore: () => {
      const s = stack.pop();
      if (s) { tx = s[0]; ty = s[1]; sx = s[2]; sy = s[3]; }
    },
    translate: (dx, dy) => { tx += dx * sx; ty += dy * sy; },
    rotate: noop,
    scale: (kx, ky) => { sx *= kx; sy *= ky; },
    transform: noop,
    beginPath: noop,
    closePath: noop,
    clip: noop,
    moveTo: (x, y) => { track(x, y); },
    lineTo: (x, y) => { track(x, y); },
    quadraticCurveTo: (cpx, cpy, x, y) => { track(cpx, cpy); track(x, y); },
    bezierCurveTo: (cp1x, cp1y, cp2x, cp2y, x, y) => { track(cp1x, cp1y); track(cp2x, cp2y); track(x, y); },
    arc: (x, y, r) => { track(x - r, y - r); track(x + r, y + r); },
    ellipse: (x, y, rx, ry) => { track(x - rx, y - ry); track(x + rx, y + ry); },
    rect: (x, y, w, h) => { track(x, y); track(x + w, y + h); },
    fillRect: (x, y, w, h) => { track(x, y); track(x + w, y + h); calls.drawOps++; },
    strokeRect: (x, y, w, h) => { track(x, y); track(x + w, y + h); calls.drawOps++; },
    fill: () => { calls.drawOps++; },
    stroke: () => { calls.drawOps++; },
    createLinearGradient: () => grad,
    createRadialGradient: () => grad
  };
}

test('getBarracksLayout produces valid garrison hierarchy across all 3 tiers', () => {
  const layouts = [0, 1, 2].map((t) => BarracksArt.getBarracksLayout(t));

  for (let i = 0; i < layouts.length; i++) {
    const L = layouts[i];
    assert.equal(L.tier, i);
    assert.ok(L.main.wallTop > L.main.wallH1, '2nd floor must rise above stone ground floor');
    assert.ok(L.main.peakZ > L.main.wallTop, 'main roof ridge must rise above 2nd floor');
    assert.ok(L.turret.flagTopZ > L.turret.finialZ && L.turret.finialZ > L.turret.spireZ && L.turret.spireZ > L.turret.wallTop);
    assert.equal(L.chimneys.length, 2, 'barracks must have 2 brick chimneys');
    assert.equal(L.torches.length, 2, 'barracks gate must have 2 flanking torches');
    assert.equal(L.wallBanners.length, 2, 'barracks facade must have 2 hanging banners');
    assert.equal(L.dummies.length, 2, 'barracks training yard must have 2 straw dummies');
  }

  assert.ok(layouts[1].turret.flagTopZ > layouts[0].turret.flagTopZ);
  assert.ok(layouts[2].turret.flagTopZ > layouts[1].turret.flagTopZ);
});

test('computeBannerFlagWave and computeWallBannersWave oscillate smoothly over time', () => {
  const f0 = BarracksArt.computeBannerFlagWave(0.1);
  const f1 = BarracksArt.computeBannerFlagWave(0.9);
  assert.notEqual(f0.wave1, f1.wave1);
  assert.ok(Math.abs(f1.wave3) <= 5.0);

  const w0 = BarracksArt.computeWallBannersWave(0.2);
  const w1 = BarracksArt.computeWallBannersWave(1.2);
  assert.notEqual(w0.waveA, w1.waveA);
  assert.notEqual(w0.waveA, w0.waveB);
});

test('computeTorchFlicker animates both gate torches independently', () => {
  const t0 = BarracksArt.computeTorchFlicker(0.2);
  const t1 = BarracksArt.computeTorchFlicker(1.0);
  assert.equal(t0.length, 2);
  assert.notEqual(t0[0].height, t1[0].height);
  assert.notEqual(t0[0].sway, t0[1].sway);
  for (const f of t1) {
    assert.ok(f.intensity > 0.5 && f.intensity <= 1.2);
    assert.ok(f.height > 3.0 && f.height < 10.0);
  }
});

test('computeDummyWobble produces bounded training wobble for both straw dummies', () => {
  for (const t of [0.1, 0.5, 1.3, 2.7, 4.4]) {
    const wob = BarracksArt.computeDummyWobble(t);
    assert.equal(wob.length, 2);
    for (const w of wob) {
      assert.ok(Math.abs(w.tilt) <= 0.25);
      assert.ok(w.strawShake >= 0 && w.strawShake <= 1);
    }
  }
});

test('computeChimneyWisps generates rising fading smoke puffs for both chimneys', () => {
  for (const seed of [0, 1]) {
    const wisps = BarracksArt.computeChimneyWisps(2.1, seed);
    assert.ok(wisps.length >= 5);
    for (const w of wisps) {
      assert.ok(w.oy <= 0);
      assert.ok(w.alpha >= 0 && w.alpha <= 1);
      assert.ok(w.r > 0);
    }
  }
});

test('build() returns primitives, 5 garrison soldiers, smoke, barracks and fits strictly inside 300x330 sprite canvas', () => {
  const rnd = (seed) => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const hash = (s) => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  };
  const custom = (x, y, z, draw) => ({ d: x + y, z, draw });

  for (const tier of [0, 1, 2]) {
    const built = BarracksArt.build(tier, {}, { P, custom, rnd, hash });
    assert.ok(Array.isArray(built.prims) && built.prims.length >= 6);
    assert.equal(built.barracks.length, 1);
    assert.equal(built.smoke.length, 2);
    assert.equal(built.actors.length, 5);
    assert.deepEqual(
      built.actors.map((a) => a.barracksUnit),
      ['sergeant', 'recruit', 'spearguard', 'spearguard', 'patrol']
    );

    const ctx = makeMockCtx();
    built.prims.sort((a, b) => (a.d - b.d) || (a.z - b.z));
    for (const prim of built.prims) prim.draw(ctx);

    assert.ok(ctx.calls.drawOps > 180, 'static barracks should issue rich masonry, timber, and shingle draw ops');
    assert.ok(ctx.calls.minX >= -148, `minX ${ctx.calls.minX} should fit inside -150..150`);
    assert.ok(ctx.calls.maxX <= 148, `maxX ${ctx.calls.maxX} should fit inside -150..150`);
    assert.ok(ctx.calls.minY >= -238, `minY ${ctx.calls.minY} should fit inside -240..90`);
    assert.ok(ctx.calls.maxY <= 88, `maxY ${ctx.calls.maxY} should fit inside -240..90`);

    let sparks = 0;
    const animCtx = makeMockCtx();
    for (const t of [0.2, 1.1, 2.4, 4.3]) {
      BarracksArt.drawAnim(animCtx, built.barracks[0], 24.5, 6.2, 1.22, t, P, {
        spark: () => { sparks++; }
      });
    }
    assert.ok(animCtx.calls.drawOps > 120, 'drawAnim should draw dummies, wall banners, torches, war banner, and smoke');
    assert.ok(sparks >= 0);
  }
});
