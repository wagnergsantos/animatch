import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, mergeConfig } from 'vite';
import { visualizer } from 'rollup-plugin-visualizer';
import baseConfig from './vite.config.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig((env) => {
  const resolvedBase = typeof baseConfig === 'function' ? baseConfig(env) : baseConfig;
  return mergeConfig(resolvedBase, {
    plugins: [
      visualizer({
        filename: resolve(__dirname, 'dist/stats.html'),
        open: false,
        gzipSize: true,
        brotliSize: true,
        template: 'treemap', // Options: 'treemap', 'sunburst', 'network', 'raw-data'
        projectRoot: __dirname,
      }),
    ],
    build: {
      // Ensure stats.html is generated in dist/
      manifest: true,
    },
  });
});