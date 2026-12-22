import { getTranslations } from 'next-intl/server';
import type { PostPageProps } from '../model/types';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ArrowRight, UserRound } from 'lucide-react';
import { getReader } from '@/server/posts';
import { commentsUrl } from '@/frontend/shared/lib/routes';
import { ButtonLink } from '@/frontend/shared/ui';
import { BookmarkButton } from '@/frontend/features/bookmark-post';
import { PostNavigation, PostSwitcher } from '@/frontend/widgets/post-navigation';
import { getComments } from '@/server/comments';
import { Discussion, DiscussionError, DiscussionSkeleton } from '@/frontend/widgets/discussion';
import { BelowPost, ArticleBody, ArticleRetry } from './ArticleBody';
import * as S from './PostPage.styles';

async function InlineDiscussion({ id, saved }: PostPageProps) {
    const comments = await getComments(id);
    return (
        <div data-stream='inline'>
            {comments.status === 'ok' ? (
                <Discussion key={id} id={id} comments={comments.comments} compact saved={saved} />
            ) : (
                <DiscussionError />
            )}
        </div>
    );
}

/** Сохраняет навигацию при недоступном тексте и независимо загружает обсуждение. */
export async function PostPage({ id, saved }: PostPageProps) {
    const t = await getTranslations();
    const reader = await getReader(id);
    if (!reader) notFound();
    const { post, neighbors } = reader;
    return (
        <>
            <S.Reader>
                <PostNavigation saved={saved} />
                <ArticleBody>
                    {post ? (
                        <>
                            <h1>{post.title}</h1>
                            <S.Byline>
                                <UserRound size={17} />
                                {t('Post.author', { id: post.userId })}
                                <span aria-hidden='true'>·</span>
                                <span>{t('Post.number', { id: post.id })}</span>
                                <BookmarkButton post={post} />
                            </S.Byline>
                            <PostSwitcher id={id} neighbors={neighbors} saved={saved} position={reader.position} />
                            <p>{post.body}</p>
                            <div>
                                <ButtonLink href={commentsUrl(id, saved)}>
                                    {t('Post.viewComments')} <ArrowRight size={18} aria-hidden='true' />
                                </ButtonLink>
                            </div>
                        </>
                    ) : (
                        <>
                            <ArticleRetry />
                            <PostSwitcher id={id} neighbors={neighbors} saved={saved} />
                        </>
                    )}
                </ArticleBody>
            </S.Reader>
            {post && (
                <BelowPost>
                    <Suspense key={id} fallback={<DiscussionSkeleton />}>
                        <InlineDiscussion id={id} saved={saved} />
                    </Suspense>
                </BelowPost>
            )}
        </>
    );
}
