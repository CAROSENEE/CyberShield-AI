# CyberShield AI - Intelligent Phishing URL Detection Platform

CyberShield AI analyses URL strings to estimate whether a link is **Legitimate**, **Suspicious** or **Phishing**.
It returns a 0-100 risk score, the reasons behind it, a saved history, charts, and a downloadable PDF report,
inside a dark SOC-style web console.

> Automated detection can produce **false positives and false negatives**. Treat results as one signal, not proof.
> Submitted URLs are **never opened, fetched or resolved**; they are analysed as text only.

## Problem statement

Phishing links imitate trusted brands to steal credentials. Users rarely inspect the structure of a URL
(look-alike domains, brand names in subdomains, raw IPs, risky TLDs). This project automates that inspection
and explains what looked wrong.

## Objectives

- Extract meaningful features from URL strings without network access
- Classify URLs with a Random Forest model, with an honest rule-based fallback when no model is trained
- Provide an authenticated multi-user app with history, analytics, PDF reports and an admin console

## Features

| Area | What is included |
|---|---|
| Auth | Register, login, logout, bcrypt hashing, JWT, protected routes, per-IP rate limits on login/register |
| Scanner | Client + server validation, 28 URL features, score, verdict, reasons, recommendations |
| ML | Feature extraction, preprocessing, Random Forest training, hold-out evaluation, joblib serialisation, prediction API |
| Fallback | Transparent heuristic scoring, clearly labelled in the UI, API and PDF when no model is installed |
| Dashboard | Totals, threat distribution, 14-day history, risk overview, recent activity |
| History | Persisted scans, search, filter, pagination, detail view, delete one / clear all |
| Reports | PDF with URL, timestamp, score, class, features, explanation and recommendations |
| Admin | Users list and enable/disable, platform stats, activity feed (enforced server-side) |

## Technology stack

React 18, Vite, Tailwind CSS, React Router, Recharts, Lucide icons | FastAPI, Pydantic v2, SQLAlchemy 2 (SQLite),
python-jose (JWT), bcrypt, ReportLab | scikit-learn, pandas, NumPy, joblib | pytest, Vitest + Testing Library.

## Architecture

```mermaid
flowchart LR
  U[Browser: React SPA] -- JWT over HTTPS --> API[FastAPI]
  API --> V[URL validator]
  V --> F[Feature extractor - string only]
  F --> M{Model file present?}
  M -- yes --> RF[Random Forest]
  M -- no --> H[Heuristic rules]
  RF --> R[Score + verdict + reasons]
  H --> R
  R --> DB[(SQLite via SQLAlchemy)]
  API --> PDF[ReportLab PDF]
  DB --> API
```

```
CyberShield-AI/
├── backend/app/{api,core,models,schemas,services,ml,utils}   FastAPI app, scanner, ML pipeline
├── backend/tests/                                            pytest suite
├── frontend/src/{components,pages,layouts,services,hooks,context}
├── dataset/   (put your CSV here)      models/   (trained model is written here)      docs/
```

## Installation

Requirements: Python 3.10+, Node.js 18+.

### 1. Backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                      # Windows: copy .env.example .env
```

Edit `backend/.env`:

- `JWT_SECRET`: generate with `python -c "import secrets; print(secrets.token_urlsafe(48))"`.
  If empty, a temporary secret is generated and logins reset on every restart.
- `ADMIN_EMAIL` / `ADMIN_PASSWORD`: an admin account is created at startup when both are set.

```bash
uvicorn app.main:app --reload --port 8000
```

API docs (development only): http://127.0.0.1:8000/docs

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` to the backend.

### 3. (Recommended) Train the model

See [docs/DATASET.md](docs/DATASET.md), then:

```bash
cd backend
python -m app.ml.train --dataset ../dataset/phishing_urls.csv
```

Restart the backend. The UI banner switches from "Heuristic mode" to "Random Forest model active".

### Tests

```bash
cd backend && python -m pytest          # API, auth, validation, features, DB, ML pipeline
cd frontend && npm test                 # components, forms, route protection
```

## ML workflow

1. **Validate**: only http/https, max 2048 chars, no whitespace/control characters, valid host.
2. **Extract features** (`app/ml/features.py`): lengths, dot/hyphen/digit counts, IP host, `@`, HTTPS, subdomain depth,
   port, suspicious TLD, sensitive keywords, punycode, shorteners, domain entropy, encoded characters, brand look-alike, path/query shape.
3. **Train** (`app/ml/train.py`): label normalisation, de-duplication, stratified 80/20 split, Random Forest (`class_weight=balanced`).
4. **Evaluate**: accuracy, precision, recall, F1, ROC-AUC, confusion matrix on the held-out split, saved to `models/model_meta.json`.
5. **Serve**: model is loaded once; risk score = round(P(phishing) x 100). Mapping: 0-29 Legitimate, 30-59 Suspicious, 60-100 Phishing.

The reported confidence is the model's **uncalibrated** probability. The "Why this result" list is rule-based and
explains observable URL traits; it is not a faithful explanation of the Random Forest's internals.

## API overview

All endpoints except register/login/health need `Authorization: Bearer <token>`.

| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account, returns token + user |
| POST | `/api/auth/login` | Returns token + user |
| POST | `/api/auth/logout` | Records logout (client discards the token) |
| GET | `/api/auth/me` | Current user |
| GET | `/api/scans/engine` | Active engine (`ml` or `heuristic`) and metadata |
| POST | `/api/scans` | Analyse a URL `{ "url": "..." }`, saves and returns the scan |
| GET | `/api/scans` | List own scans: `search`, `classification`, `skip`, `limit` |
| GET | `/api/scans/{id}` | Scan details |
| DELETE | `/api/scans/{id}` | Delete one scan |
| DELETE | `/api/scans` | Clear own history |
| GET | `/api/scans/{id}/report` | PDF report |
| GET | `/api/dashboard/summary` | Totals, distribution, daily series, risk buckets, top indicators |
| GET | `/api/admin/stats` | Platform statistics (admin) |
| GET | `/api/admin/users` | All users with scan counts (admin) |
| PATCH | `/api/admin/users/{id}/active?active=bool` | Enable/disable a user (admin) |
| GET | `/api/admin/activity` | Recent platform activity (admin) |
| GET | `/api/health` | Liveness + engine mode |

## Security notes

- URLs are only parsed as strings; a test asserts no network lookup is attempted during a scan.
- Passwords hashed with bcrypt; JWT secret read from the environment; admin routes check the role on the server.
- SQLAlchemy parameterised queries; search wildcards are stripped; PDF text is escaped.
- CORS limited to configured origins; security headers set; errors return generic messages.
- Known limits for production: the token is stored in `localStorage` (XSS exposure), logout is client-side
  (no server revocation list), and rate limiting is in-memory per process. Use HTTPS, a managed DB and Redis-backed limits when deploying.

## Screenshots

Screenshots were not generated in this build. Run the app and save captures into `docs/screenshots/`, then link them here:

`![Dashboard](docs/screenshots/dashboard.png)` `![Scanner](docs/screenshots/scanner.png)`

## Future improvements

- Calibrated probabilities (isotonic/Platt) and SHAP-style per-prediction explanations
- Optional reputation lookups (PhishTank/Safe Browsing) behind explicit API keys
- Alembic migrations and PostgreSQL, refresh tokens with server-side revocation
- Batch scanning (CSV upload), browser extension, scheduled model retraining

## License

MIT. See [LICENSE](LICENSE).
