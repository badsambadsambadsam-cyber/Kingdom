const test = require('node:test');
const assert = require('node:assert/strict');
const HospitalArt = require('../public/js/client/hospital.js');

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

test('getHospitalLayout produces valid multi-wing and turret hierarchy across all 3 tiers', () => {
  const layouts = [0, 1, 2].map((tier) => HospitalArt.getHospitalLayout(tier));
  for (const L of layouts) {
    assert.ok(L.leftWing.wallTop > L.leftWing.wallH1);
    assert.ok(L.leftWing.peakZ > L.leftWing.wallTop);
    assert.ok(L.center.gablePeakZ > L.center.wallTop);
    assert.ok(L.turret.spireZ > L.turret.baseZ);
    assert.ok(L.turret.capZ > L.turret.spireZ);
    assert.ok(L.turret.vaneZ > L.turret.capZ);
    assert.ok(L.turret.crossZ > L.turret.vaneZ);
    assert.equal(L.chimneys.length, 2);
    assert.equal(L.herbBundles.length, 6);
    assert.equal(L.glowWindows.length, 5);
  }
  assert.ok(layouts[2].turret.crossZ > layouts[0].turret.crossZ);
});

test('computeWeathervaneState and computeChimneySmoke animate smoothly over time', () => {
  const v1 = HospitalArt.computeWeathervaneState(0.1);
  const v2 = HospitalArt.computeWeathervaneState(1.25);
  assert.ok(Math.abs(v1.scaleX) <= 1 && Math.abs(v2.scaleX) <= 1);
  assert.notEqual(v1.angle, v2.angle);

  const s1 = HospitalArt.computeChimneySmoke(0.2);
  const s2 = HospitalArt.computeChimneySmoke(0.95);
  assert.equal(s1.length, 2);
  assert.equal(s1[0].length, 4);
  assert.equal(s1[1].length, 4);
  for (const ch of s1) {
    for (const pf of ch) {
      assert.ok(pf.dy <= 0 && pf.alpha >= 0 && pf.alpha <= 0.5 && pf.r > 0);
    }
  }
  assert.notEqual(s1[0][0].dy, s2[0][0].dy);
});

test('computeTorchAndLantern and computeHerbSway animate independently', () => {
  const tl1 = HospitalArt.computeTorchAndLantern(0.2);
  const tl2 = HospitalArt.computeTorchAndLantern(1.05);
  assert.equal(tl1.embers.length, 3);
  assert.notEqual(tl1.torchScale, tl2.torchScale);
  assert.notEqual(tl1.lanternSway, tl2.lanternSway);
  assert.notEqual(tl1.windowGlow, tl2.windowGlow);

  const hb1 = HospitalArt.computeHerbSway(0.3, 6);
  const hb2 = HospitalArt.computeHerbSway(1.1, 6);
  assert.equal(hb1.length, 6);
  assert.notEqual(hb1[0], hb2[0]);
  assert.notEqual(hb1[0], hb1[2]);
});

test('computeWagonHorseIdle and computeHospitalCharacters animate all characters cleanly', () => {
  const h1 = HospitalArt.computeWagonHorseIdle(0.15);
  const h2 = HospitalArt.computeWagonHorseIdle(1.4);
  assert.ok(Number.isFinite(h1.breath) && Number.isFinite(h1.headNod));
  assert.notEqual(h1.headNod, h2.headNod);
  assert.notEqual(h1.tailSwish, h2.tailSwish);

  const c1 = HospitalArt.computeHospitalCharacters(0.15);
  const c2 = HospitalArt.computeHospitalCharacters(1.35);
  assert.notEqual(c1.healer.vialLift, c2.healer.vialLift);
  assert.notEqual(c1.nurse.stepShift, c2.nurse.stepShift);
  assert.notEqual(c1.patient.headTurn, c2.patient.headTurn);
  assert.notEqual(c1.crutchSoldier.lean, c2.crutchSoldier.lean);
  assert.ok(c1.crutchSoldier.footLift >= 0 && c2.crutchSoldier.footLift >= 0);
});

test('build() returns primitives, hospitals and fits strictly inside 300x330 sprite canvas across all tiers', () => {
  const P = (x, y, z) => [(x - y) * 32, (x + y) * 16 - (z || 0)];
  const custom = (x, y, z, draw) => ({ d: x + y, z: z || 0, draw });
  for (let tier = 0; tier <= 2; tier++) {
    const built = HospitalArt.build(tier, { accent: '#c93a2b' }, { P, custom });
    assert.ok(built.prims.length >= 6);
    assert.equal(built.hospitals.length, 1);

    const ctx = makeRecordingCtx();
    for (const pr of built.prims) pr.draw(ctx);
    HospitalArt.drawAnim(ctx, built.hospitals[0], 0, 0, 1, 1.25, P);

    const b = ctx.bounds;
    assert.ok(b.minX > -148, `tier ${tier} minX ${b.minX} exceeds sprite left bound`);
    assert.ok(b.maxX < 148, `tier ${tier} maxX ${b.maxX} exceeds sprite right bound`);
    assert.ok(b.minY > -238, `tier ${tier} minY ${b.minY} exceeds sprite top bound`);
    assert.ok(b.maxY < 88, `tier ${tier} maxY ${b.maxY} exceeds sprite bottom bound`);
  }
});
