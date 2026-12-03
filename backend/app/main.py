from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.routers import auth, budgets, categories, dashboard, goals, reports, transactions

app = FastAPI(title="FinTrack API", version="1.0.0")

# CORS: only our frontend may call the API, and cookies are allowed.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "X-CSRF-Token"],
    expose_headers=["Content-Disposition"],
)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError):
    """Turn Pydantic errors into one simple shape: {"detail": ..., "errors": {field: message}}"""
    errors = {}
    for error in exc.errors():
        location = [str(p) for p in error["loc"] if p not in ("body", "query", "path")]
        field = ".".join(location) or "form"
        errors[field] = error["msg"].removeprefix("Value error, ")
    return JSONResponse(status_code=422, content={"detail": "Validation failed", "errors": errors})


@app.get("/health", tags=["Health"])
def health():
    return {"status": "ok"}


app.include_router(auth.router)
app.include_router(transactions.router)
app.include_router(categories.router)
app.include_router(budgets.router)
app.include_router(goals.router)
app.include_router(dashboard.router)
app.include_router(reports.router)
