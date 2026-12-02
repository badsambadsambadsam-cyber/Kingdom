/*
 * Королевства — изображения воинов: пехота, лучники, кавалерия, осадные машины всех тиров и уникальные отряды.
 * Фигура рисуется слоями со светотенью (координаты: ступни в 0,0, рост ≈ 100, взгляд вправо).
 * Даёт карточки для списков (Art.unitIcon) и «живую» сцену в окне обучения (canvas.wport).
 */
(function () {
  'use strict';
  const A = window.Art;
  const shade = A.shade, mix = A.mix;
  const TAU = Math.PI * 2;
  const I = A.icons;

  function lin(ctx, x0, y0, x1, y1, st) { const g = ctx.createLinearGradient(x0, y0, x1, y1); st.forEach((s) => g.addColorStop(s[0], s[1])); return g; }
  function rad(ctx, x, y, r0, r1, st) { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); st.forEach((s) => g.addColorStop(s[0], s[1])); return g; }
  function ell(ctx, x, y, rx, ry, col, rot) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU); ctx.fill(); }
  function poly(ctx, pts, col) { ctx.fillStyle = col; ctx.beginPath(); pts.forEach((p, i) => { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath(); ctx.fill(); }
  const STEEL = '#a9b1ba', IRON = '#7d858e', BRONZE = '#b8893c', GOLD = '#d9a92e', LEATHER = '#8a5a30', WOOD = '#7a4a22';
  const metal = (ctx, x0, y0, x1, y1, b) => lin(ctx, x0, y0, x1, y1, [[0, shade(b, 0.5)], [0.35, shade(b, 0.1)], [0.65, shade(b, -0.25)], [1, shade(b, -0.45)]]);

  // конечность: сужающийся «капсульный» сегмент со светотенью
  function limb(ctx, x0, y0, x1, y1, w0, w1, col) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    ctx.fillStyle = lin(ctx, x0 + nx * w0, y0 + ny * w0, x0 - nx * w0, y0 - ny * w0, [[0, shade(col, 0.18)], [0.55, col], [1, shade(col, -0.32)]]);
    ctx.beginPath();
    ctx.moveTo(x0 + nx * w0, y0 + ny * w0); ctx.lineTo(x1 + nx * w1, y1 + ny * w1);
    ctx.arc(x1, y1, w1, Math.atan2(ny, nx), Math.atan2(ny, nx) + Math.PI);
    ctx.lineTo(x0 - nx * w0, y0 - ny * w0);
    ctx.arc(x0, y0, w0, Math.atan2(-ny, -nx), Math.atan2(-ny, -nx) + Math.PI);
    ctx.closePath(); ctx.fill();
  }

  // нога/рука одним контуром (без «шариков» в суставах): a — начало, b — сгиб, c — конец
  function joint(ctx, a, b, c, w0, w1, w2, col) {
    const side = (p, q, w) => { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1; return [-dy / L * w, dx / L * w]; };
    const n0 = side(a, b, w0), n1a = side(a, b, w1), n1b = side(b, c, w1), n2 = side(b, c, w2);
    const n1 = [(n1a[0] + n1b[0]) / 2, (n1a[1] + n1b[1]) / 2];
    const g = lin(ctx, a[0] + n0[0], a[1] + n0[1], a[0] - n0[0], a[1] - n0[1], [[0, shade(col, 0.18)], [0.55, col], [1, shade(col, -0.32)]]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(a[0] + n0[0], a[1] + n0[1]);
    ctx.quadraticCurveTo(b[0] + n1[0] * 1.05, b[1] + n1[1] * 1.05, c[0] + n2[0], c[1] + n2[1]);
    ctx.arc(c[0], c[1], w2, Math.atan2(n2[1], n2[0]), Math.atan2(n2[1], n2[0]) + Math.PI);
    ctx.quadraticCurveTo(b[0] - n1[0] * 1.05, b[1] - n1[1] * 1.05, a[0] - n0[0], a[1] - n0[1]);
    ctx.arc(a[0], a[1], w0, Math.atan2(-n0[1], -n0[0]), Math.atan2(-n0[1], -n0[0]) + Math.PI);
    ctx.closePath(); ctx.fill();
  }

  /* ============================== описания отрядов ============================== */
  function cfgOf(u, civColor) {
    const cc = civColor || '#b8322a';
    const base = { skin: '#e8b88f', tunic: '#7a5a3a', pants: '#4a3a2a', boots: '#3a2416', armor: 'none', armorCol: STEEL, helm: 'none', weapon: 'sword', shield: null, shieldCol: cc, cape: null, surcoat: null, plume: null, beard: true, hair: '#4a2f1d', belt: '#3a2416', emblem: 'star' };
    const T = u.tier;
    const o = Object.assign({}, base);
    const id = u.id.replace(/^elite/, '');
    const elite = /^elite|^royal/.test(u.id) || T === 5;
    switch (u.type) {
      case 'infantry':
        if (T === 1) Object.assign(o, { tunic: '#8a6a44', helm: 'band', weapon: 'club', shield: 'wood' });
        if (T === 2) Object.assign(o, { tunic: cc, armor: 'leather', helm: 'cap', weapon: 'sword', shield: 'round' });
        if (T === 3) Object.assign(o, { tunic: cc, armor: 'mail', helm: 'kettle', weapon: 'spear', shield: 'kite' });
        if (T === 4) Object.assign(o, { surcoat: cc, armor: 'mail', helm: 'nasal', weapon: 'longsword', shield: null });
        if (T === 5) Object.assign(o, { surcoat: cc, armor: 'plate', helm: 'greathelm', weapon: 'sword', shield: 'heater', plume: '#f3efe4', cape: shade(cc, -0.2), emblem: 'crown' });
        if (id === 'legionary') Object.assign(o, { tunic: '#a01f1f', armor: 'segmentata', helm: 'galea', plume: '#c0392b', weapon: 'gladius', shield: 'scutum', shieldCol: '#a01f1f', surcoat: null, cape: elite ? '#8a1f1f' : null, emblem: 'eagle' });
        if (id === 'throwingaxeman') Object.assign(o, { surcoat: '#2a4a9a', armor: 'mail', helm: 'nasal', weapon: 'throwaxe', shield: 'round', shieldCol: '#2a4a9a', emblem: 'lily', cape: elite ? '#1f3a7a' : null });
        if (id === 'samurai') Object.assign(o, { tunic: '#2a2a3a', armor: 'oyoroi', armorCol: '#8a1f2f', helm: 'kabuto', weapon: 'katana', shield: null, beard: false });
        if (id === 'berserker') Object.assign(o, { tunic: null, armor: 'fur', helm: 'none', weapon: 'twoaxes', shield: null, hair: '#c99a4a', paint: true, skin: '#eac09a' });
        break;
      case 'archer':
        if (T === 1) Object.assign(o, { tunic: '#9a7a4a', helm: 'none', weapon: 'sling' });
        if (T === 2) Object.assign(o, { tunic: '#5a7a3a', armor: 'leather', helm: 'hood', weapon: 'bow', quiver: true });
        if (T === 3) Object.assign(o, { tunic: cc, armor: 'leather', helm: 'cap', weapon: 'compbow', quiver: true });
        if (T === 4) Object.assign(o, { surcoat: cc, armor: 'mail', helm: 'kettle', weapon: 'crossbow', quiver: true });
        if (T === 5) Object.assign(o, { surcoat: cc, armor: 'plate', helm: 'sallet', weapon: 'crossbow', quiver: true, cape: shade(cc, -0.2), plume: '#f3efe4' });
        if (id === 'longbowman') Object.assign(o, { tunic: '#3a5a2a', surcoat: null, armor: 'brigandine', armorCol: '#6a2a2a', helm: 'hood', weapon: 'longbow', quiver: true, cape: elite ? '#2a4a1a' : null });
        if (id === 'chukonu') Object.assign(o, { tunic: '#2a3a5a', armor: 'lamellar', armorCol: '#2a2a3a', helm: 'conical', weapon: 'chukonu', quiver: true, beard: false });
        if (id === 'hwarang') Object.assign(o, { tunic: '#e8e2d6', armor: 'robe', armorCol: '#3a6aa0', helm: 'hwarang', weapon: 'compbow', quiver: true, beard: false });
        if (id === 'janissary') Object.assign(o, { tunic: '#2a5a9a', armor: 'kaftan', armorCol: '#2a5a9a', helm: 'janissary', weapon: 'musket', quiver: false, surcoat: null });
        break;
      case 'cavalry':
        if (T === 1) Object.assign(o, { tunic: '#8a6a44', helm: 'none', weapon: 'spear', horse: '#7a4a26', barding: null });
        if (T === 2) Object.assign(o, { tunic: cc, armor: 'leather', helm: 'cap', weapon: 'saber', horse: '#5a3a22', barding: 'saddle' });
        if (T === 3) Object.assign(o, { tunic: cc, armor: 'mail', helm: 'nasal', weapon: 'lance', shield: 'kite', horse: '#3a2a1e', barding: 'cloth' });
        if (T === 4) Object.assign(o, { surcoat: cc, armor: 'plate', helm: 'greathelm', weapon: 'lance', shield: 'heater', horse: '#e8e2d6', barding: 'cloth', plume: null });
        if (T === 5) Object.assign(o, { surcoat: cc, armor: 'plate', helm: 'greathelm', weapon: 'lance', shield: 'heater', horse: '#2a2420', barding: 'plate', plume: '#f3efe4', cape: shade(cc, -0.2), emblem: 'crown' });
        if (id === 'teutonicknight') Object.assign(o, { surcoat: '#f3efe4', armor: 'mail', helm: 'greathelm', weapon: 'sword', shield: 'heater', shieldCol: '#f3efe4', emblem: 'cross', horse: '#e8e2d6', barding: 'cloth', bardCol: '#f3efe4', cape: '#f3efe4' });
        if (id === 'conquistador') Object.assign(o, { surcoat: null, armor: 'cuirass', helm: 'morion', weapon: 'sword', shield: null, horse: '#7a4a26', barding: 'saddle', cape: '#b8322a', plume: '#f1c40f' });
        if (id === 'mamluk') Object.assign(o, { tunic: '#2e6a3a', armor: 'mail', helm: 'turbanhelm', weapon: 'saber', shield: 'round', shieldCol: '#d4a017', horse: '#c8b8a0', barding: 'cloth', bardCol: '#2e6a3a' });
        if (id === 'cataphract') Object.assign(o, { tunic: '#6a2f8a', armor: 'scale', armorCol: '#c8a24a', helm: 'spangen', weapon: 'lance', shield: null, horse: '#5a3a22', barding: 'scale', plume: '#6a2f8a' });
        if (!o.bardCol) o.bardCol = cc;
        break;
    }
    if (elite && u.type !== 'siege') { o.elite = true; if (!o.cape && u.type !== 'archer') o.cape = shade(cc, -0.15); o.trim = GOLD; }
    o.type = u.type; o.tier = T; o.id = u.id; o.civColor = cc;
    return o;
  }

  /* ============================== снаряжение ============================== */
  function drawShield(ctx, o, x, y, s) {
    const col = o.shieldCol || o.civColor;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    switch (o.shield) {
      case 'wood': {
        ell(ctx, 0, 0, 13, 15, '#3a2416');
        ctx.fillStyle = lin(ctx, -12, -14, 12, 14, [[0, '#b0804a'], [1, '#6a4420']]); ctx.beginPath(); ctx.ellipse(0, 0, 12, 14, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(40,20,5,0.5)'; ctx.lineWidth = 0.8; for (let i = -8; i <= 8; i += 4) { ctx.beginPath(); ctx.moveTo(i, -13); ctx.lineTo(i, 13); ctx.stroke(); }
        ell(ctx, 0, 0, 3, 3.4, IRON);
        break;
      }
      case 'round': {
        ell(ctx, 0, 0, 15, 17, '#2a1d14');
        ctx.fillStyle = rad(ctx, -4, -5, 2, 18, [[0, shade(col, 0.35)], [1, shade(col, -0.35)]]); ctx.beginPath(); ctx.ellipse(0, 0, 13.5, 15.5, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = metal(ctx, -14, -15, 14, 15, STEEL); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.ellipse(0, 0, 13.5, 15.5, 0, 0, TAU); ctx.stroke();
        ctx.fillStyle = metal(ctx, -4, -4, 4, 4, STEEL); ctx.beginPath(); ctx.ellipse(0, 0, 4, 4.6, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,240,200,0.6)'; ctx.lineWidth = 1.2; for (let a = 0; a < 6; a++) { const q = a / 6 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(q) * 5, Math.sin(q) * 5.6); ctx.lineTo(Math.cos(q) * 12, Math.sin(q) * 14); ctx.stroke(); }
        break;
      }
      case 'kite': case 'heater': case 'teutonic': {
        const kite = o.shield === 'kite';
        const path = () => { ctx.beginPath(); ctx.moveTo(-12, -16); ctx.quadraticCurveTo(0, -20, 12, -16); if (kite) { ctx.quadraticCurveTo(13, 6, 0, 26); ctx.quadraticCurveTo(-13, 6, -12, -16); } else { ctx.lineTo(12, 0); ctx.quadraticCurveTo(10, 14, 0, 20); ctx.quadraticCurveTo(-10, 14, -12, 0); } ctx.closePath(); };
        ctx.fillStyle = '#2a1d14'; ctx.save(); ctx.scale(1.08, 1.06); path(); ctx.fill(); ctx.restore();
        ctx.fillStyle = lin(ctx, -12, -18, 12, 22, [[0, shade(col, 0.35)], [0.6, col], [1, shade(col, -0.4)]]); path(); ctx.fill();
        ctx.strokeStyle = o.trim || metal(ctx, -12, -18, 12, 22, STEEL); ctx.lineWidth = 1.8; path(); ctx.stroke();
        const ec = col === '#f3efe4' ? '#1a1a1a' : '#f3d27a';
        if (o.emblem === 'cross') { ctx.fillStyle = ec; ctx.fillRect(-2.5, -14, 5, 28); ctx.fillRect(-10, -5, 20, 5); }
        else if (o.emblem === 'crown') A.sym(ctx, 'crown', 0, -1, 15, ec);
        else if (o.emblem === 'lily') A.emblem ? A.emblem(ctx, 'crown', 0, 0, 12, ec) : null;
        else { ctx.fillStyle = ec; ctx.fillRect(-1.5, -15, 3, 30); ctx.globalAlpha = 0.5; ctx.fillRect(-11, -6, 22, 3); ctx.globalAlpha = 1; }
        ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.moveTo(-10, -15); ctx.lineTo(-3, -16); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill();
        break;
      }
      case 'scutum': {
        ctx.fillStyle = '#2a1d14'; ctx.beginPath(); ctx.moveTo(-13, -25); ctx.quadraticCurveTo(0, -29, 13, -25); ctx.lineTo(13, 25); ctx.quadraticCurveTo(0, 29, -13, 25); ctx.closePath(); ctx.fill();
        ctx.fillStyle = lin(ctx, -12, 0, 12, 0, [[0, shade(col, -0.35)], [0.35, shade(col, 0.15)], [1, shade(col, -0.45)]]);
        ctx.beginPath(); ctx.moveTo(-11.5, -23.5); ctx.quadraticCurveTo(0, -27, 11.5, -23.5); ctx.lineTo(11.5, 23.5); ctx.quadraticCurveTo(0, 27, -11.5, 23.5); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.stroke();
        ell(ctx, 0, 0, 5, 6, metal(ctx, -5, -6, 5, 6, GOLD));
        ctx.strokeStyle = GOLD; ctx.lineWidth = 1.4;
        [[-1], [1]].forEach((d) => { ctx.beginPath(); ctx.moveTo(d[0] * 3, -6); ctx.quadraticCurveTo(d[0] * 10, -14, d[0] * 8, -20); ctx.moveTo(d[0] * 3, 6); ctx.quadraticCurveTo(d[0] * 10, 14, d[0] * 8, 20); ctx.stroke(); });
        ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(-10, -9); ctx.lineTo(-4, -5); ctx.lineTo(0, -10); ctx.lineTo(4, -5); ctx.lineTo(10, -9); ctx.lineTo(6, -2); ctx.fill();
        break;
      }
    }
    ctx.restore();
  }
  // оружие в руке: (x,y) — кисть, a — угол оружия (0 — вверх), s — масштаб
  function weapon(ctx, kind, x, y, a, o, t) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.lineCap = 'round';
    const blade = (len, w, col) => { ctx.fillStyle = lin(ctx, -w, 0, w, 0, [[0, shade(col, 0.5)], [0.5, col], [1, shade(col, -0.35)]]); ctx.beginPath(); ctx.moveTo(-w, -4); ctx.lineTo(-w * 0.9, -len + w * 2); ctx.lineTo(0, -len); ctx.lineTo(w * 0.9, -len + w * 2); ctx.lineTo(w, -4); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(0, -len + 3); ctx.stroke(); };
    const grip = (len, col) => { ctx.strokeStyle = col || '#3a2416'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(0, len); ctx.lineTo(0, -2); ctx.stroke(); };
    const guard = (w, col) => { ctx.fillStyle = metal(ctx, -w, -4, w, -2, col || STEEL); ctx.fillRect(-w, -4.5, w * 2, 2.6); };
    const shaft = (y0, y1, col, w) => { ctx.strokeStyle = col || WOOD; ctx.lineWidth = w || 2.4; ctx.beginPath(); ctx.moveTo(0, y0); ctx.lineTo(0, y1); ctx.stroke(); ctx.strokeStyle = 'rgba(255,230,190,0.35)'; ctx.lineWidth = (w || 2.4) * 0.35; ctx.beginPath(); ctx.moveTo(-0.6, y0); ctx.lineTo(-0.6, y1); ctx.stroke(); };
    switch (kind) {
      case 'club': ctx.fillStyle = lin(ctx, -4, 0, 4, 0, [[0, '#a0703e'], [1, '#5a3a1c']]); ctx.beginPath(); ctx.moveTo(-1.6, 6); ctx.lineTo(-4.4, -24); ctx.quadraticCurveTo(0, -30, 4.4, -24); ctx.lineTo(1.6, 6); ctx.fill(); [[-3, -20], [2, -16], [-1, -25]].forEach((q) => ell(ctx, q[0], q[1], 1.2, 1.2, '#4a3220')); break;
      case 'sword': grip(6); guard(5); blade(30, 2.2, STEEL); ell(ctx, 0, 7, 1.8, 1.8, GOLD); break;
      case 'gladius': grip(5); guard(4, GOLD); blade(22, 2.6, STEEL); ell(ctx, 0, 6, 2.2, 2.2, GOLD); break;
      case 'longsword': grip(11); guard(7); blade(44, 2.4, STEEL); ell(ctx, 0, 12, 2, 2, GOLD); break;
      case 'katana': ctx.strokeStyle = '#1a1a2a'; ctx.lineWidth = 2.8; ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -2); ctx.stroke(); ell(ctx, 0, -3, 3.6, 1.6, GOLD); ctx.strokeStyle = metal(ctx, -2, 0, 2, 0, STEEL); ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(0, -4); ctx.quadraticCurveTo(2.5, -24, 5, -42); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-0.8, -5); ctx.quadraticCurveTo(1.6, -24, 4.2, -41); ctx.stroke(); break;
      case 'saber': grip(6); guard(4, GOLD); ctx.fillStyle = metal(ctx, -2, 0, 4, 0, STEEL); ctx.beginPath(); ctx.moveTo(-2, -4); ctx.quadraticCurveTo(0, -20, 8, -32); ctx.quadraticCurveTo(4, -18, 2, -4); ctx.closePath(); ctx.fill(); break;
      case 'spear': case 'lance': {
        const L = kind === 'lance' ? 78 : 62;
        shaft(18, -L + 8, kind === 'lance' ? shade(o.civColor, -0.1) : WOOD, kind === 'lance' ? 3.2 : 2.4);
        if (kind === 'lance') { ctx.fillStyle = metal(ctx, -5, 0, 5, 0, STEEL); ctx.beginPath(); ctx.moveTo(-4, 12); ctx.lineTo(4, 12); ctx.lineTo(2, 4); ctx.lineTo(-2, 4); ctx.fill(); ctx.fillStyle = o.civColor; ctx.beginPath(); ctx.moveTo(1.5, -L + 14); ctx.lineTo(16 + Math.sin(t * 6) * 1.5, -L + 18); ctx.lineTo(1.5, -L + 22); ctx.fill(); }
        ctx.fillStyle = metal(ctx, -3, 0, 3, 0, STEEL); ctx.beginPath(); ctx.moveTo(-3, -L + 9); ctx.lineTo(0, -L - 4); ctx.lineTo(3, -L + 9); ctx.lineTo(0, -L + 12); ctx.closePath(); ctx.fill();
        break;
      }
      case 'halberd': shaft(20, -56); ctx.fillStyle = metal(ctx, -8, -50, 10, -40, STEEL); ctx.beginPath(); ctx.moveTo(0, -50); ctx.lineTo(10, -54); ctx.quadraticCurveTo(13, -46, 10, -38); ctx.lineTo(0, -42); ctx.closePath(); ctx.fill(); break;
      case 'throwaxe': case 'axe': shaft(8, -22, WOOD, 2.4); ctx.fillStyle = metal(ctx, 0, -24, 10, -14, STEEL); ctx.beginPath(); ctx.moveTo(0, -22); ctx.quadraticCurveTo(8, -28, 11, -24); ctx.quadraticCurveTo(9, -16, 11, -10); ctx.quadraticCurveTo(6, -12, 0, -15); ctx.closePath(); ctx.fill(); break;
      case 'bow': case 'compbow': case 'longbow': {
        const h = kind === 'longbow' ? 46 : kind === 'compbow' ? 28 : 32;
        ctx.strokeStyle = kind === 'compbow' ? '#5a3a22' : '#7a4a22'; ctx.lineWidth = kind === 'longbow' ? 2.4 : 2.8;
        ctx.beginPath();
        if (kind === 'compbow') { ctx.moveTo(-6, -h); ctx.quadraticCurveTo(4, -h * 0.75, 4, -h * 0.4); ctx.quadraticCurveTo(6, 0, 4, h * 0.4); ctx.quadraticCurveTo(4, h * 0.75, -6, h); }
        else { ctx.moveTo(-3, -h); ctx.quadraticCurveTo(9, 0, -3, h); }
        ctx.stroke();
        ctx.fillStyle = '#d4a017'; ctx.fillRect(1, -3, 5, 6);
        break;
      }
      case 'crossbow': case 'chukonu': {
        ctx.fillStyle = lin(ctx, 0, -4, 0, 4, [[0, '#a0703e'], [1, '#5a3a1c']]); ctx.fillRect(-14, -2.6, 36, 5.2);
        ctx.strokeStyle = metal(ctx, 0, -14, 0, 14, IRON); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(16, -14); ctx.quadraticCurveTo(22, 0, 16, 14); ctx.stroke();
        ctx.strokeStyle = 'rgba(240,235,220,0.9)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(16, -14); ctx.lineTo(4, 0); ctx.lineTo(16, 14); ctx.stroke();
        if (kind === 'chukonu') { ctx.fillStyle = '#6a4420'; ctx.fillRect(-4, -12, 20, 9); ctx.strokeStyle = '#3a2416'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(-12, -14); ctx.stroke(); }
        ctx.fillStyle = '#c8c0b0'; ctx.fillRect(8, -1, 14, 2);
        break;
      }
      case 'musket': {
        ctx.fillStyle = lin(ctx, 0, -3, 0, 3, [[0, '#8a5a2e'], [1, '#4a2c12']]); ctx.beginPath(); ctx.moveTo(-14, -2); ctx.lineTo(4, -2); ctx.lineTo(4, 2); ctx.lineTo(-10, 5); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = metal(ctx, 0, -2, 0, 2, IRON); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(2, -1); ctx.lineTo(40, -1); ctx.stroke();
        ctx.fillStyle = GOLD; ctx.fillRect(10, -2.5, 2, 3); ctx.fillRect(26, -2.5, 2, 3);
        ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(0, 2); ctx.quadraticCurveTo(-2, 8, 2, 10); ctx.stroke();
        break;
      }
      case 'sling': ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-6 + Math.sin(t * 9) * 4, -14, -2 + Math.cos(t * 9) * 8, -22); ctx.stroke(); ell(ctx, -2 + Math.cos(t * 9) * 8, -22, 2.6, 2, '#8a8478'); break;
    }
    ctx.restore();
  }

  /* ============================== фигура воина ============================== */
  // pose: 'stand' | 'ride' (сидит на коне). k — дыхание (−1..1), t — время
  function soldier(ctx, o, x, y, s, t, pose) {
    const br = Math.sin(t * 1.7) * 0.6;
    const riding = pose === 'ride';
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const skin = o.skin, tun = o.tunic || o.skin;
    const armorBody = o.armor === 'fur' ? skin : (o.surcoat || o.tunic || '#7a5a3a');
    // плащ (сзади)
    if (o.cape) {
      const sw = Math.sin(t * 1.2) * 2;
      ctx.fillStyle = lin(ctx, -14, -76, -20, -10, [[0, shade(o.cape, 0.1)], [1, shade(o.cape, -0.45)]]);
      ctx.beginPath(); ctx.moveTo(-12, -77); ctx.quadraticCurveTo(-22 - sw, -40, -26 - sw * 1.5, riding ? -42 : -8); ctx.lineTo(-10, riding ? -46 : -6); ctx.quadraticCurveTo(-6, -40, 4, -76); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 0.8; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-10 - i * 3, -70); ctx.quadraticCurveTo(-16 - i * 3 - sw, -40, -14 - i * 4 - sw, riding ? -46 : -10); ctx.stroke(); }
    }
    // колчан за спиной
    if (o.quiver) {
      ctx.save(); ctx.translate(-10, -64); ctx.rotate(-0.35);
      ctx.fillStyle = lin(ctx, -4, 0, 4, 0, [[0, '#8a5a30'], [1, '#4a2c12']]); ctx.fillRect(-4.5, -14, 9, 30);
      ctx.fillStyle = '#d4a017'; ctx.fillRect(-4.5, -14, 9, 2.4);
      for (let i = 0; i < 5; i++) { ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-3 + i * 1.5, -14); ctx.lineTo(-3 + i * 1.5, -22); ctx.stroke(); ctx.fillStyle = i % 2 ? '#f3efe4' : '#c0392b'; ctx.beginPath(); ctx.moveTo(-3 + i * 1.5, -24); ctx.lineTo(-4 + i * 1.5, -20); ctx.lineTo(-2 + i * 1.5, -20); ctx.fill(); }
      ctx.restore();
    }
    const W = o.weapon;
    const bowPose = W === 'bow' || W === 'compbow' || W === 'longbow';
    const aimPose = W === 'crossbow' || W === 'chukonu' || W === 'musket';
    const twoHand = W === 'longsword' || W === 'katana' || W === 'halberd' || W === 'spear' && !o.shield || W === 'lance' && !o.shield;
    // ---- ноги ----
    const legCol = o.armor === 'plate' ? STEEL : o.pants;
    if (!riding) {
      joint(ctx, [-3, -48], [-7, -26], [-9, -4], 5.6, 4.4, 3.6, shade(legCol, -0.15));
      joint(ctx, [4, -48], [8, -26], [10, -4], 5.8, 4.6, 3.8, legCol);
      // сапоги
      [[-9, '#000'], [10, '#000']].forEach((f, i) => {
        const c = o.armor === 'plate' ? shade(STEEL, -0.2) : o.boots;
        ctx.fillStyle = lin(ctx, 0, -12, 0, 0, [[0, shade(c, 0.15)], [1, shade(c, -0.35)]]);
        ctx.beginPath(); ctx.moveTo(f[0] - 4.2, -12); ctx.lineTo(f[0] + 3.8, -12); ctx.lineTo(f[0] + 4, -3); ctx.lineTo(f[0] + 9, -2); ctx.quadraticCurveTo(f[0] + 10, 0, f[0] + 8, 0.5); ctx.lineTo(f[0] - 4.6, 0.5); ctx.closePath(); ctx.fill();
      });
      if (o.armor === 'plate' || o.armor === 'oyoroi') { ell(ctx, 8, -26, 4.2, 3.4, metal(ctx, 4, -29, 12, -23, o.armor === 'oyoroi' ? o.armorCol : STEEL)); ell(ctx, -7, -26, 3.8, 3.2, metal(ctx, -11, -29, -3, -23, o.armor === 'oyoroi' ? o.armorCol : STEEL)); }
    } else {
      joint(ctx, [4, -48], [14, -36], [12, -18], 6, 5, 4, legCol);
      ctx.fillStyle = o.armor === 'plate' ? STEEL : o.boots; ctx.beginPath(); ctx.moveTo(8, -20); ctx.lineTo(16, -20); ctx.lineTo(20, -14); ctx.lineTo(8, -14); ctx.closePath(); ctx.fill();
    }
    ctx.translate(0, br * 0.4);
    // ---- задняя рука ----
    const backArm = () => {
      const col = armColor(o);
      if (bowPose) { joint(ctx, [-8, -74], [10, -72], [26, -71], 4.4, 3.5, 3.1, col); ell(ctx, 27, -71, 3, 3, skin); }
      else if (aimPose) { joint(ctx, [-8, -74], [2, -62], [18, -64], 4.4, 3.5, 3.1, col); ell(ctx, 19, -64, 3, 3, skin); }
      else if (o.shield) { joint(ctx, [-8, -74], [-6, -58], [2, -50], 4.4, 3.5, 3.1, col); }
      else if (twoHand) { joint(ctx, [-8, -74], [0, -60], [10, -56], 4.4, 3.5, 3.1, col); ell(ctx, 11, -56, 3, 3, skin); }
      else if (W === 'twoaxes') { joint(ctx, [-8, -74], [-16, -62], [-20, -48], 4.4, 3.5, 3.1, col); ell(ctx, -20, -47, 3, 3, skin); weapon(ctx, 'axe', -20, -47, -0.4, o, t); }
      else { joint(ctx, [-8, -74], [-10, -58], [-9, -44], 4.4, 3.5, 3.1, col); ell(ctx, -9, -43, 3, 3, skin); }
    };
    backArm();
    // ---- туловище ----
    const torso = () => { ctx.beginPath(); ctx.moveTo(-12, -77); ctx.quadraticCurveTo(0, -80, 12, -77); ctx.lineTo(10, -56); ctx.lineTo(11, -44); ctx.lineTo(-10, -44); ctx.lineTo(-10, -56); ctx.closePath(); };
    ctx.fillStyle = lin(ctx, -12, 0, 12, 0, [[0, shade(armorBody, 0.12)], [0.6, armorBody], [1, shade(armorBody, -0.3)]]); torso(); ctx.fill();
    ctx.save(); torso(); ctx.clip();
    switch (o.armor) {
      case 'leather': ctx.fillStyle = lin(ctx, -12, 0, 12, 0, [[0, '#a8743e'], [1, '#5a3a1c']]); ctx.fillRect(-12, -76, 24, 26); ctx.strokeStyle = 'rgba(40,20,5,0.4)'; ctx.lineWidth = 0.7; for (let i = -70; i < -50; i += 5) { ctx.beginPath(); ctx.moveTo(-12, i); ctx.lineTo(12, i); ctx.stroke(); } break;
      case 'mail': ctx.fillStyle = '#8a9198'; ctx.fillRect(-12, -78, 24, 34); ctx.strokeStyle = 'rgba(30,35,40,0.45)'; ctx.lineWidth = 0.4; for (let yy = -78; yy < -44; yy += 1.8) for (let xx = -12 + (yy * 1.3) % 2.4; xx < 12; xx += 2.4) { ctx.beginPath(); ctx.arc(xx, yy, 0.9, 0, Math.PI); ctx.stroke(); } ctx.fillStyle = lin(ctx, -12, 0, 12, 0, [[0, 'rgba(255,255,255,0.18)'], [1, 'rgba(0,0,0,0.25)']]); ctx.fillRect(-12, -78, 24, 34); break;
      case 'plate': case 'cuirass': ctx.fillStyle = metal(ctx, -12, -78, 12, -44, o.armor === 'cuirass' ? '#b8bec6' : STEEL); ctx.fillRect(-12, -78, 24, o.armor === 'cuirass' ? 26 : 34); ctx.strokeStyle = 'rgba(30,35,40,0.45)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(1, -77); ctx.lineTo(2, -54); ctx.stroke(); [-54, -50, -46].forEach((yy) => { ctx.beginPath(); ctx.moveTo(-11, yy); ctx.quadraticCurveTo(0, yy + 2, 11, yy); ctx.stroke(); }); ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(-6, -74, 2.4, 16); break;
      case 'segmentata': ctx.fillStyle = metal(ctx, -12, -78, 12, -44, '#c0c6cc'); ctx.fillRect(-12, -78, 24, 30); ctx.strokeStyle = 'rgba(30,35,40,0.55)'; ctx.lineWidth = 0.8; for (let yy = -68; yy < -46; yy += 4) { ctx.beginPath(); ctx.moveTo(-12, yy); ctx.quadraticCurveTo(0, yy + 1.5, 12, yy); ctx.stroke(); } ctx.fillStyle = GOLD; [[-4, -72], [4, -72]].forEach((q) => ell(ctx, q[0], q[1], 1, 1, GOLD)); break;
      case 'scale': case 'lamellar': case 'oyoroi': case 'brigandine': {
        const c = o.armorCol || STEEL;
        ctx.fillStyle = c; ctx.fillRect(-12, -78, 24, 34);
        for (let yy = -78, r = 0; yy < -44; yy += 3, r++) for (let xx = -12 + (r % 2) * 1.5; xx < 12; xx += 3) {
          if (o.armor === 'scale') { ctx.fillStyle = shade(c, ((xx * 7 + yy) % 5) * 0.05 - 0.1); ctx.beginPath(); ctx.arc(xx, yy, 1.8, 0, Math.PI); ctx.fill(); }
          else if (o.armor === 'brigandine') { ell(ctx, xx, yy, 0.5, 0.5, GOLD); }
          else { ctx.strokeStyle = o.armor === 'oyoroi' ? 'rgba(240,200,90,0.7)' : 'rgba(0,0,0,0.35)'; ctx.lineWidth = 0.4; ctx.strokeRect(xx - 1.4, yy - 1.4, 2.8, 2.8); }
        }
        ctx.fillStyle = lin(ctx, -12, 0, 12, 0, [[0, 'rgba(255,255,255,0.18)'], [1, 'rgba(0,0,0,0.3)']]); ctx.fillRect(-12, -78, 24, 34);
        break;
      }
      case 'robe': case 'kaftan': ctx.fillStyle = lin(ctx, -12, 0, 12, 0, [[0, shade(o.armorCol, 0.2)], [1, shade(o.armorCol, -0.3)]]); ctx.fillRect(-12, -78, 24, 34); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-4, -78); ctx.lineTo(4, -56); ctx.lineTo(4, -44); ctx.stroke(); if (o.armor === 'kaftan') { [-70, -64, -58].forEach((yy) => ell(ctx, 2, yy, 1, 1, GOLD)); } break;
      case 'fur': ctx.fillStyle = lin(ctx, -12, 0, 12, 0, [[0, shade(skin, 0.1)], [1, shade(skin, -0.25)]]); ctx.fillRect(-12, -78, 24, 34); ctx.strokeStyle = 'rgba(120,70,40,0.35)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-6, -70); ctx.quadraticCurveTo(0, -66, 6, -70); ctx.moveTo(0, -64); ctx.lineTo(0, -50); ctx.stroke(); if (o.paint) { ctx.strokeStyle = 'rgba(40,80,170,0.7)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-8, -66); ctx.lineTo(-2, -58); ctx.lineTo(-8, -50); ctx.stroke(); } break;
    }
    if (o.surcoat && o.armor !== 'plate' || (o.surcoat && o.armor === 'plate' && o.type !== 'archer')) {
      const sc = o.surcoat;
      ctx.fillStyle = lin(ctx, -10, 0, 10, 0, [[0, shade(sc, 0.15)], [1, shade(sc, -0.3)]]);
      ctx.beginPath(); ctx.moveTo(-9, -72); ctx.lineTo(9, -72); ctx.lineTo(10, -44); ctx.lineTo(-10, -44); ctx.closePath(); ctx.fill();
      const ec = sc === '#f3efe4' ? '#1a1a1a' : '#f3d27a';
      if (o.emblem === 'cross') { ctx.fillStyle = ec; ctx.fillRect(-1.6, -68, 3.2, 18); ctx.fillRect(-6, -62, 12, 3.2); }
      else if (o.emblem === 'crown') A.sym(ctx, 'crown', 0, -60, 10, ec);
      else if (o.emblem === 'lily') A.sym(ctx, 'star', 0, -60, 9, ec);
      else { ctx.fillStyle = ec; ctx.globalAlpha = 0.85; A.sym(ctx, 'shield', 0, -60, 9, ec); ctx.globalAlpha = 1; }
    }
    ctx.restore();
    // пояс и юбка доспеха
    ctx.fillStyle = o.trim ? GOLD : o.belt; ctx.fillRect(-11, -50, 22, 3);
    if (o.armor === 'oyoroi' || o.armor === 'segmentata' || o.armor === 'lamellar' || o.armor === 'scale') {
      for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? shade(o.armorCol || '#8a1f1f', -0.1) : shade(o.armorCol || '#8a1f1f', 0.1); if (o.armor === 'segmentata') ctx.fillStyle = i % 2 ? '#6a4420' : '#8a5a30'; ctx.fillRect(-11 + i * 4.6, -47, 4.2, 9); }
    }
    // наплечники
    if (o.armor === 'plate' || o.armor === 'segmentata' || o.armor === 'cuirass') { ell(ctx, 10, -75, 6, 4.4, metal(ctx, 4, -80, 16, -70, o.armor === 'cuirass' ? '#b8bec6' : STEEL), -0.3); }
    if (o.armor === 'oyoroi') { ctx.fillStyle = shade(o.armorCol, -0.05); ctx.fillRect(8, -78, 8, 12); ctx.strokeStyle = 'rgba(240,200,90,0.7)'; ctx.lineWidth = 0.5; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(8, -75 + i * 3); ctx.lineTo(16, -75 + i * 3); ctx.stroke(); } }
    if (o.armor === 'fur' || o.type === 'cavalry' && o.id.indexOf('horse') >= 0) { for (let i = 0; i < 7; i++) ell(ctx, -11 + i * 3.6, -77 + Math.abs(i - 3) * 0.5, 2.8, 2.2, i % 2 ? '#8a7258' : '#a8916e'); }
    // ---- голова ----
    head(ctx, o, t);
    // ---- передняя рука и оружие ----
    const col = armColor(o);
    if (bowPose) {
      const pull = (Math.sin(t * 1.4) + 1) / 2;
      joint(ctx, [8, -74], [6 - pull * 4, -68], [12 - pull * 6, -73], 4.4, 3.5, 3.1, col); ell(ctx, 12 - pull * 6, -73, 3, 3, skin);
      weapon(ctx, W, 28, -71, 0, o, t);
      ctx.strokeStyle = 'rgba(240,235,220,0.9)'; ctx.lineWidth = 0.6; const h = W === 'longbow' ? 46 : W === 'compbow' ? 28 : 32; ctx.beginPath(); ctx.moveTo(W === 'compbow' ? 22 : 25, -71 - h); ctx.lineTo(12 - pull * 6, -73); ctx.lineTo(W === 'compbow' ? 22 : 25, -71 + h); ctx.stroke();
      ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(12 - pull * 6, -73); ctx.lineTo(40, -72); ctx.stroke();
      ctx.fillStyle = '#ccc'; ctx.beginPath(); ctx.moveTo(40, -74); ctx.lineTo(44, -72); ctx.lineTo(40, -70); ctx.fill();
    } else if (aimPose) {
      joint(ctx, [8, -74], [6, -62], [4, -64], 4.4, 3.5, 3.1, col);
      weapon(ctx, W, 6, -64, Math.PI / 2, o, t); ell(ctx, 4, -64, 3, 3, skin);
      if (W === 'musket' && Math.sin(t * 0.8) > 0.97) { ctx.fillStyle = 'rgba(255,200,80,0.9)'; ell(ctx, 50, -65, 4, 2.4, 'rgba(255,200,80,0.9)'); }
    } else if (twoHand) {
      const sw = Math.sin(t * 1.3) * 0.08;
      joint(ctx, [8, -74], [12, -62], [13, -55], 4.4, 3.5, 3.1, col);
      weapon(ctx, W, 12, -56, (W === 'spear' || W === 'halberd' ? 0.12 : 0.32) + sw, o, t); ell(ctx, 12, -56, 3, 3, skin); ell(ctx, 12, -51, 3, 3, skin);
    } else if (W === 'sling') {
      joint(ctx, [8, -74], [16, -84], [18, -96], 4.4, 3.5, 3.1, col); ell(ctx, 18, -97, 3, 3, skin); weapon(ctx, 'sling', 18, -97, 0, o, t);
    } else {
      const raise = W === 'saber' || W === 'throwaxe' || W === 'twoaxes';
      const sw = Math.sin(t * 1.5) * 0.1;
      if (raise) { joint(ctx, [8, -74], [16, -82], [20, -92], 4.4, 3.5, 3.1, col); weapon(ctx, W === 'twoaxes' ? 'axe' : W, 20, -92, 0.5 + sw, o, t); ell(ctx, 20, -92, 3, 3, skin); }
      else { joint(ctx, [8, -74], [14, -62], [20, -56], 4.4, 3.5, 3.1, col); weapon(ctx, W, 20, -56, 0.55 + sw, o, t); ell(ctx, 20, -56, 3, 3, skin); }
    }
    if (o.shield) drawShield(ctx, o, -1, -58, o.shield === 'scutum' ? 1 : 1.05);
    ctx.restore();
  }
  function armColor(o) {
    if (o.armor === 'plate' || o.armor === 'segmentata') return STEEL;
    if (o.armor === 'mail') return '#8a9198';
    if (o.armor === 'oyoroi' || o.armor === 'lamellar' || o.armor === 'scale') return shade(o.armorCol || '#8a1f1f', -0.1);
    if (o.armor === 'fur') return o.skin;
    if (o.armor === 'robe' || o.armor === 'kaftan') return o.armorCol;
    return o.tunic || o.skin;
  }
  function head(ctx, o, t) {
    const skin = o.skin;
    // шея
    ctx.fillStyle = shade(skin, -0.12); ctx.fillRect(-3, -83, 6, 6);
    // назатыльник кабуто — за головой
    if (o.helm === 'kabuto') { for (let i = 2; i >= 0; i--) { ctx.fillStyle = i % 2 ? shade(o.armorCol, 0.1) : shade(o.armorCol, -0.1); ctx.beginPath(); ctx.moveTo(-9 - i * 2, -92 + i * 3); ctx.quadraticCurveTo(-4, -94 + i * 3, 3, -92 + i * 3); ctx.lineTo(3, -87 + i * 3); ctx.quadraticCurveTo(-5, -88 + i * 3, -11 - i * 2.4, -86 + i * 3.4); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(240,200,90,0.7)'; ctx.lineWidth = 0.4; ctx.stroke(); } }
    // голова
    ctx.fillStyle = rad(ctx, 0, -92, 1, 10, [[0, shade(skin, 0.12)], [1, shade(skin, -0.15)]]);
    ctx.beginPath(); ctx.ellipse(1, -90, 7.6, 8.6, 0, 0, TAU); ctx.fill();
    // лицо (профиль 3/4 вправо)
    ctx.fillStyle = shade(skin, -0.05); ctx.beginPath(); ctx.moveTo(7, -92); ctx.lineTo(10, -88); ctx.lineTo(7.5, -87); ctx.fill();
    const full = o.helm === 'greathelm';
    if (!full) {
      ell(ctx, 4.6, -91.5, 1.1, 1.2, '#f2ece4'); ell(ctx, 5, -91.4, 0.7, 0.8, '#2a1a10');
      ctx.strokeStyle = shade(o.hair, -0.1); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(2.4, -94); ctx.lineTo(6.6, -94.4); ctx.stroke();
      ctx.strokeStyle = shade(skin, -0.35); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(4.6, -85.6); ctx.lineTo(7.2, -85.8); ctx.stroke();
      ell(ctx, -3.8, -90, 1.6, 2.6, shade(skin, -0.15));
      if (o.beard) { ctx.fillStyle = o.hair; ctx.beginPath(); ctx.moveTo(-4, -88); ctx.quadraticCurveTo(-2, -80, 4, -81); ctx.quadraticCurveTo(8.5, -82, 8, -86); ctx.lineTo(6, -85); ctx.quadraticCurveTo(2, -84, -1, -88); ctx.closePath(); ctx.fill(); }
      if (o.paint) { ctx.fillStyle = 'rgba(40,80,170,0.75)'; ctx.fillRect(2, -93, 7, 1.6); }
    }
    // волосы / головной убор
    const h = o.helm;
    const dome = (col, low) => { ctx.fillStyle = metal(ctx, -8, -100, 8, -88, col); ctx.beginPath(); ctx.ellipse(1, -92, 8.4, 8.6, 0, Math.PI * 1.02, Math.PI * 1.98 + (low || 0)); ctx.lineTo(9.2, -91); ctx.lineTo(-7.4, -91); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.ellipse(-2, -97, 2.4, 1.4, -0.4, 0, TAU); ctx.fill(); };
    switch (h) {
      case 'none': ctx.fillStyle = o.hair; ctx.beginPath(); ctx.ellipse(0, -94, 8, 5.4, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(-7.6, -94, 4, 7); if (o.id && o.id.indexOf('berserker') >= 0) { ctx.beginPath(); ctx.moveTo(-7, -92); ctx.quadraticCurveTo(-12, -80, -9, -70); ctx.lineTo(-5, -74); ctx.quadraticCurveTo(-6, -84, -3, -90); ctx.fill(); } break;
      case 'band': ctx.fillStyle = o.hair; ctx.beginPath(); ctx.ellipse(0, -94, 8, 5.4, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#b8322a'; ctx.fillRect(-7.6, -95, 16.4, 2.2); break;
      case 'cap': dome(LEATHER); ctx.fillStyle = shade(LEATHER, -0.3); ctx.fillRect(-7.6, -92, 17, 1.6); break;
      case 'hood': ctx.fillStyle = lin(ctx, -10, -100, 10, -80, [[0, shade(o.tunic, 0.15)], [1, shade(o.tunic, -0.3)]]); ctx.beginPath(); ctx.moveTo(-9, -80); ctx.quadraticCurveTo(-12, -100, 2, -101); ctx.quadraticCurveTo(10, -100, 9.6, -92); ctx.lineTo(6, -92); ctx.quadraticCurveTo(2, -96, -3, -92); ctx.lineTo(-4, -82); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(-9, -96); ctx.quadraticCurveTo(-16, -92, -14, -84); ctx.lineTo(-9, -88); ctx.fill(); break;
      case 'kettle': dome(IRON); ctx.fillStyle = metal(ctx, -12, -92, 14, -89, IRON); ctx.beginPath(); ctx.ellipse(1, -91.5, 12.5, 2.6, 0, 0, TAU); ctx.fill(); break;
      case 'nasal': dome(STEEL, 0); ctx.fillStyle = metal(ctx, -8, -100, 8, -90, STEEL); ctx.beginPath(); ctx.moveTo(-7.4, -91); ctx.quadraticCurveTo(0, -104, 9, -91); ctx.fill(); ctx.fillStyle = shade(STEEL, -0.2); ctx.fillRect(6.6, -92, 1.8, 6.4); break;
      case 'greathelm': ctx.fillStyle = metal(ctx, -8, -100, 10, -80, STEEL); ctx.beginPath(); ctx.moveTo(-7.6, -99); ctx.quadraticCurveTo(1, -103, 9.6, -99); ctx.lineTo(10, -82); ctx.lineTo(-7.6, -82); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#1a1a1a'; ctx.fillRect(1.5, -93, 8.6, 1.6); ctx.fillStyle = 'rgba(0,0,0,0.5)'; for (let i = 0; i < 3; i++) ell(ctx, 6.5 + i * 1.2, -87, 0.4, 0.4, '#000'); ctx.fillStyle = GOLD; ctx.fillRect(3.8, -98, 1.4, 14); break;
      case 'sallet': dome(STEEL); ctx.fillStyle = metal(ctx, -14, -92, 6, -86, STEEL); ctx.beginPath(); ctx.moveTo(-7.6, -91); ctx.quadraticCurveTo(-16, -86, -14, -84); ctx.lineTo(-6, -86); ctx.fill(); ctx.fillStyle = '#1a1a1a'; ctx.fillRect(2, -93, 8, 1.4); break;
      case 'galea': dome('#c0c6cc'); ctx.fillStyle = metal(ctx, -8, -92, 0, -80, '#c0c6cc'); ctx.fillRect(-7, -92, 4, 10); ctx.fillStyle = GOLD; ctx.fillRect(-7.6, -93, 17, 1.4); break;
      case 'kabuto': dome('#2a2420'); ctx.fillStyle = metal(ctx, -6, -112, 10, -98, GOLD); ctx.beginPath(); ctx.moveTo(1, -98); ctx.quadraticCurveTo(-6, -104, -6, -112); ctx.quadraticCurveTo(-1, -104, 2, -100); ctx.quadraticCurveTo(6, -104, 10, -112); ctx.quadraticCurveTo(10, -104, 3, -97); ctx.fill(); break;
      case 'conical': ctx.fillStyle = metal(ctx, -10, -108, 10, -90, '#2a2a2a'); ctx.beginPath(); ctx.moveTo(-10, -92); ctx.lineTo(1, -108); ctx.lineTo(12, -92); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(1, -108, 1.8, 0, TAU); ctx.fill(); break;
      case 'hwarang': ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.ellipse(1, -94, 7, 4.2, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(-2, -100, 6, 6); ctx.strokeStyle = '#d4a017'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(1, -100); ctx.quadraticCurveTo(-6 + Math.sin(t * 2), -114, -12 + Math.sin(t * 2) * 2, -112); ctx.stroke(); ctx.fillStyle = '#e86a8a'; ell(ctx, -12 + Math.sin(t * 2) * 2, -112, 2.4, 1.4, '#e86a8a'); break;
      case 'janissary': ctx.fillStyle = lin(ctx, -8, -112, 8, -92, [[0, '#ffffff'], [1, '#c9c2b4']]); ctx.beginPath(); ctx.moveTo(-6, -93); ctx.lineTo(-5, -110); ctx.quadraticCurveTo(-14 + Math.sin(t * 1.2), -96, -16 + Math.sin(t * 1.2), -78); ctx.lineTo(-11, -80); ctx.quadraticCurveTo(-10, -96, -3, -104); ctx.lineTo(7, -93); ctx.closePath(); ctx.fill(); ctx.fillStyle = GOLD; ctx.fillRect(-7, -95, 15, 2.4); break;
      case 'morion': dome(STEEL); ctx.fillStyle = metal(ctx, -14, -93, 16, -89, STEEL); ctx.beginPath(); ctx.moveTo(-14, -90); ctx.quadraticCurveTo(1, -96, 16, -90); ctx.quadraticCurveTo(1, -91, -14, -90); ctx.fill(); ctx.fillStyle = metal(ctx, -2, -106, 4, -98, STEEL); ctx.beginPath(); ctx.moveTo(-6, -98); ctx.quadraticCurveTo(1, -108, 8, -98); ctx.fill(); break;
      case 'turbanhelm': ctx.fillStyle = lin(ctx, -8, -96, 8, -90, [[0, '#ffffff'], [1, '#c9c2b4']]); ctx.beginPath(); ctx.ellipse(1, -93, 9.4, 3.6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = metal(ctx, -6, -108, 8, -94, STEEL); ctx.beginPath(); ctx.moveTo(-7, -94); ctx.quadraticCurveTo(1, -100, 1, -108); ctx.quadraticCurveTo(1, -100, 9, -94); ctx.closePath(); ctx.fill(); break;
      case 'spangen': dome(GOLD); ctx.strokeStyle = shade(GOLD, -0.4); ctx.lineWidth = 0.7; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(1 + i * 4, -91); ctx.lineTo(1, -100); ctx.stroke(); } ctx.fillStyle = 'rgba(160,165,170,0.9)'; ctx.fillRect(-7, -91, 15, 6); break;
    }
    if (o.plume && h !== 'none') {
      const sw = Math.sin(t * 1.8) * 1.5;
      ctx.fillStyle = lin(ctx, -10, -112, 8, -96, [[0, shade(o.plume, 0.2)], [1, shade(o.plume, -0.3)]]);
      if (h === 'galea') { ctx.beginPath(); ctx.moveTo(-8, -97); ctx.bezierCurveTo(-6, -110, 8, -112, 12 + sw, -102); ctx.bezierCurveTo(6, -104, 0, -102, -4, -96); ctx.fill(); }
      else { ctx.beginPath(); ctx.moveTo(2, -100); ctx.bezierCurveTo(-4, -112 - sw, -12, -110, -16 + sw, -100); ctx.bezierCurveTo(-10, -104, -4, -104, 0, -98); ctx.fill(); }
    }
  }

  /* ============================== конь ============================== */
  function horse(ctx, o, x, y, s, t) {
    const col = o.horse || '#7a4a26';
    const step = Math.sin(t * 1.6);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    // ноги
    const leg = (lx, ph, back) => {
      const k = Math.sin(t * 1.6 + ph) * 0.06;
      const c = back ? shade(col, -0.3) : col;
      limb(ctx, lx, -40, lx + 2 + k * 30, -22, 4.6, 3.2, c);
      limb(ctx, lx + 2 + k * 30, -22, lx + 1 + k * 40, -4, 3, 2.4, c);
      ctx.fillStyle = '#2a1d14'; ctx.fillRect(lx - 2 + k * 40, -5, 6, 5);
    };
    leg(-24, 0, true); leg(22, 1.5, true);
    // хвост
    ctx.fillStyle = shade(col, -0.5);
    ctx.beginPath(); ctx.moveTo(-32, -50); ctx.bezierCurveTo(-46, -46 + step, -46, -30, -40 + step, -16); ctx.lineTo(-36, -18); ctx.bezierCurveTo(-40, -32, -38, -42, -30, -46); ctx.fill();
    // тело
    ctx.fillStyle = rad(ctx, -4, -56, 6, 40, [[0, shade(col, 0.2)], [0.7, col], [1, shade(col, -0.35)]]);
    ctx.beginPath(); ctx.ellipse(-2, -48, 33, 13, 0, 0, TAU); ctx.fill();
    // шея и голова
    ctx.beginPath(); ctx.moveTo(18, -56); ctx.quadraticCurveTo(26, -76, 36, -84); ctx.lineTo(44, -78); ctx.quadraticCurveTo(34, -62, 32, -46); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(40, -80); ctx.rotate(0.55 + Math.sin(t * 1.1) * 0.04);
    ctx.fillStyle = lin(ctx, 0, -6, 0, 6, [[0, shade(col, 0.2)], [1, shade(col, -0.25)]]);
    ctx.beginPath(); ctx.moveTo(-6, -6); ctx.quadraticCurveTo(10, -8, 18, -3); ctx.quadraticCurveTo(20, 2, 16, 5); ctx.quadraticCurveTo(4, 7, -6, 6); ctx.closePath(); ctx.fill();
    ell(ctx, 3, -3, 1.4, 1.2, '#1a120b'); ell(ctx, 16, 1, 1, 0.8, '#1a120b');
    ctx.fillStyle = shade(col, -0.2); ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(-2, -12); ctx.lineTo(1, -6); ctx.fill();
    ctx.strokeStyle = '#3a2416'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(2, -6); ctx.lineTo(10, 4); ctx.lineTo(18, 2); ctx.stroke();
    ctx.restore();
    // грива
    ctx.fillStyle = shade(col, -0.55);
    ctx.beginPath(); ctx.moveTo(18, -60); ctx.quadraticCurveTo(24, -78, 34, -88); ctx.lineTo(36, -84); ctx.quadraticCurveTo(28, -72, 24, -56); ctx.closePath(); ctx.fill();
    // попона / доспех
    if (o.barding === 'cloth' || o.barding === 'plate' || o.barding === 'scale') {
      const bc = o.barding === 'plate' ? STEEL : o.barding === 'scale' ? GOLD : o.bardCol;
      ctx.fillStyle = lin(ctx, 0, -60, 0, -26, [[0, shade(bc, 0.15)], [1, shade(bc, -0.35)]]);
      ctx.beginPath(); ctx.moveTo(-34, -52); ctx.quadraticCurveTo(-2, -64, 30, -54); ctx.lineTo(32, -30); ctx.quadraticCurveTo(24, -26, 18, -32); ctx.quadraticCurveTo(10, -24, 2, -32); ctx.quadraticCurveTo(-8, -24, -16, -32); ctx.quadraticCurveTo(-26, -24, -34, -32); ctx.closePath(); ctx.fill();
      if (o.barding === 'scale') { for (let yy = -58; yy < -32; yy += 3) for (let xx = -32; xx < 30; xx += 3.2) { ctx.fillStyle = shade(bc, ((xx + yy) % 4) * 0.05 - 0.1); ctx.beginPath(); ctx.arc(xx + (yy % 2), yy, 1.6, 0, Math.PI); ctx.fill(); } }
      else if (o.barding === 'plate') { ctx.strokeStyle = 'rgba(30,35,40,0.4)'; ctx.lineWidth = 0.8; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-30 + i * 16, -58); ctx.lineTo(-30 + i * 16, -32); ctx.stroke(); } }
      else { ctx.strokeStyle = o.trim || '#e8c35a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-34, -33); ctx.quadraticCurveTo(-26, -25, -16, -33); ctx.quadraticCurveTo(-8, -25, 2, -33); ctx.quadraticCurveTo(10, -25, 18, -33); ctx.stroke(); if (o.emblem === 'cross') { ctx.fillStyle = '#1a1a1a'; ctx.fillRect(-6, -54, 4, 18); ctx.fillRect(-12, -47, 16, 4); } else A.sym(ctx, o.emblem === 'crown' ? 'crown' : 'star', -4, -45, 12, '#f3d27a'); }
      if (o.barding === 'plate' || o.barding === 'scale') { ctx.fillStyle = metal(ctx, 30, -90, 46, -74, bc); ctx.save(); ctx.translate(40, -80); ctx.rotate(0.55); ctx.beginPath(); ctx.moveTo(-6, -6); ctx.quadraticCurveTo(8, -8, 14, -4); ctx.lineTo(14, 2); ctx.lineTo(-6, 4); ctx.closePath(); ctx.fill(); ctx.restore(); }
    }
    // седло
    ctx.fillStyle = '#4a2c12'; ctx.beginPath(); ctx.moveTo(-10, -60); ctx.quadraticCurveTo(0, -56, 12, -62); ctx.lineTo(10, -54); ctx.lineTo(-10, -54); ctx.closePath(); ctx.fill();
    // передние ноги поверх тела
    leg(-18, 3, false); leg(26, 4.5, false);
    ctx.restore();
  }

  /* ============================== осадные машины ============================== */
  function wheel(ctx, x, y, r, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.strokeStyle = '#3a2416'; ctx.lineWidth = r * 0.22; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = r * 0.12; ctx.beginPath(); ctx.arc(0, 0, r * 0.92, 0, TAU); ctx.stroke();
    ctx.lineWidth = r * 0.1; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85); ctx.stroke(); }
    ell(ctx, 0, 0, r * 0.22, r * 0.22, '#5a5a5a');
    ctx.restore();
  }
  function beam(ctx, x0, y0, x1, y1, w, col) { limb(ctx, x0, y0, x1, y1, w, w, col || WOOD); }
  function siege(ctx, u, x, y, s, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 60, 7, 0, 0, TAU); ctx.fill();
    switch (u.id) {
      case 'batteringram': {
        wheel(ctx, -32, -9, 9); wheel(ctx, 30, -9, 9);
        beam(ctx, -44, -18, 44, -18, 3.4);
        [[-40], [-12], [16], [40]].forEach((q) => beam(ctx, q[0], -18, q[0] * 0.7, -56, 2.6));
        // крыша из шкур
        ctx.fillStyle = lin(ctx, 0, -70, 0, -40, [[0, '#a07a50'], [1, '#6a4a2a']]); ctx.beginPath(); ctx.moveTo(-48, -40); ctx.lineTo(0, -68); ctx.lineTo(48, -40); ctx.lineTo(44, -36); ctx.lineTo(0, -60); ctx.lineTo(-44, -36); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(60,35,15,0.5)'; ctx.lineWidth = 0.8; for (let i = -40; i < 44; i += 8) { ctx.beginPath(); ctx.moveTo(i, -40 + Math.abs(i) * 0.02); ctx.lineTo(i * 0.2, -62); ctx.stroke(); }
        const sw = Math.sin(t * 2) * 6;
        ctx.strokeStyle = '#3a2416'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-14, -56); ctx.lineTo(-10 + sw, -32); ctx.moveTo(14, -56); ctx.lineTo(18 + sw, -32); ctx.stroke();
        limb(ctx, -50 + sw, -30, 56 + sw, -32, 5.6, 5.6, '#6a4420');
        ctx.fillStyle = metal(ctx, 56 + sw, -40, 70 + sw, -24, IRON); ctx.beginPath(); ctx.moveTo(54 + sw, -38); ctx.lineTo(68 + sw, -34); ctx.quadraticCurveTo(72 + sw, -31, 68 + sw, -28); ctx.lineTo(54 + sw, -26); ctx.closePath(); ctx.fill();
        break;
      }
      case 'arcuballista': case 'ballista': {
        const big = u.id === 'ballista';
        if (big) { wheel(ctx, -26, -11, 11); wheel(ctx, 26, -11, 11); beam(ctx, -40, -20, 40, -20, 4); }
        else { beam(ctx, -16, 0, 0, -30, 2.6); beam(ctx, 16, 0, 0, -30, 2.6); beam(ctx, 0, 0, 0, -30, 2.6); }
        const by = big ? -34 : -36;
        beam(ctx, -36, by, 40, by - 6, big ? 4.2 : 3, '#8a5a30');
        ctx.strokeStyle = metal(ctx, 0, by - 34, 0, by + 26, IRON); ctx.lineWidth = big ? 4.4 : 3;
        ctx.beginPath(); ctx.moveTo(30, by - 36 * (big ? 1 : 0.7)); ctx.quadraticCurveTo(44, by - 6, 30, by + 24 * (big ? 1 : 0.7)); ctx.stroke();
        const pull = (Math.sin(t * 1.3) + 1) / 2;
        ctx.strokeStyle = '#e8e2d0'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(30, by - 36 * (big ? 1 : 0.7)); ctx.lineTo(-10 - pull * 14, by - 3); ctx.lineTo(30, by + 24 * (big ? 1 : 0.7)); ctx.stroke();
        ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10 - pull * 14, by - 3); ctx.lineTo(48, by - 8); ctx.stroke();
        ctx.fillStyle = metal(ctx, 46, by - 12, 56, by - 4, IRON); ctx.beginPath(); ctx.moveTo(46, by - 12); ctx.lineTo(58, by - 8); ctx.lineTo(46, by - 4); ctx.fill();
        ell(ctx, -30, by, 5, 5, '#5a5a5a');
        break;
      }
      case 'mangonel': {
        wheel(ctx, -28, -10, 10); wheel(ctx, 28, -10, 10);
        beam(ctx, -40, -20, 40, -20, 4);
        beam(ctx, -16, -20, 0, -46, 3); beam(ctx, 16, -20, 0, -46, 3);
        const a = -1.2 + (Math.sin(t * 1.1) > 0.6 ? (Math.sin(t * 1.1) - 0.6) * 4 : 0);
        ctx.save(); ctx.translate(-20, -24); ctx.rotate(a);
        beam(ctx, 0, 0, 0, -50, 2.8, '#8a5a30');
        ctx.fillStyle = '#5a3a1c'; ctx.beginPath(); ctx.ellipse(0, -52, 7, 4, 0, 0, TAU); ctx.fill();
        ell(ctx, 0, -55, 4.4, 4.4, '#8a8478');
        ctx.restore();
        ctx.strokeStyle = '#3a2416'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(-14, -40); ctx.stroke();
        break;
      }
      case 'trebuchet': {
        beam(ctx, -40, -6, 40, -6, 4.4);
        beam(ctx, -26, -6, -4, -82, 3.4); beam(ctx, 26, -6, 4, -82, 3.4);
        beam(ctx, -16, -40, 16, -40, 2.4);
        const k = (Math.sin(t * 0.9) + 1) / 2;
        const a = -2.2 + k * 1.5;
        ctx.save(); ctx.translate(0, -80); ctx.rotate(a);
        beam(ctx, -60, 0, 26, 0, 3, '#8a5a30');
        ctx.restore();
        // противовес
        const cw = [Math.cos(a) * 26, -80 + Math.sin(a) * 26];
        ctx.strokeStyle = '#3a2416'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(cw[0], cw[1]); ctx.lineTo(cw[0], cw[1] + 10); ctx.stroke();
        ctx.fillStyle = lin(ctx, cw[0] - 10, 0, cw[0] + 10, 0, [[0, '#8a5a30'], [1, '#4a2c12']]); ctx.fillRect(cw[0] - 10, cw[1] + 10, 20, 18);
        ctx.strokeStyle = '#2a1d14'; ctx.lineWidth = 1; ctx.strokeRect(cw[0] - 10, cw[1] + 10, 20, 18);
        const tip = [Math.cos(a + Math.PI) * 60, -80 + Math.sin(a + Math.PI) * 60];
        ctx.strokeStyle = '#3a2416'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(tip[0], tip[1]); ctx.lineTo(tip[0] - 4, tip[1] + 18); ctx.stroke();
        ell(ctx, tip[0] - 4, tip[1] + 20, 4.4, 4.4, '#8a8478');
        break;
      }
    }
    ctx.restore();
  }

  /* ============================== сцены ============================== */
  function background(ctx, w, h, type, tier) {
    const sky = { infantry: ['#8fb8d8', '#e8dcc0'], archer: ['#9cc4a0', '#e8e0c0'], cavalry: ['#b0c8e0', '#f0e2c0'], siege: ['#c8b8a0', '#e8d8b8'] }[type] || ['#8fb8d8', '#e8dcc0'];
    ctx.fillStyle = lin(ctx, 0, 0, 0, h, [[0, sky[0]], [0.62, sky[1]], [0.63, '#8aa860'], [1, '#5a7a3a']]); ctx.fillRect(0, 0, w, h);
    // дальний план
    ctx.fillStyle = 'rgba(70,90,70,0.35)'; ctx.beginPath(); ctx.moveTo(0, h * 0.63); for (let x = 0; x <= w; x += 20) ctx.lineTo(x, h * 0.55 + Math.sin(x * 0.03) * 8 + Math.sin(x * 0.011) * 10); ctx.lineTo(w, h * 0.63); ctx.fill();
    if (type === 'infantry' || type === 'siege') { // частокол / стена
      ctx.fillStyle = 'rgba(120,90,60,0.55)'; for (let x = w * 0.6; x < w; x += 9) { ctx.fillRect(x, h * 0.47, 6, h * 0.17); ctx.beginPath(); ctx.moveTo(x, h * 0.47); ctx.lineTo(x + 3, h * 0.44); ctx.lineTo(x + 6, h * 0.47); ctx.fill(); }
    }
    if (type === 'archer') { [0.8, 0.9].forEach((k) => { const x = w * k, y = h * 0.58; ctx.fillStyle = '#6a4420'; ctx.fillRect(x - 1, y, 2, h * 0.08); [['#f3efe4', 9], ['#c0392b', 7], ['#f3efe4', 5], ['#c0392b', 3], ['#f1c40f', 1.5]].forEach((r) => ell(ctx, x, y, r[1], r[1] * 1.1, r[0])); }); }
    if (type === 'cavalry') { ctx.strokeStyle = 'rgba(110,80,50,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, h * 0.6); ctx.lineTo(w, h * 0.6); ctx.moveTo(0, h * 0.57); ctx.lineTo(w, h * 0.57); ctx.stroke(); for (let x = 10; x < w; x += 40) ctx.fillRect(x, h * 0.54, 3, h * 0.08); }
    // трава
    const r = A.rnd(A.hash('bg' + type));
    ctx.lineWidth = 1;
    for (let i = 0; i < 70; i++) { const x = r() * w, y = h * 0.66 + r() * h * 0.34; ctx.strokeStyle = 'rgba(40,70,25,' + (0.3 + r() * 0.3) + ')'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 3, y - 4 - r() * 3); ctx.stroke(); }
    if (tier >= 4) { ctx.fillStyle = 'rgba(255,215,100,0.16)'; ctx.fillRect(0, 0, w, h); }
  }
  // сцена в окне обучения: w×h пикселей
  function scene(ctx, unitId, w, h, t, civColor) {
    const D = window.GameData, u = D.UNITS[unitId];
    if (!u) return;
    const o = cfgOf(u, civColor);
    background(ctx, w, h, u.type, u.tier);
    const gy = h * 0.92;
    if (u.type === 'siege') {
      siege(ctx, u, w * 0.48, gy, h / 150, t);
      // расчёт
      const c2 = cfgOf(D.UNITS.swordsman, civColor); c2.weapon = 'none'; c2.shield = null; c2.helm = 'cap';
      soldier(ctx, c2, w * 0.14, gy, h / 210, t + 1.3, 'stand');
    } else if (u.type === 'cavalry') {
      const s = h / 175;
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(w * 0.5, gy, 54 * s, 6 * s, 0, 0, TAU); ctx.fill();
      horse(ctx, o, w * 0.5, gy, s, t);
      soldier(ctx, o, w * 0.5 - 2 * s, gy - 58 * s + 48 * 0.95 * s + Math.sin(t * 1.6) * 0.6 * s, s * 0.95, t, 'ride');
    } else {
      const s = h / 125;
      // строй позади
      ctx.globalAlpha = 0.55;
      [[0.2, 0.86, 0.55], [0.8, 0.86, 0.55]].forEach((q) => soldier(ctx, o, w * q[0], h * q[1], s * q[2], t + q[0] * 3, 'stand'));
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(w * 0.48, gy, 26 * s, 4 * s, 0, 0, TAU); ctx.fill();
      soldier(ctx, o, w * 0.48, gy, s, t, 'stand');
    }
  }

  /* ============================== карточки отрядов ============================== */
  const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
  const TYPE_FRAME = { infantry: 2, archer: 1, cavalry: 0, siege: 0 };
  const cache = new Map();
  function unitIcon(id, civColor) {
    const D = window.GameData, u = D.UNITS[id];
    const civ = civColor || (window.G && G.st && D.CIVS[G.st.civ] ? D.CIVS[G.st.civ].color : '#b8322a');
    const key = id + '|' + civ;
    if (cache.has(key)) return cache.get(key);
    const c = document.createElement('canvas'); c.width = 144; c.height = 144;
    const ctx = c.getContext('2d');
    ctx.scale(1.44, 1.44);
    if (!u) { I.frame(ctx, 0); cache.set(key, c.toDataURL()); return cache.get(key); }
    const rar = u.tier === 5 ? 4 : u.tier === 4 ? 3 : u.tier === 3 ? 2 : u.tier === 2 ? 1 : 0;
    I.frame(ctx, rar);
    ctx.save(); I.rr(ctx, 6, 6, 88, 88, 13); ctx.clip();
    // земля
    ctx.fillStyle = 'rgba(40,60,25,0.45)'; ctx.beginPath(); ctx.ellipse(50, 92, 46, 10, 0, 0, TAU); ctx.fill();
    const o = cfgOf(u, civ);
    if (u.type === 'cavalry') { const hs = 0.8; horse(ctx, o, 40, 112, hs, 0); soldier(ctx, o, 39, 112 - 58 * hs + 48 * hs * 0.95, hs * 0.95, 0, 'ride'); }
    else if (u.type === 'siege') siege(ctx, u, u.id === 'trebuchet' ? 52 : 48, 94, u.id === 'trebuchet' ? 0.82 : 0.78, 0.8);
    else soldier(ctx, o, 44, 128, 1.12, 0.4, 'stand');
    ctx.restore();
    // тир и уникальность
    ctx.fillStyle = 'rgba(20,12,6,0.82)'; I.rr(ctx, 8, 72, 26, 18, 6); ctx.fill();
    I.label(ctx, ROMAN[u.tier - 1], 21, 81.5, 13, '#ffe08a');
    if (u.civ) { ctx.fillStyle = 'rgba(20,12,6,0.82)'; ctx.beginPath(); ctx.arc(82, 18, 10, 0, TAU); ctx.fill(); A.sym(ctx, 'star', 82, 18, 15, '#ffd54a'); }
    const url = c.toDataURL();
    cache.set(key, url);
    return url;
  }

  /* ============================== живая сцена ============================== */
  let last = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (ts - last < 40) return;
    last = ts;
    const els = document.querySelectorAll('canvas.wport');
    if (!els.length) return;
    const t = ts / 1000;
    els.forEach((el) => {
      if (!el.isConnected || el.offsetParent === null) return;
      const id = el.getAttribute('data-u');
      const ctx = el.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
      try { scene(ctx, id, el.width, el.height, t, el.getAttribute('data-civ') || undefined); } catch (e) { console.error(e); el.removeAttribute('data-u'); }
    });
  }
  requestAnimationFrame(loop);

  window.Warriors = { cfg: cfgOf, soldier: soldier, horse: horse, siege: siege, scene: scene, icon: unitIcon };
  A.unitIcon = unitIcon;
})();
