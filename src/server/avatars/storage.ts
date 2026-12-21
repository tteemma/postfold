import 'server-only';
import { randomUUID } from 'node:crypto';
import { deleteLocal, readLocal, writeLocal } from './local';
import { deleteObject, readObject, writeObject } from './s3';

/** Разрешает только канонический ключ WebP из каталога указанного аккаунта. */
export function validKey(key: string, id: number) {
    return (
        Number.isSafeInteger(id) &&
        id > 0 &&
        key.startsWith(`avatars/${id}/`) &&
        /^avatars\/[1-9]\d*\/[0-9a-f]{32}\.webp$/.test(key)
    );
}

/** Источник выбирается конфигурацией. При сбое S3 локальную копию не ищем. */
export async function readImage(key: string) {
    const bucket = process.env.S3_BUCKET;
    return bucket ? readObject(bucket, key) : readLocal(key);
}

/** Ошибка очистки не отменяет сохранённый профиль и не скрывает причину исходного сбоя. */
export async function discardImage(key: string, id: number) {
    if (!validKey(key, id)) return;
    try {
        const bucket = process.env.S3_BUCKET;
        if (bucket) await deleteObject(bucket, key);
        else await deleteLocal(key);
    } catch {
        console.error('Avatar cleanup failed', { id });
    }
}

/** Возвращает новый ключ только после побайтовой сверки. При сбое пытается удалить эту версию. */
export async function storeImage(id: number, image: Buffer) {
    const key = `avatars/${id}/${randomUUID().replaceAll('-', '')}.webp`;
    const bucket = process.env.S3_BUCKET;
    try {
        if (bucket) await writeObject(bucket, key, image);
        else await writeLocal(key, image);
        if (!(await readImage(key)).equals(image)) throw new Error('Avatar verification failed');
        return key;
    } catch (error) {
        await discardImage(key, id);
        throw error;
    }
}
