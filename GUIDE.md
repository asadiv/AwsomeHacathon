# Qarz Follow — Setup & Deployment Guide

This guide explains how to run the **Urdu AI Borrower Follow-up & Calling System** locally and on AWS EC2.

The app lets a business owner:

- manage borrowers and outstanding amounts
- record Urdu context for each borrower
- start polite outbound AI calls through **Uplift AI**
- keep call history, summaries, and follow-up dates
- switch the interface between **English (LTR)** and **Urdu (RTL)**

---

## 1. Required software (local)

Install:

1. **Node.js 22+**
2. **npm**
3. **Docker** and **Docker Compose** (recommended for PostgreSQL and production-like runs)
4. **Git**

---

## 2. Environment variables

Copy the example file:

```bash
cp .env.example .env
```

### What each variable means

| Variable | Required | Meaning |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `AUTH_SECRET` | Yes | Long random string used to sign login cookies |
| `APP_URL` | Yes | Public base URL, e.g. `http://localhost:3000` |
| `CALL_PROVIDER_MODE` | Yes | `demo` (simulated calls) or `real` (Uplift AI) |
| `UPLIFT_API_KEY` | For real mode | Project API key (`sk_api_…`) |
| `UPLIFT_BASE_URL` | Optional | Defaults to `https://api.upliftai.org` |
| `UPLIFT_AGENT_ID` | For real mode | Realtime assistant UUID |
| `UPLIFT_DEFAULT_VOICE_ID` | Optional | Default voice id (e.g. `helpdesk-agent`) |
| `UPLIFT_WEBHOOK_SECRET` | Recommended in real mode | Signing secret from Uplift Webhooks page |
| `UPLOAD_DIR` | Optional | Local folder for audio files (default `uploads`) |
| `S3_*` | Optional | Reserved for S3 uploads; leave empty for local disk |

Generate a secret:

```bash
openssl rand -hex 32
```

Put the value in `AUTH_SECRET`.

**Important:** Never commit `.env`. Only `.env.example` belongs in git.

---

## 3. Local setup (recommended: Docker Compose)

### Start everything with Docker

1. Create `.env` from `.env.example` and set at least:
   - `AUTH_SECRET`
   - `CALL_PROVIDER_MODE=demo`
2. Build and start:

```bash
docker compose up --build -d
```

3. Create the first owner account:

```bash
docker compose exec app npm run create-owner -- "Your Name" owner@example.com "StrongPassword123"
```

4. Open the app:

[http://localhost:3000](http://localhost:3000)

Login with the email/password you just created.

### Local development without building the app image

1. Start only PostgreSQL:

```bash
docker compose up -d db
```

2. Install dependencies:

```bash
npm install
```

3. Configure `.env`:

```env
DATABASE_URL=postgresql://borrower:borrower@localhost:5432/borrower_calling?schema=public
AUTH_SECRET=replace-with-a-long-random-string
APP_URL=http://localhost:3000
CALL_PROVIDER_MODE=demo
UPLOAD_DIR=uploads
```

4. Run migrations and create an owner:

```bash
npx prisma migrate deploy
npm run create-owner -- "Your Name" owner@example.com "StrongPassword123"
```

5. Start the Next.js app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## 4. Demo mode vs real calling

### Demo mode (default)

Set:

```env
CALL_PROVIDER_MODE=demo
```

In demo mode:

- **Call Now** simulates a completed Urdu conversation
- summaries, transcripts, and promise dates appear in history
- a banner clearly says calls are simulated
- no real phone call is placed

Use this for presentations when Uplift credentials are not ready.

### Real mode (Uplift AI)

Set:

```env
CALL_PROVIDER_MODE=real
UPLIFT_API_KEY=sk_api_your_key
UPLIFT_AGENT_ID=your-assistant-uuid
UPLIFT_WEBHOOK_SECRET=your-webhook-signing-secret
UPLIFT_DEFAULT_VOICE_ID=helpdesk-agent
```

If `CALL_PROVIDER_MODE=real` but credentials are missing, the app safely falls back to demo mode.

---

## 5. Uplift AI setup

Official docs: [https://docs.upliftai.org/](https://docs.upliftai.org/)

Calling overview: [https://docs.upliftai.org/voice-agents/calling/outbound](https://docs.upliftai.org/voice-agents/calling/outbound)

### Create / open your account

1. Go to [https://upliftai.org/](https://upliftai.org/)
2. Sign in to the portal: [https://upliftai.org/app/calling](https://upliftai.org/app/calling)

### Get the API key

1. Open your project settings / API keys in the Uplift portal
2. Create or copy a project API key (`sk_api_…`)
3. Put it in `UPLIFT_API_KEY`

### Create or choose a realtime assistant

1. In the Calling portal, create an assistant for polite Urdu loan follow-ups
2. Configure it to speak Urdu and confirm the borrower's name first
3. Copy the assistant UUID into `UPLIFT_AGENT_ID`

Suggested base instructions for the assistant (also reinforced per call by this app):

- speak natural Urdu only
- confirm identity first
- stay polite and non-threatening
- ask about repayment timing
- never claim payment was received unless confirmed
- escalate disputes for human review

### How this app personalizes each call

Documented Uplift outbound API:

`POST /v1/realtime-assistants/{realtimeAssistantId}/call`

Body fields used by this app:

- `toNumber` — borrower phone (`+92…` or `03…`)
- `variables` — borrower facts (name, amounts, status)
- `additionalInstructions` — borrower-specific context (max 2000 chars)

**Audio context note:** Uplift does **not** accept an owner audio recording as direct agent context. This app:

1. stores the original audio recording
2. uses the written transcription / instructions field as `additionalInstructions`
3. never pretends the raw audio was sent to Uplift

### Voices

Voices are selected from Uplift’s documented TTS/agent voice IDs (for example `helpdesk-agent`, `v_meklc281`).

In **Settings**:

- choose a voice
- optionally preview it (requires `UPLIFT_API_KEY`)
- in real mode, the app updates the assistant TTS `voiceId` through Uplift’s assistant update API

### Webhooks

Docs: [https://docs.upliftai.org/voice-agents/webhooks/overview](https://docs.upliftai.org/voice-agents/webhooks/overview)

1. Expose HTTPS publicly (EC2 with HTTPS, or `ngrok` for local testing)
2. In Uplift → Webhooks, add:
   - URL: `https://YOUR_DOMAIN/api/webhooks/uplift`
   - signing secret → put in `UPLIFT_WEBHOOK_SECRET`
3. On `call.completed`, this app fetches session detail (transcript/summary/recording) and updates the borrower record
4. Signature header verified: `x-uplift-ai-signature`

Local webhook testing:

```bash
ngrok http 3000
```

Use the HTTPS URL + `/api/webhooks/uplift`.

### Test a Pakistani mobile call

1. Ensure your Uplift project has outbound calling credits
2. Set `CALL_PROVIDER_MODE=real` and restart the app
3. Add a borrower with your own number (`+923xxxxxxxxx`)
4. Open the borrower profile → **Call Now**
5. Confirm the call rings and the agent speaks Urdu
6. After hangup, webhook sync (or manual sync) should fill summary/transcript when available

---

## 6. AWS EC2 deployment

### Step 1 — Launch an EC2 instance

1. AWS Console → EC2 → Launch instance
2. Name: `qarz-follow`
3. AMI: **Ubuntu Server 22.04 LTS** or **24.04 LTS**
4. Instance type: `t3.small` or larger (Next.js + Postgres via Docker)
5. Create/download a key pair (`.pem`)
6. Storage: at least 20 GB

### Step 2 — Security group

Inbound rules:

| Type | Port | Source | Why |
| --- | --- | --- | --- |
| SSH | 22 | Your IP | Admin access |
| Custom TCP | 3000 | Your IP / audience IP | App access for demo |
| HTTP | 80 | Optional | If using nginx |
| HTTPS | 443 | Optional | If using TLS |

Do **not** open PostgreSQL (`5432`) to the internet. Docker Compose keeps Postgres private.

### Step 3 — Connect

```bash
chmod 400 your-key.pem
ssh -i your-key.pem ubuntu@EC2_PUBLIC_IP
```

### Step 4 — Install Docker

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl git
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker ubuntu
newgrp docker
docker --version
docker compose version
```

### Step 5 — Clone the repository

```bash
sudo mkdir -p /opt/qarz-follow
sudo chown ubuntu:ubuntu /opt/qarz-follow
cd /opt/qarz-follow
git clone https://github.com/YOUR_ORG/YOUR_REPO.git .
```

### Step 6 — Create production `.env`

```bash
cp .env.example .env
nano .env
```

Set at least:

```env
NODE_ENV=production
APP_URL=http://EC2_PUBLIC_IP:3000
AUTH_SECRET=LONG_RANDOM_SECRET
DATABASE_URL=postgresql://borrower:borrower@db:5432/borrower_calling?schema=public
CALL_PROVIDER_MODE=demo
UPLOAD_DIR=uploads
```

For real calls, also set Uplift variables.

### Step 7 — Start the stack

```bash
docker compose up --build -d
docker compose ps
docker compose logs -f app
```

### Step 8 — Create the owner account

```bash
docker compose exec app npm run create-owner -- "Business Owner" owner@example.com "StrongPassword123"
```

### Step 9 — Verify

Open:

`http://EC2_PUBLIC_IP:3000/login`

You should see the login page.

---

## 7. GitHub Actions CI/CD

Workflow file: `.github/workflows/deploy.yml`

It runs on pushes to `main` and:

1. checks out the repo
2. installs dependencies
3. builds the app (validation)
4. SSHes into EC2
5. pulls latest code
6. rebuilds with Docker Compose
7. applies migrations on container start
8. verifies `/login` responds

### Required GitHub Secrets

Repo → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**

| Secret name | Value |
| --- | --- |
| `EC2_HOST` | EC2 public IP or DNS |
| `EC2_USER` | usually `ubuntu` |
| `EC2_SSH_PRIVATE_KEY` | full private key contents |
| `EC2_APP_PATH` | e.g. `/opt/qarz-follow` |

### SSH key setup

On your laptop:

```bash
ssh-keygen -t ed25519 -C "github-deploy" -f ./qarz-deploy -N ""
```

On EC2:

```bash
mkdir -p ~/.ssh
chmod 700 ~/.ssh
echo "PASTE_PUBLIC_KEY_HERE" >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
```

In GitHub Secrets:

- paste the **private** key file contents into `EC2_SSH_PRIVATE_KEY`

### Trigger deploy

Push to `main`, or run the workflow manually from the Actions tab.

### Inspect failures

GitHub → Actions → failed run → open logs.

On the server:

```bash
cd /opt/qarz-follow
docker compose logs --tail=200 app
docker compose ps
```

---

## 8. Production considerations

### Uploaded recordings

Default storage is a Docker volume mounted at `/app/uploads`.

Files are served only through authenticated `/api/media/...` routes.

### Database persistence

Postgres data lives in the `postgres_data` Docker volume.

Backup example:

```bash
docker compose exec db pg_dump -U borrower borrower_calling > backup.sql
```

Restore example:

```bash
cat backup.sql | docker compose exec -T db psql -U borrower borrower_calling
```

### HTTPS (recommended for real webhooks)

Uplift webhooks require public HTTPS.

Options:

1. Put **nginx** or **Caddy** in front of port 3000
2. Point a domain to the EC2 IP
3. Use Let’s Encrypt certificates
4. Set `APP_URL=https://your-domain`

### S3

`S3_*` variables are reserved. Current MVP uses local disk/volume storage for simplicity before the deadline. Clear S3 variables unless you extend the storage module.

---

## 9. Common troubleshooting

| Problem | Fix |
| --- | --- |
| Login fails after fresh deploy | Run `create-owner` |
| App shows Demo banner unexpectedly | Check `CALL_PROVIDER_MODE`, `UPLIFT_API_KEY`, `UPLIFT_AGENT_ID` |
| Call fails with 402 | Uplift account out of credits |
| Call fails with 409 `number_busy` | Wait and retry; number already in a live call |
| Call fails with 429 | Concurrent call limit reached |
| No transcript after real call | Ensure webhook URL is HTTPS and signature secret matches; or use call sync |
| Microphone blocked | Browser permission required; typed context still works |
| Migration errors | Check `DATABASE_URL` and that Postgres is healthy |

---

## 10. Quick demo script for presentation

1. Login
2. Switch language EN ↔ اردو and show RTL layout on a phone
3. Add a borrower with amount + Urdu context text (+ optional recording)
4. Open profile → **Call Now** (demo mode)
5. Show generated summary, borrower response, promise date, transcript
6. Open Settings → change voice / language
7. Mention that flipping `CALL_PROVIDER_MODE=real` enables true Uplift outbound dialing
