const test = require('node:test');
const assert = require('node:assert/strict');
const QuarryArt = require('../public/js/client/quarry.js');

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
    transform() {},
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

test('getQuarryLayout builds valid house, portal, track, decks, crane, chutes and lights across all 3 tiers', () => {
  const layouts = [0, 1, 2].map((tier) => QuarryArt.getQuarryLayout(tier));
  for (const L of layouts) {
    assert.ok(L.house.wallTop > L.house.baseH);
    assert.ok(L.house.peakZ > L.house.wallTop);
    assert.ok(L.chimney.topZ > L.house.peakZ);
    assert.ok(L.track.yEnd > L.track.yStart);
    assert.ok(L.craneDeck.z > L.midDeck.z);
    assert.ok(L.craneDeck.z > L.sortDeck.z);
    assert.ok(L.crane.tipZ > L.crane.mastTopZ);
    assert.ok(L.crane.mastTopZ > L.crane.baseZ);
    assert.ok(L.crane.basketMaxZ > L.crane.basketMinZ);
    assert.ok(L.upperChute.z0 > L.upperChute.z1);
    assert.ok(L.lowerRamp.z0 > L.lowerRamp.z1);
    assert.equal(L.lanterns.length, 2);
  }
  assert.ok(layouts[2].house.peakZ > layouts[0].house.peakZ);
  assert.ok(layouts[2].crane.tipZ > layouts[0].crane.tipZ);
  assert.ok(layouts[2].chimney.topZ > layouts[0].chimney.topZ);
});

test('computeCraneHoist and computeMinecartState produce smooth cyclic hoist and rail motion', () => {
  const h0 = QuarryArt.computeCraneHoist(0.0);
  const hMid = QuarryArt.computeCraneHoist(1.2);
  const hTop = QuarryArt.computeCraneHoist(2.35);
  assert.ok(h0.lift >= 0 && h0.lift <= 1);
  assert.ok(hMid.lift > h0.lift);
  assert.equal(hTop.lift, 1.0);
  assert.notEqual(h0.winchAngle, hTop.winchAngle);
  assert.notEqual(h0.pulleyAngle, hTop.pulleyAngle);

  const m0 = QuarryArt.computeMinecartState(0.0);
  const mOut = QuarryArt.computeMinecartState(1.2);
  const mStop = QuarryArt.computeMinecartState(2.8);
  assert.ok(mOut.trackU > m0.trackU);
  assert.equal(mStop.pos, 1.0);
  assert.notEqual(m0.wheelAngle, mStop.wheelAngle);
});

test('computeChuteStones, computeTorchAndLanterns, and computeChimneySmoke animate over time', () => {
  const s1 = QuarryArt.computeChuteStones(0.4);
  const s2 = QuarryArt.computeChuteStones(1.9);
  assert.equal(s1.length, 2);
  assert.notEqual(s1[0].stage + ':' + s1[0].u, s2[0].stage + ':' + s2[0].u);

  const l1 = QuarryArt.computeTorchAndLanterns(0.2);
  const l2 = QuarryArt.computeTorchAndLanterns(1.1);
  assert.equal(l1.torch.embers.length, 2);
  assert.equal(l1.lanterns.length, 2);
  assert.notEqual(l1.torch.scale, l2.torch.scale);
  assert.notEqual(l1.lanterns[0].sway, l2.lanterns[0].sway);

  const sm1 = QuarryArt.computeChimneySmoke(0.25);
  const sm2 = QuarryArt.computeChimneySmoke(1.15);
  assert.equal(sm1.length, 4);
  assert.notEqual(sm1[0].dy, sm2[0].dy);
});

test('build() returns primitives, quarries entry, and fits strictly inside 300x330 sprite canvas', () => {
  const P = (x, y, z) => [(x - y) * 32, (x + y) * 16 - (z || 0)];
  const custom = (x, y, z, draw) => ({ d: x + y, z: z || 0, draw });
  for (let tier = 0; tier <= 2; tier++) {
    const built = QuarryArt.build(tier, { accent: '#b8322a' }, { P, custom });
    assert.ok(built.prims.length >= 5);
    assert.equal(built.quarries.length, 1);
    assert.equal(built.flags.length, 0);
    assert.equal(built.smoke.length, 0);

    const ctx = makeRecordingCtx();
    for (const pr of built.prims) pr.draw(ctx);
    QuarryArt.drawAnim(ctx, built.quarries[0], 0, 0, 1, 0.75, P);

    const b = ctx.bounds;
    assert.ok(b.minX > -148, `tier ${tier} minX ${b.minX} exceeds sprite left bound`);
    assert.ok(b.maxX < 148, `tier ${tier} maxX ${b.maxX} exceeds sprite right bound`);
    assert.ok(b.minY > -238, `tier ${tier} minY ${b.minY} exceeds sprite top bound`);
    assert.ok(b.maxY < 88, `tier ${tier} maxY ${b.maxY} exceeds sprite bottom bound`);
  }
});
