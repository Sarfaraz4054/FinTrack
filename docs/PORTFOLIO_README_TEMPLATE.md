# FinTrack - Personal Finance Tracker

> Take control of your money.

Live demo: https://YOUR-APP.vercel.app  |  API docs: https://YOUR-API.onrender.com/docs

![Dashboard](docs/screenshots/dashboard.png)

## Features
- Register, log in and log out with secure HTTP-only cookie sessions
- Income and expense tracking with custom categories
- Search, filter, sort and paginate transactions (all server-side)
- Monthly and category budgets with safe / warning / exceeded alerts
- Savings goals with contributions and progress tracking
- Dashboard with 5 interactive charts and real-time statistics
- Monthly, yearly and custom-range reports with CSV export
- Responsive design with light and dark themes

## Tech stack
| Layer | Technology |
|-------|------------|
| Frontend | React, Vite, React Router, Axios, Recharts, Lucide, CSS variables |
| Backend | Python, FastAPI, SQLAlchemy 2, Pydantic, Alembic |
| Database | SQLite (development), PostgreSQL (production) |
| Security | Argon2, JWT in HTTP-only cookies, CSRF double-submit token, CORS, validation |
| Testing | pytest, FastAPI TestClient |
| Hosting | Vercel (frontend), Render (backend), Neon (database) |

## Architecture
```mermaid
flowchart LR
  Browser["React app (Vite)"] -->|"Axios + cookies"| API["FastAPI routers"]
  API --> Services["Services (business logic)"]
  Services --> ORM["SQLAlchemy ORM"]
  ORM --> DB[("PostgreSQL / SQLite")]
```

## Database design
```mermaid
erDiagram
  USERS ||--o{ CATEGORIES : owns
  USERS ||--o{ TRANSACTIONS : owns
  USERS ||--o{ BUDGETS : owns
  USERS ||--o{ SAVINGS_GOALS : owns
  CATEGORIES ||--o{ TRANSACTIONS : classifies
  CATEGORIES ||--o{ BUDGETS : limits
  SAVINGS_GOALS ||--o{ SAVINGS_CONTRIBUTIONS : receives
```

## Security highlights
- Passwords hashed with Argon2, never returned by the API
- JWT stored in an HTTP-only, Secure cookie (not readable by JavaScript)
- CSRF protection with a double-submit token on every unsafe request
- Every query is scoped to the logged-in user (tested)
- Money stored as exact decimals, CSV export protected against formula injection

## Run locally
```bash
# backend
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # then set SECRET_KEY
alembic upgrade head
uvicorn app.main:app --reload

# frontend (new terminal)
cd frontend && npm install && cp .env.example .env && npm run dev
```

## Tests
`cd backend && pytest -v`

## What I learned / future improvements
- Recurring transactions, multi-currency, rate limiting, email verification,
  password reset, refresh tokens, and frontend tests with Vitest.
