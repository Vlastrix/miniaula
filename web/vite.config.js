import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '..', '');
  return {
    plugins: [react(), tailwindcss()],
    envDir: '..',
    server: { port: 5173, proxy: { '/api': env.VITE_PROXY_TARGET || 'http://localhost:3000' } },
  };
});
