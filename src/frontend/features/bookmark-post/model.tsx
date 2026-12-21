'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Post } from '@/shared/contracts';
import { readBookmarks, saveBookmarks, subscribeToBookmarks } from './storage';
import { BookmarkNotice } from './ui/bookmark-notice';

type Bookmarks = {
    posts: Post[];
    ready: boolean;
    toggle: (post: Post) => boolean;
};
const Context = createContext<Bookmarks | null>(null);

export function BookmarksProvider({ children }: { children: ReactNode }) {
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
        <Context.Provider value={{ posts, ready, toggle }}>
            {children}
            {error && <BookmarkNotice message={error} dismiss={() => setError('')} />}
        </Context.Provider>
    );
}

export function useBookmarks() {
    const value = useContext(Context);
    if (!value) throw new Error('Missing BookmarksProvider');
    return value;
}
