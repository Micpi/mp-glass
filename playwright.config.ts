import { defineConfig } from '@playwright/test';
const ci = !!process.env.CI;
export default defineConfig({
  testDir: 'tests/browser',
  webServer: { command: 'npm run dev -- --port 5178', url: 'http://127.0.0.1:5178', reuseExistingServer: false },
  // On GitHub a failed test runs once more: a passing incident is reported as « flaky », a real defect fails twice.
  // The first attempt is the one recorded, since the second one has every chance to pass and would tell nothing.
  // Actions and console only: page snapshots doubled the length of the suite and made other tests time out.
  retries: ci ? 1 : 0,
  use: { baseURL: 'http://127.0.0.1:5178', browserName: 'chromium', ...(ci ? { trace: { mode: 'retain-on-first-failure', screenshots: false, snapshots: false, sources: false }, screenshot: 'only-on-failure' } as const : {}) },
  reporter: [['list'], ['html', { open: 'never' }]],
});
