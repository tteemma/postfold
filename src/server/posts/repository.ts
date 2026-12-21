import 'server-only';
import { postSchema } from '@/shared/contracts';
import { readJson } from '../shared/json-placeholder';

/**
 * Запросы с одинаковым путём делят один Promise только до завершения.
 * Одиночные записи и списки имеют разные карты. Ошибка не блокирует следующую попытку.
 */
function sharePending<T>(read: (path: string) => Promise<T>) {
    const pending = new Map<string, Promise<T>>();
    return (path: string) => {
        const existing = pending.get(path);
        if (existing) return existing;
        const request = read(path).finally(() => pending.delete(path));
        pending.set(path, request);
        return request;
    };
}

const readPost = sharePending((path) => readJson(path, postSchema));
const readPosts = sharePending((path) => readJson(path, postSchema.array()));

/** Смещение и размер задают окно API, включая при необходимости запись для проверки продолжения. */
export function findPosts(offset: number, limit: number) {
    return readPosts(`/posts?_start=${offset}&_limit=${limit}`);
}

/** Возвращает проверенный пост либо null для подтверждённого HTTP 404. */
export function findPost(id: number) {
    return readPost(`/posts/${id}`);
}

/** Читает весь каталог одной выборкой, чтобы искать соседей за пределами текущей порции. */
export function findCatalog() {
    return readPosts('/posts');
}
