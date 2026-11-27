from sqlalchemy import select

from app.core.database import SessionLocal
from app.core.security import hash_password, verify_password
from app.models.models import Scan, User
from tests.conftest import make_user


def test_health(client):
    assert client.get("/api/health").json()["engine"] == "heuristic"


# ---- auth ----
def test_register_login_me(client):
    r = client.post("/api/auth/register", json={"email": "bob@test.com", "username": "bob", "password": "Secret123"})
    assert r.status_code == 201 and "password" not in r.text and r.json()["user"]["is_admin"] is False
    login = client.post("/api/auth/login", json={"email": "bob@test.com", "password": "Secret123"})
    assert login.status_code == 200
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {login.json()['access_token']}"})
    assert me.json()["username"] == "bob"


def test_register_validation_and_duplicates(client):
    assert client.post("/api/auth/register", json={"email": "x@test.com", "username": "xx", "password": "Secret123"}).status_code == 422
    assert client.post("/api/auth/register", json={"email": "x@test.com", "username": "xuser", "password": "short"}).status_code == 422
    assert client.post("/api/auth/register", json={"email": "x@test.com", "username": "xuser", "password": "onlyletters"}).status_code == 422
    assert client.post("/api/auth/register", json={"email": "BOB@test.com", "username": "other", "password": "Secret123"}).status_code == 409


def test_login_failures_and_protection(client):
    assert client.post("/api/auth/login", json={"email": "bob@test.com", "password": "wrong"}).status_code == 401
    assert client.post("/api/auth/login", json={"email": "nobody@test.com", "password": "Secret123"}).status_code == 401
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/scans", headers={"Authorization": "Bearer garbage"}).status_code == 401
    assert client.get("/api/dashboard/summary").status_code == 401


def test_password_hashing():
    h = hash_password("Secret123")
    assert h != "Secret123" and verify_password("Secret123", h) and not verify_password("nope", h)


def test_login_rate_limit(client):
    codes = [client.post("/api/auth/login", json={"email": "z@test.com", "password": "bad"}).status_code for _ in range(12)]
    assert 429 in codes


# ---- scans ----
def test_scan_flow(client, auth):
    r = client.post("/api/scans", json={"url": "http://paypal.com.secure-login.evil.top/verify"}, headers=auth)
    assert r.status_code == 201
    scan = r.json()
    assert scan["classification"] == "Phishing" and scan["detection_mode"] == "heuristic" and scan["recommendations"]
    assert client.get(f"/api/scans/{scan['id']}", headers=auth).json()["url"].startswith("http://paypal")
    listing = client.get("/api/scans?search=evil&classification=Phishing", headers=auth).json()
    assert listing["total"] >= 1
    assert client.get("/api/scans?classification=Bogus", headers=auth).status_code == 422


def test_scan_rejects_bad_input(client, auth):
    for bad in ["", "ftp://x.com", "http://", "not a url"]:
        assert client.post("/api/scans", json={"url": bad}, headers=auth).status_code == 422
    assert client.post("/api/scans", json={}, headers=auth).status_code == 422


def test_scans_are_private_per_user(client, auth):
    sid = client.post("/api/scans", json={"url": "https://example.com"}, headers=auth).json()["id"]
    other = make_user(client, "mallory")
    assert client.get(f"/api/scans/{sid}", headers=other).status_code == 404
    assert client.delete(f"/api/scans/{sid}", headers=other).status_code == 404
    assert client.get(f"/api/scans/{sid}/report", headers=other).status_code == 404


def test_delete_and_clear(client):
    h = make_user(client, "carol")
    ids = [client.post("/api/scans", json={"url": f"https://site{i}.com"}, headers=h).json()["id"] for i in range(3)]
    assert client.delete(f"/api/scans/{ids[0]}", headers=h).status_code == 204
    assert client.get(f"/api/scans/{ids[0]}", headers=h).status_code == 404
    assert client.delete("/api/scans", headers=h).status_code == 204
    assert client.get("/api/scans", headers=h).json()["total"] == 0


def test_pdf_report(client, auth):
    sid = client.post("/api/scans", json={"url": "https://example.com/<script>alert(1)</script>"}, headers=auth).json()["id"]
    r = client.get(f"/api/scans/{sid}/report", headers=auth)
    assert r.status_code == 200 and r.headers["content-type"] == "application/pdf" and r.content[:5] == b"%PDF-"


def test_sql_injection_in_search_is_inert(client, auth):
    r = client.get("/api/scans", params={"search": "' OR 1=1; DROP TABLE scans;--"}, headers=auth)
    assert r.status_code == 200 and r.json()["total"] == 0
    assert client.get("/api/scans", headers=auth).status_code == 200


def test_scanner_never_fetches(client, auth, monkeypatch):
    import socket

    def boom(*a, **k):
        raise AssertionError("network access attempted")

    monkeypatch.setattr(socket, "getaddrinfo", boom)
    monkeypatch.setattr(socket, "create_connection", boom)
    assert client.post("/api/scans", json={"url": "http://definitely-not-real-host.example/login"}, headers=auth).status_code == 201


# ---- dashboard ----
def test_dashboard_summary(client):
    h = make_user(client, "dave")
    client.post("/api/scans", json={"url": "https://example.com"}, headers=h)
    client.post("/api/scans", json={"url": "http://paypal.com.secure-login.evil.top/verify"}, headers=h)
    s = client.get("/api/dashboard/summary", headers=h).json()
    assert s["total"] == 2 and sum(s["by_class"].values()) == 2 and len(s["daily"]) == 14
    assert s["by_class"]["Phishing"] == 1 and len(s["recent"]) == 2


# ---- admin ----
def test_admin_requires_admin(client, auth, admin_auth):
    for path in ["/api/admin/users", "/api/admin/stats", "/api/admin/activity"]:
        assert client.get(path).status_code == 401
        assert client.get(path, headers=auth).status_code == 403
        assert client.get(path, headers=admin_auth).status_code == 200


def test_admin_data_and_deactivate(client, admin_auth):
    users = client.get("/api/admin/users", headers=admin_auth).json()
    assert any(u["is_admin"] for u in users) and all("password" not in u and "password_hash" not in u for u in users)
    target = next(u for u in users if u["username"] == "mallory")
    r = client.patch(f"/api/admin/users/{target['id']}/active", params={"active": False}, headers=admin_auth)
    assert r.json()["is_active"] is False
    assert client.post("/api/auth/login", json={"email": "mallory@test.com", "password": "Passw0rd123"}).status_code == 401
    me = next(u for u in users if u["is_admin"])
    assert client.patch(f"/api/admin/users/{me['id']}/active", params={"active": False}, headers=admin_auth).status_code == 400
    assert client.get("/api/admin/stats", headers=admin_auth).json()["total_users"] >= 2


# ---- database ----
def test_database_cascade_delete(client):
    with SessionLocal() as db:
        u = User(email="tmp@test.com", username="tmpuser", password_hash=hash_password("Passw0rd123"))
        db.add(u)
        db.commit()
        db.add(Scan(user_id=u.id, url="http://x.com", hostname="x.com", risk_score=1, classification="Legitimate",
                    confidence=None, detection_mode="heuristic", features={}, reasons=[]))
        db.commit()
        uid = u.id
        db.delete(u)
        db.commit()
        assert db.scalar(select(Scan).where(Scan.user_id == uid)) is None
