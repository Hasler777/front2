# Контрольная работа №2 — Фронтенд и бэкенд разработка

Полноценное full-stack приложение (бэкенд на Node.js + Express, фронтенд на React + Vite), реализующее задания практических занятий №7–11:

- ПЗ‑7 — REST API: регистрация, вход, CRUD товаров; хеширование паролей (`bcrypt`).
- ПЗ‑8 — JWT-аутентификация: выдача `accessToken`, защита маршрутов, `GET /api/auth/me`.
- ПЗ‑9 — Refresh-токены: `POST /api/auth/refresh`, ротация токенов.
- ПЗ‑10 — Фронтенд на React + Vite, страницы входа/регистрации, управление товарами, `axios` с request- и response-interceptors (автоматическая подстановка `Bearer` и обновление токена при `401`).
- ПЗ‑11 — RBAC: роли `user` / `seller` / `admin`, защищённые маршруты товаров и пользователей.

## Структура

```
kr2front/
├── backend/         # Express API
│   ├── server.js
│   └── package.json
└── frontend/        # React + Vite UI
    ├── src/
    │   ├── api/client.js          # axios + interceptors
    │   ├── auth/                  # AuthContext, ProtectedRoute, роли
    │   ├── pages/                 # Login, Register, Products*, Users*
    │   ├── Layout.jsx
    │   └── App.jsx                # роутинг
    └── package.json
```

## Запуск

Нужен Node.js ≥ 18.

### 1. Бэкенд

```bash
cd backend
npm install
npm start
```

API: <http://localhost:3000>
Swagger UI: <http://localhost:3000/api-docs>

При старте сервер автоматически создаёт трёх тестовых пользователей и три товара.

### 2. Фронтенд

В отдельном терминале:

```bash
cd frontend
npm install
npm run dev
```

UI: <http://localhost:5173>

## Тестовые аккаунты

| Email                | Пароль     | Роль                    |
| -------------------- | ---------- | ----------------------- |
| admin@example.com    | admin123   | Администратор           |
| seller@example.com   | seller123  | Продавец                |
| user@example.com     | user123    | Пользователь            |

## Маршруты API

| Маршрут               | Метод   | Доступ          | Описание                                  |
| --------------------- | ------- | --------------- | ----------------------------------------- |
| `/api/auth/register`  | POST    | Гость           | Регистрация                               |
| `/api/auth/login`     | POST    | Гость           | Вход (возвращает access + refresh токены) |
| `/api/auth/refresh`   | POST    | Гость           | Обновление пары токенов                   |
| `/api/auth/me`        | GET     | Пользователь    | Текущий пользователь                      |
| `/api/products`       | GET     | Пользователь+   | Список товаров                            |
| `/api/products`       | POST    | Продавец, Админ | Создать товар                             |
| `/api/products/:id`   | GET     | Пользователь+   | Товар по id                               |
| `/api/products/:id`   | PUT     | Продавец, Админ | Обновить товар                            |
| `/api/products/:id`   | DELETE  | Админ           | Удалить товар                             |
| `/api/users`          | GET     | Админ           | Список пользователей                      |
| `/api/users/:id`      | GET     | Админ           | Пользователь по id                        |
| `/api/users/:id`      | PUT     | Админ           | Обновить пользователя                     |
| `/api/users/:id`      | DELETE  | Админ           | Заблокировать пользователя                |

«Пользователь+» — любой аутентифицированный пользователь.

## Реализованные техники

### Backend

- `bcrypt` (`hash`, `compare`) для паролей, 10 раундов.
- `jsonwebtoken`: отдельные секреты и сроки жизни для access (`15m`) и refresh (`7d`).
- Два middleware: `authMiddleware` (валидация JWT) и `roleMiddleware([...])` (проверка ролей).
- Хранилище `refreshTokens` (`Set`) с ротацией при каждом обновлении — старый токен инвалидируется.
- Блокировка пользователя (`DELETE /api/users/:id`) — пользователь сохраняется в БД, но не может входить и его access-токены отклоняются.
- Swagger UI с описанием всех маршрутов.
- CORS для фронтенда.

### Frontend

- `axios.create` с `baseURL`, два interceptor’а:
  - **request:** подстановка `Authorization: Bearer <accessToken>` из `localStorage`;
  - **response:** при `401` — запрос на `/api/auth/refresh`, повтор оригинального запроса с новым токеном; параллельные запросы переиспользуют один refresh-обещание.
- `AuthContext` (React Context) держит текущего пользователя и методы `login` / `register` / `logout`.
- `ProtectedRoute` — приватные маршруты, опционально с фильтром по ролям.
- Кнопки и пункты меню в UI скрываются согласно роли (`can.createProduct`, `can.deleteProduct`, `can.manageUsers`).
- Страницы: Login, Register, Products list/detail/form, Users list/edit.

## Замечания по безопасности

- Хранилище токенов в `localStorage` — простое и удобное, но уязвимо к XSS. В реальном проекте refresh-токен лучше держать в HttpOnly-cookie. См. ПЗ‑10.
- Данные пользователей и товаров хранятся в памяти (массивы внутри `server.js`) — при перезапуске сервера сбрасываются. Для контрольной работы этого достаточно.
- Секреты JWT в коде дефолтные; для продакшена задаются через переменные окружения `ACCESS_SECRET` и `REFRESH_SECRET`.
