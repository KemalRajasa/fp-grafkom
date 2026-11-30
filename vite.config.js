import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  // three.js sendiri ~700 kB; peringatan ukuran chunk default (500 kB) tidak berguna di sini.
  build: { chunkSizeWarningLimit: 1500 },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    passWithNoTests: true,
  },
});
