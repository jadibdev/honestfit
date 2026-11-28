import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {

    test('Protected Routes: Should redirect unauthenticated users to login', async ({ page }) => {
        // 1. Try to go to dashboard without logging in
        await page.goto('/dashboard');

        // 2. Wait for redirect (resilient to slow CI)
        await page.waitForURL('**/login', { timeout: 30000 });
        await expect(page.locator('h3:has-text("Sign in to your account")')).toBeVisible();
    });

    test('Login Page: Should allow typing email', async ({ page }) => {
        await page.goto('/login');

        // Fill the email input
        const emailInput = page.locator('input[type="email"]');
        await emailInput.fill('test@example.com');
        await expect(emailInput).toHaveValue('test@example.com');
    });

    test('OAuth: clicking Google button should initiate redirect', async ({ page }) => {
        await page.goto('/login');

        // Click Google Button
        const googleBtn = page.locator('button:has-text("Continue with Google")');

        // Listen for navigation (Robust way)
        await Promise.all([
            page.waitForURL(/accounts\.google\.com|supabase\.co/, { timeout: 30000 }),
            googleBtn.click()
        ]);
    });

    test('OAuth: clicking LinkedIn button should initiate redirect', async ({ page }) => {
        await page.goto('/login');

        const linkedInBtn = page.locator('button:has-text("Continue with LinkedIn")');

        // Listen for navigation
        await Promise.all([
            page.waitForURL(/linkedin\.com|supabase\.co/, { timeout: 30000 }),
            linkedInBtn.click()
        ]);
    });
});
