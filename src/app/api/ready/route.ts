import { isReady } from '@/server/health';

export const dynamic = 'force-dynamic';

/** Идентификатор связывает ответ с записью журнала без раскрытия конфигурации. */
export function GET() {
    const requestId = crypto.randomUUID();
    const ready = isReady(requestId);
    return Response.json(
        { status: ready ? 'ready' : 'unavailable' },
        { status: ready ? 200 : 503, headers: { 'Cache-Control': 'no-store', 'X-Request-Id': requestId } },
    );
}
