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
                set({ error: 'Saved posts couldn’t be read in this browser.', ready: true });
            }
        },
        toggle(post) {
            const { posts } = get();
            const next = posts.some((p) => p.id === post.id) ? posts.filter((p) => p.id !== post.id) : [post, ...posts];
            try {
                saveBookmarks(next);
            } catch {
                set({ error: 'Couldn’t update saved posts. Check browser storage.' });
                return false;
            }
            set({ posts: next, error: '' });
            return true;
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
