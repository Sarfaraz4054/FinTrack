import pytest
from sqlalchemy import select

from app.core.security import verify_password
from app.models.user import User
from app.tests.helpers import PASSWORD, TestSession

PAYLOAD = {
    "name": "Alice",
    "email": "alice@example.com",
    "password": PASSWORD,
    "confirm_password": PASSWORD,
}


def test_register_success(anon_client):
    res = anon_client.post("/auth/register", json=PAYLOAD)
    assert res.status_code == 201
    body = res.json()
    assert body["user"]["email"] == "alice@example.com"
    assert "hashed_password" not in body["user"]
    assert body["csrf_token"]
    assert "access_token" in res.cookies


def test_register_creates_default_categories(client):
    assert len(client.get("/categories").json()) == 15


def test_duplicate_email_rejected(anon_client):
    anon_client.post("/auth/register", json=PAYLOAD)
    again = anon_client.post("/auth/register", json={**PAYLOAD, "email": "ALICE@example.com"})
    assert again.status_code == 409


@pytest.mark.parametrize("password", ["short1", "onlyletters", "12345678"])
def test_weak_password_rejected(anon_client, password):
    res = anon_client.post(
        "/auth/register", json={**PAYLOAD, "password": password, "confirm_password": password}
    )
    assert res.status_code == 422


def test_password_mismatch_rejected(anon_client):
    res = anon_client.post("/auth/register", json={**PAYLOAD, "confirm_password": "Different123"})
    assert res.status_code == 422
    assert "form" in res.json()["errors"]


def test_invalid_email_rejected(anon_client):
    res = anon_client.post("/auth/register", json={**PAYLOAD, "email": "not-an-email"})
    assert res.status_code == 422


def test_password_is_hashed_with_argon2(anon_client):
    anon_client.post("/auth/register", json=PAYLOAD)
    with TestSession() as db:
        user = db.scalar(select(User).where(User.email == "alice@example.com"))
    assert user.hashed_password != PASSWORD
    assert user.hashed_password.startswith("$argon2")
    assert verify_password(PASSWORD, user.hashed_password)
    assert not verify_password("wrong-password", user.hashed_password)


def test_login_success(client, anon_client):
    res = anon_client.post("/auth/login", json={"email": "alice@example.com", "password": PASSWORD})
    assert res.status_code == 200
    assert anon_client.get("/auth/me").json()["user"]["name"] == "Alice"


def test_login_wrong_password_and_unknown_email(client, anon_client):
    wrong = anon_client.post("/auth/login", json={"email": "alice@example.com", "password": "Nope12345"})
    unknown = anon_client.post("/auth/login", json={"email": "ghost@example.com", "password": PASSWORD})
    assert wrong.status_code == 401
    assert unknown.status_code == 401
    assert wrong.json()["detail"] == unknown.json()["detail"]  # no hint which part was wrong


def test_logout_clears_session(client):
    assert client.get("/auth/me").status_code == 200
    assert client.post("/auth/logout").status_code == 200
    assert client.get("/auth/me").status_code == 401


@pytest.mark.parametrize(
    "path",
    ["/auth/me", "/transactions", "/categories", "/budgets", "/goals",
     "/dashboard/summary", "/reports/yearly", "/reports/export"],
)
def test_protected_endpoints_require_login(anon_client, path):
    assert anon_client.get(path).status_code == 401


def test_unsafe_request_without_csrf_header_is_rejected(client):
    del client.headers["X-CSRF-Token"]
    assert client.post("/transactions", json={}).status_code == 403


def test_wrong_csrf_header_is_rejected(client):
    client.headers["X-CSRF-Token"] = "forged-token"
    assert client.post("/transactions", json={}).status_code == 403


def test_change_password(client, anon_client):
    ok = client.post("/auth/change-password",
                     json={"current_password": PASSWORD, "new_password": "NewPassw0rd9"})
    assert ok.status_code == 200
    bad = client.post("/auth/change-password",
                      json={"current_password": "wrong", "new_password": "AnotherPass1"})
    assert bad.status_code == 400
    login = anon_client.post("/auth/login", json={"email": "alice@example.com", "password": "NewPassw0rd9"})
    assert login.status_code == 200
