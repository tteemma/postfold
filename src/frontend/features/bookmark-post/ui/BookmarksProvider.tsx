'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useStore } from 'zustand';
import { subscribeToBookmarks } from '../lib/storage';
import type { BookmarksProviderProps } from '../model/types';
import { BookmarksContext, createBookmarksStore } from '../model/useBookmarks';
import { BookmarkNotice } from './BookmarkNotice';

/** Читает сохранённые посты после гидратации и применяет изменения из соседних вкладок. */
export function BookmarksProvider({ children }: BookmarksProviderProps) {
    const t = useTranslations();
    const [store] = useState(createBookmarksStore);
    const error = useStore(store, (state) => state.error);
    const dismiss = useStore(store, (state) => state.dismiss);
    useEffect(() => {
        const { sync } = store.getState();
        sync();
        return subscribeToBookmarks(sync);
    }, [store]);
    return (
        <BookmarksContext value={store}>
            {children}
            {error && <BookmarkNotice message={t(error)} dismiss={dismiss} />}
        </BookmarksContext>
    );
}
