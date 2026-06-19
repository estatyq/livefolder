# LiveFolder — гид для агента

LiveFolder («второй мозг») — оффлайн-first PWA на **чистом vanilla JS** (без сборщика, без фреймворков),
обёрнутая в **Capacitor** для Android/iOS. Бэкенд — один файл `server.js` (Node, без зависимостей):
раздаёт статику и проксирует запросы к ИИ через `/api/ai`.

> Это навайбкоженный проект. Прежде чем менять — читай `docs/ARCHITECTURE.md`, известные баги в
> `docs/KNOWN_ISSUES.md`, систему моделей/подписок в `docs/MONETIZATION.md`.
> Скил быстрой ориентации: `.claude/skills/orient/SKILL.md`.

## Как запускать
```bash
node build.js          # копирует index.html + css/ + js/ в www/ (для Capacitor)
node server.js         # http://localhost:3000  (+ /api/ai прокси)
# ключи: скопировать .env.example -> .env, заполнить GEMINI_API_KEY и т.д.
```
Сборка под мобилки: `npm run sync` (build + cap sync), `npm run android` / `npm run ios`.
Тестов нет. Проверка перед коммитом: `node --check` по каждому JS-файлу + ручной дымовой тест в браузере.

## Архитектура в двух словах
- **Без модулей.** Все `.js` грузятся `<script>`-тегами в `index.html` и делят **один глобальный scope**.
  Функции и переменные верхнего уровня — глобальные. `app.js` грузится последним.
- **`onclick="..."` в строках.** UI рендерится шаблонными строками с inline-обработчиками. Любую
  пользовательскую строку, попадающую в `onclick`, экранируй через `escAttr()` (см. `feed.js`), иначе
  кавычки/переносы ломают разметку.
- **Хранилище:** `db.js` — IndexedDB + `localStorage['my_life_library']` + File System Access API +
  Capacitor Filesystem. Есть опциональное шифрование (`CryptoEngine`, RC4).
- **ИИ:** клиент (`api.js`) → `server.js /api/ai` → провайдер (Google/OpenAI/xAI/Anthropic).
  Биллинг по токенам и тарифам в `server.js` (`MODELS_CONFIG`, `user_budgets.json`).

## Вкладки (id секций `tab-*`) и владельцы кода
| Вкладка | id | Файл |
|---|---|---|
| 📖 Архив мыслей (запись/заметки) | `tab-archive` | `app.js` |
| 🔮 Оракул дня / Сад идей | `tab-oracle` | `garden.js` |
| ⚛️ Коллайдер идей | `tab-collider` | `collider.js` |
| 🛠️ Магический Кодер (sandbox) | `tab-sandbox` | `js/sandbox/*.js` |
| 🌐 Мастерская Мира (лента/карта/коллаб) | `tab-feed` | `feed.js` |
| 💬 Сообщения (мессенджер) | `tab-feed` (вид `chats`) | `feed.js` |
| ⚙️ Настройки | `tab-settings` | `app.js` |
| Дайджесты/новости | — | `digests.js` |

> «Сообщения» — отдельный пункт меню (`openMessages()`), но физически это вид `chats` внутри `tab-feed`.

## Конвенции / подводные камни
- **Дубликат `escapeHTML`** есть в `app.js` и `feed.js` — обе глобальные, версия из `app.js` (грузится
  последней) побеждает. Обе теперь null-safe; держи их синхронными.
- Модель-ключи должны совпадать в трёх местах: `server.js` (`MODELS_CONFIG` + роутинг + allowed),
  `api.js` (`planAllowedModels` + имена в `simulateAiResponse`), `index.html` (`<option>`).
  Топ-модель Anthropic = **Opus 4.8**, ключ `opus-4.8`, physicalId `claude-opus-4-8`.
- Локализация: 20 языков в `localization.js`, ключи `data-i18n`. Отсутствующий ключ → остаётся
  хардкод-текст из HTML (не ломается). Новые подписи можно не переводить во все языки.
- Меняешь `index.html`/`css`/`js` → перед проверкой через сервер делай `node build.js` (сервер
  раздаёт из `www/`, не из корня).

## Когда что-то находишь
Нашёл новый баг, неочевидную зависимость или принял архитектурное решение — **допиши** в
`docs/KNOWN_ISSUES.md` или соответствующий doc, чтобы следующая сессия это знала.
