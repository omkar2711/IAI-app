# Deploying Interview AI

Three pieces: **Postgres** (managed database) + **backend** (NestJS, on Railway) +
**frontend** (Next.js, on Vercel). Plan for ~30–45 min the first time.

This app is a **pnpm monorepo**, which affects a couple of settings below — follow
them exactly.

---

## 0. Prerequisites

- Push this repo to GitHub (Railway and Vercel deploy from a Git repo).
- Accounts: [Railway](https://railway.app) (backend + Postgres) and
  [Vercel](https://vercel.com) (frontend). Both have free tiers.
- Your API keys ready: Groq, Gemini, ElevenLabs, and your Google OAuth **Client ID**.
- Copy `.env.production.example` — it lists every variable you'll paste in.

> ⚠️ **Never commit real secrets.** `apps/api/.env` is gitignored; keep it that way.
> All secrets go into the Railway/Vercel dashboards, not into the repo.

---

## 1. Database + backend on Railway

1. **New Project → Deploy from GitHub repo** → pick this repo.
2. Add Postgres: **New → Database → PostgreSQL**. Railway creates it and exposes
   `DATABASE_URL`.
3. Open the **backend service** Railway created (or add one: New → GitHub Repo → this repo):
   - **Settings → Build**: set **Dockerfile Path** to `apps/api/Dockerfile`.
     (The Dockerfile expects the repo root as build context — that's Railway's default.)
   - **Settings → Networking**: click **Generate Domain** to get a public URL
     like `https://your-api.up.railway.app`.
4. **Variables** (Settings → Variables) — add these:
   - `DATABASE_URL` → reference the Postgres service's variable
     (Railway: `${{Postgres.DATABASE_URL}}`).
   - `JWT_SECRET` → a fresh random value:
     `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
   - `LLM_PROVIDER=groq`
   - `GROQ_API_KEY`, `GEMINI_API_KEY`
   - `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID=EXAVITQu4vr4xnSDxMaL`
   - `GOOGLE_CLIENT_ID`
   - `INSTRUCTOR_EMAILS`, `ADMIN_EMAILS` — **real emails you control**
   - `SEED_PASSWORD` → a strong password for the seeded admin/instructor accounts
   - `WEB_ORIGIN` → leave blank for now; set it in step 3 once you have the Vercel URL.
5. **Deploy.** The container runs `prisma migrate deploy` automatically on start, so
   the schema is created on first boot. Check the logs for
   `Nest application successfully started`.
6. **Seed the content** (11 tracks + questions + the admin/instructor accounts). One-off,
   from Railway's service shell (or locally with the production `DATABASE_URL` exported):
   ```
   pnpm --filter api exec prisma db seed
   ```
   Note the seeded admin email + `SEED_PASSWORD` — that's your first admin login.

---

## 2. Frontend on Vercel

1. **Add New → Project** → import this GitHub repo.
2. **Root Directory**: set to `apps/web`. (Vercel auto-detects Next.js + pnpm and installs
   from the workspace root — the `@interview-ai/shared-types` package resolves correctly.)
3. Leave Build Command / Output as the Next.js defaults.
4. **Environment Variables**:
   - `NEXT_PUBLIC_API_URL` → your Railway backend URL from step 1 (no trailing slash),
     e.g. `https://your-api.up.railway.app`
   - `NEXT_PUBLIC_GOOGLE_CLIENT_ID` → same value as `GOOGLE_CLIENT_ID`
5. **Deploy.** You'll get a URL like `https://your-app.vercel.app` — that's your live link.

---

## 3. Wire the two together

1. Back in **Railway → backend Variables**, set `WEB_ORIGIN` to your Vercel URL
   (e.g. `https://your-app.vercel.app`) and redeploy. This locks CORS to your frontend.
2. In **Google Cloud Console → Credentials → your OAuth client → Authorized JavaScript
   origins**, add your Vercel URL. Otherwise Google sign-in will error. (Email/password
   login works without this.)

---

## 4. Verify live

- Open the Vercel URL → register a learner → do a Practice question (confirms DB + LLM).
- Log in on the **Admin** tab with the seeded admin email + `SEED_PASSWORD`.
- Start a Mock interview in **Chrome/Edge** (speech + camera required) to confirm the
  voice pipeline; ElevenLabs plays if in quota, otherwise it falls back to the browser voice.

---

## Notes & gotchas

- **Free tiers sleep / have quotas.** Railway free usage is limited; ElevenLabs free
  tier has a monthly character cap (interviews fall back to the browser voice when it's hit).
- **Migrations run on every backend boot** (`prisma migrate deploy`) — safe and idempotent.
- **Re-running the seed is safe** — it skips questions/tracks if already present and just
  re-upserts the role accounts.
- **Costs:** Groq/Gemini free tiers cover light use; watch LLM + ElevenLabs usage as real
  traffic grows.
