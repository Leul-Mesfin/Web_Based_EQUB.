/**
 * Vite build for the React front end (client/). `npm run build` writes the production
 * bundle to client/dist, which the Express server serves. `npm run dev:client` starts the
 * Vite dev server on port 5173 and forwards /api to the Express server on port 3000.
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: 'client',
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000',
      '/locales': 'http://localhost:3000',
    },
  },
});
