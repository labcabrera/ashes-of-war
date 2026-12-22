import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    // @asciidoctor/core (Opal runtime) references the Node.js `global` variable;
    // this polyfill makes it available in the browser context.
    global: 'globalThis',
  },
  optimizeDeps: {
    include: ['@asciidoctor/core'],
  },
  test: {
    // e2e/ holds the browser tests, which Playwright runs.
    include: ['tests/**/*.test.{ts,tsx}'],
    globals: true,
    environment: 'jsdom',
    // Role queries over the large tables take several seconds on the CI machine.
    testTimeout: 15_000,
    setupFiles: './src/test-setup.ts',
    // Node's own localStorage global would hide the one provided by jsdom.
    execArgv: ['--no-experimental-webstorage'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
    },
  },
});
