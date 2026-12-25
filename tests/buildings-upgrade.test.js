'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SiegeWorkshopArt = require('../public/js/client/siegeworkshop.js');
const ArcheryRangeArt = require('../public/js/client/archeryrange.js');
const CastleArt = require('../public/js/client/castle.js');
const LyceumArt = require('../public/js/client/lyceum.js');
const GoldmineArt = require('../public/js/client/goldmine.js');
const TradingPostArt = require('../public/js/client/tradingpost.js');

function isoP(x, y, z) {
  return [(x - y) * 32, (x + y) * 16 - (z || 0)];
}

function makeTrackingCtx() {
  const b = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, ops: 0 };
  const stack = [{ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }];
  function cur() { return stack[stack.length - 1]; }
  function rec(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const m = cur();
    const tx = m.a * x + m.c * y + m.e;
    const ty = m.b * x + m.d * y + m.f;
    if (tx < b.minX) b.minX = tx;
    if (tx > b.maxX) b.maxX = tx;
    if (ty < b.minY) b.minY = ty;
    if (ty > b.maxY) b.maxY = ty;
    b.ops++;
  }
  function recR(x, y, rx, ry) {
    rec(x - rx, y - ry);
    rec(x + rx, y + ry);
  }
  const grad = { addColorStop() {} };
  return {
    bounds: b,
    save() { stack.push({ ...cur() }); },
    restore() { if (stack.length > 1) stack.pop(); },
    translate(dx, dy) {
      const m = cur();
      m.e += m.a * dx + m.c * dy;
      m.f += m.b * dx + m.d * dy;
    },
    scale(sx, sy) {
      const m = cur();
      m.a *= sx; m.b *= sx; m.c *= sy; m.d *= sy;
    },
    rotate(ang) {
      const m = cur(), cos = Math.cos(ang), sin = Math.sin(ang);
      const a = m.a * cos + m.c * sin;
      const b2 = m.b * cos + m.d * sin;
      const c = -m.a * sin + m.c * cos;
      const d = -m.b * sin + m.d * cos;
      m.a = a; m.b = b2; m.c = c; m.d = d;
    },
    beginPath() {},
    closePath() {},
    fill() {},
    stroke() {},
    setLineDash() {},
    moveTo(x, y) { rec(x, y); },
    lineTo(x, y) { rec(x, y); },
    quadraticCurveTo(cx, cy, x, y) { rec(cx, cy); rec(x, y); },
    arc(x, y, r) { recR(x, y, r, r); },
    ellipse(x, y, rx, ry) { recR(x, y, rx, ry); },
    rect(x, y, w, h) { rec(x, y); rec(x + w, y + h); },
    fillRect(x, y, w, h) { rec(x, y); rec(x + w, y + h); },
    strokeRect(x, y, w, h) { rec(x, y); rec(x + w, y + h); },
    roundRect(x, y, w, h) { rec(x, y); rec(x + w, y + h); },
    createRadialGradient() { return grad; },
    createLinearGradient() { return grad; }
  };
}

function makeHelpers() {
  return {
    P: isoP,
    custom(x, y, z, draw) { return { d: x + y, z: z || 0, draw }; }
  };
}

const MODULES = [
  { name: 'SiegeWorkshopArt', mod: SiegeWorkshopArt, key: 'siegeworkshops' },
  { name: 'ArcheryRangeArt', mod: ArcheryRangeArt, key: 'archeryranges' },
  { name: 'CastleArt', mod: CastleArt, key: 'castles' },
  { name: 'LyceumArt', mod: LyceumArt, key: 'lyceums' },
  { name: 'GoldmineArt', mod: GoldmineArt, key: 'goldmines' },
  { name: 'TradingPostArt', mod: TradingPostArt, key: 'tradingposts' }
];

test('All six upgraded building modules render within 300x330 sprite bounds across all 3 tiers and animation frames', () => {
  const helpers = makeHelpers();
  for (const entry of MODULES) {
    for (let tier = 0; tier <= 2; tier++) {
      const built = entry.mod.build(tier, {}, helpers);
      assert.ok(Array.isArray(built.prims) && built.prims.length >= 3, `${entry.name} tier ${tier} prims`);
      assert.ok(Array.isArray(built[entry.key]) && built[entry.key].length === 1, `${entry.name} exports ${entry.key}`);

      const ctx = makeTrackingCtx();
      for (const pr of built.prims) pr.draw(ctx);
      assert.ok(ctx.bounds.ops > 40, `${entry.name} tier ${tier} static drawing ops`);
      assert.ok(ctx.bounds.minX > -148 && ctx.bounds.maxX < 148, `${entry.name} tier ${tier} static X [${ctx.bounds.minX.toFixed(1)}, ${ctx.bounds.maxX.toFixed(1)}]`);
      assert.ok(ctx.bounds.minY > -238 && ctx.bounds.maxY < 88, `${entry.name} tier ${tier} static Y [${ctx.bounds.minY.toFixed(1)}, ${ctx.bounds.maxY.toFixed(1)}]`);

      for (const t of [0, 0.7, 2.2, 4.6, 6.8]) {
        const animCtx = makeTrackingCtx();
        entry.mod.drawAnim(animCtx, built[entry.key][0], 0, 0, 1, t, isoP, { night: t > 5 });
        assert.ok(animCtx.bounds.ops > 15, `${entry.name} tier ${tier} anim ops at t=${t}`);
        assert.ok(animCtx.bounds.minX > -148 && animCtx.bounds.maxX < 148, `${entry.name} tier ${tier} anim X at t=${t}: [${animCtx.bounds.minX.toFixed(1)}, ${animCtx.bounds.maxX.toFixed(1)}]`);
        assert.ok(animCtx.bounds.minY > -238 && animCtx.bounds.maxY < 88, `${entry.name} tier ${tier} anim Y at t=${t}: [${animCtx.bounds.minY.toFixed(1)}, ${animCtx.bounds.maxY.toFixed(1)}]`);
      }
    }
  }
});

test('SiegeWorkshopArt pure animation math covers cocking, firing, carpenter hammer, and smoke', () => {
  const l0 = SiegeWorkshopArt.getSiegeLayout(0);
  const l2 = SiegeWorkshopArt.getSiegeLayout(2);
  assert.ok(l2.hall.peakZ > l0.hall.peakZ);
  assert.equal(l2.trebuchet.armored, true);

  const cock = SiegeWorkshopArt.computeTrebuchetState(1.8);
  const fire = SiegeWorkshopArt.computeTrebuchetState(4.65);
  assert.equal(cock.firing, false);
  assert.equal(fire.firing, true);
  assert.ok(fire.slingWhip > 0.5);

  const cp = SiegeWorkshopArt.computeCarpenterState(0.2);
  assert.ok(Number.isFinite(cp.armAngle));
  const fx = SiegeWorkshopArt.computeWorkshopEffects(1.2);
  assert.equal(fx.smoke.length, 4);
  assert.equal(fx.sparks.length, 2);
});

test('ArcheryRangeArt pure animation math covers bow draw, parabolic arrow flight, and target impact', () => {
  const l0 = ArcheryRangeArt.getArcheryLayout(0);
  const l2 = ArcheryRangeArt.getArcheryLayout(2);
  assert.ok(l2.lodge.peakZ > l0.lodge.peakZ);
  assert.equal(l0.targets.length, 3);
  assert.equal(l0.archers.length, 2);

  let sawFlying = false;
  let sawImpact = false;
  for (let t = 0; t < 4.5; t += 0.15) {
    const shots = ArcheryRangeArt.computeArcheryShots(t);
    assert.equal(shots.length, 2);
    for (const s of shots) {
      if (s.arrowU >= 0 && s.arrowU <= 1) sawFlying = true;
      if (Math.abs(s.impactShake) > 0.05) sawImpact = true;
    }
  }
  assert.ok(sawFlying, 'arrows should fly during cycle');
  assert.ok(sawImpact, 'targets should shake on impact');
});

test('CastleArt pure animation math covers patrol walking, banners, braziers, and circling hawks', () => {
  const l0 = CastleArt.getCastleLayout(0);
  const l2 = CastleArt.getCastleLayout(2);
  assert.equal(l0.towers.length, 4);
  assert.ok(l2.keep.peakZ > l0.keep.peakZ);
  assert.ok(l2.towers[0].h > l0.towers[0].h);

  const p1 = CastleArt.computePatrolState(0.5);
  const p2 = CastleArt.computePatrolState(3.5);
  assert.notEqual(p1.wallU, p2.wallU);
  const fh = CastleArt.computeFlamesAndHawks(2.1);
  assert.equal(fh.flames.length, 3);
  assert.equal(fh.hawks.length, 2);
});

test('LyceumArt pure animation math covers fountain jets, ripples, armillary sphere, and philosophers', () => {
  const l0 = LyceumArt.getLyceumLayout(0);
  const l2 = LyceumArt.getLyceumLayout(2);
  assert.ok(l2.temple.peakZ > l0.temple.peakZ);

  const fs1 = LyceumArt.computeFountainAndSphere(0.5);
  const fs2 = LyceumArt.computeFountainAndSphere(2.0);
  assert.equal(fs1.jets.length, 4);
  assert.equal(fs1.ripples.length, 2);
  assert.notEqual(fs1.sphereOuter, fs2.sphereOuter);

  const sf = LyceumArt.computeScholarsAndFoliage(1.1);
  assert.equal(sf.scholars.length, 2);
  assert.equal(sf.flames.length, 2);
});

test('GoldmineArt pure animation math covers headframe hoist, rolling ore cart, sparkles, and smelter', () => {
  const l0 = GoldmineArt.getGoldmineLayout(0);
  const l2 = GoldmineArt.getGoldmineLayout(2);
  assert.ok(l2.headframe.topZ > l0.headframe.topZ);

  const cIn = GoldmineArt.computeMineHoistAndCart(0.1);
  const cOut = GoldmineArt.computeMineHoistAndCart(3.4);
  assert.ok(cOut.cartProgress > cIn.cartProgress + 0.8, 'cart should roll out to end of rails');

  const fx = GoldmineArt.computeGoldSparklesAndSmelter(1.4);
  assert.equal(fx.sparkles.length, 5);
  assert.equal(fx.smoke.length, 4);
});

test('TradingPostArt pure animation math covers caravan horse, canopies, glints, and guild sign', () => {
  const l0 = TradingPostArt.getTradingPostLayout(0);
  const l2 = TradingPostArt.getTradingPostLayout(2);
  assert.equal(l0.stalls.length, 3);
  assert.ok(l2.guild.peakZ > l0.guild.peakZ);

  const ct1 = TradingPostArt.computeCaravanAndTraders(0.2);
  const ct2 = TradingPostArt.computeCaravanAndTraders(1.5);
  assert.notEqual(ct1.horseHeadNod, ct2.horseHeadNod);
  assert.equal(ct1.traders.length, 2);

  const aw = TradingPostArt.computeAwningsAndGlints(1.1);
  assert.equal(aw.glints.length, 3);
});

test('Expanded city layout spaces all 39 building slots cleanly inside walls without crowding or occlusion', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'client', 'city.js'), 'utf8');
  const sandbox = {
    window: {
      GameData: {},
      Art: { cityProps: {} },
      People: {}
    },
    Math,
    Set,
    Array,
    Object
  };
  vm.runInNewContext(src, sandbox);
  const City = sandbox.window.City;
  assert.ok(City && City.SLOTS && City.WALL_BOUNDS, 'City exposes SLOTS and WALL_BOUNDS');

  const L = City.WALL_BOUNDS.L;
  const R = City.WALL_BOUNDS.R;
  assert.ok(R - L >= 40, `Walled interior should be at least 40x40 (got ${R - L})`);

  const allSlots = [];
  for (const [type, val] of Object.entries(City.SLOTS)) {
    if (Array.isArray(val[0])) {
      val.forEach((pos, idx) => allSlots.push({ id: `${type}#${idx + 1}`, type, x: pos[0], y: pos[1] }));
    } else {
      allSlots.push({ id: type, type, x: val[0], y: val[1] });
    }
  }
  assert.equal(allSlots.length, 39, 'All 39 city building slots preserved');

  // Every building must stay comfortably inside walls
  for (const s of allSlots) {
    assert.ok(s.x >= L + 3.0 && s.x <= R - 2.8, `${s.id} x=${s.x} inside walls [${L}, ${R}]`);
    assert.ok(s.y >= L + 3.0 && s.y <= R - 3.0, `${s.id} y=${s.y} inside walls [${L}, ${R}]`);
  }

  // Every pair of buildings must have generous separation (>= 4.4 grid units)
  // and vertically aligned pairs (|dx_scr| < 48px) must be >= 135px apart vertically so front never hides back!
  let minDist = Infinity;
  let closestPair = '';
  for (let i = 0; i < allSlots.length; i++) {
    for (let j = i + 1; j < allSlots.length; j++) {
      const a = allSlots[i], b = allSlots[j];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist < minDist) {
        minDist = dist;
        closestPair = `${a.id} <-> ${b.id}`;
      }
      assert.ok(dist >= 4.4, `Buildings ${a.id} and ${b.id} too close: ${dist.toFixed(2)} grid units`);

      const pa = City.iso(a.x, a.y);
      const pb = City.iso(b.x, b.y);
      const dxScr = Math.abs(pa[0] - pb[0]);
      const dyScr = Math.abs(pa[1] - pb[1]);
      if (dxScr < 48) {
        assert.ok(dyScr >= 135, `Vertically aligned buildings ${a.id} and ${b.id} risk occlusion: dx=${dxScr.toFixed(1)}px, dy=${dyScr.toFixed(1)}px`);
      }
    }
  }
  assert.ok(minDist >= 4.4, `Minimum inter-building distance: ${minDist.toFixed(2)} (${closestPair})`);
});
