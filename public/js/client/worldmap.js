/*
 * Королевства — карта королевства (изометрия, кэш чанков местности).
 */
(function () {
  'use strict';
  const A = window.Art;
  const E = window.Engine;
  const D = window.GameData;
  const WT = window.WorldTerrain;
  const TW = 64, TH = 32, CHUNK = 16;

  const TERR_COL = (WT && WT.TERR_COL) || ['#6c9646', '#4c7333', '#7c8076', '#2e7297', '#d9b672', '#dce6ee'];
  const WMap = {
    cam: { x: 0, y: 0, z: 0.6 },
    meta: null,
    data: { objs: [], cities: [], marches: [] },
    chunks: new Map(),
    staleChunks: new Map(),
    clearings: [],
    _clearingsKey: '',
    chunkScale: 0.82,
    lastFetch: 0, lastFetchC: null,
    effects: [],
    sel: null,
    hoverTile: null,
    tpMode: null,
    mini: null
  };
  function iso(gx, gy) { return [(gx - gy) * TW / 2, (gx + gy) * TH / 2]; }
  WMap.iso = iso;

  WMap.setMeta = function (meta) {
    if (WMap.meta && WMap.meta.seed === meta.seed) return;
    WMap.meta = meta;
    WMap.chunks.clear();
    WMap.staleChunks.clear();
    WMap._clearingsKey = '';
    WMap.terrainCache = new Uint8Array(meta.size * meta.size);
    for (let y = 0; y < meta.size; y++) for (let x = 0; x < meta.size; x++) WMap.terrainCache[y * meta.size + x] = E.terrain(meta.seed, meta.size, x, y);
    WMap.buildMini();
  };
  function terr(x, y) {
    const m = WMap.meta;
    if (x < 0 || y < 0 || x >= m.size || y >= m.size) return 3;
    return WMap.terrainCache[y * m.size + x];
  }
  WMap.terr = terr;
  function zoneOf(x, y) { return E.zone(WMap.meta, x, y); }

  function currentPerf(W) {
    const low = Boolean(window.G && window.G.lowGfx);
    const dpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
    if (WT && WT.getPerfProfile) return WT.getPerfProfile(W, dpr, low);
    return { mobile: W <= 860, chunkScale: low ? 0.56 : 0.82, maxChunksPerFrame: 2, maxCachedChunks: 56, waterGlintStep: 2, showCloudShadows: !low, showAmbientActors: !low, animMinZoom: 0.42, labelMinZoom: 0.38 };
  }

  /* ------------------------------ лесные поляны под постройками ------------------------------ */
  function chunkClearings(cx, cy) {
    const bx = cx * CHUNK, by = cy * CHUNK;
    const x0 = bx - 5, x1 = bx + CHUNK + 5, y0 = by - 5, y1 = by + CHUNK + 5;
    const local = [];
    let sig = '';
    for (let i = 0; i < WMap.clearings.length; i++) {
      const cl = WMap.clearings[i];
      if (cl.x >= x0 && cl.x <= x1 && cl.y >= y0 && cl.y <= y1) {
        local.push(cl);
        sig += cl.x + ',' + cl.y + ',' + cl.kind + ';';
      }
    }
    return { list: local, sig: sig };
  }

  function syncClearings(st) {
    if (!WT || !WT.buildClearings) return;
    const d = WMap.data || {};
    const objs = d.objs || [];
    const cities = d.cities || [];
    let key = (st && st.x != null ? st.x + ',' + st.y : '') + '|' + objs.length + '|' + cities.length + '|';
    for (let i = 0; i < objs.length; i++) { const o = objs[i]; key += o.x + ',' + o.y + o.k + ';'; }
    for (let i = 0; i < cities.length; i++) { const ci = cities[i]; key += ci.x + ',' + ci.y + ';'; }
    if (key === WMap._clearingsKey) return;
    WMap._clearingsKey = key;
    WMap.clearings = WT.buildClearings(objs, cities, st && st.x != null ? { x: st.x, y: st.y } : null);
    for (const [k, ch] of WMap.chunks) {
      const info = chunkClearings(ch.cx, ch.cy);
      if (info.sig !== ch.clearingSig) {
        WMap.staleChunks.set(k, ch);
        WMap.chunks.delete(k);
      }
    }
  }

  /* ------------------------------ чанки (запекание рельефа и декора) ------------------------------ */
  function buildChunk(cx, cy, cs) {
    const W = (CHUNK * 2) * TW / 2 + TW, H = (CHUNK * 2) * TH / 2 + 168;
    const c = document.createElement('canvas');
    c.width = Math.ceil(W * cs); c.height = Math.ceil(H * cs);
    const ctx = c.getContext('2d');
    ctx.scale(cs, cs);
    // начало: клетка (cx*16, cy*16) → верхний угол чанка
    const ox = CHUNK * TW / 2 + TW / 2, oy = 128;
    ctx.translate(ox, oy);
    const bx = cx * CHUNK, by = cy * CHUNK;
    const seed = WMap.meta.seed;
    const decor = [];
    const cl = chunkClearings(cx, cy);
    const localClearings = cl.list;

    for (let s = 0; s < CHUNK * 2 - 1; s++) {
      for (let i = 0; i < CHUNK; i++) {
        const lx = i, ly = s - i;
        if (ly < 0 || ly >= CHUNK) continue;
        const gx = bx + lx, gy = by + ly;
        const p = iso(lx, ly);

        if (WT && WT.computeBiomeTileStyle && WT.drawTerrainTile) {
          const info = WT.computeBiomeTileStyle(terr, seed, gx, gy, localClearings);
          WT.drawTerrainTile(ctx, info, p[0], p[1], TW, TH);
          if (info.t !== 3) {
            // Граница зон королевства — пунктир
            const z = zoneOf(gx, gy);
            const R0 = [p[0] + TW / 2, p[1]], B0 = [p[0], p[1] + TH / 2], L0 = [p[0] - TW / 2, p[1]];
            const zR = zoneOf(gx + 1, gy) !== z, zD = zoneOf(gx, gy + 1) !== z;
            if (zR || zD) {
              ctx.strokeStyle = 'rgba(155,46,28,0.52)'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
              if (zR) { ctx.beginPath(); ctx.moveTo(R0[0], R0[1]); ctx.lineTo(B0[0], B0[1]); ctx.stroke(); }
              if (zD) { ctx.beginPath(); ctx.moveTo(B0[0], B0[1]); ctx.lineTo(L0[0], L0[1]); ctx.stroke(); }
              ctx.setLineDash([]);
            }
            const dec = WT.computeDecorPlacements(terr, seed, gx, gy, p[0], p[1], TW, TH, localClearings);
            for (let k = 0; k < dec.length; k++) decor.push(dec[k]);
          }
        } else {
          const t = terr(gx, gy);
          ctx.fillStyle = TERR_COL[t] || '#6c9646';
          ctx.beginPath(); ctx.moveTo(p[0], p[1] - TH / 2 - 0.5); ctx.lineTo(p[0] + TW / 2 + 0.5, p[1]); ctx.lineTo(p[0], p[1] + TH / 2 + 0.5); ctx.lineTo(p[0] - TW / 2 - 0.5, p[1]); ctx.closePath(); ctx.fill();
        }
      }
    }

    decor.sort((a, b) => a.y - b.y);
    for (let i = 0; i < decor.length; i++) {
      const d = decor[i];
      const spr = A.mapDecor(d.kind, d.v);
      const sc = d.s || 0.85;
      ctx.drawImage(spr.canvas, d.x - spr.ox * sc, d.y - spr.oy * sc, spr.w * sc, spr.h * sc);
    }
    return { canvas: c, ox: ox, oy: oy, cs: cs, cx: cx, cy: cy, clearingSig: cl.sig, used: performance.now() };
  }

  function evictChunks(maxCached) {
    while (WMap.chunks.size > maxCached) {
      let oldest = null, ot = Infinity;
      for (const [kk, v] of WMap.chunks) if (v.used < ot) { ot = v.used; oldest = kk; }
      if (!oldest) break;
      WMap.chunks.delete(oldest);
      WMap.staleChunks.delete(oldest);
    }
    if (WMap.staleChunks.size > 32) WMap.staleChunks.clear();
  }

  // Лёгкая мгновенная заглушка на 1 кадр, пока чанк стоит в очереди на прогрессивную генерацию (убирает лаги свайпа на телефонах)
  function drawChunkPlaceholder(ctx, cx, cy) {
    const bx = cx * CHUNK, by = cy * CHUNK;
    const pTop = iso(bx, by);
    const pRight = iso(bx + CHUNK, by);
    const pBot = iso(bx + CHUNK, by + CHUNK);
    const pLeft = iso(bx, by + CHUNK);
    const midT = terr(bx + (CHUNK >> 1), by + (CHUNK >> 1));
    ctx.fillStyle = TERR_COL[midT] || '#6c9646';
    ctx.beginPath();
    ctx.moveTo(pTop[0], pTop[1] - TH / 2);
    ctx.lineTo(pRight[0], pRight[1]);
    ctx.lineTo(pBot[0], pBot[1] + TH / 2);
    ctx.lineTo(pLeft[0], pLeft[1]);
    ctx.closePath();
    ctx.fill();
  }

  /* ------------------------------ камера ------------------------------ */
  WMap.toScreen = function (gx, gy, W, H) {
    const p = iso(gx, gy), c = WMap.cam;
    return [(p[0] - c.x) * c.z + W / 2, (p[1] - c.y) * c.z + H / 2];
  };
  WMap.toTile = function (sx, sy, W, H) {
    const c = WMap.cam;
    const px = (sx - W / 2) / c.z + c.x, py = (sy - H / 2) / c.z + c.y;
    const gx = (py / (TH / 2) + px / (TW / 2)) / 2, gy = (py / (TH / 2) - px / (TW / 2)) / 2;
    return [Math.round(gx), Math.round(gy)];
  };
  WMap.centerOn = function (gx, gy) { const p = iso(gx, gy); WMap.cam.x = p[0]; WMap.cam.y = p[1]; };
  WMap.centerTile = function (W, H) { return WMap.toTile(W / 2, H / 2, W, H); };
  WMap.clampCam = function () {
    const c = WMap.cam;
    c.z = Math.max(0.3, Math.min(1.4, c.z));
    if (!WMap.meta) return;
    const S = WMap.meta.size;
    c.x = Math.max(-S * TW / 2, Math.min(S * TW / 2, c.x));
    c.y = Math.max(0, Math.min(S * TH, c.y));
  };

  /* ------------------------------ отрисовка ------------------------------ */
  WMap.render = function (ctx, W, H, t, st, now) {
    if (!WMap.meta) return;
    const c = WMap.cam;
    const perf = currentPerf(W);
    if (Math.abs(WMap.chunkScale - perf.chunkScale) > 0.04) {
      WMap.chunkScale = perf.chunkScale;
      WMap.chunks.clear();
      WMap.staleChunks.clear();
    }
    syncClearings(st);
    ctx.fillStyle = '#23567d'; ctx.fillRect(0, 0, W, H);
    // видимые клетки
    const corners = [WMap.toTile(0, 0, W, H), WMap.toTile(W, 0, W, H), WMap.toTile(0, H, W, H), WMap.toTile(W, H, W, H)];
    const minx = Math.min.apply(null, corners.map((q) => q[0])) - 2, maxx = Math.max.apply(null, corners.map((q) => q[0])) + 2;
    const miny = Math.min.apply(null, corners.map((q) => q[1])) - 2, maxy = Math.max.apply(null, corners.map((q) => q[1])) + 2;
    const S = WMap.meta.size;
    const cx0 = Math.max(0, Math.floor(minx / CHUNK)), cx1 = Math.min(Math.ceil(S / CHUNK) - 1, Math.floor(maxx / CHUNK));
    const cy0 = Math.max(0, Math.floor(miny / CHUNK)), cy1 = Math.min(Math.ceil(S / CHUNK) - 1, Math.floor(maxy / CHUNK));
    const centerT = WMap.centerTile(W, H);
    const centerCx = centerT[0] / CHUNK, centerCy = centerT[1] / CHUNK;

    ctx.save();
    ctx.translate(W / 2, H / 2); ctx.scale(c.z, c.z); ctx.translate(-c.x, -c.y);

    // Прогрессивное запекание недостающих чанков (от центра экрана, строго по бюджету кадра — плавно на телефонах!)
    const list = [];
    const missing = [];
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        list.push([cx, cy]);
        if (!WMap.chunks.has(cx + ',' + cy)) missing.push({ cx: cx, cy: cy });
      }
    }
    if (missing.length) {
      const ordered = WT && WT.sortChunksByPriority ? WT.sortChunksByPriority(missing, centerCx, centerCy) : missing;
      const limit = Math.min(ordered.length, perf.maxChunksPerFrame);
      for (let i = 0; i < limit; i++) {
        const m = ordered[i];
        const key = m.cx + ',' + m.cy;
        WMap.chunks.set(key, buildChunk(m.cx, m.cy, perf.chunkScale));
        WMap.staleChunks.delete(key);
      }
      evictChunks(perf.maxCachedChunks);
    }

    list.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
    const stampNow = performance.now();
    for (let i = 0; i < list.length; i++) {
      const q = list[i];
      const key = q[0] + ',' + q[1];
      const ch = WMap.chunks.get(key) || WMap.staleChunks.get(key);
      if (ch) {
        ch.used = stampNow;
        const p = iso(q[0] * CHUNK, q[1] * CHUNK);
        ctx.drawImage(ch.canvas, p[0] - ch.ox, p[1] - ch.oy, ch.canvas.width / ch.cs, ch.canvas.height / ch.cs);
      } else {
        drawChunkPlaceholder(ctx, q[0], q[1]);
      }
    }

    // Лёгкие блики на воде (с шагом LOD для мобильных)
    if (c.z > 0.44 && perf.waterGlintStep <= 2) {
      const seed = WMap.meta.seed;
      const step = perf.waterGlintStep;
      const y0 = Math.max(0, miny), y1 = Math.min(S - 1, maxy);
      const x0 = Math.max(0, minx), x1 = Math.min(S - 1, maxx);
      for (let gy = y0; gy <= y1; gy += step) for (let gx = x0; gx <= x1; gx += step) {
        if (terr(gx, gy) !== 3) continue;
        const h = E.hash2(seed + 7, gx, gy);
        if (h > 0.14) continue;
        const k = Math.sin(t * 1.6 + h * 60);
        if (k < 0.25) continue;
        const p = iso(gx + (h * 37 % 1 - 0.5) * 0.6, gy + (h * 53 % 1 - 0.5) * 0.6);
        ctx.strokeStyle = 'rgba(235,250,255,' + ((k - 0.25) * 0.5) + ')'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(p[0] - 5.5, p[1]); ctx.quadraticCurveTo(p[0], p[1] - 2.2, p[0] + 5.5, p[1]); ctx.stroke();
      }
    }
    // объекты
    const items = [];
    const d = WMap.data;
    d.objs.forEach((o) => { if (o.x >= minx && o.x <= maxx && o.y >= miny && o.y <= maxy) items.push({ dp: o.x + o.y, o: o }); });
    d.cities.forEach((ci) => { if (ci.x >= minx - 3 && ci.x <= maxx + 3 && ci.y >= miny - 3 && ci.y <= maxy + 3) items.push({ dp: ci.x + ci.y + 0.5, city: ci }); });
    items.sort((a, b) => a.dp - b.dp);
    // выделенная клетка
    if (WMap.sel) {
      const p = iso(WMap.sel.x, WMap.sel.y);
      const s = WMap.sel.city ? 3 : 1;
      ctx.strokeStyle = 'rgba(255,240,150,' + (0.6 + Math.sin(t * 5) * 0.3) + ')'; ctx.lineWidth = 3 / c.z;
      ctx.beginPath(); ctx.moveTo(p[0], p[1] - s * TH / 2); ctx.lineTo(p[0] + s * TW / 2, p[1]); ctx.lineTo(p[0], p[1] + s * TH / 2); ctx.lineTo(p[0] - s * TW / 2, p[1]); ctx.closePath(); ctx.stroke();
    }
    if (WMap.tpMode && WMap.hoverTile) {
      const ht = WMap.hoverTile;
      const ok = canPlace(ht[0], ht[1]);
      const p = iso(ht[0], ht[1]);
      ctx.fillStyle = ok ? 'rgba(80,220,80,0.35)' : 'rgba(230,60,60,0.35)';
      ctx.beginPath(); ctx.moveTo(p[0], p[1] - 3 * TH / 2); ctx.lineTo(p[0] + 3 * TW / 2, p[1]); ctx.lineTo(p[0], p[1] + 3 * TH / 2); ctx.lineTo(p[0] - 3 * TW / 2, p[1]); ctx.closePath(); ctx.fill();
    }
    for (const it of items) {
      if (it.o) drawObj(ctx, it.o, t, now, perf);
      else drawCity(ctx, it.city, t, now, st, perf);
    }
    // марши
    d.marches.forEach((m) => drawMarch(ctx, m, t, now));
    // эффекты боя
    WMap.effects = WMap.effects.filter((e) => t - e.t0 < 1.5);
    WMap.effects.forEach((e) => {
      const k = (t - e.t0) / 1.5; const p = iso(e.x, e.y);
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2 + e.t0;
        ctx.fillStyle = 'rgba(255,' + (160 + i * 15) + ',60,' + (1 - k) + ')';
        ctx.beginPath(); ctx.arc(p[0] + Math.cos(a) * k * 30, p[1] - 10 + Math.sin(a) * k * 15 - k * 20, 6 * (1 - k) + 2, 0, 7); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,255,255,' + (1 - k) + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(p[0], p[1], 20 + k * 40, 10 + k * 20, 0, 0, 7); ctx.stroke();
    });
    if (perf.showCloudShadows) drawCloudShadows(ctx, t, W, H);
    ctx.restore();
    drawMini(st);
  };

  function label(ctx, x, y, text, bg, fg, size) {
    ctx.font = 'bold ' + (size || 12) + 'px sans-serif';
    const w = ctx.measureText(text).width + 10;
    ctx.fillStyle = bg || 'rgba(20,15,10,0.75)';
    A.roundRect(ctx, x - w / 2, y - 9, w, 18, 6); ctx.fill();
    ctx.fillStyle = fg || '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
  }
  function drawObj(ctx, o, t, now, perf) {
    const p = iso(o.x, o.y);
    const z = WMap.cam.z;
    const minAnim = perf ? perf.animMinZoom : 0.42;
    const live = z >= minAnim && A.mapAnim;
    const seed = (o.x * 7 + o.y * 13) % 97;
    const low = Boolean(perf && perf.mobile);
    if (o.k === 'barb') {
      const spr = A.barbSprite(o.lvl);
      A.drawSprite(ctx, spr, p[0], p[1], 0.80);
      if (live) A.mapAnim(ctx, spr, p[0], p[1], 0.80, t, seed, { tier: o.lvl >= 26 ? 2 : o.lvl >= 11 ? 1 : 0, people: z > 0.56 && (!perf || perf.showAmbientActors), lowGfx: low });
      if (z > 0.38) {
        ctx.fillStyle = '#7a1f1f'; ctx.strokeStyle = '#f2d27a'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(p[0] - 20, p[1] - 24, 10, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.lvl, p[0] - 20, p[1] - 23.5);
        if (o.n < o.max) { ctx.fillStyle = '#300'; ctx.fillRect(p[0] - 14, p[1] + 10, 28, 4); ctx.fillStyle = '#e53935'; ctx.fillRect(p[0] - 14, p[1] + 10, 28 * o.n / o.max, 4); }
      }
    } else if (o.k === 'fort') {
      const fs = A.fortSprite(o.lvl);
      A.drawSprite(ctx, fs, p[0], p[1], 0.88);
      if (live) A.mapAnim(ctx, fs, p[0], p[1], 0.88, t, seed, { tier: o.lvl >= 5 ? 2 : o.lvl >= 3 ? 1 : 0, people: z > 0.52 && (!perf || perf.showAmbientActors), lowGfx: low });
      if (z > 0.35) {
        label(ctx, p[0], p[1] + 28, 'Крепость ' + o.lvl, 'rgba(90,20,20,0.85)', '#ffe0b0', 10);
        if (o.n < o.max) { ctx.fillStyle = '#300'; ctx.fillRect(p[0] - 20, p[1] + 40, 40, 4); ctx.fillStyle = '#e53935'; ctx.fillRect(p[0] - 20, p[1] + 40, 40 * o.n / o.max, 4); }
      }
    } else if (o.k === 'node') {
      const spr = A.nodeSprite(o.res, o.lvl);
      A.drawSprite(ctx, spr, p[0], p[1], 0.76);
      if (live) A.mapAnim(ctx, spr, p[0], p[1], 0.76, t, seed, { lowGfx: low });
      if (z > 0.38) {
        ctx.fillStyle = '#2c3e50'; ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(p[0] - 20, p[1] - 20, 9, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.lvl, p[0] - 20, p[1] - 19.5);
        if (o.occ) {
          ctx.fillStyle = o.mine ? '#43a047' : '#e53935';
          ctx.fillRect(p[0] + 12, p[1] - 32, 2, 18);
          ctx.beginPath(); ctx.moveTo(p[0] + 14, p[1] - 32); ctx.lineTo(p[0] + 26, p[1] - 28); ctx.lineTo(p[0] + 14, p[1] - 24); ctx.fill();
        }
      }
    }
  }
  function drawCity(ctx, ci, t, now, st, perf) {
    const p = iso(ci.x, ci.y);
    const col = D.CIVS[ci.civ] ? D.CIVS[ci.civ].color : '#888';
    const spr = A.citySprite(ci.ch, col);
    const sc = 0.62 + Math.min(ci.ch, 25) * 0.012;
    // территория-подсветка
    ctx.fillStyle = ci.me ? 'rgba(80,200,90,0.18)' : ci.ally ? 'rgba(70,140,230,0.18)' : 'rgba(220,70,60,0.12)';
    ctx.beginPath(); ctx.moveTo(p[0], p[1] - 2.2 * TH); ctx.lineTo(p[0] + 2.2 * TW, p[1]); ctx.lineTo(p[0], p[1] + 2.2 * TH); ctx.lineTo(p[0] - 2.2 * TW, p[1]); ctx.closePath(); ctx.fill();
    A.drawSprite(ctx, spr, p[0], p[1], sc);
    if (WMap.cam.z >= (perf ? perf.animMinZoom : 0.42) && A.mapAnim) A.mapAnim(ctx, spr, p[0], p[1], sc, t, (ci.x + ci.y) % 13, { flagCol: col, people: false, lowGfx: Boolean(perf && perf.mobile) });
    if (ci.shield) {
      ctx.strokeStyle = 'rgba(120,200,255,' + (0.5 + Math.sin(t * 2) * 0.2) + ')'; ctx.lineWidth = 3;
      ctx.fillStyle = 'rgba(120,200,255,0.12)';
      ctx.beginPath(); ctx.ellipse(p[0], p[1] - 22, 80, 58, 0, 0, 7); ctx.fill(); ctx.stroke();
    }
    if (ci.fire) {
      for (let i = 0; i < 5; i++) {
        const fx = p[0] + Math.sin(i * 2.1) * 30, fy = p[1] - 10 + Math.cos(i * 1.7) * 10;
        const fh = 10 + Math.sin(t * 9 + i) * 4;
        ctx.fillStyle = 'rgba(255,120,20,0.85)'; ctx.beginPath(); ctx.moveTo(fx - 5, fy); ctx.quadraticCurveTo(fx, fy - fh * 2, fx + 5, fy); ctx.fill();
        ctx.fillStyle = 'rgba(255,220,80,0.9)'; ctx.beginPath(); ctx.moveTo(fx - 2.5, fy); ctx.quadraticCurveTo(fx, fy - fh, fx + 2.5, fy); ctx.fill();
      }
    }
    const name = (ci.tag ? '[' + ci.tag + '] ' : '') + ci.name;
    label(ctx, p[0], p[1] + 38, name, ci.me ? 'rgba(30,110,40,0.85)' : ci.ally ? 'rgba(30,70,140,0.85)' : 'rgba(110,30,25,0.85)', '#fff', 12);
    // игрок в сети — зелёная точка у имени
    if (ci.on && !ci.me) {
      ctx.font = 'bold 12px sans-serif';
      const lx = p[0] - ctx.measureText(name).width / 2 - 13, a = 0.75 + Math.sin(t * 3) * 0.25;
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.arc(lx, p[1] + 38.5, 6.5, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(76,211,90,' + a + ')'; ctx.beginPath(); ctx.arc(lx, p[1] + 38.5, 4.5, 0, 7); ctx.fill();
    }
    if (WMap.cam.z > 0.5) label(ctx, p[0], p[1] + 56, 'Ратуша ' + ci.ch + ' · ' + E.fmt(ci.power), 'rgba(0,0,0,0.5)', '#ffe9a8', 10);
  }
  const marchLooks = new Map();
  function troopLook(m, i, type) {
    const k = m.id + '|' + i + '|' + type;
    let o = marchLooks.get(k);
    if (!o) {
      if (marchLooks.size > 400) marchLooks.clear();
      const civ = D.CIVS[m.civ] ? D.CIVS[m.civ].color : '#8d3b2f';
      const seed = (parseInt(String(m.id).replace(/\D/g, ''), 10) || 1) * 31 + i;
      o = window.People.look(type === 'archer' ? 'archer' : type === 'gather' ? (i % 2 ? 'farmer' : 'peasant') : 'soldier', seed, civ);
      if (type === 'archer') { o.tunic = civ; }
      if (type === 'gather') o.carry = null;
      if (i === 0 && type !== 'gather') { o.plume = '#d4a017'; o.cape = civ; }
      marchLooks.set(k, o);
    }
    return o;
  }
  function relCol(m) { return m.mine ? '#5ce65c' : m.ally ? '#5aa9ff' : m.kind === 'attack' && m.target && m.target.indexOf('p:') === 0 ? '#ff5050' : '#f0e6c8'; }
  function drawMarch(ctx, m, t, now) {
    const PE = window.People;
    const pos = E.marchPos(m, now);
    const a = iso(pos.x, pos.y), b = iso(m.x1, m.y1), a0 = iso(m.x0, m.y0);
    const col = relCol(m);
    const z = WMap.cam.z;
    if (m.st === 'go' || m.st === 'back') {
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 4.5; ctx.setLineDash([8, 7]); ctx.lineDashOffset = -t * 30;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha = 1;
      // цель
      ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(b[0], b[1], 10 + Math.sin(t * 4) * 2, 5 + Math.sin(t * 4), 0, 0, 7); ctx.stroke();
    }
    // направление движения на экране
    let dx = b[0] - a0[0], dy = b[1] - a0[1];
    const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    const fx = dx >= 0 ? 1 : -1, back = dy < -0.05;
    const moving = m.st === 'go' || m.st === 'back';
    const ph = moving ? t * 9 : null;
    // подложка цвета принадлежности
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(a[0] - dx * 10, a[1] - dy * 10 + 2, 22, 9, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = col; ctx.globalAlpha = 0.75; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(a[0] - dx * 10, a[1] - dy * 10 + 2, 22, 9, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    if (!PE || z < 0.38) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(a[0], a[1] - 8, 6, 0, 7); ctx.fill();
    } else if (m.st === 'gather') {
      // сборщики за работой у ресурса
      const act = m.gRes === 'food' ? 'hoe' : m.gRes === 'wood' ? 'chop' : 'mine';
      const env = { P: A.P, spark: (x, y, c2, n) => { ctx.fillStyle = c2; for (let i = 0; i < n; i++) ctx.fillRect(x + (Math.random() - 0.5) * 6, y - Math.random() * 5, 1.4, 1.4); } };
      [[-16, 10, 1], [14, 12, -1], [0, 18, 1]].forEach((q, i) => PE.actor(ctx, { act: act }, a[0] + q[0], a[1] + q[1], 1.1, t + i * 0.37, i + 1, troopLook(m, i, 'gather'), q[2], env));
    } else if (m.kind === 'scout') {
      const civ = D.CIVS[m.civ] ? D.CIVS[m.civ].color : '#8d3b2f';
      PE.horse(ctx, a[0], a[1], '#5a3a22', fx, moving ? t * 16 : null, 1.05, true, troopLook(m, 1, 'archer'));
      ctx.fillStyle = civ; ctx.beginPath(); ctx.arc(a[0] - fx * 2, a[1] - 30, 2, 0, 7); ctx.fill();
    } else {
      const n = Math.min(6, 2 + Math.floor(Math.log10(Math.max(1, m.n))));
      const type = m.ut || 'infantry';
      const pts = [];
      for (let i = 1; i <= n; i++) {
        const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1;
        pts.push([a[0] - dx * (8 + row * 9) - dy * side * 6, a[1] - dy * (8 + row * 9) + dx * side * 4, i]);
      }
      // задние ряды рисуются раньше (выше на экране)
      const leader = [a[0], a[1], 0];
      const all = pts.concat([leader]).sort((u, v) => u[1] - v[1]);
      all.forEach((q) => {
        const i = q[2];
        if (i === 0) {
          // командир на коне со знаменем
          const look = troopLook(m, 0, 'soldier');
          PE.horse(ctx, q[0], q[1], i % 2 ? '#e8e2d6' : '#3a2a1e', fx, ph, 1.05, true, look);
          const civ = D.CIVS[m.civ] ? D.CIVS[m.civ].color : col;
          const bx = q[0] - fx * 4, by = q[1] - 26;
          ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(bx, q[1] - 10); ctx.lineTo(bx, by - 8); ctx.stroke();
          ctx.fillStyle = civ; ctx.beginPath(); ctx.moveTo(bx, by - 8);
          for (let k = 0; k <= 6; k++) ctx.lineTo(bx - fx * k * 2, by - 8 + Math.sin(t * 6 + k) * 0.8 * k / 6);
          for (let k = 6; k >= 0; k--) ctx.lineTo(bx - fx * k * 2, by + 1 + Math.sin(t * 6 + k) * 0.8 * k / 6);
          ctx.closePath(); ctx.fill();
          return;
        }
        if (type === 'cavalry') PE.horse(ctx, q[0], q[1], ['#7a4a26', '#5a3a22', '#a0703e'][i % 3], fx, ph != null ? ph + i : null, 0.95, true, troopLook(m, i, 'soldier'));
        else if (type === 'siege' && i === 1) { const ax = dx * dy >= 0 ? 'x' : 'y'; PE.cart(ctx, A.P, (q[0] / 32 + q[1] / 16) / 2, (q[1] / 16 - q[0] / 32) / 2, ax, ax === 'x' ? (dx >= 0 ? 1 : -1) : (dy >= 0 ? 1 : -1), 'stone', moving ? t * 0.6 : 0); }
        else PE.person(ctx, q[0], q[1], troopLook(m, i, type === 'archer' ? 'archer' : 'soldier'), { fx: fx, back: back, ph: ph != null ? ph + (i % 2) * Math.PI : null, tool: type === 'archer' ? 'bow' : 'spear', armF: type === 'archer' ? 0.3 : 0.5, scale: 1.05 });
      });
    }
    if (m.st === 'gather' && m.gEnd) {
      const k = Math.max(0, Math.min(1, (now - m.gStart) / (m.gEnd - m.gStart)));
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(a[0] + 26, a[1] - 34, 9, 0, 7); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(a[0] + 26, a[1] - 34, 9, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.stroke();
    }
    if (z > 0.45 && (m.st === 'go' || m.st === 'back')) {
      ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineWidth = 3;
      const s2 = m.mine ? E.fmtTime((m.t1 - now) / 1000) : m.name;
      ctx.strokeText(s2, a[0], a[1] + 20); ctx.fillStyle = m.mine ? '#fff' : col; ctx.fillText(s2, a[0], a[1] + 20);
    }
  }

  /* ------------------------------ тени облаков ------------------------------ */
  const cloudShadows = [];
  let cloudShadowSpr = null;
  function drawCloudShadows(ctx, t, W, H) {
    if (window.G && window.G.lowGfx) return;
    const c = WMap.cam;
    if (!cloudShadowSpr) {
      const cv = document.createElement('canvas'); cv.width = 420; cv.height = 200;
      const g = cv.getContext('2d');
      [[150, 100, 110], [250, 95, 100], [320, 110, 70], [200, 120, 90], [90, 115, 60]].forEach((b) => {
        const gr = g.createRadialGradient(b[0], b[1], 0, b[0], b[1], b[2]);
        gr.addColorStop(0, 'rgba(15,25,35,0.12)'); gr.addColorStop(1, 'rgba(15,25,35,0)');
        g.fillStyle = gr; g.beginPath(); g.ellipse(b[0], b[1], b[2], b[2] * 0.55, 0, 0, 7); g.fill();
      });
      cloudShadowSpr = cv;
    }
    if (!cloudShadows.length) for (let i = 0; i < 4; i++) cloudShadows.push({ x: Math.random() * 3000, y: Math.random() * 2000, s: 1 + Math.random() * 1.2, v: 9 + Math.random() * 6 });
    const vw = W / c.z, vh = H / c.z;
    cloudShadows.forEach((cl) => {
      const spanX = vw + 1000, spanY = vh + 500;
      const x = c.x - vw / 2 - 500 + (((cl.x + t * cl.v) % spanX) + spanX) % spanX;
      const y = c.y - vh / 2 - 250 + ((cl.y % spanY) + spanY) % spanY;
      ctx.drawImage(cloudShadowSpr, x - 210 * cl.s, y - 100 * cl.s, 420 * cl.s, 200 * cl.s);
    });
  }

  /* ------------------------------ мини-карта ------------------------------ */
  WMap.buildMini = function () {
    const S = WMap.meta.size;
    const c = document.createElement('canvas'); c.width = S; c.height = S;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(S, S);
    const cols = TERR_COL.map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const t = terr(x, y), i = (y * S + x) * 4;
      const z = zoneOf(x, y);
      const k = z === 3 ? 0.85 : z === 2 ? 0.93 : 1;
      img.data[i] = cols[t][0] * k; img.data[i + 1] = cols[t][1] * k; img.data[i + 2] = cols[t][2] * k; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    WMap.miniBase = c;
  };
  function drawMini(st) {
    const el = document.getElementById('minimap');
    if (!el || !WMap.miniBase || el.offsetParent === null) return;
    const ctx = el.getContext('2d');
    const W = el.width, H = el.height;
    const S = WMap.meta.size;
    ctx.clearRect(0, 0, W, H);
    // мини-карта в изометрии (ромб)
    ctx.save();
    ctx.translate(W / 2, 4);
    const k = (W - 8) / (2 * S);
    ctx.transform(k, k * 0.5, -k, k * 0.5, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(WMap.miniBase, 0, 0);
    // города
    WMap.data.cities.forEach((ci) => { ctx.fillStyle = ci.me ? '#3cff3c' : ci.ally ? '#4aa3ff' : '#ff4a4a'; ctx.fillRect(ci.x - 1.5, ci.y - 1.5, 3, 3); });
    if (st) { ctx.fillStyle = '#3cff3c'; ctx.fillRect(st.x - 2.5, st.y - 2.5, 5, 5); }
    if (st && st.alliance) st.alliance.members.forEach((m) => { if (m.id !== st.id) { ctx.fillStyle = '#4aa3ff'; ctx.fillRect(m.x - 1.5, m.y - 1.5, 3, 3); } });
    ctx.restore();
    // видимая область
    const cv = document.getElementById('game');
    if (cv) {
      const c0 = WMap.toTile(0, 0, cv.width, cv.height), c1 = WMap.toTile(cv.width, cv.height, cv.width, cv.height);
      const toM = (gx, gy) => [W / 2 + (gx - gy) * k, 4 + (gx + gy) * k * 0.5];
      const c2 = WMap.toTile(cv.width, 0, cv.width, cv.height), c3 = WMap.toTile(0, cv.height, cv.width, cv.height);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
      ctx.beginPath(); [c0, c2, c1, c3].forEach((q, i) => { const m = toM(q[0], q[1]); if (i) ctx.lineTo(m[0], m[1]); else ctx.moveTo(m[0], m[1]); }); ctx.closePath(); ctx.stroke();
    }
  }
  WMap.miniToTile = function (mx, my) {
    const el = document.getElementById('minimap');
    const S = WMap.meta.size;
    const k = (el.width - 8) / (2 * S);
    const u = (mx - el.width / 2) / k, v = (my - 4) / (k * 0.5);
    return [Math.round((u + v) / 2), Math.round((v - u) / 2)];
  };

  /* ------------------------------ попадание ------------------------------ */
  WMap.pick = function (sx, sy, W, H) {
    const tl = WMap.toTile(sx, sy, W, H);
    // город (3×3)
    for (const ci of WMap.data.cities) if (Math.abs(ci.x - tl[0]) <= 1 && Math.abs(ci.y - tl[1]) <= 1) return { city: ci, x: ci.x, y: ci.y };
    // объекты: также проверяем соседние клетки (спрайт выше клетки)
    let best = null;
    for (const o of WMap.data.objs) {
      const d = Math.abs(o.x - tl[0]) + Math.abs(o.y - tl[1]);
      if (d === 0) return { obj: o, x: o.x, y: o.y };
      const sp = WMap.toScreen(o.x, o.y, W, H);
      const dd = Math.hypot(sp[0] - sx, sp[1] - 14 * WMap.cam.z - sy);
      if (dd < 26 * WMap.cam.z && (!best || dd < best.d)) best = { d: dd, o: o };
    }
    if (best) return { obj: best.o, x: best.o.x, y: best.o.y };
    // марш
    for (const m of WMap.data.marches) {
      const pos = E.marchPos(m, Date.now() + (window.G ? G.timeOffset : 0));
      const sp = WMap.toScreen(pos.x, pos.y, W, H);
      if (Math.hypot(sp[0] - sx, sp[1] - 10 * WMap.cam.z - sy) < 18) return { march: m, x: Math.round(pos.x), y: Math.round(pos.y) };
    }
    return { tile: true, x: tl[0], y: tl[1], terrain: terr(tl[0], tl[1]) };
  };
  function canPlace(x, y) {
    if (x < 3 || y < 3 || x >= WMap.meta.size - 3 || y >= WMap.meta.size - 3) return false;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const t = terr(x + dx, y + dy); if (t === 2 || t === 3) return false; }
    for (const ci of WMap.data.cities) if (!ci.me && Math.abs(ci.x - x) <= 2 && Math.abs(ci.y - y) <= 2) return false;
    for (const o of WMap.data.objs) if (Math.abs(o.x - x) <= 1 && Math.abs(o.y - y) <= 1) return false;
    return true;
  }
  WMap.canPlace = canPlace;
  WMap.flash = function (x, y, t) { WMap.effects.push({ x: x, y: y, t0: t }); };
  WMap.TERRAIN_NAMES = ['Равнина', 'Лес', 'Горы', 'Вода', 'Пустыня', 'Снежная равнина'];

  window.WMap = WMap;
})();
