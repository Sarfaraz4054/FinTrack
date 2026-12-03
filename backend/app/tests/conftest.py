import pytest
from fastapi.testclient import TestClient

from app.database import Base, get_db
from app.main import app
from app import models  # noqa: F401  (registers all tables)
from app.tests.helpers import TestSession, engine, make_client


def override_get_db():
    db = TestSession()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def fresh_database():
    """Create empty tables before every test and drop them after."""
    Base.metadata.create_all(engine)
    yield
    Base.metadata.drop_all(engine)


@pytest.fixture
def client():
    return make_client("alice@example.com", "Alice")


@pytest.fixture
def other_client():
    return make_client("bob@example.com", "Bob")


@pytest.fixture
def anon_client():
    return TestClient(app)
