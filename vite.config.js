import fs from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { DEFAULT_SITE_URL, getSiteUrl } from './shared/siteConfig.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const siteUrlPlugin = (siteUrl) => ({
  name: 'animatch-site-url',
  transformIndexHtml: {
    order: 'pre',
    handler(html) {
      return html.replace(/%VITE_SITE_URL%/g, siteUrl);
    },
  },
  writeBundle() {
    const distDir = resolve(__dirname, 'dist');
    for (const file of ['robots.txt', 'sitemap.xml']) {
      const filePath = resolve(distDir, file);
      if (!fs.existsSync(filePath)) continue;
      const content = fs.readFileSync(filePath, 'utf-8');
      const updated = content.replaceAll(DEFAULT_SITE_URL, siteUrl);
      if (updated !== content) {
        fs.writeFileSync(filePath, updated, 'utf-8');
      }
    }
  },
});

const swVersionPlugin = () => ({
  name: 'animatch-sw-version',
  writeBundle() {
    const swPath = resolve(__dirname, 'dist', 'sw.js');
    if (!fs.existsSync(swPath)) return;
    const cacheName = `animatch-${Date.now()}`;
    const content = fs.readFileSync(swPath, 'utf-8');
    fs.writeFileSync(swPath, content.replace(/__CACHE_NAME__/g, cacheName), 'utf-8');
  },
});

const createApiProxy = (siteUrl) => ({
  target: siteUrl,
  changeOrigin: true,
  configure: (proxy) => {
    proxy.on('proxyReq', (proxyReq) => {
      proxyReq.setHeader('Origin', siteUrl);
      proxyReq.setHeader('Referer', `${siteUrl}/`);
    });
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const siteUrl = getSiteUrl({ ...process.env, ...env });

  return {
  base: '/',
  plugins: [react(), siteUrlPlugin(siteUrl), swVersionPlugin()],
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: {
      '@': resolve(__dirname, 'src'),
      '@api': resolve(__dirname, 'src/api'),
      '@auth': resolve(__dirname, 'src/auth'),
      '@cache': resolve(__dirname, 'src/cache'),
      '@components': resolve(__dirname, 'src/components'),
      '@hooks': resolve(__dirname, 'src/hooks'),
      '@lib': resolve(__dirname, 'src/lib'),
      '@locales': resolve(__dirname, 'src/locales'),
      '@logic': resolve(__dirname, 'src/logic'),
    },
  },
  css: {
    modules: {
      generateScopedName: '[name]__[local]___[hash:base64:5]',
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    host: true,
    proxy: {
      '/anilist-api': {
        target: 'https://graphql.anilist.co',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/anilist-api/, ''),
      },
      '/api/translate': createApiProxy(siteUrl),
      '/api/mal-proxy': createApiProxy(siteUrl),
    },
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
  build: {
    target: 'es2022',
    minify: 'esbuild',
    cssCodeSplit: true,
    sourcemap: false,
    chunkSizeWarningLimit: 500,
    rollupOptions: {
      output: {
        manualChunks: {
          // Vendor libraries
          'vendor-react': ['react', 'react-dom'],
          'vendor-i18n': ['i18next', 'react-i18next'],
          'vendor-supabase': ['@supabase/supabase-js'],

          // Feature-based chunks (lazy loaded)
          'feature-recommender': [
            './src/logic/recommender.js',
            './src/logic/ensemble.js',
            './src/logic/similarity.js',
            './src/logic/diversity.js',
            './src/logic/analytics.js',
            './src/logic/statistics.js',
            './src/logic/streaming.js',
            './src/logic/wrappedGenerator.js',
          ],
          // Combine auth + cache to avoid circular dependency (AuthContext imports idbCache)
          'feature-auth-cache': [
            './src/auth/AuthContext.jsx',
            './src/auth/session.js',
            './src/cache/apiCache.js',
            './src/cache/idbCache.js',
            './src/cache/cloudListSync.js',
          ],
          'feature-api': [
            './src/api/providers/anilist.js',
            './src/api/providers/kitsu.js',
            './src/api/providers/mal.js',
            './src/api/errors.js',
            './src/api/index.js',
          ],
        },
        chunkFileNames: 'assets/js/[name]-[hash].js',
        entryFileNames: 'assets/js/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          const info = assetInfo.name.split('.');
          const ext = info[info.length - 1];
          if (/\.(png|jpe?g|gif|svg|webp|avif)$/.test(assetInfo.name)) {
            return `assets/images/[name]-[hash].${ext}`;
          }
          if (/\.(woff2?|eot|ttf|otf)$/.test(assetInfo.name)) {
            return `assets/fonts/[name]-[hash].${ext}`;
          }
          if (/\.css$/.test(assetInfo.name)) {
            return `assets/css/[name]-[hash].${ext}`;
          }
          return `assets/[ext]/[name]-[hash].${ext}`;
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test-setup.js',
    passWithNoTests: true,
    exclude: ['**/node_modules/**', '**/dist/**', 'e2e/**'],
  },
  };
});

