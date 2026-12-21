import { expect, test } from '@playwright/test';

for (const view of ['Grid', 'List']) {
    test(`Infinite scroll preloads before the viewport and stops at the end in ${view}`, async ({ page }) => {
        test.skip(!!process.env.BASE_URL, 'Uses the 25-post fixture');
        await page.goto('/');
        const toggle = page.getByRole('button', { name: 'Infinite scroll' });
        const more = page.getByRole('button', { name: 'Show More' });
        const cards = page.locator('.card');
        const grid = page.locator('[data-view]');
        await expect(more).toBeEnabled();
        await expect(toggle).toHaveAttribute('aria-pressed', 'false');
        await page.getByLabel(view + ' view').click();
        await toggle.click();
        await expect(more).toHaveCount(0);
        await page.reload();
        await expect(toggle).toHaveAttribute('aria-pressed', 'true');
        await expect(grid).toHaveAttribute('data-view', view.toLowerCase());
        const offsets: string[] = [];
        page.on('request', (request) => {
            if (request.method() === 'POST') offsets.push(request.postData() ?? '');
        });
        const approach = (distance: number) =>
            grid.evaluate(async (node, gap) => {
                await document.fonts.ready;
                window.scrollBy(0, node.getBoundingClientRect().bottom - innerHeight - gap);
                await new Promise<void>((resolve) =>
                    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
                );
                return node.getBoundingClientRect().bottom - innerHeight;
            }, distance);
        expect(await approach(700)).toBeGreaterThan(600);
        await expect(cards).toHaveCount(12);
        expect(offsets).toEqual([]);
        expect(await approach(500)).toBeGreaterThan(0);
        await expect(cards).toHaveCount(24);
        await expect(page.getByText(/posts loaded/i)).toHaveCount(0);
        await toggle.click();
        await expect(more).toBeEnabled();
        await expect(cards).toHaveCount(24);
        await toggle.click();
        await approach(300);
        await expect(cards).toHaveCount(25);
        await expect(grid.locator('~ *')).toHaveCount(0);
        expect(offsets).toEqual(['[12]', '[24]']);
    });
}

test('failed automatic loading waits for manual retry and resumes', async ({ page }) => {
    await page.goto('/');
    const requests: (string | null)[] = [];
    await page.route(
        (url) => url.pathname === '/',
        (route) => {
            if (route.request().method() === 'POST') {
                requests.push(route.request().postData());
                if (requests.length === 1) return route.abort();
            }
            return route.continue();
        },
    );
    await page.getByRole('button', { name: 'Infinite scroll' }).click();
    const end = () => page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await end();
    await expect(page.getByText(/couldn.t load posts/i)).toBeVisible();
    await expect(page.locator('.card')).toHaveCount(12);
    await page.getByRole('button', { name: 'Show More' }).click();
    await expect(page.locator('.card')).toHaveCount(24);
    await end();
    await expect(page.locator('.card').nth(24)).toBeAttached();
    expect(requests).toEqual(['[12]', '[12]', '[24]']);
});

test('the setting syncs across tabs and stays out of Saved', async ({ page, context }) => {
    await page.goto('/');
    const other = await context.newPage();
    await other.goto('/');
    const toggle = page.getByRole('button', { name: 'Infinite scroll' });
    await expect(toggle).toBeEnabled();
    await other.getByRole('button', { name: 'Infinite scroll' }).click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await page.goto('/?saved=1');
    await expect(page.getByRole('heading', { name: 'Saved posts', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'No saved posts yet', exact: true })).toBeVisible();
    await expect(toggle).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Show More' })).toHaveCount(0);
});
