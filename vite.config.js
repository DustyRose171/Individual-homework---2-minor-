import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:3001',
    },
    watch: {
      ignored: [
        '**/.tmp/**',
        '**/.build-tmp/**',
        '**/.npm-cache/**',
        '**/.tools/**',
        '**/dist/**',
        '**/screenshots/**',
        '**/*.db',
        '**/*.db-wal',
        '**/*.db-shm',
        '**/*.zip',
        '**/*.tmpdir/**',
        '**/*.tmp',
      ],
    },
  },
});
