import { readAvatar } from '@/server/avatars';

/** Проверяет актуальность ключа на сервере. Кэш может хранить ранее полученную версию до часа. */
export async function GET(_request: Request, context: RouteContext<'/api/avatars/[id]/[file]'>) {
    const { id, file } = await context.params;
    const headers = { 'Cache-Control': 'no-store' };
    try {
        const image = /^[1-9]\d*$/.test(id) ? await readAvatar(Number(id), file) : null;
        if (!image) return new Response(null, { status: 404, headers });
        return new Response(new Uint8Array(image), {
            headers: {
                'Content-Type': 'image/webp',
                'X-Content-Type-Options': 'nosniff',
                'Cache-Control': 'public, max-age=3600, immutable',
            },
        });
    } catch {
        return new Response(null, { status: 502, headers });
    }
}
