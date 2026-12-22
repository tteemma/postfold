import { register } from './mail';
import { test, expect, type Page } from '@playwright/test';

const discussionLink = (page: Page) => page.getByRole('link', { name: /^\d+ comments?$/ });

test('login persists across reloads and logout clears access', async ({ page }) => {
    test.skip(!!process.env.BASE_URL, 'Uses an isolated database');
    await page.goto('/post-1');
    const { email, password } = await register(page);
    await page.reload();
    await page.getByLabel('Account, Demo').click();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page.getByRole('button', { name: 'Add a comment…' })).toBeVisible();
    await page.reload();
    await page.getByRole('button', { name: 'Sign in' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Email').fill(email);
    await dialog.getByLabel('Password').fill(password + 'x');
    await dialog.getByRole('button', { name: 'Sign in' }).click();
    await expect(dialog.getByRole('alert')).toContainText('Incorrect email or password');
    await dialog.getByLabel('Password').fill(password);
    await dialog.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByLabel('Account, Demo')).toBeVisible();
    await expect(page.getByLabel('Comment', { exact: true })).toBeVisible();
});

test('pagination, bookmarks and reading', async ({ page }) => {
    test.skip(!!process.env.BASE_URL, 'Uses an isolated database');
    await page.goto('/');
    await register(page);
    const cards = page.locator('.card');
    await expect(cards).toHaveCount(12);
    await page.getByText('Show More').click();
    await expect(cards).toHaveCount(24);
    await expect(cards.nth(12).locator('a')).toHaveAttribute('href', '/post-13');
    await page.getByLabel('Save post 1', { exact: true }).click();
    await page.getByText('Saved', { exact: true }).click();
    await expect(cards).toHaveCount(1);
    await cards.first().locator('a').click();
    await expect(page.getByRole('link', { name: 'Previous post' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Next post' })).toHaveCount(0);
    await expect(page).toHaveURL(/\/post-1\?saved=1$/);
    await expect(page.locator('article p')).toContainText('quia et suscipit');
    await discussionLink(page).click();
    await expect(page).toHaveURL(/\/post-1-comments\?saved=1$/);
});
test('reader arrows follow saved card order and retain the saved context', async ({ page }) => {
    test.skip(!!process.env.BASE_URL, 'Uses an isolated database');
    await page.goto('/');
    await register(page);
    for (const id of [1, 4, 8]) {
        const save = page.getByLabel('Save post ' + id, { exact: true });
        await save.click();
        await expect(save).toHaveAttribute('aria-pressed', 'true');
    }
    await page.getByRole('link', { name: 'Saved', exact: true }).click();
    await page.locator('.saved-feed .card a').first().click();
    const previous = page.getByRole('link', { name: 'Previous post' });
    const next = page.getByRole('link', { name: 'Next post' });
    await expect(previous).toHaveCount(0);
    await expect(next).toHaveAttribute('href', '/post-4?saved=1');
    await next.click();
    await expect(page).toHaveURL(/post-4\?saved=1$/);
    await page.reload();
    await expect(previous).toHaveAttribute('href', '/post-8?saved=1');
    await expect(next).toHaveAttribute('href', '/post-1?saved=1');
    await discussionLink(page).click();
    await expect(page).toHaveURL(/post-4-comments\?saved=1$/);
    const back = page.getByRole('navigation', { name: 'Return navigation' }).getByRole('link');
    await back.click();
    await expect(page).toHaveURL(/post-4\?saved=1$/);
    await next.click();
    await expect(page).toHaveURL(/post-1\?saved=1$/);
    await expect(next).toHaveCount(0);
    await back.click();
    await expect(page).toHaveURL(/\/\?saved=1$/);
});

test('mobile deep link and confirmed write', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    test.skip(!!process.env.BASE_URL, 'Writes to the isolated database');
    await page.goto('/post-4-comments');
    await expect(page.locator('section')).toHaveCount(5);
    await register(page);
    await page.getByLabel('Comment', { exact: true }).fill('Playwright comment');
    await page.getByText('Post comment', { exact: true }).click();
    await expect(page.locator('section')).toHaveCount(6);
    await expect(page.locator('section').first()).toContainText('Playwright comment');
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(375);
});
test('strict URLs', async ({ request }) => {
    for (const path of ['/post-0', '/post-01', '/post-1-extra', '/posts/1', '/post-9999']) {
        expect((await request.get(path)).status(), path).toBe(404);
    }
});

test('last page and failed submission preserve state', async ({ page }) => {
    test.skip(!!process.env.BASE_URL, 'Uses fixture-specific responses');
    await page.goto('/');
    const more = page.getByText('Show More');
    await more.click();
    await expect(page.locator('.card')).toHaveCount(24);
    await more.click();
    await expect(page.locator('.card')).toHaveCount(25);
    await expect(more).toHaveCount(0);
    await page.goto('/post-1-comments');
    await register(page);
    await page.locator('textarea').fill('fail');
    await page.getByText('Post comment', { exact: true }).click();
    await expect(page.getByText(/Could not post/)).toBeVisible();
    await expect(page.locator('textarea')).toHaveValue('fail');
    await expect(page.locator('section')).toHaveCount(5);
});

test('reading preferences, loaded covers and keyboard bookmarks', async ({ page }) => {
    test.skip(!!process.env.BASE_URL, 'Uses an isolated database');
    await page.goto('/');
    await register(page);
    const lead = page.locator('.featured img');
    await expect.poll(() => lead.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    await page.getByRole('button', { name: 'Dark theme' }).click();
    await page.getByLabel('List view').click();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByLabel('Dark theme')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByLabel('List view')).toHaveAttribute('aria-pressed', 'true');
    await page.getByLabel('Grid view').click();
    for (const id of [1, 2]) {
        const button = page.getByLabel('Save post ' + id, { exact: true });
        await button.press('Space');
        await expect(button).toHaveAttribute('aria-pressed', 'true');
    }
    await page.getByText('Saved', { exact: true }).click();
    await expect(page.locator('.saved-feed .card')).toHaveCount(2);
    await page.getByLabel('Save post 2', { exact: true }).press('Space');
    await expect(page.getByLabel('Save post 1', { exact: true })).toBeFocused();
    await page.keyboard.press('Space');
    await expect(page.getByRole('heading', { name: 'Saved posts', exact: true })).toBeFocused();
    await expect(page.getByText('No saved posts yet')).toBeVisible();
});

test('a dropped connection on a direct post link recovers', async ({ page }) => {
    test.skip(!!process.env.BASE_URL, "Uses the fixture's simulated disconnect");
    const response = await page.goto('/post-2');
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: 'Post title 2' })).toBeVisible();
});

test('bookmarks stay in sync on the post, discussion and saved feed', async ({ page }) => {
    test.skip(!!process.env.BASE_URL, 'Uses an isolated database');
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/post-1');
    await register(page);
    const toggle = page.getByRole('button', { name: 'Save post 1', exact: true });
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    const write = page.waitForResponse((response) => response.request().method() === 'POST');
    await toggle.click();
    expect((await write).ok()).toBe(true);
    await page.reload();
    await expect(toggle).toBeEnabled();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await discussionLink(page).click();
    await expect(page).toHaveURL(/\/post-1-comments$/);
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await page.getByRole('link', { name: 'All posts', exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await page.getByRole('link', { name: 'Saved', exact: true }).click();
    await page.locator('.saved-feed .card a').click();
    await expect(page).toHaveURL(/\/post-1\?saved=1$/);
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
});

test('the server renders the post with Emotion styles before hydration', async ({ browser, baseURL }) => {
    const context = await browser.newContext({
        javaScriptEnabled: false,
        baseURL,
    });
    try {
        const page = await context.newPage();
        await page.goto('/post-1');
        await expect(page.locator('article')).toHaveCSS('max-width', '830px');
        await expect(page.locator('article h1')).toBeVisible();
        await expect(page.getByRole('button', { name: 'Save post 1' })).toHaveCSS('border-radius', '50%');
    } finally {
        await context.close();
    }
});

test('reader fills the frame and centers navigation arrows on desktop and mobile', async ({ page }) => {
    await page.goto('/post-4');
    const cover = page.locator('article [data-variant="reader"]');
    for (const width of [1440, 375]) {
        await page.setViewportSize({ width, height: 812 });
        await expect(cover.locator('img')).toHaveCSS('object-fit', 'cover');
        await expect(cover).toHaveCSS('background-size', 'cover');
        const arrows = page.getByRole('navigation', { name: 'Post navigation' });
        await expect(arrows.locator('img')).toHaveCount(0);
        const next = arrows.getByRole('link', { name: 'Next post' });
        const previous = arrows.getByRole('link', { name: 'Previous post' });
        await expect(next).toHaveAttribute('href', '/post-5');
        await expect(previous).toHaveAttribute('href', '/post-3');
        const box = (await cover.boundingBox())!;
        for (const link of [previous, next]) {
            const button = (await link.boundingBox())!;
            expect(button.width).toBeGreaterThanOrEqual(44);
            expect(button.y + button.height / 2).toBeCloseTo(box.y + box.height / 2, 0);
        }
        expect(box.width / box.height).toBeLessThanOrEqual(1.81);
    }
});

test('compact reader, author and navigation at both ends of the feed', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/post-8');
    await expect(page.getByText(/Author 1/)).toBeVisible();
    await expect(page.locator('article p')).toHaveCSS('white-space', 'normal');
    const cover = page.locator('article [data-variant="reader"]');
    expect((await cover.boundingBox())!.height).toBeLessThanOrEqual(190);
    const comments = page.getByRole('article').getByRole('link', { name: 'View comments' });
    await expect(comments).toBeVisible();
    await expect(comments).toHaveAttribute('href', '/post-8-comments');
    await expect(page.getByRole('button', { name: 'Save post 8' })).toBeInViewport();
    const next = page.getByRole('link', { name: 'Next post' });
    const previous = page.getByRole('link', { name: 'Previous post' });
    await next.click();
    await expect(page).toHaveURL(/\/post-9$/);
    await previous.click();
    await expect(page).toHaveURL(/\/post-8$/);
    await comments.click();
    await expect(page).toHaveURL('/post-8-comments');
    await expect(page.getByRole('heading', { name: '5 comments' })).toBeVisible();
    await page.goto('/post-1');
    await expect(next).toHaveAttribute('href', '/post-2');
    await expect(previous).toHaveCount(0);
    const last = process.env.BASE_URL ? 100 : 25;
    await page.goto('/post-' + last);
    await expect(previous).toHaveAttribute('href', '/post-' + (last - 1));
    await expect(next).toHaveCount(0);
});

test('media endpoint returns cacheable WebP and rejects unrecognized keys', async ({ request }) => {
    const response = await request.get('/api/covers/8');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('image/webp');
    expect(response.headers()['cache-control']).toContain('max-age=');
    expect((await response.body()).toString('ascii', 8, 12)).toBe('WEBP');
    expect((await request.get('/api/covers/bad-key')).status()).toBe(404);
    expect((await request.get('/covers/8.webp')).status()).toBe(404);
});

test('slow navigation keeps the card and then its preview until the reader image loads', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const card = page.locator('.card a[href="/post-8"]');
    await card.scrollIntoViewIfNeeded();
    const thumbnail = card.locator('img');
    await expect(thumbnail).toHaveAttribute('data-ready', '');
    await expect.poll(() => thumbnail.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    const thumbnailUrl = await thumbnail.evaluate((img: HTMLImageElement) => img.currentSrc);

    const post = Promise.withResolvers<void>();
    const image = Promise.withResolvers<void>();
    await page.route(
        (url) => url.pathname === '/post-8',
        async (route) => {
            await post.promise;
            await route.continue();
        },
    );
    // При повторном запросе миниатюры во время гидратации задерживаем только полноразмерную обложку.
    await page.route(
        (url) => url.searchParams.get('url') === '/api/covers/8' && url.href !== thumbnailUrl,
        async (route) => {
            await image.promise;
            await route.continue();
        },
    );
    const status = page.getByRole('status', { name: 'Loading page' });
    try {
        await card.click();
        await expect(status).toBeVisible();
        await expect(card).toBeInViewport();
        post.resolve();
        const cover = page.locator('article [data-variant="reader"]');
        await expect(cover).toHaveCSS('background-image', /data:image/);
        await expect(cover.locator('img')).toHaveCSS('opacity', '0');
        await expect(status).toHaveCount(0);
        const box = await cover.boundingBox();
        image.resolve();
        await expect
            .poll(() => cover.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth))
            .toBeGreaterThan(0);
        await expect(cover.locator('img')).toHaveCSS('opacity', '1');
        expect(await cover.boundingBox()).toEqual(box);
    } finally {
        post.resolve();
        image.resolve();
    }
});

test('reader and discussion share confirmed comments, replies and likes', async ({ page }) => {
    test.skip(!!process.env.BASE_URL, 'Uses the local comments fixture');
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/post-6');
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    await expect(page.getByRole('heading', { name: '5 comments' })).toBeVisible();
    await register(page);
    await button('Sort by').click();
    await page.getByRole('menuitemradio', { name: /Newest first/ }).click();
    const first = page.locator('section').first();
    await expect(first).toContainText('Comment 4');
    await first.getByRole('button', { name: /Like comment/ }).click();
    await first.getByRole('button', { name: 'Reply' }).click();
    await first.locator('textarea').fill('A reply');
    await button('Post reply').click();
    await expect(page.getByText('A reply')).toBeVisible();
    await button('All comments').click();
    await page.getByRole('menuitemradio', { name: 'Without replies' }).click();
    await expect(page.locator('section')).toHaveCount(4);
    await page.getByLabel('Comment', { exact: true }).fill('How about Monday?');
    await button('Post comment').click();
    await expect(first).toContainText('How about Monday?');
    await discussionLink(page).click();
    await expect(page).toHaveURL(/post-6-comments$/);
    await expect(page.getByRole('heading', { name: '7 comments' })).toBeVisible();
    await expect(first).toContainText('Comment 4');
    await expect(first.getByRole('button', { name: /Like comment/ })).toHaveAttribute('aria-pressed', 'true');
    await button('All comments').click();
    await page.getByRole('menuitemradio', { name: 'With replies' }).click();
    await expect(page.locator('section')).toHaveCount(1);
    await button('1 reply').click();
    await expect(page.getByText('A reply')).toBeVisible();
    await button('With replies').click();
    await page.getByRole('menuitemradio', { name: 'Contains questions' }).click();
    await expect(page.locator('section')).toHaveCount(1);
    await expect(first).toContainText('How about Monday?');
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(375);
});

test('profile changes update comments and survive signing back in', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    test.skip(!!process.env.BASE_URL, 'Writes to the isolated database');
    await page.goto('/post-5');
    const { email, password } = await register(page);
    const editor = page.getByLabel('Comment', { exact: true });
    await editor.fill('Before changing profile');
    await page.getByRole('button', { name: 'Post comment' }).click();
    const first = page.locator('section').first();
    await expect(first).toContainText('Before changing profile');
    const photo = await page.locator('article [data-variant="reader"]').screenshot();
    await page.getByLabel('Account, Demo').click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Name', { exact: true }).fill('Mira');
    await dialog.getByLabel('Profile photo').setInputFiles({
        name: 'picture.png',
        mimeType: 'image/png',
        buffer: photo,
    });
    await expect(dialog.locator('img')).toBeVisible();
    await dialog.getByText('Save changes').click();
    await expect(dialog).toBeHidden();
    const user = page.getByLabel('Account, Mira');
    await expect(user.locator('img')).toHaveAttribute('src', /^\/api\/avatars\/\d+\/[a-f0-9]{32}\.webp$/);
    const url = (await user.locator('img').getAttribute('src'))!;
    const stored = (path: string) => page.request.get(path.replace('/api/', 'http://127.0.0.1:3217/fixtures/'));
    expect((await stored(url)).status()).toBe(200);
    const response = await page.request.get(url);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('image/webp');
    expect(response.headers()['cache-control']).toContain('immutable');
    expect((await response.body()).toString('ascii', 8, 12)).toBe('WEBP');
    await expect(first.locator('img')).toHaveAttribute('src', url);
    await expect(first).toContainText('Mira');
    await expect(first.locator('img')).toBeVisible();
    await user.click();
    await dialog.getByText('Sign out').click();
    await page.getByRole('button', { name: 'Sign in' }).click();
    await dialog.getByLabel('Email').fill(email);
    await dialog.getByLabel('Password').fill(password);
    await dialog.getByRole('button', { name: 'Sign in' }).click();
    await expect(user.locator('img')).toHaveAttribute('src', url);
    await user.click();
    await dialog
        .getByLabel('Profile photo')
        .setInputFiles({ name: 'replacement.png', mimeType: 'image/png', buffer: photo });
    await expect(dialog.locator('img')).toHaveAttribute('src', /^blob:/);
    await dialog.getByText('Save changes').click();
    await expect(dialog).toBeHidden();
    const replacement = (await user.locator('img').getAttribute('src'))!;
    expect(replacement).not.toBe(url);
    expect((await page.request.get(url)).status()).toBe(404);
    expect((await stored(url)).status()).toBe(404);
    expect((await page.request.get(replacement)).status()).toBe(200);
    await user.click();
    await dialog.getByText('Remove photo').click();
    await dialog.getByText('Save changes').click();
    await expect(dialog).toBeHidden();
    await page.reload();
    await expect(user).toHaveText('M');
    expect((await page.request.get(replacement)).status()).toBe(404);
    expect((await stored(replacement)).status()).toBe(404);
});

test('public comments and their replies survive logout, reload and another browser session', async ({
    page,
    browser,
    baseURL,
}) => {
    test.skip(!!process.env.BASE_URL, 'Writes to the isolated database');
    await page.goto('/post-8');
    await register(page);
    await page.getByLabel('Comment', { exact: true }).fill('A public thread');
    await page.getByRole('button', { name: 'Post comment' }).click();
    const root = page.locator('section').filter({ hasText: 'A public thread' });
    await root.getByRole('button', { name: 'Reply' }).click();
    await root.locator('textarea').fill('A durable reply');
    await root.getByRole('button', { name: 'Post reply' }).click();
    await expect(root).toContainText('A durable reply');
    await page.getByLabel('Account, Demo').click();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page.getByRole('button', { name: 'Add a comment…' })).toBeVisible();
    async function verify(view: Page) {
        await expect(view.getByRole('heading', { name: '7 comments' })).toBeVisible();
        const thread = view.locator('section').filter({ hasText: 'A public thread' });
        await expect(thread).toContainText('Demo');
        await thread.getByRole('button', { name: '1 reply' }).click();
        await expect(thread).toContainText('A durable reply');
    }
    await verify(page);
    await page.reload();
    await verify(page);
    const guest = await browser.newPage({ baseURL });
    try {
        await guest.goto('/post-8-comments');
        await verify(guest);
    } finally {
        await guest.close();
    }
});

test('legacy bookmarks merge only with consent and persist on the account', async ({ page }) => {
    test.skip(!!process.env.BASE_URL, 'Uses an isolated database');
    await page.goto('/');
    await page.evaluate(() =>
        localStorage.setItem(
            'postfold',
            JSON.stringify([{ id: 1, userId: 1, title: 'Post title 1', body: 'quia et suscipit' }]),
        ),
    );
    const save = page.getByLabel('Save post 1', { exact: true });
    await expect(save).toHaveAttribute('aria-pressed', 'false');
    await save.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(save).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('Escape');
    await page.goto('/post-1');
    await register(page);
    await expect(save).toHaveAttribute('aria-pressed', 'false');
    await page.getByRole('button', { name: 'Import', exact: true }).click();
    await expect(save).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await expect(save).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => localStorage.getItem('postfold'))).toContain('Post title 1');
    const like = page.getByRole('button', { name: 'Like comment by Author' }).first();
    const write = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/post-1'));
    await like.click();
    expect((await write).ok()).toBe(true);
    await page.reload();
    await expect(like).toHaveAttribute('aria-pressed', 'true');
});

test('two account tabs keep concurrent saves', async ({ page, context }) => {
    test.skip(!!process.env.BASE_URL, 'Uses an isolated database');
    await page.goto('/');
    await register(page);
    const other = await context.newPage();
    await Promise.all([page.goto('/'), other.goto('/')]);
    const save = page.getByLabel('Save post 1', { exact: true });
    const second = other.getByLabel('Save post 2', { exact: true });
    await Promise.all([save.click(), second.click()]);
    for (const tab of [page, other])
        for (const id of [1, 2])
            await expect(tab.getByLabel('Save post ' + id, { exact: true })).toHaveAttribute('aria-pressed', 'true');
    await other.close();
});

test('favorites are visible only to their account', async ({ page }) => {
    test.skip(!!process.env.BASE_URL, 'Uses an isolated database');
    await page.goto('/post-1');
    const first = await register(page);
    const save = page.getByRole('button', { name: 'Save post 1' });
    const write = page.waitForResponse((response) => response.request().method() === 'POST');
    await save.click();
    expect((await write).ok()).toBe(true);
    await expect(save).toHaveAttribute('aria-pressed', 'true');
    await page.getByLabel('Account, Demo').click();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(save).toHaveAttribute('aria-pressed', 'false');
    await register(page);
    await expect(save).toBeEnabled();
    await expect(save).toHaveAttribute('aria-pressed', 'false');
    await page.getByLabel('Account, Demo').click();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await page.getByRole('button', { name: 'Sign in' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Email').fill(first.email);
    await dialog.getByLabel('Password').fill(first.password);
    await dialog.getByRole('button', { name: 'Sign in' }).click();
    await expect(save).toHaveAttribute('aria-pressed', 'true');
});

test('reply to a reply keeps the thread and supports participant mentions', async ({ page }) => {
    test.skip(!!process.env.BASE_URL, 'Uses an isolated database');
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/post-5-comments');
    await register(page);
    const root = page.locator('section').filter({ hasText: 'Comment 1' }).first();
    const reply = (name: string) => root.getByRole('button', { name, exact: true });
    await reply('Reply').click();
    await root.locator('textarea').fill('First response');
    await reply('Post reply').click();
    await root.locator('section').getByRole('button', { name: 'Reply', exact: true }).click();
    const field = root.locator('textarea');
    await expect(field).toHaveValue('@Demo ');
    await expect(reply('Post reply')).toBeDisabled();
    await reply('1 reply').click();
    await expect(reply('Reply')).toBeVisible();
    await reply('1 reply').click();
    await field.focus();
    await field.pressSequentially('thanks @aut');
    await expect(reply('@Author')).toBeVisible();
    await field.press('Enter');
    await expect(field).toHaveValue('@Demo thanks @Author ');
    await reply('Post reply').click();
    await expect(reply('2 replies')).toBeVisible();
    await page.reload();
    await reply('2 replies').click();
    await expect(root.locator('section')).toHaveCount(2);
    await expect(root.locator('section').last()).toContainText('@Demo thanks @Author');
    await expect(root.locator('section section')).toHaveCount(0);
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(375);
});

test('authors can cancel and save edits to comments and replies', async ({ page }) => {
    test.skip(!!process.env.BASE_URL, 'Uses an isolated database');
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/post-9-comments');
    await register(page);
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    await page.getByLabel('Comment', { exact: true }).fill('Original text');
    await button('Post comment').click();
    const root = page.locator('section').filter({ hasText: 'Original text' }).first();
    await root.getByRole('button', { name: 'Reply', exact: true }).click();
    await root.locator('textarea').fill('Original reply');
    await button('Post reply').click();
    await expect(page.getByText('Original reply')).toBeVisible();
    const field = page.getByRole('textbox', { name: 'Edit', exact: true });
    for (const [index, text] of ['Original reply', 'Original text'].entries()) {
        const open = async () => {
            await button('Comment actions')
                .nth(1 - index)
                .click();
            await page.getByRole('menuitem', { name: 'Edit' }).click();
            await expect(field).toHaveValue(text);
        };
        await open();
        await field.fill('Discard me');
        await button('Cancel').click();
        await open();
        await expect(button('Save')).toBeDisabled();
        await field.fill(text + ' updated');
        await button('Save').click();
        await expect(page.getByText(text + ' updated', { exact: true })).toBeVisible();
    }
    await page.reload();
    await page
        .locator('section')
        .filter({ hasText: 'Original text updated' })
        .getByRole('button', { name: '1 reply' })
        .click();
    await expect(page.getByText('Original reply updated')).toBeVisible();
    await expect(page.getByText('(edited)', { exact: true })).toHaveCount(2);
});
