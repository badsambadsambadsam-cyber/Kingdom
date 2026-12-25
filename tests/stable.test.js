const test = require('node:test');
const assert = require('node:assert/strict');
const StableArt = require('../public/js/client/stable.js');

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

test('getStableLayout builds valid barn, stalls, cupola, hoist, paddock and tier upgrades across all 3 tiers', () => {
  const layouts = [0, 1, 2].map((tier) => StableArt.getStableLayout(tier));
  for (const L of layouts) {
    assert.ok(L.barn.wallTop > L.barn.wallH1);
    assert.ok(L.barn.peakZ > L.barn.wallTop);
    assert.ok(L.cupola.spireZ > L.cupola.wallTopZ);
    assert.ok(L.cupola.flagTopZ > L.cupola.vaneZ);
    assert.ok(L.hoist.baleMaxZ > L.hoist.baleMinZ);
    assert.ok(L.paddock.x1 > L.paddock.x0);
    assert.ok(L.paddock.y1 > L.paddock.y0);
    assert.equal(L.stalls.length, 3);
    assert.equal(L.lanterns.length, 2);
  }
  assert.ok(layouts[2].barn.peakZ > layouts[0].barn.peakZ);
  assert.ok(layouts[2].cupola.flagTopZ > layouts[0].cupola.flagTopZ);
  assert.equal(layouts[0].wallBanners.length, 0);
  assert.equal(layouts[1].wallBanners.length, 2);
  assert.equal(layouts[0].paddockHorse.barded, false);
  assert.equal(layouts[2].paddockHorse.barded, true);
});

test('computeHoistState and computePaddockHorseState produce smooth cyclic hoist and horse motion', () => {
  const h0 = StableArt.computeHoistState(0.0);
  const hMid = StableArt.computeHoistState(1.5);
  const hTop = StableArt.computeHoistState(3.2);
  const hDown = StableArt.computeHoistState(5.6);
  assert.ok(h0.lift >= 0 && h0.lift <= 1);
  assert.ok(hMid.lift > h0.lift);
  assert.equal(hTop.lift, 1.0);
  assert.equal(hTop.hasBale, true);
  assert.equal(hDown.hasBale, false);
  assert.notEqual(h0.pulleyAngle, hTop.pulleyAngle);

  const pWalkR = StableArt.computePaddockHorseState(1.2);
  const pGraze = StableArt.computePaddockHorseState(3.9);
  const pPaw = StableArt.computePaddockHorseState(5.3);
  const pWalkL = StableArt.computePaddockHorseState(7.5);
  assert.equal(pWalkR.facing, 1);
  assert.equal(pWalkR.isWalking, true);
  assert.equal(pGraze.isWalking, false);
  assert.ok(pGraze.headNod > 0.5);
  assert.ok(pPaw.hoofPaw > 0);
  assert.equal(pWalkL.facing, -1);
  assert.equal(pWalkL.isWalking, true);
});

test('computeStallHorsesState, computeGroomAndSteedState, computeVaneAndBannersState, and computeLanternsAndTroughState animate over time', () => {
  const s0 = StableArt.computeStallHorsesState(0.3, 0);
  const s2a = StableArt.computeStallHorsesState(0.3, 2);
  const s2b = StableArt.computeStallHorsesState(1.4, 2);
  assert.equal(s0.length, 2);
  assert.equal(s2a.length, 3);
  assert.notEqual(s2a[0].headDip, s2b[0].headDip);

  const g1 = StableArt.computeGroomAndSteedState(0.2);
  const g2 = StableArt.computeGroomAndSteedState(0.9);
  assert.notEqual(g1.groomArm, g2.groomArm);
  assert.notEqual(g1.steedTailSwing, g2.steedTailSwing);

  const v1 = StableArt.computeVaneAndBannersState(0.3);
  const v2 = StableArt.computeVaneAndBannersState(1.5);
  assert.notEqual(v1.vaneTurn, v2.vaneTurn);
  assert.notEqual(v1.pennantWave, v2.pennantWave);

  const lt1 = StableArt.computeLanternsAndTroughState(0.2);
  const lt2 = StableArt.computeLanternsAndTroughState(1.1);
  assert.equal(lt1.lanterns.length, 2);
  assert.equal(lt1.ripples.length, 2);
  assert.equal(lt1.smokePuffs.length, 4);
  assert.notEqual(lt1.lanterns[0].sway, lt2.lanterns[0].sway);
  assert.notEqual(lt1.ripples[0].phase, lt2.ripples[0].phase);
});

test('build() returns primitives, stables entry, and fits strictly inside 300x330 sprite canvas', () => {
  const P = (x, y, z) => [(x - y) * 32, (x + y) * 16 - (z || 0)];
  const custom = (x, y, z, draw) => ({ d: x + y, z: z || 0, draw });
  for (let tier = 0; tier <= 2; tier++) {
    const built = StableArt.build(tier, { accent: '#b8322a' }, { P, custom });
    assert.ok(built.prims.length >= 5);
    assert.equal(built.stables.length, 1);
    assert.equal(built.flags.length, 0);
    assert.equal(built.smoke.length, 0);

    const ctx = makeRecordingCtx();
    for (const pr of built.prims) pr.draw(ctx);
    StableArt.drawAnim(ctx, built.stables[0], 0, 0, 1, 0.75, P);
    StableArt.drawAnim(ctx, built.stables[0], 0, 0, 1, 3.85, P);

    const b = ctx.bounds;
    assert.ok(b.minX > -148, `tier ${tier} minX ${b.minX} exceeds sprite left bound`);
    assert.ok(b.maxX < 148, `tier ${tier} maxX ${b.maxX} exceeds sprite right bound`);
    assert.ok(b.minY > -238, `tier ${tier} minY ${b.minY} exceeds sprite top bound`);
    assert.ok(b.maxY < 88, `tier ${tier} maxY ${b.maxY} exceeds sprite bottom bound`);
  }
});
