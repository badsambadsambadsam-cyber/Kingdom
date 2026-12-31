'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const FarmArt = require('../public/js/client/farm.js');
const WorldTerrain = require('../public/js/client/worldmap-terrain.js');

function makeMockCtx() {
  const ops = [];
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const track = (x, y) => {
    if (Number.isFinite(x)) { if (x < minX) minX = x; if (x > maxX) maxX = x; }
    if (Number.isFinite(y)) { if (y < minY) minY = y; if (y > maxY) maxY = y; }
  };
  const grad = { addColorStop() {} };
  const ctx = {
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineCap: 'butt', globalAlpha: 1, font: '', textAlign: 'left', textBaseline: 'top',
    save() { ops.push('save'); },
    restore() { ops.push('restore'); },
    translate() { ops.push('translate'); },
    scale() { ops.push('scale'); },
    rotate() { ops.push('rotate'); },
    transform() { ops.push('transform'); },
    beginPath() { ops.push('beginPath'); },
    closePath() {},
    moveTo(x, y) { track(x, y); },
    lineTo(x, y) { track(x, y); },
    quadraticCurveTo(cx, cy, x, y) { track(cx, cy); track(x, y); },
    bezierCurveTo(a, b, c, d, x, y) { track(a, b); track(c, d); track(x, y); },
    arc(x, y, r) { track(x - r, y - r); track(x + r, y + r); },
    ellipse(x, y, rx, ry) { track(x - rx, y - ry); track(x + rx, y + ry); },
    fillRect(x, y, w, h) { track(x, y); track(x + w, y + h); ops.push('fillRect'); },
    strokeRect(x, y, w, h) { track(x, y); track(x + w, y + h); ops.push('strokeRect'); },
    fill() { ops.push('fill'); },
    stroke() { ops.push('stroke'); },
    setLineDash() {},
    drawImage() { ops.push('drawImage'); },
    createLinearGradient() { return grad; },
    createRadialGradient() { return grad; },
    getImageData() { return { data: new Uint8ClampedArray(16) }; },
    _ops: ops,
    _bounds() { return { minX, maxX, minY, maxY }; }
  };
  return ctx;
}

test('FarmArt: 3 tiers layout progression and pure animation calculators', () => {
  const l0 = FarmArt.getFarmLayout(0);
  const l1 = FarmArt.getFarmLayout(1);
  const l2 = FarmArt.getFarmLayout(2);

  assert.equal(l0.tier, 0);
  assert.equal(l2.tier, 2);
  assert.ok(l2.mill.h > l1.mill.h && l1.mill.h > l0.mill.h, 'Windmill tower grows with tier');
  assert.ok(l2.mill.bladeLen > l0.mill.bladeLen, 'Windmill blades grow with tier');
  assert.ok(l2.field.rows > l0.field.rows, 'Wheat field rows increase with tier');

  const w0 = FarmArt.computeWindmillState(0, 1);
  const w1 = FarmArt.computeWindmillState(2.5, 1);
  assert.equal(w0.blades, 4);
  assert.notEqual(w0.angle, w1.angle);

  const wave = FarmArt.computeWheatWaveState(1.2);
  assert.ok(wave.swayAmp > 2 && wave.swayAmp < 8);

  const farmer = FarmArt.computeFarmerState(0.75);
  assert.ok(farmer.scytheSwing >= -1 && farmer.scytheSwing <= 1);
  assert.ok(farmer.loadLift >= 0 && farmer.loadLift <= 1);

  const env = FarmArt.computeSignLanternSmoke(3.1);
  assert.equal(env.puffs.length, 4);
  assert.ok(env.lanternFlicker > 0.5 && env.lanternFlicker < 1.1);
});

test('FarmArt: build() and drawAnim() render richly within 300x330 sprite bounds across all tiers', () => {
  const P = (x, y, z) => [(x - y) * 32, (x + y) * 16 - (z || 0)];
  for (let tier = 0; tier <= 2; tier++) {
    const built = FarmArt.build(tier, { roof: '#4a6b8a', civ: '#c23a2b' }, {
      P,
      custom: (x, y, z, draw) => ({ d: x + y + z * 0.001, draw })
    });
    assert.ok(built.prims.length >= 6, 'Farm build emits layered primitives');
    assert.equal(built.farms.length, 1);

    const ctx = makeMockCtx();
    for (const pr of built.prims) pr.draw(ctx);
    const b = ctx._bounds();
    assert.ok(b.minX >= -146 && b.maxX <= 146, `Tier ${tier} X bounds [${b.minX}, ${b.maxX}] within [-146, 146]`);
    assert.ok(b.minY >= -236 && b.maxY <= 86, `Tier ${tier} Y bounds [${b.minY}, ${b.maxY}] within [-236, 86]`);
    assert.ok(ctx._ops.length > 80, `Tier ${tier} static farm sprite has rich detail (${ctx._ops.length} ops)`);

    const animCtx = makeMockCtx();
    FarmArt.drawAnim(animCtx, built.farms[0], 0, 0, 1, 1.4, P);
    assert.ok(animCtx._ops.length > 60, `Tier ${tier} animated farm layer renders windmill, wheat, and farmers`);
  }
});

test('WorldTerrain: mobile vs desktop perf budgets and chunk priority sorting', () => {
  const desk = WorldTerrain.getPerfProfile(1440, 2, false);
  const mob = WorldTerrain.getPerfProfile(390, 2, false);
  const low = WorldTerrain.getPerfProfile(1440, 1, true);

  assert.equal(desk.mobile, false);
  assert.equal(mob.mobile, true);
  assert.ok(mob.maxChunksPerFrame <= 2, 'Mobile caps per-frame chunk builds to prevent pan stutter');
  assert.ok(mob.chunkScale < desk.chunkScale, 'Mobile uses lighter chunk resolution');
  assert.ok(mob.maxCachedChunks < desk.maxCachedChunks, 'Mobile bounds chunk RAM usage');
  assert.equal(low.showCloudShadows, false);
  assert.ok(low.maxChunksPerFrame <= 2);

  const unsorted = [
    { cx: 5, cy: 5 },
    { cx: 1, cy: 1 },
    { cx: 2, cy: 2 },
    { cx: 8, cy: 0 }
  ];
  const sorted = WorldTerrain.sortChunksByPriority(unsorted, 2.1, 1.9);
  assert.deepEqual(sorted[0], { cx: 2, cy: 2 });
  assert.deepEqual(sorted[1], { cx: 1, cy: 1 });
});

test('WorldTerrain: computeBiomeTileStyle, drawTerrainTile, and computeDecorPlacements cover all 6 biomes', () => {
  // Синтетическая карта, содержащая все 6 биомов и границы между ними
  const gridTerr = (x, y) => {
    if (x < 0 || y < 0) return 3; // вода
    if (x < 3) return 3; // река / море
    if (x < 6) return 0; // равнина
    if (x < 9) return 1; // лес
    if (x < 12) return 2; // горы
    if (x < 16) return 4; // пустыня
    return 5; // снег
  };

  const seenDecor = new Set();
  for (let gx = 0; gx < 19; gx++) {
    for (let gy = 0; gy < 12; gy++) {
      const info = WorldTerrain.computeBiomeTileStyle(gridTerr, 4242, gx, gy);
      assert.equal(info.t, gridTerr(gx, gy));
      const ctx = makeMockCtx();
      WorldTerrain.drawTerrainTile(ctx, info, 100, 100, 64, 32);
      assert.ok(ctx._ops.length >= 2, `Tile (${gx},${gy}) biome ${info.t} drew cleanly`);

      const dec = WorldTerrain.computeDecorPlacements(gridTerr, 4242, gx, gy, 100, 100, 64, 32);
      for (const d of dec) seenDecor.add(d.kind);
    }
  }

  // Проверка глубин воды и берегов
  const deepWater = WorldTerrain.computeBiomeTileStyle(gridTerr, 4242, 0, 5);
  const shoreWater = WorldTerrain.computeBiomeTileStyle(gridTerr, 4242, 2, 5);
  assert.equal(deepWater.waterDepth, 2);
  assert.equal(shoreWater.waterDepth, 0);
  assert.equal(shoreWater.shoreEdges[1], true, 'Eastern edge borders plains');

  // Проверка наличия барханов в пустыне
  const desertInfo = WorldTerrain.computeBiomeTileStyle(gridTerr, 4242, 13, 5);
  assert.ok(desertInfo.duneStyle && desertInfo.duneStyle.crestTone, 'Desert generates sculpted dune style');

  // Проверка разнообразия декора по биомам
  assert.ok(seenDecor.has('pine') || seenDecor.has('oak'), 'Forest emits woodland trees');
  assert.ok(seenDecor.has('mount') || seenDecor.has('mount_desert'), 'Mountains emit alpine/desert peaks');
  assert.ok(seenDecor.has('mesa') || seenDecor.has('sand_rock') || seenDecor.has('cactus') || seenDecor.has('desert_bush') || seenDecor.has('palm'), 'Desert emits desert decor');
  assert.ok(seenDecor.has('snow_tree'), 'Snow biome emits snow-covered spruce trees');
});

test('art-map.js: upgraded world map sprites (cities, 5 resources, barbs, forts, decor) and cached glow mapAnim render cleanly', () => {
  const code = fs.readFileSync(path.join(__dirname, '../public/js/client/art-map.js'), 'utf8');
  const mockCanvas = () => ({
    width: 0,
    height: 0,
    getContext() { return makeMockCtx(); }
  });
  const Art = {
    _: { DPR: 1, P: (x, y, z) => [(x - y) * 32, (x + y) * 16 - (z || 0)] },
    cityProps: {},
    cropSprite(spr) { return spr; }
  };
  const sandbox = {
    window: { Art, G: { lowGfx: false } },
    document: { createElement: () => mockCanvas() },
    Math, Map, Set, Array, Number, String, Boolean, parseInt, isFinite
  };
  vm.runInNewContext(code, sandbox);

  // Города 3 тиров
  for (const ch of [1, 12, 22]) {
    const spr = Art.citySprite(ch, '#c23a2b');
    assert.equal(spr.animKind, 'city');
    assert.ok(spr.canvas);
  }
  // Все 5 ресурсных узлов
  for (const res of ['food', 'wood', 'stone', 'gold', 'gem']) {
    const spr = Art.nodeSprite(res, 4);
    assert.equal(spr.animKind, res);
  }
  // Лагеря и крепости варваров всех тиров
  for (const lvl of [3, 15, 28]) {
    assert.equal(Art.barbSprite(lvl).animKind, 'barb');
  }
  for (const lvl of [1, 3, 6]) {
    assert.equal(Art.fortSprite(lvl).animKind, 'fort');
  }
  // Декор всех биомов (включая пустынные пальмы, месы, кактусы, горы)
  for (const kind of ['pine', 'oak', 'birch', 'autumn', 'snow_tree', 'palm', 'mount', 'mount_desert', 'mesa', 'sand_rock', 'cactus', 'desert_bush', 'rock', 'bush', 'flowers', 'reeds']) {
    const d = Art.mapDecor(kind, 1);
    assert.ok(d && d.canvas, `Decor ${kind} renders`);
  }
  // Анимация объектов использует кэшированные glow-штампы (drawImage, без createRadialGradient на кадр)
  const animCtx = makeMockCtx();
  let radialCalls = 0;
  animCtx.createRadialGradient = () => { radialCalls++; return { addColorStop() {} }; };
  for (const spr of [Art.barbSprite(15), Art.fortSprite(5), Art.nodeSprite('food', 3), Art.nodeSprite('gem', 3), Art.nodeSprite('gold', 3), Art.citySprite(15, '#2b6cb0')]) {
    Art.mapAnim(animCtx, spr, 100, 100, 0.8, 2.3, 1, { flagCol: '#2b6cb0', people: true });
  }
  assert.equal(radialCalls, 0, 'mapAnim uses pre-cached glow stamps instead of per-frame createRadialGradient');
  assert.ok(animCtx._ops.includes('drawImage'), 'mapAnim draws cached glow stamps');
});
