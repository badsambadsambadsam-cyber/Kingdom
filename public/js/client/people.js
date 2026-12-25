/*
 * Королевства — жители города: фигурки людей, всадники, повозки, животные, птицы.
 * Всё рисуется кодом в экранных координатах (ноги фигурки в точке x,y).
 */
(function () {
  'use strict';
  const A = window.Art;
  const shade = A.shade;
  const TAU = Math.PI * 2;

  const SKIN = ['#f1c9a5', '#e8b88f', '#d9a27a', '#c68a5f', '#a86f4a', '#f6d7bb'];
  const HAIR = ['#3a2a1a', '#5a3a1f', '#8a5a2a', '#c99a4a', '#2a2420', '#7a7068', '#b5652d'];
  const TUNIC = ['#8d3b2f', '#3f5f8a', '#6b7d3a', '#7a5a8a', '#a07a3a', '#5d6d7e', '#9c6b3c', '#2e6f6a', '#b5523b', '#6a4f8a'];
  const DRESS = ['#a33b4f', '#3f6f9a', '#7d5a9a', '#4f7f4a', '#b07a2a', '#8a4a6a', '#5a6aa0'];

  function hashN(n) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967296; }
  function pick(arr, r) { return arr[Math.floor(r * arr.length) % arr.length]; }

  /* ---------------------- внешность по роли ---------------------- */
  // seed — целое; role: peasant | woman | soldier | archer | noble | monk | smith | farmer | miner | merchant | child | scholar | guard
  function look(role, seed, civ) {
    const r = (k) => hashN(seed * 7919 + k * 104729);
    const o = {
      role: role, s: 1, skin: pick(SKIN, r(1)), hair: pick(HAIR, r(2)), tunic: pick(TUNIC, r(3)),
      pants: shade(pick(TUNIC, r(4)), -0.35), hat: null, hatCol: null, robe: false, beard: r(5) < 0.35,
      belt: '#4a3220', carry: null, tool: null, shield: null, cape: null, plume: null, apron: null
    };
    switch (role) {
      case 'woman':
        o.robe = true; o.tunic = pick(DRESS, r(6)); o.beard = false; o.hat = r(7) < 0.6 ? 'scarf' : null; o.hatCol = r(8) < 0.5 ? '#f3efe4' : '#d8c38a';
        o.apron = r(9) < 0.5 ? '#efe8d6' : null; o.carry = r(10) < 0.45 ? 'basket' : (r(10) < 0.6 ? 'bucket' : null);
        break;
      case 'soldier': case 'guard':
        o.tunic = civ || '#8d3b2f'; o.pants = '#4a4a4a'; o.hat = 'helmet'; o.hatCol = '#a7adb3'; o.tool = 'spear'; o.shield = civ || '#8d3b2f'; o.beard = r(5) < 0.5;
        o.mail = true; if (r(11) < 0.15) o.plume = '#d4a017';
        break;
      case 'archer':
        o.tunic = r(6) < 0.5 ? '#4f6f3a' : '#6b5a3a'; o.hat = 'hood'; o.hatCol = shade(o.tunic, -0.15); o.tool = 'bow'; o.quiver = true;
        break;
      case 'noble':
        o.tunic = pick(['#6a2f8a', '#8a1f2f', '#1f4f8a', '#2f6a4a'], r(6)); o.cape = civ || '#8a1f2f'; o.hat = r(7) < 0.5 ? 'cap' : null; o.hatCol = '#2a2a2a'; o.plume = '#f3efe4'; o.belt = '#d4a017';
        break;
      case 'monk': case 'scholar':
        o.robe = true; o.tunic = role === 'monk' ? '#6d4c2f' : pick(['#3f51b5', '#ecf0f1', '#7d5a9a', '#2c3e50'], r(6)); o.hat = role === 'monk' ? 'hood' : (r(7) < 0.5 ? 'cap' : null);
        o.hatCol = role === 'monk' ? '#5d4027' : shade(o.tunic, -0.3); o.carry = role === 'scholar' && r(8) < 0.5 ? 'book' : null; o.belt = role === 'monk' ? '#d8c38a' : '#4a3220';
        break;
      case 'smith':
        o.tunic = '#7a6a5a'; o.apron = '#4a3628'; o.pants = '#3a3028'; o.beard = true; o.hair = '#2a2420';
        break;
      case 'farmer':
        o.tunic = pick(['#a07a3a', '#8a9a5a', '#c9a978', '#6b7d3a'], r(6)); o.hat = r(7) < 0.7 ? 'straw' : null; o.hatCol = '#d8b65a';
        break;
      case 'miner':
        o.tunic = '#6a5a4a'; o.pants = '#3a3028'; o.hat = 'cap'; o.hatCol = '#8a6a3a'; o.lampHat = true;
        break;
      case 'merchant':
        o.tunic = pick(['#b5523b', '#2e6f6a', '#a07a3a', '#6a4f8a'], r(6)); o.hat = 'turban'; o.hatCol = pick(['#f3efe4', '#d4a017', '#c0392b'], r(7)); o.belt = '#d4a017';
        break;
      case 'barbarian':
        o.tunic = pick(['#6d4c2f', '#5a4632', '#7a5a3a'], r(6)); o.pants = '#3a2c20'; o.fur = true; o.beard = true;
        o.hair = pick(['#b5652d', '#2a2420', '#8a5a2a', '#c99a4a'], r(7)); o.skin = pick(['#e8b88f', '#d9a27a', '#c68a5f'], r(8));
        o.hat = r(9) < 0.6 ? 'horned' : null; o.hatCol = '#8a8f94'; o.belt = '#2a1d14'; o.paint = r(10) < 0.5;
        break;
      case 'child':
        o.s = 0.68; o.beard = false; o.hat = null; o.robe = r(6) < 0.4; o.tunic = o.robe ? pick(DRESS, r(7)) : o.tunic;
        break;
      default:
        o.hat = r(7) < 0.3 ? 'straw' : (r(7) < 0.45 ? 'cap' : null); o.hatCol = r(7) < 0.3 ? '#d8b65a' : shade(o.tunic, -0.3);
        const c = r(12); o.carry = c < 0.2 ? 'sack' : c < 0.3 ? 'log' : c < 0.38 ? 'crate' : c < 0.45 ? 'basket' : null;
    }
    return o;
  }

  /* ---------------------- фигурка ---------------------- */
  // p: { fx: ±1 (вправо/влево на экране), back: bool (спиной к нам), ph: фаза шага или null,
  //      armF, armB: углы рук (0 — вниз, π/2 — вперёд, π — вверх), lean: наклон, tool, toolA (доп. угол инструмента) }
  function person(ctx, x, y, o, p) {
    const s = o.s * (p.scale || 1);
    const fx = p.fx || 1;
    ctx.save();
    ctx.translate(x, y); ctx.scale(s * fx, s);
    // тень
    if (!p.noShadow) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(0, 0, 4.6, 1.8, 0, 0, TAU); ctx.fill(); }
    const ph = p.ph;
    const walking = ph != null;
    const sw = walking ? Math.sin(ph) : 0;
    const bob = walking ? Math.abs(Math.cos(ph)) * 0.8 : (p.breath ? Math.sin(p.breath) * 0.25 : 0);
    ctx.translate(0, -bob);
    const back = !!p.back;
    // руки (задняя рука — за телом)
    const armF = p.armF != null ? p.armF : (walking ? sw * 0.55 : 0.08);
    const armB = p.armB != null ? p.armB : (walking ? -sw * 0.55 : 0.08);
    const sleeve = shade(o.tunic, -0.12);
    const lean = p.lean || 0;
    // плащ сзади
    if (o.cape && !back) drawCape(ctx, o, sw, lean);
    ctx.save(); ctx.translate(0, -6.5); ctx.rotate(lean); ctx.translate(0, 6.5);
    drawArm(ctx, -1.9, armB, shade(sleeve, -0.12), o.skin, back ? p.tool : null, p.toolA, o, back);
    ctx.restore();
    // ноги
    if (!o.robe) {
      const la = sw * 2.3, lb = -sw * 2.3;
      const liftA = walking ? Math.max(0, Math.cos(ph)) * 0.9 : 0, liftB = walking ? Math.max(0, -Math.cos(ph)) * 0.9 : 0;
      ctx.lineCap = 'round'; ctx.lineWidth = 1.7;
      ctx.strokeStyle = shade(o.pants, -0.15); ctx.beginPath(); ctx.moveTo(-0.8, -6.5); ctx.lineTo(-0.8 + lb, -liftB); ctx.stroke();
      ctx.strokeStyle = o.pants; ctx.beginPath(); ctx.moveTo(0.9, -6.5); ctx.lineTo(0.9 + la, -liftA); ctx.stroke();
      ctx.fillStyle = '#2a1d14';
      ctx.fillRect(-1.6 + lb, -1.1 - liftB, 2.4, 1.2); ctx.fillRect(0.1 + la, -1.1 - liftA, 2.4, 1.2);
    } else if (walking) {
      ctx.fillStyle = '#2a1d14'; ctx.fillRect(-1.5 + sw * 1.6, -1, 2.2, 1.1); ctx.fillRect(0.2 - sw * 1.6, -1, 2.2, 1.1);
    }
    // корпус с наклоном
    ctx.save(); ctx.translate(0, -6.5); ctx.rotate(lean); ctx.translate(0, 6.5);
    if ((o.carry === 'sack' || o.carry === 'pack') && !back) drawCarry(ctx, o, o.carry === 'pack' ? 'pack' : 'sackBack');
    if (o.quiver && !back) { ctx.fillStyle = '#6d4424'; ctx.save(); ctx.translate(-2.6, -10); ctx.rotate(-0.35); ctx.fillRect(-1, -3, 2, 7); ctx.fillStyle = '#e8e2d0'; ctx.fillRect(-1, -4.5, 0.6, 1.5); ctx.fillRect(0.2, -5, 0.6, 2); ctx.restore(); }
    const hemY = o.robe ? -0.6 : -5.2, hemW = o.robe ? 3.6 + (walking ? Math.abs(sw) * 0.4 : 0) : 3.0;
    // тело
    const gr = ctx.createLinearGradient(-3, 0, 3, 0);
    gr.addColorStop(0, shade(o.tunic, 0.08)); gr.addColorStop(0.6, o.tunic); gr.addColorStop(1, shade(o.tunic, -0.22));
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.moveTo(-2.5, -12.4); ctx.lineTo(2.5, -12.4); ctx.lineTo(2.2, -7.6); ctx.lineTo(hemW, hemY); ctx.lineTo(-hemW, hemY); ctx.lineTo(-2.2, -7.6); ctx.closePath(); ctx.fill();
    if (o.fur) { ctx.fillStyle = '#a8916e'; ctx.beginPath(); ctx.ellipse(0, -12.2, 3.4, 1.6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(60,40,20,0.35)'; for (let i = 0; i < 4; i++) ctx.fillRect(-2.6 + i * 1.6, -12.4, 0.6, 1.4); }
    if (o.mail) { ctx.fillStyle = 'rgba(200,205,210,0.55)'; ctx.fillRect(-2.4, -12.3, 4.8, 3.2); ctx.fillStyle = 'rgba(80,80,90,0.35)'; for (let i = 0; i < 4; i++) ctx.fillRect(-2.2 + i * 1.2, -11.8, 0.5, 2.6); }
    if (o.apron) { ctx.fillStyle = o.apron; ctx.beginPath(); ctx.moveTo(-1.8, -9); ctx.lineTo(1.8, -9); ctx.lineTo(2.2, o.robe ? -1.4 : -4.8); ctx.lineTo(-2.2, o.robe ? -1.4 : -4.8); ctx.closePath(); ctx.fill(); }
    if (o.overalls) {
      ctx.fillStyle = o.overalls;
      ctx.beginPath(); ctx.moveTo(-2.1, -9.8); ctx.lineTo(2.1, -9.8); ctx.lineTo(2.8, -5.0); ctx.lineTo(-2.8, -5.0); ctx.closePath(); ctx.fill();
      ctx.fillRect(-1.8, -12.3, 0.85, 2.7); ctx.fillRect(0.95, -12.3, 0.85, 2.7);
      ctx.fillStyle = '#e5b94c'; ctx.fillRect(-1.6, -10.1, 0.55, 0.55); ctx.fillRect(1.1, -10.1, 0.55, 0.55);
      ctx.strokeStyle = shade(o.overalls, -0.3); ctx.lineWidth = 0.45;
      ctx.strokeRect(-1.3, -8.5, 2.6, 1.8);
    }
    ctx.fillStyle = o.belt; ctx.fillRect(-2.3, -8.1, 4.6, 0.9);
    if (o.belt === '#d4a017') { ctx.fillStyle = '#fff2a0'; ctx.fillRect(-0.4, -8.1, 0.9, 0.9); }
    // голова
    ctx.fillStyle = shade(o.skin, -0.1); ctx.fillRect(-0.7, -13.6, 1.4, 1.4);
    ctx.fillStyle = o.skin; ctx.beginPath(); ctx.arc(0.2, -15.4, 2.45, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.beginPath(); ctx.arc(0.2, -15.4, 2.45, -0.9, 1.4); ctx.lineTo(0.2, -15.4); ctx.fill();
    if (back) {
      ctx.fillStyle = o.hair; ctx.beginPath(); ctx.arc(0.2, -15.4, 2.5, 0, TAU); ctx.fill();
    } else {
      // волосы, глаза, борода
      ctx.fillStyle = o.hair; ctx.beginPath(); ctx.arc(0.2, -15.6, 2.55, Math.PI * 1.02, Math.PI * 1.95); ctx.lineTo(-1.6, -15.2); ctx.fill();
      if (o.robe && o.role === 'woman' && !o.hat) { ctx.beginPath(); ctx.ellipse(-1.8, -14, 1, 2.6, 0.2, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#1d140c'; ctx.fillRect(1.1, -15.9, 0.65, 0.75);
      if (!p.blink) ctx.fillRect(-0.5, -15.9, 0.6, 0.75);
      ctx.fillStyle = shade(o.skin, -0.2); ctx.fillRect(2.3, -15.2, 0.6, 0.9);
      if (o.beard) { ctx.fillStyle = o.hair; ctx.beginPath(); ctx.moveTo(-1.2, -14.4); ctx.quadraticCurveTo(0.6, -11.4, 2.4, -14.2); ctx.lineTo(2.2, -13.6); ctx.quadraticCurveTo(0.6, -12.6, -1, -13.8); ctx.fill(); }
      if (o.paint) { ctx.fillStyle = 'rgba(40,70,160,0.75)'; ctx.fillRect(-0.6, -15.1, 3, 0.6); }
      if (p.mouth) { ctx.fillStyle = '#6a2a1a'; ctx.fillRect(0.8, -13.9, 1.2, 0.5); }
    }
    drawHat(ctx, o, back);
    if (o.carry && o.carry !== 'sack' && o.carry !== 'pack') drawCarry(ctx, o, o.carry, back);
    if ((o.carry === 'sack' || o.carry === 'pack') && back) drawCarry(ctx, o, o.carry === 'pack' ? 'pack' : 'sackBack');
    // передняя рука
    drawArm(ctx, 2.0, armF, sleeve, o.skin, back ? null : p.tool, p.toolA, o, back);
    if (o.shield && !back && !p.noShield) drawShield(ctx, o.shield);
    ctx.restore();
    ctx.restore();
  }

  function drawCape(ctx, o, sw, lean) {
    ctx.save(); ctx.translate(0, -6.5); ctx.rotate(lean); ctx.translate(0, 6.5);
    ctx.fillStyle = shade(o.cape, -0.15);
    ctx.beginPath(); ctx.moveTo(-1.8, -12.6); ctx.quadraticCurveTo(-4.8 - Math.abs(sw) * 1.2, -6, -4.2 - Math.abs(sw) * 1.8, -1.6); ctx.lineTo(-0.6, -2.2); ctx.lineTo(0.4, -12.6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawArm(ctx, sx, a, col, skin, tool, toolA, o, back) {
    const sy = -11.8, L = 5.4;
    const hx = sx + Math.sin(a) * L, hy = sy + Math.cos(a) * L;
    ctx.lineCap = 'round'; ctx.strokeStyle = col; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(hx, hy); ctx.stroke();
    if (tool) drawTool(ctx, tool, hx, hy, a + (toolA || 0), o);
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(hx, hy, 0.95, 0, TAU); ctx.fill();
  }
  // инструмент в руке: угол a — направление руки
  function drawTool(ctx, tool, hx, hy, a, o) {
    const dx = Math.sin(a), dy = Math.cos(a);
    const nx = -dy, ny = dx; // перпендикуляр
    ctx.lineCap = 'round';
    const line = (x0, y0, x1, y1, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
    switch (tool) {
      case 'spear': {
        line(hx, hy + 6, hx, hy - 14, '#6d4c2f', 0.9);
        ctx.fillStyle = '#cfd6dc'; ctx.beginPath(); ctx.moveTo(hx - 1, hy - 14); ctx.lineTo(hx, hy - 17.5); ctx.lineTo(hx + 1, hy - 14); ctx.fill();
        break;
      }
      case 'sword': {
        line(hx - nx * 1.4, hy - ny * 1.4, hx + nx * 1.4, hy + ny * 1.4, '#8a6a2a', 0.9);
        line(hx, hy, hx + dx * 8, hy + dy * 8, '#dfe6ea', 1.1);
        break;
      }
      case 'wsword': { // деревянный тренировочный
        line(hx, hy, hx + dx * 7, hy + dy * 7, '#b08a58', 1.2);
        break;
      }
      case 'axe': {
        const ex = hx + dx * 6.5, ey = hy + dy * 6.5;
        line(hx - dx, hy - dy, ex, ey, '#8a5a2e', 1);
        ctx.fillStyle = '#b9c2c8'; ctx.beginPath(); ctx.moveTo(ex - dx * 0.6, ey - dy * 0.6); ctx.lineTo(ex + nx * 2.6 - dx * 1.4, ey + ny * 2.6 - dy * 1.4); ctx.lineTo(ex + nx * 2.6 + dx * 1.4, ey + ny * 2.6 + dy * 1.4); ctx.lineTo(ex + dx * 0.6, ey + dy * 0.6); ctx.fill();
        break;
      }
      case 'pick': {
        const ex = hx + dx * 6.5, ey = hy + dy * 6.5;
        line(hx - dx, hy - dy, ex, ey, '#8a5a2e', 1);
        ctx.strokeStyle = '#8f979c'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(ex - nx * 3.2 - dx * 1.2, ey - ny * 3.2 - dy * 1.2); ctx.quadraticCurveTo(ex + dx * 0.8, ey + dy * 0.8, ex + nx * 3.2 - dx * 1.2, ey + ny * 3.2 - dy * 1.2); ctx.stroke();
        break;
      }
      case 'hammer': {
        const ex = hx + dx * 4.6, ey = hy + dy * 4.6;
        line(hx - dx * 0.5, hy - dy * 0.5, ex, ey, '#8a5a2e', 0.9);
        ctx.fillStyle = '#5a5a5a'; ctx.save(); ctx.translate(ex, ey); ctx.rotate(Math.atan2(ny, nx)); ctx.fillRect(-1.9, -1.1, 3.8, 2.2); ctx.restore();
        break;
      }
      case 'hoe': {
        const ex = hx + dx * 9, ey = hy + dy * 9;
        line(hx - dx * 2, hy - dy * 2, ex, ey, '#8a5a2e', 0.9);
        line(ex, ey, ex + nx * 2.4 + dx * 0.6, ey + ny * 2.4 + dy * 0.6, '#7a7f84', 1.3);
        break;
      }
      case 'bow': {
        ctx.strokeStyle = '#6d4424'; ctx.lineWidth = 1;
        ctx.save(); ctx.translate(hx, hy); ctx.rotate(-a + Math.PI / 2); ctx.beginPath(); ctx.arc(-2.2, 0, 5.2, -1.15, 1.15); ctx.stroke();
        ctx.strokeStyle = 'rgba(240,235,220,0.8)'; ctx.lineWidth = 0.4; const pull = o._pull || 0;
        ctx.beginPath(); ctx.moveTo(-2.2 + Math.cos(-1.15) * 5.2, Math.sin(-1.15) * 5.2); ctx.lineTo(-2.2 - pull * 3.5, 0); ctx.lineTo(-2.2 + Math.cos(1.15) * 5.2, Math.sin(1.15) * 5.2); ctx.stroke();
        if (pull > 0.2) { ctx.strokeStyle = '#d8c8a0'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-2.2 - pull * 3.5, 0); ctx.lineTo(4, 0); ctx.stroke(); }
        ctx.restore();
        break;
      }
      case 'mug': {
        ctx.fillStyle = '#8a5a2e'; ctx.fillRect(hx - 1, hy - 2.6, 2.2, 2.8); ctx.fillStyle = '#f5f0e0'; ctx.fillRect(hx - 1, hy - 3, 2.2, 0.8);
        break;
      }
      case 'scroll': {
        ctx.fillStyle = '#efe3c2'; ctx.fillRect(hx - 0.6, hy - 3, 2.4, 4); ctx.fillStyle = '#b08a58'; ctx.fillRect(hx - 0.8, hy - 3.3, 2.8, 0.7); ctx.fillRect(hx - 0.8, hy + 0.8, 2.8, 0.7);
        break;
      }
      case 'torch': {
        line(hx, hy + 1, hx + dx * 3, hy - 6, '#6d4c2f', 1);
        break;
      }
      case 'lantern': {
        // Кованый ручной фонарь ночного стражника с тёплым огоньком внутри
        const lx = hx + dx * 2.4, ly = hy + dy * 1.4 + 2.2;
        line(hx, hy, lx, ly - 2.6, '#3a2e25', 0.85);
        // мягкий локальный ореол фонаря
        const gr = ctx.createRadialGradient(lx, ly, 0.4, lx, ly, 6.2);
        gr.addColorStop(0, 'rgba(255,245,175,0.85)');
        gr.addColorStop(0.55, 'rgba(255,186,66,0.36)');
        gr.addColorStop(1, 'rgba(255,140,30,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(lx, ly, 6.2, 0, TAU); ctx.fill();
        // стеклянная колба со светом
        ctx.fillStyle = '#ffe588';
        ctx.fillRect(lx - 1.5, ly - 1.8, 3.0, 3.6);
        ctx.fillStyle = '#fffce4';
        ctx.beginPath(); ctx.arc(lx, ly - 0.1, 0.95, 0, TAU); ctx.fill();
        // железная крышка, донышко и боковые прутья
        ctx.fillStyle = '#2d251e';
        ctx.beginPath(); ctx.moveTo(lx - 2.1, ly - 1.7); ctx.lineTo(lx, ly - 3.3); ctx.lineTo(lx + 2.1, ly - 1.7); ctx.closePath(); ctx.fill();
        ctx.fillRect(lx - 1.9, ly + 1.7, 3.8, 0.9);
        ctx.strokeStyle = '#3a3028'; ctx.lineWidth = 0.55;
        ctx.strokeRect(lx - 1.5, ly - 1.8, 3.0, 3.6);
        break;
      }
      case 'greatsword': {
        const bx = hx + dx * 11.5, by = hy + dy * 11.5;
        // клинок двуручного меча
        ctx.fillStyle = '#dde5ec'; ctx.strokeStyle = '#24140b'; ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(hx - nx * 1.45, hy - ny * 1.45);
        ctx.lineTo(hx + dx * 9.8 - nx * 1.6, hy + dy * 9.8 - ny * 1.6);
        ctx.lineTo(bx, by);
        ctx.lineTo(hx + dx * 9.8 + nx * 1.6, hy + dy * 9.8 + ny * 1.6);
        ctx.lineTo(hx + nx * 1.45, hy + ny * 1.45);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        line(hx + dx * 1.0, hy + dy * 1.0, hx + dx * 9.0, hy + dy * 9.0, '#ffffff', 0.55);
        // гарда и навершие
        line(hx - nx * 2.5, hy - ny * 2.5, hx + nx * 2.5, hy + ny * 2.5, '#c48f2a', 1.35);
        line(hx, hy, hx - dx * 2.8, hy - dy * 2.8, '#5a3519', 1.15);
        ctx.fillStyle = '#e0b44a'; ctx.beginPath(); ctx.arc(hx - dx * 3.1, hy - dy * 3.1, 0.9, 0, TAU); ctx.fill();
        break;
      }
      case 'staff': {
        // посох волшебника со светящимся розово-фиолетовым кристаллом
        line(hx, hy + 6.5, hx, hy - 11.0, '#6a401f', 1.25);
        line(hx - 0.8, hy - 10.6, hx, hy - 12.2, '#4a2b14', 0.7);
        line(hx + 0.8, hy - 10.6, hx, hy - 12.2, '#4a2b14', 0.7);
        const cy = hy - 13.0;
        const gr = ctx.createRadialGradient(hx, cy, 0.3, hx, cy, 4.6);
        gr.addColorStop(0, 'rgba(255,155,255,0.85)');
        gr.addColorStop(0.5, 'rgba(210,70,240,0.45)');
        gr.addColorStop(1, 'rgba(180,40,220,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(hx, cy, 4.6, 0, TAU); ctx.fill();
        ctx.fillStyle = '#e060f5'; ctx.strokeStyle = '#3a144d'; ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(hx, cy - 2.3); ctx.lineTo(hx + 1.45, cy); ctx.lineTo(hx, cy + 2.0); ctx.lineTo(hx - 1.45, cy); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffd6ff'; ctx.beginPath(); ctx.arc(hx - 0.3, cy - 0.6, 0.55, 0, TAU); ctx.fill();
        break;
      }
    }
  }
  function drawShield(ctx, col) {
    ctx.fillStyle = shade(col, -0.25); ctx.beginPath(); ctx.ellipse(2.9, -8.6, 2.0, 3.0, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(3.1, -8.7, 1.65, 2.6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#d4a017'; ctx.beginPath(); ctx.arc(3.2, -8.7, 0.6, 0, TAU); ctx.fill();
  }
  function drawHat(ctx, o, back) {
    const c = o.hatCol || '#555';
    switch (o.hat) {
      case 'straw':
        ctx.fillStyle = shade(c, -0.12); ctx.beginPath(); ctx.ellipse(0.2, -16.6, 4.4, 1.3, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0.2, -17.6, 2.2, 1.6, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(-2, -17.6, 4.4, 1);
        break;
      case 'helmet':
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0.2, -16, 2.75, Math.PI, 0); ctx.lineTo(3, -15.3); ctx.lineTo(-2.6, -15.3); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(-1.2, -18, 1, 1.6);
        if (!back) { ctx.fillStyle = shade(c, -0.3); ctx.fillRect(1.5, -15.6, 0.6, 1.9); }
        if (o.plume) { ctx.fillStyle = o.plume; ctx.beginPath(); ctx.ellipse(-0.6, -19.4, 2.2, 1, -0.4, 0, TAU); ctx.fill(); }
        break;
      case 'hood':
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0.2, -15.6, 3, Math.PI * 0.85, Math.PI * 0.18 + (back ? Math.PI * 0.9 : 0)); ctx.lineTo(-2.4, -12.5); ctx.closePath(); ctx.fill();
        if (back) { ctx.beginPath(); ctx.arc(0.2, -15.4, 2.9, 0, TAU); ctx.fill(); }
        break;
      case 'cap':
        ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, -17.4, 2.8, 1.3, -0.1, 0, TAU); ctx.fill();
        if (o.plume) { ctx.strokeStyle = o.plume; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-1.6, -17.6); ctx.quadraticCurveTo(-3.6, -20.4, -4.6, -18.6); ctx.stroke(); }
        if (o.lampHat && !back) { ctx.fillStyle = '#ffd54a'; ctx.fillRect(1.6, -18, 1.2, 1); }
        break;
      case 'workcap':
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0.1, -16.4, 2.55, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = shade(c, -0.22);
        ctx.beginPath(); ctx.ellipse(back ? -1.2 : 1.5, -16.4, 2.1, 0.65, 0.08, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#24140a'; ctx.lineWidth = 0.45;
        ctx.beginPath(); ctx.arc(0.1, -16.4, 2.55, Math.PI, 0); ctx.stroke();
        break;
      case 'scarf':
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0.2, -15.6, 2.85, Math.PI * 0.95, Math.PI * 0.05); ctx.lineTo(-2.2, -12.8); ctx.lineTo(-2.9, -15.2); ctx.fill();
        if (back) { ctx.beginPath(); ctx.arc(0.2, -15.4, 2.8, 0, TAU); ctx.fill(); }
        break;
      case 'horned':
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0.2, -16, 2.7, Math.PI, 0); ctx.lineTo(3, -15.3); ctx.lineTo(-2.6, -15.3); ctx.fill();
        ctx.strokeStyle = '#efe6cf'; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-2.2, -17); ctx.quadraticCurveTo(-4.6, -17.4, -4.4, -20.6); ctx.moveTo(2.6, -17); ctx.quadraticCurveTo(5, -17.4, 4.8, -20.6); ctx.stroke();
        break;
      case 'turban':
        ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0.2, -17.2, 2.9, 1.9, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = shade(c, -0.2); ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(-2.4, -17.6); ctx.quadraticCurveTo(0.2, -16, 2.8, -17.8); ctx.stroke();
        break;
      case 'wizard':
        // широкополая остроконечная шляпа волшебника с золотой лентой
        ctx.fillStyle = shade(c, -0.18); ctx.strokeStyle = '#24140b'; ctx.lineWidth = 0.55;
        ctx.beginPath(); ctx.ellipse(0.2, -16.8, 4.9, 1.35, -0.06, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(-2.6, -17.0);
        ctx.quadraticCurveTo(-1.2, -21.2, -2.2, -23.8);
        ctx.quadraticCurveTo(0.8, -22.2, 2.8, -17.0);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e5b83b';
        ctx.fillRect(-2.4, -17.8, 5.0, 0.85);
        break;
    }
  }
  function drawCarry(ctx, o, kind, back) {
    switch (kind) {
      case 'sackBack':
        ctx.fillStyle = '#c9b48a'; ctx.beginPath(); ctx.ellipse(-2.6, -11.6, 2.6, 3.2, -0.3, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.ellipse(-2.2, -10.6, 1.8, 2.2, -0.3, 0, Math.PI); ctx.fill();
        ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(-3.2, -14.6); ctx.lineTo(-2, -14.4); ctx.stroke();
        break;
      case 'basket':
        ctx.fillStyle = '#b08a48'; ctx.beginPath(); ctx.moveTo(-2.6, -18.2); ctx.lineTo(2.9, -18.2); ctx.lineTo(2.2, -20.4); ctx.lineTo(-1.9, -20.4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = ['#c0392b', '#e8b923', '#7cb342'][(o.tunic.charCodeAt(2) || 0) % 3]; ctx.beginPath(); ctx.ellipse(0.2, -20.6, 2, 0.9, 0, 0, TAU); ctx.fill();
        break;
      case 'log':
        ctx.save(); ctx.translate(0.2, -13); ctx.rotate(-0.22);
        ctx.fillStyle = '#8a5a2e'; ctx.fillRect(-6.5, -1.3, 13, 2.6); ctx.fillStyle = '#d9b07a'; ctx.beginPath(); ctx.ellipse(6.5, 0, 0.8, 1.3, 0, 0, TAU); ctx.fill();
        ctx.restore();
        break;
      case 'crate':
        ctx.fillStyle = '#a0763e'; ctx.fillRect(-2.7, -21.6, 5.6, 4.4); ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 0.5; ctx.strokeRect(-2.7, -21.6, 5.6, 4.4);
        ctx.beginPath(); ctx.moveTo(-2.7, -21.6); ctx.lineTo(2.9, -17.2); ctx.stroke();
        break;
      case 'bucket':
        ctx.fillStyle = '#7a5a3a'; ctx.fillRect(3.2, -7, 2.4, 2.6); ctx.fillStyle = '#5a8ac0'; ctx.fillRect(3.3, -7.1, 2.2, 0.6);
        break;
      case 'book':
        ctx.fillStyle = '#7a2a1a'; ctx.fillRect(1.4, -10.2, 2.6, 3.2); ctx.fillStyle = '#efe3c2'; ctx.fillRect(1.6, -10, 0.5, 2.8);
        break;
      case 'pack':
        ctx.fillStyle = '#8b5a2e'; ctx.strokeStyle = '#24140b'; ctx.lineWidth = 0.55;
        ctx.beginPath(); ctx.ellipse(-2.5, -10.4, 2.2, 2.8, -0.18, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#c4924c'; ctx.fillRect(-3.6, -11.4, 2.2, 0.75);
        break;
    }
  }

  /* ---------------------- конь (вид сбоку, по fx) ---------------------- */
  function horse(ctx, x, y, col, fx, ph, s, rider, riderLook) {
    s = s || 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(s * fx, s);
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 2.6, 0, 0, TAU); ctx.fill();
    const walking = ph != null;
    const legs = [[-5, 0], [-3.4, Math.PI], [4, Math.PI * 0.5], [5.6, Math.PI * 1.5]];
    ctx.lineCap = 'round';
    legs.forEach((l, i) => {
      const sw = walking ? Math.sin(ph + l[1]) * 1.8 : 0;
      const lift = walking ? Math.max(0, Math.cos(ph + l[1])) * 1.2 : 0;
      ctx.strokeStyle = i % 2 ? shade(col, -0.35) : shade(col, -0.15); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(l[0], -6.5); ctx.lineTo(l[0] + sw * 0.6, -3.4 - lift * 0.5); ctx.lineTo(l[0] + sw, -lift); ctx.stroke();
      ctx.fillStyle = '#2a1d14'; ctx.fillRect(l[0] + sw - 0.9, -0.9 - lift, 1.8, 0.9);
    });
    const bob = walking ? Math.sin(ph * 2) * 0.4 : 0;
    ctx.translate(0, bob);
    // тело
    const gr = ctx.createLinearGradient(0, -12, 0, -5);
    gr.addColorStop(0, shade(col, 0.12)); gr.addColorStop(1, shade(col, -0.18));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(0, -8.6, 7.2, 3.6, 0, 0, TAU); ctx.fill();
    // шея и голова
    ctx.beginPath(); ctx.moveTo(4.4, -10); ctx.lineTo(7.4, -15.6); ctx.lineTo(9.8, -14.8); ctx.lineTo(7.6, -8.6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(9.8, -14.4, 2.6, 1.5, 0.45, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1d140c'; ctx.fillRect(9.4, -15.6, 0.7, 0.7);
    // грива и хвост
    ctx.fillStyle = shade(col, -0.5);
    ctx.beginPath(); ctx.moveTo(4.8, -10.6); ctx.lineTo(7.6, -16.4); ctx.lineTo(6.4, -16.6); ctx.lineTo(3.8, -11.2); ctx.closePath(); ctx.fill();
    const tw = walking ? Math.sin(ph) * 0.8 : 0;
    ctx.beginPath(); ctx.moveTo(-6.8, -10); ctx.quadraticCurveTo(-9.8, -7 + tw, -8.6 + tw, -3.4); ctx.lineTo(-7.6, -4); ctx.quadraticCurveTo(-8.4, -7, -6.2, -8.6); ctx.fill();
    // уздечка
    ctx.strokeStyle = '#3a2416'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(8.2, -15.4); ctx.lineTo(10.8, -13.4); ctx.stroke();
    if (rider) {
      // попона и седло
      ctx.fillStyle = riderLook && riderLook.cape ? riderLook.cape : '#8a1f2f'; ctx.fillRect(-3.4, -12, 6, 4.6);
      ctx.fillStyle = '#d4a017'; ctx.fillRect(-3.4, -7.6, 6, 0.6);
      ctx.fillStyle = '#4a3220'; ctx.fillRect(-2.2, -12.8, 4, 1.4);
    }
    ctx.restore();
    if (rider && riderLook) {
      // всадник: верхняя половина человека
      ctx.save(); ctx.translate(x, y + bob * s); ctx.scale(s * fx, s); ctx.translate(-0.4, -8.4);
      const o = riderLook;
      ctx.fillStyle = o.pants; ctx.beginPath(); ctx.moveTo(-0.6, -4); ctx.lineTo(1.4, -4); ctx.lineTo(1.6, 1.8); ctx.lineTo(0.4, 1.8); ctx.fill();
      ctx.scale(fx, 1); // person() сам масштабирует по fx
      person(ctx, 0, -1.4, o, { fx: fx, armF: 1.2, armB: 0.9, scale: 1, noShield: true, breath: 0, noShadow: true });
      ctx.restore();
    }
  }

  /* ---------------------- повозка (в изометрии вдоль оси x или y) ---------------------- */
  // P — функция проекции из Art, (gx, gy) — позиция центра повозки, axis 'x'|'y', dir ±1, dist — путь для вращения колёс
  function cart(ctx, P, gx, gy, axis, dir, load, dist, wheelsOnly) {
    const ax = axis === 'x' ? [1, 0] : [0, 1], pr = axis === 'x' ? [0, 1] : [1, 0];
    const L = 0.34, Wd = 0.2, z0 = 4, h = 5;
    const pt = (u, v, z) => P(gx + ax[0] * u + pr[0] * v, gy + ax[1] * u + pr[1] * v, z);
    const poly = (pts, col) => { ctx.fillStyle = col; ctx.beginPath(); pts.forEach((q, i) => { const s = pt(q[0], q[1], q[2]); if (i) ctx.lineTo(s[0], s[1]); else ctx.moveTo(s[0], s[1]); }); ctx.closePath(); ctx.fill(); };
    const wheel = (u, v) => {
      const c = pt(u, v, 3.6);
      const sv = axis === 'x' ? [1, 0.5] : [-1, 0.5];
      ctx.save(); ctx.transform(sv[0], sv[1], 0, 1, c[0], c[1]);
      ctx.strokeStyle = '#3a2416'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, TAU); ctx.stroke();
      ctx.lineWidth = 0.5; const a0 = dist * 2.2 * dir;
      for (let k = 0; k < 3; k++) { const a = a0 + k * Math.PI / 3; ctx.beginPath(); ctx.moveTo(-Math.cos(a) * 3.4, -Math.sin(a) * 3.4); ctx.lineTo(Math.cos(a) * 3.4, Math.sin(a) * 3.4); ctx.stroke(); }
      ctx.fillStyle = '#3a2416'; ctx.beginPath(); ctx.arc(0, 0, 0.8, 0, TAU); ctx.fill();
      ctx.restore();
    };
    const sh = pt(0, 0, 0); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(sh[0], sh[1], 11, 4.5, 0, 0, TAU); ctx.fill();
    // дальнее колесо
    wheel(0, -Wd - 0.02);
    // кузов
    const wood = '#8a5a2e';
    poly([[-L, -Wd, z0], [L, -Wd, z0], [L, Wd, z0], [-L, Wd, z0]], shade(wood, -0.2));
    poly([[-L, -Wd, z0], [L, -Wd, z0], [L, -Wd, z0 + h], [-L, -Wd, z0 + h]], shade(wood, -0.25));
    poly([[-L, -Wd, z0], [-L, Wd, z0], [-L, Wd, z0 + h], [-L, -Wd, z0 + h]], shade(wood, -0.1));
    // груз
    if (load === 'hay') {
      const c = pt(0, 0, z0 + h + 2); ctx.fillStyle = '#d8b65a'; ctx.beginPath(); ctx.ellipse(c[0], c[1], 11, 6, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e8cc7a'; ctx.beginPath(); ctx.ellipse(c[0] - 2, c[1] - 2, 7, 3.5, 0, 0, TAU); ctx.fill();
    } else if (load === 'barrels') {
      [[-0.17, 0], [0.17, 0]].forEach((q) => { const c = pt(q[0], q[1], z0 + h); ctx.fillStyle = '#7a4a26'; ctx.fillRect(c[0] - 3, c[1] - 7, 6, 7); ctx.fillStyle = '#3a2a1a'; ctx.fillRect(c[0] - 3, c[1] - 5.5, 6, 0.7); ctx.fillRect(c[0] - 3, c[1] - 2, 6, 0.7); ctx.fillStyle = '#a0703e'; ctx.beginPath(); ctx.ellipse(c[0], c[1] - 7, 3, 1.3, 0, 0, TAU); ctx.fill(); });
    } else if (load === 'logs') {
      for (let k = 0; k < 3; k++) { const a = pt(-L - 0.05, -0.1 + k * 0.1, z0 + h + 1.4 + (k === 1 ? 2 : 0)), b = pt(L + 0.05, -0.1 + k * 0.1, z0 + h + 1.4 + (k === 1 ? 2 : 0)); ctx.strokeStyle = '#7a4a26'; ctx.lineWidth = 2.8; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    } else if (load === 'stone') {
      [[-0.15, -0.05], [0.12, 0.05], [0, -0.02]].forEach((q, i) => { const c = pt(q[0], q[1], z0 + h + (i === 2 ? 3 : 0)); ctx.fillStyle = i === 2 ? '#c9c2b4' : '#a9a294'; ctx.fillRect(c[0] - 3.5, c[1] - 4, 7, 4.5); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(c[0] - 3.5, c[1] - 4, 7, 1); });
    } else if (load === 'gold') {
      const c = pt(0, 0, z0 + h); ctx.fillStyle = '#7a4a26'; ctx.fillRect(c[0] - 4, c[1] - 5, 8, 5); ctx.fillStyle = '#e8b923'; ctx.beginPath(); ctx.ellipse(c[0], c[1] - 5, 4, 1.8, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff2a0'; ctx.fillRect(c[0] - 1, c[1] - 6, 1.2, 1.2);
    } else {
      [[-0.15, -0.05], [0.15, 0.05]].forEach((q) => { const c = pt(q[0], q[1], z0 + h); ctx.fillStyle = '#c9b48a'; ctx.beginPath(); ctx.ellipse(c[0], c[1] - 3, 4.2, 3.4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.beginPath(); ctx.ellipse(c[0] + 1, c[1] - 2, 3, 2, 0, 0, Math.PI); ctx.fill(); });
    }
    poly([[-L, Wd, z0], [L, Wd, z0], [L, Wd, z0 + h], [-L, Wd, z0 + h]], shade(wood, 0.05));
    poly([[L, -Wd, z0], [L, Wd, z0], [L, Wd, z0 + h], [L, -Wd, z0 + h]], shade(wood, -0.15));
    // доски
    const a = pt(-L, Wd, z0 + h * 0.5), b = pt(L, Wd, z0 + h * 0.5); ctx.strokeStyle = 'rgba(40,25,10,0.4)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    // оглобли
    const s0 = pt(L * dir, -0.09, z0 + 2), s1 = pt((L + 0.42) * dir, -0.09, z0 + 4), s2 = pt(L * dir, 0.09, z0 + 2), s3 = pt((L + 0.42) * dir, 0.09, z0 + 4);
    ctx.strokeStyle = '#5d4027'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(s0[0], s0[1]); ctx.lineTo(s1[0], s1[1]); ctx.moveTo(s2[0], s2[1]); ctx.lineTo(s3[0], s3[1]); ctx.stroke();
    // ближнее колесо
    wheel(0, Wd + 0.02);
  }

  /* ---------------------- мелкая живность ---------------------- */
  function chicken(ctx, x, y, fx, t, seed) {
    const peck = Math.sin(t * 3 + seed) > 0.6;
    ctx.save(); ctx.translate(x, y); ctx.scale(fx, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(0, 0, 2.6, 1, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = seed % 3 === 0 ? '#8a4a2a' : '#f3efe4';
    ctx.beginPath(); ctx.ellipse(0, -2.6, 2.4, 1.7, -0.2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-2.2, -3); ctx.lineTo(-3.4, -5); ctx.lineTo(-1.4, -3.6); ctx.fill();
    const hx = peck ? 2.6 : 1.8, hy = peck ? -1.6 : -4.6;
    ctx.beginPath(); ctx.arc(hx, hy, 1.1, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c0392b'; ctx.fillRect(hx - 0.4, hy - 1.7, 0.9, 0.8);
    ctx.fillStyle = '#e8a917'; ctx.beginPath(); ctx.moveTo(hx + 0.9, hy - 0.3); ctx.lineTo(hx + 2, hy + 0.1); ctx.lineTo(hx + 0.9, hy + 0.4); ctx.fill();
    ctx.strokeStyle = '#d4a017'; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(-0.4, -1.2); ctx.lineTo(-0.4, 0); ctx.moveTo(0.6, -1.2); ctx.lineTo(0.6, 0); ctx.stroke();
    ctx.restore();
  }
  function dog(ctx, x, y, fx, ph, col) {
    ctx.save(); ctx.translate(x, y); ctx.scale(fx, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(0, 0, 4, 1.2, 0, 0, TAU); ctx.fill();
    const w = ph != null;
    ctx.strokeStyle = shade(col, -0.25); ctx.lineWidth = 0.9; ctx.lineCap = 'round';
    [[-2.4, 0], [-1.6, Math.PI], [1.8, Math.PI / 2], [2.6, Math.PI * 1.5]].forEach((l) => { const s = w ? Math.sin(ph + l[1]) * 1.1 : 0; ctx.beginPath(); ctx.moveTo(l[0], -3); ctx.lineTo(l[0] + s, 0); ctx.stroke(); });
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, -3.8, 3.4, 1.6, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(3.6, -5.6, 1.6, 1.3, 0.3, 0, TAU); ctx.fill();
    ctx.fillStyle = shade(col, -0.35); ctx.beginPath(); ctx.ellipse(3.0, -6.4, 0.6, 1.1, -0.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1d140c'; ctx.fillRect(4.9, -5.6, 0.7, 0.6);
    const tw = w ? Math.sin(ph * 2) * 1 : Math.sin(Date.now() / 120) * 0.6;
    ctx.strokeStyle = col; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-3.2, -4.2); ctx.quadraticCurveTo(-4.4, -6 + tw, -4.6, -7 + tw); ctx.stroke();
    ctx.restore();
  }
  function bird(ctx, x, y, t, seed, s) {
    const f = Math.sin(t * 9 + seed);
    ctx.strokeStyle = 'rgba(40,35,30,0.85)'; ctx.lineWidth = 1.1 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 5 * s, y - f * 3 * s); ctx.quadraticCurveTo(x - 2 * s, y - 1.5 * s - f * 1.5 * s, x, y); ctx.quadraticCurveTo(x + 2 * s, y - 1.5 * s - f * 1.5 * s, x + 5 * s, y - f * 3 * s); ctx.stroke();
  }

  /* ---------------------- работники у зданий ---------------------- */
  // a — описание из спрайта здания { act, dir, tx, ty, robe, smith }, (x,y) — экран, P — проекция, base — сетка, sc — масштаб
  const roleByAct = { guard: 'guard', train: 'soldier', shoot: 'archer', hoe: 'farmer', chop: 'peasant', mine: 'miner', hammer: 'peasant', carry: 'peasant', drink: 'peasant', sell: 'merchant', idle: 'peasant' };
  const lookCache = new Map();
  function actorLook(a, key, civ, btype) {
    const k = key + '|' + civ;
    if (lookCache.has(k)) return lookCache.get(k);
    let role = roleByAct[a.act] || 'peasant';
    if (a.smith) role = 'smith';
    if (a.robe) role = btype === 'academy' || btype === 'lyceum' ? 'scholar' : 'monk';
    if (a.act === 'idle' && !a.robe && (btype === 'tradingpost' || btype === 'shop')) role = 'woman';
    if (a.act === 'drink' && hashN(key.length * 31 + key.charCodeAt(0)) < 0.3) role = 'woman';
    const seed = Math.floor(hashN(key.split('').reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, 7)) * 1e6);
    const o = look(role, seed, civ);
    if (a.robe) o.tunic = a.robe;
    if (a.act === 'chop') { o.carry = null; o.hat = null; }
    if (a.act === 'hammer' || a.act === 'mine' || a.act === 'hoe' || a.act === 'sell' || a.act === 'drink' || a.act === 'sawyer') o.carry = null;
    if (a.act === 'train') { o.shield = civ; o.hat = 'helmet'; o.hatCol = '#a7adb3'; o.mail = false; o.tunic = shade(civ, -0.1); }
    if (a.act === 'carry') o.carry = hashN(seed) < 0.5 ? 'crate' : 'sack';
    if (a.lumberjack) {
      o.tunic = a.lumberjack === 'yellow' ? '#e3a930' : '#c83e2b';
      o.overalls = '#355c96';
      o.pants = '#2c4b7a';
      o.belt = '#243d63';
      o.beard = true;
      o.hair = a.lumberjack === 'yellow' ? '#5a3418' : '#7d3d18';
      o.hat = 'workcap';
      o.hatCol = a.lumberjack === 'yellow' ? '#3d6b8e' : '#3f6f75';
      o.carry = null;
      o.s = 1.08;
    }
    if (a.tavernHero) {
      o.carry = null;
      o.hat = null;
      o.robe = false;
      o.mail = false;
      o.overalls = null;
      if (a.tavernHero === 'warrior') {
        o.tunic = '#737f8c';
        o.mail = true;
        o.pants = '#593822';
        o.belt = '#4a2e1a';
        o.hair = '#b84a1e';
        o.beard = true;
        o.skin = '#f0c49d';
        o.s = 1.12;
      } else if (a.tavernHero === 'wizard') {
        o.robe = true;
        o.tunic = '#6c3496';
        o.belt = '#d4a017';
        o.hair = '#ebe6dc';
        o.beard = true;
        o.hat = 'wizard';
        o.hatCol = '#6c3496';
        o.skin = '#f2cca8';
        o.s = 1.06;
      } else if (a.tavernHero === 'adventurer') {
        o.tunic = '#3e7b44';
        o.pants = '#593c22';
        o.belt = '#3e2614';
        o.hair = '#6b3d1e';
        o.beard = false;
        o.carry = 'pack';
        o.skin = '#f1c9a5';
        o.s = 1.02;
      } else if (a.tavernHero === 'townsman') {
        o.tunic = '#8a8444';
        o.pants = '#5a3f24';
        o.belt = '#4a3220';
        o.hair = '#e2b84a';
        o.beard = false;
        o.skin = '#f4cfa9';
        o.s = 1.02;
      }
    }
    if (a.barracksUnit) {
      o.carry = null;
      o.hat = null;
      o.robe = false;
      o.mail = false;
      o.overalls = null;
      o.shield = null;
      if (a.barracksUnit === 'sergeant') {
        o.tunic = '#8c96a2';
        o.mail = true;
        o.pants = '#4a4e54';
        o.belt = '#7a2620';
        o.hair = '#b2481e';
        o.beard = true;
        o.skin = '#f0c49d';
        o.s = 1.12;
      } else if (a.barracksUnit === 'recruit') {
        o.tunic = '#5a6e82';
        o.pants = '#44484d';
        o.belt = '#4a3220';
        o.hat = 'helmet';
        o.hatCol = '#9aa4b0';
        o.carry = 'log';
        o.beard = false;
        o.s = 1.0;
      } else if (a.barracksUnit === 'spearguard') {
        o.tunic = '#68798a';
        o.mail = true;
        o.pants = '#44484d';
        o.belt = '#4a3220';
        o.hat = 'helmet';
        o.hatCol = '#a3adb8';
        o.beard = false;
        o.s = 1.02;
      } else if (a.barracksUnit === 'patrol') {
        o.tunic = '#6c7a86';
        o.pants = '#4a3c2c';
        o.belt = '#4a3220';
        o.hat = 'helmet';
        o.hatCol = '#9aa4b0';
        o.carry = 'pack';
        o.beard = false;
        o.s = 1.02;
      }
    }
    lookCache.set(k, o);
    return o;
  }

  function actor(ctx, a, sx, sy, sc, t, seed, o, fx, env) {
    const ph0 = seed * 1.7;
    const p = { fx: fx, scale: sc, breath: t * 2 + ph0, blink: ((t + ph0) % 4.2) < 0.13 };
    switch (a.act) {
      case 'guard': {
        // стоит, иногда поворачивает голову, переступает
        const turn = Math.floor((t + ph0) / 5) % 2 ? -1 : 1;
        p.fx = fx * turn; p.tool = 'spear'; p.armF = 0.55;
        person(ctx, sx, sy, o, p);
        break;
      }
      case 'train': {
        const c = (t * 1.6 + ph0) % 2;
        const sw = c < 0.5 ? c / 0.5 : c < 0.8 ? 1 - (c - 0.5) / 0.3 : 0;
        p.tool = 'sword'; p.armF = 2.6 - sw * 2.2; p.lean = sw * 0.15; p.armB = 0.6; p.noShield = false;
        p.ph = c > 1.2 ? (t * 8 + ph0) : null;
        person(ctx, sx, sy, o, p);
        if (sw > 0.85 && env) env.spark(sx + fx * 7 * sc, sy - 9 * sc, '#ffffff', 2);
        break;
      }
      case 'shoot': {
        const c = (t * 0.5 + ph0 * 0.3) % 1;
        const pull = c < 0.55 ? c / 0.55 : 0;
        o._pull = pull;
        p.tool = 'bow'; p.armF = Math.PI / 2 - 0.05; p.armB = Math.PI / 2 - 0.5 + pull * 0.2;
        person(ctx, sx, sy, o, p);
        o._pull = 0;
        if (c >= 0.55 && c < 0.85 && env && a.tx != null) {
          // летящая стрела
          const k = (c - 0.55) / 0.3;
          const from = [sx + fx * 6 * sc, sy - 10 * sc];
          const to = env.P(a.tx, a.ty, 10);
          const at = (q) => [from[0] + (to[0] - from[0]) * q, from[1] + (to[1] - from[1]) * q - Math.sin(q * Math.PI) * 10 * sc];
          const pa = at(k), pb = at(Math.min(1, k + 0.03));
          const xk = pa[0], yk = pa[1];
          const ang = Math.atan2(pb[1] - pa[1], pb[0] - pa[0]);
          ctx.save(); ctx.translate(xk, yk); ctx.rotate(ang); ctx.strokeStyle = '#5d4027'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-6 * sc, 0); ctx.lineTo(0, 0); ctx.stroke();
          ctx.fillStyle = '#ccc'; ctx.beginPath(); ctx.moveTo(0, -1); ctx.lineTo(2, 0); ctx.lineTo(0, 1); ctx.fill(); ctx.fillStyle = '#e8e2d0'; ctx.fillRect(-6 * sc, -1, 1.6, 2); ctx.restore();
        }
        break;
      }
      case 'hoe': case 'chop': case 'mine': case 'hammer': {
        const sp = { hoe: 1.1, chop: 1.3, mine: 1.2, hammer: 2.2 }[a.act];
        const c = (t * sp + ph0) % 1;
        const up = c < 0.6 ? c / 0.6 : 1 - (c - 0.6) / 0.4;
        const tool = { hoe: 'hoe', chop: 'axe', mine: 'pick', hammer: 'hammer' }[a.act];
        const hi = a.act === 'hoe' ? 1.9 : a.act === 'hammer' ? 2.4 : 3.0;
        p.tool = tool; p.armF = 0.5 + up * hi; p.armB = 0.45 + up * hi * 0.8; p.lean = (1 - up) * (a.act === 'hammer' ? 0.18 : 0.3);
        if (a.act === 'hoe') p.toolA = 0.2;
        person(ctx, sx, sy, o, p);
        if (env && c > 0.95) {
          const hx = sx + fx * 8 * sc, hy = sy - 1 * sc;
          if (a.smith || a.act === 'hammer') env.spark(hx, hy - 3 * sc, a.smith ? '#ffb040' : '#d8c8a0', a.smith ? 5 : 2);
          else if (a.act === 'chop') env.spark(hx, hy, '#d9b07a', 3);
          else if (a.act === 'mine') env.spark(hx, hy, '#b5ae9f', 3);
          else env.spark(hx, hy, '#6e5030', 2);
        }
        break;
      }
      case 'carry': {
        // ходит туда-обратно с грузом
        const c = (t * 0.22 + ph0) % 2;
        const k = c < 1 ? c : 2 - c;
        const dirX = c < 1 ? 1 : -1;
        const dx = (k - 0.5) * 0.5 * sc;
        const s = env.P(dx, 0, 0);
        p.fx = dirX; p.back = dirX < 0; p.ph = t * 7 + ph0;
        person(ctx, sx + s[0], sy + s[1], o, p);
        break;
      }
      case 'drink': {
        const c = (t * 0.35 + ph0) % 1;
        const lift = c < 0.25 ? Math.sin(c / 0.25 * Math.PI) : 0;
        p.tool = 'mug'; p.armF = 0.4 + lift * 2.2; p.armB = 0.15; p.mouth = c > 0.5 && c < 0.75;
        person(ctx, sx, sy, o, p);
        break;
      }
      case 'sell': {
        const c = (t * 0.7 + ph0) % 1;
        p.armF = 0.6 + Math.max(0, Math.sin(c * Math.PI * 2)) * 1.4; p.armB = 0.3 + Math.max(0, -Math.sin(c * Math.PI * 2)) * 1.2; p.mouth = c < 0.5;
        person(ctx, sx, sy, o, p);
        break;
      }
      case 'sawyer': {
        const c = (t * 0.85 + ph0) % 1;
        const push = Math.sin(c * Math.PI * 2);
        p.armF = 0.85 + push * 0.45;
        p.armB = 0.72 - push * 0.22;
        p.lean = 0.08 + Math.max(0, push) * 0.12;
        person(ctx, sx, sy, o, p);
        break;
      }
      case 'heroTalk': {
        const c = (t * 0.42 + ph0) % 1;
        const speaking = c < 0.45;
        p.mouth = speaking && Math.sin(t * 15 + ph0) > 0;
        if (a.tavernHero === 'warrior') {
          p.tool = 'greatsword';
          p.armF = 1.82 + Math.sin(t * 2.1 + ph0) * 0.06;
          p.toolA = -4.02;
          p.armB = 0.22 + (speaking ? Math.max(0, Math.sin(t * 5.2 + ph0)) * 0.85 : 0);
          p.lean = Math.sin(t * 1.4 + ph0) * 0.04;
        } else if (a.tavernHero === 'wizard') {
          p.tool = 'staff';
          p.armF = 1.15 + Math.sin(t * 1.8 + ph0) * 0.12;
          p.armB = 0.35 + (speaking ? Math.max(0, Math.sin(t * 5.8 + ph0)) * 0.95 : 0.1);
          p.lean = Math.sin(t * 1.3 + ph0) * 0.03;
          if (env && env.spark && Math.sin(t * 3.1 + ph0) > 0.96) {
            env.spark(sx + fx * 6 * sc, sy - 21 * sc, '#f08cff', 1);
          }
        }
        person(ctx, sx, sy, o, p);
        break;
      }
      case 'chat': {
        const c = (t * 0.55 + ph0) % 1;
        const speaking = c < 0.5;
        p.armF = 0.35 + (speaking ? Math.max(0, Math.sin(t * 6.2 + ph0)) * 1.1 : 0.1);
        p.armB = 0.25 + (speaking ? Math.max(0, -Math.sin(t * 6.2 + ph0)) * 0.85 : 0.05);
        p.lean = speaking ? 0.06 : -0.02;
        p.mouth = speaking && Math.sin(t * 14 + ph0) > 0;
        person(ctx, sx, sy, o, p);
        break;
      }
      case 'barrackDrill': {
        // Сержант с мечом проводит боевую разминку и командует строем
        const c = (t * 0.65 + ph0) % 2;
        const slash = c < 0.45 ? Math.sin((c / 0.45) * Math.PI) : 0;
        p.tool = 'sword';
        p.armF = 1.35 + slash * 1.15;
        p.armB = 0.45 + Math.sin(t * 3.0 + ph0) * 0.25;
        p.lean = slash * 0.12;
        p.mouth = c > 0.9 && c < 1.5 && Math.sin(t * 14) > 0;
        person(ctx, sx, sy, o, p);
        if (slash > 0.92 && env && env.spark) {
          env.spark(sx + fx * 8 * sc, sy - 10 * sc, '#ffffff', 1);
        }
        break;
      }
      case 'barrackMarch': {
        // Солдат с рюкзаком и копьём марширует взад-вперёд вдоль казармы
        const c = (t * 0.26 + ph0) % 2;
        const k = c < 1 ? c : 2 - c;
        const dirY = c < 1 ? 1 : -1;
        const dy = (k - 0.5) * 0.45 * sc;
        const s = env && env.P ? env.P(0, dy, 0) : [0, 0];
        p.fx = dirY > 0 ? -1 : 1;
        p.back = dirY < 0;
        p.ph = t * 6.8 + ph0;
        p.tool = 'spear';
        p.armF = 0.65;
        person(ctx, sx + s[0], sy + s[1], o, p);
        break;
      }
      default: { // idle — болтает, жестикулирует
        const c = (t * 0.4 + ph0) % 1;
        p.armF = 0.15 + (c < 0.3 ? Math.sin(c / 0.3 * Math.PI) * 1.3 : 0); p.mouth = c < 0.3 && Math.sin(t * 14) > 0;
        if (o.role === 'scholar') { p.tool = 'scroll'; p.armF = 1.1; }
        person(ctx, sx, sy, o, p);
      }
    }
  }

  window.People = {
    look: look, person: person, horse: horse, cart: cart, chicken: chicken, dog: dog, bird: bird,
    actor: actor, actorLook: actorLook, hash: hashN, TUNIC: TUNIC
  };
})();
