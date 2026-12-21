import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { authenticate, logout, updateProfile } from './actions';
import { getAccount } from './index';
import { database } from '../shared/database';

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
    database().exec('DELETE FROM sessions; DELETE FROM accounts; DELETE FROM attempts;');
    jar.clear();
});
afterEach(() => vi.unstubAllEnvs());

function submit(intent = 'register', password = 'one long test passphrase', email = 'Reader@Example.org') {
    const form = new FormData();
    form.set('intent', intent);
    form.set('name', '  Reader ');
    form.set('email', email);
    form.set('password', password);
    return authenticate({ error: '' }, form);
}

test('registration, session rotation, logout and case-insensitive login', async () => {
    expect(await getAccount()).toBeNull();
    expect(await submit()).toEqual({ error: '' });
    expect(set).toHaveBeenCalledWith(
        'postfold_session',
        expect.any(String),
        expect.objectContaining({ secure: true, httpOnly: true, sameSite: 'lax' }),
    );
    const first = jar.get('postfold_session');
    expect.assert(first);
    expect(await getAccount()).toEqual({ id: 1, name: 'Reader' });
    expect(database().prepare('SELECT digest FROM sessions').get()?.digest).not.toBe(first);
    expect((await submit()).error).toBeTruthy();
    await logout();
    jar.set('postfold_session', first);
    expect(await getAccount()).toBeNull();
    expect((await submit('login', 'a wrong password')).error).toBeTruthy();
    expect(await getAccount()).toBeNull();
    expect(await submit('login', undefined, 'reader@example.org')).toEqual({
        error: '',
    });
    expect(jar.get('postfold_session')).not.toEqual(first);
    expect(await getAccount()).toEqual({ id: 1, name: 'Reader' });
    database().exec('UPDATE sessions SET expires=0');
    expect(await getAccount()).toBeNull();
});

test('invalid input and throttled requests create no accounts', async () => {
    expect((await submit('register', 'short')).error).toBeTruthy();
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
