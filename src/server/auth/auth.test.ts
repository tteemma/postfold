import jwt from 'jsonwebtoken';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { confirmRegistration, authenticate, logout, updateProfile } from './actions';
import { ACCESS, REFRESH, digest, issue, rotate } from './tokens';
import { getAccount } from './index';
import { database } from '../shared/database';

vi.mock('next-intl/server', async () => {
    const { createTranslator } = await import('next-intl');
    const { default: messages } = await import('../../app/_i18n/en.json');
    return { getLocale: async () => 'en', getTranslations: async () => createTranslator({ locale: 'en', messages }) };
});
vi.mock('server-only', () => ({}));
const jar = new Map<string, string>();
const set = vi.fn((name: string, value: string) => jar.set(name, value));
vi.mock('next/headers', () => ({
    cookies: async () => ({
        get: (key: string) => ({ value: jar.get(key) }),
        set,
        delete: (key: string) => jar.delete(key),
    }),
    headers: async () => new Headers({ origin: 'https://postfold.example' }),
}));

beforeEach(() => {
    vi.stubEnv('POSTFOLD_AUTH_DB', ':memory:');
    vi.stubEnv('POSTFOLD_EMAIL_VERIFICATION', undefined);
    database().exec('DELETE FROM sessions; DELETE FROM accounts; DELETE FROM registrations; DELETE FROM attempts;');
    mail.mockClear();
    jar.clear();
});
afterEach(() => vi.unstubAllEnvs());

const mail = vi.hoisted(() => vi.fn());
vi.mock('./mail', () => ({ sendRegistration: mail }));
async function submit(intent = 'register', password = 'one long test passphrase', email = 'Reader@Example.org') {
    const form = new FormData();
    form.set('intent', intent);
    form.set('name', '  Reader ');
    form.set('email', email);
    form.set('password', password);
    const result = await authenticate({ error: '' }, form);
    if (!result.notice) return result;
    return { error: await confirmRegistration(mail.mock.calls.at(-1)?.[1], password) };
}

test.each([undefined, 'false', 'true'])(
    'registration, session rotation, logout and case-insensitive login (verification=%s)',
    async (mode) => {
        vi.stubEnv('POSTFOLD_EMAIL_VERIFICATION', mode);
        expect(await getAccount()).toBeNull();
        const password = 'Test0008';
        expect(await submit('register', password)).toEqual({ error: '' });
        for (const name of [ACCESS, REFRESH])
            expect(set).toHaveBeenCalledWith(
                name,
                expect.any(String),
                expect.objectContaining({ secure: true, httpOnly: true, sameSite: 'lax' }),
            );
        const first = jar.get(ACCESS);
        expect.assert(first);
        expect(await getAccount()).toEqual({ id: 1, name: 'Reader' });
        const refresh = jar.get(REFRESH);
        expect.assert(refresh);
        expect(database().prepare('SELECT digest, access_digest FROM sessions').get()).toEqual({
            digest: digest(refresh),
            access_digest: digest(first),
        });
        expect((await submit('register', password)).error).toBeTruthy();
        await logout();
        expect(rotate(undefined, refresh)).toBeUndefined();
        jar.set(ACCESS, first);
        expect(await getAccount()).toBeNull();
        expect((await submit('login', 'a wrong password')).error).toBeTruthy();
        expect(await getAccount()).toBeNull();
        expect(await submit('login', password, 'reader@example.org')).toEqual({
            error: '',
        });
        expect(jar.get(ACCESS)).not.toEqual(first);
        expect(await getAccount()).toEqual({ id: 1, name: 'Reader' });
        database().exec('UPDATE sessions SET expires=0');
        expect(await getAccount()).toBeNull();
    },
);

test('по умолчанию регистрация сразу создаёт сессию без заявки и не заменяет занятый аккаунт', async () => {
    expect(await submit()).toEqual({ error: '' });
    expect(await getAccount()).toMatchObject({ name: 'Reader' });
    await logout();
    expect((await submit('register', 'different password', 'reader@example.org')).error).toBeTruthy();
    expect(await getAccount()).toBeNull();
    expect(mail).not.toHaveBeenCalled();
    expect(database().prepare('SELECT 1 FROM registrations').get()).toBeUndefined();
    vi.stubEnv('POSTFOLD_EMAIL_VERIFICATION', 'true');
    expect(await submit('login')).toEqual({ error: '' });
});

test('неизвестное значение флага не отключает проверку молча', async () => {
    vi.stubEnv('POSTFOLD_EMAIL_VERIFICATION', 'treu');
    expect((await submit()).error).toBeTruthy();
    expect(mail).not.toHaveBeenCalled();
    expect(database().prepare('SELECT 1 FROM accounts').get()).toBeUndefined();
});

test('invalid input and throttled requests create no accounts', async () => {
    expect((await submit('register', 'short07')).error).toBeTruthy();
    expect((await submit('register', undefined, 'bad')).error).toBeTruthy();
    expect((await submit('login')).error).toBeTruthy();
    database().exec('UPDATE attempts SET total=10');
    expect((await submit()).error).toMatch(/too many/i);
    expect(database().prepare('SELECT id FROM accounts').get()).toBeUndefined();
    expect(await getAccount()).toBeNull();
});

vi.mock('next/cache', () => ({ refresh: vi.fn() }));

test('profile edits require the same session and a valid thumbnail', async () => {
    const form = new FormData();
    form.set('name', 'Updated');
    form.set('accountId', '1');
    expect((await updateProfile(form)).error).toBeTruthy();
    await submit();
    form.set('accountId', '2');
    expect((await updateProfile(form)).error).toBeTruthy();
    form.set('accountId', '1');
    form.set('avatar', new File(['bad'], 'photo.png', { type: 'image/png' }));
    expect((await updateProfile(form)).error).toBeTruthy();
    expect((await getAccount())?.name).toBe('Reader');
    form.delete('avatar');
    expect((await updateProfile(form)).error).toBe('');
    expect((await getAccount())?.name).toBe('Updated');
});

test('single-use refresh, absolute expiry and independent devices', async () => {
    await submit();
    const access = jar.get(ACCESS);
    const refresh = jar.get(REFRESH);
    expect.assert(access && refresh);
    const row = database().prepare('SELECT expires, access_expires FROM sessions').get();
    expect(Number(row?.expires) - Number(row?.access_expires)).toBe((7 * 24 * 60 - 15) * 60000);
    expect(rotate(access, refresh)).toBeUndefined();
    const other = issue(1);
    database().prepare('UPDATE sessions SET access_expires=0 WHERE digest=?').run(digest(refresh));
    expect(await getAccount()).toBeNull();
    const next = rotate(access, refresh);
    expect.assert(next);
    expect(next.expires).toBe(row?.expires);
    expect(rotate(access, refresh)).toBeUndefined();
    expect(rotate(undefined, undefined, next.refresh)).toBeUndefined();
    jar.set(ACCESS, next.access);
    expect((await getAccount())?.id).toBe(1);
    const rotated = rotate(undefined, next.refresh);
    expect.assert(rotated);
    expect(await getAccount()).toBeNull();
    jar.delete(ACCESS);
    jar.set(REFRESH, rotated.refresh);
    await logout();
    expect(rotate(undefined, rotated.refresh)).toBeUndefined();
    jar.set(ACCESS, other.access);
    expect((await getAccount())?.id).toBe(1);
    database().exec('UPDATE sessions SET expires=0');
    expect(rotate(undefined, other.refresh)).toBeUndefined();
});

test('logout racing a refresh revokes the winning pair', async () => {
    await submit();
    jar.delete(ACCESS);
    const next = rotate(undefined, jar.get(REFRESH));
    expect.assert(next);
    await logout();
    jar.set(ACCESS, next.access);
    expect(await getAccount()).toBeNull();
    expect(rotate(undefined, next.refresh)).toBeUndefined();
});

test('both JWTs have signed, distinct identities and fixed deadlines', async () => {
    await submit();
    const key = Buffer.from(String(process.env.POSTFOLD_JWT_SECRET), 'hex');
    const ids = new Set();
    for (const [cookie, audience, lifetime] of [
        [ACCESS, 'access', 900],
        [REFRESH, 'refresh', 604800],
    ] as const) {
        const token = jar.get(cookie);
        expect.assert(token);
        const claims = jwt.verify(token, key, { algorithms: ['HS256'], issuer: 'postfold', audience });
        expect.assert(typeof claims !== 'string' && claims.iat);
        expect(claims).toMatchObject({
            sub: '1',
            jti: expect.stringMatching(/^[a-f0-9]{64}$/),
            exp: claims.iat + lifetime,
        });
        ids.add(claims.jti);
    }
    expect(ids.size).toBe(2);
});

test('matching SQLite digests cannot bypass JWT validation', async () => {
    await submit();
    const key = Buffer.from(String(process.env.POSTFOLD_JWT_SECRET), 'hex');
    const original = issue(1);
    database().exec('DELETE FROM sessions');
    const insert = database().prepare(
        'INSERT INTO sessions (account_id, access_digest, digest, access_expires, expires) VALUES (1,?,?,?,?)',
    );
    for (const [token, swapped] of [
        [original.access, original.refresh],
        [original.refresh, original.access],
    ]) {
        const claims = jwt.decode(token);
        expect.assert(claims && typeof claims !== 'string' && claims.iat);
        for (const invalid of [
            swapped,
            jwt.sign(claims, Buffer.alloc(32)),
            jwt.sign(claims, key, { algorithm: 'HS384' }),
            jwt.sign({ ...claims, iss: 'other' }, key),
            jwt.sign({ ...claims, sub: '2' }, key),
            jwt.sign({ ...claims, jti: '' }, key),
            jwt.sign({ ...claims, iat: claims.iat + 60 }, key),
            jwt.sign({ ...claims, iat: claims.iat - 60, exp: claims.iat }, key),
        ]) {
            insert.run(digest(invalid), digest(invalid), original.expires, original.expires);
            jar.set(ACCESS, invalid);
            if (token === original.access) expect(await getAccount()).toBeNull();
            else expect(rotate(undefined, invalid)).toBeUndefined();
            database().exec('DELETE FROM sessions');
        }
    }
});

test('opaque refresh migrates once even with a live opaque access', async () => {
    await submit();
    const access = 'aa'.repeat(32);
    const refresh = 'bb'.repeat(32);
    const expires = Date.now() + 90000;
    const update = database().prepare('UPDATE sessions SET access_digest=?, digest=?, expires=?');
    for (const invalid of ['a'.repeat(63), 'x'.repeat(64), 'b'.repeat(65)]) {
        update.run(digest(access), digest(invalid), expires);
        expect(rotate(access, invalid)).toBeUndefined();
    }
    update.run(digest(access), digest(refresh), expires);
    jar.set(ACCESS, access);
    expect(await getAccount()).toBeNull();
    expect(rotate(access, 'cc'.repeat(32))).toBeUndefined();
    const next = rotate(access, refresh);
    expect.assert(next);
    expect(next).toMatchObject({ expires, accessExpires: expires });
    expect(rotate(undefined, refresh)).toBeUndefined();
    jar.set(ACCESS, next.access);
    expect((await getAccount())?.id).toBe(1);
    expect(rotate(undefined, next.refresh)?.expires).toBe(expires);
});

test.each([undefined, 'a'.repeat(63), 'z'.repeat(64)])(
    'invalid server secret prevents registration (%#)',
    async (value) => {
        vi.stubEnv('POSTFOLD_JWT_SECRET', value);
        expect(() => issue(1)).toThrow('POSTFOLD_JWT_SECRET');
        expect((await submit()).error).toBeTruthy();
        expect(database().prepare('SELECT id FROM accounts').get()).toBeUndefined();
    },
);

test('malformed JWT payloads fail closed and a valid refresh recovers a broken access', async () => {
    await submit();
    const refresh = jar.get(REFRESH);
    expect.assert(refresh);
    const [header, , signature] = refresh.split('.');
    const malformed = [header, Buffer.from('{').toString('base64url'), signature].join('.');
    jar.set(ACCESS, malformed);
    expect(await getAccount()).toBeNull();
    expect(rotate(undefined, malformed)).toBeUndefined();
    const next = rotate(malformed, refresh);
    expect.assert(next);
    jar.set(ACCESS, next.access);
    expect((await getAccount())?.id).toBe(1);
    expect(rotate(undefined, refresh)).toBeUndefined();
});

test('ошибочные загрузки расходуют отдельный лимит и не блокируют вход', async () => {
    await submit();
    const form = new FormData();
    form.set('accountId', '1');
    form.set('name', 'Reader');
    form.set('avatar', new File(['invalid'], 'invalid.png'));
    for (let i = 0; i < 10; i++) expect((await updateProfile(form)).error).not.toMatch(/too many/i);
    expect((await updateProfile(form)).error).toMatch(/too many/i);
    expect((await submit('login')).error).toBe('');
});

test('повторная заявка заменяет токен, GET не нужен, параллельное погашение однократно', async () => {
    vi.stubEnv('POSTFOLD_EMAIL_VERIFICATION', 'true');
    const form = new FormData();
    const password = 'one long test passphrase';
    for (const [key, value] of Object.entries({
        name: 'Reader',
        intent: 'register',
        email: 'reader@example.org',
        password,
    }))
        form.set(key, value);
    const request = () => authenticate({ error: '' }, form);
    const first = await request();
    expect(first.notice).toBeTruthy();
    const token = () => String(mail.mock.calls.at(-1)?.[1]);
    const old = token();
    vi.stubEnv('POSTFOLD_EMAIL_VERIFICATION', 'false');
    expect(await confirmRegistration(old, password)).toBeTruthy();
    expect(await getAccount()).toBeNull();
    vi.stubEnv('POSTFOLD_EMAIL_VERIFICATION', 'true');
    expect(await request()).toEqual(first);
    expect(await getAccount()).toBeNull();
    expect(await confirmRegistration(old, password)).toBeTruthy();
    expect(await confirmRegistration(token(), password + 'x')).toBeTruthy();
    const responses = await Promise.all([
        confirmRegistration(token(), password),
        confirmRegistration(token(), password),
    ]);
    expect(responses.filter((value) => !value)).toHaveLength(1);
    await logout();
    expect(await request()).toEqual(first);
    expect(await getAccount()).toBeNull();
    expect(await confirmRegistration(token(), password)).toBeTruthy();
});

test('истёкшая заявка и ошибка SMTP не создают сессию', async () => {
    vi.stubEnv('POSTFOLD_EMAIL_VERIFICATION', 'true');
    const form = new FormData();
    const password = 'one long test passphrase';
    for (const [key, value] of Object.entries({
        name: 'Reader',
        intent: 'register',
        email: 'expired@example.org',
        password,
    }))
        form.set(key, value);
    const request = () => authenticate({ error: '' }, form);
    expect((await request()).notice).toBeTruthy();
    const token = mail.mock.calls.at(-1)?.[1];
    const db = database();
    expect(db.prepare('SELECT digest FROM registrations WHERE email=?').get('expired@example.org')?.digest).toBe(
        digest(token),
    );
    db.exec('UPDATE registrations SET expires=0');
    expect(await confirmRegistration(token, password)).toBeTruthy();
    mail.mockRejectedValueOnce(Error('smtp'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
        expect((await request()).error).toBeTruthy();
        expect(log).toHaveBeenCalledWith(JSON.stringify({ event: 'smtp_failed' }));
    } finally {
        log.mockRestore();
    }
    expect(await getAccount()).toBeNull();
    expect(db.prepare('SELECT 1 FROM accounts').get()).toBeUndefined();
});
