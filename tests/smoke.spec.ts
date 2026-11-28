import { test, expect } from '@playwright/test';

test('Smoke Test: Loading Homepage', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Honestfit/i);
});

test('Smoke Test: Login Page loads', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('text=Sign in to your account')).toBeVisible();
    await expect(page.locator('text=Continue with Google')).toBeVisible();
});

test('Smoke Test: Example result is public', async ({ page }) => {
    await page.goto('/example');
    await expect(page.locator('text=Example result.')).toBeVisible();
    await expect(page.getByTestId('honesty-warnings').first()).toBeVisible();
});
