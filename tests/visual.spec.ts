import { test, expect } from '@playwright/test';

test.describe('Visual Regression', () => {
    // Visual tests only run locally due to OS font rendering differences in CI
    test.skip(!!process.env.CI, 'Skipping visual tests in CI environment');

    test('Landing Page should match snapshot', async ({ page }) => {
        // 1. Visit Home
        await page.goto('/');

        // 2. Wait for Hero to load (ensure custom fonts are active)
        await page.waitForLoadState('networkidle');
        await page.waitForSelector('h1');

        // 3. Take Full Page Snapshot
        // we use fullPage: true to capture the footer and features
        await expect(page).toHaveScreenshot('landing-page.png', {
            fullPage: true,
            maxDiffPixelRatio: 0.02, // Allow 2% pixel difference (rendering noise)
        });
    });

    test('Login Page should match snapshot', async ({ page }) => {
        await page.goto('/login');

        // Wait for the Auth Card
        await page.waitForSelector('text=Sign in to your account');

        // Snapshot only the viewport (no scroll usually needed here)
        await expect(page).toHaveScreenshot('login-page.png', {
            maxDiffPixelRatio: 0.02,
        });
    });

});
