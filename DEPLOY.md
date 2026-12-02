# Сервер «Королевств» в интернете (VPS) и приложение для RuStore

Игроки из приложения подключаются к серверу по WebSocket (`wss://ваш-домен/ws`) и видят друг друга в реальном времени: города на карте, отряды, чат, альянсы, рынок, список «Игроки в сети». Весь мир хранится в одном файле SQLite на сервере.

Схема:

```
Приложение / браузер  ──wss://game.example.ru/ws──►  nginx (TLS, порт 443)  ──►  node server.js (127.0.0.1:8080)  ──►  save/kingdoms.db
Админка: https://game.example.ru/admin
```

## 1. Что понадобится

- VPS с Ubuntu 22.04 или 24.04: 1 ядро и 1 ГБ памяти хватит на сотни игроков.
- Домен (например, `game.example.ru`) с A-записью на IP сервера. Без домена не получится бесплатный сертификат, а без сертификата Android не пустит приложение на `ws://`.

## 2. Установка

Под root или через sudo:

```bash
# Node.js 22 LTS (нужен 22.13+: в нём встроенный SQLite)
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs nginx certbot python3-certbot-nginx
node -v    # должно быть v22.13 или новее

# пользователь и папка игры
sudo useradd -r -m -d /opt/kingdoms -s /usr/sbin/nologin kingdoms
```

Скопируйте папку игры на сервер (например, WinSCP или `scp -r kingdoms/* user@IP:/tmp/kingdoms/`), затем:

```bash
sudo cp -r /tmp/kingdoms/* /tmp/kingdoms/.env.example /opt/kingdoms/
sudo cp /opt/kingdoms/.env.example /opt/kingdoms/.env
sudo nano /opt/kingdoms/.env          # проверьте PORT, HOST=127.0.0.1, TRUST_PROXY=1, ADMIN_PASSWORD
sudo chown -R kingdoms:kingdoms /opt/kingdoms
```

Пароль админки задаётся строкой `ADMIN_PASSWORD=` в `.env` (по умолчанию `slashlab`).

## 3. Автозапуск

```bash
sudo cp /opt/kingdoms/deploy/kingdoms.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now kingdoms
sudo systemctl status kingdoms        # должно быть active (running)
journalctl -u kingdoms -f             # журнал сервера
```

Сервер сам перезапустится после сбоя или перезагрузки VPS. При остановке (`systemctl stop`) он сохраняет мир в базу.

## 4. nginx и HTTPS/WSS

```bash
sudo cp /opt/kingdoms/deploy/nginx-kingdoms.conf /etc/nginx/sites-available/kingdoms
sudo nano /etc/nginx/sites-available/kingdoms      # замените game.example.ru на свой домен
sudo ln -s /etc/nginx/sites-available/kingdoms /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d game.example.ru            # бесплатный сертификат Let's Encrypt, продлевается сам
sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw enable
```

Проверка:

- `https://game.example.ru/` — открывается игра, на экране входа видно «Сервер королевства: … в игре сейчас: N»;
- `https://game.example.ru/api/status` — JSON с `"server": true`;
- `https://game.example.ru/admin` — вход в админку.

Без nginx тоже можно: укажите в `.env` `TLS_CERT` и `TLS_KEY` (пути к сертификату) и `PORT=443`. Тогда сервер сам работает по HTTPS/WSS. Но с nginx проще продлевать сертификат.

## 5. Админка

`https://game.example.ru/admin`, пароль из `ADMIN_PASSWORD`.

- **Обзор** — онлайн, число игроков и ИИ, варвары по уровням, нагрузка сервера, рынок.
- **Игроки** — поиск и фильтры (люди, ИИ, онлайн, бан). В карточке игрока:
  - ресурсы и самоцветы, здания (по одному или «отстроить город до уровня N»), войска и раненые, наука;
  - командиры: уровень, звёзды, 4 навыка, сброс талантов, выдать или забрать;
  - предметы, VIP, очки действий, щит, перенос города;
  - переименование, смена пароля, письмо;
  - мут чата, бан на время или навсегда с причиной, отключение, удаление.
- **Мир и варвары** — создать или убрать лагеря варваров, крепости и ресурсные точки нужных уровней и зон; заполнить карту; добавить или удалить ИИ-правителей; схема карты.
- **Настройки игры**:
  - множители скорости (стройка, наука, обучение, лечение, марши, сбор, производство);
  - стартовые ресурсы и щит новичка;
  - число, уровни, сила и добыча варваров, крепости, ресурсные точки;
  - ИИ: активность и торговля;
  - регистрация открыта или закрыта, чат включён или выключен, сообщение при входе.
- **Альянсы** — переименовать, распустить.
- **Рынок** — курсы, снятие заявок и лотов (с возвратом владельцам).
- **Чат** — последние сообщения и мут в один клик.
- **Рассылка** — объявление (в чат, всплывающим сообщением, письмом), подарок всем.
- **Журнал** — все действия администратора с временем и IP.

Каждое изменение сразу приходит игрокам, которые в сети. Ресурсы, скорости и бан действуют без перезахода.

## 6. Резервные копии

Мир — это один файл `/opt/kingdoms/save/kingdoms.db`. Копия «на горячую» без остановки сервера:

```bash
sudo apt install -y sqlite3
sudo -u kingdoms sqlite3 /opt/kingdoms/save/kingdoms.db ".backup '/opt/kingdoms/save/backup-$(date +%F).db'"
```

Ежедневно в 4:00 (через `sudo crontab -e`):

```
0 4 * * * sqlite3 /opt/kingdoms/save/kingdoms.db ".backup '/opt/kingdoms/save/backup-$(date +\%F).db'" && find /opt/kingdoms/save -name 'backup-*.db' -mtime +14 -delete
```

## 7. Обновление игры

Скопируйте новые файлы поверх старых (кроме `save/` и `.env`), затем `sudo systemctl restart kingdoms`. Перед перезапуском можно отключить игроков в админке («Рассылка» → «Отключить всех игроков»): клиенты сами переподключатся, когда сервер поднимется.

## 8. Android-приложение (обёртку вы делаете сами)

Есть два способа.

**А. Приложение открывает сайт** (проще всего, обновления без новой версии в каталоге). WebView загружает `https://game.example.ru/`. В WebView включите:

```java
WebSettings s = webView.getSettings();
s.setJavaScriptEnabled(true);
s.setDomStorageEnabled(true);      // localStorage: вход запоминается
s.setMediaPlaybackRequiresUserGesture(false);
webView.loadUrl("https://game.example.ru/");
```

**Б. Файлы игры внутри приложения** (папка `public/` в assets). Тогда укажите адрес сервера в `public/js/config.js`:

```js
window.KG_CONFIG = { server: 'game.example.ru', onlineOnly: true };
```

- `server` — клиент подключится к `wss://game.example.ru/ws`.
- `onlineOnly: true` — скрывает одиночную игру и сразу показывает вход и регистрацию.

Для локальных файлов используйте `WebViewAssetLoader` (адрес вида `https://appassets.androidplatform.net/assets/public/index.html`), а не `file://`.

В обоих случаях:

- Разрешение `android.permission.INTERNET` в манифесте.
- Нужен `wss://` (домен с сертификатом): Android по умолчанию запрещает незашифрованные соединения.
- Экран лучше держать включённым (`FLAG_KEEP_SCREEN_ON`), ориентация — любая, игра подстраивается под портрет и ландшафт.
- Для публикации в RuStore подготовьте описание, скриншоты и политику конфиденциальности (игра хранит имя правителя, хэш пароля и IP последнего входа). Актуальные требования проверьте в консоли разработчика RuStore.

## 9. Частые проблемы

- **«Не удалось подключиться к серверу»** — проверьте `systemctl status kingdoms` и `nginx -t`. Без строк `Upgrade`/`Connection` в конфиге nginx WebSocket не пройдёт.
- **Игроки отключаются через минуту** — в nginx не задан `proxy_read_timeout` (в примере — 3600s).
- **В админке у всех одинаковый IP** — не включён `TRUST_PROXY=1` при работе за nginx.
- **`node:sqlite` не найден** — Node.js старше 22.13: обновите Node или выполните `npm install better-sqlite3` в папке игры.
