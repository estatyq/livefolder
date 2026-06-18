# 💻 Золотой стандарт архитектуры (Tech Boilerplate Reference)

Используй эти архитектурные паттерны и структуры при проектировании технической части проектов и генерации кода в песочнице.

---

### 1. Стек разработки MVP
* **Мобильное приложение (iOS / Android)**: React Native на базе Expo (TypeScript, Expo Router, SQLite/WatermelonDB для оффлайн-режима).
* **Бэкенд-сервер**: Python (FastAPI, SQLAlchemy, Uvicorn, Poetry для управления зависимостями).
* **База данных**: PostgreSQL (напрямую, без Supabase-оболочек). Схемы таблиц должны содержать UUID первичные ключи, автозаполнение дат создания/обновления и каскадные удаления внешних ключей.

### 2. Паттерн подключения к PostgreSQL на FastAPI
```python
# Базовое подключение к БД
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker, declarative_base

DATABASE_URL = "postgresql+asyncpg://user:pass@localhost/dbname"

engine = create_async_engine(DATABASE_URL, echo=True)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
Base = declarative_base()

async def get_db():
    async with async_session() as session:
        yield session
```

### 3. Правило генерации кода в Песочнице (Iframe Sandbox)
При компиляции прототипа в `index.html` код должен быть написан в одном полностью автономном HTML-файле с:
* CSS стилями, основанными на переменных из `design_system.md`.
* Чистым интерактивным JS (без внешних зависимостей, с обработкой событий ввода и кликов).
* Встроенными моковыми (тестовыми) данными, чтобы виджет работал сразу после открытия без обращения к бэкенду.
