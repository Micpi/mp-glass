import { defineConfig } from '@playwright/test';
const ci = !!process.env.CI;
export default defineConfig({
  testDir: 'tests/browser',
  webServer: { command: 'npm run dev -- --port 5178', url: 'http://127.0.0.1:5178', reuseExistingServer: false },
  // The house is drawn without a graphics card here: a picture can take seconds on a busy computer. These are limits, not waits:
  // a test goes on as soon as what it expects is there.
  timeout: 90_000,
  expect: { timeout: 15_000 },
  // On GitHub a failed test runs once more: a passing incident is reported as « flaky », a real defect fails twice.
  // The first attempt is the one recorded, since the second one has every chance to pass and would tell nothing.
  // Actions and console only: page snapshots doubled the length of the suite and made other tests time out.
  retries: ci ? 1 : 0,
  // The house already drew itself today, on every screen: the tests that watch it do so forget it first.
  // Every gesture has been done too, so that none shows itself.
  use: { storageState: { cookies: [], origins: [{ origin: 'http://127.0.0.1:5178', localStorage: [{ name: 'mp-nexus.house-drawn', value: '9999-12-31' }, { name: 'mp-nexus.gestures', value: '{"done":["press","sphere","word","dose","open","loop","carry"]}' }] }] }, baseURL: 'http://127.0.0.1:5178', browserName: 'chromium', ...(ci ? { trace: { mode: 'retain-on-first-failure', screenshots: false, snapshots: false, sources: false }, screenshot: 'only-on-failure' } as const : {}) },
  reporter: [['list'], ['html', { open: 'never' }]],
});
