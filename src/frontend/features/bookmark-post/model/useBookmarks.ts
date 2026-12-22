'use client';

import { createContext, useContext } from 'react';
import { createStore, useStore, type StoreApi } from 'zustand';
import { readBookmarks, saveBookmarks } from '../lib/storage';
import type { Bookmarks } from './types';

/** Создаёт пустую подборку без обращения к браузерному хранилищу при SSR. */
export function createBookmarksStore() {
    return createStore<Bookmarks>((set, get) => ({
        posts: [],
        ready: false,
        error: '',
        dismiss: () => set({ error: '' }),
        sync() {
            try {
                set({ posts: readBookmarks(), error: '', ready: true });
            } catch {
                set({ error: 'Bookmarks.readFailed', ready: true });
            }
        },
        toggle(post, onRemove) {
            // Намерение определяет видимая кнопка, а состав списка мог измениться до события storage.
            const remove = get().posts.some((p) => p.id === post.id);
            const write = () => {
                let posts;
                try {
                    posts = readBookmarks();
                } catch {
                    set({ error: 'Bookmarks.readFailed' });
                    return false;
                }
                if (posts.some((p) => p.id === post.id) !== remove) {
                    set({ posts, error: '' });
                    return true;
                }
                const next = remove ? posts.filter((p) => p.id !== post.id) : [post, ...posts];
                try {
                    saveBookmarks(next);
                } catch {
                    set({ error: 'Bookmarks.writeFailed' });
                    return false;
                }
                if (remove) onRemove?.();
                set({ posts: next, error: '' });
                return true;
            };
            if (!navigator.locks) return write();
            return navigator.locks.request('postfold-bookmarks', write).catch(() => {
                set({ error: 'Bookmarks.writeFailed' });
                return false;
            });
        },
    }));
}

/** Значение null указывает на отсутствие провайдера в дереве. */
export const BookmarksContext = createContext<StoreApi<Bookmarks> | null>(null);

/** Подписывает компонент на выбранную часть подборки. */
export function useBookmarks<T>(selector: (state: Bookmarks) => T): T {
    const store = useContext(BookmarksContext);
    if (!store) throw new Error('Missing BookmarksProvider');
    return useStore(store, selector);
}
