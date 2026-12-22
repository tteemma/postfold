'use server';

import { getTranslations, getLocale } from 'next-intl/server';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { refresh } from 'next/cache';
import { saveProfile } from '../avatars';
import { getAccount, endSession, startSession } from './index';
import { assertSessionConfig } from './tokens';
import { credentials, displayName } from './schema';
import { allowAttempt } from '../shared/attempts';
import { emailVerificationEnabled } from '../shared/config';
import { findCredentials, registerAccount } from './storage';
import { requestRegistration, redeem } from './registration';
import { sendRegistration } from './mail';
import { prepareThumbnail } from './thumbnail';
import type { AccountActionState } from './types';

const MAX_ACTIVE_ATTEMPTS = 4;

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
    const t = await getTranslations();
    const result = credentials.safeParse(form instanceof FormData && Object.fromEntries(form));
    if (!result.success)
        return {
            error: t('Account.invalidCredentials'),
        };
    const { intent, email, password } = result.data;
    const registration = intent === 'register' ? displayName.safeParse(form.get('name')) : undefined;
    if (registration && !registration.success) return { error: t('Account.invalidName') };

    if (active >= MAX_ACTIVE_ATTEMPTS) return { error: t('Account.busy') };
    active++;
    try {
        assertSessionConfig();
        if (!allowAttempt('login', email)) return { error: t('Account.tooMany') };
        const account = registration ? undefined : findCredentials(email);
        const salt = account?.salt ?? randomBytes(16);
        const key = await derive(password, salt);
        if (registration) {
            if (!allowAttempt('mail', 'global') || !allowAttempt('signup', email))
                return { error: t('Account.tooMany') };
            if (emailVerificationEnabled()) {
                const token = requestRegistration(email, registration.data, salt, key);
                try {
                    await sendRegistration(email, token, (await getLocale()) === 'ru');
                } catch {
                    console.error(JSON.stringify({ event: 'smtp_failed' }));
                    return { error: t('Account.unavailable') };
                }
                return { error: '', notice: t('Account.sent') };
            }
            const id = registerAccount(email, registration.data, salt, key);
            if (!id) return { error: t('Account.registrationFailed') };
            await startSession(id);
        } else {
            if (!account?.passwordHash || !timingSafeEqual(account.passwordHash, key))
                return { error: t('Account.incorrect') };
            await startSession(account.id);
        }
        return { error: '' };
    } catch {
        return { error: t('Account.unavailable') };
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
    const t = await getTranslations();
    const account = await getAccount();
    if (!account || !(form instanceof FormData) || form.get('accountId') !== String(account.id))
        return { error: t('Account.sessionChanged') };
    const name = displayName.safeParse(form.get('name'));
    if (!name.success) return { error: t('Account.invalidName') };
    const file = form.get('avatar');
    let image: Buffer | undefined;
    try {
        if (file !== null) {
            if (!allowAttempt('avatar', String(account.id))) return { error: t('Account.tooMany') };
            image = await prepareThumbnail(file);
            if (!image) return { error: t('Profile.invalidPhoto') };
        }
        await saveProfile(account.id, name.data, image ?? (form.get('remove') === 'yes' ? null : undefined));
    } catch {
        return { error: t('Profile.updateFailed') };
    }
    refresh();
    return { error: '' };
}

/** Требует знания пароля, заданного автором заявки. */
export async function confirmRegistration(token: string, password: string) {
    const t = await getTranslations();
    if (
        typeof token !== 'string' ||
        !/^[a-f0-9]{64}$/.test(token) ||
        typeof password !== 'string' ||
        password.length < 8 ||
        password.length > 128
    )
        return t('Account.invalidLink');
    if (active >= MAX_ACTIVE_ATTEMPTS) return t('Account.busy');
    active++;
    try {
        assertSessionConfig();
        if (!emailVerificationEnabled()) return t('Account.invalidLink');
        if (!allowAttempt('confirm', token)) return t('Account.tooMany');
        const id = await redeem(token, password, derive);
        if (!id) return t('Account.invalidLink');
        await startSession(id);
        return '';
    } catch {
        return t('Account.unavailable');
    } finally {
        active--;
    }
}
