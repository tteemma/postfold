import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { avatarUrl } from '../avatars';
import type { Account } from '@/shared/contracts';
import { database } from '../shared/database';

const SESSION_COOKIE = 'postfold_session';
const LIFETIME_SECONDS = 7 * 24 * 60 * 60;

/** Токен остаётся у клиента. Поиск и отзыв используют только его отпечаток. */
function digest(token: string) {
    return createHash('sha256').update(token).digest('hex');
}

/** Возвращает публичный профиль по действующей сессии или null для гостя и истёкшей сессии. */
export async function getAccount(): Promise<Account | null> {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!token) return null;
    const row = database()
        .prepare(
            `SELECT id,name,avatar_key FROM accounts JOIN sessions
    ON accounts.id = sessions.account_id WHERE digest = ? AND expires > ?`,
        )
        .get(digest(token), Date.now());
    if (!row) return null;
    const account: Account = { id: Number(row.id), name: String(row.name) };
    account.avatar = avatarUrl(account.id, row.avatar_key);
    return account;
}

/** Удаляет отпечаток предъявленного токена и его cookie. Остальные устройства сохраняют доступ. */
export async function endSession() {
    const store = await cookies();
    const token = store.get(SESSION_COOKIE)?.value;
    if (token) {
        database().prepare('DELETE FROM sessions WHERE digest = ?').run(digest(token));
        store.delete(SESSION_COOKIE);
    }
}

/**
 * Меняет токен на семь дней без продления при чтении. В SQLite срок задаётся в миллисекундах,
 * в cookie — в секундах. Secure отключается только для HTTP на локальных адресах.
 */
export async function startSession(accountId: number) {
    await endSession();
    const token = randomBytes(32).toString('hex');
    const db = database();
    db.prepare('DELETE FROM sessions WHERE expires <= ?').run(Date.now());
    db.prepare('INSERT INTO sessions (digest, account_id, expires) VALUES (?,?,?)').run(
        digest(token),
        accountId,
        Date.now() + LIFETIME_SECONDS * 1000,
    );
    const origin = (await headers()).get('origin') ?? '';
    (await cookies()).set(SESSION_COOKIE, token, {
        httpOnly: true,
        path: '/',
        sameSite: 'lax',
        maxAge: LIFETIME_SECONDS,
        secure: !/^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin),
    });
}
