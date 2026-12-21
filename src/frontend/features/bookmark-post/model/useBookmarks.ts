'use client';

import { createContext, useContext } from 'react';
import type { Bookmarks } from './types';

/** Значение null указывает на отсутствие провайдера в дереве. */
export const BookmarksContext = createContext<Bookmarks | null>(null);

/** Даёт доступ к закладкам внутри BookmarksProvider. */
export function useBookmarks(): Bookmarks {
    const value = useContext(BookmarksContext);
    if (!value) throw new Error('Missing BookmarksProvider');
    return value;
}
