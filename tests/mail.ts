import { expect, type Page } from '@playwright/test';

/** Читает письмо только из локального тестового SMTP. */
export async function confirmMail(page: Page, email: string, password: string) {
    const path = page.url();
    await expect(page.getByRole('dialog').getByRole('status')).toContainText('instructions');
    expect((await page.context().cookies()).filter((c) => c.name.startsWith('postfold_access'))).toHaveLength(0);
    const response = await page.request.get('http://127.0.0.1:3219/mail/' + email);
    const token = await response.text();
    expect(token).toMatch(/^[a-f0-9]{64}$/);
    await page.goto('/confirm#confirm=' + token);
    await expect(page).toHaveURL(/\/confirm$/);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Confirm registration' }).click();
    await page.waitForURL('http://localhost:3215/');
    await page.goto(path);
}
