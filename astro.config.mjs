// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// https://astro.build/config
export default defineConfig({
  // Pages built ahead of time (the home page, /app/*) take their absolute URLs from this:
  // without it their canonical, og:url and JSON-LD said http://localhost:4321 (2026-12-01).
  // Pages rendered per request still use the address they were asked for.
  site: 'https://buzbo.com',
  adapter: cloudflare(),
  // Built assets live under /assets/ instead of the default /_astro/.
  build: { assets: 'assets' },
  vite: {
    plugins: [tailwindcss()],
    environments: {
      // Hash-only names for browser chunks, so no file is named after a .astro component.
      client: {
        build: {
          rollupOptions: {
            output: {
              entryFileNames: 'assets/[hash].js',
              chunkFileNames: 'assets/[hash].js',
              assetFileNames: 'assets/[hash][extname]',
            },
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
  },
});
