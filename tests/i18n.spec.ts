import { register } from './mail';
import { test, expect } from '@playwright/test';

test('the initial 404 uses the preferred supported language, falling back to English', async ({ request }) => {
    for (const [languages, lang, title] of [
        ['de-DE,ru-RU;q=0.9,en;q=0.5', 'ru', 'Пост не найден'],
        ['ru-RU,en-US;q=0.9,ru;q=0.8', 'ru', 'Пост не найден'],
        ['en-US,ru;q=0.9,en;q=0.8', 'en', 'Post not found'],
        ['ru;q=0.3,en-GB;q=0.8', 'en', 'Post not found'],
        ['fr-FR,de;q=0.7', 'en', 'Post not found'],
    ]) {
        const response = await request.get('/missing/post', { headers: { 'Accept-Language': languages } });
        expect(response.status()).toBe(404);
        const html = await response.text();
        expect(html).toContain('<html lang="' + lang + '"');
        expect(html).toContain('<h1>' + title + '</h1>');
    }
});

test.describe('Russian interface', () => {
    test.use({ locale: 'ru-RU', viewport: { width: 375, height: 812 } });
    test('navigation, discussion and error messages use the same language after hydration', async ({ page }) => {
        test.skip(!!process.env.BASE_URL, 'Uses the local posts and accounts fixtures');
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('console', (message) => {
            if (
                message.type() === 'error' &&
                !(message.location().url.endsWith('/missing/post') && message.text().includes('status of 404'))
            )
                errors.push(message.text());
        });
        await page.goto('/missing/post');
        await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
        await expect(page.getByText('Проверьте адрес или выберите другой пост в ленте.')).toBeVisible();
        await page.getByRole('link', { name: 'К ленте' }).click();
        await expect(page.getByRole('button', { name: 'Показать ещё' })).toBeVisible();
        await register(page, true);
        await page.getByRole('button', { name: 'Сохранить пост 1', exact: true }).click();
        await page.getByRole('link', { name: 'Избранное' }).click();
        await expect(page.locator('.card')).toHaveCount(1);
        await page.getByRole('link', { name: /Post title 1/ }).click();
        await expect(page.getByText('Пост 1', { exact: true })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Открыть комментарии' })).toHaveAttribute(
            'href',
            '/post-1-comments?saved=1',
        );
        await page.getByRole('link', { name: '5 комментариев' }).click();
        await expect(page).toHaveURL(/\/post-1-comments\?saved=1$/);
        await expect(page.getByRole('link', { name: 'К посту' })).toBeVisible();
        await page.getByRole('button', { name: 'Все комментарии' }).click();
        await page.getByRole('menuitemradio', { name: 'Несколько фильтров…' }).click();
        await page.getByLabel('По автору', { exact: true }).fill('Author');
        await page.getByLabel('С вопросами').check();
        await page.getByRole('button', { name: 'Применить' }).click();
        await expect(page.getByRole('button', { name: '2 фильтра' })).toBeVisible();
        await expect(page.getByText('Нет подходящих комментариев')).toBeVisible();
        await page.getByRole('button', { name: 'Сбросить фильтры' }).click();
        await page.getByLabel('Аккаунт, Demo').click();
        await page.getByRole('button', { name: 'Выйти' }).click();
        await page.getByRole('button', { name: 'Добавить комментарий…' }).click();
        const dialog = page.getByRole('dialog');
        await dialog.getByLabel('Электронная почта').fill(crypto.randomUUID() + '@example.org');
        await dialog.getByLabel('Пароль').fill(crypto.randomUUID());
        await dialog.getByRole('button', { name: 'Войти' }).click();
        await expect(dialog.getByRole('alert')).toHaveText('Неверная почта или пароль.');
        await dialog.getByRole('button', { name: 'Закрыть' }).click();
        await page.reload();
        await expect(page.getByRole('heading', { name: '5 комментариев' })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
        expect(errors).toEqual([]);
    });
});
