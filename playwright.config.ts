import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
    testDir: './tests',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,
    reporter: 'html',

    // Use local server for tests
    webServer: {
        command: 'npm run dev',
        url: 'http://localhost:3000',
        reuseExistingServer: !process.env.CI,
        timeout: 120 * 1000,
        // Lets tests/core.spec.ts skip the dashboard login redirect with the
        // `x-e2e-bypass` header. Only honored by a non-production, non-Vercel server.
        env: { E2E_AUTH_BYPASS: 'true' },
    },

    use: {
        baseURL: 'http://localhost:3000',
        trace: 'on-first-retry',
        screenshot: 'only-on-failure',
    },

    projects: [
        /* Desktop: Runs All Tests */
        {
            name: 'Desktop Chrome',
            use: { ...devices['Desktop Chrome'] },
        },

        /* Mobile: Runs Only Landing & Auth (Public Pages) */
        {
            name: 'Mobile Safari',
            use: { ...devices['iPhone 12'] },
            testMatch: /.*(landing|auth).spec.ts/, // Filter: Only run public-facing tests
        },
    ],
});
