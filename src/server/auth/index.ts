import 'server-only';
import { ACCESS, REFRESH, LEGACY, activeAccount, issue, revoke, sessionCookies } from './tokens';
import { cookies, headers } from 'next/headers';
import { avatarUrl } from '../avatars';
import type { Account } from '@/shared/contracts';

export { assertSessionConfig } from './tokens';
export { renewSession } from './renew';

/** Возвращает публичный профиль по действующей сессии или null для гостя и истёкшей сессии. */
export async function getAccount(): Promise<Account | null> {
    const token = (await cookies()).get(ACCESS)?.value;
    const row = activeAccount(token);
    if (!row) return null;
    const account: Account = { id: Number(row.id), name: String(row.name) };
    account.avatar = avatarUrl(account.id, row.avatar_key);
    return account;
}

/** Отзывает сессию текущего устройства даже без access. */
export async function endSession() {
    const store = await cookies();
    revoke(store.get(ACCESS)?.value, store.get(REFRESH)?.value, store.get(LEGACY)?.value);
    for (const name of [ACCESS, REFRESH, LEGACY]) store.delete(name);
}

/** При успешной аутентификации заменяет прежнюю пару на этом устройстве. */
export async function startSession(accountId: number) {
    await endSession();
    const origin = (await headers()).get('origin') ?? '';
    const store = await cookies();
    for (const { name, value, options } of sessionCookies(issue(accountId), origin)) store.set(name, value, options);
}
