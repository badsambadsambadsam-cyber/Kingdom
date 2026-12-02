/*
 * Королевства — игровые данные.
 * Основа: Rise of Kingdoms Wiki (riseofkingdoms.fandom.com, CC BY-SA 3.0):
 *   стоимость/время/мощь Ратуши, Стены, Казарм, Академии; характеристики войск;
 *   список технологий и уровни Академии для их открытия; список командиров и их специализации.
 * Значения, которых не удалось получить с вики (часть зданий, бонусы цивилизаций, предметы и т.п.),
 * заполнены по известной механике игры и помечены комментарием «≈».
 * Файл работает и в браузере (window.GameData), и в Node.js (require).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GameData = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------------------------- утилиты ---------------------------- */
  function num(v) {
    if (typeof v === 'number') return v;
    if (!v || v === '-' || v === '—') return 0;
    const s = String(v).trim().toUpperCase().replace(/,/g, '');
    const m = s.match(/^([\d.]+)\s*([KM]?)$/);
    if (!m) return 0;
    return Math.round(parseFloat(m[1]) * (m[2] === 'M' ? 1e6 : m[2] === 'K' ? 1e3 : 1));
  }
  function secs(v) {
    if (typeof v === 'number') return v;
    if (!v) return 0;
    let t = 0;
    String(v).replace(/(\d+)\s*([dhms])/g, function (_, n, u) {
      t += Number(n) * (u === 'd' ? 86400 : u === 'h' ? 3600 : u === 'm' ? 60 : 1);
    });
    return t;
  }
  // строка таблицы: [еда, дерево, камень, золото, время, мощь]
  function rows(list) {
    return list.map(function (r) {
      return { food: num(r[0]), wood: num(r[1]), stone: num(r[2]), gold: num(r[3]), time: secs(r[4]), power: num(r[5]) };
    });
  }
  function scaleRows(src, k) {
    // k: {food, wood, stone, gold, time, power} множители
    return src.map(function (r) {
      return {
        food: Math.round(r.food * (k.food == null ? 1 : k.food) / 100) * 100,
        wood: Math.round(r.wood * (k.wood == null ? 1 : k.wood) / 100) * 100,
        stone: Math.round(r.stone * (k.stone == null ? 1 : k.stone) / 100) * 100,
        gold: Math.round(r.gold * (k.gold == null ? 1 : k.gold) / 100) * 100,
        time: Math.max(1, Math.round(r.time * (k.time == null ? 1 : k.time))),
        power: Math.max(1, Math.round(r.power * (k.power == null ? 1 : k.power)))
      };
    });
  }

  /* ---------------------------- ресурсы ---------------------------- */
  const RESOURCES = {
    food: { name: 'Еда', color: '#e8c547' },
    wood: { name: 'Дерево', color: '#9c6b3c' },
    stone: { name: 'Камень', color: '#9aa4ad' },
    gold: { name: 'Золото', color: '#f2b705' },
    gems: { name: 'Самоцветы', color: '#e0457b' }
  };
  const RES_KEYS = ['food', 'wood', 'stone', 'gold'];

  /* ======================== ТАБЛИЦЫ ЗДАНИЙ ========================= */
  // Ратуша — вики (Buildings/City_Hall)
  const T_CITYHALL = rows([
    [0, 0, 0, 0, 0, 7],
    ['3.5K', '3.5K', 0, 0, '2s', 21],
    ['6.5K', '6.5K', 0, 0, '5m', 59],
    ['11.8K', '11.8K', 0, 0, '20m', 154],
    ['21.3K', '21.3K', 0, 0, '1h', 383],
    ['36.3K', '36.3K', '12.0K', 0, '2h', 852],
    ['54.4K', '54.4K', '19.2K', 0, '5h', 1847],
    ['81.8K', '81.8K', '30.8K', 0, '10h', 3706],
    ['122.8K', '122.8K', '49.2K', 0, '15h', 6504],
    ['184.3K', '184.3K', '78.7K', 0, '22h', 10933],
    ['277.5K', '277.5K', '120.0K', 0, '1d 6h', 16723],
    ['417.5K', '417.5K', '180.0K', 0, '1d 16h', 24693],
    ['627.5K', '627.5K', '270.0K', 0, '2d 2h', 35213],
    ['942.5K', '942.5K', '405.0K', 0, '2d 12h', 48838],
    ['1.4M', '1.4M', '607.5K', 0, '2d 22h', 66400],
    ['2.1M', '2.1M', '912.5K', 0, '4d', 91451],
    ['3.2M', '3.2M', '1.4M', 0, '4d 20h', 125005],
    ['4.8M', '4.8M', '2.1M', 0, '5d 20h', 170590],
    ['7.2M', '7.2M', '3.1M', 0, '7d', 232957],
    ['10.8M', '10.8M', '4.7M', 0, '8d 6h', 318769],
    ['16.2M', '16.2M', '7.0M', 0, '11d', 442735],
    ['24.3M', '24.3M', '10.6M', 0, '17d 3h', 630860],
    ['36.5M', '36.5M', '15.9M', 0, '23d 23h', 907085],
    ['54.8M', '54.8M', '24.0M', 0, '36d', 1322480],
    ['82.2M', '82.2M', '36.0M', 0, '126d 8h', 2195458]
  ]);
  // вместимость отряда (Troop Capacity) по уровню Ратуши — вики
  const CH_TROOP_CAP = [2000, 3000, 4000, 5000, 7000, 9000, 12000, 15000, 19000, 23000, 28000, 33000, 38000, 44000, 50000,
    57000, 64000, 72000, 80000, 90000, 100000, 110000, 120000, 130000, 150000];
  // требования Ратуши — вики (столбец «Requirements/Unlocks»)
  const CH_REQS = {
    3: [['wall', 2]], 4: [['wall', 3]], 5: [['wall', 4], ['hospital', 4]], 6: [['wall', 5], ['scoutcamp', 5]],
    7: [['wall', 6], ['storehouse', 6]], 8: [['wall', 7], ['barracks', 7]], 9: [['wall', 8], ['alliancecenter', 8]],
    10: [['wall', 9], ['academy', 9]], 11: [['wall', 10], ['hospital', 10]], 12: [['wall', 11], ['storehouse', 11]],
    13: [['wall', 12], ['archeryrange', 12]], 14: [['wall', 13], ['alliancecenter', 13], ['tradingpost', 13]],
    15: [['wall', 14], ['scoutcamp', 14]], 16: [['wall', 15], ['academy', 15]], 17: [['wall', 16], ['hospital', 16]],
    18: [['wall', 17], ['storehouse', 17]], 19: [['wall', 18], ['stable', 18]], 20: [['wall', 19], ['alliancecenter', 19]],
    21: [['wall', 20], ['academy', 20]], 22: [['wall', 21], ['hospital', 21]], 23: [['wall', 22], ['storehouse', 22]],
    24: [['wall', 23], ['siegeworkshop', 23]], 25: [['wall', 24], ['tradingpost', 24]]
  };
  // награды за уровень Ратуши — вики (столбец Special Item)
  const CH_REWARDS = {
    2: [['speed_univ_5m', 1]], 3: [['speed_univ_5m', 2]], 4: [['speed_univ_5m', 3]], 5: [['speed_univ_30m', 1]],
    6: [['speed_univ_30m', 2]], 7: [['speed_univ_30m', 5]], 8: [['speed_univ_8h', 2]], 9: [['speed_univ_24h', 1]],
    10: [['civ_change', 1]], 11: [['speed_build_10m', 11], ['speed_train_10m', 11]], 12: [['speed_build_10m', 12], ['speed_train_10m', 12]],
    13: [['speed_build_10m', 13], ['speed_train_10m', 13]], 14: [['speed_build_10m', 14], ['speed_train_10m', 14]],
    15: [['speed_build_10m', 15], ['speed_train_10m', 15]], 16: [['speed_univ_7d', 1], ['gems_100', 1]],
    17: [['speed_build_10m', 17], ['speed_train_10m', 17]], 18: [['speed_build_10m', 18], ['speed_train_10m', 18]],
    19: [['speed_build_10m', 19], ['speed_train_10m', 19]], 20: [['speed_build_10m', 20], ['speed_train_10m', 20]],
    21: [['speed_univ_7d', 1]], 22: [['speed_build_10m', 22], ['speed_train_10m', 22]], 23: [['speed_build_10m', 23], ['speed_train_10m', 23]],
    24: [['speed_build_10m', 24], ['speed_train_10m', 24]], 25: [['gems_100', 5]]
  };

  // Стена — вики (Buildings/Wall)
  const T_WALL = rows([
    [0, 0, 0, 0, 0, 5],
    ['2.3K', '2.8K', 0, 0, '2s', 15],
    ['4.3K', '5.0K', 0, 0, '1m 30s', 37],
    ['7.8K', '9.0K', 0, 0, '10m', 94],
    ['14.0K', '16.3K', 0, 0, '30m', 226],
    ['18.0K', '21.0K', '25.0K', 0, '58m 20s', 519],
    ['27.0K', '32.0K', '40.0K', 0, '1h 57m', 1037],
    ['41.0K', '47.0K', '64.0K', 0, '3h 53m', 1965],
    ['61.0K', '71.0K', '102.4K', 0, '7h 47m', 3656],
    ['92.0K', '106.0K', '164.0K', 0, '15h 33m', 6784],
    ['137.0K', '160.0K', '250.0K', 0, '18h 40m', 10816],
    ['207.0K', '240.0K', '375.0K', 0, '22h 24m', 16060],
    ['310.0K', '360.0K', '565.0K', 0, '1d 3h', 22965],
    ['465.0K', '540.0K', '850.0K', 0, '1d 8h', 32169],
    ['698.0K', '810.0K', '1.3M', 0, '1d 22h', 44583],
    ['1.0M', '1.2M', '1.9M', 0, '1d 22h', 61540],
    ['1.6M', '1.8M', '2.9M', 0, '2d 8h', 84977],
    ['2.4M', '2.7M', '4.4M', 0, '2d 19h', 117860],
    ['3.5M', '4.1M', '6.6M', 0, '3d 8h', 164369],
    ['5.3M', '6.2M', '9.9M', 0, '4d', 230776],
    ['8.0M', '9.3M', '14.8M', 0, '4d 20h', 326321],
    ['12.0M', '13.9M', '22.2M', 0, '6d 6h', 466309],
    ['18.0M', '20.9M', '33.3M', 0, '8d 18h', 674163],
    ['27.0M', '31.3M', '50.0M', 0, '13d 3h', 986224],
    ['40.5M', '47.1M', '75.0M', 0, '41d 4h', 1545374]
  ]);
  const WALL_DURABILITY = [15000, 15500, 16000, 16500, 17000, 17500, 18250, 19000, 19750, 20500, 21250, 22000, 22750,
    23500, 24250, 25000, 26000, 27000, 28000, 29000, 30000, 31000, 32000, 33000, 40000];

  // Казармы — вики (Buildings/Barracks)
  const T_BARRACKS = rows([
    [0, 0, 0, 0, 0, 5],
    [500, 800, 0, 0, '20s', 10],
    ['1.0K', '1.5K', 0, 0, '60s', 20],
    ['2.0K', '2.8K', 0, 0, '3m 20s', 37],
    ['3.8K', '5.0K', 0, 0, '16m 40s', 94],
    ['6.5K', '8.5K', '3.4K', 0, '45m 50s', 244],
    ['9.8K', '12.8K', '5.4K', 0, '1h 32m', 525],
    ['14.8K', '19.3K', '8.7K', 0, '3h 3m', 1059],
    ['22.3K', '29.0K', '13.9K', 0, '6h 7m', 2083],
    ['33.5K', '43.5K', '22.2K', 0, '12h 13m', 4063],
    ['52.5K', '67.5K', '35.0K', 0, '14h 40m', 6520],
    ['80.0K', '102.5K', '52.5K', 0, '17h 36m', 9576],
    ['120.0K', '155.0K', '80.0K', 0, '21h 7m', 13407],
    ['180.0K', '232.5K', '120.0K', 0, '1d 1h', 18241],
    ['270.0K', '350.0K', '180.0K', 0, '1d 6h', 24400],
    ['405.0K', '525.0K', '270.0K', 0, '1d 12h', 32325],
    ['607.5K', '787.5K', '405.0K', 0, '1d 20h', 42636],
    ['925.0K', '1.2M', '625.0K', 0, '2d 5h', 56328],
    ['1.4M', '1.8M', '950.0K', 0, '2d 15h', 74659],
    ['2.1M', '2.7M', '1.4M', 0, '3d 4h', 99431],
    ['3.2M', '4.1M', '2.2M', 0, '3d 19h', 133357],
    ['4.7M', '6.1M', '3.2M', 0, '4d 22h', 181631],
    ['7.1M', '9.1M', '4.9M', 0, '6d 21h', 252430],
    ['10.8M', '13.8M', '7.5M', 0, '10d 8h', 359629],
    ['16.2M', '20.8M', '11.2M', 0, '34d 2h', 592326]
  ]);
  // для стрельбища/конюшни/мастерской 1-й уровень строится (стоимость 1-го уровня ≈ как 2-й у казарм)
  const T_MILITARY_NEW = T_BARRACKS.map(function (r, i) { return i === 0 ? { food: 500, wood: 800, stone: 0, gold: 0, time: 10, power: 5 } : r; });

  // Академия — вики (Buildings/Academy)
  const T_ACADEMY = rows([
    [500, 800, 0, 0, '6s', 5],
    ['1.0K', '1.5K', 0, 0, '40s', 11],
    ['2.0K', '2.8K', 0, 0, '2m 40s', 27],
    ['3.8K', '5.0K', 800, 0, '6m', 61],
    ['6.8K', '9.0K', '1.5K', 0, '20m', 145],
    ['11.5K', '15.5K', '3.2K', 0, '53m 20s', 336],
    ['17.3K', '23.3K', '5.0K', 0, '1h 47m', 688],
    ['26.0K', '35.0K', '8.0K', 0, '3h 33m', 1346],
    ['39.0K', '52.5K', '12.8K', 0, '7h 7m', 2591],
    ['58.5K', '78.8K', '20.5K', 0, '14h 13m', 4975],
    ['90.0K', '120.0K', '32.5K', 0, '17h 4m', 7970],
    ['135.0K', '180.0K', '50.0K', 0, '20h 29m', 11679],
    ['202.5K', '270.0K', '75.0K', 0, '1d 1h', 16387],
    ['305.0K', '405.0K', '112.5K', 0, '1d 5h', 22391],
    ['457.5K', '607.5K', '170.0K', 0, '1d 11h', 30127],
    ['687.5K', '912.5K', '255.0K', 0, '1d 18h', 40207],
    ['1.0M', '1.4M', '382.5K', 0, '2d 3h', 53497],
    ['1.6M', '2.1M', '575.0K', 0, '2d 13h', 71227],
    ['2.3M', '3.1M', '875.0K', 0, '3d 1h', 95369],
    ['3.5M', '4.7M', '1.3M', 0, '3d 16h', 128424],
    ['5.3M', '7.1M', '2.0M', 0, '6d 5h', 174240],
    ['7.9M', '10.6M', '3.0M', 0, '5d 17h', 239921],
    ['11.8M', '15.9M', '4.5M', 0, '8d', 336515],
    ['17.8M', '24.0M', '6.8M', 0, '12d', 481806],
    ['26.8M', '36.0M', '10.2M', 0, '18d', 783449]
  ]);
  const ACADEMY_SPEED = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10, 12, 14, 16, 18, 25];

  // ≈ остальные здания построены по кривым вики с множителями
  const T_ECON_FARM = scaleRows(T_ACADEMY, { food: 0.06, wood: 0.22, stone: 0.18, time: 0.5, power: 0.4 });
  const T_ECON_LUMBER = scaleRows(T_ACADEMY, { food: 0.22, wood: 0.06, stone: 0.18, time: 0.5, power: 0.4 });
  const T_ECON_QUARRY = scaleRows(T_ACADEMY, { food: 0.18, wood: 0.18, stone: 0.05, time: 0.5, power: 0.4 });
  const T_ECON_GOLD = scaleRows(T_ACADEMY, { food: 0.22, wood: 0.22, stone: 0.18, time: 0.55, power: 0.45 });
  const T_HOSPITAL = scaleRows(T_ACADEMY, { food: 0.8, wood: 0.8, stone: 0.8, time: 0.8, power: 0.8 });
  const T_STOREHOUSE = scaleRows(T_ACADEMY, { food: 0.6, wood: 0.6, stone: 0.9, time: 0.7, power: 0.6 });
  const T_SUPPORT = scaleRows(T_ACADEMY, { food: 0.7, wood: 0.7, stone: 0.7, time: 0.75, power: 0.7 });
  const T_WATCHTOWER = scaleRows(T_WALL, { food: 0.8, wood: 0.9, stone: 0.9, time: 0.85, power: 0.8 });
  const T_CASTLE = scaleRows(T_WALL, { food: 0.9, wood: 0.9, stone: 0.8, time: 0.9, power: 0.9 });

  function curve(a, b, n) { // геометрическая кривая от a до b за n уровней
    const out = [];
    const g = Math.pow(b / a, 1 / (n - 1));
    for (let i = 0; i < n; i++) out.push(Math.round(a * Math.pow(g, i)));
    return out;
  }
  const FARM_RATE = curve(400, 9500, 25); // ≈ производство в час
  const STONE_RATE = curve(300, 7100, 25);
  const GOLD_RATE = curve(200, 4800, 25);
  const HOSPITAL_CAP = curve(1000, 75000, 25);
  const STORE_PROTECT = curve(10000, 1600000, 25);
  const TRAIN_CAP = [];
  for (let i = 1; i <= 25; i++) TRAIN_CAP.push(Math.round(30 + Math.pow(i - 1, 1.5) * 8));

  /* ============================ ЗДАНИЯ ============================ */
  // count: сколько штук открывается на уровнях Ратуши [ch1, ch2...]
  const BUILDINGS = {
    cityhall: {
      name: 'Ратуша', table: T_CITYHALL, max: 25, size: 3, group: 'dev', start: 1, reqs: CH_REQS,
      desc: 'Сердце города. Уровень Ратуши — это уровень правителя: он ограничивает уровень всех остальных зданий и открывает новые постройки.',
      stat: function (l) { return [['Вместимость отряда', CH_TROOP_CAP[l - 1]]]; }
    },
    wall: {
      name: 'Стена', table: T_WALL, max: 25, size: 0, group: 'def', start: 1, unlock: 1,
      desc: 'Главное оборонительное сооружение. Прочность стены падает при атаках; если она обнулится, город будет перенесён в случайное место.',
      stat: function (l) { return [['Прочность', WALL_DURABILITY[l - 1]], ['Бонус защиты гарнизона', (l * 0.4).toFixed(1) + '%']]; }
    },
    watchtower: {
      name: 'Сторожевая башня', table: T_WATCHTOWER, max: 25, size: 2, group: 'def', start: 1, unlock: 1, reqSame: 'wall',
      desc: 'Обстреливает атакующих врагов и позволяет видеть приближающиеся армии.',
      stat: function (l) { return [['Атака башни', 100 + l * 60], ['Дальность обзора', 5 + l + ' клеток']]; }
    },
    barracks: {
      name: 'Казармы', table: T_BARRACKS, max: 25, size: 2, group: 'mil', start: 1, unlock: 1, troop: 'infantry',
      desc: 'Обучает пехоту. Пехота сильна против кавалерии и слаба против лучников.',
      stat: function (l) { return [['Вместимость обучения', TRAIN_CAP[l - 1]], ['Скорость обучения', '+' + (l * 0.5) + '%']]; }
    },
    archeryrange: {
      name: 'Стрельбище', table: T_MILITARY_NEW, max: 25, size: 2, group: 'mil', unlock: 2, troop: 'archer',
      desc: 'Обучает лучников. Лучники сильны против пехоты и слабы против кавалерии.',
      stat: function (l) { return [['Вместимость обучения', TRAIN_CAP[l - 1]], ['Скорость обучения', '+' + (l * 0.5) + '%']]; }
    },
    stable: {
      name: 'Конюшня', table: T_MILITARY_NEW, max: 25, size: 2, group: 'mil', unlock: 4, troop: 'cavalry',
      desc: 'Обучает кавалерию. Кавалерия сильна против лучников и слаба против пехоты.',
      stat: function (l) { return [['Вместимость обучения', TRAIN_CAP[l - 1]], ['Скорость обучения', '+' + (l * 0.5) + '%']]; }
    },
    siegeworkshop: {
      name: 'Осадная мастерская', table: T_MILITARY_NEW, max: 25, size: 2, group: 'mil', unlock: 5, troop: 'siege',
      desc: 'Строит осадные орудия: они наносят повышенный урон городам и укреплениям и перевозят больше ресурсов.',
      stat: function (l) { return [['Вместимость обучения', TRAIN_CAP[l - 1]], ['Скорость обучения', '+' + (l * 0.5) + '%']]; }
    },
    academy: {
      name: 'Академия', table: T_ACADEMY, max: 25, size: 2, group: 'dev', unlock: 4,
      desc: 'Здесь изучаются экономические и военные технологии. Улучшение Академии ускоряет исследования.',
      stat: function (l) { return [['Скорость исследований', '+' + ACADEMY_SPEED[l - 1] + '%']]; }
    },
    hospital: {
      name: 'Госпиталь', table: T_HOSPITAL, max: 25, size: 2, group: 'mil', start: 1, count: [1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4],
      desc: 'Лечит тяжелораненые войска. Если госпитали переполнены, раненые погибают.',
      stat: function (l) { return [['Вместимость', HOSPITAL_CAP[l - 1]]]; }
    },
    farm: {
      name: 'Ферма', table: T_ECON_FARM, max: 25, size: 2, group: 'econ', start: 1, res: 'food', count: [1, 1, 2, 2, 2, 3, 3, 3, 4],
      desc: 'Производит еду. Собирайте урожай, нажимая на здание.',
      stat: function (l) { return [['Производство', FARM_RATE[l - 1] + '/ч'], ['Вместимость', FARM_RATE[l - 1] * 10]]; }
    },
    lumbermill: {
      name: 'Лесопилка', table: T_ECON_LUMBER, max: 25, size: 2, group: 'econ', res: 'wood', count: [0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4],
      desc: 'Производит дерево.',
      stat: function (l) { return [['Производство', FARM_RATE[l - 1] + '/ч'], ['Вместимость', FARM_RATE[l - 1] * 10]]; }
    },
    quarry: {
      name: 'Каменоломня', table: T_ECON_QUARRY, max: 25, size: 2, group: 'econ', res: 'stone', tech: 'quarrying', count: [0, 0, 0, 0, 1, 1, 2, 2, 2, 3, 3, 3, 4],
      desc: 'Добывает камень. Требуется технология «Добыча камня».',
      stat: function (l) { return [['Производство', STONE_RATE[l - 1] + '/ч'], ['Вместимость', STONE_RATE[l - 1] * 10]]; }
    },
    goldmine: {
      name: 'Золотой рудник', table: T_ECON_GOLD, max: 25, size: 2, group: 'econ', res: 'gold', tech: 'metallurgy', count: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4],
      desc: 'Добывает золото. Требуется технология «Металлургия».',
      stat: function (l) { return [['Производство', GOLD_RATE[l - 1] + '/ч'], ['Вместимость', GOLD_RATE[l - 1] * 10]]; }
    },
    storehouse: {
      name: 'Склад', table: T_STOREHOUSE, max: 25, size: 2, group: 'econ', start: 1,
      desc: 'Защищает часть ресурсов от разграбления.',
      stat: function (l) { const p = STORE_PROTECT[l - 1]; return [['Защита еды/дерева', p], ['Защита камня', Math.round(p * 0.75)], ['Защита золота', Math.round(p * 0.5)]]; }
    },
    scoutcamp: {
      name: 'Лагерь разведчиков', table: T_SUPPORT, max: 25, size: 2, group: 'dev', unlock: 2,
      desc: 'Отправляет разведчиков исследовать туман войны, вражеские города и лагеря варваров.',
      stat: function (l) { return [['Разведчиков', 1 + Math.floor(l / 6)], ['Скорость разведчиков', '+' + (l * 2) + '%']]; }
    },
    alliancecenter: {
      name: 'Центр альянса', table: T_SUPPORT, max: 25, size: 2, group: 'dev', unlock: 3,
      desc: 'Увеличивает число получаемой помощи от альянса и сокращает время каждой помощи.',
      stat: function (l) { return [['Получаемая помощь', 5 + l + ' раз'], ['Сокращение за помощь', (30 + l * 6) + ' сек']]; }
    },
    tavern: {
      name: 'Таверна', table: T_SUPPORT, max: 25, size: 2, group: 'dev', start: 1,
      desc: 'Открывайте серебряные и золотые сундуки, чтобы получать командиров, скульптуры и полезные предметы.',
      stat: function (l) { return [['Шанс редкой награды', '+' + (l * 0.4).toFixed(1) + '%']]; }
    },
    tradingpost: {
      name: 'Торговый пост', table: T_SUPPORT, max: 25, size: 2, group: 'dev', unlock: 10,
      desc: 'Позволяет отправлять ресурсы союзникам по альянсу. Чем выше уровень, тем меньше налог.',
      stat: function (l) { return [['Налог', Math.max(8, 30 - l) + '%'], ['Грузоподъёмность', 100000 + l * 60000]]; }
    },
    castle: {
      name: 'Замок', table: T_CASTLE, max: 25, size: 3, group: 'mil', unlock: 7,
      desc: 'Позволяет собирать сборы альянса и принимать подкрепления.',
      stat: function (l) { return [['Вместимость сбора', 20000 + l * 12000], ['Вместимость подкреплений', 10000 + l * 8000]]; }
    },
    buildershut: {
      name: 'Хижина строителя', table: T_SUPPORT.map(function (r) { return { food: 0, wood: 0, stone: 0, gold: 0, time: 1, power: 2 }; }), max: 1, size: 1, group: 'dev', start: 1,
      desc: 'Дом строителей. Здесь можно нанять второго строителя.',
      stat: function () { return [['Строителей', '1 (+1 наёмный)']]; }
    },
    shop: {
      name: 'Лавка', table: T_SUPPORT.map(function () { return { food: 0, wood: 0, stone: 0, gold: 0, time: 1, power: 5 }; }), max: 1, size: 2, group: 'dev', unlock: 5,
      desc: 'Магазин предметов за самоцветы.', stat: function () { return []; }
    },
    courier: {
      name: 'Курьерская станция', table: T_SUPPORT.map(function () { return { food: 0, wood: 0, stone: 0, gold: 0, time: 1, power: 5 }; }), max: 1, size: 1, group: 'dev', unlock: 6,
      desc: 'Почта: отчёты о сражениях, разведке и системные письма.', stat: function () { return []; }
    },
    monument: {
      name: 'Монумент', table: T_SUPPORT.map(function () { return { food: 0, wood: 0, stone: 0, gold: 0, time: 1, power: 5 }; }), max: 1, size: 2, group: 'dev', unlock: 8,
      desc: 'Летопись королевства и рейтинги правителей.', stat: function () { return []; }
    },
    blacksmith: {
      name: 'Кузница', table: T_SUPPORT.map(function () { return { food: 0, wood: 0, stone: 0, gold: 0, time: 1, power: 20 }; }), max: 1, size: 2, group: 'dev', unlock: 16,
      desc: 'Создание снаряжения для командиров из материалов.', stat: function () { return []; }
    },
    lyceum: {
      name: 'Лицей мудрости', table: T_SUPPORT.map(function () { return { food: 0, wood: 0, stone: 0, gold: 0, time: 1, power: 10 }; }), max: 1, size: 2, group: 'dev', unlock: 10,
      desc: 'Ежедневная викторина по истории — отвечайте правильно и получайте награды.', stat: function () { return []; }
    }
  };
  Object.keys(BUILDINGS).forEach(function (k) { BUILDINGS[k].id = k; });

  // порядок отображения в меню постройки
  const BUILD_ORDER = ['farm', 'lumbermill', 'quarry', 'goldmine', 'hospital', 'archeryrange', 'stable', 'siegeworkshop', 'academy',
    'scoutcamp', 'alliancecenter', 'tradingpost', 'castle', 'shop', 'courier', 'monument', 'blacksmith', 'lyceum'];

  /* ============================ ВОЙСКА ============================ */
  // Характеристики — вики (Troops/Infantry, Troops/Archer, Troops/Siege); кавалерия ≈ по механике игры.
  // стоимость и время — по справочникам игры; [еда, дерево, камень, золото, сек]
  const TROOP_TYPES = {
    infantry: { name: 'Пехота', building: 'barracks', counters: 'cavalry', weak: 'archer', color: '#4f7fd1' },
    archer: { name: 'Лучники', building: 'archeryrange', counters: 'infantry', weak: 'cavalry', color: '#3aa35b' },
    cavalry: { name: 'Кавалерия', building: 'stable', counters: 'archer', weak: 'infantry', color: '#d1563f' },
    siege: { name: 'Осадные', building: 'siegeworkshop', counters: 'city', weak: 'all', color: '#a07a3e' }
  };
  const TIER_COST = {
    infantry: [[50, 50, 0, 0, 15], [100, 100, 0, 0, 30], [150, 150, 0, 10, 60], [300, 300, 0, 20, 80], [800, 800, 0, 400, 120]],
    archer: [[40, 60, 0, 0, 15], [0, 100, 75, 0, 30], [0, 150, 112, 10, 60], [0, 300, 225, 20, 80], [0, 800, 600, 400, 120]],
    cavalry: [[60, 40, 0, 0, 15], [100, 0, 75, 0, 30], [150, 0, 112, 10, 60], [300, 0, 225, 20, 80], [800, 0, 600, 400, 120]],
    siege: [[30, 30, 20, 0, 15], [60, 60, 45, 0, 30], [90, 90, 68, 10, 60], [200, 200, 150, 20, 80], [500, 500, 400, 400, 120]]
  };
  const TIER_POWER = [1, 2, 3, 4, 10];
  // [id, тип, тир, имя, атака, защита, здоровье, скорость, грузоподъёмность, цивилизация|null, технология]
  const UNIT_LIST = [
    ['warrior', 'infantry', 1, 'Воин', 62, 120, 120, 85, 7, null, null],
    ['swordsman', 'infantry', 2, 'Мечник', 128, 125, 125, 80, 11, null, 'swordsman'],
    ['spearman', 'infantry', 3, 'Копейщик', 163, 158, 155, 75, 12, null, 'spearman'],
    ['longswordsman', 'infantry', 4, 'Длинный мечник', 192, 192, 187, 70, 13, null, 'longswordsman'],
    ['royalguard', 'infantry', 5, 'Королевский страж', 220, 212, 216, 65, 15, null, 'royalguard'],
    ['legionary', 'infantry', 4, 'Легионер', 192, 202, 187, 70, 13, 'rome', 'longswordsman'],
    ['elitelegionary', 'infantry', 5, 'Элитный легионер', 221, 222, 216, 65, 15, 'rome', 'royalguard'],
    ['throwingaxeman', 'infantry', 4, 'Метатель топоров', 192, 192, 197, 70, 13, 'france', 'longswordsman'],
    ['elitethrowingaxeman', 'infantry', 5, 'Элитный метатель топоров', 221, 212, 227, 65, 15, 'france', 'royalguard'],
    ['samurai', 'infantry', 4, 'Самурай', 202, 192, 187, 70, 13, 'japan', 'longswordsman'],
    ['elitesamurai', 'infantry', 5, 'Элитный самурай', 232, 212, 216, 65, 15, 'japan', 'royalguard'],
    ['berserker', 'infantry', 4, 'Берсерк', 197, 192, 192, 70, 13, 'vikings', 'longswordsman'],
    ['eliteberserker', 'infantry', 5, 'Элитный берсерк', 227, 212, 221, 65, 15, 'vikings', 'royalguard'],

    ['slinger', 'archer', 1, 'Пращник', 60, 123, 120, 90, 6, null, null],
    ['bowman', 'archer', 2, 'Лучник', 125, 128, 128, 85, 8, null, 'bowman'],
    ['compositebowman', 'archer', 3, 'Композитный лучник', 158, 155, 163, 80, 9, null, 'compositebowman'],
    ['crossbowman', 'archer', 4, 'Арбалетчик', 192, 192, 187, 75, 11, null, 'crossbowman'],
    ['royalcrossbowman', 'archer', 5, 'Королевский арбалетчик', 220, 216, 212, 70, 13, null, 'royalcrossbowman'],
    ['longbowman', 'archer', 4, 'Длинный лучник', 202, 192, 187, 75, 11, 'britain', 'crossbowman'],
    ['elitelongbowman', 'archer', 5, 'Элитный длинный лучник', 232, 216, 211, 70, 13, 'britain', 'royalcrossbowman'],
    ['chukonu', 'archer', 4, 'Чо-ко-ну', 197, 197, 187, 75, 11, 'china', 'crossbowman'],
    ['elitechukonu', 'archer', 5, 'Элитный чо-ко-ну', 227, 222, 212, 70, 13, 'china', 'royalcrossbowman'],
    ['hwarang', 'archer', 4, 'Хваран', 192, 202, 187, 75, 11, 'korea', 'crossbowman'],
    ['elitehwarang', 'archer', 5, 'Элитный хваран', 221, 227, 212, 70, 13, 'korea', 'royalcrossbowman'],
    ['janissary', 'archer', 4, 'Янычар', 197, 192, 192, 75, 11, 'ottoman', 'crossbowman'],
    ['elitejanissary', 'archer', 5, 'Элитный янычар', 227, 216, 216, 70, 13, 'ottoman', 'royalcrossbowman'],

    ['horseman', 'cavalry', 1, 'Всадник', 63, 118, 122, 100, 5, null, null],
    ['lightcavalry', 'cavalry', 2, 'Лёгкая кавалерия', 130, 123, 125, 95, 7, null, 'lightcavalry'],
    ['heavycavalry', 'cavalry', 3, 'Тяжёлая кавалерия', 165, 153, 157, 90, 8, null, 'heavycavalry'],
    ['knight', 'cavalry', 4, 'Рыцарь', 196, 188, 190, 85, 9, null, 'knight'],
    ['royalknight', 'cavalry', 5, 'Королевский рыцарь', 224, 210, 218, 80, 10, null, 'royalknight'],
    ['teutonicknight', 'cavalry', 4, 'Тевтонский рыцарь', 196, 198, 190, 85, 9, 'germany', 'knight'],
    ['eliteteutonicknight', 'cavalry', 5, 'Элитный тевтонский рыцарь', 224, 220, 218, 80, 10, 'germany', 'royalknight'],
    ['conquistador', 'cavalry', 4, 'Конкистадор', 196, 188, 200, 85, 9, 'spain', 'knight'],
    ['eliteconquistador', 'cavalry', 5, 'Элитный конкистадор', 224, 210, 229, 80, 10, 'spain', 'royalknight'],
    ['mamluk', 'cavalry', 4, 'Мамлюк', 196, 193, 195, 85, 9, 'arabia', 'knight'],
    ['elitemamluk', 'cavalry', 5, 'Элитный мамлюк', 224, 215, 223, 80, 10, 'arabia', 'royalknight'],
    ['cataphract', 'cavalry', 4, 'Катафракт', 191, 198, 195, 85, 9, 'byzantium', 'knight'],
    ['elitecataphract', 'cavalry', 5, 'Элитный катафракт', 219, 220, 223, 80, 10, 'byzantium', 'royalknight'],

    ['batteringram', 'siege', 1, 'Таран', 60, 120, 120, 75, 20, null, null],
    ['arcuballista', 'siege', 2, 'Аркубаллиста', 125, 128, 125, 70, 22, null, 'arcuballista'],
    ['mangonel', 'siege', 3, 'Мангонель', 163, 155, 155, 65, 24, null, 'mangonel'],
    ['ballista', 'siege', 4, 'Баллиста', 192, 192, 187, 60, 26, null, 'ballista'],
    ['trebuchet', 'siege', 5, 'Требушет', 220, 216, 212, 55, 30, null, 'trebuchet']
  ];
  const UNITS = {};
  UNIT_LIST.forEach(function (u) {
    const c = TIER_COST[u[1]][u[2] - 1];
    UNITS[u[0]] = {
      id: u[0], type: u[1], tier: u[2], name: u[3], atk: u[4], def: u[5], hp: u[6], speed: u[7], load: u[8], civ: u[9], tech: u[10],
      cost: { food: c[0], wood: c[1], stone: c[2], gold: c[3] }, time: c[4], power: TIER_POWER[u[2] - 1]
    };
  });
  // какой юнит доступен цивилизации на каждом тире
  function unitFor(civ, type, tier) {
    let generic = null;
    for (const id in UNITS) {
      const u = UNITS[id];
      if (u.type !== type || u.tier !== tier) continue;
      if (u.civ === civ) return u;
      if (!u.civ) generic = u;
    }
    return generic;
  }

  /* ========================== ТЕХНОЛОГИИ ========================== */
  // Список технологий и уровни Академии для каждого уровня — вики/справочник по Академии.
  // Эффекты по уровням и стоимость ≈ по механике игры (Кладка — вики: +1/3/6/10/15%).
  function L(a) { return a; }
  const TECH_LIST = [
    // эконом.
    ['quarrying', 'econ', 'Добыча камня', 'unlock', null, [1], [], 'Открывает каменоломню и сбор камня на карте.'],
    ['irrigation', 'econ', 'Ирригация', 'foodProd', [2, 4, 6, 8, 10], [1, 2, 3, 4, 5], [], 'Увеличивает производство еды.'],
    ['handsaw', 'econ', 'Ножовка', 'woodProd', [2, 4, 6, 8, 10], [1, 2, 3, 4, 5], [], 'Увеличивает производство дерева.'],
    ['sickle', 'econ', 'Серп', 'foodGather', [3, 6, 9, 12, 15], [5, 6, 7, 8, 9], [['irrigation', 1]], 'Ускоряет сбор еды на карте.'],
    ['masonry', 'econ', 'Каменная кладка', 'buildSpeed', [1, 3, 6, 10, 15], [5, 6, 7, 8, 9], [['irrigation', 1], ['handsaw', 1]], 'Ускоряет строительство в городе.'],
    ['handaxe', 'econ', 'Ручной топор', 'woodGather', [3, 6, 9, 12, 15], [5, 6, 7, 8, 9], [['handsaw', 1]], 'Ускоряет сбор дерева на карте.'],
    ['metallurgy', 'econ', 'Металлургия', 'unlock', null, [10], [['masonry', 1]], 'Открывает золотой рудник и сбор золота на карте.'],
    ['chisel', 'econ', 'Долото', 'stoneGather', [3, 6, 9, 12, 15], [10, 10, 11, 12, 13], [['quarrying', 1], ['sickle', 1]], 'Ускоряет сбор камня на карте.'],
    ['writing', 'econ', 'Письменность', 'researchSpeed', [1, 2, 3, 4, 5], [10, 10, 11, 12, 13], [['masonry', 1]], 'Ускоряет исследования.'],
    ['metalworking', 'econ', 'Обработка металла', 'stoneProd', [2, 4, 6, 8, 10], [10, 10, 11, 12, 13], [['quarrying', 1], ['handaxe', 1]], 'Увеличивает добычу камня.'],
    ['multilayer', 'econ', 'Многоярусная постройка', 'protect', [5, 10, 15, 20, 25], [12, 12, 13, 14, 15], [['writing', 1]], 'Увеличивает защиту ресурсов на складе.'],
    ['handcart', 'econ', 'Тележка', 'load', [2, 4, 6, 8, 10], [12, 12, 13, 14, 15], [['chisel', 1]], 'Увеличивает грузоподъёмность войск.'],
    ['placer', 'econ', 'Россыпная добыча', 'goldProd', [2, 4, 6, 8, 10], [12, 12, 13, 14, 15], [['metallurgy', 1]], 'Увеличивает добычу золота.'],
    ['wheel', 'econ', 'Колесо', 'marchSpeed', [1, 2, 3, 4, 5], [13, 13, 14, 14, 15], [['handcart', 1]], 'Ускоряет передвижение войск.'],
    ['jewelry', 'econ', 'Ювелирное дело', 'unlock', null, [16], [['placer', 1]], 'Открывает сбор самоцветов в шахтах на карте.'],
    ['plow', 'econ', 'Плуг', 'foodProd', [2, 4, 6, 8, 10, 12, 14, 16, 18, 20], [16, 16, 16, 17, 17, 17, 18, 18, 18, 19], [['multilayer', 1], ['irrigation', 5]], 'Увеличивает производство еды.'],
    ['sawmill', 'econ', 'Пилорама', 'woodProd', [2, 4, 6, 8, 10, 12, 14, 16, 18, 20], [16, 16, 16, 17, 17, 17, 18, 18, 18, 19], [['multilayer', 1], ['handsaw', 5]], 'Увеличивает производство дерева.'],
    ['scythe', 'econ', 'Коса', 'foodGather', [3, 6, 9, 12, 15, 18, 21, 24, 27, 30], [17, 17, 17, 17, 18, 18, 18, 18, 18, 20], [['plow', 1]], 'Ускоряет сбор еды на карте.'],
    ['whipsaw', 'econ', 'Двуручная пила', 'woodGather', [3, 6, 9, 12, 15, 18, 21, 24, 27, 30], [17, 17, 17, 17, 18, 18, 18, 18, 18, 20], [['sawmill', 1]], 'Ускоряет сбор дерева на карте.'],
    ['engineering', 'econ', 'Инженерное дело', 'buildSpeed', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [17, 17, 17, 17, 18, 18, 18, 18, 18, 20], [['wheel', 1]], 'Ускоряет строительство.'],
    ['mathematics', 'econ', 'Математика', 'researchSpeed', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [18, 18, 18, 18, 19, 19, 19, 19, 19, 21], [['engineering', 1]], 'Ускоряет исследования.'],
    ['openpit', 'econ', 'Карьерная добыча', 'stoneProd', [2, 4, 6, 8, 10, 12, 14, 16, 18, 20], [19, 19, 19, 19, 21, 21, 21, 21, 21, 24], [['mathematics', 1]], 'Увеличивает добычу камня.'],
    ['coinage', 'econ', 'Чеканка монет', 'goldProd', [2, 4, 6, 8, 10, 12, 14, 16, 18, 20], [19, 19, 19, 19, 21, 21, 21, 21, 21, 24], [['mathematics', 1]], 'Увеличивает добычу золота.'],
    ['stonesaw', 'econ', 'Пила по камню', 'stoneGather', [3, 6, 9, 12, 15, 18, 21, 24, 27, 30], [20, 20, 20, 20, 22, 22, 22, 22, 22, 22], [['openpit', 1]], 'Ускоряет сбор камня на карте.'],
    ['shaftmining', 'econ', 'Шахтная добыча', 'goldGather', [3, 6, 9, 12, 15, 18, 21, 24, 27, 30], [20, 20, 20, 20, 22, 22, 22, 22, 22, 22], [['coinage', 1]], 'Ускоряет сбор золота на карте.'],
    ['machinery', 'econ', 'Механизмы', 'load', [2, 4, 6, 8, 10, 12, 14, 16, 18, 20], [20, 20, 20, 20, 22, 22, 22, 22, 22, 22], [['mathematics', 1]], 'Увеличивает грузоподъёмность войск.'],
    ['carriage', 'econ', 'Повозка', 'marchSpeed', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [20, 20, 20, 20, 22, 22, 22, 22, 22, 22], [['machinery', 1]], 'Ускоряет передвижение войск.'],
    ['cutting', 'econ', 'Огранка и шлифовка', 'gemGather', [3, 6, 9, 12, 15, 18, 21, 24, 27, 30], [20, 20, 21, 21, 22, 22, 23, 23, 24, 25], [['jewelry', 1]], 'Ускоряет сбор самоцветов.'],
    // воен.
    ['discipline', 'mil', 'Воинская дисциплина', 'trainCap', [10], [1], [], 'Увеличивает вместимость обучения.'],
    ['ironworking', 'mil', 'Обработка железа', 'infantryAtk', [1, 2, 3, 4, 5], [1, 3, 5, 7, 9], [['discipline', 1]], 'Увеличивает атаку пехоты.'],
    ['fletching', 'mil', 'Улучшенное оперение', 'archerAtk', [1, 2, 3, 4, 5], [1, 3, 5, 7, 9], [['discipline', 1]], 'Увеличивает атаку лучников.'],
    ['horsemanship', 'mil', 'Верховая езда', 'cavalryAtk', [1, 2, 3, 4, 5], [1, 3, 5, 7, 9], [['discipline', 1]], 'Увеличивает атаку кавалерии.'],
    ['flaming', 'mil', 'Зажигательные снаряды', 'siegeAtk', [1, 2, 3, 4, 5], [1, 3, 5, 7, 9], [['discipline', 1]], 'Увеличивает атаку осадных орудий.'],
    ['swordsman', 'mil', 'Мечник', 'unit', null, [8], [['ironworking', 3]], 'Открывает пехоту II тира.'],
    ['bowman', 'mil', 'Лучник', 'unit', null, [8], [['fletching', 3]], 'Открывает лучников II тира.'],
    ['lightcavalry', 'mil', 'Лёгкая кавалерия', 'unit', null, [8], [['horsemanship', 3]], 'Открывает кавалерию II тира.'],
    ['arcuballista', 'mil', 'Аркубаллиста', 'unit', null, [8], [['flaming', 3]], 'Открывает осадные орудия II тира.'],
    ['tracking', 'mil', 'Выслеживание', 'barbDmg', [2, 4, 6, 8, 10], [8, 9, 10, 11, 12], [['discipline', 1]], 'Увеличивает урон по варварам.'],
    ['pathfinding', 'mil', 'Поиск пути', 'marchSpeed', [1, 2, 3, 4, 5], [8, 9, 10, 11, 12], [['discipline', 1]], 'Ускоряет передвижение войск.'],
    ['buckler', 'mil', 'Баклер', 'infantryDef', [1, 2, 3, 4, 5], [11, 12, 13, 14, 15], [['swordsman', 1]], 'Увеличивает защиту пехоты.'],
    ['leatherarmor', 'mil', 'Кожаный доспех', 'archerDef', [1, 2, 3, 4, 5], [11, 12, 13, 14, 15], [['bowman', 1]], 'Увеличивает защиту лучников.'],
    ['scalearmor', 'mil', 'Чешуйчатый доспех', 'cavalryDef', [1, 2, 3, 4, 5], [11, 12, 13, 14, 15], [['lightcavalry', 1]], 'Увеличивает защиту кавалерии.'],
    ['axle', 'mil', 'Усиленная ось', 'siegeDef', [1, 2, 3, 4, 5], [11, 12, 13, 14, 15], [['arcuballista', 1]], 'Увеличивает защиту осадных орудий.'],
    ['spearman', 'mil', 'Копейщик', 'unit', null, [16], [['buckler', 3]], 'Открывает пехоту III тира.'],
    ['compositebowman', 'mil', 'Композитный лучник', 'unit', null, [16], [['leatherarmor', 3]], 'Открывает лучников III тира.'],
    ['heavycavalry', 'mil', 'Тяжёлая кавалерия', 'unit', null, [16], [['scalearmor', 3]], 'Открывает кавалерию III тира.'],
    ['mangonel', 'mil', 'Мангонель', 'unit', null, [16], [['axle', 3]], 'Открывает осадные орудия III тира.'],
    ['camouflage', 'mil', 'Маскировка', 'allDef', [1, 2, 3, 4, 5], [16, 16, 17, 18, 19], [['tracking', 1]], 'Увеличивает защиту всех войск.'],
    ['combattactics', 'mil', 'Боевая тактика', 'allAtk', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [16, 16, 16, 16, 18, 18, 18, 18, 18, 20], [['pathfinding', 1], ['buckler', 1]], 'Увеличивает атаку всех войск.'],
    ['defformation', 'mil', 'Оборонительный строй', 'allDef', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [16, 16, 16, 16, 18, 18, 18, 18, 18, 20], [['leatherarmor', 1], ['scalearmor', 1]], 'Увеличивает защиту всех войск.'],
    ['herbal', 'mil', 'Лечебные травы', 'healSpeed', [3, 6, 9, 12, 15, 18, 21, 24, 27, 30], [16, 16, 16, 16, 18, 18, 18, 18, 18, 20], [['tracking', 1]], 'Ускоряет лечение.'],
    ['cartography', 'mil', 'Картография', 'scoutSpeed', [10, 20, 30, 40, 50], [16, 17, 18, 19, 20], [['pathfinding', 1]], 'Ускоряет разведчиков.'],
    ['longswordsman', 'mil', 'Длинный мечник', 'unit', null, [21], [['spearman', 1], ['combattactics', 5]], 'Открывает пехоту IV тира.'],
    ['crossbowman', 'mil', 'Арбалетчик', 'unit', null, [21], [['compositebowman', 1], ['combattactics', 5]], 'Открывает лучников IV тира.'],
    ['knight', 'mil', 'Рыцарь', 'unit', null, [21], [['heavycavalry', 1], ['defformation', 5]], 'Открывает кавалерию IV тира.'],
    ['ballista', 'mil', 'Баллиста', 'unit', null, [21], [['mangonel', 1], ['defformation', 5]], 'Открывает осадные орудия IV тира.'],
    ['wootz', 'mil', 'Булатная сталь', 'infantryAtk', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [23, 23, 23, 23, 24, 24, 24, 24, 24, 25], [['longswordsman', 1]], 'Увеличивает атаку пехоты.'],
    ['bodkin', 'mil', 'Бронебойные стрелы', 'archerAtk', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [23, 23, 23, 23, 24, 24, 24, 24, 24, 25], [['crossbowman', 1]], 'Увеличивает атаку лучников.'],
    ['stirrups', 'mil', 'Стремена', 'cavalryAtk', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [23, 23, 23, 23, 24, 24, 24, 24, 24, 25], [['knight', 1]], 'Увеличивает атаку кавалерии.'],
    ['ballistics', 'mil', 'Баллистика', 'siegeAtk', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [23, 23, 23, 23, 24, 24, 24, 24, 24, 25], [['ballista', 1]], 'Увеличивает атаку осадных орудий.'],
    ['scutum', 'mil', 'Скутум', 'infantryDef', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [23, 23, 23, 23, 24, 24, 24, 24, 24, 25], [['wootz', 1]], 'Увеличивает защиту пехоты.'],
    ['pavise', 'mil', 'Павеза', 'archerDef', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [23, 23, 23, 23, 24, 24, 24, 24, 24, 25], [['bodkin', 1]], 'Увеличивает защиту лучников.'],
    ['platearmor', 'mil', 'Латный доспех', 'cavalryDef', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [23, 23, 23, 23, 24, 24, 24, 24, 24, 25], [['stirrups', 1]], 'Увеличивает защиту кавалерии.'],
    ['heavyframe', 'mil', 'Тяжёлая рама', 'siegeDef', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [23, 23, 23, 23, 24, 24, 24, 24, 24, 25], [['ballistics', 1]], 'Увеличивает защиту осадных орудий.'],
    ['medical', 'mil', 'Медицинский корпус', 'hospitalCap', [3, 6, 9, 12, 15, 18, 21, 24, 27, 30], [23, 23, 23, 23, 24, 24, 24, 24, 24, 25], [['herbal', 5]], 'Увеличивает вместимость госпиталей.'],
    ['combinedarms', 'mil', 'Взаимодействие родов войск', 'allHp', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [23, 23, 23, 23, 25, 25, 25, 25, 25, 25], [['combattactics', 10], ['defformation', 10]], 'Увеличивает здоровье всех войск.'],
    ['encampment', 'mil', 'Лагерь', 'marchCap', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [23, 23, 23, 23, 24, 24, 24, 24, 24, 25], [['combattactics', 5]], 'Увеличивает вместимость отряда.'],
    ['royalguard', 'mil', 'Королевский страж', 'unit', null, [25], [['wootz', 5], ['scutum', 5]], 'Открывает пехоту V тира.'],
    ['royalcrossbowman', 'mil', 'Королевский арбалетчик', 'unit', null, [25], [['bodkin', 5], ['pavise', 5]], 'Открывает лучников V тира.'],
    ['royalknight', 'mil', 'Королевский рыцарь', 'unit', null, [25], [['stirrups', 5], ['platearmor', 5]], 'Открывает кавалерию V тира.'],
    ['trebuchet', 'mil', 'Требушет', 'unit', null, [25], [['ballistics', 5], ['heavyframe', 5]], 'Открывает осадные орудия V тира.']
  ];
  const TECHS = {};
  TECH_LIST.forEach(function (t, order) {
    const acad = t[5];
    const max = acad.length;
    const levels = [];
    for (let i = 0; i < max; i++) {
      const a = acad[i];
      const k = (t[3] === 'unit' ? 2.2 : t[3] === 'unlock' ? 1.5 : 1) * (1 + 0.12 * i);
      const base = 3800 * Math.pow(1.393, a) * k;
      const gold = (t[1] === 'mil' ? a >= 10 : a >= 16) ? base * 0.3 : 0;
      levels.push({
        food: Math.round(base / 100) * 100,
        wood: Math.round(base / 100) * 100,
        stone: a >= 5 ? Math.round(base * 0.75 / 100) * 100 : 0,
        gold: Math.round(gold / 100) * 100,
        time: Math.round(914 * Math.pow(1.315, a) * k / 10) * 10,
        power: Math.round(40 * Math.pow(1.3, a) * (1 + 0.2 * i)),
        acad: a,
        val: t[4] ? t[4][i] : 0
      });
    }
    TECHS[t[0]] = { id: t[0], tree: t[1], name: t[2], effect: t[3], max: max, levels: levels, req: t[6], desc: t[7], order: order };
  });
  // Кладка — точные значения с вики
  (function () {
    const m = TECHS.masonry.levels;
    const w = [[20000, 20000, 15000, 3600, 269], [30000, 30000, 22500, 5400, 672], [50000, 50000, 37500, 7200, 1272], [70000, 70000, 52500, 10800, 2141], [100000, 100000, 75000, 28800, 3918]];
    for (let i = 0; i < 5; i++) { m[i].food = w[i][0]; m[i].wood = w[i][1]; m[i].stone = w[i][2]; m[i].time = w[i][3]; m[i].power = w[i][4]; }
  })();

  const EFFECT_NAMES = {
    foodProd: 'Производство еды', woodProd: 'Производство дерева', stoneProd: 'Добыча камня', goldProd: 'Добыча золота',
    foodGather: 'Скорость сбора еды', woodGather: 'Скорость сбора дерева', stoneGather: 'Скорость сбора камня', goldGather: 'Скорость сбора золота',
    gemGather: 'Скорость сбора самоцветов', gatherAll: 'Скорость сбора', buildSpeed: 'Скорость строительства', researchSpeed: 'Скорость исследований',
    trainSpeed: 'Скорость обучения', healSpeed: 'Скорость лечения', trainCap: 'Вместимость обучения', protect: 'Защита ресурсов',
    load: 'Грузоподъёмность', marchSpeed: 'Скорость марша', scoutSpeed: 'Скорость разведчиков', barbDmg: 'Урон по варварам',
    infantryAtk: 'Атака пехоты', infantryDef: 'Защита пехоты', infantryHp: 'Здоровье пехоты',
    archerAtk: 'Атака лучников', archerDef: 'Защита лучников', archerHp: 'Здоровье лучников',
    cavalryAtk: 'Атака кавалерии', cavalryDef: 'Защита кавалерии', cavalryHp: 'Здоровье кавалерии',
    siegeAtk: 'Атака осадных', siegeDef: 'Защита осадных', siegeHp: 'Здоровье осадных',
    allAtk: 'Атака войск', allDef: 'Защита войск', allHp: 'Здоровье войск', marchCap: 'Вместимость отряда', hospitalCap: 'Вместимость госпиталей',
    skillDmg: 'Урон навыков', rage: 'Восстановление ярости', cityAtk: 'Урон по городам', garrisonDef: 'Защита гарнизона', apRegen: 'Восстановление очков действий',
    unit: 'Открывает войска', unlock: 'Открывает возможность'
  };
  // эффекты, которые выводятся абсолютным числом, а не процентом
  const FLAT_EFFECTS = { trainCap: 1 };

  /* ========================= ЦИВИЛИЗАЦИИ ========================== */
  // ≈ бонусы цивилизаций по механике игры (страница вики была недоступна)
  const CIVS = {
    rome: { name: 'Рим', color: '#b8322a', commander: 'scipio', bonus: { marchSpeed: 5, infantryDef: 5 }, motto: 'Легионы непобедимы' },
    germany: { name: 'Германия', color: '#3d3d3d', commander: 'hermann', bonus: { trainSpeed: 10, cavalryAtk: 5 }, motto: 'Сила в дисциплине' },
    britain: { name: 'Британия', color: '#1f4e9c', commander: 'boudica', bonus: { archerDef: 5, woodGather: 10 }, motto: 'Стрелы держат рубеж' },
    france: { name: 'Франция', color: '#2a62b8', commander: 'joan', bonus: { infantryAtk: 5, buildSpeed: 5 }, motto: 'Честь и доблесть' },
    spain: { name: 'Испания', color: '#d9a21b', commander: 'pelagius', bonus: { cavalryHp: 5, healSpeed: 10 }, motto: 'Вперёд, к новым землям' },
    china: { name: 'Китай', color: '#c62828', commander: 'suntzu', bonus: { buildSpeed: 5, archerAtk: 5 }, motto: 'Мудрость — лучшее оружие' },
    japan: { name: 'Япония', color: '#ad1457', commander: 'kusunoki', bonus: { infantryAtk: 5, skillDmg: 5 }, motto: 'Путь меча' },
    korea: { name: 'Корея', color: '#00838f', commander: 'eulji', bonus: { researchSpeed: 5, archerHp: 5 }, motto: 'Знание — сила' },
    arabia: { name: 'Аравия', color: '#2e7d32', commander: 'baibars', bonus: { cavalryHp: 5, healSpeed: 10 }, motto: 'Песок и сталь' },
    ottoman: { name: 'Османская империя', color: '#8e1b1b', commander: 'osman', bonus: { barbDmg: 10, archerAtk: 5 }, motto: 'Врата Востока' },
    byzantium: { name: 'Византия', color: '#6a1b9a', commander: 'belisarius', bonus: { cavalryDef: 5, healSpeed: 15 }, motto: 'Второй Рим' },
    vikings: { name: 'Викинги', color: '#37474f', commander: 'bjorn', bonus: { infantryHp: 5, barbDmg: 5 }, motto: 'Вальгалла ждёт' }
  };

  /* ========================== КОМАНДИРЫ =========================== */
  // Список, редкость и специализации — вики (Commander_Guide).
  const RARITY = {
    legendary: { name: 'Легендарный', color: '#e6a817', sculptMax: 690, xpK: 75 },
    epic: { name: 'Эпический', color: '#9b51e0', sculptMax: 440, xpK: 60 },
    elite: { name: 'Элитный', color: '#2f80ed', sculptMax: 340, xpK: 50 },
    advanced: { name: 'Продвинутый', color: '#27ae60', sculptMax: 240, xpK: 40 }
  };
  const TALENTS = {
    infantry: { name: 'Пехота', eff: { infantryAtk: 0.3, infantryDef: 0.3, infantryHp: 0.3 } },
    cavalry: { name: 'Кавалерия', eff: { cavalryAtk: 0.3, cavalryDef: 0.3, cavalryHp: 0.3 } },
    archer: { name: 'Лучники', eff: { archerAtk: 0.3, archerDef: 0.3, archerHp: 0.3 } },
    leadership: { name: 'Лидерство', eff: { allAtk: 0.2, allDef: 0.15, marchCap: 0.2 } },
    integration: { name: 'Интеграция', eff: { allAtk: 0.12, allDef: 0.12, allHp: 0.12 } },
    peacekeeping: { name: 'Миротворчество', eff: { barbDmg: 0.8, allHp: 0.1 } },
    gathering: { name: 'Собирательство', eff: { gatherAll: 1.2, load: 0.8 } },
    garrison: { name: 'Гарнизон', eff: { garrisonDef: 0.6, allHp: 0.15 } },
    defense: { name: 'Защита', eff: { allDef: 0.3, allHp: 0.15 } },
    support: { name: 'Поддержка', eff: { allHp: 0.2, healSpeed: 0.5 } },
    skill: { name: 'Навыки', eff: { skillDmg: 0.6, rage: 0.4 } },
    conquering: { name: 'Завоевание', eff: { cityAtk: 0.6, allAtk: 0.1 } },
    mobility: { name: 'Мобильность', eff: { marchSpeed: 0.5, allAtk: 0.1 } },
    versatility: { name: 'Универсальность', eff: { allAtk: 0.15, allHp: 0.15 } },
    attack: { name: 'Атака', eff: { allAtk: 0.3 } }
  };
  // [id, имя, редкость, цивилизация, специализации]
  const CMD_LIST = [
    ['aethelflaed', 'Этельфледа', 'legendary', 'britain', ['leadership', 'peacekeeping', 'support']],
    ['alexander', 'Александр Македонский', 'legendary', 'greece', ['infantry', 'versatility', 'attack']],
    ['artemisia', 'Артемисия I', 'legendary', 'persia', ['archer', 'garrison', 'defense']],
    ['attila', 'Аттила', 'legendary', 'huns', ['cavalry', 'conquering', 'attack']],
    ['caocao', 'Цао Цао', 'legendary', 'china', ['cavalry', 'peacekeeping', 'mobility']],
    ['chandragupta', 'Чандрагупта Маурья', 'legendary', 'maurya', ['cavalry', 'conquering', 'skill']],
    ['charlemagne', 'Карл Великий', 'legendary', 'france', ['leadership', 'conquering', 'skill']],
    ['martel', 'Карл Мартелл', 'legendary', 'france', ['infantry', 'garrison', 'defense']],
    ['cleopatra', 'Клеопатра VII', 'legendary', 'egypt', ['integration', 'gathering', 'support']],
    ['constantine', 'Константин I', 'legendary', 'byzantium', ['infantry', 'garrison', 'support']],
    ['edward', 'Эдуард Вудсток', 'legendary', 'britain', ['archer', 'versatility', 'skill']],
    ['elcid', 'Эль Сид', 'legendary', 'spain', ['archer', 'versatility', 'skill']],
    ['frederick', 'Фридрих I', 'legendary', 'germany', ['leadership', 'conquering', 'attack']],
    ['genghis', 'Чингисхан', 'legendary', 'mongolia', ['cavalry', 'versatility', 'skill']],
    ['guanyu', 'Гуань Юй', 'legendary', 'china', ['infantry', 'conquering', 'skill']],
    ['hannibal', 'Ганнибал Барка', 'legendary', 'carthage', ['leadership', 'conquering', 'attack']],
    ['harald', 'Харальд Суровый', 'legendary', 'vikings', ['infantry', 'conquering', 'skill']],
    ['ishida', 'Исида Мицунари', 'legendary', 'japan', ['integration', 'gathering', 'support']],
    ['caesar', 'Юлий Цезарь', 'legendary', 'rome', ['leadership', 'conquering', 'attack']],
    ['leonidas', 'Леонид I', 'legendary', 'greece', ['infantry', 'versatility', 'defense']],
    ['lubu', 'Люй Бу', 'legendary', 'china', ['leadership', 'conquering', 'skill']],
    ['mehmed', 'Мехмед II', 'legendary', 'ottoman', ['leadership', 'conquering', 'skill']],
    ['yoshitsune', 'Минамото-но Ёсицунэ', 'legendary', 'japan', ['cavalry', 'peacekeeping', 'skill']],
    ['mulan', 'Мулань', 'legendary', 'china', ['integration', 'peacekeeping', 'support']],
    ['ragnar', 'Рагнар Лодброк', 'legendary', 'vikings', ['leadership', 'conquering', 'attack']],
    ['ramesses', 'Рамсес II', 'legendary', 'egypt', ['archer', 'versatility', 'attack']],
    ['richard', 'Ричард I', 'legendary', 'britain', ['infantry', 'garrison', 'defense']],
    ['saladin', 'Саладин', 'legendary', 'arabia', ['cavalry', 'conquering', 'support']],
    ['seondeok', 'Сондок', 'legendary', 'korea', ['integration', 'gathering', 'attack']],
    ['takeda', 'Такэда Сингэн', 'legendary', 'japan', ['cavalry', 'versatility', 'mobility']],
    ['theodora', 'Феодора', 'legendary', 'byzantium', ['leadership', 'garrison', 'defense']],
    ['tomyris', 'Томирис', 'legendary', 'massagetae', ['archer', 'conquering', 'attack']],
    ['william', 'Вильгельм I', 'legendary', 'britain', ['cavalry', 'versatility', 'attack']],
    ['wuzetian', 'У Цзэтянь', 'legendary', 'china', ['leadership', 'garrison', 'support']],
    ['yiseonggye', 'Ли Сонге', 'legendary', 'korea', ['archer', 'garrison', 'skill']],
    ['yisunsin', 'Ли Сунсин', 'legendary', 'korea', ['leadership', 'garrison', 'defense']],
    ['zenobia', 'Зенобия', 'legendary', 'palmyra', ['infantry', 'garrison', 'support']],
    ['baibars', 'Бейбарс', 'epic', 'arabia', ['cavalry', 'conquering', 'skill']],
    ['belisarius', 'Велизарий', 'epic', 'byzantium', ['cavalry', 'peacekeeping', 'mobility']],
    ['boudica', 'Боудикка', 'epic', 'britain', ['integration', 'peacekeeping', 'skill']],
    ['diaochan', 'Дяочань', 'epic', 'china', ['integration', 'peacekeeping', 'support']],
    ['eulji', 'Ыльчи Мундок', 'epic', 'korea', ['infantry', 'garrison', 'attack']],
    ['hermann', 'Арминий (Герман)', 'epic', 'germany', ['archer', 'garrison', 'skill']],
    ['joan', 'Жанна д’Арк', 'epic', 'france', ['integration', 'gathering', 'support']],
    ['keira', 'Кейра', 'epic', 'other', ['archer', 'peacekeeping', 'skill']],
    ['kusunoki', 'Кусуноки Масасигэ', 'epic', 'japan', ['archer', 'garrison', 'skill']],
    ['lohar', 'Лохар', 'epic', 'other', ['integration', 'peacekeeping', 'support']],
    ['matilda', 'Матильда Фландрская', 'epic', 'britain', ['integration', 'gathering', 'defense']],
    ['osman', 'Осман I', 'epic', 'ottoman', ['leadership', 'conquering', 'skill']],
    ['pelagius', 'Пелайо', 'epic', 'spain', ['cavalry', 'garrison', 'skill']],
    ['scipio', 'Сципион Африканский', 'epic', 'rome', ['leadership', 'conquering', 'attack']],
    ['suntzu', 'Сунь-цзы', 'epic', 'china', ['infantry', 'garrison', 'skill']],
    ['bjorn', 'Бьёрн Железнобокий', 'epic', 'vikings', ['infantry', 'peacekeeping', 'attack']],
    ['constance', 'Констанция', 'elite', 'germany', ['integration', 'gathering', 'skill']],
    ['marius', 'Гай Марий', 'elite', 'rome', ['leadership', 'gathering', 'skill']],
    ['lancelot', 'Ланселот', 'elite', 'britain', ['cavalry', 'versatility', 'mobility']],
    ['sarka', 'Шарка', 'elite', 'bohemia', ['integration', 'gathering', 'skill']],
    ['tomoe', 'Томоэ Годзэн', 'elite', 'japan', ['archer', 'versatility', 'attack']],
    ['centurion', 'Центурион', 'advanced', 'other', ['integration', 'gathering', 'attack']],
    ['citykeeper', 'Хранитель города', 'advanced', 'other', ['infantry', 'versatility', 'attack']],
    ['dragonlancer', 'Драконий копейщик', 'advanced', 'other', ['cavalry', 'versatility', 'mobility']],
    ['markswoman', 'Стрелок', 'advanced', 'other', ['archer', 'peacekeeping', 'skill']]
  ];

  // Навыки строятся по специализации: 1 активный (ярость 1000) + 3 пассивных. ≈
  const ACTIVE_BY_SPEC = {
    infantry: { kind: 'damage', name: 'Стальной натиск', f: [300, 400, 500, 600, 700] },
    cavalry: { kind: 'damage', name: 'Сокрушительная атака', f: [300, 400, 500, 600, 700] },
    archer: { kind: 'damage', name: 'Град стрел', f: [300, 400, 500, 600, 700] },
    leadership: { kind: 'buffAtk', name: 'Боевой клич', f: [10, 15, 20, 25, 30] },
    integration: { kind: 'heal', name: 'Сплочение', f: [200, 250, 300, 350, 400] },
    peacekeeping: { kind: 'damage', name: 'Охота на варваров', f: [350, 450, 550, 650, 750], pve: 1 },
    gathering: { kind: 'shield', name: 'Защита обозов', f: [10, 14, 18, 22, 26] },
    garrison: { kind: 'shield', name: 'Несокрушимая твердыня', f: [12, 16, 20, 24, 30] },
    defense: { kind: 'shield', name: 'Стена щитов', f: [12, 16, 20, 24, 30] },
    support: { kind: 'heal', name: 'Полевой лазарет', f: [250, 300, 350, 400, 450] },
    skill: { kind: 'damage', name: 'Мастерский удар', f: [400, 500, 600, 700, 800] },
    conquering: { kind: 'debuff', name: 'Подавление', f: [10, 15, 20, 25, 30] },
    mobility: { kind: 'damage', name: 'Молниеносный рейд', f: [300, 400, 500, 600, 700] },
    versatility: { kind: 'damage', name: 'Мастер войны', f: [320, 420, 520, 620, 720] },
    attack: { kind: 'damage', name: 'Ярость клинка', f: [350, 450, 550, 650, 750] }
  };
  const PASSIVE_BY_SPEC = {
    infantry: { name: 'Закалённая пехота', eff: 'infantryAtk', v: [2, 4, 6, 8, 10] },
    cavalry: { name: 'Конная доблесть', eff: 'cavalryAtk', v: [2, 4, 6, 8, 10] },
    archer: { name: 'Меткие стрелки', eff: 'archerAtk', v: [2, 4, 6, 8, 10] },
    leadership: { name: 'Прирождённый вождь', eff: 'marchCap', v: [1, 2, 3, 4, 5] },
    integration: { name: 'Единство', eff: 'allDef', v: [1, 2, 3, 4, 5] },
    peacekeeping: { name: 'Гроза варваров', eff: 'barbDmg', v: [4, 8, 12, 16, 20] },
    gathering: { name: 'Рачительный хозяин', eff: 'gatherAll', v: [6, 12, 18, 24, 30] },
    garrison: { name: 'Хранитель врат', eff: 'garrisonDef', v: [3, 6, 9, 12, 15] },
    defense: { name: 'Крепкая броня', eff: 'allDef', v: [2, 3, 4, 5, 6] },
    support: { name: 'Полевая медицина', eff: 'allHp', v: [2, 3, 4, 5, 6] },
    skill: { name: 'Неистовство', eff: 'rage', v: [5, 10, 15, 20, 25] },
    conquering: { name: 'Завоеватель', eff: 'cityAtk', v: [3, 6, 9, 12, 15] },
    mobility: { name: 'Быстрые марши', eff: 'marchSpeed', v: [3, 6, 9, 12, 15] },
    versatility: { name: 'Гибкая тактика', eff: 'allHp', v: [1, 2, 3, 4, 5] },
    attack: { name: 'Беспощадность', eff: 'allAtk', v: [2, 3, 4, 5, 6] }
  };
  const COMMANDERS = {};
  CMD_LIST.forEach(function (c) {
    const s = c[4];
    const act = ACTIVE_BY_SPEC[s[0]];
    COMMANDERS[c[0]] = {
      id: c[0], name: c[1], rarity: c[2], civ: c[3], talents: s,
      skills: [
        { type: 'active', name: act.name, kind: act.kind, f: act.f, pve: act.pve || 0, rage: 1000 },
        { type: 'passive', name: PASSIVE_BY_SPEC[s[0]].name, eff: PASSIVE_BY_SPEC[s[0]].eff, v: PASSIVE_BY_SPEC[s[0]].v },
        { type: 'passive', name: PASSIVE_BY_SPEC[s[1]].name, eff: PASSIVE_BY_SPEC[s[1]].eff, v: PASSIVE_BY_SPEC[s[1]].v },
        { type: 'passive', name: PASSIVE_BY_SPEC[s[2]].name, eff: PASSIVE_BY_SPEC[s[2]].eff, v: PASSIVE_BY_SPEC[s[2]].v }
      ]
    };
  });
  // Звёзды: каждая звезда +10 к максимальному уровню (вики), до 60. Звёздные скульптуры для повышения.
  const STAR_COST = { legendary: [10, 20, 30, 40, 50], epic: [8, 15, 25, 35, 45], elite: [5, 10, 20, 30, 40], advanced: [4, 8, 15, 25, 35] };
  const START_STARS = { legendary: 1, epic: 1, elite: 1, advanced: 1 };
  // скульптуры на уровни навыков: на каждый уровень 2..5 одного навыка
  const SKILL_COST = { legendary: [10, 20, 30, 40], epic: [10, 15, 20, 30], elite: [10, 15, 20, 25], advanced: [5, 10, 15, 20] };
  const COMMANDER_UNLOCK = { legendary: 60, epic: 40, elite: 20, advanced: 10 }; // скульптур для призыва
  function xpForLevel(rarity, lvl) { return Math.round(RARITY[rarity].xpK * Math.pow(lvl, 2.4)); }

  /* ============================ ПРЕДМЕТЫ ============================ */
  const ITEMS = {};
  function item(id, o) { o.id = id; ITEMS[id] = o; }
  const SPD = [['1m', 60], ['5m', 300], ['10m', 600], ['15m', 900], ['30m', 1800], ['60m', 3600], ['3h', 10800], ['8h', 28800], ['15h', 54000], ['24h', 86400], ['3d', 259200], ['7d', 604800], ['30d', 2592000]];
  const SPD_KIND = { univ: 'Универсальное', build: 'Строительство', research: 'Исследование', train: 'Обучение', heal: 'Лечение' };
  const SPD_LABEL = { '1m': '1 мин', '5m': '5 мин', '10m': '10 мин', '15m': '15 мин', '30m': '30 мин', '60m': '60 мин', '3h': '3 ч', '8h': '8 ч', '15h': '15 ч', '24h': '24 ч', '3d': '3 дн', '7d': '7 дн', '30d': '30 дн' };
  Object.keys(SPD_KIND).forEach(function (k) {
    SPD.forEach(function (s, i) {
      if (k !== 'univ' && i > 10) return;
      item('speed_' + k + '_' + s[0], { cat: 'speed', kind: k, secs: s[1], name: 'Ускорение (' + SPD_KIND[k] + ') ' + SPD_LABEL[s[0]], price: Math.max(5, Math.round(s[1] / 3600 * 100)), desc: 'Сокращает время: ' + SPD_KIND[k].toLowerCase() + ', на ' + SPD_LABEL[s[0]] + '.' });
    });
  });
  const RES_PACKS = {
    food: [1000, 10000, 50000, 150000, 500000, 1500000, 5000000],
    wood: [1000, 10000, 50000, 150000, 500000, 1500000, 5000000],
    stone: [750, 7500, 37500, 112500, 375000, 1125000, 3750000],
    gold: [500, 3000, 15000, 50000, 200000, 600000, 2000000]
  };
  function fmtShort(n) { return n >= 1e6 ? (n / 1e6) + 'M' : n >= 1e3 ? (n / 1e3) + 'K' : String(n); }
  RES_KEYS.forEach(function (r) {
    RES_PACKS[r].forEach(function (a, i) {
      item('res_' + r + '_' + i, { cat: 'res', res: r, amount: a, name: RESOURCES[r].name + ' ' + fmtShort(a), price: Math.round([3, 25, 100, 250, 750, 2000, 6000][i] * (r === 'gold' ? 1.4 : r === 'stone' ? 1.1 : 1)), desc: 'Добавляет ' + a.toLocaleString('ru-RU') + ' ед. ресурса «' + RESOURCES[r].name + '».' });
    });
  });
  item('gems_100', { cat: 'res', res: 'gems', amount: 100, name: 'Самоцветы 100', desc: 'Добавляет 100 самоцветов.' });
  item('gems_500', { cat: 'res', res: 'gems', amount: 500, name: 'Самоцветы 500', desc: 'Добавляет 500 самоцветов.' });
  // бусты
  [['gather', 'gatherAll', 'Сбор ресурсов'], ['foodp', 'foodProd', 'Производство еды'], ['woodp', 'woodProd', 'Производство дерева'],
    ['stonep', 'stoneProd', 'Добыча камня'], ['goldp', 'goldProd', 'Добыча золота']].forEach(function (b) {
    item('boost_' + b[0] + '_8h', { cat: 'boost', eff: b[1], val: 50, secs: 28800, name: b[2] + ' +50% (8 ч)', price: 150, desc: b[2] + ' +50% на 8 часов.' });
    item('boost_' + b[0] + '_24h', { cat: 'boost', eff: b[1], val: 50, secs: 86400, name: b[2] + ' +50% (24 ч)', price: 400, desc: b[2] + ' +50% на 24 часа.' });
  });
  [['atk', 'allAtk', 'Атака войск'], ['def', 'allDef', 'Защита войск'], ['hp', 'allHp', 'Здоровье войск']].forEach(function (b) {
    item('boost_' + b[0] + '_2h', { cat: 'boost', eff: b[1], val: 10, secs: 7200, name: b[2] + ' +10% (2 ч)', price: 200, desc: b[2] + ' +10% на 2 часа.' });
    item('boost_' + b[0] + '_12h', { cat: 'boost', eff: b[1], val: 10, secs: 43200, name: b[2] + ' +10% (12 ч)', price: 600, desc: b[2] + ' +10% на 12 часов.' });
  });
  item('boost_march_8h', { cat: 'boost', eff: 'marchCap', val: 10, secs: 28800, name: 'Расширение отряда +10% (8 ч)', price: 300, desc: 'Вместимость отряда +10% на 8 часов.' });
  item('boost_train_8h', { cat: 'boost', eff: 'trainSpeed', val: 25, secs: 28800, name: 'Ускоренное обучение +25% (8 ч)', price: 300, desc: 'Скорость обучения +25% на 8 часов.' });
  item('shield_8h', { cat: 'shield', secs: 28800, name: 'Щит мира (8 ч)', price: 500, desc: 'Город не могут атаковать и разведывать 8 часов. Атака снимает щит.' });
  item('shield_24h', { cat: 'shield', secs: 86400, name: 'Щит мира (24 ч)', price: 1000, desc: 'Город не могут атаковать и разведывать 24 часа.' });
  item('shield_3d', { cat: 'shield', secs: 259200, name: 'Щит мира (3 дн)', price: 2500, desc: 'Город не могут атаковать и разведывать 3 дня.' });
  // командиры
  [[100, 5], [500, 15], [1000, 25], [5000, 100], [10000, 180], [20000, 340], [50000, 800]].forEach(function (t) {
    item('tome_' + t[0], { cat: 'cmd', xp: t[0], name: 'Фолиант знаний ' + fmtShort(t[0]), price: t[1], desc: 'Даёт командиру ' + t[0].toLocaleString('ru-RU') + ' опыта.' });
  });
  item('sculpt_legendary', { cat: 'cmd', sculpt: 'legendary', name: 'Универсальная легендарная скульптура', price: 450, desc: 'Заменяет скульптуру любого легендарного командира.' });
  item('sculpt_epic', { cat: 'cmd', sculpt: 'epic', name: 'Универсальная эпическая скульптура', price: 120, desc: 'Заменяет скульптуру любого эпического командира.' });
  item('sculpt_elite', { cat: 'cmd', sculpt: 'elite', name: 'Универсальная элитная скульптура', price: 40, desc: 'Заменяет скульптуру любого элитного командира.' });
  item('sculpt_advanced', { cat: 'cmd', sculpt: 'advanced', name: 'Универсальная продвинутая скульптура', price: 15, desc: 'Заменяет скульптуру любого продвинутого командира.' });
  item('starlight', { cat: 'cmd', name: 'Скульптура звёздного света', price: 60, desc: 'Используется для повышения звёзд командира.' });
  item('covenant', { cat: 'cmd', name: 'Книга завета', price: 300, desc: 'Сбрасывает таланты командира.' });
  Object.keys(COMMANDERS).forEach(function (id) {
    const c = COMMANDERS[id];
    item('sc_' + id, { cat: 'sculpt', cmd: id, name: 'Скульптура: ' + c.name, desc: 'Используется для призыва командира «' + c.name + '» и улучшения его навыков.' });
  });
  item('key_silver', { cat: 'key', name: 'Серебряный ключ', price: 50, desc: 'Открывает серебряный сундук в таверне.' });
  item('key_gold', { cat: 'key', name: 'Золотой ключ', price: 300, desc: 'Открывает золотой сундук в таверне.' });
  [[50, 25], [100, 45], [500, 200], [1000, 380]].forEach(function (a) {
    item('ap_' + a[0], { cat: 'other', ap: a[0], name: 'Восстановление ОД +' + a[0], price: a[1], desc: 'Восстанавливает ' + a[0] + ' очков действий.' });
  });
  item('tp_beginner', { cat: 'tp', name: 'Телепорт новичка', desc: 'Переносит город в выбранное место. Только до 10 уровня Ратуши.' });
  item('tp_random', { cat: 'tp', name: 'Случайный телепорт', price: 100, desc: 'Переносит город в случайное место королевства.' });
  item('tp_advanced', { cat: 'tp', name: 'Продвинутый телепорт', price: 2000, desc: 'Переносит город в выбранное место королевства.' });
  item('blueprint', { cat: 'other', name: 'Чертёж мастера', price: 2500, desc: 'Нужен для улучшения зданий до 25 уровня.' });
  [[10, 10], [100, 90], [1000, 800]].forEach(function (a) {
    item('vip_' + a[0], { cat: 'other', vip: a[0], name: 'Очки VIP +' + a[0], price: a[1], desc: 'Даёт ' + a[0] + ' очков VIP.' });
  });
  item('builder_2d', { cat: 'other', name: 'Наём строителя (2 дн)', price: 300, desc: 'Второй строитель на 2 дня.' });
  item('civ_change', { cat: 'other', name: 'Смена цивилизации', price: 1500, desc: 'Позволяет сменить цивилизацию.' });
  item('name_change', { cat: 'other', name: 'Смена имени', price: 300, desc: 'Позволяет сменить имя правителя.' });
  // материалы снаряжения
  [['leather', 'Кожа'], ['ironore', 'Железная руда'], ['ebony', 'Эбеновое дерево'], ['bone', 'Кость животного']].forEach(function (m) {
    item('mat_' + m[0], { cat: 'mat', name: m[1], price: 20, desc: 'Материал для создания снаряжения в кузнице.' });
  });
  const ITEM_CATS = { speed: 'Ускорения', res: 'Ресурсы', boost: 'Бусты', shield: 'Защита', cmd: 'Командиры', sculpt: 'Скульптуры', key: 'Ключи', tp: 'Телепорты', mat: 'Материалы', other: 'Прочее' };

  /* ============================ СНАРЯЖЕНИЕ ============================ */
  const EQUIP_SLOTS = { weapon: 'Оружие', helm: 'Шлем', armor: 'Доспех', gloves: 'Перчатки', legs: 'Поножи', boots: 'Сапоги', acc: 'Аксессуар' };
  const EQUIPMENT = {};
  [
    ['eq_sword', 'weapon', 'Меч легата', 'infantryAtk', 3, { leather: 2, ironore: 6 }, 50000],
    ['eq_bow', 'weapon', 'Тисовый лук', 'archerAtk', 3, { ebony: 6, bone: 2 }, 50000],
    ['eq_lance', 'weapon', 'Рыцарское копьё', 'cavalryAtk', 3, { ebony: 3, ironore: 5 }, 50000],
    ['eq_helm', 'helm', 'Шлем центуриона', 'allDef', 2, { ironore: 4, leather: 2 }, 40000],
    ['eq_armor', 'armor', 'Кольчуга', 'allHp', 2, { ironore: 6, leather: 3 }, 60000],
    ['eq_gloves', 'gloves', 'Кожаные перчатки', 'allAtk', 1.5, { leather: 5 }, 30000],
    ['eq_legs', 'legs', 'Поножи стража', 'allDef', 1.5, { ironore: 3, bone: 2 }, 30000],
    ['eq_boots', 'boots', 'Походные сапоги', 'marchSpeed', 5, { leather: 4, bone: 2 }, 30000],
    ['eq_ring', 'acc', 'Кольцо собирателя', 'gatherAll', 10, { bone: 3, ebony: 3 }, 40000],
    ['eq_horn', 'acc', 'Рог войны', 'barbDmg', 8, { bone: 6 }, 40000]
  ].forEach(function (e) { EQUIPMENT[e[0]] = { id: e[0], slot: e[1], name: e[2], eff: e[3], val: e[4], mats: e[5], gold: e[6] }; });

  /* ============================== VIP ============================== */
  // ≈ пороги и бонусы VIP
  const VIP = [
    { pts: 0, bonus: {} },
    { pts: 200, bonus: { buildSpeed: 2 } },
    { pts: 1000, bonus: { buildSpeed: 4, researchSpeed: 2 } },
    { pts: 3000, bonus: { buildSpeed: 6, researchSpeed: 4, gatherAll: 5 } },
    { pts: 8000, bonus: { buildSpeed: 8, researchSpeed: 6, gatherAll: 5, trainSpeed: 5 } },
    { pts: 20000, bonus: { buildSpeed: 10, researchSpeed: 8, gatherAll: 10, trainSpeed: 5, allAtk: 1 } },
    { pts: 40000, bonus: { buildSpeed: 12, researchSpeed: 10, gatherAll: 10, trainSpeed: 10, allAtk: 2 } },
    { pts: 70000, bonus: { buildSpeed: 14, researchSpeed: 12, gatherAll: 10, trainSpeed: 10, allAtk: 3, allDef: 2 } },
    { pts: 120000, bonus: { buildSpeed: 16, researchSpeed: 14, gatherAll: 15, trainSpeed: 15, allAtk: 3, allDef: 3 } },
    { pts: 200000, bonus: { buildSpeed: 18, researchSpeed: 16, gatherAll: 15, trainSpeed: 15, allAtk: 4, allDef: 4, allHp: 2 } },
    { pts: 350000, bonus: { buildSpeed: 20, researchSpeed: 18, gatherAll: 20, trainSpeed: 20, allAtk: 5, allDef: 5, allHp: 3 } },
    { pts: 600000, bonus: { buildSpeed: 22, researchSpeed: 20, gatherAll: 20, trainSpeed: 20, allAtk: 6, allDef: 6, allHp: 4 } },
    { pts: 1000000, bonus: { buildSpeed: 24, researchSpeed: 22, gatherAll: 25, trainSpeed: 25, allAtk: 7, allDef: 7, allHp: 5 } },
    { pts: 1600000, bonus: { buildSpeed: 26, researchSpeed: 24, gatherAll: 25, trainSpeed: 25, allAtk: 8, allDef: 8, allHp: 6, marchCap: 5 } },
    { pts: 2500000, bonus: { buildSpeed: 28, researchSpeed: 26, gatherAll: 30, trainSpeed: 30, allAtk: 9, allDef: 9, allHp: 7, marchCap: 5 } },
    { pts: 4000000, bonus: { buildSpeed: 30, researchSpeed: 28, gatherAll: 30, trainSpeed: 30, allAtk: 10, allDef: 10, allHp: 8, marchCap: 8 } }
  ];
  const VIP_LOGIN_POINTS = [0, 50, 70, 90, 110, 130, 150, 170, 190, 210, 230, 250, 270, 290, 310];

  /* =========================== КАРТА МИРА ========================== */
  const NODES = {
    food: { name: 'Пашня', res: 'food', amount: [200000, 400000, 600000, 800000, 1200000] },
    wood: { name: 'Лесозаготовка', res: 'wood', amount: [200000, 400000, 600000, 800000, 1200000] },
    stone: { name: 'Каменный карьер', res: 'stone', amount: [150000, 300000, 450000, 600000, 900000], tech: 'quarrying' },
    gold: { name: 'Золотая жила', res: 'gold', amount: [100000, 200000, 300000, 400000, 600000], tech: 'metallurgy' },
    gems: { name: 'Шахта самоцветов', res: 'gems', amount: [800, 1000, 1200, 1500, 1800], tech: 'jewelry' }
  };
  // базовая скорость сбора в час
  const GATHER_RATE = { food: 14000, wood: 14000, stone: 10500, gold: 7000, gems: 600 };
  const BARB_MAX = 40;
  function barbarianArmy(level) {
    const total = Math.round(180 + level * 230 + level * level * 6);
    const tierMix = level < 5 ? [1, 0, 0, 0, 0] : level < 10 ? [0.5, 0.5, 0, 0, 0] : level < 18 ? [0, 0.5, 0.5, 0, 0] : level < 27 ? [0, 0, 0.5, 0.5, 0] : level < 35 ? [0, 0, 0, 0.7, 0.3] : [0, 0, 0, 0.4, 0.6];
    return { total: total, tierMix: tierMix };
  }
  // ≈ крепости варваров (атакуются только сбором альянса)
  const FORT_MAX = 6;
  function fortArmy(level) {
    const total = Math.round(20000 * Math.pow(level, 1.5));
    const tierMix = level <= 2 ? [0, 0.4, 0.6, 0, 0] : level <= 4 ? [0, 0, 0.5, 0.5, 0] : [0, 0, 0, 0.6, 0.4];
    return { total: total, tierMix: tierMix };
  }
  function fortReward(level) {
    return {
      xp: 8000 * level,
      res: { food: 40000 * level, wood: 40000 * level, stone: 25000 * level, gold: 12000 * level },
      items: [['key_silver', level >= 3 ? 2 : 1], ['tome_5000', level], ['speed_univ_60m', 1 + Math.floor(level / 2)]].concat(level >= 4 ? [['key_gold', 1]] : []).concat(level >= 5 ? [['sculpt_epic', 5]] : [])
    };
  }
  function barbarianReward(level) {
    return {
      xp: Math.round(260 * Math.pow(level, 1.55)),
      res: { food: 1500 * level, wood: 1500 * level, stone: level >= 5 ? 900 * level : 0, gold: level >= 10 ? 500 * level : 0 }
    };
  }

  /* ========================== ЗАДАНИЯ ========================== */
  // [id, текст, тип проверки, параметр, значение, награда]
  const QUESTS = [
    ['q1', 'Улучшить Ратушу до 2 уровня', 'building', 'cityhall', 2, { food: 5000, wood: 5000, items: [['speed_build_5m', 2]] }],
    ['q2', 'Построить Лесопилку', 'building', 'lumbermill', 1, { food: 3000, wood: 3000 }],
    ['q3', 'Построить Стрельбище', 'building', 'archeryrange', 1, { food: 3000, wood: 3000, items: [['speed_train_5m', 2]] }],
    ['q4', 'Обучить 50 воинов', 'trained', 'infantry', 50, { food: 4000, wood: 4000 }],
    ['q5', 'Построить Лагерь разведчиков', 'building', 'scoutcamp', 1, { food: 4000, wood: 4000 }],
    ['q6', 'Улучшить Стену до 2 уровня', 'building', 'wall', 2, { food: 6000, wood: 6000 }],
    ['q7', 'Улучшить Ратушу до 3 уровня', 'building', 'cityhall', 3, { food: 10000, wood: 10000, items: [['key_silver', 1]] }],
    ['q8', 'Победить варвара', 'barbs', null, 1, { food: 10000, wood: 10000, items: [['tome_1000', 2]] }],
    ['q9', 'Собрать 20 000 ресурсов на карте', 'gathered', null, 20000, { food: 10000, wood: 10000, items: [['boost_gather_8h', 1]] }],
    ['q10', 'Построить Центр альянса', 'building', 'alliancecenter', 1, { food: 8000, wood: 8000 }],
    ['q11', 'Вступить в альянс', 'alliance', null, 1, { gems: 200 }],
    ['q12', 'Улучшить Ратушу до 4 уровня', 'building', 'cityhall', 4, { food: 20000, wood: 20000, items: [['speed_univ_30m', 2]] }],
    ['q13', 'Построить Академию', 'building', 'academy', 1, { food: 15000, wood: 15000 }],
    ['q14', 'Изучить «Ирригация»', 'tech', 'irrigation', 1, { food: 15000, wood: 15000, items: [['speed_research_15m', 2]] }],
    ['q15', 'Построить Конюшню', 'building', 'stable', 1, { food: 15000, wood: 15000 }],
    ['q16', 'Улучшить командира до 10 уровня', 'cmdlevel', null, 10, { items: [['tome_5000', 2]] }],
    ['q17', 'Изучить «Добыча камня»', 'tech', 'quarrying', 1, { stone: 15000, food: 10000 }],
    ['q18', 'Улучшить Ратушу до 5 уровня', 'building', 'cityhall', 5, { food: 40000, wood: 40000, items: [['key_gold', 1]] }],
    ['q19', 'Победить 10 варваров', 'barbs', null, 10, { food: 40000, wood: 40000, items: [['tome_5000', 2]] }],
    ['q20', 'Мощь правителя 20 000', 'power', null, 20000, { gems: 300 }],
    ['q21', 'Улучшить Ратушу до 6 уровня', 'building', 'cityhall', 6, { food: 60000, wood: 60000, stone: 20000, items: [['speed_build_60m', 3]] }],
    ['q22', 'Обучить 1 000 войск', 'trainedAll', null, 1000, { food: 50000, wood: 50000 }],
    ['q23', 'Улучшить Ратушу до 7 уровня', 'building', 'cityhall', 7, { food: 100000, wood: 100000, stone: 40000, items: [['speed_univ_60m', 3]] }],
    ['q24', 'Победить варвара 10 уровня', 'barbLevel', null, 10, { items: [['tome_10000', 2], ['key_silver', 2]] }],
    ['q25', 'Улучшить Ратушу до 8 уровня', 'building', 'cityhall', 8, { food: 150000, wood: 150000, stone: 60000, items: [['speed_univ_3h', 2]] }],
    ['q26', 'Изучить «Мечник»', 'tech', 'swordsman', 1, { items: [['speed_train_60m', 3]] }],
    ['q27', 'Улучшить Ратушу до 10 уровня', 'building', 'cityhall', 10, { gems: 500, items: [['key_gold', 2]] }],
    ['q28', 'Мощь правителя 200 000', 'power', null, 200000, { gems: 500 }],
    ['q29', 'Улучшить Ратушу до 15 уровня', 'building', 'cityhall', 15, { gems: 1000, items: [['speed_univ_24h', 2]] }],
    ['q30', 'Улучшить Ратушу до 20 уровня', 'building', 'cityhall', 20, { gems: 2000, items: [['speed_univ_7d', 1]] }],
    ['q31', 'Улучшить Ратушу до 25 уровня', 'building', 'cityhall', 25, { gems: 5000, items: [['sculpt_legendary', 20]] }]
  ];
  // ежедневные задания: [id, текст, счётчик, нужно, очки]
  const DAILY = [
    ['d_login', 'Войти в игру', 'login', 1, 20],
    ['d_build', 'Улучшить здания 2 раза', 'build', 2, 20],
    ['d_train', 'Обучить 200 войск', 'train', 200, 20],
    ['d_research', 'Начать исследование', 'research', 1, 20],
    ['d_barb', 'Победить 3 варваров', 'barb', 3, 20],
    ['d_gather', 'Собрать 50 000 ресурсов на карте', 'gather', 50000, 20],
    ['d_help', 'Помочь союзникам 5 раз', 'help', 5, 20],
    ['d_tavern', 'Открыть сундук в таверне', 'tavern', 1, 20],
    ['d_collect', 'Собрать урожай в городе 5 раз', 'collect', 5, 20]
  ];
  const DAILY_CHESTS = [
    [20, { food: 20000, wood: 20000, items: [['speed_univ_5m', 3]] }],
    [60, { items: [['tome_1000', 3], ['speed_build_15m', 2]] }],
    [100, { gems: 50, items: [['key_silver', 1]] }],
    [140, { items: [['speed_univ_60m', 2], ['tome_5000', 1]] }],
    [180, { gems: 100, items: [['starlight', 1]] }]
  ];

  /* ============================ ТАВЕРНА ============================ */
  const TAVERN = {
    silver: { freeEvery: 4 * 3600, key: 'key_silver', gemPrice: 50 },
    gold: { freeEvery: 48 * 3600, key: 'key_gold', gemPrice: 300 }
  };

  /* ============================ ВИКТОРИНА ============================ */
  const QUIZ = [
    ['В каком году пала Западная Римская империя?', ['476', '395', '1453', '1066'], 0],
    ['Кто командовал карфагенской армией при Каннах?', ['Ганнибал', 'Сципион', 'Гасдрубал', 'Гамилькар'], 0],
    ['Какая битва 1066 года изменила историю Англии?', ['Гастингс', 'Азенкур', 'Креси', 'Бэннокберн'], 0],
    ['Столица Византийской империи?', ['Константинополь', 'Рим', 'Равенна', 'Афины'], 0],
    ['Кто объединил монгольские племена?', ['Чингисхан', 'Хубилай', 'Батый', 'Тамерлан'], 0],
    ['Как называлось японское воинское сословие?', ['Самураи', 'Ниндзя', 'Ронины', 'Сёгуны'], 0],
    ['Кто автор трактата «Искусство войны»?', ['Сунь-цзы', 'Конфуций', 'Лао-цзы', 'Цао Цао'], 0],
    ['Какой город Александр Македонский основал в Египте?', ['Александрия', 'Мемфис', 'Фивы', 'Каир'], 0],
    ['Кто снял осаду Орлеана в 1429 году?', ['Жанна д’Арк', 'Карл VII', 'Генрих V', 'Дюнуа'], 0],
    ['Где состоялась битва трёхсот спартанцев?', ['Фермопилы', 'Марафон', 'Саламин', 'Платеи'], 0],
    ['В каком году Мехмед II взял Константинополь?', ['1453', '1204', '1389', '1517'], 0],
    ['Как звали первого римского императора?', ['Октавиан Август', 'Юлий Цезарь', 'Нерон', 'Тиберий'], 0],
    ['Какая династия построила большую часть Великой Китайской стены в её нынешнем виде?', ['Мин', 'Цинь', 'Хань', 'Тан'], 0],
    ['Кто был первым королём франков из династии Каролингов?', ['Пипин Короткий', 'Карл Великий', 'Хлодвиг', 'Карл Мартелл'], 0],
    ['Как назывался корабль викингов?', ['Драккар', 'Галера', 'Каравелла', 'Когг'], 0],
    ['Кто разбил арабов при Пуатье в 732 году?', ['Карл Мартелл', 'Карл Великий', 'Роланд', 'Пипин'], 0],
    ['Как назывался кодекс законов Юстиниана?', ['Corpus juris civilis', 'Салическая правда', 'Магна карта', 'Кодекс Хаммурапи'], 0],
    ['Кто основал Османское государство?', ['Осман I', 'Орхан', 'Мурад I', 'Баязид'], 0],
    ['Кто был королём Англии по прозвищу «Львиное Сердце»?', ['Ричард I', 'Иоанн Безземельный', 'Генрих II', 'Эдуард I'], 0],
    ['Какой корейский флотоводец прославился «кораблями-черепахами»?', ['Ли Сунсин', 'Ыльчи Мундок', 'Ли Сонге', 'Ким Юсин'], 0]
  ];

  return {
    num: num, secs: secs, RESOURCES: RESOURCES, RES_KEYS: RES_KEYS,
    BUILDINGS: BUILDINGS, BUILD_ORDER: BUILD_ORDER, CH_TROOP_CAP: CH_TROOP_CAP, CH_REWARDS: CH_REWARDS, WALL_DURABILITY: WALL_DURABILITY,
    ACADEMY_SPEED: ACADEMY_SPEED, FARM_RATE: FARM_RATE, STONE_RATE: STONE_RATE, GOLD_RATE: GOLD_RATE, HOSPITAL_CAP: HOSPITAL_CAP,
    STORE_PROTECT: STORE_PROTECT, TRAIN_CAP: TRAIN_CAP,
    TROOP_TYPES: TROOP_TYPES, UNITS: UNITS, unitFor: unitFor,
    TECHS: TECHS, EFFECT_NAMES: EFFECT_NAMES, FLAT_EFFECTS: FLAT_EFFECTS,
    CIVS: CIVS, RARITY: RARITY, TALENTS: TALENTS, COMMANDERS: COMMANDERS, STAR_COST: STAR_COST, START_STARS: START_STARS,
    SKILL_COST: SKILL_COST, COMMANDER_UNLOCK: COMMANDER_UNLOCK, xpForLevel: xpForLevel,
    ITEMS: ITEMS, ITEM_CATS: ITEM_CATS, EQUIPMENT: EQUIPMENT, EQUIP_SLOTS: EQUIP_SLOTS,
    VIP: VIP, VIP_LOGIN_POINTS: VIP_LOGIN_POINTS, NODES: NODES, GATHER_RATE: GATHER_RATE, BARB_MAX: BARB_MAX,
    barbarianArmy: barbarianArmy, barbarianReward: barbarianReward, FORT_MAX: FORT_MAX, fortArmy: fortArmy, fortReward: fortReward,
    QUESTS: QUESTS, DAILY: DAILY, DAILY_CHESTS: DAILY_CHESTS, TAVERN: TAVERN, QUIZ: QUIZ
  };
});
