'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Data = require('../public/js/shared/data.js');
const TechIcons = require('../public/js/client/tech-icons.js');

function createMockCtx() {
  let ops = 0;
  const bad = [];
  const checkNums = (name, args) => {
    for (let i = 0; i < args.length; i++) {
      if (typeof args[i] === 'number' && !Number.isFinite(args[i])) {
        bad.push(name + '(' + Array.from(args).join(',') + ')');
      }
    }
    ops++;
  };
  const grad = () => ({
    addColorStop(o, c) {
      checkNums('addColorStop', [o]);
      assert.equal(typeof c, 'string');
    }
  });
  return {
    get ops() { return ops; },
    get bad() { return bad; },
    save() { ops++; },
    restore() { ops++; },
    scale(x, y) { checkNums('scale', [x, y]); },
    translate(x, y) { checkNums('translate', [x, y]); },
    rotate(a) { checkNums('rotate', [a]); },
    beginPath() { ops++; },
    closePath() { ops++; },
    clip() { ops++; },
    fill() { ops++; },
    stroke() { ops++; },
    moveTo(x, y) { checkNums('moveTo', [x, y]); },
    lineTo(x, y) { checkNums('lineTo', [x, y]); },
    arc(x, y, r, a0, a1) { checkNums('arc', [x, y, r, a0, a1]); assert.ok(r >= 0); },
    arcTo(x1, y1, x2, y2, r) { checkNums('arcTo', [x1, y1, x2, y2, r]); assert.ok(r >= 0); },
    ellipse(x, y, rx, ry, rot, a0, a1) { checkNums('ellipse', [x, y, rx, ry, rot, a0, a1]); assert.ok(rx >= 0 && ry >= 0); },
    quadraticCurveTo(cpx, cpy, x, y) { checkNums('quadraticCurveTo', [cpx, cpy, x, y]); },
    bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y) { checkNums('bezierCurveTo', [cp1x, cp1y, cp2x, cp2y, x, y]); },
    fillRect(x, y, w, h) { checkNums('fillRect', [x, y, w, h]); },
    strokeRect(x, y, w, h) { checkNums('strokeRect', [x, y, w, h]); },
    fillText(t, x, y) { checkNums('fillText', [x, y]); assert.equal(typeof t, 'string'); },
    setLineDash(a) { assert.ok(Array.isArray(a)); ops++; },
    createLinearGradient(x0, y0, x1, y1) { checkNums('createLinearGradient', [x0, y0, x1, y1]); return grad(); },
    createRadialGradient(x0, y0, r0, x1, y1, r1) { checkNums('createRadialGradient', [x0, y0, r0, x1, y1, r1]); return grad(); }
  };
}

test('every technology in GameData.TECHS has a dedicated 3D icon renderer and dish palette', () => {
  const ids = Object.keys(Data.TECHS);
  assert.ok(ids.length >= 70, 'expected all Academy technologies');
  const missingRenderers = ids.filter((id) => typeof TechIcons.RENDERERS[id] !== 'function');
  const missingDishes = ids.filter((id) => !TechIcons.TECH_DISH[id]);
  assert.deepEqual(missingRenderers, [], 'every tech must have a dedicated renderer');
  assert.deepEqual(missingDishes, [], 'every tech must have an explicit dish palette');
});

test('all 71 technology icons render cleanly without NaN coordinates or runtime errors', () => {
  const ids = Object.keys(Data.TECHS);
  for (const id of ids) {
    const tech = Data.TECHS[id];
    const ctx = createMockCtx();
    TechIcons.drawTechIcon(ctx, id, tech);
    assert.deepEqual(ctx.bad, [], 'no invalid coordinates for ' + id);
    assert.ok(ctx.ops > 40, 'expected rich multi-layered drawing ops for ' + id + ' (got ' + ctx.ops + ')');
  }
});

test('tier classification maps Academy levels across bronze, silver, gold, and imperial frames', () => {
  assert.equal(TechIcons.getTechTier(Data.TECHS.quarrying), 0);
  assert.equal(TechIcons.getTechTier(Data.TECHS.metallurgy), 1);
  assert.equal(TechIcons.getTechTier(Data.TECHS.mathematics), 2);
  assert.equal(TechIcons.getTechTier(Data.TECHS.wootz), 3);
  assert.equal(TechIcons.getTechTier(Data.TECHS.royalguard), 3);
});

test('all 16 unit-unlock technologies have matching Roman tier badges II–V', () => {
  const unitTechs = Object.values(Data.TECHS).filter((t) => t.effect === 'unit');
  assert.equal(unitTechs.length, 16);
  for (const t of unitTechs) {
    const spec = TechIcons.UNIT_TECH_SPEC[t.id];
    assert.ok(spec, 'unit tech spec missing for ' + t.id);
    assert.ok(['II', 'III', 'IV', 'V'].includes(spec.roman), 'valid Roman tier for ' + t.id);
    assert.ok(Data.UNITS[spec.unit], 'unit exists in Data.UNITS for ' + t.id);
  }
});
