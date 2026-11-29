import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // shared/ (content types + defaults) lives one level up, next to cms/.
  server: { fs: { allow: ['..'] } },
});
