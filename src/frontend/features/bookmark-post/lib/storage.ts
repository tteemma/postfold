import { postSchema, type Post } from '@/shared/contracts';
import { STORAGE_KEY } from '../config/const';

/**
 * Оставляет первый корректный экземпляр каждого поста в исходном порядке.
 * Отсутствие ключа означает пустую подборку, неверный формат контейнера вызывает ошибку.
 */
export function readBookmarks(): Post[] {
    const raw: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(raw)) throw new Error('Invalid bookmarks');
    const valid = new Map<number, Post>();
    for (const entry of raw) {
        const post = postSchema.safeParse(entry);
        if (post.success && !valid.has(post.data.id)) valid.set(post.data.id, post.data);
    }
    return Array.from(valid.values());
}

/** Перезаписывает подборку целиком. Ошибку квоты обрабатывает провайдер. */
export function saveBookmarks(posts: Post[]) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
}

/** Следит за изменением ключа и полной очисткой хранилища. Возвращает функцию отписки. */
export function subscribeToBookmarks(sync: () => void) {
    function onStorage(event: StorageEvent) {
        if (event.key === STORAGE_KEY || event.key === null) sync();
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
}
