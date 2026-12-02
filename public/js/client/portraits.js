/*
 * Королевства — портреты командиров.
 * Каждый командир описан набором черт (пол, возраст, кожа, волосы, борода, головной убор, доспех, цвета),
 * лицо рисуется слоями со светотенью: объём кожи, глаза с радужкой и бликом, нос, губы, брови, пряди волос.
 * Портрет умеет «жить»: моргать, дышать, переводить взгляд, слегка поворачивать голову.
 */
(function () {
  'use strict';
  const A = window.Art;
  const T = A._;
  const shade = A.shade, mix = A.mix;
  const TAU = Math.PI * 2;

  const SKIN = ['#f3d5bd', '#ebc39f', '#dcaa82', '#c58d61', '#a56d45', '#7c4d30', '#efcfa8', '#b8644a'];
  const HAIR = { black: '#1d1612', dark: '#33231a', brown: '#5a3a22', auburn: '#7a3a1e', red: '#a24a22', blond: '#c9a25a', light: '#e2cc92', gray: '#8f8a84', white: '#dedbd4' };
  const EYE = { brown: '#5a3a1e', dark: '#2e1d12', blue: '#4a7ab0', green: '#4f7a4a', gray: '#6f7f8a', amber: '#9a6a2a' };

  /* ------------------------------ описание командиров ------------------------------ */
  // g, возраст(y|a|o), кожа, волосы, причёска, борода, убор, одежда, основной цвет, глаза, доп.
  const C = {
    aethelflaed: ['f', 'a', 1, 'auburn', 'braids', '', 'circlet', 'mail', '#1f4e9c', 'green', 'cloak'],
    alexander: ['m', 'y', 1, 'blond', 'curly', '', 'none', 'cuirass', '#6a2f8a', 'blue', 'cloak'],
    artemisia: ['f', 'a', 3, 'black', 'long', '', 'diadem', 'scale', '#7a1f3a', 'brown', 'earrings'],
    attila: ['m', 'a', 2, 'black', 'topknot', 'mustache_long', 'fur_hat', 'lamellar', '#6a4a2a', 'dark', 'fur'],
    caocao: ['m', 'a', 6, 'black', 'tied', 'goatee_long', 'guan', 'lamellar', '#2a2a3a', 'dark', 'cloak'],
    chandragupta: ['m', 'a', 4, 'black', 'long', 'mustache', 'turban_crown', 'robe', '#c77a1a', 'dark', 'necklace'],
    charlemagne: ['m', 'o', 1, 'white', 'long', 'long', 'crown', 'robe', '#8a1f2f', 'blue', 'ermine'],
    martel: ['m', 'a', 1, 'brown', 'long', 'full', 'helm_nasal', 'mail', '#1f3a8a', 'brown', 'cloak'],
    cleopatra: ['f', 'y', 3, 'black', 'bob', '', 'egypt_crown', 'dress', '#1f6a7a', 'dark', 'usekh earrings'],
    constantine: ['m', 'a', 2, 'brown', 'short', 'short', 'diadem', 'cuirass', '#6a2f8a', 'brown', 'cloak gold'],
    edward: ['m', 'y', 1, 'brown', 'long', 'mustache', 'none', 'plate', '#26262c', 'gray', 'cloak'],
    elcid: ['m', 'a', 2, 'dark', 'short', 'full', 'helm_nasal', 'mail', '#b8322a', 'brown', 'cloak'],
    frederick: ['m', 'a', 1, 'red', 'short', 'full', 'crown', 'mail', '#d4a017', 'blue', 'cloak'],
    genghis: ['m', 'a', 6, 'black', 'braids', 'goatee_long', 'fur_hat', 'lamellar', '#3a5a8a', 'dark', 'fur'],
    guanyu: ['m', 'a', 7, 'black', 'tied', 'long', 'headscarf', 'lamellar', '#2e6a3a', 'dark', 'cloak'],
    hannibal: ['m', 'a', 3, 'black', 'curly', 'short', 'none', 'cuirass', '#7a1f1f', 'brown', 'eyepatch cloak'],
    harald: ['m', 'a', 1, 'blond', 'long', 'braided', 'helm_norse', 'mail', '#3a5a3a', 'blue', 'fur'],
    ishida: ['m', 'a', 6, 'black', 'topknot', '', 'none', 'oyoroi', '#5a2a6a', 'dark', ''],
    caesar: ['m', 'a', 1, 'brown', 'short', '', 'laurel', 'toga', '#8a1f2f', 'brown', ''],
    leonidas: ['m', 'a', 2, 'dark', 'long', 'full', 'helm_corinthian', 'cuirass', '#a01f1f', 'brown', 'cloak scar'],
    lubu: ['m', 'y', 6, 'black', 'long', '', 'guan_feather', 'lamellar', '#8a1f1f', 'dark', 'cloak'],
    mehmed: ['m', 'a', 2, 'dark', 'short', 'full', 'turban', 'robe', '#2e6a3a', 'brown', 'gold'],
    yoshitsune: ['m', 'y', 6, 'black', 'topknot', '', 'kabuto', 'oyoroi', '#2a4a8a', 'dark', ''],
    mulan: ['f', 'y', 6, 'black', 'ponytail', '', 'headband', 'lamellar', '#b8322a', 'dark', ''],
    ragnar: ['m', 'a', 1, 'blond', 'mohawk', 'braided', 'none', 'leather', '#5a4a3a', 'blue', 'fur scar'],
    ramesses: ['m', 'a', 4, 'black', 'bald', '', 'khepresh', 'dress', '#1f5a8a', 'dark', 'usekh'],
    richard: ['m', 'a', 1, 'auburn', 'short', 'short', 'crown', 'mail', '#b8322a', 'blue', 'cloak'],
    saladin: ['m', 'a', 3, 'black', 'short', 'full', 'turban', 'mail', '#2e6a3a', 'dark', 'cloak'],
    seondeok: ['f', 'a', 6, 'black', 'bun', '', 'tiara', 'dress', '#b8322a', 'dark', 'necklace'],
    takeda: ['m', 'o', 6, 'gray', 'topknot', 'full', 'kabuto_mane', 'oyoroi', '#a01f1f', 'dark', ''],
    theodora: ['f', 'a', 2, 'dark', 'bun', '', 'tiara', 'dress', '#6a2f8a', 'brown', 'necklace earrings'],
    tomyris: ['f', 'a', 1, 'auburn', 'braids', '', 'phrygian', 'scale', '#8a5a2a', 'green', 'gold'],
    william: ['m', 'a', 1, 'brown', 'short', '', 'helm_nasal', 'mail', '#b8322a', 'brown', 'cloak'],
    wuzetian: ['f', 'a', 6, 'black', 'bun', '', 'phoenix', 'dress', '#a01f1f', 'dark', 'gold'],
    yiseonggye: ['m', 'a', 6, 'black', 'tied', 'goatee_long', 'helm_asian', 'lamellar', '#8a1f1f', 'dark', ''],
    yisunsin: ['m', 'a', 6, 'black', 'tied', 'goatee_long', 'helm_asian', 'lamellar', '#2a4a8a', 'dark', ''],
    zenobia: ['f', 'a', 3, 'black', 'curly_long', '', 'diadem', 'cuirass', '#6a2f8a', 'dark', 'cloak earrings'],
    baibars: ['m', 'a', 3, 'black', 'short', 'full', 'turban_helm', 'mail', '#2e6a3a', 'blue', 'cloak'],
    belisarius: ['m', 'a', 2, 'brown', 'short', 'short', 'helm_plume', 'scale', '#6a2f8a', 'brown', 'cloak'],
    boudica: ['f', 'a', 0, 'red', 'wild', '', 'none', 'leather', '#2e6a3a', 'green', 'torc warpaint'],
    diaochan: ['f', 'y', 6, 'black', 'bun', '', 'flowers', 'dress', '#d06a8a', 'dark', 'earrings'],
    eulji: ['m', 'o', 6, 'gray', 'tied', 'goatee_long', 'helm_asian', 'lamellar', '#2a4a8a', 'dark', ''],
    hermann: ['m', 'a', 1, 'blond', 'long', 'short', 'none', 'leather', '#5a4a3a', 'blue', 'fur'],
    joan: ['f', 'y', 1, 'brown', 'bob', '', 'none', 'plate', '#1f3a8a', 'blue', 'surcoat'],
    keira: ['f', 'y', 0, 'auburn', 'long', '', 'hood', 'leather', '#2e5a3a', 'green', ''],
    kusunoki: ['m', 'a', 6, 'black', 'topknot', 'mustache', 'hachimaki', 'oyoroi', '#3a3a6a', 'dark', ''],
    lohar: ['m', 'a', 4, 'black', 'mohawk', 'full', 'horned', 'leather', '#5a3a2a', 'amber', 'fur warpaint scar'],
    matilda: ['f', 'a', 0, 'blond', 'braids', '', 'veil', 'dress', '#3f5f9a', 'blue', 'necklace'],
    osman: ['m', 'o', 2, 'gray', 'short', 'long', 'turban', 'robe', '#8a1f2f', 'brown', 'gold'],
    pelagius: ['m', 'a', 2, 'dark', 'short', 'full', 'crown', 'mail', '#b8322a', 'brown', 'cloak'],
    scipio: ['m', 'y', 1, 'brown', 'short', '', 'helm_roman', 'cuirass', '#a01f1f', 'brown', 'cloak'],
    suntzu: ['m', 'o', 6, 'gray', 'tied', 'long', 'guan', 'robe', '#2a2a3a', 'dark', ''],
    bjorn: ['m', 'a', 1, 'light', 'long', 'braided', 'helm_norse', 'mail', '#3a4a5a', 'blue', 'fur'],
    constance: ['f', 'y', 1, 'blond', 'long', '', 'veil', 'dress', '#5a3a8a', 'blue', 'necklace'],
    marius: ['m', 'o', 2, 'gray', 'short', 'stubble', 'none', 'cuirass', '#a01f1f', 'brown', 'cloak scar'],
    lancelot: ['m', 'y', 1, 'brown', 'wavy', 'stubble', 'none', 'plate', '#1f4e9c', 'blue', 'cloak'],
    sarka: ['f', 'y', 1, 'blond', 'long', '', 'flowers', 'dress', '#3a6a3a', 'green', ''],
    tomoe: ['f', 'y', 6, 'black', 'long', '', 'hachimaki', 'oyoroi', '#8a1f2f', 'dark', ''],
    centurion: ['m', 'a', 2, 'brown', 'short', 'stubble', 'helm_centurion', 'cuirass', '#a01f1f', 'brown', 'scar cloak'],
    citykeeper: ['m', 'a', 1, 'brown', 'short', 'full', 'helm_nasal', 'mail', '#5a5a6a', 'gray', 'cloak'],
    dragonlancer: ['m', 'y', 1, 'black', 'short', '', 'helm_plume', 'plate', '#2a4a3a', 'gray', 'cloak'],
    markswoman: ['f', 'y', 1, 'auburn', 'ponytail', '', 'hood', 'leather', '#5a4a3a', 'brown', '']
  };
  const REGION = {
    rome: 'med', greece: 'med', carthage: 'med', byzantium: 'med', palmyra: 'desert', egypt: 'desert', arabia: 'desert', ottoman: 'desert', persia: 'desert', maurya: 'desert',
    china: 'asia', japan: 'asia', korea: 'asia', mongolia: 'steppe', huns: 'steppe', massagetae: 'steppe', vikings: 'north', germany: 'north',
    britain: 'west', france: 'west', spain: 'west', bohemia: 'west', other: 'west'
  };
  function cfgOf(id) {
    const D = window.GameData, c = D.COMMANDERS[id] || { civ: 'other', rarity: 'elite' };
    const a = C[id] || ['m', 'a', 1, 'brown', 'short', 'short', 'none', 'mail', '#5a5a6a', 'brown', 'cloak'];
    const ex = (a[10] || '').split(' ').filter(Boolean);
    const o = { id: id, g: a[0], age: a[1], skin: SKIN[a[2]], hair: HAIR[a[3]] || a[3], style: a[4], beard: a[5], head: a[6], armor: a[7], main: a[8], eye: EYE[a[9]] || EYE.brown, ex: {}, civ: c.civ, rarity: c.rarity };
    ex.forEach((e) => { o.ex[e] = true; });
    if (o.age === 'o') o.brow = mix(o.hair, '#d8d6d0', 0.4); else o.brow = shade(o.hair, -0.1);
    return o;
  }

  /* ------------------------------ помощники ------------------------------ */
  function ell(ctx, x, y, rx, ry, col, rot) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU); ctx.fill(); }
  function lin(ctx, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach((s) => g.addColorStop(s[0], s[1])); return g; }
  function rad(ctx, x, y, r0, r1, stops) { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); stops.forEach((s) => g.addColorStop(s[0], s[1])); return g; }
  function metalGrad(ctx, x0, y0, x1, y1, base) { return lin(ctx, x0, y0, x1, y1, [[0, shade(base, 0.45)], [0.35, shade(base, 0.1)], [0.6, shade(base, -0.25)], [0.8, shade(base, 0.05)], [1, shade(base, -0.4)]]); }
  function rgba(hex, a) { const c = T.hexToRgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  const GOLD = '#d9a92e', STEEL = '#9aa3ad', BRONZE = '#b5873a';

  /* ------------------------------ фон ------------------------------ */
  const RAR = { legendary: ['#f2c14e', '#7a4a10'], epic: ['#c58af0', '#3e1f63'], elite: ['#7fb6f0', '#1f3a66'], advanced: ['#8fd08a', '#1f4a2a'] };
  function background(ctx, o, st) {
    const rc = RAR[o.rarity] || RAR.elite;
    ctx.fillStyle = rad(ctx, 50, 30, 5, 85, [[0, shade(rc[0], 0.25)], [0.45, rc[0]], [1, rc[1]]]);
    ctx.fillRect(0, 0, 100, 100);
    // лучи света
    ctx.save(); ctx.globalAlpha = 0.09; ctx.fillStyle = '#fff';
    const r0 = (st.t || 0) * 0.03;
    for (let i = 0; i < 10; i++) { const a = r0 + i / 10 * TAU; ctx.beginPath(); ctx.moveTo(50, 32); ctx.arc(50, 32, 90, a, a + 0.22); ctx.fill(); }
    ctx.restore();
    // силуэт местности
    const reg = REGION[o.civ] || 'west';
    ctx.fillStyle = rgba(rc[1], 0.45);
    ctx.beginPath();
    if (reg === 'med') { ctx.moveTo(0, 70); ctx.lineTo(100, 70); ctx.lineTo(100, 100); ctx.lineTo(0, 100); [8, 18, 82, 92].forEach((x) => { ctx.rect(x, 40, 4, 32); ctx.rect(x - 1.5, 38, 7, 3); }); ctx.rect(5, 35, 23, 3); ctx.rect(76, 35, 23, 3); }
    else if (reg === 'desert') { ctx.moveTo(0, 74); ctx.quadraticCurveTo(25, 62, 50, 72); ctx.quadraticCurveTo(75, 64, 100, 72); ctx.lineTo(100, 100); ctx.lineTo(0, 100); ctx.moveTo(4, 72); ctx.lineTo(16, 52); ctx.lineTo(28, 72); ctx.moveTo(78, 70); ctx.lineTo(87, 56); ctx.lineTo(96, 70); }
    else if (reg === 'asia') { ctx.moveTo(0, 72); ctx.lineTo(12, 52); ctx.lineTo(24, 70); ctx.lineTo(36, 58); ctx.lineTo(50, 72); ctx.lineTo(100, 72); ctx.lineTo(100, 100); ctx.lineTo(0, 100); ctx.moveTo(78, 72); ctx.lineTo(78, 58); ctx.lineTo(72, 58); ctx.lineTo(86, 52); ctx.lineTo(100, 58); ctx.lineTo(94, 58); ctx.lineTo(94, 72); ctx.moveTo(80, 52); ctx.lineTo(86, 44); ctx.lineTo(92, 52); }
    else if (reg === 'steppe') { ctx.moveTo(0, 76); ctx.quadraticCurveTo(50, 66, 100, 76); ctx.lineTo(100, 100); ctx.lineTo(0, 100); ctx.moveTo(6, 76); ctx.quadraticCurveTo(14, 60, 22, 76); ctx.moveTo(78, 74); ctx.quadraticCurveTo(87, 58, 96, 74); }
    else if (reg === 'north') { ctx.moveTo(0, 76); for (let i = 0; i <= 10; i++) { const x = i * 10; ctx.lineTo(x + 2, 76); ctx.lineTo(x + 5, 56 + (i % 3) * 5); ctx.lineTo(x + 8, 76); } ctx.lineTo(100, 100); ctx.lineTo(0, 100); }
    else { ctx.moveTo(0, 74); ctx.lineTo(100, 74); ctx.lineTo(100, 100); ctx.lineTo(0, 100); ctx.rect(4, 50, 12, 26); ctx.rect(84, 46, 12, 30); for (let i = 0; i < 3; i++) { ctx.rect(3 + i * 5, 47, 3, 4); ctx.rect(83 + i * 5, 43, 3, 4); } ctx.moveTo(84, 46); ctx.lineTo(90, 36); ctx.lineTo(96, 46); }
    ctx.fill();
    // пылинки
    const t = st.t || 0;
    for (let i = 0; i < 9; i++) {
      const k = ((t * 0.04 + i * 0.137) % 1);
      const x = (i * 37 + Math.sin(t * 0.4 + i) * 4) % 100, y = 95 - k * 90;
      ctx.fillStyle = 'rgba(255,250,220,' + (0.35 * Math.sin(k * Math.PI)) + ')';
      ctx.beginPath(); ctx.arc(x, y, 0.6 + (i % 3) * 0.3, 0, TAU); ctx.fill();
    }
  }

  /* ------------------------------ волосы ------------------------------ */
  function strands(ctx, col, list, lw) {
    ctx.lineCap = 'round';
    list.forEach((s, i) => {
      ctx.strokeStyle = i % 3 === 0 ? shade(col, 0.22) : i % 3 === 1 ? shade(col, -0.18) : shade(col, 0.05);
      ctx.lineWidth = lw || 0.6;
      ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.quadraticCurveTo(s[2], s[3], s[4], s[5]); ctx.stroke();
    });
  }
  function hairBack(ctx, o, st) {
    const h = o.hair, sw = Math.sin((st.t || 0) * 1.3) * 0.6;
    if (o.head === 'kabuto' || o.head === 'kabuto_mane') {
      // сикоро — пластины назатыльника (за лицом)
      const plates = () => { for (let i = 3; i >= 0; i--) {
        ctx.fillStyle = i % 2 ? shade(o.main, -0.1) : shade(o.main, 0.05);
        ctx.beginPath(); ctx.moveTo(30 - i * 2.4, 30 + i * 4); ctx.quadraticCurveTo(50, 25 + i * 4.2, 70 + i * 2.4, 30 + i * 4); ctx.lineTo(71 + i * 2.8, 35 + i * 4.2); ctx.quadraticCurveTo(50, 30 + i * 4.4, 29 - i * 2.8, 35 + i * 4.2); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#d4a017'; ctx.lineWidth = 0.35; ctx.stroke();
      } };
      if (o.head === 'kabuto') plates();
      else st._plates = plates;
    }
    if (o.head === 'kabuto_mane') {
      // белая грива яка на шлеме Такэды — за спиной и по плечам
      const s2 = sw * 1.4;
      ctx.fillStyle = lin(ctx, 20, 20, 80, 95, [[0, '#ffffff'], [1, '#d8d4cc']]);
      ctx.beginPath(); ctx.moveTo(34, 26); ctx.bezierCurveTo(18 + s2, 34, 12 + s2, 62, 14 + s2 * 2, 98); ctx.lineTo(86 + s2 * 2, 98); ctx.bezierCurveTo(88 + s2, 62, 82 + s2, 34, 66, 26); ctx.closePath(); ctx.fill();
      strands(ctx, '#e6e2da', Array.from({ length: 22 }, (_, i) => { const x = 16 + i * 3.2; return [50 + (x - 50) * 0.4, 28, x + s2, 60, x + s2 * 2, 97]; }), 0.6);
      if (st._plates) { st._plates(); st._plates = null; }
    }
    if (o.style === 'long' || o.style === 'braids' || o.style === 'wild' || o.style === 'curly_long' || (o.style === 'wavy')) {
      const len = o.style === 'wavy' ? 62 : o.g === 'f' ? 84 : 76;
      const wid = o.style === 'wild' ? 25 : o.style === 'curly_long' ? 23 : 19;
      ctx.fillStyle = lin(ctx, 30, 30, 70, len, [[0, shade(h, 0.08)], [1, shade(h, -0.25)]]);
      ctx.beginPath();
      ctx.moveTo(50 - 15, 34);
      ctx.bezierCurveTo(50 - wid - 1, 44, 50 - wid + sw, len - 12, 50 - wid + 4 + sw, len);
      ctx.quadraticCurveTo(50, len + 4, 50 + wid - 4 + sw, len);
      ctx.bezierCurveTo(50 + wid + sw, len - 12, 50 + wid + 1, 44, 50 + 15, 34);
      ctx.bezierCurveTo(56, 18, 44, 18, 50 - 15, 34);
      ctx.fill();
      const L = [];
      for (let i = 0; i < 16; i++) { const x = 50 - wid + 2 + i * (wid * 2 - 4) / 15; L.push([x * 0.6 + 20, 30, x + sw * 0.5 + (i % 2 ? 2 : -2), (len + 30) / 2, x + sw, len - 2]); }
      strands(ctx, h, L, 0.55);
      if (o.style === 'wild' || o.style === 'curly_long') for (let i = 0; i < 14; i++) ell(ctx, 50 - wid + (i * 13 % (wid * 2)), 50 + (i * 17 % (len - 50)), 3.2, 2.6, i % 2 ? shade(h, 0.1) : shade(h, -0.1));
    }
    if (o.style === 'ponytail') {
      ctx.fillStyle = shade(h, -0.05);
      ctx.beginPath(); ctx.moveTo(58, 27); ctx.bezierCurveTo(70 + sw, 30, 72 + sw, 50, 66 + sw * 2, 66); ctx.bezierCurveTo(68 + sw, 50, 64, 34, 55, 30); ctx.fill();
      strands(ctx, h, [[58, 28, 70, 40, 66 + sw * 2, 64], [59, 29, 68, 44, 65 + sw * 2, 62]], 0.5);
    }
    if (o.style === 'bob') {
      ctx.fillStyle = shade(h, -0.08);
      ctx.beginPath(); ctx.moveTo(33, 34); ctx.bezierCurveTo(30, 48, 32, 58, 36, 62); ctx.lineTo(64, 62); ctx.bezierCurveTo(68, 58, 70, 48, 67, 34); ctx.bezierCurveTo(62, 18, 38, 18, 33, 34); ctx.fill();
    }
    if (o.style === 'bun') {
      ell(ctx, 50, 19.5, 8.5, 6.2, shade(h, -0.05));
      strands(ctx, h, [[43, 20, 50, 15, 57, 20], [44, 22, 50, 17, 56, 22], [45, 18, 50, 14, 55, 18]], 0.5);
    }
  }
  function hairFront(ctx, o, covered) {
    const h = o.hair;
    if (o.style === 'bald') {
      if (covered) return;
      ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.ellipse(46, 28, 7, 3, -0.3, 0, TAU); ctx.fill();
      return;
    }
    if (covered === 'full') return;
    const g = lin(ctx, 34, 20, 66, 40, [[0, shade(h, 0.18)], [0.5, h], [1, shade(h, -0.22)]]);
    ctx.fillStyle = g;
    const line = o.age === 'o' && o.g === 'm' ? 31 : 32.5;
    if (o.style === 'mohawk') {
      // выбритые виски
      ctx.fillStyle = rgba(shade(h, -0.2), 0.35); ctx.beginPath(); ctx.ellipse(50, 30, 15, 8, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(45.5, 33); ctx.bezierCurveTo(44, 22, 47, 18, 50, 17.5); ctx.bezierCurveTo(53, 18, 56, 22, 54.5, 33); ctx.closePath(); ctx.fill();
      strands(ctx, h, [[47, 32, 46, 24, 49, 18], [50, 32, 50, 24, 50, 17.6], [53, 32, 54, 24, 51, 18]], 0.6);
      return;
    }
    if (covered) {
      // из-под шлема видны только виски
      ctx.beginPath(); ctx.moveTo(35.2, 36); ctx.quadraticCurveTo(35, 44, 36.6, 47); ctx.lineTo(38, 38); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(64.8, 36); ctx.quadraticCurveTo(65, 44, 63.4, 47); ctx.lineTo(62, 38); ctx.closePath(); ctx.fill();
      return;
    }
    // шапка волос
    ctx.beginPath();
    ctx.moveTo(34.6, 40);
    ctx.bezierCurveTo(33, 26, 40, 19.5, 50, 19.5);
    ctx.bezierCurveTo(60, 19.5, 67, 26, 65.4, 40);
    if (o.style === 'topknot' || o.style === 'tied' || o.style === 'bun' || o.style === 'ponytail') {
      ctx.quadraticCurveTo(63.5, 33, 58, line); ctx.quadraticCurveTo(50, 29.5, 42, line); ctx.quadraticCurveTo(36.5, 33, 34.6, 40);
    } else if (o.style === 'curly' || o.style === 'curly_long') {
      ctx.quadraticCurveTo(62, 31, 57, line - 1); ctx.quadraticCurveTo(50, line + 1.5, 43, line - 1); ctx.quadraticCurveTo(38, 31, 34.6, 40);
    } else if (o.style === 'bob') {
      ctx.quadraticCurveTo(62, 34, 56, 33); ctx.lineTo(44, 33); ctx.quadraticCurveTo(38, 34, 34.6, 40);
    } else {
      // чёлка / пробор
      ctx.quadraticCurveTo(63, 31, 57, line); ctx.quadraticCurveTo(52, line - 1.5, 47, line + 0.8); ctx.quadraticCurveTo(39, 32, 34.6, 40);
    }
    ctx.fill();
    // пряди
    const L = [];
    for (let i = 0; i < 12; i++) { const x = 37 + i * 2.4; L.push([50 + (x - 50) * 0.3, 21, x - 1, 24, x + (x < 50 ? -1.5 : 1.5), line + 0.5]); }
    strands(ctx, h, L, 0.5);
    if (o.style === 'curly' || o.style === 'curly_long') for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI; ell(ctx, 50 + Math.cos(a) * 15, 31 + Math.sin(a) * 11, 2.6, 2.3, i % 2 ? shade(h, 0.15) : shade(h, -0.08)); }
    // бакенбарды
    if (o.g === 'm') { ctx.fillStyle = shade(h, -0.05); ctx.fillRect(34.8, 38, 1.8, 7); ctx.fillRect(63.4, 38, 1.8, 7); }
    else if (o.style === 'long' || o.style === 'braids' || o.style === 'wild' || o.style === 'curly_long') {
      // пряди вдоль лица
      ctx.fillStyle = shade(h, -0.05);
      ctx.beginPath(); ctx.moveTo(35, 36); ctx.quadraticCurveTo(33, 50, 36, 62); ctx.lineTo(38, 61); ctx.quadraticCurveTo(36, 48, 38.5, 36); ctx.fill();
      ctx.beginPath(); ctx.moveTo(65, 36); ctx.quadraticCurveTo(67, 50, 64, 62); ctx.lineTo(62, 61); ctx.quadraticCurveTo(64, 48, 61.5, 36); ctx.fill();
    }
    if (o.style === 'topknot') { ell(ctx, 50, 17.5, 2.8, 3.6, shade(h, 0.05)); ctx.fillStyle = '#f3efe4'; ctx.fillRect(48, 19.6, 4, 1.2); }
    if (o.style === 'tied') { ell(ctx, 50, 18.5, 4, 3.4, shade(h, 0.05)); }
  }
  function braidsFront(ctx, o) {
    if (o.style !== 'braids') return;
    const h = o.hair;
    [[37, 1], [63, -1]].forEach((b) => {
      for (let i = 0; i < 12; i++) {
        const y = 52 + i * 2.6, x = b[0] + b[1] * -0.22 * i, r = 2.1 - i * 0.07;
        ell(ctx, x + (i % 2 ? 0.5 : -0.5), y, r, r * 0.85, i % 2 ? shade(h, 0.14) : shade(h, -0.1), (i % 2 ? 0.5 : -0.5));
      }
      ell(ctx, b[0] - b[1] * 2.7, 84, 1.3, 1, o.civ === 'mongolia' ? '#c0392b' : '#7a5a3a');
      strands(ctx, h, [[b[0] - b[1] * 2.6, 84.5, b[0] - b[1] * 2.6, 87, b[0] - b[1] * 2.4, 89], [b[0] - b[1] * 2.8, 84.5, b[0] - b[1] * 3.2, 87, b[0] - b[1] * 3.3, 89]], 0.5);
    });
  }

  /* ------------------------------ лицо ------------------------------ */
  function facePath(ctx, o) {
    const f = o.g === 'f';
    const w = f ? 13.4 : 14.6, cy = f ? 62.6 : 64.2, jaw = f ? 8.8 : 11.2;
    ctx.beginPath();
    ctx.moveTo(50 - w, 36);
    ctx.bezierCurveTo(50 - w - 0.6, 46, 50 - w + 0.9, 52, 50 - jaw, 58.4);
    ctx.bezierCurveTo(50 - jaw * 0.55, 62.4, 50 - 4.2, cy, 50, cy);
    ctx.bezierCurveTo(50 + 4.2, cy, 50 + jaw * 0.55, 62.4, 50 + jaw, 58.4);
    ctx.bezierCurveTo(50 + w - 0.9, 52, 50 + w + 0.6, 46, 50 + w, 36);
    ctx.bezierCurveTo(50 + w, 25.5, 50 + 7.5, 22.5, 50, 22.5);
    ctx.bezierCurveTo(50 - 7.5, 22.5, 50 - w, 25.5, 50 - w, 36);
    ctx.closePath();
  }
  function neck(ctx, o) {
    const sk = o.skin;
    ctx.fillStyle = lin(ctx, 43, 0, 57, 0, [[0, shade(sk, -0.05)], [0.5, sk], [1, shade(sk, -0.25)]]);
    ctx.beginPath(); ctx.moveTo(43.6, 56); ctx.lineTo(43.2, 71); ctx.quadraticCurveTo(50, 74, 56.8, 71); ctx.lineTo(56.4, 56); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(70,35,25,0.35)'; ctx.beginPath(); ctx.ellipse(50, 63.5, 7, 3.2, 0, 0, TAU); ctx.fill();
    if (o.g === 'm' && o.age !== 'y') { ctx.strokeStyle = rgba(shade(sk, -0.3), 0.35); ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(49, 66); ctx.quadraticCurveTo(50, 67.5, 51, 66); ctx.stroke(); }
  }
  function ears(ctx, o) {
    const sk = o.skin;
    [[35.3, -1], [64.7, 1]].forEach((e) => {
      ell(ctx, e[0], 46.5, 2.5, 4.4, shade(sk, e[1] > 0 ? -0.15 : -0.04), e[1] * 0.12);
      ctx.strokeStyle = rgba(shade(sk, -0.35), 0.5); ctx.lineWidth = 0.5; ctx.beginPath(); ctx.ellipse(e[0] + e[1] * 0.3, 46.5, 1.3, 2.8, 0, -1.2, 1.6); ctx.stroke();
      if (o.ex.earrings) { ell(ctx, e[0], 52, 0.9, 0.9, GOLD); ell(ctx, e[0], 54.5, 1.1, 1.6, '#c0392b'); }
    });
  }
  function skinShading(ctx, o) {
    ctx.save(); facePath(ctx, o); ctx.clip();
    const sk = o.skin;
    ctx.fillStyle = lin(ctx, 0, 22, 0, 66, [[0, shade(sk, 0.06)], [0.6, sk], [1, shade(sk, -0.1)]]); ctx.fillRect(30, 20, 40, 48);
    ctx.fillStyle = rad(ctx, 44, 37, 2, 22, [[0, 'rgba(255,242,228,0.30)'], [1, 'rgba(255,242,228,0)']]); ctx.fillRect(30, 20, 40, 48);
    ctx.fillStyle = lin(ctx, 51, 0, 66, 0, [[0, 'rgba(70,35,25,0)'], [1, 'rgba(70,35,25,0.30)']]); ctx.fillRect(30, 20, 40, 48);
    ctx.fillStyle = lin(ctx, 0, 54, 0, 66, [[0, 'rgba(70,35,25,0)'], [1, 'rgba(70,35,25,0.16)']]); ctx.fillRect(30, 20, 40, 48);
    // глазные впадины, скулы, румянец
    ell(ctx, 43.5, 42, 5.5, 3.2, 'rgba(90,45,30,0.10)'); ell(ctx, 56.5, 42, 5.5, 3.2, 'rgba(90,45,30,0.13)');
    ell(ctx, 41, 51, 4.5, 2.6, o.g === 'f' ? 'rgba(220,90,90,0.16)' : 'rgba(200,90,80,0.08)');
    ell(ctx, 59, 51, 4.5, 2.6, o.g === 'f' ? 'rgba(220,90,90,0.13)' : 'rgba(200,90,80,0.07)');
    ell(ctx, 39.5, 48, 2.5, 1.2, 'rgba(255,240,225,0.14)', -0.4);
    if (o.age === 'o') {
      ctx.strokeStyle = rgba(shade(sk, -0.4), 0.38); ctx.lineWidth = 0.5;
      [[42, 31], [44, 33]].forEach((q) => { ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.quadraticCurveTo(50, q[1] - 1, 58, q[1]); ctx.stroke(); });
      ctx.beginPath(); ctx.moveTo(46, 51.5); ctx.quadraticCurveTo(44.2, 55, 45, 58.5); ctx.moveTo(54, 51.5); ctx.quadraticCurveTo(55.8, 55, 55, 58.5); ctx.stroke();
      [[37.5, 43], [62.5, 43]].forEach((q) => { const d = q[0] < 50 ? -1 : 1; ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[0] + d * 1.6, q[1] - 0.8); ctx.moveTo(q[0], q[1] + 1); ctx.lineTo(q[0] + d * 1.7, q[1] + 1.2); ctx.stroke(); });
    }
    if (o.ex.warpaint) { ctx.fillStyle = 'rgba(40,80,170,0.55)'; ctx.beginPath(); ctx.moveTo(36, 45); ctx.lineTo(47, 47); ctx.lineTo(47, 49); ctx.lineTo(36, 48.5); ctx.fill(); ctx.beginPath(); ctx.moveTo(64, 45); ctx.lineTo(53, 47); ctx.lineTo(53, 49); ctx.lineTo(64, 48.5); ctx.fill(); }
    if (o.ex.scar) { ctx.strokeStyle = 'rgba(150,60,55,0.65)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(59, 37); ctx.lineTo(62, 49); ctx.stroke(); ctx.lineWidth = 0.4; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(59.6 + i * 0.7, 39 + i * 2.6); ctx.lineTo(61.4 + i * 0.7, 38.6 + i * 2.6); ctx.stroke(); } }
    ctx.restore();
  }
  function eye(ctx, o, x, st, side) {
    const y = 44, w = o.g === 'f' ? 4.3 : 4.0, top = o.g === 'f' ? 3.1 : 2.6, bot = 2.2;
    const shape = () => { ctx.beginPath(); ctx.moveTo(x - w, y); ctx.bezierCurveTo(x - w * 0.5, y - top, x + w * 0.4, y - top - 0.2, x + w, y - 0.3); ctx.bezierCurveTo(x + w * 0.4, y + bot, x - w * 0.5, y + bot, x - w, y); ctx.closePath(); };
    ctx.save(); shape(); ctx.clip();
    ctx.fillStyle = '#f2ece4'; ctx.fillRect(x - w - 1, y - 5, w * 2 + 2, 10);
    ctx.fillStyle = 'rgba(120,80,70,0.25)'; ctx.fillRect(x - w - 1, y - 5, w * 2 + 2, 1.8 + 2.6); // тень века
    const ix = x + (st.lx || 0) * 1.3, iy = y + 0.1 + (st.ly || 0) * 0.7;
    ctx.fillStyle = rad(ctx, ix - 0.3, iy - 0.3, 0.2, 2.5, [[0, shade(o.eye, 0.45)], [0.6, o.eye], [1, shade(o.eye, -0.45)]]);
    ctx.beginPath(); ctx.arc(ix, iy, 2.35, 0, TAU); ctx.fill();
    ctx.strokeStyle = shade(o.eye, -0.6); ctx.lineWidth = 0.3; ctx.stroke();
    ell(ctx, ix, iy, 1.05, 1.05, '#0d0907');
    ell(ctx, ix - 0.8, iy - 0.9, 0.6, 0.55, 'rgba(255,255,255,0.95)');
    ell(ctx, ix + 0.9, iy + 0.8, 0.3, 0.3, 'rgba(255,255,255,0.5)');
    // моргание: верхнее веко опускается
    const b = st.blink || 0;
    if (b > 0) {
      ctx.fillStyle = shade(o.skin, -0.08);
      ctx.fillRect(x - w - 1, y - 5, w * 2 + 2, 5 - top * 0.2 + (top + bot) * b);
    }
    ctx.restore();
    // верхнее веко и ресницы
    const lidY = (k) => y - top * (1 - b) + (bot) * b * 0.7;
    ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = o.g === 'f' ? 1.0 : 0.8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - w, y); ctx.bezierCurveTo(x - w * 0.5, lidY() , x + w * 0.4, lidY() - 0.2, x + w, y - 0.3); ctx.stroke();
    if (o.g === 'f') { ctx.lineWidth = 0.35; for (let i = 0; i < 3; i++) { const k = 0.55 + i * 0.17; const px = x + side * (w * 2 * k - w), py = lidY() + 0.3; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + side * 0.7, py - 0.9); ctx.stroke(); } ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x + side * w, y - 0.3); ctx.lineTo(x + side * (w + 1.1), y - 1.1); ctx.stroke(); }
    // складка века и нижнее веко
    ctx.strokeStyle = rgba(shade(o.skin, -0.4), 0.45); ctx.lineWidth = 0.45;
    ctx.beginPath(); ctx.moveTo(x - w * 0.8, y - top - 0.6); ctx.quadraticCurveTo(x, y - top - 2, x + w * 0.85, y - top - 0.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - w * 0.7, y + bot * 0.75); ctx.quadraticCurveTo(x, y + bot + 0.6, x + w * 0.8, y + bot * 0.55); ctx.stroke();
  }
  function brows(ctx, o, st) {
    const lift = (st.brow || 0) * 0.8;
    const lw = o.g === 'f' ? 0.9 : 1.5;
    [[1, -1], [-1, 1]].forEach((d) => {
      const side = d[0]; // 1 — левая (x<50)
      const xi = 50 - side * 2.6, xo = 50 - side * 10.8, xp = 50 - side * 7.2;
      ctx.strokeStyle = o.brow; ctx.lineWidth = lw; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(xi, 39.6 - lift * 0.5); ctx.quadraticCurveTo(xp, 36.6 - lift + (o.g === 'f' ? -0.6 : 0), xo, 39.2 - lift * 0.5); ctx.stroke();
      ctx.strokeStyle = shade(o.brow, 0.25); ctx.lineWidth = 0.35;
      for (let i = 0; i < 6; i++) { const k = i / 5; const px = xi + (xo - xi) * k, py = 39.4 - Math.sin(k * Math.PI) * 2.6 - lift * 0.7; ctx.beginPath(); ctx.moveTo(px, py + 0.4); ctx.lineTo(px - side * 0.9, py - 0.4); ctx.stroke(); }
    });
  }
  function nose(ctx, o) {
    const sk = o.skin;
    ctx.strokeStyle = 'rgba(90,45,30,0.32)'; ctx.lineWidth = 0.8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(51.4, 43.5); ctx.quadraticCurveTo(52.5, 49.5, 52.8, 52.2); ctx.stroke();
    ell(ctx, 47.5, 53.1, 1.7, 1.15, shade(sk, -0.1)); ell(ctx, 52.6, 53.1, 1.7, 1.15, shade(sk, -0.18));
    ell(ctx, 50, 52.5, 2.3, 1.75, shade(sk, 0.03));
    ell(ctx, 49.4, 51.9, 0.9, 0.6, 'rgba(255,255,255,0.28)');
    ell(ctx, 48.4, 53.95, 0.85, 0.45, 'rgba(50,20,15,0.6)', 0.2); ell(ctx, 51.7, 53.95, 0.85, 0.45, 'rgba(50,20,15,0.6)', -0.2);
    ctx.strokeStyle = 'rgba(255,248,240,0.3)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(49.4, 44.5); ctx.lineTo(49.5, 50.5); ctx.stroke();
  }
  function mouth(ctx, o, st) {
    const f = o.g === 'f';
    const lip = f ? '#c04a58' : shade(mix(o.skin, '#b5574f', 0.55), -0.08);
    const sm = st.smile || 0, open = st.talk || 0;
    // носогубная ямка
    ctx.fillStyle = 'rgba(90,45,30,0.12)'; ctx.beginPath(); ctx.ellipse(50, 55.6, 1.1, 1.1, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = shade(lip, 0.05);
    ctx.beginPath(); ctx.moveTo(45.4, 57.6 - sm); ctx.quadraticCurveTo(47.8, 56.3, 50, 57.0); ctx.quadraticCurveTo(52.2, 56.3, 54.6, 57.6 - sm); ctx.quadraticCurveTo(50, 58.1, 45.4, 57.6 - sm); ctx.fill();
    ctx.fillStyle = lip;
    ctx.beginPath(); ctx.moveTo(45.8, 57.8 - sm); ctx.quadraticCurveTo(50, 58 + open, 54.2, 57.8 - sm); ctx.quadraticCurveTo(50, 61.2 + (f ? 0.4 : 0) + open, 45.8, 57.8 - sm); ctx.fill();
    if (open > 0.2) { ctx.fillStyle = '#3a1a14'; ctx.beginPath(); ctx.ellipse(50, 58.2 + open * 0.5, 3, open * 0.7, 0, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = 'rgba(60,20,15,0.65)'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(45.4, 57.6 - sm); ctx.quadraticCurveTo(50, 58.2, 54.6, 57.6 - sm); ctx.stroke();
    ell(ctx, 50.6, 59.4 + open, 1.6, 0.5, 'rgba(255,255,255,' + (f ? 0.35 : 0.18) + ')');
    ctx.fillStyle = 'rgba(90,45,30,0.14)'; ctx.beginPath(); ctx.ellipse(50, 61.6, 2.6, 0.9, 0, 0, TAU); ctx.fill();
  }
  function beard(ctx, o) {
    const b = o.beard; if (!b) return;
    const h = o.age === 'o' ? mix(o.hair, '#d8d6d0', 0.5) : o.hair;
    ctx.save();
    if (b === 'stubble') {
      facePath(ctx, o); ctx.clip();
      ctx.fillStyle = rgba(shade(h, -0.1), 0.28);
      ctx.beginPath(); ctx.moveTo(35, 47); ctx.quadraticCurveTo(37, 62, 50, 65); ctx.quadraticCurveTo(63, 62, 65, 47); ctx.lineTo(62, 55); ctx.quadraticCurveTo(50, 53.5, 38, 55); ctx.closePath(); ctx.fill();
      ctx.fillStyle = rgba(shade(h, -0.1), 0.2); ctx.fillRect(45, 55, 10, 1.6);
      ctx.restore(); return;
    }
    const len = b === 'long' ? 84 : b === 'full' ? 72 : b === 'braided' ? 74 : b === 'short' ? 66.5 : b === 'goatee_long' ? 78 : 0;
    const mustache = () => {
      const droop = b === 'mustache_long' || b === 'goatee_long' ? 1 : 0;
      ctx.fillStyle = lin(ctx, 44, 54, 56, 58, [[0, shade(h, 0.1)], [1, shade(h, -0.2)]]);
      ctx.beginPath(); ctx.moveTo(50, 55.2); ctx.quadraticCurveTo(46, 54.6, 44.2, 57.4 + droop * 2); ctx.quadraticCurveTo(43.4, 59 + droop * 6, 42.6 + droop * 0.4, 60 + droop * 9);
      ctx.quadraticCurveTo(45.5, 58, 50, 57.2); ctx.quadraticCurveTo(54.5, 58, 57.4 - droop * 0.4, 60 + droop * 9); ctx.quadraticCurveTo(56.6, 59 + droop * 6, 55.8, 57.4 + droop * 2); ctx.quadraticCurveTo(54, 54.6, 50, 55.2); ctx.fill();
    };
    if (b === 'mustache' || b === 'mustache_long') { mustache(); ctx.restore(); return; }
    if (b === 'goatee_long') {
      ctx.fillStyle = lin(ctx, 46, 60, 54, 78, [[0, h], [1, shade(h, -0.2)]]);
      ctx.beginPath(); ctx.moveTo(46.2, 61); ctx.quadraticCurveTo(47, 70, 50, len); ctx.quadraticCurveTo(53, 70, 53.8, 61); ctx.quadraticCurveTo(50, 63.5, 46.2, 61); ctx.fill();
      strands(ctx, h, [[48, 62, 48.5, 70, 49.6, len - 1], [50, 63, 50, 70, 50, len], [52, 62, 51.5, 70, 50.4, len - 1]], 0.4);
      mustache(); ctx.restore(); return;
    }
    // полная борода
    ctx.fillStyle = lin(ctx, 36, 50, 64, len, [[0, shade(h, 0.08)], [0.6, h], [1, shade(h, -0.25)]]);
    ctx.beginPath();
    ctx.moveTo(35.6, 46.5);
    ctx.bezierCurveTo(35.8, 55, 38.5, 62, 43, len - 6);
    ctx.quadraticCurveTo(50, len + 2, 57, len - 6);
    ctx.bezierCurveTo(61.5, 62, 64.2, 55, 64.4, 46.5);
    ctx.quadraticCurveTo(63, 52, 60.5, 54.4); ctx.quadraticCurveTo(57.5, 56.4, 55, 56.6); ctx.quadraticCurveTo(50, 61.6, 45, 56.6); ctx.quadraticCurveTo(42.5, 56.4, 39.5, 54.4); ctx.quadraticCurveTo(37, 52, 35.6, 46.5); ctx.closePath();
    ctx.fill();
    const L = [];
    for (let i = 0; i < 18; i++) { const x = 38 + i * 24 / 17; L.push([x, 55 + Math.abs(x - 50) * -0.15 + 2, x + (x - 50) * 0.08, (len + 58) / 2, 50 + (x - 50) * 0.55, len - 2 - Math.abs(x - 50) * 0.35]); }
    strands(ctx, h, L, 0.45);
    if (b === 'braided') {
      [[46.5], [53.5]].forEach((q) => { for (let i = 0; i < 5; i++) ell(ctx, q[0], len - 4 + i * 2.8, 1.5, 1.4, i % 2 ? shade(h, 0.12) : shade(h, -0.12)); ell(ctx, q[0], len + 10, 1.1, 0.9, '#a7adb3'); });
    }
    // губы видны
    mustache();
    ctx.restore();
  }

  /* ------------------------------ головные уборы ------------------------------ */
  function crestArc(ctx, col, transverse) {
    ctx.fillStyle = lin(ctx, 30, 10, 70, 24, [[0, shade(col, 0.2)], [1, shade(col, -0.25)]]);
    if (transverse) { ctx.beginPath(); ctx.moveTo(30, 22); ctx.quadraticCurveTo(50, 2, 70, 22); ctx.quadraticCurveTo(50, 14, 30, 22); ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(44, 21); ctx.bezierCurveTo(42, 6, 58, 2, 70, 14); ctx.bezierCurveTo(66, 11, 60, 10, 56, 21); ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 0.4;
    for (let i = 0; i < 9; i++) { ctx.beginPath(); if (transverse) { ctx.moveTo(32 + i * 4.5, 21); ctx.lineTo(34 + i * 4, 10 + Math.abs(i - 4) * 1.6); } else { ctx.moveTo(46 + i * 1.2, 20); ctx.lineTo(47 + i * 2.6, 7 + i * 0.6); } ctx.stroke(); }
  }
  function helmetDome(ctx, base, y0, cheek) {
    ctx.fillStyle = metalGrad(ctx, 32, 18, 68, 34, base);
    ctx.beginPath(); ctx.moveTo(33.5, y0); ctx.bezierCurveTo(32.5, 18, 67.5, 18, 66.5, y0); ctx.quadraticCurveTo(50, y0 - 2.4, 33.5, y0); ctx.fill();
    ctx.strokeStyle = shade(base, -0.45); ctx.lineWidth = 0.6; ctx.stroke();
    ell(ctx, 43, 24, 4.5, 2, 'rgba(255,255,255,0.35)', -0.4);
    if (cheek) {
      ctx.fillStyle = metalGrad(ctx, 33, y0, 40, y0 + 20, base);
      ctx.beginPath(); ctx.moveTo(33.4, y0 - 1); ctx.lineTo(33, y0 + 12); ctx.quadraticCurveTo(35, y0 + 18, 39, y0 + 19); ctx.quadraticCurveTo(38, y0 + 10, 38.5, y0 - 0.5); ctx.fill();
      ctx.fillStyle = metalGrad(ctx, 60, y0, 67, y0 + 20, base);
      ctx.beginPath(); ctx.moveTo(66.6, y0 - 1); ctx.lineTo(67, y0 + 12); ctx.quadraticCurveTo(65, y0 + 18, 61, y0 + 19); ctx.quadraticCurveTo(62, y0 + 10, 61.5, y0 - 0.5); ctx.fill();
    }
  }
  function rivets(ctx, list, col) { list.forEach((q) => { ell(ctx, q[0], q[1], 0.6, 0.6, shade(col, -0.4)); ell(ctx, q[0] - 0.15, q[1] - 0.15, 0.3, 0.3, 'rgba(255,255,255,0.7)'); }); }
  function headgear(ctx, o, st) {
    const sw = Math.sin((st.t || 0) * 1.6) * 0.8;
    switch (o.head) {
      case 'laurel': {
        ctx.strokeStyle = '#8a7a2a'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.ellipse(50, 30.5, 16, 4.2, 0, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();
        for (let i = 0; i < 14; i++) { const a = Math.PI * 0.98 + i / 13 * Math.PI * 1.04; const x = 50 + Math.cos(a) * 16, y = 30.5 + Math.sin(a) * 4.2; ell(ctx, x, y - 1, 2.1, 0.9, i % 2 ? '#e3c25a' : '#c9a227', a + 0.6); }
        break;
      }
      case 'crown': case 'coif_crown': {
        const y = 28;
        ctx.fillStyle = metalGrad(ctx, 34, 18, 66, 32, GOLD);
        ctx.beginPath(); ctx.moveTo(34.5, y + 3); ctx.lineTo(34.5, y - 3);
        for (let i = 0; i <= 6; i++) { const x = 34.5 + i * 31 / 6; ctx.lineTo(x - 2.5, y - 3 - (i % 2 ? 0 : 0)); ctx.lineTo(x, y - (i % 2 ? 7 : 10)); ctx.lineTo(x + 2.5, y - 3); }
        ctx.lineTo(65.5, y + 3); ctx.quadraticCurveTo(50, y + 1, 34.5, y + 3); ctx.fill();
        ctx.strokeStyle = '#7a5a10'; ctx.lineWidth = 0.4; ctx.stroke();
        for (let i = 0; i <= 6; i += 2) ell(ctx, 34.5 + i * 31 / 6, y - 9.5, 1.1, 1.1, '#fff2c0');
        [[41, '#c0392b'], [50, '#2e86c1'], [59, '#27ae60']].forEach((q) => { ell(ctx, q[0], y + 0.3, 1.5, 1.2, q[1]); ell(ctx, q[0] - 0.4, y - 0.1, 0.5, 0.4, 'rgba(255,255,255,0.8)'); });
        break;
      }
      case 'circlet': case 'veil': case 'flowers': {
        if (o.head === 'veil') {
          ctx.fillStyle = 'rgba(245,242,235,0.92)';
          ctx.beginPath(); ctx.moveTo(33, 30); ctx.bezierCurveTo(32, 18, 68, 18, 67, 30); ctx.bezierCurveTo(70, 46, 74 + sw, 66, 76 + sw, 82); ctx.lineTo(68, 80); ctx.quadraticCurveTo(66, 56, 64, 40); ctx.lineTo(36, 40); ctx.quadraticCurveTo(34, 56, 32, 80); ctx.lineTo(24 + sw, 82); ctx.bezierCurveTo(26 + sw, 66, 30, 46, 33, 30); ctx.fill();
          ctx.strokeStyle = 'rgba(160,150,140,0.5)'; ctx.lineWidth = 0.4; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(34 - i, 40 + i * 6); ctx.quadraticCurveTo(30 - i, 60, 28 - i + sw, 80); ctx.stroke(); ctx.beginPath(); ctx.moveTo(66 + i, 40 + i * 6); ctx.quadraticCurveTo(70 + i, 60, 72 + i + sw, 80); ctx.stroke(); }
        }
        if (o.head === 'flowers') {
          for (let i = 0; i < 9; i++) { const a = Math.PI * 1.05 + i / 8 * Math.PI * 0.9; const x = 50 + Math.cos(a) * 15.5, y = 30 + Math.sin(a) * 6; ['#e86a8a', '#f3efe4', '#f1c40f'].forEach((c2, k) => { if (k === i % 3) { for (let p = 0; p < 5; p++) ell(ctx, x + Math.cos(p * 1.26) * 1.4, y + Math.sin(p * 1.26) * 1.4, 1.1, 1.1, c2); ell(ctx, x, y, 0.7, 0.7, '#e0a020'); } }); ell(ctx, x + 2, y + 1, 1.4, 0.6, '#4f8a3a', a); }
          break;
        }
        ctx.strokeStyle = metalGrad(ctx, 34, 30, 66, 33, GOLD); ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(34.6, 33); ctx.quadraticCurveTo(50, 28.6, 65.4, 33); ctx.stroke();
        ell(ctx, 50, 30.4, 1.8, 1.5, '#2e86c1'); ell(ctx, 49.5, 29.9, 0.6, 0.5, 'rgba(255,255,255,0.8)');
        break;
      }
      case 'diadem': case 'tiara': case 'phoenix': {
        const tall = o.head !== 'diadem';
        ctx.fillStyle = metalGrad(ctx, 36, 20, 64, 32, GOLD);
        ctx.beginPath(); ctx.moveTo(36, 31.5); ctx.quadraticCurveTo(50, 27, 64, 31.5); ctx.lineTo(63, tall ? 26 : 29); ctx.quadraticCurveTo(57, tall ? 18 : 25.5, 50, tall ? 15 : 24.5); ctx.quadraticCurveTo(43, tall ? 18 : 25.5, 37, tall ? 26 : 29); ctx.closePath(); ctx.fill();
        for (let i = 0; i < 9; i++) ell(ctx, 38 + i * 3, 30.4 - Math.sin(i / 8 * Math.PI) * 1.4, 0.75, 0.75, '#f6f1e6');
        ell(ctx, 50, tall ? 21 : 27, 1.8, 2.2, o.head === 'phoenix' ? '#c0392b' : '#8e44ad'); ell(ctx, 49.4, tall ? 20.3 : 26.4, 0.6, 0.6, 'rgba(255,255,255,0.8)');
        if (tall) for (let i = 0; i < 2; i++) { const x = i ? 63 : 37; for (let k = 0; k < 4; k++) ell(ctx, x + (i ? 1 : -1) * 0.4 * k, 33 + k * 2.4 + Math.sin((st.t || 0) * 2 + k) * 0.3, 0.7, 0.9, k === 3 ? '#c0392b' : '#f6f1e6'); }
        if (o.head === 'phoenix') {
          ctx.strokeStyle = GOLD; ctx.lineWidth = 0.8;
          [[-1], [1]].forEach((d) => { ctx.beginPath(); ctx.moveTo(50 + d[0] * 6, 20); ctx.bezierCurveTo(50 + d[0] * 14, 12, 50 + d[0] * 18, 16, 50 + d[0] * 20, 22); ctx.stroke(); for (let k = 0; k < 3; k++) ell(ctx, 50 + d[0] * (12 + k * 3), 15 + k * 2.4, 1.2, 0.7, k % 2 ? '#c0392b' : GOLD, d[0] * 0.5); });
        }
        break;
      }
      case 'helm_roman': case 'helm_corinthian': case 'helm_centurion': case 'helm_greek': {
        const base = o.head === 'helm_roman' || o.head === 'helm_centurion' ? '#b5b8bc' : BRONZE;
        if (o.head === 'helm_corinthian') {
          // шлем поднят на макушку
          ctx.fillStyle = metalGrad(ctx, 34, 10, 66, 28, base);
          ctx.beginPath(); ctx.moveTo(34, 29); ctx.bezierCurveTo(33, 12, 67, 12, 66, 29); ctx.lineTo(63, 31); ctx.lineTo(58, 27); ctx.lineTo(42, 27); ctx.lineTo(37, 31); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#1a120c'; ctx.beginPath(); ctx.ellipse(44, 25.5, 3.4, 1.2, 0.1, 0, TAU); ctx.ellipse(56, 25.5, 3.4, 1.2, -0.1, 0, TAU); ctx.fill();
          ctx.fillStyle = metalGrad(ctx, 48, 24, 52, 32, base); ctx.fillRect(48.8, 24, 2.4, 6);
          ell(ctx, 42, 17, 4, 1.6, 'rgba(255,255,255,0.35)', -0.3);
          crestArc(ctx, '#b8322a', false);
          break;
        }
        helmetDome(ctx, base, 31.5, true);
        ctx.fillStyle = metalGrad(ctx, 34, 30, 66, 34, base); ctx.beginPath(); ctx.moveTo(33.4, 31.6); ctx.quadraticCurveTo(50, 28.6, 66.6, 31.6); ctx.lineTo(66.6, 33.4); ctx.quadraticCurveTo(50, 30.4, 33.4, 33.4); ctx.fill();
        rivets(ctx, [[36, 33], [64, 33], [36.2, 40], [63.8, 40]], base);
        crestArc(ctx, o.head === 'helm_greek' ? '#2e6a8a' : '#b8322a', o.head === 'helm_centurion');
        break;
      }
      case 'helm_nasal': case 'helm_norse': case 'turban_helm': {
        const base = '#9aa3ad';
        if (o.head === 'turban_helm') {
          ctx.fillStyle = lin(ctx, 34, 26, 66, 34, [[0, '#f3efe4'], [1, '#c9c2b4']]);
          ctx.beginPath(); ctx.ellipse(50, 31, 17.5, 4.6, 0, 0, TAU); ctx.fill();
          ctx.strokeStyle = 'rgba(120,110,100,0.5)'; ctx.lineWidth = 0.5; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(33 + i * 2, 31 + i * 0.6); ctx.quadraticCurveTo(50, 28 + i * 0.8, 67 - i * 2, 31 + i * 0.6); ctx.stroke(); }
        }
        ctx.fillStyle = metalGrad(ctx, 34, 12, 66, 32, base);
        ctx.beginPath(); ctx.moveTo(34, 31.5);
        if (o.head === 'helm_norse') ctx.bezierCurveTo(33, 16, 67, 16, 66, 31.5);
        else { ctx.quadraticCurveTo(36, 18, 50, o.head === 'turban_helm' ? 9 : 13); ctx.quadraticCurveTo(64, 18, 66, 31.5); }
        ctx.quadraticCurveTo(50, 29.5, 34, 31.5); ctx.fill();
        ctx.strokeStyle = shade(base, -0.5); ctx.lineWidth = 0.5; ctx.stroke();
        ell(ctx, 43, 22, 3.6, 1.8, 'rgba(255,255,255,0.4)', -0.5);
        // обод и наносник
        ctx.fillStyle = metalGrad(ctx, 34, 30, 66, 34, shade(base, -0.1)); ctx.beginPath(); ctx.moveTo(33.6, 31.5); ctx.quadraticCurveTo(50, 28.8, 66.4, 31.5); ctx.lineTo(66.4, 33.5); ctx.quadraticCurveTo(50, 30.8, 33.6, 33.5); ctx.fill();
        if (o.head !== 'turban_helm') { ctx.fillStyle = metalGrad(ctx, 48.5, 30, 51.5, 46, base); ctx.beginPath(); ctx.moveTo(48.6, 31); ctx.lineTo(51.4, 31); ctx.lineTo(51, 47); ctx.lineTo(50, 48.2); ctx.lineTo(49, 47); ctx.closePath(); ctx.fill(); }
        if (o.head === 'helm_norse') { ctx.strokeStyle = metalGrad(ctx, 36, 36, 64, 46, base); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.ellipse(43.5, 44, 5.2, 4, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); ctx.beginPath(); ctx.ellipse(56.5, 44, 5.2, 4, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); ctx.fillStyle = metalGrad(ctx, 48, 20, 52, 31, base); ctx.fillRect(49, 19, 2, 12); }
        rivets(ctx, [[37, 32.6], [43, 31.2], [57, 31.2], [63, 32.6]], base);
        break;
      }
      case 'helm_plume': case 'helm_asian': {
        const base = o.head === 'helm_asian' ? '#7a6a52' : '#a7adb3';
        if (o.head === 'helm_asian') {
          // нашейник-бармица из пластин
          ctx.fillStyle = shade(o.main, -0.15);
          ctx.beginPath(); ctx.moveTo(33, 32); ctx.lineTo(29, 52); ctx.quadraticCurveTo(33, 54, 37, 52); ctx.lineTo(36.5, 33); ctx.moveTo(67, 32); ctx.lineTo(71, 52); ctx.quadraticCurveTo(67, 54, 63, 52); ctx.lineTo(63.5, 33); ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 0.4; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(30.5, 36 + i * 3.4); ctx.lineTo(36.6, 36 + i * 3.4); ctx.moveTo(63.4, 36 + i * 3.4); ctx.lineTo(69.5, 36 + i * 3.4); ctx.stroke(); }
        }
        helmetDome(ctx, base, 32, o.head === 'helm_plume');
        if (o.head === 'helm_asian') {
          ctx.fillStyle = metalGrad(ctx, 47, 6, 53, 20, GOLD); ctx.beginPath(); ctx.moveTo(48.6, 20); ctx.lineTo(50, 7); ctx.lineTo(51.4, 20); ctx.fill();
          ctx.fillStyle = '#b8322a'; ctx.beginPath(); ctx.moveTo(50, 12); ctx.quadraticCurveTo(44 + sw, 8, 41 + sw * 2, 2); ctx.quadraticCurveTo(48, 6, 50, 9); ctx.fill();
          ctx.fillStyle = metalGrad(ctx, 34, 31, 66, 34, GOLD); ctx.beginPath(); ctx.moveTo(33.4, 32); ctx.quadraticCurveTo(50, 29, 66.6, 32); ctx.lineTo(66.6, 33.6); ctx.quadraticCurveTo(50, 30.6, 33.4, 33.6); ctx.fill();
        } else {
          ctx.fillStyle = '#e8e2d6'; ctx.beginPath(); ctx.moveTo(50, 19); ctx.bezierCurveTo(56 + sw, 8, 66 + sw, 6, 72 + sw * 2, 12); ctx.bezierCurveTo(64, 10, 58, 14, 52, 21); ctx.fill();
          ctx.fillStyle = metalGrad(ctx, 48, 18, 52, 22, GOLD); ctx.fillRect(48.5, 18, 3, 3);
          rivets(ctx, [[36, 33.5], [64, 33.5]], base);
        }
        break;
      }
      case 'kabuto': case 'kabuto_mane': {
        const base = '#2a2420';
        if (o.head === 'kabuto_mane' && st.maneFront) {
          ctx.fillStyle = '#f2efe8';
          ctx.beginPath(); ctx.moveTo(36, 26); ctx.bezierCurveTo(22 + sw, 34, 18 + sw * 2, 60, 20 + sw * 2, 86); ctx.lineTo(80 + sw * 2, 86); ctx.bezierCurveTo(82 + sw * 2, 60, 78 + sw, 34, 64, 26); ctx.closePath(); ctx.fill();
          strands(ctx, '#e0ddd5', Array.from({ length: 16 }, (_, i) => { const x = 24 + i * 3.6; return [50 + (x - 50) * 0.4, 28, x + sw, 56, x + sw * 2, 85]; }), 0.6);
        }
        helmetDome(ctx, base, 31, false);
        ctx.strokeStyle = 'rgba(200,170,90,0.6)'; ctx.lineWidth = 0.4; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(36 + i * 4.6, 31); ctx.quadraticCurveTo(43 + i * 1.2, 21, 50, 19); ctx.stroke(); }
        // кувагата — рога
        ctx.fillStyle = metalGrad(ctx, 36, 6, 64, 28, GOLD);
        ctx.beginPath(); ctx.moveTo(48, 27); ctx.bezierCurveTo(42, 22, 36, 14, 34, 4); ctx.bezierCurveTo(39, 12, 44, 18, 50, 23); ctx.bezierCurveTo(56, 18, 61, 12, 66, 4); ctx.bezierCurveTo(64, 14, 58, 22, 52, 27); ctx.closePath(); ctx.fill();
        ell(ctx, 50, 26.5, 2.4, 2.4, GOLD); ell(ctx, 50, 26.5, 1.2, 1.2, o.main);
        break;
      }
      case 'turban': case 'turban_crown': {
        const big = o.head === 'turban';
        const col = big ? '#f3efe4' : '#e8a917';
        ctx.fillStyle = lin(ctx, 32, 14, 68, 34, [[0, shade(col, 0.1)], [1, shade(col, -0.2)]]);
        ctx.beginPath(); ctx.moveTo(33, 33); ctx.bezierCurveTo(28, 20, 36, big ? 6 : 12, 50, big ? 5 : 11); ctx.bezierCurveTo(64, big ? 6 : 12, 72, 20, 67, 33); ctx.quadraticCurveTo(50, 29, 33, 33); ctx.fill();
        ctx.strokeStyle = rgba(shade(col, -0.45), 0.5); ctx.lineWidth = 0.6;
        for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(32 + i * 0.8, 30 - i * 3.6); ctx.quadraticCurveTo(50, 22 - i * 3.6 + 7, 68 - i * 0.8, 30 - i * 3.6 + (i % 2 ? 2 : -1)); ctx.stroke(); }
        if (big && o.civ === 'ottoman') { ctx.fillStyle = '#b8322a'; ctx.beginPath(); ctx.ellipse(50, 10, 5, 4, 0, Math.PI, 0); ctx.fill(); }
        ell(ctx, 50, 24, 2.4, 2.8, '#c0392b'); ctx.strokeStyle = GOLD; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(50, 24, 2.8, 3.2, 0, 0, TAU); ctx.stroke();
        ctx.fillStyle = '#f6f1e6'; ctx.beginPath(); ctx.moveTo(50, 21); ctx.bezierCurveTo(52 + sw, 14, 56 + sw, 8, 54 + sw * 2, 2); ctx.bezierCurveTo(52, 9, 50, 14, 49, 21); ctx.fill();
        break;
      }
      case 'khepresh': case 'egypt_crown': {
        if (o.head === 'khepresh') {
          ctx.fillStyle = lin(ctx, 34, 8, 66, 34, [[0, '#4a7ac0'], [1, '#1f3f7a']]);
          ctx.beginPath(); ctx.moveTo(34, 34); ctx.bezierCurveTo(30, 22, 34, 8, 50, 6); ctx.bezierCurveTo(66, 8, 72, 18, 66, 34); ctx.quadraticCurveTo(50, 30, 34, 34); ctx.fill();
          for (let i = 0; i < 26; i++) ell(ctx, 37 + (i * 7.3 % 26), 12 + (i * 5.1 % 19), 0.6, 0.6, '#e8c547');
          ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(34, 34); ctx.quadraticCurveTo(50, 30, 66, 34); ctx.lineTo(66, 32); ctx.quadraticCurveTo(50, 28, 34, 32); ctx.fill();
        } else {
          ctx.fillStyle = metalGrad(ctx, 34, 26, 66, 33, GOLD);
          ctx.beginPath(); ctx.moveTo(33.5, 33); ctx.quadraticCurveTo(50, 27.5, 66.5, 33); ctx.lineTo(66.5, 30); ctx.quadraticCurveTo(50, 24.5, 33.5, 30); ctx.fill();
          ctx.strokeStyle = '#1f6a7a'; ctx.lineWidth = 0.6; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(35.5 + i * 3.6, 30); ctx.lineTo(35.5 + i * 3.6, 32.4); ctx.stroke(); }
          // солнечный диск с рогами
          ctx.strokeStyle = GOLD; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(42, 26); ctx.quadraticCurveTo(40, 16, 46, 12); ctx.moveTo(58, 26); ctx.quadraticCurveTo(60, 16, 54, 12); ctx.stroke();
          ell(ctx, 50, 17, 5, 5, '#c0392b'); ctx.strokeStyle = GOLD; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(50, 17, 5, 0, TAU); ctx.stroke();
        }
        // урей (кобра)
        ctx.fillStyle = metalGrad(ctx, 47, 24, 53, 34, GOLD); ctx.beginPath(); ctx.moveTo(48.5, 32); ctx.quadraticCurveTo(47, 27, 50, 24.5); ctx.quadraticCurveTo(53, 27, 51.5, 32); ctx.fill();
        ell(ctx, 50, 26.5, 0.6, 0.6, '#c0392b');
        break;
      }
      case 'fur_hat': {
        ctx.fillStyle = lin(ctx, 36, 8, 64, 26, [[0, shade(o.main, 0.15)], [1, shade(o.main, -0.2)]]);
        ctx.beginPath(); ctx.moveTo(37, 26); ctx.quadraticCurveTo(40, 8, 50, 6); ctx.quadraticCurveTo(60, 8, 63, 26); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = GOLD; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(50, 6); ctx.lineTo(50, 25); ctx.stroke();
        ell(ctx, 50, 5.5, 1.4, 1.4, GOLD);
        for (let i = 0; i < 16; i++) { const x = 32.5 + i * 2.33; ell(ctx, x, 29 - Math.sin(i / 15 * Math.PI) * 2.6, 2.6, 3.2, i % 2 ? '#8a6a48' : '#a8865e'); }
        ctx.fillStyle = 'rgba(60,40,25,0.25)'; ctx.beginPath(); ctx.ellipse(50, 31.5, 17, 2.2, 0, 0, Math.PI); ctx.fill();
        break;
      }
      case 'guan': case 'guan_feather': case 'headscarf': {
        if (o.head === 'headscarf') {
          ctx.fillStyle = lin(ctx, 34, 14, 66, 32, [[0, '#4f9a5a'], [1, '#2a5a32']]);
          ctx.beginPath(); ctx.moveTo(34, 32); ctx.bezierCurveTo(32, 16, 68, 16, 66, 32); ctx.quadraticCurveTo(50, 28, 34, 32); ctx.fill();
          ctx.beginPath(); ctx.moveTo(62, 24); ctx.quadraticCurveTo(72 + sw, 30, 74 + sw * 2, 42); ctx.lineTo(70 + sw * 2, 40); ctx.quadraticCurveTo(68, 30, 60, 26); ctx.fill();
          break;
        }
        ctx.fillStyle = metalGrad(ctx, 45, 12, 55, 22, o.head === 'guan' ? '#2a2a2a' : GOLD);
        ctx.beginPath(); ctx.moveTo(44, 22); ctx.lineTo(45, 13); ctx.quadraticCurveTo(50, 10.5, 55, 13); ctx.lineTo(56, 22); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = GOLD; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(41, 17.5); ctx.lineTo(59, 17.5); ctx.stroke(); ell(ctx, 41, 17.5, 0.9, 0.9, GOLD); ell(ctx, 59, 17.5, 0.9, 0.9, GOLD);
        if (o.head === 'guan_feather') {
          [[-1], [1]].forEach((d) => {
            ctx.fillStyle = lin(ctx, 50, 0, 50 + d[0] * 34, 10, [[0, '#8a5a24'], [0.5, '#c99a4a'], [1, '#6a3a14']]);
            ctx.beginPath(); ctx.moveTo(50 + d[0] * 2, 14); ctx.bezierCurveTo(50 + d[0] * 9, -3.5, 50 + d[0] * 26 + sw, -5.5, 50 + d[0] * 35 + sw * 2, 9);
            ctx.bezierCurveTo(50 + d[0] * 26 + sw, -1.5, 50 + d[0] * 11, 0.5, 50 + d[0] * 4, 14.5); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = 'rgba(40,20,5,0.55)'; ctx.lineWidth = 0.35; for (let k = 1; k < 14; k++) { const tt = k / 14; const x = 50 + d[0] * (3 + tt * 31) + sw * tt * 2, y = 13.5 - Math.sin(tt * Math.PI * 0.9) * 15 + tt * 6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + d[0] * 0.6, y + 1.6); ctx.stroke(); }
          });
          ctx.fillStyle = '#b8322a'; for (let k = 0; k < 3; k++) ell(ctx, 44 + k * 6, 22, 1.4, 1.4, '#b8322a');
        }
        break;
      }
      case 'hood': {
        ctx.fillStyle = lin(ctx, 28, 16, 72, 60, [[0, shade(o.main, 0.15)], [1, shade(o.main, -0.3)]]);
        ctx.beginPath(); ctx.moveTo(30, 66); ctx.bezierCurveTo(26, 40, 30, 16, 50, 14); ctx.bezierCurveTo(70, 16, 74, 40, 70, 66); ctx.lineTo(64, 64); ctx.bezierCurveTo(68, 46, 66, 30, 50, 27.5); ctx.bezierCurveTo(34, 30, 32, 46, 36, 64); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(50, 15); ctx.quadraticCurveTo(52, 22, 50, 27.5); ctx.stroke();
        ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.moveTo(36, 40); ctx.bezierCurveTo(36, 30, 64, 30, 64, 40); ctx.quadraticCurveTo(50, 33, 36, 40); ctx.fill();
        break;
      }
      case 'headband': case 'hachimaki': {
        const col = o.head === 'hachimaki' ? '#f3efe4' : '#b8322a';
        ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(34.6, 33.4); ctx.quadraticCurveTo(50, 28.6, 65.4, 33.4); ctx.stroke();
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(65, 33); ctx.quadraticCurveTo(70 + sw, 36, 72 + sw * 2, 44); ctx.lineTo(70 + sw * 2, 44.5); ctx.quadraticCurveTo(68, 37, 64.5, 34.5); ctx.fill();
        if (o.head === 'hachimaki') ell(ctx, 50, 30.6, 1.4, 1.1, '#b8322a');
        break;
      }
      case 'phrygian': {
        ctx.fillStyle = lin(ctx, 34, 6, 66, 34, [[0, shade(o.main, 0.2)], [1, shade(o.main, -0.25)]]);
        ctx.beginPath(); ctx.moveTo(34, 33); ctx.bezierCurveTo(32, 18, 40, 8, 56, 3); ctx.quadraticCurveTo(50 + sw, 12, 64, 20); ctx.quadraticCurveTo(67, 26, 66, 33); ctx.quadraticCurveTo(50, 29, 34, 33); ctx.fill();
        ctx.strokeStyle = GOLD; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(34, 32.4); ctx.quadraticCurveTo(50, 28.4, 66, 32.4); ctx.stroke();
        for (let i = 0; i < 8; i++) ell(ctx, 38 + i * 3.4, 25 - i * 1.2 + Math.abs(i - 4) * 0.4, 0.8, 0.8, GOLD);
        break;
      }
      case 'horned': {
        ctx.strokeStyle = lin(ctx, 20, 6, 80, 30, [[0, '#f3ead2'], [1, '#b8a888']]); ctx.lineWidth = 3.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(36, 26); ctx.bezierCurveTo(26, 24, 22, 16, 24, 6); ctx.moveTo(64, 26); ctx.bezierCurveTo(74, 24, 78, 16, 76, 6); ctx.stroke();
        helmetDome(ctx, '#7a7f84', 32, false);
        rivets(ctx, [[38, 31], [44, 29.8], [50, 29.5], [56, 29.8], [62, 31]], '#7a7f84');
        break;
      }
    }
  }

  /* ------------------------------ одежда и доспех ------------------------------ */
  function bustPath(ctx, o) {
    const f = o.g === 'f', l = f ? 9 : 4, r = 100 - l;
    ctx.beginPath(); ctx.moveTo(l, 100); ctx.bezierCurveTo(l + 2, 86, 14, 79, 28, 76); ctx.bezierCurveTo(36, 74, 41, 72, 43.5, 69);
    ctx.lineTo(56.5, 69); ctx.bezierCurveTo(59, 72, 64, 74, 72, 76); ctx.bezierCurveTo(86, 79, r - 2, 86, r, 100); ctx.closePath();
  }
  function cloak(ctx, o, st) {
    if (!o.ex.cloak && !o.ex.ermine) return;
    const sw = Math.sin((st.t || 0) * 1.1) * 0.8;
    ctx.fillStyle = lin(ctx, 0, 74, 0, 100, [[0, shade(o.main, 0.05)], [1, shade(o.main, -0.4)]]);
    ctx.beginPath(); ctx.moveTo(18, 78); ctx.bezierCurveTo(6 + sw, 84, 0 + sw, 92, -2, 100); ctx.lineTo(102, 100); ctx.bezierCurveTo(100 - sw, 92, 94 - sw, 84, 82, 78); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 0.7; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(10 + i * 3, 84); ctx.quadraticCurveTo(6 + i * 3 + sw, 92, 4 + i * 4 + sw, 100); ctx.stroke(); ctx.beginPath(); ctx.moveTo(90 - i * 3, 84); ctx.quadraticCurveTo(94 - i * 3 - sw, 92, 96 - i * 4 - sw, 100); ctx.stroke(); }
  }
  function armor(ctx, o, st) {
    const a = o.armor, main = o.main;
    ctx.save(); bustPath(ctx, o); ctx.clip();
    const fill = (c) => { ctx.fillStyle = c; ctx.fillRect(0, 60, 100, 40); };
    if (a === 'plate') {
      fill(metalGrad(ctx, 10, 70, 90, 100, '#a8b0b8'));
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.moveTo(44, 74); ctx.lineTo(48, 100); ctx.lineTo(42, 100); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(40,45,55,0.5)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(50, 73); ctx.lineTo(50, 100); ctx.stroke();
      if (o.ex.surcoat || main) { ctx.fillStyle = lin(ctx, 34, 82, 66, 100, [[0, shade(main, 0.15)], [1, shade(main, -0.25)]]); ctx.beginPath(); ctx.moveTo(34, 100); ctx.lineTo(38, 86); ctx.lineTo(62, 86); ctx.lineTo(66, 100); ctx.fill(); if (o.ex.surcoat) { ctx.fillStyle = GOLD; for (let i = 0; i < 3; i++) ell(ctx, 44 + i * 6, 93, 1.2, 1.8, GOLD); } }
    } else if (a === 'mail') {
      fill('#8a9198');
      ctx.strokeStyle = 'rgba(40,45,50,0.45)'; ctx.lineWidth = 0.35;
      for (let y = 70; y < 100; y += 1.6) for (let x = (y * 1.25) % 2.4; x < 100; x += 2.4) { ctx.beginPath(); ctx.arc(x, y, 0.85, 0, Math.PI); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(0, 70, 100, 6);
      ctx.fillStyle = lin(ctx, 30, 84, 70, 100, [[0, shade(main, 0.1)], [1, shade(main, -0.3)]]);
      ctx.beginPath(); ctx.moveTo(30, 100); ctx.lineTo(34, 84); ctx.quadraticCurveTo(50, 81, 66, 84); ctx.lineTo(70, 100); ctx.fill();
      ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(46, 87); ctx.lineTo(54, 87); ctx.lineTo(54, 93); ctx.quadraticCurveTo(50, 97, 46, 93); ctx.closePath(); ctx.fill();
    } else if (a === 'cuirass') {
      const base = o.civ === 'rome' || o.civ === 'byzantium' ? '#c9a24a' : BRONZE;
      fill(metalGrad(ctx, 20, 72, 80, 100, base));
      ctx.strokeStyle = rgba(shade(base, -0.5), 0.6); ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(36, 84); ctx.quadraticCurveTo(43, 89, 50, 85); ctx.quadraticCurveTo(57, 89, 64, 84); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(50, 85); ctx.lineTo(50, 100); ctx.moveTo(44, 94); ctx.quadraticCurveTo(50, 96, 56, 94); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ell(ctx, 41, 82, 6, 3, 'rgba(255,255,255,0.22)', 0.2);
      // птериги на плечах
      for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#6d4c2f' : shade(main, -0.1); ctx.fillRect(8 + i * 3.4, 80 + i * 0.6, 3, 14); ctx.fillRect(78 + i * 3.4, 82 - i * 0.6, 3, 14); }
      ctx.strokeStyle = '#2a1d14'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(42, 70); ctx.quadraticCurveTo(50, 76, 58, 70); ctx.stroke();
    } else if (a === 'scale' || a === 'lamellar' || a === 'oyoroi') {
      const base = a === 'scale' ? (o.ex.gold ? GOLD : '#a7adb3') : shade(main, -0.05);
      fill(base);
      if (a === 'scale') {
        for (let y = 70; y < 100; y += 2.4) for (let x = (Math.floor(y / 2.4) % 2) * 1.6; x < 100; x += 3.2) { ctx.fillStyle = shade(base, ((x * 7 + y) % 5) * 0.04 - 0.08); ctx.beginPath(); ctx.arc(x, y, 1.7, 0, Math.PI); ctx.fill(); ctx.strokeStyle = rgba(shade(base, -0.5), 0.5); ctx.lineWidth = 0.3; ctx.stroke(); }
      } else {
        for (let y = 70; y < 100; y += 3.4) {
          ctx.fillStyle = a === 'oyoroi' && Math.floor(y / 3.4) % 2 ? shade(main, 0.12) : shade(main, -0.12); ctx.fillRect(0, y, 100, 3);
          ctx.strokeStyle = a === 'oyoroi' ? '#d4a017' : 'rgba(30,20,10,0.55)'; ctx.lineWidth = 0.35;
          for (let x = 0; x < 100; x += 1.8) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 3); ctx.stroke(); }
        }
        if (a === 'oyoroi') {
          [[6, 76], [72, 76]].forEach((q) => { for (let k = 0; k < 4; k++) { ctx.fillStyle = k % 2 ? shade(main, 0.1) : shade(main, -0.15); ctx.fillRect(q[0], q[1] + k * 4.2, 22, 4); ctx.strokeStyle = '#d4a017'; ctx.lineWidth = 0.4; ctx.strokeRect(q[0], q[1] + k * 4.2, 22, 4); } });
          ctx.fillStyle = '#1d1612'; ctx.beginPath(); ctx.moveTo(36, 100); ctx.lineTo(38, 82); ctx.quadraticCurveTo(50, 80, 62, 82); ctx.lineTo(64, 100); ctx.fill();
          ctx.strokeStyle = GOLD; ctx.lineWidth = 0.6; ctx.stroke();
          ell(ctx, 50, 90, 3, 3, GOLD); ell(ctx, 50, 90, 1.5, 1.5, '#1d1612');
        }
      }
      ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(0, 70, 100, 4);
    } else if (a === 'robe' || a === 'toga') {
      const base = a === 'toga' ? '#efe9dc' : main;
      fill(lin(ctx, 0, 70, 0, 100, [[0, shade(base, 0.1)], [1, shade(base, -0.25)]]));
      ctx.strokeStyle = rgba(shade(base, -0.4), 0.4); ctx.lineWidth = 0.8;
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(18 + i * 12, 78); ctx.quadraticCurveTo(20 + i * 12 + (i % 2 ? 3 : -3), 90, 16 + i * 13, 100); ctx.stroke(); }
      if (a === 'toga') {
        ctx.fillStyle = shade(base, -0.05); ctx.beginPath(); ctx.moveTo(14, 78); ctx.quadraticCurveTo(40, 82, 70, 100); ctx.lineTo(58, 100); ctx.quadraticCurveTo(34, 88, 14, 84); ctx.fill();
        ctx.strokeStyle = main; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(14, 79); ctx.quadraticCurveTo(40, 83, 70, 100); ctx.stroke();
      } else {
        // запах с золотой каймой
        ctx.fillStyle = shade(base, -0.12); ctx.beginPath(); ctx.moveTo(42, 70); ctx.lineTo(56, 100); ctx.lineTo(70, 100); ctx.lineTo(58, 70); ctx.fill();
        ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(42, 70); ctx.lineTo(57, 100); ctx.moveTo(58, 70); ctx.lineTo(48, 86); ctx.stroke();
        ctx.lineWidth = 0.5; ctx.strokeStyle = '#fff2b0'; ctx.beginPath(); ctx.moveTo(42.6, 70); ctx.lineTo(57.6, 100); ctx.stroke();
      }
      if (o.ex.ermine) { ctx.fillStyle = '#f6f3ee'; ctx.beginPath(); ctx.moveTo(14, 78); ctx.quadraticCurveTo(50, 70, 86, 78); ctx.lineTo(88, 86); ctx.quadraticCurveTo(50, 78, 12, 86); ctx.fill(); ctx.fillStyle = '#1d1612'; for (let i = 0; i < 10; i++) { const x = 16 + i * 7.4; ctx.fillRect(x, 79 + Math.abs(x - 50) * 0.04, 0.9, 2.2); } }
    } else if (a === 'dress') {
      fill(lin(ctx, 0, 70, 0, 100, [[0, shade(main, 0.12)], [1, shade(main, -0.28)]]));
      // вырез с ключицами
      ctx.fillStyle = o.skin; ctx.beginPath(); ctx.moveTo(38, 72); ctx.quadraticCurveTo(50, 86, 62, 72); ctx.lineTo(56.5, 69); ctx.lineTo(43.5, 69); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = rgba(shade(o.skin, -0.35), 0.4); ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(41, 74.5); ctx.quadraticCurveTo(45, 73.2, 48, 74.6); ctx.moveTo(59, 74.5); ctx.quadraticCurveTo(55, 73.2, 52, 74.6); ctx.stroke();
      ctx.strokeStyle = GOLD; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(38, 72); ctx.quadraticCurveTo(50, 86, 62, 72); ctx.stroke();
      ctx.strokeStyle = rgba(shade(main, -0.45), 0.4); ctx.lineWidth = 0.7; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(20 + i * 15, 82); ctx.quadraticCurveTo(22 + i * 15, 92, 18 + i * 16, 100); ctx.stroke(); }
    } else if (a === 'leather') {
      fill(lin(ctx, 0, 70, 0, 100, [[0, '#8a6a48'], [1, '#4e3826']]));
      ctx.strokeStyle = '#2e2014'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(26, 76); ctx.lineTo(70, 100); ctx.stroke();
      ctx.fillStyle = '#b8b0a0'; ctx.fillRect(45, 86, 4, 3);
      ctx.strokeStyle = 'rgba(30,20,10,0.4)'; ctx.lineWidth = 0.4; for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(10 + i * 7, 78); ctx.lineTo(12 + i * 7, 100); ctx.stroke(); }
      if (o.ex.torc) { ctx.strokeStyle = metalGrad(ctx, 42, 68, 58, 74, GOLD); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.ellipse(50, 70.5, 7.5, 2.8, 0, 0.15, Math.PI - 0.15); ctx.stroke(); ell(ctx, 42.6, 71.4, 1.4, 1.4, GOLD); ell(ctx, 57.4, 71.4, 1.4, 1.4, GOLD); }
    }
    // меховой воротник
    if (o.ex.fur) for (let i = 0; i < 22; i++) { const x = 8 + i * 4; const y = 78 - Math.sin(i / 21 * Math.PI) * 6; ell(ctx, x, y, 3.6, 3, i % 2 ? '#8a7258' : '#a8916e'); ell(ctx, x - 1, y - 1, 1.6, 1.2, 'rgba(255,255,255,0.15)'); }
    // наплечники для доспехов
    if (a === 'plate' || a === 'mail' || a === 'scale') {
      const pb = a === 'plate' ? '#b0b8c0' : a === 'scale' && o.ex.gold ? GOLD : '#9aa3ad';
      [[20, -1], [80, 1]].forEach((q) => {
        ctx.fillStyle = metalGrad(ctx, q[0] - 15, 74, q[0] + 15, 92, pb);
        ctx.beginPath(); ctx.ellipse(q[0], 83, 15, 9.5, q[1] * 0.25, Math.PI, 0); ctx.lineTo(q[0] + 15, 86); ctx.quadraticCurveTo(q[0], 90, q[0] - 15, 86); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = shade(pb, -0.5); ctx.lineWidth = 0.5; ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(q[0], 83, 11, 6, q[1] * 0.25, Math.PI * 1.15, Math.PI * 1.7); ctx.stroke();
        rivets(ctx, [[q[0] - 8, 82], [q[0], 79], [q[0] + 8, 82]], pb);
      });
    }
    ctx.restore();
    // украшения
    if (o.ex.usekh) {
      for (let k = 0; k < 4; k++) { ctx.strokeStyle = ['#d9a92e', '#2e86c1', '#c0392b', '#27ae60'][k]; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(50, 69, 10 + k * 2.2, 5 + k * 2.4, 0, 0.05, Math.PI - 0.05); ctx.stroke(); }
    }
    if (o.ex.necklace) { ctx.strokeStyle = GOLD; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.ellipse(50, 70, 7, 6, 0, 0.2, Math.PI - 0.2); ctx.stroke(); for (let i = 0; i < 9; i++) { const a2 = 0.25 + i / 8 * (Math.PI - 0.5); ell(ctx, 50 + Math.cos(a2) * 7, 70 + Math.sin(a2) * 6, 0.7, 0.7, i === 4 ? '#c0392b' : '#f6f1e6'); } }
    if (o.ex.cloak || o.ex.ermine) { ell(ctx, 26, 79, 2.6, 2.6, GOLD); ell(ctx, 26, 79, 1.3, 1.3, '#c0392b'); ell(ctx, 74, 79, 2.6, 2.6, GOLD); ell(ctx, 74, 79, 1.3, 1.3, '#c0392b'); }
  }

  /* ------------------------------ сборка портрета ------------------------------ */
  function drawPortrait(ctx, id, size, st) {
    const o = cfgOf(id);
    st = st || {};
    ctx.save();
    ctx.scale(size / 100, size / 100);
    A.roundRect(ctx, 0, 0, 100, 100, 12); ctx.clip();
    background(ctx, o, st);
    const br = st.breath || 0; // -1..1
    // тело
    ctx.save(); ctx.translate(0, br * 0.6);
    cloak(ctx, o, st);
    ctx.restore();
    // голова и волосы сзади (с наклоном)
    ctx.save();
    ctx.translate(50, 70); ctx.rotate((st.sway || 0) * 0.035); ctx.translate(-50, -70 + br * 0.35);
    hairBack(ctx, o, st);
    ctx.restore();
    ctx.save(); ctx.translate(0, br * 0.6);
    neck(ctx, o);
    armor(ctx, o, st);
    ctx.restore();
    ctx.save();
    ctx.translate(50, 70); ctx.rotate((st.sway || 0) * 0.035); ctx.translate(-50, -70 + br * 0.35);
    ears(ctx, o);
    ctx.fillStyle = o.skin; facePath(ctx, o); ctx.fill();
    skinShading(ctx, o);
    eye(ctx, o, 43.6, st, -1); eye(ctx, o, 56.4, st, 1);
    if (o.ex.eyepatch) { ctx.fillStyle = '#1d1612'; ctx.beginPath(); ctx.ellipse(56.4, 44, 5, 3.8, 0.1, 0, TAU); ctx.fill(); ctx.strokeStyle = '#1d1612'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(52, 41); ctx.lineTo(35, 36); ctx.moveTo(61, 42); ctx.lineTo(65, 40); ctx.stroke(); }
    brows(ctx, o, st);
    nose(ctx, o);
    mouth(ctx, o, st);
    beard(ctx, o);
    const covers = { helm_roman: 1, helm_centurion: 1, helm_greek: 1, helm_nasal: 1, helm_norse: 1, helm_plume: 1, helm_asian: 1, kabuto: 1, kabuto_mane: 1, turban: 1, turban_crown: 1, turban_helm: 1, khepresh: 1, fur_hat: 1, hood: 1, horned: 1, phrygian: 1, headscarf: 1 };
    hairFront(ctx, o, covers[o.head] ? (o.head === 'hood' ? 'full' : true) : false);
    braidsFront(ctx, o);
    headgear(ctx, o, st);
    ctx.restore();
    // виньетка и рамка
    ctx.fillStyle = rad(ctx, 50, 45, 40, 75, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.35)']]); ctx.fillRect(0, 0, 100, 100);
    const rc = RAR[o.rarity] || RAR.elite;
    ctx.strokeStyle = rc[0]; ctx.lineWidth = 2.6; A.roundRect(ctx, 1.3, 1.3, 97.4, 97.4, 11); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.6; A.roundRect(ctx, 3, 3, 94, 94, 9.5); ctx.stroke();
    ctx.restore();
  }

  // статичная картинка (data URL), рисуется в двойном разрешении для чёткости
  const cache = new Map();
  function portrait(id, size) {
    size = size || 128;
    const key = id + '|' + size;
    if (cache.has(key)) return cache.get(key);
    const c = document.createElement('canvas');
    const px = Math.min(256, size * 2);
    c.width = px; c.height = px;
    const ctx = c.getContext('2d');
    try { drawPortrait(ctx, id, px, { t: 0, blink: 0, lx: 0.15, ly: 0, breath: 0, sway: 0, smile: 0.3 }); } catch (e) { console.error(e); }
    const url = c.toDataURL();
    cache.set(key, url);
    return url;
  }

  /* ------------------------------ «живые» портреты ------------------------------ */
  // <canvas class="cport" data-c="id"> — анимируется сам: моргание, дыхание, взгляд, поворот головы
  const live = new WeakMap();
  function stateFor(el, t) {
    let s = live.get(el);
    if (!s) { s = { nextBlink: t + 1 + Math.random() * 2, blinkT: -1, lookT: t + 2, lx: 0, ly: 0, tx: 0, ty: 0, seed: Math.random() * 10, talkUntil: 0 }; live.set(el, s); }
    if (t > s.nextBlink) { s.blinkT = t; s.nextBlink = t + 2.4 + Math.random() * 3.5; }
    let blink = 0;
    if (s.blinkT >= 0) { const k = (t - s.blinkT) / 0.16; blink = k < 1 ? Math.sin(k * Math.PI) : 0; }
    if (t > s.lookT) { s.tx = (Math.random() - 0.5) * 1.6; s.ty = (Math.random() - 0.5) * 0.8; s.lookT = t + 1.5 + Math.random() * 2.5; if (Math.random() < 0.3) { s.tx = 0; s.ty = 0; } }
    s.lx += (s.tx - s.lx) * 0.12; s.ly += (s.ty - s.ly) * 0.12;
    return { t: t, blink: blink, lx: s.lx, ly: s.ly, breath: Math.sin(t * 1.6 + s.seed), sway: Math.sin(t * 0.7 + s.seed) * 0.8 + s.lx * 0.4, smile: 0.25 + Math.sin(t * 0.3 + s.seed) * 0.2, brow: Math.max(0, Math.sin(t * 0.5 + s.seed * 2)) * 0.6, talk: t < s.talkUntil ? Math.max(0, Math.sin(t * 16)) * 0.8 : 0 };
  }
  let lastFrame = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (ts - lastFrame < 33) return;
    lastFrame = ts;
    const els = document.querySelectorAll('canvas.cport');
    if (!els.length) return;
    const t = ts / 1000;
    els.forEach((el) => {
      const id = el.getAttribute('data-c');
      if (!id || !el.isConnected || el.offsetParent === null) return;
      const ctx = el.getContext('2d');
      ctx.clearRect(0, 0, el.width, el.height);
      try { drawPortrait(ctx, id, el.width, stateFor(el, t)); } catch (e) { console.error(e); el.removeAttribute('data-c'); }
    });
  }
  requestAnimationFrame(loop);
  // реплика при щелчке — командир «говорит»
  document.addEventListener('click', (e) => { const el = e.target.closest && e.target.closest('canvas.cport'); if (el) { const s = live.get(el); if (s) s.talkUntil = performance.now() / 1000 + 1.2; } });

  window.Portraits = { draw: drawPortrait, url: portrait, cfg: cfgOf, LIST: C };
  A.portrait = portrait;
})();
