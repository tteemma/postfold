import { Suspense } from 'react';
import { pageOfPosts } from '@/server/posts';
import { PostFeed, FeedSkeleton } from '@/frontend/widgets/post-feed';

async function LatestPosts() {
    return <PostFeed saved={false} initial={await pageOfPosts(0)} />;
}

export function FeedPage({ saved }: { saved: boolean }) {
    if (saved) return <PostFeed saved initial={{ posts: [], more: false }} />;
    return (
        <Suspense fallback={<FeedSkeleton />}>
            <LatestPosts />
        </Suspense>
    );
}
