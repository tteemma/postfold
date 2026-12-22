/** Проверяет только обработку HTTP, даже если зависимости приложения недоступны. */
export function GET() {
    return Response.json({ status: 'ok' }, { headers: { 'Cache-Control': 'no-store' } });
}
