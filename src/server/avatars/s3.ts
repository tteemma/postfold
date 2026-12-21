import 'server-only';
import { Readable } from 'node:stream';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { objectStore } from '../shared/s3';

const REQUEST_TIMEOUT_MS = 8_000;
const MAX_OBJECT_BYTES = 512 * 1024;

/** Проверяет наличие тела, MIME и заявленный размер объекта перед чтением в память. */
export async function readObject(bucket: string, key: string) {
    const result = await objectStore().send(new GetObjectCommand({ Bucket: bucket, Key: key }), {
        abortSignal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!result.Body || result.ContentType !== 'image/webp' || (result.ContentLength ?? 0) > MAX_OBJECT_BYTES) {
        // У отклонённого ответа нет потребителя, который дочитал бы поток и освободил соединение.
        if (result.Body instanceof Readable) result.Body.destroy();
        throw new Error('Unexpected avatar object');
    }
    return Buffer.from(await result.Body.transformToByteArray());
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
