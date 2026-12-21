import { database } from '../shared/database';
import { beforeEach, afterEach, expect, test, vi } from 'vitest';
import { getAccount } from '../auth';
import { publish } from './actions';
import { getComments } from './index';

vi.mock('server-only', () => ({}));

vi.mock('../auth', () => ({
    getAccount: vi.fn(async () => ({ id: 7, name: 'Reader' })),
}));

beforeEach(() => {
    vi.stubEnv('POSTFOLD_AUTH_DB', ':memory:');
    database().exec(
        "DELETE FROM comments; INSERT OR IGNORE INTO accounts(id,name,email,salt,password_hash) VALUES(7,'Reader','private@example.org',X'00',X'00')",
    );
});
afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
});

const fields = {
    name: 'Reader',
    email: 'reader-7@example.invalid',
    body: 'Hello',
};
function form() {
    const data = new FormData();
    data.set('accountId', '7');
    data.set('body', fields.body);
    return data;
}

test('a dropped comments request retries once within the original budget', async () => {
    const comments = [{ ...fields, id: 1 }];
    const fetch = vi
        .fn()
        .mockRejectedValueOnce(new TypeError('Network error'))
        .mockResolvedValueOnce(Response.json(comments));
    vi.stubGlobal('fetch', fetch);
    expect(await getComments(9)).toEqual({ status: 'ok', comments });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[1][1].signal.aborted).toBe(false);
});

test('publish only forwards valid fields and assigns its own stable id', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ id: 501 }, { status: 201 }));
    vi.stubGlobal('fetch', fetch);
    const data = form();
    data.set('body', '  Hello  ');
    data.set('postId', '123');
    data.set('name', 'Impostor');
    data.set('email', 'private@example.org');
    expect(await publish(9, data)).toEqual({
        status: 'ok',
        comment: { ...fields, id: 1, author: { id: 7, name: 'Reader' } },
    });
    const [url, options] = fetch.mock.calls[0];
    expect(url).toMatch(/\/posts\/9\/comments$/);
    expect(options).toMatchObject({
        method: 'POST',
        cache: 'no-store',
        redirect: 'error',
    });
    expect(JSON.parse(options.body)).toEqual(fields);
});

test('invalid post and whitespace-only comments never reach the API', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    expect(await publish(0, form())).toEqual({ status: 'invalid' });
    const data = form();

    data.set('body', '   ');
    expect(await publish(1, data)).toEqual({ status: 'invalid' });
    expect(fetch).not.toHaveBeenCalled();
});

test('a failed write is not repeated', async () => {
    const fetch = vi.fn().mockRejectedValue(new TypeError('Network error'));
    vi.stubGlobal('fetch', fetch);
    expect(await publish(1, form())).toEqual({ status: 'unavailable' });
    expect(fetch).toHaveBeenCalledTimes(1);
});

test.each([404, 503])('discussion status %s differs from a valid empty list', async (status) => {
    vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValueOnce(new Response(null, { status })).mockResolvedValueOnce(Response.json([])),
    );
    expect(await getComments(1)).toEqual({
        status: status === 404 ? 'missing' : 'unavailable',
    });
    expect(await getComments(1)).toEqual({ status: 'ok', comments: [] });
});

test('guest and stale account forms cannot publish', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    vi.mocked(getAccount).mockResolvedValueOnce(null);
    expect(await publish(1, form())).toEqual({ status: 'unauthorized' });
    const data = form();
    data.set('accountId', '8');
    expect(await publish(1, data)).toEqual({ status: 'unauthorized' });
    expect(fetch).not.toHaveBeenCalled();
});

test('replies use the same post and a top-level parent, independent of API IDs', async () => {
    const fetch = vi.fn().mockImplementation(async () => Response.json({ id: 501 }, { status: 201 }));
    vi.stubGlobal('fetch', fetch);
    await publish(9, form());
    const data = form();
    data.set('parentKey', 'local-1');
    expect(await publish(10, data)).toEqual({ status: 'invalid' });
    expect((await publish(9, data)).status).toBe('ok');
    data.set('parentKey', 'local-2');
    expect(await publish(9, data)).toEqual({ status: 'invalid' });
    expect(fetch).toHaveBeenCalledTimes(2);
    fetch.mockResolvedValueOnce(Response.json([]));
    const result = await getComments(9);
    expect(result).toMatchObject({
        status: 'ok',
        comments: [{ id: 1 }, { id: 2, parentKey: 'local-1' }],
    });
    expect(JSON.stringify(result)).not.toContain('private@example.org');
});
