# VervaHire — Integrated deployment starter

This package combines a responsive website shell, an Express API, PostgreSQL schema and Docker Compose. It is a deployable starting point, **not a launched production service**. No domain, cloud account, payment credentials, AI-provider key or production database has been connected.

## Run locally
1. Install Docker Desktop / Docker Engine and Docker Compose.
2. Copy `.env.example` to `.env` and set strong random values for `POSTGRES_PASSWORD` and `JWT_SECRET` (32+ characters).
3. Start API + database: `docker compose up --build -d`.
4. Serve `frontend/` with a static server, e.g. `python3 -m http.server 8080 --directory frontend`.
5. Open `http://localhost:8080`. The browser calls `http://localhost:4000` by default.
6. Check API/database: `http://localhost:4000/api/health`.

For a different API host, run in the browser console: `localStorage.setItem('verva_api','https://YOUR-API-HOST')` and reload. Set the API's `ALLOWED_ORIGINS` to the exact frontend origin.

## Current functional scope
- Responsive marketing website and account form UI.
- Candidate/recruiter registration and login API.
- bcrypt password hashing, short-lived JWT access tokens, basic auth rate limit, role-labelled account records.
- PostgreSQL tables for users, companies, candidate profiles, recruiter profiles, jobs and applications.
- Health endpoint checks database connectivity.

## Not yet implemented / not live
- Resume storage and actual resume/ATS/AI processing endpoints in this consolidated starter.
- Job search/posting/application APIs and recruiter/admin screens connected to data.
- AI model integration, mock-interview evaluation, candidate ranking validation.
- Email verification, password reset, MFA, refresh token rotation, secure HttpOnly cookie session and CSRF protection.
- Payment gateway, subscription enforcement, invoices and webhooks.
- Production monitoring, backups, migrations, malware scanning, privacy/consent workflows and security audit.

## Before public launch
Use managed PostgreSQL, HTTPS, secret manager, private database networking, strict CORS, secure cookie-based sessions, email verification/recovery, MFA for privileged accounts, rate limits/abuse controls, audit logs, tested backups, privacy policy/consent/deletion flows and a security review. Configure a real domain and deploy frontend/API to hosting. Never publish `.env` or expose database credentials.

AI-assisted hiring must remain explainable and human-reviewed. Do not use automated scores as the sole reason to reject a candidate or infer protected traits.
