import { defineConfig, devices } from '@playwright/test';

/** Runs the real app against the mock services. See docs/running-and-testing.md. */
const APP_URL = `http://localhost:${process.env.PORT ?? 3001}`;

export default defineConfig({
  testDir: 'src/test/browser',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: {
    baseURL: APP_URL,
    ...devices['Desktop Chrome'],
    screenshot: 'only-on-failure',
    // Keeps test runs away from outside services, such as Google Tag Manager.
    launchOptions: { args: ['--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost'] },
  },
  webServer: {
    command: 'yarn start-with-mocks',
    url: `${APP_URL}/accessibility-statement`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
