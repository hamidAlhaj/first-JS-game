# Google accounts + cloud save (حساب غوغل والحفظ على السيرفر)

Signing in is optional: without an account the game keeps saving on the device. Signed in, the save
(gold, unlocked levels, best times, achievements, shop upgrades) lives on our server and follows the
player to any device. Two devices never undo each other: the server merges (most progress wins; the
gold of the save changed last).

| Part | Where |
|---|---|
| Button "Sign in with Google" | main menu, top-left (`apps/client/src/scenes/MenuScene.ts`) |
| Client logic (sign-in, push/pull) | `apps/client/src/platform/Account.ts` (plugin `@capgo/capacitor-social-login`) |
| Merge rule | `packages/shared/src/types/SaveData.ts` → `mergeSaves` |
| Server (NestJS + Prisma + PostgreSQL) | `apps/api` — `POST /auth/google`, `GET /save`, `PUT /save` |

Nothing secret is in the repo. The Google **client IDs are public** by design; the server's
`JWT_SECRET` and the database password live only in the hosting's settings.

## What YOU must do (once) — الخطوات اللي لازم تعملها إنت

### 1. Google Cloud (console.cloud.google.com)
1. Create a project → **APIs & Services → OAuth consent screen**: app name "Alaa", your email, publish it (External).
2. **Credentials → Create credentials → OAuth client ID → Web application**. Copy its **Client ID**
   (`…apps.googleusercontent.com`). This is `VITE_GOOGLE_WEB_CLIENT_ID` and goes in `GOOGLE_CLIENT_IDS`.
   Authorized JavaScript origins: your web address (e.g. `https://alaa.example.com`) and `http://localhost:5173`.
3. **Create another OAuth client ID → Android**: package name **`com.alaa.game`**, and the **SHA-1** of the
   key that signs the APK (step 3 below). No need to copy this id anywhere.

### 2. The server (any host with Node 22 + PostgreSQL: Render, Railway, Fly.io…)
- Root directory `apps/api`. Build: `pnpm install && pnpm --filter @alaa/api build`. Start: `pnpm --filter @alaa/api start`.
- Create the tables once: `pnpm --filter @alaa/api db:push`.
- Environment variables:
  - `DATABASE_URL` — the PostgreSQL URL the host gives you
  - `GOOGLE_CLIENT_IDS` — the Web client ID (comma-separate if more)
  - `JWT_SECRET` — 40+ random characters (never share it)
  - `CORS_ORIGINS` — your web game address(es), comma separated (the APK works without this)
  - `PORT` — usually set by the host
- Test without a database or Google: `pnpm --filter @alaa/api build && pnpm --filter @alaa/api test`.

### 3. A fixed signing key for the APK (Google checks its SHA-1)
GitHub makes a new random debug key on every build, so the SHA-1 would change. Make one key once:
```
keytool -genkeypair -v -keystore debug.keystore -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US"
keytool -list -v -keystore debug.keystore -storepass android
```
- Put the **SHA1** line in the Android OAuth client (step 1.3).
- Base64 it (`[Convert]::ToBase64String([IO.File]::ReadAllBytes("debug.keystore"))` in PowerShell) and save it as
  the GitHub **secret** `ANDROID_DEBUG_KEYSTORE_BASE64` (repo → Settings → Secrets and variables → Actions).

### 4. Tell the game where things are (GitHub → Settings → Secrets and variables → Actions → **Variables**)
- `VITE_API_URL` = your server address (e.g. `https://alaa-api.onrender.com`)
- `VITE_GOOGLE_WEB_CLIENT_ID` = the Web client ID

The next push builds an APK with the button working. For local testing put the same two values in
`apps/client/.env.local` (not committed).

Until these steps are done the button says "Google sign-in is not set up in this build yet" and the game
works exactly as before.

## Phase 2 note
Same server, same `User` table: the multiplayer server (Colyseus) can trust our session token to know who
is playing. Save shape = `SaveData` (shared), validated with `sanitizeSave` on every write.
