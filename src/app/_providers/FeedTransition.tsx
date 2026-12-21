'use client';

import type { AppContentProps } from './types';
import { FEED_URL, SAVED_URL } from '@/frontend/shared/config/const';
import { useDestination } from '@/frontend/shared/ui';
import { FeedSkeleton } from '@/frontend/widgets/post-feed';

/** Временно прячет содержимое при долгом переходе в ленту или закладки. */
export function FeedTransition({ children }: AppContentProps) {
    const href = useDestination();
    const loading = href === FEED_URL || href === SAVED_URL;
    return (
        <>
            {loading && <FeedSkeleton saved={href !== FEED_URL} />}
            <div hidden={loading}>{children}</div>
        </>
    );
}
