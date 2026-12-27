import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],

  define: {
    'import.meta.env.CLIENT_API_URL': JSON.stringify(
      process.env.CLIENT_API_URL
    )
  },
  build: {
    target: 'es2020',
    sourcemap: true,
    chunkSizeWarningLimit: 1000
  },

  server: {
    host: '0.0.0.0',
    port: 5173,

    proxy: {
      '/api': {
        target: 'https://nexus-game-hub.onrender.com',
        changeOrigin: true
      },

      '/socket.io': {
        target: 'https://nexus-game-hub.onrender.com',
        changeOrigin: true,
        ws: true
      }
    }
  }
});