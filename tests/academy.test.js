const test = require('node:test');
const assert = require('node:assert/strict');
const AcademyArt = require('../public/js/client/academy.js');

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

test('getAcademyLayout produces valid 3-wing and observatory tower hierarchy across all 3 tiers', () => {
  const layouts = [0, 1, 2].map((tier) => AcademyArt.getAcademyLayout(tier));
  for (const L of layouts) {
    assert.ok(L.leftWing.peakZ > L.leftWing.wallTop);
    assert.ok(L.rightWing.peakZ > L.rightWing.wallTop);
    assert.ok(L.center.peakZ > L.center.wallTop);
    assert.ok(L.tower.corniceZ > L.tower.baseZ);
    assert.ok(L.tower.domeTopZ > L.tower.corniceZ);
    assert.ok(L.tower.vaneZ > L.tower.domeTopZ);
    assert.ok(L.tower.bookZ > L.tower.vaneZ);
    assert.equal(L.torches.length, 2);
    assert.ok(L.glowWindows.length >= 8);
  }
  assert.ok(layouts[2].tower.bookZ > layouts[0].tower.bookZ);
});

test('computeTelescopeState and computeClockHands animate smoothly over time', () => {
  const t1 = AcademyArt.computeTelescopeState(0.1);
  const t2 = AcademyArt.computeTelescopeState(1.4);
  assert.ok(Math.abs(t1.pitch) < 0.3 && Math.abs(t2.pitch) < 0.3);
  assert.notEqual(t1.pitch, t2.pitch);
  assert.ok(t1.lensGlint >= 0 && t1.lensGlint <= 1.05);

  const c1 = AcademyArt.computeClockHands(0.2);
  const c2 = AcademyArt.computeClockHands(1.8);
  assert.notEqual(c1.minuteAngle, c2.minuteAngle);
  assert.notEqual(c1.hourAngle, c2.hourAngle);
});

test('computeWeathervaneAndBook and computeTorchesAndSign animate independently', () => {
  const wb1 = AcademyArt.computeWeathervaneAndBook(0.15);
  const wb2 = AcademyArt.computeWeathervaneAndBook(1.35);
  assert.ok(Math.abs(wb1.vaneScaleX) <= 1);
  assert.equal(wb1.sparkles.length, 4);
  assert.notEqual(wb1.vaneAngle, wb2.vaneAngle);
  assert.notEqual(wb1.bookBob, wb2.bookBob);

  const ts1 = AcademyArt.computeTorchesAndSign(0.2);
  const ts2 = AcademyArt.computeTorchesAndSign(1.05);
  assert.equal(ts1.torches.length, 2);
  assert.equal(ts1.signSparkles.length, 4);
  assert.notEqual(ts1.torches[0].scale, ts2.torches[0].scale);
  assert.notEqual(ts1.torches[0].scale, ts1.torches[1].scale);
  assert.notEqual(ts1.windowGlow, ts2.windowGlow);
});

test('build() returns primitives, academies and fits strictly inside 300x330 sprite canvas across all tiers', () => {
  const P = (x, y, z) => [(x - y) * 32, (x + y) * 16 - (z || 0)];
  const custom = (x, y, z, draw) => ({ d: x + y, z: z || 0, draw });
  for (let tier = 0; tier <= 2; tier++) {
    const built = AcademyArt.build(tier, { accent: '#6d44b8' }, { P, custom });
    assert.ok(built.prims.length >= 5);
    assert.equal(built.academies.length, 1);

    const ctx = makeRecordingCtx();
    for (const pr of built.prims) pr.draw(ctx);
    AcademyArt.drawAnim(ctx, built.academies[0], 0, 0, 1, 1.25, P);

    const b = ctx.bounds;
    assert.ok(b.minX > -148, `tier ${tier} minX ${b.minX} exceeds sprite left bound`);
    assert.ok(b.maxX < 148, `tier ${tier} maxX ${b.maxX} exceeds sprite right bound`);
    assert.ok(b.minY > -238, `tier ${tier} minY ${b.minY} exceeds sprite top bound`);
    assert.ok(b.maxY < 88, `tier ${tier} maxY ${b.maxY} exceeds sprite bottom bound`);
  }
});
