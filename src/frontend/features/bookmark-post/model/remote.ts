import { announce } from '@/frontend/shared/sync';
import { createStore } from 'zustand';
import { bookmarks } from '@/server/bookmarks/actions';
import type { Post } from '@/shared/contracts';
import type { Bookmarks } from './types';

/** Очередь принадлежит одному аккаунту. Ответ ранней операции не заменяет более свежий снимок. */
export function accountBookmarks(id: number) {
    let queue = Promise.resolve();
    let version = 0;
    let confirmed: Post[] = [];
    const store = createStore<Bookmarks>((set, get) => ({
        posts: [],
        error: '',
        ready: false,
        dismiss: () => set({ error: '' }),
        sync() {
            void request([]);
        },
        toggle(post, onRemove) {
            const posts = get().posts;
            const remove = posts.some((p) => p.id === post.id);
            if (remove) onRemove?.();
            set({ posts: remove ? posts.filter((p) => p.id !== post.id) : [post, ...posts] });
            return request([post], remove);
        },
    }));
    function request(posts: Post[], remove = false) {
        const current = ++version;
        const result = queue.then(async () => {
            try {
                const response: Post[] | null = posts.length
                    ? await bookmarks(id, posts, remove)
                    : await (await fetch('/api/activity?account=' + id)).json();
                if (!response) {
                    if (!posts.length) confirmed = [];
                    throw Error();
                }
                confirmed = response;
                if (current === version) store.setState({ posts: response, error: '', ready: true });
                if (posts.length) announce('bookmarks');
                return true;
            } catch {
                store.setState({
                    ...(current === version ? { posts: confirmed, ready: true } : {}),
                    error: posts.length ? 'Bookmarks.writeFailed' : 'Bookmarks.readFailed',
                });
                return false;
            }
        });
        queue = result.then(() => {});
        return result;
    }
    return { store, request };
}
