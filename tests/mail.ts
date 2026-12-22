import { expect, type Page } from '@playwright/test';

/** Проверяет выбранный режим регистрации. Письма читает только из локального тестового SMTP. */
export async function finishRegistration(page: Page, email: string, password: string, russian = false) {
    const path = page.url();
    if (process.env.POSTFOLD_EMAIL_VERIFICATION === 'false') {
        await expect(page.getByRole('dialog')).toBeHidden();
        await expect(page).toHaveURL(path);
        const response = await page.request.get('http://127.0.0.1:3219/mail/' + email);
        expect(await response.text()).toBe('');
        return;
    }
    await expect(page.getByRole('dialog').getByRole('status')).toContainText(
        russian ? 'отправили инструкции' : 'instructions',
    );
    expect((await page.context().cookies()).filter((c) => c.name.startsWith('postfold_access'))).toHaveLength(0);
    const response = await page.request.get('http://127.0.0.1:3219/mail/' + email);
    const token = await response.text();
    expect(token).toMatch(/^[a-f0-9]{64}$/);
    await page.goto('/confirm#confirm=' + token);
    await expect(page).toHaveURL(/\/confirm$/);
    await page.getByLabel(russian ? 'Пароль' : 'Password').fill(password);
    await page.getByRole('button', { name: russian ? 'Подтвердить регистрацию' : 'Confirm registration' }).click();
    await page.waitForURL('http://localhost:3215/');
    await page.goto(path);
}

/** Регистрирует аккаунт на изолированном стенде с тестовым почтовым ящиком. */
export async function register(page: Page, russian = false) {
    const email = crypto.randomUUID() + '@example.org';
    const password = crypto.randomUUID();
    await page
        .getByRole('button', { name: russian ? 'Войти' : 'Sign in', exact: true })
        .first()
        .click();
    const dialog = page.getByRole('dialog');
    const create = russian ? 'Создать аккаунт' : 'Create account';
    await dialog.getByText(create, { exact: true }).click();
    await dialog.getByLabel(russian ? 'Имя' : 'Name', { exact: true }).fill('Demo');
    await dialog.getByLabel(russian ? 'Электронная почта' : 'Email').fill(email);
    await dialog.getByLabel(russian ? 'Пароль' : 'Password').fill(password);
    await dialog.getByRole('button', { name: create }).click();
    await finishRegistration(page, email, password, russian);
    await expect(dialog).toBeHidden();
    await expect(page.getByLabel(russian ? 'Аккаунт, Demo' : 'Account, Demo')).toBeVisible();
    return { email, password };
}
