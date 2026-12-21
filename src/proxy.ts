import type { NextRequest } from 'next/server';
import { renewSession } from '@/server/auth';

/** Обновляет авторизацию для страниц и их Server Actions до обработки запроса. */
export function proxy(request: NextRequest) {
    return renewSession(request);
}

export const config = { matcher: ['/((?!api/|_next/|.*\\..*).*)'] };
