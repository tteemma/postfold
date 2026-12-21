import 'server-only';
import { CoverSourceError } from './source-error';
import { readObject } from './s3';
import { readPhoto } from './unsplash';
import sources from './sources.json';
import { readWebpPrefix, relayCover } from './stream';
import type { CoverFailure, CoverResult } from './types';

const COVER_TIMEOUT_MS = 8_000;

/**
 * Выбирает источник по конфигурации и позицию по кругу. Запрос и чтение потока
 * делят один таймаут. До отправки заголовков проверяет MIME и сигнатуру WebP.
 */
export async function readCover(postId: number): Promise<CoverResult> {
    const start = Date.now();
    const bucket = process.env.S3_BUCKET;
    const index = (postId - 1) % sources.length;
    const signal = AbortSignal.timeout(COVER_TIMEOUT_MS);
    function failure(status: CoverFailure, category: string) {
        console.error('Cover', {
            source: bucket ? 's3' : 'unsplash',
            postId,
            status,
            category,
            durationMs: Date.now() - start,
        });
        return { status };
    }

    try {
        const file = await (bucket ? readObject(bucket, index, signal) : readPhoto(index, signal));
        if (!file) return failure(404, 'missing');
        if (!file.body || file.type?.split(';')[0].trim().toLowerCase() !== 'image/webp') {
            await file.body?.cancel();
            return failure(502, 'invalid-type');
        }

        const stream = file.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>(), { signal });
        const reader = stream.getReader();
        let chunks: Uint8Array[] | null;
        try {
            chunks = await readWebpPrefix(reader);
        } catch {
            return failure(signal.aborted ? 504 : 502, 'header-read');
        }
        if (!chunks) {
            await reader.cancel();
            return failure(502, 'invalid-format');
        }
        return {
            status: 200,
            body: relayCover(reader, chunks, () => failure(signal.aborted ? 504 : 502, 'stream')),
        };
    } catch (error) {
        if (signal.aborted) return failure(504, 'timeout');
        if (error instanceof CoverSourceError) return failure(error.status, 'source');
        return failure(500, 'internal');
    }
}
