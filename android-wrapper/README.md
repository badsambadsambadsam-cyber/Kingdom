# Android WebView-обёртка «Королевства» v2.0 для RuStore

Эта обёртка **не содержит папку `public/` внутри APK** — она открывает ваш HTTPS VDS-сервер в полноэкранном аппаратно-ускоренном `WebView`. После публикации версии **2.0** в RuStore любые обновления графики, логики, настроек и БД на вашем VDS будут появляться у игроков мгновенно без пересборки APK.

## Шаг 1. Пропишите ваши параметры

Откройте файл `android-wrapper/app.properties` и укажите:

```properties
# Должен ТОЧНО совпадать с applicationId (Package Name) версии 1.0 в RuStore!
APP_ID=ваш.package.name.из.версии.1.0

# versionCode должен быть строго больше, чем в версии 1.0
VERSION_CODE=2
VERSION_NAME=2.0

# HTTPS-адрес вашего VDS-сервера с игрой
GAME_URL=https://ваш-домен.ru/
```

> Важно: на VDS обязательно должен работать **HTTPS** (Let's Encrypt через nginx, см. `../DEPLOY.md`), так как Android по умолчанию блокирует незашифрованный `http://` и `ws://`.

## Шаг 2. Подпишите версию 2.0 вашим существующим `mykingdom.jks`

**Никогда не загружайте `mykingdom.jks` и `keystore.properties` в Git или чат** — храните ключ только локально на своём ПК.

### Вариант А — через Android Studio (самый простой)
1. Откройте папку `android-wrapper` в **Android Studio**.
2. Дождитесь синхронизации Gradle (в настройках **Settings → Build, Execution, Deployment → Build Tools → Gradle** должен быть выбран **Use Gradle from: `gradle-wrapper.properties` file** — в нём зафиксирован Gradle 8.9 для AGP 8.7.3).
3. В меню выберите **Build → Generate Signed App Bundle or APK**.
4. Выберите **APK** (или **Android App Bundle (AAB)** — RuStore принимает оба формата).
5. В поле **Key store path** выберите ваш локальный файл **`mykingdom.jks`**, введите **Key store password**, **Key alias** и **Key password** от версии 1.0.
6. Выберите вариант сборки **`release`** и нажмите **Create**.
7. Готовый подписанный файл появится в `android-wrapper/app/release/` — загрузите его в консоль разработчика RuStore.

### Вариант Б — через `keystore.properties` и Gradle (из терминала)
1. Скопируйте `keystore.properties.example` в `keystore.properties` (файл уже добавлен в `.gitignore`).
2. Заполните в `keystore.properties` путь к вашему `mykingdom.jks`, `storePassword`, `keyAlias`, `keyPassword`.
3. В папке `android-wrapper` выполните:
   - Для APK: `gradle assembleRelease` (файл: `app/build/outputs/apk/release/app-release.apk`)
   - Для AAB: `gradle bundleRelease` (файл: `app/build/outputs/bundle/release/app-release.aab`)

### Вариант В — подписать уже собранный неподписанный APK вручную через `apksigner`
```bash
apksigner sign \
  --ks /путь/к/mykingdom.jks \
  --ks-key-alias ваш_alias \
  --out kingdoms-2.0-signed.apk \
  app-release-unsigned.apk
```

## Шаг 3. Проверка подписи перед загрузкой в RuStore

Убедитесь, что `SHA-256` отпечаток сертификата новой сборки 2.0 совпадает с отпечатком версии 1.0 в RuStore:

```bash
# Отпечаток вашего ключа
keytool -list -v -keystore /путь/к/mykingdom.jks

# Отпечаток подписанного APK
apksigner verify --print-certs kingdoms-2.0-signed.apk
```

Если `applicationId` и `SHA-256` подписи совпадают, а `versionCode` больше прежнего, RuStore примет сборку как обновление существующей игры версии 1.0 → 2.0.
