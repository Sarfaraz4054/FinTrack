import os

os.environ.setdefault("SECRET_KEY", "test-secret-key-only-for-pytest")

from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from app.main import app  # noqa: E402

PASSWORD = "Passw0rdOK"

# One shared in-memory database for the whole test run.
engine = create_engine(
    "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
)
TestSession = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def make_client(email: str = "alice@example.com", name: str = "Alice") -> TestClient:
    """Register a user and return a client that is logged in with its CSRF header set."""
    client = TestClient(app)
    res = client.post(
        "/auth/register",
        json={"name": name, "email": email, "password": PASSWORD, "confirm_password": PASSWORD},
    )
    assert res.status_code == 201, res.text
    client.headers["X-CSRF-Token"] = res.json()["csrf_token"]
    return client


def category_id(client: TestClient, name: str) -> int:
    categories = client.get("/categories").json()
    return next(c["id"] for c in categories if c["name"] == name)


def add_tx(client: TestClient, **overrides):
    data = {
        "title": "Lunch",
        "amount": "250.50",
        "type": "expense",
        "category_id": category_id(client, "Food"),
        "description": "Biryani",
        "transaction_date": "2026-12-01",
        "payment_method": "upi",
    }
    data.update(overrides)
    return client.post("/transactions", json=data)
