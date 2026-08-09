/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

// Vite + Vitest configuration.
// `base: './'` keeps asset paths relative so the built `dist/` works when
// opened from any sub-path or static host (great for easy demos).
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
