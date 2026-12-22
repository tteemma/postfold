import { test, expect } from '@playwright/test';

test('pages and image errors share security headers', async ({ request }) => {
    for (const [path, status] of [
        ['/', 200],
        ['/api/avatars/1/invalid', 404],
    ] as const) {
        const response = await request.get(path);
        expect(response.status()).toBe(status);
        const headers = response.headers();
        expect(headers['x-powered-by']).toBeUndefined();
        expect(headers['x-frame-options']).toBe('DENY');
        expect(headers['x-content-type-options']).toBe('nosniff');
        expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
        expect(headers['permissions-policy']).toBe('camera=(), microphone=(), geolocation=()');
        expect(headers['content-security-policy'].split('; ')).toEqual(
            expect.arrayContaining([
                "base-uri 'none'",
                "object-src 'none'",
                "frame-ancestors 'none'",
                "form-action 'self'",
                "img-src 'self' data: blob:",
            ]),
        );
    }
});
