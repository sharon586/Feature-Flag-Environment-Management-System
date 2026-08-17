# Feature Flag Management System

A full-stack centralized platform for managing application feature flags across environments — no redeployment required.

---

# Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.12, FastAPI, SQLAlchemy ORM, Alembic |
| Auth | JWT (access + refresh tokens), bcrypt |
| Frontend | React 18, TypeScript, Vite, Material UI 5 |
| Charts | Chart.js / react-chartjs-2 |
| State | Zustand |
| Database | MySQL 8.0 |
| Cache | Redis 7 |
| Infra | Docker, Docker Compose |
| Docs | Swagger UI (`/docs`), Postman Collection |

---

# Features

- **Authentication** — JWT login with refresh tokens, role-based access (super_admin, admin, developer, viewer)
- **Feature Flags** — create, enable/disable, delete, search/filter by environment and status
- **Toggle** — instant enable/disable with audit trail
- **Rollout** — percentage-based gradual rollout (0–100%) with deterministic hash bucketing
- **Environments** — Development, Testing, Staging, Production (fully customizable)
- **User Assignments** — override flags per user
- **Audit Logs** — every change is logged with who/what/when/IP
- **Analytics** — dashboard stats, activity charts, rollout visualization
- **Scheduled Flags** — set enable/disable timestamps
- **Evaluate API** — SDK-style endpoint to evaluate flags at runtime

---

# Quick Start (Docker)

```bash
# Clone / unzip the project
cd feature-flag-system

# Start all services (backend + db + redis + frontend)
docker compose up --build -d

# Watch logs
docker compose logs -f backend
```

Services will be available at:

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| Swagger UI | http://localhost:8000/docs |
| MySQL | localhost:3307 |
| Redis | localhost:6380 |

**Default credentials:** `admin` / `Admin@123`

---

# Development Mode (hot reload)

```bash
# Start backend + DB + Redis only
docker compose up db redis backend -d

# Run frontend locally
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

---

# Project Structure

```
feature-flag-system/
├── backend/
│   ├── app/
│   │   ├── api/v1/
│   │   │   ├── endpoints/
│   │   │   │   ├── auth.py          # Login, register, token refresh
│   │   │   │   ├── flags.py         # CRUD, toggle, evaluate, assignments
│   │   │   │   ├── environments.py  # Environment management
│   │   │   │   ├── users.py         # User & role management
│   │   │   │   └── analytics.py     # Dashboard, audit logs, usage
│   │   │   ├── deps.py              # Auth dependencies
│   │   │   └── router.py
│   │   ├── core/
│   │   │   ├── config.py            # Settings / env vars
│   │   │   └── security.py          # JWT, bcrypt
│   │   ├── db/
│   │   │   ├── session.py           # SQLAlchemy engine + Base
│   │   │   └── redis.py             # Redis cache helpers
│   │   ├── models/
│   │   │   ├── user.py              # User, Role
│   │   │   └── feature.py           # FeatureFlag, Environment, AuditLog, ...
│   │   ├── schemas/
│   │   │   ├── user.py              # Pydantic request/response models
│   │   │   └── feature.py
│   │   └── main.py                  # FastAPI app, CORS, startup seed
│   ├── alembic/                     # DB migrations
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/Layout.tsx    # Sidebar + topbar
│   │   │   └── flags/CreateFlagDialog.tsx
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── FlagsPage.tsx
│   │   │   ├── FlagDetailPage.tsx
│   │   │   ├── EnvironmentsPage.tsx
│   │   │   ├── UsersPage.tsx
│   │   │   ├── AuditLogsPage.tsx
│   │   │   └── AnalyticsPage.tsx
│   │   ├── services/api.ts          # Axios instance + all API calls
│   │   ├── store/authStore.ts       # Zustand auth state
│   │   ├── types/index.ts           # TypeScript types
│   │   └── App.tsx                  # Router + MUI theme
│   ├── Dockerfile
│   └── nginx.conf
├── docker/mysql/init.sql
├── docker-compose.yml
├── FlagSystem.postman_collection.json
└── README.md
```

---

# API Reference

Full interactive docs: **http://localhost:8000/docs**

# Core Endpoints

| Method | Path | Description |
|---|---|---|
| POST | `/api/v1/auth/login` | Login with username/password |
| POST | `/api/v1/auth/refresh` | Refresh access token |
| GET | `/api/v1/auth/me` | Get current user |
| GET | `/api/v1/flags/` | List feature flags (filterable) |
| POST | `/api/v1/flags/` | Create feature flag |
| PUT | `/api/v1/flags/{id}` | Update feature flag |
| PATCH | `/api/v1/flags/{id}/toggle` | Toggle enabled/disabled |
| DELETE | `/api/v1/flags/{id}` | Delete flag |
| POST | `/api/v1/flags/evaluate` | Evaluate flag for a user |
| GET | `/api/v1/environments/` | List environments |
| POST | `/api/v1/environments/` | Create environment |
| GET | `/api/v1/analytics/dashboard` | Dashboard stats |
| GET | `/api/v1/analytics/audit-logs` | Audit log history |
| GET | `/api/v1/analytics/usage` | Activity over time |
| GET | `/api/v1/users/` | List users (admin) |
| GET | `/api/v1/users/roles/list` | List roles |

### Flag Evaluation (SDK-style)

```bash
curl -X POST http://localhost:8000/api/v1/flags/evaluate \
  -H "Content-Type: application/json" \
  -d '{"key": "my_feature", "environment_slug": "production", "user_id": 42}'
```

Response:
```json
{"key": "my_feature", "is_enabled": true, "reason": "Percentage rollout (50.0%)"}
```

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | `mysql+pymysql://...` | MySQL connection string |
| `REDIS_URL` | `redis://redis:6379/0` | Redis connection string |
| `SECRET_KEY` | (set this!) | JWT signing secret |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | Access token TTL |
| `BACKEND_CORS_ORIGINS` | `["http://localhost:5173"]` | Allowed origins |

### Frontend (`frontend/.env`)

| Variable | Default |
|---|---|
| `VITE_API_URL` | `http://localhost:8000/api/v1` |

---

## Database Schema

| Table | Purpose |
|---|---|
| `roles` | Role definitions (super_admin, admin, developer, viewer) |
| `users` | User accounts with role FK |
| `environments` | Deployment environments |
| `feature_flags` | Feature flag definitions |
| `feature_rollouts` | Rollout strategy config per flag |
| `user_assignments` | Per-user flag overrides |
| `audit_logs` | Immutable change history |
| `feature_usage` | Evaluation statistics |

---

## Seeded Data

On first startup, the system auto-seeds:

**Roles:** super_admin, admin, developer, viewer

**Admin user:** `admin` / `Admin@123`

**Environments:** Development (`#22c55e`), Testing (`#f59e0b`), Staging (`#8b5cf6`), Production (`#ef4444`)

---

## Postman

Import `FlagSystem.postman_collection.json` into Postman. The Login request automatically sets `{{access_token}}` for all subsequent requests.

---

## Running Alembic Migrations

```bash
# Inside backend container
docker compose exec backend alembic revision --autogenerate -m "description"
docker compose exec backend alembic upgrade head
```

---

## Role Permissions

| Role | Flags | Environments | Users | Analytics |
|---|---|---|---|---|
| super_admin | CRUD | CRUD | CRUD | Read |
| admin | CRUD | CRUD | Read | Read |
| developer | CRUD | Read | — | Read |
| viewer | Read | Read | — | Read |
