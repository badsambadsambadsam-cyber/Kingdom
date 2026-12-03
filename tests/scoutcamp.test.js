const test = require('node:test');
const assert = require('node:assert/strict');
const ScoutcampArt = require('../public/js/client/scoutcamp.js');

function makeRecordingCtx() {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const track = (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };
  let tx = 0, ty = 0, sx = 1, sy = 1;
  const stack = [];
  const p = (x, y) => track(tx + x * sx, ty + y * sy);
  return {
    get bounds() { return { minX, maxX, minY, maxY }; },
    save() { stack.push([tx, ty, sx, sy]); },
    restore() { const s = stack.pop(); if (s) { [tx, ty, sx, sy] = s; } },
    translate(x, y) { tx += x * sx; ty += y * sy; },
    scale(x, y) { sx *= x; sy *= y; },
    rotate() {},
    beginPath() {},
    closePath() {},
    moveTo(x, y) { p(x, y); },
    lineTo(x, y) { p(x, y); },
    quadraticCurveTo(cpx, cpy, x, y) { p(cpx, cpy); p(x, y); },
    arc(x, y, r) { p(x - r, y - r); p(x + r, y + r); },
    ellipse(x, y, rx, ry) { p(x - rx, y - ry); p(x + rx, y + ry); },
    rect(x, y, w, h) { p(x, y); p(x + w, y + h); },
    fillRect(x, y, w, h) { p(x, y); p(x + w, y + h); },
    strokeRect(x, y, w, h) { p(x, y); p(x + w, y + h); },
    roundRect(x, y, w, h) { p(x, y); p(x + w, y + h); },
    fill() {},
    stroke() {},
    setLineDash() {},
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; }
  };
}

test('getScoutcampLayout produces valid camp & lookout tower hierarchy across all 3 tiers', () => {
  const layouts = [0, 1, 2].map((tier) => ScoutcampArt.getScoutcampLayout(tier));
  for (const L of layouts) {
    assert.ok(L.lodge.wallH > 18);
    assert.ok(L.lodge.peakZ > L.lodge.wallH);
    assert.ok(L.tower.platZ > L.tower.baseZ);
    assert.ok(L.tower.railZ > L.tower.platZ);
    assert.ok(L.tower.canopyZ > L.tower.railZ);
    assert.ok(L.tower.flagTopZ > L.tower.canopyZ);
    assert.equal(L.bells.length, 2);
    assert.equal(L.cages.length, 2);
    assert.equal(L.horses.length, 2);
  }
  assert.ok(layouts[2].tower.flagTopZ > layouts[0].tower.flagTopZ);
});

test('computeEyeFlagWave and computeLookoutScan animate smoothly over time', () => {
  const f1 = ScoutcampArt.computeEyeFlagWave(0.1);
  const f2 = ScoutcampArt.computeEyeFlagWave(0.75);
  assert.equal(f1.samples.length, 5);
  assert.equal(f1.samples[0].dy, 0);
  assert.notEqual(f1.samples[4].dy, f2.samples[4].dy);

  const s1 = ScoutcampArt.computeLookoutScan(0.0);
  const s2 = ScoutcampArt.computeLookoutScan(2.0);
  assert.ok(Math.abs(s1.pan) <= 0.6 && Math.abs(s2.pan) <= 0.6);
  assert.notEqual(s1.pan, s2.pan);
});

test('computeBellsSway and computeTorchAndLantern animate independently', () => {
  const b1 = ScoutcampArt.computeBellsSway(0.3);
  const b2 = ScoutcampArt.computeBellsSway(6.1);
  assert.ok(Number.isFinite(b1.brassAngle) && Number.isFinite(b1.ironAngle));
  assert.notEqual(b1.brassAngle, b2.brassAngle);

  const tl1 = ScoutcampArt.computeTorchAndLantern(0.2);
  const tl2 = ScoutcampArt.computeTorchAndLantern(0.95);
  assert.equal(tl1.embers.length, 3);
  assert.notEqual(tl1.torchScale, tl2.torchScale);
  assert.notEqual(tl1.lanternSway, tl2.lanternSway);
});

test('computeCampfireState produces flickering flames and rising steam puffs', () => {
  const c1 = ScoutcampArt.computeCampfireState(0.2);
  const c2 = ScoutcampArt.computeCampfireState(1.1);
  assert.equal(c1.flames.length, 3);
  assert.equal(c1.steamPuffs.length, 4);
  for (const pf of c1.steamPuffs) {
    assert.ok(pf.dy <= 0 && pf.alpha >= 0 && pf.alpha <= 0.55);
  }
  assert.notEqual(c1.flames[1].height, c2.flames[1].height);
});

test('computePigeonsState, computeScoutHorsesIdle, computeFalconerState, and computeCartographerState animate cleanly', () => {
  const pg1 = ScoutcampArt.computePigeonsState(0.1);
  const pg2 = ScoutcampArt.computePigeonsState(1.4);
  assert.ok(pg1.cageA.hop >= 0 && pg1.cageB.hop >= 0);
  assert.notEqual(pg1.cageA.hop, pg2.cageA.hop);

  const h1 = ScoutcampArt.computeScoutHorsesIdle(0.2);
  const h2 = ScoutcampArt.computeScoutHorsesIdle(1.5);
  assert.equal(h1.length, 2);
  assert.notEqual(h1[0].headNod, h2[0].headNod);
  assert.notEqual(h1[0].tailSwish, h1[1].tailSwish);

  const fc1 = ScoutcampArt.computeFalconerState(0.1);
  const fc2 = ScoutcampArt.computeFalconerState(2.7);
  assert.ok(fc1.wingSpread >= 0 && fc2.wingSpread >= 0);
  assert.notEqual(fc1.hawkHead, fc2.hawkHead);

  const cg1 = ScoutcampArt.computeCartographerState(0.2);
  const cg2 = ScoutcampArt.computeCartographerState(1.0);
  assert.notEqual(cg1.handWrite, cg2.handWrite);
});

test('build() returns primitives, scoutcamps and fits strictly inside 300x330 sprite canvas across all tiers', () => {
  const P = (x, y, z) => [(x - y) * 32, (x + y) * 16 - (z || 0)];
  const custom = (x, y, z, draw) => ({ d: x + y, z: z || 0, draw });
  for (let tier = 0; tier <= 2; tier++) {
    const built = ScoutcampArt.build(tier, { accent: '#5a7f2e' }, { P, custom });
    assert.ok(built.prims.length >= 7);
    assert.equal(built.scoutcamps.length, 1);

    const ctx = makeRecordingCtx();
    for (const pr of built.prims) pr.draw(ctx);
    ScoutcampArt.drawAnim(ctx, built.scoutcamps[0], 0, 0, 1, 1.25, P);

    const b = ctx.bounds;
    assert.ok(b.minX > -148, `tier ${tier} minX ${b.minX} exceeds sprite left bound`);
    assert.ok(b.maxX < 148, `tier ${tier} maxX ${b.maxX} exceeds sprite right bound`);
    assert.ok(b.minY > -238, `tier ${tier} minY ${b.minY} exceeds sprite top bound`);
    assert.ok(b.maxY < 88, `tier ${tier} maxY ${b.maxY} exceeds sprite bottom bound`);
  }
});
