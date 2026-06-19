# LiveFolder — архитектура и карта проекта

Карта для ориентации в кодовой базе. Обновляй при структурных изменениях.

## Тип проекта
- Vanilla JS PWA, **без сборщика и фреймворков**. Все скрипты — глобальный scope.
- Capacitor v8 → нативные обёртки Android/iOS (`android/`, `ios/`, `capacitor.config.json`).
- Бэкенд: `server.js` (Node, **нулевые npm-зависимости в рантайме** — только `http`/`https`/`fs`).
- `build.js` копирует `index.html` + `css/` + `js/` → `www/` (Capacitor webDir).
- Docker: `Dockerfile` + `docker-compose.yml` (запускает `server.js`).

## Дерево
```
livefolder/
├── index.html          # ВЕСЬ UI (≈1375 строк): разметка всех вкладок + <script> подключения
├── server.js           # статика + /api/ai прокси + /api/budget|select-plan|watch-ad
├── build.js            # копирование в www/
├── css/
│   ├── base.css, layout.css
│   └── components/cards.css, tabs.css
├── js/
│   ├── app.js          # координатор: init, switchTab, заметки (addThought/renderIdeas), настройки, escapeHTML
│   ├── db.js           # хранилище: IndexedDB + localStorage + FS Access + Capacitor FS + CryptoEngine (RC4)
│   ├── api.js          # ИИ-клиент: callGeminiAPI/_raw, callLocalAI, simulateAiResponse, тарифы/квоты UI
│   ├── feed.js         # «Мастерская Мира»: лента/карта/коллаб + мессенджер (вид chats), TTS, escAttr
│   ├── garden.js       # «Оракул дня» / Сад идей (canvas-граф связей мыслей)
│   ├── collider.js     # «Коллайдер»: скрещивание двух мыслей -> синтез + Bento-спеки ролей
│   ├── digests.js      # дайджесты/новости: ниши, история, расписание, TTS
│   ├── recorder.js     # AudioRecorder (запись голосовых)
│   ├── sound.js        # SoundSynth (UI-звуки)
│   ├── localization.js # Translations (20 языков) + translateUI()
│   └── sandbox/
│       ├── compiler.js   # «Магический Кодер»: сборка/превью проектов, файлы, GitHub-экспорт
│       └── templates.js  # стартовые шаблоны проектов
├── docs/               # эта документация
├── .claude/            # настройки + скилы агента
├── assets/, icon.png   # иконки/ассеты
└── library.json/.md, references/  # контент-библиотека
```

## Порядок загрузки скриптов (важно для глобалей)
`recorder → sound → localization → sandbox/templates → db → api → garden → collider → feed → sandbox/compiler → digests → app`
`app.js` последний: его `escapeHTML` перекрывает версию из `feed.js`.

## Ключевые глобальные переменные (state)
Объявлены через `let`/`var` в верхнем scope (общие для всех файлов):
- Данные: `ideas`, `chats`, `profile` (сериализуются в `localStorage['my_life_library']`).
- ИИ: `aiConnectionMode` (`subscription`|`local`|ключ), `subscriptionModel`, `geminiApiKey`,
  `clientId`, `userBudget`, `apiProxyUrl`, `localModeType`/`localModel`/`localUrl`.
- Хранилище: `isEncrypted`, `currentPassword`, `dirHandle`, `jsonFileHandle`, `mdFileHandle`.
- Запись: `isRecording`, `lastRecordedAudioData`.
- Фид: `currentFeedView` (`list`|`map`|`collab`|`chats`), `feedSortMode`, `feedSpamFilterMode`.

## Поток ИИ-запроса
1. UI вызывает `callGeminiAPI(prompt)` (`api.js`).
2. Режим `subscription` → `fetch(apiProxyUrl + '/api/ai')` с `{prompt, model, clientId, useSearch}`.
3. `server.js`: auto-роутинг модели по тарифу/типу задачи → проверка бюджета → `callAIProvider()` →
   ответ `{text, model, usage, budget}`. При отсутствии ключа провайдера — фолбэк на Gemini.
4. Нет ключа/ошибка → `simulateAiResponse()` (заглушки на клиенте).

## Навигация
- `switchTab(tabId, btn)` (`app.js`) — показывает `#tab-<id>`, гасит остальные, подсвечивает nav-кнопку.
- `openFeed(btn)` / `openMessages(btn)` (`feed.js`) — два входа в `tab-feed`: лента vs мессенджер.
- `changeFeedView(view, btn)` — переключает виды внутри фида; прячет `#feed-modes-bar` в режиме чатов.

## Сборка/раздача
Сервер раздаёт из `www/`. После правок `index.html`/`css`/`js` — `node build.js`, иначе изменения не видны.
