import { finishRegistration } from './mail';
import { expect, test } from '@playwright/test';

test('refresh before SSR, protected action and logout without access', async ({ page, context }) => {
    test.skip(!!process.env.BASE_URL, 'Uses an isolated database');
    await page.goto('/post-9');
    await page.getByRole('button', { name: 'Sign in' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByText('Create account').click();
    await dialog.getByLabel('Name', { exact: true }).fill('Token Reader');
    const email = crypto.randomUUID() + '@example.org';
    const password = crypto.randomUUID().slice(0, 8);
    await dialog.getByLabel('Email').fill(email);
    await dialog.getByLabel('Password').fill(password);
    await dialog.getByRole('button', { name: 'Create account' }).click();
    await finishRegistration(page, email, password);
    const account = page.getByLabel('Account, Token Reader');
    await expect(account).toBeVisible();

    const pair = async () => (await context.cookies()).filter(({ name }) => /^postfold_(access|refresh)$/.test(name));
    const initial = await pair();
    expect(initial).toHaveLength(2);
    for (const cookie of initial)
        expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'Lax', path: '/', secure: false });
    await context.clearCookies({ name: 'postfold_access' });
    await page.reload();
    await expect(account).toBeVisible();
    const renewed = await pair();
    expect(renewed).toHaveLength(2);
    for (const cookie of renewed) expect(initial.map((item) => item.value)).not.toContain(cookie.value);

    const body = crypto.randomUUID();
    await page.getByLabel('Comment', { exact: true }).fill(body);
    await context.clearCookies({ name: 'postfold_access' });
    await page.getByRole('button', { name: 'Post comment' }).click();
    await expect(page.getByText(body, { exact: true })).toBeVisible();
    await expect.poll(pair).toHaveLength(2);
    const current = await pair();
    expect(current).toHaveLength(2);
    for (const cookie of current) expect(renewed.map((item) => item.value)).not.toContain(cookie.value);

    await page.reload();
    await expect(page.getByText(body, { exact: true })).toBeVisible();
    await account.click();
    await context.clearCookies({ name: 'postfold_access' });
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
    expect(await pair()).toEqual([]);
    await context.addCookies(current);
    await page.reload();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
});
