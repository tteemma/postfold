import 'server-only';
import { requestFailed } from './source-error';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { objectStore } from '../shared/s3';
import type { CoverSource } from './types';

/** Получает объект из каталога covers. Только отсутствие ключа считается пропущенной обложкой. */
export async function readObject(bucket: string, index: number, signal: AbortSignal): Promise<CoverSource | null> {
    const object = await objectStore()
        .send(new GetObjectCommand({ Bucket: bucket, Key: `covers/${index + 1}.webp` }), { abortSignal: signal })
        .catch((error: unknown) => {
            if (error instanceof Error && error.name === 'NoSuchKey') return null;
            requestFailed(error);
        });
    if (!object) return null;
    return {
        body: object.Body?.transformToWebStream(),
        type: object.ContentType,
    };
}
