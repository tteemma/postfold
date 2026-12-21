'use server';

import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { refresh } from 'next/cache';
import { saveProfile } from '../avatars';
import { getAccount, endSession, startSession } from './index';
import { assertSessionConfig } from './tokens';
import { credentials, displayName } from './schema';
import { allowAttempt, findCredentials, registerAccount } from './storage';
import { prepareThumbnail } from './thumbnail';
import type { AccountActionState } from './types';

const MAX_ACTIVE_ATTEMPTS = 4;
const INVALID_NAME = 'Enter a display name with 1–60 characters.';

/** Параметры scrypt общие для новых записей и проверки сохранённых хешей. */
function derive(password: string, salt: Uint8Array) {
    return new Promise<Buffer>((resolve, reject) => {
        scrypt(password, salt, 32, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, (error, key) => {
            if (error) reject(error);
            else resolve(key);
        });
    });
}

let active = 0;

/**
 * Вход и регистрация проходят общий лимит параллельных операций в процессе.
 * Даже для неизвестного адреса вычисляем ключ со случайной солью. При успехе меняем сессию.
 */
export async function authenticate(_previous: AccountActionState, form: FormData): Promise<AccountActionState> {
    const result = credentials.safeParse(form instanceof FormData && Object.fromEntries(form));
    if (!result.success)
        return {
            error: 'Enter a valid email and a password with 15–128 characters.',
        };
    const { intent, email, password } = result.data;
    const registration = intent === 'register' ? displayName.safeParse(form.get('name')) : undefined;
    if (registration && !registration.success) return { error: INVALID_NAME };

    if (active >= MAX_ACTIVE_ATTEMPTS) return { error: 'Please try again in a moment.' };
    active++;
    try {
        assertSessionConfig();
        if (!allowAttempt(email)) return { error: 'Too many attempts. Try again in a minute.' };
        const account = findCredentials(email);
        const salt = account?.salt ?? randomBytes(16);
        const key = await derive(password, salt);
        if (registration) {
            const id = registerAccount(email, registration.data, salt, key);
            if (id === undefined) return { error: 'Could not create account. Try signing in.' };
            await startSession(id);
        } else {
            if (!account?.passwordHash || !timingSafeEqual(account.passwordHash, key))
                return { error: 'Incorrect email or password.' };
            await startSession(account.id);
        }
        return { error: '' };
    } catch {
        return { error: 'Account service unavailable. Please try again.' };
    } finally {
        active--;
    }
}

/** Завершает только сессию, указанную в cookie текущего запроса. */
export async function logout(): Promise<void> {
    await endSession();
}

/**
 * Сверяет ID формы с текущей сессией, чтобы устаревшая форма не изменила другой аккаунт.
 * Новое фото имеет приоритет над удалением. Обновляем интерфейс только после записи профиля.
 */
export async function updateProfile(form: FormData): Promise<AccountActionState> {
    const account = await getAccount();
    if (!account || !(form instanceof FormData) || form.get('accountId') !== String(account.id))
        return { error: 'Your session changed. Reload and sign in again.' };
    const name = displayName.safeParse(form.get('name'));
    if (!name.success) return { error: INVALID_NAME };
    const file = form.get('avatar');
    let image: Buffer | undefined;
    if (file !== null) {
        image = await prepareThumbnail(file);
        if (!image) return { error: 'Choose a valid image.' };
    }
    try {
        await saveProfile(account.id, name.data, image ?? (form.get('remove') === 'yes' ? null : undefined));
    } catch {
        return { error: 'Couldn’t save profile. Please try again.' };
    }
    refresh();
    return { error: '' };
}
