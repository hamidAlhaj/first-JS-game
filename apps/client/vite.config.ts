import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base so the same build works on Vercel/Netlify and inside Capacitor.
  base: './',
  server: { port: 5173, host: true },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2000,
  },
});
