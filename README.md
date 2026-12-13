# Internet Shop API — REST API интернет-магазина с клиентским приложением

Учебный проект по модулю **ПМ 4 «Разработка браузерных приложений»** (ТОО «Колледж Хекслет»,
192 часа, 6 семестр): полноценный REST API интернет-магазина на Node.js/Express с базой
PostgreSQL через **Prisma ORM 7**, JWT-аутентификацией, модульными и интеграционными тестами,
CI (GitHub Actions) и развертыванием на Render и Ubuntu Server (systemd + Nginx).

## Стек

| Компонент         | Технология                                   |
| ----------------- | -------------------------------------------- |
| Сервер            | Node.js 22 (LTS), Express 5                  |
| База данных       | PostgreSQL 17                                |
| ORM               | **Prisma ORM 7** (ESM-клиент, драйвер-адаптер `@prisma/adapter-pg`) |
| Аутентификация    | JWT (`jsonwebtoken`), bcrypt (`bcryptjs`)    |
| Безопасность      | Helmet, CORS, express-rate-limit, multer (с валидацией изображений) |
| Тесты             | Jest 30 (unit, 39 тестов), Supertest (интеграционные, 65 тестов) |
| CI                | GitHub Actions (push → зависимости → prisma generate → миграции → тесты) |
| Клиент            | HTML/CSS/vanilla JS (ESM-модули), без сборки |
| Деплой            | Render (Web Service + PostgreSQL), Ubuntu + systemd + Nginx |

## Структура проекта

```
internet-shop-api/
├── prisma/
│   ├── schema.prisma          # схема БД (Prisma ORM 7, генератор prisma-client)
│   ├── migrations/            # SQL-миграции
│   └── seed.js                # наполнение базы демо-данными
├── src/
│   ├── server.js              # запуск HTTP-сервера (tsx: клиент Prisma 7 — TS)
│   ├── app.js                 # фабрика приложения (Express, middleware, статика)
│   ├── config/env.js          # переменные окружения
│   ├── lib/prisma.js          # PrismaClient + драйвер-адаптер @prisma/adapter-pg
│   ├── routes/                # маршруты (auth, products, categories, cart, orders, health)
│   ├── controllers/           # валидация входных данных + вызов сервисов
│   ├── services/              # ВСЯ бизнес-логика (транзакции, правила)
│   ├── middleware/            # auth (JWT), role, errors, rate limit, upload (multer)
│   └── utils/                 # ApiError, jwt, passwords, validators, filenames
├── public/                    # клиентское приложение (каталог, карточка, вход, корзина,
│                              #   заказы, админ-панель)
├── tests/
│   ├── unit/                  # Jest-тесты сервисов с моком Prisma (39)
│   └── integration/           # Supertest-тесты маршрутов на реальной БД (65)
├── docs/                      # api.http, чеклист обновления, схема развертывания, отчет
├── deploy/                    # systemd-юнит, конфиг Nginx, smoke-скрипт
├── .github/workflows/ci.yml   # CI: тесты на каждый push
├── prisma.config.ts           # конфиг Prisma CLI (v7): seed, datasource
└── render.yaml                # Blueprint для Render (сервис + PostgreSQL)
```

**Архитектурное правило:** бизнес-логика — только в `services`; контроллеры лишь валидируют
вход и формируют ответы; middleware решает сквозные задачи.

## Быстрый старт

```bash
git clone <ваш-репозиторий> && cd internet-shop-api
npm ci
copy .env.example .env        # Windows (cmd); в PowerShell: Copy-Item .env.example .env
                              # в Linux/macOS: cp .env.example .env
                              # затем заполните DATABASE_URL и JWT_SECRET
npm run setup                 # generate + migrate deploy + seed (6 категорий, 14 товаров, 2 пользователя)
npm run dev                   # http://localhost:3000
```

По шагам вместо `npm run setup`: `npm run generate` → `npx prisma migrate deploy` → `npm run seed`.

- `npm run generate` работает и без `.env` (база не нужна).
- `migrate deploy` и `seed` требуют созданный `.env` с заполненным `DATABASE_URL`.

Требования: Node.js ≥ 20.19, PostgreSQL ≥ 14. Prisma ORM 7 работает в ESM-режиме и
генерирует TypeScript-клиент, поэтому проект запускается через `tsx` (скрипты `dev`/`start`).

### Частые проблемы при запуске

| Симптом | Причина и решение |
| --- | --- |
| `Cannot find module 'src/generated/prisma/client.js'` при запуске сервера | Prisma Client не сгенерирован — выполните `npm run generate` (папка `src/generated` не хранится в git) |
| `PrismaConfigEnvError: Cannot resolve environment variable: DATABASE_URL` при `prisma generate` | В первой сборке архива конфиг требовал `.env` для всех команд; в текущей версии `prisma generate` работает без `.env`. Обновите архив, для `migrate`/`seed` создайте `.env` |
| `cp` не распознан как команда (Windows, cmd) | Используйте `copy .env.example .env` или PowerShell `Copy-Item .env.example .env` |
| Ошибка подключения к базе (ECONNREFUSED / password authentication failed) | Проверьте, что PostgreSQL запущен и `DATABASE_URL` в `.env` указывает на правильный порт/пользователя/базу |
| Ошибка `ENOTFOUND HOST` / «Ошибка HOST:5432» | В `DATABASE_URL` остался плейсхолдер `HOST` из старого шаблона — укажите адрес сервера: `127.0.0.1` (пример: `postgresql://postgres:ПАРОЛЬ@127.0.0.1:5432/shop_dev`). Если в Windows в «Переменных среды» есть своя `DATABASE_URL` — удалите её: `.env` теперь перекрывает системные значения |
| `EADDRINUSE :::3000` | Порт занят другим процессом — измените `PORT` в `.env` |
| При `seed`: «Переменная окружения DATABASE_URL не задана» | Создайте `.env` из `.env.example` и заполните его, затем повторите `npm run seed` |

Тестовые учетные записи (после seed):

| Роль       | Email          | Пароль     |
| ---------- | -------------- | ---------- |
| Админ      | admin@shop.kz  | admin123   |
| Покупатель | demo@shop.kz   | demo1234   |

## Переменные окружения

| Переменная                | Назначение                                          |
| ------------------------- | --------------------------------------------------- |
| `DATABASE_URL`            | строка подключения PostgreSQL (секрет)              |
| `JWT_SECRET`              | секрет подписи JWT (секрет)                         |
| `JWT_EXPIRES_IN`          | время жизни токена (по умолчанию `7d`)              |
| `PORT`                    | порт сервера (по умолчанию 3000)                    |
| `NODE_ENV`                | development / production / test                     |
| `CORS_ORIGIN`             | разрешённые источники через запятую (`*` — все)     |
| `UPLOAD_DIR`              | папка изображений (по умолчанию `uploads/`)         |
| `MAX_IMAGE_SIZE_MB`       | лимит размера изображения (по умолчанию 5)          |
| `RATE_LIMIT_WINDOW_MINUTES`, `RATE_LIMIT_MAX`, `AUTH_RATE_LIMIT_MAX` | параметры rate limit |

Файл `.env` в репозиторий не попадает (см. `.gitignore`); шаблон — `.env.example`.

## Маршруты API

| Метод  | Маршрут                       | Доступ      | Описание                                  |
| ------ | ----------------------------- | ----------- | ----------------------------------------- |
| GET    | `/api/health`                 | публичный   | состояние API и БД (200 / 503)            |
| POST   | `/api/auth/register`          | публичный   | регистрация (rate limit) → 201            |
| POST   | `/api/auth/login`             | публичный   | вход → `{ token, user }`                  |
| GET    | `/api/auth/me`                | авторизован | профиль текущего пользователя             |
| GET    | `/api/categories`             | публичный   | список категорий с количеством товаров    |
| POST   | `/api/categories`             | админ       | создать категорию                         |
| PUT    | `/api/categories/:id`         | админ       | переименовать категорию                   |
| DELETE | `/api/categories/:id`         | админ       | удалить категорию (400, если есть товары) |
| GET    | `/api/products`               | публичный   | каталог: `search`, `categoryId`, `minPrice`, `maxPrice`, `sort`, `page`, `limit`; `includeInactive=true` — только админ |
| GET    | `/api/products/:id`           | публичный   | карточка товара (404, если нет)           |
| POST   | `/api/products`               | админ       | создать товар → 201                       |
| PUT    | `/api/products/:id`           | админ       | изменить товар                            |
| DELETE | `/api/products/:id`           | админ       | удалить товар                             |
| POST   | `/api/products/:id/image`     | админ       | загрузить изображение (multipart, JPEG/PNG/WebP ≤ 5 МБ, безопасное имя) |
| DELETE | `/api/products/:id/image`     | админ       | удалить изображение                       |
| GET    | `/api/cart`                   | авторизован | корзина пользователя + итоговая сумма     |
| POST   | `/api/cart/items`             | авторизован | добавить товар `{ productId, quantity }` → 201 |
| PUT    | `/api/cart/items/:productId`  | авторизован | изменить количество                       |
| DELETE | `/api/cart/items/:productId`  | авторизован | убрать позицию                            |
| DELETE | `/api/cart`                   | авторизован | очистить корзину                          |
| POST   | `/api/orders`                 | авторизован | оформить заказ `{ address, phone }` → 201 (транзакция: списание склада + очистка корзины) |
| GET    | `/api/orders/mine`            | авторизован | мои заказы                                |
| GET    | `/api/orders/all`             | админ       | все заказы магазина                       |
| GET    | `/api/orders/:id`             | владелец/админ | заказ по id (403 для чужих)           |
| PATCH  | `/api/orders/:id/status`      | админ       | сменить статус (`NEW`, `PAID`, `SHIPPED`, `DELIVERED`, `CANCELLED`) |

Примеры запросов — коллекция `docs/api.http` (REST Client для VS Code).
Ошибки всех маршрутов: `{ "message": "..." }` с корректным HTTP-кодом (400/401/403/404/409/500).

## Схема базы данных

```mermaid
erDiagram
    User ||--o{ CartItem : "корзина"
    User ||--o{ Order : "заказы"
    Category ||--o{ Product : "содержит"
    Product ||--o{ CartItem : "позиции корзины"
    Order ||--|{ OrderItem : "состав"
    Product ||--o{ OrderItem : "позиции заказа"

    User {
        int id PK
        string email UK "уникальный"
        string passwordHash "bcrypt"
        string name
        enum role "CUSTOMER | ADMIN"
        datetime createdAt
    }
    Category {
        int id PK
        string name UK
    }
    Product {
        int id PK
        string name
        string description
        decimal price "10,2"
        int stock
        string imageUrl "nullable"
        boolean isActive
        int categoryId FK
        datetime createdAt
    }
    CartItem {
        int id PK
        int userId FK
        int productId FK
        int quantity "unique(userId, productId)"
    }
    Order {
        int id PK
        int userId FK
        enum status "NEW | PAID | SHIPPED | DELIVERED | CANCELLED"
        decimal total "10,2"
        string address
        string phone
        datetime createdAt
    }
    OrderItem {
        int id PK
        int orderId FK
        int productId FK
        int quantity
        decimal unitPrice "цена на момент покупки"
    }
```

Защита от SQL-инъекций обеспечивается параметризованными запросами Prisma; при создании заказа
цена фиксируется в `OrderItem.unitPrice`, поэтому изменение товара не переписывает историю.

## Клиентское приложение

Страницы (Vanilla JS, ESM-модули, без сборки):

- `index.html` — каталог с фильтрами: поиск, категория, диапазон цен, сортировка, пагинация;
- `product.html?id=` — карточка товара, добавление в корзину;
- `register.html`, `login.html` — регистрация и вход;
- `cart.html` — корзина и оформление заказа (адрес, телефон);
- `orders.html` — «мои заказы» со статусами;
- `admin.html` — управление товарами: CRUD, загрузка изображений, категории.

Поведение сеанса: JWT хранится в `localStorage`; «Выйти» удаляет токен; при любом ответе 401
клиент очищает сеанс и перенаправляет на страницу входа (реализовано в `public/js/api.js`).



## Тесты

```bash
npm test                 # все тесты
npm run test:unit        # 39 модульных: сервисы с моком Prisma (jest-mock-extended)
npm run test:integration # 65 интеграционных: Supertest на реальной PostgreSQL
```

Интеграционные тесты проверяют коды состояния **200, 201, 400, 401, 403, 404** (и 409),
корзину/заказы в транзакциях, права доступа по ролям и валидацию загрузки изображений.

### Подготовка тестовой базы данных

Для запуска интеграционных тестов **требуется реальная база PostgreSQL**. 
Перед первым запуском выполните следующие шаги:

1. Создайте отдельную тестовую базу данных (например, через `psql` или pgAdmin):
   ```sql
   CREATE DATABASE internet_shop_test;
   ```
2. Пропишите её в вашем `.env` файле в переменной `DATABASE_URL`:
   ```env
   DATABASE_URL="postgresql://postgres:ВАШ_ПАРОЛЬ@127.0.0.1:5432/internet_shop_test?schema=public"
   ```
3. Примените схему БД к этой тестовой базе (создаст таблицы). Выберите один из вариантов:
   ```bash
   npx prisma migrate deploy
   # ИЛИ, если миграции рассинхронизированы / для быстрой синхронизации:
   npx prisma db push
   ```
4. Запустите тесты:
   ```bash
   npm test
   ```

> **Важно:** Файл `tests/setup-env.cjs` автоматически подгружает ваш `.env` перед запуском Jest, поэтому тесты будут использовать ту базу, которая указана в `DATABASE_URL`. Убедитесь, что это **не продакшн-база**, так как тесты полностью очищают таблицы перед каждым сценарием.


## CI (GitHub Actions)

`.github/workflows/ci.yml` на каждый push: Node 22 → PostgreSQL 17 (service container) →
`npm ci` → `npx prisma generate` → `npx prisma migrate deploy` → `npm test`.

## Развертывание на Render

1. Запушьте репозиторий на GitHub. В Render: **New → Blueprint** — render.yaml создаст
   веб-сервис и PostgreSQL автоматически.
2. Build: `npm ci && npx prisma generate && npx prisma migrate deploy`; Start: `npm start`.
3. `JWT_SECRET` генерируется Render автоматически; health check — `/api/health`.
4. Первый запуск: во вкладке Shell выполните `npm run seed` (один раз).

## Развертывание на Ubuntu Server (systemd + Nginx)

```bash
# пользователи и директория
sudo useradd -r -s /usr/sbin/nologin shop
sudo mkdir -p /opt/shop-api && sudo chown shop:shop /opt/shop-api
git clone <ваш-репозиторий> /opt/shop-api && cd /opt/shop-api
sudo -u shop npm ci && sudo -u shop npx prisma generate
sudo -u shop npx prisma migrate deploy

# конфигурация (секреты только в .env)
sudo -u shop cp .env.example .env && sudo -u shop nano .env
sudo chmod 600 .env && sudo chown shop:shop .env

# systemd и Nginx
sudo cp deploy/shop-api.service /etc/systemd/system/
sudo cp deploy/nginx-shop-api.conf /etc/nginx/sites-available/shop-api
sudo ln -s /etc/nginx/sites-available/shop-api /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl daemon-reload
sudo systemctl enable --now shop-api && sudo systemctl status shop-api
```

Схема развертывания — `docs/deployment-scheme.png`. Порядок обновления и полный
контрольный список проверки — `docs/deploy-checklist.md`, smoke-тесты — `deploy/smoke.sh`:

```bash
./deploy/smoke.sh http://localhost:3000      # после рестарта сервиса
./deploy/smoke.sh https://<ваш-домен>        # через внешний контур Nginx
```

## Состав сдаваемых результатов

- [x] Исходный код, миграции, seed, тесты, `.env.example`, README
- [x] Таблица маршрутов API (выше) и коллекция `docs/api.http`
- [x] ER-диаграмма базы данных (выше, mermaid)
- [x] Схема развертывания на Linux-сервере — `docs/deployment-scheme.png`
- [x] Контрольный список обновления и проверки — `docs/deploy-checklist.md`
- [x] Отчет по практике — `docs/Отчет по учебной практике ПМ4.docx`
- [ ] Ссылки на Render и VPS — вносятся студентом после собственного развертывания
