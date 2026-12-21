import type { FeedPageProps } from '../model/types';
import { Suspense } from 'react';
import { pageOfPosts } from '@/server/posts';
import { PostFeed, FeedSkeleton } from '@/frontend/widgets/post-feed';

async function LatestPosts() {
    return <PostFeed saved={false} initial={await pageOfPosts(0)} />;
}

/** Для закладок пропускает запрос первой страницы и использует данные из браузера. */
export function FeedPage({ saved }: FeedPageProps) {
    if (saved) return <PostFeed saved initial={{ posts: [], more: false }} />;
    return (
        <Suspense fallback={<FeedSkeleton />}>
            <LatestPosts />
        </Suspense>
    );
}
