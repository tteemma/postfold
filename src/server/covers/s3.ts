import { requestFailed } from './source-error';
import 'server-only';
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';

const endpoint = process.env.S3_ENDPOINT;
let client: S3Client | undefined;

export async function readObject(bucket: string, index: number, signal: AbortSignal) {
    client ??= new S3Client({
        endpoint,
        forcePathStyle: Boolean(endpoint),
        maxAttempts: 2,
    });
    const object = await client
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
