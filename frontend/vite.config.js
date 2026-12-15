import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

export default defineConfig({
  root: resolve(__dirname, '..'),
  publicDir: resolve(__dirname, 'public'),
  resolve: {
    alias: {
      react: resolve(__dirname, 'node_modules/react'),
      'react-dom': resolve(__dirname, 'node_modules/react-dom'),
      'react/jsx-runtime': resolve(__dirname, 'node_modules/react/jsx-runtime.js'),
    },
  },
  plugins: [react()],
  build: {
    outDir: 'frontend/dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: resolve(__dirname, '..', 'index.html'),
        login: resolve(__dirname, '..', 'login.html'),
        room: resolve(__dirname, '..', 'coba baru lagi.html'),
        examination: resolve(__dirname, '..', 'pemeriksaan-awal.html'),
        resuscitation: resolve(__dirname, '..', 'resusitasi.html'),
        queue: resolve(__dirname, '..', 'antrian-igd.html'),
        queueDisplay: resolve(__dirname, '..', 'nomor-antrian.html'),
        handoff: resolve(__dirname, '..', 'panggilan-serah-terima.html'),
        morningReport: resolve(__dirname, '..', 'morning-report.html'),
        reports: resolve(__dirname, 'index.html'),
      },
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
});
