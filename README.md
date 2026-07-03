# DA-System — Tool 5: Life OS Dashboard

Multi-user Life OS dashboard. React/Vite frontend on Vercel, FastAPI backend on Railway, Supabase (Postgres + Auth + RLS) for data.

Confirmed: `da-system.ai` root is already a Vercel-hosted Next.js project (Cloudflare DNS in front). This repo becomes a **second Vercel project**, reachable at `da-system.ai/lifeos` via a rewrite added to the root site's `vercel.json`.

## Repo layout

```
frontend/   Vite + React, deployed to Vercel, served at /lifeos
backend/    FastAPI, deployed to Railway, served at api.da-system.ai
supabase/   schema.sql (run once) + seed_donald.sql (run once, after signup)
```

## 1. Supabase (needs to be created — do this first)

1. Create a project at supabase.com (any region; Singapore if you want lowest latency for you).
2. SQL Editor → paste and run all of `supabase/schema.sql`.
3. Settings → API: copy `Project URL`, `anon public` key, `service_role` key.
4. Settings → API → JWT Settings: copy the `JWT Secret`.
5. Auth → Providers: email/password is on by default — leave magic link off for v1.
6. Auth → URL Configuration: set Site URL to `https://www.da-system.ai/lifeos` once deployed (placeholder is fine for now).

Give me these four values when ready: `SUPABASE_URL`, anon key, service role key, JWT secret.

## 2. GitHub

You said GitHub is already set up. Tell me the target repo (new or existing, org or personal) and I'll push this code — or if you'd rather push yourself:

```
cd da-system-tool5
git init
git add .
git commit -m "Tool 5: Life OS dashboard — initial build"
git remote add origin <your-repo-url>
git push -u origin main
```

## 3. Railway (backend)

1. New Project → Deploy from GitHub repo → select this repo, root directory `backend/`.
2. Railway auto-detects Python via `requirements.txt`; `Procfile` sets the start command.
3. Add all vars from `backend/.env.example` in Railway's Variables tab (real values, not the placeholders).
4. Settings → Networking → Generate Domain, or attach a custom domain `api.da-system.ai` (add a CNAME in Cloudflare pointing at the Railway-provided target).
5. Confirm `FRONTEND_ORIGIN=https://www.da-system.ai` (no trailing slash) — CORS will reject the frontend otherwise.

## 4. Vercel (frontend)

1. New Project → import this repo, root directory `frontend/`.
2. Framework preset: Vite. Build command `npm run build`, output dir `dist` (Vercel infers this).
3. Add env vars from `frontend/.env.example` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL=https://api.da-system.ai`).
4. Deploy. Note the `*.vercel.app` URL Vercel assigns — you need it for step 5.

### Wiring `/lifeos` into the root site

In the **root** `da-system.ai` Vercel project's `vercel.json` (not this repo — the existing Next.js site), add:

```json
{
  "rewrites": [
    { "source": "/lifeos/:path*", "destination": "https://<tool5-project>.vercel.app/:path*" }
  ]
}
```

Redeploy the root project after adding this. I don't have access to that repo — send me the path or add me as a collaborator if you want me to make this edit directly.

## 5. Whoop

1. Whoop developer dashboard → your "DA life OS" app → **regenerate the client secret** (the old one was exposed in a screenshot, treat it as compromised).
2. Set the app's redirect URI to exactly `https://api.da-system.ai/whoop/callback` (must match `WHOOP_REDIRECT_URI` in Railway env vars character-for-character).
3. Paste the new `WHOOP_CLIENT_ID` / `WHOOP_CLIENT_SECRET` into Railway.
4. App is capped at 10 test users until you submit for Whoop's approval — fine for you + a few testers; submit once the OAuth flow is proven end-to-end.

## 6. Notion

1. Create an internal integration at notion.so/my-integrations, copy the token into `NOTION_TOKEN`.
2. Share the target Notion page with that integration (Share → Invite → your integration name).
3. Copy the page ID (last segment of the page URL, the 32-char hex string) into `NOTION_PAGE_ID`.

## 7. Google Sheets

1. Create a service account in Google Cloud Console, enable the Sheets API, generate a JSON key.
2. Share the DA tracker sheet (`1FRtE5JcluG4ubNayOItahZdm9xbqHq-agnjyvzV0vis`) with the service account's email (viewer access).
3. Paste the JSON key content into `GOOGLE_SERVICE_ACCOUNT_JSON` in Railway (inline JSON string is fine).

## 8. Your (Donald's) admin account

1. Sign up normally through the deployed app.
2. Complete onboarding, selecting all 8 tracks.
3. In Supabase SQL editor, run `supabase/seed_donald.sql` with your real signup email substituted for `<his signup email>` in every statement — it promotes you to admin, sets your username, and overrides the `ai_career` track with the sharper milestones from your research docs.

## Local development

Backend:
```
cd backend
python -m venv .venv && .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env   # fill in values
uvicorn main:app --reload
```

Frontend:
```
cd frontend
npm install
cp .env.example .env   # fill in values, point VITE_API_BASE_URL at http://localhost:8000
npm run dev
```

## Notes on deviations from the original spec

- Added a `handle_new_user` trigger in `schema.sql` that auto-creates a `profiles` row when a new `auth.users` row appears (with `onboarded = false` by default). The spec's auth flow assumes a profile row exists immediately after signup to check `onboarded` — without this trigger nothing would create it.
- Added an `intel_cache` table (mentioned in spec section 12 but not in the section 2 schema block) to durably replace the old `localStorage` cache for the Intel tab.
