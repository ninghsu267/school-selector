import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1, // Sequential execution for rate limiting
  reporter: 'list',
  timeout: 120000, // 2 minutes per test

  use: {
    baseURL: '',
    trace: 'on-first-retry',
    screenshot: 'off',
    video: 'off',
    headless: true,
    locale: 'zh-HK',
    viewport: { width: 1280, height: 720 },
    actionTimeout: 15000,
    navigationTimeout: 30000,
  },

  projects: [
    {
      name: 'scraper',
      testMatch: /transfer-scraper\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'app',
      testMatch: /app\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'application-management',
      testMatch: /application-management\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'button-visibility',
      testMatch: /button-visibility\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'application-update',
      testMatch: /application-update\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
