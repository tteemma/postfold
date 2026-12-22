import { database } from '../shared/database';
import { beforeEach, afterEach, expect, test, vi } from 'vitest';
import { getAccount } from '../auth';
import { editComment, publish, reactions } from './actions';
import { getComments } from './index';

vi.mock('server-only', () => ({}));

vi.mock('../auth', () => ({
    getAccount: vi.fn(async () => ({ id: 7, name: 'Reader' })),
}));

beforeEach(() => {
    vi.stubEnv('POSTFOLD_AUTH_DB', ':memory:');
    database().exec(
        "DELETE FROM attempts; DELETE FROM comments; INSERT OR IGNORE INTO accounts(id,name,email,salt,password_hash) VALUES(7,'Reader','private@example.org',X'00',X'00')",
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

test('a remote reply requires a parent in this post and keeps its source after reload', async () => {
    const remote = { ...fields, id: 1 };
    const fetch = vi
        .fn()
        .mockResolvedValueOnce(Response.json([]))
        .mockResolvedValueOnce(Response.json([remote]))
        .mockResolvedValueOnce(Response.json({ id: 501 }, { status: 201 }))
        .mockResolvedValueOnce(Response.json([remote]));
    vi.stubGlobal('fetch', fetch);
    const reply = form();
    reply.set('parentKey', 'remote-1');
    expect(await publish(2, reply)).toEqual({ status: 'invalid' });
    expect(await publish(1, reply)).toMatchObject({ status: 'ok', comment: { id: 1, parentKey: 'remote-1' } });
    expect(await getComments(1)).toMatchObject({
        status: 'ok',
        comments: [remote, { id: 1, author: { id: 7 }, parentKey: 'remote-1' }],
    });
    expect(fetch.mock.calls.map(([url]) => new URL(url).pathname.split('/').slice(-3).join('/'))).toEqual([
        'posts/2/comments',
        'posts/1/comments',
        'posts/1/comments',
        'posts/1/comments',
    ]);
});

test('лимит публикаций действует до обращения к API и снимается через минуту', async () => {
    const fetch = vi.fn(async () => Response.json({ id: 501 }));
    vi.stubGlobal('fetch', fetch);
    for (let i = 0; i < 30; i++) expect((await publish(1, form())).status).toBe('ok');
    expect(await publish(1, form())).toEqual({ status: 'limited' });
    expect(fetch).toHaveBeenCalledTimes(30);
    database().exec('UPDATE attempts SET expires=0');
    expect((await publish(1, form())).status).toBe('ok');
});

test('лайки разделяют источники, проверяют пост и не удваиваются при повторе', async () => {
    const db = database();
    db.exec(
        "INSERT INTO comments(id,post_id,account_id,parent_key,body) VALUES(40,2,7,NULL,'body'),(41,2,7,'local-40','reply')",
    );
    vi.stubGlobal(
        'fetch',
        vi.fn(async () => Response.json([{ ...fields, id: 40 }])),
    );
    expect(await reactions(8, 2, 'local-40', true)).toBeNull();
    expect(await reactions(7, 3, 'local-40', true)).toBeNull();
    expect(await reactions(7, 2, 'remote-41', true)).toBeNull();
    await Promise.all(['local-40', 'local-41', 'local-40', 'remote-40'].map((key) => reactions(7, 2, key, true)));
    expect((await reactions(7, 2))?.totals).toEqual({ 'local-40': 1, 'local-41': 1, 'remote-40': 1 });
    await reactions(7, 2, 'local-40', false);
    expect((await reactions(7, 2, 'local-40', false))?.liked).toEqual({ 'remote-40': true, 'local-41': true });
});

test('редактирование проверяет владельца, пост и версию и сохраняет ветку', async () => {
    database().exec("INSERT INTO comments(id,post_id,account_id,parent_key,body) VALUES(42,9,7,'remote-1','original')");
    const data = form();
    vi.mocked(getAccount).mockResolvedValueOnce({ id: 8, name: 'Other' });
    data.set('accountId', '8');
    expect((await editComment(9, 42, 0, data)).status).not.toBe('ok');
    data.set('accountId', '7');
    expect((await editComment(10, 42, 0, data)).status).not.toBe('ok');
    data.set('body', '  ');
    expect((await editComment(9, 42, 0, data)).status).toBe('invalid');
    data.set('body', '  changed  ');
    expect(await editComment(9, 42, 0, data)).toMatchObject({
        status: 'ok',
        comment: { id: 42, body: 'changed', revision: 1, parentKey: 'remote-1' },
    });
    data.set('body', 'stale');
    expect((await editComment(9, 42, 0, data)).status).not.toBe('ok');
    expect(database().prepare('SELECT body,revision FROM comments WHERE id=42').get()).toEqual({
        body: 'changed',
        revision: 1,
    });
});
