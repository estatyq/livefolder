# LiveFolder — баги и риски

Журнал найденных проблем. **Дописывай сюда** всё, что находишь — чтобы следующая сессия не искала заново.

## Исправлено (сессия 2026-06-19)

| # | Файл:строка | Проблема | Фикс |
|---|---|---|---|
| 1 | `collider.js` (catch в `runCollision`) | Вызов несуществующей `generateLocalSynthesis()` → `ReferenceError`, Коллайдер падал при ошибке ИИ-запроса вместо фолбэка | Реализована `generateLocalSynthesis(idea1,idea2)`; catch теперь ставит `resultTitle/resultText` и не делает ранний `return` |
| 2 | `feed.js` (`openProjectChannel`, `playTtsMessage`, `startChatWithAuthor`) | Сырой текст идеи/сообщения в inline `onclick` — кавычки и переносы строк ломали обработчик (кнопки «Канал», «Слушать», «Личка») | Добавлен `escAttr()` (JS-строка + HTML-атрибут экранирование); все три места переведены на него |
| 3 | `api.js:401,424` | Опечатка `grok-4-3` (везде ключ `grok-4.3`) → имя модели в симуляции не подставлялось. Плюс `gemini-3-5-pro` вместо `gemini-3.5-pro` | Исправлены оба идентификатора |
| 4 | `app.js:275` `escapeHTML` | Дубликат с `feed.js`; версия из `app.js` (грузится последней) **побеждала** и не имела null-guard → `escapeHTML(undefined)` падал | Добавлен `if (!str) return "";` — теперь обе версии безопасны |
| 5 | `server.js`/`api.js`/`index.html` | Топ-модель называлась `claude-5-fable`, но физически вела на устаревший `claude-3-5-sonnet-latest`; имя «Fable 5» конфликтовало с реальной (другой) моделью | Переименована в `opus-4.8` → `claude-opus-4-8`, цены $5/$25. См. `docs/MONETIZATION.md` |

## Исправлено (сессия 2026-06-19, раунд 2 — техдолг)

| # | Файл | Проблема | Фикс |
|---|---|---|---|
| 6 | `feed.js` (`renderCollaborations`, стр. ~504/532) | Сырой `item.creator` в inline `onclick` кнопок «Чат» | Переведено на `escAttr()` |
| 7 | `db.js` `saveToLocalStorage` | Не возвращал Promise; шифрование асинхронно | Сделана `async`, шифрование через `await` |
| 8 | `garden.js` | `gardenActiveHub` — неявный глобал (только присваивался `null`) | Объявлен `let gardenActiveHub = null;` вверху |
| 9 | `localization.js` | `nav_messages` был только ru/en | Добавлены uk, es, de, fr, it, pl, zh, ja |

## Исправлено (сессия 2026-06-19, раунд 3 — UX/мобилка)

| # | Файл | Проблема | Фикс |
|---|---|---|---|
| 10 | `db.js connectFolder` / `app.js` welcome | «Подключить папку» падало с непонятным алертом в Firefox/Safari/мобилке (нет `showDirectoryPicker`); отмена диалога тоже пугала «демо-режимом» | Добавлен feature-detect `window.showDirectoryPicker`; понятный toast; отмена (`AbortError`) больше не алертит; кнопка «Подключить папку» прячется на неподдерживаемых браузерах |
| 11 | `css/layout.css`, `base.css` | Контент упирался в 1200px — на широких экранах блоки «обрубками» с пустым пространством по бокам | Ширина увеличена до 1440px, сайдбар 260px |
| 12 | `css/layout.css` + `index.html` | Внутренние 2-колоночные сетки (дайджесты `300px 1fr`, sandbox IDE `140px 1fr`, коллаб `2fr 1fr`, чаты `280px 1fr`) не схлопывались на мобиле → наезжали/обрезались | На ≤768px складываются в одну колонку (`!important`, т.к. инлайн-стили); мессенджер получил адаптивную высоту |
| 13 | `app.js` `addThought()` | **Потеря данных:** `input.value=""` стоял ДО `await saveToFilesystem()`. Если сохранение падало (`QuotaExceededError` localStorage — частый случай с аудио-base64 / большим архивом), текст уже стёрт, запись не отрисована и не записана на диск → мысль терялась | Очистка поля только после успешного `await`; при ошибке — откат `ideas` по `pushedId`, текст остаётся, тост. Кнопки блокируются на время операции (`setArchiveBusy`) → нет дублей |
| 14 | `index.html` `tab-archive` | Блоки «Записать мысль» и «Спросить Цифровой Мозг» дублировали один UI-паттерн (панель + один инпут) | Объединены в один блок: общее поле, две кнопки (Сохранить / Спросить мозг). `askDigitalBrain()` берёт текст из `thought-input`, сохраняет вопрос как мысль (`category:"Вопросы"`, `isQuestion:true`); вопросы исключены из базы знаний мозга |

## iOS-подготовка (сессия 2026-06-20)

| # | Файл | Что сделано / грабли |
|---|---|---|
| i1 | `css/base.css`, `css/layout.css` | Добавлены `env(safe-area-inset-*)` в шапку/контейнеры/мобильный сайдбар. `env()` = 0 без вырезов → безопасно для Android/десктопа. Глобальный `viewport-fit=cover` уже стоял |
| i2 | `ios/App/App/Info.plist` | Добавлены `NSMicrophoneUsageDescription` (**без неё iOS крашит** при доступе к микрофону для аудио-заметок), `NSSpeechRecognition/Camera/PhotoLibrary`. `UIViewControllerBasedStatusBarAppearance=false` + `UIStatusBarStyleLightContent` (светлый статус-бар под тёмную тему) |
| i3 | `app.js` `applyPlatformQuirks()` | **Грабли:** `applyTheme()` делает `document.body.className=""` → класс платформы на `<body>` затрётся. Класс вешается на `document.documentElement`. **WKWebView на iOS не имеет `webkitSpeechRecognition`** → кнопки голосового ввода текстом (`.speech-input-btn`: архив `#mic-btn`, чат `#chat-dict-btn`) прячутся, если API недоступен. Аудиозапись `🎤` (MediaRecorder) работает и остаётся |

> Синк в iOS-проект: `npx cap copy ios` (НЕ `cap sync` — он дёргает `pod install`, требующий macOS/CocoaPods).
> Реальный запуск/тест на устройстве невозможен на Windows — нужен Mac + Xcode + iPhone.

## Ложные срабатывания (проверено — НЕ баги)
Авто-анализ ранее предлагал эти «баги»; ручная проверка показала, что они корректны:
- `callGeminiAPI` → `callGeminiAPI_raw` **не** рекурсия (raw не зовёт обратно).
- `callLocalAI` (WebGPU) корректно возвращает ответ API при наличии ключа, заглушку — только при ошибке.
- `saveToLocalStorage` (`db.js:305`) шифрует через if/else корректно (не «теряет» шифрование).
- Функции `switchTab/viewAttachedIdea/playTtsMessage/updateSandboxSelector` существуют (`app.js`/`feed.js`/`sandbox`).
- `compiler.js:188/189/479` — `sandbox-empty` и `sandbox-iframe` **существуют** в index.html (стр. 585/591), краша нет.

## Остаточные риски / технический долг (НЕ исправлено)
- **Дубликат `escapeHTML`** оставлен намеренно (обе безопасны). Если правишь одну — синхронизируй вторую.
- **`saveToFilesystem()` без `await`** остаётся в 5 *синхронных* функциях `sandbox/compiler.js`
  (deleteProjectFile, addNewProjectFile и т.п.). 4 вызова в async-функциях уже переведены на `await`.
  Оставшиеся 5 потребуют сделать функции-обёртки async (ripple на вызывающих) — низкий приоритет.
- **physicalId Gemini/Grok/GPT** в `server.js` (`gemini-1.5-flash/pro`, `grok-beta`, `gpt-4o`) — реальные,
  но старые эндпоинты под витринными именами. Намеренно не менял: актуальных ID этих провайдеров у меня нет,
  гадание сломало бы прокси. Обновить при наличии проверенных ID. (Anthropic — единственный на актуальном `claude-opus-4-8`.)
- **`nav_messages`** локализован во все 20 языков. ✅
- **Тестов нет.** Регрессии ловятся только `node --check` + ручным дымовым тестом в браузере.

## Не проверено вживую
Изменения этой сессии проверены статически (`node --check`) и дымовым тестом сервера (HTTP 200), но
**не кликались в браузере**. Визуальные/поведенческие баги UI требуют ручной проверки или описания симптомов.
