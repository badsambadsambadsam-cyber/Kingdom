'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ChestArt = require('../public/js/client/chests.js');
const DayNight = require('../public/js/client/daynight.js');

function makeMockCtx() {
  let ops = 0;
  const ctx = {
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1, globalCompositeOperation: 'source-over',
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    beginPath() {}, closePath() {},
    moveTo() { ops++; }, lineTo() { ops++; },
    quadraticCurveTo() { ops++; }, bezierCurveTo() { ops++; },
    arc() { ops++; }, arcTo() { ops++; }, ellipse() { ops++; },
    rect() { ops++; }, fillRect() { ops++; }, strokeRect() { ops++; },
    fill() { ops++; }, stroke() { ops++; },
    createRadialGradient() { return { addColorStop() {} }; },
    createLinearGradient() { return { addColorStop() {} }; },
    getOps() { return ops; }
  };
  return ctx;
}

test('ChestArt: all 5 chest variants, smooth opening kinematics, burst particles, and canvas rendering', () => {
  const kinds = ['silver', 'gold', 'daily', 'vip', 'gems'];
  for (const k of kinds) {
    const st = ChestArt.styleOf(k);
    assert.ok(st && st.name && st.woodTop && st.metalMid && st.gemMid, `Chest style "${k}" is complete`);
  }

  // Shake phase (0..0.34): lid stays shut, seam glow ramps up
  const s0 = ChestArt.computeOpenState(0.05, 'gold');
  const s1 = ChestArt.computeOpenState(0.28, 'gold');
  assert.equal(s0.phase, 'shake');
  assert.equal(s0.lidOpen, 0);
  assert.equal(s0.showLoot, false);
  assert.ok(s1.seamGlow > s0.seamGlow, 'Seam glow increases before opening');
  assert.equal(s1.particles.length, 0, 'No burst particles before lid pops');

  // Burst phase (0.34..0.64): lid opens rapidly, light rays & particles launch
  const sb = ChestArt.computeOpenState(0.56, 'gold');
  assert.equal(sb.phase, 'burst');
  assert.ok(sb.lidOpen > 0.7, `Lid opens during burst (${sb.lidOpen})`);
  assert.ok(sb.rayAlpha > 0.5, 'Radiant rays activate during burst');
  assert.equal(sb.showLoot, true, 'Loot reveals once burst passes 0.54');
  assert.ok(sb.particles.length >= 15, `Burst emits sparkling particles (${sb.particles.length})`);

  // Open idle phase (0.64..1.0): open lid settles, continuous shimmer with idleTime
  const soA = ChestArt.computeOpenState(1.0, 'silver', 0.0);
  const soB = ChestArt.computeOpenState(1.0, 'silver', 1.2);
  assert.equal(soA.phase, 'open');
  assert.ok(Math.abs(soA.lidOpen - 1.0) < 0.02, 'Lid settles cleanly open');
  assert.notEqual(soA.rayAngle, soB.rayAngle, 'Radiant rays rotate continuously while open');

  // Draw all 5 chest types closed and open without throwing
  for (const k of kinds) {
    const ctxClosed = makeMockCtx();
    ChestArt.drawChest(ctxClosed, 100, 100, 120, k, null);
    assert.ok(ctxClosed.getOps() > 60, `Closed ${k} chest renders detailed geometry (${ctxClosed.getOps()} ops)`);

    const ctxOpen = makeMockCtx();
    ChestArt.drawChest(ctxOpen, 100, 100, 120, k, sb);
    assert.ok(ctxOpen.getOps() > 100, `Opening ${k} chest renders interior, rays & particles (${ctxOpen.getOps()} ops)`);
  }
});

test('DayNight: evaluateHour smoothly maps all 24 hours of local clock', () => {
  // Deep night hours
  for (const h of [0, 2, 4.5, 21, 23.5]) {
    const c = DayNight.evaluateHour(h);
    assert.equal(c.phase, 'night', `Hour ${h} should be night`);
    assert.equal(c.onlyWallGuards, true, `Hour ${h} restricts city walkers to wall lantern guards`);
    assert.ok(c.lampAlpha >= 0.95);
  }
  // Dawn & sunset dusk transitions
  for (const h of [6.0, 6.6, 18.4, 19.0]) {
    const c = DayNight.evaluateHour(h);
    assert.equal(c.phase, 'dusk', `Hour ${h} should be dusk/dawn twilight`);
    assert.equal(c.onlyWallGuards, false);
    assert.ok(c.duskFactor > 0.3);
  }
  // Bright daytime hours
  for (const h of [8, 12, 15, 17]) {
    const c = DayNight.evaluateHour(h);
    assert.equal(c.phase, 'day', `Hour ${h} should be day`);
    assert.equal(c.onlyWallGuards, false);
    assert.equal(c.lampAlpha, 0);
  }
});

test('HUD markup & main.js: manual time button removed and collapsible queues toggle present', () => {
  const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
  const mainJs = fs.readFileSync(path.join(__dirname, '../public/js/client/main.js'), 'utf8');
  const uiJs = fs.readFileSync(path.join(__dirname, '../public/js/client/ui.js'), 'utf8');

  assert.equal(mainJs.includes('timeBtn'), false, 'Manual time-of-day button must be removed');
  assert.equal(mainJs.includes('cycleTime'), false, 'Manual cycleTime action must be removed');
  assert.ok(html.includes('id="queues-box"'), '#queues-box wrapper present in index.html');
  assert.ok(html.includes('id="queues-toggle"'), '#queues-toggle button present in index.html');
  assert.ok(html.includes('data-a="toggleQueues"'), '#queues-toggle wired to toggleQueues');
  assert.ok(html.includes('js/client/chests.js'), 'chests.js script included in index.html');
  assert.ok(uiJs.includes('UI.actions.toggleQueues'), 'toggleQueues action implemented in ui.js');
});
