import 'server-only';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { database } from '../shared/database';
import { digest } from './tokens';
import { registerAccount } from './storage';

/** Заменяет прежнюю заявку. Для занятого адреса возвращает undefined, письмо предлагает вход. */
export function requestRegistration(email: string, name: string, salt: Uint8Array, key: Buffer) {
    const db = database();
    const token = randomBytes(32).toString('hex');
    db.prepare('DELETE FROM registrations WHERE expires<=?').run(Date.now());
    const inserted = db
        .prepare(
            `INSERT INTO registrations(email,name,salt,password_hash,digest,expires)
 SELECT ?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM accounts WHERE email=?)
 ON CONFLICT(email) DO UPDATE SET name=excluded.name,salt=excluded.salt,password_hash=excluded.password_hash,digest=excluded.digest,expires=excluded.expires`,
        )
        .run(email, name, salt, key, digest(token), Date.now() + 900000, email);
    return inserted.changes ? token : undefined;
}

/** Погашение и создание аккаунта выполняются под одной блокировкой после асинхронного scrypt. */
export async function redeem(
    token: string,
    password: string,
    derive: (password: string, salt: Uint8Array) => Promise<Buffer>,
) {
    const db = database();
    const hash = digest(token);
    const row = db.prepare('SELECT * FROM registrations WHERE digest=? AND expires>?').get(hash, Date.now());
    if (!row || !(row.salt instanceof Uint8Array) || !(row.password_hash instanceof Uint8Array)) return;
    const key = await derive(password, row.salt);
    if (!timingSafeEqual(key, row.password_hash)) return;
    db.exec('BEGIN IMMEDIATE');
    try {
        const consumed = db
            .prepare('DELETE FROM registrations WHERE digest=? AND expires>?')
            .run(hash, Date.now()).changes;
        const id = consumed ? registerAccount(String(row.email), String(row.name), row.salt, key) : undefined;
        db.exec('COMMIT');
        return id;
    } catch (error) {
        if (db.isTransaction) db.exec('ROLLBACK');
        throw error;
    }
}
