/*
 * Королевства — автоопределение языка и локализация интерфейса (RU / EN).
 * Соответствует п. 2.14 требований Яндекс Игр:
 * язык определяется при запуске из ysdk.environment.i18n.lang (с резервным EN),
 * а вне Яндекс Игр — по языку браузера (по умолчанию RU для СНГ/РФ).
 */
(function () {
  'use strict';

  const YA = window.YandexAuth || null;
  const CIS_RU = new Set(['ru', 'be', 'kk', 'uk', 'uz', 'ky', 'tg']);

  function resolveLang(sdkLang, browserLangs, fallback) {
    if (YA && YA.resolveLanguage) return YA.resolveLanguage(sdkLang, browserLangs, fallback);
    const fb = fallback === 'ru' ? 'ru' : 'en';
    const list = [];
    if (sdkLang) list.push(sdkLang);
    if (Array.isArray(browserLangs)) list.push.apply(list, browserLangs);
    else if (typeof browserLangs === 'string' && browserLangs) list.push(browserLangs);
    for (const raw of list) {
      if (!raw || typeof raw !== 'string') continue;
      const code = raw.trim().toLowerCase().replace(/_/g, '-').split('-')[0];
      if (!code) continue;
      if (CIS_RU.has(code)) return 'ru';
      if (code === 'en') return 'en';
      return fb;
    }
    return fb;
  }

  const STR = {
    ru: {
      title: 'Королевства',
      subtitle: 'Стройте город, развивайте науку, собирайте командиров и сражайтесь за королевство',
      loadingTitle: 'Загрузка королевства…',
      loadingYandexSdk: 'Подключение к платформе Яндекс Игр…',
      loadingYandexPlayer: 'Входим в ваше королевство…',
      loadingAssets: 'Загружаем ресурсы с сервера игры…',
      hostErrorTitle: 'Не удалось подключиться к серверу игры',
      hostErrorDesc: 'Сервер {host} временно недоступен или соединение прервалось. Проверьте подключение к интернету и выберите действие ниже:',
      hostErrorDetail: 'Причина: {reason}',
      btnRetry: 'Повторить подключение',
      btnReload: 'Перезагрузить страницу',
      btnOffline: 'Играть автономно',
      offlineHint: 'В автономном режиме можно сразу развивать город и сражаться с ИИ-правителями прямо в браузере, а к общему серверу вернуться позже.',
      connLost: 'Соединение с сервером потеряно. Переподключение…',
      connRetry: 'Повторить',
      connReload: 'Обновить',
      connOffline: 'Автономно',
      yandexMode: 'Яндекс Игры (вход без пароля)',
      yandexSaveInfo: 'Прогресс привязан к вашему профилю Яндекс Игр и сохраняется на сервере',
      offlineMode: 'Автономная игра (сохранение в браузере)',
      langLabel: 'Язык интерфейса',
      langAutoRu: 'Русский (авто)',
      langAutoEn: 'English (auto)',
      reconnecting: 'Подключаемся к серверу…',
      offlineStarted: 'Запущен автономный режим — прогресс сохраняется в браузере',
      nav_map: 'Карта', nav_city: 'Город', nav_cmds: 'Командиры', nav_items: 'Предметы',
      nav_tavern: 'Таверна', nav_market: 'Рынок', nav_alliance: 'Альянс',
      nav_mail: 'Почта', nav_quests: 'Задания', nav_chat: 'Чат', nav_more: 'Ещё',
      more_army: 'Армия', more_ranking: 'Рейтинг', more_shop: 'Лавка', more_vip: 'VIP',
      more_profile: 'Правитель', more_cityinfo: 'Обзор города', more_settings: 'Настройки',
      map_home: '⌂ Домой', map_home_title: 'К моему городу', map_barbs: 'Варвары', map_find: 'Найти',
      zoom_in: 'Приблизить', zoom_out: 'Отдалить',
      queues_toggle: 'Свернуть панель очередей'
    },
    en: {
      title: 'Kingdoms',
      subtitle: 'Build your city, research technology, recruit commanders, and conquer the kingdom',
      loadingTitle: 'Loading kingdom…',
      loadingYandexSdk: 'Connecting to Yandex Games…',
      loadingYandexPlayer: 'Entering your kingdom…',
      loadingAssets: 'Loading game files from server…',
      hostErrorTitle: 'Unable to connect to the game server',
      hostErrorDesc: 'The server {host} is temporarily unavailable or the connection was interrupted. Please check your internet connection and choose an action:',
      hostErrorDetail: 'Details: {reason}',
      btnRetry: 'Retry connection',
      btnReload: 'Reload page',
      btnOffline: 'Play offline',
      offlineHint: 'In offline mode you can build your city and battle AI rulers right in the browser, then reconnect to the online server anytime.',
      connLost: 'Connection to server lost. Reconnecting…',
      connRetry: 'Retry',
      connReload: 'Reload',
      connOffline: 'Offline',
      yandexMode: 'Yandex Games (instant profile)',
      yandexSaveInfo: 'Progress is linked to your Yandex Games profile and saved on the server',
      offlineMode: 'Offline mode (saved in browser)',
      langLabel: 'Interface language',
      langAutoRu: 'Русский (auto)',
      langAutoEn: 'English (auto)',
      reconnecting: 'Reconnecting to server…',
      offlineStarted: 'Offline mode started — progress is saved in your browser',
      nav_map: 'Map', nav_city: 'City', nav_cmds: 'Commanders', nav_items: 'Items',
      nav_tavern: 'Tavern', nav_market: 'Market', nav_alliance: 'Alliance',
      nav_mail: 'Mail', nav_quests: 'Quests', nav_chat: 'Chat', nav_more: 'More',
      more_army: 'Army', more_ranking: 'Ranking', more_shop: 'Shop', more_vip: 'VIP',
      more_profile: 'Governor', more_cityinfo: 'City Overview', more_settings: 'Settings',
      map_home: '⌂ Home', map_home_title: 'Center on my city', map_barbs: 'Barbarians', map_find: 'Find',
      zoom_in: 'Zoom in', zoom_out: 'Zoom out',
      queues_toggle: 'Toggle queues panel'
    }
  };

  // Точный словарь перевода ключевых терминов интерфейса (применяется только при lang === 'en')
  const RU_TO_EN = {
    'Королевства': 'Kingdoms',
    'Карта': 'Map', 'Город': 'City', 'Командиры': 'Commanders', 'Предметы': 'Items',
    'Таверна': 'Tavern', 'Рынок': 'Market', 'Альянс': 'Alliance', 'Почта': 'Mail',
    'Задания': 'Quests', 'Чат': 'Chat', 'Ещё': 'More', 'Армия': 'Army', 'Рейтинг': 'Ranking',
    'Лавка': 'Shop', 'Правитель': 'Governor', 'Обзор города': 'City Overview', 'Настройки': 'Settings',
    'Вход': 'Sign In', 'Регистрация': 'Register', 'Войти': 'Sign In', 'Создать правителя': 'Create Ruler',
    'Продолжить': 'Continue', 'Начать игру': 'Start Game', 'Новая игра': 'New Game',
    'Имя правителя': 'Ruler name', 'Пароль': 'Password', 'Пароль (от 6 символов)': 'Password (min 6 chars)',
    'Повторите пароль': 'Confirm password', 'Выберите цивилизацию': 'Choose civilization', 'Цивилизация': 'Civilization',
    'Звуки': 'Sound effects', 'Упрощённая графика (меньше анимации)': 'Low graphics (less animation)',
    'Подписи зданий в городе': 'Building labels in city', 'Выйти в меню': 'Return to menu',
    'Начать заново': 'Start over', 'Об игре': 'About', 'Смена пароля': 'Change password',
    'Сменить пароль': 'Change password', 'Режим': 'Mode', 'Королевство': 'Kingdom', 'Хранение': 'Storage',
    'Мощь': 'Power', 'Войск': 'Troops', 'Очки убийств': 'Kill Points', 'Побед / поражений': 'Wins / Losses',
    'Побеждено варваров': 'Barbarians defeated', 'Собрано ресурсов': 'Resources gathered',
    'Обучено войск': 'Troops trained', 'Погибло войск': 'Troops lost', 'В городе': 'In city',
    'Раненые': 'Wounded', 'В госпиталь': 'To Hospital', 'Улучшить': 'Upgrade', 'Построить': 'Build',
    'Собрать': 'Collect', 'Ускорить': 'Speed up', 'Отмена': 'Cancel', 'Закрыть': 'Close',
    'Обучить': 'Train', 'Изучить': 'Research', 'Лечить': 'Heal', 'Открыть': 'Open', 'Купить': 'Buy',
    'Продать': 'Sell', 'Создать': 'Create', 'Отправить': 'Send', 'Атаковать': 'Attack',
    'Разведка': 'Scout', 'Сбор': 'Gather', 'Поход': 'March', 'Возврат': 'Return', 'Помочь': 'Help',
    'Помощь': 'Help', 'Получить': 'Claim', 'Награда': 'Reward', 'Еда': 'Food', 'Дерево': 'Wood',
    'Камень': 'Stone', 'Золото': 'Gold', 'Самоцветы': 'Gems', 'ОД': 'AP', 'Строительство': 'Building',
    'Обучение': 'Training', 'Наука': 'Research', 'Лечение': 'Healing', 'Свободно': 'Idle',
    'Нет сообщений': 'No messages', 'Мир': 'World', 'Найти': 'Find', 'Варвары': 'Barbarians',
    '⌂ Домой': '⌂ Home', 'Кузница': 'Blacksmith', 'Академия': 'Academy', 'Госпиталь': 'Hospital',
    'Казарма': 'Barracks', 'Стрельбище': 'Archery Range', 'Конюшня': 'Stable',
    'Осадная мастерская': 'Siege Workshop', 'Ратуша': 'City Hall', 'Ферма': 'Farm',
    'Лесопилка': 'Lumber Mill', 'Каменоломня': 'Quarry', 'Золотой рудник': 'Gold Mine',
    'Склад': 'Storehouse', 'Стена': 'Wall', 'Дозорная башня': 'Watchtower',
    'Центр альянса': 'Alliance Center', 'Лагерь разведчиков': 'Scout Camp', 'Замок': 'Castle',
    'Торговый пост': 'Trading Post', 'Курьерская станция': 'Courier Station',
    'Хижина строителя': "Builder's Hut", 'Монумент': 'Monument', 'Лицей мудрости': 'Lyceum of Wisdom',
    'Соединение с сервером потеряно. Переподключение…': 'Connection to server lost. Reconnecting…',
    'Стройте город, развивайте науку, собирайте командиров и сражайтесь за королевство': 'Build your city, research technology, recruit commanders, and conquer the kingdom',
    'Нет учётной записи?': 'No account yet?',
    'Зарегистрируйтесь': 'Register',
    '— прогресс хранится на сервере.': '— progress is saved on the server.',
    'Данные основаны на Rise of Kingdoms Wiki (CC BY-SA). Фанатский проект, не связан с Lilith Games.': 'Game data inspired by Rise of Kingdoms Wiki (CC BY-SA). Fan project, not affiliated with Lilith Games.',
    'Прогресс сохраняется на сервере': 'Progress is saved on the server',
    'После смены пароля другие устройства выйдут из игры.': 'Changing your password will sign out other devices.',
    'Подключение…': 'Connecting…', 'Да': 'Yes', 'Нет': 'No', 'OK': 'OK',
    'Квесты': 'Quests', 'Строители': 'Builders', 'Ресурсы': 'Resources', 'Действия': 'Actions',
    'Уровень': 'Level', 'Сила': 'Power', 'Защита': 'Defense', 'Атака': 'Attack', 'Здоровье': 'Health',
    'онлайн': 'online', 'Игроки в сети': 'Online players', 'Сторожевая башня': 'Watchtower', 'Казармы': 'Barracks'
  };

  const BLD_EN = {
    cityhall: 'City Hall', farm: 'Farm', lumbermill: 'Lumber Mill', quarry: 'Quarry', goldmine: 'Gold Mine',
    barracks: 'Barracks', archeryrange: 'Archery Range', stable: 'Stable', siegeworkshop: 'Siege Workshop',
    academy: 'Academy', hospital: 'Hospital', storehouse: 'Storehouse', wall: 'Wall',
    watchtower: 'Watchtower', tavern: 'Tavern', alliancecenter: 'Alliance Center', scoutcamp: 'Scout Camp',
    castle: 'Castle', tradingpost: 'Trading Post', courier: 'Courier Station', buildershut: "Builder's Hut",
    monument: 'Monument', shop: 'Shop', lyceum: 'Lyceum', blacksmith: 'Blacksmith'
  };

  const CIV_EN = {
    rome: 'Rome', germany: 'Germany', britain: 'Britain', france: 'France',
    spain: 'Spain', china: 'China', japan: 'Japan', korea: 'Korea',
    arabia: 'Arabia', ottoman: 'Ottoman Empire', byzantium: 'Byzantium', vikings: 'Vikings'
  };

  const NODE_EN = {
    food: 'Cropland', wood: 'Logging Camp', stone: 'Stone Deposit', gold: 'Gold Deposit', gems: 'Gem Deposit'
  };

  let dataPatched = false;
  let observerStarted = false;

  const I18N = {
    lang: 'ru',
    rawLang: '',
    source: 'default',

    detect: function (sdkLang) {
      const browserLangs = (typeof navigator !== 'undefined')
        ? (Array.isArray(navigator.languages) && navigator.languages.length ? navigator.languages : [navigator.language || ''])
        : [];
      const isYa = !!(window.KG_YANDEX || (window.KG_CONFIG && window.KG_CONFIG.yandex) || sdkLang || window.KG_SDK_LANG);
      let urlLang = '';
      try {
        if (typeof location !== 'undefined' && location.search) {
          const p = new URLSearchParams(location.search);
          urlLang = p.get('lang') || '';
        }
      } catch (e) { /* */ }

      if (isYa) {
        const resolved = resolveLang(sdkLang || window.KG_SDK_LANG || '', browserLangs, 'en');
        this.rawLang = String(sdkLang || window.KG_SDK_LANG || (browserLangs[0] || ''));
        this.source = (sdkLang || window.KG_SDK_LANG) ? 'yandex' : 'browser';
        return this.setLang(resolved);
      }

      // На основном сайте и в RuStore язык по умолчанию русский (если не задан ?lang=en)
      const resolved = urlLang ? resolveLang(urlLang, null, 'ru') : 'ru';
      this.rawLang = urlLang || 'ru';
      this.source = urlLang ? 'query' : 'default';
      return this.setLang(resolved);
    },

    setLang: function (code) {
      const lang = code === 'en' ? 'en' : 'ru';
      this.lang = lang;
      window.KG_LANG = lang;
      if (typeof document !== 'undefined') {
        document.documentElement.lang = lang;
        document.title = this.t('title');
      }
      if (lang === 'en') {
        this.applyEnglishData();
        this.startDomTranslator();
      }
      return lang;
    },

    t: function (key, vars) {
      const dict = STR[this.lang] || STR.ru;
      let s = dict[key] !== undefined ? dict[key] : (STR.ru[key] !== undefined ? STR.ru[key] : key);
      if (vars && typeof vars === 'object') {
        for (const k in vars) s = s.replace(new RegExp('\\{' + k + '\\}', 'g'), String(vars[k]));
      }
      return s;
    },

    translateText: function (text) {
      if (this.lang !== 'en' || typeof text !== 'string' || !text) return text;
      const trimmed = text.trim();
      if (!trimmed) return text;
      if (RU_TO_EN[trimmed]) return text.replace(trimmed, RU_TO_EN[trimmed]);
      // Частые шаблоны с цифрами и описаниями
      let out = text;
      out = out.replace(/«Королевства» — фанатская браузерная стратегия[\s\S]*$/g,
        'Kingdoms is a browser real-time strategy game. All artwork is original. Fan project inspired by ');
      out = out.replace(/Rise of Kingdoms\s*—\s*товарный знак Lilith Games;\s*проект с ними не связан\./g,
        'Rise of Kingdoms is a trademark of Lilith Games; this project is not affiliated with them.');
      out = out.replace(/Размер\s+(\d+×\d+),\s*зерно\s+(\d+)/g, 'Size $1, seed $2');
      out = out.replace(/(^|\s)ОД\s+(\d+)/g, '$1AP $2');
      out = out.replace(/Очки действий:\s*/g, 'Action Points: ');
      out = out.replace(/Строитель\s+(\d+)\s+свободен/g, 'Builder $1 idle');
      out = out.replace(/Улучшить\s+Ратушу\s+до\s+(\d+)\s+уровня/g, 'Upgrade City Hall to Lv.$1');
      out = out.replace(/(\d+)д\s+(\d+)ч\s+(\d+)м/g, '$1d $2h $3m');
      out = out.replace(/(\d+)ч\s+(\d+)м/g, '$1h $2m');
      out = out.replace(/(\d+)м\s+(\d+)с/g, '$1m $2s');
      out = out.replace(/(^|\s)ур\.\s*(\d+)/gi, '$1Lv.$2');
      out = out.replace(/Ратуша\s+(\d+)/g, 'City Hall $1');
      out = out.replace(/Мощь:\s*/g, 'Power: ');
      out = out.replace(/Онлайн:\s*/g, 'Online: ');
      out = out.replace(/Координаты:\s*/g, 'Coordinates: ');
      out = out.replace(/Отрядов в походе:\s*/g, 'Marches: ');
      out = out.replace(/Варвары ур\.\s*/g, 'Barbarians Lv.');
      out = out.replace(/Крепость варваров ур\.\s*/g, 'Barbarian Fort Lv.');
      out = out.replace(/Найти:\s*/g, 'Find: ');
      out = out.replace(/Задание:\s*/g, 'Quest: ');
      return out;
    },

    applyEnglishData: function () {
      if (dataPatched || !window.GameData) return;
      dataPatched = true;
      const D = window.GameData;
      if (D.BUILDINGS) {
        for (const k in BLD_EN) if (D.BUILDINGS[k]) D.BUILDINGS[k].name = BLD_EN[k];
      }
      if (D.CIVS) {
        for (const k in CIV_EN) if (D.CIVS[k]) D.CIVS[k].name = CIV_EN[k];
      }
      if (D.NODES) {
        for (const k in NODE_EN) if (D.NODES[k]) D.NODES[k].name = NODE_EN[k];
      }
    },

    translateTree: function (root) {
      if (this.lang !== 'en' || !root || typeof document === 'undefined') return;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
      const nodes = [];
      let n;
      while ((n = walker.nextNode())) {
        if (n.parentElement && (n.parentElement.tagName === 'SCRIPT' || n.parentElement.tagName === 'STYLE')) continue;
        if (n.nodeValue && /[А-Яа-яЁё]/.test(n.nodeValue)) nodes.push(n);
      }
      for (const node of nodes) {
        const next = this.translateText(node.nodeValue);
        if (next !== node.nodeValue) node.nodeValue = next;
      }
      if (root.querySelectorAll) {
        root.querySelectorAll('[placeholder], [title], [aria-label]').forEach((el) => {
          ['placeholder', 'title', 'aria-label'].forEach((attr) => {
            const val = el.getAttribute(attr);
            if (val && /[А-Яа-яЁё]/.test(val)) {
              const next = this.translateText(val);
              if (next !== val) el.setAttribute(attr, next);
            }
          });
        });
      }
    },

    startDomTranslator: function () {
      if (observerStarted || typeof MutationObserver === 'undefined' || typeof document === 'undefined') return;
      observerStarted = true;
      let scheduled = false;
      const run = () => {
        scheduled = false;
        if (this.lang !== 'en') return;
        this.translateTree(document.body);
      };
      const obs = new MutationObserver(() => {
        if (!scheduled) {
          scheduled = true;
          requestAnimationFrame(run);
        }
      });
      if (document.body) {
        this.translateTree(document.body);
        obs.observe(document.body, { childList: true, subtree: true, characterData: true });
      } else {
        document.addEventListener('DOMContentLoaded', () => {
          this.translateTree(document.body);
          obs.observe(document.body, { childList: true, subtree: true, characterData: true });
        });
      }
    }
  };

  // Начальное определение языка при загрузке скрипта (может быть уточнено при получении ysdk.environment.i18n.lang)
  I18N.detect(window.KG_SDK_LANG || '');

  window.I18N = I18N;
})();
