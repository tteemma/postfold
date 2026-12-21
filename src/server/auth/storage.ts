import 'server-only';
import { createHash } from 'node:crypto';
import { database } from '../shared/database';
import type { StoredCredentials } from './types';

/** Первые десять попыток на нормализованный email в минутном окне. Счётчик хранит только SHA-256 адреса. */
export function allowAttempt(email: string) {
    const db = database();
    const now = Date.now();
    db.prepare('DELETE FROM attempts WHERE expires <= ?').run(now);
    const digest = createHash('sha256').update(email).digest('hex');
    return (
        db
            .prepare(
                `INSERT INTO attempts (digest,total,expires) VALUES (?,1,?)
    ON CONFLICT(digest) DO UPDATE SET total=total+1 WHERE total < 10`,
            )
            .run(digest, now + 60000).changes === 1
    );
}

/** Соль и хеш остаются в модуле авторизации. Типы BLOB проверяются перед использованием. */
export function findCredentials(email: string): StoredCredentials | undefined {
    const row = database().prepare('SELECT id,salt,password_hash FROM accounts WHERE email=?').get(email);
    if (!row) return;
    return {
        id: Number(row.id),
        salt: row.salt instanceof Uint8Array ? row.salt : undefined,
        passwordHash: row.password_hash instanceof Uint8Array ? row.password_hash : undefined,
    };
}

/** Уникальность email проверяет SQLite. При конфликте существующий аккаунт не меняется. */
export function registerAccount(email: string, name: string, salt: Uint8Array, key: Buffer) {
    const row = database()
        .prepare(
            `INSERT INTO accounts (email,name,salt,password_hash)
             VALUES (?,?,?,?) ON CONFLICT(email) DO NOTHING RETURNING id`,
        )
        .get(email, name, salt, key);
    return row && Number(row.id);
}
