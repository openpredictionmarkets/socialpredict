import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const apiProxyTarget = process.env.VITE_API_PROXY_TARGET || 'http://backend:8080';

export default defineConfig(() => {
  return {
    server: {
      allowedHosts: [
        'frontend', // we need this to be able to access the app on localhost
        'localhost',
      ],
      proxy: {
        '/api': {
          target: apiProxyTarget,
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: 'build',
      commonjsOptions: { transformMixedEsModules: true },
      chunkSizeWarningLimit: 1000,
      rolldownOptions: {
        output: {
          // Libraries change less often than app code, so they get their own long-cached chunks.
          codeSplitting: {
            groups: [
              { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler|cookie|set-cookie-parser)[\\/]/, priority: 3 },
              { name: 'charts', test: /node_modules[\\/](recharts|@reduxjs|react-redux|redux|redux-thunk|immer|reselect|es-toolkit|decimal\.js-light|victory-vendor|d3-[^\\/]+|internmap|eventemitter3|tiny-invariant|use-sync-external-store|react-is|clsx)[\\/]/, priority: 2 },
              { name: 'query', test: /node_modules[\\/]@tanstack[\\/]/, priority: 1 },
            ],
          },
          entryFileNames: 'assets/[name]-[hash].js',
          chunkFileNames: 'assets/[name]-[hash].js',
          assetFileNames: (assetInfo) => {
            if (assetInfo.name && assetInfo.name.endsWith('.css')) {
              return 'assets/[name]-[hash][extname]';
            }
            return 'assets/[name]-[hash][extname]';
          },
        },
      },
    },
    plugins: [react()],
    css: {
      target: 'async', // or 'defer' for older browsers
    },
  };
});
