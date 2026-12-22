/**
 * Browser tests of the production bundle. They live in e2e/, apart from the unit tests of tests/.
 */
import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
// Not dist/, which another build may be writing at the same time.
const OUTPUT = 'node_modules/.tmp/e2e';
const isCI = !!process.env.CI;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  // A test that needs the retry is reported as flaky.
  retries: isCI ? 1 : 0,
  workers: isCI ? 2 : 4,
  reporter: isCI ? [['list'], ['github'], ['html', { open: 'never' }]] : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1400, height: 900 } } },
    // The size does not change whether a page opens, so the pages are only opened once.
    { name: 'phone', use: { ...devices['Pixel 7'] }, testIgnore: 'pages.spec.ts' },
  ],
  webServer: {
    command: `vite build --logLevel error --outDir ${OUTPUT} && vite preview --outDir ${OUTPUT} --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    timeout: 120_000,
    // Never test whatever else is using the port.
    reuseExistingServer: false,
  },
});
