import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { UserRound } from 'lucide-react';
import { getReader } from '@/server/posts';
import { BookmarkButton } from '@/frontend/features/bookmark-post';
import { Cover } from '@/frontend/entities/post';
import { PostNavigation } from '@/frontend/widgets/post-navigation';
import { getComments } from '@/server/comments';
import { Discussion, DiscussionError, DiscussionSkeleton } from '@/frontend/widgets/discussion';
import { Reader, Byline, BelowPost, ArticleBody, ArticleRetry } from './reader';

async function InlineDiscussion({ id }: { id: number }) {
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

export async function PostPage({ id }: { id: number }) {
    const reader = await getReader(id);
    if (!reader) notFound();
    const { post, neighbors } = reader;
    return (
        <>
            <Reader>
                <PostNavigation neighbors={neighbors} />
                <ArticleBody>
                    {post ? (
                        <>
                            <h1>{post.title}</h1>
                            <Byline>
                                <UserRound size={17} />
                                Author {post.userId}
                                <span aria-hidden='true'>·</span>
                                <span>Post {post.id}</span>
                                <BookmarkButton post={post} labelled />
                            </Byline>
                            <Cover id={id} variant='reader' />
                            <p>{post.body}</p>
                        </>
                    ) : (
                        <ArticleRetry />
                    )}
                </ArticleBody>
            </Reader>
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
