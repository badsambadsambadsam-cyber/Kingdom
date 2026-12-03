'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const WatchtowerArt = require('../public/js/client/watchtower.js');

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

test('getWatchtowerLayout produces valid tapered stone, timber, deck, and roof hierarchy across all 3 tiers', () => {
  const layouts = [0, 1, 2].map((t) => WatchtowerArt.getWatchtowerLayout(t));

  for (let i = 0; i < layouts.length; i++) {
    const L = layouts[i];
    assert.equal(L.tier, i);
    assert.ok(L.stone.rBot > L.stone.rTop, 'stone tower must taper inward upward');
    assert.ok(L.mid.r > L.stone.rTop, 'timber mid-story must overhang stone top');
    assert.ok(L.deck.r > L.mid.r, 'lookout deck must overhang timber mid-story');
    assert.ok(L.roof.r > L.deck.r, 'blue shingled roof eaves must flare beyond lookout deck');
    assert.ok(L.roof.flagTopZ > L.roof.finialZ && L.roof.finialZ > L.roof.peakZ && L.roof.peakZ > L.roof.z0);
    assert.equal(L.torches.length, 4, 'watchtower must have 4 torches (2 door + 2 upper corners)');
    assert.equal(L.shields.length, 2, 'watchtower must have 2 parapet kite shields');
  }

  assert.ok(layouts[1].roof.flagTopZ > layouts[0].roof.flagTopZ);
  assert.ok(layouts[2].roof.flagTopZ > layouts[1].roof.flagTopZ);
});

test('computeFlagWave ripples swallowtail banner smoothly over time', () => {
  const w0 = WatchtowerArt.computeFlagWave(0.1);
  const w1 = WatchtowerArt.computeFlagWave(0.9);
  assert.notEqual(w0.wave1, w1.wave1);
  assert.notEqual(w0.wave2, w1.wave2);
  assert.ok(Math.abs(w1.wave3) <= 4.5);
});

test('computeTorchFlicker animates all 4 torches independently with bounded glow', () => {
  const f0 = WatchtowerArt.computeTorchFlicker(0.3);
  const f1 = WatchtowerArt.computeTorchFlicker(1.1);
  assert.equal(f0.length, 4);
  assert.notEqual(f0[0].height, f1[0].height);
  assert.notEqual(f0[0].sway, f0[2].sway);
  for (const f of f1) {
    assert.ok(f.intensity > 0.5 && f.intensity <= 1.2);
    assert.ok(f.height > 3.0 && f.height < 10.0);
  }
});

test('computeBellSwing alternates gentle breeze sway and periodic alarm ring', () => {
  const gentle = WatchtowerArt.computeBellSwing(1.0);
  const ringing = WatchtowerArt.computeBellSwing(6.1); // (6.1 * 0.14) % 1 = 0.854 -> ringing!
  assert.equal(gentle.ringing, false);
  assert.equal(ringing.ringing, true);
  assert.ok(Math.abs(gentle.angle) <= 0.1);
  assert.ok(Math.abs(ringing.angle) <= 0.35);
});

test('computeHoistState raises/lowers supply basket and spins pulley wheel in sync', () => {
  const h0 = WatchtowerArt.computeHoistState(0.0);
  const h1 = WatchtowerArt.computeHoistState(2.2);
  assert.notEqual(h0.dropFrac, h1.dropFrac);
  assert.notEqual(h0.wheelAngle, h1.wheelAngle);
  assert.ok(h1.dropFrac >= 0.25 && h1.dropFrac <= 1.0);
  assert.ok(Math.abs(h1.sway) <= 2.5);
});

test('computeSentryState scans left and right with bounded breathing and spear lift', () => {
  const dirs = new Set();
  for (let t = 0; t < 12; t += 0.4) {
    const s = WatchtowerArt.computeSentryState(t);
    dirs.add(s.lookDir);
    assert.ok(Math.abs(s.breath) <= 1.0);
    assert.ok(s.spearLift >= 0 && s.spearLift <= 3.0);
  }
  assert.equal(dirs.size, 2, 'sentry should scan both left and right over time');
});

test('build() returns watchtower primitives and fits strictly inside 300x330 sprite canvas', () => {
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
    const built = WatchtowerArt.build(tier, {}, { P, custom, rnd, hash });
    assert.ok(Array.isArray(built.prims) && built.prims.length >= 5);
    assert.equal(built.watchtowers.length, 1);
    assert.equal(built.flags.length, 0);
    assert.equal(built.fire.length, 0);

    const ctx = makeMockCtx();
    built.prims.sort((a, b) => (a.d - b.d) || (a.z - b.z));
    for (const prim of built.prims) prim.draw(ctx);

    assert.ok(ctx.calls.drawOps > 120, 'static watchtower should render rich stone, wood, and blue shingles');
    assert.ok(ctx.calls.minX >= -148, `minX ${ctx.calls.minX} should fit inside -150..150`);
    assert.ok(ctx.calls.maxX <= 148, `maxX ${ctx.calls.maxX} should fit inside -150..150`);
    assert.ok(ctx.calls.minY >= -238, `minY ${ctx.calls.minY} should fit inside -240..90`);
    assert.ok(ctx.calls.maxY <= 88, `maxY ${ctx.calls.maxY} should fit inside -240..90`);

    let sparks = 0;
    const animCtx = makeMockCtx();
    for (const t of [0.2, 1.4, 3.1, 6.1]) {
      WatchtowerArt.drawAnim(animCtx, built.watchtowers[0], 27.6, 18.8, 1.22, t, P, {
        spark: () => { sparks++; }
      });
    }
    assert.ok(animCtx.calls.drawOps > 140, 'drawAnim should draw hoist, bell, sentry, parapet, torches, and flag');
    assert.ok(sparks >= 0);
  }
});
