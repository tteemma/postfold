import { bookmarks } from '@/server/bookmarks/actions';
import { reactions } from '@/server/comments/actions';

/** Снимок для текущей сессии. Чтение не ставит Server Actions пользователя в очередь. */
export async function GET(request: Request) {
    const query = new URL(request.url).searchParams;
    const expected = Number(query.get('account'));
    const data = query.has('post') ? await reactions(expected, Number(query.get('post'))) : await bookmarks(expected);
    return Response.json(data, { status: data ? 200 : 401, headers: { 'Cache-Control': 'private, no-store' } });
}
