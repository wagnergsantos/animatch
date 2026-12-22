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
    minify: true,
    cssCodeSplit: true,
    sourcemap: false,
    chunkSizeWarningLimit: 500,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-react',
              test: /node_modules[/\\](?:react|react-dom|scheduler)[/\\]/,
              priority: 30,
            },
            {
              name: 'vendor-i18n',
              test: /node_modules[/\\](?:i18next|react-i18next)[/\\]/,
              priority: 25,
            },
            {
              name: 'vendor-supabase',
              test: /node_modules[/\\]@supabase[/\\]/,
              priority: 25,
            },
            {
              name: 'feature-recommender',
              test: /[/\\]src[/\\]logic[/\\](?:recommender|ensemble|similarity|diversity|analytics|statistics|streaming|wrappedGenerator)\.js$/,
              priority: 20,
            },
            {
              name: 'feature-auth-cache',
              test: /[/\\]src[/\\](?:auth[/\\](?:AuthContext\.jsx|session\.js)|cache[/\\](?:apiCache|idbCache|cloudListSync)\.js)$/,
              priority: 20,
            },
            {
              name: 'feature-api',
              test: /[/\\]src[/\\]api[/\\](?:providers[/\\](?:anilist|kitsu|mal)|errors|index)\.js$/,
              priority: 20,
            },
          ],
        },
        chunkFileNames: 'assets/js/[name]-[hash].js',
        entryFileNames: 'assets/js/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          const assetName = assetInfo.names?.[0] ?? assetInfo.name ?? '';
          const info = assetName.split('.');
          const ext = info[info.length - 1];
          if (/\.(png|jpe?g|gif|svg|webp|avif)$/.test(assetName)) {
            return `assets/images/[name]-[hash].${ext}`;
          }
          if (/\.(woff2?|eot|ttf|otf)$/.test(assetName)) {
            return `assets/fonts/[name]-[hash].${ext}`;
          }
          if (/\.css$/.test(assetName)) {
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

