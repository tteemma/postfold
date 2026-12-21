import { postSchema, type Post } from '@/shared/contracts';

const key = 'postfold';

export function readBookmarks(): Post[] {
    const raw: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (!Array.isArray(raw)) throw new Error('Invalid bookmarks');
    const valid = new Map<number, Post>();
    for (const entry of raw) {
        const post = postSchema.safeParse(entry);
        if (post.success && !valid.has(post.data.id)) valid.set(post.data.id, post.data);
    }
    return Array.from(valid.values());
}

export function saveBookmarks(posts: Post[]) {
    localStorage.setItem(key, JSON.stringify(posts));
}

export function subscribeToBookmarks(sync: () => void) {
    function onStorage(event: StorageEvent) {
        if (event.key === key || event.key === null) sync();
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
}
