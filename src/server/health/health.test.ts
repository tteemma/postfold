import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { database } from '../shared/database';
import { isReady } from './index';
vi.mock('server-only', () => ({}));
beforeEach(() => {
    vi.stubEnv('POSTFOLD_AUTH_DB', ':memory:');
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

test('боевое окружение не принимает локальный почтовый стенд', () => {
    vi.stubEnv('POSTFOLD_ENV', 'production');
    vi.stubEnv('POSTFOLD_PUBLIC_URL', 'http://localhost:3000');
    vi.stubEnv('SMTP_HOST', 'mailpit');
    vi.stubEnv('SMTP_PORT', '1025');
    expect(isReady('smtp')).toBe(false);
});
