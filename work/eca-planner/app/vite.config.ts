import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import prefixer from 'postcss-prefix-selector';

// App styles apply inside the planner and inside its portal on <body> (bottom sheets that must sit above the site header).
const ROOT = ':is(#hs-eca-planner, #hs-eca-planner-portal)';
export default defineConfig({
  base: process.env.HS_BASE ?? '/hs-mockups/eca-planner/',
  // Plugin builds must not copy the parent app's public/ files (favicon, robots.txt, Cloudflare _headers).
  publicDir: process.env.HS_NO_PUBLIC ? false : 'public',
  define: { 'process.env.NODE_ENV': '"production"' },
  css: {
    postcss: {
      plugins: [prefixer({
        prefix: ROOT,
        transform(prefix, selector, prefixed) {
          if (selector === ':root' || selector === 'html' || selector === 'body') return prefix;
          if (selector.startsWith('html ') || selector.startsWith('body ')) return `${prefix} ${selector.replace(/^(html|body)\s+/, '')}`;
          if (selector === '*') return `${prefix}, ${prefix} *`;
          return prefixed;
        },
      })],
    },
  },
  build: {
    outDir: process.env.HS_OUT,
    sourcemap: false,
    emptyOutDir: true,
    cssCodeSplit: false,
    rollupOptions: {
      input: process.env.HS_ENTRY ?? 'src/main.tsx',
      output: { entryFileNames: 'eca-planner.js', assetFileNames: 'eca-planner[extname]', format: 'es', inlineDynamicImports: true },
    },
  },
  plugins: [react()],
});
