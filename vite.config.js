import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { linkReader } from './server/vitePlugin.js';

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), linkReader()],
  // The preview build is hosted under an unknown path, so its assets load relatively.
  base: mode === 'preview' ? './' : '/',
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: { chunkSizeWarningLimit: 1200 },
  test: { environment: 'happy-dom', include: ['tests/**/*.test.js'] },
}));
