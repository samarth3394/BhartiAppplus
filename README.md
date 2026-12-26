# BREXAL

**Unified Development Management, Pre-Deploy Monitoring & 24×7 Production Observability Platform**

[![PyPI](https://img.shields.io/pypi/v/brexal?label=PyPI%20brexal&color=111214)](https://pypi.org/project/brexal/)
[![npm](https://img.shields.io/npm/v/brexal-node?label=npm%20brexal-node&color=111214)](https://www.npmjs.com/package/brexal-node)
[![Backend](https://img.shields.io/badge/Backend-FastAPI-009688)](https://fastapi.tiangolo.com/)
[![Frontend](https://img.shields.io/badge/Frontend-Next.js%20%2B%20TypeScript-111214)](https://nextjs.org/)
[![Database](https://img.shields.io/badge/Database-Neon%20PostgreSQL-00E599)](https://neon.tech/)

BREXAL unifies the full software lifecycle into a single environment-isolated platform—from **workspace planning and GitHub automation** to **pre-deployment error catching** and **24×7 production uptime/SLA monitoring**.

---

## Architecture Overview

![BREXAL System Architecture & Workflow Flowchart](./BREXAL_Architecture_Flowchart.png)

---

## 3 Core Pillars

### 1. App Development Management (Planning & GitHub)
- **RBAC Workspaces**: `Admin`, `Project Manager`, `Developer`, `Tester`, and `Viewer` roles.
- **Roadmap, Kanban & Bugs**: Full issue tracking tied directly to applications and team members.
- **Multi-Tenant GitHub Webhooks**: Supports `pull_request` (auto-moves Kanban tasks to `review`/`done`), `push` (commit logs), `workflow_run`, and `check_suite` (surfaces GitHub Actions failures in Development Monitoring).
- **Encrypted Credentials**: Per-app webhook secrets and GitHub tokens encrypted at rest using Fernet (`enc:v1:...`).

### 2. Development Monitoring (Pre-Deploy, Strictly Isolated)
- **Official Live SDKs**:
  - **Python (PyPI)**: `pip install brexal`
  - **Node.js / TypeScript (npm)**: `npm install brexal-node`
- **Universal Compatibility**: OpenTelemetry (**OTLP/HTTP JSON**) endpoints (`/v1/metrics`, `/v1/traces`, `/v1/logs`) plus copy-paste snippets for **Go, Java, PHP, C#/.NET, and cURL**.
- **Upgraded Host Agent (`agent/nexvora_agent.py`)**: Monitors CPU/RAM/Disk, local dev ports (`--watch-port`), process crashes (`--watch-process`), and log-file error tailing (`--log-file`).
- **JS/TS Source Maps**: Upload `.map` files in **Settings → API Keys & Data → JS/TS Source Maps** (or via API/SDK). Our pure-Python Source Map v3 VLQ decoder automatically resolves minified stack traces back to original file names, line numbers, and source snippets.
- **Real-Time Logs Dashboard**: Server-Sent Events (**SSE**) live feed without page refresh, error fingerprinting & deduplication (`occurrence_count`), regex secret scrubbing (`[REDACTED]`), advanced server-side filters (`level`, `status`, `time_range`, `status_code`, `branch`, `service_name`), `Resolve` / `Ignore` / `Reopen` workflows, and automatic daily retention cleanup.

### 3. Production Monitoring (24×7 Live)
- Scheduled uptime and latency checks (`APScheduler`) once a live Production URL is configured.
- Production server CPU, RAM, and Disk monitoring via `nexvora_agent.py`.
- Health Score (0–100), SLA Error Budget Burn Rate, and downtime impact tracking—**strictly isolated from Development errors**.
- Continuous feedback loop converting critical production crashes into tracked bug tickets.

---

## Quick Start — Official Published SDKs

### Python (FastAPI / Flask / Django)
```bash
pip install brexal
```
```python
import brexal
from fastapi import FastAPI

brexal.init(
    api_key="YOUR_X_NEXVORA_KEY",
    endpoint="http://localhost:5000",
    environment="development",  # or "production"
    release="1.0.0",
)

app = FastAPI()
app.add_middleware(brexal.BrexalMiddleware)

# Optional: capture breadcrumbs & manual exceptions
brexal.add_breadcrumb("db", "Queried user profile", {"table": "users"})
```

### Node.js / TypeScript (Express / Next.js)
```bash
npm install brexal-node
```
```js
const brexal = require("brexal-node");
const express = require("express");

brexal.init({
  apiKey: "YOUR_X_NEXVORA_KEY",
  endpoint: "http://localhost:5000",
  environment: "development", // or "production"
  release: "1.0.0",
});

const app = express();
app.use(brexal.expressRequestMiddleware());
// ... your routes ...
app.use(brexal.expressErrorHandler());
```

### Host & Local Dev Agent
```bash
pip install requests psutil
python agent/nexvora_agent.py \
  --endpoint http://localhost:5000/api/ingest/metrics \
  --key YOUR_X_NEXVORA_KEY \
  --env development \
  --watch-port 8000 \
  --watch-process uvicorn \
  --log-file ./app.log
```

---

## Local Development Setup

### 1. Clone the repository
```bash
git clone https://github.com/samarth3394/BhartiAppplus.git
cd BhartiAppplus
```

### 2. Configure `.env`
Create a `.env` file in the repository root with your own values:
```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require
SECRET_KEY=your-strong-random-secret-key
FRONTEND_URL=http://localhost:3000

# Optional: Live OAuth Login
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=

# Optional: Live Email Delivery (Resend or SMTP)
RESEND_API_KEY=
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=

# Optional: Live Billing
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
STRIPE_SECRET_KEY=
```

### 3. Run the Backend (FastAPI)
```bash
pip install -r requirements.txt
python main.py
```
Backend runs at `http://localhost:5000` (API Docs: `http://localhost:5000/docs`).

### 4. Run the Frontend (Next.js)
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:3000`.

### 5. Run Tests & Type Checks
```bash
# Backend
python -m pytest -q

# Frontend
cd frontend && npx tsc --noEmit
```

---

## Security & SaaS Layer
- **Auth**: `bcrypt` password hashing, 7-day `httponly` JWT cookies, sliding-window brute-force rate limiting, Google & GitHub OAuth endpoints, stateless JWT password-reset and email-verification tokens.
- **Data Protection**: Regex secret scrubbing on ingested payloads, Fernet encryption for stored GitHub tokens & per-app webhook secrets, per-app API key regenerate/revoke endpoints.
- **Quotas & Migrations**: `Free` / `Pro` / `Team` monthly error quota enforcement (`services/billing_service.py`) and **Alembic** migration setup (`alembic.ini`, `alembic/`).

---

## Project Structure
```text
├── agent/                  # nexvora_agent.py (metrics, port, process & log tail)
├── alembic/                # Database migration environment
├── frontend/               # Next.js + React + TypeScript + Tailwind UI
├── routes/                 # FastAPI routers (auth, apps, github, logs, api_ingest, settings, etc.)
├── sdk/
│   ├── python/             # PyPI package: brexal
│   └── node/               # npm package: brexal-node
├── services/               # Billing, crypto, email, SSE stream, scheduler, source-map resolver
├── main.py                 # FastAPI application entrypoint
└── models.py               # SQLAlchemy models & Neon DB initialization
```

---

## Published Packages & Links
- **GitHub**: https://github.com/samarth3394/BhartiAppplus
- **PyPI (`brexal`)**: https://pypi.org/project/brexal/
- **npm (`brexal-node`)**: https://www.npmjs.com/package/brexal-node
