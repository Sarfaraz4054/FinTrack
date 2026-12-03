# FinTrack - Setup and Run Instructions

Take control of your money. A full-stack personal finance tracker:
React + Vite frontend, FastAPI + SQLAlchemy backend, SQLite (dev) / PostgreSQL (production).

The step-by-step teaching guide with explanations is in `docs/FinTrack_Build_Guide.pdf`.
This zip contains the finished code of every phase, so you can run it right away or compare your own work with it.

---------------------------------------------------------------------

## 1. Install these first

| Tool | Where | Check |
|------|-------|-------|
| Python 3.11+ (tick "Add to PATH" on Windows) | python.org/downloads | `python --version` |
| Node.js LTS 20+ | nodejs.org | `node --version` |
| Git (optional but recommended) | git-scm.com | `git --version` |
| VS Code (recommended) | code.visualstudio.com | |
| Postman (optional) | postman.com | |

## 2. One-command setup

Open a terminal in this folder (the one that contains `backend/` and `frontend/`):

    # Windows
    py bootstrap.py

    # Mac / Linux
    python3 bootstrap.py

It creates the Python virtual environment, installs everything, creates `backend/.env`
with a random SECRET_KEY, creates the database tables, and runs `npm install`.

Windows PowerShell blocks scripts? Run once:
`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

### Manual setup (if you prefer to do it yourself)

    cd backend
    python -m venv .venv
    .venv\Scripts\activate            (Mac/Linux: source .venv/bin/activate)
    pip install -r requirements.txt
    copy .env.example .env            (Mac/Linux: cp .env.example .env)
    python -c "import secrets; print(secrets.token_urlsafe(48))"    <- paste result as SECRET_KEY in .env
    alembic revision --autogenerate -m "create initial tables"
    alembic upgrade head

    cd ../frontend
    npm install
    copy .env.example .env            (Mac/Linux: cp .env.example .env)

## 3. Run the app (two terminals)

Terminal 1 - backend:

    cd backend
    .venv\Scripts\activate            (Mac/Linux: source .venv/bin/activate)
    uvicorn app.main:app --reload

  API: http://localhost:8000      Docs: http://localhost:8000/docs

Terminal 2 - frontend:

    cd frontend
    npm run dev

  App: http://localhost:5173  (use `localhost` everywhere, do not mix with 127.0.0.1)

Open http://localhost:5173, click "Get started", register, and start adding transactions.

## 4. Run the tests

    cd backend
    (activate the virtual environment)
    pytest -v

Frontend checks:

    cd frontend
    npm run lint
    npm run build

## 5. What is where

    backend/app/main.py            app, CORS, error format, router registration
    backend/app/core/              settings, password hashing, JWT, helpers
    backend/app/models/            database tables (SQLAlchemy)
    backend/app/schemas/           request/response validation (Pydantic)
    backend/app/services/          business logic and SQL aggregations
    backend/app/routers/           API endpoints
    backend/app/dependencies/      current user, CSRF check, query filters
    backend/app/tests/             pytest suite
    backend/alembic/               database migrations
    frontend/src/pages/            the 10 pages
    frontend/src/components/       reusable UI components
    frontend/src/services/         all API calls (Axios)
    frontend/src/context/          auth, theme and toast state
    frontend/src/styles/           design system (CSS variables, light + dark)
    docs/                          the PDF guide and the portfolio README template

## 6. Common problems

| Problem | Fix |
|---------|-----|
| `secret_key Field required` | `backend/.env` is missing or has no SECRET_KEY. Run `bootstrap.py` or copy `.env.example`. |
| Login works but refresh logs you out | Open the app at `http://localhost:5173` and keep `FRONTEND_ORIGIN=http://localhost:5173` in `backend/.env`. Restart uvicorn after editing `.env`. |
| CORS error in the browser console | Backend not running, or `VITE_API_URL` in `frontend/.env` is wrong. |
| `no such table` | Run `alembic upgrade head` inside `backend/`. |
| `Target database is not up to date` | Run `alembic upgrade head`, then try again. |
| `uvicorn` not recognized | The virtual environment is not activated. |
| Port already in use | Stop the other server, or use `--port 8001`. |
| Icon `is not exported` error | Lucide renamed an icon; search the name at lucide.dev and update `src/utils/icons.js`. |

## 7. Deploy (Phase 17 in the PDF)

PostgreSQL on Neon, backend on Render, frontend on Vercel.
Before deploying: edit `frontend/vercel.json` and replace `YOUR-API.onrender.com` with your real Render URL,
and set `VITE_API_URL=/api` in Vercel. Full steps and environment variables are in the PDF.

## 8. Git (first commit)

    git init
    git add .
    git commit -m "feat: FinTrack full-stack project"

`.env` files and the local database are ignored by `.gitignore`. Never commit secrets.
