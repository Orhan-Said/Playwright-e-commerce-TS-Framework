import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import { resolveEnvironment } from './Helpers/environment';

// .env wins; .env.example fills in anything not set, so a fresh clone runs.
dotenv.config({ path: ['.env', '.env.example'], quiet: true });

const environment = resolveEnvironment();
const isCI = Boolean(process.env.CI);
const isMobile = process.env.IS_MOBILE === 'true';
const slowMo = Number(process.env.SLOW_MO || 0);

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  // Playwright's default is half the logical cores. GitHub's Linux runners have 4.
  workers: isCI ? 4 : undefined,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [
    [isCI ? 'github' : 'list'],
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
    ['./Helpers/TestRunLogger.ts']
  ],
  use: {
    baseURL: environment.baseURL,
    trace: isCI ? 'on-first-retry' : 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: isCI ? 'retain-on-failure' : 'off',
    launchOptions: { slowMo }
  },
  webServer: environment.startsLocalShop
    ? {
        command: 'node demo-shop/server.js',
        url: `${environment.baseURL}/api/health`,
        reuseExistingServer: !isCI,
        env: { SHOP_PORT: String(environment.shopPort) },
        stdout: 'ignore',
        stderr: 'pipe'
      }
    : undefined,
  projects: [
    { name: 'unit', testDir: './e2e/unit' },
    { name: 'api', testDir: './e2e/api' },
    isMobile
      ? {
          name: 'Mobile Chrome',
          testDir: './e2e/ui',
          use: { ...devices['Pixel 5'] }
        }
      : {
          name: 'chromium',
          testDir: './e2e/ui',
          use: {
            ...devices['Desktop Chrome'],
            viewport: { width: 1440, height: 900 }
          }
        }
  ]
});
