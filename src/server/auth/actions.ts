'use server';

import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { database } from '../shared/database';
import { refresh } from 'next/cache';
import sharp from 'sharp';
import { getAccount, endSession, startSession } from './index';

const credentials = z.object({
    intent: z.enum(['register', 'login']),
    email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
    password: z.string().min(15).max(128),
});
const displayName = z.string().trim().min(1).max(60);

function derive(password: string, salt: Uint8Array) {
    return new Promise<Buffer>((resolve, reject) => {
        scrypt(password, salt, 32, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, (error, key) => {
            if (error) reject(error);
            else resolve(key);
        });
    });
}

function allowAttempt(email: string) {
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

let active = 0;

export async function authenticate(_previous: { error: string }, form: FormData): Promise<{ error: string }> {
    const result = credentials.safeParse(form instanceof FormData && Object.fromEntries(form));
    if (!result.success)
        return {
            error: 'Enter a valid email and a password with 15–128 characters.',
        };
    const { intent, email, password } = result.data;
    const name = displayName.safeParse(form.get('name'));
    if (intent === 'register' && !name.success) return { error: 'Enter a display name with 1–60 characters.' };

    if (active >= 4) return { error: 'Please try again in a moment.' };
    active++;
    try {
        if (!allowAttempt(email)) return { error: 'Too many attempts. Try again in a minute.' };
        const db = database();
        const account = db.prepare('SELECT id,salt,password_hash FROM accounts WHERE email=?').get(email);
        const salt = account?.salt instanceof Uint8Array ? account.salt : randomBytes(16);
        const key = await derive(password, salt);
        if (intent === 'register') {
            const row = db
                .prepare(
                    `INSERT INTO accounts (email,name,salt,password_hash)
        VALUES (?,?,?,?) ON CONFLICT(email) DO NOTHING RETURNING id`,
                )
                .get(email, name.data!, salt, key);
            if (!row) return { error: 'Could not create account. Try signing in.' };
            await startSession(Number(row.id));
        } else {
            if (
                !account ||
                !(account.password_hash instanceof Uint8Array) ||
                !timingSafeEqual(account.password_hash, key)
            )
                return { error: 'Incorrect email or password.' };
            await startSession(Number(account.id));
        }
        return { error: '' };
    } catch {
        return { error: 'Account service unavailable. Please try again.' };
    } finally {
        active--;
    }
}

export async function logout(): Promise<void> {
    await endSession();
}

export async function updateProfile(form: FormData) {
    const account = await getAccount();
    if (!account || !(form instanceof FormData) || form.get('accountId') !== String(account.id))
        return { error: 'Your session changed. Reload and sign in again.' };
    const name = displayName.safeParse(form.get('name'));
    if (!name.success) return { error: 'Enter a display name with 1–60 characters.' };
    const file = form.get('avatar');
    let image: Buffer | undefined;
    if (file !== null) {
        const invalid = { error: 'Choose a valid image.' };
        if (!(file instanceof File) || !file.size || file.size > 512 * 1024) return invalid;
        try {
            const bytes = Buffer.from(await file.arrayBuffer());
            if (bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a') return invalid;
            image = await sharp(bytes, { limitInputPixels: 256 * 256 })
                .resize(160, 160)
                .webp({ quality: 85 })
                .toBuffer();
        } catch {
            return invalid;
        }
    }
    const db = database();
    db.exec('BEGIN IMMEDIATE');
    try {
        db.prepare('UPDATE accounts SET name=? WHERE id=?').run(name.data, account.id);
        if (image) db.prepare('INSERT OR REPLACE INTO avatars (account_id,image) VALUES (?,?)').run(account.id, image);
        else if (form.get('remove') === 'yes') db.prepare('DELETE FROM avatars WHERE account_id=?').run(account.id);
        db.exec('COMMIT');
    } catch (error) {
        db.exec('ROLLBACK');
        throw error;
    }
    refresh();
    return { error: '' };
}
