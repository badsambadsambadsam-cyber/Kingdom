'use strict';

/**
 * Сборщик и кеш сжатых бандлов для быстрого первого открытия игры на мобильных устройствах.
 *
 * Зачем: вместо 48+ отдельных несжатых HTTP/1.1-запросов (2.3+ МБ), сервер при старте
 * склеивает клиентские скрипты в 4 упорядоченных кешируемых чанка + 1 сжатый CSS,
 * заранее сжимает их в Brotli и Gzip и подставляет в index.html с хешем содержимого
 * (Cache-Control: public, max-age=31536000, immutable).
 *
 * При этом public/index.html на диске остаётся совместимым с локальной офлайн-обёрткой (WebViewAssetLoader).
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');

const COMPRESSIBLE_EXT = /^\.(html|js|css|json|svg|txt|md)$/i;
const IMMUTABLE_CACHE = 'public, max-age=31536000, immutable';
const IMAGE_CACHE = 'public, max-age=2592000';
const STATIC_CACHE = 'public, max-age=3600, must-revalidate';

function shaHash(buf, len) {
  return crypto.createHash('sha256').update(buf).digest('hex').slice(0, len || 10);
}

function makeEtag(buf) {
  return '"' + shaHash(buf, 16) + '"';
}

function compressEntry(buf, contentType, cacheControl, cors) {
  const raw = Buffer.isBuffer(buf) ? buf : Buffer.from(buf, 'utf8');
  const etag = makeEtag(raw);
  const gzip = zlib.gzipSync(raw, { level: 6 });
  let br = null;
  if (typeof zlib.brotliCompressSync === 'function') {
    br = zlib.brotliCompressSync(raw, {
      params: {
        [zlib.constants.BROTLI_PARAM_QUALITY]: 5,
        [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw.length
      }
    });
  }
  return {
    raw: raw,
    gzip: gzip,
    br: br,
    etag: etag,
    contentType: contentType,
    cacheControl: cacheControl,
    cors: !!cors
  };
}

/**
 * Выбирает лучшее поддерживаемое кодирование с учётом q-значений (br > gzip > identity).
 */
function pickEncoding(acceptEncoding, hasBr, hasGzip) {
  if (!acceptEncoding || typeof acceptEncoding !== 'string') return 'identity';
  const parts = acceptEncoding.toLowerCase().split(',');
  const weights = {};
  for (let i = 0; i < parts.length; i++) {
    const seg = parts[i].trim();
    if (!seg) continue;
    const pieces = seg.split(';');
    const enc = pieces[0].trim();
    let q = 1;
    for (let j = 1; j < pieces.length; j++) {
      const m = pieces[j].trim().match(/^q=([0-9.]+)$/);
      if (m) q = parseFloat(m[1]);
    }
    if (Number.isFinite(q)) weights[enc] = q;
  }
  const brQ = weights.br !== undefined ? weights.br : -1;
  const gzQ = weights.gzip !== undefined ? weights.gzip : -1;
  if (hasBr && brQ > 0 && brQ >= gzQ) return 'br';
  if (hasGzip && gzQ > 0) return 'gzip';
  if (hasBr && brQ > 0) return 'br';
  return 'identity';
}

/**
 * Извлекает упорядоченный список локальных <script src="..."> из HTML.
 */
function extractScriptsFromHtml(html) {
  const scripts = [];
  const re = /<script\s+[^>]*src="([^"]+)"[^>]*>\s*<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const src = m[1].trim();
    if (!src || /^(https?:)?\/\//i.test(src) || src.startsWith('/')) continue;
    scripts.push(src);
  }
  return scripts;
}

/**
 * Разбивает упорядоченный список скриптов на 4 последовательных чанка примерно равного размера
 * без изменения порядка выполнения. Новые файлы автоматически попадают в соответствующий чанк.
 */
function partitionScripts(scripts) {
  const idxBuildings = scripts.indexOf('js/client/art.js');
  const idxSprites = scripts.indexOf('js/client/art-city.js');
  const idxUi = scripts.indexOf('js/client/net.js');

  if (idxBuildings > 0 && idxSprites > idxBuildings && idxUi > idxSprites) {
    return [
      { id: 'core', step: 1, files: scripts.slice(0, idxBuildings) },
      { id: 'buildings', step: 2, files: scripts.slice(idxBuildings, idxSprites) },
      { id: 'sprites', step: 3, files: scripts.slice(idxSprites, idxUi) },
      { id: 'ui', step: 4, files: scripts.slice(idxUi) }
    ];
  }

  // Запасной равномерный разрез на 4 чанка, если структура скриптов изменится
  const chunkSize = Math.max(1, Math.ceil(scripts.length / 4));
  const out = [];
  const names = ['core', 'buildings', 'sprites', 'ui'];
  for (let i = 0; i < 4; i++) {
    const slice = scripts.slice(i * chunkSize, (i + 1) * chunkSize);
    if (slice.length) out.push({ id: names[i], step: i + 1, files: slice });
  }
  return out;
}

/**
 * Переписывает HTML для раздачи по HTTP: заменяет 48+ отдельных скриптов и style.css
 * на 1 сжатый хешированный CSS + 4 параллельно предзагружаемых сжатых JS-чанка.
 */
function rewriteIndexHtml(html, cssUrl, scriptChunks) {
  const preloadTags = scriptChunks
    .map((c) => '  <link rel="preload" as="script" href="' + c.url + '">')
    .join('\n');

  let out = html.replace(
    /<link\s+rel="stylesheet"\s+href="css\/style\.css"[^>]*>/i,
    '<link rel="stylesheet" href="' + cssUrl + '" onload="window.__kgStep&&window.__kgStep(0)">\n' + preloadTags
  );

  // Удаляем исходный блок отдельных локальных скриптов и подставляем 4 упорядоченных defer-чанка
  let firstReplaced = false;
  const scriptTags = scriptChunks
    .map((c) => '  <script defer src="' + c.url + '" onerror="window.__kgFail&&window.__kgFail(\'' + c.id + '\')"></script>')
    .join('\n');

  out = out.replace(/^[ \t]*<script\s+src="(js\/[^"]+)"[^>]*><\/script>[ \t]*\r?\n?/gm, function () {
    if (firstReplaced) return '';
    firstReplaced = true;
    return scriptTags + '\n';
  });

  return out;
}

/**
 * Строит все предсжатые бандлы, переписанный index.html и manifest.json в памяти.
 */
function buildAssetBundle(publicDir) {
  const root = path.resolve(publicDir);
  const indexPath = path.join(root, 'index.html');
  const cssPath = path.join(root, 'css', 'style.css');

  const rawHtml = fs.readFileSync(indexPath, 'utf8');
  const rawCss = fs.readFileSync(cssPath);
  const scripts = extractScriptsFromHtml(rawHtml);
  const partitions = partitionScripts(scripts);

  const routes = new Map();

  // 1. CSS бандл
  const cssHash = shaHash(rawCss, 10);
  const cssUrl = '/assets/style.' + cssHash + '.css';
  routes.set(cssUrl, compressEntry(rawCss, 'text/css; charset=utf-8', IMMUTABLE_CACHE, true));

  // 2. 4 JS бандла в точном порядке выполнения
  const scriptChunks = [];
  let totalRawBytes = rawCss.length;
  let totalGzipBytes = routes.get(cssUrl).gzip.length;
  let totalBrBytes = routes.get(cssUrl).br ? routes.get(cssUrl).br.length : totalGzipBytes;

  for (let i = 0; i < partitions.length; i++) {
    const part = partitions[i];
    const buffers = [];
    for (let j = 0; j < part.files.length; j++) {
      const rel = part.files[j];
      const abs = path.normalize(path.join(root, rel));
      if (!abs.startsWith(root + path.sep)) {
        throw new Error('Unsafe script path in index.html: ' + rel);
      }
      buffers.push(Buffer.from('/* ' + rel + ' */\n', 'utf8'));
      buffers.push(fs.readFileSync(abs));
      buffers.push(Buffer.from('\n;\n', 'utf8'));
    }
    buffers.push(Buffer.from('if(typeof window!=="undefined"&&window.__kgStep){window.__kgStep(' + part.step + ');}\n', 'utf8'));
    const combined = Buffer.concat(buffers);
    const hash = shaHash(combined, 10);
    const url = '/assets/' + part.id + '.' + hash + '.js';
    const entry = compressEntry(combined, 'application/javascript; charset=utf-8', IMMUTABLE_CACHE, true);
    routes.set(url, entry);
    scriptChunks.push({
      id: part.id,
      step: part.step,
      url: url,
      files: part.files.length,
      rawBytes: combined.length,
      gzipBytes: entry.gzip.length,
      brBytes: entry.br ? entry.br.length : entry.gzip.length
    });
    totalRawBytes += combined.length;
    totalGzipBytes += entry.gzip.length;
    totalBrBytes += entry.br ? entry.br.length : entry.gzip.length;
  }

  // 3. Переписанный index.html (без кеширования, с ETag, чтобы свежие хеши всегда подхватывались сразу)
  const bundledHtml = rewriteIndexHtml(rawHtml, cssUrl, scriptChunks);
  const indexEntry = compressEntry(bundledHtml, 'text/html; charset=utf-8', 'no-cache', false);

  // 4. Манифест для внешнего загрузчика (Яндекс Игры) — 5 запросов вместо 49!
  const manifestObj = {
    version: shaHash(Buffer.from(cssUrl + scriptChunks.map((c) => c.url).join(',')), 10),
    css: cssUrl,
    scripts: scriptChunks.map((c) => c.url),
    stats: {
      originalFiles: scripts.length + 1,
      bundleFiles: scriptChunks.length + 1,
      rawBytes: totalRawBytes,
      gzipBytes: totalGzipBytes,
      brBytes: totalBrBytes
    }
  };
  const manifestEntry = compressEntry(
    JSON.stringify(manifestObj),
    'application/json; charset=utf-8',
    'no-cache',
    true
  );
  routes.set('/assets/manifest.json', manifestEntry);

  // Кеш сжатых одиночных статических файлов (для прямых запросов /js/..., /img/..., /css/...)
  const fileCache = new Map();

  function sendEntry(req, res, entry) {
    const headers = {
      'Content-Type': entry.contentType,
      'Cache-Control': entry.cacheControl,
      'ETag': entry.etag,
      'Vary': 'Accept-Encoding'
    };
    if (entry.cors) headers['Access-Control-Allow-Origin'] = '*';

    const inm = req.headers && req.headers['if-none-match'];
    if (inm && inm.indexOf(entry.etag) >= 0) {
      res.writeHead(304, headers);
      res.end();
      return;
    }

    const enc = pickEncoding(req.headers && req.headers['accept-encoding'], !!entry.br, !!entry.gzip);
    let body = entry.raw;
    if (enc === 'br' && entry.br) {
      body = entry.br;
      headers['Content-Encoding'] = 'br';
    } else if (enc === 'gzip' && entry.gzip) {
      body = entry.gzip;
      headers['Content-Encoding'] = 'gzip';
    }
    headers['Content-Length'] = body.length;
    res.writeHead(200, headers);
    if (req.method === 'HEAD') res.end();
    else res.end(body);
  }

  function serveStaticFile(req, res, filePath, mimeType) {
    fs.stat(filePath, (stErr, stat) => {
      if (stErr || !stat.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('404 — не найдено');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      const cacheKey = filePath + ':' + stat.mtimeMs + ':' + stat.size;
      const cached = fileCache.get(cacheKey);
      if (cached) {
        sendEntry(req, res, cached);
        return;
      }
      fs.readFile(filePath, (readErr, buf) => {
        if (readErr) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('404 — не найдено');
          return;
        }
        const isImg = /^\.(webp|jpe?g|png|svg|ico)$/.test(ext);
        const isHtml = ext === '.html';
        const cacheControl = isImg ? IMAGE_CACHE : (isHtml ? 'no-cache' : STATIC_CACHE);
        const cors = /^\.(css|js|webp|jpe?g|png|svg|ico|json)$/.test(ext);
        let entry;
        if (COMPRESSIBLE_EXT.test(ext) && buf.length >= 256) {
          entry = compressEntry(buf, mimeType, cacheControl, cors);
        } else {
          entry = {
            raw: buf,
            gzip: null,
            br: null,
            etag: makeEtag(buf),
            contentType: mimeType,
            cacheControl: cacheControl,
            cors: cors
          };
        }
        if (fileCache.size > 200) fileCache.clear();
        fileCache.set(cacheKey, entry);
        sendEntry(req, res, entry);
      });
    });
  }

  return {
    routes: routes,
    indexEntry: indexEntry,
    manifest: manifestObj,
    scriptChunks: scriptChunks,
    cssUrl: cssUrl,
    sendEntry: sendEntry,
    serveStaticFile: serveStaticFile
  };
}

module.exports = {
  buildAssetBundle,
  extractScriptsFromHtml,
  partitionScripts,
  rewriteIndexHtml,
  pickEncoding,
  makeEtag
};
