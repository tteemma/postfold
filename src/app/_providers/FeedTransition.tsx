'use client';

import type { AppContentProps } from './types';
import { useDestination } from '@/frontend/shared/ui';
import { FeedSkeleton } from '@/frontend/widgets/post-feed';

/** Временно прячет содержимое при долгом переходе в ленту или закладки. */
export function FeedTransition({ children }: AppContentProps) {
    const href = useDestination();
    const loading = href === '/' || href === '/?saved=1';
    return (
        <>
            {loading && <FeedSkeleton saved={href !== '/'} />}
            <div hidden={loading}>{children}</div>
        </>
    );
}
