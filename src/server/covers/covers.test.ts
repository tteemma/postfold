import { afterEach, expect, test, vi } from 'vitest';
import { GET } from '@/app/api/covers/[id]/route';
import sources from './sources.json';

const send = vi.hoisted(() => vi.fn());
vi.mock('server-only', () => ({}));
vi.mock('@aws-sdk/client-s3', () => ({
    S3Client: class {
        send = send;
    },
    GetObjectCommand: class {
        constructor(public input: unknown) {}
    },
}));
afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    send.mockReset();
});
const webp = Buffer.from('UklGRioAAABXRUJQVlA4IB4AAABwAQCdASoEAAMAAUAmJZwCdAFAAAD+89ra4GRZAAA=', 'base64');
function get(id: string) {
    return GET(new Request('http://localhost'), {
        params: Promise.resolve({ id }),
    });
}
test('the standalone source rotates, respects the cache and accepts split signatures', async () => {
    vi.stubEnv('S3_BUCKET', '');
    const stream = new ReadableStream({
        start(c) {
            c.enqueue(webp.subarray(0, 5));
            c.enqueue(webp.subarray(5));
            c.close();
        },
    });
    const fetch = vi.fn().mockResolvedValue(new Response(stream, { headers: { 'Content-Type': 'image/webp' } }));
    vi.stubGlobal('fetch', fetch);
    const result = await get(String(sources.length + 1));
    expect(fetch).toHaveBeenCalledWith(sources[0], expect.objectContaining({ next: { revalidate: 86400 } }));
    expect(result.headers.get('Cache-Control')).toContain('max-age=86400');
    expect(Buffer.from(await result.arrayBuffer())).toEqual(webp);
    expect(send).not.toHaveBeenCalled();
});
test('S3 never falls through to the CDN and only accepts canonical identifiers', async () => {
    vi.stubEnv('S3_BUCKET', 'bucket');
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    for (const id of ['0', '01', '/', '1.2', '9007199254740992']) {
        const result = await get(id);
        expect(result.status).toBe(404);
        expect(result.headers.get('Cache-Control')).toBe('no-store');
    }
    send.mockResolvedValueOnce({
        ContentType: 'image/webp',
        Body: { transformToWebStream: () => new Response(webp).body },
    });
    const response = await get('22');
    expect(Buffer.from(await response.arrayBuffer())).toEqual(webp);
    expect(send).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
            input: { Bucket: 'bucket', Key: 'covers/1.webp' },
        }),
        expect.anything(),
    );
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const [name, status] of [
        ['NoSuchKey', 404],
        ['NoSuchBucket', 502],
        ['AccessDenied', 502],
        ['TimeoutError', 504],
    ] as const) {
        send.mockRejectedValueOnce(Object.assign(new Error('secret'), { name }));
        const result = await get('3');
        expect(result.status).toBe(status);
        expect(result.headers.get('Cache-Control')).toBe('no-store');
    }
    expect(log).toHaveBeenCalledTimes(4);
    expect(JSON.stringify(log.mock.calls)).not.toContain('secret');
    expect(fetch).not.toHaveBeenCalled();
});
test.each([
    [404, 'image/webp', 404],
    [403, 'image/webp', 502],
    [200, 'image/webp', 502],
    [200, 'image/webp-incorrect', 502],
] as const)('CDN %i %s maps to %i', async (status, type, expected) => {
    vi.stubEnv('S3_BUCKET', '');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(new Response('invalid', { status, headers: { 'Content-Type': type } })),
    );
    expect((await get('4')).status).toBe(expected);
});

test('an interruption after the headers is logged and fails the stream', async () => {
    vi.stubEnv('S3_BUCKET', '');
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    let interrupt!: () => void;
    const stream = new ReadableStream<Uint8Array>({
        start(c) {
            c.enqueue(webp.subarray(0, 12));
            interrupt = () => c.error(new Error('disconnected'));
        },
    });
    vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(new Response(stream, { headers: { 'Content-Type': 'image/webp' } })),
    );
    const result = await get('3');
    expect(result.status).toBe(200);
    interrupt();
    await expect(result.arrayBuffer()).rejects.toThrow('Interrupted cover stream');
    expect(log).toHaveBeenCalledWith(
        'Cover',
        expect.objectContaining({
            postId: 3,
            category: 'stream',
            source: 'unsplash',
        }),
    );
});

test('a local conversion failure is not an upstream response', async () => {
    vi.stubEnv('S3_BUCKET', 'bucket');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    send.mockResolvedValueOnce({
        ContentType: 'image/webp',
        Body: {
            transformToWebStream() {
                throw new Error('local');
            },
        },
    });
    const result = await get('2');
    expect(result.status).toBe(500);
    expect(result.headers.get('Cache-Control')).toBe('no-store');
});
