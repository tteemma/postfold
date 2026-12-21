import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getPost } from '@/server/posts';
import { getComments } from '@/server/comments';
import { Discussion, DiscussionSkeleton, DiscussionError } from '@/frontend/widgets/discussion';
import { PostNavigation } from '@/frontend/widgets/post-navigation';
import { Cover } from '@/frontend/entities/post';
import { Thread, Subject, CommentBody } from './thread';

export async function CommentsPage({ id }: { id: number }) {
    const request = getComments(id).catch(() => {
        console.error('Unexpected discussion failure', { id });
        return { status: 'unavailable' } as const;
    });
    const post = await getPost(id);
    if (!post) notFound();
    return (
        <Thread>
            <PostNavigation post={post} />
            <Subject>
                <Cover id={id} variant='discussion' />
                <h1>{post.title}</h1>
            </Subject>
            <CommentBody id={id}>
                <Suspense key={id} fallback={<DiscussionSkeleton />}>
                    <Comments request={request} id={id} />
                </Suspense>
            </CommentBody>
        </Thread>
    );
}

async function Comments({ id, request }: { id: number; request: ReturnType<typeof getComments> }) {
    const comments = await request;
    return (
        <div data-stream='discussion'>
            {comments.status === 'ok' ? (
                <Discussion key={id} id={id} comments={comments.comments} />
            ) : (
                <DiscussionError />
            )}
        </div>
    );
}
