import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Android app wrapper (Capacitor). The web build in `dist/` is copied into the app by
 * `pnpm android:sync`. Landscape lock, immersive full screen and keep-screen-on are set
 * natively (AndroidManifest.xml / MainActivity.java). See docs/BUILD.md.
 */
const config: CapacitorConfig = {
  appId: 'com.alaa.game',
  appName: 'Alaa',
  webDir: 'dist',
  android: {
    // Game input: don't let the WebView zoom or show overscroll glow.
    allowMixedContent: false,
    backgroundColor: '#0b0b12',
  },
};

export default config;
