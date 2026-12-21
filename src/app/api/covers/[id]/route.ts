import { readCover } from '@/server/covers';

/** Принимает канонический ID. Кэширует только успешный WebP на сутки с недельной фоновой ревалидацией. */
export async function GET(_request: Request, context: RouteContext<'/api/covers/[id]'>) {
    const { id } = await context.params;
    const result =
        /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id))
            ? await readCover(Number(id))
            : ({ status: 404 } as const);
    if (result.status !== 200)
        return new Response(null, {
            status: result.status,
            headers: { 'Cache-Control': 'no-store' },
        });
    return new Response(result.body, {
        headers: {
            'Content-Type': 'image/webp',
            'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
            'X-Content-Type-Options': 'nosniff',
        },
    });
}
