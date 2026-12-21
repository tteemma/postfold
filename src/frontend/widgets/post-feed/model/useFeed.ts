import { feedDepth, rememberFeedDepth } from '@/frontend/entities/post';
import { useCallback, useEffect, useState } from 'react';
import type { PostPage } from '@/shared/contracts';
import { loadMore } from '@/server/posts/actions';
import type { FeedState, View } from './types';

const INFINITE_KEY = 'postfold-infinite-scroll';
const VIEW_KEY = 'postfold-view';

/** Синхронизирует настройки ленты между вкладками. При ошибке сохраняет порции и смещение для повтора. */
export function useFeed(initial: PostPage): FeedState {
    const [page, setPage] = useState(initial);
    const [view, setView] = useState<View | null>(null);
    const [infinite, setInfinite] = useState(false);
    const [target, setTarget] = useState(0);
    const [error, setError] = useState('');
    useEffect(() => {
        function read(event?: StorageEvent) {
            if (event?.key && event.key !== VIEW_KEY && event.key !== INFINITE_KEY) return;
            const depth = feedDepth();
            setTarget((current) => Math.max(current, depth));
            try {
                setView(localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid');
                setInfinite(localStorage.getItem(INFINITE_KEY) === 'true');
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
    function toggleInfinite() {
        setInfinite(!infinite);
        try {
            localStorage.setItem(INFINITE_KEY, String(!infinite));
        } catch {}
    }
    const pending = page.more && !error && page.posts.length < target;
    const more = useCallback(() => {
        setError('');
        setTarget((current) => Math.max(current, page.posts.length + 1));
    }, [page.posts.length]);
    useEffect(() => {
        if (!pending) return;
        let active = true;
        async function append() {
            const next = await loadMore(page.posts.length).catch(() => ({ status: 'offline' }) as const);
            if (!active) return;
            if (next.status !== 'ok') {
                setError('Couldn’t load posts. Try again.');
                return;
            }
            const posts = [...page.posts, ...next.page.posts];
            rememberFeedDepth(posts.length);
            setPage({ posts, more: next.page.more });
        }
        void append();
        return () => {
            active = false;
        };
    }, [page, pending]);
    const canObserve = view !== null && typeof IntersectionObserver === 'function';
    return {
        page,
        canObserve,
        infinite: canObserve && infinite,
        toggleInfinite,
        ready: view !== null,
        pending,
        error,
        more,
        view: view ?? 'grid',
        changeView,
    };
}
