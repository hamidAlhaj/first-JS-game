# Building Alaa — web version and Android APK

All commands run from the repository root (`Alaa/`) unless a step says otherwise.

## 0. One-time setup

| You need | Version | Check with |
|---|---|---|
| Node.js | 22 or newer | `node --version` |
| pnpm | 10 | `pnpm --version` (install: `npm install -g pnpm`) |
| Android Studio (only for the APK) | Narwhal 2025.1 or newer — it bundles the **Java 21** that Capacitor 8 needs | Help → About |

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

## 2. Android APK

The Android app is a Capacitor wrapper around the same web build. The native project lives in
`apps/client/android/` (open *that* folder in Android Studio, not the repository root).

Already set up for you:
- app name **Alaa**, app id `com.alaa.game` (change it in `apps/client/capacitor.config.ts` **before** your first store upload — it can never change afterwards);
- **landscape only** (`sensorLandscape` in `AndroidManifest.xml`);
- **immersive full screen** — status and navigation bars hidden, swipe from the edge to show them briefly (`MainActivity.java`);
- **screen stays on** while the app is open (`MainActivity.java`);
- uses the space next to camera notches;
- **back button**: pauses / resumes a run, goes back to the menu from other screens, exits from the main menu;
- the run pauses when the app goes to the background;
- placeholder launcher icon and splash screen (regenerate with `python art-source/tools/make_android_assets.py`, or replace in Android Studio: right-click `app` → **New → Image Asset**).

### Step by step

1. **Build the web game and copy it into the Android project** (do this every time you change the game):

   ```powershell
   pnpm --filter @alaa/client android:sync
   ```

2. **Open the Android project in Android Studio:**

   ```powershell
   pnpm --filter @alaa/client android:open
   ```

   (or in Android Studio: **File → Open** → choose `apps/client/android`).
   The first open downloads Gradle and libraries — this can take several minutes. Wait until the
   bottom status bar says the Gradle sync finished.

3. **If Android Studio asks about the JDK:** *File → Settings → Build, Execution, Deployment → Build Tools → Gradle → Gradle JDK* → choose **jbr-21** (Embedded JDK). Capacitor 8 needs Java 21.

4. **Try it on a phone** (optional but recommended): enable *Developer options → USB debugging* on the phone, plug it in, pick it in the device list at the top, press **Run ▶**.

5. **Build an APK:** menu **Build → Build App Bundle(s) / APK(s) → Build APK(s)**.
   When it finishes, click **locate** in the popup. The file is
   `apps/client/android/app/build/outputs/apk/debug/app-debug.apk`.
   You can copy this file to any Android phone (7.0 or newer) and install it
   (the phone will ask to allow installing from this source).

6. **Release build (for sharing widely or Google Play):**
   1. **Build → Generate Signed App Bundle / APK…**
   2. Choose **APK** (for direct install) or **Android App Bundle** (required by Google Play).
   3. **Create new…** keystore — save the `.jks` file and both passwords somewhere safe and
      **never commit them** (`.gitignore` already ignores `*.jks` and `*.keystore`). Losing the key
      means you can never update the app on Google Play.
   4. Pick **release**, finish. The output path is shown when it's done
      (`apps/client/android/app/release/`).

### Command-line build (optional)

With Java 21 on your PATH (or `JAVA_HOME` pointing at Android Studio's `jbr` folder) and the
Android SDK installed:

```powershell
pnpm --filter @alaa/client android:sync
```

```powershell
cd apps/client/android; .\gradlew.bat assembleDebug
```

### Changing the game after the app exists

Only step 1 (`android:sync`) and step 5 are needed again. Don't edit files in
`android/app/src/main/assets/public/` — they are overwritten by every sync.

---

## 3. Swapping placeholder art and sounds

- **Sprites:** drop the PNG into `apps/client/public/assets/<path from the manifest>` and set
  `useFile: true` on that entry in `apps/client/src/assets/manifest.ts` (see `docs/ART_SPEC.md`).
- **Sounds:** add a `file` path (under `public/assets/`) to the entry in
  `apps/client/src/audio/soundBank.ts`; entries without a file stay synthesized.
- **Boss sprite:** re-cut from your source art with `python art-source/tools/cutout_boss.py 96 box`.
