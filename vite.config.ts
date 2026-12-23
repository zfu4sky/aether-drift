import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative base path so the built site works cleanly on GitHub Pages
  // project subpaths (e.g. https://<user>.github.io/<repo>/) and locally.
  base: './',
  server: {
    port: 5173,
    open: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
