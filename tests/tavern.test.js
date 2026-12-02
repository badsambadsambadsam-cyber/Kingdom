'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const TavernArt = require('../public/js/client/tavern.js');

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

test('getTavernLayout produces valid L-shaped geometry across all 3 tiers', () => {
  const layouts = [0, 1, 2].map((t) => TavernArt.getTavernLayout(t));

  for (let i = 0; i < layouts.length; i++) {
    const L = layouts[i];
    assert.equal(L.tier, i);
    assert.ok(L.main.wallTop > L.main.wallH1, '2nd floor top must exceed 1st floor height');
    assert.ok(L.main.peakZ > L.main.wallTop, 'main roof ridge must rise above wallTop');
    assert.ok(L.wing.peakZ > L.wing.wallTop, 'right wing roof ridge must rise above wing wallTop');
    assert.ok(L.cupola.vaneZ > L.cupola.spireZ && L.cupola.spireZ > L.cupola.roofZ, 'cupola spire and weathervane must rise monotonically');
    assert.equal(L.chimneys.length, 2, 'tavern must have 2 brick chimneys');
    assert.equal(L.lanterns.length, 2, 'tavern entrance must have 2 hanging lanterns');
    assert.equal(L.banners.length, 2, 'tavern right wing must have 2 hanging banners');
    assert.equal(L.horses.length, 2, 'tavern wagon must have 2 draft horses');
    assert.ok(L.glowWindows.length >= 5, 'tavern should animate hearthlight glow on windows');
  }

  assert.ok(layouts[1].main.peakZ > layouts[0].main.peakZ);
  assert.ok(layouts[2].main.peakZ > layouts[1].main.peakZ);
});

test('computeWeathervaneState turns smoothly on the wind', () => {
  const s0 = TavernArt.computeWeathervaneState(0);
  const s1 = TavernArt.computeWeathervaneState(1.2);
  assert.notEqual(s0.yaw, s1.yaw);
  assert.ok(Math.abs(s1.scaleX) <= 1.0001);
  assert.ok(Math.abs(s1.tilt) <= 0.15);
});

test('computeLanternState produces bounded sway and warm flickering glow', () => {
  for (const t of [0, 0.5, 1.4, 3.1, 6.7]) {
    const ls = TavernArt.computeLanternState(t);
    assert.ok(Math.abs(ls.swayL) <= 0.25);
    assert.ok(Math.abs(ls.swayR) <= 0.25);
    assert.ok(ls.glowL > 0.4 && ls.glowL <= 1.15);
    assert.ok(ls.glowR > 0.4 && ls.glowR <= 1.15);
    assert.ok(ls.windowGlow > 0.5 && ls.windowGlow <= 1.15);
  }
});

test('computeBannerWave oscillates both banners smoothly out of phase', () => {
  const w0 = TavernArt.computeBannerWave(0.2);
  const w1 = TavernArt.computeBannerWave(1.1);
  assert.notEqual(w0.waveA, w1.waveA);
  assert.notEqual(w0.waveA, w0.waveB);
  assert.ok(Math.abs(w1.waveA) <= 4.0);
  assert.ok(Math.abs(w1.waveB) <= 4.0);
});

test('computeTeamHorsesIdle produces bounded independent motion for both horses', () => {
  for (const t of [0, 0.8, 2.4, 5.2, 8.9]) {
    const pair = TavernArt.computeTeamHorsesIdle(t);
    assert.equal(pair.length, 2);
    for (const h of pair) {
      assert.ok(Math.abs(h.breath) <= 1.2);
      assert.ok(Math.abs(h.headNod) <= 2.5);
      assert.ok(Math.abs(h.tailSwish) <= 4.5);
      assert.ok(h.hoofLift >= 0 && h.hoofLift <= 2.5);
    }
  }
});

test('computeChimneyWisps generates rising fading puffs for each chimney', () => {
  for (const seed of [0, 1]) {
    const wisps = TavernArt.computeChimneyWisps(2.3, seed);
    assert.ok(wisps.length >= 5);
    for (const w of wisps) {
      assert.ok(w.oy <= 0, 'smoke wisps should rise upward');
      assert.ok(w.alpha >= 0 && w.alpha <= 1);
      assert.ok(w.r > 0);
    }
  }
});

test('build() returns primitives, 4 heroes, smoke, taverns and stays inside 300x330 sprite canvas', () => {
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
    const built = TavernArt.build(tier, {}, { P, custom, rnd, hash });
    assert.ok(Array.isArray(built.prims) && built.prims.length >= 8);
    assert.equal(built.taverns.length, 1);
    assert.equal(built.smoke.length, 2);
    assert.equal(built.actors.length, 4);
    assert.deepEqual(
      built.actors.map((a) => a.tavernHero),
      ['warrior', 'wizard', 'adventurer', 'townsman']
    );

    // Render static primitives into mock ctx centered at sprite origin (ox=150, oy=240)
    const ctx = makeMockCtx();
    built.prims.sort((a, b) => (a.d - b.d) || (a.z - b.z));
    for (const prim of built.prims) prim.draw(ctx);

    assert.ok(ctx.calls.drawOps > 120, 'static tavern should issue substantial draw operations');
    // Sprite canvas is 300x330 with origin at (150, 240) -> x in [-150, 150], y in [-240, 90]
    assert.ok(ctx.calls.minX >= -148, `minX ${ctx.calls.minX} should fit inside -150..150`);
    assert.ok(ctx.calls.maxX <= 148, `maxX ${ctx.calls.maxX} should fit inside -150..150`);
    assert.ok(ctx.calls.minY >= -238, `minY ${ctx.calls.minY} should fit inside -240..90`);
    assert.ok(ctx.calls.maxY <= 88, `maxY ${ctx.calls.maxY} should fit inside -240..90`);

    // Exercise live animation renderer across multiple timestamps
    const animCtx = makeMockCtx();
    for (const t of [0.2, 1.0, 2.5, 4.1]) {
      TavernArt.drawAnim(animCtx, built.taverns[0], 7, 12.5, 1.0, t, P);
    }
    assert.ok(animCtx.calls.drawOps > 120, 'drawAnim should render horses, lanterns, glow, banners, weathervane, and smoke');
  }
});
