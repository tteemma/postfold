import { register } from './mail';
import { expect, test } from '@playwright/test';

test('a second tab can remove a bookmark while the reader stays open', async ({ page, context }) => {
    test.skip(!!process.env.BASE_URL, 'Uses an isolated database');
    await page.goto('/post-1');
    await register(page);
    const saved = await context.newPage();
    await saved.goto('/?saved=1');
    await expect(saved.getByText('No saved posts yet')).toBeVisible();
    const toggle = page.getByLabel('Save post 1', { exact: true });
    await toggle.click();
    await saved.getByLabel('Save post 1', { exact: true }).click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect(saved.getByText('No saved posts yet')).toBeVisible();
});

test('retry appends the next page without moving or replaying existing cards', async ({ page }) => {
    await page.goto('/');
    const more = page.getByRole('button', { name: 'Show More' });
    const cards = page.locator('.card');
    let interrupted = false;
    await page.route(
        (url) => url.pathname === '/',
        (route) => {
            if (!interrupted && route.request().method() === 'POST') {
                interrupted = true;
                return route.abort();
            }
            return route.continue();
        },
    );
    await more.click();
    await expect(page.getByText(/couldn.t load posts/i)).toBeVisible();
    await expect(cards).toHaveCount(12);
    const last = cards.nth(11);
    const position = () =>
        last.evaluate((node) => {
            const rect = node.getBoundingClientRect();
            return { left: rect.left, top: rect.top + window.scrollY };
        });
    const before = await position();
    await more.click();
    await expect(cards).toHaveCount(24);
    await expect(cards.nth(12).locator('a')).toHaveAttribute('href', '/post-13');
    expect(await position()).toEqual(before);
    expect(
        await last.evaluate((node) => {
            const style = getComputedStyle(node);
            return [style.transform, style.opacity];
        }),
    ).toEqual(['none', '1']);
});

test('rapid layout changes settle on the last choice and Back restores reading position', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByLabel('Save post 1', { exact: true })).toBeEnabled();
    const grid = page.getByLabel('Grid view');
    const list = page.getByLabel('List view');
    for (const view of [list, grid, list, grid]) await view.press('Enter');
    await expect(grid).toHaveAttribute('aria-pressed', 'true');
    const card = page.locator('.card a[href="/post-8"]');
    await expect(page.locator('.card').nth(1)).toHaveCSS('transform', 'none');
    await card.evaluate((node) => node.scrollIntoView({ block: 'center' }));
    const before = await page.evaluate(() => scrollY);
    expect(before).toBeGreaterThan(0);
    await card.click();
    await expect(page).toHaveURL(/\/post-8$/);
    await page.goBack();
    await expect(card).toBeInViewport();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(before, 0);
    await page.goForward();
    await expect(page).toHaveURL(/\/post-8$/);
    await expect(page.locator('article h1')).toBeVisible();
});

test('reduced motion applies the mobile layout immediately and keeps pagination usable', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/');
    await expect(page.getByLabel('Save post 1', { exact: true })).toBeEnabled();
    await page.getByLabel('List view').click();
    await expect(page.getByLabel('List view')).toHaveAttribute('aria-pressed', 'true');
    await page.getByText('Show More').click();
    await expect(page.locator('.card')).toHaveCount(24);
    expect(
        await page.locator('.card').evaluateAll((cards) =>
            cards.every((card) => {
                const style = getComputedStyle(card);
                return style.transform === 'none' && style.opacity === '1';
            }),
        ),
    ).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('a failed image on a direct visit leaves the reader usable and its frame intact', async ({ page }) => {
    const gate = Promise.withResolvers<void>();
    await page.route(
        (url) => url.searchParams.get('url') === '/api/covers/8',
        async (route) => {
            await gate.promise;
            await route.abort();
        },
    );
    try {
        await page.goto('/post-8', { waitUntil: 'domcontentloaded' });
        const cover = page.locator('article [data-variant="reader"]');
        await expect(cover.locator('img')).toHaveCount(1);
        const before = await cover.boundingBox();
        gate.resolve();
        await expect(cover.locator('img')).toHaveCount(0);
        await expect(cover).toBeVisible();
        await expect(cover).not.toHaveCSS('background-image', /data:image/);
        expect(await cover.boundingBox()).toEqual(before);
        await page.getByRole('link', { name: 'Next post' }).click();
        await expect(page).toHaveURL(/\/post-9$/);
        await expect(page.locator('article [data-variant="reader"] img')).toBeVisible();
    } finally {
        gate.resolve();
    }
});

test('switching destinations during a slow transition opens the last selection', async ({ page }) => {
    await page.goto('/');
    const gate = Promise.withResolvers<void>();
    await page.route(
        (url) => url.pathname === '/post-8',
        async (route) => {
            await gate.promise;
            await route.continue();
        },
    );
    const progress = page.getByRole('status', { name: 'Loading page' });
    try {
        await page.locator('.card a[href="/post-8"]').click();
        await expect(progress).toBeVisible();
        await page.locator('.card a[href="/post-9"]').click();
        gate.resolve();
        await expect(page).toHaveURL(/\/post-9$/);
        await expect(page.getByText('Post 9', { exact: true })).toBeVisible();
        await expect(progress).toHaveCount(0);
    } finally {
        gate.resolve();
    }
});

test('retry an unavailable discussion without leaving the article', async ({ page }) => {
    test.skip(!!process.env.BASE_URL, 'Uses a temporary fixture outage');
    await page.goto('/post-3');
    const heading = page.getByRole('heading', { name: 'Post title 3' });
    await expect(heading).toBeVisible();
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('heading', { name: '0 comments' })).toBeVisible();
    await expect(heading).toBeVisible();
});

test('the navigation stays usable while crossing feed batches', async ({ page }) => {
    await page.goto('/post-12');
    const navigation = page.getByRole('navigation', { name: 'Post navigation' });
    const back = navigation.getByRole('link', { name: 'Previous post' });
    const next = navigation.getByRole('link', { name: 'Next post' });
    const all = page.getByRole('navigation', { name: 'Return navigation' }).getByRole('link', { name: 'All posts' });
    const gate = Promise.withResolvers<void>();
    await page.route(
        (url) => url.pathname === '/post-13',
        async (route) => {
            await gate.promise;
            await route.continue();
        },
    );
    try {
        await next.click();
        await expect(page.getByRole('status', { name: 'Loading post', exact: true })).toBeVisible();
        for (const link of [all, back, next]) await expect(link).toBeVisible();
    } finally {
        gate.resolve();
    }
    await expect(back).toHaveAttribute('href', '/post-12');
    await back.click();
    await expect(next).toHaveAttribute('href', '/post-13');
    await page.goto('/post-21');
    for (const id of [21, 22, 23, 24]) {
        await expect(back).toHaveAttribute('href', '/post-' + (id - 1));
        await expect(next).toHaveAttribute('href', '/post-' + (id + 1));
        if (id < 24) await next.click();
    }
});

test('the discussion reserves space for its controls, form and comments', async ({ page, request }) => {
    test.skip(!!process.env.BASE_URL, 'The fixture controls when the discussion arrives');
    try {
        await page.goto('/post-7-comments', { waitUntil: 'commit' });
        await expect(page.getByRole('heading', { name: 'Post title 7' })).toBeVisible();
        await expect(page.getByRole('status', { name: 'Loading comments' })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Sort by' })).toHaveCount(0);
    } finally {
        await request.get('http://127.0.0.1:3217/release-comments');
    }
    await expect(page.getByRole('button', { name: 'Sort by' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'All comments' })).toBeVisible();
    await expect(page.getByRole('status', { name: 'Loading comments' })).toHaveCount(0);
});

test('Show More keeps the existing cards in place during loading', async ({ page }) => {
    await page.goto('/');
    const gate = Promise.withResolvers<void>();
    await page.route(
        (url) => url.pathname === '/',
        async (route) => {
            if (route.request().method() === 'POST') await gate.promise;
            await route.continue();
        },
    );
    try {
        await page.getByRole('button', { name: 'Show More' }).click();
        await expect(page.getByRole('status', { name: 'Loading more posts' })).toBeAttached();
        await expect(page.locator('.card')).toHaveCount(12);
    } finally {
        gate.resolve();
    }
    await expect(page.locator('.card')).toHaveCount(24);
    await expect(page.getByRole('status', { name: 'Loading more posts' })).toHaveCount(0);
});

test('without JavaScript the streamed feed and discussion replace their placeholders', async ({ browser, baseURL }) => {
    const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
    try {
        await page.goto('/');
        await expect(page.locator('.card').first()).toBeVisible();
        await expect(page.locator('.card')).toHaveCount(12);
        await page.goto('/post-1-comments');
        await expect(page.locator('section').first()).toBeVisible();
        await expect(page.getByRole('heading', { name: /^[1-9]\d* comments?$/ })).toBeVisible();
    } finally {
        await page.close();
    }
});

test('comment menus transfer focus to the editor and restore it after Escape', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/post-6-comments');
    const sort = page.getByRole('button', { name: 'Sort by' });
    const filter = page.getByRole('button', { name: 'All comments' });
    const menu = page.getByRole('menu');
    await filter.click();
    await expect(menu.getByRole('menuitemradio', { name: 'All comments', checked: true })).toBeVisible();
    await menu.getByRole('menuitemradio', { name: 'Multiple filters…' }).click();
    const author = page.getByLabel('By author', { exact: true });
    await expect(author).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(filter).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(author).toHaveCount(0);
    await expect(filter).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(menu.getByRole('menuitemradio', { name: 'All comments' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(filter).toBeFocused();
    await sort.press('ArrowDown');
    await expect(menu.getByRole('menuitemradio', { name: /Top comments/, checked: true })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(menu.getByRole('menuitemradio', { name: /Newest first/ })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Newest first' })).toBeFocused();
    await filter.click();
    await page.getByRole('button', { name: 'Newest first' }).click();
    await expect(filter).toHaveAttribute('aria-expanded', 'false');
    await expect(menu.getByRole('menuitemradio', { name: /Newest first/, checked: true })).toBeVisible();
    await page.getByRole('heading', { name: '5 comments' }).click();
    await expect(menu).toHaveCount(0);
});

test.describe('touch comment filters', () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 667 } });

    test('scrolling the menu into view does not select an item under the finger', async ({ page }) => {
        await page.goto('/post-6-comments');
        const filter = page.getByRole('button', { name: 'All comments' });
        await filter.tap();
        await expect(page.getByRole('menuitemradio', { name: 'Multiple filters…' })).toBeInViewport();
        await expect(filter).toHaveAttribute('aria-expanded', 'true');
        await page.getByRole('menuitemradio', { name: 'Without replies' }).tap();
        await expect(page.getByRole('button', { name: 'Without replies' })).toBeFocused();
    });
});
