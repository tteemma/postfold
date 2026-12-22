'use client';

import { createContext, useContext } from 'react';
import { createStore, useStore, type StoreApi } from 'zustand';
import type { Bookmarks } from './types';

/** У гостя нет избранного. Старые записи доступны только для явного импорта после входа. */
export function createGuestBookmarksStore() {
    return createStore<Bookmarks>(() => ({
        posts: [],
        ready: true,
        error: '',
        dismiss() {},
        sync() {},
        toggle: () => false,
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
