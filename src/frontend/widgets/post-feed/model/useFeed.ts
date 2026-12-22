import { useTranslations } from 'next-intl';
import { feedDepth, rememberFeedDepth } from '@/frontend/entities/post';
import { useFeedPreferences } from './useFeedPreferences';
import { useCallback, useEffect, useState } from 'react';
import type { PostPage } from '@/shared/contracts';
import { loadMore } from '@/server/posts/actions';
import type { FeedState } from './types';

/** Синхронизирует настройки ленты между вкладками. При ошибке сохраняет порции и смещение для повтора. */
export function useFeed(initial: PostPage): FeedState {
    const t = useTranslations();
    const [page, setPage] = useState(initial);
    const preferences = useFeedPreferences();
    const [target, setTarget] = useState(() => (typeof window === 'undefined' ? 0 : feedDepth()));
    const [failed, setFailed] = useState(false);

    // Глубина вкладки не должна менять первоначальную серверную разметку.
    const pending = preferences.ready && page.more && !failed && page.posts.length < target;
    const more = useCallback(() => {
        setFailed(false);
        setTarget((current) => Math.max(current, page.posts.length + 1));
    }, [page.posts.length]);
    useEffect(() => {
        if (!pending) return;
        let active = true;
        async function append() {
            const next = await loadMore(page.posts.length).catch(() => ({ status: 'offline' }) as const);
            if (!active) return;
            if (next.status !== 'ok') {
                setFailed(true);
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
    return { ...preferences, page, pending, error: failed ? t('Feed.error') : '', more };
}
