import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('three/examples') || id.includes('three-stdlib')) return 'three-extras';
          if (id.includes('three')) return 'three-core';
          if (id.includes('@react-three/fiber') || id.includes('@react-three/drei')) return 'r3f-vendor';
          if (id.includes('socket.io-client') || id.includes('engine.io-client')) return 'network-vendor';
          if (id.includes('react-dom') || id.includes('react/')) return 'react-vendor';
          if (id.includes('lucide-react')) return 'icons-vendor';
        }
      }
    }
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true
      },
      '/socket.io': {
        target: 'http://localhost:5000',
        ws: true
      }
    }
  }
});
