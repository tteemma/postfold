import 'server-only';
import type { ZodType } from 'zod';

const origin = process.env.POSTS_ORIGIN || 'https://jsonplaceholder.typicode.com';

export class SourceError extends Error {}

async function request<T>(path: string, schema: ZodType<T>, body?: object) {
    const start = Date.now();
    const signal = AbortSignal.timeout(10_000);
    const method = body ? 'POST' : 'GET';
    async function attempt(deadline: AbortSignal) {
        const response = await fetch(
            origin + path,
            body
                ? {
                      method,
                      cache: 'no-store',
                      redirect: 'error',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(body),
                      signal: deadline,
                  }
                : { signal: deadline, next: { revalidate: 300 } },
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
        const first = AbortSignal.timeout(2500);
        try {
            return await attempt(first);
        } catch (error) {
            if (signal.aborted || error instanceof SourceError || (!first.aborted && !(error instanceof TypeError)))
                throw error;
            return await attempt(signal);
        }
    } catch (error) {
        const failure =
            error instanceof SourceError
                ? error
                : signal.aborted || (error instanceof Error && error.name === 'TimeoutError')
                  ? new SourceError('Timeout')
                  : error instanceof TypeError || error instanceof SyntaxError
                    ? new SourceError('Network or decoding error')
                    : null;
        console.error('JSONPlaceholder', {
            method,
            path,
            category: failure?.message ?? 'Unexpected',
            durationMs: Date.now() - start,
        });
        throw failure ?? error;
    }
}

export function readJson<T>(path: string, schema: ZodType<T>) {
    return request(path, schema);
}

export async function postJson<T>(path: string, body: object, schema: ZodType<T>) {
    const result = await request(path, schema, body);
    if (result === null) throw new SourceError('Missing write response');
    return result;
}
