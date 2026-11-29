# Building Alaa — web version and Android APK

All commands run from the repository root (`Alaa/`) unless a step says otherwise.

## 0. One-time setup

| You need | Version | Check with |
|---|---|---|
| Node.js | 22 or newer | `node --version` |
| pnpm | 10 | `pnpm --version` (install: `npm install -g pnpm`) |

Then install the project's packages once:

```powershell
pnpm install
```

---

## 1. Web version

### Build and try it locally

```powershell
pnpm build
```

The finished site is in `apps/client/dist/` (an `index.html`, hashed code in `static/`, game art in `assets/`).
To play the production build on your PC:

```powershell
pnpm preview
```

Open the address it prints (usually http://localhost:4173).
Debug keys (F1/F2/F4) are switched off in this build; F3 (performance overlay) still works.

### Deploy on Vercel (recommended, free)

1. Push the repository to GitHub.
2. On https://vercel.com → **Add New… → Project** → import the repository.
3. Leave **Root Directory** as the repository root. Vercel reads `vercel.json`, which already sets:
   - install: `pnpm install --frozen-lockfile`
   - build: `pnpm --filter @alaa/client build`
   - output: `apps/client/dist`
4. Click **Deploy**. Every push to the main branch redeploys automatically.

### Or deploy on Netlify

1. On https://app.netlify.com → **Add new site → Import an existing project** → pick the repository.
2. Netlify reads `netlify.toml` (build command, publish folder `apps/client/dist`, Node 22). Click **Deploy**.

Both configs cache the hashed code in `/static` forever and the art in `/assets` for one hour,
so replacing a PNG shows up quickly.

---

## 2. Android APK — built for you by GitHub (main way)

You don't need Android Studio or Java. Every push to the `main` branch makes GitHub build the APK
on its own servers with `.github/workflows/android.yml`:

1. installs pnpm + Node 22 and the project's packages,
2. sets up Java 21 (Temurin) and uses the Android SDK that GitHub's build machines already have,
3. builds the web game and copies it into the Android project (`pnpm --filter @alaa/client android:sync`),
4. builds a debug APK (`./gradlew assembleDebug` in `apps/client/android`),
5. attaches `app-debug.apk` to the run as an artifact named **alaa-apk** (kept 30 days).

A build takes roughly 5–10 minutes (the first one is the slowest; later ones reuse caches).

### Watch the build and download the APK

1. Open the repository on GitHub: https://github.com/hamidAlhaj/first-JS-game
2. Click the **Actions** tab (top of the page, between *Pull requests* and *Projects*).
3. In the left sidebar click **Android APK**. The list shows one run per push, newest at the top,
   named after the commit message.
   - Yellow circle = running, green check = done, red cross = failed.
4. Click the newest run. To watch it live, click the **build-apk** job — each step expands to show its log.
5. When the run has a green check, scroll down on the run's **Summary** page to **Artifacts** and click
   **alaa-apk**. This downloads `alaa-apk.zip` (you must be signed in to GitHub).
6. Unzip it — inside is **app-debug.apk**.

### Install it on a phone

- Copy `app-debug.apk` to the phone (USB, Google Drive, e-mail to yourself…) and tap it.
- Android asks to allow installing apps from that source (Files / Drive / browser) → allow → **Install**.
- Works on Android 7.0 and newer. Each new debug APK installs over the previous one; your saved progress stays.
- Play Protect may warn that the app is from an unknown developer — that's normal for a debug build: tap
  **More details → Install anyway**.

### Build again without changing code

**Actions → Android APK → Run workflow** (button on the right) **→ Run workflow**.

### If a run fails

Open the failed run → click **build-apk** → the step with the red cross shows the error at the bottom
of its log. Copy that text into Claude.

### What the app already does

- app name **Alaa**, app id `com.alaa.game` (change it in `apps/client/capacitor.config.ts` **before** your
  first Google Play upload — it can never change afterwards);
- **landscape only**, **immersive full screen** (status/navigation bars hidden, swipe from the edge to
  show them briefly), **screen stays on**, uses the space next to camera notches;
- **back button**: pauses / resumes a run, goes back to the menu from other screens, exits from the main menu;
- the run pauses when the app goes to the background;
- placeholder launcher icon and splash screen (regenerate with `python art-source/tools/make_android_assets.py`).

### Google Play / release builds (later)

The workflow makes a **debug** APK: fine for testing and sharing with friends, not for Google Play.
A release build needs a signing key (keystore) stored as GitHub *Secrets*; ask Claude to extend the
workflow when you get there. Never commit a keystore (`.gitignore` already blocks `*.jks` / `*.keystore`).

### Alternative: build on your own PC (optional)

Only if you ever want it: install Android Studio (it brings Java 21), then

```powershell
pnpm --filter @alaa/client android:sync
```

```powershell
pnpm --filter @alaa/client android:open
```

and use **Build → Build App Bundle(s) / APK(s) → Build APK(s)**. Don't edit
`android/app/src/main/assets/public/` — it is overwritten by every sync.

---

## 3. Swapping placeholder art and sounds

- **Sprites:** drop the PNG into `apps/client/public/assets/<path from the manifest>` and set
  `useFile: true` on that entry in `apps/client/src/assets/manifest.ts` (see `docs/ART_SPEC.md`).
- **Sounds:** add a `file` path (under `public/assets/`) to the entry in
  `apps/client/src/audio/soundBank.ts`; entries without a file stay synthesized.
- **Boss sprite:** re-cut from your source art with `python art-source/tools/cutout_boss.py 96 box`.
