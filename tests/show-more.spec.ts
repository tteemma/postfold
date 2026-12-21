import { test, expect } from '@playwright/test';

for (const width of [1440, 390]) {
    test(`Show More preserves the reading position at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 710 });
        await page.goto('/');
        const more = page.getByRole('button', { name: 'Show More' });
        await expect(more).toBeEnabled();
        await page.evaluate(async () => {
            await document.fonts.ready;
            window.scrollTo(0, document.body.scrollHeight);
        });
        const position = () =>
            page.evaluate(() => new Promise<number>((resolve) => requestAnimationFrame(() => resolve(window.scrollY))));
        const before = await position();
        expect(before).toBeGreaterThan(0);

        const gate = Promise.withResolvers<void>();
        await page.route(
            (url) => url.pathname === '/',
            async (route) => {
                if (route.request().method() === 'POST') await gate.promise;
                await route.continue();
            },
        );
        let expected = before;
        try {
            await more.click();
            await expect(page.getByRole('status', { name: 'Loading more posts' })).toBeAttached();
            await expect(more).toHaveCount(0);
            expect(await position()).toBe(before);
            if (width === 390) {
                await page.evaluate(() => window.scrollBy(0, 180));
                expected = await position();
                expect(expected).toBeGreaterThan(before);
            }
        } finally {
            gate.resolve();
        }
        await expect(page.locator('.card')).toHaveCount(24);
        expect(await position()).toBe(expected);
        await expect(page.locator('.card').nth(12)).toBeInViewport();
    });
}

test('reading beyond the feed restores complete batches on return', async ({ page }) => {
    await page.goto('/');
    const cards = page.locator('.card');
    await expect(cards).toHaveCount(12);
    await cards.last().locator('a').click();
    await page.getByRole('link', { name: 'Next post' }).click();
    await expect(page).toHaveURL(/\/post-13$/);
    await page.getByRole('link', { name: 'Previous post' }).click();
    await expect(page).toHaveURL(/\/post-12$/);
    await page.getByRole('navigation', { name: 'Return navigation' }).getByRole('link', { name: 'All posts' }).click();
    await expect(cards).toHaveCount(24);
    await expect(cards.nth(12).locator('a')).toHaveAttribute('href', '/post-13');
    await page.getByRole('button', { name: 'Show More' }).click();
    const total = process.env.BASE_URL ? 36 : 25;
    await expect(cards).toHaveCount(total);
    await cards.nth(1).locator('a').click();
    await expect(page).toHaveURL(/\/post-2$/);
    await page.goBack();
    await expect(cards).toHaveCount(total);
    await expect(cards.last().locator('a')).toHaveAttribute('href', '/post-' + total);
});
