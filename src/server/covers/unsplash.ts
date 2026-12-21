import { CoverSourceError, requestFailed } from './source-error';
import 'server-only';
import sources from './sources.json';

export async function readPhoto(index: number, signal: AbortSignal) {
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
