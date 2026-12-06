import { defineConfig, mergeConfig } from 'vite';
import { visualizer } from 'rollup-plugin-visualizer';
import { resolve } from 'path';
import baseConfig from './vite.config.js';

export default mergeConfig(
  baseConfig,
  defineConfig({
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
  })
);