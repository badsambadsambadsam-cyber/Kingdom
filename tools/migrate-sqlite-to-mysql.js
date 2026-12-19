#!/usr/bin/env node
/*
 * Перенос прогресса старых игроков (мира, учётных записей с паролями, альянсов и чата)
 * из файла SQLite (например, save/kingdoms.db со старого VDS) в MariaDB/MySQL.
 *
 * Режимы работы:
 *   1) Безопасное слияние (по умолчанию): добавляет старых игроков и их аккаунты из SQLite
 *      в текущий мир MariaDB, не удаляя уже существующих игроков MariaDB.
 *      Если MariaDB пустая — переносит мир целиком автоматически.
 *   2) Полная замена (--replace): полностью очищает таблицы MariaDB и переносит весь мир,
 *      всех игроков, альянсы, аккаунты и чат из файла SQLite 1-в-1.
 *   3) Просмотр без записи (--dry-run): показывает, какие игроки и аккаунты лежат в SQLite.
 *
 * Примеры запуска (параметры MariaDB берутся из .env или переменных окружения):
 *   node tools/migrate-sqlite-to-mysql.js save/kingdoms.db --dry-run
 *   node tools/migrate-sqlite-to-mysql.js save/kingdoms.db
 *   node tools/migrate-sqlite-to-mysql.js /путь/к/старому/kingdoms.db --replace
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
  const args = process.argv.slice(2);
  const replace = args.includes('--replace');
  const dryRun = args.includes('--dry-run');
  const fileArg = args.find((a) => !a.startsWith('-'));
  const sqliteFile = fileArg
    ? path.resolve(process.cwd(), fileArg)
    : (process.env.DB || path.join(ROOT, 'save', 'kingdoms.db'));

  if (!fs.existsSync(sqliteFile)) {
    console.error('[ошибка] Файл SQLite не найден: ' + sqliteFile);
    process.exit(1);
  }

  const sqliteStore = new Store(sqliteFile);
  let mysqlStore = null;
  try {
    const srcWorld = sqliteStore.loadWorld();
    const srcAccounts = sqliteStore.allAccounts();
    const srcHumans = srcWorld ? Object.values(srcWorld.players || {}).filter((p) => !p.bot) : [];
    const srcBots = srcWorld ? Object.values(srcWorld.players || {}).filter((p) => p.bot) : [];

    console.log('[sqlite] Файл: ' + sqliteFile);
    console.log('[sqlite] Найдено: игроков=' + srcHumans.length + ', учётных записей=' + srcAccounts.length + ', ИИ=' + srcBots.length);
    if (srcHumans.length > 0) {
      console.log('[sqlite] Список игроков: ' + srcHumans.map((p) => p.name + ' (Ратуша ' + (p.b && p.b.cityhall ? p.b.cityhall.l : 1) + ', мощь ' + Math.round(p.power || 0) + ')').join(', '));
    }

    if (dryRun) {
      console.log('[миграция] Режим --dry-run: изменения в MariaDB не вносились.');
      return;
    }

    const cfg = getMySqlConfig(process.env);
    if (!cfg.configured) {
      console.error('[ошибка] Не заданы параметры MariaDB (' + cfg.missing.join(', ') + '). Укажите их в .env или переменных окружения.');
      process.exit(1);
    }

    mysqlStore = new MySqlStore(cfg);
    await mysqlStore.init();
    const res = await mysqlStore.importFromSqlite(sqliteStore, { replace: replace });
    console.log(
      '[миграция] Готово (' + res.mode + ') -> mariadb://' + mysqlStore.target +
      ' | перенесено игроков: ' + (res.humans != null ? res.humans : res.players) +
      ', учётных записей: ' + res.accounts +
      ', альянсов: ' + (res.alliances || 0) +
      (res.skipped ? ', пропущено дублей: ' + res.skipped : '')
    );
  } finally {
    sqliteStore.close();
    if (mysqlStore) await mysqlStore.close();
  }
}

main().catch((err) => {
  console.error('[миграция] Ошибка:', err && err.message ? err.message : err);
  process.exit(1);
});
