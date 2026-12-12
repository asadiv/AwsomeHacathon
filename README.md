# Qarz Follow — Urdu AI Borrower Calling

Polished Next.js MVP for managing borrowers and placing polite Urdu AI follow-up calls with [Uplift AI](https://upliftai.org/).

## Features

- Business-owner login (HTTP-only session cookies)
- English + Urdu UI with RTL support
- Borrower management with optional repayment dates
- Urdu voice-context recording (stored) + text instructions for the agent
- **Call Now** with borrower-specific context and history
- Demo mode for presentations without Uplift credentials
- Real mode using documented Uplift outbound + webhook APIs
- Dashboard, call history, voice selection, Docker + GitHub Actions deploy

## Quick start

```bash
cp .env.example .env
# set AUTH_SECRET and keep CALL_PROVIDER_MODE=demo
docker compose up --build -d
docker compose exec app npm run create-owner -- "Owner" owner@example.com "ChangeMe123!"
```

Open http://localhost:3000

Full instructions: **[GUIDE.md](./GUIDE.md)**
