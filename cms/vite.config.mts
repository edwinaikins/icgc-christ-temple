import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Admin dashboard. In dev, Vite serves it on :5174 and proxies the API.
// In production it's built to dist/admin and served by the Express server.
export default defineConfig({
  root: 'admin',
  plugins: [react(), tailwindcss()],
  build: { outDir: '../dist/admin', emptyOutDir: true },
  server: {
    port: 5174,
    fs: { allow: ['..', '../..'] },
    proxy: { '/api': 'http://127.0.0.1:3100', '/uploads': 'http://127.0.0.1:3100' },
  },
});
