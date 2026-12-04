import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      ...(process.env.VITE_PROXY_TO_WRANGLER === 'true'
        ? {
            proxy: {
              '/api': {
                target: 'http://127.0.0.1:8787',
                changeOrigin: true,
              },
            },
          }
        : {}),
      hmr: false,
      watch: {
        ignored: [
          '**/maxora_db.json',
          '**/*.json',
          '**/dist/**',
          '**/maxora-admin/**',
          '**/*.log',
          '**/*.tar.gz',
          '**/*.zip',
        ],
      },
    },
    esbuild: {
      legalComments: 'none',
      drop: ['debugger'],
    },
    build: {
      target: 'es2020',
      minify: 'esbuild',
      cssMinify: true,
      cssCodeSplit: true,
      reportCompressedSize: false,
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('userProducts.json')) {
              return 'catalog-data';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('node_modules/motion')) {
              return 'vendor-motion';
            }
            if (id.includes('node_modules/xlsx')) {
              return 'vendor-xlsx';
            }
            if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
              return 'vendor-react';
            }
          },
        },
      },
    },
  };
});
