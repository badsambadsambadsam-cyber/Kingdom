const test = require('node:test');
const assert = require('node:assert/strict');
const AllianceCenterArt = require('../public/js/client/alliancecenter.js');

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
    clip() {},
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

test('getAllianceCenterLayout builds valid hall, turret, emblem, torches and 5 flagpoles across all 3 tiers', () => {
  const layouts = [0, 1, 2].map((tier) => AllianceCenterArt.getAllianceCenterLayout(tier));
  for (const L of layouts) {
    assert.ok(L.hall.wallTop > L.plinth.h);
    assert.ok(L.hall.peakZ > L.hall.wallTop);
    assert.ok(L.turret.shaftTopZ > L.turret.baseH);
    assert.ok(L.turret.galleryTopZ > L.turret.shaftTopZ);
    assert.ok(L.turret.spireTopZ > L.turret.galleryTopZ);
    assert.ok(L.turret.finialTopZ > L.turret.spireTopZ);
    assert.ok(L.turret.poleTopZ > L.turret.finialTopZ);
    assert.equal(L.gableShields.length, 2);
    assert.equal(L.wallBanners.length, 2);
    assert.equal(L.torches.length, 2);
    assert.equal(L.flagpoles.length, 5);
    assert.equal(L.steps.count, 3);
  }
  assert.ok(layouts[2].hall.peakZ > layouts[0].hall.peakZ);
  assert.ok(layouts[2].turret.poleTopZ > layouts[0].turret.poleTopZ);
  assert.ok(layouts[2].flagpoles[2].topZ > layouts[0].flagpoles[2].topZ);
});

test('computeFlagWave produces smooth multi-segment wave motion in both wind directions', () => {
  const wR1 = AllianceCenterArt.computeFlagWave(0.1, 0.5, 1, 44, 17, 8);
  const wR2 = AllianceCenterArt.computeFlagWave(0.85, 0.5, 1, 44, 17, 8);
  assert.equal(wR1.points.length, 9);
  assert.equal(wR1.points[0].dx, 0);
  assert.ok(wR1.points[8].dx > 30);
  assert.notEqual(wR1.tipWave, wR2.tipWave);

  const wL = AllianceCenterArt.computeFlagWave(0.4, 3.1, -1, 46, 17.5, 7);
  assert.equal(wL.points.length, 8);
  assert.ok(wL.points[7].dx < -30);
});

test('computeTorchFlame, computeWallBannerSway, and computeShieldGleam animate over time', () => {
  const f1 = AllianceCenterArt.computeTorchFlame(0.15, 0.0);
  const f2 = AllianceCenterArt.computeTorchFlame(0.95, 0.0);
  const fOther = AllianceCenterArt.computeTorchFlame(0.15, 2.2);
  assert.equal(f1.embers.length, 2);
  assert.notEqual(f1.scale, f2.scale);
  assert.notEqual(f1.scale, fOther.scale);

  const s1 = AllianceCenterArt.computeWallBannerSway(0.2, 0.3);
  const s2 = AllianceCenterArt.computeWallBannerSway(1.1, 0.3);
  assert.notEqual(s1.sway, s2.sway);
  assert.notEqual(s1.ribbonL, s1.ribbonR);

  const gActive = AllianceCenterArt.computeShieldGleam(0.35);
  const gIdle = AllianceCenterArt.computeShieldGleam(1.8);
  assert.equal(gActive.active, true);
  assert.ok(gActive.alpha > 0.1);
  assert.equal(gIdle.active, false);
  assert.equal(gIdle.alpha, 0);
});

test('build() returns primitives, alliancecenters, empty default flags, and fits strictly inside 300x330 sprite canvas', () => {
  const P = (x, y, z) => [(x - y) * 32, (x + y) * 16 - (z || 0)];
  const custom = (x, y, z, draw) => ({ d: x + y, z: z || 0, draw });
  for (let tier = 0; tier <= 2; tier++) {
    const built = AllianceCenterArt.build(tier, { accent: '#b8322a' }, { P, custom });
    assert.ok(built.prims.length >= 6);
    assert.equal(built.alliancecenters.length, 1);
    assert.equal(built.flags.length, 0);

    const ctx = makeRecordingCtx();
    for (const pr of built.prims) pr.draw(ctx);
    AllianceCenterArt.drawAnim(ctx, built.alliancecenters[0], 0, 0, 1, 0.65, P);

    const b = ctx.bounds;
    assert.ok(b.minX > -148, `tier ${tier} minX ${b.minX} exceeds sprite left bound`);
    assert.ok(b.maxX < 148, `tier ${tier} maxX ${b.maxX} exceeds sprite right bound`);
    assert.ok(b.minY > -238, `tier ${tier} minY ${b.minY} exceeds sprite top bound`);
    assert.ok(b.maxY < 88, `tier ${tier} maxY ${b.maxY} exceeds sprite bottom bound`);
  }
});
