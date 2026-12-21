import { useEffect, useState } from 'react';
import type { PostPage } from '@/shared/contracts';
import { loadMore } from '@/server/posts/actions';
import type { FeedState, View } from './types';

const VIEW_KEY = 'postfold-view';

/** Синхронизирует вид между вкладками. При ошибке сохраняет порции и смещение для повтора. */
export function useFeed(initial: PostPage): FeedState {
    const [page, setPage] = useState(initial);
    const [view, setView] = useState<View | null>(null);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');
    useEffect(() => {
        function read() {
            try {
                setView(localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid');
            } catch {
                setView((current) => current ?? 'grid');
            }
        }
        read();
        window.addEventListener('storage', read);
        return () => window.removeEventListener('storage', read);
    }, []);
    function changeView(next: View) {
        setView(next);
        try {
            localStorage.setItem(VIEW_KEY, next);
        } catch {}
    }
    async function more() {
        if (pending || !page.more) return;
        setPending(true);
        setError('');
        const next = await loadMore(page.posts.length).catch(() => ({ status: 'offline' }) as const);
        if (next.status === 'ok')
            setPage({
                posts: [...page.posts, ...next.page.posts],
                more: next.page.more,
            });
        else setError('Couldn’t load posts. Try again.');
        setPending(false);
    }
    return { page, ready: view !== null, pending, error, more, view: view ?? 'grid', changeView };
}
