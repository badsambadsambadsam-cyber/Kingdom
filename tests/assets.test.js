'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const {
  buildAssetBundle,
  extractScriptsFromHtml,
  partitionScripts,
  pickEncoding
} = require('../lib/assets.js');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

test('extractScriptsFromHtml extracts all ordered local scripts from public/index.html', () => {
  const html = fs.readFileSync(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
  const scripts = extractScriptsFromHtml(html);
  assert.ok(scripts.length >= 40, 'expected >= 40 client/shared scripts');
  assert.equal(scripts[0], 'js/config.js');
  assert.equal(scripts[scripts.length - 1], 'js/client/main.js');
});

test('partitionScripts divides scripts into 4 chunks preserving exact execution order', () => {
  const html = fs.readFileSync(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
  const scripts = extractScriptsFromHtml(html);
  const parts = partitionScripts(scripts);
  assert.equal(parts.length, 4);
  assert.deepEqual(parts.map((p) => p.id), ['core', 'buildings', 'sprites', 'ui']);
  const flattened = parts.flatMap((p) => p.files);
  assert.deepEqual(flattened, scripts);
});

test('pickEncoding respects priority (br > gzip > identity) and q=0 rejections', () => {
  assert.equal(pickEncoding('gzip, deflate, br', true, true), 'br');
  assert.equal(pickEncoding('gzip, deflate', true, true), 'gzip');
  assert.equal(pickEncoding('br;q=0, gzip;q=1', true, true), 'gzip');
  assert.equal(pickEncoding('br;q=0.5, gzip;q=0.9', true, true), 'gzip');
  assert.equal(pickEncoding('', true, true), 'identity');
  assert.equal(pickEncoding('br', false, true), 'identity');
});

test('buildAssetBundle generates pre-compressed immutable bundles and rewritten index.html', () => {
  const bundle = buildAssetBundle(PUBLIC_DIR);

  // 1 CSS + 4 JS chunks + 1 manifest
  assert.equal(bundle.scriptChunks.length, 4);
  assert.match(bundle.cssUrl, /^\/assets\/style\.[a-f0-9]{10}\.css$/);
  for (const ch of bundle.scriptChunks) {
    assert.match(ch.url, new RegExp('^/assets/' + ch.id + '\\.[a-f0-9]{10}\\.js$'));
    assert.ok(bundle.routes.has(ch.url));
    const entry = bundle.routes.get(ch.url);
    assert.equal(entry.cacheControl, 'public, max-age=31536000, immutable');
    assert.equal(entry.cors, true);
    assert.ok(entry.gzip.length < entry.raw.length * 0.4, ch.id + ' should compress significantly with gzip');
    assert.ok(entry.br && entry.br.length < entry.raw.length * 0.35, ch.id + ' should compress even better with brotli');
    // Verify decompressed content has progress hook
    const decoded = zlib.brotliDecompressSync(entry.br).toString('utf8');
    assert.ok(decoded.includes('window.__kgStep(' + ch.step + ')'));
  }

  // Rewritten index.html should only have 4 bundled script tags, preloads, and boot splash
  const html = bundle.indexEntry.raw.toString('utf8');
  assert.ok(html.includes('id="boot-splash"'));
  assert.ok(html.includes(bundle.cssUrl));
  const scriptSrcs = [...html.matchAll(/<script\s+defer\s+src="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(scriptSrcs, bundle.scriptChunks.map((c) => c.url));
  assert.equal(html.includes('src="js/client/main.js"'), false, 'individual unbundled script tags must be replaced');

  // Manifest matches bundle URLs and shrinks transfer > 70%
  assert.ok(bundle.routes.has('/assets/manifest.json'));
  assert.equal(bundle.manifest.css, bundle.cssUrl);
  assert.deepEqual(bundle.manifest.scripts, bundle.scriptChunks.map((c) => c.url));
  assert.ok(bundle.manifest.stats.brBytes < bundle.manifest.stats.rawBytes * 0.3);
});

test('sendEntry negotiates Brotli/Gzip and returns 304 Not Modified on matching ETag', () => {
  const bundle = buildAssetBundle(PUBLIC_DIR);
  const entry = bundle.routes.get(bundle.scriptChunks[0].url);

  function mockRes() {
    const out = { status: 0, headers: {}, body: null };
    return {
      writeHead(code, h) { out.status = code; out.headers = h; },
      end(b) { out.body = b || null; },
      out
    };
  }

  // Brotli request
  const rBr = mockRes();
  bundle.sendEntry({ method: 'GET', headers: { 'accept-encoding': 'gzip, br' } }, rBr, entry);
  assert.equal(rBr.out.status, 200);
  assert.equal(rBr.out.headers['Content-Encoding'], 'br');
  assert.equal(rBr.out.headers['Cache-Control'], 'public, max-age=31536000, immutable');
  assert.equal(rBr.out.headers['Access-Control-Allow-Origin'], '*');
  assert.equal(rBr.out.body.length, entry.br.length);

  // Conditional 304 request
  const r304 = mockRes();
  bundle.sendEntry({ method: 'GET', headers: { 'if-none-match': entry.etag, 'accept-encoding': 'br' } }, r304, entry);
  assert.equal(r304.out.status, 304);
  assert.equal(r304.out.body, null);
});
