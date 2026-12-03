# QUAD AI Internal Chess Championship 2026

Official tournament management platform for the **QUAD AI Internal Chess Championship** (16 players, 4 groups of 4, 24 round-robin matches, 8-player knockout bracket, live standings, and printable PDF/CSV report exports).

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7
- **Backend API:** Express (`server.ts`, adapted for Vercel via `api/index.ts`)
- **Database, Auth & Realtime:** Supabase (PostgreSQL, Row Level Security, Supabase Auth, Realtime subscriptions)
- **Exports:** `jspdf` & `jspdf-autotable` (7 printable PDF reports + Champion Certificate) and RFC 4180 CSV exports

---

## 1. Environment Configuration

Copy `.env.example` to `.env` for local development (never commit `.env` or real keys):

```bash
cp .env.example .env
```

### Required Variables

| Variable | Scope | Description |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Public (Browser) | Your Supabase project URL (`https://<project-ref>.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Public (Browser) | Your Supabase `anon` public key |
| `SUPABASE_URL` | Private (Server) | Same Supabase project URL for the Express backend |
| `SUPABASE_SERVICE_ROLE_KEY` | **Private (Server Only)** | Supabase `service_role` key. **Never** prefix with `VITE_` or expose to the browser |
| `VITE_TOURNAMENT_START_DATE` | Optional (Browser) | ISO 8601 date string override (e.g. `2026-06-15T09:00:00Z`) |
| `VITE_TOURNAMENT_VENUE` | Optional (Browser) | Venue label override |
| `PORT` | Optional (Server) | Local Express port (defaults to `3000`) |

> **Security Note:** `.gitignore` ignores all `.env*` files except `.env.example`. `SUPABASE_SERVICE_ROLE_KEY` is only loaded server-side in `src/server/supabaseAdmin.ts`.

---

## 2. SQL Migrations (Supabase)

Apply the migrations in `supabase/migrations/` **in exact numerical order** using the Supabase Dashboard **SQL Editor** (or `supabase db push` if using the Supabase CLI):

1. `supabase/migrations/0001_extensions_and_types.sql` — Extensions and PostgreSQL enum types (`user_role`, `tournament_status`, `group_code`, `match_status`, `match_outcome`, `verification_status`, `knockout_stage`, etc.)
2. `supabase/migrations/0002_profiles_and_tournaments.sql` — `profiles` and `tournaments` tables + constraints
3. `supabase/migrations/0003_players_groups_and_assignments.sql` — `players`, `groups`, `group_players` tables + unique slot/student/group constraints
4. `supabase/migrations/0004_matches_and_results.sql` — `matches` and `match_results` tables + duplicate-pairing and single-verified-result indexes
5. `supabase/migrations/0005_standings_and_knockout.sql` — `standings` and `knockout_matches` tables
6. `supabase/migrations/0006_announcements_and_audit_logs.sql` — `announcements` and `audit_logs` tables
7. `supabase/migrations/0007_rls_and_server_functions.sql` — Enables Row Level Security (RLS) on all 11 tables and defines public read vs admin/arbiter write policies
8. `supabase/migrations/0008_realtime_publication.sql` — Adds tournament tables to the `supabase_realtime` publication

### Row Level Security (RLS) Highlights

- **RLS is enabled on all 11 tables.**
- Public (`anon`) clients can only read published/verified state (`match_results_verified_public_read` restricts reads to `verification_status = 'verified'`; `announcements_published_public_read` restricts reads to `is_published = true`).
- Unverified drafts, rejected results, and `audit_logs` are never exposed to public queries.
- All structural mutations (player slots, groups, fixture generation, tournament settings, announcements) require `role = 'admin'` and `is_active = true` via server-side JWT verification (`src/server/authMiddleware.ts`). Arbiters (`role = 'arbiter'`) are permitted on match officiating routes.

---

## 3. Admin & Arbiter Account Setup

Admin and arbiter access is backed by Supabase Auth + `public.profiles`:

1. In the **Supabase Dashboard**, go to **Authentication → Users** and click **Add user → Create new user** with an email and strong password. Copy the new user's **UUID**.
2. Open the **SQL Editor** and insert (or update) their profile row with `role = 'admin'` (or `'arbiter'`):

```sql
INSERT INTO public.profiles (id, email, full_name, role, is_active)
VALUES (
  '<USER_UUID_FROM_SUPABASE_AUTH>',
  'admin@example.com',
  'Tournament Administrator',
  'admin',
  true
)
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    is_active = true;
```

3. Navigate to `/admin-login` in the app and sign in with that email and password.
4. Once signed in, use the **Settings** tab in `/admin` to initialize the tournament record, then manage players, groups, fixtures, results, and **Reports & Exports**.

---

## 4. Local Development & Verification

```bash
# Install dependencies
npm install --legacy-peer-deps

# Typecheck (TypeScript)
npm run lint

# Run unit & end-to-end tournament flow tests
npm test

# Build production frontend bundle
npm run build

# Start local full-stack server (Vite middleware + Express API)
npm run dev
```

---

## 5. Deploying to Vercel

This repository is pre-configured for Vercel with:
- `vercel.json`: Routes `/api/*` to the serverless Express handler and rewrites all other paths to `/index.html` for React Router SPA navigation, with security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).
- `api/index.ts`: Serverless entrypoint wrapping `createApp({ skipViteMiddleware: true })` from `server.ts`.

### Steps

1. Push this repository to GitHub (see Section 6).
2. In **Vercel**, click **Add New → Project** and import your GitHub repository.
3. Keep the detected **Build Command** (`npm run build`) and **Output Directory** (`dist`).
4. Add the environment variables from `.env.example` in **Vercel → Project Settings → Environment Variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - *(Optional)* `VITE_TOURNAMENT_START_DATE`, `VITE_TOURNAMENT_VENUE`
5. Click **Deploy**.
6. **Verify the live deployment URL** after the build completes:
   - Visit `https://<your-app>.vercel.app/api/health` and confirm `{ "ok": true, "supabaseConfigured": true }`.
   - Visit `/`, `/players`, `/fixtures`, `/leaderboard`, `/knockout`, and `/admin-login` to confirm SPA routing, database reads, and admin authentication work end-to-end.

---

## 6. Pushing to GitHub

Before pushing, verify `.env` is **not** staged (`git status` should never list `.env` or any file containing real API keys):

```bash
git init
git add .
git status
git commit -m "Prepare QUAD AI Chess Championship for production deployment"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```
