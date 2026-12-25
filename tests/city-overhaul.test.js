'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const StorehouseArt = require('../public/js/client/storehouse.js');
const ShopArt = require('../public/js/client/shop.js');
const CityHallArt = require('../public/js/client/cityhall.js');
const MonumentArt = require('../public/js/client/monument.js');
const NatureArt = require('../public/js/client/nature.js');

function makeBoundsCtx() {
  const b = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, ops: 0 };
  const track = (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < b.minX) b.minX = x;
    if (x > b.maxX) b.maxX = x;
    if (y < b.minY) b.minY = y;
    if (y > b.maxY) b.maxY = y;
    b.ops++;
  };
  let tx = 0, ty = 0;
  const stack = [];
  const ctx = {
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', globalAlpha: 1,
    save() { stack.push([tx, ty]); },
    restore() { const s = stack.pop(); if (s) { tx = s[0]; ty = s[1]; } },
    translate(x, y) { tx += x; ty += y; },
    rotate() {},
    scale() {},
    transform() {},
    beginPath() {},
    closePath() {},
    moveTo(x, y) { track(x + tx, y + ty); },
    lineTo(x, y) { track(x + tx, y + ty); },
    quadraticCurveTo(cx, cy, x, y) { track(cx + tx, cy + ty); track(x + tx, y + ty); },
    bezierCurveTo(c1x, c1y, c2x, c2y, x, y) { track(c1x + tx, c1y + ty); track(c2x + tx, c2y + ty); track(x + tx, y + ty); },
    arc(x, y, r) { track(x + tx - r, y + ty - r); track(x + tx + r, y + ty + r); },
    ellipse(x, y, rx, ry) { track(x + tx - rx, y + ty - ry); track(x + tx + rx, y + ty + ry); },
    rect(x, y, w, h) { track(x + tx, y + ty); track(x + tx + w, y + ty + h); },
    roundRect(x, y, w, h) { track(x + tx, y + ty); track(x + tx + w, y + ty + h); },
    fillRect(x, y, w, h) { track(x + tx, y + ty); track(x + tx + w, y + ty + h); },
    strokeRect(x, y, w, h) { track(x + tx, y + ty); track(x + tx + w, y + ty + h); },
    fill() {},
    stroke() {},
    createRadialGradient() { return { addColorStop() {} }; },
    createLinearGradient() { return { addColorStop() {} }; }
  };
  return { ctx, b };
}

function makeHelpers() {
  const P = (x, y, z) => [(x - y) * 32, (x + y) * 16 - (z || 0)];
  const custom = (x, y, z, draw) => ({ d: x + y, z, draw });
  return { P, custom, rnd: () => () => 0.5, hash: () => 42 };
}

function assertSpriteBounds(name, mod, animKey) {
  const helpers = makeHelpers();
  for (let tier = 0; tier <= 2; tier++) {
    const built = mod.build(tier, { accent: '#c93b2b' }, helpers);
    assert.ok(Array.isArray(built.prims) && built.prims.length >= 2, `${name} T${tier} returns primitives`);
    assert.ok(Array.isArray(built[animKey]) && built[animKey].length === 1, `${name} T${tier} returns ${animKey}`);

    const { ctx, b } = makeBoundsCtx();
    built.prims.forEach((p) => p.draw(ctx));
    mod.drawAnim(ctx, built[animKey][0], 0, 0, 1, 1.35, helpers.P);

    assert.ok(b.ops > 40, `${name} T${tier} drew meaningful geometry (${b.ops} ops)`);
    // Sprite canvas is 300x330 with ox=150, oy=240 => X in [-150, 150], Y in [-240, 90]
    assert.ok(b.minX >= -146 && b.maxX <= 146, `${name} T${tier} X bounds [${b.minX.toFixed(1)}, ${b.maxX.toFixed(1)}] inside [-146, 146]`);
    assert.ok(b.minY >= -236 && b.maxY <= 86, `${name} T${tier} Y bounds [${b.minY.toFixed(1)}, ${b.maxY.toFixed(1)}] inside [-236, 86]`);
  }
}

test('StorehouseArt: valid 3-tier geometry, smooth hoist/porter animation, and 300x330 sprite bounds', () => {
  const l0 = StorehouseArt.getStorehouseLayout(0);
  const l2 = StorehouseArt.getStorehouseLayout(2);
  assert.ok(l2.hall.ridgeZ > l0.hall.ridgeZ);
  assert.ok(l2.hoist.maxZ > l2.hoist.minZ);

  const h0 = StorehouseArt.computeHoistState(0.2);
  const h1 = StorehouseArt.computeHoistState(1.8);
  assert.notEqual(h0.lift, h1.lift);
  assert.ok(h0.lift >= 0 && h0.lift <= 1);

  const p0 = StorehouseArt.computePorterState(0.3);
  const p1 = StorehouseArt.computePorterState(2.2);
  assert.notEqual(p0.u, p1.u);
  assert.ok(p0.u >= 0 && p0.u <= 1);

  assertSpriteBounds('StorehouseArt', StorehouseArt, 'storehouses');
});

test('ShopArt: valid 3-tier geometry, sparkling gems & incense animation, and 300x330 sprite bounds', () => {
  const l0 = ShopArt.getShopLayout(0);
  const l2 = ShopArt.getShopLayout(2);
  assert.ok(l2.pavilion.finialZ > l0.pavilion.finialZ);
  assert.equal(l2.gems.length, 4);
  assert.equal(l2.lanterns.length, 3);

  const sp0 = ShopArt.computeGemSparkles(0.1);
  const sp1 = ShopArt.computeGemSparkles(1.5);
  assert.equal(sp0.length, 4);
  assert.notEqual(sp0[0].pulse, sp1[0].pulse);

  const mi = ShopArt.computeMerchantAndIncense(1.2);
  assert.equal(mi.wisps.length, 4);

  assertSpriteBounds('ShopArt', ShopArt, 'shops');
});

test('CityHallArt: valid 3-tier palace hierarchy, ticking clock & doves animation, and 300x330 sprite bounds', () => {
  const l0 = CityHallArt.getCityHallLayout(0);
  const l1 = CityHallArt.getCityHallLayout(1);
  const l2 = CityHallArt.getCityHallLayout(2);
  assert.ok(l2.clockTower.flagTopZ > l1.clockTower.flagTopZ);
  assert.ok(l1.clockTower.flagTopZ > l0.clockTower.flagTopZ);
  assert.equal(l0.turrets.filter((tu) => tu.show).length, 2);
  assert.equal(l1.turrets.filter((tu) => tu.show).length, 4);

  const c0 = CityHallArt.computeClockAndBell(0.0);
  const c1 = CityHallArt.computeClockAndBell(2.5);
  assert.notEqual(c0.minuteAngle, c1.minuteAngle);
  assert.notEqual(c0.hourAngle, c1.hourAngle);

  const life = CityHallArt.computePalaceLife(1.7);
  assert.equal(life.flames.length, 2);
  assert.equal(life.doves.length, 3);

  assertSpriteBounds('CityHallArt', CityHallArt, 'cityhalls');
});

test('MonumentArt: valid 3-tier memorial hierarchy, eternal flames & radiance motes, and 300x330 sprite bounds', () => {
  const l0 = MonumentArt.getMonumentLayout(0);
  const l2 = MonumentArt.getMonumentLayout(2);
  assert.ok(l2.statue.peakZ > l0.statue.peakZ);
  assert.equal(l0.columns.length, 0);
  assert.equal(l2.columns.length, 2);
  assert.equal(l2.braziers.length, 4);

  const fl = MonumentArt.computeEternalFlames(1.4);
  assert.equal(fl.length, 4);
  const rd0 = MonumentArt.computeRadianceMotes(0.2);
  const rd1 = MonumentArt.computeRadianceMotes(1.6);
  assert.equal(rd0.motes.length, 6);
  assert.notEqual(rd0.motes[0].rise, rd1.motes[0].rise);

  assertSpriteBounds('MonumentArt', MonumentArt, 'monuments');
});

test('NatureArt: building-scaled tree species and smooth wind, leaf, grass, and water animations', () => {
  for (const kind of ['oak', 'pine', 'birch', 'blossom']) {
    const spec = NatureArt.TREE_SPECS[kind];
    assert.ok(spec, `spec exists for ${kind}`);
    assert.ok(spec.nominalH >= 125 && spec.nominalH <= 170, `${kind} nominalH (${spec.nominalH}) is building-scaled`);
  }

  const wA = NatureArt.computeWindSway(5, 10, 0.5, 'oak');
  const wB = NatureArt.computeWindSway(5, 10, 2.1, 'oak');
  const wC = NatureArt.computeWindSway(22, 31, 0.5, 'oak');
  assert.notEqual(wA.swayX, wB.swayX);
  assert.notEqual(wA.swayX, wC.swayX);
  assert.ok(Math.abs(wA.swayX) < 10);

  const lf0 = NatureArt.computeDriftingLeaf(13, 0.4);
  const lf1 = NatureArt.computeDriftingLeaf(13, 2.0);
  assert.notEqual(lf0.dy, lf1.dy);

  const sh = NatureArt.computeWaterShimmer(3, 1.1);
  assert.ok(sh.alpha > 0 && sh.alpha < 1);
  assert.ok(Number.isFinite(NatureArt.computeGrassSway(10, 12, 1.5)));
});

test('City layout removes all non-clickable cottages and spaces large inside trees safely away from buildings', () => {
  const code = fs.readFileSync(path.join(__dirname, '../public/js/client/city.js'), 'utf8');
  const hashStr = (s) => {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h;
  };
  const sandbox = {
    window: {
      GameData: { CIVS: {}, BUILDINGS: {}, BUILD_ORDER: [] },
      Art: { hash: hashStr, rnd: () => () => 0.5, shade: (c) => c, P: (x, y, z) => [(x - y) * 32, (x + y) * 16 - (z || 0)], cityProps: {} },
      People: {},
      NatureArt: NatureArt
    }
  };
  sandbox.self = sandbox.window;
  vm.runInNewContext(code, sandbox);
  const City = sandbox.window.City;

  const inside = City.getInsideTrees();
  assert.ok(inside.length >= 8, `Expected scenic park trees inside city, got ${inside.length}`);
  for (const tr of inside) {
    assert.equal(tr.cottage, undefined, 'No non-clickable cottages allowed inside city');
    assert.ok(['oak', 'pine', 'birch', 'blossom'].includes(tr.kind), `Valid tree species: ${tr.kind}`);
    assert.ok(tr.s >= 0.85, `Inside tree scale (${tr.s}) should be building-scaled`);
    const tp = [(tr.x - tr.y) * 32, (tr.x + tr.y) * 16];
    for (const [type, slots] of Object.entries(City.SLOTS)) {
      const list = Array.isArray(slots[0]) ? slots : [slots];
      for (const pos of list) {
        const dist = Math.hypot(pos[0] - tr.x, pos[1] - tr.y);
        assert.ok(dist >= 2.2, `Inside tree at (${tr.x.toFixed(1)},${tr.y.toFixed(1)}) too close (${dist.toFixed(2)}) to ${type}`);
        const bp = [(pos[0] - pos[1]) * 32, (pos[0] + pos[1]) * 16];
        const overlapsCenter = (tp[0] + 45 > bp[0] - 40 && tp[0] - 45 < bp[0] + 40 && tp[1] + 5 > bp[1] - 55 && tp[1] - 120 < bp[1] + 25);
        assert.equal(overlapsCenter, false, `Inside tree at (${tr.x.toFixed(1)},${tr.y.toFixed(1)}) canopy overlaps ${type}`);
      }
    }
  }

  const outside = City.getOutsideTrees();
  assert.ok(outside.back.length >= 15, `Expected back outside groves, got ${outside.back.length}`);
  assert.ok(outside.front.length >= 10, `Expected front outside groves, got ${outside.front.length}`);
});
