import 'server-only';
import { database } from '../shared/database';
import type { StoredCredentials } from './types';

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
