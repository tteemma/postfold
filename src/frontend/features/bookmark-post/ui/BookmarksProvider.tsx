'use client';

import { useEffect, useState } from 'react';
import type { Post } from '@/shared/contracts';
import { readBookmarks, saveBookmarks, subscribeToBookmarks } from '../lib/storage';
import type { BookmarksProviderProps } from '../model/types';
import { BookmarksContext } from '../model/useBookmarks';
import { BookmarkNotice } from './BookmarkNotice';

/** Читает сохранённые посты после гидратации и применяет изменения из соседних вкладок. */
export function BookmarksProvider({ children }: BookmarksProviderProps) {
    const [posts, setPosts] = useState<Post[]>([]);
    const [ready, setReady] = useState(false);
    const [error, setError] = useState('');
    useEffect(() => {
        function sync() {
            try {
                setPosts(readBookmarks());
                setError('');
            } catch {
                setError('Saved posts couldn’t be read in this browser.');
            }
            setReady(true);
        }
        sync();
        return subscribeToBookmarks(sync);
    }, []);
    function toggle(post: Post) {
        const next = posts.some((p) => p.id === post.id) ? posts.filter((p) => p.id !== post.id) : [post, ...posts];
        try {
            saveBookmarks(next);
            setPosts(next);
            setError('');
            return true;
        } catch {
            setError('Couldn’t update saved posts. Check browser storage.');
            return false;
        }
    }
    return (
        <BookmarksContext value={{ posts, ready, toggle }}>
            {children}
            {error && <BookmarkNotice message={error} dismiss={() => setError('')} />}
        </BookmarksContext>
    );
}
