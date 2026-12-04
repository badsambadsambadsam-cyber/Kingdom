#!/usr/bin/env node
/*
 * Перенос мира, учётных записей и чата из локальной SQLite (save/kingdoms.db)
 * в удалённую MySQL-базу (параметры берутся из .env / переменных окружения).
 *
 * Запуск:
 *   DB_TYPE=mysql MYSQL_HOST=147.78.65.207 MYSQL_PORT=3306 MYSQL_USER=... MYSQL_PASSWORD=... MYSQL_DATABASE=... node tools/migrate-sqlite-to-mysql.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { Store } = require('../db.js');
const { MySqlStore, getMySqlConfig } = require('../db-mysql.js');

const ROOT = path.resolve(__dirname, '..');
try {
  const envFile = path.join(ROOT, '.env');
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
} catch (e) { /* */ }

async function main() {
  const cfg = getMySqlConfig(process.env);
  if (!cfg.configured) {
    console.error('[ошибка] Задайте MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD и MYSQL_DATABASE в .env или переменных окружения.');
    process.exit(1);
  }
  const sqliteFile = process.env.DB || path.join(ROOT, 'save', 'kingdoms.db');
  if (!fs.existsSync(sqliteFile)) {
    console.error('[ошибка] Файл SQLite не найден: ' + sqliteFile);
    process.exit(1);
  }

  const sqliteStore = new Store(sqliteFile);
  const mysqlStore = new MySqlStore(cfg);
  try {
    await mysqlStore.init();
    const res = await mysqlStore.importFromSqlite(sqliteStore);
    console.log('[миграция] Готово -> mysql://' + mysqlStore.target +
      ' (правителей: ' + res.players + ', учётных записей: ' + res.accounts + ')');
  } finally {
    sqliteStore.close();
    await mysqlStore.close();
  }
}

main().catch((err) => {
  console.error('[миграция] Ошибка:', err && err.message ? err.message : err);
  process.exit(1);
});
