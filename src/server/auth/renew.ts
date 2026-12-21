import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { ACCESS, LEGACY, REFRESH, rotate, sessionCookies } from './tokens';

/** Передаёт новую пару текущему SSR или действию и сохраняет её в браузере для следующих запросов. */
export function renewSession(request: NextRequest) {
    const { cookies, headers, nextUrl } = request;
    const legacy = cookies.get(LEGACY)?.value;
    const pair = rotate(cookies.get(ACCESS)?.value, cookies.get(REFRESH)?.value, legacy);
    if (!pair) return NextResponse.next();

    const protocol = headers.get('x-forwarded-proto') ?? nextUrl.protocol.slice(0, -1);
    const updated = sessionCookies(pair, `${protocol}://${headers.get('host') ?? nextUrl.host}`);
    for (const { name, value } of updated) cookies.set(name, value);
    if (legacy) cookies.delete(LEGACY);
    const response = NextResponse.next({ request: { headers } });
    for (const { name, value, options } of updated) response.cookies.set(name, value, options);
    if (legacy) response.cookies.delete(LEGACY);
    return response;
}
