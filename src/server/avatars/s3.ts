import 'server-only';
import { Readable } from 'node:stream';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { objectStore } from '../shared/s3';

const REQUEST_TIMEOUT_MS = 8_000;
const MAX_OBJECT_BYTES = 512 * 1024;

/** Ограничивает фактический объём чтения даже при отсутствии Content-Length. */
export async function readObject(bucket: string, key: string) {
    const result = await objectStore().send(new GetObjectCommand({ Bucket: bucket, Key: key }), {
        abortSignal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (
        !(result.Body instanceof Readable) ||
        result.ContentType !== 'image/webp' ||
        (result.ContentLength ?? 0) > MAX_OBJECT_BYTES
    ) {
        // У отклонённого ответа нет потребителя, который дочитал бы поток и освободил соединение.
        if (result.Body instanceof Readable) result.Body.destroy();
        throw new Error('Unexpected avatar object');
    }
    const chunks: Uint8Array[] = [];
    let size = 0;
    // При выбросе ошибки асинхронный итератор Node закрывает поток.
    for await (const chunk of result.Body) {
        if (!(chunk instanceof Uint8Array) || size + chunk.byteLength > MAX_OBJECT_BYTES)
            throw new Error('Unexpected avatar object');
        chunks.push(chunk);
        size += chunk.byteLength;
    }
    return Buffer.concat(chunks, size);
}

/** Отправляет готовый WebP. Проверку прочитанных байтов выполняет общий для обоих хранилищ код. */
export async function writeObject(bucket: string, key: string, image: Buffer) {
    await objectStore().send(
        new PutObjectCommand({ Bucket: bucket, Key: key, Body: image, ContentType: 'image/webp' }),
        { abortSignal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) },
    );
}

/** Передаёт ошибку удаления вызывающему коду, который отвечает за журналирование. */
export async function deleteObject(bucket: string, key: string) {
    await objectStore().send(new DeleteObjectCommand({ Bucket: bucket, Key: key }), {
        abortSignal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
}
