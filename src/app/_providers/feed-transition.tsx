'use client';

import type { ReactNode } from 'react';
import { useDestination } from '@/frontend/shared/ui';
import { FeedSkeleton } from '@/frontend/widgets/post-feed';

export function FeedTransition({ children }: { children: ReactNode }) {
    const href = useDestination();
    const loading = href === '/' || href === '/?saved=1';
    return (
        <>
            {loading && <FeedSkeleton saved={href !== '/'} />}
            <div hidden={loading}>{children}</div>
        </>
    );
}
