import { test, expect } from '@playwright/test';

test.describe('Core Generator Loop (Mocked)', () => {
    // Skip in CI until mocking strategy is finalized
    test.skip(!!process.env.CI, 'Skipping core loop in CI (WIP)');

    test('Should generate a resume without calling OpenAI', async ({ page }) => {
        // 1. Mock the API Response
        // We intercept POST requests to /api/* and return a dummy success
        await page.route('**/api/create', async route => {
            // Simulate 1s delay
            await new Promise(resolve => setTimeout(resolve, 1000));

            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    data: {
                        analysis: "This candidate is a strong fit based on keywords.",
                        resume: "MOCKED RESUME CONTENT\n\nExperience: Senior Engineer...",
                        coverLetter: "Dear Hiring Manager,\n\nI am perfect for this job...",
                    },
                    generationId: "mock-gen-123"
                }),
            });
        });

        // Mock Match Analysis (Pre-flight check)
        await page.route('**/api/analyze-match', async route => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    score: 85,
                    analysis: "Mocked Match Analysis: Strong fit."
                })
            });
        });

        // 1b. Mock Supabase Auth & DB (Client Side Mocks)
        // Mock User
        await page.route('**/auth/v1/user', async route => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    id: "mock-user-123",
                    aud: "authenticated",
                    role: "authenticated",
                    email: "mock@test.com",
                    app_metadata: { provider: "email" },
                    user_metadata: {},
                    created_at: new Date().toISOString()
                })
            });
        });

        // Mock Profile (Force PRO to skip credit checks)
        await page.route('**/rest/v1/profiles*', async route => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify([{
                    id: "mock-user-123",
                    is_pro: true, // FORCE PRO
                    credits: 999,
                    tier: 'lifetime',
                    generation_count: 10
                }])
            });
        });

        // Mock History
        await page.route('**/rest/v1/applications*', async route => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify([])
            });
        });

        // 2. Bypass Auth using our secret header
        await page.setExtraHTTPHeaders({
            'x-e2e-bypass': 'true'
        });

        // 3. Go to Dashboard
        await page.goto('/dashboard');

        // Verify we are on dashboard
        await expect(page.locator('h1')).toHaveText('New Application');

        // 4. Input Data
        // A. Upload Resume (Mock File)
        // Create a dummy file in memory or on disk? Playwright handles buffers.
        await page.setInputFiles('input[type="file"]', {
            name: 'resume.pdf',
            mimeType: 'application/pdf',
            buffer: Buffer.from('Mock Resume Content')
        });

        // B. Job Description
        // Find textarea inside the card with "Job Description" title or just the first textarea available
        await page.locator('textarea').fill("Software Engineer at TechCorp. Must know React.");

        // 6. Click Generate (Updated Text)
        const generateBtn = page.locator('button:has-text("Generate Documents")');
        await expect(generateBtn).toBeEnabled();
        await generateBtn.click();

        // 7. Verification
        // Expect "Checking match..." or "Generating..."
        const statusLocator = page.locator('text=Checking match...').or(page.locator('text=Generating...'));
        await expect(statusLocator).toBeVisible();

        // Expect Success / Result
        await expect(page.locator('text=MOCKED RESUME CONTENT')).toBeVisible({ timeout: 15000 });
    });

});
