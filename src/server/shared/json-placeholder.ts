import 'server-only';
import type { ZodType } from 'zod';

const POSTS_ORIGIN = process.env.POSTS_ORIGIN || 'https://jsonplaceholder.typicode.com';

const REQUEST_TIMEOUT_MS = 10_000;
const FIRST_GET_TIMEOUT_MS = 2_500;
const REVALIDATE_SECONDS = 300;

/** Ожидаемый сбой API. Действия и страницы обрабатывают его отдельно от внутренних ошибок. */
export class SourceError extends Error {}

/** В журнал попадает только категория сбоя. Неизвестные ошибки передаём выше без подмены. */
function classifyFailure(error: unknown, signal: AbortSignal) {
    if (error instanceof SourceError) return error;
    if (signal.aborted || (error instanceof Error && error.name === 'TimeoutError')) return new SourceError('Timeout');
    if (error instanceof TypeError || error instanceof SyntaxError) return new SourceError('Network or decoding error');
    return null;
}

/**
 * Первая попытка GET ограничена 2,5 секундами, повтор при обрыве или таймауте
 * использует остаток общих 10 секунд. HTTP-ошибки и несоответствие схеме не повторяем.
 */
async function request<T>(path: string, schema: ZodType<T>, body?: object) {
    const start = Date.now();
    const signal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
    const method = body ? 'POST' : 'GET';
    async function attempt(deadline: AbortSignal) {
        const response = await fetch(
            POSTS_ORIGIN + path,
            body
                ? {
                      method,
                      cache: 'no-store',
                      redirect: 'error',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(body),
                      signal: deadline,
                  }
                : { signal: deadline, next: { revalidate: REVALIDATE_SECONDS } },
        );
        if (!response.ok) {
            if (!body && response.status === 404) return null;
            throw new SourceError('HTTP ' + response.status);
        }
        const result = schema.safeParse(await response.json());
        if (!result.success) throw new SourceError('Invalid response');
        return result.data;
    }

    try {
        if (body) return await attempt(signal);
        const first = AbortSignal.timeout(FIRST_GET_TIMEOUT_MS);
        try {
            return await attempt(first);
        } catch (error) {
            if (signal.aborted || error instanceof SourceError || (!first.aborted && !(error instanceof TypeError)))
                throw error;
            return await attempt(signal);
        }
    } catch (error) {
        const failure = classifyFailure(error, signal);
        console.error('JSONPlaceholder', {
            method,
            path,
            category: failure?.message ?? 'Unexpected',
            durationMs: Date.now() - start,
        });
        throw failure ?? error;
    }
}

/** Проверяет ответ по схеме. GET допускает ревалидацию через пять минут и возвращает null для 404. */
export function readJson<T>(path: string, schema: ZodType<T>) {
    return request(path, schema);
}

/** Выполняет один POST без кэша и перенаправлений. Отсутствие подтверждения считается ошибкой. */
export async function postJson<T>(path: string, body: object, schema: ZodType<T>) {
    const result = await request(path, schema, body);
    if (result === null) throw new SourceError('Missing write response');
    return result;
}
