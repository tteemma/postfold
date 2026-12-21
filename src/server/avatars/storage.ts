import 'server-only';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { objectStore } from '../shared/s3';
import { databasePath } from '../shared/database';

export function validKey(key: string, id: number) {
    return (
        Number.isSafeInteger(id) &&
        id > 0 &&
        key.startsWith(`avatars/${id}/`) &&
        /^avatars\/[1-9]\d*\/[0-9a-f]{32}\.webp$/.test(key)
    );
}

function localPath(key: string) {
    return join(dirname(databasePath()), key);
}

export async function readImage(key: string) {
    const Bucket = process.env.S3_BUCKET;
    if (!Bucket) return readFile(localPath(key));
    const result = await objectStore().send(new GetObjectCommand({ Bucket, Key: key }), {
        abortSignal: AbortSignal.timeout(8000),
    });
    if (!result.Body || result.ContentType !== 'image/webp' || (result.ContentLength ?? 0) > 512 * 1024)
        throw new Error('Unexpected avatar object');
    return Buffer.from(await result.Body.transformToByteArray());
}

export async function discardImage(key: string, id: number) {
    if (!validKey(key, id)) return;
    try {
        const Bucket = process.env.S3_BUCKET;
        if (Bucket)
            await objectStore().send(new DeleteObjectCommand({ Bucket, Key: key }), {
                abortSignal: AbortSignal.timeout(8000),
            });
        else await rm(localPath(key), { force: true });
    } catch {
        console.error('Avatar cleanup failed', { id });
    }
}

export async function storeImage(id: number, image: Buffer) {
    const key = `avatars/${id}/${randomUUID().replaceAll('-', '')}.webp`;
    const Bucket = process.env.S3_BUCKET;
    try {
        if (Bucket) {
            await objectStore().send(
                new PutObjectCommand({ Bucket, Key: key, Body: image, ContentType: 'image/webp' }),
                { abortSignal: AbortSignal.timeout(8000) },
            );
        } else {
            const path = localPath(key);
            await mkdir(dirname(path), { recursive: true, mode: 0o700 });
            await writeFile(path, image, { mode: 0o600, flag: 'wx' });
        }
        if (!(await readImage(key)).equals(image)) throw new Error('Avatar verification failed');
        return key;
    } catch (error) {
        await discardImage(key, id);
        throw error;
    }
}
