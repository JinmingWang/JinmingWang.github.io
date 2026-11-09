import { defineConfig } from '@playwright/test';
export default defineConfig({
    testDir: './tests',
    fullyParallel: true,
    workers: 2,
    retries: 0,
    use: { baseURL: 'http://127.0.0.1:4173', headless: true, viewport: { width: 1440, height: 1000 }, timezoneId: 'Europe/London', trace: 'retain-on-failure' },
    webServer: { command: 'npm run preview -- --port 4173 --strictPort', url: 'http://127.0.0.1:4173', reuseExistingServer: !process.env.CI },
});
