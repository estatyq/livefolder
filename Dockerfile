FROM node:20-alpine

WORKDIR /app

# Копируем зависимости и устанавливаем их
COPY package*.json ./
RUN npm ci

# Копируем исходный код проекта
COPY . .

# Запускаем сборку статических файлов (build.js копирует index.html, css и js в www/)
RUN node build.js

# Внутри контейнера приложение будет слушать порт 3000
EXPOSE 3000

# Запуск сервера
CMD ["node", "server.js"]
