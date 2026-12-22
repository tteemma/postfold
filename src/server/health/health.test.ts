import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { database } from '../shared/database';
import { isReady } from './index';
vi.mock('server-only', () => ({}));
beforeEach(() => {
    vi.stubEnv('POSTFOLD_AUTH_DB', ':memory:');
    vi.stubEnv('POSTFOLD_EMAIL_VERIFICATION', undefined);
    vi.stubEnv('S3_ENDPOINT', undefined);
    vi.stubEnv('POSTS_ORIGIN', undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
});

test.each([
    ['POSTFOLD_JWT_SECRET', 'short'],
    ['POSTFOLD_EMAIL_VERIFICATION', 'typo'],
    ['POSTS_ORIGIN', 'file:///secret'],
    ['S3_ENDPOINT', 'https://secret@example.org'],
])('некорректная настройка %s не попадает в журнал', (key, value) => {
    vi.stubEnv(key, value);
    expect(isReady('test')).toBe(false);
    expect(console.error).toHaveBeenCalledWith(
        JSON.stringify({ event: 'readiness_failed', requestId: 'test', stage: 'configuration' }),
    );
});

test('готовность проверяет SQLite при каждом запросе', () => {
    expect(isReady('first')).toBe(true);
    database().exec('ALTER TABLE accounts RENAME TO unavailable');
    try {
        expect(isReady('second')).toBe(false);
        expect(console.error).toHaveBeenCalledWith(expect.stringContaining('"stage":"database"'));
    } finally {
        database().exec('ALTER TABLE unavailable RENAME TO accounts');
    }
    expect(isReady('third')).toBe(true);
});

test('SMTP нужен только при подтверждении почты, ограничения production действуют в обоих режимах', () => {
    vi.stubEnv('POSTFOLD_ENV', 'production');
    vi.stubEnv('POSTFOLD_PUBLIC_URL', 'https://postfold.example');
    vi.stubEnv('SMTP_HOST', undefined);
    expect(isReady('default')).toBe(true);
    vi.stubEnv('POSTFOLD_EMAIL_VERIFICATION', 'true');
    expect(isReady('missing-smtp')).toBe(false);
    vi.stubEnv('POSTFOLD_EMAIL_VERIFICATION', 'false');
    vi.stubEnv('POSTS_ORIGIN', 'https://test.example');
    expect(isReady('test-api')).toBe(false);
});

test('боевое окружение не принимает локальный почтовый стенд', () => {
    vi.stubEnv('POSTFOLD_EMAIL_VERIFICATION', 'true');
    vi.stubEnv('POSTFOLD_ENV', 'production');
    vi.stubEnv('POSTFOLD_PUBLIC_URL', 'http://localhost:3000');
    vi.stubEnv('SMTP_HOST', 'mailpit');
    vi.stubEnv('SMTP_PORT', '1025');
    expect(isReady('smtp')).toBe(false);
});
