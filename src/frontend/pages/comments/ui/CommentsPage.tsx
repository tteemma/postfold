import type { CommentsPageProps, CommentsProps } from '../model/types';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getPost } from '@/server/posts';
import { getComments } from '@/server/comments';
import { Discussion, DiscussionSkeleton, DiscussionError } from '@/frontend/widgets/discussion';
import { PostNavigation } from '@/frontend/widgets/post-navigation';
import { Cover } from '@/frontend/entities/post';
import { CommentBody } from './CommentBody';
import * as S from './CommentsPage.styles';

/** Запускает загрузку обсуждения параллельно с постом, сохраняя 404 до отправки разметки. */
export async function CommentsPage({ id, saved }: CommentsPageProps) {
    const request = getComments(id).catch(() => {
        console.error('Unexpected discussion failure', { id });
        return { status: 'unavailable' } as const;
    });
    const post = await getPost(id);
    if (!post) notFound();
    return (
        <S.Thread>
            <PostNavigation post={post} saved={saved} />
            <S.Subject>
                <Cover id={id} variant='discussion' />
                <h1>{post.title}</h1>
            </S.Subject>
            <CommentBody id={id} saved={saved}>
                <Suspense key={id} fallback={<DiscussionSkeleton />}>
                    <Comments request={request} id={id} />
                </Suspense>
            </CommentBody>
        </S.Thread>
    );
}

async function Comments({ id, request }: CommentsProps) {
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
