import os
import tempfile

_tmp = tempfile.mkdtemp()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp}/test.db"
os.environ["JWT_SECRET"] = "test-secret-not-for-production-use-1234567890"
os.environ["ADMIN_EMAIL"] = "admin@test.com"
os.environ["ADMIN_PASSWORD"] = "AdminPass123"
os.environ["MODEL_PATH"] = f"{_tmp}/no_model.joblib"  # force heuristic mode in tests

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.core.rate_limit import reset_rate_limits  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture(autouse=True)
def _reset_limits():
    reset_rate_limits()


def make_user(client, name="alice"):
    r = client.post("/api/auth/register", json={"email": f"{name}@test.com", "username": name, "password": "Passw0rd123"})
    if r.status_code == 409:
        r = client.post("/api/auth/login", json={"email": f"{name}@test.com", "password": "Passw0rd123"})
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


@pytest.fixture
def auth(client):
    return make_user(client, "alice")


@pytest.fixture
def admin_auth(client):
    r = client.post("/api/auth/login", json={"email": "admin@test.com", "password": "AdminPass123"})
    return {"Authorization": f"Bearer {r.json()['access_token']}"}
