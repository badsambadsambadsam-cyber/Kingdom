/*
 * Сборка однофайловых версий игры:
 *   dist/kingdoms-offline.html  — полностью самостоятельная страница (одиночная игра, открывается двойным щелчком)
 *   dist/kingdoms-artifact.html — то же содержимое без <!doctype>/<html>/<head>/<body> (для публикации как Artifact)
 * Запуск: node tools/build.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const PUB = path.join(ROOT, 'public');
const html = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(PUB, 'css/style.css'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]);
const js = scripts.map((s) => '/* ===== ' + s + ' ===== */\n' + fs.readFileSync(path.join(PUB, s), 'utf8').replace(/<\/script/gi, '<\\/script')).join('\n');
const body = html.split('<body>')[1].split('<script')[0].trim();
const title = '<title>Королевства</title>';
const content = title + '\n<style>\n' + css + '\n</style>\n' + body + '\n<script>\n' + js + '\n</script>\n';
fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'dist/kingdoms-artifact.html'), content);
const full = '<!doctype html>\n<html lang="ru">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">\n' +
  title + '\n<style>\n' + css + '\n</style>\n</head>\n<body>\n' + body + '\n<script>\n' + js + '\n</script>\n</body>\n</html>\n';
fs.writeFileSync(path.join(ROOT, 'dist/kingdoms-offline.html'), full);
console.log('Готово: dist/kingdoms-offline.html (' + Math.round(full.length / 1024) + ' КБ), dist/kingdoms-artifact.html');
