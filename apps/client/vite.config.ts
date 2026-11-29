import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base so the same build works on Vercel/Netlify (any path) and inside Capacitor.
  base: './',
  server: { port: 5173, host: true },
  build: {
    target: 'es2022',
    // Hashed JS/CSS go to /static (safe to cache forever). /assets keeps the game art from
    // public/assets with stable names, so it must not be cached as immutable.
    assetsDir: 'static',
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        // Phaser in its own chunk: game updates don't force players to re-download the engine.
        // The rex joystick plugin must stay in the main chunk: it reads the global `Phaser`
        // set by src/phaserGlobal.ts, and only inside one chunk is that import order kept.
        manualChunks(id: string) {
          if (id.includes('phaser3-rex-plugins')) return undefined;
          if (id.includes('node_modules/phaser/') || id.includes('node_modules/.pnpm/phaser@')) return 'phaser';
          return undefined;
        },
      },
    },
  },
});
