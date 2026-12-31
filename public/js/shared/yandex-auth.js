/*
 * Королевства — чистые вспомогательные функции для Яндекс Игр:
 *   - определение языка по ISO 639-1 (требование 2.14 Яндекс Игр);
 *   - валидация идентификатора игрока player.getUniqueID();
 *   - генерация безопасного уникального имени правителя без форм регистрации.
 * Работает как в Node.js (server.js / тесты), так и в браузере (window.YandexAuth).
 */
(function (root) {
  'use strict';

  const CIS_RU_LANGS = new Set(['ru', 'be', 'kk', 'uk', 'uz', 'ky', 'tg']);
  const SUPPORTED_LANGS = ['ru', 'en'];

  function normalizeLangCode(raw) {
    if (!raw || typeof raw !== 'string') return '';
    return raw.trim().toLowerCase().replace(/_/g, '-').split('-')[0];
  }

  /**
   * Автоопределение языка игры (п. 2.14 требований Яндекс Игр):
   * приоритет — ysdk.environment.i18n.lang, затем язык браузера, затем резервный ('en' или fallback).
   */
  function resolveLanguage(sdkLang, browserLangs, defaultFallback) {
    const fallback = SUPPORTED_LANGS.includes(defaultFallback) ? defaultFallback : 'en';
    const candidates = [];
    if (sdkLang) candidates.push(sdkLang);
    if (Array.isArray(browserLangs)) {
      for (const l of browserLangs) if (l) candidates.push(l);
    } else if (typeof browserLangs === 'string' && browserLangs) {
      candidates.push(browserLangs);
    }
    for (const item of candidates) {
      const code = normalizeLangCode(item);
      if (!code) continue;
      if (CIS_RU_LANGS.has(code)) return 'ru';
      if (code === 'en') return 'en';
      // Для любого другого неподдерживаемого языка из SDK сразу возвращаем резервный английский
      return fallback;
    }
    return fallback;
  }

  function validateYandexId(raw) {
    if (typeof raw !== 'string') return { error: 'Некорректный идентификатор игрока Яндекса' };
    const id = raw.trim();
    if (id.length < 8 || id.length > 128) return { error: 'Некорректная длина идентификатора игрока Яндекса' };
    if (!/^[A-Za-z0-9_\-:=/+.]+$/.test(id)) return { error: 'Недопустимые символы в идентификаторе игрока Яндекса' };
    return { id: id };
  }

  function sanitizeDisplayName(raw) {
    if (typeof raw !== 'string') return '';
    const cleaned = raw
      .replace(/[^\p{L}\p{N}_\- ]+/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 16)
      .trim();
    return cleaned.length >= 3 ? cleaned : '';
  }

  function pickUniqueRulerName(preferredName, lang, isTakenFn, suffixSeed) {
    const taken = typeof isTakenFn === 'function' ? isTakenFn : () => false;
    const base = sanitizeDisplayName(preferredName);
    if (base && !taken(base)) return base;

    const prefix = lang === 'en' ? 'Ruler' : 'Правитель';
    const seedNum = Math.abs(Number(suffixSeed) || 1000) % 9000 + 1000;

    if (base) {
      const shortBase = base.slice(0, 11).trim();
      for (let i = 0; i < 40; i++) {
        const candidate = (shortBase + ' ' + ((seedNum + i * 7) % 9000 + 1000)).slice(0, 16).trim();
        if (candidate.length >= 3 && !taken(candidate)) return candidate;
      }
    }

    for (let i = 0; i < 200; i++) {
      const n = ((seedNum + i * 13) % 90000) + 1000;
      const candidate = (prefix + ' ' + n).slice(0, 16).trim();
      if (!taken(candidate)) return candidate;
    }

    return (prefix + ' ' + Date.now().toString(36).slice(-5)).slice(0, 16);
  }

  const api = {
    CIS_RU_LANGS: CIS_RU_LANGS,
    SUPPORTED_LANGS: SUPPORTED_LANGS,
    normalizeLangCode: normalizeLangCode,
    resolveLanguage: resolveLanguage,
    validateYandexId: validateYandexId,
    sanitizeDisplayName: sanitizeDisplayName,
    pickUniqueRulerName: pickUniqueRulerName
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.YandexAuth = api;
})(typeof window !== 'undefined' ? window : globalThis);
