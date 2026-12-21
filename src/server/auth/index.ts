import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import type { Account } from '@/shared/contracts';
import { database } from '../shared/database';

const cookieName = 'postfold_session';
const lifetime = 7 * 24 * 60 * 60;

function digest(token: string) {
    return createHash('sha256').update(token).digest('hex');
}

export async function getAccount(): Promise<Account | null> {
    const token = (await cookies()).get(cookieName)?.value;
    if (!token) return null;
    const row = database()
        .prepare(
            `SELECT id,name,image FROM accounts JOIN sessions
    ON accounts.id = sessions.account_id LEFT JOIN avatars ON avatars.account_id = accounts.id WHERE digest = ? AND expires > ?`,
        )
        .get(digest(token), Date.now());
    if (!row) return null;
    const account: Account = { id: Number(row.id), name: String(row.name) };
    if (row.image instanceof Uint8Array)
        account.avatar = 'data:image/webp;base64,' + Buffer.from(row.image).toString('base64');
    return account;
}

export async function endSession() {
    const store = await cookies();
    const token = store.get(cookieName)?.value;
    if (token) {
        database().prepare('DELETE FROM sessions WHERE digest = ?').run(digest(token));
        store.delete(cookieName);
    }
}

export async function startSession(accountId: number) {
    await endSession();
    const token = randomBytes(32).toString('hex');
    const db = database();
    db.prepare('DELETE FROM sessions WHERE expires <= ?').run(Date.now());
    db.prepare('INSERT INTO sessions (digest, account_id, expires) VALUES (?,?,?)').run(
        digest(token),
        accountId,
        Date.now() + lifetime * 1000,
    );
    const origin = (await headers()).get('origin') ?? '';
    (await cookies()).set(cookieName, token, {
        httpOnly: true,
        path: '/',
        sameSite: 'lax',
        maxAge: lifetime,
        secure: !/^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin),
    });
}
