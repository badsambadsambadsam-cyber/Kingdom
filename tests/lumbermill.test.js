'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const LumbermillArt = require('../public/js/client/lumbermill.js');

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

test('getLumbermillLayout produces valid geometry across all 3 tiers', () => {
  const layouts = [0, 1, 2].map((t) => LumbermillArt.getLumbermillLayout(t));

  for (let i = 0; i < layouts.length; i++) {
    const L = layouts[i];
    assert.equal(L.tier, i);
    assert.ok(L.cabin.wallTop > L.cabin.baseH, 'wallTop must exceed stone foundation height');
    assert.ok(L.cabin.peakZ > L.cabin.wallTop, 'roof peak must exceed wallTop');
    // Saw blade stays cleanly visible below porch eave
    const bladeTopZ = L.saw.z + L.saw.radius;
    assert.ok(bladeTopZ < L.porch.zEave, `saw top (${bladeTopZ}) should sit below porch eave (${L.porch.zEave})`);
    // Waterwheel clears the right-wall window
    const wheelMaxY = L.wheel.y + L.wheel.ry;
    assert.ok(wheelMaxY < 0.14, `waterwheel maxY (${wheelMaxY}) should stay clear of right-wall window`);
    // Chimney rises above roof base
    assert.ok(L.chimney.topZ > L.chimney.baseZ);
  }

  // Higher tiers grow taller
  assert.ok(layouts[1].cabin.wallTop > layouts[0].cabin.wallTop);
  assert.ok(layouts[2].cabin.wallTop > layouts[1].cabin.wallTop);
});

test('computeWaterwheelState rotates smoothly with 12 paddles, 6 spokes, and splash drops', () => {
  const s0 = LumbermillArt.computeWaterwheelState(0);
  const s1 = LumbermillArt.computeWaterwheelState(1.25);

  assert.equal(s0.paddles.length, 12);
  assert.equal(s0.spokes.length, 6);
  assert.ok(s0.drops.length >= 6);
  assert.notEqual(s0.angle, s1.angle);
  assert.ok(s1.angle > s0.angle, 'wheel angle should advance monotonically with time');

  for (const drop of s1.drops) {
    assert.ok(drop.phase >= 0 && drop.phase <= 1);
    assert.ok(drop.alpha >= 0 && drop.alpha <= 1);
    assert.ok(drop.dropZ >= 0);
  }
});

test('computeSawState spins blade rapidly and alternates between cutting and reset phases', () => {
  const sCut = LumbermillArt.computeSawState(1.0);
  const sLater = LumbermillArt.computeSawState(1.1);
  // cycle = (t * 0.26) % 1 -> t = 3.55 gives cycle = 0.923 (reset phase)
  const sReset = LumbermillArt.computeSawState(3.55);

  assert.ok(sLater.bladeAngle > sCut.bladeAngle, 'circular saw must spin forward');
  assert.equal(sCut.cutting, true, 'at t=1.0 saw should be in active cutting phase');
  assert.ok(sCut.sawdust.length >= 8);
  assert.ok(sCut.feed >= 0 && sCut.feed <= 1);

  assert.equal(sReset.cutting, false, 'near end of feed cycle log should reset for next cut');
  assert.ok(sReset.feed >= 0 && sReset.feed <= 1);
  assert.equal(sReset.jitter, 0);
});

test('computeHorseIdle produces bounded natural idle motion', () => {
  for (const t of [0, 0.7, 2.3, 4.9, 9.1]) {
    const h = LumbermillArt.computeHorseIdle(t);
    assert.ok(Math.abs(h.breath) <= 1.2);
    assert.ok(Math.abs(h.headNod) <= 2.5);
    assert.ok(Math.abs(h.tailSwish) <= 4.5);
    assert.ok(h.hoofLift >= 0 && h.hoofLift <= 2.5);
  }
});

test('computeChimneyWisps generates rising fading puffs', () => {
  const wisps = LumbermillArt.computeChimneyWisps(2.5);
  assert.ok(wisps.length >= 5);
  for (const w of wisps) {
    assert.ok(w.oy <= 0, 'chimney smoke should rise upward (negative screen Y)');
    assert.ok(w.alpha >= 0 && w.alpha <= 1);
    assert.ok(w.r > 0);
  }
});

test('build() returns primitives, actors, smoke, sawmills and stays inside 300x330 sprite canvas', () => {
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
    const built = LumbermillArt.build(tier, {}, { P, custom, rnd, hash });
    assert.ok(Array.isArray(built.prims) && built.prims.length >= 8);
    assert.equal(built.sawmills.length, 1);
    assert.equal(built.smoke.length, 1);
    assert.equal(built.actors.length, 2);
    assert.equal(built.actors[0].lumberjack, 'yellow');
    assert.equal(built.actors[1].lumberjack, 'red');

    // Render static primitives into mock ctx centered at sprite origin (ox=150, oy=240)
    const ctx = makeMockCtx();
    built.prims.sort((a, b) => (a.d - b.d) || (a.z - b.z));
    for (const prim of built.prims) prim.draw(ctx);

    assert.ok(ctx.calls.drawOps > 50, 'static lumbermill should issue substantial draw operations');
    // Sprite canvas is 300x330 with origin at (150, 240) -> x in [-150, 150], y in [-240, 90]
    assert.ok(ctx.calls.minX >= -148, `minX ${ctx.calls.minX} should fit inside -150..150`);
    assert.ok(ctx.calls.maxX <= 148, `maxX ${ctx.calls.maxX} should fit inside -150..150`);
    assert.ok(ctx.calls.minY >= -238, `minY ${ctx.calls.minY} should fit inside -240..90`);
    assert.ok(ctx.calls.maxY <= 88, `maxY ${ctx.calls.maxY} should fit inside -240..90`);

    // Exercise live animation renderer across multiple timestamps
    let sparkCount = 0;
    const animCtx = makeMockCtx();
    for (const t of [0.1, 0.9, 2.2, 3.9]) {
      LumbermillArt.drawAnim(animCtx, built.sawmills[0], 10.6, 19.2, 1.22, t, P, {
        spark: () => { sparkCount++; }
      });
    }
    assert.ok(animCtx.calls.drawOps > 100, 'drawAnim should draw waterwheel, saw, horse, and smoke');
    assert.ok(sparkCount >= 0);
  }
});
