import { getTranslations } from 'next-intl/server';
import type { PostPageProps } from '../model/types';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { UserRound } from 'lucide-react';
import { getReader } from '@/server/posts';
import { BookmarkButton } from '@/frontend/features/bookmark-post';
import { PostNavigation, PostSwitcher } from '@/frontend/widgets/post-navigation';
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
    const t = await getTranslations();
    const reader = await getReader(id);
    if (!reader) notFound();
    const { post, neighbors } = reader;
    return (
        <>
            <S.Reader>
                <PostNavigation />
                <ArticleBody>
                    {post ? (
                        <>
                            <h1>{post.title}</h1>
                            <S.Byline>
                                <UserRound size={17} />
                                {t('Post.author', { id: post.userId })}
                                <span aria-hidden='true'>·</span>
                                <span>{t('Post.number', { id: post.id })}</span>
                                <BookmarkButton post={post} labelled />
                            </S.Byline>
                            <PostSwitcher id={id} neighbors={neighbors} position={reader.position} />
                            <p>{post.body}</p>
                        </>
                    ) : (
                        <>
                            <ArticleRetry />
                            <PostSwitcher id={id} neighbors={neighbors} />
                        </>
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
