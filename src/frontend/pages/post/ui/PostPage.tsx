import type { PostPageProps } from '../model/types';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { UserRound } from 'lucide-react';
import { getReader } from '@/server/posts';
import { BookmarkButton } from '@/frontend/features/bookmark-post';
import { Cover } from '@/frontend/entities/post';
import { PostNavigation } from '@/frontend/widgets/post-navigation';
import { getComments } from '@/server/comments';
import { Discussion, DiscussionError, DiscussionSkeleton } from '@/frontend/widgets/discussion';
import { BelowPost, ArticleBody, ArticleRetry } from './ArticleBody';
import * as S from './PostPage.styles';

async function InlineDiscussion({ id }: PostPageProps) {
    const comments = await getComments(id);
    return (
        <div data-stream='inline'>
            {comments.status === 'ok' ? (
                <Discussion key={id} id={id} comments={comments.comments} compact />
            ) : (
                <DiscussionError />
            )}
        </div>
    );
}

/** Сохраняет навигацию при недоступном тексте и независимо загружает обсуждение. */
export async function PostPage({ id }: PostPageProps) {
    const reader = await getReader(id);
    if (!reader) notFound();
    const { post, neighbors } = reader;
    return (
        <>
            <S.Reader>
                <PostNavigation neighbors={neighbors} />
                <ArticleBody>
                    {post ? (
                        <>
                            <h1>{post.title}</h1>
                            <S.Byline>
                                <UserRound size={17} />
                                Author {post.userId}
                                <span aria-hidden='true'>·</span>
                                <span>Post {post.id}</span>
                                <BookmarkButton post={post} labelled />
                            </S.Byline>
                            <Cover id={id} variant='reader' />
                            <p>{post.body}</p>
                        </>
                    ) : (
                        <ArticleRetry />
                    )}
                </ArticleBody>
            </S.Reader>
            {post && (
                <BelowPost>
                    <Suspense key={id} fallback={<DiscussionSkeleton />}>
                        <InlineDiscussion id={id} />
                    </Suspense>
                </BelowPost>
            )}
        </>
    );
}
