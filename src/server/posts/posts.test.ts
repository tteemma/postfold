import { afterEach, expect, test, vi } from 'vitest';
import { getPost, getReader, pageOfPosts } from './index';
import { loadMore } from './actions';

vi.mock('server-only', () => ({}));
afterEach(() => {
    vi.unstubAllGlobals();
});

const posts = Array.from({ length: 13 }, (_, i) => ({
    id: i + 13,
    userId: 2,
    title: 'Title',
    body: 'Body',
}));

test('the thirteenth post signals another page but is not included', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json(posts));
    vi.stubGlobal('fetch', fetch);
    expect(await loadMore(12)).toEqual({
        status: 'ok',
        page: { posts: posts.slice(0, 12), more: true },
    });
    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/posts\?_start=12&_limit=13$/), expect.anything());
});

test('a final page of exactly twelve posts hides Show More', async () => {
    const last = posts.slice(0, 12);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(last)));
    expect(await pageOfPosts(12)).toEqual({ posts: last, more: false });
});

test('invalid offsets are rejected before any network call', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    expect(await loadMore(-1)).toEqual({ status: 'invalid' });
    expect(await loadMore(2.5)).toEqual({ status: 'invalid' });
    expect(fetch).not.toHaveBeenCalled();
});

test('an unknown post is reported as missing to the page', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 404 })));
    await expect(getPost(9999)).resolves.toBeNull();
});

test('malformed data is reported as a failed page, not the end of the feed', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([{ id: 1 }])));
    expect(await loadMore(0)).toEqual({ status: 'unavailable' });
});

test('the reader uses one catalog beyond the first page, including the true end', async () => {
    const fetch = vi.fn(async (url: string) =>
        Response.json(url.endsWith('/posts') ? posts : posts.find((post) => url.endsWith('/' + post.id))),
    );
    vi.stubGlobal('fetch', fetch);
    const [a, b] = await Promise.all([getReader(23), getReader(25)]);
    expect(a?.position).toBe(11);
    expect(b?.position).toBe(13);
    expect(a?.neighbors).toEqual({ previous: 22, next: 24 });
    expect(b?.neighbors).toEqual({ previous: 24, next: null });
    expect(fetch).toHaveBeenCalledTimes(3);
});

test('an unavailable catalog never removes both links', async () => {
    vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string) =>
            url.endsWith('/posts') ? new Response(null, { status: 503 }) : Response.json(posts[0]),
        ),
    );
    expect((await getReader(13))?.neighbors).toEqual({ previous: 12, next: 14 });
});

test('the catalog can supply a timed-out post but never overrides a confirmed 404', async () => {
    vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string) =>
            url.endsWith('/posts')
                ? Response.json(posts)
                : new Response(null, { status: url.endsWith('/13') ? 503 : 404 }),
        ),
    );
    expect((await getReader(13))?.post).toEqual(posts[0]);
    expect(await getReader(14)).toBeNull();
});

test('concurrent readers share one GET per post or page with a five-minute TTL', async () => {
    const fetch = vi.fn<(url: string, options: RequestInit) => Promise<Response>>(async (url) =>
        Response.json(url.endsWith('/posts/13') ? posts[0] : posts),
    );
    vi.stubGlobal('fetch', fetch);
    const [first, second, page, repeat] = await Promise.all([
        getPost(13),
        getPost(13),
        pageOfPosts(12),
        pageOfPosts(12),
    ]);
    expect(first).toEqual(posts[0]);
    expect(second).toEqual(first);
    expect(page.posts).toEqual(posts.slice(0, 12));
    expect(repeat).toEqual(page);
    expect(fetch).toHaveBeenCalledTimes(2);
    for (const call of fetch.mock.calls) {
        expect(call[1]).toMatchObject({ next: { revalidate: 300 } });
    }
});

test('a failed shared read can be retried immediately', async () => {
    const fetch = vi
        .fn()
        .mockResolvedValueOnce(new Response(null, { status: 503 }))
        .mockResolvedValueOnce(Response.json(posts[0]));
    vi.stubGlobal('fetch', fetch);
    await expect(Promise.all([getPost(13), getPost(13)])).rejects.toThrow('503');
    expect(await getPost(13)).toEqual(posts[0]);
    expect(fetch).toHaveBeenCalledTimes(2);
});

test('catalog failure respects the JSONPlaceholder endpoints', async () => {
    vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string) =>
            url.endsWith('/posts')
                ? new Response(null, { status: 503 })
                : Response.json({ ...posts[0], id: Number(url.split('/').pop()) }),
        ),
    );
    expect((await getReader(1))?.neighbors).toEqual({ previous: null, next: 2 });
    expect((await getReader(100))?.neighbors).toEqual({
        previous: 99,
        next: null,
    });
});

test('a confirmed catalog miss remains a 404 if the detail request fails', async () => {
    vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string) =>
            url.endsWith('/posts') ? Response.json(posts) : new Response(null, { status: 503 }),
        ),
    );
    expect(await getReader(9999)).toBeNull();
});

test.each(['headers', 'body'])('a GET stalled on %s retries with the remaining deadline', async (stage) => {
    const first = new AbortController();
    const deadline = new AbortController();
    const timeout = vi
        .spyOn(AbortSignal, 'timeout')
        .mockReturnValueOnce(deadline.signal)
        .mockReturnValueOnce(first.signal);
    try {
        const fetch = vi
            .fn()
            .mockImplementationOnce(async () => {
                function stall() {
                    first.abort();
                    throw first.signal.reason;
                }
                if (stage === 'headers') return stall();
                return { ok: true, json: stall };
            })
            .mockResolvedValueOnce(Response.json(posts[0]));
        vi.stubGlobal('fetch', fetch);
        expect(await getPost(13)).toEqual(posts[0]);
        expect(timeout.mock.calls).toEqual([[10000], [2500]]);
        expect(fetch.mock.calls.map((call) => call[1].signal)).toEqual([first.signal, deadline.signal]);
    } finally {
        timeout.mockRestore();
    }
});
