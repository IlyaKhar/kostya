# Личный кабинет «Здоровое тело»

Кабинет пациента частной клиники и админ-панель: запись к врачу, история, анализы, уведомления, роли `patient`, `doctor`, `admin`.

Стек: **Express + TypeScript** (явные middleware auth/role/validation, без лишнего слоя NestJS), **PostgreSQL 16 + Prisma**, **React + Vite + Tailwind CSS** (mobile-first сетка и единые отступы без десятков CSS-модулей), JWT access + refresh, bcrypt.

## Запуск

Нужны Docker Desktop и Docker Compose v2.

```bash
docker compose up --build
```

- Кабинет: http://localhost:8080
- API: http://localhost:4000/api/health
- Adminer: http://localhost:8081 (сервер `db`, пользователь `clinic`, пароль `clinic`, база `clinic`)

При первом старте backend выполняет `prisma migrate deploy` и заполняет тестовые данные, если администратора ещё нет.

Остановить и удалить данные:

```bash
docker compose down -v
```

### Локально без контейнеров приложения

1. Поднимите только Postgres (`docker compose up db`) или свой PostgreSQL 16.
2. Скопируйте `.env.example` в `backend/.env`. Для Vite укажите `CORS_ORIGIN=http://localhost:5173`.
3. `cd backend && npm install && npx prisma migrate deploy && npm run dev`
4. `cd frontend && npm install && npm run dev` — http://localhost:5173 (прокси `/api` на порт 4000).

## Переменные

| Переменная | Назначение |
| --- | --- |
| `DATABASE_URL` | Строка PostgreSQL. В Compose для backend всегда `db:5432` |
| `JWT_SECRET` | Подпись access-токена (15 минут) |
| `JWT_REFRESH_SECRET` | Подпись refresh-токена (7 дней) |
| `CORS_ORIGIN` | Точный origin фронтенда, по умолчанию `http://localhost:8080` |
| `BCRYPT_ROUNDS` | Стоимость bcrypt, не ниже 12 |
| `SEED_ON_START` | `true` создаёт демо-данные, если их ещё нет |
| `COOKIE_SECURE` | `true` только за HTTPS |

Секреты в `docker-compose.yml` — демонстрационные. Перед любым внешним доступом замените их.

## Тестовые учётки

| Роль | Email | Пароль |
| --- | --- | --- |
| Администратор | admin@zdorovoe-telo.ru | Admin123! |
| Пациент | patient@example.com | Patient123! |
| Пациент | patient2@example.com | Patient123! |
| Терапевт | doctor.petrova@zdorovoe-telo.ru | Doctor123! |
| Кардиолог | doctor.ivanov@zdorovoe-telo.ru | Doctor123! |
| Эндокринолог | doctor.kuznetsova@zdorovoe-telo.ru | Doctor123! |

В сиде есть прошедшие, будущие и отменённая записи, готовые и неготовые анализы, прочитанные и непрочитанные уведомления.

## Страницы

Пациент: `/login`, `/register`, `/dashboard`, `/appointments`, `/medical-history`, `/test-results`, `/notifications`, `/profile`.

Врач: `/doctor` — свои приёмы, статус, медкарта и анализ.

Админ: `/admin`, `/admin/users`, `/admin/doctors`, `/admin/appointments`, `/admin/records`, `/admin/results`, `/admin/notifications`.

Ошибки: маршрут `*` (404), `/500`, Error Boundary. API отвечает JSON `{ error, details }`, не-API HTML.

## API (кратко)

Все ответы об ошибках: `{ error, details }`. Ошибки полей: `400` и `{ errors: { field: message } }`.

- `POST /api/auth/register|login|refresh|logout`, `GET /api/auth/me`
- `GET /api/health`
- Пациент: `GET /api/dashboard`, `GET|PATCH /api/profile`, `POST /api/profile/password`
- `GET /api/doctors`, `GET /api/doctors/:id/slots?date=`
- `GET|POST /api/appointments`, `POST /api/appointments/:id/cancel`
- `GET /api/records`, `GET /api/results`
- `GET /api/notifications`, `GET /api/notifications/unread-count`, `POST /api/notifications/:id/read`, `POST /api/notifications/read-all`
- Врач: `GET /api/doctor/appointments`, `PATCH /api/doctor/appointments/:id/status`, `POST /api/doctor/records|results`
- Админ, префикс `/api/admin`: `stats`, `lookups`, CRUD `users`, `doctors`, `appointments`, `records`, `results`, `notifications`, `POST /notifications/broadcast`

Чужие медданные пациент получить не может: выборки фильтруются по `req.user.id`. Роль проверяется на сервере.

## База

7 таблиц в 3НФ: `users`, `doctors`, `appointments`, `medical_records`, `test_results`, `notifications`, `refresh_tokens`. Имена и контакты живут только в `users`. Профессия врача — в `doctors`. Пароль — bcrypt-хеш, refresh — SHA-256 в `refresh_tokens`. Внешние ключи и индексы по FK, статусам и датам.

## Безопасность (OWASP Top 10, 2021)

| Риск | Что сделано |
| --- | --- |
| A01 Broken Access Control | `authRequired` и `roleRequired` на каждом защищённом маршруте. Пациент видит только свои записи, карты, анализы и уведомления. Смена статуса приёма врачом — только свои приёмы и допустимые переходы |
| A02 Cryptographic Failures | bcrypt ≥ 12, refresh хранится как SHA-256 и ротируется, access живёт в памяти, refresh — в `HttpOnly` + `SameSite=Strict`. Демо-секреты нужно сменить |
| A03 Injection | Только Prisma, без конкатенации SQL. Единственный сырой запрос — константа `SELECT 1` в health-check |
| A04 Insecure Design | Саморегистрация создаёт только пациента. Слот бронируется в транзакции. Нельзя удалить последнего администратора |
| A05 Security Misconfiguration | Helmet, CORS на один origin, `trust proxy`, без `X-Powered-By`, CSP на API и в nginx, ошибки без стека клиенту |
| A06 Vulnerable Components | Версии зафиксированы lock-файлом. `npm audit` показывает транзитивные замечания Prisma/tar; перед продом стоит обновить патчи и не применять `--force` вслепую |
| A07 Identification Failures | Политика пароля, одинаковый ответ при неверном входе, rate limit на `/api/auth` (неуспешные попытки), отзыв refresh при смене пароля и повторном использовании токена |
| A08 Integrity Failures | Образы `postgres:16-alpine` и `node:20-alpine`, multi-stage сборка, миграции только из репозитория |
| A09 Logging Failures | В лог пишутся метод, путь, статус и время, без тел запросов и паролей. Health-check проверяет БД |
| A10 SSRF | Сервер не ходит по ссылке вложения. Сохраняются только `http/https`, на клиенте ссылка с `rel="noreferrer noopener"` |

Дополнительно: санитизация HTML в текстовых полях, лимит JSON 100 КБ, Zod на клиенте и сервере, React по умолчанию экранирует текст (нет `dangerouslySetInnerHTML`).
