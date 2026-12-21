import 'server-only';
import { CoverSourceError, requestFailed } from './source-error';
import sources from './sources.json';
import type { CoverSource } from './types';

/** Загружает URL из фиксированного каталога с суточной ревалидацией. HTTP 404 возвращает null. */
export async function readPhoto(index: number, signal: AbortSignal): Promise<CoverSource | null> {
    const response = await fetch(sources[index], {
        signal,
        next: { revalidate: 86400 },
    }).catch(requestFailed);
    if (!response.ok) {
        await response.body?.cancel();
        if (response.status === 404) return null;
        throw new CoverSourceError();
    }
    return { body: response.body, type: response.headers.get('content-type') };
}
