'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const CourierArt = require('../public/js/client/courier.js');
const BuildersHutArt = require('../public/js/client/buildershut.js');
const DayNight = require('../public/js/client/daynight.js');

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
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', globalAlpha: 1, globalCompositeOperation: 'source-over',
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
    mod.drawAnim(ctx, built[animKey][0], 0, 0, 1, 1.4, helpers.P);

    assert.ok(b.ops > 40, `${name} T${tier} drew rich geometry (${b.ops} ops)`);
    assert.ok(b.minX >= -146 && b.maxX <= 146, `${name} T${tier} X bounds [${b.minX.toFixed(1)}, ${b.maxX.toFixed(1)}] inside [-146, 146]`);
    assert.ok(b.minY >= -236 && b.maxY <= 86, `${name} T${tier} Y bounds [${b.minY.toFixed(1)}, ${b.maxY.toFixed(1)}] inside [-236, 86]`);
  }
}

test('CourierArt: 3 tiers, pigeon/horse/sign animations, and 300x330 sprite bounds', () => {
  const l0 = CourierArt.getCourierLayout(0);
  const l2 = CourierArt.getCourierLayout(2);
  assert.ok(l2.loft.topZ > l0.loft.topZ, 'Higher tier dovecote tower is taller');

  const p0 = CourierArt.computePigeonsState(0.1, 2);
  const p1 = CourierArt.computePigeonsState(1.6, 2);
  assert.ok(p0.length >= 3, 'Tier 2 has at least 3 circling pigeons');
  assert.notEqual(p0[0].dx, p1[0].dx, 'Pigeons orbit over time');

  const h0 = CourierArt.computeCourierHorseState(0.2);
  const h1 = CourierArt.computeCourierHorseState(1.1);
  assert.notEqual(h0.headNod, h1.headNod, 'Courier horse head animates');

  const s0 = CourierArt.computeSignAndLanternState(0.2);
  const s1 = CourierArt.computeSignAndLanternState(1.5);
  assert.notEqual(s0.signSway, s1.signSway, 'Post sign swings gently');

  assertSpriteBounds('CourierArt', CourierArt, 'couriers');
});

test('BuildersHutArt: 3 tiers, crane hoist, carpenter hammer & architect animations, and 300x330 sprite bounds', () => {
  const l0 = BuildersHutArt.getBuildersHutLayout(0);
  const l2 = BuildersHutArt.getBuildersHutLayout(2);
  assert.ok(l2.crane.topZ > l0.crane.topZ, 'Higher tier crane mast is taller');

  const c0 = BuildersHutArt.computeCraneHoistState(0.1, l2);
  const c1 = BuildersHutArt.computeCraneHoistState(2.2, l2);
  assert.notEqual(c0.cycle, c1.cycle, 'Crane hoist lifts and lowers stone block');
  assert.ok(c0.cycle >= 0 && c0.cycle <= 1);
  assert.notEqual(c0.loadZ, c1.loadZ, 'Stone block height changes over cycle');

  const w0 = BuildersHutArt.computeCarpenterState(0.2);
  const w1 = BuildersHutArt.computeCarpenterState(1.1);
  assert.notEqual(w0.armAngle, w1.armAngle, 'Carpenter hammer animates');

  const a0 = BuildersHutArt.computeArchitectState(0.2);
  const a1 = BuildersHutArt.computeArchitectState(1.4);
  assert.notEqual(a0.handPoint, a1.handPoint, 'Architect gestures over drafting table');

  assertSpriteBounds('BuildersHutArt', BuildersHutArt, 'buildershuts');
});

test('DayNight: day/dusk/night phases, smooth cycle transitions, and unique light signatures for all 24 buildings', () => {
  const day = DayNight.evaluateCycle(0, 'day');
  const dusk = DayNight.evaluateCycle(0, 'dusk');
  const night = DayNight.evaluateCycle(0, 'night');

  assert.equal(day.phase, 'day');
  assert.equal(day.onlyWallGuards, false);
  assert.equal(day.lampAlpha, 0);

  assert.equal(dusk.phase, 'dusk');
  assert.equal(dusk.onlyWallGuards, false);
  assert.ok(dusk.duskFactor > 0.5 && dusk.lampAlpha > 0.4, 'Dusk activates warm twilight and lamps');

  assert.equal(night.phase, 'night');
  assert.equal(night.onlyWallGuards, true);
  assert.ok(night.nightFactor >= 0.9 && night.lampAlpha >= 0.9, 'Night activates full darkness and building lighting');

  // Auto cycle follows real 24-hour local system clock across day, dusk, dawn, and night
  const seen = new Set();
  for (let h = 0; h < 24; h++) {
    const ts = new Date(2026, 5, 15, h, 30, 0).getTime();
    seen.add(DayNight.evaluateCycle(ts, 'auto').phase);
  }
  assert.ok(seen.has('day') && seen.has('dusk') && seen.has('night'), 'Auto cycle covers day, dusk, and night over 24h');
  assert.equal(DayNight.evaluateCycle(new Date(2026, 5, 15, 13, 0, 0).getTime(), 'auto').phase, 'day');
  assert.equal(DayNight.evaluateCycle(new Date(2026, 5, 15, 18, 50, 0).getTime(), 'auto').phase, 'dusk');
  assert.equal(DayNight.evaluateCycle(new Date(2026, 5, 15, 23, 15, 0).getTime(), 'auto').phase, 'night');
  assert.equal(DayNight.evaluateCycle(new Date(2026, 5, 15, 2, 30, 0).getTime(), 'auto').onlyWallGuards, true);

  // Every single one of the 24 city building types has a unique light profile & signature
  const ALL_TYPES = [
    'cityhall', 'castle', 'barracks', 'archeryrange', 'stable', 'siegeworkshop',
    'academy', 'lyceum', 'hospital', 'storehouse', 'tradingpost', 'shop',
    'tavern', 'alliancecenter', 'watchtower', 'scoutcamp', 'monument',
    'courier', 'buildershut', 'blacksmith', 'farm', 'lumbermill', 'quarry', 'goldmine'
  ];
  const signatures = new Set();
  const { ctx } = makeBoundsCtx();
  const P = (x, y, z) => [(x - y) * 32, (x + y) * 16 - (z || 0)];

  for (const t of ALL_TYPES) {
    const prof = DayNight.getBuildingLightProfile(t, 2);
    assert.ok(prof && prof.sources.length >= 2, `${t} has at least 2 distinct light sources`);
    assert.ok(!signatures.has(prof.signature), `${t} light signature "${prof.signature}" must be unique`);
    signatures.add(prof.signature);
    // Render check without throwing
    DayNight.drawBuildingNightLights(ctx, { t, l: 20, x: 10, y: 10 }, 1.5, 1.0, P);
  }
  assert.equal(signatures.size, ALL_TYPES.length);

  // Wall & guard lantern halo render without throwing
  DayNight.drawWallNightLights(ctx, [[0, 0], [42, 42]], 30, 1.2, 1.0, P);
  DayNight.drawGuardLanternHalo(ctx, 100, 100, 1.2, 1.0, 3);
  DayNight.drawAtmosphereTint(ctx, 1440, 900, night);
  DayNight.drawNightFireflies(ctx, 1.2, 1.0, (x, y) => [x * 32, y * 16]);
});

test('City: circular stone foundations & stone walkways cover all 39 slots, day traffic thrives, night shows only wall lantern guards', () => {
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
      People: { look: (role, seed) => ({ role, seed }) },
      DayNight: DayNight
    }
  };
  sandbox.self = sandbox.window;
  vm.runInNewContext(code, sandbox);
  const City = sandbox.window.City;

  // Count total building slots in SLOTS
  let totalSlots = 0;
  for (const slots of Object.values(City.SLOTS)) {
    totalSlots += Array.isArray(slots[0]) ? slots.length : 1;
  }
  assert.equal(totalSlots, 39, 'Expected 39 building slots');

  // 1. Circular stone foundations exist under ALL 39 slots
  const foundations = City.getFoundations();
  assert.equal(foundations.length, totalSlots, 'Every building slot has a circular stone foundation');
  for (const f of foundations) {
    assert.ok(f.radius >= 1.15, `Foundation for ${f.t}#${f.n} has valid radius (${f.radius})`);
  }

  // 2. Stone walkways connect EVERY building slot to the stone road network
  const paths = City.getBuildingPaths();
  for (const [type, slots] of Object.entries(City.SLOTS)) {
    const arr = Array.isArray(slots[0]) ? slots : [slots];
    arr.forEach((pos, idx) => {
      const hit = paths.find((p) => p.t === type && p.n === idx + 1);
      assert.ok(hit, `Building ${type}#${idx + 1} has a connecting stone walkway`);
      assert.equal(hit.x0, pos[0]);
      assert.equal(hit.y0, pos[1]);
      assert.ok(Math.hypot(hit.x1 - hit.x0, hit.y1 - hit.y0) > 0.2, `Walkway for ${type}#${idx + 1} connects to road`);
    });
  }

  // 3. Secondary stone quarter roads exist across all 4 quadrants
  const distRoads = City.getDistrictRoads();
  assert.ok(distRoads.length >= 10, `Expected stone district roads across all 4 quarters, got ${distRoads.length}`);

  // 4. Night mode: ONLY wall-perimeter guards patrolling beside the walls
  City.setTimeOfDay('night');
  assert.equal(City.getTimeOfDay(0).onlyWallGuards, true);
  const nightWalkers = City.stepWalkersForTest(true, 0.2, 5.0);
  assert.equal(nightWalkers.length, City.getWallNightPatrols().length, 'All 8 wall sections have a night patrol guard');
  for (const w of nightWalkers) {
    assert.equal(w.kind, 'wallguard', 'Only wallguard walkers allowed at night');
    for (const pt of w.path.pts) {
      const nearWall = pt[0] <= 2.1 || pt[0] >= 39.9 || pt[1] <= 2.1 || pt[1] >= 39.9;
      assert.ok(nearWall, `Night wall guard point (${pt[0]}, ${pt[1]}) must stay beside the city wall`);
    }
  }

  // 5. Day mode: night wall guards clear out, lively pedestrians/riders/carts/patrols populate the stone roads
  City.setTimeOfDay('day');
  assert.equal(City.getTimeOfDay(0).onlyWallGuards, false);
  const dayWalkers = City.stepWalkersForTest(false, 0.2, 6.0);
  assert.ok(dayWalkers.length >= 12, `Expected lively daytime crowd (>= 12), got ${dayWalkers.length}`);
  assert.ok(dayWalkers.every((w) => w.kind !== 'wallguard'), 'No night wall guards during day');
});
