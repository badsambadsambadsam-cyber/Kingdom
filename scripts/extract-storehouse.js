#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const SRC = path.join(__dirname, '..', 'public', 'assets', 'aistudio', 'image_561aa212.png');
const OUT_DIR = path.join(__dirname, '..', 'public', 'assets', 'buildings');
fs.mkdirSync(OUT_DIR, { recursive: true });

const W = 1024, H = 1024;
const raw = execFileSync('convert', [SRC, '-depth', '8', 'rgba:-'], { maxBuffer: 16 * 1024 * 1024 });

const BG_R = 236, BG_G = 234, BG_B = 221;

function isBackgroundCandidate(x, y, r, g, b) {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const sat = maxC - minC;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  const distBg = Math.abs(r - BG_R) + Math.abs(g - BG_G) + Math.abs(b - BG_B);

  // Чистый кремовый фон
  if (distBg < 38) return true;
  // Светло-серая фоновая тень по периметру
  if (lum > 186 && sat < 24) return true;
  // Студийная падающая тень слева от здания (включая область за левым флагом до травяного края)
  if (x < 245 && y >= 430 && y <= 705 && lum > 152 && sat < 22) return true;
  // Статичный нарисованный дым над трубой (x: 300..430, y: 165..267) — убираем целиком, заменим живым
  if (x >= 300 && x <= 430 && y >= 165 && y <= 267 && lum > 155 && sat < 22) return true;
  return false;
}

const ext = new Uint8Array(W * H);
const q = new Int32Array(W * H);
let qh = 0, qt = 0;

function enqueue(x, y) {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const p = y * W + x;
  if (ext[p]) return;
  const i = p * 4;
  if (!isBackgroundCandidate(x, y, raw[i], raw[i + 1], raw[i + 2])) return;
  ext[p] = 1;
  q[qt++] = p;
}

for (let x = 0; x < W; x++) { enqueue(x, 0); enqueue(x, H - 1); }
for (let y = 0; y < H; y++) { enqueue(0, y); enqueue(W - 1, y); }

// Запускаем BFS в замкнутые просветы (под кран-балкой, между шестами флагов и фонарём)
const pockets = [
  [710, 755, 326, 376], // между тросом и башней
  [688, 748, 280, 330], // треугольник под балкой крана
  [124, 152, 545, 622], // между левым синим флагом, столбом и фонарём
  [148, 182, 548, 616], // между левым фонарём и стеной
  [850, 916, 540, 645]  // между правыми флагами и столбом
];
for (const [x0, x1, y0, y1] of pockets) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      enqueue(x, y);
    }
  }
}

while (qh < qt) {
  const p = q[qh++];
  const x = p % W;
  const y = (p - x) / W;
  if (x > 0) enqueue(x - 1, y);
  if (x + 1 < W) enqueue(x + 1, y);
  if (y > 0) enqueue(x, y - 1);
  if (y + 1 < H) enqueue(x, y + 1);
}

const rgba = Buffer.from(raw);
for (let p = 0; p < W * H; p++) {
  if (ext[p]) rgba[p * 4 + 3] = 0;
}

// Расстояние до прозрачного края (до 18px)
const dist = new Uint8Array(W * H);
dist.fill(255);
const dq = new Int32Array(W * H);
let dqh = 0, dqt = 0;
for (let p = 0; p < W * H; p++) {
  if (ext[p]) { dist[p] = 0; dq[dqt++] = p; }
}
while (dqh < dqt) {
  const p = dq[dqh++];
  const d = dist[p];
  if (d >= 18) continue;
  const x = p % W;
  const y = (p - x) / W;
  const nd = d + 1;
  if (x > 0 && dist[p - 1] > nd) { dist[p - 1] = nd; dq[dqt++] = p - 1; }
  if (x + 1 < W && dist[p + 1] > nd) { dist[p + 1] = nd; dq[dqt++] = p + 1; }
  if (y > 0 && dist[p - W] > nd) { dist[p - W] = nd; dq[dqt++] = p - W; }
  if (y + 1 < H && dist[p + W] > nd) { dist[p + W] = nd; dq[dqt++] = p + W; }
}

// Аккуратная деконтаминация 2px кромки (убираем кремовый/серый ореол)
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const p = y * W + x;
    const d = dist[p];
    if (d === 0) continue;
    const i = p * 4;
    const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
    const maxC = Math.max(r, g, b), minC = Math.min(r, g, b);
    const sat = maxC - minC;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const distBg = Math.abs(r - BG_R) + Math.abs(g - BG_G) + Math.abs(b - BG_B);
    if (d === 1) {
      if (distBg < 90 || (lum > 165 && sat < 24)) {
        const a = Math.max(0, Math.min(1, (distBg - 22) / 68));
        rgba[i + 3] = Math.round(a * 255);
        if (a > 0.1) {
          rgba[i] = Math.max(0, Math.min(255, Math.round((r - (1 - a) * BG_R) / a)));
          rgba[i + 1] = Math.max(0, Math.min(255, Math.round((g - (1 - a) * BG_G) / a)));
          rgba[i + 2] = Math.max(0, Math.min(255, Math.round((b - (1 - a) * BG_B) / a)));
        }
      } else {
        rgba[i + 3] = 228;
      }
    } else if (d === 2 && (distBg < 64 || (lum > 178 && sat < 20))) {
      const a = Math.max(0.28, Math.min(1, (distBg - 18) / 48));
      rgba[i + 3] = Math.round(a * 255);
    }
  }
}

// Вырезаем подвесной деревянный ящик (x: 720..824, y: 362..482) в отдельный спрайт
const CRATE_X0 = 720, CRATE_Y0 = 362, CRATE_X1 = 824, CRATE_Y1 = 482;
const CW = CRATE_X1 - CRATE_X0, CH = CRATE_Y1 - CRATE_Y0;
const crateBuf = Buffer.alloc(CW * CH * 4);
for (let y = 0; y < CH; y++) {
  for (let x = 0; x < CW; x++) {
    const sx = CRATE_X0 + x, sy = CRATE_Y0 + y;
    const si = (sy * W + sx) * 4;
    const di = (y * CW + x) * 4;
    crateBuf[di] = rgba[si];
    crateBuf[di + 1] = rgba[si + 1];
    crateBuf[di + 2] = rgba[si + 2];
    crateBuf[di + 3] = rgba[si + 3];
  }
}

let cx0 = CW, cy0 = CH, cx1 = 0, cy1 = 0;
for (let y = 0; y < CH; y++) {
  for (let x = 0; x < CW; x++) {
    if (crateBuf[(y * CW + x) * 4 + 3] > 20) {
      if (x < cx0) cx0 = x;
      if (x > cx1) cx1 = x;
      if (y < cy0) cy0 = y;
      if (y > cy1) cy1 = y;
    }
  }
}
cx0 = Math.max(0, cx0 - 2); cy0 = Math.max(0, cy0 - 2);
cx1 = Math.min(CW - 1, cx1 + 2); cy1 = Math.min(CH - 1, cy1 + 2);

// Очищаем ТОЛЬКО вертикальный канат и подвесной ящик с основного здания (диагональный трос и шкив остаются нетронутыми!)
for (let y = 327; y <= 486; y++) {
  for (let x = 720; x <= 828; x++) {
    // Диагональный трос идёт от (754, 300) к (695, 372), т.е. лежит строго левее этой прямой
    const diagGuard = 758 - (y - 300) * 0.86;
    if (y < 372 && x < diagGuard) continue;
    const i = (y * W + x) * 4;
    rgba[i + 3] = 0;
  }
}

// Мягкое растушёвывание ТОЛЬКО внешнего зелёного травяного газона внизу (y >= 672)
for (let y = 672; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const p = y * W + x;
    const d = dist[p];
    if (d === 0 || d > 16) continue;
    const i = p * 4;
    const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
    const isGrass = (g > r + 4 && g > b + 16 && g > 108);
    if (isGrass) {
      const t = Math.max(0, Math.min(1, (d - 1) / 14));
      const smooth = t * t * (3 - 2 * t);
      rgba[i + 3] = Math.round(rgba[i + 3] * smooth);
    }
  }
}

// Плотная обрезка основного спрайта
let bx0 = W, by0 = H, bx1 = 0, by1 = 0;
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    if (rgba[(y * W + x) * 4 + 3] > 10) {
      if (x < bx0) bx0 = x;
      if (x > bx1) bx1 = x;
      if (y < by0) by0 = y;
      if (y > by1) by1 = y;
    }
  }
}
bx0 = Math.max(0, bx0 - 4); by0 = Math.max(0, by0 - 4);
bx1 = Math.min(W - 1, bx1 + 4); by1 = Math.min(H - 1, by1 + 4);
const BW = bx1 - bx0 + 1, BH = by1 - by0 + 1;

const mainCrop = Buffer.alloc(BW * BH * 4);
for (let y = 0; y < BH; y++) {
  const srcOff = ((by0 + y) * W + bx0) * 4;
  rgba.copy(mainCrop, y * BW * 4, srcOff, srcOff + BW * 4);
}

const mainPng = '/tmp/storehouse-main.png';
const cratePng = '/tmp/storehouse-crate.png';
const targetW = 520;
const targetH = Math.round(BH * targetW / BW);
execFileSync('convert', [
  '-size', `${BW}x${BH}`, '-depth', '8', 'rgba:-',
  '-filter', 'Lanczos', '-resize', `${targetW}x${targetH}!`,
  'PNG32:' + mainPng
], { input: mainCrop });

const cCropW = cx1 - cx0 + 1, cCropH = cy1 - cy0 + 1;
const crateCrop = Buffer.alloc(cCropW * cCropH * 4);
for (let y = 0; y < cCropH; y++) {
  const srcOff = ((cy0 + y) * CW + cx0) * 4;
  crateBuf.copy(crateCrop, y * cCropW * 4, srcOff, srcOff + cCropW * 4);
}
const crateTargetW = Math.round(cCropW * (targetW / BW));
const crateTargetH = Math.round(cCropH * (targetH / BH));
execFileSync('convert', [
  '-size', `${cCropW}x${cCropH}`, '-depth', '8', 'rgba:-',
  '-filter', 'Lanczos', '-resize', `${crateTargetW}x${crateTargetH}!`,
  'PNG32:' + cratePng
], { input: crateCrop });

const mainWebp = path.join(OUT_DIR, 'storehouse.webp');
const crateWebp = path.join(OUT_DIR, 'storehouse-crate.webp');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', mainPng, '-c:v', 'libwebp', '-quality', '84', '-compression_level', '6', '-pix_fmt', 'yuva420p', mainWebp]);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', cratePng, '-c:v', 'libwebp', '-quality', '86', '-compression_level', '6', '-pix_fmt', 'yuva420p', crateWebp]);

const previewDay = path.join(__dirname, '..', '.playwright-cli', 'storehouse-extract-preview.png');
execFileSync('convert', [
  '-size', '560x560', 'xc:#6f9646',
  mainPng, '-geometry', '+20+20', '-composite',
  cratePng, '-geometry', `+${20 + Math.round((CRATE_X0 + cx0 - bx0) * targetW / BW)}+${20 + Math.round((CRATE_Y0 + cy0 - by0) * targetH / BH)}`, '-composite',
  previewDay
]);

const meta = {
  srcSize: [W, H],
  crop: { x: bx0, y: by0, w: BW, h: BH },
  outMain: { w: targetW, h: targetH, bytes: fs.statSync(mainWebp).size },
  crateSrc: { x: CRATE_X0 + cx0, y: CRATE_Y0 + cy0, w: cCropW, h: cCropH },
  outCrate: { w: crateTargetW, h: crateTargetH, bytes: fs.statSync(crateWebp).size }
};
console.log('EXTRACTION_V2_OK:', JSON.stringify(meta, null, 2));
