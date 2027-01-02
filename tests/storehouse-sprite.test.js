'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const StorehouseArt = require('../public/js/client/storehouse.js');

test('Optimized Storehouse WebP sprite and hoist crate exist and stay ultra-lightweight (<75 KB total)', () => {
  const mainPath = path.join(__dirname, '..', 'public', 'assets', 'buildings', 'storehouse.webp');
  const cratePath = path.join(__dirname, '..', 'public', 'assets', 'buildings', 'storehouse-crate.webp');
  assert.ok(fs.existsSync(mainPath), 'storehouse.webp must exist');
  assert.ok(fs.existsSync(cratePath), 'storehouse-crate.webp must exist');
  const mainBytes = fs.statSync(mainPath).size;
  const crateBytes = fs.statSync(cratePath).size;
  const totalBytes = mainBytes + crateBytes;
  assert.ok(mainBytes > 10000 && mainBytes < 70000, `storehouse.webp size unexpected: ${mainBytes}`);
  assert.ok(crateBytes > 500 && crateBytes < 10000, `storehouse-crate.webp size unexpected: ${crateBytes}`);
  assert.ok(totalBytes < 75000, `total Storehouse payload too large: ${totalBytes} bytes`);
});

test('StorehouseArt.SPRITE_CONFIG normalized landmarks are bounded within [0, 1]', () => {
  const cfg = StorehouseArt.SPRITE_CONFIG;
  assert.ok(cfg.anchorU > 0.4 && cfg.anchorU < 0.6);
  assert.ok(cfg.anchorV > 0.6 && cfg.anchorV < 0.8);
  assert.ok(cfg.crate.minV < cfg.crate.maxV);
  const pts = [
    cfg.pulley, cfg.ropeTop, cfg.winch, cfg.chimney,
    ...cfg.torches, ...cfg.lanterns, ...cfg.banners, ...cfg.windows
  ];
  for (const p of pts) {
    assert.ok(p.u >= 0 && p.u <= 1, `u out of bounds: ${p.u}`);
    assert.ok(p.v >= 0 && p.v <= 1, `v out of bounds: ${p.v}`);
  }
});

test('StorehouseArt.computeSpriteAnim animates crate hoist, smoke, torches, lanterns and respects lowGfx & day/night', () => {
  const day0 = StorehouseArt.computeSpriteAnim(0.2, { night: 0, sunset: 0, lamp: 0 }, { lowGfx: false });
  const day1 = StorehouseArt.computeSpriteAnim(4.6, { night: 0, sunset: 0, lamp: 0 }, { lowGfx: false });
  const night = StorehouseArt.computeSpriteAnim(1.4, { night: 1, sunset: 0, lamp: 1 }, { lowGfx: false });
  const low = StorehouseArt.computeSpriteAnim(1.4, { night: 0.2, sunset: 0.3, lamp: 0.3 }, { lowGfx: true });

  // Hoist travels smoothly between minV and maxV
  assert.notEqual(day0.hoist.crateKnotV, day1.hoist.crateKnotV);
  assert.ok(day0.hoist.crateKnotV >= StorehouseArt.SPRITE_CONFIG.crate.minV - 1e-6);
  assert.ok(day0.hoist.crateKnotV <= StorehouseArt.SPRITE_CONFIG.crate.maxV + 1e-6);
  assert.ok(Math.abs(day0.hoist.swayRad) < 0.2);

  // Smoke scales down cleanly in lowGfx mode
  assert.equal(day0.smoke.length, 5);
  assert.equal(low.smoke.length, 3);
  for (const puff of day0.smoke) {
    assert.ok(Number.isFinite(puff.u) && Number.isFinite(puff.v) && puff.alpha >= 0 && puff.alpha <= 1);
  }

  // Night intensifies window, torch, and lantern glow
  assert.ok(night.windowGlow > 0.7 && day0.windowGlow === 0);
  assert.ok(night.torches[0].glowAlpha > day0.torches[0].glowAlpha);
  assert.ok(night.lanterns[1].glowAlpha > day0.lanterns[1].glowAlpha);
  assert.equal(night.torches.length, 3);
  assert.equal(night.lanterns.length, 3);
  assert.equal(night.banners.length, 4);
});

test('StorehouseArt.resolveAssetUrl builds valid relative asset paths', () => {
  assert.equal(StorehouseArt.resolveAssetUrl('storehouse.webp'), 'assets/buildings/storehouse.webp');
  assert.equal(StorehouseArt.resolveAssetUrl('storehouse-crate.webp'), 'assets/buildings/storehouse-crate.webp');
});
