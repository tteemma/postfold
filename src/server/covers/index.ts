import { CoverSourceError } from './source-error';
import 'server-only';
import { readObject } from './s3';
import { readPhoto } from './unsplash';
import sources from './sources.json';

type CoverResult = { status: 200; body: ReadableStream<Uint8Array> } | { status: 404 | 500 | 502 | 504 };

export async function readCover(postId: number): Promise<CoverResult> {
    const start = Date.now();
    const bucket = process.env.S3_BUCKET;
    const index = (postId - 1) % sources.length;
    const signal = AbortSignal.timeout(8000);
    function failure(status: 404 | 500 | 502 | 504, category: string) {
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
        const prefix = Buffer.alloc(12);
        const chunks: Uint8Array[] = [];
        let length = 0;
        try {
            while (length < prefix.length) {
                const { value, done } = await reader.read();
                if (done) break;
                chunks.push(value);
                const part = value.subarray(0, prefix.length - length);
                prefix.set(part, length);
                length += part.length;
            }
        } catch {
            return failure(signal.aborted ? 504 : 502, 'header-read');
        }
        if (prefix.toString('latin1', 0, 4) !== 'RIFF' || prefix.toString('latin1', 8) !== 'WEBP') {
            await reader.cancel();
            return failure(502, 'invalid-format');
        }
        return {
            status: 200,
            body: new ReadableStream<Uint8Array>({
                start(controller) {
                    for (const chunk of chunks) controller.enqueue(chunk);
                },
                async pull(controller) {
                    try {
                        const { value, done } = await reader.read();
                        if (done) controller.close();
                        else controller.enqueue(value);
                    } catch {
                        failure(signal.aborted ? 504 : 502, 'stream');
                        controller.error(new Error('Interrupted cover stream'));
                    }
                },
                cancel() {
                    return reader.cancel();
                },
            }),
        };
    } catch (error) {
        if (signal.aborted) return failure(504, 'timeout');
        if (error instanceof CoverSourceError) return failure(error.status, 'source');
        return failure(500, 'internal');
    }
}
